import { CATEGORIES_LABOS, LABOS_RETIRES, TAILLE_MAX_HTML_LABO, idLaboValide, texteEditoLabo, validerQuizLabo } from "../../web/labos.js";
import { LABS } from "./generated/labs.js";
import { integrerHtmlLabo } from "./labos-html.js";
import { pseudonymiser } from "./pseudonymisation.js";

const PREFIXE = "/api/labos";
const REVISION = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const TAILLE_MAX_CORPS = 2 * TAILLE_MAX_HTML_LABO + 8192;
const ENCODEUR = new TextEncoder();
const ID_RESERVE = ["mini-cercle", ...LABOS_RETIRES];

export const estRouteLabos = (chemin) => chemin === PREFIXE || chemin.startsWith(`${PREFIXE}/`);

async function lireImport(requete) {
  if (!requete.headers.get("content-type")?.startsWith("application/json") || !requete.body) return { erreur: "json-invalide" };
  if (Number(requete.headers.get("content-length")) > TAILLE_MAX_CORPS) return { erreur: "labo-taille" };
  const lecteur = requete.body.getReader();
  const decodeur = new TextDecoder("utf-8", { fatal: true });
  let taille = 0;
  const morceaux = [];
  try {
    while (true) {
      const { done, value } = await lecteur.read();
      if (done) break;
      taille += value.byteLength;
      if (taille > TAILLE_MAX_CORPS) { await lecteur.cancel(); return { erreur: "labo-taille" }; }
      morceaux.push(decodeur.decode(value, { stream: true }));
    }
    return { corps: JSON.parse(morceaux.join("") + decodeur.decode()) };
  } catch {
    return { erreur: "json-invalide" };
  } finally { lecteur.releaseLock(); }
}

function ficheDe(ligne) {
  return { id: ligne.id, ...JSON.parse(ligne.fiche) };
}

export async function listerLabos(env, { admin = false } = {}) {
  const { results = [] } = await env.DB.prepare(admin
    ? "SELECT id, fiche, revision, publie FROM labos_importes ORDER BY id"
    : "SELECT id, fiche FROM labos_importes WHERE publie = 1 ORDER BY id").all();
  return results.map((ligne) => admin ? { ...ficheDe(ligne), revision: ligne.revision, publie: ligne.publie === 1 } : ficheDe(ligne));
}

export async function importerLabo(requete, env) {
  const { corps, erreur } = await lireImport(requete);
  if (erreur) return { statut: erreur === "labo-taille" ? 413 : 400, erreur };
  if (!corps || typeof corps !== "object") return { statut: 400, erreur: "corps-invalide" };
  const { id, categorie, html } = corps;
  const nom = texteEditoLabo(corps.nom, 120);
  const description = texteEditoLabo(corps.description, 300);
  const quiz = validerQuizLabo(corps.quiz);
  if (!idLaboValide(id) || Object.hasOwn(LABS, id) || ID_RESERVE.includes(id)) return { statut: 400, erreur: "labo-identifiant" };
  if (!CATEGORIES_LABOS.includes(categorie) || !nom || !description || !quiz || typeof html !== "string") {
    return { statut: 400, erreur: "labo-fiche" };
  }
  if (ENCODEUR.encode(html).length > TAILLE_MAX_HTML_LABO) return { statut: 413, erreur: "labo-taille" };
  const integration = await integrerHtmlLabo(html, { id, nom, categorie });
  if (integration.erreur) return { statut: 400, erreur: integration.erreur };
  if ([nom, description, quiz.question, ...quiz.choix, integration.texte].some((texte) => pseudonymiser(texte).total > 0)) {
    return { statut: 400, erreur: "donnees-personnelles" };
  }
  const revision = crypto.randomUUID();
  const fiche = JSON.stringify({ nom, description, categorie, quiz });
  const { meta } = await env.DB.prepare(`INSERT INTO labos_importes (id, fiche, html, csp, revision)
    VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET fiche = excluded.fiche, html = excluded.html,
    csp = excluded.csp, revision = excluded.revision WHERE labos_importes.publie = 0`)
    .bind(id, fiche, integration.html, integration.csp, revision).run();
  if (!meta.changes) return { statut: 409, erreur: "labo-publie" };
  return { statut: 201, id, revision };
}

export async function publierLabo(env, id, corps) {
  if (typeof corps?.publie !== "boolean" || typeof corps.revision !== "string" || !REVISION.test(corps.revision)) {
    return { statut: 400, erreur: "etat-invalide" };
  }
  const { meta } = await env.DB.prepare("UPDATE labos_importes SET publie = ? WHERE id = ? AND revision = ?")
    .bind(Number(corps.publie), id, corps.revision).run();
  if (!meta.changes) return { statut: 409, erreur: "labo-revision" };
  return { statut: 200 };
}

function cadresAutorises(env) {
  const origines = String(env.ORIGINES_AUTORISEES ?? "").split(",").map((s) => s.trim())
    .filter((s) => /^https?:\/\/[a-z\d.-]+(?::\d+)?$/i.test(s));
  const suffixe = String(env.ORIGINES_APERCU ?? "").trim();
  if (/^[a-z\d-]+\.pages\.dev$/i.test(suffixe)) origines.push(`https://*.${suffixe}`);
  return ["'self'", ...origines].join(" ");
}

export async function servirLabo(requete, env, cors) {
  const chemin = new URL(requete.url).pathname;
  const json = (contenu, statut = 200) => Response.json(contenu, {
    status: statut, headers: { "cache-control": "no-store", ...cors }
  });
  if (requete.method !== "GET") return json({ erreur: "methode-non-autorisee" }, 405);
  if (chemin === PREFIXE) return json({ labs: await listerLabos(env) });
  const cle = chemin.slice(PREFIXE.length + 1);
  const revision = cle.startsWith("apercu/") ? cle.slice(7) : "";
  let ligne = null;
  if (REVISION.test(revision)) {
    ligne = await env.DB.prepare("SELECT html, csp FROM labos_importes WHERE revision = ?").bind(revision).first();
  } else if (idLaboValide(cle)) {
    ligne = await env.DB.prepare("SELECT html, csp FROM labos_importes WHERE id = ? AND publie = 1").bind(cle).first();
  }
  if (!ligne) return json({ erreur: "introuvable" }, 404);
  return new Response(ligne.html, { headers: {
    "content-type": "text/html; charset=utf-8",
    "content-security-policy": `${ligne.csp}; sandbox allow-scripts allow-downloads; frame-ancestors ${cadresAutorises(env)}`,
    "x-content-type-options": "nosniff", "cache-control": "no-store", "referrer-policy": "no-referrer",
    "x-robots-tag": "noindex, nofollow",
    "permissions-policy": "camera=(), microphone=(), geolocation=()"
  } });
}
