// Relecture des activités (refonte S00, lot 1 ; migration 0019) : un parent ou un professeur accuse la relecture d'une
// activité qu'un élève de son périmètre a terminée, et l'élève voit qui l'a relue. Aucun texte n'est enregistré :
// l'origine, l'activité, l'élève, l'adulte et la date. Le réglage RELECTURES_ACTIVITES_ACTIVES, désactivé par défaut,
// ouvre la fonction ; désactivé, les routes répondent « introuvable » et les réponses ne portent aucune relecture.
import { lireConfiguration } from "./configuration.js";

/** La relecture des activités est-elle ouverte ? */
export const relecturesActives = (env) => lireConfiguration(env).RELECTURES_ACTIVITES_ACTIVES === true;

// Périmètre d'une relecture, repris de la préproduction : activité active de l'adulte, résultat terminé de l'élève,
// lien de famille ou de classe entre eux, et activité donnée à cet élève, à toute sa famille ou à sa classe.
const PERIMETRE = Object.freeze({
  famille: {
    eleve: "r.enfant_id", auteur: "a.parent_id",
    depuis: `FROM familles_activites a
      JOIN familles_resultats r ON r.activite_id = a.id AND r.termine = 1
      JOIN familles_liens l ON l.enfant_id = r.enfant_id AND l.parent_id = a.parent_id
      WHERE a.statut = 'active' AND (a.enfant_id IS NULL OR a.enfant_id = r.enfant_id)
        AND a.id = ? AND a.parent_id = ? AND r.enfant_id = ?`
  },
  professeur: {
    eleve: "r.eleve_id", auteur: "a.prof_id",
    depuis: `FROM professeurs_activites a
      JOIN professeurs_resultats r ON r.activite_id = a.id AND r.termine = 1
      JOIN professeurs_eleves l ON l.eleve_id = r.eleve_id AND l.prof_id = a.prof_id
      WHERE a.statut = 'active' AND (a.eleve_id = r.eleve_id OR (a.classe_id IS NOT NULL AND a.classe_id = l.classe_id))
        AND a.id = ? AND a.prof_id = ? AND r.eleve_id = ?`
  }
});

/**
 * Accuse la relecture d'une activité terminée par un élève du périmètre de l'adulte. Renvoie la date de relecture, ou
 * null si le travail n'est pas remis ou sort du périmètre. Relire à nouveau ne change pas la date.
 */
export async function relireActivite(env, origine, auteurId, activiteId, eleveId) {
  const p = PERIMETRE[origine];
  if (!p) return null;
  await env.DB.prepare(`INSERT INTO relectures_activites (origine, activite_id, eleve_id, auteur_id)
    SELECT ?, a.id, ${p.eleve}, ${p.auteur} ${p.depuis} ON CONFLICT DO NOTHING`)
    .bind(origine, activiteId, auteurId, eleveId).run();
  // Relecture lue dans le même périmètre : une relecture ancienne, hors périmètre aujourd'hui, n'est pas renvoyée.
  const ligne = await env.DB.prepare(`SELECT m.revu_le FROM (SELECT a.id AS activite_id, ${p.eleve} AS eleve_id, ${p.auteur} AS auteur_id ${p.depuis}) x
    JOIN relectures_activites m ON m.origine = ? AND m.activite_id = x.activite_id AND m.eleve_id = x.eleve_id AND m.auteur_id = x.auteur_id`)
    .bind(activiteId, auteurId, eleveId, origine).first();
  return ligne?.revu_le ?? null;
}

/** Relectures écrites par un adulte, par « activité:élève ». */
export async function relecturesDeLAuteur(env, origine, auteurId) {
  const { results } = await env.DB.prepare("SELECT activite_id, eleve_id, revu_le FROM relectures_activites WHERE origine = ? AND auteur_id = ?")
    .bind(origine, auteurId).all();
  return new Map((results ?? []).map((l) => [`${l.activite_id}:${l.eleve_id}`, l.revu_le]));
}

/** Relectures reçues par un élève, par activité (la plus récente si plusieurs adultes ont relu). */
export async function relecturesDeLEleve(env, origine, eleveId) {
  const { results } = await env.DB.prepare("SELECT activite_id, max(revu_le) AS revu_le FROM relectures_activites WHERE origine = ? AND eleve_id = ? GROUP BY activite_id")
    .bind(origine, eleveId).all();
  return new Map((results ?? []).map((l) => [l.activite_id, l.revu_le]));
}

/** La table existe-t-elle ? Les effacements restent possibles sur une base qui n'a pas encore la migration 0019. */
async function tableRelectures(env) {
  try {
    return !!(await env.DB.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'relectures_activites'").bind().first());
  } catch {
    return false;
  }
}

/** Effacement d'un compte : relectures dont il est l'élève ou l'adulte. */
export async function effacementRelecturesCompte(env, compteId) {
  return (await tableRelectures(env))
    ? [env.DB.prepare("DELETE FROM relectures_activites WHERE eleve_id = ? OR auteur_id = ?").bind(compteId, compteId)]
    : [];
}

/** Suppression d'une activité : ses relectures. */
export async function effacementRelecturesActivite(env, origine, activiteId) {
  return (await tableRelectures(env))
    ? [env.DB.prepare("DELETE FROM relectures_activites WHERE origine = ? AND activite_id = ?").bind(origine, activiteId)]
    : [];
}

/** Fin d'un lien (enfant détaché, élève retiré ou parti) : relectures de cet adulte pour cet élève. */
export async function effacementRelecturesLien(env, origine, auteurId, eleveId) {
  return (await tableRelectures(env))
    ? [env.DB.prepare("DELETE FROM relectures_activites WHERE origine = ? AND auteur_id = ? AND eleve_id = ?").bind(origine, auteurId, eleveId)]
    : [];
}

/**
 * Suppression d'une classe : relectures de ses activités, et celles du professeur pour les élèves de la classe, dont le
 * lien prend fin. À placer avant les suppressions des activités et des affiliations dans le même lot.
 */
export async function effacementRelecturesClasse(env, profId, classeId) {
  return (await tableRelectures(env))
    ? [env.DB.prepare(`DELETE FROM relectures_activites WHERE origine = 'professeur' AND (
        activite_id IN (SELECT id FROM professeurs_activites WHERE classe_id = ?)
        OR (auteur_id = ? AND eleve_id IN (SELECT eleve_id FROM professeurs_eleves WHERE classe_id = ? AND prof_id = ?)))`)
      .bind(classeId, profId, classeId, profId)]
    : [];
}
