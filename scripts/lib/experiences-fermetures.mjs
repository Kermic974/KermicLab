import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import Ajv2020 from "ajv/dist/2020.js";
import { parse as parseHTML } from "parse5";
import { parse as parseJS } from "acorn";
import { auditerDependancesModules } from "./experiences-dependances.mjs";
import { astCanonique } from "./experiences-adaptateurs.mjs";
import { appliquerCsp } from "./catalogue.mjs";

const empreinte = code => createHash("sha256").update(code).digest("hex");
let contrats;
async function chargerContrats() {
  contrats ||= (async () => {
    const schema = JSON.parse(await readFile(new URL("../../experiences/schemas/source-closures.schema.json", import.meta.url), "utf8"));
    // Les propriétés conditionnellement requises sont définies dans le parent, comme les contrats S6 communs.
    const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false });
    ajv.addSchema(schema);
    return { registre: ajv.getSchema(schema.$id), reference: ajv.compile({ $ref: schema.$id + "#/$defs/reference" }) };
  })();
  return contrats;
}

/** Valide le registre, pas une approbation humaine : proposed reste explicitement non publiable. */
export async function verifierRegistreFermetures(registre) {
  const { registre: valider } = await chargerContrats();
  if (!valider(registre)) throw new Error("Registre de fermetures non conforme.");
  const cles = new Set();
  for (const c of registre.closures) {
    const cle = c.id + "@" + c.version;
    if (cles.has(cle)) throw new Error("Identité/version de fermeture dupliquée.");
    cles.add(cle);
    const paths = new Set(c.sources.map(s => s.path));
    if (paths.size !== c.sources.length || !c.roots.every(p => paths.has(p)) ||
        !c.sources.every(s => s.imports.every(p => paths.has(p)))) throw new Error("Graphe de fermeture incomplet ou dupliqué.");
    if (c.kind === "es-modules" && c.sources.some(s => s.format !== "module-data" || !/\.m?js$/.test(s.path)))
      throw new Error("Format incompatible avec les modules ES.");
    if (c.kind === "standalone-html" && (c.sources.length !== 1 || c.roots.length !== 1 ||
        c.sources[0].format !== "html" || !c.sources[0].path.endsWith(".html") || c.sources[0].imports.length))
      throw new Error("Fermeture HTML autonome incompatible.");
  }
  return registre;
}

/** Une identité/version déjà enregistrée conserve sa préparation et ses preuves adoptées. */
export async function verifierHistoireFermetures(etats, registre) {
  const connus = new Map();
  let avant = new Map();
  const physique = c => ({ id: c.id, version: c.version, sourceRevision: c.sourceRevision, kind: c.kind,
    roots: [...c.roots].sort(), sources: c.sources.map(s => ({ ...s, imports: [...s.imports].sort() }))
      .sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0) });
  for (const r of [...etats, registre]) {
    await verifierRegistreFermetures(r);
    const courant = new Map();
    for (const c of r.closures) {
      const cle = c.id + "@" + c.version, ancien = connus.get(cle);
      if (ancien && (!isDeepStrictEqual(physique(ancien), physique(c)) ||
          (ancien.lifecycle === "archived" && c.lifecycle !== "archived") ||
          (ancien.adoption.status === "adopted" && !isDeepStrictEqual(ancien.adoption, c.adoption))))
        throw new Error("Fermeture réécrite, réactivée ou preuve adoptée modifiée sous la même identité/version.");
      courant.set(cle, c); connus.set(cle, c);
    }
    for (const cle of avant.keys()) if (!courant.has(cle)) throw new Error("Fermeture historique supprimée du registre.");
    avant = courant;
  }
}

