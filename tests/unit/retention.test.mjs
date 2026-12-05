// Rétention (ADR 0050, lot E3) et outils du professeur (défi de classe, groupes de besoin).
import { test } from "node:test";
import assert from "node:assert/strict";
import * as r from "../../web/retention.js";
import { classementAnonyme, groupesDeBesoin } from "../../web/professeur.js";

test("micro-quiz : révisions dues, puis jalon J+1/J+7/J+30 non fait, puis lacunes ; une notion une fois", () => {
  const notions = { fractions: { derniereValidation: "2026-11-30" }, pythagore: { derniereValidation: "2026-11-01" }, thales: { derniereValidation: "2026-12-01" } };
  const s = r.selectionMicroQuiz({ notions, jour: "2026-12-01", revisions: [{ notion: "angles", exercice: "app-2" }], lacunes: ["partage", "angles"] });
  assert.deepEqual(s.map((x) => [x.notion, x.raison]), [["angles", "revision"], ["pythagore", "jalon-j30"], ["fractions", "jalon-j1"]]);
  assert.equal(s[1].jalon, "2026-11-01+30", "un mois après, le jalon le plus lointain atteint remplace J+1 et J+7");
  const faits = r.marquerFaits({}, s, notions);
  assert.deepEqual(faits.pythagore, ["2026-11-01+1", "2026-11-01+7", "2026-11-01+30"]);
  const ensuite = r.selectionMicroQuiz({ notions, jour: "2026-12-01", faits, lacunes: ["partage"] });
  assert.deepEqual(ensuite.map((x) => [x.notion, x.raison]), [["partage", "lacune"]]);
  assert.deepEqual(r.selectionMicroQuiz({ notions, jour: "hier" }), []);
  assert.deepEqual(r.normaliserFaits({ "<x>": ["a"], ok: ["2026-11-30+1", "faux"] }), { ok: ["2026-11-30+1"] });
});

test("radar par matière et points du polygone ; passeport des badges et notions validées", () => {
  const catalogue = [
    { id: "a", matiere: "mathematiques" }, { id: "b", matiere: "mathematiques" }, { id: "c", matiere: "svt" }, { id: "d", matiere: "francais" }, { id: "j", matiere: "jeux" }
  ];
  const etats = { a: "maitrisee", b: "en-cours", c: "a-revoir", d: "non-commencee" };
  const radar = r.radarMatieres(catalogue, (id) => etats[id]);
  assert.deepEqual(radar.map((m) => [m.matiere, m.maitrisees, m.enCours, m.aRevoir, m.part]), [["mathematiques", 1, 1, 0, 0.5], ["svt", 0, 0, 1, 1]]);
  const pts = r.pointsRadar([...radar, { matiere: "x", part: 0 }]);
  assert.equal(pts.length, 3);
  assert.deepEqual([pts[0].xAxe, pts[0].yAxe], [120, 30], "premier axe vers le haut");
  const p = r.passeport({ badges: [{ id: "x", nom: "Premier pas", obtenu: true }, { id: "y", nom: "Autre", obtenu: false }],
    notions: { a: { validations: 2, derniereValidation: "2026-11-30" }, b: { validations: 0 } }, titre: (id) => id.toUpperCase() });
  assert.deepEqual(p, { badges: [{ id: "x", nom: "Premier pas" }], notions: [{ id: "a", titre: "A", validations: 2, date: "2026-11-30" }] });
});

test("professeur : classement anonymisé de la semaine et groupes de besoin par notion", () => {
  const jour = "2026-12-01";
  const bilan = (xp, aRevoir = []) => ({ dernierJour: jour, jours: [{ jour, xp, min: 10, q: 1 }], notions: Object.fromEntries(aRevoir.map((n) => [n, { etat: "a-revoir" }])) });
  const eleves = [{ id: "e1", pseudo: "Inès", bilan: bilan(40, ["fractions"]) }, { id: "e2", pseudo: "Tom", bilan: bilan(90, ["fractions", "pythagore"]) }, { id: "e3", pseudo: "Léo", bilan: null }];
  const c = classementAnonyme(eleves, jour);
  assert.deepEqual(c.map((l) => [l.rang, l.xp]), [[1, 90], [2, 40]]);
  assert.ok(c.every((l) => !/Inès|Tom/.test(l.alias)), "jamais le pseudo");
  assert.deepEqual(groupesDeBesoin(eleves), [{ notion: "fractions", eleves: ["e1", "e2"] }]);
  assert.deepEqual(groupesDeBesoin(eleves, { minimum: 1 }).map((g) => g.notion), ["fractions", "pythagore"]);
});

