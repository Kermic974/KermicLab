import assert from "node:assert/strict";
import { test } from "node:test";
import { verifierEnchainementLivraison } from "../../scripts/lib/paliers-livraison.mjs";

const sha = "a".repeat(40);
const deploiement = "deploiement-fixture";
const etat = palier => Object.freeze({ sha, deploiement, palier });
const preuve = palier => Object.freeze({ ...etat(palier), environnement: "production", verdict: "PASS", reference: `rapport-fixture:${palier}` });

test("l'enchaînement exige quatre montées successives sur le même déploiement et SHA", () => {
  for (const [avant, apres] of [[null, "S7"], ["S7", "S8"], ["S8", "S9"], ["S9", "S10"]]) {
    const demande = etat(apres);
    const preuvePrecedente = avant ? preuve(avant) : null;
    assert.deepEqual(verifierEnchainementLivraison({ etat: etat(avant), demande, preuvePrecedente }), { ...demande, effet: "montee" });
    assert.deepEqual(verifierEnchainementLivraison({ etat: etat(apres), demande, preuvePrecedente }), { ...demande, effet: "aucun" });
  }
  assert.equal(verifierEnchainementLivraison({ etat: etat("S10"), demande: etat("S10") }).effet, "aucun");
});

test("aucun saut, retour ou changement de SHA/déploiement ne devient une montée ou un rejeu", () => {
  assert.throws(() => verifierEnchainementLivraison({ etat: etat(null), demande: etat("S8"), preuvePrecedente: preuve("S7") }), /Saut/);
  assert.throws(() => verifierEnchainementLivraison({ etat: etat("S7"), demande: etat("S10"), preuvePrecedente: preuve("S9") }), /Saut/);
  assert.throws(() => verifierEnchainementLivraison({ etat: etat("S10"), demande: etat("S9"), preuvePrecedente: preuve("S8") }), /antérieur/);
  for (const autre of [{ sha: "b".repeat(40) }, { deploiement: "autre-deploiement" }]) {
    assert.throws(() => verifierEnchainementLivraison({ etat: etat("S7"), demande: { ...etat("S7"), ...autre } }), /exacts/);
    assert.throws(() => verifierEnchainementLivraison({ etat: etat("S7"), demande: { ...etat("S8"), ...autre }, preuvePrecedente: preuve("S7") }), /exacts/);
  }
});

test("une montée exige une preuve fermée, référencée et concluante du palier précédent", () => {
  const demande = etat("S9"), avant = etat("S8");
  for (const preuvePrecedente of [undefined, {}, { ...preuve("S8"), reference: "" }, { ...preuve("S8"), approbation: true }]) {
    assert.throws(() => verifierEnchainementLivraison({ etat: avant, demande, preuvePrecedente }), /preuve de production référencée/);
  }
  for (const conflit of [
    { palier: "S7" }, { palier: "S9" }, { environnement: "preproduction" }, { verdict: "WARNING" }, { verdict: "ERROR" },
    { sha: "b".repeat(40) }, { deploiement: "deploiement-perime" }
  ]) {
    assert.throws(() => verifierEnchainementLivraison({ etat: avant, demande, preuvePrecedente: { ...preuve("S8"), ...conflit } }), /ne qualifie pas/);
  }
  assert.throws(() => verifierEnchainementLivraison({ etat: etat(null), demande: etat("S7"), preuvePrecedente: preuve("S7") }), /pas de palier précédent/);
});

test("un état ou une demande partiels et des identités non exactes sont refusés", () => {
  for (const entree of [undefined, [], { ...etat("S7"), activationForcee: true }, { ...etat("S0") },
    { ...etat("S7"), sha: "main" }, { ...etat("S7"), sha: sha.slice(0, 7) }, { ...etat("S7"), sha: sha + "\n" },
    { ...etat("S7"), deploiement: "" }, { ...etat("S7"), deploiement: "fixture\n" }]) {
    assert.throws(() => verifierEnchainementLivraison({ etat: entree, demande: etat("S7") }), /État observé/);
    assert.throws(() => verifierEnchainementLivraison({ etat: etat(null), demande: entree }), /Demande/);
  }
  assert.throws(() => verifierEnchainementLivraison({ etat: etat(null), demande: etat(null) }), /Demande/);
});
