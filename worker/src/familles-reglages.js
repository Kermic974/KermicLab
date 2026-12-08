// Réglages de l'enfant par son parent (refonte S00, lot 2 ; migration 0020). Pour chaque enfant rattaché, le parent
// garde ses préférences (nom d'affichage facultatif, durée habituelle d'une séance, façon de travailler) et règle le
// confort de lecture du compte de l'enfant (taille du texte, contraste renforcé, animations réduites), que l'application
// applique à l'enfant connecté. Une révision par ligne refuse une écriture concurrente (409), comme en préproduction.
// Le réglage REGLAGES_ENFANT_ACTIFS, désactivé par défaut, ouvre la fonction ; désactivé, les routes répondent
// « introuvable » et les réponses ne portent aucun réglage. La colonne `ia` (autorisation des fonctionnalités IA)
// reste à 0 : en préproduction, elle dépend de l'offre de l'enfant et arrive avec le lot des offres (migration 0023).
import { defaut, lireConfiguration } from "./configuration.js";
import { validerPseudo } from "../../web/profil.js";

/** Les réglages de l'enfant sont-ils ouverts ? */
export const reglagesEnfantActifs = (env) => lireConfiguration(env).REGLAGES_ENFANT_ACTIFS === true;

export const MODES_TRAVAIL = Object.freeze(["ensemble", "autonome", "alternance"]);
export const TAILLES_TEXTE = Object.freeze(["standard", "agrandi", "tres-grand"]);
const MODE_DEFAUT = "ensemble";
const RYTHME_PREFERE = 15;
const REVISION_MAX = 1_000_000;

/** Durées de séance proposées au parent, en minutes croissantes (registre FAMILLE_RYTHMES_MINUTES). */
export function rythmesAutorises(env) {
  const lire = (liste) => [...new Set(liste.map(Number).filter((n) => Number.isInteger(n) && n > 0))].sort((a, b) => a - b);
  const rythmes = lire(lireConfiguration(env).FAMILLE_RYTHMES_MINUTES ?? []);
  return rythmes.length ? rythmes : lire(defaut("FAMILLE_RYTHMES_MINUTES"));
}

const rythmeParDefaut = (rythmes) => (rythmes.includes(RYTHME_PREFERE) ? RYTHME_PREFERE : rythmes[0]);

/** Choix proposés au parent, envoyés avec le tableau de bord. */
export const choixReglages = (env) => ({ rythmes: rythmesAutorises(env), modes: MODES_TRAVAIL, textes: TAILLES_TEXTE });

const confortDe = (ligne) => ({
  texte: TAILLES_TEXTE.includes(ligne?.texte) ? ligne.texte : "standard",
  contraste: ligne?.contraste === 1,
  animations: ligne?.animations === 1
});

/** Réglages des enfants rattachés au parent, par identifiant d'enfant (valeurs par défaut tant que rien n'est gardé). */
export async function reglagesDesEnfants(env, parentId) {
  const rythmes = rythmesAutorises(env);
  const { results } = await env.DB.prepare(`SELECT l.enfant_id, p.revision AS revision_preferences, p.alias, p.rythme, p.mode,
      c.revision AS revision_confort, c.texte, c.contraste, c.animations
    FROM familles_liens l
    LEFT JOIN familles_preferences p ON p.parent_id = l.parent_id AND p.enfant_id = l.enfant_id
    LEFT JOIN familles_controles c ON c.parent_id = l.parent_id AND c.enfant_id = l.enfant_id
    WHERE l.parent_id = ?`).bind(parentId).all();
  return new Map((results ?? []).map((l) => [l.enfant_id, {
    preferences: {
      revision: l.revision_preferences ?? 0, alias: l.alias ?? "",
      rythme: l.rythme ?? rythmeParDefaut(rythmes), mode: MODES_TRAVAIL.includes(l.mode) ? l.mode : MODE_DEFAUT
    },
    confort: { revision: l.revision_confort ?? 0, ...confortDe(l) }
  }]));
}

/**
 * Confort de lecture appliqué à l'enfant connecté : le réglage le plus récent parmi ses parents, ou les valeurs par
 * défaut. Rien n'est renvoyé pour un compte qui n'est pas un enfant rattaché.
 */
export async function confortDeLEnfant(env, enfantId) {
  const ligne = await env.DB.prepare(`SELECT c.texte, c.contraste, c.animations FROM familles_liens l
    JOIN familles_controles c ON c.parent_id = l.parent_id AND c.enfant_id = l.enfant_id
    WHERE l.enfant_id = ? ORDER BY c.modifie DESC, c.parent_id LIMIT 1`).bind(enfantId).first();
  return confortDe(ligne);
}

const lienExiste = async (env, parentId, enfantId) =>
  !!(await env.DB.prepare("SELECT 1 AS ok FROM familles_liens WHERE parent_id = ? AND enfant_id = ?").bind(parentId, enfantId).first());

