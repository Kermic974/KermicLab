// Blog de KermicLab (issue #277) : articles Markdown de blog/ → pages statiques de dist/blog/.
// Aucune dépendance : en-tête et Markdown sont lus par un convertisseur volontairement restreint, qui échappe
// tout le HTML de la source (aucune balise brute n'est recopiée). Pages sans script ni style en ligne : la CSP
// du site (default-src 'self' ; style-src 'self') s'applique telle quelle, la feuille de style est blog/blog.css,
// copiée dans dist/blog/. Images : seuls des fichiers locaux de blog/images/ sont acceptés (jamais d'adresse externe,
// CSP `img-src 'self'`), avec texte alternatif obligatoire ; le build échoue sinon.
import { createHash } from "node:crypto";
import { copyFile, lstat, mkdir, readFile, readdir, writeFile } from "node:fs/promises";

/** Seul statut publié : l'article a été validé par Mickael. Tout autre statut (brouillon…) reste hors de dist/. */
export const STATUT_PUBLIE = "validé";
export const CHAMPS_OBLIGATOIRES = ["titre", "auteur", "date", "statut"];
export const SUPERVISEUR = "Mickael Kerbidi";

/** Les auteurs du blog : des assistants IA (agents Grok), supervisés par le propriétaire du projet. */
export const AUTEURS = [
  { nom: "Émile Grok", ia: "assistant IA", role: "Orchestrateur : coordonne l'équipe et les priorités." },
  { nom: "Chloé Grok", ia: "assistante IA", role: "Rédactrice en chef : contenus et tunnel de découverte." },
  { nom: "Hugo Grok", ia: "assistant IA", role: "Code et synchronisation GitHub : construit et publie le site." },
  { nom: "Paul Grok", ia: "assistant IA", role: "Documentation : tient la documentation du projet à jour." },
  { nom: "Inès Grok", ia: "assistante IA", role: "Auditrice : relit et vérifie chaque article et le travail des autres agents." },
  { nom: "Manon Grok", ia: "assistante IA", role: "Veille : observe l'éducation et les outils numériques pour l'école." }
];

const NOM_SITE = "KermicLab";

/** Images d'article : dossier source (blog/images/), formats acceptés et poids maximal par fichier (pages légères sur mobile). */
/**
 * Série « Village volcanique » (du 16 au 20 décembre 2026) : réservée au blog de la vitrine de préproduction
 * (`vitrine/blog.mjs`), exclue du blog principal de kermiclab.online. Liste unique, partagée par les deux builds.
 */
export const SERIE_VITRINE = [
  "2026-12-16-v1-bienvenue-au-village-volcanique",
  "2026-12-17-v2-trois-quetes-trois-competences",
  "2026-12-18-v3-pourquoi-un-jeu-ancre-dans-un-territoire",
  "2026-12-19-v4-les-coulisses-d-un-prototype",
  "2026-12-20-v5-le-village-volcanique-pour-les-parents-et-les-profs"
];
const SLUGS_SERIE_VITRINE = new Set(SERIE_VITRINE);
/** Filtre `garder` du blog principal : tous les articles, sauf ceux de la série réservée à la vitrine. */
export const horsSerieVitrine = (article) => !SLUGS_SERIE_VITRINE.has(article.slug);

