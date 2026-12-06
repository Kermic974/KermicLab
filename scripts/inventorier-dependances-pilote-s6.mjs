import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { auditerDependancesModules } from "./lib/experiences-dependances.mjs";

// Révision historique de l'annexe adoptée par #426, jamais une résolution « latest ».
const sourceRevision = "6f121846a91f8629616a7e64f7860d19fcc7442a";
const cwd = fileURLToPath(new URL("../", import.meta.url));
const roots = ["src/pedagogy/lessons.js", "src/pedagogy/challenges.js"];
const cheminsAutorises = [...roots, "src/core/angle.js", "src/core/exact-values.js", "src/core/engine.js", "src/core/format.js"];
const graphe = await auditerDependancesModules({ racines: roots, cheminsAutorises,
  lire: path => execFileSync("git", ["show", `${sourceRevision}:${path}`], { cwd, encoding: "utf8", maxBuffer: 1024 * 1024 }) });
console.log(JSON.stringify({ status: "proposed", sourceRevision,
  purpose: "Dépendances préparées du pilote cercle ; extension de périmètre à adopter avant consommation par le validateur S6.", ...graphe }, null, 2));
