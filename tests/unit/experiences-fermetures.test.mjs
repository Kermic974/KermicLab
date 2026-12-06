import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { creerLecteurFermetures, verifierRegistreFermetures, verifierHistoireFermetures } from "../../scripts/lib/experiences-fermetures.mjs";
import { appliquerCsp } from "../../scripts/lib/catalogue.mjs";

const sha = s => createHash("sha256").update(s.replace(/\r\n/g, "\n")).digest("hex");
const revision = "a".repeat(40), reference = { id: "fixture", version: 1 };
const a = "src/pedagogy/a.js", b = "src/core/b.js";
const sources = { [a]: "import {limite} from '../core/b.js'; throw Error('ne pas exécuter'); export const check=x=>x<limite;", [b]: "export const limite=1;" };
const adoption = { status: "proposed", source: { path: "docs/fixture.md", anchor: "Source" } };
function registrePour(archive = sources) {
  return { formatVersion: 1, closures: [{ ...reference, lifecycle: "current", sourceRevision: revision, kind: "es-modules", roots: [a],
    sources: Object.entries(archive).map(([path, code]) => ({ path, format: "module-data", sha256LF: sha(code), imports: path === a ? [b] : [] })), adoption }] };
}
const lecteur = ({ registre = registrePour(), archive = sources, courant = archive } = {}) => creerLecteurFermetures({
  lireRegistre: async () => registre,
  lireRevision: async (r, p) => { assert.equal(r, revision); if (!(p in archive)) throw Error("Absent"); return archive[p]; },
  lireCourant: async p => { if (!(p in courant)) throw Error("Absent"); return courant[p]; }
});

test("fermetures S6 : archive et dépendance transitive exactes, sans exécuter les modules", async () => {
  const l = lecteur();
  const f = await l.resoudre(reference);
  assert.deepEqual(f.paths.sort(), [a, b].sort());
  assert.equal(f.lire(b), sources[b]);
  assert.throws(() => f.lire("src/core/absent.js"), /hors/);
  assert.equal(f.adoption.status, "proposed");
  f.paths.length = 0; f.reference.version = 99; f.adoption.status = "adopted";
  const intacte = await l.resoudre(reference);
  assert.equal(intacte.paths.length, 2);
  assert.equal(intacte.adoption.status, "proposed");
  assert.equal(intacte.reference.version, 1);
});

test("fermetures S6 : changement de règle/import refusé, archive historique conservée", async () => {
  const l = lecteur({ courant: { ...sources, [b]: "export const limite=2;" } });
  await assert.rejects(l.resoudre(reference), /différente/);
  const archive = await l.resoudre(reference, { archiveOnly: true });
  assert.equal(archive.lire(b), sources[b]);
  await assert.rejects(lecteur({ courant: { ...sources, [a]: "import '../core/absent.js';" } }).resoudre(reference), /périmètre/);
  const commentaires = await lecteur({ courant: { ...sources, [b]: "// commentaire\r\n" + sources[b] } }).resoudre(reference);
  assert.equal(commentaires.signature, archive.signature);
});

test("fermetures S6 : registre fermé, pas de latest, traversée, doublon ou approbation implicite", async () => {
  for (const ref of [{ id: "fixture" }, { ...reference, version: "latest" }, { ...reference, learnerId: "invalide" }, { ...reference, version: 2 }])
    await assert.rejects(lecteur().resoudre(ref));
  for (const modifier of [
    r => { r.learnerId = "invalide"; }, r => { r.closures.push(structuredClone(r.closures[0])); },
    r => { r.closures[0].sources[0].path = "../secret.js"; }, r => { r.closures[0].sources[0].path = "worker/secrets.js"; },
    r => { r.closures[0].sources[0].path = a + "\n"; }, r => { r.closures[0].sources.pop(); },
    r => { r.closures[0].adoption.status = "adopted"; }
  ]) { const r = structuredClone(registrePour()); modifier(r); await assert.rejects(verifierRegistreFermetures(r)); }
});

test("fermetures S6 : archive corrompue et graphe déclaré mensonger refusés", async () => {
  await assert.rejects(lecteur({ archive: { ...sources, [b]: "export const limite=3;" } }).resoudre(reference), /empreinte/);
  const r = registrePour(); r.closures[0].sources[0].imports = [];
  await assert.rejects(lecteur({ registre: r }).resoudre(reference), /Imports déclarés/);
  const r2 = registrePour(); r2.closures[0].sources.push({ path: "src/core/inutile.js", format: "module-data", sha256LF: sha("export const a=1;"), imports: [] });
  await assert.rejects(lecteur({ registre: r2, archive: { ...sources, "src/core/inutile.js": "export const a=1;" } }).resoudre(reference), /graphe/);
});

test("fermetures S6 : un nombre littéral non fini ne se confond pas avec null dans l'AST", async () => {
  const archive = { ...sources, [b]: "export const limite=1e400;" };
  await assert.rejects(lecteur({ registre: registrePour(archive), archive }).resoudre(reference), /non fini/);
});

