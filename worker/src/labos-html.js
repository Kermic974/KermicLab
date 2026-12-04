import { defaultTreeAdapter, parse, parseFragment, serialize } from "parse5";

// Pont ajouté au HTML autonome, avant les scripts de la simulation. Il ne reçoit aucune donnée de profil.
export const PONT_LABO = String.raw`
(() => {
  if (window.parent === window) return;
  const accomplis = new Set();
  const envoyer = (action, infos = {}) => window.parent.postMessage({ type: "kermiclab:labo", v: 1, action, ...infos }, "*");
  window.KermicLabLabo = Object.freeze({
    reussir(jalon) {
      if (typeof jalon !== "string" || accomplis.has(jalon)) return;
      accomplis.add(jalon);
      envoyer("reussite", { jalon });
    }
  });
  let dernier = -Infinity;
  const activite = () => {
    const maintenant = Date.now();
    if (maintenant - dernier < 10000) return;
    dernier = maintenant;
    envoyer("activite");
  };
  for (const evenement of ["pointerdown", "keydown", "touchstart", "wheel"]) {
    window.addEventListener(evenement, activite, { capture: true, passive: true });
  }
  window.addEventListener("DOMContentLoaded", () => envoyer("pret"), { once: true });
})();
`;

const BALISE_PONT = `<script id="kermiclab-pont-labo">${PONT_LABO}</script>`;

export function brancherHtmlLabo(html, adaptateur = "") {
  // La CSP meta de la page doit précéder le pont.
  return html.replace(/<meta http-equiv="Content-Security-Policy" content="[^"]*">/i, (meta) =>
    meta + "\n" + BALISE_PONT + (adaptateur ? `\n<script>${adaptateur}</script>` : ""));
}

