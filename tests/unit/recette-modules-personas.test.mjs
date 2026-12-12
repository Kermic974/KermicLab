import test from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { readFileSync } from "node:fs";
import { creerD1Comptes } from "../helpers/d1-comptes.mjs";
import { afficherModulesComptePilote, servirComptePilote } from "../../worker/recette/compte-pilote.mjs";
import { gererApiCompteLocal } from "../../worker/src/compte-local.js";
import { gererApiFamille } from "../../worker/src/famille.js";
import { gererApiProfesseur } from "../../worker/src/professeur.js";
import { ecrireAttribution } from "../../worker/src/attributions.js";

for (const mode of ["preprod","recette"]) test(`recette locale personas • ${mode} : rôles effectifs, échéances réelles, remise et lecture après reconnexion`, async t => {
  const DB=creerD1Comptes("schema-compte-local.sql");
  t.after(()=>DB.sqlite.close());
  for(const fichier of ["schema-backoffice.sql","schema-famille.sql","schema-professeur.sql","recette/contacts-techniques.sql","recette/comptes-qa-v02.sql"]) {
    DB.sqlite.exec(readFileSync(new URL("../../worker/"+fichier,import.meta.url),"utf8"));
  }
  const env={DB,COMPTES_LOCAUX_SECRET:"q".repeat(45),RELECTURES_ACTIVITES_ACTIVES:"true"}, host=mode+".example.invalid", origin="https://"+host;
  const catalogue={index:{maquettes:[{id:"fractions",sujet:"mathematiques/fractions"}]}};
  const application={ fetch(req, e) {
    const chemin=new URL(req.url).pathname;
    if(chemin.startsWith("/api/famille/"))return gererApiFamille(req,e,{catalogue});
    if(chemin.startsWith("/api/professeur/"))return gererApiProfesseur(req,e,{catalogue});
    return gererApiCompteLocal(req,e);
  }};
  const envoyer=(path,method="GET", token=null, donnees=null)=>{
    const u=new URL(path,origin);
    return servirComptePilote(new Request(u,{method,headers:{origin,"content-type":"application/json",...(token?{authorization:"Bearer "+token}:{})},...(donnees?{body:JSON.stringify(donnees)}:{})}),u,env,{},application,{}, {hote:host,mode});
  };
  const roles={solo:["visiteur"],parent:["parent"],prof:["prof"],eleve:["visiteur"],double:["parent","prof"]};
  const comptes={};
  const motDePasse="Exercice-QA-lab33!";
  for(const [nom, liste] of Object.entries(roles)) {
    const identifiant="test-qa-persona-"+nom;
    const r=await envoyer("/api/compte-local/inscription","POST",null,{identifiant,courriel:"qa.persona-"+nom+"@"+mode+".kermiclab.online",motDePasse});
    assert.equal(r.status,201);
    const {jeton}=await r.json();
    const {id}=await (await envoyer("/api/compte-local/moi","GET",jeton)).json();
    comptes[nom]={id,jeton,identifiant};
    if(liste[0]!=="visiteur")await ecrireAttribution(env,"compte-local",id,{roles:liste,niveau:"gratuit"});
  }
  const {solo,parent,prof,eleve,double}=comptes;
  const ecrire=(sql,...args)=>DB.sqlite.prepare(sql).run(...args);
  ecrire("INSERT INTO familles_liens(enfant_id,parent_id,prenom,tranche_age,consentement_version,origine) VALUES(?,?, 'Enfant QA','11-14','qa','creation')",eleve.id,parent.id);
  ecrire("INSERT INTO professeurs_eleves(prof_id,eleve_id,pseudo,accord_version) VALUES(?,?,'Élève QA','qa')",prof.id,eleve.id);
  ecrire("INSERT INTO professeurs_profils(compte_id,nom_affiche,matieres,niveaux) VALUES(?,?,?,?)",prof.id,"Enseignant QA",JSON.stringify(["mathematiques"]),JSON.stringify(["4e"]));
  const calendrier = [7,8].map(n => new Date(Date.now()+n*86400000).toISOString().slice(0,10));
  const [jourFoyer,jourClasse]=calendrier;
  const creer=(portee,q,d)=>application.fetch(new Request(origin+"/api/"+portee+"/activites",
    { method:"POST", headers:{authorization:"Bearer "+q.jeton,"content-type":"application/json"},body:JSON.stringify(d) }),env);
  const devoirParent={type:"defi",cible:{enfantId:eleve.id},notions:["fractions"],libelle:"Questions sur le stage",echeance:jourFoyer};
  const devoirProf={type:"evaluation",cible:{eleveId:eleve.id},notions:["fractions"],libelle:"Distinguer ce que l’on voit",echeance:jourClasse,nbQuestions:5};
  assert.equal((await creer("famille",parent,{...devoirParent,cible:{enfantId:solo.id}})).status,404);
  assert.equal((await creer("professeur",prof,{...devoirProf,cible:{eleveId:solo.id}})).status,404);
  const crF=await creer("famille",parent,devoirParent), crC=await creer("professeur",prof,devoirProf);
  assert.equal(crF.status,201); assert.equal(crC.status,201);
  const idF=(await crF.json()).id, idC=(await crC.json()).id;
  ecrire("INSERT INTO familles_activites(id,parent_id,type,enfant_id,parametres,echeance) VALUES('qa-non-rattache',?,'defi',?,?,'2026-12-20')",double.id,solo.id,JSON.stringify({titre:"Sans lien famille"}));
  const module=async (q,vue)=>{
    const r=await envoyer("/recette/modules-compte?vue="+vue,"GET",q.jeton);
    assert.equal(r.status,200);
    return r.json();
  };
  for (const [k,v] of Object.entries(comptes)) assert.deepEqual((await module(v,"espaces")).roles,roles[k]);
  assert.equal((await module(eleve,"agenda")).activitesDisponibles,true);
  assert.deepEqual((await module(eleve,"agenda")).activites.map(x=>[x.origine,x.echeance]),[["Famille",jourFoyer],["Classe",jourClasse]]);
  assert.equal((await module(eleve,"bureau")).activites.length,2);
  assert.deepEqual((await module(eleve,"bureau")).activites.map(x=>x.titre),["Questions sur le stage","Distinguer ce que l’on voit"]);
  assert.equal((await module(solo,"bureau")).activites.length,0);
  assert.equal((await module(double,"bureau")).activites.length,0);
  assert.equal((await module(eleve,"progression")).activites.filter(x=>x.termine).length,0);
  const resultat={resultats:[{activite:idC,termine:true,total:5,reussis:4,dureeS:90}]};
  const ecrireResultat=(q)=>application.fetch(new Request(origin+"/api/professeur/resultats",{method:"PUT",headers:{"content-type":"application/json",...(q?{authorization:"Bearer "+q.jeton}:{})},body:JSON.stringify(resultat)}),env);
  assert.equal((await ecrireResultat(null)).status,401);
  assert.equal((await (await ecrireResultat(eleve)).json()).enregistres,1);
  const remiseFoyer=await application.fetch(new Request(origin+"/api/famille/resultats",{method:"PUT",
    headers:{"content-type":"application/json",authorization:"Bearer "+eleve.jeton},
    body:JSON.stringify({resultats:[{activite:idF,termine:true,total:5,reussis:5,dureeS:70}]})}),env);
  assert.equal((await remiseFoyer.json()).enregistres,1);

  await envoyer("/api/compte-local/deconnexion","POST",eleve.jeton);
  const reconnexion=await envoyer("/api/compte-local/connexion","POST",null,{identifiant:eleve.identifiant,motDePasse});
  const revenu={jeton:(await reconnexion.json()).jeton};
  assert.deepEqual((await module(revenu,"progression")).activites.filter(x=>x.termine).map(x=>x.origine),["Famille","Classe"]);
  const lireMetier=(q,path)=>application.fetch(new Request(origin+path,{headers:{authorization:"Bearer "+q.jeton}}),env);
  const foyer=await (await lireMetier(parent,"/api/famille/tableau")).json();
  assert.deepEqual(foyer.activites.map(x=>x.id),[idF]);
  const classe=await (await lireMetier(prof,"/api/professeur/activites")).json();
  assert.deepEqual(classe.activites.map(x=>x.id),[idC]);
  const foyerDouble=await (await lireMetier(double,"/api/famille/tableau")).json();
  const classeDouble=await (await lireMetier(double,"/api/professeur/activites")).json();
  assert.deepEqual(foyerDouble.activites.map(x=>x.id),["qa-non-rattache"]);
  assert.deepEqual(classeDouble.activites,[]);
  assert.equal((await lireMetier(parent,"/api/professeur/activites")).status,403);
  assert.equal((await lireMetier(revenu,"/api/famille/tableau")).status,403);
  ecrire("INSERT INTO professeurs_activites(id,prof_id,type,eleve_id,parametres,echeance) VALUES('qa-double-classe',?,'defi',?,?,'2026-12-21')",double.id,solo.id,JSON.stringify({titre:"Travail classe double"}));
  ecrire("INSERT INTO familles_activites(id,parent_id,type,enfant_id,parametres,echeance,statut) VALUES('qa-archive',?,'defi',?,?,'2026-12-20','archivee')",parent.id,eleve.id,JSON.stringify({titre:"Archive"}));
  const attentes = {
    parent: [{espace:"Foyer",disponible:true,travaux:[{titre:"Questions sur le stage",echeance:jourFoyer,remises:1}]}],
    prof: [{espace:"Classe",disponible:true,travaux:[{titre:"Distinguer ce que l’on voit",echeance:jourClasse,remises:1}]}],
    double: [{espace:"Foyer",disponible:true,travaux:[{titre:"Sans lien famille",echeance:"2026-12-20",remises:0}]},
      {espace:"Classe",disponible:true,travaux:[{titre:"Travail classe double",echeance:"2026-12-21",remises:0}]}],
  };
  for (const [profil, valeur] of Object.entries(attentes)) {
    const bureau=await module(comptes[profil],"bureau");
    assert.deepEqual(bureau.travauxAttribues,valeur);
    assert.deepEqual(bureau.activites,[]);
  }
  assert.deepEqual((await module(solo,"bureau")).travauxAttribues,[]);
  assert.deepEqual((await module(revenu,"bureau")).travauxAttribues,[]);
  assert.equal((await module(revenu,"bureau")).activites.length,2);
  const creerTemoin = async(numero) => {
    const suffixe="mixqa"+numero;
    const r=await envoyer("/api/compte-local/inscription","POST",null,{
      identifiant:"test-qacycle-"+suffixe,courriel:"cycle."+suffixe+"@"+mode+".kermiclab.online",motDePasse,jetableQa:true});
    assert.equal(r.status,201);
    const {jeton}=await r.json();
    const {id}=await (await envoyer("/api/compte-local/moi","GET",jeton)).json();
    return {jeton,id};
  };
  const adulte=await creerTemoin("alpha"), apprenant=await creerTemoin("beta"), tiers=await creerTemoin("gamma");
  await ecrireAttribution(env,"compte-local",adulte.id,{roles:["parent","prof"],niveau:"gratuit"});
  ecrire("INSERT INTO familles_liens(enfant_id,parent_id,prenom,tranche_age,consentement_version,origine) VALUES(?,?, 'Témoin QA','11-14','qa','creation')",apprenant.id,adulte.id);
  ecrire("INSERT INTO professeurs_eleves(prof_id,eleve_id,pseudo,accord_version) VALUES(?,?,'Témoin QA','qa')",adulte.id,apprenant.id);
  ecrire("INSERT INTO professeurs_profils(compte_id,nom_affiche,matieres,niveaux) VALUES(?,?,?,?)",adulte.id,"Enseignant QA",JSON.stringify(["mathematiques"]),JSON.stringify(["4e"]));
  const route="/recette/devoirs-qa";
  assert.equal((await envoyer(route,"GET")).status,401);
  assert.equal((await envoyer(route,"GET",parent.jeton)).status,403);
  const cibles=await (await envoyer(route,"GET",adulte.jeton)).json();
  assert.deepEqual(cibles.espaces.map(x=>[x.id,x.cibles.map(c=>c.id)]),[["foyer",[apprenant.id]],["classe",[apprenant.id]]]);
  for(const espace of ["foyer","classe"]){
    const cb={action:"attribuer",espace,cible:apprenant.id,titre:"Fractions du jour",echeance:jourFoyer};
    assert.equal((await envoyer(route,"POST",adulte.jeton,{...cb,cible:tiers.id})).status,403);
    const cr=await envoyer(route,"POST",adulte.jeton,cb);
    assert.equal(cr.status,201);
    const {id}=await cr.json(), detail=route+"?espace="+espace+"&id="+id;
    assert.equal((await envoyer(detail,"GET",tiers.jeton)).status,404);
    const e=await (await envoyer(detail,"GET",apprenant.jeton)).json();
    assert.equal(e.questions.length,5);
    assert.deepEqual(Object.keys(e.questions[0]),["question","choix"]);
    const relecture={action:"relire",espace,id,cible:apprenant.id};
    assert.equal((await envoyer(route,"POST",adulte.jeton,relecture)).status,404);
    const rendu=await envoyer(route,"POST",apprenant.jeton,{action:"remettre",espace,id,reponses:[0,1,2,0,1]});
    assert.deepEqual(await rendu.json(),{remis:true,total:5,reussis:5});
    assert.equal((await envoyer(route,"POST",apprenant.jeton,{action:"remettre",espace,id,reponses:[0,1,2,0,1]})).status,409);
    const nonRelu=await (await envoyer(detail,"GET",apprenant.jeton)).json();
    assert.equal(nonRelu.termine,true);
    assert.equal(nonRelu.relu,false);
    assert.equal((await envoyer(route,"POST",tiers.jeton,relecture)).status,403);
    assert.deepEqual(await (await envoyer(route,"POST",adulte.jeton,relecture)).json(),{relu:true});
    assert.deepEqual(await (await envoyer(route,"POST",adulte.jeton,relecture)).json(),{relu:true});
    assert.equal((await (await envoyer(detail,"GET",apprenant.jeton)).json()).relu,true);
  }
  assert.equal((await module(apprenant,"progression")).activites.filter(x=>x.termine&&x.relu).length,2);
  assert.equal(DB.sqlite.prepare("SELECT count(*) n FROM relectures_activites").get().n,2);
  assert.deepEqual((await module(adulte,"bureau")).travauxAttribues.map(x=>[x.espace,x.travaux.map(y=>y.remises)]),
    [["Foyer",[1]],["Classe",[1]]]);
  assert.deepEqual((await module(tiers,"bureau")).travauxAttribues,[]);

  // La cohorte persistante est inscrite indépendamment, après création via Nouvelle.
  DB.sqlite.exec(readFileSync(new URL("../../worker/recette/cohortes-devoirs-qa.sql",import.meta.url),"utf8"));
  for (const q of [solo,parent,prof,eleve,double])
    ecrire("INSERT INTO cohortes_devoirs_qa(compte_id,cohorte) VALUES(?,'sprint-qa')",q.id);
  ecrire("INSERT INTO familles_liens(enfant_id,parent_id,prenom,tranche_age,consentement_version,origine) VALUES(?,?, 'Témoin jetable','11-14','qa','creation')",tiers.id,parent.id);
  const ciblesParent=await (await envoyer(route,"GET",parent.jeton)).json();
  assert.deepEqual(ciblesParent.espaces.map(x=>[x.id,x.cibles.map(c=>c.id)]),[["foyer",[eleve.id]]]);
  assert.deepEqual((await (await envoyer(route,"GET",solo.jeton)).json()).espaces,[]);
  assert.equal((await module(parent,"bureau")).devoirsQa,true);
  assert.equal((await module(revenu,"bureau")).devoirsQa,true);
  const payload={action:"attribuer",espace:"foyer",cible:eleve.id,titre:"Exercice de la cohorte",echeance:jourFoyer};
  assert.equal((await envoyer(route,"POST",parent.jeton,{...payload,cible:tiers.id})).status,403);
  ecrire("UPDATE cohortes_devoirs_qa SET cohorte='autre-cohorte' WHERE compte_id=?",eleve.id);
  assert.equal((await envoyer(route,"POST",parent.jeton,payload)).status,403);
  ecrire("UPDATE cohortes_devoirs_qa SET cohorte='sprint-qa' WHERE compte_id=?",eleve.id);
  for (const [q,espace] of [[parent,"foyer"],[prof,"classe"]]) {
    const cree=await envoyer(route,"POST",q.jeton,{...payload,espace});
    assert.equal(cree.status,201);
    const {id}=await cree.json();
    assert.equal((await envoyer(route+"?espace="+espace+"&id="+id,"GET",revenu.jeton)).status,200);
    ecrire("UPDATE cohortes_devoirs_qa SET cohorte='autre-cohorte' WHERE compte_id=?",q.id);
    assert.equal((await envoyer(route+"?espace="+espace+"&id="+id,"GET",revenu.jeton)).status,404);
    ecrire("UPDATE cohortes_devoirs_qa SET cohorte='sprint-qa' WHERE compte_id=?",q.id);
    assert.equal((await envoyer(route,"POST",revenu.jeton,{action:"remettre",espace,id,reponses:[0,1,2,0,1]})).status,200);
    assert.equal((await envoyer(route,"POST",q.jeton,{action:"relire",espace,id,cible:eleve.id})).status,200);
  }
  assert.equal((await module(revenu,"progression")).activites.filter(x=>x.termine&&x.relu).length,2);
  assert.equal((await envoyer("/recette/gestion-compte-qa","POST",parent.jeton,{
    action:"supprimer",confirmation:"SUPPRIMER-COMPTE-QA",motDePasse})).status,403);
  assert.equal((await envoyer("/api/compte-local/moi","GET",parent.jeton)).status,200);
  ecrire("DELETE FROM cohortes_devoirs_qa WHERE compte_id=?",parent.id);
  assert.equal((await envoyer(route,"GET",parent.jeton)).status,403);
  assert.equal((await module(parent,"bureau")).devoirsQa,false);



});