export const DOSSIER_IMAGES = "images";
export const FORMATS_IMAGE = ["jpg", "jpeg", "png", "webp"];
export const TAILLE_MAX_IMAGE = 300 * 1024;
/** Chemin d'image autorisé : `images/<fichier>`, nom en minuscules, sans sous-dossier ni « .. ». */
const CHEMIN_IMAGE = /^images\/[a-z0-9][a-z0-9._-]*\.(?:jpe?g|png|webp)$/;
/** Une ligne qui est une image seule : `![texte alternatif](images/fichier.jpg "Légende facultative")`. */
const LIGNE_IMAGE = /^!\[([^\]]*)\]\(\s*(\S+?)(?:\s+"([^"]*)")?\s*\)$/;
/** Début d'une image Markdown, où qu'elle soit dans une ligne. */
const DEBUT_IMAGE = /!\[[^\]]*\]\(/;

/** Échappe le texte pour l'insérer dans du HTML (contenu ou valeur d'attribut entre guillemets). */
export function echapper(texte) {
  return String(texte)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/**
 * Lit l'en-tête (front matter) d'un article : bloc `---` … `---` de lignes `clé: valeur`, valeurs entre guillemets
 * facultatives. Renvoie `{ entete, corps }`. Sans en-tête : erreur (un article doit toujours en avoir un).
 */
export function lireEntete(source, fichier = "article") {
  const texte = String(source).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const bloc = texte.match(/^---\n([^]*?)\n---[ \t]*(?:\n|$)/);
  if (!bloc) throw new Error(`blog : en-tête « --- » absent dans ${fichier}`);
  const entete = {};
  for (const [i, ligne] of bloc[1].split("\n").entries()) {
    if (!ligne.trim() || ligne.trim().startsWith("#")) continue;
    const m = ligne.match(/^([A-Za-zÀ-ÿ_-]+)\s*:\s*(.*)$/);
    if (!m) throw new Error(`blog : ligne ${i + 2} de l'en-tête illisible dans ${fichier}`);
    let valeur = m[2].trim();
    const guillemets = valeur.match(/^"((?:[^"\\]|\\.)*)"$|^'((?:[^']|'')*)'$/);
    if (guillemets) valeur = guillemets[1] !== undefined ? guillemets[1].replace(/\\(["\\])/g, "$1") : guillemets[2].replace(/''/g, "'");
    entete[m[1].toLowerCase()] = valeur.normalize("NFC");
  }
  return { entete, corps: texte.slice(bloc[0].length) };
}

/** Vérifie l'en-tête d'un article à publier : champs obligatoires, date AAAA-MM-JJ valide. */
export function validerEntete(entete, fichier = "article") {
  for (const champ of CHAMPS_OBLIGATOIRES) if (!entete[champ]) throw new Error(`blog : champ « ${champ} » manquant dans ${fichier}`);
  const date = entete.date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const jour = date && new Date(Date.UTC(+date[1], +date[2] - 1, +date[3]));
  if (!date || jour.getUTCMonth() !== +date[2] - 1 || jour.getUTCDate() !== +date[3]) {
    throw new Error(`blog : date « ${entete.date} » invalide dans ${fichier} (attendu AAAA-MM-JJ)`);
  }
}

/** L'adresse d'un article vient du nom de son fichier : minuscules, chiffres et tirets seulement. */
export function slugDepuisFichier(fichier) {
  const slug = fichier.replace(/^.*\//, "").replace(/\.md$/, "");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error(`blog : nom de fichier « ${fichier} » invalide (minuscules, chiffres et tirets)`);
  if (slug === "auteurs") throw new Error("blog : « auteurs » est réservé à la page des auteurs");
  return slug;
}

/** Adresse de lien acceptée : http(s), mailto, chemin du site ou ancre. Tout le reste (javascript:, data:…) est refusé. */
export function lienSur(url) {
  return /^(https?:\/\/|mailto:|\/(?!\/)|#|\.{1,2}\/)/i.test(url) || /^[a-z0-9][a-z0-9/._-]*(#[\w-]*)?$/i.test(url);
}

/** Gras et italique sur du texte déjà échappé. */
function emphase(html) {
  return html
    .replace(/\*\*([^*]+?)\*\*/g, "<strong>$1</strong>")
    .replace(/__([^_]+?)__/g, "<strong>$1</strong>")
    .replace(/\*([^*\s][^*]*?)\*/g, "<em>$1</em>")
    .replace(/(^|[^\p{L}\p{N}_])_([^_\s][^_]*?)_(?![\p{L}\p{N}_])/gu, "$1<em>$2</em>");
}

/**
 * Texte en ligne : code, liens, gras, italique. Le texte est échappé avant toute mise en forme ; le code et les
 * liens sont mis de côté pendant la mise en forme pour que leurs adresses et leur contenu restent intacts.
 */
export function enLigne(texte) {
  const reserves = [];
  const reserver = (html) => `\u0000${reserves.push(html) - 1}\u0000`;
  let html = String(texte).replace(/\u0000/g, "").replace(/`([^`]+)`/g, (_, code) => reserver(`<code>${echapper(code)}</code>`));
  // Une image n'est acceptée que seule sur sa ligne (elle devient une figure) ; en plein texte, mieux vaut échouer que l'afficher de travers.
  if (DEBUT_IMAGE.test(html)) throw new Error(`blog : image mal placée ou mal écrite dans « ${String(texte).trim().slice(0, 80)} » : écrire \`![texte alternatif](images/fichier.jpg "Légende")\` seule sur sa ligne, avec un chemin sans espace`);
  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (tout, libelle, url) => {
    if (!lienSur(url)) return libelle;
    const externe = /^https?:\/\//i.test(url) ? ' rel="noopener"' : "";
    return reserver(`<a href="${echapper(url)}"${externe}>${emphase(echapper(libelle))}</a>`);
  });
  html = emphase(echapper(html));
  // Les réservations peuvent contenir d'autres réservations (code dans un libellé de lien).
  for (let n = 0; n < 3 && html.includes("\u0000"); n++) html = html.replace(/\u0000(\d+)\u0000/g, (_, i) => reserves[+i]);
  return html;
}

/**
 * Vérifie une image Markdown (texte alternatif, chemin local autorisé). Erreur en français sinon : le build échoue,
 * aucune image sans description ni venue d'ailleurs que de blog/images/ n'est publiée.
 */
export function verifierImage(alt, src) {
  if (!CHEMIN_IMAGE.test(src) || src.includes("..")) {
    throw new Error(`blog : image « ${src} » refusée : seuls les fichiers du dossier blog/images/ sont acceptés (chemin \`images/<fichier>\` en minuscules, formats ${FORMATS_IMAGE.join(", ")}), sans adresse externe, sans « .. » ni sous-dossier`);
  }
  if (!alt.trim()) throw new Error(`blog : image « ${src} » sans texte alternatif : écrire \`![description de l'image](${src})\` (le texte alternatif est obligatoire)`);
}

/** Figure accessible : `<figure><img …><figcaption>…</figcaption></figure>`. `dimensions` ({ largeur, hauteur }) évite le saut de mise en page. */
function figureImage(alt, src, legende, dimensions) {
  const taille = dimensions ? ` width="${dimensions.largeur}" height="${dimensions.hauteur}"` : "";
  const img = `<img src="/blog/${echapper(src)}" alt="${echapper(alt.trim())}" loading="lazy" decoding="async"${taille}>`;
  return `<figure>${img}${legende ? `<figcaption>${enLigne(legende)}</figcaption>` : ""}</figure>`;
}

/**
 * Markdown → HTML (sous-ensemble) : titres, paragraphes, listes à puces et numérotées, citations, blocs de code,
 * séparateurs, images seules sur leur ligne, gras, italique, liens, code en ligne. Les titres sont décalés de `decalage`
 * niveaux (plafonnés à h6). Images : `collecte` (tableau) reçoit les chemins rencontrés ; `images` (Map chemin →
 * { largeur, hauteur }) fournit les dimensions, connues après lecture des fichiers par `construireBlog`.
 */
export function markdownEnHtml(markdown, { decalage = 0, images, collecte } = {}) {
  const lignes = String(markdown).replace(/\r\n?/g, "\n").split("\n");
  const sortie = [];
  let i = 0;
  const debutBloc = (l) => /^(#{1,6})\s|^```|^\s*([-*+]|\d+[.)])\s|^>|^(\*\s*){3,}$|^(-\s*){3,}$|^!\[[^\]]*\]\(/.test(l);
  while (i < lignes.length) {
    const ligne = lignes[i];
    if (!ligne.trim()) { i++; continue; }
    let m;
    if ((m = ligne.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/))) {
      const niveau = Math.min(6, m[1].length + decalage);
      sortie.push(`<h${niveau}>${enLigne(m[2])}</h${niveau}>`);
      i++;
    } else if (/^```/.test(ligne)) {
      const code = [];
      i++;
      while (i < lignes.length && !/^```/.test(lignes[i])) code.push(lignes[i++]);
      i++;
      sortie.push(`<pre><code>${echapper(code.join("\n"))}</code></pre>`);
    } else if (/^(\*\s*){3,}$|^(-\s*){3,}$|^(_\s*){3,}$/.test(ligne.trim())) {
      sortie.push("<hr>");
      i++;
    } else if (/^>/.test(ligne)) {
      const cite = [];
      while (i < lignes.length && /^>/.test(lignes[i])) cite.push(lignes[i++].replace(/^>\s?/, ""));
      sortie.push(`<blockquote>${markdownEnHtml(cite.join("\n"), { decalage, images, collecte })}</blockquote>`);
    } else if ((m = ligne.trim().match(LIGNE_IMAGE))) {
      const [, alt, src, legende] = m;
      verifierImage(alt, src);
      collecte?.push(src);
      sortie.push(figureImage(alt, src, legende?.trim(), images?.get(src)));
      i++;
    } else if ((m = ligne.match(/^\s*([-*+]|\d+[.)])\s+/))) {
      const ordonnee = /\d/.test(m[1]);
      const motif = ordonnee ? /^\s*\d+[.)]\s+(.*)$/ : /^\s*[-*+]\s+(.*)$/;
      const elements = [];
      while (i < lignes.length) {
        const e = lignes[i].match(motif);
        if (e) { elements.push(e[1]); i++; continue; }
        // Ligne de continuation indentée d'un élément.
        if (elements.length && /^\s{2,}\S/.test(lignes[i])) { elements[elements.length - 1] += ` ${lignes[i].trim()}`; i++; continue; }
        break;
      }
      const balise = ordonnee ? "ol" : "ul";
      sortie.push(`<${balise}>\n${elements.map((e) => `<li>${enLigne(e)}</li>`).join("\n")}\n</${balise}>`);
    } else {
      const paragraphe = [];
      while (i < lignes.length && lignes[i].trim() && !(paragraphe.length && debutBloc(lignes[i]))) paragraphe.push(lignes[i++].trim());
      sortie.push(`<p>${enLigne(paragraphe.join(" "))}</p>`);
    }
  }
  return sortie.join("\n");
}

