// Lia, guide d'expédition (V1) : cartes de repérage et contrat de citation (worker/src/guide.js, ADR 0046).
import { test } from "node:test";
import assert from "node:assert/strict";
import { CATALOGUE } from "../../worker/src/generated/catalogue.js";
import {
  MAX_AMONT, MAX_AVAL, MAX_SOURCES, cartesMaquette, garantirSources, idsDesCartes, idsDesSuggestions, sourceKermiclab, sourcesDePages
} from "../../worker/src/guide.js";

const index = CATALOGUE.index;
const parId = new Map(index.maquettes.map((m) => [m.id, m]));
const ORIGINE = "https://api.kermiclab.test";

test("notion : lieu, avant (prérequis) et après (notions qui la demandent), dans l'index", () => {
  const cartes = cartesMaquette(index, "pythagore");
  assert.equal(cartes[0].type, "lieu");
  assert.equal(cartes[0].titre, parId.get("pythagore").titre);
  const ici = cartes.find((c) => c.type === "tu-es-ici");
  assert.deepEqual(ici.amont.map((l) => l.id), parId.get("pythagore").prerequis.slice(0, MAX_AMONT));
  assert.ok(ici.aval.length > 0 && ici.aval.length <= MAX_AVAL);
  for (const l of ici.aval) assert.ok(parId.get(l.id).prerequis.includes("pythagore"), l.id);
  // Déterminisme : même index, mêmes cartes.
  assert.deepEqual(cartesMaquette(index, "pythagore"), cartes);
});

test("terrain d'entraînement : les jeux d'une notion, et les notions d'un jeu", () => {
  const notion = cartesMaquette(index, "probabilites").find((c) => c.type === "entrainement");
  assert.equal(notion.sens, "jeux");
  for (const l of notion.liens) assert.ok(parId.get(l.id).notionsLiees.includes("probabilites"));
  const jeu = cartesMaquette(index, "2048");
  assert.equal(jeu.some((c) => c.type === "tu-es-ici"), false, "un jeu n'a pas de prérequis à afficher");
  assert.deepEqual(jeu.find((c) => c.type === "entrainement"), { type: "entrainement", sens: "notions", liens: [{ id: "puissances", titre: parId.get("puissances").titre }] });
});

test("une fiche masquée (absente de l'index visible) n'apparaît jamais dans les cartes ni les sources", () => {
  const visible = { maquettes: index.maquettes.filter((m) => m.id !== "puissances") };
  const cartes = cartesMaquette(visible, "pythagore");
  assert.ok(!idsDesCartes(cartes).includes("puissances"));
  assert.ok(!sourcesDePages(visible, ["puissances", "pythagore"], "fr", ORIGINE).some((s) => s.id === "puissances"));
  assert.deepEqual(cartesMaquette(visible, "inconnue"), []);
});

test("sources des pages : dédoublonnées, bornées, adresse et version de la fiche", () => {
  const ids = index.maquettes.map((m) => m.id);
  const sources = sourcesDePages(index, ["pythagore", "pythagore", ...ids], "en", ORIGINE);
  assert.equal(sources.length, MAX_SOURCES);
  assert.equal(new Set(sources.map((s) => s.id)).size, sources.length);
  assert.deepEqual(sources[0], {
    type: "maquette", id: "pythagore", titre: parId.get("pythagore").titre, version: parId.get("pythagore").version, langue: "fr",
    description: `${parId.get("pythagore").titre} — ${parId.get("pythagore").sujet} · v${parId.get("pythagore").version}`,
    url: `${ORIGINE}/maquettes/pythagore?lang=fr`
  });
});

test("questions proposées → pages citées (elles sont toutes routées vers leur page)", () => {
  const q = parId.get("pythagore").questions[0];
  assert.deepEqual(idsDesSuggestions(index, [q, "phrase sans notion zzz"]), ["pythagore"]);
});

test("garantirSources : refus → règles de l'assistant ; erreurs techniques et sources existantes inchangées", () => {
  assert.deepEqual(garantirSources(200, { type: "refus", texte: "x" }, "en").sources, [sourceKermiclab("confidentialite", "en")]);
  assert.equal(sourceKermiclab("confidentialite", "fr").chemin, "confidentialite.html");
  const erreur = { type: "erreur", texte: "x" };
  assert.equal(garantirSources(400, erreur, "fr"), erreur);
  const indisponible = { type: "refus", texte: "x" };
  assert.equal(garantirSources(503, indisponible, "fr"), indisponible);
  const cite = { type: "reponse", sources: [{ id: "a" }] };
  assert.equal(garantirSources(200, cite, "fr"), cite);
});

test("expédition (V2) : déterministe, étapes avant la cible, chaque étape après ses propres prérequis", async () => {
  const { expedition, MAX_ETAPES } = await import("../../worker/src/guide.js");
  for (const m of index.maquettes.filter((x) => !x.sujet.startsWith("jeux/"))) {
    const e = expedition(index, m.id);
    assert.deepEqual(expedition(index, m.id), e, m.id);
    assert.equal(e.etapes.at(-1).id, m.id, m.id);
    assert.ok(e.etapes.length <= MAX_ETAPES + 1, m.id);
    const ordre = e.etapes.map((x) => x.id);
    assert.equal(new Set(ordre).size, ordre.length, `${m.id} : étape en double`);
    // Une étape ne précède jamais l'un de ses prérequis directs présents dans l'expédition.
    ordre.forEach((id, i) => {
      for (const p of parId.get(id).prerequis ?? []) if (ordre.includes(p)) assert.ok(ordre.indexOf(p) < i, `${m.id} : ${p} avant ${id}`);
    });
  }
  assert.equal(expedition(index, "echecs"), null, "pas d'expédition vers un jeu");
  assert.equal(expedition(index, "inconnue"), null);
});

