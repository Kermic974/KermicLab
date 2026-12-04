// Entrée exclusive de l'environnement de recette, jamais importée par le Worker de production.
import worker from "../../worker/src/index.js";
import { compteDeSession } from "../../worker/src/compte-local.js";
import { sha256Hex } from "../../web/compte-local.js";
import { jouerRecetteExtraits } from "./web-extraits-worker-recette.mjs";

export const PROFESSEUR = "prof-college-maths";
const SUJET = { notion: "fractions", niveau: "6e", langue: "fr" };
const HOTE_FICTIF = "sources-recette.example.org";
const CAS = Object.freeze({
  autorise: "Complément autorisé", "sans-accord": "Sans accord parental",
  "agent-interdit": "Professeur interdit pour ce compte", revocation: "Révocation pendant la synthèse",
  "citation-invalide": "Référence inconnue", indisponible: "Synthèse indisponible",
});
const EXTRAIT = {
  ...SUJET, id: "parts", url: `https://${HOTE_FICTIF}/fractions`, titre: "Atelier de partage",
  editeur: "Éditeur fictif", droit: "fixture-interne", consulteeLe: "2026-12-01T00:00:00.000Z",
  expireLe: "2026-12-05T00:00:00.000Z", texte: "Extrait fictif : huit parts égales représentent huit huitièmes.",
};
const SORTIES = {
  avis_agent: { avis: "Commence par dessiner les parts.", citations: ["P1"] },
  reponse_lia: { intention: "apprendre", segments: [{ texte: "Commence par partager une unité.", citations: ["P1"] }] },
  reponse_professeur: {
    reponse: "Que sait-on déjà du numérateur ?", type: "question", indice_niveau: 0,
    notions: ["fractions"], action: { type: "aucune", id: "" }, passage_a: "", choix: [],
  },
};
const AI = { async run(_, params) {
  const contenu = SORTIES[params?.response_format?.json_schema?.name];
  if (!contenu) throw new Error("Modèle absent de la recette");
  return { choices: [{ message: { content: JSON.stringify(contenu) }, finish_reason: "stop" }],
    usage: { completion_tokens: 31, prompt_tokens: 800 } };
} };

const HTML_CSP = "default-src 'self'; connect-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; frame-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";
const ENTETES = { "cache-control": "private, no-store", "x-content-type-options": "nosniff",
  "referrer-policy": "same-origin", "x-robots-tag": "noindex, nofollow" };
const json = (contenu, statut = 200) => Response.json(contenu, { status: statut, headers: ENTETES });
const html = (contenu) => new Response(contenu, { headers: {
  ...ENTETES, "content-type": "text/html; charset=utf-8", "content-security-policy": HTML_CSP,
} });
const requeteSql = (db, sql, ...valeurs) => db.prepare(sql).bind(...valeurs);
const LECTURES = new Set(["/auth/me", "/api/llm/status", "/api/catalogue", "/api/suggestions", "/api/theme",
  "/api/parcours", "/api/version", "/api/relectures/statut", "/api/compte-local/etat", "/api/compte-local/session",
  "/api/famille/enfants", "/api/professeur/classes", "/api/compte-local/offre", "/api/compte-local/souscription"]);
