import { isDeepStrictEqual } from "node:util";
import { parse as analyserJS } from "acorn";
import { parse as analyserHTML } from "parse5";
import { astCanonique } from "./experiences-adaptateurs.mjs";
import { seulementAjoutsAncresJSON, estChampAncre, valeurAncreValide } from "./ancres-json.mjs";
import { appliquerCsp } from "./catalogue.mjs";

const lf = v => v.replace(/\r\n/g, "\n");
const cle = p => p.type === "Property" && !p.computed && p.kind === "init"
  ? (p.key.type === "Identifier" ? p.key.name : p.key.type === "Literal" ? p.key.value : null) : null;

function retirerAncresAST(ast, interdire) {
  if (Array.isArray(ast)) return ast.map(n => retirerAncresAST(n, interdire));
  if (ast === null || typeof ast !== "object") return ast;
  if (ast.type === "ObjectExpression") {
    const ancres = ast.properties.filter(p => estChampAncre(cle(p)));
    if (interdire && ancres.length) throw new Error("La source initiale contient déjà des ancres : comparaison additionnelle requise.");
    const vues = new Set();
    for (const p of ancres) {
      const k = cle(p);
      if (vues.has(k) || p.value.type !== "Literal" || !valeurAncreValide(k, p.value.value)) throw new Error("Ancre ajoutée invalide.");
      vues.add(k);
    }
    ast = { ...ast, properties: ast.properties.filter(p => !estChampAncre(cle(p))) };
  }
  return Object.fromEntries(Object.entries(ast).map(([k, v]) => [k, retirerAncresAST(v, interdire)]));
}

function jsCanonique(code, module, initial) {
  return astCanonique(retirerAncresAST(analyserJS(code, { ecmaVersion: 2022, sourceType: module ? "module" : "script" }), initial));
}

export function seulementAjoutsAncresJS(avant, apres, module = true) {
  try { return isDeepStrictEqual(jsCanonique(avant, module, true), jsCanonique(apres, module, false)); }
  catch { return false; }
}

function nettoyerJSON(v, initial) {
  if (Array.isArray(v)) return v.map(x => nettoyerJSON(x, initial));
  if (v === null || typeof v !== "object") return v;
  const paires = [];
  for (const [k, x] of Object.entries(v)) {
    if (estChampAncre(k)) {
      if (initial || !valeurAncreValide(k, x)) throw new Error("Métadonnée technique non additionnelle.");
    } else paires.push([k, nettoyerJSON(x, initial)]);
  }
  return Object.fromEntries(paires);
}

function htmlCanonique(code, initial) {
  const doc = analyserHTML(code, { onParseError(e) { if (e.code === "duplicate-attribute") throw new Error("HTML ambigu."); } });
  function node(n) {
    const attributs = new Map((n.attrs || []).map(a => [a.name, a.value]));
    const technique = attributs.get("data-experience-id");
    if (technique !== undefined) {
      if (initial || !valeurAncreValide("experienceId", technique)) throw new Error("Ancre HTML non additionnelle.");
      attributs.delete("data-experience-id");
    }
    if (n.tagName === "meta" && attributs.get("http-equiv")?.toLowerCase() === "content-security-policy") {
      // Seuls les hashes script-src recalculés peuvent différer, jamais les autres directives.
      attributs.set("content", attributs.get("content").replace(/(script-src\s+)[^;]*/, "$1HASHES_RECALCULES"));
    }
    let enfants;
    if (n.tagName === "script") {
      const contenu = (n.childNodes || []).map(c => c.value || "").join("");
      if (attributs.get("type") === "application/json") enfants = nettoyerJSON(JSON.parse(contenu), initial);
      else if ([undefined, "module", "text/javascript", "application/javascript"].includes(attributs.get("type"))) enfants = jsCanonique(contenu, attributs.get("type") === "module", initial);
      else enfants = contenu;
    } else enfants = (n.childNodes || []).map(node);
    return { nom: n.nodeName, texte: n.value ?? null, attributs: [...attributs].sort(([a], [b]) => a.localeCompare(b)), enfants,
      ...(n.content ? { contenu: node(n.content) } : {}) };
  }
  return node(doc);
}

/** Preuve limitée à l'annexe de migration : ni contenu ni ordre ni règle ne sont changés. */
export function sourceHistoriqueConservee(path, avant, apres) {
  avant = lf(avant); apres = lf(apres);
  if (avant === apres) return true;
  try {
    if (path.endsWith(".json")) return seulementAjoutsAncresJSON(avant, apres);
    if (/\.m?js$/.test(path)) return seulementAjoutsAncresJS(avant, apres);
    if (path.endsWith(".html")) {
      if (appliquerCsp(apres) !== apres) return false; // aucun hash périmé ou ajout de source externe masqué.
      return isDeepStrictEqual(htmlCanonique(avant, true), htmlCanonique(apres, false));
    }
    return false;
  } catch { return false; }
}