/** Corps attendu : exactement ces clés, et une révision entière. */
function corpsAttendu(corps, cles) {
  if (!corps || typeof corps !== "object" || Array.isArray(corps)) return false;
  if (Object.keys(corps).sort().join(",") !== [...cles].sort().join(",")) return false;
  return Number.isInteger(corps.revision) && corps.revision >= 0 && corps.revision < REVISION_MAX;
}

/**
 * Écrit une ligne de réglages avec sa révision : création à la révision 0, mise à jour si la révision lue est
 * toujours la bonne, et seulement tant que le lien de famille existe.
 * @returns {Promise<{ ok: true, revision: number } | { ok: false, code: string, statut: number }>}
 */
async function ecrire(env, { table, colonnes, valeurs }, parentId, enfantId, revision) {
  if (!(await lienExiste(env, parentId, enfantId))) return { ok: false, code: "introuvable", statut: 404 };
  const r = revision === 0
    ? await env.DB.prepare(`INSERT INTO ${table} (parent_id, enfant_id, revision, ${colonnes.join(", ")})
        SELECT parent_id, enfant_id, 1, ${colonnes.map(() => "?").join(", ")} FROM familles_liens WHERE parent_id = ? AND enfant_id = ?
        ON CONFLICT (parent_id, enfant_id) DO NOTHING`).bind(...valeurs, parentId, enfantId).run()
    : await env.DB.prepare(`UPDATE ${table} SET revision = revision + 1, ${colonnes.map((c) => `${c} = ?`).join(", ")}
        WHERE parent_id = ? AND enfant_id = ? AND revision = ?
          AND EXISTS (SELECT 1 FROM familles_liens WHERE parent_id = ? AND enfant_id = ?)`)
      .bind(...valeurs, parentId, enfantId, revision, parentId, enfantId).run();
  return r.meta?.changes === 1 ? { ok: true, revision: revision + 1 } : { ok: false, code: "reglages-conflit", statut: 409 };
}

/** Préférences du parent pour un enfant : `{ revision, alias, rythme, mode }` (alias vide : aucun). */
export async function enregistrerPreferences(env, parentId, enfantId, corps) {
  if (!corpsAttendu(corps, ["revision", "alias", "rythme", "mode"]) || typeof corps.alias !== "string"
    || !rythmesAutorises(env).includes(corps.rythme) || !MODES_TRAVAIL.includes(corps.mode)) {
    return { ok: false, code: "corps-invalide", statut: 400 };
  }
  // Le nom d'affichage suit les règles du prénom choisi au rattachement.
  let alias = null;
  if (corps.alias.trim()) {
    const p = validerPseudo(corps.alias);
    if (!p.ok) return { ok: false, code: `prenom-${p.erreur}`, statut: 400 };
    alias = p.pseudo;
  }
  const r = await ecrire(env, { table: "familles_preferences", colonnes: ["alias", "rythme", "mode"], valeurs: [alias, corps.rythme, corps.mode] },
    parentId, enfantId, corps.revision);
  return r.ok ? { ...r, preferences: { revision: r.revision, alias: alias ?? "", rythme: corps.rythme, mode: corps.mode } } : r;
}

/** Confort de lecture d'un enfant : `{ revision, texte, contraste, animations }` (animations : réduites si vrai). */
export async function enregistrerConfort(env, parentId, enfantId, corps) {
  if (!corpsAttendu(corps, ["revision", "texte", "contraste", "animations"]) || !TAILLES_TEXTE.includes(corps.texte)
    || typeof corps.contraste !== "boolean" || typeof corps.animations !== "boolean") {
    return { ok: false, code: "corps-invalide", statut: 400 };
  }
  const r = await ecrire(env, {
    table: "familles_controles", colonnes: ["texte", "contraste", "animations", "modifie"],
    valeurs: [corps.texte, Number(corps.contraste), Number(corps.animations), Date.now()]
  }, parentId, enfantId, corps.revision);
  return r.ok ? { ...r, confort: { revision: r.revision, texte: corps.texte, contraste: corps.contraste, animations: corps.animations } } : r;
}

/** Les tables existent-elles ? Les effacements restent possibles sur une base qui n'a pas encore la migration 0020. */
async function tablesReglages(env) {
  try {
    return !!(await env.DB.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'familles_controles'").bind().first());
  } catch {
    return false;
  }
}

/** Fin d'un lien ou effacement d'un compte : réglages où le compte est le parent ou l'enfant. */
export async function effacementReglages(env, compteId) {
  return (await tablesReglages(env))
    ? [
      env.DB.prepare("DELETE FROM familles_preferences WHERE parent_id = ? OR enfant_id = ?").bind(compteId, compteId),
      env.DB.prepare("DELETE FROM familles_controles WHERE parent_id = ? OR enfant_id = ?").bind(compteId, compteId)
    ]
    : [];
}
