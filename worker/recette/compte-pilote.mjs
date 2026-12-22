export function modeComptePilote(url, config) {
  const { hote, mode } = config ?? {};
  return hote && url.hostname === hote && (mode === "preprod" || mode === "recette") ? mode : null;
}

export async function servirDroitsStripeQa(env, compteId, corps, methode, envoyer, json, horloge = () => Math.floor(Date.now()/1000)) {
  let maintenant = horloge();
  const plans = { "solo-base": ["Solo sans IA",99], "solo-ia": ["Solo avec IA",499] };
  const lire = () => env.DB.prepare(`SELECT a.ref,a.etat,a.cree_le,a.stripe_ref,a.facture_centimes,
    d.offre,d.facture_ref,d.debut_a,d.fin_a,d.annulation_programmee FROM stripe_achat_qa a
    LEFT JOIN stripe_droits_qa d ON d.ref=a.ref WHERE a.compte_id=?`).bind(compteId).first();
  const recu = (r) => {
    const actif = r?.etat==="mensuel" && r.debut_a<=maintenant && r.fin_a>maintenant;
    const etat = actif ? r.annulation_programmee===1?"annulation-programmee":"mensuel"
      : r?.etat==="mensuel"?"echeance":r?.etat??"disponible";
    return json({sandbox:true,piloteDroits:true,etat,plan:r?.offre??null,offre:actif?plans[r.offre]?.[0]+" · mensuel":null,
      factureCentimes:r?.facture_centimes??null,fin:r?.fin_a??null,droitsDeTest:{ai:actif&&r.offre==="solo-ia"},droitsReelsModifies:false});
  };
  let r = await lire();
  if (r && !r.offre) return null; // Les achats historiques ne deviennent jamais une preuve de droit.
  if (methode==="GET") return recu(r);
  const a=corps?.action, acheter=a==="acheter-droits";
  if ((!acheter&&a!=="annuler-renouvellement") ||
      Object.keys(corps??{}).sort().join()!==(acheter?"action,confirmation,offre":"action,confirmation") ||
      corps.confirmation!=="SOLO-SANDBOX-"+a.toUpperCase() ||
      (acheter&&!Object.hasOwn(plans,corps.offre))) return json({erreur:"confirmation-qa-invalide"},400);
  if (acheter && !r) {
    if(await env.DB.prepare("SELECT 1 FROM stripe_qa_v02 WHERE compte_id=?").bind(compteId).first())
      return json({erreur:"cycle-essai-existant"},409);
    const ref=crypto.randomUUID();
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO stripe_achat_qa (ref,compte_id) VALUES(?,?) ON CONFLICT(compte_id) DO NOTHING").bind(ref,compteId),
        env.DB.prepare("INSERT INTO stripe_droits_qa(ref,offre) SELECT ref,? FROM stripe_achat_qa WHERE ref=? AND compte_id=?").bind(corps.offre,ref,compteId)
      ]);
    }catch(e){
      if(String(e?.message).includes("qa-achats-plafond"))return json({erreur:"plafond-achats-qa-atteint"},429);
      throw e;
    }
    r=await lire();
  }
  if(!r?.offre||!Object.hasOwn(plans,r.offre))return json({erreur:"achat-initial-non-confirme"},409);
  if(acheter&&r.offre!==corps.offre)return json({erreur:"rapprochement-sandbox-requis"},409);
  if((acheter&&r.etat==="mensuel")||(!acheter&&r.etat==="annule"))return recu(r);
  if(acheter ? r.etat!=="demande"||maintenant-r.cree_le>72000 : r.etat!=="mensuel"||!r.stripe_ref)
    return json({erreur:"rapprochement-sandbox-requis"},409);
  const b=await envoyer("/solo-achat-qa",{action:a,ref:r.ref,offre:r.offre,...(!acheter?{stripe:r.stripe_ref}:{})});
  maintenant = horloge();
  const invalide=()=>json({erreur:"preuve-stripe-invalide",diagnostic:b?.diagnostic??null},503);
  if(b?.offre!==r.offre||b.facture!==plans[r.offre][1]||!/^sub_[A-Za-z0-9]+$/.test(b.stripe??"")||
     !/^in_[A-Za-z0-9]+$/.test(b.factureRef??"")||!Number.isSafeInteger(b.debut)||!Number.isSafeInteger(b.fin)||
     b.fin<=b.debut||b.fin-b.debut>32*86400)return invalide();
  if(acheter){
    if(b.etat!=="mensuel"||b.debut>maintenant||b.fin<=maintenant||b.annulationProgrammee!==false)return invalide();
    await env.DB.batch([
      env.DB.prepare(`UPDATE stripe_droits_qa SET stripe_ref=?,facture_ref=?,debut_a=?,fin_a=?
        WHERE ref=? AND offre=? AND stripe_ref IS NULL AND EXISTS (SELECT 1 FROM stripe_achat_qa a WHERE a.ref=stripe_droits_qa.ref AND a.compte_id=? AND a.etat='demande')`)
        .bind(b.stripe,b.factureRef,b.debut,b.fin,r.ref,r.offre,compteId),
      env.DB.prepare(`UPDATE stripe_achat_qa SET etat='mensuel',stripe_ref=?,facture_centimes=? WHERE ref=? AND compte_id=? AND etat='demande'
        AND EXISTS(SELECT 1 FROM stripe_droits_qa d WHERE d.ref=stripe_achat_qa.ref AND d.facture_ref=? AND d.stripe_ref=?)`)
        .bind(b.stripe,b.facture,r.ref,compteId,b.factureRef,b.stripe)
    ]);
  }else{
    if(b.stripe!==r.stripe_ref||b.factureRef!==r.facture_ref||b.debut!==r.debut_a||b.fin!==r.fin_a)return invalide();
    if(b.etat==="annulation-programmee"&&b.annulationProgrammee===true){
      await env.DB.prepare("UPDATE stripe_droits_qa SET annulation_programmee=1 WHERE ref=? AND facture_ref=? AND fin_a=?").bind(r.ref,r.facture_ref,r.fin_a).run();
    }else if(b.etat==="annule"&&Number.isSafeInteger(b.annuleLe)&&b.annuleLe>=r.fin_a){
      await env.DB.prepare("UPDATE stripe_achat_qa SET etat='annule',annule_le=? WHERE ref=? AND compte_id=? AND etat='mensuel'").bind(b.annuleLe,r.ref,compteId).run();
    }else return invalide();
  }
  const apres=await lire();
  if(acheter ? apres?.etat!=="mensuel"||apres.facture_ref!==b.factureRef
    : b.etat==="annule" ? apres?.etat!=="annule" : apres?.annulation_programmee!==1)return invalide();
  return recu(apres);
}

