import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { servirComptePilote } from "../../worker/recette/compte-pilote.mjs";
import { gererApiCompteLocal } from "../../worker/src/compte-local.js";
import { creerD1Comptes } from "../helpers/d1-comptes.mjs";

const origin = "https://preprod.example.invalid";
const motDePasse = "Cheval-test-69!";
const chemin = "/recette/gestion-compte-qa";
const lire = nom => readFileSync(new URL("../../worker/recette/" + nom, import.meta.url), "utf8");

function montage(t, version = true, stripe = null, activites = null) {
  const DB = creerD1Comptes("schema-compte-local.sql");
  DB.sqlite.exec(lire("contacts-techniques.sql"));
  if (version) DB.sqlite.exec(lire("comptes-qa-v02.sql"));
  if (stripe) DB.sqlite.exec(lire("stripe-qa-v02.sql"));
  t.after(() => DB.sqlite.close());
  const worker = { fetch: (req, env) => activites && new URL(req.url).pathname.endsWith("/mes-activites") ? activites(req) : gererApiCompteLocal(req, env) };
  const env = { DB, COMPTES_LOCAUX_SECRET: "a".repeat(40) };
  if (stripe) Object.assign(env, { QA_STRIPE_SANDBOX: "1", STRIPE_RECETTE: {fetch: stripe} });
  const config = { hote: "preprod.example.invalid", mode: "preprod" };
  const envoyer = (path, method, corps, jeton, origine = origin) => {
    const url = new URL(path, origin);
    const req = new Request(url, { method,
      headers: { origin: origine, "content-type": "application/json", ...(jeton ? {authorization: "Bearer " + jeton}: {}) },
      body: corps === undefined ? undefined : JSON.stringify(corps) });
    return servirComptePilote(req, url, env, {}, worker, {}, config);
  };
  const inscrire = (identifiant, contact, jetableQa = false) => envoyer("/api/compte-local/inscription", "POST", {
    identifiant, courriel: contact + "@preprod.kermiclab.online", motDePasse, jetableQa
  });
  const action = (corps, jeton) => envoyer(chemin, "POST", corps, jeton);
  const lecture = jeton => envoyer(chemin, "GET", undefined, jeton);
  return { DB, env, envoyer, inscrire, action, lecture };
}

const supprimer = (mdp = motDePasse) => ({ action: "supprimer", confirmation: "SUPPRIMER-COMPTE-QA", motDePasse: mdp });

test("deux profils QA : réglages réels gardés après reconnexion et séparés par compte", async t => {
  const { envoyer, inscrire, action, lecture } = montage(t);
  const a = await (await inscrire("test-qa-camille-local", "qa.camille-local")).json();
  const b = await (await inscrire("test-qa-alex-local", "qa.alex-local")).json();
  const modification = { action: "profil", pseudo: "Camille QA", vueAgenda: "semaine" };
  const r = await action(modification, a.jeton);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { pseudo: "Camille QA", vueAgenda: "semaine", jetable: false });
  await envoyer("/api/compte-local/deconnexion", "POST", undefined, a.jeton);
  assert.equal((await lecture(a.jeton)).status, 401);
  const nouveau = await (await envoyer("/api/compte-local/connexion", "POST", {
    identifiant: "test-qa-camille-local", motDePasse
  })).json();
  assert.deepEqual(await (await lecture(nouveau.jeton)).json(), { pseudo: "Camille QA", vueAgenda: "semaine", jetable: false });
  assert.deepEqual(await (await lecture(b.jeton)).json(), { pseudo: "", vueAgenda: "kanban", jetable: false });
});