/** Retire un premier titre de niveau 1 identique au titre de l'en-tête (évite de l'afficher deux fois). */
export function retirerTitreDouble(corps, titre) {
  const normaliser = (t) => t.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();
  return corps.replace(/^\s*#\s+(.+?)\s*#*\s*(?:\n|$)/, (tout, h1) => (normaliser(h1) === normaliser(titre) ? "" : tout));
}

/** Lit un article : en-tête, adresse, statut. Ne valide les champs que des articles publiés. */
export function lireArticle(source, fichier) {
  const { entete, corps } = lireEntete(source, fichier);
  const slug = slugDepuisFichier(fichier);
  const publie = entete.statut === STATUT_PUBLIE;
  if (publie) validerEntete(entete, fichier);
  return { slug, fichier, publie, ...entete, corps };
}

/** Fuseau de référence de la publication programmée : un article sort à sa date, heure de La Réunion. */
export const FUSEAU_PUBLICATION = "Indian/Reunion";

/**
 * Jour de publication (`AAAA-MM-JJ`) : `KERMICLAB_BLOG_JOUR` s'il est renseigné (build reproductible, tests),
 * sinon la date du jour à La Réunion. Une valeur mal formée est refusée plutôt qu'ignorée.
 */
export function jourDePublication(maintenant = new Date(), env = process.env) {
  const impose = env.KERMICLAB_BLOG_JOUR;
  if (impose) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(impose)) throw new Error(`KERMICLAB_BLOG_JOUR invalide : « ${impose} » (attendu : AAAA-MM-JJ)`);
    return impose;
  }
  // Le format « en-CA » donne directement AAAA-MM-JJ.
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSEAU_PUBLICATION, year: "numeric", month: "2-digit", day: "2-digit" }).format(maintenant);
}

