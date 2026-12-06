import { createRemoteJWKSet, jwtVerify } from "jose";
import config from "../../dist/config.json" with { type: "json" };
import application from "./index.js";

const routesLecture = new Set([
  "/api/sante", "/api/catalogue", "/api/suggestions", "/api/theme", "/api/llm/status", "/api/parcours"
]);
const prefixe = (chemin, racine) => chemin === racine || chemin.startsWith(racine + "/");
const metadonneesRequete = ["accept", "accept-language", "if-modified-since", "if-none-match", "origin", "range", "sec-fetch-mode"];

function originePrivee(valeur) {
  if (typeof valeur !== "string") return null;
  const url = URL.parse(valeur);
  if (url?.protocol !== "https:" || url.origin !== valeur ||
      ["kermiclab.online", "www.kermiclab.online"].includes(url.hostname) || /\.(?:workers|pages)\.dev$/.test(url.hostname)) return null;
  return valeur;
}

function protegee(reponse, methode, chemin, pageRecette = null) {
  const headers = new Headers(reponse.headers);
  headers.set("cache-control", "private, no-store");
  headers.set("x-robots-tag", "noindex, nofollow");
  headers.set("x-content-type-options", "nosniff");
  headers.set("referrer-policy", "no-referrer");
  // Les fiches portent déjà leur CSP autonome avec empreintes dans le HTML.
  if (pageRecette || prefixe(chemin, "/recette-s7")) headers.set("content-security-policy", "frame-ancestors 'self'");
  if (pageRecette && reponse.ok && prefixe(chemin, "/maquettes"))
    headers.set("x-kermiclab-maquette", `${pageRecette.id}@${pageRecette.version}`);
  return new Response(methode === "HEAD" ? null : reponse.body, { status: reponse.status, headers });
}

export function creerWorkerRecetteS7({ configurationStatique = config, chargerCles = createRemoteJWKSet } = {}) {
  const { origineRecette, apiUrl, mesureGoogle, testRolesTemporaire, routesRecetteS7 = {} } = configurationStatique;
  const origine = apiUrl === "" && mesureGoogle === "" && testRolesTemporaire === false ? originePrivee(origineRecette) : null;
  let cles;

  return {
    async fetch(requete, env, ctx) {
      const { origin, pathname, searchParams } = new URL(requete.url);
      const repondre = (reponse, copie) => protegee(reponse, requete.method, pathname, copie);
      const refuser = () => repondre(new Response(null, { status: 403 }));
      const issuer = env.RECETTE_ACCESS_ISSUER, audience = env.RECETTE_ACCESS_AUD;
      const jeton = requete.headers.get("cf-access-jwt-assertion");
      if (!origine || origine !== env.RECETTE_ORIGINE || origin !== origine ||
          (requete.headers.has("origin") && requete.headers.get("origin") !== origine) ||
          typeof issuer !== "string" || !/^https:\/\/[a-z0-9][a-z0-9-]*\.cloudflareaccess\.com(?![\s\S])/.test(issuer) ||
          typeof audience !== "string" || !/^[a-zA-Z0-9_-]{1,256}(?![\s\S])/.test(audience) || !jeton) return refuser();
      try {
        if (cles?.issuer !== issuer) cles = { issuer, resoudre: chargerCles(new URL("/cdn-cgi/access/certs", issuer)) };
        await jwtVerify(jeton, cles.resoudre, { issuer, audience, algorithms: ["RS256"], requiredClaims: ["exp"] });
      } catch { return refuser(); }

      if (!["GET", "HEAD"].includes(requete.method)) return repondre(new Response(null, { status: 405, headers: { allow: "GET, HEAD" } }));
      const langue = searchParams.get("lang"), maquette = /^\/maquettes\/([a-z0-9-]+)$/.exec(pathname);
      const entree = (!maquette || langue === null || langue === "fr") && Object.hasOwn(routesRecetteS7, pathname)
        ? routesRecetteS7[pathname] : null;
      const id = maquette?.[1] ?? /^\/labs\/(?:experiences\/)?([a-z0-9-]+)\/$/.exec(pathname)?.[1];
      const copie = entree?.id && entree.id === id && /^\d+\.\d+\.\d+$/.test(entree.version) ? entree : null;
      const delegation = routesLecture.has(pathname) || /^\/maquettes\/[a-z0-9-]+(?![\s\S])/.test(pathname);
      if (!copie && !delegation && ["/api", "/maquettes"].some(racine => prefixe(pathname, racine)))
        return repondre(new Response(null, { status: 404 }));

      // L'application et les assets ne reçoivent ni jeton Access, ni cookies, ni liaisons de données.
      const headers = new Headers();
      for (const nom of metadonneesRequete) if (requete.headers.has(nom)) headers.set(nom, requete.headers.get(nom));
      const cible = copie ? new URL(`/recette-s7/${copie.id}/`, origine).href : requete.url;
      const lecture = new Request(cible, { method: !copie && delegation ? "GET" : requete.method, headers });
      const reponse = !copie && delegation
        ? await application.fetch(lecture, { ORIGINES_AUTORISEES: origine, LLM_ACTIF: "false" }, ctx)
        : await env.ASSETS.fetch(lecture);
      return repondre(reponse, copie);
    }
  };
}

export default creerWorkerRecetteS7();