test("l’effacement du profil et du compte est confirmé et limité au jetable", async t => {
  const { DB, envoyer, inscrire, action, lecture } = montage(t);
  const a = await (await inscrire("test-qacycle-abcdef", "cycle.abcdef", true)).json();
  assert.ok(a.jeton, JSON.stringify(a));
  const b = await (await inscrire("test-qa-alex-local", "qa.alex-local")).json();
  await action({ action: "profil", pseudo: "Jetable QA", vueAgenda: "liste" }, a.jeton);
  const reset = await action({ action: "effacer-profil", confirmation: "EFFACER-PROFIL-QA" }, a.jeton);
  assert.deepEqual(await reset.json(), { pseudo: "", vueAgenda: "kanban", jetable: true });
  assert.equal((await action(supprimer("Mot-de-passe-different"), a.jeton)).status, 401);
  assert.equal((await action(supprimer(), b.jeton)).status, 403);
  const jeton2 = (await (await envoyer("/api/compte-local/connexion", "POST", {
    identifiant: "test-qacycle-abcdef", motDePasse
  })).json()).jeton;
  assert.equal((await action(supprimer(), a.jeton)).status, 204);
  assert.equal((await lecture(a.jeton)).status, 401);
  assert.equal((await lecture(jeton2)).status, 401);
  assert.equal((await lecture(b.jeton)).status, 200);
  assert.equal(DB.sqlite.prepare("SELECT count(*) n FROM comptes_contacts").get().n, 1);
  assert.equal(DB.sqlite.prepare("SELECT count(*) n FROM comptes_qa_v02").get().n, 0);
});

test("Mika reste hors du parcours QA ; le marqueur jetable exige identifiant et courriel correspondants", async t => {
  const { DB, envoyer, inscrire, action, lecture } = montage(t);
  assert.equal((await inscrire("test-mika", "mika.preprod", true)).status, 400);
  assert.equal((await inscrire("test-qacycle-abcdef", "cycle.fedcba", true)).status, 400);
  assert.equal(DB.sqlite.prepare("SELECT count(*) n FROM comptes_locaux").get().n, 0);
  const mika = await (await inscrire("test-mika", "mika.preprod")).json();
  assert.equal((await lecture(mika.jeton)).status, 403);
  assert.equal((await action(supprimer(), mika.jeton)).status, 403);
  assert.equal((await envoyer(chemin, "POST", supprimer(), mika.jeton, "https://autre.example")).status, 403);
  assert.equal(DB.sqlite.prepare("SELECT count(*) n FROM comptes_locaux").get().n, 1);
});

test("avant migration, aucun compte jetable créé et compte ordinaire toujours disponible", async t => {
  const { DB, inscrire } = montage(t, false);
  assert.equal((await inscrire("test-qacycle-abcdef", "cycle.abcdef", true)).status, 503);
  assert.equal(DB.sqlite.prepare("SELECT count(*) n FROM comptes_locaux").get().n, 0);
  assert.equal((await inscrire("test-mika", "mika.preprod")).status, 201);
});