export async function servirComptePilote(requete, url, env, ctx, application, securite, config) {
  const local = "/api/compte-local/";
  const chemin = url.pathname;
  const mode = modeComptePilote(url, config);
  if (!mode) return null;
  const methodes = new Map([
    [local + "etat", "GET"], [local + "inscription", "POST"],
    [local + "connexion", "POST"], [local + "deconnexion", "POST"],
    [local + "moi", "GET"], [local + "souscription", "GET"],
    ["/api/famille/moi", "GET"], ["/recette/session-compte", "GET"],
    ["/recette/gestion-compte-qa", requete.method === "GET" ? "GET" : "POST"],
    ["/recette/stripe-compte-qa", requete.method === "GET" ? "GET" : "POST"],
    ["/recette/stripe-achat-qa", requete.method === "GET" ? "GET" : "POST"],
  ]);
  if (chemin === "/recette/modules-compte.js" && requete.method === "GET") {
    return new Response(afficherModulesComptePilote.toString() + "\nafficherModulesComptePilote(" + JSON.stringify(mode) + ");", {
      headers: { ...securite, "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
  if (chemin === "/recette/modules-compte") methodes.set(chemin, "GET");
  if (chemin === "/recette/devoirs-qa") methodes.set(chemin, requete.method === "GET" ? "GET" : "POST");
  if (chemin === "/recette/session-compte.js" && requete.method === "GET") {
    return new Response(libelleSouscriptionSandbox.toString() + "\n" + afficherSessionPilote.toString() + "\nafficherSessionPilote(" + JSON.stringify(mode) + ");", {
      headers: { ...securite, "Content-Type": "application/javascript; charset=utf-8" },
    });
  }
  if (chemin === "/recette/session-compte.css" && requete.method === "GET") {
    return new Response(styleComptePilote(), {
      headers: { ...securite, "Content-Type": "text/css; charset=utf-8" },
    });
  }
  if (mode === "preprod" && chemin === "/recette/discussions-compte") {
    if (env.QA_DISCUSSIONS_HUMAINES !== "1" || !env.DB) return null;
    const headers = { ...securite, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
    const reponse = (erreur, status) => new Response(JSON.stringify({ erreur }), { status, headers });
    if (requete.method !== "GET" && requete.method !== "POST") return reponse("methode-non-autorisee", 405);
    if (requete.method === "POST" && requete.headers.get("origin") !== url.origin) return reponse("origine-refusee", 403);
    const authorization = requete.headers.get("authorization");
    if (!/^Bearer [A-Za-z0-9_-]{43}$/.test(authorization ?? "")) return reponse("non-connecte", 401);
    const profil = await application.fetch(new Request(new URL(local + "moi", url.origin), { headers: { authorization } }),
      { DB: env.DB, COMPTES_LOCAUX_SECRET: env.COMPTES_LOCAUX_SECRET, ORIGINES_AUTORISEES: url.origin }, ctx);
    if (profil.status === 401) return reponse("non-connecte", 401);
    if (!profil.ok) return reponse("session-indisponible", 503);
    const { id } = await profil.json();
    return klDiscussionsCompteQa(requete, env, url, mode, id);
  }
  if (!methodes.has(chemin)) return null;
  const entetes = new Headers(securite);
  entetes.set("content-type", "application/json; charset=utf-8");
  entetes.set("cache-control", "no-store");
  const json = (contenu, statut = 200) => new Response(JSON.stringify(contenu), { status: statut, headers: entetes });
  if (requete.method !== methodes.get(chemin)) return json({ erreur: "methode-non-autorisee" }, 405);
  if ((chemin === local + "moi" || chemin === local + "souscription") &&
      !/^Bearer [A-Za-z0-9_-]{43}$/.test(requete.headers.get("authorization") ?? "")) {
    return json({ erreur: "non-connecte" }, 401);
  }
  if (requete.method === "POST" && requete.headers.get("origin") !== url.origin) {
    return json({ erreur: "origine-refusee" }, 403);
  }
  const lireCorpsQa = async (r) => {
    const lecteur = r.clone().body?.getReader();
    if (!lecteur || !r.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return { statut: 400 };
    let taille = 0, texte = "";
    const decodeur = new TextDecoder();
    while (true) {
      const { done, value } = await lecteur.read();
      if (done) break;
      taille += value.byteLength;
      if (taille > 4096) { void lecteur.cancel(); return { statut: 413 }; }
      texte += decodeur.decode(value, { stream: true });
    }
    try { return { corps: JSON.parse(texte + decodeur.decode()) }; } catch { return { statut: 400 }; }
  };
  let courrielInscription, jetable = false;
  if (chemin === local + "inscription" || chemin === local + "connexion") {
    const { corps, statut } = await lireCorpsQa(requete);
    if (statut) return json({ erreur: statut === 413 ? "corps-trop-long" : "corps-invalide" }, statut);
    if (!/^test-[a-z0-9][a-z0-9._-]{1,26}$/.test(corps?.identifiant ?? "")) {
      return json({ erreur: "identifiant-technique-requis" }, 400);
    }
    if (chemin === local + "inscription") {
      courrielInscription = typeof corps.courriel === "string" ? corps.courriel.trim().toLowerCase() : "";
      const [partie, domaine, ...suite] = courrielInscription.split("@");
      if (suite.length || domaine !== mode + ".kermiclab.online" || partie.length > 64 ||
          !/^[a-z0-9-]+\.[a-z0-9-]+$/.test(partie)) {
        return json({ erreur: "courriel-technique-requis" }, 400);
      }
      jetable = corps.jetableQa === true;
      if (jetable) {
        const suffixe = /^[a-z0-9]{6,18}$/.test(corps.identifiant.slice("test-qacycle-".length))
          && corps.identifiant.startsWith("test-qacycle-") ? corps.identifiant.slice("test-qacycle-".length) : "";
        if (!suffixe || partie !== "cycle." + suffixe) return json({ erreur: "compte-jetable-non-conforme" }, 400);
        try {
          await env.DB.prepare("SELECT compte_id FROM comptes_qa_v02 WHERE compte_id=? LIMIT 1").bind("").first();
        } catch { return json({ erreur: "schema-qa-indisponible" }, 503); }
      }
      if (await env.DB.prepare("SELECT 1 FROM comptes_contacts WHERE courriel=?").bind(courrielInscription).first()) {
        return json({ erreur: "courriel-deja-utilise" }, 409);
      }
    }
  }
  // Conserver les protections et le limiteur du service de comptes ; base et secrets du Worker courant uniquement.
  const envCompte = { DB: env.DB, COMPTES_LOCAUX_SECRET: env.COMPTES_LOCAUX_SECRET, ORIGINES_AUTORISEES: url.origin,
    ...(mode === "recette" && env.QA_STRIPE_DROITS_V1 === "1" ? { QA_STRIPE_DROITS_V1: "1" } : {}),
    ...(env.RELECTURES_ACTIVITES_ACTIVES==="true" ? {RELECTURES_ACTIVITES_ACTIVES:"true"} : {}) };
  if (chemin !== "/recette/session-compte" && chemin !== "/recette/modules-compte" && chemin !== "/recette/devoirs-qa" && chemin !== "/recette/gestion-compte-qa" && chemin !== "/recette/stripe-compte-qa" && chemin !== "/recette/stripe-achat-qa" && chemin !== local + "inscription") {
    return application.fetch(requete, envCompte, ctx);
  }
  const inscription = chemin === local + "inscription"
    ? await application.fetch(requete, envCompte, ctx) : null;
  if (inscription && !inscription.ok) return inscription;
  const authorization = requete.headers.get("authorization");
  const entree = inscription ? "Bearer " + (await inscription.clone().json()).jeton : authorization;
  if (!/^Bearer [A-Za-z0-9_-]{43}$/.test(entree ?? "")) return json({ connecte: false }, 401);
  const requeteInterne = (path) => new Request(new URL(path, url.origin), { headers: { authorization: entree } });
  if (inscription) {
    const propre = await application.fetch(requeteInterne(local + "moi"), envCompte, ctx);
    if (!propre.ok) return json({ erreur: "contact-indisponible" }, 503);
    const { id } = await propre.json();
    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id ?? "")) {
      return json({ erreur: "contact-indisponible" }, 503);
    }
    const contact = env.DB.prepare("INSERT INTO comptes_contacts (compte_local_id,courriel,source,verifie_le) VALUES (?,?,'synthetique',NULL) ON CONFLICT(compte_local_id) DO NOTHING")
      .bind(id, courrielInscription);
    if (jetable) {
      await env.DB.batch([contact, env.DB.prepare("INSERT INTO comptes_qa_v02 (compte_id,jetable) VALUES (?,1)").bind(id)]);
    } else await contact.run();
    return inscription;
  }
  const [profil, abonnement] = await Promise.all([
    application.fetch(requeteInterne(local + "moi"), envCompte, ctx),
    application.fetch(requeteInterne(local + "souscription"), envCompte, ctx),
  ]);
  if (profil.status === 401) return json({ connecte: false }, 401);
  if (!profil.ok) return json({ erreur: "session-indisponible" }, 503);
  const compte = await profil.json();
  if (typeof compte?.id !== "string") return json({ erreur: "session-indisponible" }, 503);
  // L’enrôlement métier est administré sur D1, jamais par le formulaire.
  const porteeDevoirsQa = async () => {
    const contact = await env.DB.prepare(`SELECT c.courriel, q.jetable FROM comptes_contacts c
      LEFT JOIN comptes_qa_v02 q ON q.compte_id=c.compte_local_id
      WHERE c.compte_local_id=? AND c.source='synthetique' AND c.verifie_le IS NULL`).bind(compte.id).first();
    const [identifiant,domaine,...suite]=(contact?.courriel ?? "").split("@");
    if (suite.length || domaine !== mode+".kermiclab.online") return null;
    if (contact.jetable===1 && /^cycle\.[a-z0-9]{6,18}$/.test(identifiant)) return {jetable:true};
    if (contact.jetable===1 || !/^qa\.[a-z0-9-]+$/.test(identifiant)) return null;
    try {
      const row = await env.DB.prepare("SELECT cohorte FROM cohortes_devoirs_qa WHERE compte_id=?").bind(compte.id).first();
      return row?.cohorte ? {cohorte:row.cohorte} : null;
    } catch { return null; } // En l’absence du registre, aucun accès réutilisable.
  };
  if (chemin === "/recette/devoirs-qa") {
    if (!abonnement.ok) return json({erreur:"session-indisponible"}, abonnement.status === 401 ? 401 : 503);
    const portee=await porteeDevoirsQa();
    if (!portee) return json({erreur:"parcours-reserve-qa"},403);
    const droits=await abonnement.json();
    const roles=Array.isArray(droits?.roles)?droits.roles.map(r=>r?.id):[];
    const options={
      foyer:{role:"parent",racine:"/api/famille/",cle:"enfantId",
        relations:"SELECT f.enfant_id AS id, f.prenom AS nom FROM familles_liens f WHERE f.parent_id=?"},
      classe:{role:"prof",racine:"/api/professeur/",cle:"eleveId",
        relations:"SELECT p.eleve_id AS id, p.pseudo AS nom FROM professeurs_eleves p WHERE p.prof_id=?"},
    };
    const quiz=[
      ["Quelle fraction est égale à la moitié ?",["2/4","1/3","3/4"],0],
      ["Quel nombre est le dénominateur de 3/7 ?",["3","7","10"],1],
      ["Quelle fraction est la plus grande ?",["1/8","3/8","5/8"],2],
      ["Combien vaut 1/5 + 2/5 ?",["3/5","3/10","2/5"],0],
      ["Combien de quarts font une unité ?",["2","4","8"],1],
    ];
    const internes=(route,method="GET",data)=>application.fetch(new Request(new URL(route,url.origin), {
      method,headers:{authorization:entree,...(data?{origin:url.origin,"content-type":"application/json"}:{})},...(data?{body:JSON.stringify(data)}:{}),
    }),envCompte,ctx);
    async function cibles(option) {
      if (!roles.includes(option.role)) return [];
      const base = `SELECT x.id,x.nom FROM (${option.relations}) x
        JOIN comptes_contacts c ON c.compte_local_id=x.id`;
      const filtre = "WHERE c.source='synthetique' AND c.verifie_le IS NULL AND c.courriel GLOB ?";
      const r = portee.jetable
        ? await env.DB.prepare(`${base} JOIN comptes_qa_v02 q ON q.compte_id=x.id
            ${filtre} AND q.jetable=1 ORDER BY x.nom LIMIT 200`)
            .bind(compte.id, "cycle.*@" + mode + ".kermiclab.online").all()
        : await env.DB.prepare(`${base} JOIN cohortes_devoirs_qa m ON m.compte_id=x.id
            LEFT JOIN comptes_qa_v02 q ON q.compte_id=x.id
            ${filtre} AND COALESCE(q.jetable,0)=0 AND m.cohorte=? ORDER BY x.nom LIMIT 200`)
            .bind(compte.id, "qa.*@" + mode + ".kermiclab.online", portee.cohorte).all();
      return r.results ?? [];
    }
    const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
    let corps=null;
    if (requete.method==="POST") {
      const lu=await lireCorpsQa(requete);
      if (lu.statut || !lu.corps || typeof lu.corps!=="object" || Array.isArray(lu.corps)) return json({erreur:"devoir-invalide"},400);
      corps=lu.corps;
    }
    const espace=corps?.espace??url.searchParams.get("espace");
    const id=corps?.id??url.searchParams.get("id");
    const relectureActive=envCompte.RELECTURES_ACTIVITES_ACTIVES==="true";
    const estPilote=a=>a?.statut==="active" && a.type==="evaluation" && typeof a.parametres?.libelle==="string"
      && a.parametres.libelle.startsWith("QA Fractions - ") && a.parametres?.notions?.length===1
      && a.parametres.notions[0]==="fractions" && a.parametres.nbQuestions===5;
    const vueAdulte=async (id,o)=>{
      const personnes=await cibles(o);
      const parId=new Map(personnes.map(x=>[x.id,x.nom]));
      if (!relectureActive || !parId.size) return {id,cibles:personnes,relectures:[]};
      const r=await internes(o.racine+(id==="foyer"?"tableau":"activites"));
      if (!r.ok) return {id,cibles:personnes,relectures:[],relectureIndisponible:true};
      const b=await r.json();
      const travaux=new Map((b.activites??[]).filter(estPilote).map(x=>[x.id,x.parametres.libelle.slice(15)]));
      const origine=id==="foyer"?"famille":"professeur";
      const lus=await env.DB.prepare("SELECT activite_id,eleve_id FROM relectures_activites WHERE origine=? AND auteur_id=?")
        .bind(origine,compte.id).all();
      const paires=new Set((lus.results??[]).map(x=>x.activite_id+":"+x.eleve_id));
      return {id,cibles:personnes,relectures:(b.resultats??[]).filter(x=>x.termine===true&&parId.has(x.eleve)&&travaux.has(x.activite))
        .slice(0,200).map(x=>({id:x.activite,cible:x.eleve,titre:travaux.get(x.activite),nom:parId.get(x.eleve),relu:paires.has(x.activite+":"+x.eleve)}))};
    };
    if (requete.method==="GET" && !espace && !id) {
      const liste=await Promise.all(Object.entries(options).filter(([,o])=>roles.includes(o.role)).map(([id,o])=>vueAdulte(id,o)));
      return json({espaces:liste,relectureActive});
    }
    if (!Object.hasOwn(options,espace)) return json({erreur:"espace-invalide"},400);
    const option=options[espace];
    if (corps?.action==="attribuer") {
      if (Object.keys(corps).sort().join(",")!=="action,cible,echeance,espace,titre" || !uuid.test(corps.cible??"")
          || typeof corps.titre!=="string" || !/^[\p{L}\p{M}\p{N} _'-]{1,48}$/u.test(corps.titre.trim())
          || typeof corps.echeance!=="string" || !/^\d{4}-\d{2}-\d{2}$/.test(corps.echeance))return json({erreur:"devoir-invalide"},400);
      if (!(await cibles(option)).some(x=>x.id===corps.cible)) return json({erreur:"destinataire-non-disponible"},403);
      const r=await internes(option.racine+"activites","POST",{
        type:"evaluation",cible:{[option.cle]:corps.cible},notions:["fractions"],nbQuestions:5,
        libelle:"QA Fractions - "+corps.titre.trim(),echeance:corps.echeance,
      });
      const b=await r.json();
      return r.status===201&&uuid.test(b.id??"")?json({id:b.id},201):json({erreur:b.erreur??"attribution-indisponible"},r.ok?503:r.status);
    }
    if (!uuid.test(id??"")) return json({erreur:"devoir-invalide"},400);
    if (corps?.action==="relire") {
      if (!relectureActive) return json({erreur:"relecture-non-active"},404);
      if (Object.keys(corps).sort().join(",")!=="action,cible,espace,id" || !uuid.test(corps.cible??"")) return json({erreur:"relecture-invalide"},400);
      if (!roles.includes(option.role)) return json({erreur:"relecture-hors-perimetre"},403);
      const cible=(await vueAdulte(espace,option)).relectures.find(x=>x.id===id&&x.cible===corps.cible);
      if (!cible) return json({erreur:"devoir-non-remis-ou-hors-perimetre"},404);
      const famille=espace==="foyer", origine=famille?"famille":"professeur";
      const requetePerimetre=famille
        ? `FROM familles_activites a
          JOIN familles_resultats r ON r.activite_id=a.id AND r.termine=1
          JOIN familles_liens l ON l.enfant_id=r.enfant_id AND l.parent_id=a.parent_id
          WHERE a.statut='active' AND (a.enfant_id IS NULL OR a.enfant_id=r.enfant_id)
            AND a.id=? AND a.parent_id=? AND r.enfant_id=?`
        : `FROM professeurs_activites a
          JOIN professeurs_resultats r ON r.activite_id=a.id AND r.termine=1
          JOIN professeurs_eleves l ON l.eleve_id=r.eleve_id AND l.prof_id=a.prof_id
          WHERE a.statut='active' AND (a.eleve_id=r.eleve_id OR (a.classe_id IS NOT NULL AND a.classe_id=l.classe_id))
            AND a.id=? AND a.prof_id=? AND r.eleve_id=?`;
      const cibleSql=famille?"r.enfant_id":"r.eleve_id", auteurSql=famille?"a.parent_id":"a.prof_id";
      await env.DB.prepare(`INSERT INTO relectures_activites (origine,activite_id,eleve_id,auteur_id)
        SELECT ?,a.id,${cibleSql},${auteurSql} ${requetePerimetre} ON CONFLICT DO NOTHING`)
        .bind(origine,id,compte.id,corps.cible).run();
      const row=await env.DB.prepare(`SELECT m.revu_le FROM
        (SELECT a.id AS activite_id, ${cibleSql} AS eleve_id, ${auteurSql} AS auteur_id ${requetePerimetre}) x
        JOIN relectures_activites m ON m.origine=? AND m.activite_id=x.activite_id
          AND m.eleve_id=x.eleve_id AND m.auteur_id=x.auteur_id`)
        .bind(id,compte.id,corps.cible,origine).first();
      return row?.revu_le ? json({relu:true}) : json({erreur:"devoir-non-remis-ou-hors-perimetre"},404);
    }
    const recu=await internes(option.racine+"mes-activites");
    if (!recu.ok) return json({erreur:"travaux-indisponibles"},503);
    const travail=(await recu.json()).activites?.find(a=>a.id===id&&a.type==="evaluation"&&typeof a.parametres?.libelle==="string"&&a.parametres.libelle.startsWith("QA Fractions - ")
      && Array.isArray(a.parametres?.notions)&&a.parametres.notions.join(",")==="fractions"&&a.parametres?.nbQuestions===5);
    if (!travail) return json({erreur:"devoir-introuvable"},404);
    if (!portee.jetable) {
      // La relation native donne accès au travail ; le pilote QA impose aussi
      // que son auteur appartienne encore à la même cohorte métier.
      const perimetre = espace==="foyer"
        ? ["familles_activites", "parent_id"] : ["professeurs_activites", "prof_id"];
      const auteur = await env.DB.prepare(`SELECT 1 AS autorise FROM ${perimetre[0]} a
        JOIN cohortes_devoirs_qa m ON m.compte_id=a.${perimetre[1]}
        JOIN comptes_contacts c ON c.compte_local_id=m.compte_id
        LEFT JOIN comptes_qa_v02 q ON q.compte_id=m.compte_id
        WHERE a.id=? AND m.cohorte=? AND c.source='synthetique' AND c.verifie_le IS NULL
          AND c.courriel GLOB ? AND COALESCE(q.jetable,0)=0`)
        .bind(id,portee.cohorte,"qa.*@"+mode+".kermiclab.online").first();
      if (auteur?.autorise!==1) return json({erreur:"devoir-introuvable"},404);
    }
    if (requete.method==="GET") {
      const row=relectureActive && travail.resultat?.termine===true
        ? await env.DB.prepare("SELECT 1 AS lu FROM relectures_activites WHERE origine=? AND activite_id=? AND eleve_id=? LIMIT 1")
          .bind(espace==="foyer"?"famille":"professeur",id,compte.id).first() : null;
      return json({titre:travail.parametres.libelle.slice(15),termine:travail.resultat?.termine===true,
        relu:row?.lu===1, questions:quiz.map(([question,choix])=>({question,choix}))});
    }
    if (corps.action!=="remettre" || Object.keys(corps).sort().join(",")!=="action,espace,id,reponses" || !Array.isArray(corps.reponses)
        || corps.reponses.length!==quiz.length || corps.reponses.some(x=>!Number.isInteger(x)||x<0||x>2))return json({erreur:"reponses-invalides"},400);
    if (travail.resultat?.termine) return json({erreur:"deja-remis"},409);
    const reussis=quiz.filter(([, , cle],i)=>corps.reponses[i]===cle).length;
    const remis=await internes(option.racine+"resultats","PUT",{resultats:[{activite:id,termine:true,total:quiz.length,reussis}]});
    if (!remis.ok || (await remis.json()).enregistres!==1) return json({erreur:"remise-non-confirmee"},409);
    return json({remis:true,total:quiz.length,reussis});
  }
  if (chemin === "/recette/modules-compte") {
    if (!abonnement.ok) return json({ erreur:"session-indisponible" }, abonnement.status === 401 ? 401 : 503);
    const vue = url.searchParams.get("vue");
    if (!["agenda","bureau","espaces","progression"].includes(vue)) return json({ erreur:"vue-inconnue" },400);
    const droit = await abonnement.json();
    const roles = Array.isArray(droit?.roles) ? droit.roles.map(r => r?.id).filter(r => typeof r === "string") : [];
    if (!roles.length && typeof compte.attribution?.role_id === "string") roles.push(compte.attribution.role_id);
    const infos = { connecte:true, roles, offre:droit?.actuelle?.libelle ?? null, activites:[], activitesDisponibles:true };
    if (vue === "espaces") return json(infos);
    if (vue === "agenda") {
      const contactQa = await env.DB.prepare("SELECT courriel FROM comptes_contacts WHERE compte_local_id=? AND source='synthetique' AND verifie_le IS NULL").bind(compte.id).first();
      if (/^(?:qa|cycle)\.[a-z0-9-]+@/.test(contactQa?.courriel ?? "") && contactQa.courriel.endsWith("@" + mode + ".kermiclab.online")) {
        const pref = await env.DB.prepare("SELECT vue_agenda FROM comptes_qa_v02 WHERE compte_id=?").bind(compte.id).first();
        infos.vueAgenda = pref?.vue_agenda ?? "kanban";
      }
    }
    const lusModules=envCompte.RELECTURES_ACTIVITES_ACTIVES==="true"
      ? await env.DB.prepare("SELECT origine,activite_id FROM relectures_activites WHERE eleve_id=?").bind(compte.id).all()
      : {results:[]};
    const relusModules=new Set((lusModules.results??[]).map(x=>x.origine+":"+x.activite_id));
    const sources = [["/api/famille/mes-activites","Famille"],["/api/professeur/mes-activites","Classe"]];
    const lireActivites = async ([route, origine]) => {
      const r = await application.fetch(requeteInterne(route), envCompte, ctx);
      if (!r.ok) throw Error("activites-indisponibles");
      const data = await r.json();
      if (!Array.isArray(data?.activites)) throw Error("format-activites-inattendu");
      return data.activites.slice(0,100).map(a => ({
        titre: String(a.parametres?.titre || a.parametres?.libelle || a.parametres?.notion || a.type || "Activité").slice(0,150),
        origine, echeance: /^\d{4}-\d{2}-\d{2}$/.test(a.echeance ?? "") ? a.echeance : null,
        termine: a.resultat?.termine === true, ...(a.resultat?.termine===true &&
          relusModules.has((origine==="Famille"?"famille":"professeur")+":"+a.id) ? {relu:true} : {}),
        ...(vue === "bureau" && a.type === "evaluation" && typeof a.parametres?.libelle==="string"&&a.parametres.libelle.startsWith("QA Fractions - ")
          && /^[0-9a-f-]{36}$/i.test(a.id??"") ? {devoirQa:{id:a.id,espace:origine==="Famille"?"foyer":"classe"}} : {}),
      }));
    };
    if (vue === "bureau") {
      infos.devoirsQa = Boolean(await porteeDevoirsQa());
      // Ne projeter que le résumé des activités du périmètre que l’API native autorise au compte.
      const perimetres = [
        ["parent", "/api/famille/tableau", "Foyer"],
        ["prof", "/api/professeur/activites", "Classe"],
      ].filter(([role]) => roles.includes(role));
      infos.travauxAttribues = await Promise.all(perimetres.map(async ([, route, espace]) => {
        try {
          const r = await application.fetch(requeteInterne(route), envCompte, ctx);
          if (!r.ok) return { espace, disponible:false, travaux:[] };
          const data = await r.json();
          if (!Array.isArray(data?.activites)) return { espace, disponible:false, travaux:[] };
          const parActivite=new Map();
          for (const r of Array.isArray(data.resultats) ? data.resultats : []) {
            if (r?.termine !== true || typeof r.activite !== "string" || typeof r.eleve !== "string") continue;
            if (!parActivite.has(r.activite)) parActivite.set(r.activite,new Set());
            parActivite.get(r.activite).add(r.eleve);
          }
          const travaux = data.activites.filter(a => a && a.statut !== "archivee").slice(0,200).map(a => ({
            titre: String(a.parametres?.titre || a.parametres?.libelle || a.parametres?.notion || a.type || "Activité").slice(0,150),
            echeance: /^\d{4}-\d{2}-\d{2}$/.test(a.echeance ?? "") ? a.echeance : null,
            remises: Array.isArray(data.resultats) ? (parActivite.get(a.id)?.size ?? 0) : null,
          }));
          return { espace, disponible:true, travaux };
        } catch { return { espace, disponible:false, travaux:[] }; }
      }));
    }
    const lectures = await Promise.allSettled(sources.map(lireActivites));
    infos.activitesDisponibles = lectures.every(r => r.status === "fulfilled");
    infos.activites = lectures.flatMap(r => r.status === "fulfilled" ? r.value : []);
    if (vue === "agenda") infos.activites.sort((a,b)=>(a.echeance??"").localeCompare(b.echeance??""));
    return json(infos);
  }
  if (chemin === "/recette/gestion-compte-qa" || chemin === "/recette/stripe-compte-qa" || chemin === "/recette/stripe-achat-qa") {
    // L’identité vient du Worker et jamais d’un champ fourni par le navigateur.
    if (!abonnement.ok) return json({ erreur: "session-qa-indisponible" }, abonnement.status === 401 ? 401 : 503);
    const contact = await env.DB.prepare("SELECT courriel FROM comptes_contacts WHERE compte_local_id=? AND source='synthetique' AND verifie_le IS NULL")
      .bind(compte.id).first();
    // Mika demeure hors du jeu persistant de QA. N’exposer aucun profil réel.
    const domaine = "@" + mode + ".kermiclab.online";
    if (!contact?.courriel?.endsWith(domaine) || !/^(?:qa|cycle)\.[a-z0-9-]+@/.test(contact.courriel)) return json({ erreur: "profil-hors-qa" }, 403);
    try {
      const row = () => env.DB.prepare("SELECT jetable,pseudo,vue_agenda FROM comptes_qa_v02 WHERE compte_id=?").bind(compte.id).first();
      const jetableQa = async () => (await row())?.jetable === 1 && /^cycle\.[a-z0-9]{6,18}@/.test(contact.courriel);
      if (chemin === "/recette/stripe-compte-qa" || chemin === "/recette/stripe-achat-qa") {
        const serviceStripe = chemin === "/recette/stripe-achat-qa"
          ? (mode === "recette" ? env.STRIPE_ACHAT_RECETTE : env.STRIPE_ACHAT_PREPROD) : env.STRIPE_RECETTE;
        if (env.QA_STRIPE_SANDBOX !== "1" || !serviceStripe?.fetch) {
          return json({ erreur: "sandbox-qa-desactivee" }, 503);
        }
        if (!await jetableQa()) return json({ erreur: "compte-non-jetable" }, 403);
        const registre = () => env.DB.prepare("SELECT ref,plan,cycle,etat,stripe_ref,fin,annule_le,cree_le FROM stripe_qa_v02 WHERE compte_id=?")
          .bind(compte.id).first();
        const recu = (r) => json({ sandbox: true, droitsApplicatifsModifies: false, etat: r?.etat ?? "disponible",
          ...(r && { offre: r.plan, cycle: r.cycle, fin: r.fin, annuleLe: r.annule_le, facture: r.etat === "demande" ? null : 0 }) });
        if (requete.method === "GET" && chemin !== "/recette/stripe-achat-qa") return recu(await registre());
        const { corps, statut } = requete.method === "GET" ? {corps:{}} : await lireCorpsQa(requete);
        if (statut || !corps || typeof corps !== "object" || Array.isArray(corps)) return json({ erreur: "corps-invalide" }, statut || 400);
        const cles = Object.keys(corps).sort().join(",");
        const envoyer = async (path, data) => {
          try {
            // Sur les dates de compatibilité Workers antérieures à 2026-12-22,
            // le mode "error" n'est pas activé par défaut. Ne jamais suivre une redirection.
            const r = await serviceStripe.fetch("https://stripe-recette.internal" + path, {
              method: "POST", redirect: "manual", headers: { "content-type": "application/json" }, body: JSON.stringify(data)
            });
            if (r.status >= 300 && r.status < 400) return { diagnostic: "redirection-sandbox-refusee" };
            let body;
            try { body = await r.json(); } catch { return { diagnostic: "reponse-sandbox-invalide" }; }
            if (r.ok) return body;
            const diagnostics = new Set(["cle-non-conforme", "mauvais-compte", "rapprochement-requis", "stripe-non-confirme", "refuse"]);
            const phases = new Set(["compte", "tarifs", "client", "creation-client", "carte", "abonnement"]);
            return {
              diagnostic: diagnostics.has(body?.etat) ? body.etat : "service-sandbox-non-disponible",
              ...(phases.has(body?.phase) && { phase: body.phase }),
              ...(Number.isInteger(body?.http) && body.http >= 400 && body.http <= 599 && { httpStripe: body.http })
            };
          } catch { return { diagnostic: "liaison-sandbox-indisponible" }; }
        };
        if (chemin === "/recette/stripe-achat-qa") {
          if (mode === "recette" && env.QA_STRIPE_DROITS_V1 === "1") {
            const droits = await servirDroitsStripeQa(env, compte.id, corps, requete.method, envoyer, json);
            if (droits) return droits;
          }
          if (["acheter-droits","annuler-renouvellement"].includes(corps.action)) return json({erreur:"droits-sandbox-desactives"},409);
          const reg = () => env.DB.prepare("SELECT ref,etat,stripe_ref,facture_centimes,cree_le,change_le FROM stripe_achat_qa WHERE compte_id=?").bind(compte.id).first();
          const recuAchat = r => json({sandbox:true, etat:r?.etat ?? "disponible", factureCentimes:r?.facture_centimes ?? null,
            offre:r && ["mensuel","changement","annuel"].includes(r.etat) ? "Solo sans IA · " + (r.etat === "annuel" ? "annuel" : "mensuel") : null,
            droitsDeTest:{ai:false}, droitsReelsModifies:false});
          let r = await reg();
          if (requete.method === "GET") return recuAchat(r);
          if (await env.DB.prepare("SELECT 1 FROM stripe_qa_v02 WHERE compte_id=?").bind(compte.id).first())
            return json({erreur:"cycle-essai-existant"},409);
          const a = corps?.action;
          if(statut || !corps || Array.isArray(corps) || Object.keys(corps).sort().join()!=="action,confirmation" ||
             !["acheter","annualiser","annuler"].includes(a) || corps.confirmation !== "SOLO-SANDBOX-" + a.toUpperCase())
            return json({erreur:"confirmation-qa-invalide"},400);
          const now = Math.floor(Date.now()/1000);
          if(a === "acheter"){
            if(!r){
              try {
                await env.DB.prepare("INSERT INTO stripe_achat_qa (ref,compte_id) VALUES(?,?) ON CONFLICT(compte_id) DO NOTHING").bind(crypto.randomUUID(),compte.id).run();
              } catch (e) {
                if (String(e?.message).includes("qa-achats-plafond"))
                  return json({ erreur: "plafond-achats-qa-atteint" }, 429);
                throw e;
              }
              r = await reg();
            }
            if(r?.etat==="mensuel")return recuAchat(r);
            if(r?.etat!=="demande" || now-r.cree_le>72000)return json({erreur:"rapprochement-sandbox-requis"},409);
          }else if(a==="annualiser"){
            if(r?.etat==="annuel")return recuAchat(r);
            if(!r?.stripe_ref || !["mensuel","changement"].includes(r.etat))return json({erreur:"achat-initial-non-confirme"},409);
            if(r.etat==="mensuel"){
              await env.DB.prepare("UPDATE stripe_achat_qa SET etat='changement',change_le=? WHERE ref=? AND etat='mensuel'").bind(now,r.ref).run();
              r=await reg();
            }
            if(r?.etat!=="changement" || !r.change_le || now-r.change_le>72000)return json({erreur:"rapprochement-sandbox-requis"},409);
          }else{
            if(r?.etat==="annule")return recuAchat(r);
            if(!r?.stripe_ref || !["mensuel","annuel"].includes(r.etat))return json({erreur:"achat-initial-non-confirme"},409);
          }
          const b = await envoyer("/solo-achat-qa", {action:a, ref:r.ref, ...(a==="acheter"?{}:{stripe:r.stripe_ref})});
          const failAchat=()=>json({erreur:"stripe-achat-non-confirme",diagnostic:b?.diagnostic ?? "recu-sandbox-invalide",...(b?.phase&&{phase:b.phase})},503);
          if(!/^sub_[A-Za-z0-9]+$/.test(b?.stripe??"") || (a!=="acheter"&&b.stripe!==r.stripe_ref))return failAchat();
          if(a==="acheter"){
            if(b.etat!=="mensuel" || b.facture!==99)return failAchat();
            await env.DB.prepare("UPDATE stripe_achat_qa SET etat='mensuel',stripe_ref=?,facture_centimes=? WHERE ref=? AND etat='demande'").bind(b.stripe,b.facture,r.ref).run();
          }else if(a==="annualiser"){
            if(b.etat!=="annuel" || ![99,990].includes(b.facture))return failAchat();
            await env.DB.prepare("UPDATE stripe_achat_qa SET etat='annuel',facture_centimes=? WHERE ref=? AND etat='changement'").bind(b.facture,r.ref).run();
          }else{
            if(b.etat!=="annule" || !Number.isSafeInteger(b.annuleLe))return failAchat();
            await env.DB.prepare("UPDATE stripe_achat_qa SET etat='annule',annule_le=? WHERE ref=? AND etat IN ('mensuel','annuel','changement')").bind(b.annuleLe,r.ref).run();
          }
          return recuAchat(await reg());
        }
        let r = await registre();
        if (corps.action === "essai" && cles === "action,cycle,offre"
            && ["solo-base","solo-ia","parent","enseignant","parent-prof"].includes(corps.offre)
            && ["week","month","year"].includes(corps.cycle)) {
          if (!r) {
            try {
              await env.DB.prepare("INSERT INTO stripe_qa_v02 (ref,compte_id,plan,cycle) VALUES (?,?,?,?) ON CONFLICT(compte_id) DO NOTHING")
                .bind(crypto.randomUUID(), compte.id, corps.offre, corps.cycle).run();
            } catch (e) {
              if (String(e?.message).includes("qa-stripe-plafond")) return json({ erreur: "plafond-qa-atteint" }, 429);
              throw e;
            }
            r = await registre();
          }
          if (!r || r.plan !== corps.offre || r.cycle !== corps.cycle || r.etat === "annule") return json({ erreur: "commande-qa-deja-initiee" }, 409);
          if (r.etat === "essai") return recu(r);
          if (Date.now() / 1000 - r.cree_le > 72000) return json({ erreur: "rapprochement-sandbox-requis" }, 409);
          const b = await envoyer("/card-trial", { ref: r.ref, plan: r.plan, interval: r.cycle, extra: 0 });
          if (b?.etat !== "confirme" || !/^sub_[A-Za-z0-9]+$/.test(b.ref ?? "") ||
              b.carte !== "Visa-test" || b.facture !== 0 || !Number.isSafeInteger(b.fin) || b.fin <= Date.now() / 1000) {
            return json({ erreur: "essai-sandbox-non-confirme", diagnostic: b?.diagnostic ?? "recu-sandbox-invalide", ...(b?.phase && { phase: b.phase }), ...(b?.httpStripe && { httpStripe: b.httpStripe }) }, 503);
          }
          await env.DB.prepare("UPDATE stripe_qa_v02 SET etat='essai',stripe_ref=?,fin=? WHERE ref=? AND etat='demande'")
            .bind(b.ref, b.fin, r.ref).run();
          return recu(await registre());
        }
        if (corps.action === "annuler" && cles === "action,confirmation" && corps.confirmation === "ANNULER-ESSAI-QA") {
          if (r?.etat === "annule") return recu(r);
          if (r?.etat !== "essai" || !r.stripe_ref) return json({ erreur: "essai-sandbox-non-confirme" }, 409);
          const b = await envoyer("/card-trial-cancel", { ref: r.ref, stripe: r.stripe_ref });
          if (b?.etat !== "annule" || b.ref !== r.stripe_ref || b.facture !== 0 || !Number.isSafeInteger(b.annuleLe)) {
            return json({ erreur: "annulation-sandbox-non-confirmee" }, 503);
          }
          await env.DB.prepare("UPDATE stripe_qa_v02 SET etat='annule',annule_le=? WHERE ref=? AND etat='essai'")
            .bind(b.annuleLe, r.ref).run();
          return recu(await registre());
        }
        return json({ erreur: "action-stripe-qa-invalide" }, 400);
      }
      const etat = (r) => json({ pseudo: r?.pseudo ?? "", vueAgenda: r?.vue_agenda ?? "kanban", jetable: r?.jetable === 1 });
      if (requete.method === "GET") return etat(await row());
      const { corps, statut } = await lireCorpsQa(requete);
      if (statut || !corps || typeof corps !== "object" || Array.isArray(corps)) return json({ erreur: "corps-invalide" }, statut || 400);
      const cles = Object.keys(corps).sort().join(",");
      if (corps.action === "vue-agenda" && cles === "action,vueAgenda") {
        if (!["kanban","jour","semaine","mois","liste"].includes(corps.vueAgenda)) return json({ erreur:"vue-invalide" },400);
        await env.DB.prepare(`INSERT INTO comptes_qa_v02 (compte_id,vue_agenda) VALUES (?,?)
          ON CONFLICT(compte_id) DO UPDATE SET vue_agenda=excluded.vue_agenda`).bind(compte.id,corps.vueAgenda).run();
        return etat(await row());
      }
      if (corps.action === "profil" && cles === "action,pseudo,vueAgenda") {
        const pseudo = typeof corps.pseudo === "string" ? corps.pseudo.trim() : null;
        if (pseudo === null || !/^[\p{L}\p{M}\p{N} _'-]{0,40}$/u.test(pseudo)
          || !["kanban", "jour", "semaine", "mois", "liste"].includes(corps.vueAgenda)) {
          return json({ erreur: "profil-invalide" }, 400);
        }
        await env.DB.prepare(`INSERT INTO comptes_qa_v02 (compte_id,pseudo,vue_agenda) VALUES (?,?,?)
          ON CONFLICT(compte_id) DO UPDATE SET pseudo=excluded.pseudo,vue_agenda=excluded.vue_agenda`)
          .bind(compte.id, pseudo, corps.vueAgenda).run();
        return etat(await row());
      }
      if (corps.action === "effacer-profil" && cles === "action,confirmation" && corps.confirmation === "EFFACER-PROFIL-QA") {
        if ((await row())?.jetable !== 1) return json({ erreur: "compte-non-jetable" }, 403);
        await env.DB.prepare("UPDATE comptes_qa_v02 SET pseudo='',vue_agenda='kanban' WHERE compte_id=?").bind(compte.id).run();
        return etat(await row());
      }
      if (corps.action === "supprimer" && cles === "action,confirmation,motDePasse" && corps.confirmation === "SUPPRIMER-COMPTE-QA"
          && typeof corps.motDePasse === "string" && corps.motDePasse.length <= 128) {
        if ((await row())?.jetable !== 1 || !/^cycle\.[a-z0-9]{6,18}@/.test(contact.courriel)) {
          return json({ erreur: "compte-non-jetable" }, 403);
        }
        const tableStripe = await env.DB.prepare("SELECT 1 AS presente FROM sqlite_master WHERE type='table' AND name=?").bind("stripe_qa_v02").first();
        if (tableStripe && await env.DB.prepare("SELECT 1 FROM stripe_qa_v02 WHERE compte_id=? AND etat!='annule'").bind(compte.id).first()) {
          return json({ erreur: "annuler-essai-avant-suppression" }, 409);
        }
        const tableAchat = await env.DB.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").bind("stripe_achat_qa").first();
        if (tableAchat && await env.DB.prepare("SELECT 1 FROM stripe_achat_qa WHERE compte_id=? AND etat!='annule'").bind(compte.id).first())
          return json({ erreur: "annuler-achat-avant-suppression" }, 409);
        // Applique la revérification du mot de passe, les cascades et la révocation de sessions du compte natif.
        // Les coffres chiffrés pseudonymes restent hors de ce mécanisme et n’ont aucun lien avec ce profil.
        return await application.fetch(new Request(new URL(local + "compte/supprimer", url.origin), {
          method: "POST", headers: { authorization: entree, origin: url.origin, "content-type": "application/json" },
          body: JSON.stringify({ motDePasse: corps.motDePasse }),
        }), envCompte, ctx);
      }
      return json({ erreur: "action-qa-invalide" }, 400);
    } catch { return json({ erreur: "schema-ou-action-qa-indisponible" }, 503); }
  }
  const offre = abonnement.ok ? await abonnement.json() : null;
  let roles = Array.isArray(offre?.roles)
    ? offre.roles.map(r => r?.id).filter(r => typeof r === "string")
    : [];
  if (!roles.length && typeof compte.attribution?.role_id === "string") roles = [compte.attribution.role_id];
  const contact = await env.DB.prepare("SELECT courriel FROM comptes_contacts WHERE compte_local_id=? AND source='synthetique' AND verifie_le IS NULL")
    .bind(compte.id).first();
  if (config?.lectureSessionCompteQA && (mode !== "recette" || !/^qa\.[a-z0-9-]+@recette\.kermiclab\.online$/.test(contact?.courriel ?? ""))) {
    return json({ erreur: "profil-hors-qa" }, 403);
  }
  return json({ connecte: true, id: compte.id, roles, environnement: mode, courriel: contact?.courriel ?? null,
    offre: typeof offre?.actuelle?.libelle === "string" ? offre.actuelle.libelle : null,
    etatOffre: offre ? (offre.actuelle?.libelle ? "disponible" : "absente") : "indisponible",
    ...(offre?.periodePayeeFin && { periodePayeeFin: offre.periodePayeeFin, annulationProgrammee: offre.annulationProgrammee }) });
}

// Le registre Sandbox renseigne la carte, sans redéfinir l’offre applicative.
export function libelleSouscriptionSandbox({ achat, essai }, fr = true) {
  const t = (a, b) => fr ? a : b;
  const plans = {
    "solo-base": t("Solo sans IA", "Solo without AI"), "solo-ia": t("Solo avec IA", "Solo with AI"),
    parent: t("Parent", "Parent"), enseignant: t("Enseignant", "Teacher"),
    "parent-prof": t("Parent et enseignant", "Parent and teacher"),
  };
  const cycles = { week:t("hebdomadaire","weekly"), month:t("mensuel","monthly"), year:t("annuel","annual") };
  if (achat?.etat === "annulation-programmee" && Number.isSafeInteger(achat.fin)) {
    return t("Renouvellement Sandbox arrêté · accès jusqu’au ", "Sandbox renewal stopped · access until ") + new Date(achat.fin*1000).toLocaleString(fr?"fr-FR":"en-GB");
  }
  if (achat?.etat === "mensuel" && achat.piloteDroits && achat.offre) {
    return t("Souscription Stripe Sandbox active : ", "Active Stripe Sandbox subscription: ") + achat.offre;
  }
  if (achat?.etat === "mensuel" || achat?.etat === "annuel") {
    const cycle = cycles[achat.etat === "annuel" ? "year" : "month"];
    return t("Souscription Stripe Sandbox active : Solo sans IA · ", "Active Stripe Sandbox subscription: Solo without AI · ") + cycle;
  }
  if (essai?.etat === "essai") {
    const formule = [plans[essai.offre], cycles[essai.cycle]].filter(x => typeof x === "string").join(" · ");
    return t("Essai Stripe Sandbox actif", "Active Stripe Sandbox trial") + (formule ? " : " + formule : "");
  }
  if (achat?.etat === "changement") return t("Stripe Sandbox : passage à l’annuel non confirmé", "Stripe Sandbox: annual change not confirmed");
  if (achat?.etat === "demande" || essai?.etat === "demande") return t("Stripe Sandbox : souscription non confirmée", "Stripe Sandbox: subscription not confirmed");
  if (achat?.etat === "indisponible" || essai?.etat === "indisponible") return t("Statut Stripe Sandbox indisponible", "Stripe Sandbox status unavailable");
  if (!achat || !essai) return t("Vérification de la souscription Stripe Sandbox…", "Checking Stripe Sandbox subscription…");
  if (achat.etat === "annule") return t("Souscription Stripe Sandbox annulée", "Stripe Sandbox subscription canceled");
  if (essai.etat === "annule") return t("Essai Stripe Sandbox annulé", "Stripe Sandbox trial canceled");
  return t("Aucune souscription Stripe Sandbox active", "No active Stripe Sandbox subscription");
}

export function afficherSessionPilote(mode) {
  if (window.__kermiclabComptePiloteInstalle) return;
  window.__kermiclabComptePiloteInstalle = true;
  const decorerConnexions = () => {
    const barre = document.querySelector("#compte-options-connexion .actions");
    if (!barre || barre.dataset.qaLogos) return;
    barre.dataset.qaLogos = "1";
    const namespace = "http://www.w3.org/2000/svg";
    const logos = {
      Microsoft: { vue: "0 0 24 24", dessin: '<path fill="#f25022" d="M1 1h10v10H1z"/><path fill="#7fba00" d="M13 1h10v10H13z"/><path fill="#00a4ef" d="M1 13h10v10H1z"/><path fill="#ffb900" d="M13 13h10v10H13z"/>' },
      Google: { vue: "0 0 48 48", dessin: '<path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11c-.5 2.5-1.9 4.7-4.1 6.1v5.1h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.7-3.6-11.3-8.4H5.9v5.3A20 20 0 0 0 24 44Z"/><path fill="#FBBC05" d="M12.7 27.6a12 12 0 0 1 0-7.2v-5.3H5.9a20 20 0 0 0 0 17.8l6.8-5.3Z"/><path fill="#EA4335" d="M24 12c3 0 5.6 1 7.7 3l5.8-5.8A19.2 19.2 0 0 0 24 4 20 20 0 0 0 5.9 15.1l6.8 5.3C14.3 15.6 18.7 12 24 12Z"/>' },
      Apple: { vue: "0 0 24 24", dessin: '<path fill="currentColor" d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.5 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09ZM12.03 7.25C11.88 5.02 13.69 3.18 15.77 3c.29 2.58-2.34 4.5-3.74 4.25Z"/>' },
    };
    const note = document.createElement("p");
    note.className = "qa-provider-note doux petit";
    barre.after(note);
    const rendre = () => {
      note.textContent = /^en/i.test(document.documentElement.lang) ? "External sign-in options are not active yet."
        : "Connexions externes à venir.";
      for (const [nom, logo] of Object.entries(logos)) {
        const bouton = barre.querySelector('[data-i18n="connexion' + nom + '"]');
        if (!bouton || bouton.querySelector(".qa-provider-logo")) continue;
        const texte = bouton.textContent.trim() || nom;
        const svg = document.createElementNS(namespace, "svg");
        svg.setAttribute("class", "qa-provider-logo");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("focusable", "false");
        svg.setAttribute("viewBox", logo.vue);
        svg.innerHTML = logo.dessin;
        bouton.setAttribute("aria-label", texte);
        bouton.title = texte;
        bouton.replaceChildren(svg);
      }
    };
    if (typeof MutationObserver === "function") {
      const obs = new MutationObserver(rendre);
      obs.observe(barre, { childList: true, subtree: true });
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    }
    rendre();
  };
  const ajouterCourriel = () => {
    const option = document.getElementById("liaison-creer-d1");
    const form = option?.closest("form");
    const ancre = document.getElementById("compte-identifiant-erreur");
    const panneau = document.getElementById("compte");
    if (!option || !form || !ancre || !panneau || document.getElementById("courriel-compte-technique")) return;
    panneau.classList.add("qa-page-compte");
    const style = document.createElement("link");
    style.rel = "stylesheet";
    style.href = "/recette/session-compte.css";
    document.head.append(style);
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.id = "courriel-compte-technique";
    input.type = "email";
    input.autocomplete = "off";
    input.pattern = "[a-z0-9\\-]+\\.[a-z0-9\\-]+@" + mode + "\\.kermiclab\\.online";
    input.maxLength = 100;
    input.placeholder = "prenom.nom@" + mode + ".kermiclab.online";
    label.htmlFor = input.id;
    label.className = "etiquette-champ";
    input.autocapitalize = "none";
    input.spellcheck = false;
    const aide = document.createElement("p");
    aide.id = "courriel-compte-technique-aide";
    aide.className = "doux petit";
    input.setAttribute("aria-describedby", aide.id);
    const textes = () => {
      const fr = !/^en/i.test(document.documentElement.lang);
      label.textContent = fr ? "Courriel de test" : "Test email";
      aide.textContent = fr ? "Adresse fictive enregistrée avec le compte. Aucun courriel ne sera envoyé."
        : "A synthetic address is saved with the account. No email will be sent.";
    };
    ancre.after(label, input, aide);
    const afficher = () => {
      for (const e of [label, input, aide]) e.hidden = !option.checked;
      input.required = option.checked;
      input.disabled = !option.checked;
    };
    option.addEventListener("change", afficher);
    form.addEventListener("reset", () => queueMicrotask(afficher));
    form.addEventListener("submit", (ev) => {
      if (option.checked && !input.checkValidity()) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        input.reportValidity();
      }
    }, true);
    if (typeof MutationObserver === "function") {
      new MutationObserver(textes).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    }
    textes();
    afficher();
  };
  const pageCompte = /^\/(?:maquette-parcours|new)\/compte\/?$/.test(location.pathname);
  let requeteCourante = 0;
  let vue = null;
  let sandbox = null;
  const actualiserSandbox = (jeton, source, etat) => {
    if (lireSession()?.serveur?.jeton !== jeton) return;
    if (sandbox?.jeton !== jeton) sandbox = { jeton };
    if (source) sandbox[source] = etat?.sandbox === true ? etat : { etat: "indisponible" };
    peindre();
  };
  const retirerDemo = (panneau) => {
    for (const enfant of panneau.children) {
      if (!enfant.classList.contains("account-card-head") && enfant.dataset.comptePilote !== "oui") enfant.hidden = true;
    }
  };
  const exposer = (panneau, message, nature = "compte") => {
    if (!panneau) return;
    let texte = panneau.querySelector('[data-compte-pilote="oui"][data-nature="' + nature + '"]');
    if (!message) { texte?.remove(); return; }
    if (!texte) {
      texte = document.createElement("p");
      texte.dataset.comptePilote = "oui";
      texte.dataset.nature = nature;
      texte.setAttribute("role", "status");
      panneau.append(texte);
    }
    if (texte.textContent !== message) texte.textContent = message;
    retirerDemo(panneau);
  };
  const peindre = () => {
    if (!pageCompte || !vue) return;
    exposer(document.getElementById("session-compte"), vue.session);
    const carte = document.getElementById("offre-compte");
    exposer(carte, vue.offre);
    const fr = !/^en/i.test(document.documentElement.lang);
    const statut = vue.connecte && sandbox && sandbox.jeton === lireSession()?.serveur?.jeton
      ? libelleSouscriptionSandbox(sandbox, fr) : null;
    exposer(carte, statut, "sandbox");
    exposer(carte, statut ? (fr ? "Simulation uniquement : les droits du compte ne changent pas." :
      "Test only: account access is unchanged.") : null, "note-sandbox");
  };
  if (pageCompte && typeof MutationObserver === "function") {
    new MutationObserver(peindre).observe(document.body, { childList: true, subtree: true });
  }
  const lireSession = () => {
    try { return JSON.parse(sessionStorage.getItem("kermiclab:compte-local:session")); } catch { return null; }
  };
  const montrer = async () => {
    const n = ++requeteCourante;
    const ancienne = document.getElementById("compte-technique-commun");
    if (ancienne) ancienne.remove();
    vue = null;
    if (pageCompte) {
      for (const cle of ["session-compte", "offre-compte"]) {
        const panneau = document.getElementById(cle);
        for (const texte of panneau?.querySelectorAll('[data-compte-pilote="oui"]') ?? []) texte.remove();
        for (const enfant of panneau?.children ?? []) enfant.hidden = false;
      }
    }
    const session = lireSession();
    if (!/^test-[a-z0-9][a-z0-9._-]{1,26}$/.test(session?.identifiant ?? "")) return;
    const jeton = session?.serveur?.jeton;
    if (sandbox?.jeton !== jeton) sandbox = null;
    if (!/^[A-Za-z0-9_-]{43}$/.test(jeton ?? "")) return;
    const fr = !/^en/i.test(document.documentElement.lang);
    const choisir = (ch, en) => fr ? ch : en;
    const erreur = choisir("Informations du compte indisponibles pour le moment.", "Account information is temporarily unavailable.");
    const attendre = choisir("Vérification du compte…", "Checking the account…");
    vue = { session: attendre, offre: attendre };
    peindre();
    try {
      const r = await fetch("/recette/session-compte", {
        headers: { Authorization: "Bearer " + jeton }, credentials: "same-origin", cache: "no-store", redirect: "error",
        ...(mode === "recette" ? { signal: AbortSignal.timeout(30000) } : {}),
      });
      if (n !== requeteCourante || lireSession()?.serveur?.jeton !== jeton) return;
      if (r.status === 401) {
        vue = { session: choisir("Session expirée. Reconnecte-toi au compte de recette.", "Session expired. Sign in to your test account again."), offre: erreur };
        peindre();
        return;
      }
      if (!r.ok) throw new Error("session-indisponible");
      const s = await r.json();
      if (n !== requeteCourante || lireSession()?.serveur?.jeton !== jeton || !s.connecte) return;
      const roles = s.roles.length ? s.roles.join(", ") : choisir("non renseignés", "not available");
      const p = document.createElement("p");
      p.id = "compte-technique-commun";
      p.textContent = "Compte technique KermicLab : " + session.identifiant + " · Référence : " + s.id
        + " · Rôles : " + roles + " · Courriel de test : "
        + (s.courriel?.endsWith("@" + mode + ".kermiclab.online") ? s.courriel : "non renseigné");
      if (mode === "preprod") {
        const retour = document.querySelector("#bascule-classique a");
        if (retour) {
          retour.setAttribute("href", "/classique");
          retour.textContent = choisir("Revenir à Classique", "Return to Classic");
        }
      }
      document.body.prepend(p);
      vue = {
        session: choisir("Connecté : ", "Signed in: ") + session.identifiant + choisir(" · Rôles : ", " · Roles: ") + roles,
        connecte: true,
        offre: s.offre ? choisir("Offre applicative : ", "Application plan: ") + s.offre + (s.annulationProgrammee && Number.isSafeInteger(s.periodePayeeFin) ? choisir(" · Actif jusqu’au ", " · Active until ") + new Date(s.periodePayeeFin*1000).toLocaleString(fr?"fr-FR":"en-GB") : "")
          : s.etatOffre === "absente" ? choisir("Aucune offre n’est renseignée.", "No plan is recorded.") : erreur,
      };
      peindre();
    } catch {
      if (n !== requeteCourante || lireSession()?.serveur?.jeton !== jeton) return;
      vue = { session: erreur, offre: erreur };
      peindre();
    }
  };
  const installerInscriptionNouvelle = () => {
    // Ne jamais remplacer une session (même ancienne) ni un compte local
    // du navigateur. Les profils et la simulation restent disponibles.
    if (!["preprod", "recette"].includes(mode) || !pageCompte) return;
    const scenario = document.getElementById("creer-un-compte");
    const titreScenario = document.getElementById("kp-titre");
    if (titreScenario && titreScenario.textContent !== "Tester mon compte") {
      titreScenario.textContent = "Tester mon compte";
      scenario?.querySelector(".kp-nav")?.setAttribute("aria-label", "Étapes du scénario de test");
    }
    const existante = document.getElementById("inscription-serveur-nouvelle");
    if (existante) {
      if (scenario && existante.nextElementSibling !== scenario) scenario.before(existante);
      return;
    }
    const domaineCourriel = mode + ".kermiclab.online";
    const environnement = mode === "preprod" ? "Pré-prod" : "Recette";
    const ancre = scenario || document.getElementById("module-body");
    if (!ancre) return;
    const cleSession = "kermiclab:compte-local:session";
    const libre = () => {
      try { return !sessionStorage.getItem(cleSession) && !localStorage.getItem("kermiclab:compte-local"); }
      catch { return false; }
    };
    const carte = () => {
      const bloc = document.createElement("section");
      bloc.id = "inscription-serveur-nouvelle";
      bloc.className = "card kl-prospect qa-nouvelle-compte";
      bloc.setAttribute("aria-labelledby", "qa-nouvelle-compte-titre");
      const titre = document.createElement("h2");
      titre.id = "qa-nouvelle-compte-titre";
      titre.textContent = "Créer mon compte ou me connecter";
      bloc.append(titre);
      if (document.head && !document.getElementById("qa-nouvelle-compte-style")) {
        const feuille = document.createElement("link");
        feuille.id = "qa-nouvelle-compte-style";
        feuille.rel = "stylesheet";
        feuille.href = "/recette/session-compte.css?v=cartes-1";
        document.head.append(feuille);
      }
      return bloc;
    };
    const sessionQa = lireSession();
    if (sessionQa?.nouvelleQa === mode) {
      const bloc = carte();
      const boutonSortie = document.createElement("button");
      boutonSortie.type = "button";
      boutonSortie.className = "secondary";
      boutonSortie.textContent = "Déconnecter ce compte de test";
      const etat = document.createElement("p");
      etat.setAttribute("role", "status");
      boutonSortie.addEventListener("click", async () => {
        const jeton = sessionQa.serveur?.jeton;
        if (boutonSortie.disabled || !/^[A-Za-z0-9_-]{43}$/.test(jeton ?? "") || lireSession()?.serveur?.jeton !== jeton) return;
        boutonSortie.disabled = true;
        try {
          const r = await fetch("/api/compte-local/deconnexion", {
            method: "POST", credentials: "same-origin", redirect: "error", cache: "no-store",
            headers: { Authorization: "Bearer " + jeton }, signal: AbortSignal.timeout(mode === "recette" ? 30000 : 15000)
          });
          if (r.status !== 204 && r.status !== 401) throw new Error("deconnexion-indisponible");
          if (lireSession()?.serveur?.jeton !== jeton) return;
          sessionStorage.removeItem(cleSession);
          bloc.remove();
          installerInscriptionNouvelle();
          void montrer();
        } catch { etat.textContent = "Déconnexion non confirmée. Réessaie sans recréer de compte."; }
        finally { boutonSortie.disabled = false; }
      });
      bloc.append(boutonSortie, etat);
      ancre.before(bloc);
      const monterGestionQa = async () => {
        const jeton = sessionQa.serveur?.jeton;
        const courant = () => bloc.isConnected && lireSession()?.serveur?.jeton === jeton;
        if (!/^[A-Za-z0-9_-]{43}$/.test(jeton ?? "")) return;
        const request = async (data) => fetch("/recette/gestion-compte-qa", {
          method: data ? "POST" : "GET",
          headers: { Authorization: "Bearer " + jeton, ...(data ? { "content-type": "application/json" } : {}) },
          body: data ? JSON.stringify(data) : undefined,
          credentials: "same-origin", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(mode === "recette" ? 30000 : 15000)
        });
        const formEl = (tag, texte) => {
          const el = document.createElement(tag);
          if (texte) el.textContent = texte;
          return el;
        };
        let donnees;
        try {
          const r = await request();
          if (!r.ok || !courant()) return; // compte hors QA ou migration non installée
          donnees = await r.json();
        } catch { return; }
        if (!courant()) return;
        const cont = formEl("section");
        cont.className = "qa-nouvelle-compte-grille";
        const profil = formEl("form");
        profil.setAttribute("aria-label", "Profil de ce compte de test");
        const pseudo = formEl("input");
        pseudo.type = "text";
        pseudo.maxLength = 40;
        pseudo.value = donnees.pseudo;
        const lp = formEl("label", "Pseudonyme fictif");
        lp.append(pseudo);
        const vueAgenda = formEl("select");
        for (const [val, texte] of [["kanban","Kanban"],["jour","Jour"],["semaine","Semaine"],["mois","Mois"],["liste","Liste"]]) {
          const opt = formEl("option", texte);
          opt.value = val;
          vueAgenda.append(opt);
        }
        vueAgenda.value = donnees.vueAgenda;
        const lv = formEl("label", "Vue Agenda enregistrée pour ce compte");
        lv.append(vueAgenda);
        const retourProfil = formEl("p");
        retourProfil.setAttribute("role", "status");
        const bouton = formEl("button", "Enregistrer le profil de test");
        bouton.type = "submit";
        profil.append(formEl("h3", "Profil enregistré"), lp, lv, bouton, retourProfil);
        profil.addEventListener("submit", async e => {
          e.preventDefault();
          if (!courant() || bouton.disabled) return;
          bouton.disabled = true;
          try {
            const r = await request({ action: "profil", pseudo: pseudo.value, vueAgenda: vueAgenda.value });
            if (!r.ok) throw Error();
            if (courant()) retourProfil.textContent = "Profil de test enregistré sur ton compte.";
          } catch { if (courant()) retourProfil.textContent = "Profil non enregistré. Utilise un pseudonyme fictif simple."; }
          finally { bouton.disabled = false; }
        });
        cont.append(profil);
        if (donnees.jetable) {
          actualiserSandbox(jeton);
          const appelStripe = (data) => fetch("/recette/stripe-compte-qa", {
            method: data ? "POST" : "GET",
            headers: { Authorization: "Bearer " + jeton, ...(data ? { "content-type": "application/json" } : {}) },
            body: data ? JSON.stringify(data) : undefined, credentials: "same-origin", redirect: "error", cache: "no-store",
            signal: AbortSignal.timeout(mode === "recette" ? 30000 : 45000),
          });
          void (async () => {
            try {
              const disponible = await appelStripe();
              if (!courant()) return;
              if (!disponible.ok) { actualiserSandbox(jeton, "essai"); return; }
              const initial = await disponible.json();
              if (!courant()) return;
              if (initial.sandbox !== true) { actualiserSandbox(jeton, "essai"); return; }
              const section = formEl("form");
              const offre = formEl("select");
              for (const [val, titre] of [["solo-base","Solo sans IA"],["solo-ia","Solo avec IA"],["parent","Parent"],["enseignant","Enseignant"],["parent-prof","Parent et enseignant"]]) {
                const opt = formEl("option", titre);
                opt.value = val;
                offre.append(opt);
              }
              const cycle = formEl("select");
              for (const [val, titre] of [["month","Mensuel"],["year","Annuel"],["week","Hebdomadaire"]]) {
                const opt = formEl("option", titre);
                opt.value = val;
                cycle.append(opt);
              }
              const lo = formEl("label", "Offre Stripe de test");
              lo.append(offre);
              const lc = formEl("label", "Cycle de test");
              lc.append(cycle);
              const lancer = formEl("button", "Tester un essai à 0 €");
              lancer.type = "submit";
              const annuler = formEl("button", "Annuler l’essai Sandbox");
              annuler.type = "button";
              const statut = formEl("p");
              statut.setAttribute("role", "status");
              let vue = initial, occupe = false;
              const rendu = () => {
                actualiserSandbox(jeton, "essai", vue);
                if (vue.offre) offre.value = vue.offre;
                if (vue.cycle) cycle.value = vue.cycle;
                offre.disabled = cycle.disabled = occupe || vue.etat !== "disponible";
                lancer.hidden = vue.etat === "essai" || vue.etat === "annule";
                lancer.disabled = annuler.disabled = occupe;
                annuler.hidden = vue.etat !== "essai";
                statut.textContent = vue.etat === "essai" ? "Essai Stripe Sandbox confirmé · facture 0 €."
                  : vue.etat === "annule" ? "Essai Stripe Sandbox annulé · facture 0 €."
                  : vue.etat === "demande" ? "Essai non confirmé. Tu peux reprendre la même commande." : "";
              };
              const traiter = async (data) => {
                if (occupe || !courant()) return;
                occupe = true;
                rendu();
                let erreur = false, detail = "";
                try {
                  const res = await appelStripe(data);
                  if (!res.ok) {
                    const echec = await res.json().catch(() => null);
                    if (echec?.erreur === "essai-sandbox-non-confirme" && typeof echec.diagnostic === "string")
                      detail = [echec.diagnostic, echec.phase, echec.httpStripe].filter(Boolean).join(" · ");
                    const etat = await appelStripe();
                    if (etat.ok) vue = await etat.json();
                    erreur = true;
                  } else vue = await res.json();
                } catch { erreur = true; }
                finally {
                  occupe = false;
                  if (courant()) {
                    rendu();
                    if (erreur) statut.textContent = (mode === "recette" ? "Stripe Sandbox n’a pas confirmé cette action. Vérifie son état avant de réessayer la même commande." : "Stripe Sandbox n’a pas confirmé cette action. Ne recrée pas de compte pour la relancer.") + (detail ? " Diagnostic : " + detail + "." : "");
                  }
                }
              };
              section.addEventListener("submit", e => {
                e.preventDefault();
                if (window.confirm("Lancer un essai de sept jours avec la carte Stripe Sandbox ?")) {
                  void traiter({ action: "essai", offre: offre.value, cycle: cycle.value });
                }
              });
              annuler.addEventListener("click", () => {
                if (window.confirm("Annuler l’essai existant dans Stripe Sandbox ?")) {
                  void traiter({ action: "annuler", confirmation: "ANNULER-ESSAI-QA" });
                }
              });
              section.append(formEl("h3", "Vérifier Stripe Sandbox"),
                formEl("p", "Carte Stripe de test et facture à 0 €. Ne modifie pas les droits de ton compte. Essai de sept jours uniquement."),
                lo, lc, lancer, annuler, statut);
              rendu();
              cont.append(section);
            } catch { if (courant()) actualiserSandbox(jeton, "essai"); }
          })();
          void (async () => {
            const appeler = (a, offre) => fetch("/recette/stripe-achat-qa", {
              method:a?"POST":"GET", credentials:"same-origin", cache:"no-store", redirect:"error",
              headers:{Authorization:"Bearer "+jeton,...(a?{"content-type":"application/json"}:{})},
              body:a?JSON.stringify({action:a,confirmation:"SOLO-SANDBOX-"+a.toUpperCase(),...(offre?{offre}:{})}):undefined,
              signal:AbortSignal.timeout(mode === "recette" ? 30000 : 55000),
            });
            try {
              const initial=await appeler(); if(!courant())return;
              if(!initial.ok){actualiserSandbox(jeton, "achat");return;}
              let vueAchat=await initial.json(), occupe=false; if(!courant())return;
              if(vueAchat.sandbox!==true){actualiserSandbox(jeton, "achat");return;}
              const section=formEl("section"), statut=formEl("p"); statut.setAttribute("role","status");
              const achat=formEl("button","Acheter Solo sans essai (test)");
              const bascule=formEl("button","Passer Solo à l’annuel (test)");
              const pilote=vueAchat.piloteDroits===true;
              const achatIa=formEl("button","Acheter Solo avec IA (test)");
              const fin=formEl("button",pilote?"Arrêter le renouvellement (test)":"Annuler l’achat Sandbox");
              const rendre=()=>{
                actualiserSandbox(jeton, "achat", vueAchat);
                const e=vueAchat.etat;
                achat.hidden=!["disponible","demande"].includes(e);
                achatIa.hidden=!pilote||achat.hidden||e==="demande"&&vueAchat.plan!=="solo-ia";
                if(pilote&&e==="demande"&&vueAchat.plan==="solo-ia")achat.hidden=true;
                bascule.hidden=pilote||!["mensuel","changement"].includes(e);
                fin.hidden=pilote?!["mensuel","annulation-programmee","echeance"].includes(e):!["mensuel","annuel"].includes(e);
                if(pilote&&e==="echeance")fin.textContent="Confirmer la clôture (test)";
                achat.disabled=achatIa.disabled=bascule.disabled=fin.disabled=occupe;
                statut.textContent= e==="annule" ? "Achat Stripe Sandbox annulé."
                  : e==="annulation-programmee" ? "Renouvellement arrêté. Accès de test jusqu’au "+new Date(vueAchat.fin*1000).toLocaleString("fr-FR")+"."
                  : e==="echeance" ? "Période de test terminée. Aucun droit payant actif."
                  : vueAchat.offre ? "Offre Sandbox active : "+vueAchat.offre+(vueAchat.droitsDeTest?.ai?" · IA incluse.":" · IA désactivée.")
                  : e==="demande" ? "Achat non confirmé. Reprendre la même demande uniquement." : "";
                if(vueAchat.factureCentimes!==null)statut.textContent+=" Dernière facture test : "+(vueAchat.factureCentimes/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"})+".";
              };
              const traiter=async(a,message,offre)=>{
                if(occupe||!courant()||!window.confirm(message))return;
                occupe=true;rendre();statut.textContent="Vérification Stripe Sandbox…";
                let echec="";
                try{
                  const rep=await appeler(a,offre), b=await rep.json();
                  if(rep.ok&&b.sandbox===true){vueAchat=b;if(pilote)void montrer();}
                  else {
                    echec=rep.status===429 && b.erreur==="plafond-achats-qa-atteint"
                      ? "plafond d’achats de test atteint (trois sur 24 h ou trois achats ouverts). Aucun nouvel achat lancé. Réessaie quand une place est disponible"
                      : [b.erreur,b.diagnostic,b.phase].filter(Boolean).join(" · ");
                    const lecture=await appeler();if(lecture.ok)vueAchat=await lecture.json();
                  }
                }catch{echec=mode==="recette"?"réponse de test indisponible ; vérifie l’état avant de réessayer la même commande":"réponse de test indisponible";}
                finally{
                  occupe=false;
                  if(courant()){rendre();if(echec)statut.textContent+=" Sandbox non confirmé : "+echec+".";}
                }
              };
              achat.onclick=()=>void traiter(pilote?"acheter-droits":"acheter","Acheter Solo sans IA à 0,99 € dans Stripe Sandbox, sans essai ni débit réel ?",pilote?"solo-base":undefined);
              achatIa.onclick=()=>void traiter("acheter-droits","Acheter Solo avec IA à 4,99 € dans Stripe Sandbox, sans essai ni débit réel ?","solo-ia");
              bascule.onclick=()=>void traiter("annualiser","Passer ce même abonnement Sandbox au tarif annuel de 9,90 €, sans prorata ?");
              fin.onclick=()=>void traiter(pilote?"annuler-renouvellement":"annuler",pilote?"Arrêter le renouvellement de ce seul abonnement de test ?":"Annuler ce seul abonnement Sandbox, sans nouvelle facture ?");
              section.append(formEl("h3","Achat et changement d’offre · Stripe Sandbox"),
                formEl("p",pilote?"Solo mensuel : 0,99 € sans IA, 4,99 € avec IA. Droits sur ce compte jetable de recette seulement, aucun débit réel.":"Solo sans IA : mensuel 0,99 €, annuel 9,90 €. Carte de test, aucun débit réel ni droit de production."),
                achat,achatIa,bascule,fin,statut);
              rendre();cont.append(section);
            } catch { if (courant()) actualiserSandbox(jeton, "achat"); }
          })();
          const eff = formEl("form");
          const mdp = formEl("input");
          mdp.type = "password";
          mdp.autocomplete = "current-password";
          mdp.maxLength = 128;
          mdp.required = true;
          const lm = formEl("label", "Mot de passe actuel");
          lm.append(mdp);
          const effacer = formEl("button", "Effacer le profil de test");
          effacer.type = "button";
          const retirer = formEl("button", "Supprimer le compte jetable");
          retirer.type = "submit";
          const resultat = formEl("p");
          resultat.setAttribute("role", "status");
          const agir = async (suppression) => {
            if (!courant() || retirer.disabled) return;
            if (!window.confirm(suppression ? "Supprimer définitivement ce compte de test jetable ?" : "Effacer uniquement les réglages de ce profil de test ?")) return;
            retirer.disabled = effacer.disabled = bouton.disabled = true;
            try {
              const r = await request(suppression
                ? { action: "supprimer", confirmation: "SUPPRIMER-COMPTE-QA", motDePasse: mdp.value }
                : { action: "effacer-profil", confirmation: "EFFACER-PROFIL-QA" });
              if (!r.ok) throw Error();
              if (!courant()) return;
              if (suppression) {
                sessionStorage.removeItem(cleSession);
                bloc.remove();
                installerInscriptionNouvelle();
                const avis = formEl("p", "Compte de test jetable supprimé.");
                avis.setAttribute("role", "status");
                document.getElementById("inscription-serveur-nouvelle")?.append(avis);
                void montrer();
              } else {
                const reset = await r.json();
                pseudo.value = reset.pseudo;
                vueAgenda.value = reset.vueAgenda;
                resultat.textContent = "Les réglages du profil ont été effacés.";
              }
            } catch { if (courant()) resultat.textContent = "Effacement non confirmé. Aucune réussite n’est présumée."; }
            finally { mdp.value = ""; retirer.disabled = effacer.disabled = bouton.disabled = false; }
          };
          effacer.addEventListener("click", () => { void agir(false); });
          eff.addEventListener("submit", e => { e.preventDefault(); void agir(true); });
          eff.append(formEl("h3", "Effacement"),
            formEl("p", "Compte jetable uniquement. Les données chiffrées d’une autre application ne sont pas incluses."),
            effacer, lm, retirer, resultat);
          cont.append(eff);
        }
        bloc.append(cont);
      };
      void monterGestionQa();
      return;
    }
    if (!libre()) return;
    const bloc = carte();
    const aide = document.createElement("p");
    aide.textContent = environnement + " : crée un vrai compte de test ou reconnecte-toi au même compte. Aucun courriel ni paiement.";
    const grille = document.createElement("div");
    grille.className = "qa-nouvelle-compte-grille";
    const form = document.createElement("form");
    form.className = "formulaire-profil";
    form.method = "post";
    const titreCreation = document.createElement("h3");
    titreCreation.textContent = "Créer un compte de test";
    form.append(titreCreation);
    const champ = (texte, nom, type, auto) => {
      const label = document.createElement("label");
      label.textContent = texte;
      const input = document.createElement("input");
      Object.assign(input, { name: nom, type, autocomplete: auto, required: true });
      label.append(input);
      form.append(label);
      return input;
    };
    const identifiant = champ("Identifiant de test (test-…)", "identifiant", "text", "username");
    identifiant.pattern = "test-[a-z0-9][a-z0-9._\\-]{1,26}";
    identifiant.maxLength = 32;
    const contact = champ("Courriel de test", "courriel", "email", "off");
    contact.placeholder = "prenom.nom@" + domaineCourriel;
    contact.maxLength = 100;
    const mot = champ("Mot de passe", "motDePasse", "password", "new-password");
    const confirmation = champ("Confirmer le mot de passe", "confirmation", "password", "new-password");
    for (const c of [mot, confirmation]) { c.minLength = 12; c.maxLength = 128; }
    const bouton = document.createElement("button");
    bouton.type = "submit";
    bouton.className = "primary";
    bouton.textContent = "Créer le compte de test";
    bouton.disabled = true;
    const retour = document.createElement("p");
    retour.setAttribute("role", "status");
    const optionJetable = champ("Compte jetable de recette (réservé au cycle de suppression)", "jetableQa", "checkbox", "off");
    optionJetable.required = false;
    form.append(bouton, retour);
    const connexion = document.createElement("form");
    connexion.className = "formulaire-profil";
    connexion.method = "post";
    const sousTitre = document.createElement("h3");
    sousTitre.textContent = "Se connecter";
    const champConnexion = (texte, type, autocomplete) => {
      const label = document.createElement("label");
      label.textContent = texte;
      const champ = document.createElement("input");
      Object.assign(champ, { type, autocomplete, required: true });
      label.append(champ);
      connexion.append(label);
      return champ;
    };
    connexion.append(sousTitre);
    const idConnexion = champConnexion("Identifiant de test existant", "text", "username");
    const mdpConnexion = champConnexion("Mot de passe du compte existant", "password", "current-password");
    const boutonConnexion = document.createElement("button");
    boutonConnexion.type = "submit";
    boutonConnexion.className = "secondary";
    boutonConnexion.textContent = "Se connecter au compte de test";
    const retourConnexion = document.createElement("p");
    retourConnexion.setAttribute("role", "status");
    connexion.append(boutonConnexion, retourConnexion);
    connexion.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (boutonConnexion.disabled || !libre()) return;
      const identifiant = idConnexion.value.trim().toLowerCase();
      if (!/^test-[a-z0-9][a-z0-9._-]{1,26}$/.test(identifiant)) {
        retourConnexion.textContent = "Utilise un identifiant de test commençant par test-.";
        return;
      }
      boutonConnexion.disabled = true;
      retourConnexion.textContent = "Connexion en cours…";
      try {
        const r = await fetch("/api/compte-local/connexion", {
          method: "POST", credentials: "same-origin", redirect: "error", cache: "no-store",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ identifiant, motDePasse: mdpConnexion.value }),
          signal: AbortSignal.timeout(mode === "recette" ? 30000 : 15000)
        });
        if (!r.ok) {
          retourConnexion.textContent = r.status === 429 ? "Trop de tentatives. Réessaie plus tard." : "Connexion non confirmée. Vérifie tes identifiants.";
          return;
        }
        const { jeton, expire, provisoire } = await r.json();
        if (provisoire || !/^[A-Za-z0-9_-]{43}$/.test(jeton ?? "") || !Number.isSafeInteger(expire) ||
            expire <= Date.now() / 1000 || !libre()) {
          retourConnexion.textContent = "La session n’a pas été modifiée.";
          return;
        }
        sessionStorage.setItem(cleSession, JSON.stringify({ identifiant, nouvelleQa: mode, synchro: null, serveur: { jeton, expire } }));
        bloc.remove();
        installerInscriptionNouvelle();
        void montrer();
      } catch { retourConnexion.textContent = "Connexion non confirmée. Réessaie avec le même compte."; }
      finally { mdpConnexion.value = ""; boutonConnexion.disabled = false; }
    });
    grille.append(form, connexion);
    bloc.append(aide, grille);
    ancre.before(bloc);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (bouton.disabled) return;
      if (!libre()) { retour.textContent = "La session actuelle n’a pas été modifiée. Utilise un onglet de test sans session."; return; }
      const id = identifiant.value.trim().toLowerCase();
      const courriel = contact.value.trim().toLowerCase();
      if (!/^test-[a-z0-9][a-z0-9._-]{1,26}$/.test(id) || !courriel.endsWith("@" + domaineCourriel) || !/^[a-z0-9-]+[.][a-z0-9-]+$/.test(courriel.split("@")[0]) || courriel.split("@").length !== 2) {
        retour.textContent = "Utilise un identifiant test-… et un courriel fictif @" + domaineCourriel + ".";
        return;
      }
      if (mot.value !== confirmation.value) { retour.textContent = "Les mots de passe ne correspondent pas."; confirmation.focus(); return; }
      bouton.disabled = true;
      retour.textContent = "Création du compte de test…";
      try {
        const r = await fetch("/api/compte-local/inscription", {
          method: "POST", credentials: "same-origin", redirect: "error", cache: "no-store",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ identifiant: id, courriel, motDePasse: mot.value, ...(optionJetable.checked ? { jetableQa: true } : {}) }),
          signal: AbortSignal.timeout(mode === "recette" ? 30000 : 15000)
        });
        if (r.status !== 201) {
          retour.textContent = r.status === 409 ? "Un compte utilise déjà cet identifiant ou ce courriel."
            : r.status === 400 ? "Vérifie les champs et choisis un mot de passe d’au moins 12 caractères avec majuscule, minuscule, chiffre et symbole."
            : r.status === 429 ? "Trop de tentatives. Réessaie plus tard." : "La création n’a pas été confirmée.";
          if (optionJetable.checked && r.status === 400) retour.textContent = "Le compte jetable exige un identifiant test-qacycle-SUFFIXE et le courriel cycle.SUFFIXE sur ce domaine de test.";
          return;
        }
        const { jeton, expire } = await r.json();
        if (!/^[a-zA-Z0-9_-]{43}$/.test(jeton ?? "") || !Number.isSafeInteger(expire) || expire <= Date.now() / 1000 || !libre()) {
          retour.textContent = "Compte créé, mais la session n’a pas été modifiée.";
          return;
        }
        try {
          sessionStorage.setItem(cleSession, JSON.stringify({ identifiant: id, nouvelleQa: mode, synchro: null, serveur: { jeton, expire } }));
        } catch { retour.textContent = "Compte créé, mais ce navigateur n’a pas enregistré la session."; return; }
        bloc.remove();
        installerInscriptionNouvelle();
        void montrer();
      } catch {
        retour.textContent = "Création non confirmée. Ne relance pas avec un autre identifiant sans vérifier.";
      } finally {
        mot.value = confirmation.value = "";
        bouton.disabled = false;
      }
    });
    bouton.disabled = false;
  };
  const initialiser = () => { ajouterCourriel(); decorerConnexions(); installerInscriptionNouvelle(); void montrer(); };
  if (pageCompte && typeof MutationObserver === "function") {
    new MutationObserver(installerInscriptionNouvelle).observe(document.body, { childList: true, subtree: true });
  }
  window.addEventListener("pageshow", initialiser);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialiser, { once: true });
  else initialiser();
}

