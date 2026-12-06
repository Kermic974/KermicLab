import { realpath, lstat, readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { extraireSectionDocumentaire } from "./experiences-sources.mjs";
import { estFichierAssemblageCercle } from "./experiences-assemblage-cercle.mjs";
import { estInventairePilote } from "./experiences-publication-couverture.mjs";

const executer = promisify(execFile), decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
const revisionExacte = r => typeof r === "string" && /^[a-f0-9]{40}(?![\s\S])/.test(r);
const cheminDocument = p => typeof p === "string" && /^(?:docs|catalogue|Sample\/lab)\/[A-Za-z0-9._/-]+\.md(?![\s\S])/.test(p) && !/(^|\/)\.{1,2}(\/|$)|\/\//.test(p);
const cheminSource = p => typeof p === "string" && /^(?:catalogue|Sample\/lab|src|gabarit)\/[A-Za-z0-9._/-]+(?![\s\S])/.test(p) && !/(^|\/)\.{1,2}(\/|$)|\/\//.test(p);
export const cheminsPublication = Object.freeze({
  manifeste: "experiences/publication.json",
  perimetre: "experiences/perimetre-migration-v1.json"
});
export const fichierEvolutionAnnexePilote = "docs/experiences/evolution-annexe-pilote-s6.proposition.json";

/** Lecteur de preuves archivées, figé sur un commit du dépôt ; aucune écriture. */
export function creerLecteurPreuvesPublication(cwd, revision = null, { archive = false } = {}) {
  const root = resolve(cwd), commits = new Map(), documents = new Map();
  async function git(args) {
    return (await executer("git", ["-c", "core.longpaths=true", ...args], { cwd: root, windowsHide: true, encoding: "buffer", maxBuffer: 16 * 1024 * 1024 })).stdout;
  }
  let initialisation;
  async function instantane() {
    initialisation ||= (async () => {
      if (archive && !revisionExacte(revision)) throw new Error("Commit exact de publication requis.");
      const sommet = decoder.decode(await git(["rev-parse", "--show-toplevel"])).trim();
      if (await realpath(sommet) !== await realpath(root)) throw new Error("Racine Git exacte requise pour la publication.");
      if (decoder.decode(await git(["rev-parse", "--is-shallow-repository"])).trim() !== "false") throw new Error("Historique de publication incomplet.");
      const head = decoder.decode(await git(["rev-parse", "HEAD"])).trim(), cible = revision ?? head;
      if (!revisionExacte(cible) || decoder.decode(await git(["cat-file", "-t", cible])).trim() !== "commit") throw new Error("Commit exact de publication requis.");
      await git(["merge-base", "--is-ancestor", cible, head]);
      return cible;
    })();
    return initialisation;
  }
  async function verifierCommit(r) {
    if (!revisionExacte(r)) throw new Error("Révision documentaire exacte requise.");
    if (!commits.has(r)) commits.set(r, (async () => {
      const cible = await instantane();
      if (decoder.decode(await git(["cat-file", "-t", r])).trim() !== "commit") throw new Error("Preuve documentaire hors commit.");
      await git(["merge-base", "--is-ancestor", r, cible]);
    })());
    await commits.get(r);
  }
  async function lireArchive(path, r, facultatif = false) {
    await verifierCommit(r);
    const cle = r + ":" + path;
    if (!documents.has(cle)) documents.set(cle, (async () => {
      const lignes = decoder.decode(await git(["ls-tree", "-z", r, "--", path])).split("\0").filter(Boolean);
      if (!lignes.length) return undefined;
      if (lignes.length !== 1) throw new Error("Document archivé ambigu.");
      const tab = lignes[0].indexOf("\t"), [mode, type, blob] = lignes[0].slice(0, tab).split(" ");
      if (lignes[0].slice(tab + 1) !== path || !["100644", "100755"].includes(mode) || type !== "blob") throw new Error("Document Git régulier requis.");
      return decoder.decode(await git(["cat-file", "blob", blob]));
    })());
    const contenu = await documents.get(cle);
    if (contenu === undefined && !facultatif) throw new Error("Document archivé absent.");
    return contenu;
  }
  async function lireCourant(path) {
    const cible = await instantane();
    if (archive) return lireArchive(path, cible);
    const cle = "courant:" + path;
    if (!documents.has(cle)) documents.set(cle, (async () => {
      const absolu = resolve(await realpath(root), path), fichier = await lstat(absolu);
      if (!fichier.isFile() || fichier.isSymbolicLink() || fichier.size > 16 * 1024 * 1024 || await realpath(absolu) !== absolu)
        throw new Error("Source locale régulière sans alias requise.");
      return decoder.decode(await readFile(absolu));
    })());
    return documents.get(cle);
  }
  async function listerTraductionsCercle(r = null) {
    const dossier = "web/i18n";
    if (archive && r === null) r = await instantane();
    let noms;
    if (r !== null) {
      await verifierCommit(r);
      const lignes = decoder.decode(await git(["ls-tree", "-z", r + ":" + dossier])).split("\0").filter(Boolean);
      noms = lignes.map(ligne => ligne.slice(ligne.indexOf("\t") + 1));
    } else {
      await instantane();
      const absolu = resolve(await realpath(root), dossier);
      if (!(await lstat(absolu)).isDirectory() || await realpath(absolu) !== absolu)
        throw new Error("Répertoire de traductions régulier sans alias requis.");
      noms = await readdir(absolu);
    }
    return noms.filter(nom => nom.endsWith(".json")).map(nom => dossier + "/" + nom).sort();
  }
  async function lireSection(ref, r) {
    if (!ref || typeof ref.anchor !== "string" || !/^[a-zA-Z][a-zA-Z0-9._:-]*(?![\s\S])/.test(ref.anchor)) throw new Error("Ancre documentaire requise.");
    if (!cheminDocument(ref.path)) throw new Error("Chemin documentaire public interdit.");
    return extraireSectionDocumentaire(await lireArchive(ref.path, r), ref.anchor);
  }
  return {
    instantane,
    listerTraductionsCercle,
    async lireFichierPublication(path, facultatif = false) {
      if (!archive || !Object.values(cheminsPublication).includes(path)) throw new Error("Archive de publication hors périmètre.");
      const contenu = await lireArchive(path, await instantane(), facultatif);
      return contenu === undefined ? undefined : JSON.parse(contenu);
    },
    async lireFichierAssemblageCercle(path, r = null) {
      if (!estFichierAssemblageCercle(path)) throw new Error("Fichier hors de l'assemblage du cercle.");
      return r === null ? lireCourant(path) : lireArchive(path, r);
    },
    async lireInventairePilote(path, r = null) {
      if (!estInventairePilote(path)) throw new Error("Fichier hors des inventaires du pilote S6.");
      return r === null ? lireCourant(path) : lireArchive(path, r);
    },
    async lireSourceArchive(path, r) {
      if (!cheminSource(path)) throw new Error("Chemin de source publique interdit.");
      return lireArchive(path, r);
    },
    async lireSourceCourante(path) {
      if (!cheminSource(path)) throw new Error("Chemin de source publique interdit.");
      return lireCourant(path);
    },
    async verifierDocument(ref, r) {
      await lireSection(ref, r);
      return true;
    },
    async lireEvolutionAnnexe(revisionEvolution, revisionProposition) {
      await Promise.all([verifierCommit(revisionEvolution), verifierCommit(revisionProposition)]);
      await git(["merge-base", "--is-ancestor", revisionEvolution, revisionProposition]);
      const proposition = JSON.parse(await lireArchive(fichierEvolutionAnnexePilote, revisionEvolution));
      for (const cle of ["annexe", "reference", "piloteAvant", "piloteApres"]) {
        const revisionSource = proposition.revisions?.[cle];
        await verifierCommit(revisionSource);
        await git(["merge-base", "--is-ancestor", revisionSource, revisionEvolution]);
      }
      return proposition;
    },
    async lirePropositionAdoptee(ref, r) {
      const section = await lireSection(ref, r);
      const lignes = section.split("\n").slice(1).map(l => l.trim()).filter(Boolean);
      const citation = lignes.length === 1 && lignes[0].match(/^Manifeste S6 adopté : `([a-f0-9]{40})`\.$/);
      if (!citation || citation[1] === r) throw new Error("Preuve d'adoption sans référence exacte à une proposition antérieure.");
      const revisionProposition = citation[1];
      await verifierCommit(revisionProposition);
      await git(["merge-base", "--is-ancestor", revisionProposition, r]);
      return { proposition: JSON.parse(await lireArchive(cheminsPublication.manifeste, revisionProposition)), revisionProposition };
    }
  };
}
