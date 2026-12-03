import test from "node:test";
import assert from "node:assert/strict";
import { enrichirDepuisExtraitsFictifs } from "../../scripts/lib/web-extraits-recette.mjs";

import { politiqueWeb } from "../../worker/src/web-research-policy.js";

const hote = "sources-recette.example.org";
const date = "2026-12-03T00:00:00.000Z";
const maintenant = Date.parse(date);
const extrait = {
  id: "idee-1", url: `https://${hote}/fractions`, titre: "Atelier des parts",
  editeur: "Éditeur fictif", consulteeLe: date, expireLe: "2026-12-04T00:00:00.000Z",
  droit: "fixture-interne", notion: "fractions", langue: "fr", niveau: "6e",
  texte: "Partager une tarte en quatre parts égales permet de représenter les quarts.",
};

function scenario(agentId = "lia", delegation = []) {
  const contexte = { notion: "fractions", langue: "fr", niveau: "6e", agentId, delegation };
  const etat = {
    plateforme: { actif: true, sources: [{ domaine: hote, statut: "validee" }] },
    profil: { internet: true, agents: { lia: true, maths: true } },
    agents: { lia: { internet: true }, maths: { internet: true } },
  };
  let lectures = 0;
  let appels = 0;
  const entree = {
    contexte, corpus: [{ ...extrait }], catalogue: "Réponse catalogue",
    horloge: () => maintenant,
    relirePolitique: async (portee) => {
      assert.deepEqual(portee, { agentId, delegation });
      lectures++;
      return politiqueWeb({ ...etat, ...portee });
    },
    synthetiser: async (donnees) => {
      appels++;
      assert.deepEqual(donnees, [{ id: extrait.id, texte: extrait.texte }]);
      assert.ok(Object.isFrozen(donnees) && Object.isFrozen(donnees[0]));
      return { reponse: "Une part vaut un quart.", citations: [extrait.id] };
    },
  };
  return { entree, etat, compteurs: () => [lectures, appels] };
}
const repli = { reponse: "Réponse catalogue", citations: [] };

for (const [parcours, agent, delegation] of [
  ["Lia seule", "lia", []], ["Lia délègue", "maths", ["lia"]], ["professeur direct", "maths", []],
]) {
  test(`${parcours} : cite la provenance du corpus après deux contrôles`, async () => {
    const { entree, compteurs } = scenario(agent, delegation);
    assert.deepEqual(await enrichirDepuisExtraitsFictifs(entree), {
      reponse: "Une part vaut un quart.",
      citations: [{
        id: extrait.id, url: extrait.url, titre: extrait.titre,
        editeur: extrait.editeur, consulteeLe: extrait.consulteeLe,
      }],
    });
    assert.deepEqual(compteurs(), [2, 1]);
  });
}

for (const [nom, correction] of Object.entries({
  "attribution absente": { editeur: undefined },
  "droit absent": { droit: undefined },
  "extrait expiré": { expireLe: date },
  "date impossible": { expireLe: "2026-12-32T00:00:00.000Z" },
  "hors notion": { notion: "pythagore" },
  "autre niveau": { niveau: "3e" },
  "autre langue": { langue: "en" },
  "hors domaine fictif": { url: "https://example.net/fractions" },
  "balises actives": { texte: "<b>Texte</b>" },
  "texte trop long": { texte: "a".repeat(601) },
})) {
  test(`${nom} : repli sans synthèse`, async () => {
    const { entree, compteurs } = scenario();
    entree.corpus = [{ ...extrait, ...correction }];
    assert.deepEqual(await enrichirDepuisExtraitsFictifs(entree), repli);
    assert.deepEqual(compteurs(), [1, 0]);
  });
}

