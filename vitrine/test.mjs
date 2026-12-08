import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("./dist/", import.meta.url));
const lire = (nom) => readFile(join(dist, nom), "utf8");

test("la vitrine reprend les 15 landing pages, sans les guides privés", async () => {
  const contenu = await readdir(join(dist, "LandingPages"));
  const pages = contenu.filter((nom) => nom.endsWith(".html"));
  assert.equal(pages.length, 15);
  assert.ok(!contenu.includes("guides"));
  for (const nom of pages) {
    const html = await lire(`LandingPages/${nom}`);
    assert.match(html, /class="brand" href="\/"/);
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
    ["LandingPages/profil-eleve.html", "pollinisateurs"],
    ["LandingPages/profil-solo.html", "orientation"],
  ];
  const histoires = await lire("LandingPages/histoires.html");
  assert.doesNotMatch(histoires, /<(?:video|iframe|form)\b/i);
  assert.doesNotMatch(histoires, /id="roadmap"/);
  for (const [page, id] of cases) {
    assert.ok((await lire(page)).includes(`histoires.html#${id}"`), page);
    assert.ok(histoires.includes(`id="${id}"`), id);
  }
  for (const [, chemin] of histoires.matchAll(/src="(assets\/histoires\/[^"]+)"/g)) {
    await access(join(dist, "LandingPages", chemin));
  }
  for (const nom of ["profil-parent", "profil-enseignant", "profil-parent-enseignant", "profil-etablissement", "offres"]) {
    assert.doesNotMatch(await lire(`LandingPages/${nom}.html`), /histoires\.html#/, nom);
  }
});