test("repérage (V2) : avant, après, jeu lié, expédition ; notion inconnue → null", async () => {
  const { reperage } = await import("../../worker/src/guide.js");
  const avant = reperage(index, "avant", "pythagore");
  assert.equal(avant.trouve, true);
  assert.deepEqual(avant.cartes[0].aval, []);
  assert.deepEqual(avant.ids.slice(0, 1), ["pythagore"]);
  assert.equal(reperage(index, "apres", "pythagore").cartes[0].amont.length, 0);
  assert.equal(reperage(index, "jeu-lie", "probabilites").cartes[0].sens, "jeux");
  assert.equal(reperage(index, "expedition", "pythagore").cartes[0].type, "expedition");
  const sansPrerequis = index.maquettes.find((m) => !m.sujet.startsWith("jeux/") && !(m.prerequis ?? []).length);
  if (sansPrerequis) assert.equal(reperage(index, "avant", sansPrerequis.id).trouve, false);
  assert.equal(reperage(index, "avant", "inconnue"), null);
});

test("données de Lia (V3) : destinations bornées, statut proposition, repères avec leur source DEPP", async () => {
  const { destinationsParNotion, reperesAvecSources, slugSource, MAX_METIERS } = await import("../../scripts/lib/guide-donnees.mjs");
  const donnees = {
    disciplines: [{ id: "geo", nom: "Géométrie", notions: ["notion.m.pythagore"], correspondance: "v5" }, { id: "x", nom: "X", notions: ["notion.m.pythagore"], correspondance: "proposition" }],
    metiers: [
      { id: "b", nom: "Bêta", disciplines: ["x"], correspondance: "v5" },
      { id: "a", nom: "Alpha", disciplines: ["geo"], correspondance: "v5", gestes: ["Mesurer"], perspectives: { palier: "faible" } },
      { id: "c", nom: "Gamma", disciplines: ["geo"], correspondance: "v5", perspectives: { palier: "fort" } },
      { id: "d", nom: "Delta", disciplines: ["geo", "x"], correspondance: "proposition" }
    ]
  };
  const r = destinationsParNotion(donnees, { notions: { pythagore: "notion.m.pythagore" } });
  assert.deepEqual(r.pythagore.map((m) => m.id), ["c", "a", "b"].slice(0, MAX_METIERS));
  assert.deepEqual(r.pythagore[1], { id: "a", nom: "Alpha", discipline: "Géométrie", geste: "Mesurer", proposition: false });
  assert.equal(r.pythagore[2].proposition, true);
  assert.equal(slugSource("France Travail-Enquête Besoins en main-d'œuvre"), "france-travail-enquete-besoins-en-main-d-oeuvre");
  const reperes = reperesAvecSources({ statut: "proposition", licence: "LO", reperes: { n: { taux: 40, niveau: "CM2", competence: "c", annee: "2025" }, sansJeu: { taux: 1, niveau: "6e" } } },
    { extrait_le: "2026-11-27", jeux: [{ id: "fr-en-evaluations_nationales_cm2_region", url: "https://data.education.gouv.fr/x/" }] });
  assert.deepEqual(Object.keys(reperes), ["n"]);
  assert.equal(reperes.n.source.url, "https://data.education.gouv.fr/x/");
  assert.equal(reperes.n.proposition, true);
});

test("« À quoi ça sert ? » (V3) : carte de destination issue des données générées", async () => {
  const { carteDestination, reperage } = await import("../../worker/src/guide.js");
  const donnees = { destinations: { pythagore: [{ id: "m", nom: "M", proposition: false }] } };
  assert.deepEqual(carteDestination(index, "pythagore", donnees), { type: "destination", notion: { id: "pythagore", titre: parId.get("pythagore").titre }, metiers: donnees.destinations.pythagore });
  assert.equal(carteDestination(index, "fractions", donnees), null);
  const r = reperage(index, "a-quoi-ca-sert", "pythagore");
  assert.ok(r.donnees.length > 0, "sources du référentiel des métiers");
});

test("relecture (lot F1) : date si la version relue est publiée, « à revoir » sinon, rien sans relecture", async () => {
  const { etatRelecture, sourceMaquette, cartesMaquette: cartes } = await import("../../worker/src/guide.js");
  const m = { id: "x", titre: "X", sujet: "m/x", version: "1.2.0", langues: ["fr"] };
  assert.deepEqual(etatRelecture({ ...m, relecture: { date: "2026-11-30", version: "1.2.0", grille: "v1" } }), { relue: "2026-11-30" });
  assert.deepEqual(etatRelecture({ ...m, relecture: { date: "2026-11-01", version: "1.1.0", grille: "v1" } }), { aRevoir: true });
  assert.deepEqual(etatRelecture(m), {});
  const relue = { ...m, relecture: { date: "2026-11-30", version: "1.2.0", grille: "v1" } };
  assert.equal(sourceMaquette(relue, "fr", ORIGINE).relue, "2026-11-30");
  assert.equal(cartes({ maquettes: [relue] }, "x")[0].relue, "2026-11-30");
});
