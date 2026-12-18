import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { init, parse } from "es-module-lexer/minimal";

/** Même identifiant pour chaque URL du graphe, entrée comprise ; les cycles et imports partagés gardent une seule instance. */
export async function versionnerModules(dossier, entrees) {
  await init();
  const racine = resolve(dossier);
  const modules = new Map();
  async function visiter(fichier) {
    if (modules.has(fichier)) return;
    const source = await readFile(fichier, "utf8");
    const imports = parse(source, relative(racine, fichier))[0].flatMap(({ n, s, e, d }) => {
      // Ignore les imports externes et les expressions dynamiques non résolues statiquement.
      if (typeof n !== "string" || !/^\.\.?\//.test(n)) return [];
      const url = new URL(n, pathToFileURL(fichier));
      if (!/\.m?js$/.test(url.pathname)) return [];
      const cible = fileURLToPath(url);
      const chemin = relative(racine, cible);
      if (chemin === ".." || chemin.startsWith(`..${sep}`) || isAbsolute(chemin)) {
        throw new Error(`Module hors du dossier publié : ${n}`);
      }
      return [{ n, s, e, d, cible }];
    });
    modules.set(fichier, { source, imports });
    for (const { cible } of imports) await visiter(cible);
  }
  for (const entree of entrees) await visiter(resolve(racine, entree));
  const hash = createHash("sha256").update("modules-navigateur-v1\0");
  for (const fichier of [...modules.keys()].sort()) {
    hash.update(relative(racine, fichier).split(sep).join("/")).update("\0")
      .update(modules.get(fichier).source).update("\0");
  }
  const version = hash.digest("hex").slice(0, 10);
  for (const [fichier, { source, imports }] of modules) {
    let code = source;
    for (const { n, s, e, d } of imports.toReversed()) {
      const [avantAncre, ancre] = n.split("#", 2);
      const [chemin, parametres] = avantAncre.split("?", 2);
      const query = new URLSearchParams(parametres);
      query.set("v", version);
      const specifiant = `${chemin}?${query}${ancre === undefined ? "" : `#${ancre}`}`;
      const remplacement = JSON.stringify(specifiant);
      code = code.slice(0, s) + (d === -1 ? remplacement.slice(1, -1) : remplacement) + code.slice(e);
    }
    if (code !== source) await writeFile(fichier, code);
  }
  return version;
}
