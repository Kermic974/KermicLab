import { parse } from "acorn";
import { createHash } from "node:crypto";
import { posix } from "node:path";
import { astCanonique } from "./experiences-adaptateurs.mjs";

const hash = v => createHash("sha256").update(v).digest("hex");
const cheminValide = v => typeof v === "string" && /^[a-zA-Z0-9_-][a-zA-Z0-9_./-]*\.m?js$/.test(v) &&
  !/(^|\/)\.{1,2}(\/|$)|\/\//.test(v);

/** Audit statique d'une fermeture explicitement autorisée ; aucun module n'est importé/exécuté. */
export async function auditerDependancesModules({ racines, cheminsAutorises, lire }) {
  if (!Array.isArray(racines) || !racines.length || !Array.isArray(cheminsAutorises) ||
      !cheminsAutorises.every(cheminValide) || new Set(cheminsAutorises).size !== cheminsAutorises.length || typeof lire !== "function")
    throw new Error("Périmètre de modules invalide.");
  const autorises = new Set(cheminsAutorises), fichiers = new Map();
  async function visiter(chemin) {
    if (!cheminValide(chemin) || !autorises.has(chemin)) throw new Error("Module hors du périmètre explicite.");
    if (fichiers.has(chemin)) return;
    const code = await lire(chemin);
    if (typeof code !== "string") throw new Error("Source de module illisible.");
    const ast = parse(code, { ecmaVersion: 2022, sourceType: "module" });
    const imports = new Set(), pile = [ast];
    while (pile.length) {
      const n = pile.pop();
      if (!n || typeof n !== "object") continue;
      if (n.type === "ImportExpression" || (n.type === "CallExpression" &&
          ((n.callee.type === "Identifier" && ["require", "eval", "Function"].includes(n.callee.name)) ||
           (n.callee.type === "MemberExpression" && n.callee.object.name === "module"))))
        throw new Error("Chargement dynamique ou exécution indirecte non qualifiable statiquement.");
      if (["ImportDeclaration", "ExportNamedDeclaration", "ExportAllDeclaration"].includes(n.type) && n.source) {
        const spec = n.source.value;
        if (typeof spec !== "string" || !/^\.{1,2}\/[a-zA-Z0-9_./-]+\.m?js$/.test(spec) || /\/\//.test(spec))
          throw new Error("Import externe ou non explicite.");
        const cible = posix.normalize(posix.join(posix.dirname(chemin), spec));
        if (!cheminValide(cible) || !autorises.has(cible)) throw new Error("Dépendance hors du périmètre explicite.");
        imports.add(cible);
      }
      for (const v of Object.values(n)) if (Array.isArray(v)) pile.push(...v); else if (v && typeof v === "object") pile.push(v);
    }
    // Enregistrer avant de suivre les imports permet les cycles ES sans masquer une erreur de lecture.
    fichiers.set(chemin, { path: chemin, sha256LF: hash(code.replace(/\r\n/g, "\n")),
      astSha256: hash(JSON.stringify(astCanonique(ast))), imports: [...imports].sort() });
    for (const cible of [...imports].sort()) await visiter(cible);
  }
  for (const racine of [...new Set(racines)].sort()) await visiter(racine);
  const modules = [...fichiers.values()].sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  return { formatVersion: 1, roots: [...new Set(racines)].sort(), modules,
    closureSha256: hash(JSON.stringify(modules.map(m => ({ path: m.path, astSha256: m.astSha256, imports: m.imports })))) };
}
