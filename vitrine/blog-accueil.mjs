// Page d'accueil du blog de la vitrine (/blog/) : bandeau de la série, une carte par épisode, bande « Dans le village »
// et encadré de fin. Texte et choix d'images : ACCUEIL_VITRINE dans vitrine/blog.mjs ; accroche et couverture de chaque
// carte : champs `accroche:` et `couverture:` de l'en-tête de l'article (sinon chapô `resume:`, première image).
// Règle de date : avant la date de publication, la carte (ou la vignette) reste visible mais n'a ni lien ni page.
import { dateLisible, echapper, enLigne, imagesDeLArticle, tempsDeLecture } from "../scripts/lib/blog.mjs";

const jjmm = (date) => `${date.slice(8, 10)}/${date.slice(5, 7)}`;
const cheminImage = (nom) => (nom.startsWith("images/") ? nom : `images/${nom}`);
const LIGNE_IMAGE = /^!\[([^\]]*)\]\(\s*(\S+?)(?:\s+"[^"]*")?\s*\)$/gm;

/** Texte alternatif de chaque image des articles : Map « images/x.jpg » → description (celle de l'article). */
function textesAlternatifs(articles) {
  const alts = new Map();
  for (const a of articles) for (const [, alt, src] of a.corps.matchAll(LIGNE_IMAGE)) if (!alts.has(src)) alts.set(src, alt.trim());
  return alts;
}

/** Balise <img> : dimensions réelles (pas de saut de mise en page), chargement différé sauf pour l'image du bandeau. */
function img(src, { alt = "", dimensions, prioritaire = false, classe }) {
  const taille = dimensions ? ` width="${dimensions.largeur}" height="${dimensions.hauteur}"` : "";
  const chargement = prioritaire ? ' fetchpriority="high"' : ' loading="lazy"';
  return `<img${classe ? ` class="${echapper(classe)}"` : ""} src="/blog/${echapper(src)}" alt="${echapper(alt)}"${chargement} decoding="async"${taille}>`;
}

/** Fabrique la fonction `accueil` attendue par le gabarit de la vitrine (voir GABARIT_SITE dans scripts/lib/blog.mjs). */
export function accueilVitrine(config, serie) {
  return ({ publies, programmes, images, jour }) => {
    const tous = [...publies, ...programmes];
    const parSlug = new Map(tous.map((a) => [a.slug, a]));
    const episodes = serie.map((slug) => parSlug.get(slug)).filter(Boolean).sort((a, b) => a.date.localeCompare(b.date) || a.slug.localeCompare(b.slug));
    const paru = (a) => !a.date || a.date <= jour;
    const alts = textesAlternatifs(tous);
    const utilisees = new Set([config.image]);
    const total = episodes.length;
    const premier = episodes[0];

    const dimensions = (src) => {
      const d = images.get(src);
      if (!d) throw new Error(`blog : image d'accueil « ${src} » absente des articles validés`);
      return d;
    };
    const imageEntree = (src) => { dimensions(src); utilisees.add(src); return src; };

    // Bandeau : un seul h1. Le bouton ne mène à l'épisode 1 qu'une fois paru ; avant, simple mention de la date.
    const bouton = premier && paru(premier)
      ? `<a class="serie-bouton" href="/blog/${premier.slug}/">${echapper(config.bouton)}</a>`
      : `<p class="serie-bouton serie-bouton-attente">Premier épisode le ${premier ? jjmm(premier.date) : ""}</p>`;
    const bandeau = `<section class="serie" aria-labelledby="serie-titre">
<div class="serie-media">${img(config.image, { alt: alts.get(config.image) ?? config.alt, dimensions: dimensions(config.image), prioritaire: true })}</div>
<div class="serie-texte">
<p class="serie-surtitre">${echapper(config.surtitre)}</p>
<h1 id="serie-titre">${echapper(config.titre)}</h1>
<p class="serie-sous-titre">${echapper(config.sousTitre)}</p>
${bouton}
</div>
</section>
<p class="blog-avertissement">${echapper(config.mention)} <a href="/blog/auteurs/">Qui sont les auteurs ?</a></p>`;

    // Cartes. Image de couverture décorative (alt vide) : le titre juste à côté, dans le même lien, nomme déjà la carte.
    const cartes = episodes.map((a, i) => {
      const couverture = imageEntree(cheminImage(a.couverture || imagesDeLArticle(a)[0]));
      const accroche = a.accroche || a.resume || "";
      const auteur = echapper(a.auteur.split(",")[0].trim());
      const meta = `<p class="carte-meta">Épisode ${i + 1}/${total} · ${tempsDeLecture(a)} min de lecture${paru(a) ? ` · <time datetime="${echapper(a.date)}">${dateLisible(a.date)}</time>` : ""}</p>`;
      const media = `<div class="carte-media">${img(couverture, { dimensions: dimensions(couverture) })}${paru(a) ? "" : `<p class="carte-badge">Paraît le <time datetime="${echapper(a.date)}">${jjmm(a.date)}</time></p>`}</div>`;
      const texte = `<p class="carte-accroche">${echapper(accroche)}</p>
<p class="carte-auteur"><strong>Auteur IA</strong> : ${auteur}</p>`;
      return paru(a)
        ? `<li class="carte"><article>${media}
<div class="carte-corps">
${meta}
<h3><a class="carte-lien" href="/blog/${a.slug}/">${enLigne(a.titre)}</a></h3>
${texte}
<p class="carte-cta" aria-hidden="true">Lire l'article →</p>
</div></article></li>`
        : `<li class="carte carte-attente"><article>${media}
<div class="carte-corps">
${meta}
<h3>${enLigne(a.titre)}</h3>
${texte}
</div></article></li>`;
    }).join("\n");

    // Bande « Dans le village » : chaque vignette renvoie à son épisode, une fois paru.
    const vignettes = config.vignettes.map((v) => {
      const a = parSlug.get(serie[v.episode - 1]);
      const src = imageEntree(cheminImage(v.image));
      const alt = alts.get(src);
      if (!alt) throw new Error(`blog : pas de texte alternatif pour la vignette « ${src} » (image absente des articles)`);
      const contenu = `${img(src, { alt, dimensions: dimensions(src), classe: v.cadrage })}<span class="vignette-episode">Épisode ${v.episode}${a && !paru(a) ? ` · paraît le ${jjmm(a.date)}` : ""}</span><span class="vignette-legende">${echapper(v.legende)}</span>`;
      return a && paru(a)
        ? `<li><a class="vignette" href="/blog/${a.slug}/">${contenu}</a></li>`
        : `<li><div class="vignette vignette-attente">${contenu}</div></li>`;
    }).join("\n");

    const contenu = `${bandeau}
<h2 class="accueil-titre">${echapper(config.titreEpisodes)}</h2>
<ol class="cartes">
${cartes}
</ol>
<h2 class="accueil-titre">${echapper(config.titreVillage)}</h2>
<ul class="village">
${vignettes}
</ul>
<aside class="encadre" aria-labelledby="encadre-titre">
<h2 id="encadre-titre">${echapper(config.encadre.titre)}</h2>
<p>${echapper(config.encadre.texte)}</p>
</aside>`;
    return { contenu, images: [...utilisees].sort(), classe: "blog-accueil", titre: `Blog – ${config.titre} – KermicLab`, description: config.sousTitre };
  };
}
