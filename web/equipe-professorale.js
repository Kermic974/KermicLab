// Équipe professorale (ADR 0047, docs/chantiers/equipe-professorale.md) : logique pure, partagée par le build,
// `npm run check:equipe`, l'écran Éducation et la page /equipe. Phase 0 : aucun appel réseau ni modèle ; le
// périmètre d'un professeur est calculé à partir du catalogue (niveau, classes et matière des notions).

export const ETAPES = Object.freeze(["primaire", "college", "lycee"]);
export const CLASSES_PAR_ETAPE = Object.freeze({
  primaire: Object.freeze(["CP", "CE1", "CE2", "CM1", "CM2"]),
  college: Object.freeze(["6e", "5e", "4e", "3e"]),
  lycee: Object.freeze(["seconde", "premiere", "terminale"])
});
export const TAILLE_MAX_PORTRAIT = { svg: 8 * 1024, webp: 40 * 1024 };

/** Étape scolaire d'une classe ou d'un niveau du catalogue (« CP », « 6e », « college », « seconde »…), null sinon. */
export function etapeDe(niveau) {
  if (niveau === "primaire" || niveau === "college") return niveau;
  for (const etape of ETAPES) if (CLASSES_PAR_ETAPE[etape].includes(niveau)) return etape;
  return null;
}

/**
 * Erreurs de cohérence des fiches (liste vide si tout va bien), en plus du schéma JSON :
 * identifiants uniques, classes de la bonne étape, clé d'accroche et portrait nommés d'après l'identifiant.
 */
export function verifierFiches(fiches) {
  const erreurs = [];
  const vus = new Set();
  for (const f of fiches) {
    if (vus.has(f.id)) erreurs.push(`${f.id} : identifiant en double`);
    vus.add(f.id);
    const permises = CLASSES_PAR_ETAPE[f.etape] ?? [];
    for (const c of f.classes ?? []) if (!permises.includes(c)) erreurs.push(`${f.id} : classe ${c} hors de l'étape ${f.etape}`);
    if (f.accroche_cle_i18n !== `equipeAccroche_${f.id}`) erreurs.push(`${f.id} : clé d'accroche attendue equipeAccroche_${f.id}`);
    if (!new RegExp(`^equipe/${f.id}\\.(svg|webp)$`).test(f.portrait?.fichier ?? "")) erreurs.push(`${f.id} : portrait attendu equipe/${f.id}.svg ou .webp`);
    if (f.portrait?.origine === "dessin-vectoriel" && !f.portrait.fichier.endsWith(".svg")) erreurs.push(`${f.id} : un dessin vectoriel est un fichier .svg`);
    if (f.portrait?.origine && f.portrait.origine !== "dessin-vectoriel" && !(f.portrait.outil && f.portrait.date)) {
      erreurs.push(`${f.id} : un portrait ${f.portrait.origine} déclare son outil et sa date`);
    }
  }
  return erreurs;
}

/** Ordre des matières (celui de l'écran Éducation) : il range les professeurs du collège et du lycée. */
export const ORDRE_MATIERES = Object.freeze(["mathematiques", "francais", "histoire", "geographie", "emc", "philosophie", "ses", "svt", "physique-chimie", "technologie", "anglais", "arts-plastiques", "musique", "eps"]);
const rang = (f) => (f.etape === "primaire"
  ? CLASSES_PAR_ETAPE.primaire.indexOf(f.classes[0])
  : Math.min(...f.matieres.map((m) => { const i = ORDRE_MATIERES.indexOf(m); return i < 0 ? ORDRE_MATIERES.length : i; })));
const ordre = (f) => ETAPES.indexOf(f.etape) * 100 + rang(f);

/** Données publiées (dist/equipe-professorale.json) : ce que l'écran affiche, sans les consignes destinées au modèle. */
export function publier(fiches) {
  return {
    professeurs: [...fiches]
      .sort((a, b) => ordre(a) - ordre(b) || a.id.localeCompare(b.id))
      .map((f) => ({
        id: f.id, nom: f.nom, etape: f.etape, classes: [...f.classes], matieres: [...f.matieres],
        accroche: f.accroche_cle_i18n, portrait: f.portrait.fichier, origine: f.portrait.origine
      }))
  };
}

/** Une notion du registre (web/experiences.js) relève-t-elle de ce professeur ? */
export function couvre(prof, notion) {
  if (notion?.type !== "notion" || !prof.matieres.includes(notion.matiere)) return false;
  if (prof.etape === "primaire") return notion.niveau === "primaire" && (notion.classes ?? []).some((c) => prof.classes.includes(c));
  if (prof.etape === "college") return notion.niveau === "college";
  return prof.classes.includes(notion.niveau);
}

