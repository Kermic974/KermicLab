// Section /blog/ de la vitrine de préproduction : reprend le moteur du blog (scripts/lib/blog.mjs) et ses règles
// (statut « validé », date de publication, KERMICLAB_BLOG_JOUR, contrôle des images), habillé aux couleurs de la vitrine.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { construireBlog, jourDePublication } from "../scripts/lib/blog.mjs";

/** Articles repris par la vitrine : la série « Village volcanique », du 16 au 20 décembre 2026. */
export const SERIE_VITRINE = [
  "2026-12-16-v1-bienvenue-au-village-volcanique",
  "2026-12-17-v2-trois-quetes-trois-competences",
  "2026-12-18-v3-pourquoi-un-jeu-ancre-dans-un-territoire",
  "2026-12-19-v4-les-coulisses-d-un-prototype",
  "2026-12-20-v5-le-village-volcanique-pour-les-parents-et-les-profs"
];

/** En-tête des pages du blog : celui de la vitrine (logo vers /showcase/), sobre. */
export const GABARIT_VITRINE = {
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
