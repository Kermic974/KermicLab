import { isDeepStrictEqual } from "node:util";

const path = "catalogue/echecs/page.html";
const ref = anchor => ({ path, format: "html", anchor });
const objet = v => v !== null && typeof v === "object" && !Array.isArray(v);
const texte = v => typeof v === "string" && /\S/.test(v);
const texteDOM = n => typeof n === "string" ? n : (n?.children || []).map(texteDOM).join("");
function exiger(v) { if (!v) throw new Error("Énigme préparée de mat incompatible."); }
function ferme(v, requis) { exiger(objet(v) && requis.every(c => Object.hasOwn(v, c)) && Object.keys(v).every(c => requis.includes(c))); }
function fonction(v, kind) {
  ferme(v, ["preparedExpression"]); ferme(v.preparedExpression, ["kind", "sha256", "contextSha256"]);
  exiger(v.preparedExpression.kind === kind && [v.preparedExpression.sha256, v.preparedExpression.contextSha256].every(s => typeof s === "string" && /^[a-f0-9]{64}(?![\s\S])/.test(s)));
}

// Validation de forme figée dans ce profil autonome : aucune dépendance locale mutable.
function fenValide(fen) {
  if (typeof fen !== "string" || fen.length > 160) return false;
  const champs = fen.split(" "); if (champs.length !== 6) return false;
  const [plateau, trait, roques, passant, demi, tour] = champs, rangees = plateau.split("/");
  if (rangees.length !== 8 || !["w", "b"].includes(trait) || (roques !== "-" && (!roques || !/^K?Q?k?q?$(?![\s\S])/.test(roques))) ||
      !/^(?:-|[a-h][36])(?![\s\S])/.test(passant) || !/^(?:0|[1-9][0-9]*)(?![\s\S])/.test(demi) || !/^[1-9][0-9]*(?![\s\S])/.test(tour)) return false;
  if ((plateau.match(/K/g) || []).length !== 1 || (plateau.match(/k/g) || []).length !== 1) return false;
  return rangees.every(r => /^[prnbqkPRNBQK1-8]+(?![\s\S])/.test(r) && [...r].reduce((n, c) => n + (/[1-8]/.test(c) ? Number(c) : 1), 0) === 8);
}

/** Référence le contrôle réel du mat ; n'énumère aucun coup et ne joue aucune position. */
export async function validerProfilEchecsMatV1(task, lecteur) {
  ferme(task, ["format", "prompt", "expected", "actions", "parameters", "hints", "feedback", "prepared"]);
  ferme(task.prepared, ["id", "version", "sourceClosure"]);
  const p = task.prepared;
  exiger(p.id === "chess-mate-puzzle" && p.version === 1 && task.format === "action");
  ferme(p.sourceClosure, ["id", "version"]);
  const f = await lecteur.fermeture(p.sourceClosure);
  exiger(f.lifecycle === "current" && f.paths.length === 1 && f.paths[0] === path);
  const lire = r => lecteur.source(r, p.sourceClosure), ancre = task.parameters?.anchor;
  exiger(typeof ancre === "string" && /^echecs-enigme-[1-4](?![\s\S])/.test(ancre) && isDeepStrictEqual(task.parameters, ref(ancre)));
  const unite = await lire(task.parameters);
  ferme(unite, ["experienceId", "titre", "fen", "indice", "explication"]);
  exiger(unite.experienceId === ancre && [unite.titre, unite.indice, unite.explication].every(texte) && fenValide(unite.fen));
  exiger(unite.fen.split(" ")[1] === "w"); // La consigne de ce dispositif donne le trait aux Blancs.
  exiger(isDeepStrictEqual(task.prompt, ref("tpl-mise-en-situation")));
  const consigne = await lire(task.prompt);
  exiger(consigne.tag === "template" && consigne.attributes?.id === "tpl-mise-en-situation" && Array.isArray(consigne.children) && consigne.children.length > 0);
  exiger(texte(texteDOM(consigne.children.find(n => n?.tag === "p"))));
  exiger(isDeepStrictEqual(task.expected, ref("echecs-controle-mise-en-situation:rendu")));
  fonction(await lire(task.expected), "FunctionExpression");
  exiger(isDeepStrictEqual(task.actions, ref("script:interface-echecs:function:creerSaisie")));
  fonction(await lire(task.actions), "FunctionDeclaration");
  exiger(isDeepStrictEqual(task.hints, [ref(ancre + ":indice")]) && await lire(task.hints[0]) === unite.indice);
  exiger(isDeepStrictEqual(task.feedback, [ref(ancre + ":explication")]) && await lire(task.feedback[0]) === unite.explication);
  for (const nom of ["depuisFEN", "coupsLegaux", "jouer", "statut"]) fonction(await lire(ref("script:moteur-echecs:function:" + nom)), "FunctionDeclaration");
  return { id: p.id, version: 1, sourceClosure: { ...p.sourceClosure }, closureSignature: f.signature, adoptionStatus: f.adoption.status };
}
