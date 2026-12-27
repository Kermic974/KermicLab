// Classification applicative (ADR 0053). La catégorie de navigation ADR 0039 reste celle de la fiche.
// Les cibles éditoriales de l'annexe S6 sont des candidates. Seules les cibles de partage explicites
// et résolues dans le catalogue servi permettent de présenter un bilan à un professeur.
function fiche(famille, intention, interaction, restitution, ciblesEditoriales, { academie = true, orthographe = false, cibles = [] } = {}) {
  const typesActivite = Object.freeze({
    partie: "manipulation",
    ...(academie ? { lecon: "guided-activity", revision: "exercise", defi: "exercise" } : {}),
    ...(orthographe ? { orthographe: "exercise" } : {})
  });
  return Object.freeze({
    famille, intention, interaction, restitution, statut: "review", difficulte: "grades-editoriaux-du-jeu",
    typePrincipal: typesActivite.partie, typesActivite, activites: Object.freeze(Object.keys(typesActivite)),
    ciblesEditoriales: Object.freeze(ciblesEditoriales), cibles: Object.freeze(cibles.map(Object.freeze))
  });
}

const lexique = "notion.francais.contraintes-lexicales";
export const JEUX = Object.freeze({
  "2048": fiche("nombres", "mobiliser", "fusion", "objectif",
    ["notion.jeux.fusion-de-tuiles", "notion.jeux.planification-sur-grille"], {
      academie: false,
      cibles: [{ id: "notion.mathematiques.puissances", notion: "puissances", matiere: "mathematiques" }]
    }),
  belote: fiche("cartes", "pratiquer", "choix", "partie",
    ["notion.jeux.comptage-des-cartes", "notion.jeux.information-incomplete", "notion.jeux.plis-et-atouts"]),
  demineur: fiche("logique", "pratiquer", "grille", "partie",
    ["notion.jeux.deduction-par-contraintes", "notion.jeux.voisinage-sur-grille"]),
  echecs: fiche("strategie", "pratiquer", "deplacement", "partie",
    ["notion.jeux.deplacement-des-pieces-echecs", "notion.jeux.echec-mat-et-pat", "notion.jeux.tactiques-echecs"]),
  "mots-croises": fiche("langage", "consolider", "saisie", "grille", [lexique], { academie: false }),
  "mots-fleches": fiche("langage", "consolider", "saisie", "grille", [lexique]),
  pendu: fiche("langage", "consolider", "saisie", "mot", [lexique], { orthographe: true }),
  "poker-texas-holdem": fiche("cartes", "pratiquer", "choix", "manche",
    ["notion.jeux.hierarchie-des-mains-poker", "notion.jeux.information-incomplete"]),
  sudoku: fiche("logique", "pratiquer", "saisie", "grille",
    ["notion.jeux.deduction-par-contraintes", "notion.jeux.unicite-sur-grille"], { academie: false })
});

export const jeuConnu = (id) => typeof id === "string" && Object.hasOwn(JEUX, id);
export const classificationJeu = (id) => jeuConnu(id) ? structuredClone(JEUX[id]) : null;

export function jeuPourMatieres(id, matieres, matiereDe) {
  return jeuConnu(id) && Array.isArray(matieres) && typeof matiereDe === "function" &&
    JEUX[id].cibles.some((c) => matieres.includes(c.matiere) && matiereDe(c.notion) === c.matiere);
}
