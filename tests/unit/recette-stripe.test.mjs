import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { MANIFESTE, MARQUEUR_ABONNEMENT, MARQUEUR_COMPTE, SERVICE, catalogueAttendu, empreinteCompte, masquer, rendre, verifierCompteRecette } from "../../worker/recette/stripe/stripe.mjs";
import { comparerCatalogue, preparer } from "../../worker/recette/stripe/catalogue.mjs";
import { CIBLES, metadonnees } from "../../worker/recette/deployer.mjs";

// Service Stripe de la recette (worker/recette/README.md) : sandbox dédiée, distincte de celle de la préproduction.
const compteA = "acct_" + "Preprod".repeat(2), compteB = "acct_" + "Recette".repeat(2), abonnement = "sub_" + "Demo".repeat(5);
const source = `const accountId="${compteA}";\nconst familySub="${abonnement}";\nconst klOrderAccount="${compteA}";\nconst expected=new Map([["parent",[266,799,7990]]].flatMap(([o,a])=>a));`;

test("l'import masque le compte et l'abonnement de la préproduction, la construction les rend pour la recette", () => {
  const { masque, compte, abonnement: sub } = masquer(source);
  assert.equal(compte, compteA);
  assert.equal(sub, abonnement);
  assert.ok(!masque.includes(compteA) && !masque.includes(abonnement));
  assert.equal(masque.split(MARQUEUR_COMPTE).length - 1, 2);
  assert.ok(masque.includes(MARQUEUR_ABONNEMENT));
  assert.equal(rendre(masque, { compte: compteA, abonnement, manifeste: {} }), source, "reconstruction à l'identique");
  const recette = rendre(masque, { compte: compteB, manifeste: { empreinteComptePreproduction: empreinteCompte(compteA) } });
  assert.ok(recette.includes(`accountId="${compteB}"`) && recette.includes('familySub=""'));
  assert.throws(() => masquer(masque), /déjà masqué/);
  assert.throws(() => masquer(source.replace(compteA + '";\nconst familySub', compteB + '";\nconst familySub')), /un seul compte/);
  assert.throws(() => masquer(source + "\nconst k=\"rk_test_" + "x".repeat(20) + "\";"), /clé Stripe/);
});

test("la sandbox de la préproduction est refusée : la recette a sa propre sandbox", () => {
  const manifeste = { empreinteComptePreproduction: empreinteCompte(compteA) };
  assert.throws(() => verifierCompteRecette(compteA, manifeste), /propre sandbox/);
  assert.equal(verifierCompteRecette(compteB, manifeste), compteB);
  assert.throws(() => verifierCompteRecette("acct-invalide", manifeste), /acct_/);
  const { masque } = masquer(source);
  assert.throws(() => rendre(masque, { compte: compteA, manifeste }), /propre sandbox/);
  assert.throws(() => rendre(masque, { compte: compteB, abonnement: "sub-invalide", manifeste }), /sub_/);
});

test("le service versionné est masqué, intègre et attend 18 prix récurrents", () => {
  const service = readFileSync(SERVICE, "utf8");
  const manifeste = JSON.parse(readFileSync(MANIFESTE, "utf8"));
  assert.equal(createHash("sha256").update(service).digest("hex"), manifeste.empreinteMasquee);
  assert.match(manifeste.empreinteComptePreproduction, /^[0-9a-f]{64}$/);
  assert.ok(service.includes(MARQUEUR_COMPTE));
  const prix = catalogueAttendu(service);
  assert.equal(prix.length, 18);
  assert.equal(new Set(prix.map((p) => p.cle)).size, 18);
  for (const p of prix) {
    assert.match(p.cle, /^kermiclab-[a-z-]+-(week|month|year)$/);
    assert.ok(Number.isInteger(p.montant) && p.montant > 0, p.cle);
  }
});

test("la préparation de la sandbox crée seulement ce qui manque, et rien sans --appliquer", async () => {
  const attendus = [{ offre: "parent", cle: "kermiclab-parent-month", montant: 799, intervalle: "month" }, { offre: "parent", cle: "kermiclab-parent-year", montant: 7990, intervalle: "year" }];
  const existant = { lookup_key: "kermiclab-parent-month", currency: "eur", active: true, type: "recurring", unit_amount: 799, recurring: { interval: "month", interval_count: 1 }, livemode: false, id: "price_1" };
  assert.deepEqual(comparerCatalogue(attendus, [existant]).manquants.map((a) => a.cle), ["kermiclab-parent-year"]);
  assert.deepEqual(comparerCatalogue(attendus, [{ ...existant, unit_amount: 800 }]).ecarts.map((a) => a.cle), ["kermiclab-parent-month"]);
  const appels = [];
  const appel = async (methode, chemin, champs) => {
    appels.push(`${methode} ${chemin.split("?")[0]}`);
    if (chemin === "/v1/account") return { id: compteB };
    if (chemin.startsWith("/v1/prices?lookup_keys")) return { data: [existant] };
    if (chemin.startsWith("/v1/prices")) return methode === "GET" ? { data: [existant] } : { id: "price_2", ...champs };
    if (chemin.startsWith("/v1/products")) return methode === "GET" ? { data: [] } : { id: "prod_1" };
    if (chemin.startsWith("/v1/customers")) return methode === "GET" ? { data: [] } : { id: "cus_1" };
    if (chemin.startsWith("/v1/subscriptions")) return methode === "GET" ? { data: [] } : { id: "sub_1", status: "trialing" };
    throw new Error("appel inattendu " + chemin);
  };
  const releve = await preparer({ appel, attendus, journal: () => {} });
  assert.deepEqual([releve.conformes, releve.manquants, releve.crees], [1, 1, 0]);
  assert.ok(appels.every((a) => a.startsWith("GET")), "relevé seul : aucune écriture");
  appels.length = 0;
  const fait = await preparer({ appel, attendus, appliquer: true, famille: true, journal: () => {} });
  assert.deepEqual([fait.crees, fait.manquants], [1, 0]);
  assert.deepEqual(fait.abonnement, { id: "sub_1", statut: "trialing" });
  assert.deepEqual(appels.filter((a) => a.startsWith("POST")), ["POST /v1/products", "POST /v1/prices", "POST /v1/customers", "POST /v1/subscriptions"]);
  await assert.rejects(preparer({ appel: async (m, c) => (c === "/v1/account" ? { id: compteA } : appel(m, c)), attendus, journal: () => {}, manifeste: { empreinteComptePreproduction: empreinteCompte(compteA) } }), /propre sandbox/);
});

test("le déploiement relie la recette au seul service Stripe de la recette et conserve les secrets", () => {
  const d1 = "0123abcd-0000-4000-8000-0123456789ab";
  const recette = metadonnees("recette", { d1, message: "essai" });
  assert.deepEqual(recette.bindings.map((b) => b.name), ["DB", "LIA_REAL_AI", "STRIPE_RECETTE"]);
  assert.equal(recette.bindings.find((b) => b.name === "STRIPE_RECETTE").service, CIBLES.stripe.script);
  assert.equal(CIBLES.stripe.script, "kermiclab-stripe-recette-claude");
  assert.deepEqual(recette.keep_bindings, ["secret_text"]);
  const stripe = metadonnees("stripe");
  assert.deepEqual(stripe.bindings, []);
  assert.deepEqual(stripe.keep_bindings, ["secret_text"]);
  assert.equal(stripe.main_module, "worker.mjs");
  assert.throws(() => metadonnees("recette", { d1: "" }), /D1/);
  assert.throws(() => metadonnees("preproduction"), /inconnue/);
});
