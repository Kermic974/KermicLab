// Blog : images d'articles (rendu en figure, texte alternatif obligatoire, chemins locaux seulement, fichier présent
// et léger). Les images de test sont fabriquées ici, octet par octet : aucun fichier binaire dans le dépôt.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, readdir, rm, stat, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  TAILLE_MAX_IMAGE, construireBlog, dimensionsImage, enLigne, imagesDeLArticle, lireArticle, markdownEnHtml, pageArticle, verifierImage
} from "../../scripts/lib/blog.mjs";

const article = (corps) => `---\ntitre: "Un titre"\nauteur: "Chloé Grok (assistante IA)"\ndate: 2026-11-16\nstatut: validé\n---\n${corps}\n`;

/** PNG minimal : signature + bloc IHDR (les dimensions suffisent ; le contenu pixel n'est pas lu). */
function png(largeur, hauteur, remplissage = 0) {
  const b = Buffer.alloc(33 + remplissage);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b);
  b.writeUInt32BE(13, 8); b.write("IHDR", 12, "ascii"); b.writeUInt32BE(largeur, 16); b.writeUInt32BE(hauteur, 20);
  return b;
}
/** JPEG minimal : SOI, un segment APP0 à sauter, puis SOF0 (hauteur, largeur). */
function jpeg(largeur, hauteur) {
  return Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x0b, 0x08, hauteur >> 8, hauteur & 255, largeur >> 8, largeur & 255, 0x01, 0x01, 0x11, 0x00]);
}
/** WebP minimal au format étendu (VP8X) : dimensions codées « moins un » sur 24 bits. */
function webp(largeur, hauteur) {
  const b = Buffer.alloc(30);
  b.write("RIFF", 0, "ascii"); b.writeUInt32LE(22, 4); b.write("WEBPVP8X", 8, "ascii"); b.writeUInt32LE(10, 16);
  b.writeUIntLE(largeur - 1, 24, 3); b.writeUIntLE(hauteur - 1, 27, 3);
  return b;
}

/** Dossier de blog temporaire avec un article validé et les images données ({ nom: Buffer }). */
async function blogTemporaire(corps, images = {}) {
  const dossier = await mkdtemp(path.join(tmpdir(), "blog-images-"));
  await mkdir(path.join(dossier, "images"));
  for (const [nom, octets] of Object.entries(images)) await writeFile(path.join(dossier, "images", nom), octets);
  await writeFile(path.join(dossier, "2026-11-16-essai.md"), article(corps));
  return { dossier, sortie: path.join(dossier, "dist"), nettoyer: () => rm(dossier, { recursive: true, force: true }) };
}

test("rendu : texte alternatif, légende, chargement différé, dimensions, tout échappé", () => {
  const images = new Map([["images/rue.jpg", { largeur: 1280, hauteur: 720 }]]);
  const html = markdownEnHtml('![La rue du village, avec le volcan au fond](images/rue.jpg "Un village **imaginaire**, des repères <réels>")', { images });
  assert.equal(html, '<figure><img src="/blog/images/rue.jpg" alt="La rue du village, avec le volcan au fond" loading="lazy" decoding="async" width="1280" height="720"><figcaption>Un village <strong>imaginaire</strong>, des repères &lt;réels&gt;</figcaption></figure>');
  // Sans légende ni dimensions connues : pas de figcaption, pas de width/height.
  assert.equal(markdownEnHtml("![Une rue](images/rue.jpg)"), '<figure><img src="/blog/images/rue.jpg" alt="Une rue" loading="lazy" decoding="async"></figure>');
  // Le texte alternatif est échappé comme une valeur d'attribut : aucune balise ni guillemet ne s'échappe.
  const piege = markdownEnHtml('![a" onerror="alert(1)<b>](images/rue.jpg)');
  assert.ok(!piege.includes('" onerror'), piege);
  assert.match(piege, /alt="a&quot; onerror=&quot;alert\(1\)&lt;b&gt;"/);
  // Une légende peut contenir des parenthèses.
  assert.match(markdownEnHtml('![x](images/a.png "Légende (détail)")'), /<figcaption>Légende \(détail\)<\/figcaption>/);
});

test("rendu : image entre deux paragraphes, dans une citation, ignorée dans un bloc de code", () => {
  const html = markdownEnHtml("Avant.\n![Une rue](images/rue.jpg)\nAprès.\n\n> ![Un plan](images/plan.png)\n\n```\n![x](http://externe/a.png)\n```");
  assert.match(html, /<p>Avant\.<\/p>\n<figure><img src="\/blog\/images\/rue\.jpg"[^>]*><\/figure>\n<p>Après\.<\/p>/);
  assert.match(html, /<blockquote><figure><img src="\/blog\/images\/plan\.png"/);
  assert.match(html, /<pre><code>!\[x\]\(http:\/\/externe\/a\.png\)<\/code><\/pre>/);
  const collecte = [];
  markdownEnHtml("![a](images/a.png)\n\n![b](images/b.png)\n\n![a](images/a.png)", { collecte });
  assert.deepEqual(collecte, ["images/a.png", "images/b.png", "images/a.png"]);
  assert.deepEqual(imagesDeLArticle(lireArticle(article("![a](images/a.png)\n\n![b](images/b.png)\n\n![a](images/a.png)"), "2026-11-16-x.md")), ["images/a.png", "images/b.png"]);
});

