import { parse as analyserHTML } from "parse5";
import { parse as analyserJS } from "acorn";
import { createHash } from "node:crypto";
import { estChampAncre, valeurAncreValide } from "./ancres-json.mjs";

const ANCRE = /^[a-zA-Z][a-zA-Z0-9._:-]*(?![\s\S])/;
const empreinte = v => createHash("sha256").update(JSON.stringify(v)).digest("hex");
const objet = v => v !== null && typeof v === "object" && !Array.isArray(v);
const champsPedagogiques = new Set(["intro", "memo", "paragraphes", "aRetenir", "histoire", "conclusion", "titre", "description", "conseil",
  "title", "text", "texte", "retenir", "task", "check", "start", "opts", "question", "q", "explication", "pourquoi", "solution", "indices", "indice", "consigne", "fen", "etapes", "pieges",
  "actions", "constraints", "parameters", "interactions", "limits", "successCriteria", "libelle", "rendu", "TAILLE", "NIVEAUX", "creerPartie", "deplacer", "peutBouger"]);

/** Canonicalise un AST, pas du code exécuté. L'ordre des instructions/tableaux est conservé. */
export function astCanonique(v) {
  if (Array.isArray(v)) return v.map(astCanonique);
  if (typeof v === "number" && !Number.isFinite(v)) throw new Error("Nombre AST non fini.");
  if (!objet(v)) return typeof v === "bigint" ? { bigint: String(v) } : v;
  return Object.fromEntries(Object.keys(v).filter(k => !["start", "end", "loc", "range", "raw"].includes(k))
    .sort().map(k => [k, astCanonique(v[k])]));
}

function ajouter(index, ancre, valeur) {
  if (typeof ancre !== "string" || !ANCRE.test(ancre) || index.has(ancre)) throw new Error("Ancre source invalide ou dupliquée.");
  index.set(ancre, valeur);
}

function ajouterUnite(index, ancre, valeur) {
  for (const [champ, contenu] of Object.entries(valeur)) if (estChampAncre(champ) && !valeurAncreValide(champ, contenu)) throw new Error("Identité de source invalide.");
  ajouter(index, ancre, valeur);
  for (const [champ, contenu] of Object.entries(valeur)) if (champsPedagogiques.has(champ)) ajouter(index, ancre + ":" + champ, contenu);
}

export function indexerDonneesJSON(valeur, index = new Map()) {
  const pile = [valeur];
  while (pile.length) {
    const n = pile.pop();
    if (n === null || typeof n !== "object") continue;
    if (!Array.isArray(n) && Object.hasOwn(n, "experienceId")) ajouterUnite(index, n.experienceId, n);
    pile.push(...Object.values(n));
  }
  return index;
}

function parcourirAST(ast, visiter) {
  const pile = [ast];
  while (pile.length) {
    const n = pile.pop();
    if (!objet(n)) continue;
    visiter(n);
    for (const v of Object.values(n)) {
      if (Array.isArray(v)) pile.push(...v);
      else if (objet(v)) pile.push(v);
    }
  }
}

const clePropriete = p => p.type === "Property" && !p.computed && p.kind === "init"
  ? (p.key.type === "Identifier" ? p.key.name : p.key.type === "Literal" ? p.key.value : null) : null;

