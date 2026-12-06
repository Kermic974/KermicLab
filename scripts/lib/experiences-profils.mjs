import Ajv2020 from "ajv/dist/2020.js";
import { readFile, realpath } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { validerProfilCercleV1 } from "./experiences-profils-cercle-v1.mjs";
import { validerProfilCercleCatalogueV1 } from "./experiences-profils-cercle-catalogue-v1.mjs";
import { validerProfilEchecsV1 } from "./experiences-profils-echecs-v1.mjs";
import { validerProfilEchecsMatV1 } from "./experiences-profils-echecs-mat-v1.mjs";

const executer = promisify(execFile), decoder = new TextDecoder("utf-8", { fatal: true });
const cheminRegistre = "experiences/profils.json";
const implementation = "scripts/lib/experiences-profils-cercle-v1.mjs";
const connus = new Map(["circle-lesson", "circle-placement", "circle-value-quiz"].map(id => [id + "@1", { implementation, valider: validerProfilCercleV1 }]));
const implementationCatalogue = "scripts/lib/experiences-profils-cercle-catalogue-v1.mjs";
connus.set("catalogue-circle-placement@1", { implementation: implementationCatalogue, valider: validerProfilCercleCatalogueV1 });
const implementationEchecs = "scripts/lib/experiences-profils-echecs-v1.mjs";
connus.set("chess-sequence@1", { implementation: implementationEchecs, valider: validerProfilEchecsV1 });
const implementationMat = "scripts/lib/experiences-profils-echecs-mat-v1.mjs";
connus.set("chess-mate-puzzle@1", { implementation: implementationMat, valider: validerProfilEchecsMatV1 });
const sha = s => createHash("sha256").update(s.replace(/\r\n/g, "\n")).digest("hex");
const cle = p => p.id + "@" + p.version;
const schema = new Ajv2020({ strict: true, allErrors: true }).compile(JSON.parse(await readFile(new URL("../../experiences/schemas/profile-registry.schema.json", import.meta.url), "utf8")));
const empreintesChargees = new Map([[implementation, readFile(new URL("./experiences-profils-cercle-v1.mjs", import.meta.url), "utf8").then(sha)]]);
empreintesChargees.set(implementationCatalogue, readFile(new URL("./experiences-profils-cercle-catalogue-v1.mjs", import.meta.url), "utf8").then(sha));
empreintesChargees.set(implementationEchecs, readFile(new URL("./experiences-profils-echecs-v1.mjs", import.meta.url), "utf8").then(sha));
empreintesChargees.set(implementationMat, readFile(new URL("./experiences-profils-echecs-mat-v1.mjs", import.meta.url), "utf8").then(sha));

export function verifierHistoireProfils(etats, registre) {
  let avant = new Map();
  for (const etat of [...etats, registre]) {
    if (!schema(etat)) throw new Error("Registre de profils hors schéma.");
    const courant = new Map();
    for (const p of etat.profiles) {
      if (courant.has(cle(p))) throw new Error("Profil dupliqué.");
      const ancien = avant.get(cle(p));
      if (ancien && (ancien.implementation !== p.implementation || ancien.sha256 !== p.sha256 || (ancien.status === "deprecated" && p.status !== "deprecated")))
        throw new Error("Profil publié réécrit ou réactivé.");
      courant.set(cle(p), p);
    }
    for (const id of avant.keys()) if (!courant.has(id)) throw new Error("Profil publié supprimé.");
    avant = courant;
  }
  return avant;
}

/** Le registre sélectionne une implémentation déjà chargée ; aucun import depuis des données. */
export function creerProfilsDepot(cwd, revision = null) {
  const racine = resolve(cwd), contenus = new Map();
  const git = async (...args) => (await executer("git", ["-c", "core.longpaths=true", ...args], { cwd: racine, encoding: "buffer", maxBuffer: 8 * 1024 * 1024 })).stdout;
  async function lire(path, r = revision, facultatif = false) {
    const k = (r || "courant") + ":" + path;
    if (!contenus.has(k)) contenus.set(k, (async () => {
      if (r) {
        if (!/^[a-f0-9]{40}$/.test(r)) throw new Error("Révision exacte requise.");
        const ligne = decoder.decode(await git("ls-tree", r, "--", path)).trim();
        if (!ligne && facultatif) return null;
        if (!/^(100644|100755) blob [a-f0-9]+\t/.test(ligne)) throw new Error("Fichier Git de profil non régulier.");
        return decoder.decode(await git("show", r + ":" + path));
      }
      let absolu;
      try { absolu = await realpath(resolve(racine, path)); }
      catch (e) { if (facultatif && e.code === "ENOENT") return null; throw e; }
      if (absolu !== resolve(await realpath(racine), path)) throw new Error("Alias de profil interdit.");
      return decoder.decode(await readFile(absolu));
    })());
    return contenus.get(k);
  }
  let verification;
  async function verifierToutes() {
    verification ||= (async () => {
      const texte = await lire(cheminRegistre, revision, true);
      const registre = texte === null ? { formatVersion: 1, profiles: [] } : JSON.parse(texte);
      if (!schema(registre)) throw new Error("Registre de profils hors schéma.");
      let base;
      try {
        if (await realpath(decoder.decode(await git("rev-parse", "--show-toplevel")).trim()) !== await realpath(racine)) throw new Error("Racine Git requise.");
        base = revision || decoder.decode(await git("merge-base", "HEAD", "refs/remotes/origin/main")).trim();
      } catch (e) { if (texte !== null) throw e; return new Map(); }
      if (decoder.decode(await git("rev-parse", "--is-shallow-repository")).trim() !== "false") throw new Error("Historique des profils incomplet.");
      const revisions = decoder.decode(await git("rev-list", "--first-parent", "--full-history", "--reverse", base, "--", cheminRegistre, "scripts/lib/experiences-profils-*.mjs")).trim().split("\n").filter(Boolean);
      const etats = [];
      for (const r of revisions) {
        const ancien = await lire(cheminRegistre, r, true);
        const etat = ancien === null ? { formatVersion: 1, profiles: [] } : JSON.parse(ancien);
        verifierHistoireProfils([], etat);
        for (const p of etat.profiles) if (sha(await lire(p.implementation, r)) !== p.sha256) throw new Error("Implémentation historique de profil différente de son empreinte.");
        etats.push(etat);
      }
      const index = verifierHistoireProfils(etats, registre);
      for (const p of index.values()) {
        const code = connus.get(cle(p));
        if (!code || code.implementation !== p.implementation) throw new Error("Profil sans implémentation supportée.");
        if (sha(await lire(p.implementation)) !== p.sha256 || await empreintesChargees.get(p.implementation) !== p.sha256)
          throw new Error("Implémentation de profil différente de l'empreinte déclarée ou du code chargé.");
      }
      return index;
    })();
    return verification;
  }
  return {
    async verifierToutes() { return new Map([...await verifierToutes()].map(([id, p]) => [id, { ...p }])); },
    async valider(task, lecteur) {
      const p = (await verifierToutes()).get(cle(task.prepared || {}));
      if (!p || p.status !== "supported") throw new Error("Profil absent ou déprécié.");
      const resultat = await connus.get(cle(p)).valider(task, lecteur);
      return { ...resultat, adapterSha256: p.sha256 };
    }
  };
}