test("Mon Bureau : rendu séparé Foyer, Classe et Travaux reçus ; la démo ne charge rien", async () => {
  class Noeud {
    constructor(tag) { this.tag=tag; this.children=[]; this.attributs={}; this.style={setProperty(){}}; }
    append(n){ this.children.push(n); }
    setAttribute(k,v){ this.attributs[k]=v; }
    before(n){ this.precedent=n; }
  }
  async function rendre(connecte, devoirsQa=false, mode="preprod", page="bureau"){
    const principal=new Noeud("div");
    let appels=0;
    const delais=[];
    runInNewContext("("+afficherModulesComptePilote.toString()+")("+JSON.stringify(mode)+")",{
      location:{pathname:"/maquette-parcours/"+page}, window:{addEventListener(){}},
      sessionStorage:{getItem:()=>connecte?JSON.stringify({identifiant:"test-qa-bureau",serveur:{jeton:"x".repeat(43)}}):null},
      document:{querySelector:()=>principal, querySelectorAll:()=>[],createElement:tag=>new Noeud(tag)},
      AbortSignal:{timeout:ms=>ms}, async fetch(path, options){
        delais.push(options.signal);
        appels++;
        if(path==="/recette/devoirs-qa") return {ok:true,json:async()=>({espaces:[{id:"foyer",cibles:[]}],relectureActive:false})};
        return {ok:true,json:async()=>({connecte:true,roles:["parent","prof"],offre:"Gratuit",activitesDisponibles:true,devoirsQa,
          activites:[{titre:"Travail reçu",origine:"Classe"}],
          travauxAttribues:[
            {espace:"Foyer",disponible:true,travaux:[{titre:"À faire au foyer",remises:1}]},
            {espace:"Classe",disponible:true,travaux:[{titre:"À faire en classe",echeance:"2026-12-20",remises:0}]}
          ]})};
      }
    });
    await new Promise(resolve=>setImmediate(resolve));
    return {appels,delais,panneau:principal.precedent};
  }
  const v=await rendre(true);
  assert.equal(v.appels,1);
  assert.deepEqual(v.delais,[12000]);
  const [foyer,classe]=v.panneau.children.filter(n=>n.tag==="section");
  assert.equal(foyer.children[0].textContent,"Travaux que j’ai attribués · Foyer");
  assert.equal(foyer.children[1].children[0].textContent,"À faire au foyer · 1 remise");
  assert.equal(classe.children[0].textContent,"Travaux que j’ai attribués · Classe");
  assert.equal(classe.children[1].children[0].textContent,"À faire en classe · 2026-12-20 · Aucune remise");
  assert.equal(v.panneau.children.find(n=>n.tag==="h2").textContent,"Travaux reçus");
  const inscrit = await rendre(true,true);
  assert.equal(inscrit.appels,2);
  assert.deepEqual(inscrit.delais,[12000,12000]);
  const recette = await rendre(true,true,"recette");
  assert.deepEqual(recette.delais,[30000,30000]);
  for (const page of ["agenda","espaces","progression"]) {
    assert.deepEqual((await rendre(true,false,"recette",page)).delais,[30000],page+" recette");
    assert.deepEqual((await rendre(true,false,"preprod",page)).delais,[12000],page+" pré-prod");
  }
  assert(inscrit.panneau.children.some(n=>n.children[0]?.textContent==="Attribuer un devoir de test · Foyer"));
  assert.deepEqual(await rendre(false,true,"recette"),{appels:0,delais:[],panneau:undefined});
});

test("script des modules : seul le mode vérifié de l’hôte est transmis", async () => {
  const url = new URL("https://qa.example.invalid/recette/modules-compte.js");
  const req = new Request(url);
  for (const mode of ["preprod","recette"]) {
    const rep = await servirComptePilote(req,url,{},null,null,{}, {hote:url.hostname,mode});
    assert.equal(rep.status,200);
    assert.ok((await rep.text()).endsWith("afficherModulesComptePilote("+JSON.stringify(mode)+");"));
  }
  assert.equal(await servirComptePilote(req,url,{},null,null,{}, {hote:"ailleurs.example.invalid",mode:"recette"}),null);
});