test("un corpus trop grand ou un identifiant ambigu n'est pas présenté à la synthèse", async () => {
  for (const taille of [2, 33]) {
    const { entree, compteurs } = scenario();
    entree.corpus = Array.from({ length: taille }, () => ({ ...extrait }));
    assert.deepEqual(await enrichirDepuisExtraitsFictifs(entree), repli);
    assert.equal(compteurs()[1], 0);
  }
});

test("au plus deux extraits sélectionnés, une citation hors sélection n'est pas restituée", async () => {
  const { entree } = scenario();
  entree.corpus = [extrait, ...[2, 3].map((i) => ({ ...extrait, id: `idee-${i}` }))];
  let ids;
  entree.synthetiser = async (donnees) => {
    ids = donnees.map(({ id }) => id);
    return { reponse: "Texte non attribuable.", citations: ["idee-3"] };
  };
  assert.deepEqual(await enrichirDepuisExtraitsFictifs(entree), repli);
  assert.deepEqual(ids, ["idee-1", "idee-2"]);
});

for (const citations of [[], ["inconnue"], ["idee-1", "idee-1"]]) {
  test(`repli pour citations invalides : ${JSON.stringify(citations)}`, async () => {
    const { entree } = scenario();
    entree.synthetiser = async () => ({ reponse: "Texte non attribuable.", citations });
    assert.deepEqual(await enrichirDepuisExtraitsFictifs(entree), repli);
  });
}

test("les métadonnées fournies par la synthèse ne remplacent pas la provenance", async () => {
  const { entree } = scenario();
  entree.synthetiser = async () => ({
    reponse: "Une part vaut un quart.", citations: ["idee-1"],
    titre: "Autre titre", url: "https://example.net/", droits: true,
  });
  const resultat = await enrichirDepuisExtraitsFictifs(entree);
  assert.equal(resultat.citations[0].url, extrait.url);
  assert.equal(resultat.citations[0].titre, extrait.titre);
  assert.deepEqual(Object.keys(resultat).sort(), ["citations", "reponse"]);
});

test("une délégation refusée ne lance pas de synthèse, le professeur direct reste indépendant", async () => {
  for (const delegation of [[], ["lia"]]) {
    const { entree, etat, compteurs } = scenario("maths", delegation);
    etat.profil.agents.lia = false;
    const resultat = await enrichirDepuisExtraitsFictifs(entree);
    assert.equal(resultat.citations.length, delegation.length ? 0 : 1);
    assert.equal(compteurs()[1], delegation.length ? 0 : 1);
  }
});

for (const cas of ["consentement", "délégation", "domaine", "expiration", "échec de relecture"]) {
  test(`changement en cours de synthèse : ${cas}, aucun enrichissement ne sort`, async () => {
    const { entree, etat, compteurs } = scenario("maths", ["lia"]);
    const produire = entree.synthetiser;
    const relire = entree.relirePolitique;
    entree.relirePolitique = async (portee) => {
      const valeurs = await relire(portee);
      if (cas === "échec de relecture" && compteurs()[0] === 2) throw new Error("Indisponible");
      return valeurs;
    };
    entree.synthetiser = async (donnees) => {
      if (cas === "consentement") etat.profil.internet = false;
      if (cas === "délégation") etat.profil.agents.lia = false;
      if (cas === "domaine") etat.plateforme.sources = [];
      if (cas === "expiration") entree.corpus.length = 0; // Le passage sélectionné ne change pas.
      return produire(donnees);
    };
    if (cas === "expiration") entree.horloge = () => compteurs()[0] === 2 ? Date.parse(extrait.expireLe) : maintenant;
    assert.deepEqual(await enrichirDepuisExtraitsFictifs(entree), repli);
    assert.deepEqual(compteurs(), [2, 1]);
  });
}

test("une synthèse indisponible laisse le catalogue intact", async () => {
  const { entree } = scenario();
  entree.synthetiser = async () => { throw new Error("Indisponible"); };
  assert.deepEqual(await enrichirDepuisExtraitsFictifs(entree), repli);
});