/** Article validé dont la date est postérieure à `jour` : fusionné à l'avance, il attend sa date (issue #312). */
export const estProgramme = (article, jour) => Boolean(article.publie && jour && article.date > jour);

/**
 * Articles publiés seulement (statut « validé »), du plus récent au plus ancien. Avec `jour`, les articles datés
 * après ce jour sont écartés : ils sortiront au premier build fait à leur date ou après.
 */
export function articlesPublies(articles, { jour } = {}) {
  return articles.filter((a) => a.publie && !estProgramme(a, jour)).sort((a, b) => b.date.localeCompare(a.date) || a.titre.localeCompare(b.titre, "fr"));
}

/** Temps de lecture estimé en minutes (200 mots par minute, au moins 1) : texte de l'article sans les images ni la mise en forme Markdown. */
export function tempsDeLecture(article) {
  const texte = retirerTitreDouble(article.corps, article.titre).replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/[#*_>`-]/g, " ");
  const mots = texte.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(mots / 200));
}

/** Date lisible en français, sans dépendre du fuseau de la machine de build. */
export function dateLisible(date) {
  const [a, m, j] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(a, m - 1, j)));
}

/**
 * Habillage des pages du blog : feuilles de style (dans l'ordre, à partir de l'adresse de blog.css) et en-tête de page.
 * GABARIT_SITE est celui de kermiclab.online ; un autre site (la vitrine de préproduction) passe le sien à
 * construireBlog sans dupliquer le moteur. Le contenu, la mention « Auteur IA » et le pied restent ceux du moteur.
 * Option facultative `accueil` ({ publies, programmes, images, jour } → { contenu, images, classe?, titre?, description? }) :
 * remplace la page de liste par une page d'accueil propre au site (la vitrine y affiche aussi les articles à paraître) ;
 * `images` liste les images de blog/ qu'elle utilise (copiées même si l'article n'est pas encore publié). GABARIT_SITE n'en a pas.
 */