test("texte alternatif absent ou vide : erreur en français", () => {
  for (const md of ["![](images/rue.jpg)", "![   ](images/rue.jpg)", '![](images/rue.jpg "Légende seule")']) {
    assert.throws(() => markdownEnHtml(md), /sans texte alternatif/, md);
  }
  assert.throws(() => verifierImage("", "images/rue.jpg"), /texte alternatif est obligatoire/);
  // L'erreur d'une page d'article nomme le fichier de l'article.
  assert.throws(() => pageArticle(lireArticle(article("![](images/rue.jpg)"), "2026-11-16-x.md")), /sans texte alternatif.*2026-11-16-x\.md/);
});

test("chemin non autorisé : adresse externe, absolu, « .. », sous-dossier, format, majuscules, schémas dangereux", () => {
  for (const src of [
    "https://exemple.org/a.jpg", "http://exemple.org/a.jpg", "//exemple.org/a.jpg", "/blog/images/a.jpg", "/etc/passwd", "../images/a.jpg",
    "images/../a.jpg", "images/../../secret.png", "images/sous/a.jpg", "images/a.gif", "images/a.svg", "images/A.JPG", "a.jpg", "blog/images/a.jpg",
    "data:image/png;base64,AAAA", "javascript:alert(1)", "images/a.jpg?x=1", "images/a.jpg#x", "images/%2e%2e.jpg", "images/.jpg"
  ]) {
    assert.throws(() => markdownEnHtml(`![texte](${src})`), /refusée|mal placée/, src);
  }
  for (const src of ["images/a.jpg", "images/a.jpeg", "images/a.png", "images/a.webp", "images/rue-du-village_2.jpg"]) {
    assert.doesNotThrow(() => markdownEnHtml(`![texte](${src})`), src);
  }
});

test("image au milieu d'une phrase, d'un titre ou d'une liste, ou chemin avec espace : refusée", () => {
  for (const md of ["Voir ![une rue](images/rue.jpg) ici.", "## Titre ![x](images/rue.jpg)", "- puce ![x](images/rue.jpg)", "![une rue](images/ma rue.jpg)"]) {
    assert.throws(() => markdownEnHtml(md), /mal placée ou mal écrite/, md);
  }
  assert.equal(enLigne("Du code : `![x](images/a.png)`"), "Du code : <code>![x](images/a.png)</code>");
  assert.equal(enLigne("Bravo ! puis [un lien](/blog/)"), 'Bravo ! puis <a href="/blog/">un lien</a>');
});