/** Ne résout aucun import et n'appelle aucune expression de la source. */
export function indexerJavaScript(code, { module = true, reglesNommees = module, exportsNommes = module, prefixeRegles = "" } = {}) {
  const ast = analyserJS(code, { ecmaVersion: 2022, sourceType: module ? "module" : "script" });
  const contexte = empreinte(astCanonique(ast));
  const index = new Map();
  function donnees(n) {
    if (n.type === "Literal" && !n.regex && !Object.hasOwn(n, "bigint")) {
      if (typeof n.value === "number" && !Number.isFinite(n.value)) throw new Error("Nombre source non fini.");
      return n.value;
    }
    if (n.type === "ArrayExpression" && n.elements.every(Boolean)) return n.elements.map(donnees);
    if (n.type === "ObjectExpression") {
      const paires = [];
      const cles = new Set();
      for (const p of n.properties) {
        const cle = clePropriete(p);
        if (typeof cle !== "string" || ["__proto__", "constructor", "prototype"].includes(cle) || cles.has(cle))
          throw new Error("Objet source non déclaratif ou propriété ambiguë.");
        cles.add(cle);
        paires.push([cle, donnees(p.value)]);
      }
      return Object.fromEntries(paires);
    }
    if (n.type === "UnaryExpression" && ["+", "-"].includes(n.operator) && n.argument.type === "Literal" && typeof n.argument.value === "number")
      return n.operator === "-" ? -n.argument.value : n.argument.value;
    if (n.type === "BinaryExpression" && n.operator === "+") {
      const a = donnees(n.left), b = donnees(n.right);
      if ((typeof a === "string" && typeof b === "string") || (typeof a === "number" && typeof b === "number" && Number.isFinite(a + b))) return a + b;
    }
    // Métadonnée de source seulement : le runtime garde la règle, le lecteur ne la transforme pas en correction.
    return { preparedExpression: { kind: n.type, sha256: empreinte(astCanonique(n)), contextSha256: contexte } };
  }
  parcourirAST(ast, n => {
    if (n.type !== "ObjectExpression") return;
    const ancres = n.properties.filter(p => clePropriete(p) === "experienceId");
    if (!ancres.length) return;
    if (ancres.length !== 1 || ancres[0].value.type !== "Literal" || typeof ancres[0].value.value !== "string") throw new Error("Ancre JavaScript non littérale ou dupliquée.");
    const valeur = donnees(n);
    // Le lab existant appelle ces champs q/pourquoi. L'alias lit ces mêmes valeurs, sans inventer de corrigé.
    const normalisee = typeof valeur.q === "string" && Array.isArray(valeur.choix) && Number.isInteger(valeur.bonne) && typeof valeur.pourquoi === "string"
      ? { ...valeur, type: "qcm", question: valeur.q, explication: valeur.pourquoi } : valeur;
    ajouterUnite(index, ancres[0].value.value, normalisee);
  });
  // API préparée d'un module : noms d'exports explicites, sans invoquer leur fonction.
  // Les scripts inline ne gagnent pas d'ancres implicites sur leurs variables locales.
  function ajouterRegle(ancre, n) {
    // Un identifiant JavaScript peut sortir de la grammaire S6 ($, Unicode) : aucun alias fabriqué.
    if (ANCRE.test(prefixeRegles + ancre)) ajouter(index, prefixeRegles + ancre, donnees(n));
  }
  if (module && exportsNommes) for (const instruction of ast.body) {
    if (instruction.type !== "ExportNamedDeclaration" || !instruction.declaration) continue;
    const declaration = instruction.declaration;
    if (declaration.type === "FunctionDeclaration" && declaration.id)
      ajouterRegle("export:" + declaration.id.name, declaration);
    else if (declaration.type === "VariableDeclaration") for (const v of declaration.declarations)
      if (v.id.type === "Identifier" && v.init) ajouterRegle("export:" + v.id.name, v.init);
  }
  if (reglesNommees) {
    function regles(n, parents = [], parent = null) {
      if (!objet(n)) return;
      if (n.type === "FunctionDeclaration" && n.id) {
        const chemin = [...parents, n.id.name];
        ajouterRegle("function:" + chemin.join(":"), n);
        regles(n.body, chemin, n);
        return;
      }
      if (n.type === "VariableDeclarator" && n.id.type === "Identifier" &&
          ["ArrowFunctionExpression", "FunctionExpression"].includes(n.init?.type)) {
        const chemin = [...parents, n.id.name];
        ajouterRegle("binding:" + chemin.join(":"), n.init);
        regles(n.init.body, chemin, n.init);
        return;
      }
      if (["ArrowFunctionExpression", "FunctionExpression"].includes(n.type)) {
        // Le wrapper IIFE racine est identifié par le module/script. Aucun chemin pour un callback anonyme.
        if (!parents.length && parent?.type === "CallExpression" && parent.callee === n) regles(n.body, parents, n);
        return;
      }
      for (const valeur of Object.values(n)) {
        if (Array.isArray(valeur)) for (const enfant of valeur) regles(enfant, parents, n);
        else if (objet(valeur)) regles(valeur, parents, n);
      }
    }
    regles(ast);
  }
  return index;
}

/** Indexe le DOM parsé et les objets explicitement ancrés des scripts inline, sans DOM actif. */
export function indexerHTML(code) {
  const index = new Map();
  const document = analyserHTML(code, { onParseError(e) { if (e.code === "duplicate-attribute") throw new Error("Attribut HTML dupliqué."); } });
  const pile = [document];
  const ids = new Set();
  function description(n) {
    if (n.nodeName === "#text") return n.value;
    if (["script", "style"].includes(n.tagName)) return { tag: n.tagName, preparedSourceSha256: empreinte((n.childNodes || []).map(c => c.value || "").join("")) };
    return { tag: n.tagName || n.nodeName, attributes: Object.fromEntries((n.attrs || []).map(a => [a.name, a.value])),
      children: (n.content?.childNodes || n.childNodes || []).filter(c => c.nodeName !== "#comment").map(description) };
  }
  while (pile.length) {
    const n = pile.pop();
    const attrs = new Map((n.attrs || []).map(a => [a.name, a.value]));
    const id = attrs.get("id");
    if (id !== undefined) {
      if (ids.has(id)) throw new Error("ID HTML dupliqué.");
      ids.add(id);
    }
    const ancres = [...new Set([id, attrs.get("data-experience-id")].filter(v => v !== undefined))];
    for (const ancre of ancres) {
      if (ancre === id && !ANCRE.test(ancre)) continue; // ID HTML valide mais hors de la grammaire des références S6.
      ajouter(index, ancre, description(n));
    }
    if (n.tagName === "script" && attrs.get("type") === "application/json") {
      indexerDonneesJSON(JSON.parse((n.childNodes || []).map(c => c.value || "").join("")), index);
    }
    if (n.tagName === "script" && !attrs.has("src") && [undefined, "text/javascript", "application/javascript", "module"].includes(attrs.get("type"))) {
      const js = (n.childNodes || []).map(c => c.value || "").join("");
      const ancreScript = attrs.get("data-experience-id") || id;
      const nomme = typeof ancreScript === "string" && ANCRE.test(ancreScript);
      for (const [ancre, valeur] of indexerJavaScript(js, { module: attrs.get("type") === "module", reglesNommees: nomme,
        exportsNommes: nomme, prefixeRegles: nomme ? "script:" + ancreScript + ":" : "" })) ajouter(index, ancre, valeur);
    }
    pile.push(...(n.childNodes || []));
    if (n.content) pile.push(n.content);
  }
  return index;
}

/** Cache par chemin ET contenu : chaque lecteur courant/historique possède sa propre instance. */
export function creerAdaptateursSources() {
  const cache = new Map();
  const adaptateur = format => (code, ref) => {
    const cle = format + ":" + ref.path;
    let entree = cache.get(cle);
    if (!entree || entree.code !== code) {
      entree = { code, index: format === "html" ? indexerHTML(code) : indexerJavaScript(code) };
      cache.set(cle, entree);
    }
    return entree.index.get(ref.anchor);
  };
  return { html: adaptateur("html"), "module-data": adaptateur("module-data") };
}
