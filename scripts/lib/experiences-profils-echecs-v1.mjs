import { isDeepStrictEqual } from "node:util";

const path = "catalogue/echecs/page.html";
const ref = anchor => ({ path, format: "html", anchor });
const controle = ref("script:interface-echecs:function:adaptateurCoup");
const objet = v => v !== null && typeof v === "object" && !Array.isArray(v);
const texte = v => typeof v === "string" && /\S/.test(v);
const uci = v => typeof v === "string" && /^[a-h][1-8][a-h][1-8][qrbn]?(?![\s\S])/.test(v) && v.slice(0, 2) !== v.slice(2, 4);
function exiger(v) { if (!v) throw new Error("Séquence préparée d'échecs incompatible."); }
function ferme(v, requis, facultatifs = []) {
  exiger(objet(v) && requis.every(c => Object.hasOwn(v, c)) && Object.keys(v).every(c => [...requis, ...facultatifs].includes(c)));
}
function fonction(v, kind) {
  ferme(v, ["preparedExpression"]);
  ferme(v.preparedExpression, ["kind", "sha256", "contextSha256"]);
  exiger(v.preparedExpression.kind === kind && [v.preparedExpression.sha256, v.preparedExpression.contextSha256].every(s => typeof s === "string" && /^[a-f0-9]{64}(?![\s\S])/.test(s)));
}

/** Forme FEN seulement ; légalité et jouabilité restent vérifiées par le moteur en qualification. */
export function fenPrepareeValide(fen) {
  if (typeof fen !== "string" || fen.length > 160) return false;
  const champs = fen.split(" ");
  if (champs.length !== 6) return false;
  const [plateau, trait, roques, passant, demi, tour] = champs, rangees = plateau.split("/");
  if (rangees.length !== 8 || !["w", "b"].includes(trait) || (roques !== "-" && (!roques || !/^K?Q?k?q?$(?![\s\S])/.test(roques))) ||
      !/^(?:-|[a-h][36])(?![\s\S])/.test(passant) || !/^(?:0|[1-9][0-9]*)(?![\s\S])/.test(demi) || !/^[1-9][0-9]*(?![\s\S])/.test(tour)) return false;
  if ((plateau.match(/K/g) || []).length !== 1 || (plateau.match(/k/g) || []).length !== 1) return false;
  return rangees.every(r => /^[prnbqkPRNBQK1-8]+(?![\s\S])/.test(r) && [...r].reduce((n, c) => n + (/[1-8]/.test(c) ? Number(c) : 1), 0) === 8);
}

export function verifierEtapesEchecs(etapes) {
  exiger(Array.isArray(etapes) && etapes.length > 0 && etapes.length <= 100);
  for (const e of etapes) {
    ferme(e, [], ["accepte", "but", "reponse"]);
    exiger(e.but === "mat" || Array.isArray(e.accepte));
    if (e.but !== undefined) exiger(e.but === "mat");
    if (e.accepte !== undefined) exiger(Array.isArray(e.accepte) && e.accepte.length > 0 && e.accepte.length <= 256 && e.accepte.every(uci) && new Set(e.accepte).size === e.accepte.length);
    if (e.reponse !== undefined) {
      if (typeof e.reponse === "string") exiger(uci(e.reponse));
      else exiger(objet(e.reponse) && Object.keys(e.reponse).length > 0 && Object.entries(e.reponse).every(([c, r]) => uci(c) && uci(r) && (!e.accepte || e.accepte.includes(c))));
    }
  }
}

/** Aucun moteur, callback ou coup n'est exécuté pendant cette lecture statique. */
export async function validerProfilEchecsV1(task, lecteur) {
  ferme(task, ["format", "prompt", "expected", "parameters", "actions", "feedback", "prepared"], ["hints"]);
  ferme(task.prepared, ["id", "version", "sourceClosure"]);
  const p = task.prepared;
  exiger(p.id === "chess-sequence" && p.version === 1 && task.format === "action");
  ferme(p.sourceClosure, ["id", "version"]);
  const f = await lecteur.fermeture(p.sourceClosure);
  exiger(f.lifecycle === "current" && f.paths.length === 1 && f.paths[0] === path);
  const lire = r => lecteur.source(r, p.sourceClosure), ancre = task.parameters?.anchor;
  const m = typeof ancre === "string" && /^echecs-exercice-([a-z0-9]+(?:-[a-z0-9]+)*)-([1-9][0-9]{0,3})(?![\s\S])/.exec(ancre);
  exiger(m && isDeepStrictEqual(task.parameters, ref(ancre)));
  const unite = await lire(task.parameters);
  ferme(unite, ["experienceId", "legacyStorageId", "type", "fen", "consigne", "etapes", "indice", "explication"], ["pieges"]);
  exiger(unite.type === "coup" && unite.experienceId === ancre && unite.legacyStorageId === m[1] + "/" + (Number(m[2]) - 1) && fenPrepareeValide(unite.fen));
  exiger([unite.consigne, unite.indice, unite.explication].every(texte));
  verifierEtapesEchecs(unite.etapes);
  if (unite.pieges !== undefined) exiger(objet(unite.pieges) && Object.entries(unite.pieges).every(([c, t]) => uci(c) && texte(t)));
  exiger(isDeepStrictEqual(task.prompt, ref(ancre + ":consigne")) && await lire(task.prompt) === unite.consigne);
  exiger(isDeepStrictEqual(task.expected, ref(ancre + ":etapes")) && isDeepStrictEqual(await lire(task.expected), unite.etapes));
  exiger(isDeepStrictEqual(task.feedback, [ref(ancre + ":explication")]) && await lire(task.feedback[0]) === unite.explication);
  if (task.hints !== undefined) exiger(isDeepStrictEqual(task.hints, [ref(ancre + ":indice")]) && await lire(task.hints[0]) === unite.indice);
  exiger(isDeepStrictEqual(task.actions, controle));
  fonction(await lire(controle), "FunctionDeclaration");
  fonction(await lire(ref("script:interface-echecs:binding:adaptateurCoup:etapeReussie")), "ArrowFunctionExpression");
  for (const nom of ["depuisFEN", "coupsLegaux", "jouer", "statut"]) fonction(await lire(ref("script:moteur-echecs:function:" + nom)), "FunctionDeclaration");
  return { id: p.id, version: 1, sourceClosure: { ...p.sourceClosure }, closureSignature: f.signature, adoptionStatus: f.adoption.status };
}
