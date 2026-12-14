import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GABARIT_SITE, construireBlog, pageArticle } from "../../scripts/lib/blog.mjs";

const article = { slug: "a", fichier: "a.md", publie: true, titre: "Titre", auteur: "Chloé Grok", date: "2026-12-16", statut: "validé", corps: "Texte." };

test("gabarit par défaut : celui de kermiclab.online, inchangé", () => {
  const html = pageArticle(article, { css: "/blog/blog.css?v=1" });
  assert.equal(html, pageArticle(article, { css: "/blog/blog.css?v=1", gabarit: GABARIT_SITE }));
  assert.match(html, /<link rel="stylesheet" href="\/blog\/blog\.css\?v=1">\n<link rel="stylesheet" href="\/style\.css">/);
  assert.match(html, /<header class="blog-entete">\n<nav class="editorial-nav"/);
});

test("un autre gabarit habille les pages sans toucher à la mention Auteur IA ni au pied", () => {
  const gabarit = { feuilles: (css) => ["/autre.css", css], entete: "<header class=\"autre\">Autre</header>" };
  const html = pageArticle(article, { css: "/blog/blog.css", gabarit });
  assert.match(html, /href="\/autre\.css">\n<link rel="stylesheet" href="\/blog\/blog\.css">/);
  assert.match(html, /<header class="autre">Autre<\/header>/);
  assert.doesNotMatch(html, /editorial-nav|\/style\.css/);
  assert.match(html, /<strong>Auteur IA<\/strong>/);
  assert.match(html, /<footer class="blog-pied">/);
});

test("construireBlog : « garder » limite les articles repris", async () => {
  const dossier = await mkdtemp(join(tmpdir(), "blog-garder-"));
  try {
    await mkdir(join(dossier, "src"));
    for (const nom of ["2026-12-01-un", "2026-12-02-deux"]) {
      await writeFile(join(dossier, "src", `${nom}.md`), `---\ntitre: "${nom}"\nauteur: "Chloé Grok"\ndate: 2026-12-01\nstatut: validé\n---\nTexte.\n`);
    }
    const sortie = join(dossier, "dist");
    const r = await construireBlog(join(dossier, "src"), sortie, { feuilleDeStyle: "body{}", garder: (a) => a.slug.endsWith("-un") });
    assert.deepEqual(r.publies, ["2026-12-01-un"]);
    assert.ok(!(await readdir(sortie)).includes("2026-12-02-deux"));
    assert.match(await readFile(join(sortie, "index.html"), "utf8"), /2026-12-01-un/);
  } finally {
    await rm(dossier, { recursive: true, force: true });
  }
});