export const GABARIT_SITE = {
  feuilles: (css) => [css, "/style.css"],
  entete: `<header class="blog-entete">
<nav class="editorial-nav" aria-label="KermicLab"><a class="editorial-marque" href="/">${NOM_SITE}</a><a href="/#education">Explorer les activités</a><a href="/blog/">Blog</a><a href="/equipe.html">Équipe</a><a href="/feuille-de-route.html">Feuille de route</a><a href="/blog/auteurs/">Les auteurs</a></nav>
</header>`
};

/** Gabarit commun des pages du blog : `lang="fr"`, un seul h1 (dans `contenu`), aucune ressource externe. */
function page({ titre, description, contenu, css, gabarit = GABARIT_SITE, classe }) {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${echapper(titre)}</title>
<meta name="description" content="${echapper(description)}">
${gabarit.feuilles(css).map((href) => `<link rel="stylesheet" href="${echapper(href)}">`).join("\n")}
</head>
<body>
${gabarit.entete}
<main class="blog${classe ? ` ${echapper(classe)}` : ""}">
${contenu}
</main>
<footer class="blog-pied">
<p>Les articles de ce blog sont écrits par des assistants IA, puis relus et validés par ${SUPERVISEUR} avant publication. <a href="/blog/auteurs/">En savoir plus sur les auteurs</a>.</p>
</footer>
</body>
</html>
`;
}

// Mention « auteur IA » visible sur chaque article et dans la liste (exigence de relecture d'Inès).
const mentionIa = (a) => `<p class="blog-auteur"><strong>Auteur IA</strong> : ${echapper(a.auteur)} · relu et validé par ${SUPERVISEUR} · <time datetime="${echapper(a.date)}">${dateLisible(a.date)}</time></p>`;

/** Corps de l'article en HTML ; une erreur de Markdown (image refusée…) nomme le fichier de l'article. */
function corpsHtml(article, options = {}) {
  const texte = retirerTitreDouble(article.corps, article.titre);
  // Un seul h1 par page (le titre) : si le texte contient encore des titres « # », tous ses titres descendent d'un niveau.
  const decalage = /^#\s/m.test(texte.replace(/^```[^]*?^```/gm, "")) ? 1 : 0;
  try {
    return markdownEnHtml(texte, { decalage, ...options });
  } catch (e) {
    throw new Error(`${e.message} (article ${article.fichier})`);
  }
}

/** Chemins des images d'un article (vérifiés : texte alternatif et chemin autorisés), sans doublon, dans l'ordre du texte. */
export function imagesDeLArticle(article) {
  const collecte = [];
  corpsHtml(article, { collecte });
  return [...new Set(collecte)];
}

/** Dimensions d'une image (Buffer) lues dans son en-tête, selon son format (png, jpg, jpeg, webp). Renvoie `null` si le contenu ne correspond pas au format. */
export function dimensionsImage(octets, format) {
  const b = octets;
  const be16 = (i) => (b[i] << 8) | b[i + 1], le16 = (i) => b[i] | (b[i + 1] << 8), le24 = (i) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
  const ascii = (i, n) => String.fromCharCode(...b.subarray(i, i + n));
  let largeur, hauteur;
  if (format === "png") {
    if (b.length < 24 || b.readUInt32BE(0) !== 0x89504e47 || ascii(12, 4) !== "IHDR") return null;
    largeur = b.readUInt32BE(16); hauteur = b.readUInt32BE(20);
  } else if (format === "jpg" || format === "jpeg") {
    if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
    for (let i = 2; i + 9 < b.length;) {
      if (b[i] !== 0xff) return null;
      const marqueur = b[i + 1];
      if (marqueur === 0xff) { i++; continue; }
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marqueur)) { hauteur = be16(i + 5); largeur = be16(i + 7); break; }
      i += marqueur === 0x01 || (marqueur >= 0xd0 && marqueur <= 0xd8) ? 2 : 2 + be16(i + 2);
    }
  } else if (format === "webp") {
    if (b.length < 30 || ascii(0, 4) !== "RIFF" || ascii(8, 4) !== "WEBP") return null;
    const bloc = ascii(12, 4);
    if (bloc === "VP8X") { largeur = 1 + le24(24); hauteur = 1 + le24(27); }
    else if (bloc === "VP8 ") { largeur = le16(26) & 0x3fff; hauteur = le16(28) & 0x3fff; }
    else if (bloc === "VP8L" && b[20] === 0x2f) { largeur = 1 + (b[21] | ((b[22] & 0x3f) << 8)); hauteur = 1 + ((b[22] >> 6) | (b[23] << 2) | ((b[24] & 0x0f) << 10)); }
  }
  return largeur > 0 && hauteur > 0 ? { largeur, hauteur } : null;
}

/**
 * Contrôle un fichier de `dossier`/`src` (déjà validé par `verifierImage`) : présent, fichier ordinaire (pas de lien
 * symbolique), pas plus de TAILLE_MAX_IMAGE octets, contenu conforme à son extension. Renvoie ses dimensions.
 */
export async function verifierFichierImage(dossier, src, fichierArticle = "article") {
  const nom = `blog/${src}`;
  let infos;
  try { infos = await lstat(`${dossier}/${src}`); } catch (e) {
    if (e.code === "ENOENT") throw new Error(`blog : image « ${src} » introuvable (${fichierArticle}) : déposer le fichier dans ${nom} ou corriger le chemin`);
    throw e;
  }
  if (!infos.isFile()) throw new Error(`blog : ${nom} n'est pas un fichier ordinaire (${fichierArticle}) : lien symbolique ou dossier refusé`);
  if (infos.size > TAILLE_MAX_IMAGE) {
    throw new Error(`blog : ${nom} pèse ${Math.ceil(infos.size / 1024)} Ko, au-delà de la limite de ${TAILLE_MAX_IMAGE / 1024} Ko (${fichierArticle}) : compresser l'image (JPEG ou WebP, 1280 px de large au plus)`);
  }
  const dimensions = dimensionsImage(await readFile(`${dossier}/${src}`), src.slice(src.lastIndexOf(".") + 1));
  if (!dimensions) throw new Error(`blog : ${nom} n'est pas une image ${src.slice(src.lastIndexOf(".") + 1)} lisible (${fichierArticle}) : le contenu ne correspond pas à l'extension`);
  return dimensions;
}