const BALISES_REFUSEES = new Set(["base", "frame", "iframe", "object", "embed", "link"]);
const ATTRIBUTS_REFUSES = new Set(["action", "formaction", "ping", "srcdoc", "srcset"]);
const ATTRIBUTS_URL = new Set(["href", "src", "poster", "data", "background"]);
const META_REMPLACEES = new Set(["content-security-policy", "content-type"]);
// La sérialisation HTML parcourt récursivement l'arbre.
const PROFONDEUR_MAX = 256;
const SCRIPT_REFUSE = /\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts|eval)\s*\(|\bnew\s+Function\s*\(/;
const lireAttribut = (noeud, nom) => noeud.attrs.find((attribut) => attribut.name === nom)?.value;
const contenu = (noeud) => noeud.childNodes.map((enfant) => enfant.value ?? "").join("");
const urlAutonome = (valeur) => /^(#|data:)/i.test(valeur.trim());

const octets = new TextEncoder();
async function hashScript(contenu) {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", octets.encode(contenu)));
  return `'sha256-${btoa(String.fromCharCode(...hash))}'`;
}

function cssAutonome(css) {
  const references = /@import\b|\burl\(/gi;
  for (let reference; (reference = references.exec(css));) {
    if (reference[0][0] === "@") return false;
    const fin = css.indexOf(")", references.lastIndex);
    if (fin === -1) return false;
    const valeur = css.slice(references.lastIndex, fin).trim().replace(/^['"]|['"]$/g, "");
    if (!urlAutonome(valeur)) return false;
    references.lastIndex = fin + 1;
  }
  return true;
}

function verifierElement(noeud) {
  const { tagName, attrs } = noeud;
  const equivalence = tagName === "meta" ? lireAttribut(noeud, "http-equiv")?.trim().toLowerCase() : undefined;
  if (BALISES_REFUSEES.has(tagName) || equivalence === "refresh" || attrs.some(({ name }) => name.startsWith("on"))) {
    return "labo-html-balise";
  }
  if (tagName === "script" && attrs.some(({ name }) => name === "src" || name === "nonce")) return "labo-html-script";
  if (attrs.some(({ name, value }) => ATTRIBUTS_REFUSES.has(name) || (ATTRIBUTS_URL.has(name) && !urlAutonome(value))) ||
      !cssAutonome(lireAttribut(noeud, "style") ?? "") || (tagName === "style" && !cssAutonome(contenu(noeud)))) {
    return "labo-html-ressource";
  }
  if (tagName === "script" && SCRIPT_REFUSE.test(contenu(noeud))) return "labo-html-script";
  return null;
}

function lireDocument(document, tete) {
  const scripts = [], textes = [], metadonneesRemplacees = [];
  const parcours = [{ noeud: document, profondeur: 0 }];
  let viewport = false;
  while (parcours.length) {
    const { noeud, profondeur } = parcours.pop();
    if (profondeur > PROFONDEUR_MAX) return { erreur: "labo-html-document" };
    if (noeud.nodeName === "#text") textes.push(noeud.value);
    if (noeud.tagName) {
      const erreur = verifierElement(noeud);
      if (erreur) return { erreur };
      if (noeud.tagName === "script") {
        if (lireAttribut(noeud, "id") === "kermiclab-meta") metadonneesRemplacees.push(noeud);
        else scripts.push(contenu(noeud));
        if (scripts.length > 48) return { erreur: "labo-html-script" };
        continue;
      }
      if (noeud.tagName === "style") continue;
      if (noeud.tagName === "meta") {
        const equivalence = lireAttribut(noeud, "http-equiv")?.trim().toLowerCase();
        if (lireAttribut(noeud, "charset") !== undefined || META_REMPLACEES.has(equivalence)) metadonneesRemplacees.push(noeud);
        if (noeud.parentNode === tete && lireAttribut(noeud, "name")?.trim().toLowerCase() === "viewport") viewport = true;
      }
    }
    const enfants = noeud.content?.childNodes ?? noeud.childNodes ?? [];
    for (let i = enfants.length - 1; i >= 0; i--) {
      parcours.push({ noeud: enfants[i], profondeur: profondeur + 1 });
    }
  }
  return { scripts, texte: textes.join(" "), metadonneesRemplacees, viewport };
}

/**
 * L'import accepte un document HTML autonome en UTF-8. Les vérifications renvoient des diagnostics
 * d'auteur. La CSP HTTP et le bac à sable assurent l'isolation effective du document publié.
 */
export async function integrerHtmlLabo(source, fiche) {
  if (source.includes("\0")) return { erreur: "labo-html-document" };
  const document = parse(source);
  const html = document.childNodes.find(({ tagName }) => tagName === "html");
  const tete = html?.childNodes.find(({ tagName }) => tagName === "head");
  if (!tete || !html.childNodes.some(({ tagName }) => tagName === "body") ||
      !document.childNodes.some(({ nodeName, name }) => nodeName === "#documentType" && name === "html")) {
    return { erreur: "labo-html-document" };
  }
  const donnees = lireDocument(document, tete);
  if (donnees.erreur) return { erreur: donnees.erreur };
  const hashes = await Promise.all([...new Set([PONT_LABO, ...donnees.scripts])].map(hashScript));
  const csp = `default-src 'none'; script-src ${hashes.join(" ")}; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'`;
  const viewport = donnees.viewport ? "" : '<meta name="viewport" content="width=device-width, initial-scale=1">';
  const date = new Date().toISOString().slice(0, 10);
  const langue = lireAttribut(html, "lang")?.trim().match(/^([a-z]{2})(?:-|$)/i)?.[1].toLowerCase() ?? "fr";
  const meta = JSON.stringify({ id: fiche.id, titre: fiche.nom, sujet: fiche.categorie, version: "1.0.0", date, langue, onglets: ["application"] })
    .replaceAll("<", "\\u003c");
  const ajout = parseFragment(tete, `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}">${viewport}` +
    `<script type="application/json" id="kermiclab-meta">${meta}</script>${BALISE_PONT}`);
  for (const noeud of donnees.metadonneesRemplacees) defaultTreeAdapter.detachNode(noeud);
  const premier = tete.childNodes[0];
  for (const noeud of [...ajout.childNodes]) {
    defaultTreeAdapter.detachNode(noeud);
    if (premier) defaultTreeAdapter.insertBefore(tete, noeud, premier);
    else defaultTreeAdapter.appendChild(tete, noeud);
  }
  return { html: serialize(document), csp, texte: donnees.texte };
}
