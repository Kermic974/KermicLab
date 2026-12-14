import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GABARIT_SITE, articlesPublies, chargerArticles, construireBlog, pageArticle, pageListe, tempsDeLecture } from "../../scripts/lib/blog.mjs";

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

// JPEG minimal (en-tête SOF0 de 16 × 32 px) : suffisant pour le contrôle des dimensions du moteur.
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x20, 0x00, 0x10, 0x03, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1, 0xff, 0xd9]);
const source = (nom, date, extra = "") => `---\ntitre: "${nom}"\nauteur: "Chloé Grok"\ndate: ${date}\nstatut: validé\n${extra}---\nUn peu de texte.\n\n![Description de l'image](images/${nom}.jpg "Légende")\n`;

test("sans gabarit.accueil (kermiclab.online), la page de liste du blog est inchangée", async () => {
  const dossier = await mkdtemp(join(tmpdir(), "blog-liste-"));
  try {
    await mkdir(join(dossier, "src/images"), { recursive: true });
    await writeFile(join(dossier, "src/images/un.jpg"), JPEG);
    await writeFile(join(dossier, "src/un.md"), source("un", "2026-12-01", 'accroche: "Ignorée ici."\ncouverture: "un.jpg"\n'));
    const sortie = join(dossier, "dist");
    await construireBlog(join(dossier, "src"), sortie, { feuilleDeStyle: "body{}", jour: "2026-12-02" });
    const publies = articlesPublies(await chargerArticles(join(dossier, "src")), { jour: "2026-12-02" });
    const css = (await readFile(join(sortie, "index.html"), "utf8")).match(/href="(\/blog\/blog\.css\?v=[0-9a-f]+)"/)[1];
    assert.equal(await readFile(join(sortie, "index.html"), "utf8"), pageListe(publies, { css }));
    assert.match(await readFile(join(sortie, "index.html"), "utf8"), /<main class="blog">/);
    assert.doesNotMatch(await readFile(join(sortie, "index.html"), "utf8"), /carte|accroche/);
  } finally {
    await rm(dossier, { recursive: true, force: true });
  }
});

test("gabarit.accueil (option de la vitrine) : page d'accueil propre, articles à paraître passés sans page, images copiées", async () => {
  const dossier = await mkdtemp(join(tmpdir(), "blog-accueil-"));
  try {
    await mkdir(join(dossier, "src/images"), { recursive: true });
    for (const nom of ["un", "deux"]) await writeFile(join(dossier, "src/images", `${nom}.jpg`), JPEG);
    await writeFile(join(dossier, "src/un.md"), source("un", "2026-12-01"));
    await writeFile(join(dossier, "src/deux.md"), source("deux", "2026-12-10", 'accroche: "Le hook."\n'));
    let recu;
    const gabarit = { ...GABARIT_SITE, accueil: (ctx) => { recu = ctx; return { contenu: "<h1>Accueil</h1>", images: ["images/deux.jpg"], classe: "autre-accueil" }; } };
    const sortie = join(dossier, "dist");
    const r = await construireBlog(join(dossier, "src"), sortie, { feuilleDeStyle: "body{}", jour: "2026-12-05", gabarit });
    assert.deepEqual(r.publies, ["un"]);
    assert.deepEqual(r.programmes, ["deux"]);
    assert.deepEqual(recu.publies.map((a) => a.slug), ["un"]);
    assert.deepEqual(recu.programmes.map((a) => a.slug), ["deux"]);
    assert.equal(recu.programmes[0].accroche, "Le hook.");
    assert.deepEqual(recu.images.get("images/deux.jpg"), { largeur: 16, hauteur: 32 });
    const index = await readFile(join(sortie, "index.html"), "utf8");
    assert.match(index, /<main class="blog autre-accueil">\n<h1>Accueil<\/h1>/);
    assert.match(index, /<footer class="blog-pied">/);
    assert.ok(!(await readdir(sortie)).includes("deux"), "pas de page pour l'article à paraître");
    // images : celles de l'article publié et celles que l'accueil réclame.
    assert.deepEqual((await readdir(join(sortie, "images"))).sort(), ["deux.jpg", "un.jpg"]);
    await assert.rejects(construireBlog(join(dossier, "src"), join(dossier, "dist2"), { feuilleDeStyle: "body{}", jour: "2026-12-05", gabarit: { ...GABARIT_SITE, accueil: () => ({ contenu: "", images: ["images/absente.jpg"] }) } }), /absente des articles validés/);
  } finally {
    await rm(dossier, { recursive: true, force: true });
  }
});

test("tempsDeLecture : 200 mots par minute, images et Markdown exclus, au moins 1 minute", () => {
  assert.equal(tempsDeLecture({ titre: "T", corps: "Court." }), 1);
  assert.equal(tempsDeLecture({ titre: "T", corps: "![alt long qui ne compte pas](images/x.jpg \"Légende\")\n\n" + "mot ".repeat(200) }), 1);
  assert.equal(tempsDeLecture({ titre: "T", corps: "# T\n\n" + "mot ".repeat(201) }), 2);
});
