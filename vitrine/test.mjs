import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("./dist/", import.meta.url));
const lire = (nom) => readFile(join(dist, nom), "utf8");

test("la vitrine reprend les 14 landing pages, sans les guides privés", async () => {
  const contenu = await readdir(join(dist, "LandingPages"));
  const pages = contenu.filter((nom) => nom.endsWith(".html"));
  assert.equal(pages.length, 14);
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