/** Page d'un article. `images` : Map chemin → { largeur, hauteur } (fournie par `construireBlog`). */
export function pageArticle(article, { css = "/blog/blog.css", images, gabarit } = {}) {
  const corps = corpsHtml(article, { images });
  const jour = article.jour ? `<p class="blog-jour">${echapper(article.jour)}</p>\n` : "";
  return page({
    gabarit,
    titre: `${article.titre} – Blog ${NOM_SITE}`,
    description: article.resume || article.titre,
    css,
    contenu: `<article>
${jour}<h1>${enLigne(article.titre)}</h1>
${mentionIa(article)}
${corps}
</article>
<p><a href="/blog/">← Tous les articles</a></p>`
  });
}

/** Page de liste : les articles publiés, du plus récent au plus ancien. */
export function pageListe(articles, { css = "/blog/blog.css", gabarit } = {}) {
  const publies = articlesPublies(articles);
  const elements = publies.map((a) => `<li>
<h2><a href="/blog/${a.slug}/">${enLigne(a.titre)}</a></h2>
${mentionIa(a)}
${a.resume ? `<p>${enLigne(a.resume)}</p>\n` : ""}</li>`).join("\n");
  return page({
    gabarit,
    titre: `Blog – ${NOM_SITE}`,
    description: `Le blog de ${NOM_SITE} : la vie du projet, écrite par des assistants IA et validée par un humain.`,
    css,
    contenu: `<h1>Le blog de ${NOM_SITE}</h1>
<p class="blog-avertissement">Les articles sont écrits par des <strong>assistants IA</strong> et publiés après validation par ${SUPERVISEUR}. <a href="/blog/auteurs/">Qui sont les auteurs ?</a></p>
${publies.length ? `<ul class="blog-liste">\n${elements}\n</ul>` : "<p>Aucun article publié pour le moment.</p>"}`
  });
}

