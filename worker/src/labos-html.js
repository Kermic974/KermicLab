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

const DEBUT_HEAD = /<head\b[^>]*>/i;
const BALISE_PONT = `<script id="kermiclab-pont-labo">${PONT_LABO}</script>`;

export function brancherHtmlLabo(html, adaptateur = "") {
  // La CSP meta de la page doit précéder le pont.
  return html.replace(/<meta http-equiv="Content-Security-Policy" content="[^"]*">/i, (meta) =>
    meta + "\n" + BALISE_PONT + (adaptateur ? `\n<script>${adaptateur}</script>` : ""));
}

const RE_META_CSP = /<meta\b(?=[^>]*\bhttp-equiv\s*=\s*(?:"content-security-policy"|'content-security-policy'|content-security-policy(?=\s|\/?>)))[^>]*>/gi;
const RE_SCRIPT = /<script\b((?:"[^"]*"|'[^']*'|[^'">])*)>([\s\S]*?)<\/script\s*>/gi;
const RE_META_CHARSET = /<meta\b[^>]*\bcharset\s*=[^>]*>/gi;
const RE_DOCUMENT = /^\s*<!doctype\s+html\s*>\s*(?:<!--[\s\S]*?-->\s*)*<html\b[^>]*>\s*<head\b[^>]*>[\s\S]*?<\/head\s*>\s*<body(?:\s[^>]*)?>[\s\S]*<\/body\s*>\s*<\/html\s*>\s*$/i;
const RE_ATTRIBUTS_CONTROLES = /\s(href|src|srcset|poster|xlink:href|action|formaction|ping|srcdoc|data)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
const META_LABO = /\bid\s*=\s*["']?kermiclab-meta(?=["'\s]|$)/i;
const RE_STYLES = /<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi;

const octets = new TextEncoder();
async function hashScript(contenu) {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", octets.encode(contenu)));
  return `'sha256-${btoa(String.fromCharCode(...hash))}'`;
}

/**
 * L'import accepte un document HTML autonome en UTF-8. Les vérifications renvoient des diagnostics
 * d'auteur. La CSP HTTP et le bac à sable assurent l'isolation effective du document publié.
 */
export async function integrerHtmlLabo(source, fiche) {
  const html = source.replace(/\r\n?/g, "\n");
  if (!RE_DOCUMENT.test(html) || html.includes("\0")) return { erreur: "labo-html-document" };
  const scripts = [...html.matchAll(RE_SCRIPT)];
  if (scripts.length > 48 || scripts.some(([, a]) => /\b(?:src|nonce)\s*=/i.test(a))) return { erreur: "labo-html-script" };
  const balisage = html.replace(RE_SCRIPT, "").replace(RE_STYLES, "").replace(/<!--[\s\S]*?-->/g, "");
  if (/<(?:base|frame|iframe|object|embed|link)\b/i.test(balisage) ||
      /<meta\b[^>]*\bhttp-equiv\s*=\s*["']?refresh\b/i.test(balisage) ||
      /<[a-z][^>]*\son[a-z]+\s*=/i.test(balisage)) return { erreur: "labo-html-balise" };
  for (const [, attr, double, simple, nu] of balisage.matchAll(RE_ATTRIBUTS_CONTROLES)) {
    const valeur = (double ?? simple ?? nu).trim();
    if (["action", "formaction", "ping", "srcdoc", "srcset"].includes(attr.toLowerCase()) ||
        (!valeur.startsWith("#") && !valeur.startsWith("data:"))) return { erreur: "labo-html-ressource" };
  }
  const styles = [...html.matchAll(RE_STYLES)].map(([, css]) => css).join("\n");
  const urls = [...styles.matchAll(/\burl\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/gi)];
  if (/@import\s/i.test(styles) || urls.some(([, a, b, c]) => !/^(data:|#)/i.test((a ?? b ?? c).trim()))) {
    return { erreur: "labo-html-ressource" };
  }
  if (/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts|eval)\s*\(|\bnew\s+Function\s*\(/.test(html)) {
    return { erreur: "labo-html-script" };
  }
  const codes = scripts.filter(([, attributs]) => !META_LABO.test(attributs)).map(([, , code]) => code);
  const hashes = await Promise.all([...new Set([PONT_LABO, ...codes])].map(hashScript));
  const csp = `default-src 'none'; script-src ${hashes.join(" ")}; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'`;
  const viewport = /<meta\b[^>]*\bname\s*=\s*["']?viewport\b/i.test(balisage) ? "" :
    '<meta name="viewport" content="width=device-width, initial-scale=1">';
  const date = new Date().toISOString().slice(0, 10);
  const langue = html.match(/<html\b[^>]*\blang\s*=\s*["']?([a-z]{2})(?=["'\s>-])/i)?.[1].toLowerCase() ?? "fr";
  const meta = JSON.stringify({ id: fiche.id, titre: fiche.nom, sujet: fiche.categorie, version: "1.0.0", date, langue, onglets: ["application"] })
    .replaceAll("<", "\\u003c");
  const separateur = new RegExp(`(?:${RE_SCRIPT.source})|(?:${RE_META_CSP.source})|(?:${RE_META_CHARSET.source})`, "gi");
  const nettoye = html.replace(separateur, (tout, attributs) => attributs !== undefined && !META_LABO.test(attributs) ? tout : "");
  const integre = nettoye.replace(DEBUT_HEAD, (head) => `${head}<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}">${viewport}` +
    `<script type="application/json" id="kermiclab-meta">${meta}</script>${BALISE_PONT}`);
  return { html: integre, csp, texte: balisage.replace(/<[^>]*>/g, " ") };
}
