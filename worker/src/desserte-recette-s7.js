const routesLecture = new Set([
  "/api/sante", "/api/catalogue", "/api/suggestions", "/api/theme", "/api/llm/status", "/api/parcours"
]);
const prefixe = (chemin, racine) => chemin === racine || chemin.startsWith(racine + "/");
const maquette = /^\/maquettes\/([a-z0-9-]+)(?![\s\S])/;
const labo = /^\/labs\/(?:experiences\/)?([a-z0-9-]+)\/(?![\s\S])/;
const metadonneesRequete = ["accept", "accept-language", "if-modified-since", "if-none-match", "origin", "range", "sec-fetch-mode"];

export function copieRecetteS7(routes, url) {
  const { pathname, searchParams } = url;
  const correspondance = maquette.exec(pathname);
  const langue = searchParams.get("lang");
  if ((correspondance && langue !== null && langue !== "fr") || !Object.hasOwn(routes, pathname)) return null;
  const entree = routes[pathname];
  const id = correspondance?.[1] ?? labo.exec(pathname)?.[1];
  return id && entree?.id === id && /^\d+\.\d+\.\d+(?![\s\S])/.test(entree.version) ? entree : null;
}

export function protegerReponseRecetteS7(reponse, methode, chemin, { copie = null, gzipEmbarque = false } = {}) {
  const headers = new Headers(reponse.headers);
  headers.set("cache-control", "private, no-store");
  headers.set("x-robots-tag", "noindex, nofollow");
  headers.set("x-content-type-options", "nosniff");
  headers.set("referrer-policy", "no-referrer");
  // Les fiches portent leur CSP autonome avec empreintes dans le HTML.
  if (copie || prefixe(chemin, "/recette-s7")) headers.set("content-security-policy", "frame-ancestors 'self'");
  if (copie && reponse.ok && maquette.test(chemin)) headers.set("x-kermiclab-maquette", `${copie.id}@${copie.version}`);
  return new Response(methode === "HEAD" ? null : reponse.body, { status: reponse.status, headers,
    ...(gzipEmbarque && headers.has("content-encoding") && { encodeBody: "manual" }) });
}

/** Desserte privée du premier palier. Le point d'entrée authentifie la requête avant cet appel. */
export async function desservirRecetteS7(requete, { origine, routes, application, servir, ctx, gzipEmbarque = false }) {
  const url = new URL(requete.url), { pathname } = url;
  const repondre = (reponse, copie) => protegerReponseRecetteS7(reponse, requete.method, pathname, { copie, gzipEmbarque });
  if (!["GET", "HEAD"].includes(requete.method)) return repondre(new Response(null, { status: 405, headers: { allow: "GET, HEAD" } }));
  const copie = copieRecetteS7(routes, url);
  const delegation = routesLecture.has(pathname) || maquette.test(pathname);
  if (!copie && !delegation && ["/api", "/maquettes"].some(racine => prefixe(pathname, racine)))
    return repondre(new Response(null, { status: 404 }));

  // Les actifs et l'API ne reçoivent ni en-têtes Access, ni cookies, ni liaisons de données.
  const headers = new Headers();
  for (const nom of metadonneesRequete) if (requete.headers.has(nom)) headers.set(nom, requete.headers.get(nom));
  const cible = copie ? new URL(`/recette-s7/${copie.id}/`, origine).href : requete.url;
  const lecture = new Request(cible, { method: !copie && delegation ? "GET" : requete.method, headers });
  const reponse = !copie && delegation
    ? await application.fetch(lecture, { ORIGINES_AUTORISEES: origine, LLM_ACTIF: "false" }, ctx)
    : await servir(lecture, { exact: Boolean(copie) || prefixe(pathname, "/recette-s7") });
  return repondre(reponse, copie);
}