test("Stripe QA : un reçu Sandbox au compte jetable ; ne touche pas à son offre réelle", async t => {
  const traces = [];
  let bonneFacture = false, bonneAnnulation = false;
  const { DB, env, envoyer, inscrire, action } = montage(t, true, async (url, opts) => {
    const data = JSON.parse(opts.body);
    traces.push([url, data]);
    assert.equal(opts.redirect, "manual");
    assert.equal(new URL(url).origin, "https://stripe-recette.internal");
    if (url.endsWith("/card-trial")) return Response.json({
      etat: "confirme", ref: "sub_TestQa", carte: "Visa-test", facture: bonneFacture ? 0 : 1, fin: Math.floor(Date.now()/1000) + 604800
    });
    assert.equal(url, "https://stripe-recette.internal/card-trial-cancel");
    return Response.json({ etat: "annule", ref: bonneAnnulation ? "sub_TestQa" : "sub_Autre",
      facture: 0, annuleLe: Math.floor(Date.now()/1000) });
  });
  const a = await (await inscrire("test-qacycle-nobody", "cycle.nobody", true)).json();
  const b = await (await inscrire("test-qa-alex-local", "qa.alex-local")).json();
  const route = "/recette/stripe-compte-qa";
  const get = jeton => envoyer(route, "GET", undefined, jeton);
  const post = (body, jeton = a.jeton) => envoyer(route, "POST", body, jeton);
  const offre = {action: "essai", offre: "parent", cycle: "year"};
  const annuler = {action: "annuler", confirmation:"ANNULER-ESSAI-QA"};
  const souscription = async () => (await envoyer("/api/compte-local/souscription", "GET", undefined, a.jeton)).json();
  const initiale = await souscription();
  assert.equal((await get()).status, 401);
  assert.equal((await post(offre, b.jeton)).status, 403);
  assert.equal((await envoyer(route, "POST", offre, a.jeton, "https://autre.example")).status, 403);
  env.QA_STRIPE_SANDBOX = "0";
  assert.equal((await post(offre)).status, 503);
  env.QA_STRIPE_SANDBOX = "1";
  assert.equal((await post({...offre, ref:"sub_Autre"})).status, 400);
  assert.equal(traces.length, 0);
  assert.equal((await post(offre)).status, 503);
  assert.equal((await (await get(a.jeton)).json()).etat, "demande");
  assert.equal((await action(supprimer(), a.jeton)).status, 409);
  assert.equal((await post({...offre, offre: "solo-base"})).status, 409);
  bonneFacture = true;
  const recu = await (await post(offre)).json();
  assert.equal(recu.etat, "essai");
  assert.equal(recu.facture, 0);
  assert.equal(recu.droitsApplicatifsModifies, false);
  assert.equal(recu.stripe_ref, undefined);
  assert.deepEqual(traces[0], traces[1]); // même clé logique après une réponse Stripe non confirmée
  assert.deepEqual(await souscription(), initiale);
  assert.equal((await (await post(offre)).json()).etat, "essai");
  assert.equal(traces.length, 2);
  assert.equal((await post(annuler)).status, 503);
  bonneAnnulation = true;
  assert.equal((await (await post(annuler)).json()).etat, "annule");
  assert.equal(traces[3][1].ref, traces[0][1].ref);
  assert.deepEqual(await souscription(), initiale);
  assert.equal((await action(supprimer(), a.jeton)).status, 204);
  const audit = DB.sqlite.prepare("SELECT compte_id,etat FROM stripe_qa_v02").get();
  assert.equal(audit.compte_id, null);
  assert.equal(audit.etat, "annule");
});

test("Stripe QA : registre D1 plafonné et suppression bloquée pendant une demande", async t => {
  const { DB, inscrire } = montage(t, true, async () => { throw Error("aucun appel attendu"); });
  const a = await (await inscrire("test-qacycle-testab", "cycle.testab", true)).json();
  assert.ok(a.jeton);
  const compte = DB.sqlite.prepare("SELECT compte_local_id FROM comptes_contacts").get().compte_local_id;
  const ligne = DB.sqlite.prepare("INSERT INTO stripe_qa_v02 (ref,compte_id,plan,cycle,etat) VALUES (?,?,?,?,?)");
  ligne.run("ref-de-test", compte, "solo-base", "month", "demande");
  assert.throws(() => DB.sqlite.prepare("DELETE FROM comptes_locaux WHERE id=?").run(compte), /qa-stripe-annulation-requise/);
  DB.sqlite.prepare("UPDATE stripe_qa_v02 SET etat='annule' WHERE ref=?").run("ref-de-test");
  for (let i=0; i<5; i++) ligne.run("ref-"+i, null, "solo-base", "month", "annule");
  assert.throws(() => ligne.run("ref-hors-plafond", null, "solo-base", "month", "annule"), /qa-stripe-plafond/);
  DB.sqlite.prepare("DELETE FROM comptes_locaux WHERE id=?").run(compte);
  assert.throws(() => ligne.run("ref-hors-plafond", null, "solo-base", "month", "annule"), /qa-stripe-plafond/);
});

test("Stripe QA : si le service refuse, expose uniquement la catégorie, la phase autorisée et le statut", async t => {
  const { inscrire, envoyer } = montage(t, true, async () => Response.json({
    etat: "stripe-non-confirme", phase: "compte", http: 403,
    requestId: "prive", message: "brut"
  }, { status: 503 }));
  const a = await (await inscrire("test-qacycle-diagab", "cycle.diagab", true)).json();
  const r = await envoyer("/recette/stripe-compte-qa", "POST", { action: "essai", offre:"solo-base", cycle:"month" }, a.jeton);
  assert.equal(r.status, 503);
  assert.deepEqual(await r.json(), {erreur:"essai-sandbox-non-confirme", diagnostic:"stripe-non-confirme", phase:"compte", httpStripe:403});
});