function signatureHTML(code) {
  if (appliquerCsp(code) !== code) throw new Error("Hashes CSP de la page incohérents.");
  const dom = parseHTML(code, { onParseError(e) { if (e.code === "duplicate-attribute") throw new Error("Attribut ambigu."); } });
  function astSansChargement(n) {
    if (!n || typeof n !== "object") return;
    if (n.type === "ImportExpression" || n.type === "ImportDeclaration" ||
        ((n.type === "ExportNamedDeclaration" || n.type === "ExportAllDeclaration") && n.source) ||
        (n.type === "CallExpression" && n.callee.type === "Identifier" && ["require", "eval", "Function"].includes(n.callee.name)))
      throw new Error("Dépendance hors de la page autonome.");
    for (const v of Object.values(n)) if (Array.isArray(v)) v.forEach(astSansChargement); else if (v && typeof v === "object") astSansChargement(v);
  }
  function description(n) {
    let attrs = [...(n.attrs || [])].sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
    const attributs = new Map(attrs.map(a => [a.name, a.value]));
    if (n.tagName === "meta" && attributs.get("http-equiv")?.toLowerCase() === "content-security-policy")
      attrs = attrs.map(a => a.name === "content" ? { ...a, value: a.value.replace(/'sha256-[A-Za-z0-9+/=]+'/g, "'sha256-VERIFIE'") } : a);
    const src = attributs.get("src");
    if ((n.tagName === "script" && src !== undefined) ||
        (["img", "iframe", "audio", "video", "source"].includes(n.tagName) && src && !src.startsWith("data:")) ||
        (n.tagName === "link" && (attributs.get("rel") || "").split(/\s+/).includes("stylesheet")))
      throw new Error("Ressource externe à la page autonome.");
    if (n.tagName === "script") {
      const type = attributs.get("type"), texte = (n.childNodes || []).map(c => c.value || "").join("");
      if (type === "application/json") return { tag: "script", attrs, contenu: JSON.parse(texte) };
      if ([undefined, "module", "text/javascript", "application/javascript"].includes(type)) {
        const ast = parseJS(texte, { ecmaVersion: 2022, sourceType: type === "module" ? "module" : "script" });
        astSansChargement(ast);
        return { tag: "script", attrs, ast: astCanonique(ast) };
      }
      return { tag: "script", attrs, texte };
    }
    if (n.nodeName === "#comment") return null;
    if (n.nodeName === "#text") return n.value;
    return { tag: n.tagName || n.nodeName, attrs, enfants: [...(n.childNodes || []), ...(n.content ? [n.content] : [])].map(description).filter(v => v !== null) };
  }
  return empreinte(JSON.stringify(description(dom)));
}

/** Les lectures sont injectées et bornées par le registre ; aucune source n'est importée ou exécutée. */
export function creerLecteurFermetures({ lireRegistre, lireCourant, lireRevision }) {
  let registre;
  const cache = new Map();
  async function resoudre(reference, { archiveOnly = false } = {}) {
    const { reference: validerRef } = await chargerContrats();
    if (!validerRef(reference) || typeof archiveOnly !== "boolean") throw new Error("Référence exacte de fermeture requise.");
    registre ||= Promise.resolve().then(lireRegistre).then(verifierRegistreFermetures).then(r => structuredClone(r));
    const r = await registre, c = r.closures.find(c => c.id === reference.id && c.version === reference.version);
    if (!c) throw new Error("Fermeture inconnue.");
    if (c.lifecycle === "archived" && !archiveOnly) throw new Error("Fermeture archivée : mode d'archive explicite requis.");
    const cle = c.id + "@" + c.version + ":" + archiveOnly;
    if (!cache.has(cle)) cache.set(cle, (async () => {
      const archives = new Map();
      for (const s of c.sources) {
        const texte = await lireRevision(c.sourceRevision, s.path);
        if (typeof texte !== "string" || empreinte(texte.replace(/\r\n/g, "\n")) !== s.sha256LF) throw new Error("Archive de source absente ou empreinte incorrecte.");
        archives.set(s.path, texte);
      }
      let structure;
      if (c.kind === "es-modules") {
        const cheminsAutorises = c.sources.map(s => s.path);
        const passe = lire => auditerDependancesModules({ racines: c.roots, cheminsAutorises, lire });
        const ancienne = await passe(p => archives.get(p));
        if (ancienne.modules.length !== c.sources.length || !c.sources.every(s =>
          isDeepStrictEqual([...s.imports].sort(), ancienne.modules.find(m => m.path === s.path)?.imports)))
          throw new Error("Imports déclarés différents du graphe préparé réel.");
        if (!archiveOnly && (await passe(lireCourant)).closureSha256 !== ancienne.closureSha256)
          throw new Error("Règle ou dépendance courante différente de la fermeture figée.");
        structure = ancienne.closureSha256;
      } else {
        const s = c.sources[0];
        structure = signatureHTML(archives.get(s.path));
        if (!archiveOnly && signatureHTML(await lireCourant(s.path)) !== structure)
          throw new Error("Page courante différente de la fermeture figée.");
      }
      const signature = empreinte(JSON.stringify({ id: c.id, version: c.version, sourceRevision: c.sourceRevision, kind: c.kind, roots: [...c.roots].sort(), structure }));
      return { reference: { id: c.id, version: c.version }, sourceRevision: c.sourceRevision, kind: c.kind,
        signature, lifecycle: c.lifecycle, adoption: structuredClone(c.adoption), paths: c.sources.map(s => s.path),
        lire(path) { if (!archives.has(path)) throw new Error("Source hors de la fermeture."); return archives.get(path); } };
    })());
    // Ne pas exposer la Map interne ni permettre au consommateur de changer le résultat mis en cache.
    const resultat = await cache.get(cle);
    return { ...resultat, reference: { ...resultat.reference }, adoption: structuredClone(resultat.adoption), paths: [...resultat.paths] };
  }
  return { resoudre };
}
