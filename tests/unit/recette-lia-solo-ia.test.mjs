// Recette isolée : l'offre Solo achetée en Sandbox doit ouvrir ou fermer Lia, pas seulement changer « Mon compte ».
// Module serveur complet (sans les pages), base SQLite en mémoire, comptes fictifs, IA simulée de la recette, aucun réseau.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { integrerComptePilote } from "../../worker/recette/compte-pilote.mjs";
import { integrerDroitsStripeApplication } from "../../worker/recette/correctifs/droits-stripe-application.mjs";
import { actualiserAccesRecette } from "../../worker/recette/correctifs/acces-jeton-service.mjs";

const worker = new URL("../../worker/", import.meta.url);
const lire = (f) => readFileSync(new URL(f, worker), "utf8");
const HOTE = "recette.exemple.workers.dev", PROPRIETAIRE = "proprietaire@example.org";
const application = lire("recette/generated/application.js.fragment"), colle = lire("recette/generated/colle.js.fragment");
const importer = async (code) => (await import("data:text/javascript;base64," + Buffer.from(code
  .replaceAll("__HOTE_RECETTE__", HOTE).replaceAll("__PROPRIETAIRE_RECETTE__", PROPRIETAIRE)).toString("base64"))).default;
const monter = (mode) => importer(integrerDroitsStripeApplication(application) + integrerComptePilote(colle, mode)
  + actualiserAccesRecette(lire("recette/recette.js")));

function base() {
  const sqlite = new DatabaseSync(":memory:");
  const schemas = readdirSync(worker).filter((f) => /^schema.*\.sql$/.test(f)).sort();
  for (const f of [...schemas, ...["contacts-techniques", "comptes-qa-v02", "stripe-qa-v02", "stripe-achat-qa", "stripe-droits-qa"].map((n) => `recette/${n}.sql`)]) sqlite.exec(lire(f));
  const requete = (sql, p = []) => ({
    bind: (...q) => requete(sql, q.map((x) => x === undefined ? null : typeof x === "boolean" ? Number(x) : x)),
    first: async (col) => { const r = sqlite.prepare(sql).get(...p) ?? null; return col && r ? r[col] : r; },
    all: async () => ({ success: true, results: sqlite.prepare(sql).all(...p) }),
    run: async () => { const r = sqlite.prepare(sql).run(...p); return { success: true, results: [], meta: { changes: Number(r.changes) } }; },
  });
  const DB = { prepare: requete, batch: async (l) => { const r = []; for (const s of l) r.push(await s.run()); return r; } };
  return { sqlite, DB };
}

async function recette(mode = "recette") {
  const module = await monter(mode), { sqlite, DB } = base();
  const env = { DB, COMPTES_LOCAUX_SECRET: "secret-fictif-de-test-0123456789", LLM_SESSION_SECRET: "session-fictive-de-test-0123456789", QA_STRIPE_DROITS_V1: "1",
    LIA_REAL_AI: { run: () => assert.fail("aucune IA réelle") } };
  const ctx = { waitUntil() {}, access: { aud: "test", getIdentity: async () => ({ email: PROPRIETAIRE }) } };
  const appeler = async (chemin, corps, jeton) => {
    const r = await module.fetch(new Request("https://" + HOTE + chemin, { method: "POST", body: JSON.stringify(corps ?? {}),
      headers: { origin: "https://" + HOTE, "content-type": "application/json", "cf-connecting-ip": "192.0.2.1", ...(jeton && { authorization: "Bearer " + jeton }) } }), env, ctx);
    return { statut: r.status, corps: await r.json() };
  };
  const lia = async (jeton) => { const r = await appeler("/api/lia", { message: "C'est quoi une fraction ?", langue: "fr", notion: "fractions" }, jeton); return r.corps.erreur ? `${r.statut} ${r.corps.erreur}` : r.statut; };
  let n = 0;
  /** Compte jetable fictif, avec au besoin un achat Sandbox déjà confirmé (l'achat lui-même est couvert par recette-stripe-droits). */
  const compte = async (offre) => {
    const suffixe = "fictif" + ++n, ref = `0000000${n}-2222-4333-a444-555555555555`, t = Math.floor(Date.now() / 1000);
    const r = await appeler("/api/compte-local/inscription", { identifiant: "test-qacycle-" + suffixe, motDePasse: "Fictif-Volcan-2026!", courriel: `cycle.${suffixe}@${mode}.kermiclab.online`, jetableQa: true });
    assert.ok(r.corps.jeton, JSON.stringify(r));
    if (offre) {
      const { compte_local_id: id } = sqlite.prepare("SELECT compte_local_id FROM comptes_contacts WHERE courriel LIKE ?").get(`cycle.${suffixe}@%`);
      sqlite.prepare("INSERT INTO stripe_achat_qa (ref,compte_id,etat,stripe_ref) VALUES (?,?,'mensuel',?)").run(ref, id, "sub_Faux" + n);
      sqlite.prepare("INSERT INTO stripe_droits_qa (ref,offre,stripe_ref,facture_ref,debut_a,fin_a) VALUES (?,?,?,?,?,?)").run(ref, offre, "sub_Faux" + n, "in_Faux" + n, t - 60, t + 3600);
    }
    return { jeton: r.corps.jeton, annuler: () => sqlite.prepare("UPDATE stripe_droits_qa SET annulation_programmee=1 WHERE ref=?").run(ref),
      echoir: () => sqlite.prepare("UPDATE stripe_droits_qa SET fin_a=? WHERE ref=?").run(Math.floor(Date.now() / 1000), ref) };
  };
  return { env, appeler, lia, compte };
}