test("Stripe QA : accepte le mode Workers manuel, refuse tout transfert sur redirection", async t => {
  let appels = 0;
  const { inscrire, envoyer } = montage(t, true, async (url, init) => {
    appels++;
    assert.equal(url, "https://stripe-recette.internal/card-trial");
    assert.equal(init.redirect, "manual");
    return new Response(null, {status:307, headers:{location:"https://interdit.example.invalid"}});
  });
  const a = await (await inscrire("test-qacycle-redire", "cycle.redire", true)).json();
  const r = await envoyer("/recette/stripe-compte-qa", "POST", { action:"essai", offre:"solo-base", cycle:"month" }, a.jeton);
  assert.equal(appels, 1);
  assert.equal(r.status, 503);
  assert.deepEqual(await r.json(), {erreur:"essai-sandbox-non-confirme",diagnostic:"redirection-sandbox-refusee"});
});

test("Stripe achat QA : compte neuf, même abonnement, cycle après reconnexion, puis suppression", async t => {
  const traces=[];
  const { DB, env, inscrire, envoyer, action } = montage(t, true, async (url,opt)=>{
    assert.equal(url,"https://stripe-recette.internal/solo-achat-qa");
    assert.equal(opt.redirect,"manual");
    const b=JSON.parse(opt.body);traces.push(b);
    if(b.action==="acheter")return Response.json({etat:"mensuel",stripe:"sub_QAFake",facture:99});
    assert.equal(b.stripe,"sub_QAFake");
    return Response.json(b.action==="annualiser"?{etat:"annuel",stripe:b.stripe,facture:99}:{etat:"annule",stripe:b.stripe,annuleLe:1700000000});
  });
  env.STRIPE_ACHAT_PREPROD=env.STRIPE_RECETTE;
  env.STRIPE_RECETTE={fetch(){assert.fail("Le service historique ne doit pas recevoir un achat QA");}};
  DB.sqlite.exec(lire("stripe-achat-qa.sql"));
  const abc=await (await inscrire("test-qacycle-achatx","cycle.achatx",true)).json();
  const other=await (await inscrire("test-qacycle-autrex","cycle.autrex",true)).json();
  const route="/recette/stripe-achat-qa";
  const post=(a,t=abc.jeton)=>envoyer(route,"POST",{action:a,confirmation:"SOLO-SANDBOX-"+a.toUpperCase()},t);
  assert.equal((await post("annualiser",other.jeton)).status,409);
  assert.equal((await post("annualiser")).status,409);
  assert.equal((await post("acheter")).status,200);
  assert.equal((await post("acheter")).status,200);
  assert.equal(traces.length,1);
  assert.equal((await action(supprimer(),abc.jeton)).status,409);
  assert.equal((await post("annualiser")).status,200);
  const relog=await (await envoyer("/api/compte-local/connexion","POST",{identifiant:"test-qacycle-achatx",motDePasse})).json();
  const r=await (await envoyer(route,"GET",undefined,relog.jeton)).json();
  assert.deepEqual(r,{sandbox:true,etat:"annuel",factureCentimes:99,offre:"Solo sans IA · annuel",droitsDeTest:{ai:false},droitsReelsModifies:false});
  assert.equal((await (await envoyer(route,"GET",undefined,other.jeton)).json()).etat,"disponible");
  assert.equal((await post("annuler",relog.jeton)).status,200);
  assert.equal((await action(supprimer(),relog.jeton)).status,204);
  assert.deepEqual(traces.map(x=>x.action),["acheter","annualiser","annuler"]);
  assert.ok(traces.every(x=>x.ref===traces[0].ref));
});

