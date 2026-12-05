// Worker privé appelé par liaison de service. Il interroge un index et renvoie seulement des URL.
import { domaineValide, HOTE_PILOTE_WEB, MODE_PILOTE_WEB, urlWebAutorisee } from "./web-research-policy.js";
import { lireJsonWeb } from "./web-research-transport.js";

const BRAVE = "https://api.search.brave.com/res/v1/web/search";
const MAX_DOMAINES = 4;
const MAX_RESULTATS = 4;

async function resultatsDomaine(env, sujet, langue, domaine, signal) {
  const cible = new URL(BRAVE);
  cible.search = new URLSearchParams({
    q: `site:${domaine} ${sujet.replaceAll("-", " ")}`,
    country: "ALL", search_lang: langue, count: String(MAX_RESULTATS),
    safesearch: "strict", operators: "true", operators_fallback: "false",
    spellcheck: "false", result_filter: "web", text_decorations: "false"
  });
  const reponse = await fetch(cible, {
    redirect: "manual", signal,
    headers: { accept: "application/json", "cache-control": "no-cache", "x-subscription-token": env.WEB_RESEARCH_BRAVE_TOKEN }
  });
  if (!reponse.ok) { await reponse.body?.cancel(); return []; }
  const donnees = await lireJsonWeb(reponse, 65536);
  const resultats = donnees?.web?.results;
  if (!Array.isArray(resultats)) return [];
  const politique = { autorise: true, domaines: [domaine] };
  return resultats.slice(0, MAX_RESULTATS).flatMap((resultat) => {
    const url = resultat?.url;
    if (typeof url !== "string" || url.length > 1024 || !urlWebAutorisee(url, politique)) return [];
    const cible = new URL(url);
    return cible.search || cible.hash ? [] : [{ url: cible.href }];
  });
}

export default {
  async fetch(requete, env) {
    if (requete.method !== "POST" || new URL(requete.url).pathname !== "/recherche") return new Response(null, { status: 404 });
    if (!env.WEB_RESEARCH_BRAVE_TOKEN) return new Response(null, { status: 503 });
    try {
      const corps = await lireJsonWeb(requete, 32768);
      if (typeof corps?.sujet !== "string" || !/^[a-z0-9][a-z0-9-]{0,95}$/.test(corps.sujet) ||
          !["fr", "en"].includes(corps.langue) || !Array.isArray(corps.domaines) ||
          !Number.isInteger(corps.limite) || corps.limite < 1 || corps.limite > MAX_RESULTATS) {
        return new Response(null, { status: 400 });
      }
      if (env.WEB_RESEARCH_MODE !== undefined && (env.WEB_RESEARCH_MODE !== MODE_PILOTE_WEB ||
        corps.domaines.length !== 1 || corps.domaines[0] !== HOTE_PILOTE_WEB)) {
        return new Response(null, { status: 400 });
      }
      const domaines = [...new Set(corps.domaines.map(domaineValide).filter(Boolean))].slice(0, MAX_DOMAINES);
      const signal = AbortSignal.timeout(1800);
      const resultats = await Promise.all(domaines.map((domaine) => resultatsDomaine(env, corps.sujet, corps.langue, domaine, signal).catch(() => [])));
      // Une source par domaine si possible avant d'en proposer plusieurs du même domaine.
      const indices = Array.from({ length: MAX_RESULTATS }, (_, indice) => indice);
      const liens = indices.flatMap((indice) => resultats.flatMap((liste) => liste[indice] ? [liste[indice]] : []));
      return Response.json(liens.slice(0, corps.limite), { headers: { "cache-control": "no-store" } });
    } catch {
      return new Response(null, { status: 400 });
    }
  }
};
