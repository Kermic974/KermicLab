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
    const dossiers = (await readdir(sortie, { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name).sort();
    return { ...resultat, images, pages, dossiers, liste: await readFile(join(sortie, "index.html"), "utf8") };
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

/** Cartes d'épisodes de l'accueil : un bloc HTML par <li class="carte…">. */
const cartes = (html) => html.split('<li class="carte').slice(1).map((c) => '<li class="carte' + c.split("</li>")[0]);
const IMAGES_ACCUEIL = ["v1-a-arrivee.jpg", "v1-b-sac.jpg", "v2-a-mila.jpg", "v2-c-lisiere-lila.jpg", "v3-a-village.jpg", "v3-b-plan.jpg", "v4-b-iphone.jpg", "v5-b-anglais.jpg", "v5-c-metier-volcanologue.jpg"];

test("blog de la vitrine : sans date imposée, les épisodes sont « à paraître » : cartes visibles, sans lien ni page", async () => {
  const jour = jourDePublication(new Date("2026-12-14T08:00:00Z"), {});
  assert.equal(jour, "2026-12-14");
  const blog = await blogAu(jour);
  assert.deepEqual(blog.publies, []);
  assert.deepEqual(blog.programmes, [...SERIE_VITRINE].sort());
  // Aucune page d'article générée, seules les images de l'accueil sont servies.
  assert.deepEqual(blog.dossiers, ["auteurs", "images"]);
  assert.deepEqual([...blog.images].sort(), IMAGES_ACCUEIL);
  const liste = cartes(blog.liste);
  assert.equal(liste.length, 5);
  const dates = ["16/12", "17/12", "18/12", "19/12", "20/12"];
  liste.forEach((carte, i) => {
    assert.match(carte, /^<li class="carte carte-attente">/);
    assert.match(carte, new RegExp(`<p class="carte-badge">Paraît le <time datetime="2026-12-${dates[i].slice(0, 2)}">${dates[i]}</time></p>`));
    assert.doesNotMatch(carte, /<a\s|Lire l'article/);
    assert.match(carte, new RegExp(`Épisode ${i + 1}/5 · `));
    assert.match(carte, /<img src="\/blog\/images\/[^"]+" alt="" loading="lazy" decoding="async" width="\d+" height="\d+">/);
  });
  assert.doesNotMatch(blog.liste, /href="\/blog\/2026-/);
  assert.doesNotMatch(blog.liste, /Aucun article publié/);
  // Bandeau : pas de lien vers l'épisode 1 avant sa parution ; vignettes sans lien.
  assert.match(blog.liste, /<p class="serie-bouton serie-bouton-attente">Premier épisode le 16\/12<\/p>/);
  assert.doesNotMatch(blog.liste, /Commencer par l(?:'|&#39;)épisode 1/);
  assert.equal((blog.liste.match(/class="vignette vignette-attente"/g) ?? []).length, 3);
  assert.doesNotMatch(blog.liste, /<a class="vignette"/);
  const partiel = await blogAu("2026-12-17");
  assert.deepEqual([...partiel.publies].sort(), SERIE_VITRINE.slice(0, 2));
  assert.equal(partiel.programmes.length, 3);
  assert.deepEqual(partiel.dossiers, ["2026-12-16-v1-bienvenue-au-village-volcanique", "2026-12-17-v2-trois-quetes-trois-competences", "auteurs", "images"].sort());
  const c = cartes(partiel.liste);
  assert.deepEqual(c.map((x) => x.includes('class="carte-lien"')), [true, true, false, false, false]);
  assert.deepEqual(c.map((x) => x.includes("carte-attente")), [false, false, true, true, true]);
  assert.doesNotMatch(partiel.liste, /href="\/blog\/2026-12-18/);
  assert.match(partiel.liste, /<a class="serie-bouton" href="\/blog\/2026-12-16-v1-bienvenue-au-village-volcanique\/">Commencer par l&#39;épisode 1<\/a>/);
  // Vignettes : épisodes 1 et 2 parus (liens), épisode 5 pas encore (sans lien).
  assert.match(partiel.liste, /<a class="vignette" href="\/blog\/2026-12-16-[^"]+">/);
  assert.match(partiel.liste, /<a class="vignette" href="\/blog\/2026-12-17-[^"]+">/);
  assert.match(partiel.liste, /<div class="vignette vignette-attente">[^]*?Épisode 5 · paraît le 20\/12/);
});

test("blog de la vitrine : accueil illustré, 5 cartes avec couverture, titre, date, lecture, accroche et un seul lien", async () => {
  const blog = await blogAu("2026-12-20");
  const html = blog.liste;
  assert.equal((html.match(/<h1[ >]/g) ?? []).length, 1);
  assert.match(html, /<p class="serie-surtitre">Série · 16 → 20 décembre<\/p>/);
  assert.match(html, /<h1 id="serie-titre">Bienvenue au Village volcanique<\/h1>/);
  assert.match(html, /Cinq épisodes pour découvrir notre prototype de jeu en 3D, au pied d&#39;un volcan de La Réunion\./);
  // Image du bandeau : la photo du village, texte alternatif descriptif, chargée en priorité (au-dessus de la ligne de flottaison).
  assert.match(html, /<div class="serie-media"><img src="\/blog\/images\/v3-a-village\.jpg" alt="La rue du village avec le volcan au fond" fetchpriority="high" decoding="async" width="\d+" height="\d+"><\/div>/);
  assert.match(html, /<a class="serie-bouton" href="\/blog\/2026-12-16-[^"]+\/">Commencer par l&#39;épisode 1<\/a>/);
  assert.match(html, /<strong>Auteur IA<\/strong>/);
  assert.match(html, /<a href="\/blog\/auteurs\/">Qui sont les auteurs \?<\/a>/);
  const liste = cartes(html);
  assert.equal(liste.length, 5);
  const couvertures = ["v1-a-arrivee", "v2-a-mila", "v3-b-plan", "v4-b-iphone", "v5-c-metier-volcanologue"];
  const lectures = [2, 2, 4, 2, 2];
  liste.forEach((carte, i) => {
    assert.doesNotMatch(carte, /carte-attente|carte-badge/);
    assert.equal((carte.match(/<a\s/g) ?? []).length, 1, "un seul lien par carte");
    assert.match(carte, new RegExp(`<h3><a class="carte-lien" href="/blog/${SERIE_VITRINE[i]}/">`));
    // Couverture décorative (alt vide) : le titre voisin, dans le même lien, nomme déjà la carte ; dimensions réelles, chargement différé.
    assert.match(carte, new RegExp(`<img src="/blog/images/${couvertures[i]}\\.jpg" alt="" loading="lazy" decoding="async" width="\\d+" height="\\d+">`));
    assert.match(carte, new RegExp(`Épisode ${i + 1}/5 · ${lectures[i]} min de lecture · <time datetime="2026-12-${16 + i}">${16 + i} décembre 2026</time>`));
    assert.match(carte, /<p class="carte-accroche">[^<]{40,}<\/p>/);
    assert.match(carte, /<strong>Auteur IA<\/strong> : (?:Chloé|Manon) Grok/);
    assert.match(carte, /Lire l'article →/);
  });
  assert.match(liste[1], /décrire\.<\/p>/);
  assert.match(liste[2], /peut être un bon point de départ pour apprendre\./);
  // Bande « Dans le village » : trois vignettes, chacune renvoie à son épisode.
  assert.deepEqual([...html.matchAll(/<a class="vignette" href="\/blog\/([^"]+)\/">/g)].map((m) => m[1]), [SERIE_VITRINE[0], SERIE_VITRINE[1], SERIE_VITRINE[4]]);
  assert.match(html, /Le sac de Noa/);
  assert.match(html, /<h2 id="encadre-titre">Un prototype, pas encore un jeu fini<\/h2>/);
  assert.match(html, /Ta progression reste dans ton navigateur, sans compte ni traceur\./);
  // Aucun script, style en ligne ni ressource externe ; toutes les images servies localement.
  assert.doesNotMatch(html, /<(?:script|style|video|iframe)\b|\sstyle=|src="(?:https?:)?\/\//i);
  assert.equal(blog.images.length, 12);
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
