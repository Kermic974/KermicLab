// Hub Lia & 12 univers (ADR 0050, lot G) : les 12 sphères de la cartographie (referentiel/ontologie/spheres.json)
// rendues comme accès rapides de l'accueil. Module pur : chaque univers mène à un écran réel du site ; aucun univers
// n'existe seulement ici (le test unitaire compare cette liste au référentiel).

/** Univers → écran (data-nav) et ancre éventuelle ; « espaces » dépend du rôle. */
export const UNIVERS = Object.freeze([
  { id: "accueil", nav: "conversations" },
  { id: "professeurs", nav: "education", ancre: "equipe-professorale" },
  { id: "education", nav: "education", ancre: "catalogue" },
  { id: "cahiers", nav: "education", ancre: "ecran-cahiers" },
  { id: "harness", nav: "profil" },
  { id: "labs", nav: "labs" },
  { id: "metiers", nav: "metiers" },
  { id: "defis", nav: "defi" },
  { id: "jeux", nav: "jeux" },
  { id: "progression", nav: "progression" },
  { id: "espaces", nav: "compte" },
  { id: "gouvernance", nav: "apropos" }
]);

/**
 * Univers affichés pour un rôle : « Mes espaces » mène à l'Espace famille d'un parent, au suivi d'un professeur,
 * sinon au compte. `spheres` (référentiel) fournit couleur et numéro.
 */
export function universPour({ parent = false, professeur = false } = {}, spheres = []) {
  const parId = new Map(spheres.map((s) => [s.id, s]));
  return UNIVERS.map((u) => ({
    ...u,
    nav: u.id === "espaces" ? (professeur ? "suivi" : parent ? "espace-famille" : "compte") : u.nav,
    couleur: parId.get(u.id)?.couleur ?? null,
    num: parId.get(u.id)?.num ?? null
  }));
}

/** Les n fils de conversation les plus récents (résumés de web/conversations.js, déjà triés). */
export const conversationsRecentes = (resumes, n = 3) => (Array.isArray(resumes) ? resumes : [])
  .slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, n);
