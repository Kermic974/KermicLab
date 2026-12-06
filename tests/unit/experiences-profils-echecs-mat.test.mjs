import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { creerLecteurSources } from "../../scripts/lib/experiences-sources.mjs";
import { indexerHTML } from "../../scripts/lib/experiences-adaptateurs.mjs";
import { validerProfilEchecsMatV1 } from "../../scripts/lib/experiences-profils-echecs-mat-v1.mjs";

const root = new URL("../../", import.meta.url), path = "catalogue/echecs/page.html";
const html = await readFile(new URL(path, root), "utf8");
const enigmes = JSON.parse(html.match(/<script type="application\/json" id="enigmes-echecs">([\s\S]*?)<\/script>/)[1]);
const lecteur = creerLecteurSources(fileURLToPath(root)), contexte = { id: "chess-runtime", version: 2 };
const ref = anchor => ({ path, format: "html", anchor });
const task = e => ({ format: "action", prepared: { id: "chess-mate-puzzle", version: 1, sourceClosure: { ...contexte } },
  parameters: ref(e.experienceId), prompt: ref("tpl-mise-en-situation"), expected: ref("echecs-controle-mise-en-situation:rendu"),
  actions: ref("script:interface-echecs:function:creerSaisie"), hints: [ref(e.experienceId + ":indice")], feedback: [ref(e.experienceId + ":explication")] });

test("profil mat : quatre énigmes réelles avec consigne DOM complète, sans décision apprenant", async () => {
  assert.equal(enigmes.length, 4);
  for (const e of enigmes) {
    const preuve = await lecteur.profil(task(e));
    assert.equal(preuve.id, "chess-mate-puzzle"); assert.equal(preuve.adoptionStatus, "proposed");
    assert.equal("correct" in preuve, false); assert.equal("score" in preuve, false);
  }
  const consigne = await lecteur.source(ref("tpl-mise-en-situation"), contexte);
  assert.ok(JSON.stringify(consigne).includes("Mat en un coup"));
});

test("profil mat : pas de substitution par une séquence, un autre contrôleur ou une réponse inventée", async () => {
  for (const modifier of [t => { t.parameters = ref("echecs-exercice-valeurs-2"); }, t => { t.expected = ref("echecs-controle-application:rendu"); },
    t => { t.prompt = ref("tpl-application"); }, t => { t.prepared.version = 2; }, t => { t.correctMove = "a1a8"; },
    t => { t.feedback = [ref(enigmes[1].experienceId + ":explication")]; }, t => { t.actions = t.expected; }]) {
    const t = task(enigmes[0]); modifier(t); await assert.rejects(lecteur.profil(t));
  }
});

test("profil mat : consigne vide et trait incohérent avec la consigne des Blancs refusés", async () => {
  for (const blanc of [true, false]) {
    const modifie = { ...lecteur, source: async (r, c) => {
      const valeur = await lecteur.source(r, c);
      if (blanc && r.anchor === "tpl-mise-en-situation") return { ...valeur, children: [{ tag: "p", children: ["  "] }] };
      if (!blanc && r.anchor === enigmes[0].experienceId) return { ...valeur, fen: valeur.fen.replace(" w ", " b ") };
      return valeur;
    } };
    await assert.rejects(validerProfilEchecsMatV1(task(enigmes[0]), modifie));
  }
});

test("lecteur HTML : le contenu inerte des templates est décrit sans exécuter ses scripts", () => {
  const i = indexerHTML('<template id="consigne"><p>Mat <strong>en un coup</strong></p><script>throw Error("ne pas exécuter")</script></template>');
  const source = i.get("consigne");
  assert.ok(source.children.some(n => n.tag === "p"));
  assert.match(source.children.find(n => n.tag === "script").preparedSourceSha256, /^[a-f0-9]{64}$/);
  assert.notDeepEqual(source, indexerHTML('<template id="consigne"><p>Autre consigne</p></template>').get("consigne"));
});

test("qualification distincte : le moteur réel trouve un mat légal en un coup pour chacune des quatre FEN", () => {
  const code = html.match(/<script id="moteur-echecs"[^>]*>([\s\S]*?)<\/script>/)[1];
  const M = vm.runInNewContext(code + "\nMoteurEchecs", { Math, Object, Array, Set, Map, Number, String, Error, Infinity, Date, JSON });
  for (const e of enigmes) {
    const p = M.depuisFEN(e.fen);
    assert.ok(M.coupsLegaux(p).some(c => M.statut(M.jouer(p, c)).etat === "mat"), e.titre);
  }
});
