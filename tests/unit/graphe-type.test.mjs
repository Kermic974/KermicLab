// Graphe typé (ADR 0050, cible « KermicLab v4 », lot D1) : web/graphe-type.js et construction depuis le dépôt.
import { test } from "node:test";
import assert from "node:assert/strict";
import { construireGrapheType, creerConstructeur, pairesDeSpheres, ressourcesSansAlignement, statistiques, verifierGraphe } from "../../web/graphe-type.js";
import { controlerGraphe } from "../../scripts/check-graphe.mjs";
import { chargerOntologie } from "../../scripts/lib/graphe-type.mjs";

const racine = new URL("../../", import.meta.url);
const { ontologie, spheres } = await chargerOntologie(racine);

const maquettes = [
  { id: "fractions", titre: "Les fractions", sujet: "mathematiques/fractions", version: "1.1.0", niveau: "college", classes: ["6e"], prerequis: ["partage"] },
  { id: "partage", titre: "Partager", sujet: "mathematiques/partage", version: "1.0.0", niveau: "primaire", prerequis: [] },
  { id: "jeu-parts", titre: "Jeu des parts", sujet: "jeux/jeu-parts", version: "1.0.0", notionsLiees: ["fractions", "inconnue"] }
];

test("construction : pages, exercices, prérequis, jeux et labs reliés avec provenance et version", () => {
  const g = construireGrapheType({ maquettes, exercices: { fractions: ["app-1"] }, labs: [{ id: "lab-parts", notions: ["fractions"] }], spheres });
  assert.deepEqual(verifierGraphe(g, ontologie), []);
  const a = (rel, s, c) => g.aretes.find((x) => x.relationType === rel && x.source === s && x.target === c);
  assert.equal(a("PREREQUISITE", "notion:partage", "notion:fractions").provenance, "catalogue/fractions");
  assert.equal(a("TEACHES", "page:fractions", "notion:fractions").version, "1.1.0");
  assert.ok(a("ASSESSES", "exercice:fractions/app-1", "notion:fractions"));
  assert.ok(a("PRACTICES", "jeu:jeu-parts", "notion:fractions"));
  assert.ok(!g.aretes.some((x) => x.target === "notion:inconnue"), "une notion inconnue n'est jamais inventée");
  assert.ok(a("PRACTICES", "lab:lab-parts", "notion:fractions"));
  assert.equal(statistiques(g).parImplementation.existant, g.aretes.length);
});

test("vérification : domaine, portée, provenance, bornes et cycles de prérequis refusés", () => {
  const g = creerConstructeur();
  const n1 = g.noeud("notion", "a");
  const n2 = g.noeud("notion", "b");
  const jeu = g.noeud("jeu", "j");
  g.arete("PREREQUISITE", n1, n2, { provenance: "test" });
  g.arete("PREREQUISITE", n2, n1, { provenance: "test" });
  g.arete("TEACHES", jeu, n1, { provenance: "test" });
  g.arete("PRACTICES", jeu, n1, { provenance: "", poids: 2 });
  g.arete("INVENTEE", n1, n2, { provenance: "test" });
  const erreurs = verifierGraphe(g.resultat(), ontologie);
  assert.ok(erreurs.some((e) => /cycle notion:a → notion:b → notion:a|cycle notion:b → notion:a → notion:b/.test(e)), erreurs.join("\n"));
  assert.ok(erreurs.some((e) => /jeu hors du domaine de TEACHES/.test(e)));
  assert.ok(erreurs.some((e) => /provenance absente/.test(e)));
  assert.ok(erreurs.some((e) => /poids hors de \[0, 1\]/.test(e)));
  assert.ok(erreurs.some((e) => /relation inconnue/.test(e)));
});

test("implémentation séparée du sens : une liaison suggérée ne remplace jamais une liaison existante", () => {
  const agents = [
    { id: "lia", nom: "Lia", sphere: "accueil", version: "1.0.0", liaisons: [{ cible: "metiers", type: "HANDOFF_TO", statut: "actif" }, { cible: "dys", type: "HANDOFF_TO", statut: "suggere" }] },
    { id: "metiers", nom: "Mehdi", sphere: "metiers", version: "1.0.0", liaisons: [] },
    { id: "dys", nom: "Conseiller DYS", sphere: "professeurs", version: "1.0.0", liaisons: [] }
  ];
  const g = construireGrapheType({ maquettes, agents, spheres });
  assert.deepEqual(verifierGraphe(g, ontologie), []);
  const handoff = g.aretes.filter((a) => a.relationType === "HANDOFF_TO");
  assert.deepEqual(handoff.map((a) => [a.target, a.implementation, a.statut]), [["agent:metiers", "existant", "publie"], ["agent:dys", "suggere", "brouillon"]]);
  assert.ok(pairesDeSpheres(g).has("accueil|metiers"));
});

test("graphe du dépôt : valide et cohérent avec les données réelles (artefacts du build)", async () => {
  const { erreurs, stats } = await controlerGraphe(racine);
  assert.deepEqual(erreurs, []);
  assert.ok(stats.parType.notion > 400, "les notions réelles, pas les chiffres du document");
  assert.ok(stats.parRelation.PREREQUISITE > 100);
  assert.ok(stats.parType.metier > 1000);
});

test("alignements (lot E1) : ressources sans alignement repérées, compétences transversales et remédiation par les prérequis", () => {
  const sans = construireGrapheType({ maquettes: [...maquettes, { id: "echecs", titre: "Échecs", sujet: "jeux/echecs", version: "1.0.0" }], spheres });
  assert.deepEqual(ressourcesSansAlignement(sans), ["jeu:echecs"]);
  const avec = construireGrapheType({ maquettes: [...maquettes, { id: "echecs", titre: "Échecs", sujet: "jeux/echecs", version: "1.0.0" }], spheres,
    competences: [{ id: "raisonnement-logique", titre: "Logique", ressources: ["jeu:echecs"] }] });
  assert.deepEqual(ressourcesSansAlignement(avec), []);
  assert.deepEqual(verifierGraphe(avec, ontologie), []);
  assert.ok(avec.aretes.some((a) => a.relationType === "REMEDIATES" && a.source === "page:partage" && a.target === "notion:fractions"));
});