test("Stripe achat QA : plafond D1 explicite sans appel Stripe ; l’historique est conservé", async t => {
  const { DB, env, inscrire, envoyer, action } = montage(t, true, async () => {
    assert.fail("Un achat plafonné ne doit jamais appeler Stripe");
  });
  env.STRIPE_ACHAT_PREPROD=env.STRIPE_RECETTE;
  DB.sqlite.exec(lire("stripe-achat-qa.sql"));
  const compte = await (await inscrire("test-qacycle-plafon", "cycle.plafon", true)).json();
  const ligne=DB.sqlite.prepare("INSERT INTO stripe_achat_qa (ref,etat) VALUES (?, 'annule')");
  for (const ref of ["t-1","t-2","t-3"]) ligne.run(ref);
  const route="/recette/stripe-achat-qa";
  const r=await envoyer(route,"POST",{action:"acheter",confirmation:"SOLO-SANDBOX-ACHETER"},compte.jeton);
  assert.equal(r.status,429);
  assert.deepEqual(await r.json(),{erreur:"plafond-achats-qa-atteint"});
  const lecture=await (await envoyer(route,"GET",undefined,compte.jeton)).json();
  assert.equal(lecture.etat,"disponible");
  assert.equal((await action(supprimer(),compte.jeton)).status,204);
  assert.equal(DB.sqlite.prepare("SELECT count(*) n FROM stripe_achat_qa").get().n,3);
  const js=await (await envoyer("/recette/session-compte.js","GET")).text();
  assert.match(js,/Aucun nouvel achat lancé/);
});

test("modules Nouvelle : session Worker, données du compte et préférences distinctes", async t => {
  const traces = [];
  let jetonAutorise;
  const { inscrire, envoyer, action, lecture } = montage(t, true, null, req => {
    const autorise = req.headers.get("authorization") === "Bearer " + jetonAutorise;
    traces.push([autorise, req.method]);
    return Response.json({ activites: autorise ? [{parametres:{titre:"Devoir témoin"},echeance:"2026-12-20",resultat:{termine:true},contenu:"Non renvoyé"}] : [] });
  });
  const a = await (await inscrire("test-qa-modules-a", "qa.modules-a")).json();
  const b = await (await inscrire("test-qa-modules-b", "qa.modules-b")).json();
  jetonAutorise = a.jeton;
  const lireModule = (vue,token) => envoyer("/recette/modules-compte?vue="+vue,"GET",undefined,token);
  assert.equal((await lireModule("agenda")).status,401);
  assert.equal((await lireModule("discussion",a.jeton)).status,400);
  assert.deepEqual(traces,[]);
  await action({action:"profil",pseudo:"Profil A",vueAgenda:"semaine"},a.jeton);
  const agenda = await (await lireModule("agenda",a.jeton)).json();
  assert.equal(agenda.connecte,true);
  assert.equal(agenda.vueAgenda,"semaine");
  assert.deepEqual(agenda.activites[0],{titre:"Devoir témoin",origine:"Famille",echeance:"2026-12-20",termine:true});
  assert.equal((await (await lireModule("bureau",b.jeton)).json()).activites.length,0);
  assert.equal((await (await lireModule("espaces",a.jeton)).json()).connecte,true);
  assert.equal((await (await lireModule("progression",a.jeton)).json()).activites[0].termine,true);
  assert.equal((await action({action:"vue-agenda",vueAgenda:"liste",compteId:"autre"},a.jeton)).status,400);
  assert.equal((await envoyer(chemin,"POST",{action:"vue-agenda",vueAgenda:"liste"},a.jeton,"https://autre.example")).status,403);
  assert.equal((await action({action:"vue-agenda",vueAgenda:"liste"},a.jeton)).status,200);
  assert.deepEqual(await (await lecture(a.jeton)).json(),{pseudo:"Profil A",vueAgenda:"liste",jetable:false});
  assert.equal((await (await lireModule("agenda",b.jeton)).json()).vueAgenda,"kanban");
  assert.ok(traces.every(([,method])=>method==="GET"));
  await envoyer("/api/compte-local/deconnexion","POST",undefined,a.jeton);
  assert.equal((await lireModule("agenda",a.jeton)).status,401);
});