export function integrerComptePilote(colle, mode = "") {
  if (mode === "") return colle;
  if (mode !== "preprod" && mode !== "recette") throw new Error("Mode de compte pilote invalide");
  const config = "{hote:V8,mode:" + JSON.stringify(mode) + "}";
  const garde = 'if(n.pathname==="/admin"||n.pathname.startsWith("/admin/"))';
  const ancre = colle.indexOf(garde);
  if (ancre < 0 || !colle.slice(0, ancre).includes("accesRecetteAutorise(e,t)") || colle.split(garde).length !== 2) {
    throw new Error("Point d’insertion après Access non reconnu");
  }
  const route = 'const comptePilote=await servirComptePilote(e,n,r,t,J2,EE,{...' + config + ',lectureSessionCompteQA:lecturesSessionCompteQA.has(e)}); if(comptePilote)return comptePilote;';
  const statique = "let[a,c]=s;return new Response";
  if (colle.split(statique).length !== 2) throw new Error("Point d’insertion HTML non reconnu");
  // Lia tourne avec un environnement réduit : sans ce drapeau, elle ignore l'offre Solo achetée en Sandbox.
  const envLia = "let l={DB:r.DB,AI:K8,";
  if (colle.split(envLia).length !== 2) throw new Error("Environnement de Lia non reconnu");
  const droitsLia = "...(" + config + '.mode==="recette"&&n.pathname==="/api/lia"&&r.QA_STRIPE_DROITS_V1==="1"?{QA_STRIPE_DROITS_V1:"1"}:{}),';
  return colle.replace(garde, route + garde).replace(envLia, envLia + droitsLia).replace(statique,
    'let[a,c]=s; const pageComptePilote=servirPageComptePilote(e,n,o,a,c,EE,' + config + '); if(pageComptePilote)return pageComptePilote; return new Response') +
    "\n" + modeComptePilote.toString() + "\n" + servirComptePilote.toString() + "\n" + servirDroitsStripeQa.toString() + "\n" + afficherSessionPilote.toString() + "\n" + libelleSouscriptionSandbox.toString() + "\n" + servirPageComptePilote.toString() +
    "\n" + styleComptePilote.toString() + "\n" + afficherModulesComptePilote.toString() + "\n";
}

