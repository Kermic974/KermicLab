import { readFile, realpath } from "node:fs/promises";
import { resolve, relative, isAbsolute, sep } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { creerLecteurFermetures, verifierRegistreFermetures, verifierHistoireFermetures } from "./experiences-fermetures.mjs";

const executer = promisify(execFile);
const decoder = new TextDecoder("utf-8", { fatal: true });
const registrePath = "experiences/fermetures-sources.json";
const publicSource = p => typeof p === "string" && /^(?:src|catalogue|Sample\/lab)\/[A-Za-z0-9._/-]+\.(?:m?js|html)(?![\s\S])/.test(p) && !/(^|\/)\.{1,2}(\/|$)|\/\//.test(p);

/** Une instance = un snapshot de validation ; pas une lecture « latest » du registre ou des sources. */
export function creerFermeturesDepot(cwd, revision = null) {
  const root = resolve(cwd), contenus = new Map(), arbres = new Map();
  async function git(args) {
    return (await executer("git", ["-c", "core.longpaths=true", ...args], { cwd: root, encoding: "buffer", maxBuffer: 16 * 1024 * 1024 })).stdout;
  }
  async function arbre(r) {
    if (!/^[a-f0-9]{40}(?![\s\S])/.test(r)) throw new Error("Révision exacte requise.");
    if (!arbres.has(r)) arbres.set(r, (async () => {
      if (decoder.decode(await git(["cat-file", "-t", r])).trim() !== "commit") throw new Error("Révision de commit requise.");
      try { await git(["merge-base", "--is-ancestor", r, revision || "HEAD"]); }
      catch { throw new Error("Révision préparée absente de l'historique déclaré."); }
      const lignes = decoder.decode(await git(["ls-tree", "-r", "-z", r, "--", "src", "catalogue", "Sample/lab", "docs", registrePath])).split("\0").filter(Boolean);
      return new Map(lignes.map(l => { const tab = l.indexOf("\t"); return [l.slice(tab + 1), l.slice(0, tab).split(" ")]; }));
    })());
    return arbres.get(r);
  }
  async function lireGit(r, path, facultatif = false) {
    const entree = (await arbre(r)).get(path);
    if (!entree && facultatif) return null;
    if (!entree || !["100644", "100755"].includes(entree[0]) || entree[1] !== "blob") throw new Error("Source Git régulière requise.");
    return decoder.decode(await git(["show", r + ":" + path]));
  }
  async function lireLocal(path, facultatif = false) {
    let absolu;
    try { absolu = await realpath(resolve(root, path)); }
    catch (e) { if (facultatif && e.code === "ENOENT") return null; throw e; }
    const racineReelle = await realpath(root);
    const rel = relative(racineReelle, absolu);
    if (isAbsolute(rel) || rel === ".." || rel.startsWith(".." + sep)) throw new Error("Source hors dépôt.");
    if (absolu !== resolve(racineReelle, path)) throw new Error("Source locale régulière sans alias requise.");
    return decoder.decode(await readFile(absolu));
  }
  async function lireSource(path, r = revision) {
    if (!publicSource(path)) throw new Error("Chemin de fermeture interdit.");
    const cle = (r || "courant") + ":" + path;
    if (!contenus.has(cle)) contenus.set(cle, r ? lireGit(r, path) : lireLocal(path));
    return contenus.get(cle);
  }
  let registre, present = false, histoire;
  async function lireRegistre() {
    registre ||= (async () => {
      const texte = revision ? await lireGit(revision, registrePath, true) : await lireLocal(registrePath, true);
      present = texte !== null;
      return texte === null ? { formatVersion: 1, closures: [] } : JSON.parse(texte);
    })();
    return registre;
  }
  async function lireHistoire() {
    histoire ||= (async () => {
      let base;
      try {
        const sommet = decoder.decode(await git(["rev-parse", "--show-toplevel"])).trim();
        if (await realpath(sommet) !== await realpath(root)) throw new Error("Racine Git requise.");
        base = revision || decoder.decode(await git(["merge-base", "HEAD", "refs/remotes/origin/main"])).trim();
      } catch (e) { if (present) throw e; return []; }
      if (decoder.decode(await git(["rev-parse", "--is-shallow-repository"])).trim() !== "false") throw new Error("Historique des fermetures incomplet.");
      const revisions = decoder.decode(await git(["rev-list", "--first-parent", "--full-history", "--reverse", base, "--", registrePath])).trim().split("\n").filter(Boolean);
      const etats = [];
      for (const r of revisions) {
        const texte = await lireGit(r, registrePath, true);
        etats.push(texte === null ? { formatVersion: 1, closures: [] } : JSON.parse(texte));
      }
      return etats;
    })();
    return histoire;
  }
  const lecteur = creerLecteurFermetures({ lireRegistre, lireCourant: path => lireSource(path), lireRevision: (r, path) => lireSource(path, r) });
  return {
    resoudre: lecteur.resoudre,
    async verifierToutes(verifierDocument) {
      const r = await lireRegistre();
      // La validation doit aussi s'appliquer à un registre mal formé qui ne contient aucune fermeture.
      await verifierRegistreFermetures(r);
      await verifierHistoireFermetures(await lireHistoire(), r);
      const resultats = [];
      for (const c of r.closures) {
        if (typeof verifierDocument !== "function") throw new Error("Vérification documentaire requise.");
        if (c.adoption.status === "adopted") {
          await lireGit(c.adoption.revision, c.adoption.source.path);
          await verifierDocument(c.adoption.source, c.adoption.revision);
        } else await verifierDocument(c.adoption.source, null);
        const f = await lecteur.resoudre({ id: c.id, version: c.version }, { archiveOnly: c.lifecycle === "archived" });
        const { reference, sourceRevision, kind, paths, signature, lifecycle, adoption } = f;
        resultats.push({ reference, sourceRevision, kind, paths, signature, lifecycle, adoption });
      }
      return resultats;
    }
  };
}