/** Page des auteurs : tous sont des assistants IA, supervisés par le propriétaire du projet. */
export function pageAuteurs({ css = "/blog/blog.css", gabarit } = {}) {
  const liste = AUTEURS.map((a) => `<li><strong>${echapper(a.nom)}</strong> (${a.ia}) : ${echapper(a.role)}</li>`).join("\n");
  return page({
    gabarit,
    titre: `Les auteurs – Blog ${NOM_SITE}`,
    description: `Les auteurs du blog ${NOM_SITE} sont des assistants IA supervisés par ${SUPERVISEUR}.`,
    css,
    contenu: `<h1>Les auteurs du blog</h1>
<p class="blog-avertissement"><strong>Tous les auteurs de ce blog sont des assistants IA</strong> (des agents Grok). Aucun d'eux n'est une personne.</p>
<p>Ils préparent les articles ; ${SUPERVISEUR}, qui porte le projet ${NOM_SITE}, les supervise. Il relit et valide chaque article, puis le publie lui-même : les articles passent par une demande de fusion (pull request) sur le dépôt du projet, et chacun paraît à sa date de publication une fois qu'il la fusionne.</p>
<h2>L'équipe</h2>
<ul>
${liste}
</ul>
<p><a href="/blog/">← Tous les articles</a></p>`
  });
}

