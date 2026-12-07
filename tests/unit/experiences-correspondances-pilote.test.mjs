import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { construireCorrespondancesPilote } from "../../scripts/lib/experiences-correspondances-pilote.mjs";
import { creerLecteurPreuvesPublication } from "../../scripts/lib/experiences-publication-preuves.mjs";

const root = new URL("../../", import.meta.url), cwd = fileURLToPath(root);
const dossier = new URL("experiences/objets/pilote/", root);
const objets = await Promise.all((await readdir(dossier)).filter(p => p.endsWith(".json")).map(async p => JSON.parse(await readFile(new URL(p, dossier), "utf8"))));
const index = new Map(objets.map(objet => [objet.id, { objet }]));
const revisionInventaires = execFileSync("git", ["rev-parse", "HEAD"], { cwd, encoding: "utf8" }).trim();
const lecteur = creerLecteurPreuvesPublication(cwd);
const contexte = { lecteur, experiences: index, revisionInventaires };
const projection = await construireCorrespondancesPilote(contexte);
const changerSource = (chemin, changer) => ({ ...lecteur, async lireSourceCourante(path) {
  const source = await lecteur.lireSourceCourante(path);
  return chemin === path ? changer(source) : source;
} });

test("correspondances S6 : les 66 événements et 37 cartes pointent vers des révisions exactes", () => {
  assert.equal(projection.events.length, 66);
  assert.equal(projection.events.filter(e => e.page.id === "trigo-cercle").length, 10);
  assert.equal(projection.storage.length, 37);
  for (const e of projection.events) assert.equal(e.legacyStorageId, undefined);
  for (const c of projection.storage) {
    assert.equal(c.legacyEventId, undefined);
    assert.equal(c.page.id, "echecs");
    assert.ok(c.legacyStorageId.startsWith(c.lessonId + "/"));
  }
  assert.equal(projection.events.find(e => e.page.id === "pythagore" && e.legacyEventId === "defi-4").experience.version, 2);
  assert.equal(projection.storage.find(e => e.legacyStorageId === "valeurs/1").source.anchor, "echecs-exercice-valeurs-2");
  const absents = objets.filter(o => o.type === "exercise" && ![...projection.events, ...projection.storage].some(e => e.experience.id === o.id));
  assert.equal(absents.length, 19);
  assert.ok(absents.every(o => o.id.includes(".cercle-autonome-") || o.id.includes(".echecs-enigme-") || o.id.includes(".systeme-solaire-")));
});

test("correspondances S6 : réordonner les exercices conserve la projection des clés", async () => {
  const modifie = changerSource("catalogue/pythagore/contenu.json", texte => {
    const x = JSON.parse(texte); x.application.exercices.reverse(); x.situation.etapes.reverse(); return JSON.stringify(x);
  });
  assert.deepEqual(await construireCorrespondancesPilote({ ...contexte, lecteur: modifie }), projection);
  const cartes = changerSource("catalogue/echecs/page.html", texte => texte.replace(
    /(<script type="application\/json" id="parcours-echecs">)([\s\S]*?)(<\/script>)/,
    (_, debut, donnees, fin) => {
      const x = JSON.parse(donnees);
      for (const grade of x.grades) for (const lecon of grade.lecons) lecon.exercices.reverse();
      return debut + JSON.stringify(x) + fin;
    }
  ));
  assert.deepEqual(await construireCorrespondancesPilote({ ...contexte, lecteur: cartes }), projection);
});

test("correspondances S6 : unité runtime non rapprochée ou identifiant déplacé refusés", async () => {
  const creer = changer => changerSource("catalogue/fractions/contenu.json", texte => {
    const x = JSON.parse(texte); changer(x.application.exercices); return JSON.stringify(x);
  });
  await assert.rejects(construireCorrespondancesPilote({ ...contexte, lecteur: creer(xs => {
    xs.push({ ...xs[0], experienceId: "nouveau-test" });
  }) }), /unité instrumentée absente/);
  await assert.rejects(construireCorrespondancesPilote({ ...contexte, lecteur: creer(xs => {
    xs[0].legacyEventId = xs[1].legacyEventId;
  }) }), /clé historique différente/);
  await assert.rejects(construireCorrespondancesPilote({ ...contexte, lecteur: creer(xs => {
    delete xs[0].legacyEventId;
  }) }), /identité persistante absente/);
});

test("correspondances S6 : preuve d'inventaire, révision S6 et version servie contrôlées", async () => {
  const id = projection.events[0].experience.id, experiences = new Map(index);
  experiences.set(id, { objet: { ...index.get(id).objet, version: 99 } });
  await assert.rejects(construireCorrespondancesPilote({ ...contexte, experiences }), /canonique.*obsolète/);
  const diverge = { ...lecteur, async lireInventairePilote(path, r) {
    const texte = await lecteur.lireInventairePilote(path, r);
    return r ? texte : texte.replace('"defi-3"', '"defi-99"');
  } };
  await assert.rejects(construireCorrespondancesPilote({ ...contexte, lecteur: diverge }), /inventaire courant différent/);
  const obsolete = changerSource("catalogue/trigo-cercle/page.html", texte => texte.replace('"version": "1.1.1"', '"version": "1.1.0"'));
  await assert.rejects(construireCorrespondancesPilote({ ...contexte, lecteur: obsolete }), /versions fiche\/HTML différentes/);
});

test("correspondances S6 : aucune entrée anonyme supplémentaire dans le tableau de défis actifs", async () => {
  const modifie = changerSource("catalogue/trigo-cercle/page.html", texte => texte.replace("const DEFIS = [", "const DEFIS = [{libelle:'Angle témoin',rad:0},"));
  await assert.rejects(construireCorrespondancesPilote({ ...contexte, lecteur: modifie }), /identité de défi absente/);
});