export function styleComptePilote() {
  return `
.qa-page-compte { width:100%; max-width:790px; margin-inline:auto; padding:clamp(16px,4vw,36px); }
.qa-page-compte .note-locale { border-radius:12px; }
.qa-page-compte #compte-options-connexion { padding: clamp(14px,3vw,22px); border:1px solid var(--bord); background:var(--surface-2); border-radius:16px; margin-bottom:22px; }
.qa-page-compte #compte-options-connexion .actions { display:flex; flex-wrap:wrap; gap:8px; margin-top:12px; }
.qa-page-compte #compte-options-connexion .actions button { position:relative; flex:0 0 54px; width:54px; height:54px; min-height:54px; display:inline-grid; place-items:center; padding:0; border-radius:14px; border:1px solid #d5d9e3; background:#fff; color:#111; box-shadow:0 1px 3px #0001; }
.qa-page-compte #compte-options-connexion .actions button:hover { border-color:var(--accent); background:#f6f7fb; }
.qa-page-compte #compte-options-connexion .actions button:focus-visible { outline:2px solid var(--accent); outline-offset:3px; }
.qa-page-compte .qa-provider-logo { width:27px; height:27px; pointer-events:none; }
.qa-page-compte .qa-provider-note { margin-top:10px; }
.qa-page-compte #compte-creation > p:first-child { font-size:1.04rem; color:var(--texte); }
.qa-page-compte .famille-points { margin-block:12px 20px; color:var(--texte-2); }
.qa-page-compte #formulaire-compte-creer, .qa-page-compte #formulaire-compte-connexion { padding:clamp(14px,3vw,24px); border:1px solid var(--bord); background:var(--surface); border-radius:16px; gap:8px; }
.qa-page-compte .formulaire-profil input:is([type=text],[type=email],[type=password]) { width:100%; min-width:0; min-height:48px; font-size:1rem; box-sizing:border-box; }
.qa-page-compte .formulaire-profil input[hidden], .qa-page-compte .formulaire-profil label[hidden], .qa-page-compte .formulaire-profil p[hidden] { display:none !important; }
.qa-page-compte .erreur-champ:empty { display:none; }
.qa-page-compte #liaison-creer, .qa-page-compte #liaison-ouvrir { background:var(--accent-doux); color:var(--texte); padding:12px 14px; border-radius:12px; display:flex; gap:8px; align-items:flex-start; }
.qa-page-compte #liaison-creer input, .qa-page-compte #liaison-ouvrir input { flex:none; margin-top:4px; }
.qa-page-compte .formulaire-profil button[type=submit] { min-height:46px; }

.qa-nouvelle-compte { scroll-margin-top: 6rem; }
.qa-nouvelle-compte-grille { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr)); gap:1rem; margin-top:1rem; }
.qa-nouvelle-compte-grille form { min-width:0; align-content:start; display:grid; padding:clamp(.65rem,2vw,1.1rem); border:1px solid var(--bord,#bbcadd); border-radius:.8rem; gap:.65rem; }
.qa-nouvelle-compte-grille h3,.qa-nouvelle-compte-grille p { margin:0; }
.qa-nouvelle-compte-grille label { display:grid; gap:.25rem; font-weight:650; }
.qa-nouvelle-compte-grille input { box-sizing:border-box; width:100%; min-width:0; min-height:44px; font:inherit; }
.qa-nouvelle-compte-grille button { min-height:44px; justify-self:start; }
.qa-nouvelle-compte-grille [role=status]:empty { display:none; }
.qa-page-compte #compte-ouvert .compte-bloc { border-block-start:1px solid var(--bord); padding-block-start:16px; margin-block-start:16px; }
`;
}

