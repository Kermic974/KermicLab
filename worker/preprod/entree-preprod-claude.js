// Point d'entrée de la préproduction « Claude » : l'application de production
// (worker/src/index.js et le site construit) derrière Cloudflare Access.
// Défense en profondeur : en plus de l'application Access attachée au Worker,
// chaque requête, site compris, doit venir de
// l'hôte attendu et porter l'identité Access du propriétaire de la recette.
import application from "../src/index.js";
import { servirSite } from "./site-statique.js";

const ENTETES = { "cache-control": "no-store", "x-robots-tag": "noindex, nofollow", "x-content-type-options": "nosniff" };

export async function identiteAutorisee(requete, env, ctx) {
  const attendu = env.ORIGINE_RECETTE && new URL(env.ORIGINE_RECETTE);
  const proprietaire = String(env.PROPRIETAIRE_RECETTE ?? "").trim().toLowerCase();
  if (!attendu || !proprietaire || new URL(requete.url).host !== attendu.host) return false;
  if (typeof ctx?.access?.getIdentity !== "function") return false;
  const identite = await ctx.access.getIdentity().catch(() => null);
  return typeof identite?.email === "string" && identite.email.toLowerCase() === proprietaire;
}

export default {
  async fetch(requete, env, ctx) {
    if (!await identiteAutorisee(requete, env, ctx)) {
      return new Response("Accès Cloudflare requis pour la préproduction.", { status: 403, headers: ENTETES });
    }
    const reponse = new URL(requete.url).pathname.startsWith("/api/")
      ? await application.fetch(requete, env, ctx)
      : servirSite(requete);
    const entetes = new Headers(reponse.headers);
    entetes.set("x-robots-tag", "noindex, nofollow");
    return new Response(reponse.body, { status: reponse.status, statusText: reponse.statusText, headers: entetes, encodeBody: entetes.has("content-encoding") ? "manual" : "automatic" });
  }
};
