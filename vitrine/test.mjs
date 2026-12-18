import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("./dist/", import.meta.url));
const lire = (nom) => readFile(join(dist, nom), "utf8");

test("la vitrine reprend les 15 landing pages, sans les guides privés", async () => {
  const contenu = await readdir(join(dist, "landing"));
  const pages = contenu.filter((nom) => nom.endsWith(".html"));
  assert.equal(pages.length, 15);
  assert.ok(!contenu.includes("guides"));
  for (const nom of pages) {
    const html = await lire(`landing/${nom}`);
    assert.match(html, /class="brand" href="\/showcase\/"/);
    assert.doesNotMatch(html, /<form\b/i);
  }
});

test("l’accueil a un CTA lisible, une légende explicite et des routes valides", async () => {
  const page = await lire("index.html");
  assert.match(page, /bien-demarrer\.html\?profil=parent">Créer mon compte/);
  assert.match(page, /Scénario fictif/);
  assert.match(page, /<details>/);
  assert.doesNotMatch(page, /<form\b/i);
  for (const [, lien] of page.matchAll(/(?:href|src)="(\/[^"]+)"/g)) {
    const url = new URL(lien, "https://test.invalid");
    if (url.pathname !== "/") await access(join(dist, url.pathname.slice(1)));
  }
});

test("l’artefact de préproduction est hors indexation et sans route publique par défaut", async () => {
  assert.match(await lire("_headers"), /X-Robots-Tag: noindex, nofollow/);
  const conf = await readFile(new URL("./wrangler.toml", import.meta.url), "utf8");
  assert.match(conf, /^workers_dev = false$/m);
  assert.match(conf, /^preview_urls = false$/m);
  assert.doesNotMatch(conf, /^\s*routes\s*=/m);
});


test("les trois cartes rejoignent leur planche BD, sans faux lecteur ni collecte", async () => {
  const cases = [
    ["index.html", "dimanche"],
    ["landing/profil-eleve.html", "pollinisateurs"],
    ["landing/profil-solo.html", "orientation"],
  ];
  const histoires = await lire("landing/histoires.html");
  assert.doesNotMatch(histoires, /<(?:video|iframe|form)\b/i);
  assert.doesNotMatch(histoires, /id="roadmap"/);
  for (const [page, id] of cases) {
    assert.ok((await lire(page)).includes(`histoires.html#${id}"`), page);
    assert.ok(histoires.includes(`id="${id}"`), id);
  }
  for (const [, chemin] of histoires.matchAll(/src="(assets\/histoires\/[^"]+)"/g)) {
    await access(join(dist, "landing", chemin));
  }
  for (const nom of ["profil-parent", "profil-enseignant", "profil-parent-enseignant", "profil-etablissement", "offres"]) {
    assert.doesNotMatch(await lire(`landing/${nom}.html`), /histoires\.html#/, nom);
  }
});

test("rebonds de revue : /showcase → /landing → application préprod, et retour", async () => {
  const showroom = await lire("showcase/index.html");
  assert.match(showroom, /href="\/landing\/bien-demarrer\.html\?profil=parent"/);
  assert.match(showroom, /href="\/landing\/index\.html#profils"/);
  await access(join(dist, "showcase/vitrine.css"));
  const retour = await lire("landing/index.html");
  assert.match(retour, /class="brand" href="\/showcase\/"/);
  const entrer = await lire("landing/bien-demarrer.html");
  assert.match(entrer, /href="https:\/\/kermiclab-preprod\.kermic\.workers\.dev\/"/);
  assert.doesNotMatch(entrer, /href="https:\/\/www\.kermiclab\.online\/#compte"/);
  for (const nom of ["new", "classique", "admin"]) {
    await assert.rejects(access(join(dist, nom)), { code: "ENOENT" });
  }
});

test("l’histoire ouvre la vitrine sans remplacer les parcours ni faire croire à un lecteur", async () => {
  const page = await lire("showcase/index.html");
  assert.ok(page.indexOf('id="pollenrive"') < page.indexOf('id="famille"'));
  for (const zone of ["famille", "reperes", "questions"]) assert.match(page, new RegExp(`id="${zone}"`));
  assert.equal((page.match(/data-video-slot="pollenrive-/g) ?? []).length, 4);
  assert.doesNotMatch(page, /<(?:video|iframe)\b/i);
  assert.match(page, /Film en préparation/);
  assert.match(page, /\/landing\/histoires\.html#dimanche">Lire le récit illustré/);
  assert.match(page, /\/landing\/profil-parent\.html">Voir le parcours Parent/);
  assert.match(page, /\/landing\/histoires\.html#orientation">Explorer une piste métier/);
  assert.match(page, /\/landing\/profil-eleve\.html">Voir le parcours Élève/);
  for (const nom of ["accueil", "film", "table", "metiers", "eloi"]) {
    assert.match(page, new RegExp(`vitrine-photo-pollenrive-${nom}\\.webp`));
    await access(join(dist, "landing", "assets", "histoires", `vitrine-photo-pollenrive-${nom}.webp`));
  }
  const bds = await lire("landing/histoires.html");
  for (const recit of ["dimanche", "pollinisateurs", "orientation"]) assert.match(bds, new RegExp(`id="${recit}"`));
  assert.equal((bds.match(/data-video-slot=/g) ?? []).length, 4);
  assert.equal((bds.match(/src="assets\/histoires\/pollenrive-page-/g) ?? []).length, 9);
  assert.doesNotMatch(bds, /60 s · 4 séquences de 15 s/);
});
