// Section /blog/ de la vitrine de préproduction : reprend le moteur du blog (scripts/lib/blog.mjs) et ses règles
// (statut « validé », date de publication, KERMICLAB_BLOG_JOUR, contrôle des images), habillé aux couleurs de la vitrine.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { SERIE_VITRINE, construireBlog, jourDePublication } from "../scripts/lib/blog.mjs";
import { accueilVitrine } from "./blog-accueil.mjs";

/** Articles repris par la vitrine : la série « Village volcanique », du 16 au 20 décembre 2026 (liste dans scripts/lib/blog.mjs). */
export { SERIE_VITRINE };

/**
 * Textes et images de l'accueil du blog (/blog/), à modifier ici. L'accroche et la couverture de chaque carte se règlent
 * dans l'en-tête de l'article (`accroche:`, `couverture:`). Toutes les images viennent de blog/images/ (celles des articles).
 * Avant la date d'un épisode, sa carte et sa vignette restent visibles, sans lien ; le bouton du bandeau n'apparaît qu'à la parution.
 */
export const ACCUEIL_VITRINE = {
  surtitre: "Série · 16 → 20 décembre",
  titre: "Bienvenue au Village volcanique",
  sousTitre: "Cinq épisodes pour découvrir notre prototype de jeu en 3D, au pied d'un volcan de La Réunion.",
  bouton: "Commencer par l'épisode 1",
  mention: "Les articles sont écrits par des assistants IA et relus avant publication.",
  // Image du bandeau : la photo du village (sans interface). Emplacement réservé à un futur clip muet en boucle :
  // le bandeau est un bloc `.serie-media` qui contient l'image ; un `<video muted loop playsinline poster="…">`
  // pourra la remplacer là (la feuille `blog-vitrine.css` prévoit déjà `.serie-media video`), sans toucher au reste.
  image: "images/v3-a-village.jpg",
  titreEpisodes: "Les cinq épisodes",
  titreVillage: "Dans le village",
  vignettes: [
    { episode: 1, image: "images/v1-b-sac.jpg", legende: "Le sac de Noa" },
    { episode: 2, image: "images/v2-c-lisiere-lila.jpg", legende: "Lila, à la lisière de la forêt", cadrage: "cadrage-gauche" },
    { episode: 5, image: "images/v5-b-anglais.jpg", legende: "Aussi en anglais" }
  ],
  encadre: {
    titre: "Un prototype, pas encore un jeu fini",
    texte: "Le Village volcanique est en cours de construction. Ta progression reste dans ton navigateur, sans compte ni traceur."
  }
};

/** En-tête des pages du blog : celui de la vitrine (logo vers /showcase/), sobre. */
export const GABARIT_VITRINE = {
  accueil: accueilVitrine(ACCUEIL_VITRINE, SERIE_VITRINE),
  feuilles: (css) => ["/showcase/vitrine.css", css],
  entete: `<header class="wrap top">
  <a class="brand" href="/showcase/" aria-label="KermicLab, vitrine"><span aria-hidden="true">K</span>KermicLab</a>
  <nav aria-label="Navigation du blog"><a href="/showcase/">La vitrine</a><a href="/blog/">Blog</a><a href="/blog/auteurs/">Les auteurs</a></nav>
</header>`
};

/**
 * Construit le blog de la vitrine dans `sortie` (dist/blog). `jour` : jour de publication (par défaut
 * KERMICLAB_BLOG_JOUR, sinon la date du jour à La Réunion) ; un article daté après ce jour reste hors du site.
 */
export async function construireBlogVitrine(depot, sortie, { jour = jourDePublication() } = {}) {
  const dossier = join(depot, "blog");
  const style = [
    await readFile(join(dossier, "blog.css"), "utf8"),
    await readFile(join(depot, "vitrine", "blog-vitrine.css"), "utf8")
  ].join("\n");
  const serie = new Set(SERIE_VITRINE);
  const resultat = await construireBlog(dossier, sortie, {
    jour,
    feuilleDeStyle: style,
    gabarit: GABARIT_VITRINE,
    garder: (article) => serie.has(article.slug)
  });
  const manquants = SERIE_VITRINE.filter((slug) => ![...resultat.publies, ...resultat.programmes].includes(slug));
  if (manquants.length) throw new Error(`Vitrine : article(s) de la série absent(s) ou non validé(s) : ${manquants.join(", ")}`);
  return { ...resultat, jour };
}