test("métiers (branche D) : journée type sans invention, auditeur qualité des fiches", async () => {
  const { journeeMetier, auditerMetiers } = await import("../../web/metiers.js");
  const notions = [{ id: "statistiques", titre: "Statistiques" }, { id: "probabilites", titre: "Probabilités" }];
  const j = journeeMetier({ gestes: ["Requêtage SQL", "Nettoyage données", "Datavisualisation"] }, notions);
  assert.deepEqual(j.map((x) => [x.moment, x.geste, x.notion.id]), [["matin", "Requêtage SQL", "statistiques"], ["midi", "Nettoyage données", "probabilites"], ["apres-midi", "Datavisualisation", "statistiques"]]);
  assert.deepEqual(journeeMetier({ gestes: [] }, notions), []);
  assert.deepEqual(journeeMetier({ gestes: ["x"] }, []), []);
  const audit = auditerMetiers({ metiers: [
    { id: "a", nom: "Puériculteur", contexte: "Un métier de femme, dit-on.", gestes: [], onisep: "MET.1" },
    { id: "b", nom: "Ébéniste", contexte: "Travail du bois massif.", gestes: ["Assembler"] }
  ] });
  assert.deepEqual(audit.erreurs, ["a : terme stéréotypé « metier de femme »"]);
  assert.deepEqual(audit.avertissements, ["b : aucune source ONISEP ni ROME"]);
});

test("co-éducation (branche E) : points de liaison et copilote de classe, sans texte libre", async () => {
  const { pointsDeLiaison } = await import("../../web/famille.js");
  const { copiloteClasse } = await import("../../web/professeur.js");
  const jour = "2026-12-01";
  const bilan = { dernierJour: jour, jours: ["2026-11-29", "2026-11-30", jour].map((j) => ({ jour: j, xp: 10, min: 5, q: 2 })),
    notions: { fractions: { etat: "maitrisee", tentes: 4, reussis: 4 }, aires: { etat: "a-revoir", tentes: 3, reussis: 0 } } };
  assert.deepEqual(pointsDeLiaison(bilan, jour), [{ code: "regularite", n: 3 }, { code: "feliciter", notion: "fractions" }, { code: "expliquer", notion: "aires" }]);
  assert.deepEqual(pointsDeLiaison(null, jour), [{ code: "premier-pas" }]);
  assert.deepEqual(pointsDeLiaison({ dernierJour: "2026-11-01", jours: [], notions: {} }, jour), [{ code: "relancer" }]);
  const eleves = [{ id: "e1", bilan }, { id: "e2", bilan: { ...bilan, notions: { aires: { etat: "a-revoir", tentes: 1, reussis: 0 } } } }, { id: "e3", bilan: null }];
  const c = copiloteClasse(eleves, jour);
  assert.deepEqual(c.constats, [{ code: "actifs", n: 2, total: 3 }, { code: "priorite", notion: "aires", n: 2 }, { code: "relancer", n: 1 }]);
  assert.deepEqual(c.groupes, [{ notion: "aires", eleves: ["e1", "e2"] }]);
  assert.ok(!JSON.stringify(c).match(/pseudo/), "aucun pseudo dans la synthèse");
});

test("éco-sobriété (branche F) : part des réponses sans modèle et énergie estimée par module", async () => {
  const { bilanSobriete, HYPOTHESES } = await import("../../web/sobriete.js");
  const e = bilanSobriete({
    llm: { total: { tokensEntree: 8000, tokensSortie: 2000 }, parModule: [{ module: "lia", tokensEntree: 6000, tokensSortie: 1500 }, { module: "tuteur", tokensEntree: 2000, tokensSortie: 500 }] },
    requetes: { routages: [{ routage: "mots-cles", n: 60 }, { routage: "conversation", n: 15 }, { routage: "lia", n: 20 }, { routage: "modele", n: 5 }] }
  });
  assert.equal(e.partSansModele, 0.75);
  assert.equal(e.wh, 10 * HYPOTHESES.whPar1000Tokens);
  assert.deepEqual(e.parModule.map((m) => [m.module, m.part]), [["lia", 0.75], ["tuteur", 0.25]]);
  assert.deepEqual(bilanSobriete({}).partSansModele, 0);
});

test("hub Lia & 12 univers (lot G) : chaque univers du référentiel mène à un écran réel", async () => {
  const { UNIVERS, universPour, conversationsRecentes } = await import("../../web/univers.js");
  const { readFile } = await import("node:fs/promises");
  const spheres = JSON.parse(await readFile(new URL("../../referentiel/ontologie/spheres.json", import.meta.url), "utf8")).spheres;
  assert.deepEqual(UNIVERS.map((u) => u.id), spheres.map((s) => s.id), "les 12 sphères, dans l'ordre du référentiel");
  const html = await readFile(new URL("../../web/index.html", import.meta.url), "utf8");
  for (const role of [{}, { parent: true }, { professeur: true }]) {
    for (const u of universPour(role, spheres)) {
      assert.ok(html.includes(`data-ecrans="${u.nav}"`), `${u.id} → écran ${u.nav}`);
      if (u.ancre) assert.ok(html.includes(`id="${u.ancre}"`), `${u.id} → #${u.ancre}`);
      assert.match(u.couleur, /^#[0-9a-f]{6}$/i);
    }
  }
  assert.equal(universPour({ professeur: true }, spheres).find((u) => u.id === "espaces").nav, "suivi");
  assert.equal(universPour({ parent: true }, spheres).find((u) => u.id === "espaces").nav, "espace-famille");
  assert.deepEqual(conversationsRecentes([{ id: "a", date: "2026-01-01" }, { id: "b", date: "2026-03-01" }, { id: "c", date: "2026-02-01" }], 2).map((f) => f.id), ["b", "c"]);
});
