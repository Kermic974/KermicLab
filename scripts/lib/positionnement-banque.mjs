// Banque des tests de positionnement (ADR 0048), produite par le build dans dist/positionnement.json : pour chaque
// notion, sa matière, son rang de niveau, ses classes, ses prérequis et les références de ses exercices corrigés ; les
// disciplines et métiers du référentiel (pour cibler un métier). Le contenu des questions reste dans
// dist/contenus/<id>.json, lu à la demande par le navigateur. Fonction pure et déterministe.
import { exercicesPositionnement } from "../../web/positionnement.js";

/** Rang scolaire d'une notion (du CP à la terminale), d'après ses niveaux du référentiel, sinon son niveau de navigation. */
const RANGS_NIVEAUX = { "cycle-2": 1, "cycle-3": 2, "cycle-4": 3, seconde: 4, premiere: 5, terminale: 6 };
const RANGS_NAVIGATION = { primaire: 1, college: 3, seconde: 4, premiere: 5, terminale: 6 };
const LYCEE = ["seconde", "premiere", "terminale"];

export function banquePositionnement({ maquettes, contenus, metiers, projection }) {
  const notions = {};
  for (const m of [...maquettes].sort((a, b) => a.id.localeCompare(b.id))) {
    const matiere = String(m.sujet ?? "").split("/")[0] || "autres";
    if (matiere === "jeux") continue;
    const classes = m.classes ?? (m.niveaux ?? []).filter((n) => LYCEE.includes(n));
    notions[m.id] = {
      titre: m.titre, matiere, rang: RANGS_NIVEAUX[m.niveaux?.[0]] ?? RANGS_NAVIGATION[m.niveau] ?? 9,
      ...(classes.length ? { classes } : {}), prerequis: (m.prerequis ?? []).filter((p) => p !== m.id),
      exercices: exercicesPositionnement(contenus.get(m.id))
    };
  }
  const slugDe = new Map(Object.entries(projection?.notions ?? {}).map(([slug, id]) => [id, slug]));
  const disciplines = {};
  for (const d of metiers?.disciplines ?? []) {
    const liste = (d.notions ?? []).map((n) => slugDe.get(n)).filter((id) => notions[id]);
    if (liste.length) disciplines[d.id] = { nom: d.nom, notions: [...new Set(liste)] };
  }
  const listeMetiers = {};
  for (const m of metiers?.metiers ?? []) {
    const ds = (m.disciplines ?? []).filter((d) => disciplines[d]);
    if (ds.length) listeMetiers[m.id] = { nom: m.nom, disciplines: ds };
  }
  return { v: 1, notions, disciplines, metiers: listeMetiers };
}
