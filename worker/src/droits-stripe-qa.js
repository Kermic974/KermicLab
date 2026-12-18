// Ce rapprochement ne s'applique qu'aux jetables du Sandbox recette.
const PLANS = { "solo-base": ["Solo sans IA", 99], "solo-ia": ["Solo avec IA", 499] };
export const planSoloSandbox = (id) => Object.hasOwn(PLANS, id) ? PLANS[id] : null;

export async function droitsStripeQa(env, type, compte, maintenant = Math.floor(Date.now()/1000)) {
  if (env.QA_STRIPE_DROITS_V1 !== "1" || type !== "compte-local") return null;
  try {
    const ligne = await env.DB.prepare(`SELECT d.offre, d.debut_a, d.fin_a, d.annulation_programmee
      FROM stripe_droits_qa d JOIN stripe_achat_qa a ON a.ref=d.ref
      JOIN comptes_contacts c ON c.compte_local_id=a.compte_id
      JOIN comptes_qa_v02 q ON q.compte_id=a.compte_id
      WHERE a.compte_id=? AND a.etat='mensuel' AND a.stripe_ref=d.stripe_ref
        AND q.jetable=1 AND c.source='synthetique' AND c.verifie_le IS NULL
        AND c.courriel GLOB 'cycle.*@recette.kermiclab.online'`).bind(compte).first();
    if (!planSoloSandbox(ligne?.offre) || !Number.isSafeInteger(ligne.debut_a) || !Number.isSafeInteger(ligne.fin_a)
        || ligne.fin_a <= ligne.debut_a || ligne.debut_a > maintenant || ligne.fin_a <= maintenant) return null;
    return { id: ligne.offre, fin: ligne.fin_a, annulationProgrammee: ligne.annulation_programmee === 1 };
  } catch { return null; } // Table non installée ou lecture indisponible : aucun droit Sandbox donné.
}

export function offreStripeQa(droits, offres) {
  const plan = planSoloSandbox(droits?.id);
  if (!plan) return null;
  const ia = droits.id === "solo-ia";
  const base = offres.find(o => o.id === (ia ? "solo" : "gratuit"));
  if (!base || !Array.isArray(base.fonctionnalites) || (ia && !base.fonctionnalites.includes("ia.equipe"))) return null;
  return { ...base, id: droits.id, libelle: plan[0], description: ia ? "Solo avec IA · Sandbox" : "Solo sans IA · Sandbox",
    statut: "projet", role: "visiteur",
    fonctionnalites: ia ? base.fonctionnalites : base.fonctionnalites.filter(f => !f.startsWith("ia.")),
    limites: ia ? base.limites : { ...base.limites, equipeJour: 0 },
    modeles: ia ? base.modeles : {},
    prix: { ...base.prix, mode: "prix", prixMensuelHT: plan[1]/100 } };
}
