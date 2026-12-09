/** Ouverture autonome derrière le contrôle Access existant. Ne pas modifier le sandbox de l’Atelier. */
export function servirPetitsPasAtelier(requete, url, ressources, securite) {
  if (!["GET", "HEAD"].includes(requete.method)) return null;
  const entree = "/maquette-parcours/labo-remediation-tdah";
  const autonome = "/maquette-parcours/contenu-remediation-tdah.html";
  const source = ressources[autonome];
  if (!Array.isArray(source) || !source[0].startsWith("text/html")) return null;
  const headers = new Headers(securite);
  headers.set("cache-control", "no-store");
  if (url.pathname === entree || url.pathname === entree + "/") {
    headers.set("location", autonome + "?depuis=atelier");
    return new Response(null, { status: 302, headers });
  }
  const classique = ["/labs/remediation-tdah", "/labs/remediation-tdah/", "/labs/remediation-tdah/index.html"].includes(url.pathname);
  if (!classique && (url.pathname !== autonome || url.searchParams.get("depuis") !== "atelier")) return null;
  headers.set("content-type", source[0]);
  if (requete.method === "HEAD") return new Response(null, { headers });
  const compresse = Uint8Array.from(atob(source[1]), (c) => c.charCodeAt(0));
  const contenu = new Response(compresse).body.pipeThrough(new DecompressionStream("gzip"));
  // Le portail Classique intègre ce même document sur la même origine.
  // Pas de redirection ni de transformation : le signal « prêt » et la sauvegarde restent inchangés.
  if (classique) return new Response(contenu, { headers });
  return new HTMLRewriter().on("body", {
    element(el) {
      // Ne change pas le build HTML stocké ni l’origine de sauvegarde.
      el.prepend('<a href="/maquette-parcours/atelier?selection=remediation-tdah#labs">Retour à l’Atelier</a>', { html: true });
    },
  }).transform(new Response(contenu, { headers }));
}

export function integrerPetitsPasAtelier(colle) {
  const garde = 'if(!["GET","HEAD"].includes(e.method))return vE();';
  if (colle.split(garde).length !== 2 ||
      colle.indexOf("accesRecetteAutorise(e,t)") < 0 ||
      colle.indexOf("accesRecetteAutorise(e,t)") > colle.indexOf(garde)) {
    throw new Error("Impossible de placer la route À petits pas après Cloudflare Access.");
  }
  return colle.replace(garde, garde +
    "\nconst petitsPasAtelier=servirPetitsPasAtelier(e,n,K2,EE); if(petitsPasAtelier)return petitsPasAtelier;\n") +
    "\n" + servirPetitsPasAtelier.toString() + "\n";
}
