import { test } from "node:test";
import assert from "node:assert/strict";
import { politiqueWeb, urlWebAutorisee, domaineValide } from "../../worker/src/web-research-policy.js";

const source = (domaine, statut = "validee") => ({ domaine, statut });
const contexte = () => ({
  plateforme: { actif: true, sources: [source("lumni.fr")], interdits: ["bloque.fr"] },
  profil: { internet: true, agents: { lia: true, prof: true }, sources: [source("perso.fr"), source("attente.fr", "attente")] },
  agents: { lia: { internet: true, sources: [source("bnf.fr")] }, prof: { internet: true, sources: [source("cnrs.fr"), source("bloque.fr")] } },
  agentId: "prof"
});

test("refus par défaut et blocages explicites", () => {
  assert.equal(politiqueWeb().autorise, false);
  for (const modifier of [
    (c) => { c.plateforme.actif = false; },
    (c) => { c.profil.internet = false; },
    (c) => { c.profil.agents.prof = false; },
    (c) => { c.agents.prof.internet = false; },
    (c) => { c.agentId = "inconnu"; },
    (c) => { c.delegation = ["lia"]; c.profil.agents.lia = false; }
  ]) {
    const c = contexte();
    modifier(c);
    assert.equal(politiqueWeb(c).autorise, false);
  }
});

test("union des sources validées et intersection en délégation", () => {
  const c = contexte();
  assert.deepEqual(politiqueWeb(c).domaines, ["cnrs.fr", "lumni.fr", "perso.fr"]);
  c.delegation = ["lia"];
  assert.deepEqual(politiqueWeb(c).domaines, ["lumni.fr", "perso.fr"]);
  c.profil.sources = [];
  assert.deepEqual(politiqueWeb(c).domaines, ["lumni.fr"]);
});

test("URL HTTPS sur hôte exact uniquement", () => {
  const p = politiqueWeb(contexte());
  assert.equal(urlWebAutorisee("https://lumni.fr/page", p), true);
  for (const url of ["http://lumni.fr", "https://lumni.fr.evil.fr", "https://www.lumni.fr", "https://user@lumni.fr", "https://lumni.fr:8443", "https://127.0.0.1", "https://attente.fr"]) {
    assert.equal(urlWebAutorisee(url, p), false, url);
  }
  assert.equal(domaineValide("127.0.0.1"), null);
  assert.equal(domaineValide("service.internal"), null);
});
