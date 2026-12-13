// Correctif de recette : accepter, en plus du propriétaire, le jeton de service Cloudflare Access des contrôles automatiques.
// À réappliquer après un import de la préproduction :
//
//   node worker/recette/correctifs/acces-jeton-service.mjs
//
// Le point d'entrée de la préproduction exige l'adresse du propriétaire dans l'identité Access (ctx.access.getIdentity()).
// Un jeton de service n'a pas d'adresse : sans ce correctif, la recette ne peut être contrôlée que par une connexion
// par code envoyé par e-mail. Le correctif remplace ce contrôle par accesRecetteAutorise(), qui accepte :
//   - le propriétaire, exactement comme avant ;
//   - le jeton de service historique dont l'identifiant est fourni à la construction (marqueur __JETON_SERVICE_RECETTE__),
//     après vérification du jeton Access signé (en-tête cf-access-jwt-assertion) : signature RS256 avec les clés
//     publiques de l'équipe Access (marqueur __EQUIPE_ACCESS__), émetteur, audience de l'application, expiration.
//   - un jeton QA facultatif propre à l’hôte de test, limité aux routes de rejeu déclarées.
// Tout autre cas est refusé. Sans identifiant de jeton ou sans équipe à la construction, la voie du jeton est fermée.
import { readFileSync, writeFileSync } from "node:fs";

export const MARQUEUR_JETON = "__JETON_SERVICE_RECETTE__";
export const MARQUEUR_JETON_QA = "__JETON_SERVICE_QA__";
export const MARQUEUR_EQUIPE = "__EQUIPE_ACCESS__";
const ICI = new URL("../", import.meta.url);
export const COLLE = new URL("generated/colle.js.fragment", ICI);
export const RECETTE = new URL("recette.js", ICI);

const CONTROLE = '(await t.access.getIdentity())?.email?.toLowerCase()!=="__PROPRIETAIRE_RECETTE__"';
const REMPLACEMENT = "!(await accesRecetteAutorise(e,t))";
const DEBUT = "// --- Correctif de recette : accès du propriétaire ou du jeton de service des contrôles (acces-jeton-service.mjs) ---";
const FIN = "// --- Fin du correctif d'accès ---";