test("Solo avec IA ouvre Lia jusqu'à l'échéance ; Solo sans IA et Gratuit restent refusés", async () => {
  const r = await recette(), avec = await r.compte("solo-ia"), sans = await r.compte("solo-base"), gratuit = await r.compte();
  assert.equal(await r.lia(), "401 non-connecte");
  assert.equal(await r.lia(avec.jeton), 200);
  for (const c of [sans, gratuit]) assert.equal(await r.lia(c.jeton), "403 abonnement-requis");
  avec.annuler(); sans.annuler();
  assert.equal(await r.lia(avec.jeton), 200, "le renouvellement arrêté garde Lia jusqu'à l'échéance");
  assert.equal(await r.lia(sans.jeton), "403 abonnement-requis");
  avec.echoir();
  assert.equal(await r.lia(avec.jeton), "403 abonnement-requis", "refus à la borne exacte");
});

test("sans le drapeau, ou en pré-prod, un achat Sandbox n'ouvre rien et le contrôle normal ne change pas", async () => {
  const r = await recette(), avec = await r.compte("solo-ia"), temoin = (await r.appeler("/recette/session")).corps.jeton;
  assert.equal(await r.lia(temoin), 200, "niveau Solo attribué, sans achat");
  delete r.env.QA_STRIPE_DROITS_V1;
  assert.equal(await r.lia(temoin), 200);
  assert.equal(await r.lia(avec.jeton), "403 abonnement-requis");
  const preprod = await recette("preprod");
  assert.equal(await preprod.lia((await preprod.compte("solo-ia")).jeton), "403 abonnement-requis");
});

test("le drapeau n'atteint que la route de Lia, et une colle inconnue arrête la construction", async () => {
  const vus = [], module = await importer('const K2={"/x":0' + integrerComptePilote(colle, "recette") + `
    const lecturesSessionCompteQA=new WeakSet(),J2={fetch:async(e,env)=>{globalThis.envLiaVus.push([new URL(e.url).pathname,env.QA_STRIPE_DROITS_V1]);return Response.json({})}};
    async function accesRecetteAutorise(){return true} function servePersonas(){return null}`);
  globalThis.envLiaVus = vus;
  try {
    for (const drapeau of ["1", "0", undefined]) for (const chemin of ["/api/lia", "/api/chat"])
      await module.fetch(new Request("https://" + HOTE + chemin, { method: "POST" }), { DB: {}, QA_STRIPE_DROITS_V1: drapeau }, { access: true });
  } finally { delete globalThis.envLiaVus; }
  assert.deepEqual(vus, [["/api/lia", "1"], ["/api/chat", undefined], ["/api/lia", undefined], ["/api/chat", undefined], ["/api/lia", undefined], ["/api/chat", undefined]]);
  assert.throws(() => integrerComptePilote(colle.replace("let l={DB:r.DB,AI:K8,", "let l={AI:K8,DB:r.DB,"), "recette"), /Environnement de Lia non reconnu/);
});
