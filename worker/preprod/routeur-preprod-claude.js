import { desservirRecetteS7, protegerReponseRecetteS7 } from "../src/desserte-recette-s7.js";

const ENTETES = { "cache-control": "no-store", "x-robots-tag": "noindex, nofollow", "x-content-type-options": "nosniff" };

export async function identiteAutorisee(requete, env, ctx) {
  const attendu = URL.parse(env.ORIGINE_RECETTE ?? "");
  const proprietaire = String(env.PROPRIETAIRE_RECETTE ?? "").trim().toLowerCase();
  if (!attendu || !proprietaire || new URL(requete.url).host !== attendu.host) return false;
  if (typeof ctx?.access?.getIdentity !== "function") return false;
  const identite = await ctx.access.getIdentity().catch(() => null);
  return typeof identite?.email === "string" && identite.email.toLowerCase() === proprietaire;
}

export function creerWorkerPreprodClaude({ application, servirSite, recetteS7 = null }) {
  return {
    async fetch(requete, env, ctx) {
      const { origin, pathname } = new URL(requete.url);
      if (!await identiteAutorisee(requete, env, ctx)) {
        return new Response("Accès Cloudflare requis pour la préproduction.", { status: 403, headers: ENTETES });
      }
      if (recetteS7) {
        if (recetteS7.origine !== env.ORIGINE_RECETTE || origin !== recetteS7.origine ||
            (requete.headers.has("origin") && requete.headers.get("origin") !== origin)) {
          return protegerReponseRecetteS7(new Response(null, { status: 403 }), requete.method, pathname);
        }
        return desservirRecetteS7(requete, { origine: origin, routes: recetteS7.routes, application, ctx,
          servir: servirSite, gzipEmbarque: true });
      }
      const reponse = pathname.startsWith("/api/") ? await application.fetch(requete, env, ctx) : servirSite(requete);
      const entetes = new Headers(reponse.headers);
      entetes.set("x-robots-tag", "noindex, nofollow");
      return new Response(reponse.body, { status: reponse.status, statusText: reponse.statusText, headers: entetes,
        encodeBody: entetes.has("content-encoding") ? "manual" : "automatic" });
    }
  };
}