test("fermetures S6 : HTML inline figé et CSP cohérente, import externe refusé", async () => {
  const path = "catalogue/fixture/page.html";
  const code = appliquerCsp('<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'none\'"><p id="consigne">Observe</p><script>throw Error("ne pas exécuter");</script>');
  const registre = { formatVersion: 1, closures: [{ ...reference, lifecycle: "current", sourceRevision: revision, kind: "standalone-html", roots: [path],
    sources: [{ path, format: "html", sha256LF: sha(code), imports: [] }], adoption }] };
  const l = lecteur({ registre, archive: { [path]: code } });
  assert.equal((await l.resoudre(reference)).lire(path), code);
  const modifie = code.replace("Observe", "Autre consigne");
  await assert.rejects(lecteur({ registre, archive: { [path]: code }, courant: { [path]: modifie } }).resoudre(reference), /différente/);
  const commente = appliquerCsp(code.replace('throw Error', '// commentaire\nthrow Error'));
  const avant = await l.resoudre(reference);
  const apres = await lecteur({ registre, archive: { [path]: code }, courant: { [path]: commente } }).resoudre(reference);
  assert.equal(avant.signature, apres.signature);
  const fauxHash = code.replace(/'sha256-[A-Za-z0-9+/=]+'/g, "'sha256-AAAA'");
  await assert.rejects(lecteur({ registre, archive: { [path]: code }, courant: { [path]: fauxHash } }).resoudre(reference), /CSP/);
  const directives = code.replace("default-src 'none'", "default-src *");
  await assert.rejects(lecteur({ registre, archive: { [path]: code }, courant: { [path]: directives } }).resoudre(reference), /différente/);
  for (const externe of ['<script src="autre.js"></script>', '<script type="module">import "./autre.js";</script>', '<script>import("./autre.js");</script>']) {
    const x = appliquerCsp(externe), r = structuredClone(registre); r.closures[0].sources[0].sha256LF = sha(x);
    await assert.rejects(lecteur({ registre: r, archive: { [path]: x } }).resoudre(reference));
  }
});

test("fermetures S6 : la fermeture réelle des 28 modules du cercle est contrôlée contre Git", async () => {
  const root = new URL("../../", import.meta.url), cwd = fileURLToPath(root);
  const audit = JSON.parse(await readFile(new URL("docs/experiences/fermeture-cercle-s6.proposition.json", root), "utf8"));
  const registre = { formatVersion: 1, closures: [{ id: "circle-runtime", version: 1, lifecycle: "archived", sourceRevision: audit.sourceRevision, kind: "es-modules", roots: audit.roots,
    sources: audit.modules.map(m => ({ path: m.path, format: "module-data", sha256LF: m.sha256LF, imports: m.imports })), adoption }] };
  const l = creerLecteurFermetures({ lireRegistre: async () => registre, lireCourant: p => readFile(new URL(p, root), "utf8"),
    lireRevision: async (r, p) => execFileSync("git", ["show", `${r}:${p}`], { cwd, encoding: "utf8" }) });
  // Le relevé historique précède les ancres du pilote : preuve d'archive, pas attestation du code courant.
  const f = await l.resoudre({ id: "circle-runtime", version: 1 }, { archiveOnly: true });
  assert.equal(f.paths.length, 28);
  assert.equal(f.adoption.status, "proposed");
});

test("fermetures S6 : le registre préparé résout les huit leçons ancrées à leur révision exacte", async () => {
  const root = new URL("../../", import.meta.url), cwd = fileURLToPath(root);
  const registre = JSON.parse(await readFile(new URL("experiences/fermetures-sources.json", root), "utf8"));
  const l = creerLecteurFermetures({ lireRegistre: async () => registre, lireCourant: p => readFile(new URL(p, root), "utf8"),
    lireRevision: async (r, p) => execFileSync("git", ["show", `${r}:${p}`], { cwd, encoding: "utf8" }) });
  const f = await l.resoudre({ id: "circle-runtime", version: 1 });
  assert.equal(f.sourceRevision, "91513bd0969e912a4d62a2e6a3c644d9e5870161");
  assert.equal(f.paths.length, 28);
  assert.equal(f.adoption.status, "proposed");
  assert.match(f.lire("src/pedagogy/lessons.js"), /experienceId: 'cercle-lecon-unite'/);
});

test("fermetures S6 : l'historique autorise l'archivage, refuse réactivation et réécriture de preuve adoptée", async () => {
  const initial = registrePour(), archive = structuredClone(initial); archive.closures[0].lifecycle = "archived";
  await verifierHistoireFermetures([initial], archive);
  await assert.rejects(verifierHistoireFermetures([initial, archive], initial), /réactivée/);
  const adopte = structuredClone(initial);
  adopte.closures[0].adoption = { ...adopte.closures[0].adoption, status: "adopted", revision };
  await verifierHistoireFermetures([initial], adopte);
  const autrePreuve = structuredClone(adopte); autrePreuve.closures[0].adoption.revision = "b".repeat(40);
  await assert.rejects(verifierHistoireFermetures([adopte], autrePreuve), /preuve adoptée/);
});