export const FONCTION = `${DEBUT}
// Lecture navigateur QA : six écrans Nouveaux, leurs références statiques explicites et le statut du compte.
const lecturesNavigateurQA = new Set([
  "/maquette-parcours",
  "/maquette-parcours/atelier",
  "/maquette-parcours/apprendre",
  "/maquette-parcours/modules.js",
  "/maquette-parcours/compte",
  "/maquette-parcours/agenda",
  "/maquette-parcours/bureau",
  "/maquette-parcours/espaces",
  "/maquette-parcours/progression",
  "/new/compte",
  "/new/agenda",
  "/new/bureau",
  "/new/espaces",
  "/new/progression",
  "/api/compte-local/etat",
  "/api/compte-local/moi",
  "/api/compte-local/souscription",
  "/recette/modules-compte.js",
  "/recette/session-compte.js",
  "/recette/session-compte.css",
  "/maquette-parcours.css",
  "/maquette-parcours.js",
  "/maquette-parcours/accueil.css",
  "/maquette-parcours/agenda-accompagnement.js",
  "/maquette-parcours/agenda-module.js",
  "/maquette-parcours/agenda.css",
  "/maquette-parcours/bureau-cahiers.css",
  "/maquette-parcours/bureau-cahiers.js",
  "/maquette-parcours/bureau-connexion.js",
  "/maquette-parcours/bureau-module.js",
  "/maquette-parcours/bureau-tuteur.js",
  "/maquette-parcours/bureau.css",
  "/maquette-parcours/cahiers-navigation-v2.css",
  "/maquette-parcours/cahiers-navigation-v2.js",
  "/maquette-parcours/carnet-index.js",
  "/maquette-parcours/carnet-metiers.css",
  "/maquette-parcours/carnet-metiers.js",
  "/maquette-parcours/cartes-titre-v2.css",
  "/maquette-parcours/changement-essai.js",
  "/maquette-parcours/claire-recette.js",
  "/maquette-parcours/coach-agenda.js",
  "/maquette-parcours/compte-connexion.js",
  "/maquette-parcours/compte-mix.js",
  "/maquette-parcours/compte-module.js",
  "/maquette-parcours/compte.css",
  "/maquette-parcours/connexion.js",
  "/maquette-parcours/cta-commandes.js",
  "/maquette-parcours/demographie-recette.js",
  "/maquette-parcours/espaces.css",
  "/maquette-parcours/espaces.js",
  "/maquette-parcours/essai-enseignant.js",
  "/maquette-parcours/foyer-cisse.js",
  "/maquette-parcours/foyer-de-parent.js",
  "/maquette-parcours/histoires-foyers.js",
  "/maquette-parcours/lecture-enfant.css",
  "/maquette-parcours/lecture-enfant.js",
  "/maquette-parcours/modules.css",
  "/maquette-parcours/offres-choix.js",
  "/maquette-parcours/offres-cible.css",
  "/maquette-parcours/personal-wayfinding.css",
  "/maquette-parcours/planning-commun.js",
  "/maquette-parcours/professeurs-notions.js",
  "/maquette-parcours/profile-options.css",
  "/maquette-parcours/progression.css",
  "/maquette-parcours/progression.js",
  "/maquette-parcours/prospect.css",
  "/maquette-parcours/prospect.js",
  "/maquette-parcours/travaux.css",
  "/maquette-parcours/visuel-accueil-agenda-v1.webp",
  "/maquette-parcours/visuel-accueil-atelier-v1.webp",
  "/maquette-parcours/visuel-accueil-discuter-v1.webp",
  "/maquette-parcours/visuel-accueil-parcours-v1.webp",
  "/maquette-parcours/visuel-espace-bureau-v1.webp",
  "/maquette-parcours/visuel-espace-espaces-v1.webp",
  "/maquette-parcours/visuel-espace-famille-v1.webp",
  "/maquette-parcours/visuel-espace-nouveautes-v1.webp",
  "/maquette-parcours/visuel-page-compte-v1.webp",
  "/maquette-parcours/visuel-page-progression-v1.webp",
]);
const lecturesSessionCompteQA = new WeakSet();
const lecturesPetitsPasDemoQA = new WeakSet();
let accesRecetteCles = null;
const accesRecetteB64 = (x) => Uint8Array.from(atob(x.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((x.length + 3) % 4)), (c) => c.charCodeAt(0));
async function accesRecetteAutorise(requete, ctx) {
  try {
    if (!ctx || !ctx.access) return false;
    const identite = await ctx.access.getIdentity().catch(() => null);
    if (identite?.email && identite.email.toLowerCase() === "__PROPRIETAIRE_RECETTE__") return true;
    const client = "${MARQUEUR_JETON}", clientQA = "${MARQUEUR_JETON_QA}", equipe = "${MARQUEUR_EQUIPE}";
    const clientValide = (x) => /^[a-f0-9]{32}[.]access$/.test(x);
    if ((!clientValide(client) && !clientValide(clientQA)) || !equipe || equipe.startsWith("__")) return false;
    const jwt = requete.headers.get("cf-access-jwt-assertion") || "";
    const parties = jwt.split(".");
    if (parties.length !== 3) return false;
    const entete = JSON.parse(new TextDecoder().decode(accesRecetteB64(parties[0])));
    const charge = JSON.parse(new TextDecoder().decode(accesRecetteB64(parties[1])));
    const maintenant = Math.floor(Date.now() / 1000);
    const audiences = Array.isArray(charge.aud) ? charge.aud : [charge.aud];
    const historique = clientValide(client) && charge.common_name === client;
    const qa = clientValide(clientQA) && charge.common_name === clientQA;
    if (entete.alg !== "RS256" || (!historique && !qa) || charge.iss !== "https://" + equipe) return false;
    let lectureSessionCompteQA = false;
    let lecturePetitsPasDemoQA = false;
    if (qa) {
      const url = new URL(requete.url);
      const hote = "__HOTE_RECETTE__";
      if (url.protocol !== "https:" || url.hostname !== hote || !/^kermiclab-(?:preprod|recette)[.]kermic[.]workers[.]dev$/.test(hote)) return false;
      lectureSessionCompteQA = /^kermiclab-recette[.]kermic[.]workers[.]dev$/.test(hote) && requete.method === "GET" && url.pathname === "/recette/session-compte";
      // Démo seulement : rejet des paramètres supplémentaires ou du mode personnel.
      lecturePetitsPasDemoQA = requete.method === "GET" && (
        url.pathname === "/maquette-parcours/labo-remediation-tdah" && url.search === "" ||
        url.pathname === "/maquette-parcours/contenu-remediation-tdah.html" && url.search === "?depuis=atelier&demo=1"
      );
      const lecture = lectureSessionCompteQA || lecturePetitsPasDemoQA || requete.method === "GET" && (["/new", "/recette/modules-compte", "/recette/devoirs-qa"].includes(url.pathname) || lecturesNavigateurQA.has(url.pathname));
      const action = requete.method === "POST" && ["/api/compte-local/connexion", "/api/compte-local/deconnexion", "/recette/devoirs-qa"].includes(url.pathname);
      if (!lecture && !action) return false;
    }
    if (!ctx.access.aud || !audiences.includes(ctx.access.aud)) return false;
    if (!Number.isFinite(charge.exp) || charge.exp <= maintenant || (Number.isFinite(charge.nbf) && charge.nbf > maintenant + 60)) return false;
    if (!accesRecetteCles || accesRecetteCles.expire < Date.now() || !accesRecetteCles.cles.some((k) => k.kid === entete.kid)) {
      // Les Workers n'acceptent que redirect « follow » ou « manual » : « manual » refuse de suivre une redirection (r.ok faux).
      const r = await fetch("https://" + equipe + "/cdn-cgi/access/certs", { redirect: "manual" });
      if (!r.ok) return false;
      accesRecetteCles = { cles: (await r.json()).keys || [], expire: Date.now() + 3600000 };
    }
    const jwk = accesRecetteCles.cles.find((k) => k.kid === entete.kid);
    if (!jwk) return false;
    const cle = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const verifie = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", cle, accesRecetteB64(parties[2]), new TextEncoder().encode(parties[0] + "." + parties[1]));
    if (verifie && lectureSessionCompteQA) lecturesSessionCompteQA.add(requete);
    if (verifie && lecturePetitsPasDemoQA) lecturesPetitsPasDemoQA.add(requete);
    return verifie;
  } catch {
    return false;
  }
}
${FIN}
`;