export function afficherModulesComptePilote(mode) {
  const page = location.pathname.replace(/\/$/, "").split("/").at(-1);
  const cibles = {agenda:"#module-body",bureau:"#module-body",espaces:"#sp-content",progression:"#progression-contenu"};
  if (!Object.hasOwn(cibles, page)) return;
  const hote = document.querySelector(cibles[page]);
  if (!hote) return;
  function jetonCourant() {
    try {
      const session = JSON.parse(sessionStorage.getItem("kermiclab:compte-local:session"));
      const t = session?.serveur?.jeton;
      return /^test-[a-z0-9][a-z0-9._-]{1,26}$/.test(session?.identifiant ?? "") && /^[A-Za-z0-9_-]{43}$/.test(t ?? "") ? t : null;
    } catch { return null; }
  }
  const jeton = jetonCourant();
  if (!jeton) return; // Démo anonyme : aucune lecture ni écriture distante.
  const bloc = document.createElement("section");
  bloc.className = "card gp-panel";
  bloc.id = "module-compte-connecte";
  function ajouter(parent, tag, texte) {
    const n = document.createElement(tag);
    if (texte) n.textContent = texte;
    parent.append(n);
    return n;
  }
  for (const selecteur of ["#recette-connexion","#career-pathwork",".module-context","#sp-context","#sp-hero-action","#bureau-cahiers",".ag-hero-actions","#mode-recette-pied","#reset-demo"]) {
    for (const el of document.querySelectorAll(selecteur)) {
      // Ne pas se fier à hidden seul : certains styles de maquette l'écrasent.
      el.style.setProperty("display", "none", "important");
    }
  }
  hote.style.setProperty("display", "none", "important");
  hote.before(bloc);
  const statut = ajouter(bloc,"p","Vérification du compte…");
  statut.setAttribute("role","status");
  const lien = (parent, texte, chemin) => { const a=ajouter(parent,"a",texte); a.href=chemin; return a; };
  const requete = (chemin, corps) => fetch(chemin,{
    method:corps?"POST":"GET", credentials:"same-origin", redirect:"error", cache:"no-store",
    headers:{Authorization:"Bearer "+jeton,...(corps?{"content-type":"application/json"}:{})},
    ...(corps?{body:JSON.stringify(corps)}:{}),
    // Le délai de recette s’applique à chaque action, sans toucher à la pré-prod.
    signal:AbortSignal.timeout(mode === "recette" ? 30000 : 12000),
  });
  const courant = () => jetonCourant() === jeton;
  function indisponible(expire) {
    bloc.replaceChildren(statut);
    statut.textContent=expire?"Session expirée. Reconnecte-toi dans Mon compte.":"Impossible de vérifier les données du compte. Réessaie depuis Mon compte.";
    lien(bloc,"Ouvrir Mon compte","/new/compte");
  }
  window.addEventListener("pageshow", e => {
    if (e.persisted) location.reload(); // Revalider après un retour depuis le cache du navigateur.
  });
  void (async () => {
    try {
      const r=await requete("/recette/modules-compte?vue="+page);
      if (!courant()) return indisponible(true);
      if (!r.ok) return indisponible(r.status===401);
      const d=await r.json();
      if (!courant() || d.connecte!==true) return indisponible(true);
      statut.textContent="Compte connecté · "+(d.roles.join(", ")||"aucun rôle attribué")+(d.offre?" · "+d.offre:"");
      if (page==="agenda") {
        ajouter(bloc,"h2","Mes échéances");
        if (d.vueAgenda) {
          const form=ajouter(bloc,"form"), label=ajouter(form,"label","Vue Agenda enregistrée pour ce compte ");
          const select=ajouter(label,"select");
          for (const [val,nom] of [["kanban","Kanban"],["jour","Jour"],["semaine","Semaine"],["mois","Mois"],["liste","Liste"]]) ajouter(select,"option",nom).value=val;
          select.value=d.vueAgenda;
          const bouton=ajouter(form,"button","Enregistrer la vue"), retour=ajouter(form,"p");
          retour.setAttribute("role","status");
          form.addEventListener("submit",async e=>{
            e.preventDefault();
            if (!courant() || bouton.disabled) return;
            bouton.disabled=true;
            const valeur=select.value;
            try {
              const rep=await requete("/recette/gestion-compte-qa",{action:"vue-agenda",vueAgenda:valeur});
              if (!courant()) return indisponible(true);
              if (!rep.ok || (await rep.json()).vueAgenda!==valeur) throw Error();
              retour.textContent="Vue Agenda enregistrée sur ton compte.";
            } catch { retour.textContent="Vue non enregistrée."; }
            finally { bouton.disabled=false; }
          });
        }
      }
      if (page==="bureau") {
        for (const groupe of d.travauxAttribues ?? []) {
          const section=ajouter(bloc,"section");
          const titre=ajouter(section,"h2","Travaux que j’ai attribués · "+groupe.espace);
          titre.id="bureau-attributions-"+(groupe.espace==="Foyer"?"foyer":"classe");
          section.setAttribute("aria-labelledby",titre.id);
          if (!groupe.disponible) ajouter(section,"p","Ce périmètre n’a pas pu être chargé.");
          else if (!groupe.travaux.length) ajouter(section,"p","Aucun travail actif attribué dans cet espace.");
          else {
            const liste=ajouter(section,"ul");
            for (const x of groupe.travaux) {
              const remises=Number.isSafeInteger(x.remises) ? (x.remises>0?x.remises+(x.remises===1?" remise":" remises"):"Aucune remise") : "Remises indisponibles";
              ajouter(liste,"li",x.titre+(x.echeance?" · "+x.echeance:"")+" · "+remises);
            }
          }
        }
        const qa=d.devoirsQa===true ? await requete("/recette/devoirs-qa").then(r=>r.ok?r.json():null).catch(()=>null) : null;
        if (!courant()) return indisponible(true);
        if (qa) {
          for (const espace of qa.espaces) {
            const etiquette=espace.id==="foyer"?"Foyer":"Classe";
            if (qa.relectureActive) {
              const suivi=ajouter(bloc,"section");
              const label=ajouter(suivi,"h2","Relire les remises · "+etiquette);
              label.id="bureau-relire-"+espace.id;
              suivi.setAttribute("aria-labelledby",label.id);
              if (espace.relectureIndisponible) ajouter(suivi,"p","Relectures indisponibles.");
              else if (!espace.relectures?.length) ajouter(suivi,"p","Aucun devoir de test remis.");
              else for (const x of espace.relectures) {
                const ligne=ajouter(suivi,"p",x.titre+" · "+x.nom+" ");
                const info=ajouter(ligne,"span",x.relu?"Relu":""); info.setAttribute("role","status");
                if (!x.relu) {
                  const bouton=ajouter(ligne,"button","Marquer comme relu");
                  bouton.setAttribute("aria-label","Marquer comme relu · "+x.titre+" · "+x.nom);
                  bouton.onclick=async ()=>{
                    if (!courant() || bouton.disabled)return;
                    bouton.disabled=true;
                    try {
                      const r=await requete("/recette/devoirs-qa",{action:"relire",espace:espace.id,id:x.id,cible:x.cible});
                      if (!courant())return indisponible(true);
                      if (!r.ok || !(await r.json()).relu)throw Error();
                      bouton.remove(); info.textContent="Relu";
                    } catch { info.textContent="Relecture non confirmée."; bouton.disabled=false; }
                  };
                }
              }
            }
            const sec=ajouter(bloc,"section");
            ajouter(sec,"h2","Attribuer un devoir de test · "+etiquette);
            if (!espace.cibles.length) { ajouter(sec,"p","Aucun élève de test rattaché."); continue; }
            const form=ajouter(sec,"form"); form.setAttribute("aria-label","Attribuer un devoir · "+etiquette);
            const cibl=ajouter(ajouter(form,"label","Élève de test "), "select");
            for (const x of espace.cibles) ajouter(cibl,"option",x.nom).value=x.id;
            const titre=ajouter(ajouter(form,"label","Titre du devoir "), "input"); titre.required=true; titre.maxLength=48;
            const date=ajouter(ajouter(form,"label","Échéance "), "input"); date.type="date"; date.required=true;
            ajouter(form,"p","Exercice de test : cinq questions sur les fractions, sans IA.");
            const valider=ajouter(form,"button","Attribuer le devoir");
            const info=ajouter(form,"p"); info.setAttribute("role","status");
            form.onsubmit=async e=>{
              e.preventDefault(); if (!courant()||valider.disabled) return;
              valider.disabled=true;
              try {
                const r=await requete("/recette/devoirs-qa",{action:"attribuer",espace:espace.id,cible:cibl.value,titre:titre.value,echeance:date.value});
                if (!courant()) return indisponible(true);
                if (!r.ok) throw Error();
                info.textContent="Devoir attribué.";
                titre.value="";
              } catch { info.textContent="Attribution non confirmée. Vérifie l’échéance et le rattachement."; }
              finally { valider.disabled=false; }
            };
          }
        }
        ajouter(bloc,"h2","Travaux reçus");
        if (qa) for (const travail of d.activites.filter(x=>x.devoirQa)) {
          const details=ajouter(bloc,"details");
          ajouter(details,"summary","Ouvrir le devoir · "+travail.titre);
          details.addEventListener("toggle",async ()=>{
            if (!details.open || details.dataset.charge) return;
            details.dataset.charge="1";
            const retour=ajouter(details,"p","Chargement du devoir…"); retour.setAttribute("role","status");
            try {
              const r=await requete("/recette/devoirs-qa?espace="+encodeURIComponent(travail.devoirQa.espace)+"&id="+encodeURIComponent(travail.devoirQa.id));
              if (!courant()) return indisponible(true);
              if (!r.ok) throw Error();
              const exercice=await r.json();
              if (exercice.termine) { retour.textContent=exercice.relu?"Déjà remis · Relu.":"Déjà remis."; return; }
              retour.textContent="";
              const f=ajouter(details,"form");
              f.setAttribute("aria-label","Exercice de fractions");
              exercice.questions.forEach((q,i)=>{
                const g=ajouter(f,"fieldset");
                ajouter(g,"legend",q.question);
                q.choix.forEach((c,j)=>{
                  const l=ajouter(g,"label"); const radio=ajouter(l,"input");
                  radio.type="radio"; radio.required=true; radio.name="reponse-"+i; radio.value=String(j);
                  ajouter(l,"span",c);
                });
              });
              const rendre=ajouter(f,"button","Remettre le devoir");
              const etat=ajouter(f,"p"); etat.setAttribute("role","status");
              f.onsubmit=async e=>{
                e.preventDefault(); if (!courant()||rendre.disabled)return;
                rendre.disabled=true;
                try {
                  const fd=new FormData(f);
                  const r=await requete("/recette/devoirs-qa",{action:"remettre",...travail.devoirQa,
                    reponses:exercice.questions.map((_,i)=>Number(fd.get("reponse-"+i)))});
                  const b=await r.json();
                  if (!courant()) return indisponible(true);
                  if (!r.ok || !b.remis) throw Error();
                  f.remove(); retour.textContent="Devoir remis · "+b.reussis+"/"+b.total+".";
                } catch { etat.textContent="Remise non confirmée."; rendre.disabled=false; }
              };
            } catch { retour.textContent="Impossible d’ouvrir ce devoir."; }
          });
        }
        ajouter(bloc,"h2","Travaux reçus");
      }
      if (page==="progression") ajouter(bloc,"h2","Mes travaux terminés");
      if (page!=="espaces") {
        const lignes=d.activites.filter(x=>page==="agenda"?x.echeance:page==="progression"?x.termine:true);
        if (!d.activitesDisponibles) ajouter(bloc,"p","Les données de travaux ne sont pas toutes disponibles. Ce résultat n’est pas un état vide confirmé.");
        else if (!lignes.length) ajouter(bloc,"p",page==="agenda"?"Aucune échéance enregistrée.":page==="progression"?"Aucun travail terminé enregistré.":"Aucun travail attribué à ce compte.");
        if (lignes.length) {
          const liste=ajouter(bloc,"ul");
          for (const x of lignes) ajouter(liste,"li",x.titre+" · "+x.origine+(x.echeance?" · "+x.echeance:"")+(x.termine?" · Terminé":"")+(x.relu?" · Relu":""));
        }
      } else {
        ajouter(bloc,"h2","Les espaces de mon compte");
        const liste=ajouter(bloc,"ul");
        for (const [nom,chemin] of [["Mon Agenda","agenda"],["Mon Bureau","bureau"],["Ma progression","progression"]]) lien(ajouter(liste,"li"),nom,"/maquette-parcours/"+chemin);
        ajouter(bloc,"p","Les rôles affichés sont ceux du compte. Aucun accès famille ou classe n’est accordé par la démo.");
      }
      lien(bloc,"Retour à Mon compte","/new/compte");
    } catch { indisponible(false); }
  })();
}