const PAGES = new Set(["/maquettes/fractions", "/maquettes/pythagore"]);
const MODIFICATION = new Set(["/api/lia", "/api/equipe-professorale", "/api/chat"]);
const PAGE = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>KermicLab · Recette privée 03</title><script type="module" src="/recette/action.js"></script></head><body>
<main><h1>Recette privée 03 · Lia et professeur</h1><p>Compte fictif, modèle et extraits simulés. Ne saisis aucune donnée personnelle.</p>
<p>Choisis un cas, puis ouvre l'interface. Pour Lia, demande « @maths explique-moi les fractions ». Pour le professeur, ouvre la fiche Les fractions, ferme-la, puis va dans Éducation, Collège, Maths.</p>
<label for="cas">Scénario de recette</label><select id="cas">${Object.entries(CAS).map(([id, titre]) => `<option value="${id}">${titre}</option>`).join("")}</select>
<button type="button" id="demarrer">Ouvrir l’interface de recette</button><p id="etat" role="status"></p></main></body></html>`;
const ACTION = `
const bouton = document.querySelector("#demarrer");
const etat = document.querySelector("#etat");
bouton.addEventListener("click", async () => {
  bouton.disabled = true;
  try {
    const r = await fetch("/recette/session", {
      method: "POST", credentials: "same-origin", cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ cas: document.querySelector("#cas").value })
    });
    if (!r.ok) throw new Error("session");
    const { jeton, expire } = await r.json();
    const identifiant = "eleve-recette";
    for (const cle of Object.keys(sessionStorage)) if (cle.startsWith("kermiclab:")) sessionStorage.removeItem(cle);
    sessionStorage.setItem("kermiclab:pseudo", "Élève fictif");
    sessionStorage.setItem("kermiclab:llm:actif", "true");
    sessionStorage.setItem("kermiclab:compte-local", JSON.stringify({ v:1, identifiant, sel:"c2Vs", verificateur:"dmVy", iterations:100000, serveur:true }));
    sessionStorage.setItem("kermiclab:compte-local:session", JSON.stringify({ identifiant, serveur:{jeton, expire} }));
    localStorage.setItem("kermiclab_audience", "refuse");
    location.assign("/#conversations");
  } catch { etat.textContent = "Session indisponible. Réessaie depuis cette page."; bouton.disabled = false; }
});`;

async function nouvelleSession(db, cas) {
  const compte = crypto.randomUUID(), parent = crypto.randomUUID();
  const jeton = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "").slice(0, 11);
  const expire = Math.floor(Date.now() / 1000) + 3600;
  const lie = (sql, ...args) => requeteSql(db, sql, ...args);
  await db.batch([
    lie("INSERT INTO comptes_locaux (id,identifiant_hmac,mdp_sel,mdp_hash,mdp_iterations) VALUES (?,?,?,?,1000)", compte, compte, "fictif", "fictif"),
    lie("INSERT INTO sessions_locales (jeton_hash,compte_id,expire_a) VALUES (?,?,?)", await sha256Hex(jeton), compte, expire),
    lie("INSERT INTO attributions_roles (type_compte,compte_id,role_id,roles,niveau) VALUES ('compte-local',?,'visiteur','[\"visiteur\"]','solo'),('compte-local',?,'parent','[\"parent\"]','parent')", compte, parent),
    lie("INSERT INTO familles_liens (enfant_id,parent_id,prenom,tranche_age,consentement_version,origine,recherche_web) VALUES (?,?,'X','11-14','v','invitation',?)", compte, parent, Number(cas !== "sans-accord")),
    lie("INSERT INTO web_research_profils VALUES (?,1,?)", compte, JSON.stringify({ lia: true, [PROFESSEUR]: cas !== "agent-interdit" })),
    lie("INSERT INTO recette03_contextes(compte_id,parent_id,cas,expire_a) VALUES (?,?,?,?)", compte, parent, cas, expire),
  ]);
  return { jeton, expire };
}

/** Route tous les actifs et toutes les API derrière le même contrôle. L'identité synthétique n'existe que dans les tests. */
export default { async fetch(r, env, ctx) {
  const u = new URL(r.url);
  if (!env.ORIGINE_RECETTE || u.origin !== env.ORIGINE_RECETTE || !env.PROPRIETAIRE_RECETTE || Date.now() >= Number(env.EXPIRE_RECETTE_MS || 0)) return json({ erreur: "recette-indisponible" }, 404);
  try {
    const identite = await ctx.access.getIdentity();
    if (identite?.email?.toLowerCase() !== env.PROPRIETAIRE_RECETTE) return json({ erreur: "acces-refuse" }, 403);
  } catch { return json({ erreur: "acces-refuse" }, 403); }

  try {
    if (r.method === "GET" && u.pathname === "/recette") return html(PAGE);
    if (r.method === "GET" && u.pathname === "/recette/action.js") return new Response(ACTION, { headers: { ...ENTETES, "content-type": "text/javascript; charset=utf-8" } });
    if (r.method === "GET" && u.pathname === "/config.json") return json({ apiUrl: u.origin, langues: ["fr", "en"], connexionActive: false, testRolesTemporaire: false });
    if (r.method === "POST") {
      if (r.headers.get("origin") !== u.origin || r.headers.get("sec-fetch-site") !== "same-origin") return json({ erreur: "origine-refusee" }, 403);
      if (u.pathname === "/recette/session") {
        const { cas } = await r.json();
        if (!Object.hasOwn(CAS, cas)) return json({ erreur: "cas-inconnu" }, 400);
        return json(await nouvelleSession(env.DB, cas));
      }
    }
    const conf = { DB: env.DB, AI, LLM_ACTIF: "true", LIA_IA_ACTIVE: "true", EQUIPE_PROFESSORALE_ACTIVE: "true",
      ORIGINES_AUTORISEES: u.origin, EQUIPE_AGENTS_ACTIFS: PROFESSEUR };
    const contexte = { waitUntil: (p) => ctx.waitUntil(p) };
    if (r.method === "POST" && MODIFICATION.has(u.pathname)) {
      if (u.pathname === "/api/chat") return worker.fetch(r, conf, contexte);
      const session = await compteDeSession(r, conf);
      if (!session) return json({ erreur: "non-connecte" }, 401);
      const row = await requeteSql(env.DB, "SELECT cas FROM recette03_contextes WHERE compte_id=? AND expire_a>?", session.compteId, Math.floor(Date.now() / 1000)).first();
      if (!row || !Object.hasOwn(CAS, row.cas)) return json({ erreur: "cas-inconnu" }, 403);
      const rV2 = await jouerRecetteExtraits({ requete: r, db: env.DB, aiSimulee: AI, scenario: SUJET,
        origineRecette: u.origin, corpus: [EXTRAIT], horloge: () => Date.parse("2026-12-04T00:00:00.000Z"),
        synthetiser: async () => {
          if (row.cas === "indisponible") throw new Error("Incident simulé");
          if (row.cas === "revocation") await requeteSql(env.DB, "UPDATE familles_liens SET recherche_web=0 WHERE enfant_id=?", session.compteId).run();
          return { reponse: "On peut représenter un huitième avec une part sur huit.", citations: [row.cas === "citation-invalide" ? "inconnue" : "parts"] };
        },
      });
      return json(rV2.donnees, rV2.statut);
    }
    if (r.method === "GET" && (LECTURES.has(u.pathname) || PAGES.has(u.pathname))) return worker.fetch(r, conf, contexte);
    if (!["GET", "HEAD"].includes(r.method) || /^\/(?:api|auth|admin|recette|maquettes)(?:\/|$)/.test(u.pathname)) return json({ erreur: "hors-recette" }, 404);
    const actif = await env.ASSETS.fetch(r);
    const h = new Headers(actif.headers);
    for (const [k,v] of Object.entries(ENTETES)) h.set(k,v);
    if (h.get("content-type")?.startsWith("text/html")) h.set("content-security-policy", HTML_CSP);
    return new Response(actif.body, { status: actif.status, headers: h });
  } catch { return json({ erreur: "recette-indisponible" }, 503); }
} };