test("dimensions : PNG, JPEG (après un segment), WebP ; contenu qui ne correspond pas au format refusé", () => {
  assert.deepEqual(dimensionsImage(png(640, 360), "png"), { largeur: 640, hauteur: 360 });
  assert.deepEqual(dimensionsImage(jpeg(1280, 720), "jpg"), { largeur: 1280, hauteur: 720 });
  assert.deepEqual(dimensionsImage(jpeg(1280, 720), "jpeg"), { largeur: 1280, hauteur: 720 });
  assert.deepEqual(dimensionsImage(webp(1024, 768), "webp"), { largeur: 1024, hauteur: 768 });
  assert.equal(dimensionsImage(png(640, 360), "jpg"), null);
  assert.equal(dimensionsImage(jpeg(10, 10), "png"), null);
  assert.equal(dimensionsImage(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>"), "webp"), null);
  assert.equal(dimensionsImage(Buffer.alloc(0), "png"), null);
});

test("construction : l'image est copiée dans dist/blog/images/ et la page pointe dessus", async () => {
  const b = await blogTemporaire('# Un titre\n\nIntro.\n\n![La rue du village](images/rue.png "Un village imaginaire")\n', { "rue.png": png(800, 450), "inutilisee.png": png(10, 10) });
  try {
    await construireBlog(b.dossier, b.sortie, { feuilleDeStyle: "body{}" });
    const html = await readFile(path.join(b.sortie, "2026-11-16-essai", "index.html"), "utf8");
    assert.match(html, /<figure><img src="\/blog\/images\/rue\.png" alt="La rue du village" loading="lazy" decoding="async" width="800" height="450"><figcaption>Un village imaginaire<\/figcaption><\/figure>/);
    assert.deepEqual((await readdir(path.join(b.sortie, "images"))).sort(), ["rue.png"], "seules les images utilisées sont publiées");
    assert.deepEqual(await readFile(path.join(b.sortie, "images", "rue.png")), png(800, 450));
  } finally { await b.nettoyer(); }
});

test("construction : sans image dans les articles, dist/blog/images/ n'existe pas", async () => {
  const b = await blogTemporaire("Texte seul.", { "rue.png": png(800, 450) });
  try {
    await construireBlog(b.dossier, b.sortie, { feuilleDeStyle: "body{}" });
    await assert.rejects(stat(path.join(b.sortie, "images")), { code: "ENOENT" });
  } finally { await b.nettoyer(); }
});

test("construction : texte alternatif manquant → le build échoue", async () => {
  const b = await blogTemporaire("![](images/rue.png)", { "rue.png": png(800, 450) });
  try {
    await assert.rejects(construireBlog(b.dossier, b.sortie, { feuilleDeStyle: "body{}" }), /sans texte alternatif/);
  } finally { await b.nettoyer(); }
});

test("construction : adresse externe → le build échoue", async () => {
  const b = await blogTemporaire("![Une image](https://exemple.org/rue.png)");
  try {
    await assert.rejects(construireBlog(b.dossier, b.sortie, { feuilleDeStyle: "body{}" }), /refusée.*sans adresse externe/);
  } finally { await b.nettoyer(); }
});

test("construction : fichier absent → le build échoue et nomme le fichier attendu", async () => {
  const b = await blogTemporaire("![Une image](images/absente.png)");
  try {
    await assert.rejects(construireBlog(b.dossier, b.sortie, { feuilleDeStyle: "body{}" }), /« images\/absente\.png » introuvable \(2026-11-16-essai\.md\).*blog\/images\/absente\.png/);
  } finally { await b.nettoyer(); }
});

test("construction : image au-delà de 300 Ko → le build échoue, 300 Ko pile passent", async () => {
  assert.equal(TAILLE_MAX_IMAGE, 300 * 1024);
  const trop = await blogTemporaire("![Une image](images/lourde.png)", { "lourde.png": png(800, 450, TAILLE_MAX_IMAGE - 32) });
  const limite = await blogTemporaire("![Une image](images/limite.png)", { "limite.png": png(800, 450, TAILLE_MAX_IMAGE - 33) });
  try {
    await assert.rejects(construireBlog(trop.dossier, trop.sortie, { feuilleDeStyle: "body{}" }), /pèse 301 Ko, au-delà de la limite de 300 Ko/);
    await assert.doesNotReject(construireBlog(limite.dossier, limite.sortie, { feuilleDeStyle: "body{}" }));
  } finally { await trop.nettoyer(); await limite.nettoyer(); }
});

test("construction : contenu qui ne correspond pas à l'extension, ou lien symbolique → le build échoue", async () => {
  const faux = await blogTemporaire("![Une image](images/faux.png)", { "faux.png": Buffer.from("<svg></svg>") });
  const lien = await blogTemporaire("![Une image](images/lien.png)");
  try {
    await assert.rejects(construireBlog(faux.dossier, faux.sortie, { feuilleDeStyle: "body{}" }), /n'est pas une image png lisible/);
    await symlink("/etc/hostname", path.join(lien.dossier, "images", "lien.png"));
    await assert.rejects(construireBlog(lien.dossier, lien.sortie, { feuilleDeStyle: "body{}" }), /pas un fichier ordinaire/);
  } finally { await faux.nettoyer(); await lien.nettoyer(); }
});

test("construction : les images d'un brouillon ne sont pas contrôlées ; celles d'un article programmé le sont mais ne sont pas publiées avant sa date", async () => {
  const b = await blogTemporaire("Texte.", { "rue.png": png(800, 450) });
  try {
    await writeFile(path.join(b.dossier, "2026-11-17-brouillon.md"), article("![](images/absente.png)").replace("validé", "brouillon"));
    await construireBlog(b.dossier, b.sortie, { feuilleDeStyle: "body{}" });
    await writeFile(path.join(b.dossier, "2026-11-30-programme.md"), article("![Une image](images/absente.png)").replace("2026-11-16", "2026-11-30"));
    await assert.rejects(construireBlog(b.dossier, b.sortie, { feuilleDeStyle: "body{}", jour: "2026-11-20" }), /introuvable/);
    await writeFile(path.join(b.dossier, "2026-11-30-programme.md"), article("![Une image](images/rue.png)").replace("2026-11-16", "2026-11-30"));
    await rm(b.sortie, { recursive: true, force: true });
    await construireBlog(b.dossier, b.sortie, { feuilleDeStyle: "body{}", jour: "2026-11-20" });
    await assert.rejects(stat(path.join(b.sortie, "images")), { code: "ENOENT" });
  } finally { await b.nettoyer(); }
});
