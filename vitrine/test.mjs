import test from "node:test";
import assert from "node:assert/strict";
import { access, mkdtemp, readFile, readdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { jourDePublication } from "../scripts/lib/blog.mjs";
import { SERIE_VITRINE, construireBlogVitrine } from "./blog.mjs";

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
    assert.match(page, new RegExp(`pollenrive-${nom}\\.webp`));
    await access(join(dist, "landing", "assets", "histoires", `pollenrive-${nom}.webp`));
  }
  const bds = await lire("landing/histoires.html");
  for (const recit of ["dimanche", "pollinisateurs", "orientation"]) assert.match(bds, new RegExp(`id="${recit}"`));
  assert.equal((bds.match(/data-video-slot=/g) ?? []).length, 4);
  assert.equal((bds.match(/src="assets\/histoires\/pollenrive-page-/g) ?? []).length, 9);
  assert.doesNotMatch(bds, /60 s · 4 séquences de 15 s/);
});

// Blog de la vitrine : série Village volcanique, moteur du blog du dépôt (scripts/lib/blog.mjs).
const depot = fileURLToPath(new URL("..", import.meta.url));
async function blogAu(jour) {
  const sortie = await mkdtemp(join(tmpdir(), "vitrine-blog-"));
  try {
    const resultat = await construireBlogVitrine(depot, sortie, { jour });
    const images = await readdir(join(sortie, "images")).catch(() => []);
    const pages = {};
    for (const slug of resultat.publies) pages[slug] = await readFile(join(sortie, slug, "index.html"), "utf8");
    return { ...resultat, images, pages, liste: await readFile(join(sortie, "index.html"), "utf8") };
  } finally {
    await rm(sortie, { recursive: true, force: true });
  }
}

test("le blog de la vitrine est construit : liste, auteurs, liens de l’accueil et du 404", async () => {
  for (const nom of ["blog/index.html", "blog/auteurs/index.html", "blog/blog.css"]) await access(join(dist, nom));
  for (const page of ["index.html", "showcase/index.html"]) assert.match(await lire(page), /<a href="\/blog\/">Blog<\/a>/, page);
  assert.match(await lire("404.html"), /href="\/blog\/"/);
  const liste = await lire("blog/index.html");
  assert.match(liste, /class="brand" href="\/showcase\/"/);
  assert.match(liste, /href="\/showcase\/vitrine\.css"/);
  assert.match(liste, /assistants IA/);
  assert.doesNotMatch(liste, /href="\/style\.css"|<(?:script|style|form|iframe)\b|\sstyle=/i);
  for (const [, lien] of liste.matchAll(/(?:href|src)="(\/[^"#?]+)/g)) await access(join(dist, lien.slice(1)));
});

test("blog de la vitrine : sans date imposée, un article daté dans le futur reste caché", async () => {
  const jour = jourDePublication(new Date("2026-12-14T08:00:00Z"), {});
  assert.equal(jour, "2026-12-14");
  const blog = await blogAu(jour);
  assert.deepEqual(blog.publies, []);
  assert.deepEqual(blog.programmes, [...SERIE_VITRINE].sort());
  assert.deepEqual(blog.images, []);
  assert.match(blog.liste, /Aucun article publié/);
  const partiel = await blogAu("2026-12-17");
  assert.deepEqual([...partiel.publies].sort(), SERIE_VITRINE.slice(0, 2));
  assert.equal(partiel.programmes.length, 3);
  assert.doesNotMatch(partiel.liste, /v3-pourquoi/);
});

test("blog de la vitrine : avec KERMICLAB_BLOG_JOUR=2026-12-20, les 5 articles et leurs 12 images", async () => {
  assert.equal(jourDePublication(new Date("2026-12-14T08:00:00Z"), { KERMICLAB_BLOG_JOUR: "2026-12-20" }), "2026-12-20");
  const blog = await blogAu("2026-12-20");
  assert.deepEqual([...blog.publies].sort(), SERIE_VITRINE);
  assert.equal(blog.images.length, 12);
  const sources = new Set();
  for (const [slug, html] of Object.entries(blog.pages)) {
    assert.match(html, /<strong>Auteur IA<\/strong>/, slug);
    assert.match(html, /class="brand" href="\/showcase\/"/, slug);
    const figures = [...html.matchAll(/<figure><img src="\/blog\/(images\/[^"]+)" alt="([^"]+)"[^>]* width="\d+" height="\d+"><figcaption>[^<]+<\/figcaption><\/figure>/g)];
    assert.ok(figures.length >= 2, slug);
    for (const [, src] of figures) sources.add(src.slice("images/".length));
    assert.doesNotMatch(html, /src="(?:https?:)?\/\//, slug);
  }
  assert.deepEqual([...sources].sort(), [...blog.images].sort());
  assert.ok(!blog.images.includes("v1-c-place.jpg"));
  for (const nom of await readdir(join(depot, "blog", "images"))) {
    assert.ok(blog.images.includes(nom), `image non utilisée dans blog/images : ${nom}`);
    assert.ok((await stat(join(depot, "blog", "images", nom))).size <= 300 * 1024, nom);
  }
  // Le blog de la vitrine ne reprend que la série.
  assert.ok(blog.liste.includes("Bienvenue au Village volcanique"));
  assert.doesNotMatch(blog.liste, /pourquoi-kermiclab/);
});
