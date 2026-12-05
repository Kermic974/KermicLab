// Politique pure : aucune requête réseau. Les configurations doivent provenir du serveur.

export const MODE_PILOTE_WEB = "pilote-lumni";
export const HOTE_PILOTE_WEB = "www.lumni.fr";

const ID_COMPTE = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

/** Paramètres privés de liaison : pas de réglage utilisateur, ni de valeur par défaut pour le compte. */
export function accesPiloteWeb(env, compteId, agentId) {
  if (env.WEB_RESEARCH_MODE === undefined) return { autorise: true, pilote: false };
  const pilote = env.WEB_RESEARCH_MODE === MODE_PILOTE_WEB;
  const compte = env.WEB_RESEARCH_PILOTE_COMPTE;
  return { pilote, autorise: pilote && agentId === "lia" && typeof compte === "string" &&
    ID_COMPTE.test(compte) && compteId === compte };
}

export function domaineValide(value) {
  if (typeof value !== "string") return null;
  const host = value.trim().toLowerCase();
  if (host.length > 253 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(host)) return null;
  if (/\.(?:local|localhost|internal|test|invalid|example|onion|home|lan)$/.test(host)) return null;
  return host;
}

function domaines(sources) {
  return new Set((Array.isArray(sources) ? sources : [])
    .filter((source) => source?.statut === "validee")
    .map((source) => domaineValide(source.domaine)).filter(Boolean));
}

export function politiqueWeb({ plateforme, profil, agents, agentId, delegation = [] } = {}) {
  const refus = (raison) => ({ autorise: false, raison, domaines: [] });
  if (plateforme?.actif !== true || profil?.internet !== true) return refus("internet-desactive");
  if (typeof agentId !== "string" || !Array.isArray(delegation)) return refus("agent-invalide");
  const chaine = [...delegation, agentId];
  for (const id of chaine) {
    if (typeof id !== "string" || !agents || !Object.hasOwn(agents, id) ||
        agents[id]?.internet !== true || !profil.agents || !Object.hasOwn(profil.agents, id) ||
        profil.agents[id] !== true) return refus("agent-bloque");
  }
  const commun = [...domaines(plateforme.sources), ...domaines(profil.sources)];
  const listes = chaine.map((id) => new Set([...commun, ...domaines(agents[id].sources)]));
  const interdits = new Set((Array.isArray(plateforme.interdits) ? plateforme.interdits : []).map(domaineValide).filter(Boolean));
  const permis = [...listes[0]].filter((host) => listes.every((liste) => liste.has(host)) &&
    ![...interdits].some((interdit) => host === interdit || host.endsWith("." + interdit))).sort();
  return permis.length ? { autorise: true, raison: null, domaines: permis } : refus("aucune-source");
}

// Contrôle syntaxique uniquement : le transport doit encore protéger DNS, IP et redirections.
export function urlWebAutorisee(value, politique) {
  if (politique?.autorise !== true || !Array.isArray(politique.domaines) || typeof value !== "string") return false;
  try {
    const url = new URL(value);
    const host = domaineValide(url.hostname);
    return url.protocol === "https:" && !url.username && !url.password && !url.port &&
      host !== null && politique.domaines.includes(host);
  } catch {
    return false;
  }
}
