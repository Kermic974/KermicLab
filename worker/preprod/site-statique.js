// Sert le site embarqué avec les règles de Cloudflare Pages utilisées par le dépôt :
// _redirects (chemins exacts ou suffixe /*), _headers (motifs exacts ou suffixe /*),
// /chemin → chemin.html ou chemin/index.html, et repli sur /index.html (application monopage).
import { Buffer } from "node:buffer";
import { REDIRECTIONS, REGLES_ENTETES, SITE } from "./generated/site.js";

// Décodage natif, une seule fois par fichier et par instance : un décodage octet par octet
// de fichiers de plus d'un mégaoctet à chaque requête dépasse le budget CPU du Worker.
const OCTETS = new Map();
const octets = (cle) => OCTETS.get(cle) ?? OCTETS.set(cle, Buffer.from(SITE[cle][1], "base64")).get(cle);

const correspond = (motif, chemin) => motif.endsWith("/*") ? chemin.startsWith(motif.slice(0, -1)) : motif === chemin;

function trouver(chemin) {
  const candidats = chemin.endsWith("/") ? [chemin + "index.html"] : [chemin, chemin + ".html", chemin + "/index.html"];
  for (const c of candidats) if (Object.hasOwn(SITE, c)) return c;
  return null;
}

export function servirSite(requete, { exact = false } = {}) {
  const url = new URL(requete.url);
  if (!["GET", "HEAD"].includes(requete.method)) return new Response(null, { status: 405, headers: { allow: "GET, HEAD" } });
  for (const [de, vers, code] of exact ? [] : REDIRECTIONS) {
    if (correspond(de, url.pathname)) return new Response(null, { status: code, headers: { location: new URL(vers, url.origin).href } });
  }
  const cle = trouver(url.pathname) ?? (exact ? null : "/index.html");
  if (!cle) return new Response(null, { status: 404 });
  const [type] = SITE[cle];
  const entetes = new Headers({ "content-type": type, "content-encoding": "gzip", "cache-control": "no-store" });
  for (const regle of REGLES_ENTETES) {
    if (!correspond(regle.motif, url.pathname)) continue;
    for (const [nom, valeur] of Object.entries(regle.poser)) entetes.set(nom, valeur);
    for (const nom of regle.retirer) entetes.delete(nom);
  }
  const corps = requete.method === "HEAD" ? null : octets(cle);
  return new Response(corps, { status: 200, headers: entetes, encodeBody: "manual" });
}
