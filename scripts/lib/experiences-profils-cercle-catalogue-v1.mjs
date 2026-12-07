import { isDeepStrictEqual } from "node:util";

const path = "catalogue/trigo-cercle/page.html";
const ref = anchor => ({ path, anchor, format: "html" });
const controller = "catalogue-cercle-controle-mise-en-situation";
const controle = ref(controller + ":rendu");
const objet = v => v !== null && typeof v === "object" && !Array.isArray(v);
function exiger(v) { if (!v) throw new Error("Profil du cercle catalogue incompatible."); }
function ferme(v, requis, facultatifs = []) {
  exiger(objet(v) && requis.every(c => Object.hasOwn(v, c)) && Object.keys(v).every(c => [...requis, ...facultatifs].includes(c)));
}
function expression(v, kinds) {
  ferme(v, ["preparedExpression"]);
  ferme(v.preparedExpression, ["kind", "sha256", "contextSha256"]);
  exiger(kinds.includes(v.preparedExpression.kind) && [v.preparedExpression.sha256, v.preparedExpression.contextSha256].every(s => typeof s === "string" && /^[a-f0-9]{64}(?![\s\S])/.test(s)));
}

/** Le contrôle, le barème et les angles restent ceux de la page figée ; aucune évaluation de JS. */
export async function validerProfilCercleCatalogueV1(task, lecteur) {
  ferme(task, ["format", "prompt", "expected", "actions", "parameters", "prepared"], ["feedback"]);
  ferme(task.prepared, ["id", "version", "sourceClosure"]);
  const p = task.prepared;
  exiger(p.id === "catalogue-circle-placement" && p.version === 1 && task.format === "action");
  ferme(p.sourceClosure, ["id", "version"]);
  const f = await lecteur.fermeture(p.sourceClosure);
  exiger(f.lifecycle === "current" && f.paths.length === 1 && f.paths[0] === path);
  const lire = r => lecteur.source(r, p.sourceClosure);
  const ancre = task.parameters?.anchor, m = typeof ancre === "string" && /^catalogue-cercle-defi-([1-9]|10)(?![\s\S])/.exec(ancre);
  exiger(m && isDeepStrictEqual(task.parameters, ref(ancre)));
  const unite = await lire(task.parameters);
  ferme(unite, ["experienceId", "legacyEventId", "libelle", "rad"]);
  exiger(unite.experienceId === ancre && unite.legacyEventId === "defi-" + m[1] && typeof unite.libelle === "string" && /\S/.test(unite.libelle));
  expression(unite.rad, ["BinaryExpression", "MemberExpression"]);
  exiger(isDeepStrictEqual(task.prompt, ref(ancre + ":libelle")) && await lire(task.prompt) === unite.libelle);
  exiger(isDeepStrictEqual(task.expected, controle) && isDeepStrictEqual(task.actions, controle));
  const definition = await lire(ref(controller));
  ferme(definition, ["experienceId", "id", "type", "titre", "rendu"]);
  exiger(definition.experienceId === controller && definition.id === "mise-en-situation" && definition.type === "mise-en-situation");
  const attendu = await lire(controle);
  expression(attendu, ["FunctionExpression"]);
  exiger(isDeepStrictEqual(definition.rendu, attendu));
  if (task.feedback !== undefined) exiger(isDeepStrictEqual(task.feedback, [controle]));
  expression(await lire(ref("script:catalogue-cercle-interface:function:angleDepuisEvenement")), ["FunctionDeclaration"]);
  expression(await lire(ref("script:catalogue-cercle-interface:function:dessinerCercle")), ["FunctionDeclaration"]);
  return { id: p.id, version: 1, sourceClosure: { ...p.sourceClosure }, closureSignature: f.signature, adoptionStatus: f.adoption.status };
}