export function corrigerColle(colle) {
  if (colle.includes(REMPLACEMENT)) throw new Error("colle déjà corrigée");
  const n = colle.split(CONTROLE).length - 1;
  if (n !== 1) throw new Error(`contrôle d'identité : ${n} occurrence(s) au lieu d'une`);
  return colle.replace(CONTROLE, REMPLACEMENT);
}

// Le fichier importé garde son empreinte historique : appliquer le garde courant à la construction.
export function actualiserAccesRecette(recette) {
  const debut = recette.indexOf(DEBUT), fin = recette.indexOf(FIN);
  if (debut < 0 || fin < debut || recette.indexOf(DEBUT, debut + DEBUT.length) >= 0 ||
      recette.indexOf(FIN, fin + FIN.length) >= 0) throw new Error("Bloc d’accès recette absent ou ambigu");
  return recette.slice(0, debut) + FONCTION.trimEnd() + recette.slice(fin + FIN.length);
}

export function corrigerRecette(recette) {
  if (recette.includes(DEBUT)) throw new Error("recette.js déjà corrigé");
  return recette.replace(/\n*$/, "\n") + FONCTION;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const colle = readFileSync(COLLE, "utf8"), recette = readFileSync(RECETTE, "utf8");
  if (colle.includes(REMPLACEMENT) && recette.includes(DEBUT)) { console.log("déjà corrigé : colle et recette.js"); process.exit(0); }
  writeFileSync(COLLE, corrigerColle(colle));
  writeFileSync(RECETTE, corrigerRecette(recette));
  console.log("corrigé : contrôle d'accès de la colle et fonction accesRecetteAutorise dans recette.js");
}
