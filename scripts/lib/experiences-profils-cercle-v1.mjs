import { isDeepStrictEqual } from "node:util";

const lecons = new Set(["unite", "cosinus", "sinus", "identite-pythagore", "quadrants", "symetries", "tangente", "radians"].map(n => "cercle-lecon-" + n));
const moduleRef = (path, anchor) => ({ path, anchor, format: "module-data" });
const entree = moduleRef("src/ui/input.js", "export:bind");
const generateur = nom => moduleRef("src/pedagogy/challenges.js", "export:" + nom);
const controle = nom => moduleRef("src/ui/play.js", "function:" + nom);
const objet = v => v !== null && typeof v === "object" && !Array.isArray(v);
function exiger(v) { if (!v) throw new Error("Profil préparé du cercle incompatible."); }
function ferme(v, requis, facultatifs = []) {
  exiger(objet(v) && requis.every(c => Object.hasOwn(v, c)) && Object.keys(v).every(c => [...requis, ...facultatifs].includes(c)));
}
function fonction(v, kind) {
  ferme(v, ["preparedExpression"]);
  ferme(v.preparedExpression, ["kind", "sha256", "contextSha256"]);
  exiger(v.preparedExpression.kind === kind && [v.preparedExpression.sha256, v.preparedExpression.contextSha256].every(s => typeof s === "string" && /^[a-f0-9]{64}$/.test(s)));
}

/** Validation statique des trois profils du cercle ; n'appelle aucun générateur/prédicat. */
export async function validerProfilCercleV1(task, lecteur) {
  ferme(task, ["format", "prompt", "expected", "parameters", "prepared"], ["actions", "feedback"]);
  const p = task.prepared;
  ferme(p, ["id", "version", "sourceClosure"]);
  ferme(p.sourceClosure, ["id", "version"]);
  exiger(p.version === 1 && ["circle-lesson", "circle-placement", "circle-value-quiz"].includes(p.id));
  exiger(typeof p.sourceClosure.id === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.sourceClosure.id) && Number.isSafeInteger(p.sourceClosure.version) && p.sourceClosure.version > 0);
  const fermeture = await lecteur.fermeture(p.sourceClosure);
  exiger(fermeture.lifecycle === "current");
  const lire = r => lecteur.source(r, p.sourceClosure);
  async function role(nom, ref, kind = "FunctionDeclaration") {
    exiger(isDeepStrictEqual(task[nom], ref));
    const v = await lire(ref);
    if (kind) fonction(v, kind);
    return v;
  }
  async function retour(ref, obligatoire = false) {
    if (!Object.hasOwn(task, "feedback")) { exiger(!obligatoire); return; }
    exiger(isDeepStrictEqual(task.feedback, [ref]));
    fonction(await lire(ref), "FunctionDeclaration");
  }
  if (p.id === "circle-lesson") {
    exiger(task.format === "action" && lecons.has(task.parameters?.anchor));
    const ref = moduleRef("src/pedagogy/lessons.js", task.parameters.anchor);
    const unite = await role("parameters", ref, null);
    ferme(unite, ["experienceId", "title", "text", "start", "task", "check"], ["opts"]);
    exiger(unite.experienceId === ref.anchor && [unite.title, unite.text, unite.task].every(s => typeof s === "string" && /\S/.test(s)) && Number.isFinite(unite.start));
    if (unite.opts !== undefined) {
      ferme(unite.opts, [], ["showTan", "radLabels"]);
      exiger(Object.values(unite.opts).every(v => typeof v === "boolean"));
    }
    exiger(isDeepStrictEqual(task.prompt, { ...ref, anchor: ref.anchor + ":task" }));
    exiger(await lire(task.prompt) === unite.task);
    const attendu = await role("expected", { ...ref, anchor: ref.anchor + ":check" }, "FunctionExpression");
    exiger(isDeepStrictEqual(attendu, unite.check));
    await role("actions", entree);
    await retour(moduleRef("src/ui/learn.js", "export:checkTask"));
  } else {
    const quiz = p.id === "circle-value-quiz";
    exiger(task.format === (quiz ? "qcm" : "action"));
    const ref = generateur(quiz ? "quizQuestion" : "placeQuestion");
    await role("prompt", ref);
    await role("parameters", ref);
    const attendu = controle(quiz ? "answerQuiz" : "validatePlace");
    await role("expected", attendu);
    const tours = await lire(generateur("ROUND"));
    exiger(Number.isSafeInteger(tours) && tours > 0);
    if (quiz) {
      exiger(!Object.hasOwn(task, "actions"));
      await retour(generateur("quizExplanation"), true);
      fonction(await lire(generateur("quizOptions")), "FunctionDeclaration");
    } else {
      await role("actions", entree);
      await retour(attendu);
      fonction(await lire(generateur("scorePlacement")), "FunctionDeclaration");
    }
  }
  return { id: p.id, version: 1, sourceClosure: { ...p.sourceClosure }, closureSignature: fermeture.signature, adoptionStatus: fermeture.adoption.status };
}