export function servirPageComptePilote(requete, url, ressource, type, gzip, securite, config) {
  const mode = modeComptePilote(url, config);
  const modules = ["/maquette-parcours/agenda","/maquette-parcours/bureau","/maquette-parcours/espaces","/maquette-parcours/progression"];
  const moduleConnecte = mode !== null && modules.includes(ressource);
  if (!mode ||
      requete.method !== "GET" || !type.startsWith("text/html") ||
      !(moduleConnecte || ["/index.html", "/maquette-parcours", "/maquette-parcours/compte"].includes(ressource))) return null;
  const html = new Response(Uint8Array.from(atob(gzip), c => c.charCodeAt(0))).body
    .pipeThrough(new DecompressionStream("gzip"));
  const headers = new Headers(securite);
  headers.set("content-type", type);
  const accueil = ressource === "/index.html" || ressource === "/maquette-parcours";
  const classique = ressource === "/index.html";
  let anglais = false;
  return new HTMLRewriter().on("html", {
    element(el) { anglais = /^en(?:-|$)/i.test(el.getAttribute("lang") ?? ""); },
  }).on("head", {
    element(el) { el.append('<meta name="kermiclab-compte-pilote" content="' + mode + '">', { html: true }); },
  }).on("body", {
    element(el) {
      if (mode === "recette" && accueil) {
        const titre = anglais ? "Choose an experience" : "Choisir une expérience";
        const texte = classique ? (anglais ? "Switch to New" : "Passer à Nouvelle")
          : (anglais ? "Return to Classic" : "Revenir à Classique");
        el.prepend('<nav id="bascule-experience" aria-label="' + titre + '"><a href="'
          + (classique ? "/new" : "/old") + '">' + texte + '</a></nav>', { html: true });
      }
      el.append(moduleConnecte ? '<script defer src="/recette/modules-compte.js"></script>'
        : '<script defer src="/recette/session-compte.js"></script>', { html: true });
    },
  }).transform(new Response(html, { headers }));
}