/** Notions du professeur, dans l'ordre du catalogue. */
export const notionsDuProfesseur = (prof, entrees) => entrees.filter((e) => couvre(prof, e));

/**
 * Professeurs à proposer en premier pour une classe ou un niveau choisi dans « Ma classe » : au primaire, celui de la
 * classe ; au collège et au lycée, ceux de l'étape qui enseignent dans cette classe. Liste vide sans classe connue.
 */
export function professeursDeLaClasse(professeurs, classe) {
  const etape = etapeDe(classe);
  if (!etape) return [];
  const generique = classe === etape;
  return professeurs.filter((p) => p.etape === etape && (generique || p.classes.includes(classe)));
}

const echapper = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const remplir = (modele, variables) => modele.replace(/\{(\w+)\}/g, (tout, nom) => (nom in variables ? String(variables[nom]) : tout));

/** Intitulé d'un professeur : « Lina, CM2 » au primaire, « Mathématiques, collège » ensuite. */
export function intitule(prof, textes) {
  const tx = (cle) => textes[cle] ?? cle;
  if (prof.etape === "primaire") return remplir(tx("equipeIntitulePrimaire"), { nom: prof.nom ?? "", classe: prof.classes.map((c) => tx(`niveau_${c}`)).join(", ") });
  return remplir(tx("equipeIntituleMatiere"), { matieres: prof.matieres.map((m) => tx(`matiere_${m}`)).join(", "), etape: tx(`equipeEtape_${prof.etape}`).toLowerCase() });
}

/** Clé de la mention sur l'origine des portraits : dessins seulement, ou au moins une image générée. */
export const mentionImage = (donnees) => (donnees.professeurs.every((p) => p.origine === "dessin-vectoriel") ? "equipeMentionDessin" : "equipeMentionGeneree");

/**
 * Section HTML statique de la page /equipe (sans JavaScript), générée au build depuis les fiches et une langue.
 * `niveauTitre` : niveau des titres des groupes (les cartes prennent le niveau suivant).
 */
export function sectionEquipeHtml(donnees, textes, { niveauTitre = 2, langue = "fr", id = "equipe-professorale" } = {}) {
  const tx = (cle) => echapper(textes[cle] ?? cle);
  const groupes = ETAPES.map((etape) => {
    const profs = donnees.professeurs.filter((p) => p.etape === etape);
    if (!profs.length) return "";
    const cartes = profs.map((p) => `    <li>
      <img src="${echapper(p.portrait)}" alt="" width="96" height="96" loading="lazy" decoding="async">
      <h${niveauTitre + 2}>${echapper(intitule(p, textes))}</h${niveauTitre + 2}>
      <p>${tx(p.accroche)}</p>
    </li>`).join("\n");
    return `  <h${niveauTitre + 1}>${tx(`equipeEtape_${etape}`)}</h${niveauTitre + 1}>
  <ul class="equipe-profs-cartes">
${cartes}
  </ul>`;
  }).join("\n");
  return `<section class="equipe-profs" id="${echapper(id)}" lang="${echapper(langue)}" aria-labelledby="${echapper(id)}-titre">
  <h${niveauTitre} id="${echapper(id)}-titre">${tx("equipeTitre")}</h${niveauTitre}>
  <p class="equipe-note">${tx("equipePresentation")} ${tx(mentionImage(donnees))}</p>
${groupes}
</section>`;
}

/** Identifiant de professeur acceptable dans une adresse (lien profond). */
export const ID_PROFESSEUR = /^prof-[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Professeur à proposer pour une notion ouverte : parmi ceux qui la couvrent, celui de « Ma classe » d'abord, sinon le
 * premier dans l'ordre de l'équipe. null si aucun ne la couvre.
 */
export function professeurDeLaNotion(professeurs, notion, classe = null) {
  const candidats = professeurs.filter((p) => couvre(p, notion));
  const deLaClasse = professeursDeLaClasse(candidats, classe);
  return deLaClasse[0] ?? candidats[0] ?? null;
}

/** Lien profond vers la fiche d'un professeur (phase 3 : recommandé par un enseignant à sa classe). */
export function lienProfesseur(base, id) {
  if (!ID_PROFESSEUR.test(id)) throw new Error("identifiant de professeur invalide");
  const url = new URL(base);
  url.search = `?professeur=${encodeURIComponent(id)}`;
  url.hash = "#education";
  return url.toString();
}

/** Professeur demandé par l'adresse (`?professeur=`), s'il existe ; null sinon. */
export function professeurDeLAdresse(search, professeurs) {
  const id = new URLSearchParams(search).get("professeur");
  return id && ID_PROFESSEUR.test(id) && professeurs.some((p) => p.id === id) ? id : null;
}
