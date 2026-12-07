import { createRemoteJWKSet, jwtVerify } from "jose";
import config from "../../dist/config.json" with { type: "json" };
import application from "./index.js";
import { desservirRecetteS7, protegerReponseRecetteS7 } from "./desserte-recette-s7.js";

function originePrivee(valeur) {
  if (typeof valeur !== "string") return null;
  const url = URL.parse(valeur);
  if (url?.protocol !== "https:" || url.origin !== valeur ||
      ["kermiclab.online", "www.kermiclab.online"].includes(url.hostname) || /\.(?:workers|pages)\.dev$/.test(url.hostname)) return null;
  return valeur;
}

export function creerWorkerRecetteS7({ configurationStatique = config, chargerCles = createRemoteJWKSet } = {}) {
  const { origineRecette, apiUrl, mesureGoogle, testRolesTemporaire, routesRecetteS7 = {} } = configurationStatique;
  const origine = apiUrl === "" && mesureGoogle === "" && testRolesTemporaire === false ? originePrivee(origineRecette) : null;
  let cles;

  return {
    async fetch(requete, env, ctx) {
      const { origin, pathname } = new URL(requete.url);
      const refuser = () => protegerReponseRecetteS7(new Response(null, { status: 403 }), requete.method, pathname);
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

      return desservirRecetteS7(requete, { origine, routes: routesRecetteS7, application, ctx, servir: lecture => env.ASSETS.fetch(lecture) });
    }
  };
}

export default creerWorkerRecetteS7();
