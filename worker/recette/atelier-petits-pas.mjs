/** Ouverture autonome derrière le contrôle Access existant. Ne pas modifier le sandbox de l’Atelier. */
export function servirPetitsPasAtelier(requete, url, ressources, securite, demoAtelier = false, lectureDemoQA = false) {
  if (!["GET", "HEAD"].includes(requete.method)) return null;
  const entree = "/maquette-parcours/labo-remediation-tdah";
  const autonome = "/maquette-parcours/contenu-remediation-tdah.html";
  if (lectureDemoQA) {
    const entreeDemo = url.pathname === entree && url.search === "";
    const documentDemo = url.pathname === autonome && url.search === "?depuis=atelier&demo=1";
    if (!demoAtelier || requete.method !== "GET" || (!entreeDemo && !documentDemo)) {
      return new Response(null, { status: 403, headers: securite });
    }
  }
  const source = ressources[autonome];
  if (lectureDemoQA && (!Array.isArray(source) || !source[0].startsWith("text/html"))) {
    return new Response(null, { status: 503, headers: securite });
  }
  if (!Array.isArray(source) || !source[0].startsWith("text/html")) return null;
  const headers = new Headers(securite);
  headers.set("cache-control", "no-store");
  if (url.pathname === entree || url.pathname === entree + "/") {
    headers.set("location", autonome + "?depuis=atelier" + (demoAtelier && url.searchParams.get("mode") !== "personnel" ? "&demo=1" : ""));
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
  if (demoAtelier && url.searchParams.get("demo") === "1") {
    return (async () => {
      try {
        const original=await new Response(contenu).text();
        // Le document est un artefact du build, pas une entrée HTML à assainir.
        const scripts=[...original.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
        const principale=scripts.filter(x=>x[1].includes("const RECETTE =")&&x[1].includes("const DEMO=RECETTE"));
        if(principale.length!==1)throw Error("script de démo absent");
        const ancienne=principale[0][1];
        const hash=async valeur=>btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(valeur)))));
        const edits=[
          [/^const RECETTE = .*;$/m, "const RECETTE = true;"],
          [/^const DEMO=RECETTE .*;$/m, "const DEMO=true;"],
          [/^const stockage=\{local:.*$/m,"const stockage={local:{lire:()=>null,ecrire:()=>true},distant:{lire:()=>null,ecrire:()=>false}};"],
          [/^function save\(\)\{$/m,"function save(){\n if (extensionReady) renderJourney();\n $('saveStatus').textContent='Démo · aucun changement conservé';\n return;"],
          [/^\$\('clearLocal'\)\.onclick=.*$/m,"$('clearLocal').hidden=true;$('clearLocal').disabled=true;"],
          [/Jeu de test sur ce navigateur/,"Démo · aucun changement conservé"],
          [/Tâche enregistrée sur ce navigateur de recette[.]/,"Tâche de démo ajoutée pour cet essai seulement."],
        ];
        let suivante=ancienne;
        for(const [a,b] of edits) {
          if(!a.test(suivante))throw Error("point de transformation absent");
          suivante=suivante.replace(a,()=>b);
        }
        // Le lab comporte sa propre CSP : renouveler le hash, ne pas affaiblir la règle.
        const token="sha256-"+await hash(ancienne);
        if(original.split(token).length!==2)throw Error("hash CSP inattendu");
        const updated=original.replace(principale[0][0],()=>"<script>"+suivante+"</script>")
          .replace(token,"sha256-"+await hash(suivante))
          .replace(/<body>/, '<body><p role="status"><strong>Mode démo</strong> · Tu peux essayer le labo. Un rechargement efface tes changements. <a href="/maquette-parcours/atelier?selection=remediation-tdah#labs">Retour à l’Atelier</a> · <a href="/maquette-parcours/labo-remediation-tdah?mode=personnel">Ouvrir mon espace personnel sur cet appareil</a></p>');
        return new Response(updated,{headers});
      } catch {
        // Ne jamais retomber dans le mode personnel si la démo ne peut pas être servie.
        headers.set("content-type","text/plain; charset=utf-8");
        return new Response("La démo d’À petits pas est momentanément indisponible.",{status:503,headers});
      }
    })();
  }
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
    "\nconst petitsPasAtelier=servirPetitsPasAtelier(e,n,K2,EE,r?.PETITS_PAS_DEMO_ATELIER === \"true\",lecturesPetitsPasDemoQA.has(e)); if(petitsPasAtelier)return petitsPasAtelier;\n") +
    "\n" + servirPetitsPasAtelier.toString() + "\n";
}
