// Série « Village volcanique » : réservée au blog de la vitrine de préproduction, exclue du blog principal (kermiclab.online).
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SERIE_VITRINE, construireBlog, horsSerieVitrine } from "../../scripts/lib/blog.mjs";
import { deciderPublication } from "../../scripts/blog-programme.mjs";
import { construireBlogVitrine } from "../../vitrine/blog.mjs";

const racine = fileURLToPath(new URL("../..", import.meta.url));
const JOUR = "2026-12-20";

async function avecDossier(f) {
  const dossier = await mkdtemp(path.join(tmpdir(), "blog-serie-vitrine-"));
  try { return await f(dossier); } finally { await rm(dossier, { recursive: true, force: true }); }
}

test("série Village volcanique : les 5 articles existent dans blog/ et la liste est unique", async () => {
  assert.equal(SERIE_VITRINE.length, 5);
  const fichiers = await readdir(path.join(racine, "blog"));
  for (const slug of SERIE_VITRINE) assert.ok(fichiers.includes(`${slug}.md`), slug);
  const vitrine = await import("../../vitrine/blog.mjs");
  assert.equal(vitrine.SERIE_VITRINE, SERIE_VITRINE, "la vitrine reprend la liste du moteur");
});

test("blog principal : la série est exclue même au 2026-12-20, les articles de novembre restent", () => avecDossier(async (sortie) => {
  const r = await construireBlog(path.join(racine, "blog"), sortie, { jour: JOUR, garder: horsSerieVitrine });
  for (const slug of SERIE_VITRINE) {
    assert.ok(!r.publies.includes(slug) && !r.programmes.includes(slug), slug);
    assert.ok(!(await readdir(sortie)).includes(slug), `page ${slug} absente`);
  }
  const novembre = (await readdir(path.join(racine, "blog"))).filter((n) => n.startsWith("2026-11-") && n.endsWith(".md")).map((n) => n.slice(0, -3));
  assert.equal(novembre.length, 5);
  for (const slug of novembre) assert.ok(r.publies.includes(slug), slug);
  assert.deepEqual(await readdir(sortie).then((n) => n.filter((x) => x === "images")), [], "aucune image de la série copiée");
  const liste = await readFile(path.join(sortie, "index.html"), "utf8");
  assert.doesNotMatch(liste, /village-volcanique|Village volcanique/);
}));

test("blog principal : le build applique l'exclusion aux pages, à l'inventaire index.json et donc au sitemap", async () => {
  // Le build écrit dans dist/, lu en parallèle par d'autres tests : on vérifie ici son câblage plutôt que de le relancer.
  const build = await readFile(path.join(racine, "scripts/build.mjs"), "utf8");
  assert.match(build, /construireBlog\(`\$\{racine\}blog`, `\$\{racine\}dist\/blog`, \{ jour: jourBlog, garder: horsSerieVitrine \}\)/);
  assert.match(build, /articlesPublies\(\(await chargerArticles\(`\$\{racine\}blog`\)\)\.filter\(horsSerieVitrine\), \{ jour: jourBlog \}\)/);
  assert.ok(build.indexOf("dist/blog/index.json") < build.indexOf("await genererSeoStatique("), "sitemap généré depuis dist/, après le blog");
});

test("publication programmée : la série ne déclenche pas de déploiement du site principal", async () => {
  const novembre = (await readdir(path.join(racine, "blog"))).filter((n) => n.startsWith("2026-11-") && n.endsWith(".md")).map((n) => n.slice(0, -3));
  const enLigne = async () => new Response(JSON.stringify({ articles: novembre.map((slug) => ({ slug })) }));
  const d = await deciderPublication({ dossier: path.join(racine, "blog"), site: "https://exemple.test", jour: JOUR, fetch: enLigne });
  assert.equal(d.aPublier, false, d.motif);
});

test("vitrine de préproduction : au 2026-12-20, les 5 articles de la série et leurs 12 images", () => avecDossier(async (sortie) => {
  const r = await construireBlogVitrine(racine, sortie, { jour: JOUR });
  assert.deepEqual([...r.publies].sort(), [...SERIE_VITRINE].sort());
  assert.equal((await readdir(path.join(sortie, "images"))).length, 12);
}));
