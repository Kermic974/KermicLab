// Sert le site embarqué avec les règles de Cloudflare Pages utilisées par le dépôt :
// _redirects (chemins exacts ou suffixe /*), _headers (motifs exacts ou suffixe /*),
// /chemin → chemin.html ou chemin/index.html, et repli sur /index.html (application monopage).
import { REDIRECTIONS, REGLES_ENTETES, SITE } from "./generated/site.js";

const correspond = (motif, chemin) => motif.endsWith("/*") ? chemin.startsWith(motif.slice(0, -1)) : motif === chemin;

function trouver(chemin) {
  const candidats = chemin.endsWith("/") ? [chemin + "index.html"] : [chemin, chemin + ".html", chemin + "/index.html"];
  for (const c of candidats) if (Object.hasOwn(SITE, c)) return c;
  return null;
}

export function servirSite(requete) {
  const url = new URL(requete.url);
  if (!["GET", "HEAD"].includes(requete.method)) return new Response(null, { status: 405, headers: { allow: "GET, HEAD" } });
  for (const [de, vers, code] of REDIRECTIONS) {
    if (correspond(de, url.pathname)) return new Response(null, { status: code, headers: { location: new URL(vers, url.origin).href } });
  }
  const cle = trouver(url.pathname) ?? "/index.html";
  const [type, donnees] = SITE[cle];
  const entetes = new Headers({ "content-type": type, "content-encoding": "gzip", "cache-control": "no-store" });
  for (const regle of REGLES_ENTETES) {
    if (!correspond(regle.motif, url.pathname)) continue;
    for (const [nom, valeur] of Object.entries(regle.poser)) entetes.set(nom, valeur);
    for (const nom of regle.retirer) entetes.delete(nom);
  }
  const corps = requete.method === "HEAD" ? null : Uint8Array.from(atob(donnees), (c) => c.charCodeAt(0));
  return new Response(corps, { status: 200, headers: entetes, encodeBody: "manual" });
}
