import { lireReglagesWeb } from "./reglages.js";
import { lireJsonWeb } from "./web-research-transport.js";
import { lireConfiguration } from "./configuration.js";
import { lireConsentementWeb, lireProfilWeb } from "./web-research-profils.js";
import { accesPiloteWeb, HOTE_PILOTE_WEB, politiqueWeb, urlWebAutorisee } from "./web-research-policy.js";

const MAX_OCTETS = 8192;
const MAX_RESULTATS = 4;
const DUREE_MS = 2500;

export async function politiqueDuCompte(env, compteId, agentId, delegation) {
  const cadre = accesPiloteWeb(env, compteId, agentId);
  if (!cadre.autorise) return null;
  // D1 : une session commence sur le primaire pour chaque vérification, y compris après la réponse du service.
  const db = env.DB.withSession ? env.DB.withSession("first-primary") : env.DB;
  const config = lireConfiguration(await lireReglagesWeb(db));
  if (!config.WEB_RESEARCH_ACTIF) return null;
  if (!(await lireConsentementWeb(db, compteId)).activationAutorisee) return null;
  const profil = await lireProfilWeb(db, compteId);
  const { results: regles } = await db.prepare("SELECT agent, internet FROM web_research_agents").all();
  const { results: listes } = await db.prepare("SELECT portee, domaine, decision FROM web_research_listes").all();
  const sources = (portee) => listes.filter((s) => s.portee === portee && s.decision === "validee")
    .map(({ domaine }) => ({ domaine, statut: "validee" }));
  const politique = politiqueWeb({
    plateforme: {
      actif: true, sources: sources("global"),
      interdits: listes.filter((s) => s.portee === "global" && s.decision === "interdite").map((s) => s.domaine)
    },
    profil,
    agents: Object.fromEntries(regles.map(({ agent, internet }) => [agent, { internet: internet === 1, sources: sources(agent) }])),
    agentId, delegation
  });
  if (!cadre.pilote) return { ...politique, quota: config.WEB_RESEARCH_APPELS_JOUR };
  // Le périmètre pilote est restrictif : il ne confère jamais un droit absent de la politique normale.
  if (!politique.autorise || !politique.domaines.includes(HOTE_PILOTE_WEB)) return null;
  return { ...politique, domaines: [HOTE_PILOTE_WEB], quota: Math.min(1, config.WEB_RESEARCH_APPELS_JOUR) };
}

async function interrogerIndex(index, payload) {
  const controle = new AbortController();
  let minuterie;
  const expiration = new Promise((resolve) => {
    minuterie = setTimeout(() => {
      controle.abort();
      resolve(null);
    }, DUREE_MS);
  });
  const resultats = async () => {
    const reponse = await index.fetch(new Request("https://index.invalid/recherche", {
      method: "POST", redirect: "manual", signal: controle.signal,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    }));
    if (!reponse.ok) {
      await reponse.body?.cancel();
      return null;
    }
    return lireJsonWeb(reponse, MAX_OCTETS);
  };
  try { return await Promise.race([resultats(), expiration]); }
  finally { clearTimeout(minuterie); }
}

export async function chercherWeb(env, { compteId, agentId, delegation = [], sujet, langue, verifierSession }) {
  // Le sujet est un identifiant public résolu par le catalogue côté serveur, jamais la saisie de l'élève.
  const cadre = accesPiloteWeb(env, compteId, agentId);
  if (!cadre.autorise || (cadre.pilote && typeof verifierSession !== "function") ||
      !env.WEB_RESEARCH_INDEX?.fetch || !env.DB ||
      typeof sujet !== "string" || !/^[a-z0-9][a-z0-9-]{0,95}$/.test(sujet)) return [];
  try {
    if (verifierSession && !(await verifierSession())) return [];
    let politique = await politiqueDuCompte(env, compteId, agentId, delegation);
    if (!politique?.autorise || politique.quota < 1) return [];
    const jour = new Date().toISOString().slice(0, 10);
    const quota = await env.DB.prepare(`INSERT INTO web_research_quotas (compte_id, jour, appels) VALUES (?, ?, 1)
      ON CONFLICT(compte_id, jour) DO UPDATE SET appels = appels + 1 WHERE appels < ? RETURNING appels`)
      .bind(compteId, jour, politique.quota).first();
    if (!quota) return [];

    // Seule sortie réseau : le service d'index préqualifié. Aucune page ni redirection n'est suivie ici.
    politique = await politiqueDuCompte(env, compteId, agentId, delegation);
    if (!politique?.autorise || verifierSession && !(await verifierSession())) return [];
    const resultats = await interrogerIndex(env.WEB_RESEARCH_INDEX, {
      sujet, langue: langue === "en" ? "en" : "fr", domaines: politique.domaines.slice(0, 100), limite: MAX_RESULTATS
    });
    if (!Array.isArray(resultats) || verifierSession && !(await verifierSession())) return [];
    const actuelle = await politiqueDuCompte(env, compteId, agentId, delegation);
    const sources = new Map();
    for (const resultat of resultats) {
      const valeur = resultat?.url;
      if (typeof valeur !== "string" || valeur.length > 1024 ||
          !urlWebAutorisee(valeur, politique) || !urlWebAutorisee(valeur, actuelle)) continue;
      const url = new URL(valeur);
      if (url.search || url.hash) continue;
      sources.set(url.href, { url: url.href, domaine: url.hostname, consulteLe: jour });
      if (sources.size >= MAX_RESULTATS) break;
    }
    return [...sources.values()];
  } catch {
    return [];
  }
}

export const purgerQuotasWeb = async (env, instant = Date.now()) => env.DB?.prepare("DELETE FROM web_research_quotas WHERE jour < ?")
  .bind(new Date(instant - 86400000).toISOString().slice(0, 10)).run();
