import { appliquerCsp } from "./catalogue.mjs";
import { sourceHistoriqueConservee } from "./experiences-conservation.mjs";

const ancienId = "  const exoId = (lecon, k) => `${lecon.id}/${k}`;";
const nouvelId = [
  "  const exoId = (lecon, k) => {",
  "    const id = lecon.exercices?.[k]?.legacyStorageId;",
  "    if (id !== undefined && (typeof id !== \"string\" || !/^[a-z0-9]+(?:-[a-z0-9]+)*\\/(?:0|[1-9][0-9]{0,3})(?![\\s\\S])/.test(id))) throw new Error(\"identité locale d'exercice invalide\");",
  "    return id ?? `${lecon.id}/${k}`;",
  "  };"
].join("\n");
const ancienIndex = "      lecon.exercices.forEach((exo, k) => exercices.set(exoId(lecon, k), { exo, lecon, grade, gi }));";
const nouvelIndex = [
  "      lecon.exercices.forEach((exo, k) => {",
  "        const id = exoId(lecon, k);",
  "        if (exercices.has(id)) throw new Error(`identité locale d'exercice dupliquée : ${id}`);",
  "        exercices.set(id, { exo, lecon, grade, gi });",
  "      });"
].join("\n");
const lf = s => s.replace(/\r\n/g, "\n");

export function moduleProgressionConserve(avant, apres) {
  if (typeof avant !== "string" || typeof apres !== "string") return false;
  avant = lf(avant); apres = lf(apres);
  if (avant.split(ancienId).length !== 2 || avant.split(ancienIndex).length !== 2) return false;
  return avant.replace(ancienId, nouvelId).replace(ancienIndex, nouvelIndex) === apres;
}

/** Exception explicite : raccordement des clés et garde de collision, pas les règles/valeurs du jeu. */
export function pageProgressionConservee(path, avant, apres, moduleAvant, moduleApres) {
  if (!/^catalogue\/(?:belote|demineur|echecs|mots-fleches|pendu|poker-texas-holdem)\/page\.html(?![\s\S])/.test(path) || !moduleProgressionConserve(moduleAvant, moduleApres)) return false;
  moduleAvant = lf(moduleAvant); moduleApres = lf(moduleApres);
  avant = lf(avant); apres = lf(apres);
  if (appliquerCsp(apres) !== apres) return false;
  const bloc = /(<script id="progression-jeux" data-inclure="gabarit\/jeux\/progression\.js">)([\s\S]*?)(<\/script>)/;
  const a = avant.match(bloc), b = apres.match(bloc);
  if (!a || !b || a[2].trim() !== moduleAvant.trim() || b[2].trim() !== moduleApres.trim()) return false;
  let normalise = apres.replace(bloc, (_m, debut, _code, fin) => debut + a[2] + fin);
  if (path === "catalogue/echecs/page.html") {
    if (normalise.split('"version": "1.1.2"').length !== 2) return false;
    normalise = normalise.replace('"version": "1.1.2"', '"version": "1.1.1"');
  }
  return sourceHistoriqueConservee(path, avant, appliquerCsp(normalise));
}