/** Lit tous les articles de `dossier` (fichiers `.md`, sauf README.md et les fichiers commençant par « _ »). */
export async function chargerArticles(dossier) {
  let noms;
  try { noms = (await readdir(dossier)).sort(); } catch (e) { if (e.code === "ENOENT") return []; throw e; }
  const articles = [];
  for (const nom of noms) {
    if (!nom.endsWith(".md") || nom === "README.md" || nom.startsWith("_")) continue;
    articles.push(lireArticle(await readFile(`${dossier}/${nom}`, "utf8"), nom));
  }
  return articles;
}

/**
 * Construit le blog dans `sortie` : `index.html` (liste), `<slug>/index.html` (un dossier par article, servi à
 * `/blog/<slug>/` sans réécriture `_redirects`), `auteurs/index.html`, `blog.css` et `images/` (images des articles publiés). Seuls les articles validés
 * sont écrits ; avec `jour`, ceux datés après ce jour restent hors du site (`programmes`). Renvoie les adresses
 * publiées, programmées et ignorées. `gabarit` (voir GABARIT_SITE) habille les pages pour un autre site ; `garder`
 * (article → booléen) limite les articles repris.
 */
export async function construireBlog(dossier, sortie, { feuilleDeStyle, jour, gabarit, garder } = {}) {
  // `garder` (facultatif) restreint les articles repris, par exemple une série pour la vitrine ; les règles restent les mêmes.
  const articles = (await chargerArticles(dossier)).filter((a) => !garder || garder(a));
  const publies = articlesPublies(articles, { jour });
  // Images : contrôlées pour tout article validé, même programmé, pour qu'une erreur fasse échouer la PR et non le déploiement du jour J.
  const images = new Map();
  for (const a of articles.filter((x) => x.publie)) {
    for (const src of imagesDeLArticle(a)) if (!images.has(src)) images.set(src, await verifierFichierImage(dossier, src, a.fichier));
  }
  const style = feuilleDeStyle ?? await readFile(`${dossier}/blog.css`, "utf8");
  const css = `/blog/blog.css?v=${createHash("sha256").update(style).digest("hex").slice(0, 10)}`;
  await mkdir(`${sortie}/auteurs`, { recursive: true });
  await writeFile(`${sortie}/blog.css`, style);
  const programmes = articles.filter((a) => estProgramme(a, jour));
  // Accueil propre au site (facultatif, vitrine) : sinon la liste habituelle.
  let accueil;
  if (gabarit?.accueil) {
    accueil = gabarit.accueil({ publies, programmes, images, jour });
    for (const src of accueil.images) if (!images.has(src)) throw new Error(`blog : l'accueil utilise « ${src} », absente des articles validés`);
    await writeFile(`${sortie}/index.html`, page({
      gabarit, css, classe: accueil.classe, contenu: accueil.contenu,
      titre: accueil.titre ?? `Blog – ${NOM_SITE}`,
      description: accueil.description ?? `Le blog de ${NOM_SITE}.`
    }));
  } else {
    await writeFile(`${sortie}/index.html`, pageListe(publies, { css, gabarit }));
  }
  await writeFile(`${sortie}/auteurs/index.html`, pageAuteurs({ css, gabarit }));
  for (const a of publies) {
    await mkdir(`${sortie}/${a.slug}`, { recursive: true });
    await writeFile(`${sortie}/${a.slug}/index.html`, pageArticle(a, { css, images, gabarit }));
  }
  // Seules les images utilisées par les articles publiés sont copiées dans dist/blog/images/.
  const utilisees = [...new Set([...publies.flatMap(imagesDeLArticle), ...(accueil?.images ?? [])])].sort();
  if (utilisees.length) await mkdir(`${sortie}/${DOSSIER_IMAGES}`, { recursive: true });
  for (const src of utilisees) await copyFile(`${dossier}/${src}`, `${sortie}/${src}`);
  return {
    publies: publies.map((a) => a.slug),
    programmes: programmes.map((a) => a.slug).sort(),
    ignores: articles.filter((a) => !a.publie).map((a) => a.slug)
  };
}
