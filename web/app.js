// Interface Kermiclab : tableau de bord élève avec un chat flottant.
// Aucun texte en dur : tout vient de i18n/<langue>.json. La progression se calcule sur l'appareil.
// Un bilan agrégé est partagé avec les parents et professeurs rattachés (ADR 0029 et 0030).
import * as progression from "./progression.js";
import * as profil from "./profil.js";
import * as comptes from "./comptes.js";
import * as compteLocal from "./compte-local.js";
import * as familleModule from "./famille.js";
import * as demoFamille from "./demo-famille.js";
import * as professeur from "./professeur.js";
import * as demoProf from "./demo-professeur.js";
import * as contributions from "./contributions.js";
import * as relectures from "./relectures.js";
import * as demoContrib from "./demo-contributions.js";
import { monterCercle } from "./cercle.js";
import * as trophees from "./trophees.js";
import * as labos from "./labos.js";
import * as evenements from "./evenements.js";
import * as suiviJeux from "./suivi-jeux.js";
import * as contratJeux from "./contrat-jeux.js";
import * as recommandation from "./recommandation.js";
import * as lia from "./lia.js";
import { MAX_TOURS_LIA, MAX_TOURS_RESUME_LIA, MAX_CARACTERES_TOUR_LIA, actionDeFilLia, relanceLia } from "./continuite-lia.js";
import * as positionnement from "./positionnement.js";
import { corrigerCritere } from "./evaluation-correction-v1.js";
import * as fichierProgression from "./fichier-progression.js";
import * as vacances from "./cahier-vacances.js";
import * as visuelProf from "./visuel-prof.js";
// Module partagé des jeux (boîtes de Leitner, ADR 0015), produit par le build depuis gabarit/jeux/progression.js.
import { ProgressionJeux } from "./progression-jeux.js";
import * as experiences from "./experiences.js";
import { creerMoteurTemps } from "./temps-actif.js";
import * as charte from "./theme.js";
import * as parcours from "./parcours.js";
import * as navigation from "./navigation.js";
import { sessionPourNouvelle, vueCompteNouvelle } from "./experience-nouvelle.js";
import * as metiers from "./metiers.js";
import * as grapheRef from "./graphe-referentiel.js";
import { couleurs as couleursGraphe, creerVue as creerVueGraphe } from "./graphe-vue.js";
import * as equipe from "./equipe-professorale.js";
import * as agentsModule from "./agents.js";
import { brancherMentions } from "./mentions-ui.js";
import * as conversations from "./conversations.js";
import * as progressionAgents from "./progression-agents.js";
import * as suivi from "./suivi.js";
import * as retention from "./retention.js";
import * as univers from "./univers.js";
import * as carnetModule from "./carnet.js";
import * as entretien from "./entretien-orientation.js";

const $ = (s) => document.querySelector(s);
const etat = {
  config: null, langue: "fr", textes: {}, envoiEnCours: false, progres: null, suggestions: [], notions: [], catalogueEnCours: true,
  quotasDiscussion: { tuteur: null, lia: null }, retourBulle: false, contexteLia: null, filResumeLia: null,
  notionCourante: null, compte: null, enfants: [], familleChargee: false, familleErreur: false,
  memoire: false, pseudo: null, reprise: false, cercle: null, trophees: {},
  ecran: "accueil", registre: experiences.creerRegistre([]), ouverts: new Set(), moteur: null, llmActif: false, llmDisponible: false,
  // Progression consultée : null pour la sienne, sinon la clé d'un compte suivi (« famille:<id> » ou « eleve:<id> »).
  compteSuivi: null,
  // Filtre de la progression par matière : "tous" ou un groupe de niveaux (primaire, collège, lycée).
  niveauMatieres: "tous",
  // Filtre de l'écran Jeux : "tous" ou une catégorie (ADR 0039, D7).
  categorieJeux: "tous",
  defiIa: { ia: false, generationsParJour: 0, restantesServeur: null },
  cahiersIa: { ia: false, generationsParJour: 0, restantesServeur: null, modele: "" },
  // Configuration centralisée exposée par le Worker (/api/llm/status, ADR 0019) et skills actifs.
  configurationServeur: null, skills: {},
  // Équipe professorale (ADR 0047) : données publiées et professeur dont la fiche est ouverte.
  equipe: null, professeurOuvert: null, agents: null, labs: [], saisiesMentions: [], conversations: null, filOuvert: null, liaIa: { ia: false, agents: [] }, suivi: null,
  // Phase 1 : conversation ouverte ou non (/api/llm/status), professeurs actifs et bornes de saisie.
  equipeIa: { ia: false, agents: [], historiqueMax: 0, saisieMaxPetits: 120 }
};
const NIVEAUX = ["primaire", "college", "seconde", "premiere", "terminale", "autres"];
const MATIERES = ["mathematiques", "physique-chimie", "svt", "histoire", "geographie", "emc", "philosophie", "francais", "ses", "technologie", "anglais", "arts-plastiques", "musique", "eps", "jeux"];
const CLE_MATIERE = "kermiclab:matiere";
const CLE_CLASSE = "kermiclab:classe";
// Branche A (ADR 0050) : confort de lecture et boussole d'accueil, préférences de l'appareil.
const CLE_LECTURE = "kermiclab:lecture-facilitee";
const CLE_VOCAL = "kermiclab:lecteur-vocal";
const CLE_BOUSSOLE = "kermiclab:boussole";
const OBJECTIFS_BOUSSOLE = ["comprendre", "positionner", "reviser", "metiers"];
const CLE_THEME = "kermiclab:theme";
const CLE_CAHIERS = "kermiclab:cahiers";
const TYPES_CAHIERS = ["brouillon", "fiches", "vacances", "exercices"];
const CLE_LLM = "kermiclab:llm:actif";
/** Lia V3 : profil d'affichage « adulte » (parent, enseignant), choisi sur l'appareil, jamais une autorisation. */
const CLE_LIA_ADULTE = "kermiclab:lia:adulte";
const DEFI_BONNES = [1, 0, 1, 0, 0];
const CLE_DEFI_IA = "kermiclab:defi:ia-par-jour";
const CLE_DEFI_COMPTE = "kermiclab:defi:ia-generations";
const MAX_PUCES = 4;
const TAILLE_MAX_PUCE = 120;
const mouvementReduit = () => document.documentElement.dataset.confortAnimations === "reduites"
  || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Stockage des données de l'élève : local si le cookie de mémorisation existe, sinon limité à la session (onglet). */
function stockage() {
  try { return etat.memoire ? window.localStorage : window.sessionStorage; } catch { return null; }
}
function sessionPreferences() {
  try { return window.sessionStorage; } catch { return null; }
}
/** Préférences d'affichage (langue, thème, matière) : sans donnée personnelle, gardées sur l'appareil. */
function preferences() {
  try { return window.localStorage; } catch { return null; }
}
const lireCle = (zone, cle) => { try { return zone?.getItem(cle) ?? null; } catch { return null; } };
const ecrireCle = (zone, cle, valeur) => { try { zone?.setItem(cle, valeur); } catch { /* stockage indisponible */ } };
const effacerCle = (zone, cle) => { try { zone?.removeItem(cle); } catch { /* stockage indisponible */ } };
const cookieSecurise = () => location.protocol === "https:";

async function chargerJson(url) {
  const r = await fetch(url, { cache: "no-cache" });
  if (!r.ok) throw new Error(`${url} ${r.status}`);
  return r.json();
}

/** Texte traduit, avec remplacement des variables {n}, {m}, {nom}… */
function t(cle, variables = {}) {
  const brut = etat.textes[cle] ?? cle;
  return brut.replace(/\{(\w+)\}/g, (tout, nom) => (nom in variables ? String(variables[nom]) : tout));
}

function lirePreference() {
  return lireCle(preferences(), "kermiclab:langue");
}
function ecrirePreference(l) {
  ecrireCle(preferences(), "kermiclab:langue", l);
}

function langueInitiale(langues) {
  const pref = lirePreference();
  if (pref && langues.includes(pref)) return pref;
  for (const l of navigator.languages ?? [navigator.language]) {
    const court = String(l).slice(0, 2).toLowerCase();
    if (langues.includes(court)) return court;
  }
  return "fr";
}

async function appliquerLangue(langue) {
  etat.langue = langue;
  etat.textes = await chargerJson(`i18n/${langue}.json`);
  document.documentElement.lang = langue;
  document.querySelectorAll("[data-i18n]").forEach((n) => { n.textContent = etat.textes[n.dataset.i18n] ?? n.dataset.i18n; });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((n) => { n.placeholder = etat.textes[n.dataset.i18nPlaceholder] ?? ""; });
  document.querySelectorAll("[data-i18n-title]").forEach((n) => { n.title = etat.textes[n.dataset.i18nTitle] ?? ""; });
  document.querySelectorAll("[data-i18n-aria]").forEach((n) => { n.setAttribute("aria-label", etat.textes[n.dataset.i18nAria] ?? ""); });
  document.title = etat.textes.titre;
  await chargerSuggestions();
  rafraichirBienvenue();
  rafraichirPastille();
  rendreCatalogue();
  rendreJeux();
  rendreCartesLabos();
  if (etat.vueLabo) rendreEnteteLabo(etat.vueLabo.labo);
  rafraichirEntete();
  rafraichirTheme();
  rafraichirControleLlm();
  etat.cercle?.rafraichir();
  // Choix du compte suivi (ADR 0039, D8) : libellés calculés hors data-i18n (les chiffres de l'Accueil suivent déjà
  // par rafraichirPastille → rafraichirTableau → rendreApercu).
  rendreChoixCompte();
  if (etat.ecran === "progression") rendreProgression();
  rafraichirDefiTextes();
  rafraichirFamille();
  rafraichirCompte();
  rafraichirContributions();
  rendreCahiers();
}

/* ---------- Comptes famille (ADR 0017) ---------- */
// Profil local par défaut. Un compte parent (OAuth) est nécessaire pour créer un profil enfant ; rien n'est appelé
// côté Worker tant que `connexionActive` vaut false.

// Démonstration (« green card ») : `?demo=famille` simule le compte parent et les profils enfants dans le navigateur,
// sans OAuth ni appel au Worker, pour valider les écrans. Un bandeau la signale ; elle s'arrête en un clic.
const CLE_DEMO_ACTIVE = "kermiclab:demo-famille:active";
const demoActive = () => etat.demoFamille === true;
const connexionActive = () => demoActive() || etat.config?.connexionActive === true;
const urlApi = (chemin) => `${etat.config.apiUrl}${chemin}`;

function sauverDemo(suivant) {
  etat.demo = suivant;
  ecrireCle(sessionPreferences(), demoFamille.CLE_DEMO, JSON.stringify(suivant));
}

function initialiserDemo() {
  const demandee = new URLSearchParams(location.search).get("demo") === demoFamille.PARAMETRE_DEMO;
  if (demandee) ecrireCle(sessionPreferences(), CLE_DEMO_ACTIVE, "1");
  etat.demoFamille = demandee || lireCle(sessionPreferences(), CLE_DEMO_ACTIVE) === "1";
  if (etat.demoFamille) etat.demo = demoFamille.lireEtat(lireCle(sessionPreferences(), demoFamille.CLE_DEMO));
  $("#bandeau-demo").hidden = !etat.demoFamille;
}

function demarrerDemo() {
  ecrireCle(sessionPreferences(), CLE_DEMO_ACTIVE, "1");
  const url = new URL(location.href);
  url.searchParams.set("demo", demoFamille.PARAMETRE_DEMO);
  url.hash = "famille";
  location.assign(url.href);
}

function quitterDemo() {
  for (const cle of [CLE_DEMO_ACTIVE, demoFamille.CLE_DEMO, CLE_DEMO_CONTRIB_ACTIVE, demoContrib.CLE_DEMO, demoProf.CLE_DEMO]) effacerCle(sessionPreferences(), cle);
  if (lireCle(stockage(), comptes.CLE_ENFANT_ACTIF)?.startsWith("demo-")) effacerCle(stockage(), comptes.CLE_ENFANT_ACTIF);
  const url = new URL(location.href);
  url.searchParams.delete("demo");
  url.hash = "";
  location.assign(url.href);
}

/** Accès aux comptes : le Worker, ou le double de démonstration (mêmes formes de réponse). */
const apiFamille = {
  async moi() {
    if (demoActive()) return demoFamille.moi(etat.demo);
    const r = await fetch(urlApi("/auth/me"), { credentials: "include" });
    return r.ok ? r.json() : null;
  },
  async eleves() {
    if (demoActive()) return demoFamille.eleves(etat.demo);
    const r = await fetch(urlApi("/api/eleves"), { credentials: "include" });
    if (!r.ok) throw new Error(`eleves ${r.status}`);
    return r.json();
  },
  async creer(enfant) {
    if (demoActive()) { const { etat: suivant, id } = demoFamille.creerEleve(etat.demo, enfant); sauverDemo(suivant); return id; }
    const r = await fetch(urlApi("/api/eleves"), {
      method: "POST", credentials: "include", headers: { "content-type": "application/json" }, body: JSON.stringify(enfant)
    });
    if (!r.ok) throw new Error(`creation ${r.status}`);
    return (await r.json()).id;
  },
  async supprimer(id) {
    if (demoActive()) { sauverDemo(demoFamille.supprimerEleve(etat.demo, id)); return; }
    const r = await fetch(urlApi(`/api/eleves/${encodeURIComponent(id)}`), { method: "DELETE", credentials: "include" });
    if (!r.ok) throw new Error(`suppression ${r.status}`);
  },
  async progres(id) {
    if (demoActive()) return demoFamille.lireProgres(etat.demo, id);
    const r = await fetch(urlApi(`/api/progres?eleveId=${encodeURIComponent(id)}`), { credentials: "include" });
    return r.ok ? r.json() : null;
  },
  async sauverProgres(id, progres) {
    if (demoActive()) { sauverDemo(demoFamille.sauverProgres(etat.demo, id, progres)); return; }
    await fetch(urlApi("/api/progres"), {
      method: "POST", credentials: "include", headers: { "content-type": "application/json" },
      body: JSON.stringify({ eleveId: id, progres })
    });
  },
  async deconnecter() {
    if (demoActive()) { sauverDemo(demoFamille.deconnecter(etat.demo)); return; }
    await fetch(urlApi("/auth/logout"), { method: "POST", credentials: "include" });
  }
};

/** La démonstration reste locale ; les fournisseurs réels sont en préparation. */
async function connecterParent(fournisseur) {
  if (demoActive()) {
    sauverDemo(demoFamille.connecter(etat.demo, fournisseur));
    await verifierConnexion();
    notifier(t("demoConnecte"), "🟢");
    return;
  }
  naviguer("connexion-en-cours");
}

function modeFamille() {
  return comptes.modeCompte({
    connexionActive: connexionActive(), compte: etat.compte, enfants: etat.enfants,
    enfantActifId: lireCle(stockage(), comptes.CLE_ENFANT_ACTIF)
  });
}

async function verifierConnexion() {
  if (!connexionActive()) return;
  etat.familleChargee = false;
  try {
    const data = await apiFamille.moi();
    etat.compte = data?.connecte ? data.compte : null;
    if (etat.compte) await chargerEnfants();
    etat.familleErreur = false;
  } catch {
    etat.compte = null;
    etat.familleErreur = true;
  }
  etat.familleChargee = true;
  rafraichirFamille();
  rafraichirRelectureOuverte();
  const actif = comptes.enfantActif(etat.enfants, lireCle(stockage(), comptes.CLE_ENFANT_ACTIF));
  if (actif) await chargerProgressionDistante(actif.id);
}

async function chargerEnfants() {
  etat.enfants = comptes.normaliserEnfants(await apiFamille.eleves());
}

function rafraichirFamille() {
  const actif = connexionActive();
  $("#entree-famille").hidden = !actif;
  $("#type-profil").hidden = !actif;
  // Lien vers le back-office : seulement si le Worker dit que le rôle du compte connecté a une permission
  // d'administration. Les comptes de démonstration ne l'ont jamais. Le lien n'ouvre aucun droit (clé demandée).
  $("#entree-backoffice").hidden = !(actif && !demoActive() && etat.compte?.backOffice === true);
  if (!actif) return;
  const mode = modeFamille();
  const enfant = comptes.enfantActif(etat.enfants, lireCle(stockage(), comptes.CLE_ENFANT_ACTIF));
  $("#type-profil-nom").textContent = t(comptes.cleTypeProfil(mode), { prenom: enfant?.prenom_affiche ?? "" });
  $("#type-profil-aide").textContent = t(comptes.cleAideProfil(mode));
  $("#famille-etat").textContent = !etat.familleChargee ? t("familleChargement") : etat.familleErreur ? t("familleErreur") : "";
  $("#famille-invite").hidden = !etat.familleChargee || mode !== "local";
  $("#essayer-demo").hidden = demoActive();
  $("#famille-demo-note").hidden = !demoActive();
  $("#famille-parent").hidden = mode !== "parent";
  $("#famille-enfant").hidden = mode !== "enfant";
  if (mode === "enfant") $("#famille-enfant-texte").textContent = t("familleModeEnfant", { prenom: enfant.prenom_affiche });
  if (mode === "parent") rendreEnfants();
}

function rendreEnfants() {
  const liste = $("#famille-enfants");
  liste.replaceChildren(...etat.enfants.map((e) => {
    const li = element("li", { classe: "famille-enfant" });
    const nom = element("span", { classe: "famille-enfant-nom" });
    nom.append(element("strong", { texte: e.prenom_affiche }));
    if (e.age_tranche) nom.append(element("span", { classe: "doux petit", cle: `tranche_${e.age_tranche}` }));
    const utiliser = element("button", { classe: "bouton", cle: "enfantUtiliser", attributs: { type: "button" } });
    utiliser.addEventListener("click", () => utiliserEnfant(e));
    const supprimer = element("button", { classe: "danger", cle: "enfantSupprimer", attributs: { type: "button" } });
    supprimer.addEventListener("click", () => supprimerEnfant(e, supprimer));
    li.append(nom, utiliser, supprimer);
    return li;
  }));
  $("#famille-vide").hidden = etat.enfants.length > 0;
  const plein = etat.enfants.length >= comptes.MAX_ENFANTS;
  $("#famille-ajout").hidden = plein;
  $("#famille-etat").textContent = plein ? t("familleQuota", { n: comptes.MAX_ENFANTS }) : $("#famille-etat").textContent;
  const local = etat.progres && (etat.progres.questions > 0 || Object.keys(etat.progres.notions ?? {}).length > 0);
  $("#enfant-reprise-ligne").hidden = !local;
  $("#enfant-reprise-texte").textContent = t("enfantReprise", { pseudo: etat.pseudo ?? t("anonyme") });
}

async function utiliserEnfant(enfant, { reprendre = false } = {}) {
  ecrireCle(stockage(), comptes.CLE_ENFANT_ACTIF, enfant.id);
  if (reprendre) await synchroniserProgression();
  else await chargerProgressionDistante(enfant.id);
  rafraichirFamille();
  notifier(t("familleModeEnfant", { prenom: enfant.prenom_affiche }), "👧");
}

async function supprimerEnfant(enfant, bouton) {
  // Confirmation en deux temps, comme l'effacement des données locales.
  if (bouton.dataset.confirmer !== "1") {
    bouton.dataset.confirmer = "1";
    bouton.textContent = t("enfantSupprimerConfirmer", { prenom: enfant.prenom_affiche });
    return;
  }
  try {
    await apiFamille.supprimer(enfant.id);
    if (lireCle(stockage(), comptes.CLE_ENFANT_ACTIF) === enfant.id) effacerCle(stockage(), comptes.CLE_ENFANT_ACTIF);
    await chargerEnfants();
    rafraichirFamille();
    notifier(t("enfantSupprime"), "🧹");
  } catch {
    $("#famille-etat").textContent = t("familleErreur");
  }
}

function erreursEnfant(erreurs = {}) {
  const prenom = $("#enfant-prenom");
  prenom.setAttribute("aria-invalid", String(!!erreurs.prenom));
  $("#enfant-prenom-erreur").textContent = erreurs.prenom ? messageErreurPseudo(erreurs.prenom) : "";
  $("#enfant-tranche-erreur").textContent = erreurs.tranche ? t("enfantTrancheErreur") : "";
  $("#enfant-consentement-erreur").textContent = erreurs.consentement ? t("consentementErreur") : "";
  $("#enfant-erreur").textContent = erreurs.quota ? t("familleQuota", { n: comptes.MAX_ENFANTS }) : erreurs.reseau ? t("familleErreur") : "";
}

async function creerEnfant(e) {
  e.preventDefault();
  const r = comptes.validerEnfant({
    prenom: $("#enfant-prenom").value,
    tranche: document.querySelector("input[name=enfant-tranche]:checked")?.value,
    consentement: $("#enfant-consentement").checked
  }, etat.enfants.length, profil.validerPseudo);
  erreursEnfant(r.ok ? {} : r.erreurs);
  if (!r.ok) {
    if (r.erreurs.prenom) $("#enfant-prenom").focus();
    return;
  }
  const reprendre = !$("#enfant-reprise-ligne").hidden && $("#enfant-reprise").checked;
  try {
    const id = await apiFamille.creer(r.enfant);
    await chargerEnfants();
    $("#formulaire-enfant").reset();
    $("#famille-ajout").open = false;
    notifier(t("enfantCree", { prenom: r.enfant.prenom_affiche }), "🎉");
    const cree = etat.enfants.find((x) => x.id === id);
    if (reprendre && cree) await utiliserEnfant(cree, { reprendre: true });
    else rafraichirFamille();
  } catch {
    erreursEnfant({ reseau: true });
  }
}

async function chargerProgressionDistante(enfantId) {
  try {
    const lignes = await apiFamille.progres(enfantId);
    if (!Array.isArray(lignes)) return;
    // Fusion sans perte : les notions distantes s'ajoutent aux notions locales (et à leurs découvertes), jamais l'inverse.
    etat.progres = progression.fusionnerNotionsDistantes(etat.progres, lignes.map((l) => l?.notion_id));
    progression.sauver(stockage(), etat.progres);
    rafraichirPastille();
  } catch { /* hors ligne : la progression locale reste utilisable */ }
}

async function synchroniserProgression() {
  const enfant = comptes.enfantActif(etat.enfants, lireCle(stockage(), comptes.CLE_ENFANT_ACTIF));
  if (!connexionActive() || !etat.compte || !enfant || !etat.progres) return;
  try {
    // L'API attend { notions: { idNotion: { score, etoiles } } } (worker/src/comptes.js, lignesProgres) : seules les
    // notions partent ; le temps actif et les découvertes restent sur l'appareil.
    await apiFamille.sauverProgres(enfant.id, progression.pourSynchronisation(etat.progres));
  } catch { /* hors ligne : nouvel essai à la prochaine progression */ }
}

/** Fin de session parent : en mode enfant, revenir à l'Espace famille demande une nouvelle connexion du parent. */
async function deconnecterParent() {
  try { await apiFamille.deconnecter(); } catch { /* session déjà close */ }
  effacerCle(stockage(), comptes.CLE_ENFANT_ACTIF);
  etat.compte = null;
  etat.enfants = [];
  rafraichirFamille();
}

function brancherFamille() {
  if (!connexionActive()) return;
  ECRANS.push("famille");
  $("#connexion-google").addEventListener("click", () => connecterParent("google"));
  $("#connexion-microsoft").addEventListener("click", () => connecterParent("microsoft"));
  $("#essayer-demo").addEventListener("click", demarrerDemo);
  $("#deconnexion").addEventListener("click", deconnecterParent);
  $("#quitter-mode-enfant").addEventListener("click", deconnecterParent);
  $("#formulaire-enfant").addEventListener("submit", creerEnfant);
  $("#ouvrir-famille").addEventListener("click", () => naviguer("famille"));
  rafraichirFamille();
}

/* ---------- Mon compte (ADR 0024) ---------- */
// Compte facultatif : identifiant + mot de passe, enregistré sur l'appareil (vérificateur PBKDF2, jamais le mot de
// passe). La synchronisation, sur demande, envoie un instantané chiffré sous un pseudonyme dérivé d'une clé de
// synchronisation aléatoire (256 bits) créée sur l'appareil : rien à mémoriser. La clé reste sur l'appareil sous une
// enveloppe chiffrée par le mot de passe, passe à un autre appareil par un code d'appairage à usage unique (chiffré de
// bout en bout) ou par le kit de récupération (§2 bis). Les comptes qui utilisent encore une phrase secrète (v1)
// gardent leur accès et peuvent passer à la clé. La liaison du compte au serveur peut aussi être choisie seule.
// ADR 0032 §5 : l'agrégat du contrat d'événements (maîtrise, cartes de révision) suit aussi l'instantané chiffré. Clé
// facultative : écartée si l'instantané devient trop grand, et jamais effacée par un instantané qui ne la contient pas.
const CLES_FACULTATIVES = [evenements.CLE_STOCKAGE];
const CLES_SYNCHRONISEES = [profil.CLE_PSEUDO, progression.CLE_STOCKAGE, trophees.CLE_STOCKAGE, CLE_CAHIERS, ...CLES_FACULTATIVES];
/**
 * Clés de l'instantané chiffré envoyé (ADR 0024) : les données de positionnement n'y entrent qu'après acceptation des
 * conditions d'utilisation des données et choix de la synchronisation (ADR 0048). Retrait : absentes du prochain envoi.
 */
const clesAEnvoyer = () => [...CLES_SYNCHRONISEES, ...(positionnement.doitSynchroniser(etat.positionnement) ? [positionnement.CLE_STOCKAGE] : []),
  // Conversations avec les agents (lot 6) : seulement après acceptation de cgu-donnees-v2 et choix de la synchronisation.
  // Carnet d'orientation (ADR 0050 §9) : même consentement que les conversations.
  ...(conversations.doitSynchroniser(etat.conversations) ? [conversations.CLE_STOCKAGE, suivi.CLE_STOCKAGE, carnetModule.CLE_STOCKAGE] : [])];
/** À la récupération, une copie en ligne de ces données (venue d'un appareil qui a consenti) est reprise ; absente, la valeur locale reste. */
const CLES_RECUPEREES = [...CLES_SYNCHRONISEES, positionnement.CLE_STOCKAGE, conversations.CLE_STOCKAGE, suivi.CLE_STOCKAGE, carnetModule.CLE_STOCKAGE];
const CLES_FACULTATIVES_RECUPERATION = [...CLES_FACULTATIVES, positionnement.CLE_STOCKAGE, conversations.CLE_STOCKAGE, suivi.CLE_STOCKAGE, carnetModule.CLE_STOCKAGE];
// `provisoire` : mot de passe donné par le support, gardé en mémoire seulement le temps de le remplacer.
const compteEtat = { enregistrement: null, session: null, occupe: false, provisoire: null, minuteurAppairage: null };
const bornesCompte = {
  min: compteLocal.IDENTIFIANT_MIN, max: compteLocal.IDENTIFIANT_MAX
};
const modeCle = (e) => e?.synchro?.mode === compteLocal.MODE_CLE;
const estLie = (e) => e?.serveur === true || !!e?.synchro;

function chargerCompte() {
  const e = compteLocal.lireEnregistrement(lireCle(stockage(), compteLocal.CLE_COMPTE));
  compteEtat.enregistrement = e;
  const s = e ? compteLocal.lireSession(lireCle(sessionPreferences(), compteLocal.CLE_SESSION), e.identifiant) : null;
  // Jeton de synchronisation expiré (12 h) : la synchronisation redevient verrouillée.
  if (s?.synchro && !(s.synchro.expire > Date.now() / 1000)) s.synchro = null;
  compteEtat.session = s;
}

function sauverCompte() {
  const { enregistrement: e, session: s } = compteEtat;
  if (e) ecrireCle(stockage(), compteLocal.CLE_COMPTE, JSON.stringify(e));
  else effacerCle(stockage(), compteLocal.CLE_COMPTE);
  if (s) ecrireCle(sessionPreferences(), compteLocal.CLE_SESSION, JSON.stringify(s));
  else effacerCle(sessionPreferences(), compteLocal.CLE_SESSION);
}

async function apiCompte(route, { methode = "POST", corps, jeton } = {}) {
  const modePilote = $('meta[name="kermiclab-compte-pilote"]')?.content;
  const accesTest = etat.config.apiUrl === "" && (modePilote === "preprod" || modePilote === "recette");
  const donneesCompte = accesTest && route === "inscription"
    ? { ...corps, courriel: $("#courriel-compte-technique")?.value.trim().toLowerCase() ?? "" } : corps;
  const r = await fetch(urlApi(`/api/compte-local/${route}`), {
    method: methode, credentials: accesTest ? "same-origin" : "omit", cache: "no-store",
    headers: { ...(donneesCompte ? { "content-type": "application/json" } : {}), ...(jeton ? { authorization: `Bearer ${jeton}` } : {}) },
    body: donneesCompte ? JSON.stringify(donneesCompte) : undefined
  });
  let donnees = null;
  try { donnees = await r.json(); } catch { /* réponse vide (204) */ }
  return { statut: r.status, donnees };
}

/** Jeton de session serveur encore valable de l'onglet (compte lié ou synchronisation), ou null. */
function jetonCompte() {
  const s = compteEtat.session;
  const maintenant = Date.now() / 1000;
  if (s?.serveur?.expire > maintenant) return s.serveur.jeton;
  if (s?.synchro?.expire > maintenant) return s.synchro.jetonServeur;
  return null;
}

/** Affiche (ou efface) l'erreur d'un champ : `#id` et son message `#id-erreur`. */
function erreurChamp(id, message, erreurId = `${id}-erreur`) {
  const champ = $(`#${id}`);
  if (message) champ.setAttribute("aria-invalid", "true"); else champ.removeAttribute("aria-invalid");
  $(`#${erreurId}`).textContent = message;
  if (message) champ.focus();
  return !message;
}

function messageSynchro(cle, variables) {
  $("#synchro-message").textContent = cle ? t(cle, variables) : "";
}

function marquerReglesMdp() {
  const mdp = $("#compte-mdp").value;
  const manquants = new Set(compteLocal.validerMotDePasse(mdp).manquants ?? []);
  document.querySelectorAll("#compte-mdp-regles [data-regle]").forEach((li) => {
    const ok = li.dataset.regle === "longueur" ? [...mdp].length >= compteLocal.MOT_DE_PASSE_MIN
      : mdp.length > 0 && !manquants.has(li.dataset.regle);
    li.dataset.ok = String(ok);
  });
}

/** Message d'erreur d'un nouveau mot de passe (règles partagées avec le Worker), ou "". */
function erreurNouveauMdp(mdp, identifiant) {
  const m = compteLocal.validerMotDePasse(mdp, { identifiant });
  const manquants = (m.manquants ?? []).map((f) => t(`compteFamille_${f}`)).join(", ");
  return m.ok ? "" : t(`compteMdpErreur_${m.erreur}`, { min: compteLocal.MOT_DE_PASSE_MIN, max: compteLocal.MOT_DE_PASSE_MAX, manquants });
}

function masquerZonesSynchro() {
  clearTimeout(compteEtat.minuteurAppairage);
  $("#synchro-appairage-zone").hidden = true;
  $("#synchro-kit-zone").hidden = true;
  $("#synchro-code").textContent = "";
  $("#synchro-cle-recuperation").textContent = "";
}

function rafraichirCompte() {
  rafraichirBasculeNouvelle();
  const { enregistrement: e, session: s, provisoire } = compteEtat;
  $("#compte-identifiant-aide").textContent = t("compteIdentifiantAide", bornesCompte);
  $("#compte-mdp-regles [data-regle=longueur]").textContent = t("compteRegleLongueur", { min: compteLocal.MOT_DE_PASSE_MIN });
  $("#compte-memoire").hidden = etat.memoire;
  const lie = estLie(e);
  $("#ouvrir-connexion").dataset.i18n = s ? "compteTitre" : "compteSeConnecter";
  $("#ouvrir-connexion").textContent = t($("#ouvrir-connexion").dataset.i18n);
  $("#compte-options-connexion").hidden = !!s || !!provisoire;
  $("#liaison-ouvrir").hidden = lie;
  $("#compte-provisoire").hidden = !provisoire;
  $("#compte-creation").hidden = !!e || !!provisoire;
  $("#compte-connexion").hidden = !e || !!s || !!provisoire;
  $("#compte-ouvert").hidden = !e || !s || !!provisoire;
  if (e && !s) $("#compte-connexion-texte").textContent = t("compteConnexionTexte", { identifiant: e.identifiant });
  rafraichirFamilleCompte();
  // Mon abonnement (ADR 0034) : compte lié au serveur, session en ligne ouverte.
  const enLigne = !!e && !!s && estLie(e) && !!jetonCompte();
  $("#compte-souscription").hidden = !enLigne;
  $("#compte-recherche-web").hidden = !enLigne;
  if (!enLigne) {
    $("#compte-recherche-web").open = false;
    $("#recherche-web-reglages").replaceChildren();
    $("#recherche-web-message").textContent = "";
  }
  if (enLigne) void chargerSouscription();
  if (!e || !s) { masquerZonesSynchro(); return; }
  const active = !!e.synchro;
  const cle = modeCle(e);
  const deverrouillee = active && !!s.synchro;
  $("#compte-ouvert-texte").textContent = t(lie ? "connexionLiee" : "compteConnecte", { identifiant: e.identifiant });
  $("#synchro-statut").textContent = !active ? t("synchroInactive")
    : !deverrouillee ? t(cle ? "synchroVerrouilleeCle" : "synchroVerrouillee")
      : t(cle ? "synchroActiveCle" : "synchroActive", { version: e.synchro.version, maj: e.synchro.maj ? t("synchroMaj", { date: e.synchro.maj }) : "" });
  $("#synchro-activation").hidden = active;
  $("#synchro-deverrouillage").hidden = !active || deverrouillee;
  // Déverrouillage : phrase (v1) ; clé dont l'enveloppe s'ouvre avec le mot de passe ; clé à ressaisir (mot de passe
  // réinitialisé, l'ancienne enveloppe ne s'ouvre plus) par un code d'appairage ou le kit de récupération.
  const secretRequis = !cle || !e.synchro?.enveloppe;
  $("#synchro-dv-aide").textContent = t(!cle ? "synchroDeverrouillerAide" : secretRequis ? "synchroDeverrouillerAideSansCle" : "synchroDeverrouillerAideCle");
  $("#synchro-dv-phrase-label").textContent = t(cle ? "synchroSecretCleLabel" : "synchroPhraseLabel");
  $("#synchro-dv-secret").hidden = !secretRequis;
  $("#synchro-actions").hidden = !deverrouillee;
  $("#synchro-actions-cle").hidden = !(deverrouillee && cle && s.synchro.cleSynchro);
  $("#synchro-migration").hidden = !deverrouillee || cle;
  if (!deverrouillee) masquerZonesSynchro();
  $("#compte-suppression-aide").textContent = t(!active ? (lie ? "connexionSuppression" : "compteSuppressionAide") : deverrouillee ? "compteSuppressionAideSynchro" : "compteSuppressionAideVerrouille");
}

/**
 * Vérifie les identifiants côté D1 sans activer le transfert de progression. La session ouverte est gardée pour
 * l'onglet (Espace famille, ADR 0029) : elle ne transporte aucune progression chiffrée. `provisoire` : mot de passe
 * donné par le support, à remplacer avant tout autre usage.
 * @returns {Promise<{ jeton: string, expire: number, provisoire: boolean } | null>}
 */
async function verifierCompteEnLigne(identifiant, motDePasse, { inscrire, cible }) {
  const statut = $(cible);
  statut.textContent = t("synchroEnCours");
  try {
    const r = await ouvrirSessionServeur(identifiant, motDePasse, { inscrire });
    if (r.donnees?.jeton) {
      statut.textContent = "";
      return { jeton: r.donnees.jeton, expire: r.donnees.expire, provisoire: r.donnees.provisoire === true };
    }
    statut.textContent = t(r.statut === 409 ? "synchroIdentifiantPris" : erreurServeur(r));
  } catch {
    statut.textContent = t("synchroErreur");
  }
  return null;
}

/** Mot de passe provisoire reconnu par le serveur : l'écran demande d'en choisir un nouveau avant toute autre chose. */
function entrerModeProvisoire(identifiant, motDePasse, serveur) {
  compteEtat.provisoire = { identifiant, motDePasse, jeton: serveur.jeton };
  compteEtat.session = null;
  sauverCompte();
  rafraichirCompte();
  $("#provisoire-mdp").focus();
}

async function creerCompteLocal(ev) {
  ev.preventDefault();
  if (compteEtat.occupe) return;
  const id = compteLocal.validerIdentifiant($("#compte-identifiant").value);
  if (!erreurChamp("compte-identifiant", id.ok ? "" : t(`compteIdentifiantErreur_${id.erreur}`, bornesCompte))) return;
  const mdp = $("#compte-mdp").value;
  if (!erreurChamp("compte-mdp", erreurNouveauMdp(mdp, id.identifiant))) return;
  if (!erreurChamp("compte-mdp2", $("#compte-mdp2").value === mdp ? "" : t("compteMdpDifferents"))) return;
  compteEtat.occupe = true;
  try {
    const enregistrement = await compteLocal.creerEnregistrement(id.identifiant, mdp);
    let serveur = null;
    if ($("#liaison-creer-d1").checked) {
      serveur = await verifierCompteEnLigne(id.identifiant, mdp, { inscrire: true, cible: "#liaison-creer-etat" });
      if (!serveur) return;
      if (serveur.provisoire) {
        // Nouvel appareil d'un compte réinitialisé par le support : le compte de l'appareil sera créé avec le
        // nouveau mot de passe.
        $("#formulaire-compte-creer").reset();
        entrerModeProvisoire(id.identifiant, mdp, serveur);
        return;
      }
      enregistrement.serveur = true;
    }
    $("#liaison-creer-etat").textContent = "";
    compteEtat.enregistrement = enregistrement;
    compteEtat.session = { identifiant: id.identifiant, synchro: null, serveur: serveur && { jeton: serveur.jeton, expire: serveur.expire } };
    sauverCompte();
  } finally {
    compteEtat.occupe = false;
  }
  $("#formulaire-compte-creer").reset();
  marquerReglesMdp();
  rafraichirCompte();
  void chargerFamille();
  notifier(t("compteCree"), "🔐");
}

async function connecterCompteLocal(ev) {
  ev.preventDefault();
  if (compteEtat.occupe) return;
  const e = compteEtat.enregistrement;
  const mdp = $("#compte-connexion-mdp").value;
  if (!erreurChamp("compte-connexion-mdp", mdp ? "" : t("compteMdpRequis"), "compte-connexion-erreur")) return;
  compteEtat.occupe = true;
  try {
    const lie = estLie(e);
    let serveur = null;
    if (!await compteLocal.verifierMotDePasse(mdp, e)) {
      // Mot de passe changé par le parent (ADR 0029) ou réinitialisé par le support : le serveur fait foi pour un
      // compte lié ; le vérificateur de l'appareil est alors recalculé. L'enveloppe de la clé de synchronisation,
      // fermée par l'ancien mot de passe, ne s'ouvre plus : la clé se ressaisit (code d'appairage ou kit).
      serveur = lie ? await verifierCompteEnLigne(e.identifiant, mdp, { inscrire: false, cible: "#liaison-ouvrir-etat" }) : null;
      if (!erreurChamp("compte-connexion-mdp", serveur ? "" : t("compteMdpIncorrect"), "compte-connexion-erreur")) return;
      if (serveur.provisoire) {
        $("#formulaire-compte-connexion").reset();
        entrerModeProvisoire(e.identifiant, mdp, serveur);
        return;
      }
      const nouveau = await compteLocal.creerEnregistrement(e.identifiant, mdp);
      Object.assign(e, { verificateur: nouveau.verificateur, sel: nouveau.sel, iterations: nouveau.iterations });
      if (modeCle(e) && !await compteLocal.ouvrirEnveloppe(e.synchro.enveloppe, mdp, e.identifiant)) e.synchro.enveloppe = null;
    } else if (lie || $("#liaison-ouvrir-d1").checked) {
      serveur = await verifierCompteEnLigne(e.identifiant, mdp, { inscrire: !lie, cible: "#liaison-ouvrir-etat" });
      if (!serveur) return;
      if (serveur.provisoire) {
        $("#formulaire-compte-connexion").reset();
        entrerModeProvisoire(e.identifiant, mdp, serveur);
        return;
      }
      e.serveur = true;
    }
    $("#liaison-ouvrir-etat").textContent = "";
    compteEtat.session = { identifiant: e.identifiant, synchro: null, serveur: serveur && { jeton: serveur.jeton, expire: serveur.expire } };
    // Clé de synchronisation : déverrouillée d'office par le mot de passe, rien d'autre à saisir.
    const cle = serveur && modeCle(e) ? await compteLocal.ouvrirEnveloppe(e.synchro.enveloppe, mdp, e.identifiant) : null;
    if (cle) await ouvrirSynchroCle(cle, serveur.jeton, serveur.expire);
    sauverCompte();
  } finally {
    compteEtat.occupe = false;
  }
  $("#formulaire-compte-connexion").reset();
  rafraichirCompte();
  void chargerFamille();
  notifier(t("compteConnecte", { identifiant: e.identifiant }), "🔓");
}

/**
 * Change le mot de passe sur le serveur (route `mot-de-passe`) ; toutes les sessions y sont fermées et une nouvelle
 * est ouverte. @returns {Promise<{ jeton: string, expire: number } | string>} la session, ou la clé du message d'erreur.
 */
async function changerMotDePasseServeur(jeton, identifiant, actuel, nouveau) {
  const r = await apiCompte("mot-de-passe", { jeton, corps: { identifiant, motDePasse: actuel, nouveau } });
  if (r.statut === 200 && r.donnees?.jeton) return { jeton: r.donnees.jeton, expire: r.donnees.expire };
  if (r.statut === 400 && r.donnees?.erreur === "mot-de-passe-identique") return "compteMdpIdentique";
  if (r.statut === 400) return "efErreur_motDePasse";
  return erreurServeur(r);
}

/** Mot de passe provisoire (support) remplacé par un mot de passe choisi : le compte de l'appareil est mis à jour. */
async function remplacerMdpProvisoire(ev) {
  ev.preventDefault();
  const p = compteEtat.provisoire;
  if (compteEtat.occupe || !p) return;
  const nouveau = $("#provisoire-mdp").value;
  if (!erreurChamp("provisoire-mdp", erreurNouveauMdp(nouveau, p.identifiant))) return;
  if (!erreurChamp("provisoire-mdp2", $("#provisoire-mdp2").value === nouveau ? "" : t("compteMdpDifferents"))) return;
  compteEtat.occupe = true;
  try {
    const r = await changerMotDePasseServeur(p.jeton, p.identifiant, p.motDePasse, nouveau);
    if (typeof r === "string") { erreurChamp("provisoire-mdp", t(r, { min: compteLocal.MOT_DE_PASSE_MIN })); return; }
    const nouvel = await compteLocal.creerEnregistrement(p.identifiant, nouveau);
    const e = compteEtat.enregistrement?.identifiant === p.identifiant ? compteEtat.enregistrement : nouvel;
    Object.assign(e, { verificateur: nouvel.verificateur, sel: nouvel.sel, iterations: nouvel.iterations, serveur: true });
    // L'enveloppe fermée par l'ancien mot de passe (oublié) ne s'ouvrira plus : la clé se ressaisit.
    if (modeCle(e)) e.synchro.enveloppe = null;
    compteEtat.enregistrement = e;
    compteEtat.session = { identifiant: p.identifiant, synchro: null, serveur: r };
    compteEtat.provisoire = null;
    sauverCompte();
    $("#formulaire-compte-provisoire").reset();
    rafraichirCompte();
    void chargerFamille();
    notifier(t("compteMdpChange"), "🔐");
  } catch {
    erreurChamp("provisoire-mdp", t("synchroErreur"));
  } finally {
    compteEtat.occupe = false;
  }
}

/** Changement de mot de passe d'un compte ouvert : sur le serveur si le compte est lié, puis sur l'appareil. */
async function changerMotDePasse(ev) {
  ev.preventDefault();
  if (compteEtat.occupe) return;
  const e = compteEtat.enregistrement;
  const actuel = $("#compte-mdp-actuel").value;
  const nouveau = $("#compte-mdp-nouveau").value;
  for (const id of ["compte-mdp-actuel", "compte-mdp-nouveau", "compte-mdp-nouveau2"]) erreurChamp(id, "");
  if (!erreurChamp("compte-mdp-actuel", actuel ? "" : t("compteMdpRequis"))) return;
  if (!erreurChamp("compte-mdp-nouveau", erreurNouveauMdp(nouveau, e.identifiant))) return;
  if (!erreurChamp("compte-mdp-nouveau", nouveau !== actuel ? "" : t("compteMdpIdentique"))) return;
  if (!erreurChamp("compte-mdp-nouveau2", $("#compte-mdp-nouveau2").value === nouveau ? "" : t("compteMdpDifferents"))) return;
  if (!erreurChamp("compte-mdp-actuel", await compteLocal.verifierMotDePasse(actuel, e) ? "" : t("compteMdpIncorrect"))) return;
  compteEtat.occupe = true;
  try {
    const s = compteEtat.session;
    if (estLie(e)) {
      let jeton = jetonCompte();
      if (!jeton) {
        const o = await ouvrirSessionServeur(e.identifiant, actuel, { inscrire: false });
        if (!o.donnees?.jeton) { erreurChamp("compte-mdp-actuel", t(erreurServeur(o))); return; }
        jeton = o.donnees.jeton;
      }
      const r = await changerMotDePasseServeur(jeton, e.identifiant, actuel, nouveau);
      if (typeof r === "string") { erreurChamp("compte-mdp-nouveau", t(r, { min: compteLocal.MOT_DE_PASSE_MIN })); return; }
      // Les anciennes sessions sont fermées par le serveur : la nouvelle sert au compte lié et à la synchronisation.
      s.serveur = r;
      if (s.synchro) Object.assign(s.synchro, { jetonServeur: r.jeton, expire: r.expire });
    }
    const cle = modeCle(e) ? s.synchro?.cleSynchro ?? await compteLocal.ouvrirEnveloppe(e.synchro.enveloppe, actuel, e.identifiant) : null;
    const nouvel = await compteLocal.creerEnregistrement(e.identifiant, nouveau);
    Object.assign(e, { verificateur: nouvel.verificateur, sel: nouvel.sel, iterations: nouvel.iterations });
    if (cle) e.synchro.enveloppe = await compteLocal.envelopperCle(cle, nouveau, e.identifiant);
    sauverCompte();
    $("#formulaire-compte-mdp").reset();
    $("#compte-changer-mdp").open = false;
    rafraichirCompte();
    notifier(t("compteMdpChange"), "🔐");
  } catch {
    erreurChamp("compte-mdp-actuel", t("synchroErreur"));
  } finally {
    compteEtat.occupe = false;
  }
}

function deconnecterCompteLocal() {
  for (const jeton of new Set([compteEtat.session?.synchro?.jetonServeur, compteEtat.session?.serveur?.jeton, compteEtat.provisoire?.jeton].filter(Boolean))) {
    void apiCompte("deconnexion", { jeton }).catch(() => {});
  }
  compteEtat.session = null;
  compteEtat.provisoire = null;
  sauverCompte();
  oublierFamille();
  oublierMoi();
  oublierSouscription();
  messageSynchro("");
  rafraichirCompte();
  notifier(t("compteDeconnecte"), "👋");
}

/** Message d'une réponse d'erreur du serveur ; une session expirée reverrouille la synchronisation. */
function erreurServeur({ statut, donnees }) {
  if (statut === 401 && donnees?.erreur === "non-connecte" && compteEtat.session) {
    compteEtat.session.synchro = null;
    sauverCompte();
    rafraichirCompte();
    return "synchroSessionExpiree";
  }
  if (statut === 401) return "synchroIdentifiantsInvalides";
  if (statut === 403 && donnees?.erreur === "mot-de-passe-provisoire") return "compteProvisoireRequis";
  if (statut === 429) return "synchroTropDeTentatives";
  if (statut === 503) return "synchroIndisponible";
  return "synchroErreur";
}

const jourLocal = () => new Date().toISOString().slice(0, 10);
const preuveSynchro = () => ({ pseudonyme: compteEtat.session.synchro.pseudonyme, jeton: compteEtat.session.synchro.jeton });

/** Déverrouille la synchronisation de l'onglet avec la clé (v2) : secrets dérivés, gardés pour l'onglet seulement. */
async function ouvrirSynchroCle(cle, jetonServeur, expire) {
  const secrets = await compteLocal.deriverSecretsCle(cle, compteEtat.enregistrement.identifiant);
  compteEtat.session.synchro = { pseudonyme: secrets.pseudonyme, jeton: secrets.jeton, cle: secrets.cle, cleSynchro: cle, jetonServeur, expire };
  return secrets;
}

/**
 * Reconnaît le secret saisi pour retrouver ou déverrouiller la synchronisation : code d'appairage (16 caractères),
 * clé de récupération (56 caractères), sinon phrase secrète de l'ancienne méthode (si `phraseAdmise`).
 * @returns {Promise<{ type: "code", code: string } | { type: "cle", cle: string } | { type: "phrase", phrase: string } | { erreur: string }>}
 */
async function classerSecret(texte, { phraseAdmise }) {
  const propre = String(texte ?? "").toUpperCase().replace(/[\s-]/g, "");
  const base32 = /^[0-9A-Z]+$/.test(propre);
  if (base32 && propre.length === 16) {
    const code = compteLocal.lireCodeAppairage(propre);
    if (code) return { type: "code", code };
  }
  if (base32 && propre.length >= 50 && propre.length <= 62) {
    const r = await compteLocal.lireCleRecuperation(propre);
    return r.ok ? { type: "cle", cle: r.cle } : { erreur: r.erreur === "controle" ? "synchroCleFaute" : "synchroCleFormat" };
  }
  if (!phraseAdmise) return { erreur: "synchroSecretInconnu" };
  const p = compteLocal.validerPassphrase(texte);
  return p.ok ? { type: "phrase", phrase: texte } : { erreur: "synchroSecretInconnu" };
}

/** Clé de synchronisation obtenue d'un code d'appairage (boîte chiffrée de bout en bout, retirée une seule fois). */
async function cleDepuisAppairage(code, jetonServeur) {
  const a = await compteLocal.deriverAppairage(code, compteEtat.enregistrement.identifiant);
  const r = await apiCompte("appairage/lire", { jeton: jetonServeur, corps: { boite: a.boite, jeton: a.jeton } });
  if (r.statut === 404) return { erreur: "synchroCodeInvalide" };
  if (r.statut !== 200) return { erreur: erreurServeur(r) };
  try {
    const contenu = await compteLocal.dechiffrer(a.cle, a.boite, r.donnees);
    return compteLocal.FORMAT_CLE_SYNCHRO.test(contenu?.cle) ? { cle: contenu.cle } : { erreur: "synchroCodeInvalide" };
  } catch {
    return { erreur: "synchroCodeInvalide" };
  }
}

/** Envoie l'instantané chiffré ; renvoie la clé du message à afficher. */
async function envoyerInstantane() {
  const { synchro } = compteEtat.session;
  const e = compteEtat.enregistrement;
  sauverSession();
  const instant = compteLocal.alleger(compteLocal.instantane((cle) => lireCle(stockage(), cle), clesAEnvoyer()), CLES_FACULTATIVES);
  const boite = await compteLocal.chiffrer(synchro.cle, synchro.pseudonyme, instant);
  const r = await apiCompte("donnees", { methode: "PUT", jeton: synchro.jetonServeur, corps: { ...preuveSynchro(), versionAttendue: e.synchro.version, ...boite } });
  if (r.statut === 200) {
    e.synchro.version = r.donnees.version;
    e.synchro.maj = jourLocal();
    sauverCompte();
    return ["synchroEnvoyees", { version: r.donnees.version }];
  }
  if (r.statut === 409 && Number.isInteger(r.donnees?.version)) {
    // Un autre appareil a écrit : un nouvel envoi remplacera sciemment sa version.
    e.synchro.version = r.donnees.version;
    sauverCompte();
    return ["synchroConflit"];
  }
  return [erreurServeur(r)];
}

/** Connexion au serveur : inscription au premier usage, sinon connexion (même identifiant et mot de passe). */
async function ouvrirSessionServeur(identifiant, motDePasse, { inscrire }) {
  if (inscrire) {
    const r = await apiCompte("inscription", { corps: { identifiant, motDePasse } });
    if (r.statut === 201) return { ...r, nouveau: true };
    if (r.statut !== 409) return r;
  }
  const r = await apiCompte("connexion", { corps: { identifiant, motDePasse } });
  if (inscrire && r.statut === 401) return { statut: 409, donnees: { erreur: "identifiant-pris" } };
  return { ...r, nouveau: false };
}

/** Activation : une clé de synchronisation neuve est créée sur l'appareil, puis le kit de récupération est affiché. */
async function activerSynchro(ev) {
  ev.preventDefault();
  if (compteEtat.occupe) return;
  const e = compteEtat.enregistrement;
  const mdp = $("#synchro-mdp").value;
  for (const id of ["synchro-mdp", "synchro-compris"]) erreurChamp(id, "");
  if (!erreurChamp("synchro-mdp", mdp ? "" : t("compteMdpRequis"))) return;
  if (!erreurChamp("synchro-compris", $("#synchro-compris").checked ? "" : t("synchroComprisRequis"))) return;
  if (!erreurChamp("synchro-mdp", await compteLocal.verifierMotDePasse(mdp, e) ? "" : t("compteMdpIncorrect"))) return;
  compteEtat.occupe = true;
  messageSynchro("synchroEnCours");
  try {
    const dispo = await apiCompte("etat", { methode: "GET" });
    if (!dispo.donnees?.disponible) { messageSynchro("synchroIndisponible"); return; }
    const s = await ouvrirSessionServeur(e.identifiant, mdp, { inscrire: true });
    if (s.statut === 409) { messageSynchro("synchroIdentifiantPris"); return; }
    if (!s.donnees?.jeton) { messageSynchro(erreurServeur(s)); return; }
    const cle = compteLocal.genererCleSynchro();
    const secrets = await ouvrirSynchroCle(cle, s.donnees.jeton, s.donnees.expire);
    e.synchro = { mode: compteLocal.MODE_CLE, empreinte: secrets.empreinte, version: 0, maj: null, enveloppe: await compteLocal.envelopperCle(cle, mdp, e.identifiant) };
    sauverCompte();
    // Clé neuve : rien n'existe encore sous ce pseudonyme, l'instantané part directement.
    const [cleMessage, variables] = await envoyerInstantane();
    if (cleMessage !== "synchroEnvoyees") {
      compteEtat.session.synchro = null;
      e.synchro = null;
      sauverCompte();
      messageSynchro(cleMessage, variables);
      return;
    }
    $("#formulaire-synchro-activer").reset();
    rafraichirCompte();
    void chargerFamille(); // session en ligne ouverte : rôles (Famille, Contributions, Professeur) à charger
    await afficherKit();
    messageSynchro("synchroActiveeCle");
  } catch {
    messageSynchro("synchroErreur");
  } finally {
    compteEtat.occupe = false;
  }
}

/**
 * Retrouver ses données sur cet appareil : code d'appairage affiché sur un autre appareil, clé du kit de récupération
 * ou phrase secrète de l'ancienne méthode. Rien n'est créé en ligne : la synchronisation reprend celle qui existe.
 */
async function retrouverSynchro(ev) {
  ev.preventDefault();
  if (compteEtat.occupe) return;
  const e = compteEtat.enregistrement;
  const mdp = $("#synchro-rt-mdp").value;
  const erreur = (cle) => erreurChamp(cle?.champ ?? "synchro-rt-secret", cle ? t(cle.message ?? cle) : "", "synchro-rt-erreur");
  erreur(null);
  if (!mdp) return erreur({ champ: "synchro-rt-mdp", message: "compteMdpRequis" });
  if (!await compteLocal.verifierMotDePasse(mdp, e)) return erreur({ champ: "synchro-rt-mdp", message: "compteMdpIncorrect" });
  const secret = await classerSecret($("#synchro-rt-secret").value, { phraseAdmise: true });
  if (secret.erreur) return erreur(secret.erreur);
  compteEtat.occupe = true;
  try {
    const s = await ouvrirSessionServeur(e.identifiant, mdp, { inscrire: false });
    if (!s.donnees?.jeton) return erreur({ champ: "synchro-rt-mdp", message: erreurServeur(s) });
    let cle = secret.cle ?? null;
    if (secret.type === "code") {
      const r = await cleDepuisAppairage(secret.code, s.donnees.jeton);
      if (r.erreur) return erreur(r.erreur);
      cle = r.cle;
    }
    let secrets;
    if (cle) {
      secrets = await ouvrirSynchroCle(cle, s.donnees.jeton, s.donnees.expire);
      e.synchro = { mode: compteLocal.MODE_CLE, empreinte: secrets.empreinte, version: 0, maj: null, enveloppe: await compteLocal.envelopperCle(cle, mdp, e.identifiant) };
    } else {
      secrets = await compteLocal.deriverSecrets(secret.phrase, e.identifiant);
      compteEtat.session.synchro = { pseudonyme: secrets.pseudonyme, jeton: secrets.jeton, cle: secrets.cle, jetonServeur: s.donnees.jeton, expire: s.donnees.expire };
      e.synchro = { empreinte: secrets.empreinte, version: 0, maj: null };
    }
    const lu = await apiCompte("donnees/lire", { jeton: s.donnees.jeton, corps: preuveSynchro() });
    const trouve = lu.statut === 200 && lu.donnees?.version > 0;
    // Phrase (ancienne méthode) sans données : aucune nouvelle synchronisation par phrase, on propose la clé.
    if (lu.statut !== 200 || (!trouve && !cle)) {
      compteEtat.session.synchro = null;
      e.synchro = null;
      return erreur(lu.statut !== 200 ? erreurServeur(lu) : "synchroAucuneDonneePhrase");
    }
    if (trouve) {
      e.synchro.version = lu.donnees.version;
      e.synchro.maj = lu.donnees.maj ?? null;
    }
    sauverCompte();
    $("#formulaire-synchro-retrouver").reset();
    $("#synchro-retrouver").open = false;
    rafraichirCompte();
    void chargerFamille();
    messageSynchro(trouve ? (cle ? "synchroDonneesTrouveesCle" : "synchroDonneesTrouvees") : "synchroAucuneDonneeCle");
  } catch {
    erreur("synchroErreur");
  } finally {
    if (!compteEtat.session?.synchro) sauverCompte();
    compteEtat.occupe = false;
  }
}

async function deverrouillerSynchro(ev) {
  ev.preventDefault();
  if (compteEtat.occupe) return;
  const e = compteEtat.enregistrement;
  const mdp = $("#synchro-dv-mdp").value;
  const saisie = $("#synchro-dv-phrase").value;
  const cleMode = modeCle(e);
  const secretRequis = !cleMode || !e.synchro.enveloppe;
  if (!erreurChamp("synchro-dv-mdp", mdp && (saisie || !secretRequis) ? "" : t("compteMdpRequis"), "synchro-dv-erreur")) return;
  if (!erreurChamp("synchro-dv-mdp", await compteLocal.verifierMotDePasse(mdp, e) ? "" : t("compteMdpIncorrect"), "synchro-dv-erreur")) return;
  compteEtat.occupe = true;
  try {
    if (!cleMode) {
      const secrets = await compteLocal.deriverSecrets(saisie, e.identifiant);
      // L'empreinte gardée sur l'appareil reconnaît une phrase mal saisie, sans rien demander au serveur.
      if (!erreurChamp("synchro-dv-phrase", compteLocal.egalesTempsConstant(secrets.empreinte, e.synchro.empreinte) ? "" : t("synchroPhraseIncorrecte"), "synchro-dv-erreur")) return;
      const s = await ouvrirSessionServeur(e.identifiant, mdp, { inscrire: false });
      if (!s.donnees?.jeton) { erreurChamp("synchro-dv-mdp", t(erreurServeur(s)), "synchro-dv-erreur"); return; }
      compteEtat.session.synchro = { pseudonyme: secrets.pseudonyme, jeton: secrets.jeton, cle: secrets.cle, jetonServeur: s.donnees.jeton, expire: s.donnees.expire };
    } else {
      let cle = secretRequis ? null : await compteLocal.ouvrirEnveloppe(e.synchro.enveloppe, mdp, e.identifiant);
      const secret = cle ? null : await classerSecret(saisie, { phraseAdmise: false });
      if (secret?.erreur) {
        if (!secretRequis) { e.synchro.enveloppe = null; rafraichirCompte(); }
        erreurChamp(secretRequis ? "synchro-dv-phrase" : "synchro-dv-mdp", t(saisie ? secret.erreur : "synchroDeverrouillerAideSansCle"), "synchro-dv-erreur");
        return;
      }
      const s = await ouvrirSessionServeur(e.identifiant, mdp, { inscrire: false });
      if (!s.donnees?.jeton) { erreurChamp("synchro-dv-mdp", t(erreurServeur(s)), "synchro-dv-erreur"); return; }
      if (secret?.type === "code") {
        const r = await cleDepuisAppairage(secret.code, s.donnees.jeton);
        if (r.erreur) { erreurChamp("synchro-dv-phrase", t(r.erreur), "synchro-dv-erreur"); return; }
        cle = r.cle;
      } else if (secret) cle = secret.cle;
      const secrets = await compteLocal.deriverSecretsCle(cle, e.identifiant);
      if (!erreurChamp("synchro-dv-phrase", compteLocal.egalesTempsConstant(secrets.empreinte, e.synchro.empreinte) ? "" : t("synchroCleIncorrecte"), "synchro-dv-erreur")) return;
      await ouvrirSynchroCle(cle, s.donnees.jeton, s.donnees.expire);
      // Clé ressaisie : nouvelle enveloppe fermée par le mot de passe actuel.
      if (secret) e.synchro.enveloppe = await compteLocal.envelopperCle(cle, mdp, e.identifiant);
    }
    sauverCompte();
    $("#formulaire-synchro-deverrouiller").reset();
    rafraichirCompte();
    void chargerFamille();
    messageSynchro("synchroDeverrouillee");
  } catch {
    erreurChamp("synchro-dv-mdp", t("synchroErreur"), "synchro-dv-erreur");
  } finally {
    compteEtat.occupe = false;
  }
}

/**
 * Passage de la phrase secrète (v1) à une clé de synchronisation : la copie en ligne (ou, à défaut, celle de
 * l'appareil) est chiffrée sous le nouveau pseudonyme, puis l'ancienne copie est effacée.
 */
async function migrerSynchro(ev) {
  ev.preventDefault();
  if (compteEtat.occupe) return;
  const e = compteEtat.enregistrement;
  const mdp = $("#synchro-mg-mdp").value;
  if (!erreurChamp("synchro-mg-mdp", mdp ? "" : t("compteMdpRequis"))) return;
  if (!erreurChamp("synchro-mg-mdp", await compteLocal.verifierMotDePasse(mdp, e) ? "" : t("compteMdpIncorrect"))) return;
  compteEtat.occupe = true;
  messageSynchro("synchroEnCours");
  try {
    const ancienne = compteEtat.session.synchro;
    const lu = await apiCompte("donnees/lire", { jeton: ancienne.jetonServeur, corps: preuveSynchro() });
    if (lu.statut !== 200) { messageSynchro(erreurServeur(lu)); return; }
    let instant = compteLocal.alleger(compteLocal.instantane((cle) => lireCle(stockage(), cle), clesAEnvoyer()), CLES_FACULTATIVES);
    if (lu.donnees?.version > 0) {
      try { instant = await compteLocal.dechiffrer(ancienne.cle, ancienne.pseudonyme, lu.donnees); } catch { messageSynchro("synchroIllisible"); return; }
    }
    const cle = compteLocal.genererCleSynchro();
    const secrets = await compteLocal.deriverSecretsCle(cle, e.identifiant);
    const boite = await compteLocal.chiffrer(secrets.cle, secrets.pseudonyme, instant);
    const r = await apiCompte("donnees", { methode: "PUT", jeton: ancienne.jetonServeur, corps: { pseudonyme: secrets.pseudonyme, jeton: secrets.jeton, versionAttendue: 0, ...boite } });
    if (r.statut !== 200) { messageSynchro(erreurServeur(r)); return; }
    await apiCompte("donnees/supprimer", { jeton: ancienne.jetonServeur, corps: preuveSynchro() });
    await ouvrirSynchroCle(cle, ancienne.jetonServeur, ancienne.expire);
    e.synchro = { mode: compteLocal.MODE_CLE, empreinte: secrets.empreinte, version: r.donnees.version, maj: jourLocal(), enveloppe: await compteLocal.envelopperCle(cle, mdp, e.identifiant) };
    sauverCompte();
    $("#formulaire-synchro-migrer").reset();
    $("#synchro-migration").open = false;
    rafraichirCompte();
    await afficherKit();
    messageSynchro("synchroMigree");
  } catch {
    messageSynchro("synchroErreur");
  } finally {
    compteEtat.occupe = false;
  }
}

/** Code d'appairage : la clé part chiffrée de bout en bout vers un autre appareil du même compte (10 minutes, une fois). */
async function appairerAppareil() {
  if (compteEtat.occupe) return;
  const synchro = compteEtat.session?.synchro;
  if (!synchro?.cleSynchro) return;
  compteEtat.occupe = true;
  try {
    const code = compteLocal.genererCodeAppairage();
    const a = await compteLocal.deriverAppairage(code, compteEtat.enregistrement.identifiant);
    const boite = await compteLocal.chiffrer(a.cle, a.boite, { v: 1, cle: synchro.cleSynchro });
    const r = await apiCompte("appairage", { methode: "PUT", jeton: synchro.jetonServeur, corps: { boite: a.boite, jeton: a.jeton, ...boite } });
    if (r.statut !== 200) { messageSynchro(erreurServeur(r)); return; }
    const fin = new Date(r.donnees.expire * 1000);
    $("#synchro-code").textContent = code;
    $("#synchro-code-aide").textContent = t("synchroAppairageAide", { heure: fin.toLocaleTimeString(etat.langue, { hour: "2-digit", minute: "2-digit" }) });
    $("#synchro-appairage-zone").hidden = false;
    clearTimeout(compteEtat.minuteurAppairage);
    compteEtat.minuteurAppairage = setTimeout(() => { $("#synchro-appairage-zone").hidden = true; $("#synchro-code").textContent = ""; }, Math.max(0, fin - Date.now()));
    messageSynchro("");
  } catch {
    messageSynchro("synchroErreur");
  } finally {
    compteEtat.occupe = false;
  }
}

/** Kit de récupération : la clé, lisible et vérifiable (somme de contrôle), à garder hors de l'appareil. */
async function afficherKit() {
  const cle = compteEtat.session?.synchro?.cleSynchro;
  if (!cle) return;
  $("#synchro-cle-recuperation").textContent = await compteLocal.formaterCleRecuperation(cle);
  $("#synchro-kit-zone").hidden = false;
}

function telechargerTexte(texte, nom, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([texte], { type: `${type};charset=utf-8` }));
  const lien = element("a", { attributs: { href: url, download: nom } });
  document.body.append(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

async function copier(texte) {
  try { await navigator.clipboard.writeText(texte); notifier(t("copie"), "📋"); } catch { /* presse-papiers refusé : le texte reste sélectionnable */ }
}

async function envoyerSynchro() {
  if (compteEtat.occupe) return;
  compteEtat.occupe = true;
  messageSynchro("synchroEnCours");
  try {
    messageSynchro(...await envoyerInstantane());
    rafraichirCompte();
  } catch {
    messageSynchro("synchroErreur");
  } finally {
    compteEtat.occupe = false;
  }
}

async function recupererSynchro(ev) {
  const bouton = ev.currentTarget;
  // Confirmation en deux temps : la récupération remplace les données de l'appareil.
  if (bouton.dataset.confirmer !== "1") {
    bouton.dataset.confirmer = "1";
    bouton.textContent = t("synchroRecupererConfirmer");
    return;
  }
  delete bouton.dataset.confirmer;
  bouton.textContent = t("synchroRecuperer");
  if (compteEtat.occupe) return;
  compteEtat.occupe = true;
  messageSynchro("synchroEnCours");
  try {
    const { synchro } = compteEtat.session;
    const lu = await apiCompte("donnees/lire", { jeton: synchro.jetonServeur, corps: preuveSynchro() });
    if (lu.statut !== 200) { messageSynchro(erreurServeur(lu)); return; }
    if (!(lu.donnees?.version > 0)) { messageSynchro("synchroAucuneDonnee"); return; }
    let instant;
    try { instant = await compteLocal.dechiffrer(synchro.cle, synchro.pseudonyme, lu.donnees); } catch { messageSynchro("synchroIllisible"); return; }
    if (!compteLocal.restaurer(instant, CLES_RECUPEREES, (cle, v) => ecrireCle(stockage(), cle, v), (cle) => effacerCle(stockage(), cle), CLES_FACULTATIVES_RECUPERATION)) {
      messageSynchro("synchroIllisible");
      return;
    }
    const e = compteEtat.enregistrement;
    e.synchro.version = lu.donnees.version;
    e.synchro.maj = lu.donnees.maj ?? null;
    sauverCompte();
    // Les données restaurées (pseudo, progression, trophées, cahiers, maîtrise) sont relues au rechargement.
    location.reload();
  } catch {
    messageSynchro("synchroErreur");
  } finally {
    compteEtat.occupe = false;
  }
}

async function chargerProfilWeb() {
  const jeton = jetonCompte();
  const zone = $("#recherche-web-reglages");
  const message = $("#recherche-web-message");
  zone.replaceChildren();
  if (!jeton) return;
  message.textContent = t("synchroEnCours");
  try {
    const { statut, donnees } = await apiCompte("web-research", { methode: "GET", jeton });
    if (jeton !== jetonCompte() || !$("#compte-recherche-web").open) return;
    if (statut !== 200) { message.textContent = t("rechercheWebErreur"); return; }
    message.textContent = donnees.activationAutorisee ? "" : t("rechercheWebParentRequis");
    const agir = async (route, corps, bouton) => {
      if (jeton !== jetonCompte()) return;
      bouton.disabled = true;
      try {
        const r = await apiCompte(route, { methode: "PUT", corps, jeton });
        if (jeton !== jetonCompte()) return;
        if (r.statut === 204) await chargerProfilWeb();
        else message.textContent = t(r.statut === 403 ? "rechercheWebParentRequis" : "rechercheWebErreur");
      } catch {
        if (jeton === jetonCompte()) message.textContent = t("rechercheWebErreur");
      } finally { bouton.disabled = false; }
    };
    const formulaire = element("form", { classe: "formulaire-profil" });
    const internet = element("input", { attributs: { type: "checkbox" } });
    internet.checked = donnees.internet && donnees.activationAutorisee;
    internet.disabled = !donnees.activationAutorisee;
    const groupe = element("fieldset");
    groupe.append(element("legend", { cle: "rechercheWebAgents" }));
    const cases = donnees.agentsDisponibles.map((id) => {
      const entree = element("input", { attributs: { type: "checkbox" } });
      entree.checked = donnees.agents[id] === true;
      const nom = ficheAgent(id)?.nom;
      const etiquette = typeof nom === "string" ? nom : nom?.[etat.langue] ?? id;
      const label = element("label", { classe: "admin-ligne" });
      label.append(entree, document.createTextNode(etiquette));
      groupe.append(label, document.createElement("br"));
      return [id, entree];
    });
    const optIn = element("label");
    optIn.append(internet, element("span", { cle: "rechercheWebActiver" }));
    const sauver = element("button", { classe: "secondaire", cle: "efEnregistrer", attributs: { type: "submit" } });
    formulaire.append(optIn, groupe, sauver);
    formulaire.addEventListener("submit", (ev) => {
      ev.preventDefault();
      void agir("web-research", { internet: internet.checked, agents: Object.fromEntries(cases.map(([id, c]) => [id, c.checked])) }, sauver);
    });
    const sources = element("ul");
    for (const { domaine, statut: etatSource } of donnees.sources) {
      const retirer = element("button", { classe: "secondaire petit-bouton", cle: "rechercheWebRetirer", attributs: { type: "button" } });
      retirer.addEventListener("click", () => agir("web-research/sources", { action: "retirer", domaine }, retirer));
      const ligne = element("li");
      ligne.append(document.createTextNode(`${domaine} · ${t(`rechercheWebSource_${etatSource}`)} `), retirer);
      sources.append(ligne);
    }
    const proposition = element("form", { classe: "formulaire-profil" });
    proposition.append(champ("recherche-web-domaine", "rechercheWebDomaine", { type: "text", name: "domaine", required: "", maxlength: "253", spellcheck: "false" }));
    const ajouter = element("button", { classe: "secondaire", cle: "rechercheWebProposer", attributs: { type: "submit" } });
    proposition.append(ajouter);
    proposition.addEventListener("submit", (ev) => {
      ev.preventDefault();
      void agir("web-research/sources", { action: "proposer", domaine: new FormData(proposition).get("domaine") }, ajouter);
    });
    zone.replaceChildren(formulaire, sources, proposition);
  } catch {
    if (jeton === jetonCompte()) message.textContent = t("rechercheWebErreur");
  }
}

function rendreSourcesWeb(sources) {
  const liens = element("ul");
  for (const source of Array.isArray(sources) ? sources.slice(0, 4) : []) {
    let url;
    try { url = new URL(source.url); } catch { continue; }
    if (url.protocol !== "https:" || url.username || url.password || url.port || url.search || url.hash) continue;
    const item = element("li");
    item.append(element("a", { texte: url.hostname, attributs: { href: url.href, target: "_blank", rel: "noopener noreferrer" } }));
    if (/^\d{4}-\d{2}-\d{2}$/.test(source.consulteLe)) item.append(document.createTextNode(` · ${source.consulteLe}`));
    liens.append(item);
  }
  if (!liens.childElementCount) return null;
  const details = element("details", { classe: "details-sources" });
  details.append(element("summary", { cle: "rechercheWebSources" }), liens);
  return details;
}

/** Le complément V2 est facultatif, éphémère et distinct des liens de découverte V1. */
function rendreComplementWebV2(complement) {
  const borne = (v, max) => typeof v === "string" && v.length <= max && v.trim().length > 0;
  if (!borne(complement?.reponse, 1500) || !Array.isArray(complement.citations) ||
      complement.citations.length < 1 || complement.citations.length > 2) return null;
  const ids = new Set();
  const liste = element("ul");
  for (const citation of complement.citations) {
    if (typeof citation?.id !== "string" || !/^[a-z0-9][a-z0-9-]{0,47}$/.test(citation.id) || ids.has(citation.id) ||
        !borne(citation.titre, 120) || !borne(citation.editeur, 80) || !borne(citation.url, 1024) ||
        typeof citation.consulteeLe !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(citation.consulteeLe)) return null;
    let url;
    try {
      url = new URL(citation.url);
      if (new Date(citation.consulteeLe).toISOString() !== citation.consulteeLe) return null;
    } catch { return null; }
    if (url.protocol !== "https:" || url.username || url.password || url.port || url.search || url.hash ||
        url.href !== citation.url) return null;
    ids.add(citation.id);
    const ligne = element("li");
    ligne.append(element("strong", { texte: citation.titre }),
      element("span", { classe: "complement-web-meta", texte: t("rechercheWebV2Provenance", {
        editeur: citation.editeur, date: citation.consulteeLe.slice(0, 10)
      }) }),
      element("span", { classe: "complement-web-meta", texte: url.href }));
    liste.append(ligne);
  }
  const bloc = element("section", { classe: "complement-web-v2", attributs: { "aria-label": t("rechercheWebV2Titre") } });
  bloc.append(element("p", { classe: "complement-web-titre", cle: "rechercheWebV2Titre" }),
    element("p", { texte: complement.reponse }), liste);
  return bloc;
}

/* ---------- Ce que Kermiclab sait de moi (ADR 0024 §3 ter) ---------- */
// Droit d'accès en libre-service : le serveur renvoie exactement ce que verrait l'administrateur (export du
// back-office), dont l'identifiant unique du compte, à donner au support pour une demande (réinitialisation, etc.).
let moiDonnees = null;

/* ---------- Mon abonnement (ADR 0034) ---------- */
// Niveau de souscription du compte en ligne et rôles cumulés ; changement de niveau à la demande. Le paiement viendra
// plus tard : en phase de développement, il est considéré comme acquis (le serveur le note « dev »).
const souscriptionEtat = { donnees: null, jeton: null, occupe: false };

const prixLisible = (montant, devise) => new Intl.NumberFormat(etat.langue, { style: "currency", currency: devise }).format(montant);

function oublierSouscription() {
  souscriptionEtat.donnees = null;
  souscriptionEtat.jeton = null;
  $("#souscription-offres").replaceChildren();
  $("#souscription-message").textContent = "";
}

async function chargerSouscription({ forcer = false } = {}) {
  const jeton = jetonCompte();
  if (!jeton || souscriptionEtat.occupe) return;
  if (!forcer && souscriptionEtat.jeton === jeton) return;
  souscriptionEtat.jeton = jeton;
  souscriptionEtat.occupe = true;
  try {
    const r = await apiCompte("souscription", { methode: "GET", jeton });
    if (r.statut !== 200) { $("#souscription-message").textContent = t(erreurServeur(r)); return; }
    souscriptionEtat.donnees = r.donnees;
    rendreSouscription();
  } catch {
    $("#souscription-message").textContent = t("synchroErreur");
  } finally {
    souscriptionEtat.occupe = false;
  }
}

/** Prix d'une offre pour l'utilisateur : TTC par mois, ou « Gratuit ». */
const prixOffre = (o) => (o.prix.mensuelTTC > 0 ? t("abonnementPrixMois", { prix: prixLisible(o.prix.mensuelTTC, o.prix.devise) }) : t("abonnementGratuit"));

function rendreSouscription() {
  const d = souscriptionEtat.donnees;
  if (!d) return;
  $("#souscription-actuelle").textContent = t("abonnementActuel", { offre: d.actuelle.libelle, prix: prixOffre(d.actuelle) });
  $("#souscription-roles").textContent = t("abonnementRoles", { roles: d.roles.map((r) => r.libelle).join(" + ") });
  $("#souscription-dev").hidden = d.paiement !== "dev";
  $("#souscription-offres").replaceChildren(...d.offres.map((o) => {
    const actuelle = o.id === d.niveau;
    const bouton = element("button", { classe: actuelle ? "secondaire" : "bouton", cle: actuelle ? "abonnementEnCours" : "abonnementChoisir", attributs: { type: "button", "data-offre": o.id } });
    bouton.disabled = actuelle;
    bouton.addEventListener("click", () => choisirSouscription(o, bouton));
    const l = o.limites;
    const li = element("li", { attributs: { "data-actuelle": String(actuelle) } });
    li.append(
      element("strong", { texte: o.libelle }),
      ...(o.description ? [element("span", { classe: "doux petit", texte: o.description })] : []),
      element("span", { classe: "offre-prix", texte: o.prix.annuelTTC > 0 ? `${prixOffre(o)} · ${t("abonnementPrixAn", { prix: prixLisible(o.prix.annuelTTC, o.prix.devise) })}` : prixOffre(o) }),
      element("span", { classe: "doux petit", texte: t(`abonnementExperience_${o.experience ?? "essentiel"}`) }),
      element("span", { classe: "doux petit", texte: t("abonnementLimites", { tokens: l.tokensSession ?? 0, defis: l.defisJour ?? 0, cahiers: l.cahiersJour ?? 0 }) }),
      element("span", { classe: "doux petit", texte: t("abonnementRole", { role: o.roleLibelle }) }),
      bouton);
    return li;
  }));
}

/** Changement de niveau : confirmation en deux temps, puis le serveur applique (paiement acquis en phase de dev). */
async function choisirSouscription(offre, bouton) {
  if (bouton.dataset.confirmer !== "1") {
    document.querySelectorAll("#souscription-offres [data-confirmer]").forEach((b) => { delete b.dataset.confirmer; b.textContent = t("abonnementChoisir"); });
    bouton.dataset.confirmer = "1";
    bouton.textContent = t("abonnementConfirmer", { offre: offre.libelle, prix: prixOffre(offre) });
    return;
  }
  delete bouton.dataset.confirmer;
  const jeton = jetonCompte();
  if (!jeton || souscriptionEtat.occupe) return;
  souscriptionEtat.occupe = true;
  $("#souscription-message").textContent = t("synchroEnCours");
  try {
    const r = await apiCompte("souscription", { jeton, corps: { niveau: offre.id } });
    if (r.statut === 200) {
      souscriptionEtat.donnees = r.donnees;
      rendreSouscription();
      $("#souscription-changer").open = false;
      $("#souscription-message").textContent = t("abonnementChange", { offre: r.donnees.actuelle.libelle });
      notifier(t("abonnementChange", { offre: r.donnees.actuelle.libelle }), "⭐");
      // Le rôle de la nouvelle offre se cumule : Espace famille et Professeur se mettent à jour.
      void chargerFamille();
      return;
    }
    $("#souscription-message").textContent = t(r.statut === 402 ? "abonnementPaiementRequis" : r.statut === 404 ? "abonnementIndisponible" : erreurServeur(r));
  } catch {
    $("#souscription-message").textContent = t("synchroErreur");
  } finally {
    souscriptionEtat.occupe = false;
  }
}

function oublierMoi() {
  moiDonnees = null;
  $("#moi-zone").hidden = true;
  $("#moi-details").hidden = true;
  $("#moi-copier").hidden = true;
  $("#moi-json").textContent = "";
  $("#moi-message").textContent = "";
}

async function afficherMoi() {
  const e = compteEtat.enregistrement;
  if (!e || compteEtat.occupe) return;
  oublierMoi();
  $("#moi-identifiant").textContent = t("moiIdentifiantValeur", { identifiant: e.identifiant });
  $("#moi-synchro").textContent = !e.synchro ? t("moiSynchroAucune") : t(modeCle(e) ? "moiSynchroCle" : "moiSynchroPhrase");
  for (const id of ["moi-id", "moi-cree", "moi-role", "moi-sessions"]) $(`#${id}`).textContent = "—";
  $("#moi-zone").hidden = false;
  if (!estLie(e)) { $("#moi-message").textContent = t("moiLocal"); return; }
  const jeton = jetonCompte();
  if (!jeton) { $("#moi-message").textContent = t("moiSessionExpiree"); return; }
  compteEtat.occupe = true;
  $("#moi-message").textContent = t("synchroEnCours");
  try {
    const r = await apiCompte("moi", { methode: "GET", jeton });
    if (r.statut !== 200) { $("#moi-message").textContent = t(r.statut === 401 ? "moiSessionExpiree" : erreurServeur(r)); return; }
    moiDonnees = r.donnees;
    $("#moi-id").textContent = moiDonnees.id;
    $("#moi-copier").hidden = false;
    $("#moi-cree").textContent = moiDonnees.compte?.cree_le ?? "—";
    $("#moi-role").textContent = moiDonnees.attribution?.role_id ?? t("moiRoleParDefaut");
    $("#moi-sessions").textContent = String(moiDonnees.compte?.sessions_actives ?? 0);
    $("#moi-json").textContent = JSON.stringify(moiDonnees, null, 2);
    $("#moi-details").hidden = false;
    $("#moi-message").textContent = t("moiSupport");
  } catch {
    $("#moi-message").textContent = t("synchroErreur");
  } finally {
    compteEtat.occupe = false;
  }
}

const erreurSuppression = (message) => erreurChamp("compte-suppr-mdp", message, "compte-suppr-erreur");

async function supprimerCompteLocal(ev) {
  ev.preventDefault();
  if (compteEtat.occupe) return;
  const e = compteEtat.enregistrement;
  const mdp = $("#compte-suppr-mdp").value;
  if (!erreurSuppression(mdp ? "" : t("compteMdpRequis"))) return;
  if (!erreurSuppression(await compteLocal.verifierMotDePasse(mdp, e) ? "" : t("compteMdpIncorrect"))) return;
  compteEtat.occupe = true;
  try {
    if (estLie(e)) {
      // Compte en ligne : données pseudonymisées d'abord (si la synchronisation est déverrouillée), puis identifiants.
      const s = await ouvrirSessionServeur(e.identifiant, mdp, { inscrire: false });
      if (s.donnees?.jeton) {
        if (compteEtat.session?.synchro) {
          const r = await apiCompte("donnees/supprimer", { jeton: s.donnees.jeton, corps: preuveSynchro() });
          if (r.statut !== 204) { erreurSuppression(t(erreurServeur(r))); return; }
        }
        const r = await apiCompte("compte/supprimer", { jeton: s.donnees.jeton, corps: { motDePasse: mdp } });
        if (r.statut !== 204) { erreurSuppression(t(erreurServeur(r))); return; }
      } else if (s.statut !== 401) {
        // Serveur injoignable : rien n'est effacé, pour ne pas laisser un compte en ligne orphelin.
        erreurSuppression(t(erreurServeur(s)));
        return;
      }
    }
    compteEtat.enregistrement = null;
    compteEtat.session = null;
    sauverCompte();
    oublierMoi();
    $("#formulaire-compte-supprimer").reset();
    $("#compte-suppression").open = false;
    messageSynchro("");
    rafraichirCompte();
    notifier(t("compteSupprime"), "🧹");
  } catch {
    erreurSuppression(t("synchroErreur"));
  } finally {
    compteEtat.occupe = false;
  }
}

function brancherCompte() {
  chargerCompte();
  window.addEventListener("focus", () => {
    rafraichirBasculeNouvelle();
    if (etat.ecran === "nouvelle") void afficherCompteNouvelle();
  });
  $("#compte-recherche-web").addEventListener("toggle", (ev) => {
    if (ev.target.open) void chargerProfilWeb();
  });
  $("#formulaire-compte-creer").addEventListener("submit", creerCompteLocal);
  $("#compte-mdp").addEventListener("input", marquerReglesMdp);
  $("#formulaire-compte-connexion").addEventListener("submit", connecterCompteLocal);
  $("#formulaire-compte-provisoire").addEventListener("submit", remplacerMdpProvisoire);
  $("#formulaire-compte-mdp").addEventListener("submit", changerMotDePasse);
  $("#compte-deconnexion").addEventListener("click", deconnecterCompteLocal);
  $("#formulaire-synchro-activer").addEventListener("submit", activerSynchro);
  $("#formulaire-synchro-retrouver").addEventListener("submit", retrouverSynchro);
  $("#formulaire-synchro-deverrouiller").addEventListener("submit", deverrouillerSynchro);
  $("#formulaire-synchro-migrer").addEventListener("submit", migrerSynchro);
  $("#synchro-envoyer").addEventListener("click", envoyerSynchro);
  $("#synchro-recuperer").addEventListener("click", recupererSynchro);
  $("#synchro-appairer").addEventListener("click", appairerAppareil);
  $("#synchro-kit").addEventListener("click", () => {
    if ($("#synchro-kit-zone").hidden) void afficherKit(); else masquerZonesSynchro();
  });
  $("#synchro-kit-copier").addEventListener("click", () => copier($("#synchro-cle-recuperation").textContent));
  $("#synchro-kit-telecharger").addEventListener("click", () => {
    const identifiant = compteEtat.enregistrement.identifiant;
    telechargerTexte(t("synchroKitFichier", { identifiant, cle: $("#synchro-cle-recuperation").textContent, date: jourLocal() }), `kermiclab-kit-recuperation-${identifiant}.txt`);
  });
  $("#moi-afficher").addEventListener("click", afficherMoi);
  $("#moi-copier").addEventListener("click", () => copier($("#moi-id").textContent));
  $("#moi-telecharger").addEventListener("click", () => {
    if (moiDonnees) telechargerTexte(JSON.stringify(moiDonnees, null, 2), `kermiclab-mes-donnees-${jourLocal()}.json`, "application/json");
  });
  $("#formulaire-compte-supprimer").addEventListener("submit", supprimerCompteLocal);
  marquerReglesMdp();
  rafraichirCompte();
}

/* ---------- Espace famille des comptes locaux (ADR 0029) ---------- */
// Le compte local lié au serveur garde une session pour l'onglet. Un compte solo invite son parent par un code ; un
// compte parent (rôle attribué dans le back-office) voit le tableau de bord Famille. L'appareil d'un enfant envoie un
// bilan clair et borné (compteurs et identifiants du catalogue) et reçoit les cahiers assignés par son parent.
const familleEtat = { moi: null, tableau: null, mesCahiers: [], occupe: false, minuteurBilan: null, dernierBilan: 0, ouverts: new Set(), enfantsMasques: new Set() };
const DELAI_BILAN_MS = 60_000;

// Toute session ouverte sur le compte en ligne fait foi : « Lier mon compte » ou synchronisation (même compte, même
// table de sessions côté Worker). Sans le repli sur la synchronisation, un compte synchronisé passait pour lié
// (`estLie`) sans jamais charger ses rôles : menus Famille, Contributions et Professeur restaient masqués.
const jetonFamille = () => jetonCompte();
/** Membre d'une famille : ses consommations d'IA sont comptées (en-tête Authorization sur les routes d'IA). */
const enteteFamille = () => {
  const jeton = jetonFamille();
  const m = familleEtat.moi;
  return jeton && m && (m.enfant || m.enfants > 0) ? { authorization: `Bearer ${jeton}` } : {};
};

async function apiFamilleLocale(route, { methode = "GET", corps, signal } = {}) {
  const jeton = jetonFamille();
  if (!jeton) return { statut: 401, donnees: { erreur: "non-connecte" } };
  const r = await fetch(urlApi(`/api/famille/${route}`), {
    method: methode, credentials: "omit", cache: "no-store", signal,
    headers: { authorization: `Bearer ${jeton}`, ...(corps ? { "content-type": "application/json" } : {}) },
    body: corps ? JSON.stringify(corps) : undefined
  });
  let donnees = null;
  try { donnees = await r.json(); } catch { /* 204 */ }
  if (r.status === 401 && compteEtat.session) {
    compteEtat.session.serveur = null;
    if (donnees?.erreur === "non-connecte") compteEtat.session.synchro = null;
    sauverCompte();
  }
  return { statut: r.status, donnees };
}

function oublierFamille() {
  Object.assign(familleEtat, { moi: null, tableau: null, mesCahiers: [] });
  appliquerConfortEnfant(null);
  familleEtat.enfantsMasques.clear();
  clearTimeout(familleEtat.minuteurBilan);
  rafraichirFamilleCompte();
  rendreCahiersFamille();
  if (etat.ecran === "espace-famille") rendreEspaceFamille();
  oublierProf();
}

/** Message d'erreur de l'API famille (codes connus, sinon générique). */
function messageFamille(r) {
  const code = r?.donnees?.erreur;
  if (r?.statut === 401 && code === "reauthentification") return t("efErreur_reauthentification");
  if (r?.statut === 401) return t("efErreur_session");
  if (r?.statut === 503) return t("efErreur_indisponible");
  if (r?.statut === 429) return t("synchroTropDeTentatives");
  if (typeof code === "string" && etat.textes[`efErreur_${code}`]) return t(`efErreur_${code}`);
  // Refus des activités (ADR 0029 §8) : mêmes codes et mêmes textes que pour un professeur.
  if (typeof code === "string" && etat.textes[`actErreur_${code}`]) return t(`actErreur_${code}`, { max: professeur.MAX_NOTIONS_ACTIVITE, min: professeur.QUESTIONS_EVALUATION_MIN, maxq: professeur.QUESTIONS_EVALUATION_MAX });
  if (typeof code === "string" && code.startsWith("prenom-")) return t(`pseudoErreur_${code.slice(7)}`, { min: profil.PSEUDO_MIN, max: profil.PSEUDO_MAX });
  if (typeof code === "string" && code.startsWith("identifiant-") && etat.textes[`compteIdentifiantErreur_${code.slice(12)}`]) return t(`compteIdentifiantErreur_${code.slice(12)}`, bornesCompte);
  if (typeof code === "string" && code.startsWith("mot-de-passe-")) return t("efErreur_motDePasse", { min: compteLocal.MOT_DE_PASSE_MIN });
  return t("efErreur_generique");
}

/** Situation du compte dans sa famille ; charge ensuite les cahiers assignés (enfant) et envoie le bilan. */
async function chargerFamille() {
  if (!jetonFamille()) { oublierFamille(); return; }
  let statut = 0;
  try {
    const r = await apiFamilleLocale("moi");
    statut = r.statut;
    familleEtat.moi = r.statut === 200 ? r.donnees : null;
  } catch {
    familleEtat.moi = null;
  }
  // Confort de lecture de l'enfant : une panne passagère garde l'affichage en cours (familleModule.confortApresSituation).
  const confort = familleModule.confortApresSituation(statut, familleEtat.moi);
  if (confort !== undefined) appliquerConfortEnfant(confort);
  rafraichirFamilleCompte();
  if (familleEtat.moi?.enfant) {
    await chargerMesCahiers();
    planifierBilanFamille({ immediat: true });
  }
  await chargerProf();
}

/** Confort de lecture réglé par le parent : posé sur la racine pour l'enfant connecté, retiré sinon. */
function appliquerConfortEnfant(confort) {
  const racine = document.documentElement.dataset;
  const poser = (cle, valeur) => { if (valeur) racine[cle] = valeur; else delete racine[cle]; };
  poser("confortTexte", ["agrandi", "tres-grand"].includes(confort?.texte) ? confort.texte : null);
  poser("confortContraste", confort?.contraste === true ? "renforce" : null);
  poser("confortAnimations", confort?.animations === true ? "reduites" : null);
}

function rafraichirFamilleCompte() {
  const m = familleEtat.moi;
  const lie = !!jetonFamille();
  $("#entree-espace-famille").hidden = !m?.parent;
  $("#accueil-famille").hidden = !m?.parent;
  $("#famille-ouvrir-espace").hidden = !m?.parent;
  // Lien rapide de la navigation : l'Espace famille pour un parent, le bloc Famille de « Mon compte » sinon.
  for (const navFamille of [$("#nav-famille"), $("#nav-mobile-famille")]) {
    navFamille.hidden = !lie || !m;
    navFamille.dataset.nav = m?.parent ? "espace-famille" : "compte";
  }
  marquerNavigation(sectionDe(etat.ecran));
  rendreMenuEspaces();
  rendreUnivers();
  $("#famille-compte-solo").hidden = !m || !!m.parent || !!m.enfant;
  $("#famille-compte-statut").textContent = !lie ? t("fcNonLie")
    : !m ? t("fcIndisponible")
      : m.enfant ? t("fcEnfant", { prenom: m.enfant.prenom })
        : m.parent ? t("fcParent", { n: m.enfants })
          : t("fcSolo");
  const invitation = m?.invitation;
  if (!invitation) $("#famille-code-zone").hidden = true;
  $("#famille-inviter").hidden = !!invitation && !$("#famille-code-zone").hidden;
}

async function inviterParent() {
  if (familleEtat.occupe) return;
  familleEtat.occupe = true;
  $("#famille-compte-message").textContent = t("synchroEnCours");
  try {
    const r = await apiFamilleLocale("invitation", { methode: "POST", corps: {} });
    if (r.statut !== 201) { $("#famille-compte-message").textContent = messageFamille(r); return; }
    $("#famille-code").textContent = familleModule.afficherCode(r.donnees.code);
    const expire = new Intl.DateTimeFormat(etat.langue, { dateStyle: "medium", timeStyle: "short" }).format(new Date(r.donnees.expire * 1000));
    $("#famille-code-aide").textContent = t("fcCodeAide", { date: expire });
    $("#famille-code-zone").hidden = false;
    $("#famille-inviter").hidden = true;
    $("#famille-compte-message").textContent = "";
  } catch {
    $("#famille-compte-message").textContent = t("efErreur_generique");
  } finally {
    familleEtat.occupe = false;
  }
}

async function annulerInvitation() {
  try { await apiFamilleLocale("invitation/annuler", { methode: "POST", corps: {} }); } catch { /* sans effet */ }
  $("#famille-code-zone").hidden = true;
  $("#famille-inviter").hidden = false;
  $("#famille-code").textContent = "";
}

/* Bilan envoyé par l'appareil de l'enfant */

// Le catalogue peut ne pas avoir fini de charger lors du premier envoi de bilan.
const estJeu = (id) => contratJeux.jeuConnu(id) || etat.registre?.typeDe(id) === "jeu";

function bilanDeLAppareil() {
  const p = etat.progres ?? progression.etatInitial();
  const jour = progression.jourLocal();
  const notions = {};
  for (const [id, n] of Object.entries(etat.evenements?.notions ?? {})) {
    if (estJeu(id)) continue;
    const maitrise = evenements.maitriseNotion(n, jour).etat;
    if (!familleModule.ETATS_NOTION.includes(maitrise)) continue;
    const r = evenements.resumerNotion(n);
    notions[id] = { etat: maitrise, tentes: r?.tentes ?? 0, reussis: r?.reussis ?? 0 };
  }
  for (const id of p.notions) if (!estJeu(id)) notions[id] ??= { etat: "decouverte", tentes: 0, reussis: 0 };
  const cahiers = cahiersEnregistres().filter((c) => c.famille).map((c) => ({ famille: c.famille, ...bilanExercices(c) }));
  return familleModule.construireBilan(p, {
    jour, niveau: progression.niveau(p).niveau, serie: progression.serieCourante(p, jour),
    semaine: progression.activite(p, jour, familleModule.JOURS_BILAN), notions, cahiers,
    jeux: suiviJeux.construireBilanJeux(etat.evenements?.jeux, jour, p, etat.trophees)
  });
}

/** Un bilan part vers la famille (enfant rattaché) et vers les professeurs suivis (ADR 0030), jamais ailleurs. */
const bilanAttendu = () => !!familleEtat.moi?.enfant || profEtat.mesProfs.length > 0;

async function envoyerBilanFamille() {
  if (!bilanAttendu() || !jetonFamille()) return;
  familleEtat.dernierBilan = Date.now();
  const bilan = bilanDeLAppareil();
  if (familleEtat.moi?.enfant) {
    try { await apiFamilleLocale("bilan", { methode: "PUT", corps: { bilan } }); } catch { /* nouvel essai au prochain changement */ }
  }
  if (profEtat.mesProfs.length) {
    // Le professeur ne reçoit ni badges ni cahiers de la famille.
    try { await apiProf("bilan", { methode: "PUT", corps: { bilan: { ...bilan, badges: [], cahiers: [] } }, reel: true }); } catch { /* idem */ }
    await envoyerResultatsCahiersProf();
  }
}

/** Envoi groupé : au plus un bilan par minute, tout de suite à la connexion ou quand l'onglet est masqué. */
function planifierBilanFamille({ immediat = false } = {}) {
  if (!bilanAttendu()) return;
  clearTimeout(familleEtat.minuteurBilan);
  const attente = immediat ? 0 : Math.max(0, DELAI_BILAN_MS - (Date.now() - familleEtat.dernierBilan));
  familleEtat.minuteurBilan = setTimeout(() => void envoyerBilanFamille(), attente);
}

/* Cahiers assignés : côté enfant */

async function chargerMesCahiers() {
  try {
    const r = await apiFamilleLocale("mes-cahiers");
    familleEtat.mesCahiers = r.statut === 200 && Array.isArray(r.donnees?.cahiers) ? r.donnees.cahiers : [];
  } catch {
    familleEtat.mesCahiers = [];
  }
  // Un cahier déjà calibré sur un autre appareil est importé ici directement.
  for (const c of familleEtat.mesCahiers) if (c.statut !== "assigne" && c.calibrage) importerCahierFamille(c, c.calibrage);
  rendreCahiersFamille();
}

const titreCahierFamille = (c) => c.titre || t(`cahier_${c.demande?.type}`) || t("cfSansTitre");
const cahierLocalFamille = (id) => cahiersEnregistres().find((c) => c.famille === id) ?? null;

/** Copie un cahier assigné dans « Mes cahiers », calibrage appliqué ; il garde le lien vers la famille. */
function importerCahierFamille(c, calibrage) {
  if (cahierLocalFamille(c.id)) return cahierLocalFamille(c.id);
  const d = c.demande ?? {};
  const notions = Array.isArray(d.notions) ? d.notions : [];
  const sections = c.cahier?.sections?.length
    ? c.cahier.sections.map((s) => ({ notion: s.notion, titre: s.titre, blocs: s.blocs, notes: "" }))
    : sectionsCatalogue(notions);
  const calibre = familleModule.appliquerCalibrage({ sections }, calibrage ?? {});
  const cahiers = cahiersEnregistres();
  const local = cahierValide({
    id: window.crypto?.randomUUID?.() ?? `${Date.now()}-${cahiers.length}`, famille: c.id, type: d.type, creeLe: c.creeLe ? new Date(`${c.creeLe.replace(" ", "T")}Z`).toISOString() : new Date().toISOString(),
    titre: titreCahierFamille(c), source: c.cahier ? "ia" : "catalogue", longueur: d.longueur, univers: d.univers, objectif: d.objectif,
    introduction: c.cahier?.introduction || t(`cahierIntro_${d.type}`), conclusion: c.cahier?.conclusion ?? "", notes: "",
    sections: calibre.sections.map(({ acquise, ...s }) => s)
  });
  if (!local) return null;
  enregistrerCahiers([local, ...cahiers]);
  rendreCahiers();
  return local;
}

function rendreCahiersFamille() {
  const zone = $("#cahiers-famille");
  if (!zone || !etat.textes.titre) return;
  const liste = familleEtat.mesCahiers;
  zone.hidden = !liste.length;
  $("#liste-cahiers-famille").replaceChildren(...liste.map((c) => {
    const carte = element("article", { classe: "carte cahier-enregistre cahier-famille" });
    const infos = element("div", { classe: "cahier-infos" });
    const local = cahierLocalFamille(c.id);
    const avancement = local ? bilanExercices(local) : null;
    const details = [t(`cahier_${c.demande?.type}`), t("cahierNotionsCompte", { n: c.demande?.notions?.length ?? 0 }),
      avancement?.total ? t("cahierProgression", { n: avancement.reussis, m: avancement.total }) : null].filter(Boolean).join(" · ");
    infos.append(element("h4", { texte: titreCahierFamille(c) }), element("p", { classe: "doux petit", texte: details }),
      element("span", { classe: `pastille ${c.statut === "assigne" ? "pri" : c.statut === "termine" ? "ok" : "en-cours"}`, cle: `cfStatut_${c.statut}` }));
    const action = element("button", { classe: "bouton petit-bouton", cle: c.statut === "assigne" ? "cfCommencer" : "cahierOuvrir", attributs: { type: "button", "data-cahier-famille": c.id } });
    const actions = element("div", { classe: "cahier-actions" });
    actions.append(action);
    carte.append(infos, actions);
    return carte;
  }));
}

const calibrageEtat = { cahier: null, questions: [] };

async function commencerCahierFamille(id) {
  const c = familleEtat.mesCahiers.find((x) => x.id === id);
  if (!c) return;
  if (c.statut !== "assigne") {
    const local = importerCahierFamille(c, c.calibrage);
    if (local) ouvrirLectureCahier(local.id);
    return;
  }
  calibrageEtat.cahier = c;
  calibrageEtat.questions = await questionsDiagnosticVacances(c.demande?.notions ?? []);
  $("#calibrage-questions").replaceChildren(...calibrageEtat.questions.map((q, i) => {
    const bloc = element("fieldset", { classe: "vacances-question" });
    bloc.append(element("legend", { texte: `${notionParId(q.notion)?.titre ?? q.notion} · ${q.question}` }));
    q.choix.forEach((choix, j) => {
      const label = element("label");
      label.append(element("input", { attributs: { type: "radio", name: `calibrage-${i}`, value: String(j) } }), element("span", { texte: choix }));
      bloc.append(label);
    });
    const jeNeSaisPas = element("label");
    jeNeSaisPas.append(element("input", { attributs: { type: "radio", name: `calibrage-${i}`, value: "-1" } }), element("span", { cle: "vacancesJeNeSaisPas" }));
    bloc.append(jeNeSaisPas);
    return bloc;
  }));
  if (!calibrageEtat.questions.length) $("#calibrage-questions").append(element("p", { classe: "doux", cle: "calibrageSansQuestion" }));
  $("#calibrage-retour").textContent = "";
  $("#calibrage-valider").disabled = false;
  $("#calibrage-cahier").showModal();
  $("#calibrage-questions input")?.focus();
}

async function validerCalibrage(e) {
  e.preventDefault();
  const c = calibrageEtat.cahier;
  if (!c || familleEtat.occupe) return;
  // Une bonne réponse = notion acquise : elle passe en approfondissement, à la fin du cahier.
  const resultats = Object.fromEntries(calibrageEtat.questions.map((q, i) => [q.notion, Number($(`input[name="calibrage-${i}"]:checked`)?.value) === q.bonne]));
  familleEtat.occupe = true;
  $("#calibrage-valider").disabled = true;
  try {
    const r = await apiFamilleLocale(`mes-cahiers/${c.id}/calibrage`, { methode: "POST", corps: { resultats } });
    if (r.statut !== 200 && r.statut !== 409) { $("#calibrage-retour").textContent = messageFamille(r); return; }
    const calibrage = r.donnees?.calibrage ?? resultats;
    Object.assign(c, { statut: "en-cours", calibrage });
    const local = importerCahierFamille(c, calibrage);
    $("#calibrage-cahier").close();
    rendreCahiersFamille();
    const acquises = Object.values(calibrage).filter(Boolean).length;
    if (local) ouvrirLectureCahier(local.id, acquises ? t("calibrageResultat", { n: acquises }) : t("calibrageTout"));
    planifierBilanFamille({ immediat: true });
  } catch {
    $("#calibrage-retour").textContent = t("efErreur_generique");
  } finally {
    familleEtat.occupe = false;
    $("#calibrage-valider").disabled = false;
  }
}

/* Espace famille : côté parent */

async function ouvrirEspaceFamille() {
  if (!familleEtat.moi && jetonFamille()) await chargerFamille();
  await chargerTableauFamille();
}

async function chargerTableauFamille() {
  if (!familleEtat.moi?.parent) { familleEtat.tableau = null; rendreEspaceFamille(); return; }
  $("#ef-etat").textContent = t("efChargement");
  try {
    const [r] = await Promise.all([apiFamilleLocale("tableau"), chargerReperesNationaux()]);
    familleEtat.tableau = r.statut === 200 ? r.donnees : null;
    $("#ef-etat").textContent = r.statut === 200 ? "" : messageFamille(r);
  } catch {
    familleEtat.tableau = null;
    $("#ef-etat").textContent = t("efErreur_generique");
  }
  rendreEspaceFamille();
}

/** Durée compacte pour les tuiles : « 0 min », « 45 min », « 2 h 05 ». */
const formatMinutes = (min) => (min < 60 ? t("efMinutes", { n: min }) : t("efHeures", { h: Math.floor(min / 60), m: String(min % 60).padStart(2, "0") }));

function chiffre(dt, dd) {
  const div = element("div");
  div.append(element("dd", { texte: String(dd) }), element("dt", { texte: dt }));
  return div;
}

function rendreEspaceFamille() {
  rendreMenuEspaces();
  const complet = familleEtat.tableau;
  const tableau = complet && { ...complet, enfants: complet.enfants.filter((e) => !familleEtat.enfantsMasques.has(e.id)) };
  const m = familleEtat.moi;
  if (!tableau) {
    $("#ef-contenu").hidden = true;
    if (!$("#ef-etat").textContent || !m?.parent) {
      $("#ef-etat").textContent = !jetonFamille() ? t("efConnexionRequise") : m && !m.parent ? t(m.enfant ? "efCompteEnfant" : "efRoleRequis") : "";
    }
    return;
  }
  $("#ef-contenu").hidden = false;
  const jour = progression.jourLocal();
  rendreSelectionEnfants(complet);
  rendreTravailProfesseurs(tableau);
  const s = familleModule.syntheseFamille(tableau.enfants, jour);
  $("#ef-chiffres").replaceChildren(
    chiffre(t("efChiffreEnfants"), s.enfants), chiffre(t("efChiffreXp"), s.xp),
    chiffre(t("efChiffreTemps"), formatMinutes(s.minutes)), chiffre(t("efChiffreCahiers"), s.cahiersEnCours)
  );
  const prenomDe = (id) => tableau.enfants.find((e) => e.id === id)?.prenom ?? "";
  $("#ef-alertes").replaceChildren(...s.alertes.map((a) => element("li", { texte: t(`efAlerte_${a.type}`, { prenom: prenomDe(a.enfant), n: a.n ?? a.jours ?? "" }) })));
  $("#ef-vide").hidden = complet.enfants.length > 0;
  $("#ef-enfants").replaceChildren(...tableau.enfants.map(carteEnfant));
  $("#ef-ajout").hidden = complet.enfants.length >= complet.maxEnfants;
  rendreTableauFamille(tableau);
  rendreConsommations(tableau);
}

/** Filtre de consultation : ne change ni la session ni les destinataires des activités. */
function rendreSelectionEnfants(tableau) {
  $("#ef-selection-enfants").replaceChildren(...tableau.enfants.map((e) => {
    const label = element("label", { classe: "prof-case" });
    const caseEnfant = element("input", { attributs: { type: "checkbox", value: e.id } });
    caseEnfant.checked = !familleEtat.enfantsMasques.has(e.id);
    label.append(caseEnfant, element("span", { texte: e.prenom }));
    return label;
  }));
  $("#ef-selection-vide").hidden = !tableau.enfants.length || tableau.enfants.some((e) => !familleEtat.enfantsMasques.has(e.id));
}

/** Lecture seule des travaux scolaires, regroupés par enfant et professeur. */
function rendreTravailProfesseurs(tableau) {
  const cartes = [];
  const jour = progression.jourLocal();
  for (const enfant of tableau.enfants) {
    const activites = enfant.activitesProfesseurs ?? [];
    for (const nom of new Set(activites.map((a) => a.professeur))) {
      const carte = element("article", { classe: "carte ef-enfant" });
      carte.append(element("h4", { texte: enfant.prenom + " · " + (nom || t("efProfesseur")) }));
      const terminees = activites.filter((a) => a.resultat?.termine).length;
      for (const a of activites.filter((a) => a.professeur === nom)) {
        const detail = [titreActivite(a), a.echeance ? t("actPourLe", { date: dateCourte(a.echeance) }) : null,
          statutEleveActivite(a, a.resultat, { bilan: enfant.bilan, terminees }, jour)].filter(Boolean).join(" · ");
        carte.append(element("p", { texte: detail }));
      }
      cartes.push(carte);
    }
  }
  $("#ef-professeurs").replaceChildren(...cartes);
  $("#ef-professeurs-vide").hidden = cartes.length > 0;
}

function barresSemaine(bilan, jour) {
  const conteneur = element("div", { classe: "ef-semaine", attributs: { role: "img" } });
  const jours = [];
  for (let i = 6; i >= 0; i--) jours.push(familleModule.ecartJours("1970-01-01", jour) - i);
  const parJour = new Map((bilan?.jours ?? []).map((j) => [familleModule.ecartJours("1970-01-01", j.jour), j]));
  const max = Math.max(1, ...jours.map((d) => parJour.get(d)?.min ?? 0));
  const resume = [];
  for (const d of jours) {
    const min = parJour.get(d)?.min ?? 0;
    const date = new Date(d * 86400000);
    const nom = date.toLocaleDateString(etat.langue, { weekday: "short", timeZone: "UTC" });
    resume.push(`${nom} ${min} min`);
    const barre = element("span", { classe: "ef-barre", attributs: { "aria-hidden": "true", title: `${nom} : ${min} min` } });
    barre.style.setProperty("--h", `${Math.round((min / max) * 100)}%`);
    conteneur.append(barre);
  }
  conteneur.setAttribute("aria-label", t("efSemaineAria", { detail: resume.join(", ") }));
  return conteneur;
}

/** Pastille décorative à l'initiale d'un enfant ou d'un élève (lot 6, ADR 0039), aux couleurs de l'espace. */
const pastilleInitiale = (nom) => element("span", { classe: "pastille-initiale", texte: profil.initiale(String(nom ?? "")), attributs: { "aria-hidden": "true" } });

/** Points de liaison (Médiateur co-éducation) : repères générés depuis le bilan, sans texte libre ni stockage. */
function blocLiaison(bilan, jour) {
  const bloc = element("div", { classe: "points-liaison" });
  bloc.append(element("h5", { cle: "liaisonTitre" }));
  const ul = element("ul");
  ul.append(...familleModule.pointsDeLiaison(bilan, jour).map((p) =>
    element("li", { attributs: { "data-liaison": p.code }, texte: t(`liaison_${p.code}`, { n: p.n ?? "", notion: p.notion ? notionParId(p.notion)?.titre ?? p.notion : "" }) })));
  bloc.append(ul);
  return bloc;
}

function carteEnfant(e) {
  const carte = element("article", { classe: "carte ef-enfant", attributs: { "data-enfant": e.id } });
  const tete = element("div", { classe: "ef-enfant-tete" });
  const nom = element("div", { classe: "famille-enfant-nom" });
  // Nom d'affichage dans ce foyer (réglages de l'enfant, migration 0020), sinon le prénom du profil.
  const alias = e.reglages?.preferences?.alias || "";
  const origine = `${t(`tranche_${e.trancheAge}`)} · ${t(e.origine === "invitation" ? "efOrigineInvitation" : "efOrigineCreation")}`;
  nom.append(element("h4", { texte: alias || e.prenom }), element("span", { classe: "doux petit", texte: alias ? `${t("efNomDuProfil", { prenom: e.prenom })} · ${origine}` : origine }));
  tete.append(pastilleInitiale(alias || e.prenom), nom);
  const b = e.bilan;
  const jour = progression.jourLocal();
  if (!b) tete.append(element("span", { classe: "pastille neutre", cle: "efJamaisVu" }));
  else {
    const vu = b.dernierJour ? familleModule.ecartJours(b.dernierJour, jour) : null;
    tete.append(element("span", { classe: `pastille ${vu !== null && vu < familleModule.JOURS_INACTIVITE ? "ok" : "en-cours"}`, texte: vu === null ? t("efJamaisActif") : vu === 0 ? t("efActifAujourdhui") : t("efActifIlYa", { n: vu }) }));
  }
  carte.append(tete);
  if (b) {
    const sem = familleModule.semaineBilan(b, jour);
    const rep = familleModule.repartitionNotions(b);
    const stats = element("dl", { classe: "stats stats-progression" });
    stats.append(chiffre(t("niveauLong", { n: "" }).trim(), b.niveau), chiffre(t("efSerie"), b.serie), chiffre(t("efXpSemaine"), sem.xp), chiffre(t("efTempsSemaine"), formatMinutes(sem.minutes)));
    carte.append(stats, barresSemaine(b, jour), blocBilanJeux(b));
    carte.append(element("p", { classe: "doux petit", texte: t("efNotionsResume", { maitrisees: rep.maitrisee, encours: rep["en-cours"], arevoir: rep["a-revoir"], decouvertes: rep.decouverte }) }));
    const aRevoir = Object.entries(b.notions).filter(([, n]) => n.etat === "a-revoir").map(([id]) => notionParId(id)?.titre ?? id).slice(0, 5);
    if (aRevoir.length) carte.append(element("p", { classe: "petit", texte: t("efARevoirListe", { liste: aRevoir.join(", ") }) }));
  }
  carte.append(blocLiaison(b, jour));
  // Cahiers assignés.
  const cahiers = element("div", { classe: "ef-cahiers" });
  cahiers.append(element("h5", { cle: "efCahiersAssignes" }));
  if (!e.cahiers.length) cahiers.append(element("p", { classe: "doux petit", cle: "efAucunCahier" }));
  for (const c of e.cahiers) {
    const ligne = element("div", { classe: "ef-cahier" });
    const texte = [titreCahierFamille(c), t(`cfStatut_${c.statut}`), c.total ? t("cahierProgression", { n: c.reussis, m: c.total }) : null,
      c.calibrage ? t("efCalibrage", { n: Object.values(c.calibrage).filter(Boolean).length, m: Object.keys(c.calibrage).length }) : null].filter(Boolean).join(" · ");
    ligne.append(element("span", { texte }));
    const archiver = element("button", { classe: "secondaire petit-bouton", cle: "efArchiver", attributs: { type: "button", "data-ef-archiver": c.id } });
    ligne.append(archiver);
    cahiers.append(ligne);
  }
  carte.append(cahiers);
  // Actions.
  const actions = element("div", { classe: "actions" });
  actions.append(element("button", { classe: "bouton petit-bouton", cle: "actDonner", attributs: { type: "button", "data-ef-activite": e.id } }),
    element("button", { classe: "secondaire petit-bouton", cle: "efAssigner", attributs: { type: "button", "data-ef-assigner": e.id } }));
  carte.append(activitesDeLEnfant(e, familleEtat.tableau ?? { activites: [], resultats: [] }), actions);
  const gestion = element("details", { classe: "famille-ajout ef-gestion" });
  if (familleEtat.ouverts.has(e.id)) gestion.open = true;
  gestion.addEventListener("toggle", () => { if (gestion.open) familleEtat.ouverts.add(e.id); else familleEtat.ouverts.delete(e.id); });
  gestion.append(element("summary", { cle: "efGerer" }), formulaireGestion(e, familleEtat.tableau?.peutAutoriserRechercheWeb));
  carte.append(gestion);
  return carte;
}

function champ(id, cle, attributs = {}) {
  const frag = document.createDocumentFragment();
  frag.append(element("label", { classe: "etiquette-champ", cle, attributs: { for: id } }), element("input", { attributs: { id, ...attributs } }));
  return frag;
}

function formulaireGestion(e, peutAutoriserRechercheWeb) {
  const zone = element("div", { classe: "ef-gestion-corps" });
  const id = e.id.slice(0, 8);
  // Modifier le profil.
  const modif = element("form", { classe: "formulaire-profil", attributs: { "data-ef-modifier": e.id, novalidate: "" } });
  modif.append(champ(`ef-prenom-${id}`, "enfantPrenomLabel", { type: "text", maxlength: "20", value: e.prenom, name: "prenom" }));
  const tranche = element("select", { attributs: { name: "trancheAge", "aria-label": t("enfantTrancheLabel") } });
  for (const tr of comptes.TRANCHES_AGE) tranche.append(option(tr, t(`tranche_${tr}`)));
  tranche.value = e.trancheAge;
  modif.append(tranche, element("button", { classe: "secondaire petit-bouton", cle: "efEnregistrer", attributs: { type: "submit" } }));
  const action = (cle, route, { danger = false } = {}) => {
    const bouton = element("button", { classe: `${danger ? "danger" : "secondaire"} petit-bouton`, cle,
      attributs: { type: "button", "data-ef-action": route } });
    bouton.addEventListener("click", () => confirmerActionEnfant(e, route, cle, bouton));
    return bouton;
  };

  const web = element("section", { classe: "ef-gestion-section", attributs: { "aria-labelledby": `ef-web-titre-${id}` } });
  const etatWeb = e.rechercheWeb && peutAutoriserRechercheWeb === true ? "efWebAccordDonne" : "efWebSansAccord";
  web.append(element("h5", { cle: "rechercheWebTitre", attributs: { id: `ef-web-titre-${id}` } }),
    element("p", { cle: etatWeb }));
  if (peutAutoriserRechercheWeb !== true) {
    web.append(element("p", { classe: "doux petit", cle: peutAutoriserRechercheWeb === false
      ? "rechercheWebParentNonVerifie" : "efWebRoleInconnu" }));
  }
  // Même sans rôle Parent, le compte rattaché peut retirer un accord existant.
  if (e.rechercheWeb) web.append(action("rechercheWebRevoquer", "revoquer-web"));
  else if (peutAutoriserRechercheWeb === true) web.append(action("rechercheWebAutoriser", "autoriser-web"));

  const profilEnfant = element("details", { classe: "ef-gestion-section" });
  profilEnfant.append(element("summary", { cle: "efProfilEnfant" }), modif);
  const securite = element("details", { classe: "ef-gestion-section" });
  securite.append(element("summary", { cle: "efSecurite" }), action("efChangerMdp", "mot-de-passe"));
  const sortie = element("details", { classe: "ef-gestion-section" });
  const boutons = element("div", { classe: "actions" });
  boutons.append(action("efDetacher", "detacher"), action("efSupprimer", "supprimer", { danger: true }));
  sortie.append(element("summary", { cle: "efLienCompte" }), boutons);
  const reglages = sectionReglagesEnfant(e);
  zone.append(web, profilEnfant, ...(reglages ? [reglages] : []), securite, sortie,
    element("p", { classe: "erreur-champ", attributs: { role: "status", "data-ef-message": e.id } }));
  return zone;
}

/**
 * Réglages de l'enfant (refonte S00, lot 2 ; migration 0020) : préférences du parent pour ce profil et confort de
 * lecture du compte de l'enfant. Absent tant que le Worker n'ouvre pas la fonction (tableau sans « reglages »).
 */
function sectionReglagesEnfant(e) {
  const choix = familleEtat.tableau?.reglages;
  if (!choix || !e.reglages) return null;
  const id = e.id.slice(0, 8);
  const ouvert = `reglages:${e.id}`;
  const section = element("details", { classe: "ef-gestion-section ef-reglages" });
  if (familleEtat.ouverts.has(ouvert)) section.open = true;
  section.addEventListener("toggle", () => { if (section.open) familleEtat.ouverts.add(ouvert); else familleEtat.ouverts.delete(ouvert); });
  section.append(element("summary", { cle: "efReglages" }));

  const etiquette = (pour, cle) => element("label", { classe: "etiquette-champ", cle, attributs: { for: pour } });
  const liste = (nom, valeurs, libelle, valeur) => {
    const s = element("select", { attributs: { id: `ef-${nom}-${id}`, name: nom } });
    for (const v of valeurs) s.append(option(String(v), libelle(v)));
    s.value = String(valeur);
    return s;
  };
  const statut = () => element("p", { classe: "erreur-champ", attributs: { role: "status", "data-ef-reglages-message": "" } });

  // Préférences du parent pour ce profil.
  const p = e.reglages.preferences;
  const preferences = element("form", { classe: "formulaire-profil ef-reglages-form", attributs: { "data-ef-preferences": e.id, "data-revision": String(p.revision), novalidate: "" } });
  const rythme = choix.rythmes.includes(p.rythme) ? p.rythme : choix.rythmes[0];
  preferences.append(element("h5", { cle: "efPreferencesTitre" }),
    champ(`ef-alias-${id}`, "efAliasLabel", { type: "text", name: "alias", maxlength: String(profil.PSEUDO_MAX), value: p.alias, placeholder: e.prenom, autocomplete: "off" }),
    etiquette(`ef-rythme-${id}`, "efRythmeLabel"), liste("rythme", choix.rythmes, (n) => t("efRythmeMinutes", { n }), rythme),
    etiquette(`ef-mode-${id}`, "efModeLabel"), liste("mode", choix.modes, (m) => t(`efMode_${m}`), p.mode),
    element("p", { classe: "doux petit", texte: t(`efModeConseil_${p.mode}`) }),
    element("button", { classe: "secondaire petit-bouton", cle: "efEnregistrer", attributs: { type: "submit" } }), statut());

  // Confort de lecture appliqué au compte de l'enfant, avec un aperçu.
  const c = e.reglages.confort;
  const confort = element("form", { classe: "ef-reglages-form", attributs: { "data-ef-confort": e.id, "data-revision": String(c.revision), novalidate: "" } });
  const caseACocher = (nom, cle, aide, coche) => {
    const label = element("label", { classe: "ef-option" });
    const entree = element("input", { attributs: { type: "checkbox", name: nom } });
    entree.checked = coche;
    const textes = element("span");
    textes.append(element("strong", { cle }), element("small", { classe: "doux", cle: aide }));
    label.append(entree, textes);
    return label;
  };
  const apercu = element("div", { classe: "ef-apercu-lecture", attributs: { "data-apercu-texte": c.texte, "data-apercu-contraste": String(c.contraste) } });
  apercu.append(element("small", { cle: "efApercu" }), element("p", { cle: "efApercuTexte" }));
  confort.append(element("h5", { cle: "efConfortTitre" }), element("p", { classe: "doux petit", cle: "efConfortAide" }),
    etiquette(`ef-texte-${id}`, "efTexteLabel"), liste("texte", choix.textes, (v) => t(`efTexte_${v}`), c.texte),
    caseACocher("contraste", "efContraste", "efContrasteAide", c.contraste),
    caseACocher("animations", "efAnimations", "efAnimationsAide", c.animations),
    apercu,
    element("button", { classe: "secondaire petit-bouton", cle: "efConfortEnregistrer", attributs: { type: "submit" } }), statut());
  confort.addEventListener("change", () => {
    apercu.dataset.apercuTexte = confort.elements.texte.value;
    apercu.dataset.apercuContraste = String(confort.elements.contraste.checked);
  });
  section.append(preferences, confort);
  return section;
}

/** Enregistre les préférences ou le confort d'un enfant (même chemin que les autres actions sur l'enfant). */
function enregistrerReglagesEnfant(f) {
  const message = (texte) => { const p = f.querySelector("[data-ef-reglages-message]"); if (p) p.textContent = texte; };
  const d = new FormData(f);
  const revision = Number(f.dataset.revision);
  if (f.dataset.efPreferences) {
    const alias = String(d.get("alias") ?? "").trim();
    const v = alias ? profil.validerPseudo(alias) : { ok: true };
    if (!v.ok) { message(t(`pseudoErreur_${v.erreur}`, { min: profil.PSEUDO_MIN, max: profil.PSEUDO_MAX })); return; }
    void actionEnfant(f.dataset.efPreferences, "preferences", { revision, alias, rythme: Number(d.get("rythme")), mode: String(d.get("mode")) },
      { methode: "PUT", succes: t("efPreferencesEnregistrees"), afficher: message });
    return;
  }
  void actionEnfant(f.dataset.efConfort, "confort", { revision, texte: String(d.get("texte")), contraste: d.has("contraste"), animations: d.has("animations") },
    { methode: "PUT", succes: t("efConfortEnregistre"), afficher: message });
}

/** Une action à la fois : aucun champ de mot de passe dans le panneau, et aucun secret gardé après fermeture. */
function confirmerActionEnfant(e, action, cle, declencheur) {
  if (familleEtat.occupe || document.querySelector("#ef-confirmation")) return;
  const web = action === "autoriser-web" || action === "revoquer-web";
  const exigeMotDePasse = ["mot-de-passe", "autoriser-web", "supprimer"].includes(action);
  const aides = {
    "mot-de-passe": "efMdpResetAide", "autoriser-web": "efWebAutoriserAide", "revoquer-web": "efWebRevoquerAide",
    detacher: "efDetacherAide", supprimer: "efSupprimerAide"
  };
  const succes = {
    "autoriser-web": "rechercheWebConsentementSauve", "revoquer-web": "efWebRevoque",
    detacher: "efDetache", supprimer: "efSupprime"
  };
  const dialogue = element("dialog", { classe: "dialogue ef-confirmation",
    attributs: { id: "ef-confirmation", "aria-labelledby": "ef-confirmation-titre", "aria-describedby": "ef-confirmation-aide" } });
  const form = element("form", { classe: "formulaire-profil" });
  const titre = element("h2", { texte: `${t(cle)} · ${e.prenom}`, attributs: { id: "ef-confirmation-titre" } });
  const aide = element("p", { cle: aides[action], attributs: { id: "ef-confirmation-aide" } });
  const erreur = element("p", { classe: "erreur-champ", attributs: { role: "status" } });
  if (action === "mot-de-passe") form.append(champ("ef-confirmation-nouveau", "efNouveauMdp",
    { type: "password", required: "", maxlength: "128", autocomplete: "new-password", name: "motDePasse" }));
  if (exigeMotDePasse) form.append(champ("ef-confirmation-parent", "efMdpParent",
    { type: "password", required: "", maxlength: "128", autocomplete: "current-password", name: "motDePasseParent" }));
  const annuler = element("button", { classe: "secondaire", cle: "efAnnuler", attributs: { type: "button" } });
  const confirmer = element("button", { classe: action === "supprimer" ? "danger" : "bouton", cle, attributs: { type: "submit" } });
  const boutons = element("div", { classe: "actions" });
  boutons.append(annuler, confirmer);
  form.append(boutons, erreur);
  dialogue.append(titre, aide, form);
  let attente = false;
  annuler.addEventListener("click", () => dialogue.close());
  dialogue.addEventListener("cancel", (ev) => { if (attente) ev.preventDefault(); });
  dialogue.addEventListener("close", () => {
    form.reset();
    dialogue.remove();
    if (declencheur.isConnected) declencheur.focus();
    else {
      const gestion = document.querySelector(`[data-enfant="${e.id}"] .ef-gestion > summary`);
      (gestion ?? $("#ef-actualiser"))?.focus();
    }
  }, { once: true });
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (attente || familleEtat.occupe) return;
    const donnees = Object.fromEntries(new FormData(form));
    if (action === "mot-de-passe" && !compteLocal.validerMotDePasse(donnees.motDePasse).ok) {
      erreur.textContent = t("efErreur_motDePasse", { min: compteLocal.MOT_DE_PASSE_MIN });
      return;
    }
    form.reset();
    attente = confirmer.disabled = annuler.disabled = true;
    const ok = await actionEnfant(e.id, web ? "web-research" : action,
      web ? { ...donnees, autorise: action === "autoriser-web" } : donnees, {
        methode: web ? "PUT" : "POST", succes: succes[action] ? t(succes[action]) : undefined,
        confirmer: action === "mot-de-passe" ? t("efMdpChange") : undefined,
        afficher: (texte) => { erreur.textContent = texte; }
      });
    if (ok) { dialogue.close(); return; }
    attente = confirmer.disabled = annuler.disabled = false;
    (form.querySelector("input") ?? annuler).focus();
  });
  document.body.append(dialogue);
  dialogue.showModal();
  (form.querySelector("input") ?? annuler).focus();
}

const messageEnfant = (id, texte) => { const p = document.querySelector(`[data-ef-message="${id}"]`); if (p) p.textContent = texte; };

async function actionEnfant(id, route, corps, { succes, confirmer, methode = "POST", afficher = (texte) => messageEnfant(id, texte) } = {}) {
  if (familleEtat.occupe) return false;
  familleEtat.occupe = true;
  afficher(t("synchroEnCours"));
  try {
    const r = await apiFamilleLocale(`enfants/${id}/${route}`, { methode, corps: corps ?? {} });
    if (r.statut >= 300) {
      const code = r.donnees?.erreur;
      afficher(code === "parent-non-verifie" ? t("rechercheWebParentNonVerifie")
        : code === "mot-de-passe-invalide" && route === "web-research" ? t("efErreur_reauthentification") : messageFamille(r));
      return false;
    }
    if (succes) notifier(succes, "👪");
    await chargerTableauFamille();
    if (confirmer) messageEnfant(id, confirmer);
    return true;
  } catch {
    afficher(t("efErreur_generique"));
    return false;
  } finally {
    familleEtat.occupe = false;
  }
}

function brancherEspaceFamille() {
  const zone = $("#ef-enfants");
  zone.addEventListener("submit", (ev) => {
    const f = ev.target;
    if (f.dataset.efPreferences || f.dataset.efConfort) {
      ev.preventDefault();
      enregistrerReglagesEnfant(f);
      return;
    }
    if (!f.dataset.efModifier) return;
    ev.preventDefault();
    const donnees = Object.fromEntries(new FormData(f));
    void actionEnfant(f.dataset.efModifier, "modifier", donnees, { succes: t("efModifie") });
  });
  zone.addEventListener("click", (ev) => {
    const archiver = ev.target.closest("[data-ef-archiver]");
    if (archiver) {
      void apiFamilleLocale(`cahiers/${archiver.dataset.efArchiver}/archiver`, { methode: "POST", corps: {} }).then(chargerTableauFamille).catch(() => {});
      return;
    }
    const assigner = ev.target.closest("[data-ef-assigner]");
    if (assigner) ouvrirConstructeurFamille(assigner.dataset.efAssigner);
  });
  for (const radio of document.querySelectorAll('input[name="ef-mode"]')) {
    radio.addEventListener("change", () => {
      const creation = document.querySelector('input[name="ef-mode"]:checked')?.value === "creation";
      $("#ef-ajout-code").hidden = creation;
      $("#ef-ajout-creation").hidden = !creation;
    });
  }
  $("#ef-formulaire-ajout").addEventListener("submit", ajouterEnfantFamille);
  $("#ef-actualiser").addEventListener("click", () => void ouvrirEspaceFamille());
}

async function ajouterEnfantFamille(ev) {
  ev.preventDefault();
  if (familleEtat.occupe) return;
  const creation = document.querySelector('input[name="ef-mode"]:checked')?.value === "creation";
  const erreurAjout = (texte) => { $("#ef-ajout-erreur").textContent = texte; return false; };
  const prenom = profil.validerPseudo($("#ef-prenom").value);
  if (!prenom.ok) return erreurAjout(t(`pseudoErreur_${prenom.erreur}`, { min: profil.PSEUDO_MIN, max: profil.PSEUDO_MAX }));
  const trancheAge = document.querySelector('input[name="ef-tranche"]:checked')?.value;
  if (!trancheAge) return erreurAjout(t("enfantTrancheErreur"));
  if (!$("#ef-consentement").checked) return erreurAjout(t("consentementErreur"));
  const corps = { prenom: prenom.pseudo, trancheAge, consentement: comptes.VERSION_CONSENTEMENT };
  if (creation) {
    const id = compteLocal.validerIdentifiant($("#ef-identifiant").value);
    if (!id.ok) return erreurAjout(t(`compteIdentifiantErreur_${id.erreur}`, bornesCompte));
    const mdp = $("#ef-mdp").value;
    if (!compteLocal.validerMotDePasse(mdp, { identifiant: id.identifiant }).ok) return erreurAjout(t("efErreur_motDePasse", { min: compteLocal.MOT_DE_PASSE_MIN }));
    Object.assign(corps, { identifiant: id.identifiant, motDePasse: mdp });
  } else {
    const code = familleModule.normaliserCode($("#ef-code").value);
    if (!code) return erreurAjout(t("efErreur_code-invalide"));
    corps.code = code;
  }
  familleEtat.occupe = true;
  erreurAjout(t("synchroEnCours"));
  try {
    const r = await apiFamilleLocale(creation ? "enfants" : "rejoindre", { methode: "POST", corps });
    if (r.statut !== 201) { erreurAjout(messageFamille(r)); return; }
    erreurAjout("");
    $("#ef-formulaire-ajout").reset();
    $("#ef-ajout").open = false;
    notifier(t(creation ? "efEnfantCree" : "efEnfantRejoint", { prenom: r.donnees.prenom }), "👪");
    familleEtat.occupe = false;
    await chargerTableauFamille();
  } catch {
    erreurAjout(t("efErreur_generique"));
  } finally {
    familleEtat.occupe = false;
  }
}

function rendreConsommations(tableau) {
  const membres = [tableau.parent, ...tableau.enfants.map((e) => e.id)];
  const nomDe = (id) => (id === tableau.parent ? t("efMoi") : tableau.enfants.find((e) => e.id === id)?.prenom ?? "");
  const { parMembre, total } = familleModule.resumerConsommations(tableau.consommations.lignes, membres);
  const modules = familleModule.MODULES_CONSOMMATION.filter((m) => total.modules[m]);
  $("#ef-conso-aide").textContent = t("efConsommationsAide", { n: tableau.consommations.jours, restantes: tableau.cahiersIa?.restantes ?? 0, limite: tableau.cahiersIa?.limite ?? 0 });
  const table = $("#ef-conso");
  const ligne = (cellules, entete = false) => {
    const tr = element("tr");
    cellules.forEach((c, i) => tr.append(element(entete || i === 0 ? "th" : "td", { texte: String(c), attributs: entete ? { scope: "col" } : i === 0 ? { scope: "row" } : {} })));
    return tr;
  };
  const fmt = (m) => (m ? t("efConsoCellule", { appels: m.appels, tokens: new Intl.NumberFormat(etat.langue).format(m.tokens) }) : "—");
  const thead = element("thead");
  thead.append(ligne([t("efMembre"), ...modules.map((m) => t(`efModule_${m}`)), t("efTotal")], true));
  const tbody = element("tbody");
  for (const id of membres) tbody.append(ligne([nomDe(id), ...modules.map((m) => fmt(parMembre[id].modules[m])), fmt(parMembre[id].appels ? parMembre[id] : null)]));
  tbody.append(ligne([t("efTotal"), ...modules.map((m) => fmt(total.modules[m])), fmt(total.appels ? total : null)]));
  table.replaceChildren(element("caption", { classe: "visuellement-cache", cle: "efConsommations" }), thead, tbody);
}

/* Constructeur de cahier en mode famille : même dialogue, destination l'enfant choisi. */

function ouvrirConstructeurFamille(enfantId) {
  const enfant = familleEtat.tableau?.enfants.find((e) => e.id === enfantId);
  if (!enfant) return;
  constructeur.enfant = enfant;
  const select = $("#cahier-type-famille");
  select.replaceChildren(...TYPES_CAHIERS.filter((ty) => ty !== "brouillon").map((ty) => option(ty, t(`cahier_${ty}`))));
  select.value = "exercices";
  ouvrirConstructeur("exercices");
}

function basculerModeFamilleConstructeur() {
  const enfant = constructeur.enfant;
  $("#cahier-famille-zone").hidden = !enfant;
  $("#cahier-titre-zone").hidden = !!enfant;
  if (enfant) $("#cahier-famille-pour").textContent = t("efCahierPour", { prenom: enfant.prenom });
}

async function assignerCahierFamille({ type, ids, longueur, univers, objectif }) {
  const enfant = constructeur.enfant;
  const retour = $("#retour-cahier");
  if (!ids.length) { retour.textContent = t("cahierChoisirNotion"); return; }
  constructeur.envoi = true;
  $("#construire-cahier").disabled = true;
  retour.textContent = t($("#cahier-ia").checked ? "cahierPreparation" : "synchroEnCours");
  try {
    const avecIa = $("#cahier-ia").checked;
    const { r, repli } = await envoyerCahierFamille({
      enfantId: enfant.id, type, notions: ids, longueur, univers, objectif, langue: etat.langue, utiliserLlm: avecIa
    });
    if (r.statut !== 201) { retour.textContent = messageFamille(r); return; }
    $("#constructeur-cahier").close();
    notifier(t(repli ? "actCahierRepli" : r.donnees.source === "ia" ? "efCahierAssigneIa" : "efCahierAssigne", { prenom: enfant.prenom }), "📒");
    await chargerTableauFamille();
  } catch {
    retour.textContent = t("efErreur_generique");
  } finally {
    constructeur.envoi = false;
    $("#construire-cahier").disabled = false;
  }
}

async function envoyerCahierFamille(corps) {
  const requeteId = window.crypto?.randomUUID?.() ?? `00000000-0000-4000-8000-${Date.now().toString().slice(-12).padStart(12, "0")}`;
  const appel = async (utiliserLlm) => {
    const controle = new AbortController();
    const minuteur = setTimeout(() => controle.abort(), 45_000);
    try {
      return await apiFamilleLocale("cahiers", {
        methode: "POST", signal: controle.signal,
        corps: { ...corps, utiliserLlm, requeteId }
      });
    } finally {
      clearTimeout(minuteur);
    }
  };
  try {
    const r = await appel(corps.utiliserLlm === true);
    if (r.statut < 500) return { r, repli: corps.utiliserLlm === true && r.statut === 201 && r.donnees?.source !== "ia" };
    if (!corps.utiliserLlm) return { r, repli: false };
  } catch (erreur) {
    if (!corps.utiliserLlm) throw erreur;
  }
  return { r: await appel(false), repli: true };
}

function brancherFamilleLocale() {
  ECRANS.push("espace-famille");
  // « Ma famille » sans rôle parent : « Mon compte », bloc Famille (situation, invitation d'un parent).
  for (const lien of [$("#nav-famille"), $("#nav-mobile-famille")]) {
    lien.addEventListener("click", (e) => {
      if (e.currentTarget.dataset.nav !== "compte") return;
      requestAnimationFrame(() => $("#famille-compte").scrollIntoView({ block: "start", behavior: mouvementReduit() ? "auto" : "smooth" }));
    });
  }
  $("#famille-inviter").addEventListener("click", inviterParent);
  $("#famille-annuler-invitation").addEventListener("click", annulerInvitation);
  $("#liste-cahiers-famille").addEventListener("click", (e) => {
    const b = e.target.closest("[data-cahier-famille]");
    if (b) void commencerCahierFamille(b.dataset.cahierFamille);
  });
  $("#formulaire-calibrage").addEventListener("submit", validerCalibrage);
  brancherDialogue($("#calibrage-cahier"), $("#fermer-calibrage"));
  $("#cahier-type-famille").addEventListener("change", (e) => {
    constructeur.type = e.target.value;
    rafraichirPresentationConstructeur();
  });
  $("#constructeur-cahier").addEventListener("close", () => { constructeur.enfant = null; basculerModeFamilleConstructeur(); });
  brancherEspaceFamille();
  brancherActivitesFamille();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && bilanAttendu()) void envoyerBilanFamille(); });
  void chargerFamille();
}

/* ---------- Expérience Professeur (ADR 0030) ---------- */
// Réservée au rôle Professeur (permission `professeur`, attribuée dans le back-office) : profil (nom affiché, matières,
// niveaux), « Mes classes » (classes, liens d'invitation) et « Mes élèves » (suivi des élèves affiliés). Elle complète
// l'expérience Contributeur (relecture et décisions, ADR 0023). Côté élève : rejoindre un professeur par un lien ou un
// code, avec accord explicite, et quitter. « Tester les rôles → Professeur » utilise le double web/demo-professeur.js.
const profEtat = { moi: null, classes: null, eleves: null, activites: null, mesProfs: [], filtre: "tous", filtreSuivi: "tous", lien: null, adhesion: null, occupe: false };
const CLE_REJOINDRE = "kermiclab:rejoindre";
const profDemo = () => demoContribActive() && contrib.etatDemo?.connecte === true && contrib.etatDemo.role === "prof";
const profActif = () => profDemo() || profEtat.moi?.professeur === true;
const codeEnAttente = () => lireCle(sessionPreferences(), CLE_REJOINDRE);

function etatDemoProf() {
  const notions = etat.registre?.deType("notion").filter((e) => e.matiere === "mathematiques").map((e) => e.id) ?? [];
  return demoProf.lireEtat(lireCle(sessionPreferences(), demoProf.CLE_DEMO), { aujourdhui: progression.jourLocal(), notions });
}
const moiProf = () => (profDemo() ? { professeur: true, profil: etatDemoProf().profil } : profEtat.moi);

/** API du professeur ; `reel` force le Worker (routes de l'élève, jamais simulées). */
async function apiProf(route, { methode = "GET", corps, reel = false } = {}) {
  if (!reel && profDemo()) {
    const r = demoProf.traiter(etatDemoProf(), methode, route, corps ?? {}, { matiereDe: (id) => notionParId(id)?.matiere ?? null });
    ecrireCle(sessionPreferences(), demoProf.CLE_DEMO, JSON.stringify(r.etat));
    return { statut: r.statut, donnees: r.donnees };
  }
  const jeton = jetonFamille();
  if (!jeton) return { statut: 401, donnees: { erreur: "non-connecte" } };
  const r = await fetch(urlApi(`/api/professeur/${route}`), {
    method: methode, credentials: "omit", cache: "no-store",
    headers: { authorization: `Bearer ${jeton}`, ...(corps ? { "content-type": "application/json" } : {}) },
    body: corps ? JSON.stringify(corps) : undefined
  });
  let donnees = null;
  try { donnees = await r.json(); } catch { /* 204 */ }
  return { statut: r.status, donnees };
}

function messageProf(r) {
  const code = r?.donnees?.erreur;
  if (typeof code === "string" && etat.textes[`profErreur_${code}`]) return t(`profErreur_${code}`, { max: professeur.MAX_PROFS_ELEVE });
  if (typeof code === "string" && code.startsWith("pseudo-")) return t(`pseudoErreur_${code.slice(7)}`, { min: profil.PSEUDO_MIN, max: profil.PSEUDO_MAX });
  if (r?.statut === 401) return t("efErreur_session");
  if (r?.statut === 503) return t("efErreur_indisponible");
  if (r?.statut === 429) return t("synchroTropDeTentatives");
  return t("efErreur_generique");
}

const libelleMatiere = (m) => t(`matiere_${m}`);
const libelleNiveau = (n) => t(`profNiveau_${n}`);
const dateCourte = (jour) => (jour ? new Intl.DateTimeFormat(etat.langue, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${String(jour).slice(0, 10)}T12:00:00Z`)) : "");
const dateHeure = (secondes) => new Intl.DateTimeFormat(etat.langue, { dateStyle: "medium", timeStyle: "short" }).format(new Date(secondes * 1000));

/** Situation du compte connecté : professeur (rôle) et professeurs suivis (élève). Appelé après chargerFamille. */
async function chargerProf() {
  if (!jetonFamille()) { oublierProf(); return; }
  try {
    const [moi, mes] = await Promise.all([apiProf("moi", { reel: true }), apiProf("mes-professeurs", { reel: true })]);
    profEtat.moi = moi.statut === 200 ? moi.donnees : null;
    profEtat.mesProfs = mes.statut === 200 && Array.isArray(mes.donnees?.professeurs) ? mes.donnees.professeurs : [];
  } catch {
    profEtat.moi = null;
    profEtat.mesProfs = [];
  }
  actualiserContributionsLocales();
  rendreMesProfs();
  await chargerMesActivites();
  if (profEtat.mesProfs.length) planifierBilanFamille({ immediat: true });
  const code = codeEnAttente();
  if (code) void ouvrirAdhesion(code);
}

function oublierProf() {
  Object.assign(profEtat, { moi: null, classes: null, eleves: null, activites: null, mesProfs: [], lien: null });
  activitesEtat.mesActivites = [];
  actualiserContributionsLocales();
  rendreMesProfs();
  rendreActivitesEleve();
}

/**
 * Le rôle du compte local vient d'être lu (ou oublié) : menus Contributions et Professeur à jour, contributions
 * rechargées pour ce compte, et ouverture de l'écran demandé par l'adresse (#contributions) s'il devient accessible.
 */
function actualiserContributionsLocales() {
  const cle = roleContribLocal() ? `${profEtat.moi.id}:${roleContribLocal()}` : null;
  if (cle !== contrib.compteLocal) {
    contrib.compteLocal = cle;
    Object.assign(contrib, { chargee: false, miennes: [], relecture: [] });
  }
  rafraichirContributions();
  if (location.hash === "#contributions" && etat.ecran !== "contributions" && contributionsActives()) afficherEcran("contributions", { focus: false });
  else if (etat.ecran === "contributions" && contributionsActives() && !contrib.chargee) void chargerContributions();
  rafraichirRelectureOuverte();
}

function rafraichirProfNav() {
  const actif = profActif();
  for (const id of ["#nav-suivi", "#nav-classes", "#nav-eleves", "#nav-mobile-suivi"]) $(id).hidden = !actif;
  $("#accueil-prof").hidden = !actif;
  $("#profil-prof").hidden = !actif;
  // Filtres de « Mon tableau de bord » : mêmes droits que les entrées de navigation, même si la configuration les retire.
  const contribVisible = !$("#nav-contributions").hidden;
  document.querySelectorAll("[data-tdb-contrib]").forEach((b) => { b.hidden = !contribVisible; });
  document.querySelectorAll("[data-tdb-prof]").forEach((b) => { b.hidden = !actif; });
  if (actif && etat.ecran === "profil") remplirProfilProf();
}

/* Profil du professeur */

function remplirProfilProf() {
  const p = moiProf()?.profil;
  $("#prof-nom").value = p?.nomAffiche ?? "";
  document.querySelectorAll("#prof-matieres input").forEach((c) => { c.checked = !!p?.matieres.includes(c.value); });
  document.querySelectorAll("#prof-niveaux input").forEach((c) => { c.checked = !!p?.niveaux.includes(c.value); });
  $("#prof-profil-erreur").textContent = "";
}

function casesProf(zone, valeurs, libelle, nom) {
  for (const v of valeurs) {
    const label = element("label", { classe: "prof-case" });
    label.append(element("input", { attributs: { type: "checkbox", name: nom, value: v } }), element("span", { texte: libelle(v) }));
    zone.append(label);
  }
}

async function enregistrerProfilProf(ev) {
  ev.preventDefault();
  if (profEtat.occupe) return;
  const coches = (zone) => [...document.querySelectorAll(`${zone} input:checked`)].map((c) => c.value);
  const corps = { nomAffiche: $("#prof-nom").value, matieres: coches("#prof-matieres"), niveaux: coches("#prof-niveaux") };
  const v = professeur.validerProfilProf(corps);
  if (!v.ok) { $("#prof-profil-erreur").textContent = t(`profErreur_${v.code}`, { min: professeur.NOM_AFFICHE_MIN, max: professeur.NOM_AFFICHE_MAX }); return; }
  profEtat.occupe = true;
  $("#prof-profil-erreur").textContent = t("synchroEnCours");
  try {
    const r = await apiProf("profil", { methode: "PUT", corps: v.profil });
    if (r.statut !== 200) { $("#prof-profil-erreur").textContent = messageProf(r); return; }
    if (profEtat.moi) profEtat.moi.profil = r.donnees.profil;
    $("#prof-profil-erreur").textContent = "";
    notifier(t("profProfilEnregistre"), "🧑‍🏫");
  } catch {
    $("#prof-profil-erreur").textContent = t("efErreur_generique");
  } finally {
    profEtat.occupe = false;
  }
}

/* Mes classes */

const etatEcranProf = () => {
  if (profActif()) return "";
  return t(!jetonFamille() ? "profConnexionRequise" : "profRoleRequis");
};

async function ouvrirClasses() {
  if (!profActif()) { profEtat.classes = null; rendreClasses(); return; }
  $("#classes-etat").textContent = t("efChargement");
  try {
    const r = await apiProf("classes");
    profEtat.classes = r.statut === 200 ? r.donnees : null;
    $("#classes-etat").textContent = r.statut === 200 ? "" : messageProf(r);
  } catch {
    profEtat.classes = null;
    $("#classes-etat").textContent = t("efErreur_generique");
  }
  rendreClasses();
}

function selectDuree(attributs = {}) {
  const s = element("select", { attributs: { "aria-label": t("profDuree"), ...attributs } });
  for (const n of professeur.DUREES_INVITATION_JOURS) s.append(option(String(n), t("profDureeJours", { n })));
  s.value = String(professeur.DUREE_INVITATION_DEFAUT);
  return s;
}

function ligneInvitation(i) {
  const li = element("li", { classe: "ef-cahier" });
  const usage = i.mode === "classe" ? t("profLienUtilise", { n: i.utilisations, max: i.max }) : t("profLienUnique");
  li.append(element("span", { texte: `${t("profLienActif")} · ${t("profLienExpire", { date: dateHeure(i.expire) })} · ${usage}` }),
    element("button", { classe: "secondaire petit-bouton", cle: "profRevoquer", attributs: { type: "button", "data-prof-revoquer": i.id } }));
  return li;
}

function rendreClasses() {
  rendreMenuEspaces();
  const donnees = profEtat.classes;
  if (!donnees) {
    $("#classes-contenu").hidden = true;
    if (!$("#classes-etat").textContent || !profActif()) $("#classes-etat").textContent = etatEcranProf();
    return;
  }
  $("#classes-contenu").hidden = false;
  const p = moiProf()?.profil;
  $("#classes-profil").textContent = p
    ? t("profResume", { nom: p.nomAffiche, matieres: p.matieres.map(libelleMatiere).join(", "), niveaux: p.niveaux.map(libelleNiveau).join(", ") })
    : t("profProfilManquant");
  $("#classe-matiere").replaceChildren(...(p?.matieres ?? []).map((m) => option(m, libelleMatiere(m))));
  $("#classe-niveau").replaceChildren(...(p?.niveaux ?? []).map((n) => option(n, libelleNiveau(n))));
  $("#classes-ajout").hidden = !p || donnees.classes.length >= donnees.limites.classes;
  $("#classes-vide").hidden = donnees.classes.length > 0;
  $("#classes-liste").replaceChildren(...donnees.classes.map((c) => carteClasse(c, donnees)));
  $("#classes-particuliers").textContent = t("profParticuliersResume", { n: donnees.particuliers });
  $("#particulier-lien").disabled = !p;
  $("#particulier-invitations").replaceChildren(...donnees.invitations.filter((i) => i.mode === "particulier").map(ligneInvitation));
  rendreLienCree();
}

function carteClasse(c, donnees) {
  const carte = element("article", { classe: "carte ef-enfant prof-classe", attributs: { "data-classe": c.id } });
  const tete = element("div", { classe: "ef-enfant-tete" });
  const nom = element("div", { classe: "famille-enfant-nom" });
  nom.append(element("h4", { texte: c.nom }), element("span", { classe: "doux petit", texte: `${libelleMatiere(c.matiere)} · ${libelleNiveau(c.niveau)}` }));
  tete.append(nom, element("span", { classe: `pastille ${c.eleves ? "ok" : "neutre"}`, texte: t("profEffectif", { n: c.eleves, max: donnees.limites.elevesParClasse }) }));
  carte.append(tete);
  const invitations = donnees.invitations.filter((i) => i.classeId === c.id);
  if (invitations.length) {
    const ul = element("ul", { classe: "prof-invitations" });
    ul.append(...invitations.map(ligneInvitation));
    carte.append(ul);
  }
  const actions = element("div", { classe: "actions" });
  actions.append(
    element("button", { classe: "bouton petit-bouton", cle: "profVoirEleves", attributs: { type: "button", "data-classe-eleves": c.id } }),
    element("button", { classe: "secondaire petit-bouton", cle: "actDonnerClasse", attributs: { type: "button", "data-activite-classe": c.id } }),
    selectDuree({ "data-duree-classe": c.id }),
    element("button", { classe: "secondaire petit-bouton", cle: "profLienClasse", attributs: { type: "button", "data-classe-lien": c.id } }));
  carte.append(actions);
  // Modifier, supprimer.
  const gestion = element("details", { classe: "famille-ajout ef-gestion" });
  gestion.append(element("summary", { cle: "profGererClasse" }));
  const corps = element("div", { classe: "ef-gestion-corps" });
  const form = element("form", { classe: "formulaire-profil", attributs: { "data-classe-modifier": c.id, novalidate: "" } });
  const id = c.id.slice(-8);
  form.append(champ(`classe-nom-${id}`, "profClasseNom", { type: "text", maxlength: "30", value: c.nom, name: "nom" }));
  const p = moiProf()?.profil;
  const matiere = element("select", { attributs: { name: "matiere", "aria-label": t("profMatiere") } });
  for (const m of new Set([...(p?.matieres ?? []), c.matiere])) matiere.append(option(m, libelleMatiere(m)));
  matiere.value = c.matiere;
  const niveau = element("select", { attributs: { name: "niveau", "aria-label": t("profNiveau") } });
  for (const n of new Set([...(p?.niveaux ?? []), c.niveau])) niveau.append(option(n, libelleNiveau(n)));
  niveau.value = c.niveau;
  form.append(matiere, niveau, element("button", { classe: "secondaire petit-bouton", cle: "efEnregistrer", attributs: { type: "submit" } }));
  const sortie = element("div", { classe: "actions" });
  sortie.append(element("p", { classe: "doux petit", cle: "profSupprimerClasseAide" }),
    element("button", { classe: "danger petit-bouton", cle: "profSupprimerClasse", attributs: { type: "button", "data-classe-supprimer": c.id } }));
  corps.append(form, sortie, element("p", { classe: "erreur-champ", attributs: { role: "status", "data-classe-message": c.id } }));
  gestion.append(corps);
  carte.append(gestion);
  return carte;
}

function rendreLienCree() {
  const l = profEtat.lien;
  $("#classes-lien").hidden = !l;
  if (!l) return;
  const classe = profEtat.classes?.classes.find((c) => c.id === l.classeId);
  $("#classes-lien-url").value = professeur.lienInvitation(location.origin, l.code);
  $("#classes-lien-code").textContent = professeur.afficherCodeProf(l.code);
  $("#classes-lien-aide").textContent = t(l.mode === "classe" ? "profLienAideClasse" : "profLienAideParticulier", { classe: classe?.nom ?? "", date: dateHeure(l.expire) });
  $("#classes-lien-simuler").hidden = !profDemo();
}

async function actionProf(route, corps, { message, succes, recharger = ouvrirClasses } = {}) {
  if (profEtat.occupe) return null;
  profEtat.occupe = true;
  if (message) message(t("synchroEnCours"));
  try {
    const r = await apiProf(route, { methode: "POST", corps: corps ?? {} });
    if (r.statut >= 300) { if (message) message(messageProf(r)); else notifier(messageProf(r), "⚠️"); return null; }
    if (succes) notifier(succes, "🧑‍🏫");
    profEtat.occupe = false;
    await recharger();
    return r;
  } catch {
    if (message) message(t("efErreur_generique"));
    return null;
  } finally {
    profEtat.occupe = false;
  }
}

async function creerLien(mode, classeId, dureeJours) {
  const r = await actionProf("invitations", { mode, classeId, dureeJours });
  if (!r) return;
  profEtat.lien = r.donnees;
  rendreLienCree();
  $("#classes-lien").scrollIntoView({ block: "nearest" });
  $("#classes-lien-url").select();
}

async function creerClasse(ev) {
  ev.preventDefault();
  const corps = { nom: $("#classe-nom").value, matiere: $("#classe-matiere").value, niveau: $("#classe-niveau").value };
  const v = professeur.validerClasse(corps, moiProf()?.profil);
  if (!v.ok) { $("#classe-erreur").textContent = t(`profErreur_${v.code}`, { max: professeur.NOM_CLASSE_MAX }); return; }
  const r = await actionProf("classes", v.classe, { message: (m) => { $("#classe-erreur").textContent = m; }, succes: t("profClasseCreee", { nom: v.classe.nom }) });
  if (!r) return;
  $("#formulaire-classe").reset();
  $("#classe-erreur").textContent = "";
  $("#classes-ajout").open = false;
}

function brancherClasses() {
  $("#formulaire-classe").addEventListener("submit", creerClasse);
  $("#classes-actualiser").addEventListener("click", () => void ouvrirClasses());
  $("#particulier-duree").replaceWith(selectDuree({ id: "particulier-duree" }));
  $("#particulier-lien").addEventListener("click", () => void creerLien("particulier", null, Number($("#particulier-duree").value)));
  $("#classes-lien-fermer").addEventListener("click", () => { profEtat.lien = null; rendreLienCree(); });
  $("#classes-lien-copier").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($("#classes-lien-url").value); notifier(t("profLienCopie"), "📋"); }
    catch { $("#classes-lien-url").select(); }
  });
  $("#classes-lien-simuler").addEventListener("click", async () => {
    const r = await actionProf(`demo/simuler/${profEtat.lien?.id}`, {});
    if (r) notifier(t("profDemoInscrit", { pseudo: r.donnees.pseudo }), "🎒");
  });
  const zone = $("#classes");
  zone.addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.classeLien) void creerLien("classe", b.dataset.classeLien, Number(document.querySelector(`[data-duree-classe="${b.dataset.classeLien}"]`)?.value));
    else if (b.dataset.classeEleves) { profEtat.filtre = b.dataset.classeEleves; naviguer("eleves"); }
    else if (b.dataset.profRevoquer) void actionProf(`invitations/${b.dataset.profRevoquer}/revoquer`, {}, { succes: t("profLienRevoque") });
    else if (b.dataset.classeSupprimer) {
      // Confirmation en deux temps : les élèves de la classe ne sont plus suivis.
      if (b.dataset.confirmer !== "1") { b.dataset.confirmer = "1"; b.textContent = t("profSupprimerClasseConfirmer"); return; }
      const id = b.dataset.classeSupprimer;
      void actionProf(`classes/${id}/supprimer`, {}, { succes: t("profClasseSupprimee") });
    }
  });
  zone.addEventListener("submit", (ev) => {
    const f = ev.target;
    if (!f.dataset.classeModifier) return;
    ev.preventDefault();
    const id = f.dataset.classeModifier;
    const message = (m) => { const p = document.querySelector(`[data-classe-message="${id}"]`); if (p) p.textContent = m; };
    void actionProf(`classes/${id}/modifier`, Object.fromEntries(new FormData(f)), { message, succes: t("efModifie") });
  });
}

/* Repères nationaux (ADR 0044) : taux de maîtrise nationaux par notion, fichier statique du build, chargé une fois. */
const reperes = { promesse: null, parNotion: {} };
function chargerReperesNationaux() {
  reperes.promesse ??= fetch("reperes-nationaux.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => { reperes.parNotion = d?.reperes ?? {}; })
    .catch(() => {});
  return reperes.promesse;
}
/** « Titre (n) », suivi du repère national quand la notion en a un. */
const libellesARevoir = (eleves) => professeur.avecReperes(professeur.notionsARevoir(eleves), reperes.parNotion).map((n) =>
  `${notionParId(n.id)?.titre ?? n.id} (${n.n})${n.repere ? t("profRepereNational", { taux: new Intl.NumberFormat(etat.langue).format(n.repere.taux), niveau: n.repere.niveau }) : ""}`);

/* Mes élèves */

async function ouvrirEleves() {
  if (!profActif()) { profEtat.eleves = null; rendreEleves(); return; }
  $("#eleves-etat").textContent = t("efChargement");
  try {
    const [r] = await Promise.all([apiProf("eleves"), chargerActivitesProf(), chargerReperesNationaux()]);
    profEtat.eleves = r.statut === 200 ? r.donnees : null;
    $("#eleves-etat").textContent = r.statut === 200 ? "" : messageProf(r);
  } catch {
    profEtat.eleves = null;
    $("#eleves-etat").textContent = t("efErreur_generique");
  }
  rendreEleves();
}

const nomClasse = (id) => profEtat.eleves?.classes.find((c) => c.id === id)?.nom ?? t("profParticulier");

function rendreEleves() {
  rendreMenuEspaces();
  const donnees = profEtat.eleves;
  if (!donnees) {
    $("#eleves-contenu").hidden = true;
    if (!$("#eleves-etat").textContent || !profActif()) $("#eleves-etat").textContent = etatEcranProf();
    return;
  }
  $("#eleves-contenu").hidden = false;
  const filtre = $("#eleves-filtre");
  filtre.replaceChildren(option("tous", t("profTousEleves")), ...donnees.classes.map((c) => option(c.id, c.nom)), option("particulier", t("profParticuliers")));
  if (![...filtre.options].some((o) => o.value === profEtat.filtre)) profEtat.filtre = "tous";
  filtre.value = profEtat.filtre;
  const liste = professeur.filtrerEleves(donnees.eleves, profEtat.filtre);
  const jour = progression.jourLocal();
  const s = professeur.syntheseEleves(liste, jour);
  $("#eleves-chiffres").replaceChildren(
    chiffre(t("profChiffreEleves"), s.eleves), chiffre(t("profChiffreActifs"), s.actifs),
    chiffre(t("efChiffreTemps"), formatMinutes(s.minutes)), chiffre(t("profChiffreARevoir"), s.aRevoir)
  );
  const aRevoir = libellesARevoir(liste);
  $("#eleves-a-revoir").textContent = aRevoir.length ? t("profARevoirGroupe", { liste: aRevoir.join(", ") }) : "";
  const pseudoDe = (id) => liste.find((e) => e.id === id)?.pseudo ?? "";
  $("#eleves-alertes").replaceChildren(...s.alertes.map((a) => element("li", { texte: t(`profAlerte_${a.type}`, { pseudo: pseudoDe(a.eleve), n: a.n ?? a.jours ?? "" }) })));
  $("#eleves-vide").hidden = liste.length > 0;
  $("#eleves-liste").replaceChildren(...liste.map(carteEleve));
  rendreCopilote(liste, jour, pseudoDe);
}

/* Copilote enseignant et classement anonymisé (ADR 0050, branche E) : calculés ici, sans IA, à partir des bilans
   déjà partagés ; le classement n'est affiché que si le professeur l'active (préférence de l'appareil). */
const CLE_CLASSEMENT = "kermiclab:classement-classe";
function rendreCopilote(liste, jour, pseudoDe) {
  const c = professeur.copiloteClasse(liste, jour);
  const titre = (id) => notionParId(id)?.titre ?? id;
  $("#copilote-constats").replaceChildren(...c.constats.map((x) =>
    element("li", { texte: t(`copilote_${x.code}`, { n: x.n, total: x.total ?? "", notion: x.notion ? titre(x.notion) : "" }) })));
  $("#copilote-groupes-vide").hidden = c.groupes.length > 0;
  $("#copilote-groupes").replaceChildren(...c.groupes.map((g) => {
    const li = element("li", { attributs: { "data-groupe-notion": g.notion } });
    li.append(element("strong", { texte: titre(g.notion) }), element("span", { classe: "doux", texte: ` · ${t("copiloteMembres", { n: g.eleves.length })} : ${g.eleves.map(pseudoDe).join(", ")}` }));
    return li;
  }));
  const actif = lireCle(preferences(), CLE_CLASSEMENT) === "1";
  $("#classement-actif").checked = actif;
  const lignes = actif ? professeur.classementAnonyme(liste, jour) : [];
  $("#classement-liste").hidden = !actif;
  $("#classement-liste").replaceChildren(...lignes.map((l) => element("li", { texte: t("classementLigne", { alias: l.alias, xp: l.xp }) })));
}

function carteEleve(e) {
  const carte = element("article", { classe: "carte ef-enfant", attributs: { "data-eleve": e.id } });
  const tete = element("div", { classe: "ef-enfant-tete" });
  const nom = element("div", { classe: "famille-enfant-nom" });
  nom.append(element("h4", { texte: e.pseudo }), element("span", { classe: "doux petit", texte: `${nomClasse(e.classeId)} · ${t("profDepuis", { date: dateCourte(e.rejointLe) })}` }));
  tete.append(pastilleInitiale(e.pseudo), nom);
  const b = e.bilan;
  const jour = progression.jourLocal();
  if (!b) tete.append(element("span", { classe: "pastille neutre", cle: "efJamaisVu" }));
  else {
    const vu = b.dernierJour ? familleModule.ecartJours(b.dernierJour, jour) : null;
    tete.append(element("span", { classe: `pastille ${vu !== null && vu < familleModule.JOURS_INACTIVITE ? "ok" : "en-cours"}`, texte: vu === null ? t("efJamaisActif") : vu === 0 ? t("efActifAujourdhui") : t("efActifIlYa", { n: vu }) }));
  }
  carte.append(tete);
  if (b) {
    const sem = familleModule.semaineBilan(b, jour);
    const rep = familleModule.repartitionNotions(b);
    const stats = element("dl", { classe: "stats stats-progression" });
    stats.append(chiffre(t("niveauLong", { n: "" }).trim(), b.niveau), chiffre(t("efSerie"), b.serie), chiffre(t("efXpSemaine"), sem.xp), chiffre(t("efTempsSemaine"), formatMinutes(sem.minutes)));
    carte.append(stats, barresSemaine(b, jour), blocBilanJeux(b));
    carte.append(element("p", { classe: "doux petit", texte: t("efNotionsResume", { maitrisees: rep.maitrisee, encours: rep["en-cours"], arevoir: rep["a-revoir"], decouvertes: rep.decouverte }) }));
    const aRevoir = Object.entries(b.notions).filter(([, n]) => n.etat === "a-revoir").map(([id]) => notionParId(id)?.titre ?? id).slice(0, 5);
    if (aRevoir.length) carte.append(element("p", { classe: "petit", texte: t("efARevoirListe", { liste: aRevoir.join(", ") }) }));
  }
  carte.append(blocLiaison(b, jour));
  const activitesBloc = activitesDeLEleve(e);
  if (activitesBloc) carte.append(activitesBloc);
  const agir = element("div", { classe: "actions" });
  agir.append(element("button", { classe: "bouton petit-bouton", cle: "actDonner", attributs: { type: "button", "data-activite-eleve": e.id } }));
  carte.append(agir);
  const gestion = element("details", { classe: "famille-ajout ef-gestion" });
  gestion.append(element("summary", { cle: "profGererEleve" }));
  const corps = element("div", { classe: "ef-gestion-corps" });
  const form = element("form", { classe: "formulaire-profil", attributs: { "data-eleve-deplacer": e.id, novalidate: "" } });
  const cible = element("select", { attributs: { name: "classeId", "aria-label": t("profDeplacerVers") } });
  cible.append(...(profEtat.eleves?.classes ?? []).map((c) => option(c.id, c.nom)), option("", t("profParticulier")));
  cible.value = e.classeId ?? "";
  form.append(element("label", { classe: "etiquette-champ", cle: "profDeplacerVers" }), cible,
    element("button", { classe: "secondaire petit-bouton", cle: "profDeplacer", attributs: { type: "submit" } }));
  const sortie = element("div", { classe: "actions" });
  sortie.append(element("p", { classe: "doux petit", cle: "profRetirerAide" }),
    element("button", { classe: "danger petit-bouton", cle: "profRetirer", attributs: { type: "button", "data-eleve-retirer": e.id } }));
  corps.append(form, sortie, element("p", { classe: "erreur-champ", attributs: { role: "status", "data-eleve-message": e.id } }));
  gestion.append(corps);
  carte.append(gestion);
  return carte;
}

function brancherEleves() {
  $("#eleves-actualiser").addEventListener("click", () => void ouvrirEleves());
  $("#eleves-filtre").addEventListener("change", (e) => { profEtat.filtre = e.currentTarget.value; rendreEleves(); });
  $("#classement-actif").addEventListener("change", (e) => { ecrireCle(preferences(), CLE_CLASSEMENT, e.currentTarget.checked ? "1" : "0"); rendreEleves(); });
  const zone = $("#eleves-liste");
  const message = (id) => (m) => { const p = document.querySelector(`[data-eleve-message="${id}"]`); if (p) p.textContent = m; };
  zone.addEventListener("submit", (ev) => {
    const f = ev.target;
    if (!f.dataset.eleveDeplacer) return;
    ev.preventDefault();
    const id = f.dataset.eleveDeplacer;
    const classeId = new FormData(f).get("classeId") || null;
    void actionProf(`eleves/${id}/deplacer`, { classeId }, { message: message(id), succes: t("profEleveDeplace"), recharger: ouvrirEleves });
  });
  zone.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-eleve-retirer]");
    if (!b) return;
    if (b.dataset.confirmer !== "1") { b.dataset.confirmer = "1"; b.textContent = t("profRetirerConfirmer"); return; }
    const id = b.dataset.eleveRetirer;
    void actionProf(`eleves/${id}/retirer`, {}, { message: message(id), succes: t("profEleveRetire"), recharger: ouvrirEleves });
  });
}

/* Côté élève : mes professeurs, rejoindre par un lien ou un code */

/** Un lien d'invitation ouvert (`?rejoindre=CODE`) : le code est gardé pour l'onglet et retiré de l'adresse. */
function capturerInvitationProf() {
  const url = new URL(location.href);
  if (!url.searchParams.has("rejoindre")) return;
  const code = professeur.normaliserCodeProf(url.searchParams.get("rejoindre"));
  url.searchParams.delete("rejoindre");
  history.replaceState(null, "", url.href);
  if (code) ecrireCle(sessionPreferences(), CLE_REJOINDRE, code);
}

function rendreMesProfs() {
  const lie = !!jetonFamille();
  const attente = !!codeEnAttente();
  $("#prof-compte").hidden = !lie;
  $("#prof-compte-attente").hidden = lie || !attente;
  $("#formulaire-code-prof").hidden = !lie;
  $("#mes-profs-vide").hidden = !lie || profEtat.mesProfs.length > 0;
  $("#mes-profs").replaceChildren(...profEtat.mesProfs.map((p) => {
    const li = element("li", { classe: "ef-cahier" });
    const ou = p.classe ? `${p.classe.nom} · ${libelleMatiere(p.classe.matiere)}` : `${t("profParticulier")} · ${p.matieres.map(libelleMatiere).join(", ")}`;
    li.append(element("span", { texte: `${p.professeur} — ${ou} · ${t("mesProfsPseudo", { pseudo: p.pseudo })}` }),
      element("button", { classe: "secondaire petit-bouton", cle: "mesProfsQuitter", attributs: { type: "button", "data-quitter-prof": p.id } }));
    return li;
  }));
}

async function ouvrirAdhesion(code) {
  if (!jetonFamille()) { rendreMesProfs(); return; }
  if (profEtat.adhesion || $("#dialogue-rejoindre").open) return;
  let r;
  try { r = await apiProf(`invitation/${code}`, { reel: true }); } catch { r = { statut: 0 }; }
  effacerCle(sessionPreferences(), CLE_REJOINDRE);
  rendreMesProfs();
  if (r.statut !== 200 || r.donnees?.soiMeme) {
    naviguer("compte");
    $("#code-prof-erreur").textContent = r.donnees?.soiMeme ? t("profErreur_propre-invitation") : messageProf(r);
    return;
  }
  const d = r.donnees;
  profEtat.adhesion = { code };
  $("#rejoindre-resume").textContent = d.classe
    ? t("rejoindreResumeClasse", { prof: d.professeur, classe: d.classe.nom, matiere: libelleMatiere(d.classe.matiere), niveau: libelleNiveau(d.classe.niveau) })
    : t("rejoindreResumeParticulier", { prof: d.professeur, matieres: d.matieres.map(libelleMatiere).join(", ") });
  if (d.deja) $("#rejoindre-resume").textContent += ` ${t("rejoindreDeja")}`;
  $("#rejoindre-pseudo").value = etat.pseudo ?? "";
  $("#rejoindre-accord").checked = false;
  $("#rejoindre-erreur").textContent = "";
  $("#dialogue-rejoindre").showModal();
}

async function validerAdhesion(ev) {
  ev.preventDefault();
  const a = profEtat.adhesion;
  if (!a || profEtat.occupe) return;
  const pseudo = profil.validerPseudo($("#rejoindre-pseudo").value);
  if (!pseudo.ok) { $("#rejoindre-erreur").textContent = t(`pseudoErreur_${pseudo.erreur}`, { min: profil.PSEUDO_MIN, max: profil.PSEUDO_MAX }); return; }
  if (!$("#rejoindre-accord").checked) { $("#rejoindre-erreur").textContent = t("profErreur_accord-requis"); return; }
  profEtat.occupe = true;
  $("#rejoindre-valider").disabled = true;
  try {
    const r = await apiProf("rejoindre", { methode: "POST", corps: { code: a.code, pseudo: pseudo.pseudo, accord: professeur.VERSION_ACCORD_ELEVE }, reel: true });
    if (r.statut !== 201) { $("#rejoindre-erreur").textContent = messageProf(r); return; }
    profEtat.adhesion = null;
    $("#dialogue-rejoindre").close();
    notifier(t("rejoindreOk", { prof: r.donnees.professeur }), "🎒");
    profEtat.occupe = false;
    await chargerProf();
  } catch {
    $("#rejoindre-erreur").textContent = t("efErreur_generique");
  } finally {
    profEtat.occupe = false;
    $("#rejoindre-valider").disabled = false;
  }
}

function brancherProfesseur() {
  ECRANS.push("classes", "eleves");
  casesProf($("#prof-matieres"), professeur.MATIERES_PROF, libelleMatiere, "matieres");
  casesProf($("#prof-niveaux"), professeur.NIVEAUX_PROF, libelleNiveau, "niveaux");
  $("#formulaire-profil-prof").addEventListener("submit", enregistrerProfilProf);
  brancherClasses();
  brancherEleves();
  brancherActivitesProf();
  $("#formulaire-code-prof").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const code = professeur.normaliserCodeProf($("#code-prof").value);
    $("#code-prof-erreur").textContent = code ? "" : t("profErreur_code-invalide");
    if (code) { $("#code-prof").value = ""; void ouvrirAdhesion(code); }
  });
  $("#formulaire-rejoindre").addEventListener("submit", validerAdhesion);
  $("#rejoindre-annuler").addEventListener("click", () => $("#dialogue-rejoindre").close());
  $("#dialogue-rejoindre").addEventListener("close", () => { profEtat.adhesion = null; });
  $("#mes-profs").addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-quitter-prof]");
    if (!b || profEtat.occupe) return;
    if (b.dataset.confirmer !== "1") { b.dataset.confirmer = "1"; b.textContent = t("mesProfsQuitterConfirmer"); return; }
    const r = await apiProf(`mes-professeurs/${b.dataset.quitterProf}/quitter`, { methode: "POST", corps: {}, reel: true }).catch(() => ({ statut: 0 }));
    if (r.statut !== 204) { $("#code-prof-erreur").textContent = messageProf(r); return; }
    notifier(t("mesProfsQuitte"), "👋");
    await chargerProf();
  });
  rafraichirProfNav();
  rendreMesProfs();
  // Lien ouvert sans compte lié : l'élève est guidé vers « Mon compte » ; l'adhésion reprend après la connexion.
  if (codeEnAttente() && !jetonFamille()) setTimeout(() => naviguer("compte"), 0);
}

/* ---------- Activités du professeur et tableau de bord (ADR 0030 §9) ---------- */
// Le professeur donne des défis (5 questions), des évaluations (5 à 40 questions), des cahiers et des objectifs à un
// élève ou à toute une classe. Les questions sont des QCM publiés du catalogue, tirés de façon reproductible ; l'appareil
// de l'élève n'envoie que des compteurs (réussies, total, durée). Le tableau de bord est calculé dans le navigateur.
// `mode` : « prof » ou « famille » (le dialogue « Donner une activité » sert aux deux, ADR 0029 §8).
const activitesEtat = { cible: null, quiz: null, mesActivites: [], minuteur: null, debut: 0, mode: "prof" };

const titreActivite = (a) => a.parametres?.libelle
  || [t(`actType_${a.type}`), (a.parametres?.notions ?? []).slice(0, 2).map((id) => notionParId(id)?.titre ?? id).join(", ")].filter(Boolean).join(" · ");
const cibleActivite = (a, classes, eleves) => (a.eleveId
  ? eleves.find((e) => e.id === a.eleveId)?.pseudo ?? "—"
  : a.classeId === "famille" ? t("actCibleFamille")
    : t("actCibleClasse", { classe: classes.find((c) => c.id === a.classeId)?.nom ?? "—" }));
const pct = (v) => (v === null || v === undefined ? "—" : `${v} %`);

/** Élèves, classes, activités et résultats du professeur (le tableau de bord et « Mes élèves » s'en servent). */
async function chargerActivitesProf() {
  try {
    const r = await apiProf("activites");
    profEtat.activites = r.statut === 200 ? r.donnees : null;
  } catch {
    profEtat.activites = null;
  }
}

async function ouvrirTableauProf() {
  if (!profActif()) { profEtat.eleves = null; rendreTableauProf(); return; }
  $("#suivi-etat").textContent = t("efChargement");
  try {
    const [r] = await Promise.all([apiProf("eleves"), chargerActivitesProf(), chargerReperesNationaux()]);
    profEtat.eleves = r.statut === 200 ? r.donnees : null;
    $("#suivi-etat").textContent = r.statut === 200 ? "" : messageProf(r);
  } catch {
    profEtat.eleves = null;
    $("#suivi-etat").textContent = t("efErreur_generique");
  }
  rendreTableauProf();
}

function rendreTableauProf() {
  const d = profEtat.eleves;
  if (!d || !profEtat.activites) {
    $("#suivi-contenu").hidden = true;
    if (!$("#suivi-etat").textContent || !profActif()) $("#suivi-etat").textContent = etatEcranProf();
    return;
  }
  $("#suivi-contenu").hidden = false;
  const filtre = $("#suivi-filtre");
  filtre.replaceChildren(option("tous", t("suiviToutes")), ...d.classes.map((c) => option(c.id, c.nom)), option("particulier", t("profParticuliers")));
  if (![...filtre.options].some((o) => o.value === profEtat.filtreSuivi)) profEtat.filtreSuivi = "tous";
  filtre.value = profEtat.filtreSuivi;
  const eleves = professeur.filtrerEleves(d.eleves, profEtat.filtreSuivi);
  const ids = new Set(eleves.map((e) => e.id));
  const activites = profEtat.activites.activites.filter((a) => profEtat.filtreSuivi === "tous" || professeur.elevesCibles(a, eleves).length);
  const jour = progression.jourLocal();
  const tb = professeur.tableauDeBord({ eleves, classes: d.classes, activites, resultats: profEtat.activites.resultats.filter((r) => ids.has(r.eleve)) }, jour);
  const g = tb.global;
  $("#suivi-engagement").replaceChildren(
    chiffre(t("suiviActifs"), `${g.actifs} / ${g.eleves}`), chiffre(t("suiviTempsMoyen"), formatMinutes(g.minutesMoyennes)),
    chiffre(t("suiviCompletion"), pct(g.completion)), chiffre(t("suiviRetards"), g.retard)
  );
  $("#suivi-performance").replaceChildren(
    chiffre(t("suiviScoreEvaluations"), pct(g.scoreEvaluations)), chiffre(t("suiviScoreDefis"), pct(g.scoreDefis)),
    chiffre(t("suiviMaitrise"), pct(g.maitrise)), chiffre(t("profChiffreARevoir"), g.aRevoir)
  );
  const aRevoir = libellesARevoir(eleves);
  $("#suivi-a-revoir").textContent = aRevoir.length ? t("profARevoirGroupe", { liste: aRevoir.join(", ") }) : "";
  // Par classe.
  const ligne = (cellules, entete = false) => {
    const tr = element("tr");
    cellules.forEach((c, i) => tr.append(element(entete || i === 0 ? "th" : "td", { texte: String(c), attributs: entete ? { scope: "col" } : i === 0 ? { scope: "row" } : {} })));
    return tr;
  };
  const thead = element("thead");
  thead.append(ligne([t("profFiltreClasse"), t("profChiffreEleves"), t("suiviActifs"), t("suiviTempsMoyen"), t("suiviCompletion"), t("suiviScoreEvaluations"), t("suiviMaitrise")], true));
  const tbody = element("tbody");
  for (const c of tb.parClasse.filter((x) => profEtat.filtreSuivi === "tous" || x.id === profEtat.filtreSuivi)) {
    tbody.append(ligne([c.nom ?? t("profParticuliers"), c.eleves, `${c.actifs} (${pct(c.tauxActifs)})`, formatMinutes(c.minutesMoyennes), pct(c.completion), pct(c.scoreEvaluations), pct(c.maitrise)]));
  }
  $("#suivi-classes").replaceChildren(element("caption", { classe: "visuellement-cache", cle: "suiviParClasse" }), thead, tbody);
  // Activités.
  $("#suivi-activites-vide").hidden = tb.activites.length > 0;
  $("#suivi-activites").replaceChildren(...tb.activites.map((a) => carteActivite(a, { eleves, classes: d.classes, jour, relectures: !!profEtat.activites?.relectures })));
  // Élèves à suivre.
  const pseudo = (id) => eleves.find((e) => e.id === id)?.pseudo ?? "";
  $("#suivi-a-suivre-vide").hidden = tb.aSuivre.length > 0;
  $("#suivi-a-suivre").replaceChildren(...tb.aSuivre.map((s) => element("li", {
    texte: `${pseudo(s.eleve)} : ${s.raisons.map((r) => t(`suiviRaison_${r}`, { n: s.retard, score: s.score ?? "" })).join(" · ")}`
  })));
}

/** Détail d'une activité : indicateurs, puis une ligne par élève ciblé (statut, score, essais, durée). */
function carteActivite(a, { eleves, classes, jour, resultats = profEtat.activites?.resultats ?? [], cleDetail = "actDetail", relectures = false }) {
  const carte = element("article", { classe: "carte ef-enfant activite-carte", attributs: { "data-activite": a.id } });
  const tete = element("div", { classe: "ef-enfant-tete" });
  const nom = element("div", { classe: "famille-enfant-nom" });
  const details = [t(`actType_${a.type}`), cibleActivite(a, classes, eleves),
    a.parametres?.nbQuestions ? t("actQuestions", { n: a.parametres.nbQuestions }) : null,
    a.type === "objectif" ? t(`actObjectif_${a.parametres.objectif.mesure}`, { n: a.parametres.objectif.valeur }) : null,
    a.echeance ? t("actPourLe", { date: dateCourte(a.echeance) }) : null, a.source === "ia" ? t("actSourceIa") : null].filter(Boolean).join(" · ");
  nom.append(element("h4", { texte: titreActivite(a) }), element("span", { classe: "doux petit", texte: details }));
  const i = a.indicateurs;
  tete.append(nom, element("span", { classe: `pastille ${i.completion === 100 ? "ok" : i.retard ? "en-cours" : "neutre"}`, texte: t("actTermines", { n: i.termines, m: i.attendus }) }));
  carte.append(tete);
  const stats = element("dl", { classe: "stats stats-progression" });
  stats.append(chiffre(t("suiviCompletion"), pct(i.completion)), chiffre(t("actCommences"), i.commences),
    chiffre(t("actScoreMoyen"), pct(i.score)), chiffre(t("suiviRetards"), i.retard));
  carte.append(stats);
  // Détail par élève.
  const det = element("details", { classe: "famille-ajout ef-gestion" });
  det.append(element("summary", { cle: cleDetail }));
  const ul = element("ul", { classe: "prof-invitations" });
  const res = resultats;
  const terminees = (id) => res.filter((r) => r.eleve === id && r.termine).length;
  for (const e of professeur.elevesCibles(a, eleves)) {
    const r = res.find((x) => x.activite === a.id && x.eleve === e.id);
    const li = element("li", { classe: "ef-cahier", texte: `${e.pseudo} — ${statutEleveActivite(a, r, { bilan: e.bilan, terminees: terminees(e.id) }, jour)}` });
    // Relecture (migration 0019) : seulement si le serveur l'a ouverte, et pour un travail terminé.
    if (relectures && r?.termine && a.type !== "objectif") {
      if (r.revuLe) li.append(` · ${t("actReluLe", { date: dateCourte(r.revuLe) })}`);
      else li.append(" ", element("button", { classe: "secondaire petit-bouton", cle: "actMarquerRelu",
        attributs: { type: "button", "data-activite-relire": a.id, "data-eleve-relire": e.id } }));
    }
    ul.append(li);
  }
  det.append(ul);
  carte.append(det);
  const actions = element("div", { classe: "actions" });
  actions.append(element("button", { classe: "secondaire petit-bouton", cle: "efArchiver", attributs: { type: "button", "data-activite-archiver": a.id } }),
    element("button", { classe: "danger petit-bouton", cle: "actSupprimer", attributs: { type: "button", "data-activite-supprimer": a.id } }));
  carte.append(actions);
  return carte;
}

/** Statut lisible d'un élève sur une activité (vu par le professeur). */
function statutEleveActivite(a, r, suivi, jour) {
  if (a.type === "objectif") {
    const o = professeur.avancementObjectif(a, suivi, jour);
    return t(o.atteint ? "actObjectifAtteint" : "actObjectifEnCours", { n: o.valeur, m: o.cible });
  }
  if (!r) return t(a.echeance && a.echeance < jour ? "actEnRetard" : "actAFaire");
  const score = professeur.scoreResultat(a, r);
  const parts = [t(r.termine ? "actTermine" : "actEnCours")];
  if (r.total) parts.push(t("cahierProgression", { n: a.type === "defi" ? Math.max(r.meilleur, r.reussis) : r.reussis, m: r.total }));
  if (score !== null && r.termine) parts.push(pct(score));
  if (a.type === "defi" && r.tentatives > 1) parts.push(t("actEssais", { n: r.tentatives }));
  if (r.dureeS) parts.push(formatMinutes(Math.max(1, Math.round(r.dureeS / 60))));
  return parts.join(" · ");
}

/* Dialogue « Donner une activité » */

const notionsDuProfil = () => {
  const matieres = activitesEtat.mode === "famille" ? professeur.MATIERES_PROF : moiProf()?.profil?.matieres;
  return (etat.registre?.deType("notion") ?? []).filter((n) => matieres?.includes(n.matiere));
};

function ouvrirDialogueActivite({ classeId = null, eleveId = null } = {}) {
  activitesEtat.mode = "prof";
  $("#activite-types").querySelector('input[value="cahier"]').closest("label").hidden = false;
  const p = moiProf()?.profil;
  if (!p) { notifier(t("profProfilManquant"), "⚠️"); return; }
  const classes = profEtat.eleves?.classes ?? profEtat.classes?.classes ?? [];
  const eleves = profEtat.eleves?.eleves ?? [];
  const cible = $("#activite-cible");
  cible.replaceChildren(
    ...classes.map((c) => option(`classe:${c.id}`, t("actCibleClasse", { classe: c.nom }))),
    ...eleves.map((e) => option(`eleve:${e.id}`, t("actCibleEleve", { pseudo: e.pseudo, classe: nomClasse(e.classeId) })))
  );
  if (!cible.options.length) { notifier(t("actAucuneCible"), "⚠️"); return; }
  cible.value = eleveId ? `eleve:${eleveId}` : classeId ? `classe:${classeId}` : cible.options[0].value;
  $("#formulaire-activite").reset();
  cible.value = eleveId ? `eleve:${eleveId}` : classeId ? `classe:${classeId}` : cible.options[0].value;
  $("#activite-matiere").replaceChildren(...p.matieres.map((m) => option(m, libelleMatiere(m))));
  const classe = classes.find((c) => c.id === (classeId ?? eleves.find((e) => e.id === eleveId)?.classeId));
  if (classe) $("#activite-matiere").value = classe.matiere;
  activitesEtat.niveau = classe ? professeur.niveauCatalogue(classe.niveau) : null;
  const quota = profEtat.activites?.cahiersIa;
  $("#activite-cahier-ia").disabled = !quota?.ia || !quota.restantes;
  $("#activite-cahier-ia-aide").textContent = quota?.ia ? t("actCahierIaAide", { n: quota.restantes, m: quota.limite }) : t("actCahierIaIndisponible");
  $("#activite-erreur").textContent = "";
  basculerTypeActivite();
  $("#dialogue-activite").showModal();
}

function basculerTypeActivite() {
  const type = new FormData($("#formulaire-activite")).get("activite-type") ?? "defi";
  const mesure = $("#activite-mesure").value;
  $("#activite-type-aide").textContent = t(`actAide_${type}`, { min: professeur.QUESTIONS_EVALUATION_MIN, max: professeur.QUESTIONS_EVALUATION_MAX });
  $("#activite-zone-evaluation").hidden = type !== "evaluation";
  $("#activite-zone-cahier").hidden = type !== "cahier";
  $("#activite-zone-objectif").hidden = type !== "objectif";
  $("#activite-zone-notions").hidden = type === "objectif" && mesure !== "notions";
  $("#activite-zone-valeur").hidden = mesure === "notions";
  const [min, max] = professeur.BORNES_OBJECTIF[mesure] ?? [1, 100];
  Object.assign($("#activite-valeur"), { min, max });
  if (!$("#activite-valeur").value) $("#activite-valeur").value = String(mesure === "temps" ? 60 : mesure === "xp" ? 200 : 3);
  $("#activite-valeur-label").textContent = t(`actValeur_${mesure}`);
  rendreNotionsActivite();
}

function rendreNotionsActivite() {
  const matiere = $("#activite-matiere").value;
  const deja = new Set([...document.querySelectorAll("#activite-notions input:checked")].map((c) => c.value));
  const rang = (n) => (n.niveau === activitesEtat.niveau ? 0 : 1);
  const liste = notionsDuProfil().filter((n) => n.matiere === matiere).sort((a, b) => rang(a) - rang(b) || a.titre.localeCompare(b.titre, etat.langue));
  $("#activite-notions-aide").textContent = t("actNotionsAide", { max: professeur.MAX_NOTIONS_ACTIVITE });
  $("#activite-notions").replaceChildren(...liste.map((n) => {
    const label = element("label", { classe: "prof-case" });
    label.append(element("input", { attributs: { type: "checkbox", value: n.id, ...(deja.has(n.id) ? { checked: "" } : {}) } }),
      element("span", { texte: `${n.titre} · ${t(`niveau_${n.niveau}`)}` }));
    return label;
  }));
}

/** QCM publiés des notions (dist/contenus/, même origine, mis en cache) : { notion: [QCM] }. */
async function banqueQuestions(notions) {
  const banque = {};
  for (const notion of notions) {
    if (!contenusDefi.has(notion)) {
      try { contenusDefi.set(notion, await chargerJson(`contenus/${encodeURIComponent(notion)}.json`)); } catch { contenusDefi.set(notion, null); }
    }
    const c = contenusDefi.get(notion);
    const qs = [];
    (c?.application?.exercices ?? []).forEach((_, i) => { const ex = exerciceDuContenu(c, `app-${i + 1}`); if (ex) qs.push(ex); });
    (c?.situation?.etapes ?? []).forEach((_, i) => { const ex = exerciceDuContenu(c, `defi-${i + 1}`); if (ex) qs.push(ex); });
    banque[notion] = qs;
  }
  return banque;
}

async function validerDialogueActivite(ev) {
  ev.preventDefault();
  if (activitesEtat.mode === "famille") { await validerActiviteFamille(); return; }
  if (profEtat.occupe) return;
  const type = new FormData($("#formulaire-activite")).get("activite-type");
  const [genre, id] = $("#activite-cible").value.split(":");
  const notions = [...document.querySelectorAll("#activite-notions input:checked")].map((c) => c.value);
  const mesure = $("#activite-mesure").value;
  const corps = {
    type, cible: genre === "classe" ? { classeId: id } : { eleveId: id }, notions: type === "objectif" && mesure !== "notions" ? [] : notions,
    libelle: $("#activite-libelle").value.trim() || null, echeance: $("#activite-echeance").value || null, langue: etat.langue,
    ...(type === "evaluation" ? { nbQuestions: Number($("#activite-nb").value) } : {}),
    ...(type === "cahier" ? { cahier: { type: $("#activite-cahier-type").value, longueur: $("#activite-cahier-longueur").value, univers: $("#activite-cahier-univers").value, objectif: $("#activite-cahier-objectif").value, ia: $("#activite-cahier-ia").checked } } : {}),
    ...(type === "objectif" ? { objectif: { mesure, valeur: Number($("#activite-valeur").value) } } : {})
  };
  const p = moiProf()?.profil;
  const matiereDe = (n) => notionParId(n)?.matiere ?? null;
  const v = professeur.validerActivite(corps, { profil: p, matiereDe, aujourdhui: progression.jourLocal() });
  const erreurDialogue = (m) => { $("#activite-erreur").textContent = m; };
  if (!v.ok) { erreurDialogue(t(`actErreur_${v.code}`, { max: professeur.MAX_NOTIONS_ACTIVITE, min: professeur.QUESTIONS_EVALUATION_MIN, maxq: professeur.QUESTIONS_EVALUATION_MAX })); return; }
  // Défi ou évaluation : le catalogue doit avoir des QCM publiés pour ces notions.
  let disponibles = null;
  if (["defi", "evaluation"].includes(type)) {
    const banque = await banqueQuestions(notions);
    disponibles = Object.values(banque).reduce((s, l) => s + l.length, 0);
    if (!disponibles) { erreurDialogue(t("actErreur_sans-questions")); return; }
  }
  profEtat.occupe = true;
  $("#activite-valider").disabled = true;
  erreurDialogue(t(type === "cahier" && corps.cahier.ia ? "cahierPreparation" : "synchroEnCours"));
  try {
    const r = await apiProf("activites", { methode: "POST", corps });
    if (r.statut !== 201) { erreurDialogue(messageProf(r)); return; }
    $("#dialogue-activite").close();
    const demande = corps.nbQuestions ?? (type === "defi" ? professeur.QUESTIONS_DEFI : 0);
    notifier(disponibles !== null && disponibles < demande ? t("actDonneeMoinsQuestions", { n: disponibles }) : t("actDonnee"), "🧑‍🏫");
    profEtat.occupe = false;
    await rechargerEcranProf();
  } catch {
    erreurDialogue(t("efErreur_generique"));
  } finally {
    profEtat.occupe = false;
    $("#activite-valider").disabled = false;
  }
}

async function rechargerEcranProf() {
  if (etat.ecran === "suivi") await ouvrirTableauProf();
  else if (etat.ecran === "eleves") { await chargerActivitesProf(); await ouvrirEleves(); }
  else if (etat.ecran === "classes") { await chargerActivitesProf(); await ouvrirClasses(); }
}

/** Activités d'un élève dans sa carte « Mes élèves ». */
function activitesDeLEleve(e) {
  const d = profEtat.activites;
  if (!d) return null;
  const siennes = d.activites.filter((a) => a.statut !== "archivee" && professeur.elevesCibles(a, [e]).length);
  const bloc = element("div", { classe: "ef-cahiers" });
  bloc.append(element("h5", { cle: "actActivitesEleve" }));
  if (!siennes.length) bloc.append(element("p", { classe: "doux petit", cle: "actAucunePourEleve" }));
  const jour = progression.jourLocal();
  const terminees = d.resultats.filter((r) => r.eleve === e.id && r.termine).length;
  for (const a of siennes) {
    const r = d.resultats.find((x) => x.activite === a.id && x.eleve === e.id);
    bloc.append(element("div", { classe: "ef-cahier", texte: `${titreActivite(a)} — ${statutEleveActivite(a, r, { bilan: e.bilan, terminees }, jour)}` }));
  }
  return bloc;
}

function brancherActivitesProf() {
  ECRANS.push("suivi");
  $("#suivi-actualiser").addEventListener("click", () => void ouvrirTableauProf());
  $("#suivi-activite").addEventListener("click", () => ouvrirDialogueActivite());
  brancherGenerateurVisuel();
  $("#suivi-filtre").addEventListener("change", (e) => { profEtat.filtreSuivi = e.currentTarget.value; rendreTableauProf(); });
  $("#suivi-activites").addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.activiteRelire) void actionProf(`activites/${b.dataset.activiteRelire}/relire`, { eleve: b.dataset.eleveRelire }, { succes: t("actRelu"), recharger: ouvrirTableauProf });
    else if (b.dataset.activiteArchiver) void actionProf(`activites/${b.dataset.activiteArchiver}/archiver`, {}, { succes: t("actArchivee"), recharger: ouvrirTableauProf });
    else if (b.dataset.activiteSupprimer) {
      if (b.dataset.confirmer !== "1") { b.dataset.confirmer = "1"; b.textContent = t("actSupprimerConfirmer"); return; }
      void actionProf(`activites/${b.dataset.activiteSupprimer}/supprimer`, {}, { succes: t("actSupprimee"), recharger: ouvrirTableauProf });
    }
  });
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-activite-classe], [data-activite-eleve]");
    if (b) ouvrirDialogueActivite({ classeId: b.dataset.activiteClasse ?? null, eleveId: b.dataset.activiteEleve ?? null });
  });
  // Réglages du dialogue : mêmes listes que le constructeur de cahiers.
  $("#activite-cahier-type").replaceChildren(...professeur.TYPES_CAHIER_PROF.map((ty) => option(ty, t(`cahier_${ty}`))));
  $("#activite-cahier-longueur").replaceChildren(...professeur.LONGUEURS_CAHIER_PROF.map((l) => option(l, t(`cahierLongueur_${l}`))));
  $("#activite-cahier-univers").replaceChildren(...professeur.UNIVERS_CAHIER_PROF.map((u) => option(u, t(`cahierUnivers_${u}`))));
  $("#activite-cahier-objectif").replaceChildren(...professeur.OBJECTIFS_CAHIER_PROF.map((o) => option(o, t(`cahierObjectif_${o}`))));
  $("#activite-cahier-longueur").value = "standard";
  $("#activite-cahier-objectif").value = "reviser";
  $("#activite-mesure").replaceChildren(...professeur.MESURES_OBJECTIF.map((m) => option(m, t(`actMesure_${m}`))));
  $("#activite-types").addEventListener("change", basculerTypeActivite);
  $("#activite-mesure").addEventListener("change", () => { $("#activite-valeur").value = ""; basculerTypeActivite(); });
  $("#activite-matiere").addEventListener("change", rendreNotionsActivite);
  $("#formulaire-activite").addEventListener("submit", validerDialogueActivite);
  $("#activite-annuler").addEventListener("click", () => $("#dialogue-activite").close());
  brancherActivitesEleve();
}

let svgVisuelCourant = null;

function exempleVisuel(type) {
  return {
    etapes: "Observer\nFormuler une hypothèse\nTester\nConclure",
    relations: "Énergie\nSoleil\nPlantes\nAnimaux\nMouvement",
    barres: "Rouge : 12\nVert : 8\nBleu : 15\nOrange : 6",
    progression: "Comprendre : 60\nS'entraîner : 45\nRéviser : 80"
  }[type];
}

function actualiserGenerateurVisuel() {
  const type = $("#visuel-prof-type").value;
  $("#visuel-prof-contenu-libelle").textContent = t(type === "barres" || type === "progression" ? "profVisuelContenuValeurs" : "profVisuelContenuLignes");
  $("#visuel-prof-format").textContent = t(type === "barres" || type === "progression" ? "profVisuelFormatValeurs" : "profVisuelFormatLignes");
  const resultat = visuelProf.validerVisuel({
    type, titre: $("#visuel-prof-titre-champ").value, contenu: $("#visuel-prof-contenu").value
  });
  if (!resultat.ok) {
    svgVisuelCourant = null;
    $("#visuel-prof-preview").replaceChildren();
    $("#visuel-prof-erreur").textContent = t(`profVisuelErreur_${resultat.code}`);
    $("#visuel-prof-svg").disabled = $("#visuel-prof-png").disabled = true;
    return;
  }
  svgVisuelCourant = visuelProf.rendreVisuel(resultat.visuel);
  $("#visuel-prof-preview").replaceChildren(svgVisuelCourant);
  $("#visuel-prof-erreur").textContent = "";
  $("#visuel-prof-svg").disabled = $("#visuel-prof-png").disabled = false;
}

function ouvrirGenerateurVisuel() {
  if (!profActif()) return;
  $("#visuel-prof").querySelector("[data-fermer-dialogue]").addEventListener("click", () => $("#visuel-prof").close(), { once: true });
  const type = $("#visuel-prof-type").value || "etapes";
  $("#visuel-prof-type").value = type;
  if (!$("#visuel-prof-titre-champ").value) $("#visuel-prof-titre-champ").value = t(`profVisuelExemple_${type}_titre`);
  if (!$("#visuel-prof-contenu").value) $("#visuel-prof-contenu").value = exempleVisuel(type);
  actualiserGenerateurVisuel();
  $("#visuel-prof").showModal();
}

function brancherGenerateurVisuel() {
  $("#visuel-prof-type").replaceChildren(...visuelProf.TYPES_VISUEL.map((type) => option(type, t(`profVisuelType_${type}`))));
  $("#visuel-prof-type").dataset.precedent = $("#visuel-prof-type").value || "etapes";
  $("#suivi-visuel").addEventListener("click", ouvrirGenerateurVisuel);
  $("#visuel-prof-type").addEventListener("change", () => {
    const champ = $("#visuel-prof-type");
    const type = champ.value;
    const precedent = champ.dataset.precedent;
    const titre = $("#visuel-prof-titre-champ");
    const contenu = $("#visuel-prof-contenu");
    if (!titre.value || titre.value === t(`profVisuelExemple_${precedent}_titre`)) titre.value = t(`profVisuelExemple_${type}_titre`);
    if (!contenu.value || contenu.value === exempleVisuel(precedent)) contenu.value = exempleVisuel(type);
    champ.dataset.precedent = type;
    actualiserGenerateurVisuel();
  });
  $("#visuel-prof-titre-champ").addEventListener("input", actualiserGenerateurVisuel);
  $("#visuel-prof-contenu").addEventListener("input", actualiserGenerateurVisuel);
  $("#visuel-prof-svg").addEventListener("click", () => {
    if (svgVisuelCourant) visuelProf.telechargerSvg(svgVisuelCourant, visuelProf.nomFichierVisuel($("#visuel-prof-titre-champ").value, "svg"));
  });
  $("#visuel-prof-png").addEventListener("click", async () => {
    if (!svgVisuelCourant) return;
    try { await visuelProf.telechargerPng(svgVisuelCourant, visuelProf.nomFichierVisuel($("#visuel-prof-titre-champ").value, "png")); }
    catch { $("#visuel-prof-erreur").textContent = t("profVisuelErreur_export"); }
  });
}

/* Côté élève : travail donné par les professeurs */

async function chargerMesActivites() {
  const avecProfs = !!jetonFamille() && profEtat.mesProfs.length > 0;
  // Activités données par le parent (ADR 0029 §8) : même bloc, même quiz, autre route d'envoi des résultats.
  const avecFamille = !!jetonFamille() && !!familleEtat.moi?.enfant;
  const liste = [];
  if (avecProfs) {
    try {
      const r = await apiProf("mes-activites", { reel: true });
      if (r.statut === 200 && Array.isArray(r.donnees?.activites)) liste.push(...r.donnees.activites.map((a) => ({ ...a, origine: "prof" })));
    } catch { /* bloc vide */ }
  }
  if (avecFamille) {
    try {
      const r = await apiFamilleLocale("mes-activites");
      if (r.statut === 200 && Array.isArray(r.donnees?.activites)) liste.push(...r.donnees.activites.map((a) => ({ ...a, origine: "famille", professeur: t("actTaFamille") })));
    } catch { /* bloc vide */ }
  }
  activitesEtat.mesActivites = liste;
  rendreActivitesEleve();
}

const cahierLocalProf = (id) => cahiersEnregistres().find((c) => c.prof === id) ?? null;

/** Objectif côté élève : même calcul que chez le professeur, à partir de la progression de l'appareil. */
function avancementObjectifLocal(a) {
  const bilan = bilanDeLAppareil();
  const terminees = activitesEtat.mesActivites.filter((x) => x.origine === a.origine && x.resultat?.termine).length;
  return professeur.avancementObjectif(a, { bilan, terminees }, progression.jourLocal());
}

function rendreActivitesEleve() {
  const liste = activitesEtat.mesActivites;
  const zone = $("#activites-eleve");
  if (!zone) return;
  zone.hidden = !liste.length;
  const origines = new Set(liste.map((a) => a.origine));
  $("#activites-eleve-titre").textContent = t(origines.size > 1 ? "actEleveTitreTous" : origines.has("famille") ? "actEleveTitreFamille" : "actEleveTitre");
  const jour = progression.jourLocal();
  $("#activites-eleve-liste").replaceChildren(...liste.map((a) => {
    const li = element("li", { classe: "ef-cahier activite-eleve" });
    const textes = element("span");
    const r = a.resultat;
    let statut;
    if (a.type === "objectif") {
      const o = avancementObjectifLocal(a);
      statut = t(o.atteint ? "actObjectifAtteint" : "actObjectifEnCours", { n: o.valeur, m: o.cible });
    } else if (r?.termine) {
      statut = [t("actTermine"), r.total ? t("cahierProgression", { n: a.type === "defi" ? Math.max(r.meilleur, r.reussis) : r.reussis, m: r.total }) : null,
        r.revuLe ? t(a.origine === "famille" ? "actReluParFamille" : "actReluParProf", { date: dateCourte(r.revuLe) }) : null].filter(Boolean).join(" · ");
    } else statut = t(r ? "actEnCours" : a.echeance && a.echeance < jour ? "actEnRetard" : "actAFaire");
    const quoi = [t(`actType_${a.type}`), a.type === "objectif" ? t(`actObjectif_${a.parametres.objectif.mesure}`, { n: a.parametres.objectif.valeur }) : null,
      a.parametres?.nbQuestions ? t("actQuestions", { n: a.parametres.nbQuestions }) : null, a.professeur,
      a.echeance ? t("actPourLe", { date: dateCourte(a.echeance) }) : null].filter(Boolean).join(" · ");
    textes.append(element("strong", { texte: titreActivite(a) }), element("span", { classe: "doux petit bloc", texte: `${quoi} — ${statut}` }));
    li.append(textes);
    if (a.type !== "objectif" && !(a.type === "evaluation" && r?.termine)) {
      const cle = a.type === "cahier" ? "cahierOuvrir" : a.type === "defi" && r?.termine ? "actRejouer" : r ? "actContinuer" : "actCommencer";
      li.append(element("button", { classe: "bouton petit-bouton", cle, attributs: { type: "button", "data-mon-activite": a.id } }));
    }
    return li;
  }));
}

async function ouvrirMonActivite(id) {
  const a = activitesEtat.mesActivites.find((x) => x.id === id);
  if (!a) return;
  if (a.type === "cahier") {
    let local = cahierLocalProf(a.id);
    if (!local) {
      const p = a.parametres ?? {};
      const sections = a.contenu?.sections?.length
        ? a.contenu.sections.map((s) => ({ notion: s.notion, titre: s.titre, blocs: s.blocs, notes: "" }))
        : sectionsCatalogue(p.notions ?? []);
      const cahiers = cahiersEnregistres();
      local = cahierValide({
        id: window.crypto?.randomUUID?.() ?? `${Date.now()}-${cahiers.length}`, prof: a.id, type: p.cahier?.type ?? "exercices",
        creeLe: new Date().toISOString(), titre: (a.contenu?.titre || titreActivite(a)).slice(0, 60), source: a.contenu ? "ia" : "catalogue",
        longueur: p.cahier?.longueur, univers: p.cahier?.univers, objectif: p.cahier?.objectif,
        introduction: a.contenu?.introduction || t(`cahierIntro_${p.cahier?.type ?? "exercices"}`), conclusion: a.contenu?.conclusion ?? "", notes: "", sections
      });
      if (!local) return;
      enregistrerCahiers([local, ...cahiers]);
      rendreCahiers();
    }
    ouvrirLectureCahier(local.id, t("actCahierDuProf", { prof: a.professeur }));
    planifierResultatsProf();
    return;
  }
  // Défi ou évaluation : QCM publiés du catalogue, tirés avec l'identifiant de l'activité.
  const banque = await banqueQuestions(a.parametres?.notions ?? []);
  const questions = professeur.construireQuiz(a.id, banque, a.parametres?.nbQuestions ?? professeur.QUESTIONS_DEFI);
  activitesEtat.quiz = { activite: a, questions, corrige: false };
  activitesEtat.debut = Date.now();
  $("#quiz-titre").textContent = titreActivite(a);
  $("#quiz-aide").textContent = t(a.type === "evaluation" ? "quizAideEvaluation" : "quizAideDefi", { n: questions.length, prof: a.professeur });
  $("#quiz-questions").replaceChildren(...questions.map((q, i) => {
    const bloc = element("fieldset", { classe: "vacances-question", attributs: { "data-quiz": String(i) } });
    bloc.append(element("legend", { texte: `${i + 1}. ${notionParId(q.notion)?.titre ?? q.notion} · ${q.question}` }));
    q.choix.forEach((choix, j) => {
      const label = element("label");
      label.append(element("input", { attributs: { type: "radio", name: `quiz-${i}`, value: String(j) } }), element("span", { texte: choix }));
      bloc.append(label);
    });
    return bloc;
  }));
  if (!questions.length) $("#quiz-questions").append(element("p", { classe: "doux", cle: "quizSansQuestion" }));
  $("#quiz-retour").textContent = "";
  $("#quiz-valider").hidden = !questions.length;
  $("#quiz-valider").disabled = false;
  $("#dialogue-quiz").showModal();
}

async function validerQuiz(ev) {
  ev.preventDefault();
  const q = activitesEtat.quiz;
  if (!q || q.corrige) { $("#dialogue-quiz").close(); return; }
  const reponses = q.questions.map((_, i) => $(`input[name="quiz-${i}"]:checked`));
  const manquantes = reponses.filter((r) => !r).length;
  if (manquantes && q.activite.type === "evaluation" && q.confirmer !== true) {
    q.confirmer = true;
    $("#quiz-retour").textContent = t("quizManquantes", { n: manquantes });
    return;
  }
  const reussis = q.questions.filter((x, i) => Number(reponses[i]?.value) === x.bonne).length;
  // Correction affichée sur place ; rien de ce qui a été coché ne quitte l'appareil.
  q.questions.forEach((x, i) => {
    const bloc = document.querySelector(`[data-quiz="${i}"]`);
    bloc.dataset.correct = String(Number(reponses[i]?.value) === x.bonne);
    bloc.querySelectorAll("input").forEach((inp) => { inp.disabled = true; if (Number(inp.value) === x.bonne) inp.parentElement.classList.add("bonne-reponse"); });
  });
  q.corrige = true;
  $("#quiz-valider").textContent = t("fermer");
  $("#quiz-retour").textContent = t("quizResultat", { n: reussis, m: q.questions.length });
  const dureeS = Math.min(86400, Math.round((Date.now() - activitesEtat.debut) / 1000));
  try {
    const corps = { resultats: [{ activite: q.activite.id, reussis, total: q.questions.length, dureeS, termine: true }] };
    const r = q.activite.origine === "famille" ? await apiFamilleLocale("resultats", { methode: "PUT", corps })
      : await apiProf("resultats", { methode: "PUT", reel: true, corps });
    if (r.statut !== 200 || r.donnees?.refuses?.length) $("#quiz-retour").textContent += ` ${t("quizNonEnvoye")}`;
  } catch {
    $("#quiz-retour").textContent += ` ${t("quizNonEnvoye")}`;
  }
  await chargerMesActivites();
}

/** Avancement des cahiers donnés par un professeur : envoyé avec le bilan (au plus une fois par minute). */
async function envoyerResultatsCahiersProf() {
  const resultats = cahiersEnregistres().filter((c) => c.prof && activitesEtat.mesActivites.some((a) => a.id === c.prof && a.origine === "prof"))
    .map((c) => ({ activite: c.prof, ...bilanExercices(c), dureeS: 0, termine: false }))
    .filter((r) => r.total > 0);
  if (!resultats.length) return;
  try { await apiProf("resultats", { methode: "PUT", reel: true, corps: { resultats } }); } catch { /* nouvel essai au prochain envoi */ }
}

function planifierResultatsProf() {
  clearTimeout(activitesEtat.minuteur);
  activitesEtat.minuteur = setTimeout(() => void envoyerResultatsCahiersProf(), 5000);
}

function brancherActivitesEleve() {
  $("#activites-eleve-liste").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-mon-activite]");
    if (b) void ouvrirMonActivite(b.dataset.monActivite);
  });
  $("#formulaire-quiz").addEventListener("submit", validerQuiz);
  $("#quiz-fermer").addEventListener("click", () => $("#dialogue-quiz").close());
  $("#dialogue-quiz").addEventListener("close", () => {
    activitesEtat.quiz = null;
    $("#quiz-valider").textContent = t("quizValider");
  });
}

/* ---------- Activités et tableau de bord du parent (ADR 0029 §8) ---------- */
// Même dialogue et même moteur que le professeur : défis (5 questions), évaluations (5 à 40), objectifs et cahiers,
// pour un enfant ou toute la famille. Les cahiers passent par /api/famille/cahiers (calibrage de l'enfant).

/** Enfants vus par le moteur commun : la famille joue le rôle d'une classe. */
const enfantsCommeEleves = (tableau) => (tableau?.enfants ?? []).map((e) => ({ id: e.id, pseudo: e.prenom, classeId: "famille", bilan: e.bilan }));

function ouvrirDialogueActiviteFamille({ enfantId = null } = {}) {
  const tableau = familleEtat.tableau;
  if (!tableau?.enfants.length) { notifier(t("actAucuneCible"), "⚠️"); return; }
  activitesEtat.mode = "famille";
  activitesEtat.niveau = null;
  $("#formulaire-activite").reset();
  $("#activite-cible").replaceChildren(option("famille", t("actCibleFamille")),
    ...tableau.enfants.map((e) => option(`enfant:${e.id}`, t("actCibleEnfant", { prenom: e.prenom }))));
  $("#activite-cible").value = enfantId ? `enfant:${enfantId}` : "famille";
  const matieres = professeur.MATIERES_PROF.filter((m) => notionsDuProfil().some((n) => n.matiere === m));
  $("#activite-matiere").replaceChildren(...matieres.map((m) => option(m, libelleMatiere(m))));
  const quota = tableau.cahiersIa;
  $("#activite-cahier-ia").disabled = !quota?.ia || !quota.restantes;
  $("#activite-cahier-ia-aide").textContent = quota?.ia ? t("actCahierIaAide", { n: quota.restantes, m: quota.limite }) : t("actCahierIaIndisponible");
  $("#activite-erreur").textContent = "";
  basculerTypeActivite();
  $("#dialogue-activite").showModal();
}

async function validerActiviteFamille() {
  if (familleEtat.occupe) return;
  const type = new FormData($("#formulaire-activite")).get("activite-type");
  const cibleBrute = $("#activite-cible").value;
  const cible = cibleBrute === "famille" ? { famille: true } : { enfantId: cibleBrute.slice(7) };
  const notions = [...document.querySelectorAll("#activite-notions input:checked")].map((c) => c.value);
  const mesure = $("#activite-mesure").value;
  const erreurDialogue = (m) => { $("#activite-erreur").textContent = m; };
  const corps = {
    type, cible, notions: type === "objectif" && mesure !== "notions" ? [] : notions,
    libelle: $("#activite-libelle").value.trim() || null, echeance: $("#activite-echeance").value || null, langue: etat.langue,
    ...(type === "evaluation" ? { nbQuestions: Number($("#activite-nb").value) } : {}),
    ...(type === "cahier" ? { cahier: { type: $("#activite-cahier-type").value, longueur: $("#activite-cahier-longueur").value, univers: $("#activite-cahier-univers").value, objectif: $("#activite-cahier-objectif").value, ia: $("#activite-cahier-ia").checked } } : {}),
    ...(type === "objectif" ? { objectif: { mesure, valeur: Number($("#activite-valeur").value) } } : {})
  };
  // Mêmes règles que le Worker : la famille est une « classe », l'enfant un « élève ».
  const v = professeur.validerActivite({ ...corps, cible: cible.famille ? { classeId: "famille" } : { eleveId: cible.enfantId } },
    { profil: { matieres: professeur.MATIERES_PROF }, matiereDe: (n) => notionParId(n)?.matiere ?? null, aujourdhui: progression.jourLocal() });
  if (!v.ok) { erreurDialogue(t(`actErreur_${v.code}`, { max: professeur.MAX_NOTIONS_ACTIVITE, min: professeur.QUESTIONS_EVALUATION_MIN, maxq: professeur.QUESTIONS_EVALUATION_MAX })); return; }
  let disponibles = null;
  if (["defi", "evaluation"].includes(type)) {
    const banque = await banqueQuestions(notions);
    disponibles = Object.values(banque).reduce((n, l) => n + l.length, 0);
    if (!disponibles) { erreurDialogue(t("actErreur_sans-questions")); return; }
  }
  familleEtat.occupe = true;
  const bouton = $("#activite-valider");
  const libelleBouton = bouton.textContent;
  bouton.disabled = true;
  bouton.setAttribute("aria-busy", "true");
  if (type === "cahier") bouton.textContent = t("actCahierEnPreparation");
  erreurDialogue(t(type === "cahier" && corps.cahier.ia ? "cahierPreparation" : "synchroEnCours"));
  try {
    const resultat = type === "cahier"
      ? await envoyerCahierFamille({
        ...(cible.famille ? { famille: true } : { enfantId: cible.enfantId }), type: corps.cahier.type, notions: v.activite.notions,
        longueur: corps.cahier.longueur, univers: corps.cahier.univers, objectif: corps.cahier.objectif, langue: etat.langue, utiliserLlm: corps.cahier.ia
      })
      : { r: await apiFamilleLocale("activites", { methode: "POST", corps }), repli: false };
    const { r, repli } = resultat;
    if (r.statut !== 201) { erreurDialogue(messageFamille(r)); return; }
    $("#dialogue-activite").close();
    const demande = corps.nbQuestions ?? (type === "defi" ? professeur.QUESTIONS_DEFI : 0);
    const message = repli ? t("actCahierRepli") : disponibles !== null && disponibles < demande ? t("actDonneeMoinsQuestions", { n: disponibles }) : t("actDonnee");
    notifier(message, "👪");
    familleEtat.occupe = false;
    await chargerTableauFamille();
  } catch (erreur) {
    erreurDialogue(t(type === "cahier" ? "efErreurCahier" : "efErreur_generique"));
    console.error("activité famille indisponible", erreur);
  } finally {
    familleEtat.occupe = false;
    bouton.disabled = false;
    bouton.removeAttribute("aria-busy");
    bouton.textContent = libelleBouton;
  }
}

/**
 * Tableau de bord du parent : engagement et performance de la famille (moteur du professeur), comparatif par enfant,
 * puis le détail de chaque activité donnée.
 */
function rendreTableauFamille(tableau) {
  const eleves = enfantsCommeEleves(tableau);
  const jour = progression.jourLocal();
  const activites = (tableau.activites ?? []).filter((a) => professeur.elevesCibles(a, eleves).length);
  const ids = new Set(eleves.map((e) => e.id));
  const resultats = (tableau.resultats ?? []).filter((r) => ids.has(r.eleve));
  const tb = professeur.tableauDeBord({ eleves, classes: [], activites, resultats }, jour);
  const g = tb.global;
  $("#ef-engagement").replaceChildren(
    chiffre(t("efActifs"), `${g.actifs} / ${g.eleves}`), chiffre(t("efTempsMoyen"), formatMinutes(g.minutesMoyennes)),
    chiffre(t("suiviCompletion"), pct(g.completion)), chiffre(t("suiviRetards"), g.retard)
  );
  $("#ef-performance").replaceChildren(
    chiffre(t("suiviScoreEvaluations"), pct(g.scoreEvaluations)), chiffre(t("suiviScoreDefis"), pct(g.scoreDefis)),
    chiffre(t("suiviMaitrise"), pct(g.maitrise)), chiffre(t("profChiffreARevoir"), g.aRevoir)
  );
  const aRevoir = libellesARevoir(eleves);
  $("#ef-a-revoir").textContent = aRevoir.length ? t("profARevoirGroupe", { liste: aRevoir.join(", ") }) : "";
  // Comparatif : une ligne par enfant, mêmes indicateurs, calculés sur ses seules activités.
  const ligne = (cellules, entete = false) => {
    const tr = element("tr");
    cellules.forEach((c, i) => tr.append(element(entete || i === 0 ? "th" : "td", { texte: String(c), attributs: entete ? { scope: "col" } : i === 0 ? { scope: "row" } : {} })));
    return tr;
  };
  const thead = element("thead");
  thead.append(ligne([t("efMembre"), t("efJoursActifs"), t("efTempsSemaine"), t("efXpSemaine"), t("efSerie"), t("suiviCompletion"), t("suiviScoreEvaluations"), t("suiviScoreDefis"), t("suiviMaitrise"), t("efObjectifs")], true));
  const tbody = element("tbody");
  for (const e of eleves) {
    const un = professeur.tableauDeBord({ eleves: [e], classes: [], activites, resultats: resultats.filter((r) => r.eleve === e.id) }, jour).global;
    const sem = familleModule.semaineBilan(e.bilan, jour);
    const objectifs = activites.filter((a) => a.type === "objectif" && a.statut !== "archivee" && professeur.elevesCibles(a, [e]).length);
    const terminees = resultats.filter((r) => r.eleve === e.id && r.termine).length;
    const atteints = objectifs.filter((a) => professeur.avancementObjectif(a, { bilan: e.bilan, terminees }, jour).atteint).length;
    tbody.append(ligne([e.pseudo, `${sem.joursActifs} / 7`, formatMinutes(sem.minutes), sem.xp, e.bilan?.serie ?? 0,
      pct(un.completion), pct(un.scoreEvaluations), pct(un.scoreDefis), pct(un.maitrise), objectifs.length ? `${atteints} / ${objectifs.length}` : "—"]));
  }
  $("#ef-comparatif").replaceChildren(element("caption", { classe: "visuellement-cache", cle: "efComparatif" }), thead, tbody);
  // Activités données, puis enfants à suivre ajoutés aux points d'attention.
  $("#ef-activites-vide").hidden = tb.activites.length > 0;
  $("#ef-activites").replaceChildren(...tb.activites.map((a) => carteActivite(a, { eleves, classes: [], jour, resultats, cleDetail: "efDetailParEnfant", relectures: !!tableau.relectures })));
  const prenom = (id) => eleves.find((e) => e.id === id)?.pseudo ?? "";
  for (const s of tb.aSuivre) {
    const raisons = s.raisons.filter((r) => ["retard", "score"].includes(r));
    if (raisons.length) $("#ef-alertes").append(element("li", { texte: `${prenom(s.eleve)} : ${raisons.map((r) => t(`suiviRaison_${r}`, { n: s.retard, score: s.score ?? "" })).join(" · ")}` }));
  }
}

/** Activités d'un enfant dans sa carte : statut de chacune (même présentation que chez le professeur). */
function activitesDeLEnfant(e, tableau) {
  const eleve = { id: e.id, pseudo: e.prenom, classeId: "famille", bilan: e.bilan };
  const siennes = (tableau.activites ?? []).filter((a) => a.statut !== "archivee" && professeur.elevesCibles(a, [eleve]).length);
  const bloc = element("div", { classe: "ef-cahiers" });
  bloc.append(element("h5", { cle: "actActivitesEleve" }));
  if (!siennes.length) bloc.append(element("p", { classe: "doux petit", cle: "actAucunePourEleve" }));
  const jour = progression.jourLocal();
  const resultats = tableau.resultats ?? [];
  const terminees = resultats.filter((r) => r.eleve === e.id && r.termine).length;
  for (const a of siennes) {
    const r = resultats.find((x) => x.activite === a.id && x.eleve === e.id);
    bloc.append(element("div", { classe: "ef-cahier", texte: `${titreActivite(a)} — ${statutEleveActivite(a, r, { bilan: e.bilan, terminees }, jour)}` }));
  }
  return bloc;
}

function brancherActivitesFamille() {
  $("#ef-selection-enfants").addEventListener("change", (ev) => {
    const caseEnfant = ev.target.closest('input[type="checkbox"]');
    if (!caseEnfant) return;
    if (caseEnfant.checked) familleEtat.enfantsMasques.delete(caseEnfant.value);
    else familleEtat.enfantsMasques.add(caseEnfant.value);
    const id = caseEnfant.value;
    rendreEspaceFamille();
    [...$("#ef-selection-enfants").querySelectorAll("input")].find((c) => c.value === id)?.focus();
  });
  $("#ef-donner-activite").addEventListener("click", () => ouvrirDialogueActiviteFamille());
  $("#ef-enfants").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-ef-activite]");
    if (b) ouvrirDialogueActiviteFamille({ enfantId: b.dataset.efActivite });
  });
  $("#ef-activites").addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b || familleEtat.occupe) return;
    if (b.dataset.activiteRelire) {
      void apiFamilleLocale(`activites/${b.dataset.activiteRelire}/relire`, { methode: "POST", corps: { enfant: b.dataset.eleveRelire } })
        .then((r) => { notifier(t(r.statut === 200 ? "actRelu" : "actReluImpossible"), r.statut === 200 ? "👪" : "⚠️"); return chargerTableauFamille(); })
        .catch(() => notifier(t("efErreur_generique"), "⚠️"));
      return;
    }
    const id = b.dataset.activiteArchiver ?? b.dataset.activiteSupprimer;
    if (!id) return;
    if (b.dataset.activiteSupprimer && b.dataset.confirmer !== "1") { b.dataset.confirmer = "1"; b.textContent = t("actSupprimerConfirmer"); return; }
    void apiFamilleLocale(`activites/${id}/${b.dataset.activiteArchiver ? "archiver" : "supprimer"}`, { methode: "POST", corps: {} })
      .then(() => { notifier(t(b.dataset.activiteArchiver ? "actArchivee" : "actSupprimee"), "👪"); return chargerTableauFamille(); })
      .catch(() => notifier(t("efErreur_generique"), "⚠️"));
  });
  // Le type « cahier » du dialogue reste visible en mode famille ; le mode professeur le rétablit à l'ouverture.
  $("#dialogue-activite").addEventListener("close", () => { activitesEtat.mode = "prof"; });
}

/* ---------- Contributions au contenu des notions (ADR 0023) ---------- */
// Rôles contributeur et prof, scénario sans IA. Rien n'est appelé côté Worker tant que `connexionActive` vaut false ;
// `?demo=contributions` simule les deux rôles dans l'onglet (web/demo-contributions.js), sans OAuth ni réseau.
const CLE_DEMO_CONTRIB_ACTIVE = "kermiclab:demo-contributions:active";
const contrib = {
  demo: false, etatDemo: null, chargee: false, erreur: false, miennes: [], relecture: [],
  index: null, contenus: new Map(), filtre: { statut: "proposee", notion: "", matiere: "" }, edition: null,
  bulle: { notion: null, cible: null, viser: null },
  suivi: { statut: "tous", notion: "" }
};
const demoContribActive = () => contrib.demo === true;
/**
 * Compte local connecté dont le rôle (attribué dans le back-office) permet de contribuer (ADR 0023 §6 ter) :
 * `contributeur`, `prof` ou `admin`, donné par `GET /api/professeur/moi`. Null sinon (démonstration comprise).
 */
const roleContribLocal = () => {
  if (demoContribActive() || !jetonFamille()) return null;
  const role = profEtat.moi?.contribution;
  return contributions.peutContribuer(role) && typeof profEtat.moi?.id === "string" ? role : null;
};
const contributionsActives = () => demoContribActive() || etat.config?.connexionActive === true || roleContribLocal() !== null || relecteurConnecte() !== null;

function sauverDemoContrib(suivant) {
  contrib.etatDemo = suivant;
  ecrireCle(sessionPreferences(), demoContrib.CLE_DEMO, JSON.stringify(suivant));
}

function initialiserDemoContrib() {
  const demandee = new URLSearchParams(location.search).get("demo") === demoContrib.PARAMETRE_DEMO;
  if (demandee) ecrireCle(sessionPreferences(), CLE_DEMO_CONTRIB_ACTIVE, "1");
  contrib.demo = demandee || lireCle(sessionPreferences(), CLE_DEMO_CONTRIB_ACTIVE) === "1";
  if (!contrib.demo) return;
  contrib.etatDemo = demoContrib.lireEtat(lireCle(sessionPreferences(), demoContrib.CLE_DEMO));
  const texte = $("#bandeau-demo-texte");
  texte.dataset.i18n = "demoBandeauContrib";
  texte.textContent = t("demoBandeauContrib");
  $("#bandeau-demo").hidden = false;
}

function demarrerDemoContrib() {
  ecrireCle(sessionPreferences(), CLE_DEMO_CONTRIB_ACTIVE, "1");
  const url = new URL(location.href);
  url.searchParams.set("demo", demoContrib.PARAMETRE_DEMO);
  url.hash = "contributions";
  location.assign(url.href);
}

/** Erreur de l'API : code et détails par champ (mêmes codes que web/contributions.js). */
class ErreurContrib extends Error {
  constructor(code, details = {}) { super(code); this.code = code; this.details = details; }
}
async function reponseContrib(r) {
  if (r.ok) return r.status === 204 ? null : r.json();
  const j = await r.json().catch(() => ({}));
  throw new ErreurContrib(j.erreur ?? `http-${r.status}`, j.details ?? {});
}

/** Requête vers `/api/contributions` : jeton du compte local (en-tête), sinon cookie de la session OAuth. */
function initContrib({ method = "GET", body } = {}) {
  const headers = body === undefined ? {} : { "content-type": "application/json" };
  if (roleContribLocal()) return { method, body, headers: { ...headers, authorization: `Bearer ${jetonFamille()}` } };
  return { method, body, headers, credentials: "include" };
}

/** Accès aux contributions : le Worker, ou le double de démonstration (mêmes formes de réponse). */
const apiContrib = {
  compte() {
    if (demoContribActive()) return demoContrib.moi(contrib.etatDemo).compte ?? null;
    const local = roleContribLocal();
    if (local) return { id: profEtat.moi.id, role: local, local: true };
    return etat.compte;
  },
  async lister(vue) {
    if (demoContribActive()) return demoContrib.lister(contrib.etatDemo, vue);
    return reponseContrib(await fetch(urlApi(`/api/contributions?vue=${vue}`), initContrib()));
  },
  async creer(donnees) {
    if (demoContribActive()) {
      const r = demoContrib.creer(contrib.etatDemo, donnees);
      if (r.erreurs) throw new ErreurContrib(r.erreurs.quota ? "quota-atteint" : "contribution-invalide", r.erreurs);
      sauverDemoContrib(r.etat);
      return r.id;
    }
    return (await reponseContrib(await fetch(urlApi("/api/contributions"), initContrib({ method: "POST", body: JSON.stringify(donnees) })))).id;
  },
  async agir(id, corps) {
    if (demoContribActive()) {
      const r = demoContrib.agir(contrib.etatDemo, id, corps);
      if (r.code) throw new ErreurContrib(r.code);
      if (r.erreurs) throw new ErreurContrib("contribution-invalide", r.erreurs);
      sauverDemoContrib(r.etat);
      return r.contribution;
    }
    return reponseContrib(await fetch(urlApi(`/api/contributions/${encodeURIComponent(id)}`), initContrib({ method: "PATCH", body: JSON.stringify(corps) })));
  }
};

/** Index et contenus des notions (dist/contenus/, générés par le build) : fichiers statiques, même origine. */
async function indexContenus() {
  if (!contrib.index) {
    try { contrib.index = (await chargerJson("contenus/index.json")).notions ?? []; } catch { contrib.index = []; }
  }
  return contrib.index;
}
async function contenuNotion(id) {
  if (!contrib.contenus.has(id)) {
    try { contrib.contenus.set(id, await chargerJson(`contenus/${encodeURIComponent(id)}.json`)); } catch { return null; }
  }
  return contrib.contenus.get(id);
}
const titreNotion = (id) => contrib.index?.find((n) => n.id === id)?.titre ?? id;
const matiereNotion = (id) => contrib.index?.find((n) => n.id === id)?.matiere ?? "autres";
const nomMatiere = (m) => (etat.textes[`matiere_${m}`] ? t(`matiere_${m}`) : t("matiere_autres"));
const libelleChamp = (chemin) => contributions.libelleChemin(chemin, (cle) => t(cle));

async function ouvrirContributions() {
  if (!contributionsActives() && !relecteurConnecte()) return;
  await chargerContributions();
  await chargerMesRelectures();
}

async function chargerContributions() {
  const compte = apiContrib.compte();
  contrib.chargee = false;
  rafraichirContributions();
  try {
    await indexContenus();
    if (compte && contributions.peutContribuer(compte.role)) {
      contrib.miennes = contributions.normaliserContributions(await apiContrib.lister("miennes"));
      contrib.relecture = contributions.peutRelire(compte.role)
        ? contributions.normaliserContributions(await apiContrib.lister("relecture")) : [];
      await Promise.all([...new Set(contrib.relecture.filter((c) => contributions.STATUTS_OUVERTS.includes(c.statut)).map((c) => c.notion_id))].map(contenuNotion));
    } else {
      contrib.miennes = [];
      contrib.relecture = [];
    }
    contrib.erreur = false;
  } catch {
    contrib.erreur = true;
  }
  contrib.chargee = true;
  rafraichirContributions();
}

function rafraichirContributions() {
  synchroniserTestRoles();
  const actif = contributionsActives();
  const compte = actif ? apiContrib.compte() : null;
  const role = compte?.role;
  const relecteur = relecteurConnecte();
  const peut = demoContribActive() || contributions.peutContribuer(role) || !!relecteur;
  $("#entree-contributions").hidden = !actif || !peut;
  // Menu « Contributions » : contributeur, prof, admin, ou relecteur humain.
  for (const id of ["#nav-contributions", "#nav-mobile-contributions"]) $(id).hidden = !actif || !(contributions.peutContribuer(role) || relecteur);
  rafraichirProfNav(); // Expérience Professeur (ADR 0030) : le rôle simulé ou réel change aussi ces menus.
  rendreSuiviRelectures();
  if (!actif) return;
  const autorise = contributions.peutContribuer(role);
  $("#contrib-etat").textContent = !contrib.chargee ? t("familleChargement") : contrib.erreur ? t("familleErreur") : "";
  $("#contrib-invite").hidden = autorise;
  $("#contrib-role-requis").hidden = !compte || autorise;
  $("#contrib-demo-roles").hidden = !demoContribActive();
  $("#essayer-demo-contrib").hidden = demoContribActive();
  $("#contrib-espace").hidden = !autorise;
  // Compte local : la connexion se gère dans « Mon compte », pas depuis cet écran.
  $("#contrib-deconnexion").hidden = compte?.local === true;
  if (!autorise) return;
  $("#contrib-role-nom").textContent = t(`contribRole_${role}`) + (compte.demo ? ` · ${t("demoPastille")}` : "");
  $("#contrib-role-aide").textContent = ` — ${t(contributions.peutRelire(role) ? "contribRoleAideProf" : "contribRoleAideContributeur")}`;
  $("#contrib-tableau").hidden = !contributions.peutRelire(role);
  if (contributions.peutRelire(role)) rendreTableau(compte);
  rendreSuivi(compte);
  remplirOptionsFormulaire();
}

/** Suivi de ses contributions : synthèse, action attendue, compteurs et filtres, frise de chaque proposition. */
function rendreSuivi(compte) {
  const s = contributions.suiviAuteur(contrib.miennes);
  const tuiles = [
    ["contribSuiviEnCours", t("contribSuiviSurMax", { n: s.ouvertes, max: contributions.MAX_OUVERTES_PAR_AUTEUR })],
    ["contribSuiviACorriger", String(s.aCorriger)],
    ["contribSuiviAcceptees", String(s.acceptees)],
    ["contribSuiviIntegrees", String(s.resume.integree)],
    ["contribSuiviTaux", s.taux === null ? "—" : `${s.taux} %`]
  ];
  $("#contrib-suivi-synthese").replaceChildren(...tuiles.map(([cle, valeur]) => {
    const bloc = element("div", { classe: "contrib-suivi-tuile" });
    bloc.append(element("dt", { cle }), element("dd", { texte: valeur }));
    return bloc;
  }));
  $("#contrib-suivi-alerte").hidden = s.aCorriger === 0;
  $("#contrib-suivi-alerte-texte").textContent = t("contribSuiviAlerte", { n: s.aCorriger });

  const statuts = ["tous", "proposee", "a_reviser", "validee", "integree", "refusee", "retiree"];
  const nombre = (st) => (st === "tous" ? s.resume.total : s.resume[st]);
  $("#contrib-suivi-compteurs").replaceChildren(...statuts.filter((st) => st === "tous" || nombre(st) > 0).map((st) => {
    const li = element("li");
    const b = element("button", { classe: `contrib-compteur statut-${st}`, attributs: { type: "button", "aria-pressed": String(contrib.suivi.statut === st), "data-statut": st } });
    b.append(element("strong", { texte: String(nombre(st)) }), element("span", { cle: st === "tous" ? "contribFiltreTous" : `contribStatut_${st}` }));
    b.addEventListener("click", () => { contrib.suivi.statut = st; rafraichirContributions(); });
    li.append(b);
    return li;
  }));
  if (contrib.suivi.statut !== "tous" && !nombre(contrib.suivi.statut)) contrib.suivi.statut = "tous";
  $("#contrib-suivi-outils").hidden = contrib.miennes.length === 0;
  const notions = [...new Set(contrib.miennes.map((c) => c.notion_id))].sort((a, b) => titreNotion(a).localeCompare(titreNotion(b)));
  const toutes = element("option", { cle: "contribFiltreToutes" });
  toutes.value = "";
  $("#contrib-suivi-notion").replaceChildren(toutes, ...notions.map((id) => { const o = element("option", { texte: titreNotion(id) }); o.value = id; return o; }));
  if (!notions.includes(contrib.suivi.notion)) contrib.suivi.notion = "";
  $("#contrib-suivi-notion").value = contrib.suivi.notion;

  const visibles = contributions.trierSuivi(contributions.filtrer(contrib.miennes, contrib.suivi));
  rendreListe($("#contrib-miennes"), visibles, { compte, mode: "miennes" });
  $("#contrib-miennes-vide").hidden = contrib.miennes.length > 0;
  $("#contrib-miennes-filtre-vide").hidden = contrib.miennes.length === 0 || visibles.length > 0;
}

/** Frise de suivi : envoyée → relue → validée → intégrée, avec les dates connues. */
function friseSuivi(c) {
  const frise = element("ol", { classe: "contrib-frise", attributs: { "aria-label": t("contribSuiviFrise") } });
  frise.append(...contributions.etapesSuivi(c).map((e) => {
    const cle = e.statut ? `contribEtape_${e.etape}_${e.statut}` : `contribEtape_${e.etape}`;
    const li = element("li", { classe: `etape-${e.etat}`, attributs: { "data-etape": e.etape, "data-etat": e.etat } });
    li.append(element("span", { classe: "contrib-frise-point", attributs: { "aria-hidden": "true" } }), element("span", { cle: etat.textes[cle] ? cle : `contribEtape_${e.etape}` }));
    if (e.date) li.append(element("span", { classe: "doux petit", texte: new Date(e.date).toLocaleDateString(etat.langue) }));
    li.append(element("span", { classe: "visuellement-cache", cle: `contribEtat_${e.etat}` }));
    if (e.etat === "courant" || e.etat === "action") li.setAttribute("aria-current", "step");
    return li;
  }));
  return frise;
}

function rendreTableau(compte) {
  const resume = contributions.resumer(contrib.relecture);
  const statuts = ["proposee", "a_reviser", "validee", "integree", "refusee"];
  $("#contrib-compteurs").replaceChildren(...statuts.map((s) => {
    const li = element("li");
    const b = element("button", { classe: `contrib-compteur statut-${s}`, attributs: { type: "button", "aria-pressed": String(contrib.filtre.statut === s) } });
    b.append(element("strong", { texte: String(resume[s]) }), element("span", { cle: `contribStatut_${s}` }));
    b.addEventListener("click", () => { contrib.filtre.statut = s; $("#contrib-filtre-statut").value = s; rafraichirContributions(); });
    li.append(b);
    return li;
  }));
  const selStatut = $("#contrib-filtre-statut");
  selStatut.replaceChildren(...["proposee", ...statuts.slice(1), "tous"].map((s) => {
    const o = element("option", { cle: s === "tous" ? "contribFiltreTous" : `contribStatut_${s}` });
    o.value = s;
    return o;
  }));
  selStatut.value = contrib.filtre.statut;
  rendreParMatiere();
  const matieres = [...new Set(contrib.relecture.map((c) => matiereNotion(c.notion_id)))].sort();
  const selMatiere = $("#contrib-filtre-matiere");
  const toutesMatieres = element("option", { cle: "contribFiltreToutesMatieres" });
  toutesMatieres.value = "";
  selMatiere.replaceChildren(toutesMatieres, ...matieres.map((m) => { const o = element("option", { texte: nomMatiere(m) }); o.value = m; return o; }));
  if (!matieres.includes(contrib.filtre.matiere)) contrib.filtre.matiere = "";
  selMatiere.value = contrib.filtre.matiere;
  const notions = [...new Set(contrib.relecture
    .filter((c) => !contrib.filtre.matiere || matiereNotion(c.notion_id) === contrib.filtre.matiere).map((c) => c.notion_id))].sort();
  const selNotion = $("#contrib-filtre-notion");
  const toutes = element("option", { cle: "contribFiltreToutes" });
  toutes.value = "";
  selNotion.replaceChildren(toutes, ...notions.map((id) => { const o = element("option", { texte: titreNotion(id) }); o.value = id; return o; }));
  if (!notions.includes(contrib.filtre.notion)) contrib.filtre.notion = "";
  selNotion.value = contrib.filtre.notion;
  const visibles = contributions.filtrer(contrib.relecture, contrib.filtre, matiereNotion);
  rendreListe($("#contrib-relecture"), visibles, { compte, mode: "relecture" });
  $("#contrib-relecture-vide").hidden = visibles.length > 0;
}

/** Synthèse matière par matière, puis notion par notion : un clic filtre la liste de relecture. */
function rendreParMatiere() {
  const groupes = contributions.grouperParMatiere(contrib.relecture, matiereNotion);
  const filtrerSur = (matiere, notion = "") => {
    Object.assign(contrib.filtre, { matiere, notion, statut: "tous" });
    rafraichirContributions();
    $("#contrib-relecture").scrollIntoView({ block: "start", behavior: "instant" });
  };
  $("#contrib-matieres").replaceChildren(...groupes.map((g) => {
    const li = element("li", { classe: "contrib-matiere", attributs: { "data-matiere": g.matiere } });
    const entete = element("div", { classe: "contrib-matiere-entete" });
    const titre = element("button", { classe: "secondaire petit-bouton", texte: nomMatiere(g.matiere), attributs: { type: "button" } });
    titre.addEventListener("click", () => filtrerSur(g.matiere));
    entete.append(titre, element("span", { classe: "doux petit", texte: t("contribMatiereResume", {
      relire: g.resume.proposee, reviser: g.resume.a_reviser, validees: g.resume.validee + g.resume.integree, total: g.resume.total
    }) }));
    const notions = element("ul");
    notions.append(...g.notions.map((n) => {
      const item = element("li");
      const b = element("button", { classe: "secondaire petit-bouton", texte: t("contribNotionResume", { titre: titreNotion(n.id), relire: n.resume.proposee }), attributs: { type: "button" } });
      b.addEventListener("click", () => filtrerSur(g.matiere, n.id));
      item.append(b);
      return item;
    }));
    li.append(entete, notions);
    return li;
  }));
  $("#contrib-matieres-vide").hidden = groupes.length > 0;
}

/** Avant / après mot à mot : <del> pour le texte retiré, <ins> pour le texte ajouté. */
function blocDiff(c) {
  const bloc = element("p", { classe: "contrib-diff" });
  const morceaux = c.nature === "ajout"
    ? [{ type: "egal", texte: c.texte_actuel }, { type: "ajoute", texte: `\n${c.texte_propose}` }]
    : contributions.diffMots(c.texte_actuel, c.texte_propose);
  for (const m of morceaux) bloc.append(m.type === "egal" ? document.createTextNode(m.texte) : element(m.type === "retire" ? "del" : "ins", { texte: m.texte }));
  return bloc;
}

function rendreListe(liste, items, { compte, mode }) {
  liste.replaceChildren(...items.map((c) => {
    const li = element("li", { classe: "contrib-item", attributs: { "data-id": c.id } });
    const entete = element("div", { classe: "contrib-entete" });
    const titre = element("span", { classe: "contrib-cible" });
    titre.append(element("strong", { texte: titreNotion(c.notion_id) }), element("span", { classe: "doux petit", texte: ` · ${libelleChamp(c.chemin)}` }));
    entete.append(titre, element("span", { classe: `contrib-statut statut-${c.statut}`, cle: `contribStatut_${c.statut}` }));
    const meta = element("p", { classe: "doux petit contrib-meta" });
    const auteur = c.auteur_id === compte?.id ? t("contribAuteurMoi") : t("contribAuteur", { code: contributions.codeAuteur(c.auteur_id) });
    meta.textContent = [t(`contribType_${c.type}`), t(`contribNature_${c.nature}`), mode === "relecture" ? auteur : null,
      c.created_at ? new Date(c.created_at).toLocaleDateString(etat.langue) : null].filter(Boolean).join(" · ");
    li.append(entete, meta);
    if (mode === "miennes") li.append(friseSuivi(c));
    li.append(blocDiff(c));
    const motif = element("p", { classe: "petit" });
    motif.append(element("strong", { cle: "contribMotif" }), document.createTextNode(` ${c.motif}`));
    li.append(motif);
    if (c.commentaire) {
      const com = element("p", { classe: "petit contrib-commentaire" });
      com.append(element("strong", { cle: "contribCommentaireRelecteur" }), document.createTextNode(` ${c.commentaire}`));
      li.append(com);
    }
    if (c.issue_numero) li.append(element("p", { classe: "doux petit", texte: t("contribIssue", { n: c.issue_numero }) }));
    if (mode === "relecture" && contributions.STATUTS_OUVERTS.includes(c.statut) && contributions.estObsolete(c, contrib.contenus.get(c.notion_id))) {
      li.append(element("p", { classe: "note-locale petit", cle: "contribObsolete" }));
    }
    const actions = actionsContribution(c, compte, mode);
    // Retrouver le texte dans la notion, volet d'édition ouvert (seulement pour une notion du gabarit encore publiée).
    if (contrib.index?.some((n) => n.id === c.notion_id)) {
      const voir = element("button", { classe: "secondaire petit-bouton contrib-voir", cle: "contribVoirNotion", attributs: { type: "button" } });
      voir.addEventListener("click", () => ouvrirNotionEnEdition(c.notion_id, c.chemin));
      const rangee = actions.classList.contains("actions") ? actions : actions.querySelector(".actions");
      if (rangee) rangee.append(voir); else { actions.classList.add("actions"); actions.append(voir); }
    }
    li.append(actions);
    return li;
  }));
}

function actionsContribution(c, compte, mode) {
  const zone = element("div", { classe: "contrib-actions" });
  const contexte = { compteId: compte?.id, role: compte?.role };
  const possibles = contributions.actionsPossibles(c, contexte);
  if (mode === "miennes") {
    zone.classList.add("actions");
    if (contributions.transition(c, "modifier", contexte).ok) {
      const b = element("button", { classe: "bouton", cle: c.statut === "a_reviser" ? "contribCorriger" : "contribModifier", attributs: { type: "button" } });
      b.addEventListener("click", () => editerContribution(c));
      zone.append(b);
    }
    if (possibles.includes("retirer")) zone.append(boutonAction(c, "retirer", "secondaire"));
    return zone;
  }
  const decisions = possibles.filter((a) => a !== "retirer");
  if (!decisions.length) {
    if (c.auteur_id === compte?.id && c.statut === "proposee") zone.append(element("p", { classe: "doux petit", cle: "contribQuatreYeux" }));
    return zone;
  }
  let champ = null;
  if (decisions.some((a) => ["valider", "refuser", "reviser"].includes(a))) {
    const id = `contrib-com-${c.id}`;
    zone.append(element("label", { classe: "etiquette-champ", cle: "contribCommentaireLabel", attributs: { for: id } }));
    champ = element("textarea", { attributs: { id, rows: "2", maxlength: String(contributions.COMMENTAIRE_MAX) } });
    zone.append(champ, element("p", { classe: "erreur-champ", attributs: { "aria-live": "assertive" } }));
  }
  const boutons = element("div", { classe: "actions" });
  for (const a of decisions) boutons.append(boutonAction(c, a, a === "valider" || a === "integrer" ? "bouton" : a === "refuser" ? "danger" : "secondaire", champ));
  zone.append(boutons);
  return zone;
}

function boutonAction(c, action, classe, champ = null) {
  const b = element("button", { classe, cle: `contribAction_${action}`, attributs: { type: "button" } });
  b.addEventListener("click", async () => {
    const erreurChamp = champ?.nextElementSibling;
    const commentaire = champ?.value ?? "";
    const verif = contributions.validerCommentaire(commentaire, action);
    if (!verif.ok) {
      if (erreurChamp) erreurChamp.textContent = t(`contribErreurCommentaire_${verif.erreur}`);
      champ?.focus();
      return;
    }
    b.disabled = true;
    try {
      const maj = await apiContrib.agir(c.id, { action, commentaire: verif.commentaire });
      notifier(t(`contribFait_${action}`) + (maj?.issue === "indisponible" ? ` ${t("contribIssueIndisponible")}` : ""), "✅");
      await chargerContributions();
    } catch (e) {
      b.disabled = false;
      if (erreurChamp) erreurChamp.textContent = messageErreurContrib(e);
      else $("#contrib-etat").textContent = messageErreurContrib(e);
    }
  });
  return b;
}

function messageErreurContrib(e) {
  const code = e?.code ?? "";
  const connus = ["quota-atteint", "relecture-quatre-yeux", "statut-incompatible", "role-requis", "donnees-personnelles", "non-connecte"];
  return t(connus.includes(code) ? `contribErreur_${code}` : "familleErreur", { n: contributions.MAX_OUVERTES_PAR_AUTEUR });
}

/* Formulaire : notion → champ → texte actuel ; ajout possible seulement pour un élément de liste. */
function remplirOptionsFormulaire() {
  const selNotion = $("#contrib-notion");
  if (contrib.index && selNotion.options.length !== contrib.index.length + 1) {
    const vide = element("option", { cle: "contribChoisirNotion" });
    vide.value = "";
    selNotion.replaceChildren(vide, ...contrib.index.map((n) => { const o = element("option", { texte: n.titre }); o.value = n.id; return o; }));
  }
  const selType = $("#contrib-type");
  const valeur = selType.value;
  selType.replaceChildren(...contributions.TYPES.map((ty) => { const o = element("option", { cle: `contribType_${ty}` }); o.value = ty; return o; }));
  selType.value = valeur || contributions.TYPES[0];
}

async function choisirNotion() {
  const id = $("#contrib-notion").value;
  const selChamp = $("#contrib-champ");
  selChamp.replaceChildren();
  selChamp.disabled = true;
  afficherTexteActuel();
  if (!id) return;
  const contenu = await contenuNotion(id);
  const champs = contributions.champsEditables(contenu);
  const vide = element("option", { cle: "contribChoisirChamp" });
  vide.value = "";
  const groupes = new Map();
  for (const c of champs) {
    if (!groupes.has(c.section)) groupes.set(c.section, element("optgroup", { attributs: { label: t(`champ_${c.section}`) } }));
    const extrait = c.valeur.length > 60 ? `${c.valeur.slice(0, 60)}…` : c.valeur;
    const o = element("option", { texte: `${libelleChamp(c.chemin)} — ${extrait}` });
    o.value = c.chemin;
    groupes.get(c.section).append(o);
  }
  selChamp.replaceChildren(vide, ...groupes.values());
  selChamp.disabled = champs.length === 0;
  $("#contrib-champ-erreur").textContent = champs.length ? "" : t("contribAucunChamp");
}

function afficherTexteActuel() {
  const contenu = contrib.contenus.get($("#contrib-notion").value);
  const chemin = $("#contrib-champ").value;
  const valeur = contenu && chemin ? contributions.valeurAChemin(contenu, chemin) : null;
  $("#contrib-actuel-bloc").hidden = typeof valeur !== "string";
  $("#contrib-actuel").textContent = valeur ?? "";
  const ajout = !!chemin && contributions.ajoutPossible(chemin);
  $("#contrib-nature-ajout").disabled = !ajout;
  if (!ajout) document.querySelector("input[name=contrib-nature][value=modification]").checked = true;
  if (typeof valeur === "string" && !$("#contrib-texte").value) $("#contrib-texte").value = valeur;
  rendreAvantApres();
}

/**
 * Aperçu Avant / Après (lot 6, ADR 0039) : le passage actuel et le texte proposé, côte à côte. Pour un ajout, le texte
 * proposé suit le passage visé. Masqué tant que la proposition ne change rien.
 */
function rendreAvantApres() {
  const avant = $("#contrib-actuel-bloc").hidden ? "" : $("#contrib-actuel").textContent;
  const texte = $("#contrib-texte").value.trim();
  const ajout = document.querySelector("input[name=contrib-nature][value=ajout]")?.checked;
  const apres = ajout ? [avant, texte].filter(Boolean).join("\n\n") : texte;
  $("#contrib-avant-apres").hidden = !texte || apres === avant;
  $("#contrib-apercu-avant").textContent = avant || t("contribAvantVide");
  $("#contrib-apercu-apres").textContent = apres;
}

function erreursContrib(erreurs = {}) {
  const champs = { notion: "contrib-notion", chemin: "contrib-champ", nature: "contrib-nature", type: "contrib-type", texte: "contrib-texte", motif: "contrib-motif", charte: "contrib-charte" };
  for (const [nom, id] of Object.entries(champs)) {
    $(`#${id}-erreur`).textContent = erreurs[nom] ? t(`contribErreur_${nom}_${erreurs[nom]}`) : "";
    $(`#${id}`)?.setAttribute("aria-invalid", String(!!erreurs[nom]));
  }
}

function editerContribution(c) {
  contrib.edition = c;
  const form = $("#formulaire-contribution");
  form.reset();
  $("#contrib-proposer").open = true;
  const selNotion = $("#contrib-notion");
  selNotion.value = c.notion_id;
  const selChamp = $("#contrib-champ");
  const o = element("option", { texte: libelleChamp(c.chemin) });
  o.value = c.chemin;
  selChamp.replaceChildren(o);
  selNotion.disabled = true;
  selChamp.disabled = true;
  $("#contrib-actuel-bloc").hidden = false;
  $("#contrib-actuel").textContent = c.texte_actuel;
  $("#contrib-nature-ajout").disabled = !contributions.ajoutPossible(c.chemin);
  document.querySelector(`input[name=contrib-nature][value=${c.nature}]`).checked = true;
  $("#contrib-type").value = c.type;
  $("#contrib-texte").value = c.texte_propose;
  $("#contrib-motif").value = c.motif;
  $("#contrib-edition").hidden = false;
  $("#contrib-edition").textContent = c.commentaire ? t("contribEditionAvecCommentaire", { commentaire: c.commentaire }) : t("contribEdition");
  $("#contrib-annuler-edition").hidden = false;
  $("#contrib-texte").focus();
}

function finirEdition() {
  contrib.edition = null;
  $("#formulaire-contribution").reset();
  $("#contrib-notion").disabled = false;
  $("#contrib-champ").replaceChildren();
  $("#contrib-champ").disabled = true;
  $("#contrib-actuel-bloc").hidden = true;
  $("#contrib-edition").hidden = true;
  $("#contrib-annuler-edition").hidden = true;
  erreursContrib();
  $("#contrib-erreur").textContent = "";
}

async function envoyerContribution(e) {
  e.preventDefault();
  const edition = contrib.edition;
  const notion = edition?.notion_id ?? $("#contrib-notion").value;
  const chemin = edition?.chemin ?? $("#contrib-champ").value;
  const contenu = contrib.contenus.get(notion);
  const donnees = {
    notion_id: notion, chemin,
    nature: document.querySelector("input[name=contrib-nature]:checked")?.value,
    type: $("#contrib-type").value,
    texte_actuel: edition?.texte_actuel ?? (contenu ? contributions.valeurAChemin(contenu, chemin) : ""),
    texte_propose: $("#contrib-texte").value,
    motif: $("#contrib-motif").value,
    charte_version: $("#contrib-charte").checked ? contributions.VERSION_CHARTE : null,
    notion_version: contrib.index?.find((n) => n.id === notion)?.version ?? ""
  };
  const v = contributions.validerContribution(donnees);
  const erreurs = v.ok ? {} : { ...v.erreurs };
  if (!notion) { erreurs.notion = "requise"; delete erreurs.chemin; }
  else if (!chemin) erreurs.chemin = "requis";
  erreursContrib(erreurs);
  $("#contrib-erreur").textContent = "";
  if (Object.keys(erreurs).length) return;
  try {
    if (edition) await apiContrib.agir(edition.id, { action: "modifier", ...donnees });
    else await apiContrib.creer(donnees);
    notifier(t(edition ? "contribFait_modifier" : "contribEnvoyee"), "📝");
    finirEdition();
    $("#contrib-proposer").open = false;
    await chargerContributions();
  } catch (err) {
    if (err?.details && Object.keys(err.details).length && err.code !== "donnees-personnelles") erreursContrib(err.details);
    $("#contrib-erreur").textContent = messageErreurContrib(err);
  }
}

async function connecterDemoContrib(role) {
  sauverDemoContrib(demoContrib.connecter(contrib.etatDemo, role));
  notifier(t(`contribDemoConnecte_${role}`), "🟢");
  finirEdition();
  await chargerContributions();
}

async function deconnecterContrib() {
  if (demoContribActive()) sauverDemoContrib(demoContrib.deconnecter(contrib.etatDemo));
  else {
    try { await apiFamille.deconnecter(); } catch { /* session déjà close */ }
    etat.compte = null;
    rafraichirFamille();
  }
  finirEdition();
  await chargerContributions();
}

/* ---------- Édition ciblée d'une notion dans la bulle (ADR 0023) ---------- */
// Rôle contributeur ou prof : la bulle affiche, à côté de la page, les textes de la notion regroupés par onglet.
// Chaque texte se modifie ou se complète sur place, avec l'aperçu avant / après, puis part en relecture.
// La page elle-même n'est jamais modifiée : elle reste isolée (iframe sans même origine) et déterministe.
const CLE_EDITION_OUVERTE = "kermiclab:edition-ouverte";
const roleEdition = () => {
  if (!contributionsActives()) return null;
  const role = apiContrib.compte()?.role;
  return contributions.peutContribuer(role) ? role : null;
};
/** Propositions connues pour afficher les compteurs : toutes pour un relecteur, les siennes sinon. */
const contributionsConnues = () => (contributions.peutRelire(roleEdition()) ? contrib.relecture : contrib.miennes);

async function preparerEdition(notionId) {
  const bouton = $("#bulle-editer");
  const viser = contrib.bulle.viser;
  contrib.bulle = { notion: null, cible: null, viser: null };
  bouton.hidden = true;
  $("#bulle-edition").hidden = true;
  $("#bulle-lab").classList.remove("en-edition");
  if (!roleEdition()) return;
  const index = await indexContenus();
  if (!index.some((n) => n.id === notionId) || $("#bulle-lab").dataset.notion !== notionId) return;
  contrib.bulle.notion = notionId;
  bouton.hidden = false;
  // Volet affiché à la demande : fermé par défaut pour laisser toute la place à la page ; le choix est retenu dans
  // l'onglet. Ouvert d'office quand on vient du suivi (« Voir dans la notion ») pour viser un texte précis.
  const ouverte = !!viser || lireCle(sessionPreferences(), CLE_EDITION_OUVERTE) === "1";
  basculerEdition(ouverte, { memoriser: false, focus: false });
  if (!contrib.chargee) await chargerContributions();
  await contenuNotion(notionId);
  rendreEdition();
  if (viser) viserChamp(viser);
}

function basculerEdition(ouverte, { memoriser = true, focus = true } = {}) {
  const bouton = $("#bulle-editer");
  bouton.setAttribute("aria-expanded", String(ouverte));
  $("#bulle-edition").hidden = !ouverte;
  $("#bulle-lab").classList.toggle("en-edition", ouverte);
  if (ouverte) {
    $("#bulle-relecture").hidden = true;
    $("#bulle-relecture-ouvrir").setAttribute("aria-expanded", "false");
  }
  if (memoriser) ecrireCle(sessionPreferences(), CLE_EDITION_OUVERTE, ouverte ? "1" : "0");
  if (!focus) return;
  if (ouverte) $("#edition-fermer").focus({ preventScroll: true });
  else bouton.focus({ preventScroll: true });
}

function fermerEdition() {
  contrib.bulle = { notion: null, cible: null, viser: null };
  $("#bulle-editer").hidden = true;
  $("#bulle-edition").hidden = true;
  $("#bulle-lab").classList.remove("en-edition");
  $("#edition-formulaire").hidden = true;
}

/* ---------- Relecture humaine (ADR 0039) ---------- */

const relectureEtat = { statut: null, miennes: [], filtre: "", chargee: false, erreur: false, formulaireNotion: null };

/** Compte dont le rôle de relecteur a été attribué à la main. La démonstration ne confirme rien. */
function relecteurConnecte() {
  if (demoContribActive() || demoActive()) return null;
  if (jetonFamille()) {
    return profEtat.moi?.relectureHumaine === true && typeof profEtat.moi.id === "string"
      ? { id: profEtat.moi.id, role: profEtat.moi.roleRelecture, local: true }
      : null;
  }
  // Le serveur dit si le compte OAuth peut relire (`/auth/me`), rôle personnalisé compris.
  if (etat.compte?.relectureHumaine === true && typeof etat.compte.id === "string") {
    return { id: etat.compte.id, role: etat.compte.roleRelecture };
  }
  return null;
}

function dateRelecture(valeur) {
  const m = String(valeur ?? "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return "";
  return etat.langue === "en" ? `${m[2]}/${m[3]}` : `${m[3]}/${m[2]}`;
}

function afficherBadgeRelecture(statut) {
  const badge = $("#bulle-relecture-badge");
  if (!badge) return;
  badge.hidden = false;
  if (!statut) {
    badge.dataset.statut = "indisponible";
    badge.textContent = t("relectureBadgeIndisponible");
    return;
  }
  badge.dataset.statut = statut.statut;
  badge.textContent = t(`relectureBadge_${statut.statut}`, { date: dateRelecture(statut.date), code: statut.code ?? "" });
}

function rendreCriteresRelecture(grille) {
  const hote = $("#relecture-criteres");
  const ids = relectures.GRILLES[grille] ?? relectures.GRILLES.v1;
  if (hote.dataset.grille === (relectures.GRILLES[grille] ? grille : "v1") && hote.childElementCount === ids.length) return;
  const retenue = grille in relectures.GRILLES ? grille : "v1";
  hote.dataset.grille = retenue;
  hote.replaceChildren(...relectures.GRILLES[retenue].map((id) => {
    const label = element("label");
    label.append(
      element("input", { attributs: { type: "checkbox", name: "relecture-critere", value: id } }),
      element("span", { cle: `relectureCritere_${id}` })
    );
    return label;
  }));
  $("#relecture-grille").textContent = t(`relectureGrille_${retenue}`);
}

function initRelecture(method, body) {
  const headers = body === undefined ? {} : { "content-type": "application/json" };
  if (relecteurConnecte()?.local) return { method, headers: { ...headers, authorization: `Bearer ${jetonFamille()}` }, body };
  return { method, headers, body, credentials: "include" };
}

function viderFormulaireRelecture() {
  $("#relecture-formulaire")?.reset();
  const erreur = $("#relecture-erreur");
  if (erreur) erreur.textContent = "";
}

async function preparerRelecture(notion) {
  const bouton = $("#bulle-relecture-ouvrir");
  const compte = relecteurConnecte();
  bouton.hidden = !compte;
  if (!compte) basculerRelecture(false, { focus: false });
  if (relectureEtat.formulaireNotion !== notion.id) {
    relectureEtat.formulaireNotion = notion.id;
    viderFormulaireRelecture();
  }
  try {
    const r = await fetch(`${etat.config.apiUrl}/api/relectures/statut?notion=${encodeURIComponent(notion.id)}`);
    if (!r.ok) throw new Error("statut");
    const statut = await r.json();
    if ($("#bulle-lab").dataset.notion !== notion.id) return;
    relectureEtat.statut = statut;
    afficherBadgeRelecture(statut);
    if (compte) rendreCriteresRelecture(statut.grille);
  } catch {
    if ($("#bulle-lab").dataset.notion !== notion.id) return;
    relectureEtat.statut = null;
    afficherBadgeRelecture(null);
    if (compte) rendreCriteresRelecture(notion.matiere === "jeux" ? "jeux-v1" : "v1");
  }
}

function rafraichirRelectureOuverte() {
  const id = $("#bulle-lab")?.dataset.notion;
  if (!id || !$("#bulle-lab").open) return;
  const notion = etat.notions.find((n) => n.id === id) ?? { id, titre: $("#bulle-titre").textContent, matiere: "" };
  void preparerRelecture(notion);
}

function basculerRelecture(ouverte, { focus = true } = {}) {
  const bouton = $("#bulle-relecture-ouvrir");
  $("#bulle-relecture").hidden = !ouverte;
  bouton.setAttribute("aria-expanded", String(ouverte));
  if (ouverte) basculerEdition(false, { memoriser: false, focus: false });
  if (!focus) return;
  if (ouverte) $("#relecture-fermer").focus({ preventScroll: true });
  else if (!bouton.hidden) bouton.focus({ preventScroll: true });
}

function fermerRelecture() {
  $("#bulle-relecture-ouvrir").hidden = true;
  $("#bulle-relecture-ouvrir").setAttribute("aria-expanded", "false");
  $("#bulle-relecture").hidden = true;
  $("#bulle-relecture-badge").hidden = true;
  relectureEtat.statut = null;
}

async function chargerMesRelectures() {
  if (!relecteurConnecte()) {
    relectureEtat.miennes = [];
    relectureEtat.chargee = true;
    relectureEtat.erreur = false;
    rendreSuiviRelectures();
    return;
  }
  try {
    const r = await fetch(urlApi("/api/relectures?vue=miennes"), initRelecture("GET"));
    if (!r.ok) throw new Error("liste");
    const liste = await r.json();
    relectureEtat.miennes = Array.isArray(liste) ? liste : [];
    relectureEtat.erreur = false;
  } catch {
    relectureEtat.erreur = true;
  }
  relectureEtat.chargee = true;
  rendreSuiviRelectures();
}

function rendreSuiviRelectures() {
  const section = $("#relecture-suivi");
  if (!section) return;
  const compte = relecteurConnecte();
  section.hidden = !compte;
  if (!compte) return;
  const lignes = relectures.ordreSuivi(relectureEtat.miennes);
  const synthese = relectures.syntheseRelectures(lignes);
  const tuiles = [
    ["relectureSuiviTotal", String(synthese.total)],
    ["relectureSuiviRelues", String(synthese.relues)],
    ["relectureSuiviARevoir", String(synthese.aRevoir)],
    ["relectureSuiviACorriger", String(synthese.aCorriger)]
  ];
  $("#relecture-synthese").replaceChildren(...tuiles.map(([cle, valeur]) => {
    const bloc = element("div", { classe: "contrib-suivi-tuile" });
    bloc.append(element("dt", { cle }), element("dd", { texte: valeur }));
    return bloc;
  }));
  const notions = [...new Set(lignes.map((l) => l.notion_id))];
  const select = $("#relecture-filtre-notion");
  const toutes = element("option", { cle: "contribFiltreToutes" });
  toutes.value = "";
  select.replaceChildren(toutes, ...notions.map((id) => {
    const option = element("option", { texte: titreNotion(id) });
    option.value = id;
    return option;
  }));
  if (!notions.includes(relectureEtat.filtre)) relectureEtat.filtre = "";
  select.value = relectureEtat.filtre;
  const visibles = lignes.filter((l) => !relectureEtat.filtre || l.notion_id === relectureEtat.filtre);
  $("#relecture-vide").hidden = lignes.length !== 0;
  $("#relecture-etat").textContent = relectureEtat.erreur ? t("relectureErreur") : (!relectureEtat.chargee ? t("familleChargement") : "");
  $("#relecture-liste").replaceChildren(...visibles.map((l) => {
    const li = element("li", { classe: "edition-suivi-item" });
    li.append(
      element("strong", { texte: titreNotion(l.notion_id) }),
      element("span", { classe: "edition-pastille", texte: t(`relectureStatut_${l.statut}`) })
    );
    const meta = element("p", { classe: "doux petit" });
    meta.textContent = `${t(`relectureDecisionCourte_${l.decision}`)} · ${dateRelecture(l.created_at)} · ${l.code ?? ""} · ${t(`relectureGrille_${l.grille}`)}`;
    li.append(meta);
    if (l.commentaire) li.append(element("p", { texte: l.commentaire }));
    const voir = element("button", { classe: "lien-bouton", attributs: { type: "button" } });
    voir.textContent = t("relectureVoirNotion");
    voir.addEventListener("click", () => {
      const n = etat.notions.find((x) => x.id === l.notion_id) ?? { id: l.notion_id, titre: titreNotion(l.notion_id) };
      ouvrirNotion(n);
    });
    li.append(voir);
    return li;
  }));
}

async function envoyerRelecture(e) {
  e.preventDefault();
  const notionId = $("#bulle-lab").dataset.notion;
  const grille = $("#relecture-criteres").dataset.grille;
  const ids = relectures.GRILLES[grille] ?? [];
  const criteres = Object.fromEntries(ids.map((id) => [id, !!document.querySelector(`#relecture-criteres input[value="${CSS.escape(id)}"]`)?.checked]));
  const decision = document.querySelector("input[name=relecture-decision]:checked")?.value;
  const commentaire = $("#relecture-commentaire").value;
  const v = relectures.validerSaisie({ criteres, decision, commentaire }, grille);
  const erreur = $("#relecture-erreur");
  if (!v.ok) {
    erreur.textContent = t("relectureErreur_relecture-invalide");
    return;
  }
  erreur.textContent = "";
  try {
    const r = await fetch(urlApi("/api/relectures"), initRelecture("POST", JSON.stringify({ notion_id: notionId, criteres, decision, commentaire })));
    const donnees = await r.json().catch(() => ({}));
    if (!r.ok) {
      const code = donnees.erreur;
      erreur.textContent = etat.textes[`relectureErreur_${code}`] ? t(`relectureErreur_${code}`) : t("relectureErreur");
      return;
    }
    if (donnees.statut) afficherBadgeRelecture(donnees.statut);
    viderFormulaireRelecture();
    notifier(t("relectureFaite"), "✅");
    await chargerMesRelectures();
  } catch {
    erreur.textContent = t("relectureErreur");
  }
}

function brancherRelecture() {
  $("#bulle-relecture-ouvrir").addEventListener("click", () => basculerRelecture($("#bulle-relecture").hidden));
  $("#relecture-fermer").addEventListener("click", () => basculerRelecture(false));
  $("#bulle-relecture").addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    basculerRelecture(false);
  });
  $("#relecture-formulaire").addEventListener("submit", envoyerRelecture);
  $("#relecture-filtre-notion").addEventListener("change", (e) => {
    relectureEtat.filtre = e.currentTarget.value;
    rendreSuiviRelectures();
  });
  $("#relecture-vers-suivi").addEventListener("click", () => {
    $("#bulle-lab").addEventListener("close", () => naviguer("contributions"), { once: true });
    $("#bulle-lab").close();
  });
}

/** Ouvre une notion dans la bulle, volet d'édition ouvert sur un texte (depuis le suivi des contributions). */
function ouvrirNotionEnEdition(notionId, chemin) {
  const n = notionParId(notionId) ?? { id: notionId, titre: titreNotion(notionId) };
  contrib.bulle.viser = chemin;
  const url = `${etat.config.apiUrl}/maquettes/${encodeURIComponent(n.id)}?lang=${encodeURIComponent(etat.langue)}`;
  ouvrirBulle(n, url);
}

/** Déplie l'onglet du texte visé, le fait défiler dans le volet et le met en évidence. */
function viserChamp(chemin) {
  const champ = document.querySelector(`.edition-champ[data-chemin="${CSS.escape(chemin)}"]`);
  if (!champ) return;
  champ.closest("details").open = true;
  for (const c of document.querySelectorAll(".edition-champ.vise")) c.classList.remove("vise");
  champ.classList.add("vise");
  champ.scrollIntoView({ block: "center", behavior: mouvementReduit() ? "auto" : "smooth" });
  champ.querySelector("button")?.focus({ preventScroll: true });
}

function rendreEdition() {
  const id = contrib.bulle.notion;
  const contenu = id ? contrib.contenus.get(id) : null;
  if (!contenu) { $("#edition-sections").replaceChildren(element("p", { classe: "doux", cle: "familleErreur" })); return; }
  const groupes = contributions.champsParOnglet(contenu, contributionsConnues(), id);
  const total = groupes.reduce((n, g) => n + g.champs.length, 0);
  const enCours = groupes.reduce((n, g) => n + g.champs.reduce((m, c) => m + c.enCours, 0), 0);
  $("#edition-resume").textContent = t(contributions.peutRelire(roleEdition()) ? "editionResumeProf" : "editionResume", { champs: total, n: enCours });
  const compteur = $("#bulle-editer-compteur");
  compteur.hidden = enCours === 0;
  compteur.textContent = String(enCours);
  compteur.title = t("editionEnCours", { n: enCours });
  rendreSuiviNotion(id);
  $("#edition-sections").replaceChildren(...groupes.map((g, i) => {
    const section = element("details", { classe: "edition-section", attributs: { "data-onglet": g.onglet } });
    if (i === 0) section.open = true;
    const resume = element("summary");
    const enCoursOnglet = g.champs.reduce((m, c) => m + c.enCours, 0);
    resume.append(element("span", { cle: `editionOnglet_${g.onglet}` }),
      element("span", { classe: "doux petit", texte: t("editionChamps", { n: g.champs.length }) + (enCoursOnglet ? ` · ${t("editionEnCours", { n: enCoursOnglet })}` : "") }));
    const liste = element("ul", { classe: "edition-champs" });
    liste.append(...g.champs.map((c) => {
      const li = element("li", { classe: "edition-champ", attributs: { "data-chemin": c.chemin } });
      const titre = element("p");
      titre.append(element("strong", { texte: libelleChamp(c.chemin) }));
      if (c.enCours) titre.append(document.createTextNode(" "), element("span", { classe: "edition-pastille", texte: t("editionEnCours", { n: c.enCours }) }));
      const extrait = element("p", { classe: "doux", texte: contributions.extrait(c.valeur) });
      const actions = element("div", { classe: "actions" });
      const modifier = element("button", { classe: "bouton petit-bouton", cle: "contribModifier", attributs: { type: "button" } });
      modifier.addEventListener("click", () => ouvrirFormulaireEdition(c, "modification"));
      actions.append(modifier);
      if (c.liste) {
        const ajouter = element("button", { classe: "secondaire petit-bouton", cle: "editionAjouterApres", attributs: { type: "button" } });
        ajouter.addEventListener("click", () => ouvrirFormulaireEdition(c, "ajout"));
        actions.append(ajouter);
      }
      li.append(titre, extrait, actions);
      return li;
    }));
    section.append(resume, liste);
    return section;
  }));
}

/** Dans le volet : propositions déjà faites sur cette notion (les siennes ; toutes pour un prof), avec leur statut. */
function rendreSuiviNotion(id) {
  const liste = contributions.trierSuivi(contributionsConnues().filter((c) => c.notion_id === id));
  const bloc = $("#edition-suivi");
  bloc.hidden = liste.length === 0;
  if (!liste.length) return;
  const s = contributions.suiviAuteur(liste);
  $("#edition-suivi-resume").textContent = t("editionSuiviResume", { total: liste.length, ouvertes: s.ouvertes, acceptees: s.acceptees });
  $("#edition-suivi-liste").replaceChildren(...liste.map((c) => {
    const li = element("li", { classe: "edition-suivi-item", attributs: { "data-id": c.id } });
    const lien = element("button", { classe: "lien-bouton", texte: libelleChamp(c.chemin), attributs: { type: "button" } });
    lien.addEventListener("click", () => viserChamp(c.chemin));
    li.append(lien, element("span", { classe: `contrib-statut statut-${c.statut}`, cle: `contribStatut_${c.statut}` }));
    if (c.commentaire && c.statut === "a_reviser") li.append(element("p", { classe: "petit contrib-commentaire", texte: c.commentaire }));
    return li;
  }));
}

function ouvrirFormulaireEdition(champ, nature) {
  contrib.bulle.cible = champ;
  const form = $("#edition-formulaire");
  form.reset();
  form.hidden = false;
  $("#edition-cible").textContent = `${titreNotion(contrib.bulle.notion)} · ${libelleChamp(champ.chemin)}`;
  $("#edition-actuel").textContent = champ.valeur;
  $("#edition-nature-ajout").disabled = !champ.liste;
  document.querySelector(`input[name=edition-nature][value=${nature}]`).checked = true;
  $("#edition-type").replaceChildren(...contributions.TYPES.map((ty) => { const o = element("option", { cle: `contribType_${ty}` }); o.value = ty; return o; }));
  $("#edition-texte").value = nature === "modification" ? champ.valeur : "";
  for (const id of ["texte", "motif", "charte"]) $(`#edition-${id}-erreur`).textContent = "";
  $("#edition-erreur").textContent = "";
  apercuEdition();
  form.scrollIntoView({ block: "start", behavior: mouvementReduit() ? "auto" : "smooth" });
  $("#edition-texte").focus({ preventScroll: true });
}

function apercuEdition() {
  const cible = contrib.bulle.cible;
  if (!cible) return;
  const nature = document.querySelector("input[name=edition-nature]:checked")?.value;
  const c = { nature, texte_actuel: cible.valeur, texte_propose: $("#edition-texte").value };
  $("#edition-apercu").replaceWith(Object.assign(blocDiff(c), { id: "edition-apercu" }));
}

async function envoyerEdition(e) {
  e.preventDefault();
  const cible = contrib.bulle.cible;
  if (!cible) return;
  const notion = contrib.bulle.notion;
  const donnees = {
    notion_id: notion, chemin: cible.chemin,
    nature: document.querySelector("input[name=edition-nature]:checked")?.value,
    type: $("#edition-type").value,
    texte_actuel: cible.valeur,
    texte_propose: $("#edition-texte").value,
    motif: $("#edition-motif").value,
    charte_version: $("#edition-charte").checked ? contributions.VERSION_CHARTE : null,
    notion_version: contrib.index?.find((n) => n.id === notion)?.version ?? ""
  };
  const v = contributions.validerContribution(donnees);
  const erreurs = v.ok ? {} : v.erreurs;
  for (const nom of ["texte", "motif", "charte"]) {
    $(`#edition-${nom}-erreur`).textContent = erreurs[nom] ? t(`contribErreur_${nom}_${erreurs[nom]}`) : "";
  }
  $("#edition-erreur").textContent = erreurs.nature ? t(`contribErreur_nature_${erreurs.nature}`) : erreurs.type ? t("contribErreur_type_invalide") : "";
  if (!v.ok) return;
  try {
    await apiContrib.creer(donnees);
    notifier(t("contribEnvoyee"), "📝");
    $("#edition-formulaire").hidden = true;
    contrib.bulle.cible = null;
    await chargerContributions();
    rendreEdition();
    $(`.edition-champ[data-chemin="${CSS.escape(cible.chemin)}"] button`)?.focus();
  } catch (err) {
    $("#edition-erreur").textContent = messageErreurContrib(err);
  }
}

function brancherEdition() {
  $("#bulle-editer").addEventListener("click", (e) => basculerEdition(e.currentTarget.getAttribute("aria-expanded") !== "true"));
  $("#edition-fermer").addEventListener("click", () => basculerEdition(false));
  // Échap dans le volet ferme le volet seulement, pas la bulle.
  $("#bulle-edition").addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    if (!$("#edition-formulaire").hidden) { $("#edition-formulaire").hidden = true; contrib.bulle.cible = null; return; }
    basculerEdition(false);
  });
  $("#edition-formulaire").addEventListener("submit", envoyerEdition);
  $("#edition-texte").addEventListener("input", apercuEdition);
  for (const r of document.querySelectorAll("input[name=edition-nature]")) r.addEventListener("change", apercuEdition);
  $("#edition-annuler").addEventListener("click", () => { $("#edition-formulaire").hidden = true; contrib.bulle.cible = null; });
  $("#edition-vers-contributions").addEventListener("click", () => {
    const notion = contrib.bulle.notion;
    $("#bulle-lab").addEventListener("close", () => {
      if (notion && contributions.peutRelire(roleEdition())) Object.assign(contrib.filtre, { statut: "tous", matiere: matiereNotion(notion), notion });
      if (notion) Object.assign(contrib.suivi, { statut: "tous", notion });
      naviguer("contributions");
    }, { once: true });
    $("#bulle-lab").close();
  });
}

/*
 * TEMPORAIRE (issue #160) — à supprimer quand la gestion des comptes sera disponible.
 * « Tester les rôles » dans le Profil simule le rôle contributeur ou prof dans le navigateur (double de démonstration,
 * état gardé dans l'onglet) pour tester les écrans Contributions. Aucun rôle n'est attribué côté serveur : le Worker
 * reste réservé aux rôles posés en base. Affiché seulement si `config.testRolesTemporaire` vaut true.
 */
function brancherTestRoles() {
  const bloc = $("#test-roles");
  bloc.hidden = etat.config?.testRolesTemporaire !== true;
  if (bloc.hidden) return;
  synchroniserTestRoles();
  $("#test-roles-choix").addEventListener("change", (e) => choisirRoleTest(e.currentTarget.value));
}

function synchroniserTestRoles() {
  const choix = $("#test-roles-choix");
  if (choix) choix.value = demoContribActive() ? (contrib.etatDemo?.connecte ? contrib.etatDemo.role : "") : "";
}

function choisirRoleTest(role) {
  if (!["contributeur", "prof"].includes(role)) { quitterDemo(); return; }
  const suivant = demoContrib.connecter(demoContrib.lireEtat(lireCle(sessionPreferences(), demoContrib.CLE_DEMO)), role);
  if (!demoContribActive()) {
    // Premier choix : l'écran Contributions n'existe qu'après un rechargement en démonstration.
    ecrireCle(sessionPreferences(), demoContrib.CLE_DEMO, JSON.stringify(suivant));
    demarrerDemoContrib();
    return;
  }
  sauverDemoContrib(suivant);
  finirEdition();
  naviguer("contributions"); // l'ouverture de l'écran recharge les contributions avec le nouveau rôle
}

function brancherContributions() {
  initialiserDemoContrib();
  // Écran toujours déclaré : un compte local peut obtenir son rôle après le démarrage (chargerProf). Tant que les
  // contributions ne sont pas actives, l'écran renvoie vers l'accueil (afficherEcran).
  ECRANS.push("contributions");
  $("#essayer-demo-contrib").addEventListener("click", demarrerDemoContrib);
  $("#contrib-demo-contributeur").addEventListener("click", () => connecterDemoContrib("contributeur"));
  $("#contrib-demo-prof").addEventListener("click", () => connecterDemoContrib("prof"));
  $("#contrib-deconnexion").addEventListener("click", deconnecterContrib);
  $("#contrib-notion").addEventListener("change", () => { $("#contrib-texte").value = ""; void choisirNotion(); });
  $("#contrib-champ").addEventListener("change", () => { $("#contrib-texte").value = ""; afficherTexteActuel(); });
  $("#formulaire-contribution").addEventListener("submit", envoyerContribution);
  $("#contrib-texte").addEventListener("input", rendreAvantApres);
  document.querySelectorAll("input[name=contrib-nature]").forEach((r) => r.addEventListener("change", rendreAvantApres));
  $("#contrib-annuler-edition").addEventListener("click", finirEdition);
  $("#contrib-filtre-statut").addEventListener("change", (e) => { contrib.filtre.statut = e.currentTarget.value; rafraichirContributions(); });
  $("#contrib-filtre-notion").addEventListener("change", (e) => { contrib.filtre.notion = e.currentTarget.value; rafraichirContributions(); });
  $("#contrib-suivi-notion").addEventListener("change", (e) => { contrib.suivi.notion = e.currentTarget.value; rafraichirContributions(); });
  $("#contrib-suivi-alerte-voir").addEventListener("click", () => {
    Object.assign(contrib.suivi, { statut: "a_reviser", notion: "" });
    rafraichirContributions();
    $("#contrib-miennes").scrollIntoView({ block: "start", behavior: "instant" });
  });
  $("#contrib-filtre-matiere").addEventListener("change", (e) => { contrib.filtre.matiere = e.currentTarget.value; contrib.filtre.notion = ""; rafraichirContributions(); });
  brancherEdition();
  brancherRelecture();
  if (demoContribActive()) void indexContenus().then(rafraichirContributions);
  rafraichirContributions();
}

/* ---------- Construction du fil ---------- */

function element(balise, { classe, texte, cle, attributs } = {}) {
  const n = document.createElement(balise);
  if (classe) n.className = classe;
  if (cle) { n.dataset.i18n = cle; n.textContent = t(cle); } else if (texte !== undefined) n.textContent = texte;
  for (const [k, v] of Object.entries(attributs ?? {})) n.setAttribute(k, v);
  return n;
}

function defiler(li, bloc = "end") {
  // Le fil est visible dans le panneau flottant ou incrusté dans l'accueil.
  if ($("#fil").offsetParent !== null) li.scrollIntoView({ behavior: mouvementReduit() ? "auto" : "smooth", block: bloc });
}

/**
 * Accueil : le fil (unique) quitte le panneau flottant et s'affiche sous le champ de l'accueil.
 * Le panneau flottant se referme ; il reprend le fil à sa prochaine ouverture (`ouvrirChat`).
 */
function incrusterFil() {
  const hote = $("#fil-accueil");
  fermerChat();
  $("#conversations").removeAttribute("data-liste-mobile");
  $("#conversations").removeAttribute("data-archive");
  selectionnerOngletDiscussions();
  if (!hote.contains($("#fil"))) hote.prepend($("#fil"));
  hote.hidden = false;
}

/** Le fil revient dans le panneau flottant (déplacer une page incrustée la recharge). */
function rendreFilAuChat() {
  const fil = $("#fil");
  const panneau = $("#panneau-chat");
  // La saisie est au-dessus du fil : le fil revient juste après elle.
  if (!panneau.contains(fil)) panneau.querySelector(".zone-saisie").after(fil);
  $("#fil-accueil").hidden = true;
}

function ouvrirChat() {
  rendreFilAuChat();
  $("#panneau-chat").hidden = false;
  $("#ouvrir-chat").setAttribute("aria-expanded", "true");
  $("#question").focus({ preventScroll: true });
  const fil = $("#fil");
  fil.scrollTop = fil.scrollHeight;
}

function fermerChat({ rendreFocus = false } = {}) {
  const panneau = $("#panneau-chat");
  if (panneau.hidden) return;
  const focusDansChat = panneau.contains(document.activeElement);
  panneau.hidden = true;
  $("#ouvrir-chat").setAttribute("aria-expanded", "false");
  if (rendreFocus || focusDansChat) $("#ouvrir-chat").focus({ preventScroll: true });
}

/**
 * Visage de Lia (V2, ADR 0046), dessiné en SVG par le DOM : décoratif (aria-hidden), sans ressource externe.
 * Les clignements d'yeux sont coupés par prefers-reduced-motion (style.css).
 */
function avatarLia() {
  const ns = "http://www.w3.org/2000/svg";
  const forme = (balise, attributs) => {
    const n = document.createElementNS(ns, balise);
    for (const [k, v] of Object.entries(attributs)) n.setAttribute(k, v);
    return n;
  };
  const conteneur = element("span", { classe: "avatar avatar-lia", attributs: { "aria-hidden": "true" } });
  const svg = forme("svg", { viewBox: "0 0 32 32", width: "32", height: "32", focusable: "false" });
  svg.append(
    forme("circle", { cx: "16", cy: "17", r: "11", class: "lia-visage" }),
    forme("path", { d: "M5 15c1-7 6-10 11-10s10 3 11 10c-3-3-7-4-11-4S8 12 5 15z", class: "lia-cheveux" }),
    forme("path", { d: "M22 6l1.2 2.4L26 9l-2.2 1.6.6 2.6-2.4-1.4-2.4 1.4.6-2.6L18 9l2.8-.6z", class: "lia-etoile" }),
    forme("ellipse", { cx: "12", cy: "18", rx: "1.4", ry: "1.8", class: "lia-oeil" }),
    forme("ellipse", { cx: "20", cy: "18", rx: "1.4", ry: "1.8", class: "lia-oeil" }),
    forme("path", { d: "M12.5 22.5q3.5 3 7 0", class: "lia-sourire" })
  );
  conteneur.append(svg);
  return conteneur;
}

/** Crée une bulle du fil. `cleAuteur` reste lié à i18n pour suivre un changement de langue. */
function creerMessage({ moi = false, agent = null } = {}) {
  const li = element("li", { classe: `message ${moi ? "moi" : "assistant"}${agent ? ` agent-${agent}` : ""}` });
  // Un autre agent que Lia (le Modérateur) parle sous son nom et avec son avatar.
  const fiche = agent ? etat.agents?.agents.find((a) => a.id === agent) : null;
  if (!moi) {
    li.append(fiche ? element("img", { classe: "avatar avatar-agent", attributs: { src: fiche.portrait, alt: "", width: "32", height: "32", decoding: "async" } }) : avatarLia());
  }
  const bulle = element("div", { classe: "bulle" });
  bulle.append(agent ? element("span", { classe: "auteur", texte: fiche?.nom ?? t(`agentNom_${agent}`) }) : element("span", { classe: "auteur", cle: moi ? "vous" : "assistant" }));
  li.append(bulle);
  $("#fil").append(li);
  return { li, bulle };
}

function puce(texte, { cle, classe = "puce" } = {}) {
  const b = element("button", { classe, cle, texte, attributs: { type: "button" } });
  b.addEventListener("click", () => { if (!etat.envoiEnCours) envoyer(cle ? t(cle) : texte); });
  return b;
}

/** Questions d'exemple du catalogue (toujours routées vers une page) ; textes de secours i18n si l'API ne répond pas. */
async function chargerSuggestions() {
  try {
    const r = await fetch(`${etat.config.apiUrl}/api/suggestions?lang=${encodeURIComponent(etat.langue)}`);
    etat.suggestions = r.ok ? pucesValides((await r.json()).suggestions) : [];
  } catch {
    etat.suggestions = [];
  }
}

function pucesValides(liste) {
  return Array.isArray(liste) ? liste.filter((q) => typeof q === "string" && q.trim() && q.length <= TAILLE_MAX_PUCE).slice(0, MAX_PUCES) : [];
}

function remplirPuces(conteneur, questions) {
  conteneur.replaceChildren(...questions.map((q) => puce(q)));
}

function ajouterBienvenue() {
  const { li, bulle } = creerMessage();
  li.classList.add("bienvenue");
  bulle.append(
    element("h2", { classe: "bienvenue-titre", cle: "bienvenueTitre" }),
    element("p", { classe: "texte", attributs: { id: "texte-bienvenue" } }),
    element("p", { classe: "puces-titre", cle: "suggestionsTitre" })
  );
  bulle.append(element("div", { classe: "puces", attributs: { id: "puces-bienvenue" } }));
  rafraichirBienvenue();
}

/** Questions d'exemple sous le champ de l'accueil : les mêmes que dans le fil. */
const questionsExemple = () => etat.suggestions.length ? etat.suggestions : ["suggestion1", "suggestion2", "suggestion3", "suggestion4"].map((c) => t(c));

function rafraichirBienvenue() {
  const accueil = $("#puces-accueil");
  if (accueil) remplirPuces(accueil, questionsExemple());
  const n = $("#texte-bienvenue");
  if (!n || !etat.progres) return;
  const serie = progression.serieCourante(etat.progres);
  n.textContent = etat.progres.questions > 0 && serie > 0 ? t("bienvenueRetour", { n: serie }) : t("bienvenue");
  const puces = $("#puces-bienvenue");
  if (puces) remplirPuces(puces, questionsExemple());
}

/**
 * Repart d'un fil vierge (message d'accueil et suggestions). Côté serveur, rien n'est effacé : le quota IA
 * de la session reste décompté. Le contexte éphémère de Lia, lui, est oublié.
 */
function nouvelleConversation() {
  if (etat.envoiEnCours) return;
  etat.contexteLia = null;
  etat.filResumeLia = null;
  $("#fil").replaceChildren();
  ajouterBienvenue();
  if (!$("#fil-accueil").hidden) {
    // Fil incrusté dans l'accueil : il se replie, la saisie de l'accueil reprend la main.
    $("#fil-accueil").hidden = true;
    $("#question-accueil").focus({ preventScroll: true });
    return;
  }
  const champ = $("#question");
  champ.value = "";
  champ.style.height = "auto";
  champ.focus({ preventScroll: true });
}

/** Bascule le panneau du chat en plein écran (et retour) ; le libellé suit l'état pour les lecteurs d'écran. */
function basculerPleinEcran(actif = !$("#panneau-chat").classList.contains("plein-ecran")) {
  $("#panneau-chat").classList.toggle("plein-ecran", actif);
  const bouton = $("#plein-ecran-chat");
  bouton.setAttribute("aria-pressed", String(actif));
  const cle = actif ? "chatQuitterPleinEcran" : "chatPleinEcran";
  bouton.dataset.i18nAria = cle;
  bouton.dataset.i18nTitle = cle;
  bouton.setAttribute("aria-label", t(cle));
  bouton.title = t(cle);
  const fil = $("#fil");
  fil.scrollTop = fil.scrollHeight;
}

/** Préserve le texte du message et distingue seulement les @mentions présentes dans le registre. */
function paragrapheDiscussion(texte) {
  const mentions = etat.agents ? agentsModule.mentionsReconnues(texte, etat.agents) : [];
  if (!mentions.length) return element("p", { classe: "texte", texte });
  const p = element("p", { classe: "texte" });
  let position = 0;
  for (const { debut, fin } of mentions) {
    p.append(document.createTextNode(texte.slice(position, debut)),
      element("span", { classe: "mention-texte", texte: texte.slice(debut, fin) }));
    position = fin;
  }
  p.append(document.createTextNode(texte.slice(position)));
  return p;
}

function ajouterQuestion(question) {
  for (const bloc of document.querySelectorAll("#fil .complement-web-v2")) bloc.remove();
  const { li, bulle } = creerMessage({ moi: true });
  bulle.append(etat.ecran === "conversations" ? paragrapheDiscussion(question) : element("p", { classe: "texte", texte: question }));
  defiler(li);
}

function ajouterAttente() {
  const { li, bulle } = creerMessage();
  li.classList.add("attente");
  const points = element("span", { classe: "points", attributs: { "aria-hidden": "true" } });
  points.append(element("span"), element("span"), element("span"));
  // Mode immersif (ADR 0050 §9) : « Clara écrit… » plutôt qu'une attente anonyme.
  const ecrit = etat.agentImmersif ? element("span", { classe: "ecrit doux petit", texte: t("immersionEcrit", { nom: libelleMention({ type: "agent", id: etat.agentImmersif }).nom }) }) : null;
  bulle.append(...[points, ecrit, element("span", { classe: "visuellement-cache", cle: "chargement" })].filter(Boolean));
  defiler(li);
  return li;
}

/**
 * Destinataires mentionnés (renvoyés validés par le serveur) : Lia dit qui elle a consulté ; tant que la consultation
 * des agents n'est pas ouverte (lot 3, LIA_IA_ACTIVE), elle répond seule et le dit, sans parler à leur place.
 */
function noteDestinataires(destinataires) {
  if (!destinataires || !etat.agents) return null;
  const ids = [...(destinataires.agents ?? []), ...(destinataires.groupes ?? [])];
  if (!ids.length || (destinataires.groupes?.length === 1 && destinataires.groupes[0] === agentsModule.GROUPE_DEFAUT && !destinataires.agents?.length)) return null;
  const consultes = new Set(destinataires.consultes ?? []);
  const bloc = element("p", { classe: "note-equipe" });
  for (const id of destinataires.agents ?? []) {
    const { portrait } = libelleMention({ type: "agent", id });
    if (portrait) bloc.append(element("img", { attributs: { src: portrait, alt: "", width: "24", height: "24", decoding: "async" } }));
  }
  const noms = [...(destinataires.agents ?? []).map((id) => libelleMention({ type: "agent", id }).nom),
    ...(destinataires.groupes ?? []).map((id) => libelleMention({ type: "groupe", id }).nom)].join(", ");
  if (consultes.size) {
    const nomsConsultes = [...consultes].map((id) => libelleMention({ type: "agent", id }).nom).join(", ");
    bloc.append(element("span", { texte: t("mentionsConsultes", { noms: nomsConsultes }) }));
  }
  else {
    const raison = raisonSansAgent();
    bloc.append(element("span", { texte: t("mentionsLiaSeuleRaison", { noms, raison: t(raison.cle) }) }));
    if (raison.nav) bloc.append(element("button", { classe: "lien-fleche petit", cle: raison.bouton, attributs: { type: "button", "data-nav": raison.nav, "data-raison-agent": raison.cle } }));
  }
  return bloc;
}

/**
 * Première réponse (demande du propriétaire) : l'essentiel de la notion, tiré de sa page par le serveur, cité comme
 * source ; la page complète s'ouvre ensuite à la demande, dans le fil.
 */
function apercuNotion(apercu) {
  if (typeof apercu?.texte !== "string" || !apercu.texte.trim()) return null;
  const bloc = element("figure", { classe: "apercu-notion" });
  if (typeof apercu.titre === "string" && apercu.titre) bloc.append(element("figcaption", { texte: apercu.titre }));
  bloc.append(element("blockquote", { texte: apercu.texte }));
  return bloc;
}

function carteMaquette(maquette, { replie = false } = {}) {
  const carte = element("div", { classe: "carte-maquette" });
  const entete = element("div", { classe: "carte-entete" });
  const titre = element("div", { classe: "carte-titre" });
  titre.append(element("strong", { texte: maquette.titre }), element("span", { classe: "etiquette", texte: t("version", { n: maquette.version }) }));
  const actions = element("div", { classe: "carte-actions" });
  const lien = element("a", { classe: "bouton-lien plein-ecran", attributs: { href: maquette.url, target: "_blank", rel: "noopener" } });
  lien.append(element("span", { cle: "pleinEcran" }));
  // Ouvrir en grand reste dans KermicLab : la bulle agrandie (clic du milieu ou Ctrl : nouvel onglet, comme d'habitude).
  lien.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    ouvrirNotion(notionParId(maquette.id) ?? { id: maquette.id, titre: maquette.titre });
    $("#bulle-lab").classList.add("agrandie");
    $("#bulle-plein-ecran").setAttribute("aria-pressed", "true");
  });
  lien.title = t("ouvrirPage");
  lien.dataset.i18nTitle = "ouvrirPage";
  const bascule = element("button", { classe: replie ? "bouton petit-bouton" : "secondaire petit-bouton", cle: replie ? "ouvrirNotionChat" : "reduire", attributs: { type: "button", "aria-expanded": String(!replie) } });
  actions.append(bascule, lien);
  entete.append(titre, actions);

  // Repliée (première réponse en aperçu) : la page n'est chargée qu'à l'ouverture.
  const cadre = element("iframe", { attributs: { ...(replie ? {} : { src: maquette.url }), title: maquette.titre, loading: "lazy" } });
  cadre.hidden = replie;
  // Même origine que le chat : pas d'allow-same-origin, pour que la maquette reste isolée de la page.
  // Les modules compatibles confient leur progression locale au tableau de bord par postMessage.
  cadre.setAttribute("sandbox", "allow-scripts allow-popups allow-popups-to-escape-sandbox");
  cadre.dataset.module = maquette.id;
  bascule.addEventListener("click", () => {
    const ouvert = bascule.getAttribute("aria-expanded") === "true";
    bascule.setAttribute("aria-expanded", String(!ouvert));
    bascule.dataset.i18n = ouvert ? "afficher" : "reduire";
    bascule.textContent = t(bascule.dataset.i18n);
    bascule.className = "secondaire petit-bouton";
    if (!ouvert && !cadre.getAttribute("src")) cadre.src = maquette.url;
    cadre.hidden = ouvert;
    if (!ouvert) defiler(carte.closest("li") ?? carte, "start");
  });
  carte.append(entete, cadre);
  return carte;
}

function ajouterRelances(bulle, questions, cleTitre) {
  document.querySelectorAll("#fil .relances").forEach((n) => n.remove());
  const bloc = element("div", { classe: "relances" });
  bloc.append(element("p", { classe: "puces-titre", cle: cleTitre }));
  const puces = element("div", { classe: "puces" });
  remplirPuces(puces, questions);
  bloc.append(puces);
  bulle.append(bloc);
}

/** Pages du site citables par l'assistant (liste fermée, comme PAGES_KERMICLAB dans worker/src/guide.js). */
const PAGES_SOURCES = new Set(["confidentialite.html"]);
/** Portails de données ouvertes citables (Lia V3 : ONISEP et France Travail sur data.gouv.fr, DEPP sur data.education). */
const HOTES_DONNEES = new Set(["www.data.gouv.fr", "data.gouv.fr", "data.education.gouv.fr"]);

/**
 * Adresse d'une source citée, ou null si elle n'est pas autorisée : une page du catalogue servie par l'API
 * (/maquettes/<id>) ou une page du site de la liste fermée. Le serveur construit les sources ; on vérifie quand même.
 */
function urlSource(source) {
  try {
    if (source?.type === "kermiclab") {
      return PAGES_SOURCES.has(source.chemin) ? new URL(source.chemin, document.baseURI) : null;
    }
    if (source?.type === "donnees-ouvertes") {
      const url = new URL(source.url);
      return url.protocol === "https:" && HOTES_DONNEES.has(url.hostname) ? url : null;
    }
    const url = new URL(source.url, etat.config.apiUrl || location.origin);
    const origineApi = new URL(etat.config.apiUrl || location.origin).origin;
    return ["http:", "https:"].includes(url.protocol) && url.origin === origineApi && /^\/maquettes\/[a-z0-9-]+$/.test(url.pathname) ? url : null;
  } catch {
    return null;
  }
}

function listeSources(sources) {
  const liste = element("ul");
  for (const source of sources) {
    const url = urlSource(source);
    if (!url) { console.error("source non autorisée"); continue; }
    const ligne = element("li");
    if (Number.isSafeInteger(source.note)) ligne.append(element("span", { classe: "numero-source", texte: `[${source.note}] ` }));
    const lienSource = element("a", { texte: source.titre, attributs: { href: url.href, target: "_blank", rel: "noopener noreferrer" } });
    // Trophée Enquêteur (Lia V2) : une source citée ouverte compte une fois, sur l'appareil seulement.
    lienSource.addEventListener("click", (e) => {
      modifierLia((x) => lia.noterSource(x, source.id));
      // Une page du catalogue s'ouvre dans la bulle, sans quitter KermicLab (Ctrl ou clic du milieu : nouvel onglet).
      if (source.type === "kermiclab" || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      ouvrirNotion(notionParId(source.id) ?? { id: source.id, titre: source.titre }, { ancre: url.hash });
    });
    ligne.append(lienSource, element("span", { classe: "source-description", texte: source.description }));
    // Lot F1 : relecture humaine de la page citée, dans sa version publiée.
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(source.relue))) ligne.append(element("span", { classe: "pastille ok pastille-relue", texte: t("guideRelue", { date: dateCourte(source.relue) }) }));
    liste.append(ligne);
  }
  return liste;
}

/**
 * Sources citées d'une réponse sans modèle (contrat de citation, chantier assistant-vnext) : visibles, repliables
 * quand elles sont nombreuses pour ne pas allonger le fil.
 */
function referencesGuide(sources) {
  const liste = listeSources(sources);
  const nombre = liste.childElementCount;
  if (!nombre) return null;
  const bloc = element("footer", { classe: "references-guide" });
  const details = element("details", { classe: "details-sources" });
  details.open = nombre <= 2;
  const resume = element("summary");
  resume.append(element("strong", { cle: "guideSources" }), element("span", { classe: "compte-sources", texte: ` (${nombre})` }));
  details.append(resume, liste);
  bloc.append(details);
  return bloc;
}

/** Cartes de repérage de Lia (V1) : la notion, avant / après, et le jeu qui l'entraîne. Ouvertes sans appel au chat. */
function cartesGuide(cartes) {
  const valides = (Array.isArray(cartes) ? cartes : []).filter((c) => c && typeof c === "object");
  if (!valides.length) return null;
  const bloc = element("div", { classe: "cartes-guide" });
  const boutons = (liens) => {
    const rangee = element("div", { classe: "puces" });
    for (const l of (Array.isArray(liens) ? liens : []).slice(0, 3)) {
      if (typeof l?.id !== "string" || !/^[a-z0-9-]+$/.test(l.id) || typeof l.titre !== "string") continue;
      const b = element("button", { classe: "puce puce-guide", texte: l.titre, attributs: { type: "button", "data-guide-notion": l.id } });
      b.addEventListener("click", () => ouvrirNotion(notionParId(l.id) ?? { id: l.id, titre: l.titre }));
      rangee.append(b);
    }
    return rangee;
  };
  for (const c of valides) {
    if (c.type === "lieu") {
      const infos = [
        Number.isSafeInteger(c.duree) ? t("guideDuree", { n: c.duree }) : null,
        Number.isSafeInteger(c.onglets) && c.onglets > 0 ? t("guideOnglets", { n: c.onglets }) : null,
        Array.isArray(c.classes) ? c.classes.filter((x) => typeof x === "string").join(", ") : null
      ].filter(Boolean);
      const relue = /^\d{4}-\d{2}-\d{2}$/.test(String(c.relue));
      if (infos.length || relue) {
        const lieu = element("p", { classe: "carte-guide carte-lieu", texte: infos.join(" · ") });
        if (relue) lieu.append(element("span", { classe: "pastille ok pastille-relue", texte: t("guideRelue", { date: dateCourte(c.relue) }) }));
        bloc.append(lieu);
      }
    } else if (c.type === "tu-es-ici") {
      const carte = element("section", { classe: "carte-guide carte-tu-es-ici" });
      carte.append(element("h3", { cle: "guideTuEsIci" }));
      for (const [cle, liens] of [["guideAvant", c.amont], ["guideApres", c.aval]]) {
        const rangee = boutons(liens);
        if (rangee.childElementCount) carte.append(element("p", { classe: "carte-guide-etiquette", cle }), rangee);
      }
      if (carte.childElementCount > 1) bloc.append(carte);
    } else if (c.type === "positionnement") {
      const carte = cartePositionnementChat(c);
      if (carte) bloc.append(carte);
    } else if (c.type === "enigme" || c.type === "chasse") {
      const carte = carteJeuLia(c);
      if (carte) bloc.append(carte);
    } else if (c.type === "destination") {
      const carte = carteDestination(c);
      if (carte) bloc.append(carte);
    } else if (c.type === "repere") {
      if (!Number.isFinite(c.taux) || typeof c.competence !== "string" || typeof c.niveau !== "string") continue;
      const carte = element("section", { classe: "carte-guide carte-repere" });
      carte.append(element("h3", { cle: "guideSavaisTu" }),
        element("p", { texte: t("guideRepere", { niveau: c.niveau, annee: String(c.annee ?? ""), taux: String(c.taux).replace(".", etat.langue === "fr" ? "," : "."), competence: c.competence }) }));
      if (c.proposition) carte.append(element("p", { classe: "doux petit", cle: "guideCorrespondanceProposee" }));
      bloc.append(carte);
    } else if (c.type === "expedition") {
      const carte = carteExpedition(c);
      if (carte) bloc.append(carte);
    } else if (c.type === "entrainement") {
      const rangee = boutons(c.liens);
      if (!rangee.childElementCount) continue;
      const carte = element("section", { classe: "carte-guide carte-entrainement" });
      carte.append(element("h3", { cle: c.sens === "notions" ? "guideNotionsJeu" : "guideJeux" }), rangee);
      bloc.append(carte);
    }
  }
  return bloc.childElementCount ? bloc : null;
}

const IDENTIFIANT_NOTION = /^[a-z0-9-]{1,80}$/;
const acquise = (id) => ["maitrisee", "a-revoir"].includes(maitriseDe(id));

/** Actions de Lia sous une page du chat (lot D) : formules fermées déjà reconnues par le Worker, sans modèle. */
const ACTIONS_LIA = ["liaActionAvant", "liaActionApres", "liaActionMetiers", "liaActionExpedition", "liaActionEnigme", "liaActionChasse", "liaActionPositionner"];

function barreLia(notion) {
  const barre = element("div", { classe: "barre-lia", attributs: { role: "group", "aria-label": t("liaActionsAria") } });
  for (const cle of ACTIONS_LIA) {
    const b = element("button", { classe: "puce puce-guide", cle, attributs: { type: "button", "data-action-lia": cle } });
    b.addEventListener("click", () => {
      if (etat.envoiEnCours) return;
      // « Me positionner » : test sur cette notion et ses voisines, préparé sur l'appareil, sans appel au chat.
      if (cle === "liaActionPositionner") { ouvrirPositionnementAvec({ notions: [notion] }); return; }
      // L'action porte sur cette page, même si une autre a été ouverte depuis.
      etat.notionCourante = notion;
      envoyer(t(cle));
    });
    barre.append(b);
  }
  // Branche B (ADR 0050) : un lab fait pratiquer cette notion → « Tester dans le lab ».
  for (const lab of labsDeNotion(notion)) {
    const lien = element("a", { classe: "puce puce-guide puce-lab", texte: t("labTester", { lab: titreLabo(lab) }), attributs: { href: labos.adresseLabo(lab.id) } });
    barre.append(lien);
  }
  return barre;
}

/* ---------- Labs reliés aux notions (ADR 0050, branche B) ---------- */

/** Le catalogue du build reste disponible si le Worker des imports est indisponible. */
async function chargerLabs() {
  const statiques = await fetch("labs.json").then((r) => r.ok ? r.json() : null).then((d) => d?.labs).catch(() => []);
  etat.labosStatiques = Array.isArray(statiques) ? statiques : [];
  actualiserListeLabos();
}

/** Le catalogue des imports est lu à l'entrée dans Labs. Lia utilise le catalogue du build. */
async function chargerLabsImportes() {
  if (etat.labosImportes || etat.chargementLabosImportes) return;
  etat.chargementLabosImportes = true;
  const catalogue = await fetch(`${etat.config.apiUrl}/api/labos`, { cache: "no-cache" }).then(async (r) => {
    const d = await r.json();
    return r.ok ? d?.labs : null;
  }).catch(() => []);
  etat.labosImportes = labos.labosImportes(catalogue);
  etat.chargementLabosImportes = false;
  actualiserListeLabos();
}

function actualiserListeLabos() {
  const statiques = etat.labosStatiques ?? [];
  const imports = new Map((etat.labosImportes ?? []).map((labo) => [labo.id, labo]));
  for (const labo of statiques) imports.delete(labo.id);
  etat.labs = [...statiques, ...imports.values()];
  rendreCartesLabos();
  if (etat.ecran === "labs") afficherLabo(labos.lireAdresseLabo(location.hash));
  if (etat.ecran === "progression") rendreProgression();
}

const labsDeNotion = (id) => (etat.labs ?? []).filter((l) => (l.notions ?? []).includes(id));
const titreLabo = (labo) => labo.nom ?? t(labo.titre);
const tropheeDuLabo = (labo) => etat.trophees[labos.cleTropheeLabo(labo.id)];
const avancementLabo = (labo) => t(labo.defis.length === 1 ? "labAvancementUnique" : "labAvancement",
  { n: labos.jalonsReussis(labo, tropheeDuLabo(labo)).length, m: labo.defis.length });

/* Tuteur Labs (ADR 0050 §8) : dernier lab ouvert depuis le site, gardé en mémoire 30 minutes (jamais stocké) et joint
   aux questions posées à Lia, qui consulte alors le Tuteur des labs. */
const DUREE_LAB_RECENT = 30 * 60 * 1000;
const labRecent = () => (etat.labOuvert && Date.now() - etat.labOuvert.depuis < DUREE_LAB_RECENT ? etat.labOuvert.id : null);

function boutonsNotionsLabo(labo) {
  return labo.notions.flatMap((id) => {
    const notion = notionParId(id);
    const titre = notion?.titre ?? etat.textes[`labDirect_${id.replaceAll("-", "_")}_notion`];
    if (!titre) return [];
    const b = element("button", { classe: "lien-bouton", texte: titre, attributs: { type: "button", "data-lab-notion": id } });
    b.addEventListener("click", () => ouvrirNotion(notionParId(id) ?? { id, titre }));
    return [b];
  });
}

/**
 * Mission guidée (branche B) : sur la carte d'un lab, Lia lance l'expédition vers la notion que le lab fait pratiquer
 * (ses prérequis d'abord), puis le lab. Rien de nouveau côté serveur : c'est l'expédition de Lia.
 */
function ajouterMissionsLabs() {
  for (const lab of etat.labs ?? []) {
    const carte = document.getElementById(`lab-${lab.id}`);
    const notion = (lab.notions ?? []).find((n) => notionParId(n));
    if (!carte || !notion || carte.querySelector("[data-mission-lab]")) continue;
    const b = element("button", { classe: "lien-bouton", texte: t("labMission", { titre: notionParId(notion).titre }), attributs: { type: "button", "data-mission-lab": lab.id } });
    b.addEventListener("click", () => {
      if (etat.envoiEnCours) return;
      etat.notionCourante = notion;
      ouvrirChat();
      envoyer(t("liaActionExpedition"));
    });
    const actions = element("div", { classe: "outil-actions mission-lab" });
    actions.append(b);
    carte.append(actions);
  }
}

function rendreCartesLabos() {
  if (!etat.labs.length) return;
  const cercle = $("#lab-cercle");
  const sections = [];
  for (const categorie of labos.CATEGORIES_LABOS) {
    const labosCategorie = etat.labs.filter((labo) => labo.categorie === categorie);
    const cercleSansFiche = categorie === "mathematiques" && cercle && !labosCategorie.some(({ id }) => id === "cercle");
    if (!labosCategorie.length && !cercleSansFiche) continue;
    const titre = element("h3", { cle: labos.cleCategorieLabo(categorie), attributs: { id: `labs-categorie-${categorie}` } });
    const section = element("section", { classe: "labos-categorie", attributs: { "aria-labelledby": titre.id, "data-categorie-labo": categorie } });
    const grille = element("div", { classe: "liste-outils" });
    if (cercleSansFiche) grille.append(cercle);
    for (const labo of labosCategorie) {
      if (labo.id === "cercle" && cercle) { grille.append(cercle); continue; }
      const carte = element("article", { classe: "carte outil", attributs: { id: `lab-${labo.id}`, "data-espace-carte": "labs" } });
      carte.append(element("h4", { texte: titreLabo(labo) }));
      if (labo.niveaux) carte.append(element("span", { classe: "etiquette-niveau", cle: labo.niveaux }));
      carte.append(element("p", { classe: "doux", texte: labo.importe ? labo.description : t(labo.description) }),
        element("p", { classe: "petit doux", attributs: { "data-progression-labo": "", hidden: "" } }));
      const actions = element("div", { classe: "outil-actions" });
      actions.append(element("a", { classe: "bouton lab", cle: "labDirectOuvrir", attributs: { href: labos.adresseLabo(labo.id) } }));
      carte.append(actions);
      const notions = boutonsNotionsLabo(labo);
      if (notions.length) {
        const liens = element("div", { classe: "outil-actions" });
        liens.append(...notions);
        carte.append(element("p", { classe: "petit doux", cle: "labDirectNotions" }), liens);
      }
      grille.append(carte);
    }
    section.append(titre, grille);
    sections.push(section);
  }
  $("#labos-categories").replaceChildren(...sections);
  cercle?.querySelector(".mission-lab")?.remove();
  ajouterMissionsLabs();
  actualiserCartesLabos();
}

function actualiserCartesLabos() {
  for (const labo of etat.labs) {
    const indice = document.getElementById(`lab-${labo.id}`)?.querySelector("[data-progression-labo]");
    if (!indice) continue;
    indice.hidden = !tropheeDuLabo(labo);
    indice.textContent = avancementLabo(labo);
  }
}

function rendreDefisLabo(labo) {
  const reussis = labos.jalonsReussis(labo, tropheeDuLabo(labo));
  $("#labo-avancement").textContent = avancementLabo(labo);
  $("#labo-jalons").replaceChildren(...labo.defis.map((id) => {
    const li = element("li");
    const fait = reussis.includes(id);
    li.append(element("span", { classe: "labo-puce-defi", texte: fait ? "✓" : "○", attributs: { "aria-hidden": "true" } }),
      element("span", { classe: "visuellement-cache", cle: fait ? "labDefiReussi" : "labDefiAFaire" }),
      document.createTextNode(labo.importe ? t("labDefiQuiz") : t(labos.cleDefiLabo(labo.id, id))));
    li.classList.toggle("reussi", fait);
    return li;
  }));
}

function validerJalonLabo(labo, jalon) {
  const cle = labos.cleTropheeLabo(labo.id);
  const module = labos.tropheeLabo(labo, etat.trophees[cle], jalon, t);
  if (!module) return;
  etat.trophees[cle] = module;
  trophees.sauver(stockage(), etat.trophees);
  actualiserCartesLabos();
  rendreDefisLabo(labo);
  if (module.badges[0].obtenu) notifier(t("labMissionReussie"), "🏅");
}

function rendreQuizLabo(labo) {
  const zone = $("#labo-quiz");
  zone.hidden = !labo.quiz;
  zone.replaceChildren();
  if (!labo.quiz) return;
  const { question, choix, reponse } = labo.quiz;
  const form = element("form", { classe: "carte labo-quiz" });
  const champs = element("fieldset");
  const feedback = element("p", { classe: "petit doux", attributs: { role: "status" } });
  const valider = element("button", { classe: "bouton lab", cle: "labQuizValider", attributs: { type: "submit" } });
  champs.append(element("legend", { texte: question }));
  for (const [i, texte] of choix.entries()) {
    const label = element("label");
    label.append(element("input", { attributs: { type: "radio", name: "choix", value: i, required: "" } }), document.createTextNode(texte));
    champs.append(label);
  }
  const reussi = () => {
    champs.disabled = true;
    valider.hidden = true;
    feedback.textContent = t("labQuizReussi");
  };
  if (labos.jalonsReussis(labo, tropheeDuLabo(labo)).includes("quiz")) reussi();
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const choixSoumis = new FormData(form).get("choix");
    if (choixSoumis === null) return;
    if (Number(choixSoumis) === reponse) { validerJalonLabo(labo, "quiz"); reussi(); }
    else feedback.textContent = t("labQuizReessayer");
  });
  form.append(champs, valider, feedback);
  zone.append(form);
}

function rendreNotionsLabo(labo) {
  const liens = boutonsNotionsLabo(labo);
  $("#labo-notions").replaceChildren(...liens);
  $("#labo-notions").hidden = !liens.length;
}

function rendreEnteteLabo(labo) {
  $("#labo-titre").textContent = titreLabo(labo);
  $("#labo-categorie").textContent = t(labos.cleCategorieLabo(labo.categorie));
  rendreNotionsLabo(labo);
  const modes = $("#labo-modes");
  modes.hidden = labo.id !== "cercle";
  modes.replaceChildren();
  if (!modes.hidden) {
    const actif = new URLSearchParams(etat.vueLabo.adresse.split("?")[1]).get("mode") ?? "explore";
    for (const [i, mode] of labos.MODES_CERCLE.entries()) {
      const href = labos.adresseLabo(labo.id, { mode: mode === "explore" ? undefined : mode });
      modes.append(element("a", { classe: "puce", cle: ["labModeExplorer", "parcoursV3Manipuler", "parcoursV3Entrainement"][i],
        attributs: { href, ...(actif === mode ? { "aria-current": "page" } : {}) } }));
    }
  }
  rendreDefisLabo(labo);
  rendreQuizLabo(labo);
}

function quitterLabo() {
  if (!etat.vueLabo) return;
  clearTimeout(etat.vueLabo.delai);
  etat.vueLabo = null;
  $("#labo-simulation").replaceChildren();
  $("#labo-quiz").replaceChildren();
}

function afficherLabo(adresse, { focus = false } = {}) {
  const labo = adresse && etat.labs.find(({ id }) => id === adresse.id);
  $("#labos-catalogue").hidden = !!labo;
  $("#labo-vue").hidden = !labo;
  if (!labo) {
    quitterLabo();
    const statut = $("#labos-etat");
    const catalogueCharge = Boolean(etat.labosStatiques && etat.labosImportes);
    const cle = adresse ? catalogueCharge ? "labIntrouvable" : "labChargement" : !etat.labs.length && catalogueCharge ? "labCatalogueIndisponible" : null;
    statut.hidden = !cle;
    statut.textContent = cle ? t(cle) : "";
    return;
  }
  etat.moteur?.contexte({ section: "labs", experience: `lab:${labo.id}` });
  if (etat.vueLabo?.adresse === adresse.adresse) return;
  quitterLabo();
  if ($("#bulle-lab").open) $("#bulle-lab").close();
  etat.labOuvert = labo.importe ? null : { id: labo.id, depuis: Date.now() };
  const url = new URL(labo.importe ? `${etat.config.apiUrl}/api/labos/${labo.id}` : labo.url, location.href);
  for (const [cle, valeur] of new URLSearchParams(adresse.adresse.split("?")[1])) url.searchParams.set(cle, valeur);
  const cadre = element("iframe", { attributs: { id: "labo-cadre", title: titreLabo(labo), referrerpolicy: "no-referrer", allowfullscreen: "" } });
  // Les sources versionnées ont leur CSP et gardent leurs propres sauvegardes sur l'appareil.
  if (labo.importe) cadre.setAttribute("sandbox", "allow-scripts allow-downloads");
  const chargement = $("#labo-chargement");
  chargement.textContent = t("labChargement");
  chargement.hidden = false;
  const delai = setTimeout(() => { chargement.textContent = t("labSimulationIndisponible"); }, 12000);
  etat.vueLabo = { adresse: adresse.adresse, labo, cadre, delai };
  rendreEnteteLabo(labo);
  cadre.src = url.href;
  $("#labo-simulation").replaceChildren(cadre);
  if (focus) {
    $("#labo-titre").focus({ preventScroll: true });
    if (matchMedia("(max-width: 640px)").matches) $("#labo-vue").scrollIntoView({ block: "start", behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  }
}

function brancherMessagesLabos() {
  window.addEventListener("message", (e) => {
    const vue = etat.vueLabo;
    if (!vue || etat.ecran !== "labs") return;
    const { cadre, labo, delai } = vue;
    const signal = labos.lireSignalLabo(e, cadre.contentWindow, labo.importe ? "null" : location.origin);
    if (signal?.action === "pret") {
      clearTimeout(delai);
      $("#labo-chargement").hidden = true;
    }
    if (signal?.action === "activite") etat.moteur?.signal();
    if (signal?.action === "reussite" && !labo.importe) validerJalonLabo(labo, signal.jalon);
  });
}

/**
 * Carte d'expédition (Lia V2) : étapes ordonnées, état de chacune d'après la maîtrise locale, prochaine étape mise en
 * avant, bouton pour suivre l'expédition (trophée Cartographe quand toutes les étapes sont maîtrisées).
 */
function carteExpedition(c) {
  const etapes = (Array.isArray(c.etapes) ? c.etapes : [])
    .filter((x) => typeof x?.id === "string" && IDENTIFIANT_NOTION.test(x.id) && typeof x.titre === "string").slice(0, lia.MAX_ETAPES);
  if (!etapes.length || typeof c.cible?.titre !== "string" || !IDENTIFIANT_NOTION.test(String(c.cible?.id))) return null;
  const { faites, total, prochaine } = lia.avancement(etapes.map((x) => x.id), acquise);
  const carte = element("section", { classe: "carte-guide carte-expedition", attributs: { "data-expedition": c.cible.id } });
  carte.append(element("h3", { texte: t("guideExpedition", { titre: c.cible.titre }) }));
  carte.append(element("progress", { attributs: { max: total, value: faites, "aria-label": t("guideExpeditionAvancement", { n: faites, m: total }) } }),
    element("p", { classe: "carte-guide-etiquette", texte: t("guideExpeditionAvancement", { n: faites, m: total }) }));
  const liste = element("ol", { classe: "etapes-expedition" });
  for (const [i, x] of etapes.entries()) {
    const etatEtape = acquise(x.id) ? "faite" : x.id === prochaine ? "prochaine" : "a-venir";
    const li = element("li", { classe: `etape-${etatEtape}` });
    const b = element("button", { classe: "puce puce-guide", attributs: { type: "button", "data-guide-notion": x.id } });
    b.append(element("span", { classe: "etape-marque", texte: etatEtape === "faite" ? "✓" : String(i + 1), attributs: { "aria-hidden": "true" } }),
      element("span", { texte: x.titre }), element("span", { classe: "visuellement-cache", texte: ` (${t(`guideEtape_${etatEtape}`)})` }));
    b.addEventListener("click", () => ouvrirNotion(notionParId(x.id) ?? { id: x.id, titre: x.titre }));
    li.append(b);
    liste.append(li);
  }
  carte.append(liste);
  const suivre = element("button", { classe: "secondaire petit-bouton", attributs: { type: "button", "data-suivre-expedition": c.cible.id } });
  const marquer = () => {
    const deja = lia.suivie(etatLia(), c.cible.id);
    suivre.dataset.i18n = deja ? "guideExpeditionSuivie" : "guideExpeditionSuivre";
    suivre.textContent = t(suivre.dataset.i18n);
    suivre.disabled = deja;
  };
  suivre.addEventListener("click", () => { modifierLia((e) => lia.suivre(e, { cible: c.cible, etapes })); marquer(); });
  marquer();
  carte.append(suivre);
  return carte;
}

/**
 * « À quoi ça sert ? » (Lia V3) : métiers reliés à la notion. Un clic ouvre le métier dans l'Espace Métiers et compte
 * pour le trophée Visionnaire. Les correspondances non relues sont signalées « à relire ».
 */
function carteDestination(c) {
  const metiersValides = (Array.isArray(c.metiers) ? c.metiers : [])
    .filter((m) => typeof m?.id === "string" && IDENTIFIANT_NOTION.test(m.id) && typeof m.nom === "string").slice(0, 3);
  if (!metiersValides.length) return null;
  const carte = element("section", { classe: "carte-guide carte-destination" });
  carte.append(element("h3", { cle: "guideDestination" }));
  const liste = element("ul", { classe: "destinations" });
  for (const m of metiersValides) {
    const li = element("li");
    const b = element("button", { classe: "puce puce-guide", texte: m.nom, attributs: { type: "button", "data-guide-metier": m.id } });
    b.addEventListener("click", () => void ouvrirMetierDepuisChat(m.id));
    li.append(b);
    const details = [typeof m.geste === "string" ? m.geste : null, typeof m.discipline === "string" ? m.discipline : null].filter(Boolean).join(" · ");
    if (details) li.append(element("span", { classe: "doux petit", texte: details }));
    if (m.proposition === true) li.append(element("span", { classe: "pastille pastille-proposition", cle: "guideARelire" }));
    liste.append(li);
  }
  carte.append(liste);
  return carte;
}

/**
 * Énigme et chasse aux sources (Lia V5) : choix vérifiés sur l'appareil. La chasse se joue page ouverte : ses réponses
 * restent verrouillées tant que la page citée n'a pas été ouverte (apprendre à vérifier une source). Une réussite
 * compte pour les trophées Sphinx et Détective.
 */
/** Carte « Me positionner » (ADR 0048) : cible repérée dans le message, à vérifier dans le configurateur sur l'appareil. */
function cartePositionnementChat(c) {
  const brut = c.cible && typeof c.cible === "object" ? c.cible : {};
  const cible = Object.fromEntries(Object.keys(CIBLE_VIDE()).map((k) => [k, (Array.isArray(brut[k]) ? brut[k] : [])
    .filter((x) => typeof x === "string" && /^[A-Za-z0-9][A-Za-z0-9-]{0,79}$/.test(x)).slice(0, 6)]));
  const noms = {};
  for (const type of ["metiers", "disciplines", "notions"]) {
    noms[type] = (Array.isArray(c.noms?.[type]) ? c.noms[type] : []).filter((x) => typeof x?.id === "string" && typeof x.nom === "string").slice(0, 6);
  }
  const carte = element("section", { classe: "carte-guide carte-positionnement" });
  carte.append(element("h3", { cle: "positionnementCarteChat" }));
  const libelles = libellesCible(cible, noms);
  if (libelles.length) {
    const zone = element("div", { classe: "puces" });
    zone.append(...libelles.map((l) => element("span", { classe: "pastille", texte: l })));
    carte.append(zone);
  }
  const b = element("button", { classe: "bouton petit-bouton", cle: libelles.length ? "positionnementPreparer" : "positionnementChoisirCible", attributs: { type: "button", "data-positionnement": "ouvrir" } });
  b.addEventListener("click", () => {
    if ($("#panneau-chat").classList.contains("plein-ecran") || window.matchMedia?.("(max-width: 720px)").matches) fermerChat();
    ouvrirPositionnementAvec(cible);
  });
  carte.append(b);
  return carte;
}

/** Méthode figée de correction des réponses numériques (S7, evaluations/methodes.json). */
const METHODE_NOMBRE = Object.freeze({ id: "catalogue-number", version: 1, mode: "deterministic" });

/**
 * Énigme à réponse numérique (lot G) : saisie libre d'un nombre, corrigée sur l'appareil par la méthode figée
 * `catalogue-number`. Une saisie illisible ne compte pas comme une tentative ; la saisie n'est jamais conservée.
 */
function carteEnigmeNombre(c) {
  if (!Number.isFinite(c.reponse) || typeof c.question !== "string" || typeof c.cle !== "string" || !IDENTIFIANT_NOTION.test(c.cle)
    || typeof c.notion?.titre !== "string" || (c.tolerance !== undefined && !(Number.isFinite(c.tolerance) && c.tolerance >= 0))) return null;
  const carte = element("section", { classe: "carte-guide carte-enigme", attributs: { "data-jeu-lia": c.cle } });
  carte.append(element("h3", { cle: c.duJour ? "guideEnigmeDuJour" : "guideEnigme" }), element("p", { classe: "jeu-lia-question", texte: c.question }));
  const formulaire = element("form", { classe: "jeu-lia-nombre" });
  const champ = element("input", { attributs: { type: "text", inputmode: "decimal", autocomplete: "off", maxlength: "40", "aria-label": t("guideReponseNombre") } });
  const valider = element("button", { classe: "bouton petit-bouton", cle: "guideValider", attributs: { type: "submit" } });
  formulaire.append(champ);
  if (typeof c.unite === "string") formulaire.append(element("span", { classe: "doux", texte: c.unite }));
  formulaire.append(valider);
  const retour = element("p", { classe: "jeu-lia-retour", attributs: { "aria-live": "polite" } });
  formulaire.addEventListener("submit", (e) => {
    e.preventDefault();
    const saisie = champ.value.trim();
    const r = corrigerCritere({ method: METHODE_NOMBRE }, { type: "nombre", reponse: c.reponse, tolerance: c.tolerance, fractionIrreductible: c.fractionIrreductible === true },
      { responseState: saisie ? "provided" : "empty", value: saisie });
    if (r.outcome !== "success" && r.outcome !== "failure") { retour.textContent = t("guideNombreIllisible"); return; }
    const juste = r.outcome === "success";
    champ.disabled = true; valider.disabled = true;
    champ.classList.add(juste ? "juste" : "faux");
    const attendu = `${String(c.reponse).replace(".", etat.langue === "fr" ? "," : ".")}${typeof c.unite === "string" ? ` ${c.unite}` : ""}`;
    retour.textContent = juste ? t("guideBravo") : t("guideRate", { reponse: attendu });
    if (typeof c.solution === "string") retour.textContent += ` ${c.solution}`;
    if (juste) modifierLia((x) => lia.noterReussite(x, "enigmes", c.cle));
  });
  carte.append(formulaire, retour);
  return carte;
}

function carteJeuLia(c) {
  if (c.type === "enigme" && c.format === "nombre") return carteEnigmeNombre(c);
  const enigme = c.type === "enigme";
  const choix = Array.isArray(c.choix) ? c.choix.filter((x) => typeof x === "string").slice(0, 6) : [];
  if (choix.length < 2 || choix.length !== c.choix.length || !Number.isInteger(c.bonne) || c.bonne < 0 || c.bonne >= choix.length
    || typeof c.cle !== "string" || !IDENTIFIANT_NOTION.test(c.cle) || typeof c.notion?.titre !== "string" || !IDENTIFIANT_NOTION.test(String(c.notion?.id))
    || typeof (enigme ? c.question : c.phrase) !== "string") return null;
  const carte = element("section", { classe: `carte-guide carte-${c.type}`, attributs: { "data-jeu-lia": c.cle } });
  carte.append(element("h3", { cle: enigme ? (c.duJour ? "guideEnigmeDuJour" : "guideEnigme") : (c.duJour ? "guideChasseDuJour" : "guideChasse") }));
  if (enigme) carte.append(element("p", { classe: "jeu-lia-question", texte: c.question }));
  else carte.append(element("blockquote", { classe: "jeu-lia-phrase", texte: c.phrase }), element("p", { classe: "carte-guide-etiquette", cle: "guideChasseQuestion" }));
  const reponses = element("div", { classe: "puces jeu-lia-choix", attributs: { role: "group" } });
  const retour = element("p", { classe: "jeu-lia-retour", attributs: { "aria-live": "polite" } });
  const boutons = choix.map((texte, i) => {
    const b = element("button", { classe: "puce puce-guide", texte, attributs: { type: "button", "data-choix": String(i) } });
    b.addEventListener("click", () => {
      const juste = i === c.bonne;
      for (const autre of boutons) autre.disabled = true;
      b.classList.add(juste ? "juste" : "faux");
      boutons[c.bonne].classList.add("juste");
      retour.textContent = juste ? t("guideBravo") : t("guideRate", { reponse: choix[c.bonne] });
      if (enigme && typeof c.explication === "string") retour.textContent += ` ${c.explication}`;
      if (juste) modifierLia((e) => lia.noterReussite(e, enigme ? "enigmes" : "chasses", c.cle));
    });
    return b;
  });
  reponses.append(...boutons);
  if (!enigme) {
    for (const b of boutons) b.disabled = true;
    const ouvrir = element("button", { classe: "secondaire petit-bouton", texte: t("guideChasseOuvrir", { titre: c.notion.titre }), attributs: { type: "button", "data-chasse-ouvrir": c.notion.id } });
    const verrou = element("p", { classe: "doux petit", cle: "guideChasseVerrou" });
    ouvrir.addEventListener("click", () => {
      ouvrirNotion(notionParId(c.notion.id) ?? { id: c.notion.id, titre: c.notion.titre });
      for (const b of boutons) b.disabled = false;
      verrou.remove();
    });
    carte.append(ouvrir, verrou);
  }
  carte.append(reponses, retour);
  return carte;
}

async function ouvrirMetierDepuisChat(id) {
  modifierLia((e) => lia.noterMetier(e, id));
  if ($("#panneau-chat").classList.contains("plein-ecran") || window.matchMedia?.("(max-width: 720px)").matches) fermerChat();
  naviguer("metiers");
  await ouvrirMetiers();
  if (espaceMetiers.carte?.donnees.metiers.some((m) => m.id === id) && espaceMetiers.selection?.id !== id) choisirMetiers({ type: "metier", id });
}

/** État local de Lia (module « lia » des trophées). */
const etatLia = () => lia.normaliserEtat(etat.trophees?.[lia.MODULE]?.etat);

/** Matières des notions découvertes sur l'appareil (trophée Éclaireur). */
function matieresDecouvertes() {
  return Object.keys(etat.progres?.decouvertes?.notion ?? {}).map((id) => notionParId(id)).filter(Boolean).map(matiereDe);
}

/**
 * Recalcule le module « lia » des trophées et annonce les trophées nouvellement obtenus. Le module n'existe qu'après
 * une première interaction avec Lia (source ouverte, expédition suivie) : les autres écrans gardent leur état vide.
 */
function actualiserLia(etatSuivant = etatLia(), { annoncer = true } = {}) {
  const positionnements = (etat.positionnement?.tests ?? []).filter((x) => x.termine).length;
  if (!etatSuivant.sources.length && !Object.keys(etatSuivant.expeditions).length && !etatSuivant.metiers.length
    && !etatSuivant.enigmes.length && !etatSuivant.chasses.length && !positionnements) return;
  const avant = new Set((etat.trophees[lia.MODULE]?.badges ?? []).filter((b) => b.obtenu).map((b) => b.id));
  const module = lia.instantane(etatSuivant, { acquise, matieres: matieresDecouvertes(), positionnements },
    (id) => ({ nom: t(`badge_${id}`), description: t(`badge_${id}_desc`) }));
  etat.trophees[lia.MODULE] = module;
  trophees.sauver(stockage(), etat.trophees);
  if (annoncer) for (const b of module.badges) if (b.obtenu && !avant.has(b.id)) notifier(t("badgeDebloque", { nom: b.nom }), b.icone);
  if (etat.ecran === "progression") rendreTrophees();
}

function modifierLia(transformer) {
  actualiserLia(transformer(etatLia()));
}

function referencesLlm(sources, llm) {
  const bloc = element("footer", { classe: "references-llm" });
  bloc.append(element("strong", { cle: "llmSources" }));
  bloc.append(listeSources(sources));
  // Métadonnées techniques repliées derrière un chevron : présentes (ADR 0016) sans surcharger le fil.
  const details = element("details", { classe: "details-llm" });
  details.append(element("summary", { cle: "llmDetails" }));
  const metadonnees = element("dl", { classe: "metadonnees-llm" });
  for (const [cle, valeur] of [
    ["llmModele", `${llm.fournisseur} · ${llm.modele}`],
    ["llmHarness", `${llm.harness.nom} v${llm.harness.version} · ${llm.harness.prompt}`],
    ["llmPerimetre", llm.harness.perimetre],
    ["llmAcces", t("llmAccesGratuit")],
    ["llmQuota", `${llm.quota.consommes} / ${llm.quota.limite}`]
  ]) {
    metadonnees.append(element("dt", { cle }), element("dd", { texte: valeur, ...(cle === "llmAcces" ? { cle: "llmAccesGratuit" } : {}) }));
  }

  details.append(metadonnees);
  for (const appel of llm.appels) {
    const ligne = element("p", { classe: "llm-appel" });
    ligne.append(
      element("span", { texte: `${appel.fournisseur} · ${appel.modele} · ${appel.tokensSortie} ` }),
      element("span", { cle: appel.comptage === "fournisseur" ? "llmTokensMesures" : "llmTokensReserves" })
    );
    details.append(ligne);
  }
  if (llm.repli) details.append(element("p", { cle: "llmRepli" }));
  bloc.append(details);
  return bloc;
}

function mettreAJourQuotaDiscussion({ tuteur, lia } = {}) {
  if (tuteur) etat.quotasDiscussion.tuteur = tuteur;
  if (lia) etat.quotasDiscussion.lia = lia;
  const sortie = $("#discussions-quota");
  if (!sortie) return;
  const blocs = [];
  const tokens = etat.quotasDiscussion.tuteur;
  if (Number.isSafeInteger(tokens?.limite) && Number.isSafeInteger(tokens?.restants)) {
    blocs.push(t("discussionsQuotaTokens", { restants: tokens.restants, limite: tokens.limite }));
  }
  const echanges = etat.quotasDiscussion.lia;
  if (Number.isSafeInteger(echanges?.limite) && Number.isSafeInteger(echanges?.restantes)) {
    blocs.push(t("discussionsQuotaLia", { restants: echanges.restantes, limite: echanges.limite }));
  }
  sortie.textContent = blocs.join(" · ");
  sortie.hidden = !blocs.length;
}

/** Écrans que l'assistant peut proposer d'ouvrir (liste fermée : la réponse du serveur ne choisit rien d'autre). */
const ACTIONS_ECRANS = { jeux: "navJeux", labs: "navLabs", notions: "navEducation", progression: "navProgression", badges: "mesBadges", defi: "navDefi" };

function actionsEcrans(actions) {
  // Deux actions qui mènent au même écran (notions → Éducation) n'en font qu'une.
  const vus = new Set();
  const valides = (Array.isArray(actions) ? actions : []).filter((a) => Object.hasOwn(ACTIONS_ECRANS, a))
    .filter((a) => { const cible = ACTIONS_ECRANS[a]; if (vus.has(cible)) return false; vus.add(cible); return true; }).slice(0, 3);
  if (!valides.length) return null;
  const bloc = element("div", { classe: "actions-chat" });
  for (const ecran of valides) {
    const b = element("button", { classe: "secondaire petit-bouton", cle: ACTIONS_ECRANS[ecran], attributs: { type: "button", "data-ecran-chat": ecran } });
    b.addEventListener("click", () => {
      naviguer(ecran);
      // Sur petit écran ou en plein écran, le chat couvre l'écran ouvert : on le replie.
      if ($("#panneau-chat").classList.contains("plein-ecran") || window.matchMedia?.("(max-width: 720px)").matches) fermerChat();
    });
    bloc.append(b);
  }
  return bloc;
}

/** Résumé de progression calculé sur l'appareil (le serveur ne connaît ni l'XP, ni la série, ni les trophées). */
function resumeProgression() {
  const p = etat.progres;
  if (!p) return null;
  const { niveau } = progression.niveau(p);
  const badges = p.badges.length;
  const modules = Object.keys(etat.trophees ?? {}).length;
  const liste = element("dl", { classe: "resume-progression" });
  for (const [cle, valeur] of [
    ["resumeNiveau", t("niveauLong", { n: niveau })],
    ["resumeXp", `${p.xp ?? 0} XP`],
    ["resumeSerie", t("resumeJours", { n: progression.serieCourante(p) })],
    ["resumeNotions", String(p.notions.length)],
    ["resumeBadges", `${badges} / ${progression.BADGES.length}`],
    ["resumeModules", String(modules)]
  ]) {
    const ligne = element("div");
    ligne.append(element("dt", { cle }), element("dd", { texte: valeur }));
    liste.append(ligne);
  }
  const zone = element("div", { classe: "resume-progression-zone" });
  zone.append(liste);
  const boussole = boussoleLia();
  if (boussole) zone.append(boussole);
  return zone;
}

/**
 * Boussole de Lia (V2) : notions découvertes par matière (les quatre premières) et prochaine étape conseillée par la
 * recommandation déterministe (recommandation.js). Tout est calculé sur l'appareil.
 */
function boussoleLia() {
  const parMatiere = new Map();
  for (const m of matieresDecouvertes()) parMatiere.set(m, (parMatiere.get(m) ?? 0) + 1);
  const reco = recommandationCourante();
  if (!parMatiere.size && !reco) return null;
  const bloc = element("section", { classe: "carte-guide boussole-lia" });
  bloc.append(element("h3", { cle: "guideBoussole" }));
  if (parMatiere.size) {
    const liste = element("ul", { classe: "boussole-matieres" });
    for (const [matiere, n] of [...parMatiere].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 4)) {
      liste.append(element("li", { texte: t("guideBoussoleMatiere", { matiere: t(`matiere_${matiere}`), n }) }));
    }
    bloc.append(liste);
  }
  if (reco) {
    bloc.append(element("p", { classe: "carte-guide-etiquette", cle: "guideBoussoleProchaine" }));
    const b = element("button", { classe: "puce puce-guide", texte: reco.notion.titre, attributs: { type: "button", "data-guide-notion": reco.notion.id } });
    b.addEventListener("click", () => ouvrirNotion(reco.notion));
    bloc.append(b, element("p", { classe: "doux petit", texte: texteRaison(reco.raison) }));
  }
  return bloc;
}

/**
 * Texte d'une réponse du tuteur (Lia V4) : chaque segment suivi de ses notes [1], [2] qui renvoient aux passages cités
 * dans la liste des sources. Sans segments valides, le texte brut.
 */
function texteAvecNotes(texte, segments, sources, paragraphes = false) {
  const p = element("p", { classe: "texte" });
  const notesConnues = new Set((Array.isArray(sources) ? sources : []).map((s) => s?.note).filter(Number.isSafeInteger));
  const valides = Array.isArray(segments) && segments.length && segments.every((s) => typeof s?.texte === "string" && Array.isArray(s.notes)
    && s.notes.every((n) => notesConnues.has(n)));
  if (!valides) { p.textContent = texte; return p; }
  const bloc = paragraphes ? element("div", { classe: "lia-paragraphes" }) : p;
  for (const [i, s] of segments.entries()) {
    const ligne = paragraphes ? element("p", { classe: "texte" }) : p;
    ligne.append(document.createTextNode(`${!paragraphes && i ? " " : ""}${s.texte}`));
    for (const n of s.notes.slice(0, 3)) {
      ligne.append(element("sup", { classe: "note-source", texte: `[${n}]`, attributs: { "aria-label": t("noteSource", { n }) } }));
    }
    if (paragraphes) bloc.append(ligne);
  }
  return bloc;
}

/**
 * Intervention du Modérateur (lot 5) : bulle à son nom ; pour la détresse, les numéros d'aide sont des liens d'appel.
 * Il n'intervient que si nécessaire : le reste du temps, il ne se montre pas.
 */
function ajouterModeration({ texte, ressources, intervention }) {
  const { li, bulle } = creerMessage({ agent: "moderateur" });
  li.dataset.intervention = intervention ?? "";
  bulle.append(element("p", { classe: "texte", texte }));
  const ecoute = boutonEcouter(texte);
  if (ecoute) bulle.append(ecoute);
  if (Array.isArray(ressources) && ressources.length) {
    const liste = element("ul", { classe: "ressources-aide" });
    for (const r of ressources) {
      if (!/^\d{2,5}$/.test(String(r?.numero))) continue;
      const lien = element("a", { texte: `${r.numero} · ${t(`moderateurRessource_${r.libelle}`)}`, attributs: { href: `tel:${r.numero}` } });
      const item = element("li");
      item.append(lien);
      liste.append(item);
    }
    bulle.append(liste);
  }
  defiler(li);
}

function ajouterReponse({ texte, maquette, suggestions, horsCatalogue, conversation, sources, llm, actions, resume, cartes, segments, apercu, equipeMentionnee }) {
  if (llm?.quota) mettreAJourQuotaDiscussion({ tuteur: llm.quota });
  const { li, bulle } = creerMessage();
  const noteEquipe = noteDestinataires(equipeMentionnee);
  if (noteEquipe) bulle.append(noteEquipe);
  if (conversation) li.classList.add("conversation");
  bulle.append(llm ? texteAvecNotes(texte, segments, sources) : element("p", { classe: "texte", texte }));
  const ecoute = boutonEcouter([texte, apercu?.texte].filter(Boolean).join(" "));
  if (ecoute) bulle.append(ecoute);
  if (conversation && resume === "progression") {
    const carte = resumeProgression();
    if (carte) bulle.append(carte);
  }
  if (conversation) {
    const boutons = actionsEcrans(actions);
    if (boutons) bulle.append(boutons);
  }
  if (maquette) {
    li.classList.add("maquette");
    li.dataset.maquette = maquette.id;
    const resume = apercuNotion(apercu);
    if (resume) bulle.append(resume);
    bulle.append(carteMaquette(maquette, { replie: Boolean(resume) }));
    etat.notionCourante = maquette.id;
    bulle.append(barreLia(maquette.id));
  }
  const reperes = cartesGuide(cartes);
  if (reperes) bulle.append(reperes);
  const questions = pucesValides(suggestions);
  if (horsCatalogue) li.classList.add("hors-catalogue");
  if (questions.length) ajouterRelances(bulle, questions, horsCatalogue ? "horsCatalogueTitre" : conversation ? "conversationTitre" : "relancesTitre");
  if (llm && Array.isArray(sources)) bulle.append(referencesLlm(sources, llm));
  else if (Array.isArray(sources) && sources.length) {
    const references = referencesGuide(sources);
    if (references) bulle.append(references);
  }
  defiler(li, maquette ? "start" : "end");
  return li;
}

function ajouterErreur(question) {
  const { li, bulle } = creerMessage();
  li.classList.add("erreur");
  bulle.append(element("p", { classe: "texte", cle: "erreurReseau" }));
  const bouton = element("button", { classe: "secondaire petit-bouton", cle: "reessayer", attributs: { type: "button" } });
  bouton.addEventListener("click", () => { if (!etat.envoiEnCours) { li.remove(); envoyer(question, { dejaAffichee: true }); } });
  bulle.append(bouton);
  defiler(li);
}

/* ---------- Progression : pastille, notifications, tableau ---------- */

function rafraichirPastille() {
  if (!etat.progres) return;
  const serie = progression.serieCourante(etat.progres);
  const { niveau, xpDansNiveau, xpParNiveau } = progression.niveau(etat.progres);
  $("#pastille-serie").textContent = String(serie);
  $("#pastille-niveau").textContent = t("niveauCourt", { n: niveau });
  const barre = $("#pastille-xp");
  barre.max = xpParNiveau; barre.value = xpDansNiveau;
  $("#ouvrir-progres").classList.toggle("serie-active", serie > 0);
  $("#ouvrir-progres").title = `${t("monProgres")} — ${t("niveauLong", { n: niveau })}`;
  rafraichirTableau();
}

// Les notifications s'enchaînent une à une : plusieurs succès simultanés restent lisibles.
const fileToasts = [];
let toastEnCours = false;

function notifier(texte, icone = "✨") {
  fileToasts.push({ texte, icone });
  if (!toastEnCours) afficherToastSuivant();
}

function afficherToastSuivant() {
  const suivant = fileToasts.shift();
  if (!suivant) { toastEnCours = false; return; }
  toastEnCours = true;
  const n = element("div", { classe: "toast" });
  n.append(element("span", { classe: "toast-icone", texte: suivant.icone, attributs: { "aria-hidden": "true" } }), element("span", { texte: suivant.texte }));
  $("#toasts").append(n);
  const duree = fileToasts.length ? 1800 : 2800;
  setTimeout(() => n.classList.add("sortie"), duree);
  setTimeout(() => { n.remove(); afficherToastSuivant(); }, duree + 400);
}

function animerGain(xp) {
  const pastille = $("#ouvrir-progres");
  const gain = element("span", { classe: "gain", texte: t("xpGagne", { n: xp }), attributs: { "aria-hidden": "true" } });
  pastille.append(gain);
  pastille.classList.remove("pulse");
  void pastille.offsetWidth; // relance l'animation
  pastille.classList.add("pulse");
  setTimeout(() => gain.remove(), 1300);
}

function appliquerResultat(resultat) {
  etat.progres = resultat.p;
  progression.sauver(stockage(), etat.progres);
  rafraichirPastille();
  if (resultat.xpGagne) animerGain(resultat.xpGagne);
  if (resultat.nouvelleNotion) notifier(t("nouvelleNotion"), "🧩");
  for (const b of resultat.nouveaux) notifier(t("badgeDebloque", { nom: t(`badge_${b.id}`) }), b.icone);
  if (resultat.niveauGagne) notifier(t("niveauGagne", { n: progression.niveau(etat.progres).niveau }), "⭐");
  // Synchronise si un profil enfant est actif sur l'appareil (ADR 0017).
  void synchroniserProgression();
  // Compte enfant d'une famille (ADR 0029) : bilan groupé envoyé au parent.
  planifierBilanFamille();
  if (resultat.nouvelleNotion) rendreCatalogue();
  rafraichirTableau();
}

/** Mes badges : accomplissements obtenus, les deux plus proches, puis les modules réellement lancés. */
function remplirProgres() {
  const p = etat.progres;
  const { niveau, xpDansNiveau, xpParNiveau } = progression.niveau(p);
  $("#progres-niveau-num").textContent = String(niveau);
  // Anneau d'XP (ADR 0039, lot 3) : la part du niveau en cours colore le pourtour ; le texte et <progress> restent.
  $("#progres-niveau-num").style.setProperty("--part", String(xpDansNiveau / xpParNiveau));
  $("#progres-niveau").textContent = t("niveauLong", { n: niveau });
  $("#progres-xp").max = xpParNiveau; $("#progres-xp").value = xpDansNiveau;
  $("#progres-xp-texte").textContent = t("xpAvantNiveau", { n: xpParNiveau - xpDansNiveau, m: niveau + 1 });
  $("#stat-serie-max").textContent = p.serieMax ? t("statSerieMax", { n: p.serieMax }) : "";
  $("#note-memoire").textContent = t(etat.memoire ? "progressionMemoire" : "progressionSession");
  const avancement = progression.avancementBadges(p);
  const obtenus = avancement.filter((b) => b.obtenu);
  // « À portée » : les deux badges non obtenus les plus avancés, jamais la liste complète des badges verrouillés.
  const portee = avancement.filter((b) => !b.obtenu).sort((a, b) => b.actuel / b.cible - a.actuel / a.cible).slice(0, 2);
  const ligne = (b) => {
    const li = element("li", { classe: `badge ${b.obtenu ? "obtenu" : "a-portee"}` });
    li.append(
      element("span", { classe: "badge-icone", texte: b.icone, attributs: { "aria-hidden": "true" } }),
      element("strong", { texte: t(`badge_${b.id}`) }),
      element("span", { classe: "doux petit", texte: t(`badge_${b.id}_desc`) })
    );
    if (!b.obtenu) {
      li.append(element("progress", { attributs: { max: b.cible, value: b.actuel, "aria-label": t(`badge_${b.id}`) } }),
        element("span", { classe: "doux petit", texte: `${b.actuel} / ${b.cible}` }));
    }
    return li;
  };
  $("#liste-badges").replaceChildren(...obtenus.map(ligne));
  $("#badges-obtenus-titre").hidden = !obtenus.length;
  $("#badges-portee").replaceChildren(...portee.map(ligne));
  $("#badges-portee-titre").hidden = !portee.length;
  rendreTrophees();
}

/** Trophées des modules (notions, labs, jeux) : seulement ceux que l'élève a déjà lancés sur cet appareil. */
function rendreTrophees() {
  const ouverts = new Set([...document.querySelectorAll(".trophee-module details[open]")].map((n) => n.closest("[data-trophee-module]").dataset.tropheeModule));
  const modules = Object.entries(etat.trophees);
  const obtenusModules = modules.reduce((s, [, m]) => s + m.badges.filter((b) => b.obtenu).length, 0);
  $("#trophees-resume").textContent = t("badgesResume", { n: etat.progres.badges.length + obtenusModules });
  $("#trophees-modules").hidden = !modules.length;
  const titres = { notions: "tropheesNotions", labs: "tropheesLabs", jeux: "tropheesJeux" };
  for (const genre of ["notions", "labs", "jeux"]) {
    const zone = $(`#trophees-${genre}`);
    zone.replaceChildren();
    const selection = modules.filter(([, m]) => m.genre === genre);
    const categorie = $(`[data-trophees-categorie="${genre}"]`);
    categorie.hidden = !selection.length;
    const obtenusCategorie = selection.reduce((s, [, m]) => s + m.badges.filter((b) => b.obtenu).length, 0);
    const totalCategorie = selection.reduce((s, [, m]) => s + m.badges.length, 0);
    categorie.querySelector("summary").textContent = totalCategorie
      ? `${t(titres[genre])} · ${t("tropheesBadges", { n: obtenusCategorie, m: totalCategorie })}`
      : t(titres[genre]);
    for (const [id, m] of selection) {
      const carte = element("article", { classe: "trophee-module", attributs: { "data-trophee-module": id } });
      const notion = notionParId(id);
      const labo = genre === "labs" ? etat.labs.find((l) => labos.cleTropheeLabo(l.id) === id) : null;
      carte.append(element("h4", { texte: labo ? titreLabo(labo) : id === "mini-cercle" ? t("minilabTitre") : id === lia.MODULE ? t("liaTropheesTitre") : notion?.titre ?? id.replace(/^lab-/, "") }));
      if (labo) carte.append(element("a", { classe: "lien-bouton", cle: "rouvrir", attributs: { href: labos.adresseLabo(labo.id) } }));
      if (id === "mini-cercle") carte.append(element("p", { cle: "tropheesMiniLab" }));
      if (id === lia.MODULE) carte.append(element("p", { cle: "liaTropheesDesc" }));
      carte.append(chiffresModule(m));
      if (m.etoilesTotal) carte.append(element("progress", { attributs: { max: m.etoilesTotal, value: m.etoiles, "aria-label": t("tropheesEtoiles") } }));
      const activite = activiteNotion(id);
      if (activite) carte.append(activite);
      if (m.badges.length) {
        const details = element("details");
        details.open = ouverts.has(id);
        details.append(element("summary", { texte: t("tropheesBadges", { n: m.badges.filter((b) => b.obtenu).length, m: m.badges.length }) }));
        const badges = element("ul", { classe: "badges" });
        for (const b of m.badges) {
          const li = element("li", { classe: `badge ${b.obtenu ? "obtenu" : "a-portee"}` });
          li.append(element("strong", { texte: `${b.obtenu ? `${b.icone} ` : ""}${b.nom}` }),
            element("span", { texte: b.description }),
            element("span", { classe: "doux petit", texte: b.obtenu ? t("tropheesObtenu") : `${b.actuel} / ${b.cible}` }));
          if (!b.obtenu) li.append(element("progress", { attributs: { max: b.cible, value: b.actuel, "aria-label": b.nom } }));
          badges.append(li);
        }
        details.append(badges); carte.append(details);
      }
      if (notion) {
        const reprendre = element("button", { classe: "secondaire", cle: "reprendreBouton", attributs: { type: "button" } });
        reprendre.addEventListener("click", () => ouvrirNotion(notion));
        carte.append(reprendre);
      }
      zone.append(carte);
    }
  }
}

/** Chiffres d'un module, uniquement ceux que le module a réellement transmis. */
function chiffresModule(m) {
  const chiffres = element("dl", { classe: "trophees-chiffres" });
  for (const [cle, valeur] of [
    ["tropheesXp", m.xp], ["tropheesNiveau", m.niveau], ["tropheesEtoiles", m.etoiles === undefined ? undefined : `${m.etoiles} / ${m.etoilesTotal}`],
    ["tropheesLecons", m.lecons === undefined ? undefined : `${m.lecons} / ${m.leconsTotal}`],
    ["tropheesGrades", m.grades === undefined ? undefined : `${m.grades} / ${m.gradesTotal}`],
    ["statSerie", m.serie === undefined ? undefined : progression.serieCourante(m)],
    ["tropheesRevisions", m.revisions], ["tropheesVictoires", m.victoires], ["tropheesRecord", m.record]
  ]) {
    if (valeur === undefined) continue;
    const d = element("div");
    d.append(element("dt", { texte: t(cle) }), element("dd", { texte: String(valeur) }));
    chiffres.append(d);
  }
  return chiffres;
}

/**
 * Activité d'une notion d'après le contrat d'événements (ADR 0025, issue #182) : exercices tentés et réussis, dont après
 * un indice, ouvertures, notion terminée. Des faits locaux, distincts des étoiles. La maîtrise (issue #185) en est
 * déduite par des règles déterministes (`evenements.maitriseNotion`).
 */
function activiteNotion(id) {
  const n = etat.evenements?.notions?.[id];
  const r = evenements.resumerNotion(n);
  if (!r || (!r.tentes && !r.ouvertures)) return null;
  const bloc = element("div", { classe: "trophee-activite", attributs: { "data-activite": id } });
  bloc.append(element("p", { classe: "doux petit", cle: "activiteTitre" }));
  const m = evenements.maitriseNotion(n, progression.jourLocal());
  const maitrise = element("p", { classe: `maitrise maitrise-${m.etat}`, attributs: { "data-maitrise": m.etat } });
  maitrise.append(element("strong", { texte: `${t("maitriseTitre")} : ` }), document.createTextNode(t(`maitrise-${m.etat}`)));
  if (m.revision) {
    const date = new Date(`${m.revision}T00:00:00`).toLocaleDateString(etat.langue, { day: "numeric", month: "long" });
    maitrise.append(element("span", { classe: "doux petit", texte: ` · ${t(m.etat === "a-revoir" ? "maitriseRevisionDue" : "maitriseRevision", { date })}` }));
  }
  bloc.append(maitrise);
  const liste = element("dl", { classe: "trophees-chiffres" });
  for (const [cle, valeur] of [["activiteReussis", `${r.reussis} / ${r.tentes}`], ["activiteApresIndice", r.apresIndice], ["activiteOuvertures", r.ouvertures]]) {
    if (cle !== "activiteOuvertures" && !r.tentes) continue;
    const d = element("div");
    d.append(element("dt", { texte: t(cle) }), element("dd", { texte: String(valeur) }));
    liste.append(d);
  }
  bloc.append(liste);
  if (r.termine) bloc.append(element("p", { classe: "badge obtenu", texte: `✓ ${t("activiteTerminee")}` }));
  return bloc;
}

/* ---------- Export et import de la progression en fichier (issue #189) ---------- */

/** Clé de stockage de chaque champ du fichier de progression. */
const CLES_FICHIER = {
  pseudo: profil.CLE_PSEUDO, progression: progression.CLE_STOCKAGE, trophees: trophees.CLE_STOCKAGE,
  evenements: evenements.CLE_STOCKAGE, cahiers: CLE_CAHIERS, positionnement: positionnement.CLE_STOCKAGE,
  conversations: conversations.CLE_STOCKAGE, suivi: suivi.CLE_STOCKAGE, carnet: carnetModule.CLE_STOCKAGE
};
const estObjet = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
/** Zone de stockage en mémoire qui ne contient qu'une valeur : réutilise les fonctions de chargement de chaque module. */
const zoneUnique = (cle, valeur) => ({ getItem: (k) => (k === cle ? JSON.stringify(valeur) : null), setItem: () => {} });
const NORMALISEURS_FICHIER = {
  pseudo: (v) => { const r = typeof v === "string" ? profil.validerPseudo(v) : { ok: false }; return r.ok ? r.pseudo : null; },
  progression: (v) => (estObjet(v) ? progression.charger(zoneUnique(progression.CLE_STOCKAGE, v)) : null),
  trophees: (v) => (estObjet(v) ? trophees.charger(zoneUnique(trophees.CLE_STOCKAGE, v)) : null),
  evenements: (v) => (estObjet(v) && v.v === evenements.VERSION_CONTRAT ? evenements.charger(zoneUnique(evenements.CLE_STOCKAGE, v)) : null),
  cahiers: (v) => (Array.isArray(v) ? v.slice(0, 50).map(cahierValide).filter(Boolean) : null),
  positionnement: (v) => (estObjet(v) ? positionnement.normaliser(v) : null),
  conversations: (v) => (estObjet(v) ? conversations.normaliser(v) : null),
  suivi: (v) => (estObjet(v) ? suivi.normaliser(v) : null),
  carnet: (v) => (estObjet(v) ? carnetModule.normaliser(v) : null)
};

function brancherFichierProgression() {
  const etatFichier = $("#fichier-etat"), confirmer = $("#confirmer-import"), choix = $("#importer-progression");
  let enAttente = null;
  $("#exporter-progression").addEventListener("click", () => {
    const jour = progression.jourLocal();
    const contenu = fichierProgression.exporter({ lire: (champ) => lireCle(stockage(), CLES_FICHIER[champ]), jour });
    const url = URL.createObjectURL(new Blob([fichierProgression.texteFichier(contenu)], { type: "application/json" }));
    const lien = element("a", { attributs: { href: url, download: fichierProgression.nomFichier(jour) } });
    document.body.append(lien);
    lien.click();
    lien.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    etatFichier.textContent = t("fichierExporte");
  });
  choix.addEventListener("change", async () => {
    const fichier = choix.files?.[0];
    choix.value = "";
    enAttente = null;
    confirmer.hidden = true;
    if (!fichier) return;
    const texte = fichier.size > fichierProgression.TAILLE_MAX ? null : await fichier.text();
    const lu = fichierProgression.lireFichier(texte, { normaliser: NORMALISEURS_FICHIER });
    if (!lu.ok) { etatFichier.textContent = t(`fichierErreur_${lu.erreur}`); return; }
    enAttente = lu.valeurs;
    const date = new Date(`${lu.cree}T00:00:00`).toLocaleDateString(etat.langue, { day: "numeric", month: "long", year: "numeric" });
    etatFichier.textContent = t("fichierPret", { date });
    confirmer.hidden = false;
    confirmer.focus();
  });
  confirmer.addEventListener("click", () => {
    if (!enAttente) return;
    // Remplacement complet, puis rechargement : chaque module relit son état avec ses propres contrôles. L'état en
    // mémoire est d'abord abandonné : sinon l'enregistrement du temps actif au départ de la page (« pagehide »)
    // réécrirait l'ancienne progression par-dessus celle du fichier.
    etat.progres = null;
    etat.moteur = null;
    fichierProgression.appliquer(enAttente, {
      ecrire: (champ, valeur) => ecrireCle(stockage(), CLES_FICHIER[champ], valeur),
      effacer: (champ) => effacerCle(stockage(), CLES_FICHIER[champ])
    });
    location.reload();
  });
}

function brancherTrophees() {
  // Un même cadre peut héberger plusieurs activités et être réutilisé pour un autre jeu.
  const tentativesCadres = new Map();
  const interrompre = (cadre) => {
    const actif = tentativesCadres.get(cadre);
    if (!actif) return;
    tentativesCadres.delete(cadre);
    for (const t of etat.evenements?.jeux?.[actif.jeu]?.tentatives ?? []) {
      if (actif.ids.has(t.id) && t.resultat === null) t.resultat = "abandon";
    }
    evenements.sauver(stockage(), etat.evenements);
    planifierBilanFamille();
    if (etat.ecran === "progression") rendreProgression();
  };
  new MutationObserver(() => {
    for (const [cadre, actif] of tentativesCadres) {
      if (!cadre.isConnected || !cadre.hasAttribute("src") || cadre.dataset.module !== actif.jeu) interrompre(cadre);
    }
  }).observe(document.body, { childList: true, subtree: true, attributeFilter: ["src", "data-module"] });
  window.addEventListener("message", (e) => {
    // Une iframe sandboxée a une origine opaque (« null ») : l'identité de la fenêtre fait foi.
    const cadre = [...document.querySelectorAll("iframe[data-module]")].find((c) => c.contentWindow === e.source);
    if (!cadre || e.origin !== "null" || !cadre.hasAttribute("src")) return;
    // Signal d'activité (web/signal-activite.js) : sans contenu, il prolonge seulement le temps actif.
    if (e.data?.type === "kermiclab:activite") { etat.moteur?.signal(); return; }
    if (e.data?.type === "kermiclab:idee") {
      ouvrirIdee({ ...nettoyerContexteIdee(e.data.contexte), module: cadre.dataset.module });
      return;
    }
    if (e.data?.type === "kermiclab:chat:fermer") {
      if ($("#panneau-chat").hidden || !$("#fil").contains(cadre) || document.querySelector("dialog[open]")) return;
      fermerChat({ rendreFocus: true });
      return;
    }
    const id = cadre.dataset.module;
    // Événements pédagogiques v1 (ADR 0025) et jeux v2 : poignée de main, puis événements validés et agrégés localement.
    if (e.data?.type === "kermiclab:evenements:pret") {
      if (e.data.v === suiviJeux.VERSION && e.data.notion === id && contratJeux.jeuConnu(id)) {
        interrompre(cadre);
        cadre.contentWindow.postMessage({ type: "kermiclab:evenements:ecouter", v: suiviJeux.VERSION, notion: id }, "*");
      } else if (e.data.v === evenements.VERSION_CONTRAT && e.data.notion === id) {
        cadre.contentWindow.postMessage({ type: "kermiclab:evenements:ecouter", v: evenements.VERSION_CONTRAT, notion: id }, "*");
      }
      return;
    }
    if (e.data?.type === "kermiclab:evenement") {
      if (e.data.v === suiviJeux.VERSION) {
        const ev = suiviJeux.normaliserEvenementJeu(e.data, id);
        if (!ev || etat.registre?.typeDe(id) !== "jeu") return;
        etat.evenements ??= evenements.etatInitial();
        etat.evenements.jeux = suiviJeux.enregistrerJeu(etat.evenements.jeux, ev, progression.jourLocal());
        const ids = tentativesCadres.get(cadre)?.ids ?? new Set();
        const tentatives = etat.evenements.jeux[id]?.tentatives ?? [];
        // Seules les tentatives acceptées et encore ouvertes appartiennent au cadre.
        const ouvertes = tentatives.filter((t) => t.resultat === null && (ids.has(t.id) || (ev.evenement === "demarre" && t.id === ev.tentative)));
        if (ouvertes.length) tentativesCadres.set(cadre, { jeu: id, ids: new Set(ouvertes.map((t) => t.id)) });
        else tentativesCadres.delete(cadre);
        evenements.sauver(stockage(), etat.evenements);
        planifierBilanFamille();
        if (etat.ecran === "progression") rendreProgression();
        return;
      }
      if (estJeu(id)) return;
      const ev = evenements.normaliserEvenement(e.data, id);
      if (!ev) { console.warn("evenements : message invalide", id); return; }
      const avant = etat.evenements;
      etat.evenements = evenements.enregistrer(avant, ev, progression.jourLocal(), { planifier: ProgressionJeux.planifierCarte });
      evenements.sauver(stockage(), etat.evenements);
      actualiserLia();
      // L'XP récompense l'apprentissage : exercice réussi la première fois, notion validée ou révisée.
      const gains = evenements.gainsApprentissage(avant, etat.evenements, ev);
      const resultat = progression.enregistrerApprentissage(etat.progres, gains, progression.jourLocal());
      if (resultat.xpGagne) appliquerResultat(resultat);
      // Notion validée la première fois : proposer un jeu qui la fait travailler, s'il en existe un.
      if (gains.validation === "premiere") {
        const jeu = etat.registre?.jeuxDeLaNotion(id)[0];
        if (jeu) notifier(t("jeuPourNotion", { jeu: jeu.titre }), "🎲");
      }
      if (etat.ecran === "progression") rendreProgression();
      return;
    }
    if (e.data?.module !== id) return;
    if (e.data?.type === "kermiclab:trophees:pret") {
      cadre.contentWindow.postMessage({ type: "kermiclab:trophees:charger", module: id, etat: etat.trophees[id]?.etat ?? null }, "*");
    } else if (e.data?.type === "kermiclab:trophees:progres") {
      const module = trophees.normaliser(e.data);
      if (!module) { console.warn("trophees : instantané invalide", id); return; }
      etat.trophees[id] = module;
      trophees.sauver(stockage(), etat.trophees);
      if (etat.ecran === "progression") rendreProgression();
    }
  });
}

/* ---------- Barre de navigation du catalogue ---------- */

const sansAccents = (texte) => String(texte).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

async function chargerCatalogue() {
  try {
    const r = await fetch(`${etat.config.apiUrl}/api/catalogue`);
    const notions = r.ok ? (await r.json()).notions : [];
    etat.notions = Array.isArray(notions) ? notions.filter((n) => typeof n?.id === "string" && typeof n.titre === "string") : [];
  } catch {
    etat.notions = [];
  }
  etat.catalogueEnCours = false;
  $("#catalogue-chargement").hidden = true;
  etat.registre = experiences.creerRegistre(etat.notions);
  // Matière de référence du défi généré par l'IA : la dernière ouverte dans Éducation.
  etat.matiere = lireCle(preferences(), CLE_MATIERE) || "mathematiques";
  // Migration non destructive : un jeu ouvert avant la séparation Éducation / Jeux quitte la liste des notions.
  const reclasse = progression.reclasser(etat.progres, etat.registre.typeDe);
  if (reclasse !== etat.progres) { etat.progres = reclasse; progression.sauver(stockage(), etat.progres); }
  $("#catalogue-indisponible").hidden = etat.notions.length > 0;
  etat.classe = parcours.classeValide(lireCle(preferences(), CLE_CLASSE), niveauxDuCatalogue());
  rendreCatalogue();
  rafraichirTableau();
  chargerEquipe();
  chargerSpheres();
  rendreBoussole();
  rendreCartesLabos();
  if (etat.vueLabo) rendreNotionsLabo(etat.vueLabo.labo);
}

/**
 * Agents et groupes (sprint « Lia et l'équipe », ADR 0049) : registre publié par le build (dist/agents.json), utilisé
 * par la saisie à @mentions. Sans réponse, la saisie reste un champ simple.
 */
async function chargerAgents() {
  try {
    const r = await fetch("agents.json");
    const donnees = r.ok ? await r.json() : null;
    etat.agents = Array.isArray(donnees?.agents) && Array.isArray(donnees?.groupes) ? donnees : null;
  } catch {
    etat.agents = null;
  }
  // Une mention saisie avant le chargement est reconnue dès qu'il arrive.
  for (const m of etat.saisiesMentions) m.rafraichir();
  rendreHub();
  if (etat.ecran === "conversations") rendreConversations();
}

/* ---------- Hub Lia & 12 univers (ADR 0050, lot G) ---------- */

async function chargerSpheres() {
  try {
    const r = await fetch("spheres.json");
    const d = r.ok ? await r.json() : null;
    etat.spheres = Array.isArray(d?.spheres) ? d.spheres.filter((x) => /^[a-z-]+$/.test(x.id) && /^#[0-9a-f]{6}$/i.test(x.couleur)) : [];
  } catch { etat.spheres = []; }
  rendreUnivers();
}

/** Les 12 univers : chaque bouton mène à un écran réel (et à sa section, le cas échéant). */
function rendreUnivers() {
  const grille = $("#univers-grille");
  if (!grille || !etat.spheres?.length) return;
  const liste = univers.universPour({ parent: !!familleEtat.moi?.parent, professeur: profActif() }, etat.spheres);
  grille.replaceChildren(...liste.map((u) => {
    const b = element("button", { classe: "univers", attributs: { type: "button", "data-nav": u.nav, "data-univers": u.id } });
    if (u.couleur) b.style.setProperty("--univers", u.couleur);
    b.append(element("span", { classe: "univers-num", texte: String(u.num ?? ""), attributs: { "aria-hidden": "true" } }),
      element("span", { classe: "univers-textes" }));
    b.lastChild.append(element("strong", { texte: t(`univers_${u.id}`) }), element("span", { classe: "doux petit", texte: t(`universAide_${u.id}`) }));
    if (u.ancre) b.addEventListener("click", () => requestAnimationFrame(() => document.getElementById(u.ancre)?.scrollIntoView({ block: "start" })));
    return b;
  }));
  $("#univers-accueil").hidden = false;
}

/** Équipe disponible dans la liste des discussions (ADR 0050 §8). */
function rendreHub() {
  const zone = $("#hub-equipe");
  if (!zone) return;
  const agentsDispo = (etat.agents?.agents ?? []).filter((a) => a.type === "agent" && a.mentionnable && a.active !== false).slice(0, 6);
  const groupeProfs = etat.agents?.groupes.find((g) => g.id === "professeurs");
  zone.replaceChildren(...[...agentsDispo, ...(groupeProfs ? [{ ...groupeProfs, nom: t("hubProfesseurs") }] : [])].map((a) => {
    const b = element("button", { classe: "puce hub-agent", attributs: { type: "button", "data-hub-mention": a.mention ?? a.id } });
    if (a.type === "agent") b.append(avatarAuteur(a.id));
    b.append(element("span", { texte: a.nom ?? a.id }));
    b.addEventListener("click", () => {
      $("#conversations").removeAttribute("data-liste-mobile");
      selectionnerOngletDiscussions();
      // Un agent s'ouvre en mode immersif (ADR 0050 §9) ; un groupe insère seulement sa mention.
      if (a.type === "agent") { entrerImmersion(a.id); return; }
      const champ = $("#question-accueil");
      const mention = `@${a.mention ?? a.id} `;
      if (!champ.value.includes(mention)) champ.value = `${mention}${champ.value}`.slice(0, Number(champ.maxLength) > 0 ? champ.maxLength : 500);
      champ.dispatchEvent(new Event("input", { bubbles: true }));
      champ.focus();
    });
    return b;
  }));
  $("#hub-lia").hidden = !zone.childElementCount;
}

/* ---------- Mode immersif et présentation des agents (ADR 0050 §9) ---------- */

/** Destinataires envoyés, réduits aux agents et groupes connus du registre publié (sans consultation). */
function mentionsEnvoyees(destinataires) {
  if (!Array.isArray(destinataires) || !destinataires.length || !etat.agents) return null;
  const agents = destinataires.filter((id) => etat.agents.agents.some((a) => a.id === id));
  const groupes = destinataires.filter((id) => etat.agents.groupes.some((g) => g.id === id));
  return agents.length || groupes.length ? { agents, groupes, consultes: [] } : null;
}

const ficheAgent = (id) => etat.agents?.agents.find((a) => a.id === id && a.type === "agent") ?? null;
const PRESENTATION = /\b(pr[ée]sente[- ]?toi|d[ée]cri[st][- ]?toi|qui es[- ]?tu|que sais[- ]?tu faire|tu fais quoi|tu sers [àa] quoi|who are you|introduce yourself|describe yourself|what can you do)\b/i;

/** Agent à présenter : une seule mention d'agent (ou l'agent de la vue immersive) et une demande de présentation. */
function agentAPresenter(message, destinataires) {
  if (!PRESENTATION.test(String(message ?? ""))) return null;
  const agents = (Array.isArray(destinataires) ? destinataires : []).filter((id) => ficheAgent(id));
  if (agents.length === 1) return agents[0];
  return !agents.length && etat.agentImmersif ? etat.agentImmersif : null;
}

/** Ce que l'agent dit de lui : nom, rôle, accroche de sa fiche, ce qu'on peut lui demander, ses limites. */
function textePresentation(id) {
  const fiche = ficheAgent(id);
  const { nom, detail } = libelleMention({ type: "agent", id });
  return [t("presentationIntro", { nom, role: detail }), fiche?.accroche ? t(fiche.accroche) : "", t("presentationLimite")].filter(Boolean);
}

function afficherPresentation(id, question) {
  const { li, bulle } = creerMessage({ agent: id });
  const lignes = textePresentation(id);
  for (const ligne of lignes) bulle.append(element("p", { classe: "texte", texte: ligne }));
  const suggestions = suggestionsAgent(id);
  if (suggestions.length) {
    bulle.append(element("p", { classe: "doux petit", cle: "presentationDemande" }));
    const zone = element("div", { classe: "puces" });
    for (const s of suggestions) zone.append(puceAgent(id, s));
    bulle.append(zone);
  }
  defiler(li);
  enregistrerFil(id, [{ auteur: "moi", texte: question }, { auteur: id, texte: lignes.join(" ") }]);
}

/** Questions types d'un agent (textes i18n « a|b|c »). */
const suggestionsAgent = (id) => (t(`immersionSuggestions_${id}`) || "").split("|").map((x) => x.trim()).filter((x) => x && !x.startsWith("immersionSuggestions_"));

/** Puce qui pose la question à l'agent depuis la saisie de Discussions (mention comprise). */
function puceAgent(id, texte) {
  const b = element("button", { classe: "puce", texte, attributs: { type: "button", "data-question-agent": id } });
  b.addEventListener("click", () => {
    if (etat.envoiEnCours) return;
    const fiche = ficheAgent(id);
    if (etat.ecran !== "conversations") naviguer("conversations");
    const champ = $("#question-accueil");
    champ.value = `@${fiche?.mention ?? id} ${texte}`;
    champ.dispatchEvent(new Event("input", { bubbles: true }));
    $("#formulaire-accueil").requestSubmit();
  });
  return b;
}

/** Entrer dans l'échange avec un agent : vue à son image, saisie adressée à lui. */
function entrerImmersion(id) {
  const fiche = ficheAgent(id);
  if (!fiche) return;
  etat.agentImmersif = id;
  if (etat.ecran !== "conversations") naviguer("conversations");
  $("#conversations").removeAttribute("data-liste-mobile");
  selectionnerOngletDiscussions();
  rendreImmersion();
  rendreTitreDiscussions();
  const champ = $("#question-accueil");
  if (!champ.value.startsWith(`@${fiche.mention} `)) champ.value = `@${fiche.mention} `;
  champ.dispatchEvent(new Event("input", { bubbles: true }));
  champ.focus({ preventScroll: true });
}

function quitterImmersion() {
  const fiche = ficheAgent(etat.agentImmersif);
  etat.agentImmersif = null;
  const champ = $("#question-accueil");
  if (fiche && champ.value.startsWith(`@${fiche.mention}`)) { champ.value = champ.value.slice(fiche.mention.length + 1).trimStart(); champ.dispatchEvent(new Event("input", { bubbles: true })); }
  rendreImmersion();
  rendreTitreDiscussions();
  champ.focus({ preventScroll: true });
}

function rendreImmersion() {
  const zone = $("#agent-immersif");
  if (!zone) return;
  const fiche = ficheAgent(etat.agentImmersif);
  zone.hidden = !fiche;
  $("#discussions-tete")?.classList.toggle("immersif", Boolean(fiche));
  if (!fiche) { zone.replaceChildren(); $("#question-accueil")?.setAttribute("placeholder", t("placeholder")); return; }
  const { nom, detail } = libelleMention({ type: "agent", id: fiche.id });
  const couleur = etat.spheres?.find((x) => x.id === fiche.sphere)?.couleur;
  if (couleur) $("#discussions-tete").style.setProperty("--agent-couleur", couleur);
  const tete = element("div", { classe: "agent-immersif-tete" });
  tete.append(element("img", { classe: "agent-immersif-portrait", attributs: { src: fiche.portrait, alt: "", width: "72", height: "72", decoding: "async" } }));
  const textes = element("div", { classe: "agent-immersif-textes" });
  textes.append(element("p", { classe: "sur-titre", texte: detail }), element("h3", { attributs: { id: "agent-immersif-nom" }, texte: nom }),
    ...(fiche.accroche ? [element("p", { classe: "doux", texte: t(fiche.accroche) })] : []));
  tete.append(textes);
  const quitter = element("button", { classe: "secondaire petit-bouton", cle: "immersionQuitter", attributs: { type: "button", id: "quitter-immersion" } });
  quitter.addEventListener("click", quitterImmersion);
  tete.append(quitter);
  const zonePuces = element("div", { classe: "puces" });
  for (const s of [t("immersionQuiEsTu"), ...suggestionsAgent(fiche.id)]) zonePuces.append(puceAgent(fiche.id, s));
  zone.replaceChildren(tete, zonePuces, element("p", { classe: "doux petit", cle: "presentationLimite" }));
  $("#question-accueil").setAttribute("placeholder", t("immersionPlaceholder", { nom }));
}

/* ---------- Conversations avec les agents (sprint « Lia et l'équipe », lot 6, ADR 0049) ---------- */
// Un journal sur l'appareil (web/conversations.js) : un fil par agent, chaque réponse avec sa trace d'audit. Il suit le
// choix « Se souvenir de moi » (stockage de session sinon), part dans le fichier de progression et dans « Effacer mes
// données », et ne rejoint la synchronisation chiffrée qu'après acceptation de cgu-donnees-v2.

function chargerConversations() {
  let c = conversations.charger(stockage());
  const historiques = {};
  for (const cle of clesEquipe(stockage())) {
    try { historiques[cle.slice(CLE_EQUIPE.length)] = JSON.parse(lireCle(stockage(), cle) ?? "[]"); } catch { /* illisible : ignoré */ }
  }
  // Reprise des échanges avec l'équipe professorale tenus avant l'onglet Conversations (une seule fois par fil).
  if (Object.keys(historiques).length) c = conversations.reprendreEquipe(c, historiques);
  sauverConversations(c);
}

function sauverConversations(c) {
  etat.conversations = conversations.normaliser(c);
  conversations.sauver(stockage(), etat.conversations);
  if (etat.ecran === "conversations") rendreConversations();
  rendreHub();
}

/** Ajoute des messages datés à un fil. */
function enregistrerFil(filId, messages) {
  const date = new Date().toISOString();
  // Discussions (ADR 0050 §8) : le fil qui vient d'avancer s'ouvre sous la question.
  etat.filOuvert = filId;
  $("#conversations").removeAttribute("data-nouveau");
  sauverConversations(conversations.ajouter(etat.conversations, filId, messages.map((m) => ({ ...m, date }))));
}

/** Échange du chat avec Lia (ou intervention du Modérateur), noté dans le fil « lia » avec la trace d'audit. */
function noterEchange(question, donnees) {
  if (!donnees || typeof donnees.texte !== "string") return;
  const agent = donnees.type === "moderation" ? "moderateur" : "lia";
  const texte = donnees.maquette?.titre ? `${donnees.texte} — ${donnees.maquette.titre}` : donnees.texte;
  enregistrerFil("lia", [{ auteur: "moi", texte: question }, { auteur: agent, texte, audit: conversations.auditDeReponse(donnees, { agent }) }]);
}

/** Nom affiché d'un auteur de message ou d'un fil. */
function nomAgent(id) {
  if (id === "moi") return t("vous");
  if (id === "lia") return t("assistant");
  return libelleMention({ type: "agent", id }).nom;
}

const horodatageMessage = (iso) => {
  try { return new Intl.DateTimeFormat(etat.langue, { dateStyle: "short", timeStyle: "short" }).format(new Date(iso)); } catch { return iso; }
};

/** Les sources de l'audit sont normalisées par conversations.js avant d'être affichées. */
function listeSourcesConversations(sources) {
  const liste = element("ul", { classe: "audit-sources" });
  for (const src of sources) {
    const item = element("li");
    const notion = src.id ? etat.registre.trouver(src.id) : null;
    if (notion) {
      const b = element("button", { classe: "lien-fleche", texte: src.titre ?? notion.titre, attributs: { type: "button" } });
      b.addEventListener("click", () => ouvrirNotion(notionParId(notion.id) ?? notion));
      item.append(b);
    } else if (src.type === "metier" && src.id) {
      const b = element("button", { classe: "lien-fleche", texte: src.titre ?? src.id, attributs: { type: "button" } });
      b.addEventListener("click", () => void ouvrirMetierDepuisChat(src.id));
      item.append(b);
    } else if (src.url) item.append(element("a", { texte: src.titre ?? src.url, attributs: { href: src.url, rel: "noopener noreferrer", target: "_blank" } }));
    else item.textContent = src.titre ?? src.id;
    liste.append(item);
  }
  return liste;
}

function rendreRessourcesDiscussions(fil) {
  const zone = $("#discussions-ressources-corps");
  const sources = new Map();
  for (const message of [...(fil?.messages ?? [])].reverse()) {
    for (const source of message.audit?.sources ?? []) {
      const cle = source.id ? `${source.type}:${source.id}` : source.url;
      if (!sources.has(cle)) sources.set(cle, source);
    }
  }
  if (!sources.size) {
    zone.replaceChildren(element("p", { classe: "doux", cle: "discussionsRessourcesVides" }));
    return;
  }
  const liste = listeSourcesConversations(sources.values());
  liste.classList.add("discussions-sources");
  zone.replaceChildren(liste);
}

function selectionnerOngletDiscussions(onglet = $("#discussions-onglet-echange"), { focus = false } = {}) {
  for (const bouton of [$("#discussions-onglet-echange"), $("#discussions-onglet-ressources")]) {
    const actif = bouton === onglet;
    bouton.setAttribute("aria-selected", String(actif));
    bouton.tabIndex = actif ? 0 : -1;
    document.getElementById(bouton.getAttribute("aria-controls")).hidden = !actif;
  }
  if (focus) onglet.focus({ preventScroll: true });
}

function brancherOngletsDiscussions() {
  const onglets = [$("#discussions-onglet-echange"), $("#discussions-onglet-ressources")];
  for (const [index, onglet] of onglets.entries()) {
    onglet.addEventListener("click", () => selectionnerOngletDiscussions(onglet));
    onglet.addEventListener("keydown", (e) => {
      const suivant = { ArrowLeft: 1 - index, ArrowRight: 1 - index, Home: 0, End: 1 }[e.key];
      if (!Number.isInteger(suivant)) return;
      e.preventDefault();
      selectionnerOngletDiscussions(onglets[suivant], { focus: true });
    });
  }
}

/** Détail d'audit d'une réponse, replié : agent, type, sources, modèle, consultations, modération, quota. */
function detailAudit(audit, date) {
  const details = element("details", { classe: "audit" });
  details.append(element("summary", { cle: "conversationsAudit" }));
  const dl = element("dl");
  const ligne = (cle, valeur) => {
    if (valeur === undefined || valeur === null || valeur === "" || (Array.isArray(valeur) && !valeur.length)) return;
    dl.append(element("dt", { cle }));
    const dd = element("dd");
    if (valeur instanceof Node) dd.append(valeur); else dd.textContent = Array.isArray(valeur) ? valeur.join(", ") : String(valeur);
    dl.append(dd);
  };
  ligne("conversationsAuditAgent", nomAgent(audit.agent));
  ligne("conversationsAuditDate", horodatageMessage(date));
  ligne("conversationsAuditType", t(`conversationsType_${audit.type}`));
  if (audit.sources.length) ligne("conversationsAuditSources", listeSourcesConversations(audit.sources));
  ligne("conversationsAuditDestinataires", audit.destinataires.map((id) => `@${id}`));
  ligne("conversationsAuditConsultes", audit.consultes.map(nomAgent));
  ligne("conversationsAuditModeration", audit.moderation ? t(`conversationsModeration_${audit.moderation}`) : null);
  ligne("conversationsAuditModele", audit.llm ? [audit.llm.modele, audit.llm.fournisseur].filter(Boolean).join(" · ") : t("conversationsSansIa"));
  ligne("conversationsAuditHarness", audit.llm?.harness);
  ligne("conversationsAuditPseudonymisation", audit.llm && Number.isInteger(audit.llm.remplacements) ? t("conversationsRemplacements", { n: audit.llm.remplacements }) : null);
  ligne("conversationsAuditQuota", audit.quotaRestant ?? null);
  details.append(dl);
  return details;
}

function avatarAuteur(id) {
  if (id === "lia") return avatarLia();
  const portrait = libelleMention({ type: "agent", id }).portrait;
  return portrait ? element("img", { classe: "avatar avatar-agent", attributs: { src: portrait, alt: "", width: "32", height: "32", decoding: "async" } }) : element("span", { classe: "avatar" });
}

function rendreTitreDiscussions() {
  const agent = etat.agentImmersif || etat.filOuvert || "lia";
  $("#discussions-avatar").replaceChildren(avatarAuteur(agent));
  $("#question-accueil-titre").textContent = agent !== "lia"
    ? nomAgent(agent)
    : etat.filOuvert ? t("discussionsLiaEquipe") : t("questionAccueilTitre");
}

/** Continuer un fil : Lia dans le chat ; un autre agent, dans le chat avec sa mention prête. */
function continuerFil(id) {
  // Dans Discussions (ADR 0050 §8), la saisie est au centre : on y reste au lieu d'ouvrir le chat flottant.
  const ici = etat.ecran === "conversations";
  // Un agent (pas Lia ni un professeur) : échange immersif dans Discussions (ADR 0050 §9).
  if (ficheAgent(id) && id !== "lia") { entrerImmersion(id); return; }
  if (!ici) ouvrirChat();
  const champ = $(ici ? "#question-accueil" : "#question");
  if (id === "lia") { if (ici) champ.focus(); return; }
  const fiche = etat.agents?.agents.find((a) => a.id === id);
  if (fiche?.mentionnable && champ) {
    champ.value = `@${fiche.mention} `;
    champ.dispatchEvent(new Event("input", { bubbles: true }));
    champ.focus();
  }
}

/** Messagerie : liste des fils, historique consultable et conversation active. */
function rendreConversations() {
  const corps = $("#conversations-corps");
  if (!corps) return;
  const fils = conversations.resume(etat.conversations);
  if (!$("#conversations").hasAttribute("data-nouveau") && !fils.some((f) => f.id === etat.filOuvert)) {
    etat.filOuvert = fils[0]?.id ?? null;
  }
  rendreTitreDiscussions();
  const epingles = element("ul", { classe: "fils-liste", attributs: { "aria-label": t("discussionsEpinglees") } });
  const recents = element("ul", { classe: "fils-liste", attributs: { "aria-label": t("discussionsRecentes") } });
  for (const f of fils) {
    const item = element("li");
    const b = element("button", { classe: "fil-entree", attributs: { type: "button", "aria-current": String(f.id === etat.filOuvert), "data-fil": f.id } });
    const textes = element("span", { classe: "fil-textes" });
    const date = new Date(f.date);
    const optionsDate = progression.jourLocal(date) === progression.jourLocal() ? { hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short" };
    textes.append(element("strong", { texte: nomAgent(f.id) }),
      element("time", { classe: "doux", texte: date.toLocaleString(etat.langue, optionsDate), attributs: { datetime: f.date, title: horodatageMessage(f.date) } }),
      element("span", { classe: "doux petit fil-dernier-message", texte: `${f.auteur === "moi" ? `${t("vous")} : ` : ""}${f.apercu}` }));
    b.append(avatarAuteur(f.id), textes);
    b.addEventListener("click", () => {
      if (etat.agentImmersif) quitterImmersion();
      etat.filOuvert = f.id;
      $("#conversations").removeAttribute("data-nouveau");
      $("#conversations").removeAttribute("data-liste-mobile");
      $("#conversations").setAttribute("data-archive", "");
      selectionnerOngletDiscussions();
      rendreConversations();
      $("#question-accueil-titre").focus({ preventScroll: true });
    });
    item.append(b);
    (f.id === "lia" ? epingles : recents).append(item);
  }
  const detail = element("section", { classe: "fil-detail", attributs: { "aria-live": "polite" } });
  const fil = etat.conversations.fils.find((f) => f.id === etat.filOuvert);
  rendreRessourcesDiscussions(fil);
  if (!fil) {
    detail.append(element("p", { classe: "doux", cle: "discussionsNouvelleInvite" }));
  } else {
    const entete = element("div", { classe: "fil-entete" });
    entete.append(avatarAuteur(fil.id), element("h3", { texte: nomAgent(fil.id) }));
    const continuer = element("button", { classe: "bouton petit-bouton", cle: "conversationsContinuer", attributs: { type: "button" } });
    continuer.addEventListener("click", () => continuerFil(fil.id));
    const effacer = element("button", { classe: "secondaire petit-bouton", cle: "conversationsEffacerFil", attributs: { type: "button", id: "conversations-effacer-fil" } });
    effacer.addEventListener("click", () => {
      if (effacer.dataset.confirmer !== "1") { effacer.dataset.confirmer = "1"; effacer.textContent = t("conversationsConfirmer"); return; }
      if (fil.id.startsWith("prof-")) effacerCle(stockage(), CLE_EQUIPE + fil.id);
      sauverConversations(conversations.effacerFil(etat.conversations, fil.id));
    });
    entete.append(continuer, effacer);
    const messages = element("ol", { classe: "fil-messages" });
    for (const m of fil.messages) {
      const li = element("li", { classe: `message ${m.auteur === "moi" ? "moi" : "assistant"} agent-${m.auteur}` });
      if (m.auteur !== "moi") li.append(avatarAuteur(m.auteur));
      const bulle = element("div", { classe: "bulle" });
      bulle.append(element("span", { classe: "auteur", texte: nomAgent(m.auteur) }), paragrapheDiscussion(m.texte),
        element("time", { classe: "doux petit", texte: horodatageMessage(m.date), attributs: { datetime: m.date } }));
      if (m.audit) bulle.append(detailAudit(m.audit, m.date));
      li.append(bulle);
      messages.append(li);
    }
    detail.append(entete, messages);
  }
  const groupes = [[epingles, "discussionsEpinglees"], [recents, "discussionsRecentes"]]
    .filter(([liste]) => liste.childElementCount)
    .map(([liste, cle]) => {
      const groupe = element("section", { classe: "fils-groupe" });
      groupe.append(element("h3", { cle }), liste);
      return groupe;
    });
  if (!groupes.length) groupes.push(element("p", { classe: "doux petit", cle: "discussionsFilsVides" }));
  corps.replaceChildren(...groupes, blocDonneesConversations());
  const historique = $("#messagerie-historique");
  if (fil) {
    const panneau = element("details", { classe: "messagerie-archive" });
    if ($("#conversations").hasAttribute("data-archive") || $("#fil-accueil").hidden) panneau.open = true;
    panneau.append(element("summary", { cle: "conversationsHistorique" }), detail);
    historique.replaceChildren(panneau);
  } else historique.replaceChildren(detail);
}

/** Export du journal, effacement complet et consentement à la synchronisation (cgu-donnees-v2). */
function blocDonneesConversations() {
  const bloc = element("details", { classe: "conversations-donnees" });
  bloc.append(element("summary", { cle: "conversationsDonneesTitre" }), element("p", { cle: "conversationsDonneesLocal" }), element("p", { cle: "conversationsCgu" }),
    element("p", { classe: "doux petit", cle: "positionnementMineurs" }));
  const actions = element("div", { classe: "actions-ligne" });
  const exporter = element("button", { classe: "secondaire", cle: "conversationsExporter", attributs: { type: "button", id: "conversations-exporter" } });
  exporter.addEventListener("click", () => telechargerTexte(JSON.stringify(conversations.exporter(etat.conversations), null, 2), `kermiclab-conversations-${progression.jourLocal()}.json`, "application/json"));
  const tout = element("button", { classe: "danger", cle: "conversationsEffacerTout", attributs: { type: "button", id: "conversations-effacer-tout" } });
  tout.addEventListener("click", () => {
    if (tout.dataset.confirmer !== "1") { tout.dataset.confirmer = "1"; tout.textContent = t("conversationsConfirmer"); return; }
    for (const cle of clesEquipe(stockage())) effacerCle(stockage(), cle);
    sauverConversations(conversations.effacerTout(etat.conversations));
  });
  actions.append(exporter, tout);
  const c = etat.conversations.consentement;
  const etiquette = element("label", { classe: "case-memoire" });
  const caseSynchro = element("input", { attributs: { type: "checkbox", id: "conversations-synchro" } });
  caseSynchro.checked = c.synchro;
  const etatConsentement = element("p", { classe: "doux petit", texte: t(c.synchro ? "conversationsSynchroOui" : "conversationsSynchroNon"), attributs: { "aria-live": "polite" } });
  caseSynchro.addEventListener("change", () => {
    etat.conversations = caseSynchro.checked
      ? conversations.consentir(etat.conversations, { synchro: true, jour: progression.jourLocal() })
      : conversations.retirerSynchro(etat.conversations);
    conversations.sauver(stockage(), etat.conversations);
    etatConsentement.textContent = t(caseSynchro.checked ? "conversationsSynchroOui" : "conversationsSynchroNon");
  });
  etiquette.append(caseSynchro, element("span", { cle: "conversationsSynchroLabel" }));
  // Lot 9 : partage de la progression avec les agents (identifiants publics, jamais conservés par le serveur).
  const partage = element("label", { classe: "case-memoire" });
  const casePartage = element("input", { attributs: { type: "checkbox", id: "conversations-partage-progression" } });
  casePartage.checked = partageProgression();
  casePartage.addEventListener("change", () => ecrireCle(preferences(), progressionAgents.CLE_PARTAGE, String(casePartage.checked)));
  partage.append(casePartage, element("span", { cle: "conversationsPartageProgression" }));
  bloc.append(actions, etiquette, etatConsentement, partage, element("p", { classe: "doux petit", cle: "conversationsPartageAide" }));
  return bloc;
}

/* ---------- Lia orchestratrice (sprint « Lia et l'équipe », lot 3, ADR 0049) ---------- */

/** Ne pas réutiliser le contexte entre deux sessions ou après avoir coupé l'IA. */
function contexteLiaCourant() {
  const jeton = jetonCompte();
  if (!jeton || !etat.llmActif || etat.contexteLia?.jeton !== jeton) etat.contexteLia = null;
  if (!jeton || !etat.llmActif || etat.filResumeLia?.jeton !== jeton) etat.filResumeLia = null;
  return etat.contexteLia;
}

/** Lia peut-elle répondre avec l'IA pour ce visiteur : service ouvert, compte local connecté, « Utiliser l'IA » coché ? */
const liaIaPossible = () => etat.liaIa?.ia === true && etat.llmActif === true && Boolean(jetonCompte());

/** Historique éphémère, borné et séparé du journal de conversation. */
function retenirTourResumeLia(jeton, question, { etatTour, reponse = "", notion = null }) {
  if (!jeton || jeton !== jetonCompte() || !etat.llmActif || !question.trim() || actionDeFilLia(question)) return;
  const tours = etat.filResumeLia?.jeton === jeton ? etat.filResumeLia.tours : [];
  etat.filResumeLia = { jeton, tours: [...tours, {
    etat: etatTour, notion, question: question.slice(0, MAX_CARACTERES_TOUR_LIA),
    reponse: reponse.slice(0, MAX_CARACTERES_TOUR_LIA)
  }].slice(-MAX_TOURS_RESUME_LIA) };
}

/**
 * Question envoyée à Lia (POST /api/lia, jeton du compte local) : la réponse si elle est exploitable, sinon null et le
 * chat garde sa réponse sans IA (abonnement requis, quota, service indisponible, aucune source).
 */
async function demanderLia(message, destinataires, mentionSeule = false) {
  const jeton = jetonCompte();
  const contexte = contexteLiaCourant();
  const relance = Boolean(!mentionSeule && contexte?.tours.length && relanceLia(message));
  const actionFil = !mentionSeule ? actionDeFilLia(message) : null;
  const toursResume = etat.filResumeLia?.tours ?? [];
  const notion = mentionSeule ? contexte?.notion : (relance || actionFil) && contexte?.notion ? contexte.notion : etat.notionCourante;
  try {
    const r = await fetch(urlApi("/api/lia"), {
      // Recette sous Access : cookies même origine seulement ; aucun cookie vers l'API sur une autre origine.
      method: "POST", credentials: "same-origin", cache: "no-store",
      headers: { "content-type": "application/json", authorization: `Bearer ${jeton}` },
      body: JSON.stringify({ message, langue: etat.langue, rechercheWeb: actionFil === "web",
        ...(actionFil === "resume" ? { historiqueResume: toursResume.map(({ question, reponse, etat }) => ({ question, reponse, etat })),
          notionsResume: [...new Set(toursResume.filter((tour) => tour.etat !== "ouvert").map((tour) => tour.notion).filter(Boolean))] } : {}),
        ...(Array.isArray(destinataires) && destinataires.length ? { destinataires } : {}),
        ...(mentionSeule ? { mentionSeule: true } : {}),
        ...progressionAPartager(),
        ...(typeof notion === "string" && IDENTIFIANT_NOTION.test(notion) ? { notion } : {}),
        ...(relance && contexte.tours.length ? { historique: contexte.tours } : {}),
        ...(!mentionSeule && labRecent() ? { lab: labRecent() } : {}) })
    });
    const donnees = await r.json().catch(() => null);
    // Raison d'un refus (abonnement requis, quota…), pour l'expliquer au lieu de répondre seule sans le dire.
    etat.liaDerniereErreur = !r.ok || !donnees ? donnees?.erreur ?? "indisponible" : donnees.erreur ?? null;
    if (!r.ok || !donnees || donnees.erreur) return null;
    if (actionFil !== "resume" && donnees.type === "lia" && typeof donnees.texte === "string" && jeton && jeton === jetonCompte() && etat.llmActif) {
      const notionRetournee = typeof donnees.notion === "string" && IDENTIFIANT_NOTION.test(donnees.notion) ? donnees.notion : null;
      etat.contexteLia = {
        jeton,
        notion: notionRetournee,
        tours: mentionSeule ? (notionRetournee === contexte?.notion ? contexte?.tours ?? [] : [])
          : [...(relance && notionRetournee === contexte.notion ? contexte.tours : []), {
          question: message.slice(0, MAX_CARACTERES_TOUR_LIA), reponse: donnees.texte.slice(0, MAX_CARACTERES_TOUR_LIA)
        }].slice(-MAX_TOURS_LIA)
      };
      if (!mentionSeule && !actionFil) retenirTourResumeLia(jeton, message, {
        etatTour: "traite", notion: notionRetournee, reponse: donnees.texte
      });
    } else if (donnees.type !== "recherche-web") {
      if (jeton === jetonCompte() && (!actionFil || donnees.type === "moderation")) etat.contexteLia = null;
      if (!mentionSeule && !actionFil && ["lia-repli", "lia-sans-source"].includes(donnees.code)) {
        retenirTourResumeLia(jeton, message, { etatTour: "ouvert" });
      }
    }
    if (mentionSeule || jeton !== jetonCompte() || (!etat.llmActif && donnees.type !== "recherche-web")) {
      delete donnees.complementV2;
      delete donnees.sourcesWeb;
    } else if (actionFil === "web") donnees.rechercheWebDemandee = true;
    return ["lia", "moderation", "recherche-web"].includes(donnees.type) || ["lia-repli", "lia-sans-source"].includes(donnees.code) ? donnees : null;
  } catch {
    etat.liaDerniereErreur = "reseau";
    return null;
  }
}

/**
 * Pourquoi Lia n'a pas pu consulter l'agent mentionné (ADR 0050 §9) : la vraie raison et l'écran qui la règle,
 * au lieu d'un « bientôt » trompeur depuis l'activation des agents.
 */
function raisonSansAgent() {
  if (!etat.liaIa?.ia) return { cle: "mentionsRaison_indisponible" };
  if (!etat.llmActif) return { cle: "mentionsRaison_ia", nav: "profil", bouton: "mentionsAction_ia" };
  if (!jetonCompte()) return { cle: "mentionsRaison_connexion", nav: "compte", bouton: "mentionsAction_connexion" };
  if (etat.liaDerniereErreur === "abonnement-requis") return { cle: "mentionsRaison_offre", nav: "compte", bouton: "mentionsAction_offre" };
  if (etat.liaDerniereErreur === "quota") return { cle: "mentionsRaison_quota" };
  if (etat.liaDerniereErreur === "echange-en-cours") return { cle: "mentionsRaison_echangeEnCours" };
  return { cle: "mentionsRaison_indisponible" };
}

/* ---------- Progression partagée avec les agents et Mon suivi (lot 9) ---------- */

/** Partage activé (par défaut) ? Réglage de l'appareil, dans « Mes conversations ». */
const partageProgression = () => lireCle(preferences(), progressionAgents.CLE_PARTAGE) !== "false";

/**
 * Résumé de la progression joint à une question pour un agent : identifiants publics seulement (notions maîtrisées,
 * en cours, à revoir, dernier test de positionnement, expéditions et métiers suivis). Rien si le partage est coupé.
 */
function progressionAPartager() {
  if (!partageProgression()) return {};
  const jour = progression.jourLocal();
  const notionsSuivies = etat.evenements?.notions ?? {};
  const dernier = [...(etat.positionnement?.tests ?? [])].filter((x) => x.termine).at(-1);
  const resume = progressionAgents.resumeProgression({
    notions: Object.keys(notionsSuivies), maitrise: (id) => evenements.maitriseNotion(notionsSuivies[id], jour).etat,
    decouvertes: Object.keys(etat.progres?.decouvertes?.notion ?? {}).reverse(),
    dernierTest: dernier ? positionnement.classer(dernier, posi.banque ?? null).notions : null,
    lia: etatLia(), serie: etat.progres ? progression.serieCourante(etat.progres) : 0, niveau: etat.progres ? progression.niveau(etat.progres).niveau : 1,
    // Carnet d'orientation (ADR 0050 §9) : choix guidés et métiers suivis ; les notes restent sur l'appareil.
    carnet: etat.carnet, metiersSuivis: metiersSuivis()
  });
  return progressionAgents.resumeVide(resume) ? {} : { progression: resume };
}

function sauverSuivi(e) {
  etat.suivi = suivi.normaliser(e);
  suivi.sauver(stockage(), etat.suivi);
  rendreMonCap();
}

/** Libellé d'une action de suivi : « Revoir « Les fractions » », « Objectif : … », « Suivre le métier … ». */
function libelleAction(a) {
  if (a.type === "objectif") return t("suiviObjectif", { texte: a.texte });
  if (a.type === "metier") return t("suiviMetier", { nom: a.texte || String(a.id).replace(/-/g, " ") });
  return t(a.type === "plan" ? "suiviPlan" : "suiviRevoir", { titre: notionParId(a.id)?.titre ?? a.id });
}

/** Carte « Ajouter à mon suivi ? » : chaque action proposée s'ajoute (ou s'annule) d'un clic, notée au journal. */
function carteActionsSuivi(actions, agent, sources = []) {
  // Un métier proposé prend le nom de sa fiche citée.
  const noms = new Map((Array.isArray(sources) ? sources : []).filter((x) => x?.type === "metier").map((x) => [x.id, x.titre]));
  const valides = (Array.isArray(actions) ? actions : []).filter((a) => progressionAgents.TYPES_ACTION.includes(a?.type)).slice(0, progressionAgents.MAX_ACTIONS)
    .map((a) => (a.type === "metier" && !a.texte && noms.has(a.id) ? { ...a, texte: noms.get(a.id) } : a));
  if (!valides.length) return null;
  const bloc = element("section", { classe: "actions-suivi", attributs: { "aria-label": t("suiviProposer") } });
  bloc.append(element("h3", { classe: "avis-titre", cle: "suiviProposer" }));
  const liste = element("ul");
  for (const a of valides) {
    const li = element("li");
    const bouton = element("button", { classe: "secondaire petit-bouton", attributs: { type: "button", "data-action-suivi": `${a.type}:${a.id}` } });
    const majBouton = () => {
      const suivie = suivi.estSuivie(etat.suivi, a);
      bouton.textContent = t(suivie ? "suiviAnnuler" : "suiviAjouter");
      bouton.setAttribute("aria-pressed", String(suivie));
    };
    bouton.addEventListener("click", () => {
      const ajout = !suivi.estSuivie(etat.suivi, a);
      sauverSuivi(ajout ? suivi.accepter(etat.suivi, a, { agent, jour: progression.jourLocal() }) : suivi.retirer(etat.suivi, a));
      enregistrerFil("lia", [{ auteur: "moi", texte: t(ajout ? "suiviJournalAjout" : "suiviJournalRetrait", { action: libelleAction(a) }) }]);
      majBouton();
    });
    majBouton();
    li.append(element("span", { texte: libelleAction(a) }), bouton);
    liste.append(li);
  }
  bloc.append(liste, element("p", { classe: "doux petit", cle: "suiviJamaisValider" }));
  return bloc;
}

const CLARIFICATIONS_LIA = new Map([
  ["orientation", "liaClarifierAvenir"], ["metier", "liaClarifierMetier"], ["accessibilite", "liaClarifierAccessibilite"],
  ["projet", "liaClarifierProjet"], ["lab", "liaClarifierLab"]
]);

function cleRepliLia(donnees) {
  if (donnees.code === "lia-sans-source") {
    if (donnees.questionsOuvertes?.length) return "liaResumeAucunSujetTraite";
    return CLARIFICATIONS_LIA.get(donnees.clarification)
      ?? (donnees.rappelOrientation ? "liaClarifierAvenir" : "liaClarifierSujet");
  }
  return donnees.code === "lia-hors-perimetre" ? "liaHorsPerimetre" : "liaRepli";
}

/** Réponse de Lia : journalisée dans le fil « lia », puis affichée (Modérateur dans sa bulle). */
function afficherReponseLia(question, donnees) {
  if (donnees.type === "recherche-web") {
    const { li, bulle } = creerMessage();
    li.classList.add("reponse-lia", "reponse-recherche-web");
    const web = rendreSourcesWeb(donnees.sourcesWeb);
    bulle.append(element("p", { classe: "texte", cle: web ? "rechercheWebLiensPourCeTour" : "rechercheWebAucunLienTour" }));
    if (web) bulle.append(web);
    const complement = rendreComplementWebV2(donnees.complementV2);
    if (complement) bulle.append(complement);
    defiler(li);
    return;
  }
  if (donnees.quota) mettreAJourQuotaDiscussion({ lia: donnees.quota });
  if (donnees.llm?.quota) mettreAJourQuotaDiscussion({ tuteur: donnees.llm.quota });
  noterEchange(question, { ...donnees, texte: donnees.texte ?? t(cleRepliLia(donnees)) });
  if (donnees.type === "moderation") { ajouterModeration(donnees); return; }
  ajouterReponseLia(donnees);
  appliquerResultat(progression.enregistrerQuestion(etat.progres));
}

/** Sources d'une réponse de Lia : pages (liens), fiches métiers (Espace Métiers), avis (nom de l'agent), données ouvertes. */
function sourcesLia(sources) {
  const liste = element("ul", { classe: "sources-lia" });
  for (const s of Array.isArray(sources) ? sources : []) {
    if (s?.type === "avis" || s?.type === "metier") {
      const ligne = element("li");
      if (Number.isSafeInteger(s.note)) ligne.append(element("span", { classe: "numero-source", texte: `[${s.note}] ` }));
      if (s.type === "metier" && IDENTIFIANT_NOTION.test(String(s.id))) {
        const b = element("button", { classe: "lien-fleche", texte: s.titre, attributs: { type: "button", "data-guide-metier": s.id } });
        b.addEventListener("click", () => void ouvrirMetierDepuisChat(s.id));
        ligne.append(b);
      } else ligne.append(element("strong", { texte: t("liaAvisDe", { nom: s.titre }) }));
      ligne.append(element("span", { classe: "source-description", texte: s.type === "metier" ? s.description : "" }));
      liste.append(ligne);
    } else if (urlSource(s)) {
      liste.append(...listeSources([s]).children);
    }
  }
  return liste;
}

/**
 * Réponse de Lia après consultation (présentation immersive) : sa réponse annotée [1] [2], puis « Lia a consulté » avec
 * l'avatar, le nom et l'avis cité de chaque agent, le rappel d'orientation, les sources et le détail technique replié.
 */
function ajouterReponseLia(donnees) {
  const { li, bulle } = creerMessage();
  li.classList.add("reponse-lia");
  const repli = donnees.type !== "lia";
  const ouvertes = (Array.isArray(donnees.questionsOuvertes) ? donnees.questionsOuvertes : [])
    .filter((question) => typeof question === "string" && question.length <= MAX_CARACTERES_TOUR_LIA).slice(0, MAX_TOURS_RESUME_LIA);
  bulle.append(repli ? element("p", { classe: "texte", cle: cleRepliLia(donnees) })
    : texteAvecNotes(donnees.texte, donnees.segments, donnees.sources, true));
  if (ouvertes.length) {
    const bloc = element("section", { classe: "avis-equipe recap-questions-ouvertes", attributs: { "aria-label": t("liaResumeQuestionsOuvertes") } });
    const liste = element("ul");
    for (const question of ouvertes) liste.append(element("li", { texte: question }));
    bloc.append(element("h3", { classe: "avis-titre", cle: "liaResumeQuestionsOuvertes" }), liste);
    bulle.append(bloc);
  }
  const complement = repli ? null : rendreComplementWebV2(donnees.complementV2);
  if (complement) bulle.append(complement);
  const ecoute = repli ? null : boutonEcouter(donnees.texte);
  if (ecoute) bulle.append(ecoute);
  const consultes = new Set(Array.isArray(donnees.destinataires?.consultes) ? donnees.destinataires.consultes : []);
  const vus = new Set();
  const avis = (Array.isArray(donnees.avis) ? donnees.avis : []).filter((a) => {
    if (!consultes.has(a?.agent) || vus.has(a.agent) || typeof a.texte !== "string") return false;
    vus.add(a.agent);
    return true;
  });
  if (avis.length) {
    const bloc = element("section", { classe: "avis-equipe", attributs: { "aria-label": t("liaConsultations") } });
    bloc.append(element("h3", { classe: "avis-titre", cle: "liaConsultations" }));
    const notes = new Map((donnees.sources ?? []).filter((s) => s?.type === "avis").map((s) => [s.id, s.note]));
    const grille = element("div", { classe: "avis-grille" });
    for (const a of avis) {
      const figure = element("figure", { classe: "avis-agent", attributs: { "data-agent": a.agent } });
      figure.append(avatarAuteur(a.agent));
      const corps = element("div");
      const legende = element("figcaption");
      legende.append(element("strong", { texte: libelleMention({ type: "agent", id: a.agent }).nom || a.nom }));
      if (notes.has(a.id)) legende.append(element("span", { classe: "numero-source", texte: ` [${notes.get(a.id)}]` }));
      corps.append(legende, element("blockquote", { texte: a.texte }));
      figure.append(corps);
      grille.append(figure);
    }
    bloc.append(grille);
    bulle.append(bloc);
  }
  const horsPerimetre = donnees.destinataires?.horsPerimetre ?? [];
  if (horsPerimetre.length) {
    bulle.append(element("p", { classe: "doux petit", texte: t("liaAgentHorsPerimetre", {
      noms: horsPerimetre.map((id) => libelleMention({ type: "agent", id }).nom).join(", ")
    }) }));
  }
  if (donnees.code === "lia-sans-source" && !ouvertes.length) {
    bulle.append(element("p", { classe: "doux petit", cle: "liaConsultationSansSource" }));
  }
  const redirections = (Array.isArray(donnees.redirections) ? donnees.redirections : []).filter((id) => ficheAgent(id)).slice(0, 2);
  if (redirections.length) {
    const bloc = element("div", { classe: "puces", attributs: { "aria-label": t("liaRedirectionTitre") } });
    for (const id of redirections) bloc.append(element("button", {
      classe: "puce", texte: t(`liaRedirection_${id}`), attributs: { type: "button", "data-redirection-agent": id }
    }));
    bloc.addEventListener("click", (e) => {
      const id = e.target.closest("[data-redirection-agent]")?.dataset.redirectionAgent;
      if (id) {
        etat.agentImmersif = id;
        rendreImmersion();
        const fiche = ficheAgent(id);
        const champ = $("#question-accueil").getClientRects().length > 0 ? $("#question-accueil") : $("#question");
        champ.value = `@${fiche.mention} `;
        champ.dispatchEvent(new Event("input", { bubbles: true }));
        champ.focus();
      }
    });
    bulle.append(element("p", { classe: "puces-titre", cle: "liaRedirectionTitre" }), bloc);
  }
  if (donnees.rappelOrientation) bulle.append(element("p", { classe: "rappel-orientation", cle: "liaRappelOrientation" }));
  const actionsSuivi = carteActionsSuivi(donnees.actions, "lia", donnees.sources);
  if (actionsSuivi) bulle.append(actionsSuivi);
  const indisponibles = (donnees.destinataires?.indisponibles ?? []).filter((id) => typeof id === "string");
  if (indisponibles.length) bulle.append(element("p", { classe: "doux petit", texte: t("liaIndisponibles", { noms: indisponibles.map((id) => libelleMention({ type: "agent", id }).nom).join(", ") }) }));
  const web = rendreSourcesWeb(donnees.sourcesWeb);
  if (web) bulle.append(web);
  else if (donnees.rechercheWebDemandee) bulle.append(element("p", { classe: "doux petit", cle: "rechercheWebAucunLienTour" }));
  const liste = sourcesLia(donnees.sources);
  if (liste.childElementCount) {
    const pied = element("footer", { classe: "references-guide" });
    const details = element("details", { classe: "details-sources" });
    details.open = true;
    const resume = element("summary");
    resume.append(element("strong", { cle: "guideSources" }), element("span", { classe: "compte-sources", texte: ` (${liste.childElementCount})` }));
    details.append(resume, liste);
    pied.append(details);
    bulle.append(pied);
  }
  if (donnees.llm?.modele) {
    const d = element("details", { classe: "details-llm" });
    d.append(element("summary", { cle: "llmDetails" }), element("p", { classe: "doux petit", texte: t("liaDetails", {
      modele: String(donnees.llm.modele), appels: Number(donnees.llm.appels) || 0, restants: Number(donnees.quota?.restantes) || 0
    }) }));
    bulle.append(d);
  }
  defiler(li);
  return li;
}

/** Libellé d'une suggestion de mention : nom, rôle ou effectif, avatar. */
function libelleMention({ type, id }) {
  if (type === "groupe") {
    const groupe = etat.agents?.groupes.find((g) => g.id === id);
    const matieres = agentsModule.MENTIONS_MATIERES[id];
    const nom = matieres ? t("agentGroupe_matiere", { matiere: matieres.map((m) => t(`matiere_${m}`)).join(", ") }) : t(`agentGroupe_${id}`);
    return { nom, detail: t("agentGroupeMembres", { n: groupe?.membres.length ?? 0 }), portrait: null };
  }
  const a = etat.agents?.agents.find((x) => x.id === id);
  if (!a) return { nom: id, detail: "", portrait: null };
  if (a.type === "professeur") {
    const titre = equipe.intitule(a, etat.textes);
    return { nom: a.nom && a.etape !== "primaire" ? `${a.nom}, ${titre}` : titre, detail: t("agentRole_professeur"), portrait: a.portrait };
  }
  return { nom: a.nom, detail: t(`agentRole_${a.role}`), portrait: a.portrait };
}

const optionsMentions = () => ({
  registre: () => etat.agents,
  libelle: libelleMention,
  classe: () => etat.classe ?? null,
  textes: { liste: t("mentionsListe"), destinataires: t("mentionsA") }
});

/**
 * Question saisie avec d'éventuelles @mentions : le fil montre le texte tel quel ; le serveur reçoit le texte sans les
 * mentions et les destinataires reconnus (validés de son côté). Une mention seule peut relayer le sujet du fil.
 */
function preparerEnvoi(saisie, mentions) {
  const analyse = mentions?.analyser();
  if (!analyse?.explicite) return { affiche: saisie, message: saisie };
  return { affiche: saisie, message: analyse.texte || t("mentionsBonjour"), mentionSeule: !analyse.texte,
    destinataires: [...analyse.agents, ...analyse.groupes] };
}

/**
 * Équipe professorale (ADR 0047, phase 0) : données publiées par le build (fiches de referentiel/equipe-professorale/).
 * Sans réponse, la section reste masquée ; rien n'est appelé d'autre (aucun modèle en phase 0).
 */
async function chargerEquipe() {
  try {
    const r = await fetch("equipe-professorale.json");
    const donnees = r.ok ? await r.json() : null;
    etat.equipe = Array.isArray(donnees?.professeurs) ? donnees : null;
  } catch {
    etat.equipe = null;
  }
  rendreEquipe();
  // Lien profond (phase 3) : « ?professeur=<id> », donné par un enseignant à sa classe ; lu une seule fois.
  const demande = etat.equipe ? equipe.professeurDeLAdresse(location.search, etat.equipe.professeurs) : null;
  if (demande) {
    history.replaceState(null, "", `${location.pathname}${location.hash || "#education"}`);
    ouvrirProfesseur(demande);
  }
}

/** Ouvre la fiche d'un professeur dans Éducation (lien profond, notion ouverte, passage entre collègues). */
function ouvrirProfesseur(id, notionId = null) {
  if (!etat.equipe?.professeurs.some((p) => p.id === id)) return;
  if (notionId) etat.notionCourante = notionId;
  etat.professeurOuvert = id;
  naviguer("education");
  rendreEquipe();
  const fiche = $("#equipe-fiche");
  fiche.scrollIntoView({ block: "start", behavior: mouvementReduit() ? "auto" : "smooth" });
  fiche.focus({ preventScroll: true });
}

/** Espace Professeur (phase 3) : choisir un professeur numérique et copier le lien à donner à la classe. */
function rendreRecommandationEquipe() {
  const bloc = $("#classes-equipe");
  if (!bloc) return;
  const profs = etat.equipe?.professeurs ?? [];
  bloc.hidden = !profs.length;
  if (!profs.length) return;
  const choix = $("#classes-equipe-choix");
  const garde = choix.value;
  choix.replaceChildren(...equipe.ETAPES.map((etape) => {
    const groupe = element("optgroup", { attributs: { label: t(`equipeEtape_${etape}`) } });
    groupe.append(...profs.filter((p) => p.etape === etape).map((p) => element("option", { texte: equipe.intitule(p, etat.textes), attributs: { value: p.id } })));
    return groupe;
  }));
  if (profs.some((p) => p.id === garde)) choix.value = garde;
  const base = `${location.origin}${location.pathname}`;
  const majLien = () => { $("#classes-equipe-url").value = equipe.lienProfesseur(base, choix.value); $("#classes-equipe-etat").textContent = ""; };
  choix.onchange = majLien;
  majLien();
  $("#classes-equipe-copier").onclick = async () => {
    const champ = $("#classes-equipe-url");
    try { await navigator.clipboard.writeText(champ.value); $("#classes-equipe-etat").textContent = t("equipeLienCopie"); }
    catch { champ.select(); $("#classes-equipe-etat").textContent = t("equipeLienSelectionne"); }
  };
}

/** Niveaux scolaires présents au catalogue, dans l'ordre d'affichage. */
const niveauxDuCatalogue = () => experiences.arbreEducation(etat.registre, MATIERES).map((n) => n.niveau);

/** Parcours publiés depuis le back-office (ADR 0026) ; sans réponse, la section reste masquée. */
async function chargerParcours() {
  try {
    const r = await fetch(`${etat.config.apiUrl}/api/parcours`);
    etat.parcours = r.ok ? (await r.json()).parcours : [];
  } catch {
    etat.parcours = [];
  }
  rendrePilotes();
}

/** Accueil : contenus mis en avant et parcours, tous deux décidés dans le back-office. */
function rendrePilotes() {
  if (!etat.progres || !etat.textes.titre || !etat.registre) return;
  const ouverts = new Set([...etat.progres.notions, ...Object.keys(etat.progres.decouvertes?.jeu ?? {})]);
  const enAvant = parcours.contenusEnAvant(etat.notions);
  $("#a-la-une").hidden = !enAvant.length;
  $("#une-liste").replaceChildren(...enAvant.map((n) => {
    const bouton = element("button", { classe: "une-entree", attributs: { type: "button", "data-une": n.id } });
    const type = etat.registre.typeDe(n.id) === "jeu" ? t("navJeux") : t(`matiere_${matiereDe(n)}`);
    bouton.append(element("span", { classe: "une-titre", texte: n.titre }), element("span", { classe: "doux petit", texte: type }));
    if (ouverts.has(n.id)) bouton.append(element("span", { classe: "visuellement-cache", texte: ` (${t("notionExploree")})` }));
    bouton.addEventListener("click", () => ouvrirNotion(notionParId(n.id) ?? n));
    const li = element("li");
    li.append(bouton);
    return li;
  }));

  const liste = parcours.parcoursAffichables(etat.parcours, (id) => etat.registre.trouver(id));
  $("#parcours").hidden = !liste.length;
  $("#parcours-liste").replaceChildren(...liste.map((p) => {
    const a = parcours.avancement(p, ouverts);
    const bloc = element("article", { classe: "parcours-carte", attributs: { "data-parcours": p.id } });
    const tete = element("div", { classe: "parcours-tete" });
    tete.append(element("h4", { texte: p.titre }), element("span", { classe: "doux petit", texte: t("parcoursEtapes", { n: a.faites, m: a.total }) }));
    const jauge = element("progress", { attributs: { max: String(a.total), value: String(a.faites), "aria-label": t("parcoursEtapes", { n: a.faites, m: a.total }) } });
    bloc.append(tete);
    if (p.description) bloc.append(element("p", { classe: "doux", texte: p.description }));
    bloc.append(jauge);
    const etapes = element("ol", { classe: "parcours-etapes" });
    etapes.append(...p.etapes.map((e) => {
      const fait = ouverts.has(e.id);
      const bouton = element("button", { classe: `notion${fait ? " exploree" : ""}`, attributs: { type: "button", "data-etape": e.id } });
      bouton.append(element("span", { texte: e.titre }));
      if (fait) bouton.append(element("span", { classe: "coche", texte: "✓", attributs: { "aria-hidden": "true" } }), element("span", { classe: "visuellement-cache", texte: ` (${t("notionExploree")})` }));
      if (a.suivante?.id === e.id) bouton.setAttribute("aria-current", "step");
      bouton.addEventListener("click", () => ouvrirNotion(notionParId(e.id) ?? e));
      const li = element("li");
      li.append(bouton);
      return li;
    }));
    bloc.append(etapes);
    if (a.termine) bloc.append(element("p", { classe: "pastille ok", cle: "parcoursTermine" }));
    else {
      const suite = element("button", { classe: "bouton", attributs: { type: "button", "data-parcours-suite": a.suivante.id } });
      suite.append(element("span", { cle: a.faites ? "parcoursContinuer" : "parcoursCommencer" }), element("span", { classe: "visuellement-cache", texte: ` : ${a.suivante.titre}` }));
      suite.addEventListener("click", () => ouvrirNotion(notionParId(a.suivante.id) ?? a.suivante));
      bloc.append(suite);
    }
    return bloc;
  }));
}

/** Éducation, « Ma classe » : un bouton par niveau ; le niveau choisi s'ouvre d'emblée et reste retenu. */
function rendreMaClasse(niveaux) {
  const barre = $("#ma-classe");
  barre.hidden = niveaux.length < 2;
  barre.replaceChildren(element("span", { classe: "ma-classe-titre", cle: "maClasseTitre" }), ...niveaux.map((niveau) => {
    const bouton = element("button", { classe: "puce", texte: t(`niveau_${niveau}`), attributs: { type: "button", "data-classe": niveau, "aria-pressed": String(etat.classe === niveau) } });
    bouton.addEventListener("click", () => {
      etat.classe = etat.classe === niveau ? null : niveau;
      ecrireCle(preferences(), CLE_CLASSE, etat.classe ?? "");
      // Le choix remplace l'ouverture manuelle des niveaux : seul le niveau choisi reste ouvert.
      for (const n of niveaux) etat.ouverts.delete(`edu-${n}`);
      rendreCatalogue();
      document.querySelector(`[data-classe="${CSS.escape(niveau)}"]`)?.focus({ preventScroll: true });
    });
    return bouton;
  }));
}

const matiereDe = (n) => n.matiere || "mathematiques";
const ordreMatiere = (a, b) => (MATIERES.indexOf(a) + 1 || 99) - (MATIERES.indexOf(b) + 1 || 99);

/**
 * Accordéon accessible : un vrai bouton (aria-expanded, aria-controls) dans un titre, et un panneau masqué.
 * Fermé par défaut ; l'état ouvert est retenu pendant la session (`etat.ouverts`) pour survivre aux rendus.
 */
function accordeon({ id, niveauTitre = 3, titre, detail, ouvert = false, remplir, auPremierAffichage }) {
  const bloc = element("div", { classe: "accordeon" });
  const entete = element(`h${niveauTitre}`, { classe: "accordeon-titre" });
  const bouton = element("button", { classe: "accordeon-bouton", attributs: { type: "button", "aria-controls": id, "aria-expanded": "false" } });
  const chevron = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  chevron.setAttribute("class", "ico chevron"); chevron.setAttribute("aria-hidden", "true");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", "#i-chevron");
  chevron.append(use);
  bouton.append(chevron, element("span", { classe: "accordeon-libelle", texte: titre }));
  if (detail) bouton.append(element("span", { classe: "accordeon-detail", texte: detail }));
  entete.append(bouton);
  const panneau = element("div", { classe: "accordeon-panneau", attributs: { id } });
  let rempli = false;
  const basculer = (visible, { memoriser = true } = {}) => {
    if (visible && !rempli) { remplir(panneau); rempli = true; }
    panneau.hidden = !visible;
    bouton.setAttribute("aria-expanded", String(visible));
    if (memoriser) etat.ouverts[visible ? "add" : "delete"](id);
    if (visible && memoriser) auPremierAffichage?.();
  };
  bouton.addEventListener("click", () => basculer(bouton.getAttribute("aria-expanded") !== "true"));
  basculer(ouvert || etat.ouverts.has(id), { memoriser: false });
  bloc.append(entete, panneau);
  return bloc;
}

function boutonNotion(n, explorees) {
  const b = element("button", { classe: "notion", attributs: { type: "button", "data-notion": n.id } });
  b.append(element("span", { texte: n.titre }));
  if (explorees.has(n.id)) {
    b.classList.add("exploree");
    b.append(element("span", { classe: "coche", texte: "✓", attributs: { "aria-hidden": "true" } }), element("span", { classe: "visuellement-cache", texte: ` (${t("notionExploree")})` }));
  }
  if (n.id === etat.notionCourante) b.setAttribute("aria-current", "page");
  b.addEventListener("click", () => ouvrirNotion(n));
  const li = element("li");
  li.append(b);
  return li;
}

/** Éducation : Niveau > Matière > Notions, d'après les métadonnées du catalogue ; rien n'est ouvert par défaut. */
function rendreCatalogue() {
  const liste = $("#catalogue-liste");
  if (!liste || !etat.progres || !etat.textes.titre) return;
  const filtre = sansAccents($("#recherche-notion").value.trim());
  const explorees = new Set(etat.progres.notions);
  const arbre = experiences.arbreEducation(etat.registre, MATIERES);
  rendreMaClasse(arbre.map((n) => n.niveau));
  liste.replaceChildren();
  let affichees = 0;
  if (filtre) {
    const resultats = new Map();
    for (const { niveau, matieres } of arbre) {
      for (const { notions } of matieres) {
        for (const notion of notions) {
          if (!sansAccents(notion.titre).includes(filtre)) continue;
          if (!resultats.has(notion.id)) resultats.set(notion.id, { notion, classes: new Set() });
          resultats.get(notion.id).classes.add(niveau);
        }
      }
    }
    const ul = element("ul", { classe: "liste-notions resultats-notions" });
    for (const { notion, classes } of resultats.values()) {
      const ligne = boutonNotion(notion, explorees);
      ligne.append(element("p", { classe: "doux petit", texte: [...classes].map((niveau) => t(`niveau_${niveau}`)).join(" · ") }));
      ul.append(ligne);
    }
    affichees = resultats.size;
    if (affichees) liste.append(ul);
  } else for (const { niveau, matieres } of arbre) {
    const retenues = matieres
      .map(({ matiere, notions }) => ({ matiere, notions: notions.filter((n) => !filtre || sansAccents(n.titre).includes(filtre)) }))
      .filter((m) => m.notions.length);
    if (!retenues.length) continue;
    const total = retenues.reduce((s, m) => s + m.notions.length, 0);
    affichees += total;
    // Une recherche ouvre les groupes qui contiennent un résultat, sans modifier l'état retenu.
    liste.append(accordeon({
      id: `edu-${niveau}`, niveauTitre: 3, titre: t(`niveau_${niveau}`), detail: t("compteNotions", { n: total }), ouvert: Boolean(filtre) || etat.classe === niveau,
      remplir: (panneau) => panneau.append(...retenues.map(({ matiere, notions }) => accordeon({
        id: `edu-${niveau}-${matiere}`, niveauTitre: 4, titre: t(`matiere_${matiere}`), ouvert: Boolean(filtre),
        detail: t("exploreesSur", { n: notions.filter((n) => explorees.has(n.id)).length, m: notions.length }),
        remplir: (sous) => { const ul = element("ul", { classe: "liste-notions" }); ul.append(...notions.map((n) => boutonNotion(n, explorees))); sous.append(ul); },
        auPremierAffichage: () => {
          etat.matiere = matiere;
          ecrireCle(preferences(), CLE_MATIERE, matiere);
          decouvrirEnSilence("matiere", matiere);
        }
      })))
    }));
  }
  $("#catalogue-vide").hidden = affichees > 0 || !etat.notions.length;
  const scolaires = etat.registre.deType("notion");
  $("#catalogue-compteur").textContent = scolaires.length
    ? t("notionsExplorees", { n: scolaires.filter((n) => explorees.has(n.id)).length, m: scolaires.length }) : "";
  rendreEquipe();
}

/** Carte d'un professeur : un bouton qui ouvre sa fiche sous la grille. */
function carteProfesseur(prof) {
  const bouton = element("button", { classe: "equipe-carte", attributs: { type: "button", "data-professeur": prof.id, "aria-controls": "equipe-fiche", "aria-expanded": String(etat.professeurOuvert === prof.id) } });
  bouton.append(
    element("img", { attributs: { src: prof.portrait, alt: "", width: "72", height: "72", loading: "lazy", decoding: "async" } }),
    element("span", { classe: "equipe-carte-nom", texte: equipe.intitule(prof, etat.textes) }),
    element("span", { classe: "equipe-carte-accroche doux", cle: prof.accroche })
  );
  bouton.addEventListener("click", () => {
    etat.professeurOuvert = etat.professeurOuvert === prof.id ? null : prof.id;
    rendreEquipe();
    if (etat.professeurOuvert) $("#equipe-fiche").focus({ preventScroll: false });
  });
  const li = element("li");
  li.append(bouton);
  return li;
}

const grilleProfesseurs = (profs) => { const ul = element("ul", { classe: "equipe-grille" }); ul.append(...profs.map(carteProfesseur)); return ul; };

/**
 * Éducation, « L'équipe professorale » : les professeurs de « Ma classe » d'abord, puis toute l'équipe par étape.
 * La fiche d'un professeur liste ses notions du catalogue (mode déterministe, zéro token).
 */
function rendreEquipe() {
  rendreRecommandationEquipe();
  const section = $("#equipe-professorale");
  if (!section) return;
  const profs = etat.equipe?.professeurs ?? [];
  // L'écran gère l'attribut hidden (data-ecrans) ; data-vide masque la section tant qu'il n'y a rien à montrer.
  const vide = !profs.length || !etat.registre || !etat.textes.titre;
  section.toggleAttribute("data-vide", vide);
  if (vide) return;
  $("#equipe-mention").textContent = t(equipe.mentionImage(etat.equipe));
  const groupes = $("#equipe-groupes");
  groupes.replaceChildren();
  const pourMoi = equipe.professeursDeLaClasse(profs, etat.classe);
  if (pourMoi.length) groupes.append(element("h3", { classe: "equipe-groupe-titre", cle: "equipePourTaClasse" }), grilleProfesseurs(pourMoi));
  const parEtape = (panneau) => panneau.append(...equipe.ETAPES.flatMap((etape) => {
    const liste = profs.filter((p) => p.etape === etape);
    return liste.length ? [element("h4", { classe: "equipe-groupe-titre", cle: `equipeEtape_${etape}` }), grilleProfesseurs(liste)] : [];
  }));
  if (pourMoi.length) {
    groupes.append(accordeon({ id: "equipe-toute", niveauTitre: 3, titre: t("equipeTouteLEquipe"), detail: String(profs.length), remplir: parEtape }));
  } else {
    // Sans classe choisie, une étape par accordéon fermé : la section reste courte et les notions restent visibles.
    groupes.append(...equipe.ETAPES.map((etape) => {
      const liste = profs.filter((p) => p.etape === etape);
      return liste.length ? accordeon({ id: `equipe-${etape}`, niveauTitre: 3, titre: t(`equipeEtape_${etape}`), detail: String(liste.length), remplir: (panneau) => panneau.append(grilleProfesseurs(liste)) }) : null;
    }).filter(Boolean));
  }
  rendreFicheProfesseur(profs.find((p) => p.id === etat.professeurOuvert));
}

function rendreFicheProfesseur(prof) {
  const fiche = $("#equipe-fiche");
  fiche.hidden = !prof;
  if (!prof) { fiche.replaceChildren(); return; }
  const explorees = new Set(etat.progres.notions);
  const notions = equipe.notionsDuProfesseur(prof, etat.registre.entrees);
  const tete = element("div", { classe: "equipe-fiche-tete" });
  const textes = element("div");
  textes.append(
    element("p", { classe: "pastille equipe-badge", cle: "equipeBadge" }),
    element("h3", { texte: equipe.intitule(prof, etat.textes), attributs: { id: "equipe-fiche-titre" } }),
    element("p", { cle: prof.accroche })
  );
  const fermer = element("button", { classe: "bouton-icone equipe-fermer", texte: "×", attributs: { type: "button", "aria-label": t("equipeFermer") } });
  fermer.addEventListener("click", () => {
    const id = etat.professeurOuvert;
    etat.professeurOuvert = null;
    rendreEquipe();
    document.querySelector(`[data-professeur="${CSS.escape(id)}"]`)?.focus();
  });
  tete.append(element("img", { attributs: { src: prof.portrait, alt: "", width: "112", height: "112" } }), textes, fermer);
  fiche.replaceChildren(tete);
  if (!notions.length) {
    fiche.append(element("p", { classe: "doux", cle: "equipeAucuneNotion" }));
  } else {
    fiche.append(element("p", { classe: "doux", texte: t("equipeNotions", { n: notions.length, m: notions.filter((n) => explorees.has(n.id)).length }) }));
    const suivante = notions.find((n) => !explorees.has(n.id));
    if (suivante) {
      const bloc = element("div", { classe: "equipe-suggestion" });
      const ul = element("ul", { classe: "liste-notions" });
      ul.append(boutonNotion(suivante, explorees));
      bloc.append(element("h4", { cle: "equipeSuggestion" }), ul);
      fiche.append(bloc);
    }
    const matieres = [...new Set(notions.map((n) => n.matiere))].sort(ordreMatiere);
    fiche.append(...matieres.map((matiere) => {
      const liste = notions.filter((n) => n.matiere === matiere);
      return accordeon({
        id: `equipe-${prof.id}-${matiere}`, niveauTitre: 4, titre: t(`matiere_${matiere}`), ouvert: matieres.length === 1,
        detail: t("exploreesSur", { n: liste.filter((n) => explorees.has(n.id)).length, m: liste.length }),
        remplir: (panneau) => { const ul = element("ul", { classe: "liste-notions" }); ul.append(...liste.map((n) => boutonNotion(n, explorees))); panneau.append(ul); }
      });
    }));
  }
  if (etat.equipeIa.ia && etat.equipeIa.agents.includes(prof.id)) fiche.append(conversationProfesseur(prof));
  else fiche.append(element("p", { classe: "equipe-bientot", cle: "equipeBientot" }));
  for (const cartes of document.querySelectorAll("[data-professeur]")) cartes.setAttribute("aria-expanded", String(cartes.dataset.professeur === prof.id));
}

/*
 * Équipe professorale, phase 1 (ADR 0047) : conversation avec un professeur numérique. L'historique reste dans le
 * navigateur (stockage de l'élève, effaçable) ; seuls les derniers échanges sont renvoyés au Worker, qui ne garde rien.
 */
const CLE_EQUIPE = "kermiclab:equipe:";
/** Clés des historiques de l'équipe présents dans une zone de stockage. */
function clesEquipe(zone) {
  const cles = [];
  try { for (let i = 0; i < (zone?.length ?? 0); i += 1) { const k = zone.key(i); if (k?.startsWith(CLE_EQUIPE)) cles.push(k); } } catch { /* stockage bloqué */ }
  return cles;
}
const MAX_MESSAGES_EQUIPE = 30;
const PETITES_CLASSES_EQUIPE = ["CP", "CE1"];

function lireConversation(id) {
  try {
    const l = JSON.parse(lireCle(stockage(), CLE_EQUIPE + id) ?? "[]");
    return Array.isArray(l) ? l.filter((m) => m && (m.de === "eleve" || m.de === "professeur") && typeof m.texte === "string").slice(-MAX_MESSAGES_EQUIPE) : [];
  } catch { return []; }
}
const ecrireConversation = (id, messages) => ecrireCle(stockage(), CLE_EQUIPE + id, JSON.stringify(messages.slice(-MAX_MESSAGES_EQUIPE)));

/** Lit un texte avec la synthèse vocale du navigateur (un second clic pendant la lecture l'arrête). */
function lireAVoixHaute(texte, lent = false) {
  const synthese = window.speechSynthesis;
  if (synthese.speaking) { synthese.cancel(); return; }
  const enonce = new SpeechSynthesisUtterance(texte);
  enonce.lang = etat.langue === "en" ? "en-GB" : "fr-FR";
  enonce.rate = lent ? 0.85 : 1;
  synthese.speak(enonce);
}

function conversationProfesseur(prof) {
  const petit = prof.classes.every((c) => PETITES_CLASSES_EQUIPE.includes(c));
  const maxSaisie = petit ? etat.equipeIa.saisieMaxPetits : 500;
  const bloc = element("section", { classe: "equipe-conversation", attributs: { "aria-labelledby": "equipe-conversation-titre" } });
  const fil = element("ol", { classe: "equipe-fil", attributs: { "aria-live": "polite" } });
  const etatTexte = element("p", { classe: "doux equipe-etat", attributs: { role: "status" } });
  const formulaire = element("form", { classe: "equipe-formulaire" });
  const champ = element("textarea", { attributs: { id: "equipe-saisie", rows: "2", maxlength: String(maxSaisie), autocomplete: "off" } });
  const envoyer = element("button", { classe: "bouton", cle: "equipeEnvoyer", attributs: { type: "submit" } });
  formulaire.append(element("label", { classe: "visuellement-cache", cle: "equipeSaisie", attributs: { for: "equipe-saisie" } }), champ, envoyer);
  const rapides = element("div", { classe: "equipe-rapides" });
  let messages = lireConversation(prof.id);
  let complementCourant = null;
  let enCours = false;

  const afficher = () => {
    fil.replaceChildren(...messages.map((m, i) => {
      const li = element("li", { classe: `equipe-message ${m.de}` });
      li.append(element("span", { classe: "equipe-auteur", texte: m.de === "eleve" ? t("equipeToi") : equipe.intitule(prof, etat.textes) }));
      const paragraphes = m.de === "professeur" ? m.texte.split(/\r?\n[\t ]*\r?\n+/).map((partie) => partie.trim()).filter(Boolean) : [m.texte];
      li.append(...paragraphes.map((texte) => element("p", { texte })));
      // Lecture à voix haute (phase 3) : synthèse vocale du navigateur, aucun appel réseau.
      if (m.de === "professeur" && "speechSynthesis" in window) {
        const ecouter = element("button", { classe: "lien-fleche equipe-ecouter", cle: "equipeEcouter", attributs: { type: "button" } });
        ecouter.addEventListener("click", () => lireAVoixHaute(m.texte, petit));
        li.append(ecouter);
      }
      const dernier = i === messages.length - 1 && m.de === "professeur";
      const complement = dernier ? rendreComplementWebV2(complementCourant) : null;
      if (complement) li.append(complement);
      const notion = m.action?.type === "notion" ? etat.registre.trouver(m.action.id) : null;
      if (notion) {
        const b = element("button", { classe: "lien-fleche", texte: t("equipeOuvrirNotion", { titre: notion.titre }), attributs: { type: "button" } });
        b.addEventListener("click", () => ouvrirNotion(notionParId(notion.id) ?? notion));
        li.append(b);
      }
      const collegue = m.passageA ? etat.equipe?.professeurs.find((p) => p.id === m.passageA) : null;
      if (collegue && dernier) {
        const nom = equipe.intitule(collegue, etat.textes);
        const b = element("button", { classe: "secondaire", texte: t("equipePasserA", { nom }), attributs: { type: "button" } });
        b.addEventListener("click", () => {
          // Passage confirmé par l'élève : seule la dernière question suit, préremplie chez le collègue.
          const question = [...messages].reverse().find((x) => x.de === "eleve")?.texte ?? "";
          etat.professeurOuvert = collegue.id;
          rendreEquipe();
          const saisie = $("#equipe-saisie");
          if (saisie) { saisie.value = question.slice(0, Number(saisie.maxLength) || 500); saisie.focus(); }
        });
        li.append(element("p", { classe: "doux", texte: t("equipePassage", { nom }) }), b);
      }
      const web = rendreSourcesWeb(m.sourcesWeb);
      if (web) li.append(web);
      if (dernier && Array.isArray(m.choix) && m.choix.length) {
        const choix = element("div", { classe: "equipe-choix" });
        choix.append(...m.choix.map((c) => {
          const b = element("button", { classe: "puce", texte: c, attributs: { type: "button" } });
          b.addEventListener("click", () => poser(c));
          return b;
        }));
        li.append(choix);
      }
      return li;
    }));
    effacer.hidden = !messages.length;
  };

  const poser = async (texte) => {
    const question = String(texte ?? "").trim().slice(0, maxSaisie);
    if (!question || enCours) return;
    const jeton = jetonCompte();
    if (!jeton) { etatTexte.textContent = t("equipeErreur_non-connecte"); return; }
    enCours = true;
    envoyer.disabled = true;
    etatTexte.textContent = t("equipeReflechit");
    const historique = messages.slice(-etat.equipeIa.historiqueMax * 2).map((m) => ({ de: m.de, texte: m.texte }));
    messages = [...messages, { de: "eleve", texte: question }];
    complementCourant = null;
    afficher();
    champ.value = "";
    let statut = 0, donnees = null;
    try {
      const r = await fetch(urlApi("/api/equipe-professorale"), {
        // Accès de recette de même origine ; ne transmet aucun cookie à une API sur une autre origine.
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "content-type": "application/json", authorization: `Bearer ${jeton}` },
        body: JSON.stringify({ agent: prof.id, langue: etat.langue, message: question, historique, notion: etat.notionCourante ?? "", ...progressionAPartager() })
      });
      statut = r.status;
      try { donnees = await r.json(); } catch { donnees = null; }
    } catch { statut = 0; }
    enCours = false;
    envoyer.disabled = false;
    if (statut === 200 && typeof donnees?.reponse === "string") {
      complementCourant = jeton === jetonCompte() && ["explication", "question", "indice", "correction"].includes(donnees.type)
        ? donnees.complementV2 : null;
      messages = [...messages, {
        de: "professeur", texte: donnees.reponse.slice(0, 2000),
        ...(Array.isArray(donnees.sourcesWeb) ? { sourcesWeb: donnees.sourcesWeb.slice(0, 4) } : {}),
        ...(donnees.action?.type === "notion" && typeof donnees.action.id === "string" ? { action: { type: "notion", id: donnees.action.id } } : {}),
        ...(typeof donnees.passageA === "string" ? { passageA: donnees.passageA } : {}),
        ...(Array.isArray(donnees.choix) ? { choix: donnees.choix.filter((c) => typeof c === "string").slice(0, 4).map((c) => c.slice(0, 60)) } : {})
      }];
      ecrireConversation(prof.id, messages.map(({ sourcesWeb, ...message }) => message));
      enregistrerFil(prof.id, [{ auteur: "moi", texte: question }, { auteur: prof.id, texte: donnees.reponse, audit: conversations.auditDeReponse(donnees, { agent: prof.id }) }]);
      afficher();
      etatTexte.textContent = Number.isInteger(donnees.quota?.restantes) ? t("equipeRestants", { n: donnees.quota.restantes }) : "";
      return;
    }
    // Pas de réponse du professeur : la question ne reste pas dans l'historique, elle revient dans le champ.
    messages = messages.slice(0, -1);
    afficher();
    if (statut !== 200 || donnees?.type !== "ressources") champ.value = question;
    const code = donnees?.type === "ressources" ? "detresse" : donnees?.type === "refus" ? "inapproprie" : donnees?.erreur;
    etatTexte.textContent = code === "detresse" ? t("equipeDetresse")
      : etat.textes[`equipeErreur_${code}`] ? t(`equipeErreur_${code}`) : t("equipeErreur_reseau");
  };

  const effacer = element("button", { classe: "lien-fleche equipe-effacer", cle: "equipeEffacer", attributs: { type: "button" } });
  effacer.addEventListener("click", () => {
    messages = [];
    complementCourant = null;
    effacerCle(stockage(), CLE_EQUIPE + prof.id);
    sauverConversations(conversations.effacerFil(etat.conversations, prof.id));
    afficher();
    champ.focus();
  });
  for (const [cle, demande] of [["equipeIndice", "equipeDemandeIndice"], ["equipeExemple", "equipeDemandeExemple"], ["equipeCompris", "equipeDemandeCompris"]]) {
    const b = element("button", { classe: "puce", cle, attributs: { type: "button" } });
    b.addEventListener("click", () => poser(t(demande)));
    rapides.append(b);
  }
  formulaire.addEventListener("submit", (e) => { e.preventDefault(); poser(champ.value); });
  champ.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); poser(champ.value); }
  });
  bloc.append(
    element("h4", { cle: "equipeConversationTitre", attributs: { id: "equipe-conversation-titre" } }),
    element("p", { classe: "doux petit", cle: "equipeAvertissement" }),
    fil, rapides, formulaire, etatTexte, effacer
  );
  afficher();
  return bloc;
}

/** Découverte d'une section ou d'une matière : enregistrée sans XP ni notification (aucun accomplissement inventé). */
function decouvrirEnSilence(type, id) {
  if (!etat.progres || progression.estDecouverte(etat.progres, type, id)) return;
  etat.progres = progression.decouvrir(etat.progres, type, id).p;
  progression.sauver(stockage(), etat.progres);
}

/**
 * Ouvre une notion depuis le tableau de bord (catalogue, reprise, suggestion, mini-lab) dans une bulle par-dessus
 * la page, sans l'ajouter au fil du chat ni appeler le chat (zéro token, comme le routage par mots-clés).
 */
function ouvrirNotion(n, { ancre = "" } = {}) {
  // Navigation dans la bulle : la notion affichée rejoint l'historique du bouton « Retour ».
  const bulleOuverte = $("#bulle-lab").open ? $("#bulle-lab").dataset.notion : null;
  if (bulleOuverte && bulleOuverte !== n.id && !etat.retourBulle) historiqueBulle.push(bulleOuverte);
  etat.retourBulle = false;
  etat.notionCourante = n.id;
  const type = etat.registre.typeDe(n.id) ?? "notion";
  // Lot 3 : une source citée ouvre l'onglet et le passage exacts (« #onglet=…&bloc=… », lus par le gabarit).
  const fragment = /^#onglet=[a-z-]{1,30}(?:&bloc=\d{1,3})?$/.test(ancre) ? ancre : "";
  const url = `${etat.config.apiUrl}/maquettes/${encodeURIComponent(n.id)}?lang=${encodeURIComponent(etat.langue)}${fragment}`;
  ouvrirBulle(n, url);
  // Le temps passé dans la bulle est attribué à cette expérience jusqu'à sa fermeture.
  etat.moteur?.contexte({ section: sectionDe(etat.ecran), experience: `${type}:${n.id}` });
  appliquerResultat(progression.enregistrerExperience(etat.progres, type, n.id));
  rendreCatalogue();
  rafraichirTableau();
}

function ouvrirBulle(n, url) {
  const bulle = $("#bulle-lab");
  const contexte = n.matiere || n.niveau
    ? `${t(`matiere_${matiereDe(n)}`)} · ${t(`niveau_${NIVEAUX.includes(n.niveau) ? n.niveau : "autres"}`)}`
    : t("reprendreTitre");
  $("#bulle-contexte").textContent = contexte;
  $("#bulle-titre").textContent = n.titre;
  const labsAssocies = $("#bulle-labs-associes");
  const cartes = labsDeNotion(n.id);
  labsAssocies.replaceChildren(...cartes.map((labo) => element("a", {
    classe: "lien-bouton",
    texte: titreLabo(labo),
    attributs: { href: labos.adresseLabo(labo.id) },
  })));
  labsAssocies.hidden = !cartes.length;
  $("#bulle-plein-ecran").dataset.url = url;
  rendreNavigationBulle(n);
  const cadre = $("#bulle-cadre");
  // Même origine que le chat : pas d'allow-same-origin, pour que la page reste isolée (comme dans le fil).
  cadre.title = n.titre;
  cadre.dataset.module = n.id;
  cadre.src = url;
  bulle.dataset.notion = n.id;
  // Équipe professorale, phase 2 : le professeur qui couvre la notion (celui de « Ma classe » d'abord).
  const notionRegistre = etat.registre.trouver(n.id);
  const prof = notionRegistre && etat.equipe ? equipe.professeurDeLaNotion(etat.equipe.professeurs, notionRegistre, etat.classe) : null;
  const boutonProf = $("#bulle-professeur");
  boutonProf.hidden = !prof;
  if (prof) {
    boutonProf.dataset.professeur = prof.id;
    boutonProf.setAttribute("aria-label", t("equipeDemanderA", { nom: equipe.intitule(prof, etat.textes) }));
  }
  if (!bulle.open) bulle.showModal();
  $("#fermer-bulle").focus();
  void preparerEdition(n.id);
  void preparerRelecture(n);
}

/** Historique des notions ouvertes dans la bulle (bouton « Retour »), vidé à la fermeture. */
const historiqueBulle = [];

/**
 * Navigation dans la bulle (sans nouvel onglet) : retour à la notion précédente, puis prérequis (« Avant ») et notions
 * qui en dépendent (« Après »), d'après le catalogue chargé.
 */
function rendreNavigationBulle(n) {
  const nav = $("#bulle-navigation");
  const courante = notionParId(n.id);
  const lien = (cle, cible) => {
    const b = element("button", { classe: "puce puce-guide", texte: `${t(cle)} ${cible.titre}`, attributs: { type: "button", "data-bulle-vers": cible.id } });
    b.addEventListener("click", () => ouvrirNotion(cible));
    return b;
  };
  const elements = [];
  const precedente = notionParId(historiqueBulle.at(-1));
  if (precedente) {
    const retour = element("button", { classe: "secondaire petit-bouton", texte: `← ${precedente.titre}`, attributs: { type: "button", id: "bulle-retour", "aria-label": t("bulleRetour", { titre: precedente.titre }) } });
    retour.addEventListener("click", () => { historiqueBulle.pop(); etat.retourBulle = true; ouvrirNotion(precedente); });
    elements.push(retour);
  }
  // La notion précédente a déjà son bouton « Retour » : pas de doublon dans « Avant » ni « Après ».
  for (const id of (courante?.prerequis ?? []).filter((x) => x !== precedente?.id).slice(0, 2)) { const p = notionParId(id); if (p) elements.push(lien("bulleAvant", p)); }
  for (const suite of etat.notions.filter((x) => (x.prerequis ?? []).includes(n.id) && x.id !== precedente?.id).slice(0, 2)) elements.push(lien("bulleApres", suite));
  nav.replaceChildren(...elements);
  nav.hidden = !elements.length;
}

function brancherBulle() {
  $("#bulle-plein-ecran").addEventListener("click", (e) => {
    const agrandie = $("#bulle-lab").classList.toggle("agrandie");
    e.currentTarget.setAttribute("aria-pressed", String(agrandie));
  });
  const bulle = $("#bulle-lab");
  brancherDialogue(bulle, $("#fermer-bulle"));
  // Fermée : on décharge la page pour arrêter ses animations et libérer la mémoire.
  bulle.addEventListener("close", () => {
    const id = bulle.dataset.notion;
    historiqueBulle.length = 0;
    bulle.classList.remove("agrandie");
    $("#bulle-plein-ecran").setAttribute("aria-pressed", "false");
    $("#bulle-cadre").removeAttribute("src");
    fermerEdition();
    fermerRelecture();
    delete $("#bulle-cadre").dataset.module;
    delete bulle.dataset.notion;
    const labo = etat.vueLabo?.labo;
    etat.moteur?.contexte({ section: sectionDe(etat.ecran), ...(etat.ecran === "labs" && labo ? { experience: `lab:${labo.id}` } : {}) });
    if (etat.ecran === "jeux") document.querySelector(`[data-jeu="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
    if (etat.ecran === "progression") document.querySelector(`[data-trophee-module="${CSS.escape(id)}"] button, [data-experience="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
  });
  $("#bulle-professeur").addEventListener("click", () => {
    const id = $("#bulle-professeur").dataset.professeur;
    const notion = bulle.dataset.notion;
    // Après la fermeture : le dialogue rend d'abord le focus, puis la fiche du professeur le prend.
    bulle.addEventListener("close", () => setTimeout(() => ouvrirProfesseur(id, notion)), { once: true });
    bulle.close();
  });
  $("#bulle-question").addEventListener("click", () => {
    bulle.addEventListener("close", ouvrirChat, { once: true });
    bulle.close();
  });
}

function ouvrirCatalogue() { naviguer("education"); }

/* ---------- Échanges avec l'API ---------- */

async function envoyer(question, { dejaAffichee = false, message = question, destinataires = null, mentionSeule = false } = {}) {
  if (etat.envoiEnCours) return;
  etat.envoiEnCours = true;
  etat.liaDerniereErreur = null;
  document.body.classList.add("occupe");
  if (!dejaAffichee) ajouterQuestion(question);
  const attente = ajouterAttente();
  const jetonResume = jetonCompte();
  const bouton = $("#formulaire button");
  bouton.disabled = true;
  $("#nouvelle-conversation").disabled = true;
  $("#nouvelle-conversation-accueil").disabled = true;
  try {
    // « Présente-toi » adressé à un agent (ADR 0050 §9) : sa fiche répond, sans modèle ni appel au Worker.
    const presente = agentAPresenter(message, destinataires);
    if (presente) { attente.remove(); afficherPresentation(presente, question); return; }
    // Priorité au catalogue, sauf mention explicite ou reprise du dernier échange avec Lia.
    const contexte = contexteLiaCourant();
    const webDemande = !mentionSeule && actionDeFilLia(message) === "web" && Boolean(jetonCompte());
    const dejaTentee = Boolean(webDemande || liaIaPossible() && ((Array.isArray(destinataires) && destinataires.length) || (contexte?.tours.length && relanceLia(message)) || (actionDeFilLia(message) && (contexte?.notion || etat.filResumeLia?.tours.length))));
    if (dejaTentee) {
      const lia = await demanderLia(message, destinataires, mentionSeule);
      if (lia) { attente.remove(); afficherReponseLia(question, lia); return; }
    }
    const r = await fetch(`${etat.config.apiUrl}/api/chat`, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json", ...enteteFamille() },
      // La notion ouverte sert seulement au repérage de Lia (« Et après ? », expédition) : un identifiant public.
      body: JSON.stringify({ message, langue: etat.langue, utiliserLlm: etat.llmDisponible && etat.llmActif,
        // Sprint « Lia et l'équipe » : agents et groupes mentionnés (identifiants publics du registre).
        ...(Array.isArray(destinataires) && destinataires.length ? { destinataires } : {}),
        ...(!mentionSeule && typeof etat.notionCourante === "string" && IDENTIFIANT_NOTION.test(etat.notionCourante) ? { notion: etat.notionCourante } : {}),
        // Lia V3 : un profil adulte reçoit aussi les repères nationaux (« Le savais-tu ? »).
        ...(lireCle(preferences(), CLE_LIA_ADULTE) === "true" ? { profil: "adulte" } : {}) })
    });
    const donnees = await r.json();
    if (!dejaTentee && donnees.type === "hors-catalogue" && liaIaPossible()) {
      const lia = await demanderLia(message, destinataires, mentionSeule);
      if (lia) { attente.remove(); afficherReponseLia(question, lia); return; }
    }
    const notionCatalogue = donnees.type === "maquette" ? donnees.maquette?.id : null;
    // Le catalogue fournit un identifiant public, pas un aller-retour à redistribuer.
    etat.contexteLia = liaIaPossible() && etat.registre.typeDe(notionCatalogue) === "notion" && IDENTIFIANT_NOTION.test(notionCatalogue)
      ? { jeton: jetonCompte(), notion: notionCatalogue, tours: [] } : null;
    attente.remove();
    noterEchange(question, donnees);
    if (donnees.type === "moderation") {
      ajouterModeration(donnees);
      return;
    }
    const reussie = donnees.type === "reponse" || donnees.type === "maquette";
    ajouterReponse({
      // Mentions renvoyées validées par le Worker ; à défaut (ancienne version du Worker), celles envoyées, connues du registre.
      ...donnees, texte: donnees.texte ?? t("erreurReseau"), equipeMentionnee: donnees.destinataires ?? mentionsEnvoyees(destinataires),
      horsCatalogue: donnees.type === "hors-catalogue", conversation: donnees.type === "conversation"
    });
    if (!mentionSeule && liaIaPossible()) {
      if (reussie && typeof donnees.texte === "string" && donnees.texte.trim()) {
        const source = notionCatalogue ?? (Array.isArray(donnees.sources)
          ? donnees.sources.find((s) => s?.type === "maquette")?.id : null);
        retenirTourResumeLia(jetonResume, message, { etatTour: donnees.type === "maquette" ? "catalogue" : "traite",
          reponse: donnees.texte, notion: typeof source === "string" && etat.registre.typeDe(source) === "notion" ? source : null });
      } else if (!reussie) retenirTourResumeLia(jetonResume, message, { etatTour: "ouvert" });
    }
    if (reussie) {
      appliquerResultat(progression.enregistrerQuestion(etat.progres));
      // Une page proposée par le chat est enregistrée selon son type au catalogue (notion ou jeu).
      if (donnees.maquette?.id) appliquerResultat(progression.enregistrerExperience(etat.progres, etat.registre.typeDe(donnees.maquette.id) ?? "notion", donnees.maquette.id));
    }
  } catch {
    attente.remove();
    ajouterErreur(question);
    if (!mentionSeule && liaIaPossible()) retenirTourResumeLia(jetonResume, message, { etatTour: "ouvert" });
  } finally {
    bouton.disabled = false;
    $("#nouvelle-conversation").disabled = false;
    $("#nouvelle-conversation-accueil").disabled = false;
    etat.envoiEnCours = false;
    document.body.classList.remove("occupe");
  }
}

function rafraichirControleLlm() {
  const interrupteur = $("#llm-actif");
  if (!interrupteur) return;
  interrupteur.disabled = !etat.llmDisponible;
  interrupteur.checked = etat.llmDisponible && etat.llmActif;
  const statut = $("#llm-etat");
  const cle = !etat.llmDisponible ? "llmStatutIndisponible" : etat.llmActif ? "llmStatutActif" : "llmStatutInactif";
  statut.textContent = t(cle);
  rafraichirIdeeIa();
  rafraichirReglageDefi();
  rafraichirConfigurationServeur();
}

/** Valeur lisible d'un paramètre (booléen, liste de skills, entier borné, alias). */
function valeurParametre(p) {
  if (p.type === "booleen") return t(p.valeur ? "configOui" : "configNon");
  if (p.type === "liste") return p.valeur.length ? p.valeur.map((id) => t(`configSkill_${id}`)).join(", ") : t("configAucun");
  if (p.type === "entier") return t("configBornes", { valeur: p.valeur, min: p.min, max: p.max });
  return String(p.valeur);
}

/** Écran Configuration : paramètres du site regroupés par module, en lecture seule (réglés dans wrangler.toml). */
function rafraichirConfigurationServeur() {
  const conteneur = $("#config-modules");
  if (!conteneur) return;
  const etatTexte = $("#config-serveur-etat");
  const modules = etat.configurationServeur?.modules;
  conteneur.replaceChildren();
  if (!Array.isArray(modules)) {
    etatTexte.hidden = false;
    etatTexte.textContent = t(etat.configurationServeur === null ? "llmStatutChargement" : "configIndisponible");
    return;
  }
  etatTexte.hidden = true;
  for (const module of modules) {
    const bloc = document.createElement("section");
    bloc.className = "config-module";
    bloc.dataset.module = module.id;
    const titre = document.createElement("h4");
    titre.textContent = t(`configModule_${module.id}`);
    const liste = document.createElement("dl");
    for (const p of module.parametres || []) {
      const ligne = document.createElement("div");
      ligne.className = "config-ligne";
      ligne.dataset.cle = p.cle;
      const dt = document.createElement("dt");
      dt.textContent = t(`configParam_${p.cle}`);
      const dd = document.createElement("dd");
      const code = document.createElement("code");
      code.textContent = valeurParametre(p);
      dd.append(code);
      ligne.append(dt, dd);
      liste.append(ligne);
    }
    for (const s of module.skills || []) {
      const ligne = document.createElement("div");
      ligne.className = "config-ligne config-skill";
      ligne.dataset.skill = s.id;
      const dt = document.createElement("dt");
      dt.textContent = t("configSkill", { nom: t(`configSkill_${s.id}`) });
      const dd = document.createElement("dd");
      const pastille = document.createElement("span");
      pastille.className = `config-pastille ${s.actif ? "actif" : "inactif"}`;
      pastille.textContent = t(s.actif ? "configActif" : "configInactif");
      const version = document.createElement("code");
      version.textContent = `${s.prompt} · v${s.version}`;
      dd.append(pastille, " ", version);
      ligne.append(dt, dd);
      liste.append(ligne);
    }
    bloc.append(titre, liste);
    conteneur.append(bloc);
  }
}

async function chargerStatutLlm() {
  try {
    const r = await fetch(`${etat.config.apiUrl}/api/llm/status`, { cache: "no-store" });
    if (!r.ok) throw new Error(`statut LLM ${r.status}`);
    const statut = await r.json();
    etat.llmDisponible = statut.actif === true;
    const n = statut.defi?.generationsParJour;
    etat.defiIa.ia = statut.defi?.ia === true;
    const maxDefi = statut.configuration?.modules?.flatMap((m) => m.parametres || [])
      .find((p) => p.cle === "DEFI_GENERATIONS_JOUR")?.max;
    etat.defiIa.generationsParJour = Number.isInteger(n) ? Math.max(0, Math.min(Number.isInteger(maxDefi) ? maxDefi : 10, n)) : 0;
    etat.cahiersIa.ia = statut.cahiers?.ia === true;
    etat.cahiersIa.generationsParJour = Number.isInteger(statut.cahiers?.generationsParJour) ? Math.max(0, Math.min(5, statut.cahiers.generationsParJour)) : 0;
    const modele = statut.configuration?.modules?.flatMap((m) => m.parametres || []).find((p) => p.cle === "MODELE_CAHIERS")?.valeur;
    etat.cahiersIa.modele = typeof modele === "string" ? modele : "";
    etat.skills = statut.skills && typeof statut.skills === "object" ? statut.skills : {};
    etat.configurationServeur = statut.configuration && Array.isArray(statut.configuration.modules) ? statut.configuration : false;
    const e = statut.equipe;
    const entier = (v, min, max, defaut) => (Number.isInteger(v) ? Math.max(min, Math.min(max, v)) : defaut);
    etat.equipeIa = {
      ia: e?.ia === true,
      agents: Array.isArray(e?.agents) ? e.agents.filter((id) => typeof id === "string").slice(0, 30) : [],
      historiqueMax: entier(e?.historiqueMax, 0, 12, 0),
      saisieMaxPetits: entier(e?.saisieMaxPetits, 40, 300, 120)
    };
    // Lia orchestratrice (ADR 0049) : disponible pour les comptes abonnés, quand « Utiliser l'IA » est coché.
    etat.liaIa = { ia: statut.lia?.ia === true, agents: Array.isArray(statut.lia?.agents) ? statut.lia.agents.filter((id) => typeof id === "string").slice(0, 40) : [] };
    rendreEquipe();
  } catch {
    etat.llmDisponible = false;
    etat.defiIa.ia = false;
    etat.cahiersIa.ia = false;
    etat.skills = {};
    etat.configurationServeur = false;
    console.error("llm statut indisponible");
  }
  rafraichirControleLlm();
}

/* ---------- Démarrage ---------- */

function brancherDialogue(dialogue, boutonFermer) {
  boutonFermer.addEventListener("click", () => dialogue.close());
  // Un clic sur le fond (hors du contenu) ferme la fenêtre.
  dialogue.addEventListener("click", (e) => { if (e.target === dialogue) dialogue.close(); });
}

async function demarrer() {
  $(".pied").before($("#profil"), $("#apropos"), $("#compte"), $("#connexion-en-cours"), $("#famille"), $("#espace-famille"), $("#contributions"), $("#suivi"), $("#classes"), $("#eleves"), $("#defi"), $("#positionnement"), $("#conversations"), $("#progres"));
  capturerInvitationProf();
  etat.config = await chargerJson("config.json");
  ordonnerNavigation();
  initialiserSession();
  etat.trophees = trophees.charger(stockage());
  etat.evenements = evenements.charger(stockage());
  // Les cadres de la session précédente n'existent plus. Les parties interrompues ne sont pas des échecs.
  for (const [id, jeu] of Object.entries(etat.evenements.jeux ?? {})) {
    if (!jeu.tentatives.some((t) => t.resultat === null)) continue;
    etat.evenements.jeux = suiviJeux.interrompreJeu(etat.evenements.jeux, id);
    evenements.sauver(stockage(), etat.evenements);
  }
  etat.positionnement = positionnement.charger(stockage());
  chargerConversations();
  etat.suivi = suivi.charger(stockage());
  etat.carnet = carnetModule.charger(stockage());
  brancherOngletsDiscussions();
  brancherTrophees();
  brancherMessagesLabos();
  brancherFichierProgression();
  appliquerTheme(lireCle(preferences(), CLE_THEME));
  void chargerCharte();
  const select = $("#langue");
  for (const l of etat.config.langues) {
    const o = document.createElement("option");
    o.value = l; o.textContent = l.toUpperCase();
    select.append(o);
  }
  select.value = langueInitiale(etat.config.langues);
  await appliquerLangue(select.value);
  etat.llmActif = lireCle(sessionPreferences(), CLE_LLM) === "true";
  void chargerStatutLlm();
  $("#llm-actif").addEventListener("change", (e) => {
    etat.llmActif = e.currentTarget.checked;
    if (!etat.llmActif) { etat.contexteLia = null; etat.filResumeLia = null; }
    ecrireCle(sessionPreferences(), CLE_LLM, String(etat.llmActif));
    rafraichirControleLlm();
  });
  brancherAccessibilite();
  $("#lia-adulte").checked = lireCle(preferences(), CLE_LIA_ADULTE) === "true";
  $("#lia-adulte").addEventListener("change", (e) => ecrireCle(preferences(), CLE_LIA_ADULTE, String(e.currentTarget.checked)));
  $("#defi-ia-par-jour").addEventListener("change", (e) => {
    ecrireCle(preferences(), CLE_DEFI_IA, e.currentTarget.value);
    rafraichirReglageDefi();
  });
  select.addEventListener("change", async () => { ecrirePreference(select.value); await appliquerLangue(select.value); });

  brancherProfil();
  brancherCompte();
  brancherFamilleLocale();
  brancherNavMobile();
  brancherMenuEspaces();
  brancherCompactageBarre();
  $("#ouvrir-chat").addEventListener("click", () => {
    if ($("#panneau-chat").hidden) ouvrirChat();
    else fermerChat({ rendreFocus: true });
  });
  $("#fermer-chat").addEventListener("click", () => fermerChat({ rendreFocus: true }));
  $("#nouvelle-conversation").addEventListener("click", nouvelleConversation);
  $("#plein-ecran-chat").addEventListener("click", () => basculerPleinEcran());
  $("#ouvrir-conversations").addEventListener("click", () => { fermerChat({ rendreFocus: false }); naviguer("conversations"); });
  const seuilMobile = window.matchMedia("(max-width: 720px)");
  const boutonChat = $("#ouvrir-chat");
  const repereChat = document.createComment("Raccourci Lia sur ordinateur");
  boutonChat.before(repereChat);
  const placerAide = () => {
    if (seuilMobile.matches) $("#aide-mobile").prepend(boutonChat);
    else repereChat.after(boutonChat);
  };
  seuilMobile.addEventListener("change", placerAide);
  placerAide();

  // Comptes famille : rien n'est appelé côté Worker si la connexion est désactivée.
  initialiserDemo();
  $("#quitter-demo").addEventListener("click", quitterDemo);
  brancherFamille();
  brancherContributions();
  brancherProfesseur();
  brancherComptesSuivis();
  brancherTestRoles();
  void verifierConnexion().then(rafraichirContributions);

  ajouterBienvenue();
  brancherTemps();
  brancherMetiers();
  brancherNavigation();
  $("#recherche-notion").addEventListener("input", rendreCatalogue);
  $("#recherche-jeu").addEventListener("input", rendreJeux);
  $("#famille-jeu").addEventListener("change", rendreJeux);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
    if (!$("#panneau-chat").hidden) {
      e.preventDefault();
      fermerChat({ rendreFocus: true });
    }
  });

  const champ = $("#question");
  const mentionsChat = brancherMentions(champ, optionsMentions());
  etat.saisiesMentions.push(mentionsChat);
  const ajusterHauteur = () => { champ.style.height = "auto"; champ.style.height = `${Math.min(champ.scrollHeight, 160)}px`; };
  champ.addEventListener("input", ajusterHauteur);
  $("#formulaire").addEventListener("submit", (e) => {
    e.preventDefault();
    const q = champ.value.trim();
    if (!q || etat.envoiEnCours) return;
    const envoi = preparerEnvoi(q, mentionsChat);
    champ.value = "";
    mentionsChat.reinitialiser();
    ajusterHauteur();
    envoyer(envoi.affiche, envoi);
  });
  champ.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("#formulaire").requestSubmit(); }
  });

  // Discussions reprend le même fil que le chat flottant et garde la saisie sous les messages.
  const mentionsAccueil = brancherMentions($("#question-accueil"), { ...optionsMentions(), bouton: $("#discussions-mention") });
  etat.saisiesMentions.push(mentionsAccueil);
  $("#formulaire-accueil").addEventListener("submit", (e) => {
    e.preventDefault();
    const saisie = $("#question-accueil");
    const q = saisie.value.trim();
    if (!q || etat.envoiEnCours) return;
    const envoi = preparerEnvoi(q, mentionsAccueil);
    saisie.value = "";
    mentionsAccueil.reinitialiser();
    incrusterFil();
    envoyer(envoi.affiche, envoi);
  });
  // En capture : le fil est en place avant que la puce n'envoie sa question.
  $("#puces-accueil").addEventListener("click", (e) => { if (e.target.closest(".puce") && !etat.envoiEnCours) incrusterFil(); }, { capture: true });
  $("#nouvelle-conversation-accueil").addEventListener("click", () => {
    if (etat.envoiEnCours) return;
    if (etat.agentImmersif) quitterImmersion();
    incrusterFil();
    nouvelleConversation();
    etat.filOuvert = null;
    $("#conversations").setAttribute("data-nouveau", "");
    $("#question-accueil").value = "";
    mentionsAccueil.reinitialiser();
    rendreConversations();
    $("#question-accueil").focus({ preventScroll: true });
  });
  $("#messagerie-retour").addEventListener("click", () => {
    $("#conversations").setAttribute("data-liste-mobile", "");
    ($("#conversations-corps .fil-entree") ?? $("#messagerie-ouvrir")).focus();
  });
  $("#messagerie-ouvrir").addEventListener("click", () => {
    $("#conversations").removeAttribute("data-liste-mobile");
    selectionnerOngletDiscussions();
    $("#question-accueil").focus();
  });
  // Accueil → Discussions : la saisie prend le focus une fois l'onglet affiché.
  $("#ouvrir-discussions").addEventListener("click", () => {
    $("#conversations").removeAttribute("data-liste-mobile");
    selectionnerOngletDiscussions();
    requestAnimationFrame(() => $("#question-accueil").focus({ preventScroll: true }));
  });

  $("#ouvrir-progres").addEventListener("click", ouvrirProgres);
  $("#ouvrir-passeport").addEventListener("click", ouvrirPasseport);
  $("#ouvrir-carnet").addEventListener("click", () => void ouvrirCarnet());
  $("#modifier-carnet").addEventListener("click", () => void ouvrirCarnet({ edition: true }));
  $("#annuler-carnet").addEventListener("click", () => void ouvrirCarnet());
  $("#enregistrer-carnet").addEventListener("click", enregistrerCarnet);
  $("#entretien-clara").addEventListener("click", () => void lancerEntretien());
  $("#fermer-carnet").addEventListener("click", () => $("#carnet-orientation").close());
  $("#imprimer-carnet").addEventListener("click", () => window.print());
  $("#fermer-passeport").addEventListener("click", () => $("#passeport").close());
  $("#imprimer-passeport").addEventListener("click", () => window.print());

  brancherIdees();
  const ideeDemandee = lireIdeeDepuisAdresse();
  if (ideeDemandee) ouvrirIdee(ideeDemandee);

  const dialogue = $("#signalement");
  $("#ouvrir-signalement").addEventListener("click", ouvrirSignalement);
  brancherDialogue(dialogue, $("#fermer-signalement"));
  $("#formulaire-signalement").addEventListener("submit", async (e) => {
    e.preventDefault();
    const message = $("#texte-signalement").value.trim();
    if (!message) return;
    try {
      const r = await fetch(`${etat.config.apiUrl}/api/support`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ message, langue: etat.langue })
      });
      const d = await r.json();
      $("#retour-signalement").textContent = d.texte ?? "";
      if (d.ok) $("#texte-signalement").value = "";
    } catch {
      $("#retour-signalement").textContent = t("erreurReseau");
    }
  });

  brancherAccordeonsFixes();
  brancherCahiers();
  brancherBulle();
  $("#bascule-theme").addEventListener("click", () => {
    const suivant = themeSombre() ? "light" : "dark";
    ecrireCle(preferences(), CLE_THEME, suivant);
    appliquerTheme(suivant);
  });
  etat.cercle = monterCercle($("#minilab"), { t, langue: () => etat.langue, manipuler: (angle) => {
    const avant = etat.trophees["mini-cercle"]?.etat;
    const angles = [...new Set([...(Array.isArray(avant?.angles) ? avant.angles.filter((a) => Number.isInteger(a) && a >= 0 && a <= 360) : []), angle])];
    const cible = avant?.cible === true || angle === 90;
    etat.trophees["mini-cercle"] = { genre: "labs", etat: { angles, cible }, etoiles: Number(angles.length >= 3) + Number(cible), etoilesTotal: 2, badges: [] };
    trophees.sauver(stockage(), etat.trophees);
  } });
  $("#minilab-page").addEventListener("click", () => {
    const n = notionParId("trigo-cercle");
    if (n) ouvrirNotion(n); else location.hash = labos.adresseLabo("cercle");
  });
  afficherEcran(location.hash.slice(1), { focus: false });
  rafraichirTableau();
  void chargerLabs();
  void chargerAgents();
  await chargerCatalogue();
  if (etat.ecran === "defi") ouvrirDefi();
  if (etat.ecran === "positionnement") void ouvrirPositionnement();
  void chargerParcours();
}

function ouvrirProgres() { naviguer("progression"); }
/* ---------- Boîte à idées (formulaire natif, comme le signalement) ---------- */

const CLES_CONTEXTE_IDEE = ["page", "version", "langue", "navigation", "dialogue", "panneau", "module", "onglet", "vues"];

/** Contexte venu d'une page (éventuellement isolée) : clés connues, valeurs courtes et sans caractère spécial. */
function nettoyerContexteIdee(brut) {
  if (!brut || typeof brut !== "object") return {};
  return Object.fromEntries(CLES_CONTEXTE_IDEE
    .map((cle) => [cle, brut[cle]])
    .filter(([, v]) => typeof v === "string" && v.length <= 80 && /^[\p{L}\p{N} .,:_\/-]+$/u.test(v) && !/\d{5,}/.test(v)));
}

function ouvrirIdee(contexte = {}) {
  etat.ideeContexte = nettoyerContexteIdee(contexte);
  const resume = Object.entries(etat.ideeContexte).filter(([cle]) => ["page", "navigation", "onglet", "module", "dialogue"].includes(cle))
    .map(([, v]) => v).join(" · ");
  $("#idee-contexte").textContent = resume ? t("ideeContexte", { contexte: resume }) : "";
  $("#retour-idee").textContent = "";
  afficherCadrage(null);
  rafraichirIdeeIa();
  const icone = document.querySelector(".boite-idees .boite-idees-icone svg");
  if (icone && !$("#idee-icone").firstChild) $("#idee-icone").append(icone.cloneNode(true));
  const dialogue = $("#dialogue-idee");
  if (!dialogue.open) dialogue.showModal();
  $("#texte-idee").focus();
}

/** Le cadrage par l'IA suit le même opt-in que le tuteur (Configuration) et la disponibilité du site. */
function rafraichirIdeeIa() {
  const bouton = $("#preparer-idee");
  if (!bouton) return;
  const possible = etat.llmDisponible && etat.llmActif && etat.skills["cadrage-idee"] !== false;
  bouton.disabled = !possible;
  const aide = $("#idee-ia-aide");
  aide.dataset.i18n = possible ? "ideeIaAide" : "ideeIaInactive";
  aide.textContent = t(aide.dataset.i18n);
}

function afficherCadrage(cadrage, llm) {
  etat.ideeCadrage = cadrage;
  const bloc = $("#idee-cadrage");
  bloc.hidden = !cadrage;
  if (!cadrage) return;
  $("#idee-cadrage-nom").textContent = cadrage.titre;
  $("#idee-cadrage-besoin").textContent = cadrage.besoin;
  $("#idee-cadrage-criteres").replaceChildren(...cadrage.criteres.map((c) => element("li", { texte: c })));
  $("#idee-cadrage-zones").textContent = cadrage.zones.length ? t("ideeCadrageZones", { zones: cadrage.zones.join(", ") }) : "";
  $("#idee-cadrage-questions").replaceChildren(...cadrage.questions.map((q) => element("li", { texte: q })));
  $("#idee-cadrage-questions-bloc").hidden = !cadrage.questions.length;
  $("#idee-cadrage-llm").textContent = llm
    ? `${llm.fournisseur} · ${llm.modele} · ${llm.harness?.prompt ?? ""} · ${llm.quota?.consommes ?? "?"} / ${llm.quota?.limite ?? "?"}`
    : "";
  $("#idee-joindre").checked = true;
}

function cadrageValide(c) {
  const chaines = (l, n) => Array.isArray(l) && l.length <= n && l.every((v) => typeof v === "string" && v.length <= 600);
  return c && typeof c.titre === "string" && typeof c.besoin === "string" && chaines(c.criteres, 5) && chaines(c.zones, 3) && chaines(c.questions, 3);
}

async function preparerIdee() {
  const message = $("#texte-idee").value.trim();
  const retour = $("#retour-idee");
  if (!message) { retour.textContent = t("ideeIaVide"); $("#texte-idee").focus(); return; }
  const bouton = $("#preparer-idee");
  bouton.disabled = true;
  afficherCadrage(null);
  retour.textContent = t("ideeIaChargement");
  const contexteDemande = JSON.stringify(etat.ideeContexte ?? {});
  try {
    const r = await fetch(`${etat.config.apiUrl}/api/idee/cadrage`, {
      method: "POST", credentials: "include", headers: { "content-type": "application/json", ...enteteFamille() },
      body: JSON.stringify({ message, langue: etat.langue, contexte: etat.ideeContexte ?? {}, utiliserLlm: true })
    });
    const d = await r.json();
    // Le texte ou le contexte ont changé pendant l'appel : ce cadrage ne correspond plus à la saisie.
    if ($("#texte-idee").value.trim() !== message || JSON.stringify(etat.ideeContexte ?? {}) !== contexteDemande) {
      retour.textContent = "";
    } else if (d.ok && cadrageValide(d.cadrage)) {
      etat.ideeCadrageMessage = message;
      afficherCadrage(d.cadrage, d.llm);
      retour.textContent = "";
    } else {
      retour.textContent = d.texte ?? t("erreurReseau");
    }
  } catch {
    retour.textContent = t("erreurReseau");
  } finally {
    rafraichirIdeeIa();
  }
}

/** Contexte transmis par une page ouverte seule (fragment #idee=…, jamais envoyé au serveur). */
function lireIdeeDepuisAdresse() {
  if (!location.hash.startsWith("#idee=")) return null;
  let contexte = {};
  try { contexte = JSON.parse(decodeURIComponent(location.hash.slice(6))); } catch { contexte = {}; }
  history.replaceState(null, "", `${location.pathname}${location.search}`);
  return contexte;
}

function brancherIdees() {
  document.addEventListener("kermiclab:idee", (e) => { e.preventDefault(); ouvrirIdee(e.detail); });
  brancherDialogue($("#dialogue-idee"), $("#fermer-idee"));
  $("#preparer-idee").addEventListener("click", preparerIdee);
  // Toute modification du texte invalide le cadrage : il ne doit jamais partir avec une autre idée.
  $("#texte-idee").addEventListener("input", () => { if (etat.ideeCadrage) afficherCadrage(null); });
  $("#formulaire-idee").addEventListener("submit", async (e) => {
    e.preventDefault();
    const champ = $("#texte-idee");
    const message = champ.value.trim();
    if (!message) return;
    const bouton = e.submitter ?? $("#formulaire-idee button[type=submit]");
    bouton.disabled = true;
    try {
      const r = await fetch(`${etat.config.apiUrl}/api/idee`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          message, langue: etat.langue, contexte: etat.ideeContexte ?? {},
          ...(etat.ideeCadrage && $("#idee-joindre").checked && etat.ideeCadrageMessage === message ? { cadrage: etat.ideeCadrage } : {})
        })
      });
      const d = await r.json();
      $("#retour-idee").textContent = d.texte ?? t("erreurReseau");
      if (d.ok) { champ.value = ""; afficherCadrage(null); }
    } catch {
      $("#retour-idee").textContent = t("erreurReseau");
    } finally {
      bouton.disabled = false;
    }
  });
}

function ouvrirSignalement() { $("#retour-signalement").textContent = ""; $("#signalement").showModal(); }

/* ---------- Session, pseudo et mémorisation (ADR 0012) ---------- */

/** Mode de stockage et données de la session : cookie de mémorisation → stockage local, sinon session de l'onglet. */
function initialiserSession() {
  etat.memoire = profil.memoireActive(document.cookie);
  etat.pseudo = lireCle(stockage(), profil.CLE_PSEUDO);
  const brut = lireCle(stockage(), progression.CLE_STOCKAGE);
  // Progression gardée par une version précédente (stockage local sans cookie) : reprise dans la session.
  const ancienne = !etat.memoire && !brut ? lireCle(preferences(), progression.CLE_STOCKAGE) : null;
  etat.reprise = Boolean(ancienne);
  try { etat.progres = progression.normaliser(JSON.parse(brut ?? ancienne ?? "null")); } catch { etat.progres = progression.etatInitial(); }
  const valide = profil.validerPseudo(etat.pseudo);
  etat.pseudo = valide.ok ? valide.pseudo : null;
}

/** Passe du stockage de session au stockage local (ou l'inverse) en déplaçant pseudo et progression. */
function changerMemoire(active) {
  const ancien = stockage();
  const cahiers = lireCle(ancien, CLE_CAHIERS);
  const compte = lireCle(ancien, compteLocal.CLE_COMPTE);
  if (active) document.cookie = profil.cookieMemoire({ securise: cookieSecurise() });
  else document.cookie = profil.cookieEffacement({ securise: cookieSecurise() });
  etat.memoire = active;
  const fils = lireCle(ancien, conversations.CLE_STOCKAGE);
  const actionsSuivi = lireCle(ancien, suivi.CLE_STOCKAGE);
  const carnetSauve = lireCle(ancien, carnetModule.CLE_STOCKAGE);
  for (const cle of [profil.CLE_PSEUDO, progression.CLE_STOCKAGE, trophees.CLE_STOCKAGE, evenements.CLE_STOCKAGE, positionnement.CLE_STOCKAGE, conversations.CLE_STOCKAGE, suivi.CLE_STOCKAGE, carnetModule.CLE_STOCKAGE, CLE_CAHIERS, compteLocal.CLE_COMPTE]) effacerCle(ancien, cle);
  if (fils) ecrireCle(stockage(), conversations.CLE_STOCKAGE, fils);
  if (actionsSuivi) ecrireCle(stockage(), suivi.CLE_STOCKAGE, actionsSuivi);
  if (carnetSauve) ecrireCle(stockage(), carnetModule.CLE_STOCKAGE, carnetSauve);
  if (!active) effacerCle(preferences(), progression.CLE_STOCKAGE);
  sauverSession();
  if (cahiers) ecrireCle(stockage(), CLE_CAHIERS, cahiers);
  if (compte) ecrireCle(stockage(), compteLocal.CLE_COMPTE, compte);
}

function sauverSession() {
  if (etat.pseudo) ecrireCle(stockage(), profil.CLE_PSEUDO, etat.pseudo);
  progression.sauver(stockage(), etat.progres);
  trophees.sauver(stockage(), etat.trophees);
  evenements.sauver(stockage(), etat.evenements);
  positionnement.sauver(stockage(), etat.positionnement);
}

function messageErreurPseudo(erreur) {
  return t(`pseudoErreur_${erreur}`, { min: profil.PSEUDO_MIN, max: profil.PSEUDO_MAX });
}

function demanderPseudo() {
  const dialogue = $("#dialogue-pseudo");
  $("#pseudo-reprise").hidden = !etat.reprise;
  $("#pseudo-memoriser").checked = etat.memoire || etat.reprise;
  $("#pseudo").value = etat.pseudo ?? "";
  dialogue.showModal();
  $("#pseudo").focus();
}

function brancherProfil() {
  $("#choisir-pseudo").addEventListener("click", demanderPseudo);
  $("#formulaire-pseudo").addEventListener("submit", (e) => {
    e.preventDefault();
    const champ = $("#pseudo");
    const r = profil.validerPseudo(champ.value);
    champ.setAttribute("aria-invalid", String(!r.ok));
    $("#pseudo-erreur").textContent = r.ok ? "" : messageErreurPseudo(r.erreur);
    if (!r.ok) { champ.focus(); return; }
    etat.pseudo = r.pseudo;
    const memoriser = $("#pseudo-memoriser").checked;
    if (memoriser !== etat.memoire || etat.reprise) changerMemoire(memoriser);
    else sauverSession();
    etat.reprise = false;
    $("#dialogue-pseudo").close();
    remplirProfil();
    rafraichirTableau();
    notifier(t("pseudoBienvenue", { pseudo: etat.pseudo }), "👋");
    $(etat.ecran === "accueil" ? "#ouvrir-chat" : "#salut").focus({ preventScroll: true });
  });

  $("#formulaire-profil").addEventListener("submit", (e) => {
    e.preventDefault();
    const champ = $("#profil-pseudo");
    const r = profil.validerPseudo(champ.value);
    champ.setAttribute("aria-invalid", String(!r.ok));
    $("#profil-erreur").textContent = r.ok ? "" : messageErreurPseudo(r.erreur);
    if (!r.ok) return;
    etat.pseudo = r.pseudo;
    champ.value = r.pseudo;
    sauverSession();
    rafraichirTableau();
    notifier(t("pseudoEnregistre"), "✅");
  });
  $("#profil-memoriser").addEventListener("change", (e) => {
    changerMemoire(e.target.checked);
    rafraichirEtatMemoire();
    notifier(t(e.target.checked ? "memoireActivee" : "memoireDesactivee"), e.target.checked ? "🍪" : "🧹");
  });
  $("#effacer-donnees").addEventListener("click", (e) => {
    const bouton = e.currentTarget;
    if (bouton.dataset.confirmer !== "1") {
      bouton.dataset.confirmer = "1";
      bouton.textContent = t("effacerConfirmer");
      return;
    }
    document.cookie = profil.cookieEffacement({ securise: cookieSecurise() });
    for (const zone of [preferences(), (() => { try { return window.sessionStorage; } catch { return null; } })()]) {
      for (const cle of [profil.CLE_PSEUDO, progression.CLE_STOCKAGE, trophees.CLE_STOCKAGE, evenements.CLE_STOCKAGE, positionnement.CLE_STOCKAGE, conversations.CLE_STOCKAGE, suivi.CLE_STOCKAGE, carnetModule.CLE_STOCKAGE, CLE_CAHIERS, compteLocal.CLE_COMPTE, compteLocal.CLE_SESSION]) effacerCle(zone, cle);
      // Historiques de l'équipe professorale (un par professeur).
      for (const cle of clesEquipe(zone)) effacerCle(zone, cle);
    }
    location.reload();
  });
}

function reinitialiserEffacement() {
  const bouton = $("#effacer-donnees");
  delete bouton.dataset.confirmer;
  bouton.textContent = t("effacerDonnees");
}

function rafraichirEtatMemoire() {
  $("#profil-memoriser").checked = etat.memoire;
  $("#profil-etat-memoire").textContent = t(etat.memoire ? "progressionMemoire" : "progressionSession");
}

/** Remet l'écran Profil dans l'état enregistré : pseudo, mémorisation, bouton d'effacement non armé. */
function remplirProfil() {
  $("#profil-pseudo").value = etat.pseudo ?? "";
  $("#profil-pseudo").removeAttribute("aria-invalid");
  $("#profil-erreur").textContent = "";
  rafraichirEtatMemoire();
  reinitialiserEffacement();
}

/* ---------- Thème ---------- */

const CLE_CHARTE = "kermiclab:charte";

/**
 * Charte graphique choisie dans le back-office (ADR 0026) : la dernière connue est appliquée tout de suite (gardée
 * pour l'onglet), puis celle du serveur. Sans réponse, le site garde ses couleurs d'origine.
 */
async function chargerCharte() {
  const appliquer = (theme) => {
    const v = charte.validerTheme(theme);
    if (v.ok) charte.appliquerTheme(v.theme);
    return v.ok;
  };
  try { appliquer(JSON.parse(sessionStorage.getItem(CLE_CHARTE))); } catch { /* aucune charte gardée */ }
  try {
    const r = await fetch(`${etat.config.apiUrl}/api/theme`);
    if (!r.ok) return;
    const { theme } = await r.json();
    if (appliquer(theme)) sessionStorage.setItem(CLE_CHARTE, JSON.stringify(theme));
  } catch { /* hors ligne ou stockage indisponible : couleurs d'origine */ }
}

function themeSombre() {
  const choix = document.documentElement.dataset.theme;
  if (choix) return choix === "dark";
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

function appliquerTheme(choix) {
  if (choix === "dark" || choix === "light") document.documentElement.dataset.theme = choix;
  rafraichirTheme();
}

function rafraichirTheme() {
  const bouton = $("#bascule-theme");
  if (!bouton) return;
  const sombre = themeSombre();
  bouton.setAttribute("aria-pressed", String(sombre));
  bouton.setAttribute("aria-label", t(sombre ? "themeClair" : "themeSombre"));
  bouton.title = bouton.getAttribute("aria-label");
  bouton.querySelector("use")?.setAttribute("href", sombre ? "#i-soleil" : "#i-lune");
}

/* ---------- Nouvelle : accès pilote aux espaces existants ---------- */

const vueNouvelle = { operation: null, minuteur: null };

function sessionNouvelle() {
  const { enregistrement, session, provisoire } = compteEtat;
  const modeTest = $('meta[name="kermiclab-compte-pilote"]')?.content;
  return sessionPourNouvelle({
    active: etat.config?.experienceNouvelleActive,
    api: etat.config?.apiUrl,
    environnementTest: !!modeTest,
    recettePilote: modeTest === "recette" && etat.config?.experienceNouvelleRecetteActive === true,
    demo: demoActive() || demoContribActive(),
    lie: estLie(enregistrement),
    provisoire: !!provisoire,
    identifiant: enregistrement?.identifiant,
    serveur: session?.serveur,
    synchro: session?.synchro
  });
}

function viderCompteNouvelle() {
  vueNouvelle.operation = null;
  clearTimeout(vueNouvelle.minuteur);
  $("#nouvelle-details").hidden = true;
  for (const id of ["identifiant", "offre", "roles"]) $(`#nouvelle-${id}`).textContent = "";
}

function retourClassiqueNouvelle({ focus = true } = {}) {
  viderCompteNouvelle();
  history.replaceState(null, "", "#accueil");
  afficherEcran("accueil", { focus });
}

function rafraichirBasculeNouvelle() {
  const session = sessionNouvelle();
  $("#bascule-experience-nouvelle").hidden = !session || etat.ecran === "nouvelle";
  if (!session && etat.ecran === "nouvelle") retourClassiqueNouvelle();
}

async function afficherCompteNouvelle() {
  const session = sessionNouvelle();
  if (!session) { retourClassiqueNouvelle(); return; }
  // Deux événements de navigation peuvent ouvrir la même vue avant que la vérification soit terminée.
  if (vueNouvelle.operation?.session.jeton === session.jeton) return;
  viderCompteNouvelle();
  const operation = { session };
  vueNouvelle.operation = operation;
  $("#nouvelle-charge").hidden = false;
  let resultat;
  try { resultat = await apiCompte("souscription", { methode: "GET", jeton: session.jeton }); }
  catch { /* En cas d'indisponibilité, rester dans l'expérience de référence. */ }
  if (vueNouvelle.operation !== operation || etat.ecran !== "nouvelle") return;
  vueNouvelle.operation = null;
  const compte = vueCompteNouvelle(resultat, session, sessionNouvelle());
  if (!compte) { retourClassiqueNouvelle(); return; }
  for (const [id, valeur] of Object.entries(compte)) $(`#nouvelle-${id}`).textContent = valeur;
  $("#nouvelle-charge").hidden = true;
  $("#nouvelle-details").hidden = false;
  vueNouvelle.minuteur = setTimeout(() => {
    rafraichirBasculeNouvelle();
    if (etat.ecran === "nouvelle") void afficherCompteNouvelle();
  }, Math.max(0, Math.min(2147483647, Math.ceil(session.expire * 1000 - Date.now()))));
}

/* ---------- Navigation ---------- */

/** Les destinations de la navigation, puis les sous-écrans (rattachés à une destination). */
const DESTINATIONS = ["accueil", "education", "labs", "metiers", "jeux", "progression", "profil"];
/** « tableau-de-bord » n'est pas un écran : il ouvre l'une de ses vues (web/navigation.js, vueTableauDeBord). */
const ECRANS = [...DESTINATIONS, "tableau-de-bord", "defi", "positionnement", "conversations", "compte", "apropos", "connexion-en-cours", "nouvelle"];
const PARENTS = {
  defi: "education", positionnement: "education", apropos: "profil",
  // Vues de « Mon tableau de bord » : l'entrée de navigation est marquée page courante quand l'une d'elles est affichée.
  ...Object.fromEntries(navigation.VUES_TABLEAU_DE_BORD.map((vue) => [vue, "tableau-de-bord"])),
};
/** Anciennes adresses (#notions, #badges…) : redirigées vers la destination qui les contient. */
const ALIAS_ECRANS = { catalogue: "education", notions: "education", cahiers: "education", badges: "progression" };
const ANCRES_ALIAS = { badges: "#progres", cahiers: "#ecran-cahiers" };
/** Destination d'un écran (À propos → Profil → Mon tableau de bord). */
const sectionDe = (ecran) => { const parent = PARENTS[ecran] ?? ecran; return PARENTS[parent] ?? parent; };

function rafraichirEntete() {
  const accueil = etat.ecran === "accueil";
  // Bandeau coloré de l'espace courant (ADR 0039 § 4).
  document.documentElement.dataset.espace = navigation.espaceDe(etat.ecran);
  $("#salut").textContent = accueil
    ? etat.pseudo ? t("salut", { pseudo: etat.pseudo }) : t("salutAnonyme")
    : t({ education: "navEducation", labs: "navLabs", metiers: "navMetiers", jeux: "navJeux", progression: "navProgression", defi: "navDefi", positionnement: "navPositionnement", conversations: "navDiscussions", profil: "navProfil", famille: "familleTitre", "espace-famille": "efTitre", "connexion-en-cours": "connexionEnCours", compte: "compteTitre", nouvelle: "nouvelleTitre", contributions: "contribTitre", suivi: "navSuivi", classes: "navClasses", eleves: "navEleves", apropos: "navAPropos" }[etat.ecran]);
  $("#accroche").textContent = t(accueil ? "accroche" : etat.ecran === "connexion-en-cours" ? "connexionEnCoursAide" : `${etat.ecran}Intro`);
  const suivi = etat.ecran === "progression" ? compteSuiviCourant() : null;
  if (suivi) {
    $("#salut").textContent = t("progressionTitreSuivi", { nom: suivi.nom });
    $("#accroche").textContent = suivi.bilan ? t("progressionAccrocheSuivi", { date: dateCourte(suivi.bilan.jour) }) : t("progressionAccrocheSansBilan");
  }
}

/** Vue ouverte par « Mon tableau de bord » : la dernière consultée si elle est encore proposée dans ses filtres. */
function resoudreTableauDeBord(cle) {
  if (cle !== "tableau-de-bord") return cle;
  const disponibles = [...document.querySelectorAll("#navigation-personnelle [data-nav]")].filter((b) => !b.hidden).map((b) => b.dataset.nav);
  return navigation.vueTableauDeBord({ derniere: etat.vueTableauDeBord, disponibles, prof: profActif() });
}

function afficherEcran(cle, { focus = true } = {}) {
  const adresseLabo = labos.lireAdresseLabo(`#${cle}`);
  const demande = resoudreTableauDeBord(adresseLabo ? "labs" : ALIAS_ECRANS[cle] ?? cle);
  const ecran = ECRANS.includes(demande) && (demande !== "contributions" || contributionsActives()) ? demande : "accueil";
  if (ecran === "nouvelle" && !sessionNouvelle()) { retourClassiqueNouvelle({ focus }); return; }
  const changement = ecran !== etat.ecran;
  etat.ecran = ecran;
  if (ecran !== "nouvelle") viderCompteNouvelle();
  rafraichirBasculeNouvelle();
  if (sectionDe(ecran) === "tableau-de-bord" && ecran !== "connexion-en-cours") etat.vueTableauDeBord = ecran;
  if (changement && $("#bulle-lab").open) $("#bulle-lab").close();
  document.querySelectorAll("[data-ecrans]").forEach((zone) => {
    zone.hidden = !zone.dataset.ecrans.split(" ").includes(etat.ecran);
  });
  marquerNavigation(sectionDe(etat.ecran));
  $("#ouvrir-connexion").hidden = !$("#navigation-personnelle").hidden;
  // Sous-navigation allégée (lot 9, ADR 0039) : seules les vues de l'espace affiché ; les autres sont dans « Mes espaces ».
  const groupe = navigation.groupeVue(ecran);
  let vuesDuGroupe = 0;
  for (const bouton of document.querySelectorAll("#navigation-personnelle [data-nav]")) {
    if (bouton.dataset.nav === ecran) bouton.setAttribute("aria-current", "page");
    else bouton.removeAttribute("aria-current");
    const autre = !!groupe && navigation.groupeVue(bouton.dataset.nav) !== groupe;
    bouton.toggleAttribute("data-autre-espace", autre);
    if (!autre && !bouton.hidden) vuesDuGroupe += 1;
  }
  $("#navigation-personnelle").toggleAttribute("data-une-vue", vuesDuGroupe < 2);
  if (changement) fermerMenuEspaces({ focus: false });
  if (!$("#menu-espaces").hidden) rendreMenuEspaces();
  rafraichirEntete();
  etat.moteur?.contexte({ section: sectionDe(etat.ecran) });
  if (ecran === "labs") {
    void chargerLabsImportes();
    afficherLabo(adresseLabo, { focus });
  } else quitterLabo();
  decouvrirEnSilence("section", sectionDe(etat.ecran));
  if (changement && (ecran === "defi" || ecran === "positionnement")) {
    if (etat.catalogueEnCours) {
      $(`#${ecran}-corps`).replaceChildren(element("p", {
        classe: "doux", cle: "catalogueChargement", attributs: { role: "status" }
      }));
    } else if (ecran === "defi") ouvrirDefi();
    else void ouvrirPositionnement();
  }
  if (etat.ecran === "conversations") rendreConversations();
  // Discussions (ADR 0050 §8) : la question est au centre ; le chat flottant se replie et son bouton s'efface.
  if (etat.ecran === "conversations" && !$("#panneau-chat").hidden) fermerChat({ rendreFocus: false });
  $("#ouvrir-chat").hidden = etat.ecran === "conversations";
  if (etat.ecran === "metiers" && changement) void ouvrirMetiers();
  if (etat.ecran !== "metiers") fermerVueMetiers();
  if (etat.ecran === "progression") {
    if (Object.keys(etat.trophees).some((id) => id.startsWith("lab-"))) void chargerLabsImportes();
    rendreProgression();
    if (changement) void preparerComptesSuivis();
  }
  if (etat.ecran === "contributions" && changement) void ouvrirContributions();
  if (etat.ecran === "compte") rafraichirCompte();
  if (etat.ecran === "nouvelle" && changement) void afficherCompteNouvelle();
  if (etat.ecran === "espace-famille" && changement) void ouvrirEspaceFamille();
  if (etat.ecran === "profil" && changement) remplirProfil();
  if (etat.ecran === "suivi" && changement) void ouvrirTableauProf();
  if (etat.ecran === "classes" && changement) void ouvrirClasses();
  if (etat.ecran === "eleves" && changement) void ouvrirEleves();
  if (etat.ecran === "profil" && changement && profActif()) remplirProfilProf();
  const ancre = ANCRES_ALIAS[cle] ? $(ANCRES_ALIAS[cle]) : null;
  if (ancre?.hidden && ancre.id === "ecran-cahiers") basculerAccordeonFixe(document.querySelector('[aria-controls="ecran-cahiers"]'), true);
  if (focus && !etat.vueLabo) {
    window.scrollTo({ top: 0, behavior: "instant" });
    $(ecran === "labs" ? "#labs-titre" : "#salut").focus({ preventScroll: true });
    if (ancre && !ancre.hidden) ancre.scrollIntoView({ block: "start", behavior: "instant" });
  }
}

function naviguer(cle) {
  cle = resoudreTableauDeBord(cle);
  if (location.hash !== `#${cle}`) history.pushState(null, "", `#${cle}`);
  afficherEcran(cle);
}

/**
 * Une seule entrée par barre est marquée « page courante » : l'entrée directe de l'écran si la configuration l'affiche
 * (Contributions, Mes classes…), sinon sa destination (un sous-écran marque sa destination, une vue du tableau de bord
 * marque « Mon tableau de bord »).
 */
function marquerNavigation(cle) {
  // « Ma famille » mène à l'Espace famille : il est la page courante quand cet écran est affiché.
  const familles = [$("#nav-famille"), $("#nav-mobile-famille")];
  const groupes = [
    // L'avatar est l'entrée « Mon espace » (ADR 0039 § 3) : page courante quand une vue personnelle est affichée.
    [...document.querySelectorAll(".barre-laterale .nav-bouton[data-nav], .barre-pied .profil-carte[data-action=\"profil\"]")],
    [...document.querySelectorAll(".nav-mobile .nav-mobile-bouton[data-nav], #nav-mobile-autres .nav-mobile-bouton[data-nav], .profil-mobile[data-action=\"profil\"]")],
  ];
  for (const boutons of groupes) {
    const famille = boutons.find((b) => familles.includes(b));
    const surFamille = !!famille && !famille.hidden && etat.ecran === "espace-famille" && famille.dataset.nav === "espace-famille";
    // L'avatar ouvre le Profil, mais représente toutes les vues personnelles (« Mon espace », ADR 0039 § 3), sauf si la
    // configuration remet l'entrée « Mon tableau de bord » dans cette barre : elle seule est alors la page courante.
    const entreeTdb = boutons.some((b) => !b.classList.contains("profil-carte") && b.dataset.nav === "tableau-de-bord" && !b.hidden && !("navRetire" in b.dataset));
    const cleDe = (b) => (b.classList.contains("profil-carte") ? (entreeTdb ? "profil" : "tableau-de-bord") : b.dataset.nav ?? b.dataset.action);
    const direct = etat.ecran !== cle && boutons.some((b) => !familles.includes(b) && !b.hidden && cleDe(b) === etat.ecran);
    const cible = direct ? etat.ecran : cle;
    for (const b of boutons) {
      const courant = familles.includes(b) ? surFamille : !surFamille && cleDe(b) === cible;
      if (courant) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    }
  }
  for (const b of document.querySelectorAll("#nav-reserve [aria-current]")) b.removeAttribute("aria-current");
  // « Plus » porte la page courante quand elle est l'une des entrées qu'il regroupe.
  const plus = $("#nav-mobile-plus");
  if ($("#nav-mobile-autres [aria-current]")) plus.setAttribute("aria-current", "page"); else plus.removeAttribute("aria-current");
}

/** Ordre des entrées (config.json, clé « navigation ») : barre latérale et barre du bas. */
function ordonnerNavigation() {
  const ordre = navigation.ordreNavigation(etat.config?.navigation);
  const reserve = $("#nav-reserve");
  navigation.appliquerOrdre($(".barre-laterale .nav"), reserve, ordre);
  navigation.appliquerOrdre($(".nav-mobile"), reserve, ordre, { avant: $("#nav-mobile-plus") });
}

/* ---------- Barre du bas (mobile) : entrées liées au compte ou au rôle ---------- */
// Six destinations fixes ; au-delà, les entrées « Ma famille », « Contributions » et « Suivi » (affichées selon le compte
// et le rôle) iraient sous 44 px à 320 px de large. Une seule visible : elle reste dans la barre. Deux ou plus : elles
// passent dans le panneau « Plus », ouvert au-dessus de la barre.
const NAV_MOBILE_EXTRAS = ["#nav-mobile-discussions", "#nav-mobile-famille", "#nav-mobile-contributions", "#nav-mobile-suivi"];

function agencerNavMobile() {
  const barre = $(".nav-mobile");
  const panneau = $("#nav-mobile-autres");
  const plus = $("#nav-mobile-plus");
  // Les entrées retirées par la configuration restent dans la réserve (web/navigation.js).
  const extras = NAV_MOBILE_EXTRAS.map((id) => $(id)).filter((b) => !("navRetire" in b.dataset));
  const regrouper = extras.filter((b) => !b.hidden).length > 1;
  for (const b of extras) (regrouper ? panneau : barre).insertBefore(b, regrouper ? null : plus);
  plus.hidden = !regrouper;
  if (!regrouper) fermerNavMobilePlus({ focus: false });
  ajusterEspacesMobile();
  marquerNavigation(sectionDe(etat.ecran));
}

function fermerNavMobilePlus({ focus = true } = {}) {
  const plus = $("#nav-mobile-plus");
  if (plus.getAttribute("aria-expanded") !== "true") return;
  plus.setAttribute("aria-expanded", "false");
  $("#nav-mobile-autres").hidden = true;
  if (focus) plus.focus({ preventScroll: true });
}

function brancherNavMobile() {
  const plus = $("#nav-mobile-plus");
  const panneau = $("#nav-mobile-autres");
  plus.addEventListener("click", () => {
    const ouvrir = plus.getAttribute("aria-expanded") !== "true";
    if (!ouvrir) { fermerNavMobilePlus(); return; }
    plus.setAttribute("aria-expanded", "true");
    panneau.hidden = false;
    panneau.querySelector(".nav-mobile-bouton:not([hidden])")?.focus({ preventScroll: true });
  });
  // Un choix dans le panneau, un clic ailleurs ou Échap le referment.
  panneau.addEventListener("click", (e) => { if (e.target.closest("[data-nav]")) fermerNavMobilePlus({ focus: false }); });
  document.addEventListener("click", (e) => {
    if (!panneau.hidden && !panneau.contains(e.target) && !plus.contains(e.target)) fermerNavMobilePlus({ focus: false });
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panneau.hidden) fermerNavMobilePlus(); });
  // Les entrées s'affichent ou se masquent selon le compte et le rôle (plusieurs modules) : on suit leur attribut hidden.
  const observateur = new MutationObserver(agencerNavMobile);
  for (const id of NAV_MOBILE_EXTRAS) observateur.observe($(id), { attributes: true, attributeFilter: ["hidden"] });
  agencerNavMobile();
}

/* ---------- Menu « Mes espaces » : accès rapides de la barre de navigation (lot 9, ADR 0039) ----------
   Les espaces liés au compte et au rôle (famille, professeur, contributions) ne sont pas des destinations de la barre :
   un seul bouton les regroupe, avec un raccourci par enfant et par classe et les actions principales. Le même panneau
   s'ouvre depuis la barre latérale (ou du haut) et depuis la barre du bas sur mobile. */
const BOUTONS_ESPACES = ["#nav-espaces", "#nav-mobile-espaces"];
let boutonMenuEspaces = null;

function sectionsEspacesCourantes() {
  const m = familleEtat.moi;
  return navigation.sectionsEspaces({
    famille: m?.parent ? "parent" : m && !$("#nav-famille").hidden ? "membre" : null,
    enfants: m?.parent ? familleEtat.tableau?.enfants ?? [] : [],
    prof: profActif(),
    classes: profEtat.eleves?.classes ?? profEtat.classes?.classes ?? [],
    contributions: !$("#nav-contributions").hidden,
  });
}

const LIBELLE_ECRAN_ESPACE = { "espace-famille": "efTitre", compte: "navFamille", suivi: "navSuivi", classes: "navClasses", eleves: "navEleves", contributions: "navContributions" };
const ICONE_ECRAN_ESPACE = { "espace-famille": "i-famille", compte: "i-famille", suivi: "i-boussole", classes: "i-equipe", eleves: "i-utilisateur", contributions: "i-crayon" };
const ACTION_ESPACE = { "activite-famille": "actDonner", "ajouter-enfant": "efAjouter", "activite-prof": "actDonner", "nouvelle-classe": "profNouvelleClasse" };

function lienEspace(l) {
  if (l.type === "ecran") {
    const b = element("button", { classe: "menu-espaces-lien", attributs: { type: "button", "data-nav": l.cle } });
    b.append(icone(ICONE_ECRAN_ESPACE[l.cle] ?? "i-fleche"), element("span", { texte: t(LIBELLE_ECRAN_ESPACE[l.cle]) }));
    if (etat.ecran === l.cle) b.setAttribute("aria-current", "page");
    return b;
  }
  if (l.type === "compte" || l.type === "classe") {
    const compte = l.type === "compte";
    const b = element("button", { classe: "menu-espaces-puce", attributs: {
      type: "button", [compte ? "data-espace-compte" : "data-espace-classe"]: compte ? l.cle : l.id,
      "aria-label": t(compte ? "espacesEnfantAria" : "espacesClasseAria", { nom: l.texte }),
    } });
    b.append(element("span", { classe: "pastille-initiale", texte: compte ? (l.texte.trim()[0] ?? "?").toUpperCase() : "" }), element("span", { texte: l.texte }));
    if (!compte) b.firstChild.replaceChildren(icone("i-equipe"));
    return b;
  }
  return element("button", { classe: "secondaire petit-bouton", texte: t(ACTION_ESPACE[l.action]), attributs: { type: "button", "data-espace-action": l.action } });
}

/**
 * Barre du bas : au plus 7 entrées tactiles de 44 px à 320 px de large. Quand la configuration y met déjà les entrées de
 * rôle (sous « Plus »), le bouton « Espaces » ne s'ajoute pas : ces écrans y sont déjà.
 */
function ajusterEspacesMobile(disponible = sectionsEspacesCourantes().length > 0) {
  const bouton = $("#nav-mobile-espaces");
  const autres = document.querySelectorAll(".nav-mobile .nav-mobile-bouton:not([hidden]):not(#nav-mobile-espaces)").length;
  bouton.hidden = !disponible || autres >= 7;
  if (bouton.hidden && boutonMenuEspaces === bouton) fermerMenuEspaces({ focus: false });
}

function icone(id) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "ico");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", `#${id}`);
  svg.append(use);
  return svg;
}

function rendreMenuEspaces() {
  const sections = sectionsEspacesCourantes();
  $("#nav-espaces").hidden = !sections.length;
  ajusterEspacesMobile(sections.length > 0);
  if (!sections.length) { fermerMenuEspaces({ focus: false }); $("#menu-espaces-sections").replaceChildren(); return; }
  if ($("#menu-espaces").hidden) return;
  $("#menu-espaces-sections").replaceChildren(...sections.map((section) => {
    const bloc = element("section", { classe: "menu-espaces-groupe", attributs: { "data-espace-carte": section.id, "aria-labelledby": `menu-espaces-${section.id}` } });
    bloc.append(element("h2", { classe: "menu-espaces-titre", texte: t(`espacesGroupe_${section.id}`), attributs: { id: `menu-espaces-${section.id}` } }));
    const parType = (types) => section.liens.filter((l) => types.includes(l.type));
    const liens = element("div", { classe: "menu-espaces-liens" });
    liens.append(...parType(["ecran"]).map(lienEspace));
    bloc.append(liens);
    const puces = parType(["compte", "classe"]);
    if (puces.length) {
      bloc.append(element("p", { classe: "menu-espaces-sous", texte: t(section.id === "famille" ? "espacesEnfants" : "espacesClasses") }));
      const liste = element("div", { classe: "menu-espaces-puces" });
      liste.append(...puces.map(lienEspace));
      bloc.append(liste);
    } else if (section.id === "famille" && familleEtat.moi?.parent && !familleEtat.tableau) {
      bloc.append(element("p", { classe: "doux petit", texte: t("espacesChargement") }));
    }
    const actions = parType(["action"]);
    if (actions.length) {
      const zone = element("div", { classe: "actions menu-espaces-actions" });
      zone.append(...actions.map(lienEspace));
      bloc.append(zone);
    }
    return bloc;
  }));
}

/** Famille du parent et élèves du professeur : chargés à l'ouverture du menu s'ils ne le sont pas encore. */
async function chargerDonneesEspaces() {
  const attentes = [];
  if (familleEtat.moi?.parent && !familleEtat.tableau) attentes.push(chargerTableauFamille());
  if (profActif() && !profEtat.eleves) attentes.push(ouvrirEleves());
  await Promise.allSettled(attentes);
}

function placerMenuEspaces() {
  const panneau = $("#menu-espaces");
  if (panneau.hidden || !boutonMenuEspaces) return;
  const r = boutonMenuEspaces.getBoundingClientRect();
  const marge = 12;
  const largeur = Math.min(380, innerWidth - 2 * marge);
  Object.assign(panneau.style, { width: `${largeur}px`, top: "", bottom: "", left: "", maxHeight: "" });
  const borne = (x) => Math.round(Math.min(Math.max(marge, x), innerWidth - largeur - marge));
  const lateral = getComputedStyle($(".barre-laterale")).flexDirection === "column" && boutonMenuEspaces.id === "nav-espaces";
  if (boutonMenuEspaces.id === "nav-mobile-espaces") {
    // Barre du bas : au-dessus de la barre.
    panneau.style.left = `${borne(r.right - largeur)}px`;
    panneau.style.bottom = `${Math.round(innerHeight - r.top + 8)}px`;
    panneau.style.maxHeight = `${Math.round(r.top - 8 - marge)}px`;
  } else if (lateral) {
    // Barre latérale ou rail : à droite du bouton.
    panneau.style.left = `${Math.round(Math.min(r.right + 8, innerWidth - largeur - marge))}px`;
    const haut = Math.max(marge, Math.min(r.top, innerHeight - panneau.offsetHeight - marge));
    panneau.style.top = `${Math.round(haut)}px`;
    panneau.style.maxHeight = `${Math.round(innerHeight - haut - marge)}px`;
  } else {
    // Barre du haut : sous le bouton.
    panneau.style.left = `${borne(r.left)}px`;
    panneau.style.top = `${Math.round(r.bottom + 8)}px`;
    panneau.style.maxHeight = `${Math.round(innerHeight - r.bottom - 8 - marge)}px`;
  }
}

function ouvrirMenuEspaces(bouton) {
  const panneau = $("#menu-espaces");
  boutonMenuEspaces = bouton;
  panneau.hidden = false;
  for (const id of BOUTONS_ESPACES) $(id).setAttribute("aria-expanded", String($(id) === bouton));
  document.documentElement.toggleAttribute("data-menu-espaces", true);
  rendreMenuEspaces();
  placerMenuEspaces();
  panneau.querySelector("button")?.focus({ preventScroll: true });
  void chargerDonneesEspaces().then(() => {
    if (panneau.hidden) return;
    // Le rendu remplace les boutons : le focus revient au premier s'il était dans le menu.
    const focusDedans = panneau.contains(document.activeElement);
    rendreMenuEspaces();
    placerMenuEspaces();
    if (focusDedans) panneau.querySelector("button")?.focus({ preventScroll: true });
  });
}

function fermerMenuEspaces({ focus = true } = {}) {
  const panneau = $("#menu-espaces");
  if (panneau.hidden) return;
  panneau.hidden = true;
  for (const id of BOUTONS_ESPACES) $(id).setAttribute("aria-expanded", "false");
  document.documentElement.toggleAttribute("data-menu-espaces", false);
  if (focus) boutonMenuEspaces?.focus({ preventScroll: true });
}

/**
 * Barre du haut (≥ 1 024 px) : si les entrées ne tiennent pas sur une ligne, elle se compacte par paliers (icônes des
 * onglets, pseudo de l'avatar, nom du site, libellé de « Mes espaces », marges) jusqu'à ce que tout soit visible.
 */
const PALIER_COMPACT_MAX = 5;
let compactageDemande = 0;
function compacterBarre() {
  const barre = $(".barre-laterale");
  const nav = barre.querySelector(".nav");
  barre.removeAttribute("data-compact");
  if (getComputedStyle(barre).flexDirection !== "row") return;
  const deborde = () => nav.scrollWidth > nav.clientWidth + 1 || barre.scrollWidth > barre.clientWidth + 1;
  for (let palier = 1; palier <= PALIER_COMPACT_MAX && deborde(); palier += 1) barre.dataset.compact = String(palier);
}
function demanderCompactage() {
  cancelAnimationFrame(compactageDemande);
  compactageDemande = requestAnimationFrame(compacterBarre);
}
function brancherCompactageBarre() {
  addEventListener("resize", demanderCompactage);
  const observateur = new MutationObserver(demanderCompactage);
  for (const n of document.querySelectorAll(".barre-laterale .nav-bouton, .barre-laterale .profil-carte")) {
    observateur.observe(n, { attributes: true, attributeFilter: ["hidden"], childList: true, subtree: true, characterData: true });
  }
  document.fonts?.ready?.then(demanderCompactage);
  demanderCompactage();
}

/** Exécute `action` quand l'élément est affiché (contenu chargé après la navigation), au plus 5 s après. */
function quandVisible(el, action) {
  const debut = Date.now();
  const essai = () => {
    if (el.offsetParent || el.getClientRects().length) action();
    else if (Date.now() - debut < 5000) setTimeout(essai, 100);
  };
  essai();
}

function defilerVers(el) {
  el.scrollIntoView({ block: "start", behavior: mouvementReduit() ? "auto" : "smooth" });
}

function ouvrirAjoutEnfant() {
  if (etat.ecran !== "espace-famille") naviguer("espace-famille");
  const ajout = $("#ef-ajout");
  ajout.open = true;
  quandVisible(ajout, () => { defilerVers(ajout); ajout.querySelector("input:not([type=radio]), input")?.focus({ preventScroll: true }); });
}

function ouvrirNouvelleClasse() {
  if (etat.ecran !== "classes") naviguer("classes");
  const ajout = $("#classes-ajout");
  ajout.open = true;
  quandVisible(ajout, () => { defilerVers(ajout); $("#classe-nom").focus({ preventScroll: true }); });
}

function ouvrirCompteSuiviDepuisMenu(cle) {
  etat.compteSuivi = cle;
  if (etat.ecran === "progression") choisirCompteSuivi(cle);
  else naviguer("progression");
}

function ouvrirClasseDepuisMenu(classeId) {
  profEtat.filtre = classeId;
  if (etat.ecran === "eleves" && profEtat.eleves) rendreEleves();
  else naviguer("eleves");
}

async function actionEspace(action) {
  if (action === "ajouter-enfant") ouvrirAjoutEnfant();
  else if (action === "nouvelle-classe") ouvrirNouvelleClasse();
  else if (action === "activite-famille") {
    if (etat.ecran !== "espace-famille") naviguer("espace-famille");
    await chargerDonneesEspaces();
    ouvrirDialogueActiviteFamille();
  } else if (action === "activite-prof") {
    if (etat.ecran !== "suivi") naviguer("suivi");
    await chargerDonneesEspaces();
    ouvrirDialogueActivite();
  }
}

function brancherMenuEspaces() {
  const panneau = $("#menu-espaces");
  for (const id of BOUTONS_ESPACES) {
    $(id).addEventListener("click", (e) => {
      if (!panneau.hidden && boutonMenuEspaces === e.currentTarget) fermerMenuEspaces();
      else ouvrirMenuEspaces(e.currentTarget);
    });
  }
  panneau.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    // Les entrées `data-nav` sont suivies par le gestionnaire global de la navigation.
    fermerMenuEspaces({ focus: false });
    if (b.dataset.espaceCompte) ouvrirCompteSuiviDepuisMenu(b.dataset.espaceCompte);
    else if (b.dataset.espaceClasse) ouvrirClasseDepuisMenu(b.dataset.espaceClasse);
    else if (b.dataset.espaceAction) void actionEspace(b.dataset.espaceAction);
  });
  document.addEventListener("click", (e) => {
    if (panneau.hidden || panneau.contains(e.target) || BOUTONS_ESPACES.some((id) => $(id).contains(e.target))) return;
    fermerMenuEspaces({ focus: false });
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panneau.hidden) fermerMenuEspaces(); });
  addEventListener("resize", () => fermerMenuEspaces({ focus: false }));
  // Les droits (famille, professeur, contributions) sont posés par plusieurs modules sur les entrées de navigation.
  const observateur = new MutationObserver(() => rendreMenuEspaces());
  for (const id of ["#nav-famille", "#nav-suivi", "#nav-contributions"]) observateur.observe($(id), { attributes: true, attributeFilter: ["hidden"] });
  $("#ef-ajouter-enfant").addEventListener("click", ouvrirAjoutEnfant);
  $("#classes-nouvelle").addEventListener("click", ouvrirNouvelleClasse);
  $("#eleves-activite").addEventListener("click", () => {
    const classes = profEtat.eleves?.classes ?? [];
    ouvrirDialogueActivite({ classeId: classes.some((c) => c.id === profEtat.filtre) ? profEtat.filtre : null });
  });
  rendreMenuEspaces();
}

/** Accordéons écrits dans la page (mini-lab, cahiers) : même comportement que ceux de l'arbre Éducation. */
function basculerAccordeonFixe(bouton, visible = bouton.getAttribute("aria-expanded") !== "true") {
  if (!bouton) return;
  bouton.setAttribute("aria-expanded", String(visible));
  $(`#${bouton.getAttribute("aria-controls")}`).hidden = !visible;
}

function brancherAccordeonsFixes() {
  document.querySelectorAll("button[data-accordeon-fixe][aria-controls]").forEach((bouton) => {
    bouton.addEventListener("click", () => {
      basculerAccordeonFixe(bouton);
      // Lot 4 (ADR 0039) : sur grand écran, « Mes cahiers » est dans la colonne de droite mais son panneau s'ouvre sous
      // la liste des notions ; un panneau ouvert hors de l'écran y est amené.
      const panneau = $(`#${bouton.getAttribute("aria-controls")}`);
      if (bouton.getAttribute("aria-expanded") !== "true" || !panneau) return;
      const r = panneau.getBoundingClientRect();
      if (r.top < 0 || r.top > window.innerHeight - 80) {
        panneau.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }
    });
  });
}

/* ---------- Temps actif (web/temps-actif.js) ---------- */
// Une seule source : le moteur reçoit les interactions de la page et le signal des pages ouvertes en bulle.
// Le cumul est écrit dans la progression locale toutes les 15 s et dès que la page est cachée ou quittée.
// Aucun appel réseau : le temps ne quitte jamais l'appareil.
const INTERVALLE_ENREGISTREMENT_MS = 15_000;

function brancherTemps() {
  etat.moteur = creerMoteurTemps({ visible: !document.hidden });
  etat.moteur.contexte({ section: sectionDe(etat.ecran) });
  const signal = () => etat.moteur?.signal();
  for (const evenement of ["pointerdown", "keydown", "touchstart", "wheel"]) {
    document.addEventListener(evenement, signal, { capture: true, passive: true });
  }
  document.addEventListener("visibilitychange", () => {
    etat.moteur?.visibilite(!document.hidden);
    if (document.hidden) enregistrerTemps();
  });
  window.addEventListener("pagehide", enregistrerTemps);
  setInterval(enregistrerTemps, INTERVALLE_ENREGISTREMENT_MS);
}

function enregistrerTemps() {
  if (!etat.moteur || !etat.progres) return;
  const releve = etat.moteur.relever();
  if (!releve.total) return;
  const { p, nouveaux } = progression.ajouterTemps(etat.progres, releve);
  etat.progres = p;
  progression.sauver(stockage(), etat.progres);
  for (const b of nouveaux) notifier(t("badgeDebloque", { nom: t(`badge_${b.id}`) }), b.icone);
  if (document.hidden) return;
  rendreApercu();
  if (etat.ecran === "progression") rendreProgression();
}

/** « 2 h 14 min », « 5 min », ou « moins d'une minute » : jamais de secondes. */
function formaterDuree(ms) {
  const { heures, minutes } = experiences.decomposerDuree(ms);
  if (heures) return t("dureeHeures", { h: heures, m: minutes });
  return minutes ? t("dureeMinutes", { m: minutes }) : t("dureeMoinsMinute");
}

/**
 * La navigation et l'affichage du lien direct sont indépendants du chargement du catalogue.
 */
function brancherNavigation() {
  const suivreAdresse = () => {
    const cle = location.hash.slice(1);
    if (!cle || ECRANS.includes(ALIAS_ECRANS[cle] ?? cle) || labos.lireAdresseLabo(location.hash)) afficherEcran(cle);
  };
  window.addEventListener("popstate", suivreAdresse);
  window.addEventListener("hashchange", suivreAdresse);
  document.addEventListener("click", (e) => {
    const bouton = e.target.closest("[data-nav], [data-action]");
    if (!bouton || bouton.closest("dialog")) return;
    const cle = bouton.dataset.nav ?? bouton.dataset.action;
    if (ECRANS.includes(cle)) naviguer(cle);
    else if (cle === "aide") ouvrirSignalement();
    else if (cle === "question") ouvrirChat();
  });
}

/* ---------- Espace Métiers (ADR 0041) : des notions KermicLab aux gestes professionnels ---------- */

const SVG_NS = "http://www.w3.org/2000/svg";
const espaceMetiers = { carte: null, graphe: null, positions: null, cleAnneaux: null, couleurs3d: null, categorie: "", niveau: "", recherche: "", page: 1, selection: null, vue: null, chargement: null };
// Liste des métiers par pages (chantier Métiers, lot 5) : le référentiel grandit avec l'import ONISEP.
const METIERS_PAR_PAGE = 50;

function svgElement(balise, attributs = {}) {
  const n = document.createElementNS(SVG_NS, balise);
  for (const [k, v] of Object.entries(attributs)) n.setAttribute(k, v);
  return n;
}

/** Première visite : charge les métiers et le graphe du référentiel (fichiers statiques produits par le build). */
async function ouvrirMetiers() {
  if (!espaceMetiers.carte) {
    espaceMetiers.chargement ??= (async () => {
      const [donnees, graphe] = await Promise.all([fetch("metiers.json"), fetch("referentiel-graphe.json")].map(async (r) => {
        const reponse = await r;
        if (!reponse.ok) throw new Error(String(reponse.status));
        return reponse.json();
      }));
      espaceMetiers.carte = metiers.preparerCarte(donnees);
      espaceMetiers.graphe = grapheRef.decompacter(graphe);
      espaceMetiers.couleurs3d = couleursGraphe(grapheRef.indicateurs(espaceMetiers.graphe).disciplines.map((d) => d.discipline));
    })();
    try { await espaceMetiers.chargement; } catch {
      espaceMetiers.chargement = null;
      $("#metiers-etat").textContent = t("metiersErreur");
      return;
    }
    rendreCategoriesMetiers();
    rendreNiveauxMetiers();
    // Attribution exigée par la licence des données sources (ODbL pour l'ONISEP, chantier Métiers).
    const sources = espaceMetiers.carte.donnees.sources ?? [];
    $("#metiers-sources").hidden = !sources.length;
    $("#metiers-sources").textContent = t("metiersSources", { sources: sources.map((x) => `${x.producteur}, « ${x.nom} » (${x.date}), licence ${x.licence}`).join(" ; ") });
  }
  rendreMetiers();
}

function fermerVueMetiers() {
  espaceMetiers.vue?.detruire();
  espaceMetiers.vue = null;
}

function rendreCategoriesMetiers() {
  const zone = $("#metiers-categories");
  const puce = (id, libelle) => {
    const b = element("button", { classe: "puce-niveau", texte: libelle, attributs: { type: "button", "aria-pressed": String(espaceMetiers.categorie === id), "data-categorie": id } });
    b.addEventListener("click", () => { espaceMetiers.categorie = id; espaceMetiers.selection = null; espaceMetiers.page = 1; rendreCategoriesMetiers(); rendreMetiers(); });
    return b;
  };
  zone.replaceChildren(puce("", t("metiersToutes")), ...espaceMetiers.carte.donnees.categories.map((c) => puce(c.id, c.libelle)));
}

/** Niveaux d'accès proposés au filtre : seulement ceux que portent des métiers du référentiel. */
function rendreNiveauxMetiers() {
  const presents = new Set(espaceMetiers.carte.donnees.metiers.map((m) => m.niveauAcces).filter(Boolean));
  const choix = $("#metiers-niveau");
  const option = (valeur, texte) => element("option", { texte, attributs: { value: valeur } });
  choix.replaceChildren(option("", t("metiersTousNiveaux")), ...metiers.NIVEAUX_ACCES.filter((n) => presents.has(n)).map((n) => option(n, t(`metiersNiveau_${n}`))));
  choix.value = espaceMetiers.niveau;
  choix.closest(".metiers-filtres").hidden = !presents.size;
}

function choisirMetiers(selection, { defiler = true } = {}) {
  const meme = espaceMetiers.selection && selection && espaceMetiers.selection.type === selection.type && espaceMetiers.selection.id === selection.id;
  espaceMetiers.selection = meme ? null : selection;
  rendreMetiers();
  if (defiler && espaceMetiers.selection) $("#metiers-detail").scrollIntoView({ block: "nearest", behavior: mouvementReduit() ? "auto" : "smooth" });
}

function rendreMetiers() {
  const { carte } = espaceMetiers;
  if (!carte) return;
  const visibles = metiers.filtrerMetiers(carte, { categorie: espaceMetiers.categorie, niveau: espaceMetiers.niveau, recherche: espaceMetiers.recherche });
  const actifs = metiers.chaine(carte, espaceMetiers.selection, visibles);
  const filtre = Boolean(espaceMetiers.selection || espaceMetiers.categorie || espaceMetiers.niveau || espaceMetiers.recherche.trim());
  // Anneaux : tous les métiers sous le seuil ; au-delà, ceux du filtre (disposition recalculée quand ils changent).
  const anneaux = metiers.metiersDesAnneaux(carte, visibles);
  const cle = anneaux.metiers.map((m) => m.id).join("|");
  if (cle !== espaceMetiers.cleAnneaux) {
    espaceMetiers.positions = metiers.disposerAnneaux(carte, { metiers: anneaux.metiers });
    espaceMetiers.cleAnneaux = cle;
  }
  $("#metiers-etat").textContent = t("metiersEtat", { metiers: visibles.length, disciplines: carte.donnees.disciplines.length, notions: carte.notions.size })
    + (anneaux.limites ? ` ${t("metiersAnneauxLimites", { n: anneaux.metiers.length })}` : "");
  rendreAnneauxMetiers(actifs, filtre, anneaux.metiers);
  rendreListeMetiers(visibles);
  rendreDetailMetiers(actifs);
}

/** Quatre anneaux reliés : notions → disciplines → métiers → gestes. Tout ce qui sort de la chaîne active s'estompe. */
function rendreAnneauxMetiers(actifs, filtre, places) {
  const { carte, positions, selection } = espaceMetiers;
  const svg = $("#metiers-anneaux");
  const liens = svgElement("g", { class: "metiers-liens" });
  const noeuds = svgElement("g", { class: "metiers-noeuds" });
  const guides = [120, 230, 340, 430].map((r) => svgElement("circle", { cx: 500, cy: 500, r, class: "metiers-guide" }));
  const ligne = (a, b, classe, actif) => liens.append(svgElement("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: `metiers-lien ${classe}${actif ? " actif" : filtre ? " estompe" : ""}` }));
  for (const d of carte.donnees.disciplines) for (const n of d.notions) {
    ligne(positions.notion.get(n), positions.discipline.get(d.id), "notion", filtre && actifs.notions.has(n) && actifs.disciplines.has(d.id));
  }
  for (const m of places) {
    for (const d of m.disciplines) ligne(positions.discipline.get(d), positions.metier.get(m.id), "discipline", filtre && actifs.metiers.has(m.id) && actifs.disciplines.has(d));
    for (const g of m.gestes) ligne(positions.metier.get(m.id), positions.geste.get(`${m.id}::${g}`), "geste", filtre && actifs.gestes.has(`${m.id}::${g}`));
  }
  const choisi = (type, id) => selection?.type === type && selection.id === id;
  const noeud = (type, id, p, rayon, libelle, { etiquette = false, titre = libelle } = {}) => {
    const actif = !filtre || (type === "metier" ? actifs.metiers : type === "discipline" ? actifs.disciplines : type === "notion" ? actifs.notions : actifs.gestes).has(id);
    const g = svgElement("g", { class: `metiers-noeud ${type}${actif ? "" : " estompe"}${choisi(type, id) ? " choisi" : ""}`, "data-type": type, "data-id": id });
    g.append(svgElement("circle", { cx: p.x, cy: p.y, r: choisi(type, id) ? rayon * 1.5 : rayon }));
    const info = svgElement("title");
    info.textContent = titre;
    g.append(info);
    if (etiquette) {
      const exterieur = type === "geste" || type === "metier";
      const dx = exterieur ? Math.cos(p.angle) * (rayon + 6) : 0, dy = exterieur ? Math.sin(p.angle) * (rayon + 6) : rayon + 13;
      const texte = svgElement("text", { x: p.x + dx, y: p.y + dy + (exterieur ? 4 : 0), "text-anchor": exterieur ? (Math.cos(p.angle) < 0 ? "end" : "start") : "middle" });
      texte.textContent = libelle.length > 26 ? `${libelle.slice(0, 24)}…` : libelle;
      g.append(texte);
    }
    g.addEventListener("click", () => choisirMetiers({ type, id }, { defiler: false }));
    noeuds.append(g);
  };
  const montrer = (ensemble, id) => Boolean(selection) && ensemble.has(id);
  for (const [id, p] of positions.notion) noeud("notion", id, p, 5, carte.notions.get(id)?.titre ?? id, { etiquette: montrer(actifs.notions, id) && actifs.notions.size <= 12 });
  for (const d of carte.donnees.disciplines) noeud("discipline", d.id, positions.discipline.get(d.id), 8, d.nom, { etiquette: !filtre || actifs.disciplines.has(d.id) });
  for (const m of places) noeud("metier", m.id, positions.metier.get(m.id), 9, m.nom, { etiquette: !selection || actifs.metiers.has(m.id) });
  for (const m of places) for (const g of m.gestes) {
    const id = `${m.id}::${g}`;
    noeud("geste", id, positions.geste.get(id), 4, g, { etiquette: montrer(actifs.gestes, id) && actifs.gestes.size <= 12, titre: `${g} · ${m.nom}` });
  }
  svg.replaceChildren(...guides, liens, noeuds);
}

function rendreListeMetiers(visibles) {
  const { carte, selection } = espaceMetiers;
  const affiches = visibles.slice(0, espaceMetiers.page * METIERS_PAR_PAGE);
  $("#metiers-liste").replaceChildren(...affiches.map((m) => {
    const b = element("button", { classe: "metiers-item", attributs: { type: "button", "aria-pressed": String(selection?.type === "metier" && selection.id === m.id), "data-metier": m.id } });
    const categorie = carte.categories.get(m.categorie);
    const pastille = element("span", { classe: "metiers-categorie", texte: categorie.libelle });
    pastille.style.setProperty("--categorie", categorie.couleur);
    b.append(element("strong", { texte: m.nom }), pastille, element("span", { classe: "doux petit", texte: m.disciplines.map((d) => carte.disciplines.get(d).nom).join(" · ") }));
    b.addEventListener("click", () => choisirMetiers({ type: "metier", id: m.id }));
    const li = element("li");
    li.append(b);
    return li;
  }));
  if (!visibles.length) $("#metiers-liste").replaceChildren(element("li", { classe: "doux", cle: "metiersAucun" }));
  else if (affiches.length < visibles.length) {
    const plus = element("button", { classe: "secondaire petit-bouton", texte: t("metiersPlus", { n: Math.min(METIERS_PAR_PAGE, visibles.length - affiches.length) }), attributs: { type: "button", id: "metiers-plus" } });
    plus.addEventListener("click", () => {
      espaceMetiers.page += 1;
      rendreListeMetiers(visibles);
      $(`#metiers-liste [data-metier="${visibles[affiches.length].id}"]`)?.focus();
    });
    const li = element("li", { classe: "metiers-plus" });
    li.append(plus);
    $("#metiers-liste").append(li);
  }
}

/** Détail de la sélection : la chaîne lue dans les deux sens, les notions KermicLab et leur graphe 3D. */
const SCENARIOS_BUSINESS_PLAN = Object.freeze({
  "designer-ux-ui": "kljob1",
  "data-analyst": "kljob2",
  "developpeur-web": "kljob3",
  "architecte-cloud": "kljob4",
  "ebeniste": "kljob5",
  "ceramiste": "kljob6",
  "maroquinier": "kljob7",
  "menuisier-agenceur": "carpenter",
  "acheteur-industriel": "kljob9",
  "charge-daffaires": "kljob10",
  "resp-logistique": "kljob11",
  "controleur-gestion": "kljob12",
  "content-strategist": "kljob13",
  "traffic-manager": "kljob14",
  "brand-manager": "kljob15",
  "community-builder": "kljob16",
  "ing-biomedical": "kljob17",
  "eco-concepteur": "kljob18",
  "geometre-topographe": "kljob19",
  "ingenieur-genie-civil": "kljob20",
  "technicien-de-laboratoire": "kljob21",
  "biologiste-de-lenvironnement": "kljob22",
  "agronome": "kljob23",
  "urbaniste": "kljob24",
  "professeur-de-sciences": "kljob25",
  "journaliste-scientifique": "kljob26",
  "analyste-des-risques": "kljob27",
  "mediateur-scientifique": "kljob28",
  "boulanger": "baker",
  "cuisinier": "restaurant",
  "coiffeur": "hairdresser",
  "electricien-du-batiment": "electrician",
  "plombier-chauffagiste": "plumber",
  "macon": "mason",
  "mecanicien-automobile": "mechanic"
});

function rendreDetailMetiers(actifs) {
  const { carte, selection } = espaceMetiers;
  const zone = $("#metiers-detail");
  fermerVueMetiers();
  zone.hidden = !selection;
  if (!selection) { zone.replaceChildren(); return; }
  const pastilles = (ids, type, libelle) => {
    const div = element("div", { classe: "metiers-pastilles" });
    for (const id of ids) {
      const b = element("button", { classe: `metiers-pastille ${type}`, texte: libelle(id), attributs: { type: "button", "aria-pressed": String(selection.type === type && selection.id === id) } });
      b.addEventListener("click", () => choisirMetiers({ type, id }));
      div.append(b);
    }
    return div;
  };
  const bloc = (cle, ...enfants) => { const s = element("section", { classe: "metiers-bloc" }); s.append(element("h4", { cle }), ...enfants); return s; };
  const metier = selection.type === "metier" || selection.type === "geste" ? carte.metiers.get(selection.id.split("::")[0]) : null;
  const titre = selection.type === "metier" ? metier.nom
    : selection.type === "geste" ? selection.id.split("::")[1]
    : selection.type === "discipline" ? carte.disciplines.get(selection.id).nom
    : carte.notions.get(selection.id)?.titre ?? selection.id;
  const genre = element("p", { classe: "sur-titre", texte: t(`metiersType_${selection.type}`) + (metier && selection.type === "geste" ? ` · ${metier.nom}` : "") });
  const tete = element("div", { classe: "metiers-detail-tete" });
  const fermer = element("button", { classe: "secondaire petit-bouton", texte: "×", attributs: { type: "button", "aria-label": t("metiersFermer") } });
  fermer.addEventListener("click", () => choisirMetiers(null));
  tete.append(element("h3", { texte: titre, attributs: { id: "metiers-detail-titre" } }), fermer);
  const enfants = [genre, tete];
  if (metier) enfants.push(element("p", { classe: "doux", texte: metier.contexte }));
  const scenarioBusinessPlan = metier && SCENARIOS_BUSINESS_PLAN[metier.id];
  if (scenarioBusinessPlan) {
    enfants.push(element("a", {
      classe: "bouton lab",
      cle: "labBusinessPlanAction",
      attributs: { href: labos.adresseLabo("business-plan", { activite: scenarioBusinessPlan }) },
    }));
  }
  if (metier?.niveauAcces) enfants.push(element("p", { classe: "petit metiers-niveau-acces", texte: t("metiersNiveauMetier", { niveau: t(`metiersNiveau_${metier.niveauAcces}`) }) }));
  for (const transition of metier?.transitions ?? []) enfants.push(element("p", { classe: `petit metiers-transition ${transition}`, cle: `metiersTransition_${transition}` }));
  if (metier?.correspondance === "proposition") enfants.push(element("p", { classe: "doux petit metiers-proposition", cle: "metiersMetierProposition" }));
  const disciplines = [...actifs.disciplines];
  enfants.push(element("div", { classe: "metiers-blocs" }));
  const blocs = enfants.at(-1);
  if (selection.type !== "metier" && selection.type !== "geste") blocs.append(bloc("metiersBlocMetiers", pastilles([...actifs.metiers], "metier", (id) => carte.metiers.get(id).nom)));
  blocs.append(bloc("metiersBlocDisciplines", pastilles(disciplines, "discipline", (id) => carte.disciplines.get(id).nom)));
  if (metier) blocs.append(bloc("metiersBlocGestes", pastilles(metier.gestes.map((g) => `${metier.id}::${g}`), "geste", (id) => id.split("::")[1])));
  // Enquête BMO de France Travail (ADR 0045, lot 9) : perspectives de recrutement du groupe de métiers, France entière.
  const perspectives = metier?.perspectives;
  // API Marché du travail (lot 8) : tension de recrutement du code ROME, de 1 (très faible) à 5 (très élevée).
  const tension = metier?.marche ? element("p", { classe: "petit metiers-tension", texte: t("metiersTension", { niveau: t(`metiersTension_${metier.marche.tension}`), periode: metier.marche.periode }) }) : null;
  if (tension && !perspectives) blocs.append(bloc("metiersBlocPerspectives", tension, element("p", { classe: "doux petit", cle: "metiersTensionSource" })));
  if (perspectives) {
    const nombre = new Intl.NumberFormat(document.documentElement.lang || "fr").format(perspectives.projets);
    blocs.append(bloc("metiersBlocPerspectives",
      element("p", { classe: `metiers-palier ${perspectives.palier}`, cle: `metiersPalier_${perspectives.palier}` }),
      element("p", { classe: "petit", texte: t("metiersPerspectivesChiffres", { annee: perspectives.annee, projets: nombre, difficile: perspectives.partDifficile, groupe: perspectives.groupe }) }),
      ...(tension ? [tension] : []),
      element("p", { classe: "doux petit", cle: "metiersPerspectivesPrudence" })));
  }
  // ROME 4.0 de France Travail (ADR 0045) : conditions de travail et métiers proches (mobilités).
  const conditions = metier ? metiers.contextesParType(carte, metier) : [];
  if (conditions.length) {
    const liste = element("ul", { classe: "metiers-conditions" });
    for (const { type, libelles } of conditions) {
      const li = element("li");
      li.append(element("strong", { texte: `${type} : ` }), document.createTextNode(libelles.join(" · ")));
      liste.append(li);
    }
    blocs.append(bloc("metiersBlocConditions", liste));
  }
  const proches = (metier?.proches ?? []).filter((id) => carte.metiers.has(id));
  if (proches.length) blocs.append(bloc("metiersBlocProches", pastilles(proches, "metier", (id) => carte.metiers.get(id).nom)));
  const savoirFaire = disciplines.flatMap((d) => carte.disciplines.get(d).savoirFaire);
  if (savoirFaire.length) {
    const liste = element("ul", { classe: "metiers-savoir-faire" });
    liste.append(...savoirFaire.map((s) => element("li", { texte: s })));
    blocs.append(bloc("metiersBlocSavoirFaire", liste));
  }
  // Notions KermicLab : ouvrables dans la bulle, et vues dans le graphe du référentiel (prérequis directs, MicroSkills).
  const notions = [...actifs.notions].filter((id) => carte.notions.has(id));
  const listeNotions = element("ul", { classe: "metiers-notions" });
  for (const id of notions) {
    const n = carte.notions.get(id);
    const entree = etat.registre?.trouver(n.slug);
    const li = element("li", { classe: "metiers-notion" });
    const choisir = element("button", { classe: "metiers-pastille notion", texte: entree?.titre ?? n.titre, attributs: { type: "button", "aria-pressed": String(selection.type === "notion" && selection.id === id) } });
    choisir.addEventListener("click", () => choisirMetiers({ type: "notion", id }));
    li.append(choisir, element("span", { classe: "doux petit", texte: t("metiersMicroskills", { n: n.microskills.length }) }));
    if (entree) {
      const ouvrir = element("button", { classe: "lien-fleche", texte: t("metiersOuvrirNotion"), attributs: { type: "button", "data-ouvrir-notion": n.slug } });
      ouvrir.addEventListener("click", () => ouvrirNotion(entree));
      li.append(ouvrir);
    }
    listeNotions.append(li);
  }
  // Un jour dans ce métier (ADR 0050, branche D) : chaque geste, un moment de la journée et une notion à pratiquer.
  if (selection.type === "metier") {
    // Notions du métier : celles du catalogue s'ouvrent ; les autres sont nommées seulement.
    const candidates = notions.map((id) => {
      const n = carte.notions.get(id);
      const entree = etat.registre?.trouver(n.slug);
      return { id: n.slug, titre: entree?.titre ?? n.titre, entree };
    });
    const journee = metiers.journeeMetier(metier, candidates);
    if (journee.length) {
      const liste = element("ol", { classe: "journee-metier" });
      for (const j of journee) {
        const li = element("li");
        li.append(element("strong", { texte: t(`metiersMoment_${j.moment}`) }), element("span", { texte: ` ${j.geste}. ` }),
          element("span", { classe: "doux", texte: t("metiersJourneeNotion", { titre: j.notion.titre }) }));
        if (j.notion.entree) {
          const pratiquer = element("button", { classe: "lien-fleche", cle: "metiersJourneePratiquer", attributs: { type: "button", "data-journee-notion": j.notion.id } });
          pratiquer.addEventListener("click", () => ouvrirNotion(j.notion.entree, { ancre: "#onglet=application" }));
          li.append(pratiquer);
        }
        liste.append(li);
      }
      blocs.append(bloc("metiersBlocJournee", liste, element("p", { classe: "doux petit", cle: "metiersJourneeNote" })));
    }
  }
  const propositions = disciplines.filter((d) => carte.disciplines.get(d).correspondance === "proposition").map((d) => carte.disciplines.get(d).nom);
  const blocNotions = bloc("metiersBlocNotions", notions.length ? listeNotions : element("p", { classe: "doux", cle: "metiersSansNotion" }));
  if (propositions.length) blocNotions.append(element("p", { classe: "doux petit metiers-proposition", texte: t("metiersProposition", { disciplines: propositions.join(", ") }) }));
  enfants.push(blocNotions);
  if (notions.length && espaceMetiers.graphe) {
    const { graphe: local, centres } = grapheRef.sousGraphe(espaceMetiers.graphe, notions);
    // Titres du catalogue et libellés des MicroSkills à la place des identifiants (« NSI : structures de données… »
    // plutôt que « Nsi algorithmes… »).
    const libellesMs = new Map(notions.flatMap((id) => carte.notions.get(id).microskills.map((m) => [m.id, m.libelle])));
    for (const n of local.noeuds) {
      if (n.type !== "notion") { n.libelle = libellesMs.get(n.id) ?? n.libelle; continue; }
      const slug = n.id.split(".").slice(2).join(".");
      n.libelle = etat.registre?.trouver(slug)?.titre ?? carte.notions.get(n.id)?.titre ?? n.libelle;
    }
    const ensemble = { noeuds: new Set(local.noeuds.map((n) => n.i)), liens: local.liens.map((_, k) => k), centres };
    const canvas = element("canvas", { classe: "metiers-canvas", attributs: { tabindex: "0", role: "img", "aria-label": t("metiersGrapheAria", { notions: ensemble.centres.size, noeuds: ensemble.noeuds.size }) } });
    const scene = element("div", { classe: "metiers-graphe" });
    scene.append(canvas);
    const legende = element("p", { classe: "doux petit", texte: t("metiersGrapheAide", { notions: ensemble.centres.size, noeuds: ensemble.noeuds.size }) });
    const panneau = element("details", { classe: "metiers-options" });
    panneau.append(element("summary", { cle: "metiersBlocGraphe" }), legende, scene);
    enfants.push(panneau);
    let pointe = null;
    panneau.addEventListener("toggle", () => {
    if (!panneau.open || !panneau.isConnected || espaceMetiers.vue) return;
    const vue = creerVueGraphe(canvas, local, {
      etat: () => ({ visibles: ensemble.noeuds, liens: ensemble.liens, chemin: new Set(), selection: pointe, couleurs: espaceMetiers.couleurs3d, entoures: centres, nommerNotions: true, nommerMicroskills: true }),
      onSelection: (i) => {
        pointe = i;
        const noeudChoisi = i === null ? null : local.noeuds[i];
        legende.textContent = noeudChoisi ? `${noeudChoisi.libelle} · ${t(noeudChoisi.type === "notion" ? "metiersType_notion" : "metiersType_microskill")}` : t("metiersGrapheAide", { notions: ensemble.centres.size, noeuds: ensemble.noeuds.size });
        vue.dessiner();
      }
    });
    espaceMetiers.vue = vue;
    requestAnimationFrame(() => { if (espaceMetiers.vue === vue) vue.centrer(); });
    });
  }
  zone.replaceChildren(...enfants);
}

function brancherMetiers() {
  $("#metiers-recherche").addEventListener("input", (e) => { espaceMetiers.recherche = e.target.value; espaceMetiers.selection = null; espaceMetiers.page = 1; rendreMetiers(); });
  $("#metiers-niveau").addEventListener("change", (e) => { espaceMetiers.niveau = e.target.value; espaceMetiers.selection = null; espaceMetiers.page = 1; rendreMetiers(); });
}

/* ---------- Mes cahiers : constructeur, enrichissement IA et lecture ---------- */

const LONGUEURS_CAHIER = ["court", "standard", "complet"];
const GENRES_BLOC = ["histoire", "explication", "exemple", "retenir", "exercice", "defi", "piste", "bilan"];
const UNIVERS_CAHIER = ["aucun", "aventure", "espace", "enquete", "sport", "nature", "cuisine", "jeux-video", "musique"];
const OBJECTIFS_CAHIER = ["decouvrir", "reviser", "approfondir", "controle"];
const AVEC_REPONSE = new Set(["exercice", "defi"]);
const MAX_NOTIONS_CAHIER = 6;
const TAILLE_NOTES = 5000;
const constructeur = { type: null, envoi: false, enfant: null };

const texteBorne = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");

/** Relit un cahier stocké : seuls les champs connus, bornés, sont gardés (le stockage local n'est pas une source sûre). */
function cahierValide(c) {
  if (!c || typeof c.id !== "string" || !TYPES_CAHIERS.includes(c.type) || typeof c.creeLe !== "string" || Number.isNaN(Date.parse(c.creeLe))) return null;
  const maxSections = c.type === "vacances" && c.plan ? vacances.MAX_NOTIONS : MAX_NOTIONS_CAHIER;
  const sections = Array.isArray(c.sections) ? c.sections.slice(0, maxSections).filter((s) => s && typeof s.notion === "string").map((s) => ({
    notion: texteBorne(s.notion, 80), titre: texteBorne(s.titre, 120), notes: texteBorne(s.notes, TAILLE_NOTES),
    blocs: (Array.isArray(s.blocs) ? s.blocs : []).slice(0, 20).filter((b) => b && GENRES_BLOC.includes(b.genre) && typeof b.texte === "string")
      .map((b) => ({
        genre: b.genre, texte: texteBorne(b.texte, 800),
        ...(typeof b.titre === "string" && b.titre ? { titre: texteBorne(b.titre, 80) } : {}),
        ...([1, 2, 3].includes(b.niveau) ? { niveau: b.niveau } : {}),
        ...(typeof b.indice === "string" && b.indice ? { indice: texteBorne(b.indice, 300) } : {}),
        ...(typeof b.reponse === "string" ? { reponse: texteBorne(b.reponse, 800) } : {}),
        ...(b.reussi === true ? { reussi: true } : {})
      }))
  })) : [];
  return {
    id: c.id, type: c.type, creeLe: c.creeLe, titre: texteBorne(c.titre, 60).trim() || t(`cahier_${c.type}`),
    source: c.source === "ia" ? "ia" : "catalogue", modele: texteBorne(c.modele, 100),
    longueur: LONGUEURS_CAHIER.includes(c.longueur) ? c.longueur : "standard",
    univers: UNIVERS_CAHIER.includes(c.univers) ? c.univers : "", objectif: OBJECTIFS_CAHIER.includes(c.objectif) ? c.objectif : "",
    introduction: texteBorne(c.introduction, 500), conclusion: texteBorne(c.conclusion, 400), notes: texteBorne(c.notes, TAILLE_NOTES), sections,
    // Cahier assigné par la famille (ADR 0029) : identifiant du cahier côté serveur, pour l'avancement envoyé au parent.
    ...(typeof c.famille === "string" && /^[0-9a-f-]{36}$/.test(c.famille) ? { famille: c.famille } : {}),
    // Cahier donné par un professeur (ADR 0030 §9) : identifiant de l'activité, pour l'avancement envoyé au professeur.
    ...(typeof c.prof === "string" && /^[0-9a-z-]{1,64}$/.test(c.prof) ? { prof: c.prof } : {}),
    // Planning du cahier de vacances (issue #188), relu strictement ; un plan invalide est simplement ignoré.
    ...(c.type === "vacances" && vacances.validerPlan(c.plan) ? { plan: vacances.validerPlan(c.plan) } : {})
  };
}

function cahiersEnregistres() {
  try {
    const cahiers = JSON.parse(lireCle(stockage(), CLE_CAHIERS) ?? "[]");
    return Array.isArray(cahiers) ? cahiers.map(cahierValide).filter(Boolean) : [];
  } catch { return []; }
}
const enregistrerCahiers = (cahiers) => ecrireCle(stockage(), CLE_CAHIERS, JSON.stringify(cahiers));

function rendreCahiers() {
  const liste = $("#liste-cahiers");
  if (!liste || !etat.textes.titre) return;
  const cahiers = cahiersEnregistres();
  liste.replaceChildren(...cahiers.map((cahier) => {
    const carte = element("article", { classe: "carte cahier-enregistre" });
    const contenu = element("div", { classe: "cahier-infos" });
    const date = new Intl.DateTimeFormat(etat.langue, { dateStyle: "medium" }).format(new Date(cahier.creeLe));
    const { total, reussis } = bilanExercices(cahier);
    const avancement = cahier.plan ? vacances.planning(cahier.plan, progression.jourLocal()) : null;
    const details = [t(`cahier_${cahier.type}`), avancement ? t("vacancesAvancement", { n: avancement.faites, m: avancement.total })
      : cahier.sections.length ? t("cahierNotionsCompte", { n: cahier.sections.length }) : null,
      total ? t("cahierProgression", { n: reussis, m: total }) : null, date].filter(Boolean).join(" · ");
    contenu.append(element("h4", { texte: cahier.titre }), element("p", { classe: "doux petit", texte: details }));
    if (cahier.source === "ia") contenu.append(element("span", { classe: "pastille ok", cle: "cahierBadgeIa" }));
    const actions = element("div", { classe: "cahier-actions" });
    const ouvrir = element("button", { classe: "bouton petit-bouton", cle: "cahierOuvrir", attributs: { type: "button", "data-ouvrir-cahier": cahier.id } });
    ouvrir.setAttribute("aria-label", t("cahierOuvrirNom", { titre: cahier.titre }));
    const supprimer = element("button", { classe: "secondaire petit-bouton", cle: "cahierSupprimerBouton", attributs: { type: "button", "data-supprimer-cahier": cahier.id } });
    supprimer.setAttribute("aria-label", t("cahierSupprimer", { titre: cahier.titre }));
    actions.append(ouvrir, supprimer);
    carte.append(contenu, actions);
    return carte;
  }));
  $("#cahiers-vide").hidden = cahiers.length > 0;
  rendreCahiersFamille();
}

/* Constructeur */

const notionsCahier = () => etat.notions.filter((n) => matiereDe(n) !== "jeux");
// En mode famille (cahier assigné à un enfant, ADR 0029), le quota est celui du parent, compté par le serveur.
const cahierIaRestantes = () => (constructeur.enfant ? familleEtat.tableau?.cahiersIa?.restantes ?? 0
  : etat.cahiersIa.restantesServeur ?? etat.cahiersIa.generationsParJour);
const cahierIaDisponible = () => (constructeur.enfant ? familleEtat.tableau?.cahiersIa?.ia === true : etat.llmDisponible && etat.cahiersIa.ia);
const cahierIaPossible = () => cahierIaDisponible() && etat.llmActif && cahierIaRestantes() > 0;

function option(valeur, texte) {
  const o = document.createElement("option");
  o.value = valeur; o.textContent = texte;
  return o;
}

function remplirMatieresCahier() {
  const select = $("#cahier-matiere");
  const matieres = [...new Set(notionsCahier().map(matiereDe))].sort(ordreMatiere);
  const actuelle = select.value || etat.matiere;
  select.replaceChildren(...matieres.map((m) => option(m, t(`matiere_${m}`))));
  select.value = matieres.includes(actuelle) ? actuelle : matieres[0] ?? "";
}

function remplirNiveauxCahier() {
  const select = $("#cahier-niveau");
  const actuel = select.value || "tous";
  const niveaux = NIVEAUX.filter((niv) => notionsCahier().some((n) => matiereDe(n) === $("#cahier-matiere").value && (n.niveau || "autres") === niv));
  select.replaceChildren(option("tous", t("cahierNiveauTous")), ...niveaux.map((niv) => option(niv, t(`niveau_${niv}`))));
  select.value = actuel === "tous" || niveaux.includes(actuel) ? actuel : "tous";
}

function cochees() {
  return [...document.querySelectorAll("#cahier-notions input:checked")].map((c) => c.value);
}

function limiterNotionsCahier() {
  const pleines = cochees().length >= MAX_NOTIONS_CAHIER;
  document.querySelectorAll("#cahier-notions input").forEach((c) => { c.disabled = pleines && !c.checked; });
}

function rendreNotionsCahier() {
  const deja = new Set(cochees());
  const matiere = $("#cahier-matiere").value;
  const niveau = $("#cahier-niveau").value;
  const notions = notionsCahier().filter((n) => matiereDe(n) === matiere && (niveau === "tous" || (n.niveau || "autres") === niveau));
  const zone = $("#cahier-notions");
  zone.replaceChildren(...notions.map((n) => {
    const label = element("label", { classe: "cahier-notion" });
    const case_ = element("input", { attributs: { type: "checkbox", value: n.id, name: "notions" } });
    case_.checked = deja.has(n.id);
    label.append(case_, element("span", { texte: n.titre }));
    return label;
  }));
  if (!notions.length) zone.append(element("p", { classe: "doux petit", cle: "cahierNotionsVide" }));
  limiterNotionsCahier();
}

function rafraichirIaCahier() {
  const caseIa = $("#cahier-ia");
  const possible = cahierIaPossible();
  caseIa.disabled = !possible;
  if (!possible) caseIa.checked = false;
  const cle = !cahierIaDisponible() ? "cahierIaIndisponible"
    : !etat.llmActif ? "cahierIaConsentement" : cahierIaRestantes() <= 0 ? "cahierIaQuota" : "cahierIaEtat";
  $("#cahier-ia-etat").textContent = t(cle, { n: cahierIaRestantes(), modele: etat.cahiersIa.modele });
}

function rafraichirPresentationConstructeur() {
  const type = constructeur.type;
  $("#constructeur-titre").textContent = t(constructeur.enfant ? "efConstructeurTitre" : "constructeurTitre", {
    type: t(`cahier_${type}`), prenom: constructeur.enfant?.prenom ?? ""
  });
  $("#constructeur-aide").textContent = t(`cahierConstructeur_${type}`);
  $("#cahier-notions-aide").textContent = t(type === "brouillon" ? "cahierNotionsAideBrouillon" : "cahierNotionsAide", { n: MAX_NOTIONS_CAHIER });
}

function ouvrirConstructeur(type) {
  constructeur.type = type;
  basculerModeFamilleConstructeur();
  rafraichirPresentationConstructeur();
  $("#cahier-titre").value = "";
  $("#cahier-titre").placeholder = t(`cahier_${type}`);
  $("#cahier-longueur").replaceChildren(...LONGUEURS_CAHIER.map((l) => option(l, t(`cahierLongueur_${l}`))));
  $("#cahier-longueur").value = "standard";
  $("#cahier-univers").replaceChildren(...UNIVERS_CAHIER.map((u) => option(u, t(`cahierUnivers_${u}`))));
  $("#cahier-univers").value = "aucun";
  $("#cahier-objectif").replaceChildren(...OBJECTIFS_CAHIER.map((o) => option(o, t(`cahierObjectif_${o}`))));
  $("#cahier-objectif").value = "reviser";
  $("#cahier-notions").replaceChildren();
  remplirMatieresCahier();
  $("#cahier-niveau").value = "tous";
  remplirNiveauxCahier();
  rendreNotionsCahier();
  $("#cahier-ia").checked = cahierIaPossible();
  rafraichirIaCahier();
  $("#retour-cahier").textContent = "";
  $("#construire-cahier").disabled = false;
  $("#constructeur-cahier").showModal();
  (constructeur.enfant ? $("#cahier-type-famille") : $("#cahier-titre")).focus();
}

/** Sans IA : le cahier est construit à partir du catalogue (une section par notion, à compléter par l'élève). */
function sectionsCatalogue(ids) {
  return ids.map((id) => ({ notion: id, titre: notionParId(id)?.titre ?? id, blocs: [], notes: "" }));
}

async function construireCahier(e) {
  e.preventDefault();
  if (constructeur.envoi) return;
  const type = constructeur.type;
  const ids = cochees();
  const retour = $("#retour-cahier");
  if (!ids.length && type !== "brouillon") { retour.textContent = t("cahierChoisirNotion"); return; }
  const longueur = $("#cahier-longueur").value;
  const univers = $("#cahier-univers").value;
  const objectif = $("#cahier-objectif").value;
  if (constructeur.enfant) { await assignerCahierFamille({ type, ids, longueur, univers, objectif }); return; }
  const titreChoisi = $("#cahier-titre").value.trim().slice(0, 60);
  const cahiers = cahiersEnregistres();
  const cahier = {
    id: window.crypto?.randomUUID?.() ?? `${Date.now()}-${cahiers.length}`, type, creeLe: new Date().toISOString(),
    titre: titreChoisi || t(`cahier_${type}`), longueur, univers, objectif,
    source: "catalogue", introduction: t(`cahierIntro_${type}`), notes: "", sections: sectionsCatalogue(ids)
  };
  let repli = false;
  if ($("#cahier-ia").checked && cahierIaPossible() && ids.length) {
    constructeur.envoi = true;
    $("#construire-cahier").disabled = true;
    retour.textContent = t("cahierPreparation");
    try {
      // Seuls le type, la longueur, la langue et les identifiants publiés des notions partent : le titre reste ici.
      const r = await fetch(`${etat.config.apiUrl}/api/cahier`, {
        method: "POST", credentials: "include", headers: { "content-type": "application/json", ...enteteFamille() },
        body: JSON.stringify({ type, longueur, univers, objectif, langue: etat.langue, notions: ids, utiliserLlm: true })
      });
      const d = await r.json();
      if (Number.isInteger(d.quota?.restantes)) etat.cahiersIa.restantesServeur = d.quota.restantes;
      if (d.source === "ia" && Array.isArray(d.cahier?.sections) && d.cahier.sections.length) {
        cahier.source = "ia";
        cahier.modele = typeof d.llm?.modele === "string" ? d.llm.modele : "";
        cahier.introduction = typeof d.cahier.introduction === "string" && d.cahier.introduction ? d.cahier.introduction : cahier.introduction;
        cahier.conclusion = typeof d.cahier.conclusion === "string" ? d.cahier.conclusion : "";
        // Le titre proposé par l'IA ne remplace jamais celui que l'élève a choisi.
        if (!titreChoisi && typeof d.cahier.titre === "string" && d.cahier.titre) cahier.titre = d.cahier.titre;
        cahier.sections = d.cahier.sections.map((s) => ({ notion: s.notion, titre: s.titre, blocs: s.blocs, notes: "" }));
      } else repli = true;
    } catch {
      console.error("cahier IA indisponible");
      repli = true;
    } finally {
      constructeur.envoi = false;
      $("#construire-cahier").disabled = false;
    }
  }
  const propre = cahierValide(cahier);
  enregistrerCahiers([propre, ...cahiers]);
  rendreCahiers();
  $("#constructeur-cahier").close();
  ouvrirLectureCahier(propre.id, repli ? t("cahierIaRepli") : "");
}

/* Lecture */

const ICONES_GENRE = { histoire: "📖", explication: "💬", exemple: "💡", retenir: "📌", exercice: "✏️", defi: "🏆", piste: "🧭", bilan: "✅" };

/** Exercices et défis d'un cahier : total et réussis (auto-évaluation gardée sur l'appareil). */
function bilanExercices(cahier) {
  const exercices = cahier.sections.flatMap((s) => s.blocs.filter((b) => AVEC_REPONSE.has(b.genre)));
  return { total: exercices.length, reussis: exercices.filter((b) => b.reussi).length };
}

function rafraichirProgressionCahier(cahier) {
  if (cahier.famille) planifierBilanFamille();
  if (cahier.prof) planifierResultatsProf();
  const zone = $("#lecture-progression");
  const { total, reussis } = bilanExercices(cahier);
  zone.hidden = total === 0;
  if (!total) return;
  zone.querySelector("span").textContent = t("cahierProgression", { n: reussis, m: total });
  zone.querySelector("progress").max = total;
  zone.querySelector("progress").value = reussis;
  actualiserChapitresCahier();
  actualiserBilanCahier(total, reussis);
}

function blocCahier(b, cahierId, iSection, iBloc) {
  const bloc = element("div", { classe: `bloc-cahier bloc-${b.genre}` });
  const tete = element("p", { classe: "bloc-genre petit" });
  tete.append(element("span", { texte: `${ICONES_GENRE[b.genre] ?? ""} `, attributs: { "aria-hidden": "true" } }), element("span", { cle: `cahierGenre_${b.genre}` }));
  if (b.niveau) tete.append(element("span", { classe: "bloc-niveau", texte: ` · ${"★".repeat(b.niveau)}${"☆".repeat(3 - b.niveau)}`, attributs: { "aria-label": t("cahierNiveauExercice", { n: b.niveau }) } }));
  bloc.append(tete);
  if (b.titre) bloc.append(element("p", { classe: "bloc-titre", texte: b.titre }));
  bloc.append(element("p", { texte: b.texte }));
  if (b.indice) {
    const indice = element("details", { classe: "indice-cahier" });
    indice.append(element("summary", { cle: "cahierIndice" }), element("p", { texte: b.indice }));
    bloc.append(indice);
  }
  if (AVEC_REPONSE.has(b.genre) && b.reponse) {
    const details = element("details", { classe: "reponse-cahier" });
    details.append(element("summary", { cle: "cahierVoirReponse" }), element("p", { texte: b.reponse }));
    bloc.append(details);
    const reussi = element("label", { classe: "reussi-cahier" });
    const caseReussi = element("input", { attributs: { type: "checkbox" } });
    caseReussi.checked = b.reussi === true;
    caseReussi.addEventListener("change", () => {
      const cahiers = cahiersEnregistres();
      const c = cahiers.find((x) => x.id === cahierId);
      const cible = c?.sections[iSection]?.blocs[iBloc];
      if (!cible) return;
      if (caseReussi.checked) cible.reussi = true; else delete cible.reussi;
      enregistrerCahiers(cahiers);
      bloc.classList.toggle("reussi", caseReussi.checked);
      $("#lecture-suivant").classList.toggle("invite", caseReussi.checked);
      rafraichirProgressionCahier(c);
      rendreCahiers();
    });
    bloc.classList.toggle("reussi", caseReussi.checked);
    reussi.append(caseReussi, element("span", { cle: "cahierReussi" }));
    bloc.append(reussi);
  }
  return bloc;
}

function zoneNotes(cahierId, indexSection, valeur) {
  const id = `notes-${indexSection}`;
  const zone = element("div", { classe: "notes-cahier" });
  const label = element("label", { cle: indexSection < 0 ? "cahierPageLibre" : "cahierMesNotes", attributs: { for: id } });
  const texte = element("textarea", { attributs: { id, rows: indexSection < 0 ? "10" : "4", maxlength: String(TAILLE_NOTES) } });
  texte.value = valeur;
  texte.addEventListener("input", () => {
    const cahiers = cahiersEnregistres();
    const c = cahiers.find((x) => x.id === cahierId);
    if (!c) return;
    if (indexSection < 0) c.notes = texte.value; else if (c.sections[indexSection]) c.sections[indexSection].notes = texte.value;
    enregistrerCahiers(cahiers);
  });
  zone.append(label, texte);
  return zone;
}

/* Lecture pas à pas : le cahier entier est dans la page, une seule étape est affichée à la fois. */

const lecture = { id: null, etapes: [], chapitres: [], index: 0, bilan: null };
const casesReussi = (zone) => [...zone.querySelectorAll(".reussi-cahier input")];

/** Pastilles des chapitres : chapitre courant, chapitres dont tous les exercices sont réussis. */
function actualiserChapitresCahier() {
  const courant = lecture.etapes[lecture.index]?.chapitre;
  lecture.chapitres.forEach((c, i) => {
    const cases = c.section ? casesReussi(c.section) : [];
    const fait = cases.length > 0 && cases.every((x) => x.checked);
    c.bouton.classList.toggle("fait", fait);
    c.bouton.setAttribute("aria-label", fait ? t("cahierChapitreTermine", { titre: c.titre }) : c.titre);
    if (i === courant) c.bouton.setAttribute("aria-current", "step"); else c.bouton.removeAttribute("aria-current");
  });
}

/** Dernière étape : score, encouragement et raccourci vers le premier exercice à reprendre. */
function actualiserBilanCahier(total, reussis) {
  if (!lecture.bilan) return;
  const { score, message, reprendre } = lecture.bilan;
  score.hidden = total === 0;
  score.textContent = `${reussis}/${total}`;
  message.textContent = !total ? t("cahierBilanFin") : reussis === total ? t("cahierBilanBravo") : t("cahierBilanEncore", { n: total - reussis });
  reprendre.hidden = !total || reussis === total;
}

const premiereEtapeARefaire = () => lecture.etapes.findIndex((e) => casesReussi(e.el).some((x) => !x.checked));

function afficherEtapeCahier(index) {
  const n = lecture.etapes.length;
  if (!n) return;
  lecture.index = Math.max(0, Math.min(index, n - 1));
  const courante = lecture.etapes[lecture.index];
  lecture.etapes.forEach((e, i) => { e.el.hidden = i !== lecture.index; });
  lecture.chapitres.forEach((c) => { if (c.section) c.section.hidden = c.section !== courante.el.parentElement; });
  $("#lecture-precedent").disabled = lecture.index === 0;
  const suivant = $("#lecture-suivant");
  const cle = lecture.index === n - 1 ? "cahierEtapeTerminer" : lecture.index === 0 ? "cahierEtapeCommencer" : "cahierEtapeSuivante";
  suivant.dataset.i18n = cle;
  suivant.textContent = t(cle);
  suivant.classList.remove("invite");
  $("#lecture-position").textContent = t("cahierEtapePosition", { n: lecture.index + 1, m: n });
  $("#lecture-avancee").max = Math.max(1, n - 1);
  $("#lecture-avancee").value = lecture.index;
  actualiserChapitresCahier();
  $("#lecture-corps").scrollTop = 0;
  const pastille = lecture.chapitres[courante.chapitre]?.bouton;
  const rail = $("#lecture-chapitres");
  if (pastille && !rail.hidden) rail.scrollLeft = pastille.offsetLeft - (rail.clientWidth - pastille.offsetWidth) / 2;
}

function ouvrirLectureCahier(id, message = "") {
  const cahier = cahiersEnregistres().find((c) => c.id === id);
  if (!cahier) return;
  const dialogue = $("#lecture-cahier");
  const dejaOuvert = dialogue.open && lecture.id === id;
  $("#lecture-titre").textContent = cahier.titre;
  const date = new Intl.DateTimeFormat(etat.langue, { dateStyle: "medium" }).format(new Date(cahier.creeLe));
  const source = cahier.source === "ia" ? t("cahierSourceIa", { modele: cahier.modele || "IA" }) : t("cahierSourceCatalogue");
  const univers = cahier.univers && cahier.univers !== "aucun" ? t(`cahierUnivers_${cahier.univers}`) : null;
  $("#lecture-meta").textContent = [t(`cahier_${cahier.type}`), univers, date, source].filter(Boolean).join(" · ");
  const corps = $("#lecture-corps");
  corps.replaceChildren();
  const etapes = [];
  const chapitres = [];
  const chapitre = (titre, section = null) => { chapitres.push({ titre, section }); };
  const etape = (el) => { el.classList.add("etape-cahier"); etapes.push({ el, chapitre: chapitres.length - 1 }); return el; };
  const { total } = bilanExercices(cahier);
  const pageLibre = !cahier.sections.length || cahier.type === "brouillon";
  const avecBilan = cahier.sections.length > 0 && (Boolean(cahier.conclusion) || total > 0 || pageLibre);

  // Accueil : message éventuel, introduction, puis le planning (vacances) ou le sommaire.
  chapitre(t("cahierChapitreAccueil"));
  const accueil = etape(element("div", { classe: "accueil-cahier" }));
  if (message) accueil.append(element("p", { classe: "note-locale", texte: message, attributs: { role: "status" } }));
  if (cahier.introduction) accueil.append(element("p", { classe: "intro-cahier", texte: cahier.introduction }));
  if (cahier.plan) accueil.append(planningVacances(cahier));
  else if (cahier.sections.length > 1) {
    accueil.append(element("p", { classe: "bloc-genre petit", cle: "cahierSommaire" }));
    const sommaire = element("ol", { classe: "sommaire-cahier" });
    cahier.sections.forEach((s, i) => {
      const li = element("li");
      const aller = element("button", { classe: "secondaire", attributs: { type: "button" } });
      const exercices = s.blocs.filter((b) => AVEC_REPONSE.has(b.genre)).length;
      aller.append(element("span", { classe: "sommaire-titre", texte: s.titre }));
      if (exercices) aller.append(element("span", { classe: "doux petit", texte: t("cahierSommaireExercices", { n: exercices }) }));
      aller.addEventListener("click", () => afficherEtapeCahier(etapes.findIndex((e) => e.chapitre === i + 1)));
      li.append(aller);
      sommaire.append(li);
    });
    accueil.append(sommaire);
  }
  if (pageLibre && !avecBilan) accueil.append(zoneNotes(cahier.id, -1, cahier.notes));
  corps.append(accueil);

  // Un chapitre par notion : chaque bloc est une étape, les notes ferment le chapitre.
  cahier.sections.forEach((s, i) => {
    const section = element("section", { classe: "section-cahier" });
    const tete = element("div", { classe: "tete-section-cahier" });
    tete.append(element("h3", { texte: s.titre }));
    if (notionParId(s.notion)) {
      const ouvrir = element("button", { classe: "secondaire petit-bouton", cle: "cahierOuvrirNotion", attributs: { type: "button" } });
      ouvrir.addEventListener("click", () => { dialogue.close(); ouvrirNotion(notionParId(s.notion)); });
      tete.append(ouvrir);
    }
    chapitre(s.titre, section);
    section.append(tete, ...s.blocs.map((b, j) => etape(blocCahier(b, cahier.id, i, j))), etape(zoneNotes(cahier.id, i, s.notes)));
    corps.append(section);
  });

  lecture.bilan = null;
  if (avecBilan) {
    chapitre(t("cahierChapitreBilan"));
    const bilan = etape(element("div", { classe: "bilan-cahier" }));
    const score = element("p", { classe: "bilan-score", attributs: { "aria-hidden": "true" } });
    const messageBilan = element("p", { classe: "bilan-message" });
    const reprendre = element("button", { classe: "secondaire", cle: "cahierBilanReprendre", attributs: { type: "button" } });
    reprendre.addEventListener("click", () => { const i = premiereEtapeARefaire(); if (i >= 0) afficherEtapeCahier(i); });
    bilan.append(score, messageBilan, reprendre);
    if (cahier.conclusion) bilan.append(element("p", { classe: "conclusion-cahier", texte: cahier.conclusion }));
    if (pageLibre) bilan.append(zoneNotes(cahier.id, -1, cahier.notes));
    corps.append(bilan);
    lecture.bilan = { score, message: messageBilan, reprendre };
  }

  // Pastilles des chapitres : accès direct à la première étape de chacun.
  const rail = $("#lecture-chapitres");
  rail.replaceChildren(...chapitres.map((c, i) => {
    c.bouton = element("button", { classe: "pastille-chapitre", attributs: { type: "button" } });
    if (c.section) c.bouton.append(element("span", { classe: "pastille-numero", texte: String(i), attributs: { "aria-hidden": "true" } }));
    c.bouton.append(element("span", { classe: "pastille-titre", texte: c.titre }));
    c.bouton.addEventListener("click", () => afficherEtapeCahier(etapes.findIndex((e) => e.chapitre === i)));
    return c.bouton;
  }));
  rail.hidden = chapitres.length < 2;
  $("#lecture-pied").hidden = etapes.length < 2;

  const { reussis } = bilanExercices(cahier);
  const reprise = dejaOuvert ? lecture.index : 0;
  Object.assign(lecture, { id, etapes, chapitres });
  rafraichirProgressionCahier(cahier);
  // Un cahier commencé rouvre sur le premier exercice qui reste à réussir.
  const aRefaire = !dejaOuvert && reussis > 0 ? premiereEtapeARefaire() : -1;
  if (!dialogue.open) dialogue.showModal();
  afficherEtapeCahier(aRefaire >= 0 ? aRefaire : reprise);
}

function brancherLectureCahier() {
  const dialogue = $("#lecture-cahier");
  brancherDialogue(dialogue, $("#fermer-lecture"));
  $("#lecture-precedent").addEventListener("click", () => afficherEtapeCahier(lecture.index - 1));
  $("#lecture-suivant").addEventListener("click", () => {
    if (lecture.index >= lecture.etapes.length - 1) dialogue.close(); else afficherEtapeCahier(lecture.index + 1);
  });
  // Flèches gauche et droite : étape précédente ou suivante, sauf pendant la saisie.
  dialogue.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest("textarea, input, select, [contenteditable]")) return;
    if (e.key === "ArrowRight" && lecture.index < lecture.etapes.length - 1) afficherEtapeCahier(lecture.index + 1);
    else if (e.key === "ArrowLeft" && lecture.index > 0) afficherEtapeCahier(lecture.index - 1);
  });
}

/* ---------- Cahier de vacances : réglages, diagnostic court, planning jour par jour (issue #188) ---------- */

const constructeurVacances = { etape: "reglages", ordre: [], acquises: [], questions: [] };
const dateLisible = (jour, options = { weekday: "long", day: "numeric", month: "long" }) =>
  new Date(`${jour}T00:00:00`).toLocaleDateString(etat.langue, options);
const maitriseDe = (id) => evenements.maitriseNotion(etat.evenements?.notions?.[id], progression.jourLocal()).etat;

function lireReglagesVacances() {
  return {
    matiere: $("#vacances-matiere").value, niveau: $("#vacances-niveau").value,
    debut: $("#vacances-debut").value, fin: $("#vacances-fin").value, rythme: Number($("#vacances-rythme").value)
  };
}

/** Résumé en direct : nombre de notions et de séances, ou ce qui empêche de continuer. */
function actualiserReglagesVacances() {
  const r = lireReglagesVacances();
  const ordre = vacances.ordonnerNotions(etat.notions, r);
  const seances = vacances.joursActifs(r.debut, r.fin, r.rythme).length;
  const duree = r.debut && r.fin ? (Date.parse(r.fin) - Date.parse(r.debut)) / 86400000 : -1;
  const erreur = !ordre.length ? "vacancesErreurNotions" : duree < 0 ? "vacancesErreurDates"
    : duree > vacances.DUREE_MAX_JOURS ? "vacancesErreurDuree" : !seances ? "vacancesErreurSeances" : null;
  $("#vacances-resume").textContent = erreur ? "" : t("vacancesResume", { n: ordre.length, s: seances });
  $("#vacances-retour").textContent = erreur ? t(erreur, { n: vacances.DUREE_MAX_JOURS }) : "";
  $("#vacances-suivant").disabled = Boolean(erreur);
  return { ...r, ordre, erreur };
}

function remplirNiveauxVacances() {
  const choix = vacances.choixPossibles(etat.notions);
  const niveaux = choix[$("#vacances-matiere").value] ?? [];
  const avant = $("#vacances-niveau").value;
  $("#vacances-niveau").replaceChildren(...niveaux.map((n) => option(n, t(`vacancesNiveau_${n}`))));
  if (niveaux.includes(avant)) $("#vacances-niveau").value = avant;
}

/* Calendrier scolaire (ADR 0044) : fichier statique du build, chargé à la première ouverture. La zone choisie ne sert
   qu'à préremplir les dates, dans le navigateur ; elle n'est ni conservée ni envoyée. */
const calendrierScolaire = { promesse: null, periodes: [] };
function chargerCalendrierScolaire() {
  calendrierScolaire.promesse ??= fetch("calendrier-scolaire.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => { calendrierScolaire.periodes = d?.periodes ?? []; })
    .catch(() => {});
  return calendrierScolaire.promesse;
}

function remplirZonesVacances() {
  const zones = vacances.zonesCalendrier(calendrierScolaire.periodes);
  $("#vacances-zone").replaceChildren(option("", t("vacancesZoneChoix")), ...zones.map((z) => option(z, z)));
  $("#vacances-zone").disabled = !zones.length;
  $("#vacances-zone-periode").textContent = "";
}

function appliquerZoneVacances() {
  const zone = $("#vacances-zone").value;
  const p = zone ? vacances.prochainesVacances(calendrierScolaire.periodes, zone, progression.jourLocal()) : null;
  $("#vacances-zone-periode").textContent = !zone ? "" : p
    ? t("vacancesZonePeriode", { nom: p.nom, debut: dateLisible(p.debut), fin: dateLisible(p.fin) })
    : t("vacancesZoneAucune");
  if (!p) return;
  $("#vacances-debut").value = p.debut;
  $("#vacances-fin").value = p.fin;
  actualiserReglagesVacances();
}

function ouvrirConstructeurVacances() {
  constructeurVacances.etape = "reglages";
  const choix = vacances.choixPossibles(etat.notions);
  const matieres = Object.keys(choix).sort(ordreMatiere);
  $("#vacances-matiere").replaceChildren(...matieres.map((m) => option(m, t(`matiere_${m}`))));
  remplirNiveauxVacances();
  const jour = progression.jourLocal();
  $("#vacances-debut").value = jour;
  $("#vacances-fin").value = vacances.ajouterJours(jour, 27);
  $("#vacances-rythme").replaceChildren(...[3, 5, 7].map((n) => option(String(n), t("vacancesRythmeChoix", { n }))));
  $("#vacances-rythme").value = "5";
  remplirZonesVacances();
  void chargerCalendrierScolaire().then(() => { if ($("#vacances-reglages").hidden === false) remplirZonesVacances(); });
  $("#vacances-nom").value = "";
  $("#vacances-nom").placeholder = t("cahier_vacances");
  $("#vacances-reglages").hidden = false;
  $("#vacances-diagnostic").hidden = true;
  $("#vacances-suivant").textContent = t("vacancesContinuer");
  actualiserReglagesVacances();
  $("#constructeur-vacances").showModal();
  $("#vacances-matiere").focus();
}

/** Diagnostic court : un QCM publié par notion, pour les premières notions du parcours (dist/contenus/, même origine). */
async function questionsDiagnosticVacances(ids) {
  const questions = [];
  for (const notion of ids) {
    if (!contenusDefi.has(notion)) {
      try { contenusDefi.set(notion, await chargerJson(`contenus/${encodeURIComponent(notion)}.json`)); } catch { contenusDefi.set(notion, null); }
    }
    const exercices = contenusDefi.get(notion)?.application?.exercices ?? [];
    const rang = exercices.findIndex((_, i) => exerciceDuContenu(contenusDefi.get(notion), `app-${i + 1}`));
    if (rang >= 0) questions.push({ notion, ...exerciceDuContenu(contenusDefi.get(notion), `app-${rang + 1}`) });
  }
  return questions;
}

function afficherDiagnosticVacances(questions) {
  constructeurVacances.etape = "diagnostic";
  constructeurVacances.questions = questions;
  $("#vacances-questions").replaceChildren(...questions.map((q, i) => {
    const bloc = element("fieldset", { classe: "vacances-question", attributs: { "data-diagnostic": q.notion } });
    bloc.append(element("legend", { texte: `${notionParId(q.notion)?.titre ?? q.notion} · ${q.question}` }));
    q.choix.forEach((c, j) => {
      const label = element("label");
      label.append(element("input", { attributs: { type: "radio", name: `diagnostic-${i}`, value: String(j) } }), element("span", { texte: c }));
      bloc.append(label);
    });
    const jeNeSaisPas = element("label");
    jeNeSaisPas.append(element("input", { attributs: { type: "radio", name: `diagnostic-${i}`, value: "-1" } }), element("span", { cle: "vacancesJeNeSaisPas" }));
    bloc.append(jeNeSaisPas);
    return bloc;
  }));
  $("#vacances-reglages").hidden = true;
  $("#vacances-diagnostic").hidden = false;
  $("#vacances-retour").textContent = "";
  $("#vacances-suivant").textContent = t("vacancesCreer");
  $("#vacances-questions input")?.focus();
}

function creerCahierVacances() {
  const r = lireReglagesVacances();
  // Diagnostic : une bonne réponse = notion déjà acquise, qui sort du planning (aucune note, aucune trace ailleurs).
  const reussies = constructeurVacances.questions.filter((q, i) => Number($(`input[name="diagnostic-${i}"]:checked`)?.value) === q.bonne).map((q) => q.notion);
  const plan = vacances.creerPlan({ ...r, ordre: constructeurVacances.ordre, acquises: [...constructeurVacances.acquises, ...reussies] });
  const cahiers = cahiersEnregistres();
  const cahier = cahierValide({
    id: window.crypto?.randomUUID?.() ?? `${Date.now()}-${cahiers.length}`, type: "vacances", creeLe: new Date().toISOString(),
    titre: $("#vacances-nom").value.trim().slice(0, 60) || t("cahier_vacances"), source: "catalogue", longueur: "standard",
    introduction: t("cahierIntro_vacances"), notes: "", sections: sectionsCatalogue(plan.notions), plan
  });
  enregistrerCahiers([cahier, ...cahiers]);
  rendreCahiers();
  $("#constructeur-vacances").close();
  ouvrirLectureCahier(cahier.id, reussies.length ? t("vacancesDejaAcquises", { n: plan.acquises.length }) : "");
}

function brancherVacances() {
  $("#vacances-matiere").addEventListener("change", () => { remplirNiveauxVacances(); actualiserReglagesVacances(); });
  $("#vacances-zone").addEventListener("change", appliquerZoneVacances);
  for (const id of ["#vacances-niveau", "#vacances-debut", "#vacances-fin", "#vacances-rythme"]) $(id).addEventListener("change", actualiserReglagesVacances);
  brancherDialogue($("#constructeur-vacances"), $("#fermer-vacances"));
  // Cahier libre, sans planning : l'ancien constructeur (sections par notion, enrichissement IA possible) reste disponible.
  $("#vacances-libre").addEventListener("click", () => { $("#constructeur-vacances").close(); ouvrirConstructeur("vacances"); });
  $("#formulaire-vacances").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (constructeurVacances.etape === "diagnostic") { creerCahierVacances(); return; }
    const r = actualiserReglagesVacances();
    if (r.erreur) return;
    constructeurVacances.ordre = r.ordre;
    // Notions déjà maîtrisées sur cet appareil (issue #185) : acquises d'office, pas de question inutile.
    constructeurVacances.acquises = r.ordre.filter((id) => ["maitrisee", "a-revoir"].includes(maitriseDe(id)));
    $("#vacances-suivant").disabled = true;
    const questions = await questionsDiagnosticVacances(vacances.notionsDiagnostic(r.ordre, constructeurVacances.acquises));
    $("#vacances-suivant").disabled = false;
    if (!questions.length) { constructeurVacances.questions = []; creerCahierVacances(); return; }
    afficherDiagnosticVacances(questions);
  });
}

/** Les cinq étapes de la journée type (20 à 30 minutes), pour la notion du jour. */
function journeeVacances(cahier, notion) {
  const n = notionParId(notion);
  const etapes = element("ol", { classe: "vacances-etapes" });
  const etape = (cle, ...contenu) => { const li = element("li"); li.append(element("strong", { cle }), ...contenu); etapes.append(li); };
  const dues = evenements.revisionsDues(etat.evenements, progression.jourLocal(), ProgressionJeux.cartesDues).length;
  const reviser = element("button", { classe: "secondaire petit-bouton", cle: dues ? "vacancesReviserBouton" : "vacancesDefiBouton", attributs: { type: "button" } });
  reviser.addEventListener("click", () => { $("#lecture-cahier").close(); naviguer("defi"); });
  etape("vacancesEtapeRevision", element("span", { classe: "doux petit", texte: ` ${t(dues ? "vacancesRevisionsDues" : "vacancesRevisionsAucune", { n: dues })} ` }), reviser);
  const ouvrir = element("button", { classe: "bouton petit-bouton", cle: "cahierOuvrirNotion", attributs: { type: "button", "data-vacances-ouvrir": notion } });
  ouvrir.addEventListener("click", () => { $("#lecture-cahier").close(); if (n) ouvrirNotion(n); });
  etape("vacancesEtapeNotion", element("span", { texte: ` ${n?.titre ?? notion} ` }), ouvrir);
  etape("vacancesEtapeManipulation", element("span", { classe: "doux petit", texte: ` ${t("vacancesManipulationAide")}` }));
  etape("vacancesEtapeExercices", element("span", { classe: "doux petit", texte: ` ${t("maitriseTitre")} : ${t(`maitrise-${maitriseDe(notion)}`)}` }));
  const terminer = element("button", { classe: "bouton petit-bouton", cle: "vacancesTerminer", attributs: { type: "button", "data-vacances-terminer": notion } });
  terminer.addEventListener("click", () => {
    const cahiers = cahiersEnregistres();
    const c = cahiers.find((x) => x.id === cahier.id);
    if (!c?.plan) return;
    c.plan = vacances.terminerJournee(c.plan, notion, progression.jourLocal());
    enregistrerCahiers(cahiers);
    rendreCahiers();
    ouvrirLectureCahier(cahier.id, t("vacancesBravo"));
  });
  etape("vacancesEtapeBilan", element("span", { classe: "doux petit", texte: ` ${t("vacancesBilanAide")} ` }), terminer);
  return etapes;
}

/** Planning du cahier de vacances, recalculé à chaque ouverture à partir d'aujourd'hui. */
function planningVacances(cahier) {
  const jour = progression.jourLocal();
  const p = vacances.planning(cahier.plan, jour);
  const bloc = element("section", { classe: "carte planning-vacances", attributs: { "data-planning": p.etat, "aria-labelledby": "planning-titre" } });
  bloc.append(element("h3", { cle: "vacancesAujourdhui", attributs: { id: "planning-titre" } }));
  const resume = [t("vacancesAvancement", { n: p.faites, m: p.total }), t("vacancesPeriode", { debut: dateLisible(cahier.plan.debut, { day: "numeric", month: "long" }), fin: dateLisible(cahier.plan.fin, { day: "numeric", month: "long" }) }),
    t("vacancesRythmeChoix", { n: cahier.plan.rythme })];
  bloc.append(element("p", { classe: "doux petit", texte: resume.join(" · ") }));
  const a = p.aujourdhui;
  if (p.etat === "termine") bloc.append(element("p", { classe: "badge obtenu", texte: `✓ ${t("vacancesTermine")}` }));
  else if (p.etat === "periode-finie") bloc.append(element("p", { texte: t("vacancesPeriodeFinie", { n: p.restantes }) }));
  else if (a?.type === "notion") {
    bloc.append(element("p", { classe: "vacances-du-jour", texte: t("vacancesNotionDuJour", { titre: notionParId(a.notion)?.titre ?? a.notion }) }), journeeVacances(cahier, a.notion));
  } else if (a?.type === "revision") {
    const reviser = element("button", { classe: "bouton petit-bouton", cle: "vacancesDefiBouton", attributs: { type: "button" } });
    reviser.addEventListener("click", () => { $("#lecture-cahier").close(); naviguer("defi"); });
    bloc.append(element("p", { cle: "vacancesJourRevision" }), reviser);
  } else {
    const cle = a?.type === "faite" ? "vacancesJourFait" : a?.type === "avant" ? "vacancesAvant" : "vacancesRepos";
    bloc.append(element("p", { texte: t(cle, { date: a?.prochain ? dateLisible(a.prochain) : "" }) }));
  }
  if (p.horsPlanning) bloc.append(element("p", { classe: "doux petit", texte: t("vacancesHorsPlanning", { n: p.horsPlanning }) }));
  const suite = p.jours.filter((j) => j.date !== jour || a?.type !== "notion").slice(0, 7);
  if (suite.length) {
    bloc.append(element("h4", { cle: "vacancesProchainsJours" }));
    const liste = element("ul", { classe: "vacances-jours" });
    for (const j of suite) {
      liste.append(element("li", { texte: `${dateLisible(j.date, { weekday: "short", day: "numeric", month: "short" })} · ${j.type === "notion" ? notionParId(j.notion)?.titre ?? j.notion : t("vacancesJourneeRevision")}` }));
    }
    bloc.append(liste);
  }
  bloc.append(element("p", { classe: "doux petit", cle: "vacancesSansPenalite" }));
  return bloc;
}

function brancherCahiers() {
  document.querySelectorAll("[data-cahier-type]").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.cahierType === "vacances") ouvrirConstructeurVacances();
    else if (TYPES_CAHIERS.includes(b.dataset.cahierType)) ouvrirConstructeur(b.dataset.cahierType);
  }));
  brancherVacances();
  $("#cahier-matiere").addEventListener("change", () => { remplirNiveauxCahier(); rendreNotionsCahier(); });
  $("#cahier-niveau").addEventListener("change", rendreNotionsCahier);
  $("#cahier-notions").addEventListener("change", limiterNotionsCahier);
  $("#formulaire-cahier").addEventListener("submit", construireCahier);
  brancherDialogue($("#constructeur-cahier"), $("#fermer-constructeur"));
  brancherLectureCahier();
  $("#liste-cahiers").addEventListener("click", (e) => {
    const ouvrir = e.target.closest("[data-ouvrir-cahier]");
    if (ouvrir) { ouvrirLectureCahier(ouvrir.dataset.ouvrirCahier); return; }
    const bouton = e.target.closest("[data-supprimer-cahier]");
    if (!bouton) return;
    enregistrerCahiers(cahiersEnregistres().filter((c) => c.id !== bouton.dataset.supprimerCahier));
    rendreCahiers();
  });
}

/* ---------- Tableau de bord : données de la session ---------- */

const notionParId = (id) => etat.notions.find((n) => n.id === id) ?? null;
function bouton(cle, icone, classe = "bouton") {
  const b = element("button", { classe, attributs: { type: "button" } });
  b.append(element("span", { cle }));
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "ico"); svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", `#${icone}`);
  svg.append(use);
  b.append(svg);
  return b;
}

function rafraichirTableau() {
  if (!etat.progres || !etat.textes.titre) return;
  const pseudo = etat.pseudo ?? "";
  $("#choisir-pseudo").hidden = Boolean(pseudo);
  rafraichirEntete();
  const { niveau } = progression.niveau(etat.progres);
  document.querySelectorAll("[data-profil=initiale]").forEach((n) => { n.textContent = profil.initiale(pseudo); });
  document.querySelectorAll("[data-profil=pseudo]").forEach((n) => { n.textContent = pseudo || t("anonyme"); });
  document.querySelectorAll("[data-profil=niveau]").forEach((n) => { n.textContent = t("niveauLong", { n: niveau }); });
  rendreReprendre();
  rendreMonCap();
  rendreSuggestion();
  rendreEntrees();
  rendreApercu();
  rendrePilotes();
  rendreCahiers();
  rendreJeux();
  if (etat.ecran === "progression") rendreProgression();
  const defiFait = etat.progres.defiJour === progression.jourLocal();
  $("#meta-defi").textContent = defiFait ? t("defiFaitAujourdhui") : t("xpGagne", { n: 5 * progression.XP_DEFI_BONNE });
  $("#minilab-page").hidden = etat.notions.length > 0 && !notionParId("trigo-cercle");
}

/* ---------- Jeux : uniquement les jeux publiés au catalogue ---------- */

function rendreJeux() {
  if (!etat.progres || !etat.textes.titre) return;
  const jeux = etat.registre.deType("jeu");
  const filtre = sansAccents($("#recherche-jeu").value.trim());
  const categories = experiences.categoriesDesJeux(etat.registre);
  if (!categories.includes(etat.categorieJeux)) etat.categorieJeux = "tous";
  const puces = $("#filtre-categorie-jeux");
  puces.hidden = categories.length < 2;
  puces.replaceChildren(...(categories.length < 2 ? [] : ["tous", ...categories]).map((c) => {
    const b = element("button", { classe: "puce-niveau", cle: `categorieJeu_${c}`, attributs: { type: "button", "data-categorie-jeu": c, "aria-pressed": String(etat.categorieJeux === c) } });
    b.addEventListener("click", () => { etat.categorieJeux = c; rendreJeux(); $(`[data-categorie-jeu="${c}"]`)?.focus(); });
    return b;
  }));
  const choix = $("#famille-jeu");
  const familles = [...new Set(jeux.map((jeu) => jeu.classification?.famille).filter(Boolean))];
  const famille = familles.includes(choix.value) ? choix.value : "";
  $("#filtre-famille-jeux").hidden = familles.length < 2;
  choix.replaceChildren(option("", t("jeuToutesFamilles")), ...familles.map((f) => option(f, t(`jeuFamille_${f}`))));
  choix.value = famille;
  const selection = jeux.filter((n) => sansAccents(n.titre).includes(filtre)
    && (etat.categorieJeux === "tous" || n.categorie === etat.categorieJeux)
    && (!famille || n.classification?.famille === famille));
  const grille = $("#grille-jeux");
  grille.replaceChildren();
  $("#jeux-compteur").textContent = jeux.length ? t("jeuxCompteur", { n: selection.length, m: jeux.length }) : "";
  $("#jeux-vide").hidden = selection.length > 0;
  $("#jeux-vide").textContent = t(etat.catalogueEnCours ? "catalogueChargement"
    : !etat.notions.length ? "catalogueIndisponible" : jeux.length ? "aucunJeu" : "jeuxIndisponibles");
  for (const jeu of selection) {
    const carte = element("article", { classe: "carte jeu-carte" });
    if (jeu.categorie) carte.append(element("span", { classe: "etiquette-categorie", cle: `categorieJeu_${jeu.categorie}` }));
    carte.append(element("h3", { texte: jeu.titre }));
    if (jeu.classification) carte.append(element("span", { classe: "doux petit", texte: t(`jeuFamille_${jeu.classification.famille}`) }));
    if (jeu.resume) carte.append(element("p", { classe: "doux", texte: jeu.resume }));
    // Lien Jeux ↔ Éducation : les notions que ce jeu fait travailler, ouvrables d'un geste.
    const liees = etat.registre.notionsDuJeu(jeu.id);
    if (liees.length) {
      const ligne = element("p", { classe: "jeu-notions doux" });
      ligne.append(element("span", { cle: "jeuNotionsLiees" }), " ");
      liees.forEach((n, i) => {
        if (i) ligne.append(", ");
        const lien = element("button", { classe: "lien-bouton", texte: n.titre, attributs: { type: "button", "data-notion-liee": n.id } });
        lien.addEventListener("click", () => ouvrirNotion(n));
        ligne.append(lien);
      });
      carte.append(ligne);
    }
    // « Reprendre » seulement si une partie est réellement enregistrée sur cet appareil.
    const partie = Boolean(etat.trophees[jeu.id]);
    if (progression.estDecouverte(etat.progres, "jeu", jeu.id)) carte.append(element("span", { classe: "pastille ok", cle: "jeuDejaLance" }));
    const ouvrir = element("button", { classe: "bouton", cle: partie ? "reprendreBouton" : "jouer", attributs: { type: "button", "data-jeu": jeu.id } });
    ouvrir.setAttribute("aria-label", `${t(partie ? "reprendreBouton" : "jouer")} : ${jeu.titre}`);
    ouvrir.addEventListener("click", () => ouvrirNotion(jeu));
    carte.append(ouvrir);
    grille.append(carte);
  }
}

/* ---------- Accueil : une prochaine action, deux entrées, un aperçu ---------- */

function filAriane(n) {
  const fil = element("div", { classe: "fil-ariane" });
  fil.append(element("span", { cle: `matiere_${matiereDe(n)}` }), element("span", { texte: "›", attributs: { "aria-hidden": "true" } }),
    element("b", { cle: `niveau_${NIVEAUX.includes(n.niveau) ? n.niveau : "autres"}` }));
  return fil;
}

/** « Reprendre » n'apparaît que si la dernière expérience ouverte existe encore au catalogue. */
function rendreReprendre() {
  const zone = $("#reprendre-contenu");
  const derniere = etat.progres.derniere;
  const n = derniere ? etat.registre.trouver(derniere.id) : null;
  // Une seule prochaine action : une recommandation fondée sur la maîtrise (issue #186) passe avant « Reprendre ».
  $("#reprendre").hidden = !n || Boolean(recommandationCourante());
  zone.replaceChildren();
  if (!n) return;
  if (n.type === "jeu") zone.append(element("span", { classe: "fil-ariane", cle: "navJeux" }));
  else zone.append(filAriane(n));
  zone.append(element("h3", { texte: n.titre }));
  const b = bouton("reprendreBouton", "i-lecture");
  b.addEventListener("click", () => ouvrirNotion(n));
  zone.append(b);
}

/**
 * Recommandation déterministe (issue #186) : révision due, ou notion dont tous les prérequis sont maîtrisés, d'après la
 * maîtrise locale (issue #185). null tant que rien n'est maîtrisé : l'accueil garde alors sa suggestion habituelle.
 */
function recommandationCourante() {
  const derniere = notionParId(etat.progres?.derniereNotion);
  const jour = progression.jourLocal();
  // Lot E2 : notions à travailler d'après le dernier test de positionnement, et preuves de chaque notion.
  const dernier = [...(etat.positionnement?.tests ?? [])].filter((x) => x.termine).at(-1);
  const classement = dernier ? positionnement.classer(dernier, posi.banque ?? null).notions : {};
  return recommandation.recommander({
    notions: etat.notions, matiere: derniere ? matiereDe(derniere) : undefined,
    maitrise: (id) => evenements.maitriseNotion(etat.evenements?.notions?.[id], jour),
    aTravailler: Object.keys(classement).filter((id) => classement[id] !== "acquis"),
    preuves: (id) => evenements.confianceMaitrise(etat.evenements?.notions?.[id])
  });
}

/**
 * « Pourquoi cette suggestion ? » (ADR 0050, lot E2) : la règle appliquée, la notion visée, l'état du prérequis et les
 * preuves (exercices réussis, validations, aides) avec la confiance qui en découle, et la version de l'algorithme.
 */
function explicationReco(x) {
  if (!x?.algorithme) return null;
  const details = element("details", { classe: "explication-reco" });
  details.append(element("summary", { cle: "recoPourquoi" }));
  const dl = element("dl");
  const ligne = (cle, valeur) => { if (valeur !== undefined && valeur !== null && valeur !== "") dl.append(element("dt", { cle }), element("dd", { texte: String(valeur) })); };
  ligne("recoRegle", t(`recoRegle_${x.regle}`));
  if (x.cible) ligne("recoCible", notionParId(x.cible)?.titre ?? x.cible);
  if (x.etatPrerequis) ligne("recoEtatPrerequis", t(`maitrise_${x.etatPrerequis}`));
  if (x.preuves) {
    ligne("recoPreuves", t("recoPreuvesDetail", { reussis: x.preuves.reussis, validations: x.preuves.validations, aides: x.preuves.apresIndice }));
    ligne("recoConfiance", t(`recoConfiance_${x.preuves.niveau}`));
  }
  ligne("recoAlgorithme", x.algorithme);
  details.append(dl);
  return details;
}

/** Raison affichée d'une recommandation, traduite (titres en liste naturelle, date lisible). */
function texteRaison({ cle, variables }) {
  if (cle === "recoLacune") return t(cle, variables);
  if (cle === "recoPrerequis") {
    const liste = new Intl.ListFormat(etat.langue, { type: "conjunction" }).format(variables.prerequis.map((p) => `« ${p} »`));
    return t(cle, { prerequis: liste });
  }
  const date = new Date(`${variables.date}T00:00:00`).toLocaleDateString(etat.langue, { day: "numeric", month: "long" });
  return t(cle, { titre: variables.titre, date });
}

/** Prochaine notion : même matière et même niveau que la dernière ouverte, sinon même matière, sinon le cercle trigo. */
function prochaineNotion() {
  const vues = new Set(etat.progres.notions);
  const libres = etat.registre.deType("notion").filter((n) => !vues.has(n.id));
  const derniere = notionParId(etat.progres.derniereNotion);
  if (derniere) {
    return libres.find((n) => matiereDe(n) === matiereDe(derniere) && n.niveau === derniere.niveau)
      ?? libres.find((n) => matiereDe(n) === matiereDe(derniere)) ?? libres[0] ?? null;
  }
  return libres.find((n) => n.id === "trigo-cercle") ?? libres[0] ?? null;
}

function rendreSuggestion() {
  const zone = $("#suggestion-contenu");
  // Une seule prochaine action : la suggestion s'efface quand « Reprendre » est proposé.
  $("#suggestion").hidden = !$("#reprendre").hidden;
  zone.replaceChildren();
  if (etat.catalogueEnCours) {
    zone.append(element("p", { cle: "catalogueChargement", attributs: { role: "status" } }));
    return;
  }
  const reco = recommandationCourante();
  if (reco) {
    const revision = reco.raison.cle === "recoRevision";
    zone.append(element("p", { texte: texteRaison(reco.raison), attributs: { "data-reco": reco.raison.cle } }));
    const encart = element("div", { classe: "encart" });
    encart.append(element("span", { classe: "sur-titre", cle: revision ? "recoRevisionSurTitre" : "suggestionActivite" }), element("h3", { texte: reco.notion.titre }));
    const meta = element("p", { classe: "meta" });
    meta.append(filAriane(reco.notion));
    encart.append(meta);
    const b = bouton(revision ? "recoReviser" : "commencer", "i-lecture");
    b.addEventListener("click", () => ouvrirNotion(reco.notion));
    encart.append(b);
    zone.append(encart, element("p", { classe: "doux petit", cle: "recoNote" }));
    const explication = explicationReco(reco.explication);
    if (explication) zone.append(explication);
    return;
  }
  const n = prochaineNotion();
  const derniere = notionParId(etat.progres.derniereNotion);
  if (!n) {
    zone.append(element("p", { cle: etat.notions.length ? "suggestionAucune" : "catalogueIndisponible" }));
    const b = bouton("activiteQuestionBouton", "i-bulle", "bouton doux-bouton");
    b.dataset.action = "question";
    zone.append(b);
    return;
  }
  zone.append(element("p", { texte: derniere
    ? t("suggestionRaisonSuite", { matiere: t(`matiere_${matiereDe(derniere)}`), titre: derniere.titre })
    : (etat.langue === "fr" && n.resume) || t("suggestionRaisonDebut") }));
  const encart = element("div", { classe: "encart" });
  encart.append(element("span", { classe: "sur-titre", cle: "suggestionActivite" }), element("h3", { texte: n.titre }));
  const meta = element("p", { classe: "meta" });
  meta.append(filAriane(n), element("span", { classe: "xp", texte: t("xpGagne", { n: progression.XP_NOTION }) }));
  encart.append(meta);
  const b = bouton("commencer", "i-lecture");
  b.addEventListener("click", () => ouvrirNotion(n));
  encart.append(b);
  zone.append(encart);
}

function rendreEntrees() {
  const notions = etat.registre.deType("notion");
  const matieres = new Set(notions.map((n) => n.matiere)).size;
  const jeux = etat.registre.deType("jeu").length;
  $("#entree-education").textContent = notions.length ? t("entreeEducation", { n: notions.length, m: matieres }) : "";
  $("#entree-jeux").textContent = jeux ? t("entreeJeux", { n: jeux }) : "";
}

/* ---------- Progression des comptes suivis (ADR 0039, lot 3) ----------
   Un parent ou un professeur passe de sa progression à celle d'un enfant ou d'un élève, en lecture seule, à partir des
   bilans bornés déjà reçus par l'Espace famille et le suivi de classe : aucune donnée nouvelle n'est demandée. */
function groupesComptesSuivis() {
  return familleModule.comptesSuivis({
    enfants: familleEtat.moi?.parent ? familleEtat.tableau?.enfants ?? [] : [],
    eleves: profActif() ? profEtat.eleves : null,
    libelles: { famille: t("progressionGroupeFamille"), particuliers: t("profParticuliers") },
  });
}

function compteSuiviCourant() {
  if (!etat.compteSuivi) return null;
  return groupesComptesSuivis().flatMap((g) => g.comptes).find((c) => c.cle === etat.compteSuivi) ?? null;
}

/** Charge, si besoin, la famille du parent et les élèves du professeur, puis propose le choix du compte. */
async function preparerComptesSuivis() {
  const attentes = [];
  if (familleEtat.moi?.parent && !familleEtat.tableau) attentes.push(chargerTableauFamille());
  if (profActif() && !profEtat.eleves) attentes.push(ouvrirEleves());
  if (attentes.length) await Promise.allSettled(attentes);
  rendreChoixCompte();
  if (etat.ecran === "progression") { rendreProgressionSuivie(); rafraichirEntete(); }
}

function rendreChoixCompte() {
  const groupes = groupesComptesSuivis();
  $("#progression-compte").hidden = !groupes.length;
  if (etat.compteSuivi && !compteSuiviCourant()) etat.compteSuivi = null;
  const choix = $("#progression-compte-choix");
  choix.replaceChildren(option("moi", t("progressionMoi")), ...groupes.map((g) => {
    const groupe = element("optgroup", { attributs: { label: g.groupe } });
    groupe.append(...g.comptes.map((c) => option(c.cle, c.nom)));
    return groupe;
  }));
  choix.value = etat.compteSuivi ?? "moi";
}

function rendreProgressionSuivie() {
  const c = compteSuiviCourant();
  document.documentElement.toggleAttribute("data-progression-suivie", !!c);
  $("#progression-suivie").hidden = !c;
  if (!c) return;
  const b = c.bilan;
  $("#progression-suivie-titre").textContent = t("progressionTitreSuivi", { nom: c.nom });
  $("#progression-suivie-cadre").textContent = t(c.origine === "famille" ? "progressionCadreFamille" : "progressionCadreProf");
  $("#progression-suivie-vide").hidden = !!b;
  $("#progression-suivie-chiffres").hidden = !b;
  $("#progression-suivie-grille").hidden = !b;
  const ouvrir = $("#progression-ouvrir-suivi");
  ouvrir.textContent = t(c.origine === "famille" ? "progressionOuvrirFamille" : "progressionOuvrirEleves");
  ouvrir.dataset.nav = c.origine === "famille" ? "espace-famille" : "eleves";
  if (!b) return;
  const tuile = (cle, valeur, aide) => {
    const d = element("div", { classe: "compteur" });
    d.append(element("dt", { cle }), element("dd", { texte: String(valeur) }));
    if (aide) d.append(element("span", { classe: "doux petit", texte: aide }));
    return d;
  };
  $("#progression-suivie-chiffres").replaceChildren(
    tuile("accueilXp", b.xp, t("progressionSuiviXpAide", { n: b.niveau })),
    tuile("accueilSerie", t("accueilSerieValeur", { n: b.serie }), t("accueilSerieAide", { n: b.serieMax })),
    tuile("progressionSuiviTemps", formatMinutes(b.tempsMin)),
    tuile("progressionSuiviQuestions", b.questions),
    ...(c.origine === "famille" ? [tuile("progressionSuiviBadges", b.badges.length)] : [])
  );
  $("#progression-suivie-jours").replaceChildren(barresSemaine(b, progression.jourLocal()), blocBilanJeux(b));
  const rep = familleModule.repartitionNotions(b);
  $("#progression-suivie-repartition").textContent = t("efNotionsResume", { maitrisees: rep.maitrisee, encours: rep["en-cours"], arevoir: rep["a-revoir"], decouvertes: rep.decouverte });
  const aRevoir = Object.entries(b.notions).filter(([, n]) => n.etat === "a-revoir").map(([id]) => notionParId(id)?.titre ?? id);
  $("#progression-suivie-a-revoir-titre").hidden = !aRevoir.length;
  $("#progression-suivie-a-revoir").replaceChildren(...aRevoir.map((titre) => element("li", { texte: titre })));
}

function choisirCompteSuivi(cle) {
  etat.compteSuivi = cle && cle !== "moi" ? cle : null;
  $("#progression-compte-choix").value = etat.compteSuivi ?? "moi";
  rendreProgression();
  rafraichirEntete();
}

function brancherComptesSuivis() {
  $("#progression-compte-choix").addEventListener("change", (e) => choisirCompteSuivi(e.target.value));
  $("#progression-revenir").addEventListener("click", () => { choisirCompteSuivi(null); $("#progression-compte-choix").focus(); });
}

/** Aperçu compact : n'apparaît qu'une fois qu'il y a quelque chose de réel à montrer. */
function rendreApercu() {
  if (!etat.progres || !etat.textes.titre) return;
  const c = experiences.compteurs(etat.progres, etat.registre);
  const morceaux = [
    c.tempsActif >= 60_000 ? t("apercuTemps", { duree: formaterDuree(c.tempsActif) }) : null,
    c.notions ? t("apercuNotions", { n: c.notions }) : null,
    c.jeux ? t("apercuJeux", { n: c.jeux }) : null
  ].filter(Boolean);
  $("#apercu-progression").hidden = !morceaux.length;
  $("#apercu-progression-texte").textContent = morceaux.join(" · ");
  rendreSyntheseAccueil(c);
}

/**
 * Écran d'arrivée unifié (ADR 0039 § 3) : chiffres clés, activité des 30 derniers jours et découvertes récentes.
 */
function rendreSyntheseAccueil(c = experiences.compteurs(etat.progres, etat.registre)) {
  const p = etat.progres;
  const actif = p.xp > 0 || c.notions > 0 || c.jeux > 0;
  $("#chiffres-accueil").hidden = !actif;
  if (actif) {
    const { niveau, xpDansNiveau, xpParNiveau } = progression.niveau(p);
    $("#accueil-xp").textContent = String(p.xp);
    $("#accueil-xp-aide").textContent = t("accueilXpAide", { n: niveau, reste: xpParNiveau - xpDansNiveau });
    $("#accueil-notions").textContent = String(c.notions);
    $("#accueil-notions-aide").textContent = t("accueilNotionsAide", { total: etat.registre.deType("notion").length });
    $("#accueil-serie").textContent = t("accueilSerieValeur", { n: progression.serieCourante(p) });
    $("#accueil-serie-aide").textContent = t("accueilSerieAide", { n: p.serieMax });
  }
  const { xp30Jours, joursActifs30Jours, meilleureJournee30Jours } = progression.indicateurs(p);
  $("#accueil-indicateurs").hidden = !joursActifs30Jours;
  if (joursActifs30Jours) {
    const format = new Intl.NumberFormat(etat.langue);
    $("#accueil-xp-30-jours").textContent = format.format(xp30Jours);
    $("#accueil-jours-actifs-30-jours").textContent = format.format(joursActifs30Jours);
    $("#accueil-meilleure-journee-30-jours").textContent = format.format(meilleureJournee30Jours);
  }
  const recents = experiences.journalRecent(p, etat.registre, { max: 5 });
  $("#journal-accueil").hidden = !recents.length;
  $("#journal-liste").replaceChildren(...recents.map((x) => {
    const li = element("li", { attributs: { "data-type": x.type } });
    const b = element("button", { classe: "journal-entree", attributs: { type: "button" } });
    b.append(
      element("span", { classe: "journal-quand", texte: jourRelatif(x.premiere) }),
      element("strong", { texte: x.titre }),
      element("span", { classe: "doux petit", texte: x.type === "jeu" ? t("navJeux") : t(`matiere_${x.matiere ?? "autres"}`) })
    );
    b.addEventListener("click", () => ouvrirNotion(etat.registre.trouver(x.id)));
    li.append(b);
    return li;
  }));
}

/** « aujourd'hui », « hier », sinon le jour et la date dans la langue de l'interface. */
function jourRelatif(jour) {
  const maintenant = new Date();
  const aujourdhui = progression.jourLocal(maintenant);
  const hier = progression.jourLocal(new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() - 1));
  if (jour === aujourdhui) return t("journalAujourdhui");
  if (jour === hier) return t("journalHier");
  return new Date(`${jour}T12:00:00`).toLocaleDateString(etat.langue, { weekday: "short", day: "numeric", month: "short" });
}

/* ---------- Progression : tableau de bord personnel, qui grandit avec l'usage ---------- */

function rendreProgression() {
  rendreHistoriquePositionnement();
  rendreRadar();
  const p = etat.progres;
  if (!p || !etat.textes.titre) return;
  rendreProgressionSuivie();
  const c = experiences.compteurs(p, etat.registre);
  const serie = progression.serieCourante(p);
  const tuiles = [
    ["compteurTemps", c.tempsActif >= 60_000 ? formaterDuree(c.tempsActif) : null],
    ["statNotions", c.notions], ["compteurMatieres", c.matieres], ["compteurJeux", c.jeux],
    ["statQuestions", c.questions], ["statSerie", serie], ["compteurBadges", c.badges]
  ].filter(([, v]) => v);
  // Vide : aucune activité comptée, aucune XP et aucun module lancé (le mini-lab ou un jeu ont leurs propres trophées).
  const vide = !tuiles.length && !p.xp && !Object.keys(etat.trophees).length;
  $("#progression-vide").hidden = !vide;
  $("#vue-ensemble").hidden = vide;
  const suivante = !vide && !etat.compteSuivi ? recommandationCourante()?.notion ?? prochaineNotion() : null;
  $("#progression-prochaine").hidden = !suivante;
  const action = $("#progression-prochaine-action");
  action.replaceChildren();
  if (suivante) {
    const lien = bouton("commencer", "i-lecture");
    lien.addEventListener("click", () => ouvrirNotion(suivante));
    action.append(element("p", { texte: suivante.titre }), lien);
  }
  $("#compteurs").replaceChildren(...tuiles.map(([cle, valeur]) => {
    const d = element("div", { classe: "compteur", attributs: { "data-compteur": cle } });
    d.append(element("dt", { cle }), element("dd", { texte: String(valeur) }));
    return d;
  }));

  const groupes = experiences.groupesExplores(p, etat.registre);
  if (!groupes.includes(etat.niveauMatieres)) etat.niveauMatieres = "tous";
  const filtre = $("#filtre-niveau-matieres");
  filtre.hidden = groupes.length < 2;
  filtre.replaceChildren(...(groupes.length < 2 ? [] : ["tous", ...groupes]).map((g) => {
    const b = element("button", { classe: "puce-niveau", cle: `groupeNiveau_${g}`, attributs: { type: "button", "data-groupe-niveau": g, "aria-pressed": String(etat.niveauMatieres === g) } });
    b.addEventListener("click", () => {
      etat.niveauMatieres = g;
      rendreProgression();
      $(`[data-groupe-niveau="${g}"]`)?.focus();
    });
    return b;
  }));
  const matieres = experiences.progressionParMatiere(p, etat.registre, MATIERES, { groupe: etat.niveauMatieres === "tous" ? null : etat.niveauMatieres });
  // Le bloc suit les matières explorées, quel que soit leur niveau (« autres » compris) ; le filtre ne fait que choisir.
  $("#bloc-matieres").hidden = !experiences.progressionParMatiere(p, etat.registre, MATIERES).length;
  $("#progression-matieres").replaceChildren(...matieres.map(({ matiere, explorees, total }) => {
    const li = element("li", { classe: "progression-matiere" });
    const nom = t(`matiere_${matiere}`);
    li.append(element("span", { classe: "nom", texte: nom }), element("span", { classe: "doux", texte: t("exploreesSur", { n: explorees, m: total }) }),
      element("progress", { attributs: { max: total, value: explorees, "aria-label": `${nom} : ${t("exploreesSur", { n: explorees, m: total })}` } }));
    return li;
  }));

  $("#semaine").hidden = vide;
  if (!vide) rendreSemaine();
  rendreDecouvertes();
  $("#progres").hidden = vide || etat.ecran !== "progression";
  if (!vide) remplirProgres();
}

/** Expériences découvertes, par type ; chaque expérience n'affiche que les statistiques qui existent pour elle. */
function rendreDecouvertes() {
  const p = etat.progres;
  const notions = experiences.experiencesDecouvertes(p, etat.registre, "notion");
  const jeux = experiences.experiencesDecouvertes(p, etat.registre, "jeu");
  $("#decouvertes").hidden = !notions.length && !jeux.length;
  const zone = $("#decouvertes-liste");
  zone.replaceChildren();
  if (notions.length) {
    const parMatiere = new Map();
    for (const n of notions) parMatiere.set(n.matiere ?? "autres", [...(parMatiere.get(n.matiere ?? "autres") ?? []), n]);
    zone.append(accordeon({
      id: "decouvertes-education", niveauTitre: 3, titre: t("navEducation"), detail: t("compteNotions", { n: notions.length }),
      remplir: (panneau) => panneau.append(...[...parMatiere].sort(([a], [b]) => ordreMatiere(a, b)).map(([matiere, liste]) => accordeon({
        id: `decouvertes-${matiere}`, niveauTitre: 4, titre: t(`matiere_${matiere}`), detail: t("compteNotions", { n: liste.length }),
        remplir: (sous) => { const ul = element("ul", { classe: "liste-experiences" }); ul.append(...liste.map(ligneExperience)); sous.append(ul); }
      })))
    }));
  }
  if (jeux.length) {
    zone.append(accordeon({
      id: "decouvertes-jeux", niveauTitre: 3, titre: t("navJeux"), detail: t("compteJeux", { n: jeux.length }),
      remplir: (panneau) => { const ul = element("ul", { classe: "liste-experiences" }); ul.append(...jeux.map(ligneExperience)); panneau.append(ul); }
    }));
  }
}

function chiffresSuiviJeu(k) {
  const dl = element("dl", { classe: "trophees-chiffres" });
  const ratio = (n, d) => d ? `${n} / ${d} (${Math.round(100 * n / d)} %)` : t("jeuNonMesure");
  for (const [cle, valeur] of [
    ["jeuTentatives", k.commencees], ["jeuCompletion", ratio(k.terminees, k.commencees)],
    ["jeuReussite", ratio(k.reussies, k.evaluables)], ["jeuAutonomie", ratio(k.autonomes, k.autonomieEvaluables)],
    ["jeuAvecAide", k.avecAide], ["jeuAbandons", k.abandons], ["jeuEnCours", k.enCours],
    ["jeuJoursActifs", `${k.joursActifs} / 7`], ["jeuRevisions", ratio(k.revisionsReussies, k.revisions)]
  ]) {
    const ligne = element("div");
    ligne.append(element("dt", { cle }), element("dd", { texte: String(valeur) }));
    dl.append(ligne);
  }
  return dl;
}

function blocSuiviJeu(id) {
  const section = element("details", { attributs: { "data-suivi-jeu": id } });
  section.append(element("summary", { cle: "jeuSuivi" }));
  const n = etat.evenements?.jeux?.[id];
  const version = n?.tentatives.at(-1)?.version;
  if (!version) { section.append(element("p", { cle: "jeuNonMesure" })); return section; }
  const jour = progression.jourLocal();
  const jeu = { ...n, jeu: id };
  section.append(element("p", { classe: "doux petit", texte: t("jeuFenetre", { version }) }),
    chiffresSuiviJeu(suiviJeux.indicateursJeu(jeu, jour, { version })));
  const groupes = new Map(n.tentatives.filter((t) => t.version === version).map((t) => [`${t.mode}:${t.activite}`, t]));
  for (const { mode, activite } of groupes.values()) {
    const detail = element("details");
    detail.append(element("summary", { texte: `${t(`jeuMode_${mode}`)} · ${activite}` }),
      chiffresSuiviJeu(suiviJeux.indicateursJeu(jeu, jour, { version, mode, activite })));
    section.append(detail);
  }
  section.append(element("p", { classe: "doux petit", cle: "jeuPasMaitrise" }));
  return section;
}

function blocBilanJeux(bilan) {
  const section = element("details", { attributs: { "data-bilan-jeux": "" } });
  section.append(element("summary", { cle: "jeuSuivi" }));
  const b = bilan?.jeux;
  if (!b || !Object.keys(b.jeux).length) { section.append(element("p", { cle: "jeuNonMesure" })); return section; }
  section.append(element("p", { classe: "doux petit", texte: t("jeuBilanDate", { jour: b.jour }) }));
  for (const [id, k] of Object.entries(b.jeux)) {
    const detail = element("details");
    detail.append(element("summary", { texte: notionParId(id)?.titre ?? id }),
      element("p", { classe: "doux petit", texte: t("jeuFenetre", { version: k.version }) }), chiffresSuiviJeu(k),
      element("p", { texte: t("jeuTempsCumule", { min: k.tempsMin }) }));
    detail.append(element("p", { texte: k.total > 0 ? t("jeuAcquis", { n: k.acquis, m: k.total }) : t("jeuNonMesure") }));
    section.append(detail);
  }
  section.append(element("p", { classe: "doux petit", cle: "jeuPasMaitrise" }));
  return section;
}

function ligneExperience(x) {
  const li = element("li", { classe: "experience", attributs: { "data-type": x.type } });
  li.append(element("strong", { texte: x.titre }));
  const stats = [
    x.ouvertures ? t("statOuvertures", { n: x.ouvertures }) : null,
    x.tempsActif >= 60_000 ? formaterDuree(x.tempsActif) : null
  ].filter(Boolean);
  if (stats.length) li.append(element("span", { classe: "doux petit", texte: stats.join(" · ") }));
  // Statistiques propres au module (victoires, record, grades…), seulement s'il en a transmis.
  if (x.type === "jeu") li.append(blocSuiviJeu(x.id));
  const module = etat.trophees[x.id];
  if (module) li.append(chiffresModule(module));
  const n = etat.registre.trouver(x.id);
  if (n) {
    const b = element("button", { classe: "secondaire petit-bouton", cle: "rouvrir", attributs: { type: "button", "data-experience": x.id } });
    b.setAttribute("aria-label", `${t("rouvrir")} : ${x.titre}`);
    b.addEventListener("click", () => ouvrirNotion(n));
    li.append(b);
  }
  return li;
}

function rendreSemaine() {
  const jours = progression.activite(etat.progres);
  const kpi = progression.indicateurs(etat.progres);
  $("#kpi-xp-total").textContent = String(kpi.xpTotal);
  $("#kpi-xp-30-jours").textContent = String(kpi.xp30Jours);
  $("#kpi-jours-actifs-30-jours").textContent = String(kpi.joursActifs30Jours);
  $("#kpi-meilleure-journee-30-jours").textContent = String(kpi.meilleureJournee30Jours);
  const somme = (cle) => jours.reduce((total, j) => total + j[cle], 0);
  const actifs = jours.filter((j) => j.q + j.n + j.xp + j.s > 0).length;
  const date = (j, options) => new Intl.DateTimeFormat(etat.langue, options).format(new Date(`${j}T12:00:00`));
  $("#semaine-periode").textContent = t("semainePeriode", { debut: date(jours[0].jour, { day: "numeric", month: "long" }), fin: date(jours[6].jour, { day: "numeric", month: "long" }) });
  const chiffres = $("#chiffres-semaine");
  chiffres.replaceChildren(...[
    ["semaineTemps", somme("s") >= 60_000 ? formaterDuree(somme("s")) : null],
    ["statQuestions", String(somme("q"))],
    ["semaineNotions", String(somme("n"))],
    ["semaineXp", t("xpGagne", { n: somme("xp") }), "xp-chiffre"],
    ["semaineJours", t("joursSurSept", { n: actifs })]
  ].filter(([, valeur]) => valeur !== null).map(([cle, valeur, classe]) => {
    const d = element("div", { classe });
    d.append(element("dt", { cle }), element("dd", { texte: valeur }));
    return d;
  }));
  const max = Math.max(...jours.map((j) => j.xp));
  const echelle = max <= 30 ? 30 : Math.ceil(max / 20) * 20;
  const graphique = $("#graphique-semaine");
  const graduations = element("div", { classe: "graduations" });
  for (const v of [0, echelle / 2, echelle]) {
    const g = element("div");
    g.append(element("span", { texte: String(v) }));
    graduations.append(g);
  }
  const barres = element("div", { classe: "barres" });
  jours.forEach((j, i) => {
    const aujourdhui = i === jours.length - 1;
    const col = element("div", { classe: "colonne-jour" });
    const zone = element("div", { classe: "zone-barre" });
    const b = element("div", { classe: `baton${aujourdhui ? " aujourdhui" : ""}${j.xp === 0 ? " vide" : ""}` });
    b.style.height = j.xp ? `${(j.xp / echelle) * 100}%` : "2px";
    if (j.xp && (aujourdhui || j.xp === max)) b.append(element("span", { classe: "valeur", texte: String(j.xp) }));
    zone.append(b);
    col.append(zone, element("span", { classe: `jour${aujourdhui ? " aujourdhui" : ""}`, texte: aujourdhui ? t("aujourdhuiCourt") : date(j.jour, { weekday: "short" }) }));
    barres.append(col);
  });
  graphique.replaceChildren(graduations, barres);
  graphique.setAttribute("aria-label", t("graphiqueResume", { liste: jours.map((j) => `${date(j.jour, { weekday: "long" })} ${j.xp}`).join(", ") }));
  $("#semaine-vide").hidden = max > 0;
}

/* ---------- Défi express (5 défis, XP une fois par jour ; générés par l'IA si autorisé, ADR 0018) ---------- */

const NB_DEFIS = 5;
const defi = { index: 0, bonnes: 0, resultats: [], questions: [], source: "banque", raison: null, etape: null, jeton: 0 };

/** Banque fixe (i18n) : sert sans IA et complète un lot généré incomplet. */
const questionBanque = (q) => ({
  banque: q, format: "qcm", enonce: { cle: `defiQ${q}` }, explication: { cle: `defiQ${q}E` },
  choix: [1, 2, 3].map((r) => ({ cle: `defiQ${q}R${r}` })), bonne: DEFI_BONNES[q - 1]
});
const questionIa = (d) => ({
  notion: d.notion, titre: d.titre, format: d.format, enonce: { texte: d.enonce }, explication: { texte: d.explication },
  choix: d.choix.map((c) => ({ texte: c })), bonne: d.bonne
});

function generationsDefiDuJour() {
  try {
    const brut = JSON.parse(lireCle(preferences(), CLE_DEFI_COMPTE) || "null");
    return brut?.jour === progression.jourLocal() && Number.isInteger(brut.n) ? brut.n : 0;
  } catch { return 0; }
}
function noterGenerationDefi() {
  ecrireCle(preferences(), CLE_DEFI_COMPTE, JSON.stringify({ jour: progression.jourLocal(), n: generationsDefiDuJour() + 1 }));
}
/** Réglage de l'écran Configuration : générations IA voulues par jour (0 = questions fixes), plafonné par le serveur. */
function defiIaParJour() {
  const max = etat.defiIa.generationsParJour;
  const brut = lireCle(preferences(), CLE_DEFI_IA);
  const n = brut === null ? max : Number(brut);
  return Number.isInteger(n) ? Math.max(0, Math.min(max, n)) : max;
}
function defiIaRestantes() {
  const locales = Math.max(0, defiIaParJour() - generationsDefiDuJour());
  return etat.defiIa.restantesServeur === null ? locales : Math.min(locales, etat.defiIa.restantesServeur);
}
const defiIaPossible = () => etat.llmDisponible && etat.llmActif && etat.defiIa.ia && defiIaRestantes() > 0;

function rafraichirReglageDefi() {
  const select = $("#defi-ia-par-jour");
  if (!select) return;
  const max = etat.defiIa.generationsParJour;
  const options = Array.from({ length: max + 1 }, (_, n) => {
    const o = document.createElement("option");
    o.value = String(n);
    o.textContent = n === 0 ? t("defiIaAucun") : t("defiIaParJour", { n });
    return o;
  });
  select.replaceChildren(...options);
  select.value = String(defiIaParJour());
  select.disabled = !etat.llmDisponible || !etat.defiIa.ia || max === 0;
  const cle = !etat.llmDisponible || !etat.defiIa.ia || max === 0 ? "defiIaIndisponible"
    : !etat.llmActif ? "defiIaConsentement" : defiIaParJour() === 0 ? "defiIaDesactive" : "defiIaRestantes";
  $("#defi-ia-etat").textContent = t(cle, { n: defiIaRestantes() });
}

/** Pourquoi le défi sert les questions fixes : affiché sous le titre pour que l'élève sache ce qui se passe. */
const RAISONS_BANQUE = {
  "ia-inactive": "defiIaConsentement",
  desactive: "defiBanqueDesactive",
  quota: "defiBanqueQuota",
  "ia-indisponible": "defiBanqueIndisponible",
  "sortie-invalide": "defiBanqueSortie",
  "perimetre-vide": "defiBanquePerimetre"
};
function raisonBanqueLocale() {
  if (!etat.llmDisponible || !etat.defiIa.ia || etat.defiIa.generationsParJour === 0) return "ia-indisponible";
  if (!etat.llmActif) return "ia-inactive";
  if (defiIaParJour() === 0) return "desactive";
  return defiIaRestantes() > 0 ? null : "quota";
}

/* ---------- Configurateur du défi : périmètre choisi avant la génération ---------- */

const FORMATS_DEFI = ["qcm", "vrai-faux", "situation", "intrus"];
const CLE_DEFI_PERIMETRE = "kermiclab:defi:perimetre";
const niveauDe = (n) => (NIVEAUX.includes(n.niveau) ? n.niveau : "autres");

/** Périmètre mémorisé sur l'appareil ; par défaut la dernière matière ouverte dans Éducation, tous niveaux et formats. */
function lirePerimetreDefi() {
  let brut = null;
  try { brut = JSON.parse(lireCle(preferences(), CLE_DEFI_PERIMETRE) || "null"); } catch { brut = null; }
  const texte = (v) => (typeof v === "string" ? v : "");
  const formats = Array.isArray(brut?.formats) ? FORMATS_DEFI.filter((f) => brut.formats.includes(f)) : [];
  return {
    niveau: texte(brut?.niveau), matiere: brut ? texte(brut.matiere) : (etat.matiere ?? ""), notion: texte(brut?.notion),
    formats: formats.length ? formats : [...FORMATS_DEFI]
  };
}

/** Notions du catalogue dans le périmètre (mêmes règles que le serveur : jeux exclus). */
function notionsDefi({ niveau = "", matiere = "", notion = "" } = {}) {
  return etat.notions.filter((n) => n.matiere !== "jeux"
    && (!niveau || niveauDe(n) === niveau) && (!matiere || n.matiere === matiere) && (!notion || n.id === notion));
}

function remplirSelect(select, cleTous, options, valeur) {
  const tous = element("option", { cle: cleTous, attributs: { value: "" } });
  select.replaceChildren(tous, ...options.map(([v, texte]) => element("option", { texte, attributs: { value: v } })));
  select.value = options.some(([v]) => v === valeur) ? valeur : "";
}

function afficherConfigurateurDefi() {
  defi.etape = "config";
  const p = lirePerimetreDefi();
  const form = element("form", { classe: "defi-config", attributs: { id: "defi-config", novalidate: "" } });
  const champ = (id, cle) => {
    const bloc = element("div", { classe: "defi-config-champ" });
    const select = element("select", { attributs: { id, name: id } });
    bloc.append(element("label", { classe: "etiquette-champ", cle, attributs: { for: id } }), select);
    form.append(bloc);
    return select;
  };
  form.append(element("p", { classe: "doux", cle: "defiConfigIntro" }));
  const niveau = champ("defi-niveau", "defiConfigNiveau");
  const matiere = champ("defi-matiere", "defiConfigMatiere");
  const notion = champ("defi-notion", "defiConfigNotion");
  const formats = element("fieldset", { classe: "defi-config-formats", attributs: { "aria-describedby": "defi-config-erreur" } });
  formats.append(element("legend", { classe: "etiquette-champ", cle: "defiConfigFormats" }));
  for (const f of FORMATS_DEFI) {
    const label = element("label");
    const caseFormat = element("input", { attributs: { type: "checkbox", name: "defi-format", value: f } });
    caseFormat.checked = p.formats.includes(f);
    label.append(caseFormat, element("span", { cle: `defiFormat_${f}` }));
    formats.append(label);
  }
  const resume = element("p", { classe: "doux petit", attributs: { id: "defi-config-resume", role: "status" } });
  const erreur = element("p", { classe: "erreur-champ", attributs: { id: "defi-config-erreur", "aria-live": "assertive" } });
  const lancer = element("button", { classe: "bouton", attributs: { type: "submit", id: "defi-lancer" } });
  lancer.append(element("span", { cle: "defiLancer" }));
  const actions = element("div", { classe: "defi-suite" });
  actions.append(lancer);
  form.append(formats, resume, erreur, actions);

  const lire = () => ({
    niveau: niveau.value, matiere: matiere.value, notion: notion.value,
    formats: [...form.querySelectorAll("input[name=defi-format]:checked")].map((c) => c.value)
  });
  // Listes en cascade : matières du niveau choisi, notions du niveau et de la matière choisis.
  const actualiser = (choix) => {
    const niveaux = NIVEAUX.filter((v) => notionsDefi({ niveau: v }).length);
    remplirSelect(niveau, "defiConfigTousNiveaux", niveaux.map((v) => [v, t(`niveau_${v}`)]), choix.niveau);
    const matieres = [...new Set(notionsDefi({ niveau: niveau.value }).map((n) => n.matiere))].sort(ordreMatiere);
    remplirSelect(matiere, "defiConfigToutesMatieres", matieres.map((v) => [v, t(`matiere_${v}`)]), choix.matiere);
    const notions = notionsDefi({ niveau: niveau.value, matiere: matiere.value });
    remplirSelect(notion, "defiConfigToutesNotions", notions.map((n) => [n.id, n.titre]), choix.notion);
    const n = notionsDefi(lire()).length;
    resume.textContent = t("defiConfigResume", { n, r: defiIaRestantes() });
    erreur.textContent = "";
    lancer.disabled = n === 0;
  };
  actualiser(p);
  form.addEventListener("change", () => actualiser(lire()));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const choix = lire();
    if (!choix.formats.length) { erreur.textContent = t("defiConfigFormatsRequis"); return; }
    if (!notionsDefi(choix).length) return;
    ecrireCle(preferences(), CLE_DEFI_PERIMETRE, JSON.stringify(choix));
    void lancerDefiIa(choix);
  });
  $("#defi-corps").replaceChildren(form);
  rafraichirDefiTextes();
  rafraichirReglageDefi();
}

/** Ouverture du défi : configurateur si l'IA peut préparer des défis inédits, sinon questions fixes avec la raison. */
function ouvrirDefi() {
  // Micro-quiz demandé depuis Mon cap (lot E3) : même écran, autres questions.
  if (defi.demandeMicroQuiz) { defi.demandeMicroQuiz = false; void lancerMicroQuiz(); return; }
  ++defi.jeton;
  defi.index = 0; defi.bonnes = 0; defi.resultats = [];
  defi.source = "banque";
  defi.raison = raisonBanqueLocale();
  if (defiIaPossible() && notionsDefi().length) { afficherConfigurateurDefi(); return; }
  void afficherQuestionsDefi([]);
}

/* ---------- Révisions des notions dans le défi express (issue #187) ---------- */

const MAX_REVISIONS_DEFI = 3;
const contenusDefi = new Map();

/** Exercice QCM d'une notion d'après son identifiant d'événement : app-N (onglet application), defi-N (mise en situation). */
function exerciceDuContenu(contenu, exercice) {
  const [, genre, rang] = exercice.match(/^(app|defi)-(\d+)$/) ?? [];
  if (!genre) return null;
  const liste = genre === "app" ? contenu?.application?.exercices : contenu?.situation?.etapes;
  const ex = liste?.[Number(rang) - 1];
  const valide = ex?.type === "qcm" && Array.isArray(ex.choix) && ex.choix.length >= 2 && ex.choix.length <= 5
    && ex.choix.every((c) => typeof c === "string") && Number.isInteger(ex.bonne) && ex.bonne >= 0 && ex.bonne < ex.choix.length;
  return valide ? ex : null;
}

/**
 * Révisions dues des notions (cartes de Leitner du module partagé), transformées en questions du défi. Seuls les QCM
 * sont repris (le défi n'a pas de saisie de nombre) ; contenus lus dans dist/contenus/, même origine, mis en cache.
 */
async function questionsRevisionDefi() {
  const dues = evenements.revisionsDues(etat.evenements, progression.jourLocal(), ProgressionJeux.cartesDues);
  const questions = [];
  for (const { notion, exercice } of dues) {
    if (questions.length >= MAX_REVISIONS_DEFI) break;
    if (!contenusDefi.has(notion)) {
      try { contenusDefi.set(notion, await chargerJson(`contenus/${encodeURIComponent(notion)}.json`)); } catch { contenusDefi.set(notion, null); }
    }
    const ex = exerciceDuContenu(contenusDefi.get(notion), exercice);
    if (!ex) continue;
    questions.push({
      format: "qcm", revision: { notion, exercice }, notion, titre: notionParId(notion)?.titre ?? notion,
      enonce: { texte: ex.question }, explication: { texte: ex.explication ?? "" }, choix: ex.choix.map((c) => ({ texte: c })), bonne: ex.bonne
    });
  }
  return questions;
}

async function afficherQuestionsDefi(generes) {
  const jeton = defi.jeton;
  const revisions = await questionsRevisionDefi();
  if (jeton !== defi.jeton) return;
  defi.etape = "questions";
  const banque = [1, 2, 3, 4, 5].map(questionBanque);
  defi.questions = [...revisions, ...generes, ...banque].slice(0, NB_DEFIS);
  rendreQuestionDefi();
  rafraichirDefiTextes();
  rafraichirReglageDefi();
}

async function lancerDefiIa(perimetre) {
  const jeton = ++defi.jeton;
  let generes = [];
  defi.etape = "chargement";
  $("#defi-corps").replaceChildren(element("p", { classe: "defi-chargement doux", cle: "defiChargement", attributs: { role: "status" } }));
  rafraichirDefiTextes();
  try {
    const r = await fetch(`${etat.config.apiUrl}/api/defi`, {
      method: "POST", credentials: "include", headers: { "content-type": "application/json", ...enteteFamille() },
      body: JSON.stringify({
        langue: etat.langue, niveau: perimetre.niveau || null, matiere: perimetre.matiere || null,
        notion: perimetre.notion || null, formats: perimetre.formats, utiliserLlm: true
      })
    });
    const d = await r.json();
    if (jeton !== defi.jeton) return;
    if (Number.isInteger(d.quota?.restantes)) etat.defiIa.restantesServeur = d.quota.restantes;
    defi.raison = RAISONS_BANQUE[d.raison] ? d.raison : "ia-indisponible";
    if (d.source === "ia" && Array.isArray(d.defis)) {
      generes = d.defis.slice(0, NB_DEFIS).map(questionIa);
      defi.source = "ia";
      noterGenerationDefi();
    }
  } catch {
    defi.raison = "ia-indisponible";
    console.error("défi IA indisponible");
  }
  if (jeton !== defi.jeton) return;
  void afficherQuestionsDefi(generes);
}

function rafraichirDefiTextes() {
  const fait = etat.progres.defiJour === progression.jourLocal();
  $("#defi-sur-titre").textContent = fait ? t("defiFaitAujourdhui") : t("defiSurTitre", { n: NB_DEFIS * progression.XP_DEFI_BONNE });
  const compteur = $("#defi .defi-haut .math");
  if (compteur) compteur.textContent = t("defiProgression", { n: defi.index + 1, m: defi.questions.length });
  const source = $("#defi-source");
  if (source) {
    const cle = defi.etape === "config" || defi.etape === "chargement" ? "defiConfigSource"
      : defi.source === "ia" ? "defiSourceIa" : RAISONS_BANQUE[defi.raison] ?? "defiSourceBanque";
    source.textContent = t(cle);
  }
}

function pointsDefi() {
  const zone = element("div", { classe: "defi-points", attributs: { "aria-hidden": "true" } });
  defi.questions.forEach((_, i) => {
    const r = defi.resultats[i];
    zone.append(element("i", { classe: r === true ? "juste" : r === false ? "faux" : i === defi.index ? "courant" : "" }));
  });
  return zone;
}

function rendreQuestionDefi() {
  const corps = $("#defi-corps");
  const item = defi.questions[defi.index];
  const haut = element("div", { classe: "defi-haut" });
  haut.append(pointsDefi(), element("span", { classe: "doux petit math", texte: t("defiProgression", { n: defi.index + 1, m: defi.questions.length }) }));
  const etiquette = element("p", { classe: "defi-etiquette doux petit" });
  if (item.revision) etiquette.append(element("span", { classe: "defi-revision", cle: "defiRevision", attributs: { "data-revision": item.revision.notion } }), document.createTextNode(" · "));
  etiquette.append(element("span", { cle: `defiFormat_${item.format}` }));
  if (item.titre) etiquette.append(element("span", { texte: ` · ${item.titre}` }));
  const question = element("p", { classe: "defi-question", ...item.enonce, attributs: { id: "defi-question" } });
  const reponses = element("div", { classe: "reponses", attributs: { role: "group", "aria-labelledby": "defi-question" } });
  item.choix.forEach((c, i) => {
    const b = element("button", { classe: "reponse", attributs: { type: "button" } });
    b.append(element("span", { classe: "lettre", texte: "ABCDE"[i], attributs: { "aria-hidden": "true" } }), element("span", c));
    b.addEventListener("click", () => repondreDefi(i));
    reponses.append(b);
  });
  corps.replaceChildren(haut, etiquette, question, reponses, element("div", { attributs: { id: "defi-retour", "aria-live": "assertive" } }));
}

function repondreDefi(choix) {
  const item = defi.questions[defi.index];
  const juste = choix === item.bonne;
  defi.resultats[defi.index] = juste;
  if (juste) defi.bonnes += 1;
  if (item.revision) {
    // Révision d'un exercice de notion : sa carte de Leitner est replanifiée (juste → boîte suivante, faux → boîte 1).
    etat.evenements = evenements.reviser(etat.evenements, { ...item.revision, correct: juste, jour: progression.jourLocal(), planifier: ProgressionJeux.planifierCarte });
    evenements.sauver(stockage(), etat.evenements);
  }
  document.querySelectorAll("#defi .reponse").forEach((b, i) => {
    b.disabled = true;
    b.classList.add(i === item.bonne ? "juste" : i === choix ? "faux" : "estompee");
  });
  $("#defi .defi-points").replaceWith(pointsDefi());
  const retour = element("div", { classe: `retour-defi ${juste ? "juste" : "faux"}` });
  retour.append(element("strong", { cle: juste ? "defiJuste" : "defiFaux" }), element("span", item.explication));
  const fin = defi.index === defi.questions.length - 1;
  const suite = element("div", { classe: "defi-suite" });
  if (item.notion) {
    const revoir = element("button", { classe: "bouton secondaire-bouton", cle: "defiRevoirNotion", attributs: { type: "button" } });
    revoir.addEventListener("click", () => ouvrirNotion(notionParId(item.notion) ?? { id: item.notion, titre: item.titre }));
    const signaler = element("button", { classe: "bouton secondaire-bouton", cle: "defiSignaler", attributs: { type: "button" } });
    signaler.addEventListener("click", ouvrirSignalement);
    suite.append(signaler, revoir);
  }
  const b = bouton(fin ? "defiResultat" : "defiSuivante", "i-fleche");
  b.addEventListener("click", () => { if (fin) terminerDefi(); else { defi.index += 1; rendreQuestionDefi(); $("#defi .reponse")?.focus(); } });
  suite.append(b);
  $("#defi-retour").replaceChildren(retour, suite);
  b.focus();
}

function terminerDefi() {
  if (defi.source === "micro-quiz") { terminerMicroQuiz(); return; }
  const resultat = progression.enregistrerDefi(etat.progres, defi.bonnes);
  appliquerResultat(resultat);
  const bloc = element("div", { classe: "resultat-defi" });
  const total = defi.questions.length;
  const general = defi.source === "ia" ? "General" : "";
  const message = `${defi.bonnes === total ? "defiParfait" : defi.bonnes >= 3 ? "defiBien" : "defiEncore"}${general}`;
  bloc.append(pointsDefi(), element("div", { classe: "score", texte: `${defi.bonnes}/${total}` }), element("p", { cle: message }),
    element("span", { classe: "pastille ok", ...(resultat.xpGagne ? { texte: t("xpGagne", { n: resultat.xpGagne }) } : { cle: "defiDejaFait" }) }));
  const actions = element("div", { classe: "defi-suite" });
  const recommencer = element("button", { classe: "bouton secondaire-bouton", cle: "defiRecommencer", attributs: { type: "button" } });
  recommencer.addEventListener("click", () => ouvrirDefi());
  const terminer = element("button", { classe: "bouton", cle: "defiTerminer", attributs: { type: "button" } });
  terminer.addEventListener("click", () => naviguer("education"));
  actions.append(recommencer, terminer);
  bloc.append(actions);
  $("#defi-corps").replaceChildren(bloc);
  terminer.focus();
}

/* ---------- Accessibilité et boussole (ADR 0050, branche A) ---------- */

const lectureFacilitee = () => lireCle(preferences(), CLE_LECTURE) === "true";
const lecteurVocalActif = () => lireCle(preferences(), CLE_VOCAL) === "true" && "speechSynthesis" in globalThis;

/** Lecture facilitée : espacements, interligne, police sans italique (style piloté par un attribut de <html>). */
function appliquerLecture() {
  document.documentElement.toggleAttribute("data-lecture-facilitee", lectureFacilitee());
}

function regler(cle, valeur) {
  ecrireCle(preferences(), cle, String(valeur));
  for (const [id, c] of [["lecture-facilitee", CLE_LECTURE], ["lecteur-vocal", CLE_VOCAL], ["boussole-lecture", CLE_LECTURE], ["boussole-vocal", CLE_VOCAL]]) {
    const caseACocher = $(`#${id}`);
    if (caseACocher && c === cle) caseACocher.checked = valeur;
  }
  appliquerLecture();
}

/**
 * Lecteur vocal : un bouton « Écouter » sur les messages de Lia et des agents, si le réglage est actif. La synthèse est
 * celle du navigateur (Web Speech API) : le texte ne quitte pas l'appareil.
 */
function boutonEcouter(texte) {
  if (!lecteurVocalActif() || !texte) return null;
  const b = element("button", { classe: "lien-bouton ecouter", cle: "ecouter", attributs: { type: "button", "aria-pressed": "false" } });
  b.addEventListener("click", () => {
    const synthese = globalThis.speechSynthesis;
    if (b.getAttribute("aria-pressed") === "true") { synthese.cancel(); b.setAttribute("aria-pressed", "false"); b.textContent = t("ecouter"); return; }
    synthese.cancel();
    const phrase = new SpeechSynthesisUtterance(texte);
    phrase.lang = etat.langue === "en" ? "en-GB" : "fr-FR";
    phrase.rate = 0.95;
    phrase.addEventListener("end", () => { b.setAttribute("aria-pressed", "false"); b.textContent = t("ecouter"); });
    b.setAttribute("aria-pressed", "true");
    b.textContent = t("ecouterArreter");
    synthese.speak(phrase);
  });
  return b;
}

/** Boussole d'accueil : proposée tant qu'elle n'a pas été remplie ou remise à plus tard. */
function rendreBoussole() {
  const carte = $("#boussole");
  if (!carte) return;
  const etatBoussole = lireCle(preferences(), CLE_BOUSSOLE);
  carte.hidden = Boolean(etatBoussole);
  if (carte.hidden) return;
  const classes = niveauxDuCatalogue();
  $("#boussole-classe").replaceChildren(element("option", { cle: "boussoleClasseAucune", attributs: { value: "" } }),
    ...classes.map((c) => element("option", { texte: t(`niveau_${c}`), attributs: { value: c, ...(etat.classe === c ? { selected: "" } : {}) } })));
  $("#boussole-objectif").replaceChildren(...OBJECTIFS_BOUSSOLE.map((o) => element("option", { cle: `boussoleObjectif_${o}`, attributs: { value: o } })));
  $("#boussole-lecture").checked = lectureFacilitee();
  $("#boussole-vocal").checked = lireCle(preferences(), CLE_VOCAL) === "true";
}

/** Objectif choisi dans la boussole (ou null). */
function objectifBoussole() {
  try { const b = JSON.parse(lireCle(preferences(), CLE_BOUSSOLE) ?? "null"); return OBJECTIFS_BOUSSOLE.includes(b?.objectif) ? b.objectif : null; } catch { return null; }
}

function brancherAccessibilite() {
  appliquerLecture();
  $("#lecture-facilitee").checked = lectureFacilitee();
  $("#lecteur-vocal").checked = lireCle(preferences(), CLE_VOCAL) === "true";
  $("#lecteur-vocal").disabled = !("speechSynthesis" in globalThis);
  $("#lecture-facilitee").addEventListener("change", (e) => regler(CLE_LECTURE, e.currentTarget.checked));
  $("#lecteur-vocal").addEventListener("change", (e) => regler(CLE_VOCAL, e.currentTarget.checked));
  $("#formulaire-boussole").addEventListener("submit", (e) => {
    e.preventDefault();
    const classe = $("#boussole-classe").value;
    if (classe) { etat.classe = classe; ecrireCle(preferences(), CLE_CLASSE, classe); }
    regler(CLE_LECTURE, $("#boussole-lecture").checked);
    regler(CLE_VOCAL, $("#boussole-vocal").checked);
    ecrireCle(preferences(), CLE_BOUSSOLE, JSON.stringify({ objectif: $("#boussole-objectif").value, jour: progression.jourLocal() }));
    rendreBoussole();
    rendreMonCap();
    annoncerBoussole();
  });
  $("#boussole-plus-tard").addEventListener("click", () => { ecrireCle(preferences(), CLE_BOUSSOLE, JSON.stringify({ objectif: null, jour: progression.jourLocal() })); rendreBoussole(); });
}

function annoncerBoussole() {
  const objectif = objectifBoussole();
  if (objectif) notifier(t(`boussoleMerci_${objectif}`), "🧭");
}

/* ---------- Micro-quiz de rétention (ADR 0050, lot E3) ---------- */

/** Jalons déjà faits (J+1, J+7, J+30 après une validation), gardés comme la progression. */
const faitsMicroQuiz = () => { try { return retention.normaliserFaits(JSON.parse(lireCle(stockage(), retention.CLE_STOCKAGE) ?? "{}")); } catch { return {}; } };

/** Sélection du jour : révisions dues, jalons non faits, prérequis à consolider (recommandation « lacune »). */
function selectionMicroQuiz() {
  const jour = progression.jourLocal();
  const reco = recommandationCourante();
  return retention.selectionMicroQuiz({
    notions: etat.evenements?.notions ?? {}, jour, faits: faitsMicroQuiz(),
    revisions: evenements.revisionsDues(etat.evenements, jour, ProgressionJeux.cartesDues),
    lacunes: reco?.raison?.cle === "recoLacune" ? [reco.notion.id] : []
  });
}

/** Premier QCM publié d'une notion (onglet S'entraîner puis Défi), ou l'exercice demandé. */
async function qcmDeNotion(notion, exercice) {
  if (!contenusDefi.has(notion)) {
    try { contenusDefi.set(notion, await chargerJson(`contenus/${encodeURIComponent(notion)}.json`)); } catch { contenusDefi.set(notion, null); }
  }
  const contenu = contenusDefi.get(notion);
  if (exercice) return exerciceDuContenu(contenu, exercice);
  for (const ref of ["app-1", "app-2", "app-3", "defi-1", "defi-2"]) { const ex = exerciceDuContenu(contenu, ref); if (ex) return ex; }
  return null;
}

async function lancerMicroQuiz() {
  const jeton = ++defi.jeton;
  defi.index = 0; defi.bonnes = 0; defi.resultats = []; defi.source = "micro-quiz"; defi.raison = null;
  const selection = selectionMicroQuiz();
  const questions = [];
  for (const item of selection) {
    const ex = await qcmDeNotion(item.notion, item.exercice);
    if (!ex) continue;
    questions.push({
      format: "qcm", notion: item.notion, titre: notionParId(item.notion)?.titre ?? item.notion, raisonMicroQuiz: item.raison,
      ...(item.raison === "revision" ? { revision: { notion: item.notion, exercice: item.exercice } } : {}),
      enonce: { texte: ex.question }, explication: { texte: ex.explication ?? "" }, choix: ex.choix.map((c) => ({ texte: c })), bonne: ex.bonne
    });
  }
  if (jeton !== defi.jeton) return;
  defi.selectionMicroQuiz = selection;
  if (!questions.length) {
    $("#defi-corps").replaceChildren(element("p", { classe: "doux", cle: "microQuizVide" }));
    return;
  }
  defi.questions = questions;
  defi.etape = "questions";
  rendreQuestionDefi();
  rafraichirDefiTextes();
}

function terminerMicroQuiz() {
  ecrireCle(stockage(), retention.CLE_STOCKAGE, JSON.stringify(retention.marquerFaits(faitsMicroQuiz(), defi.selectionMicroQuiz ?? [], etat.evenements?.notions ?? {})));
  const bloc = element("div", { classe: "resultat-defi" });
  bloc.append(pointsDefi(), element("div", { classe: "score", texte: `${defi.bonnes}/${defi.questions.length}` }), element("p", { cle: "microQuizFin" }));
  const terminer = element("button", { classe: "bouton", cle: "defiTerminer", attributs: { type: "button" } });
  terminer.addEventListener("click", () => naviguer("accueil"));
  bloc.append(terminer);
  $("#defi-corps").replaceChildren(bloc);
  rendreMonCap();
  terminer.focus();
}

/** Lance le micro-quiz depuis Mon cap (écran du défi, sans consommer le défi du jour). */
function ouvrirMicroQuiz() {
  defi.demandeMicroQuiz = true;
  if (etat.ecran === "defi") ouvrirDefi(); else naviguer("defi");
}

/* ---------- Radar et passeport (lot E3) ---------- */

function rendreRadar() {
  const zone = $("#radar-matieres");
  if (!zone) return;
  const jour = progression.jourLocal();
  const radar = retention.radarMatieres(etat.notions, (id) => evenements.maitriseNotion(etat.evenements?.notions?.[id], jour).etat);
  $("#bloc-radar").hidden = !radar.length;
  if (!radar.length) return;
  const ns = "http://www.w3.org/2000/svg";
  const forme = (balise, attributs) => { const n = document.createElementNS(ns, balise); for (const [k, v] of Object.entries(attributs)) n.setAttribute(k, v); return n; };
  const resume = radar.map((m) => t("radarLigne", { matiere: t(`matiere_${m.matiere}`), maitrisees: m.maitrisees + m.aRevoir, total: m.total, enCours: m.enCours })).join(" ; ");
  const contenu = [];
  if (radar.length >= 3) {
    const pts = retention.pointsRadar(radar);
    const svg = forme("svg", { viewBox: "0 0 240 240", width: "240", height: "240", role: "img", "aria-label": resume, class: "radar-svg" });
    for (const f of [0.25, 0.5, 0.75, 1]) svg.append(forme("circle", { cx: "120", cy: "120", r: String(90 * f), class: "radar-grille" }));
    for (const p of pts) svg.append(forme("line", { x1: "120", y1: "120", x2: p.xAxe, y2: p.yAxe, class: "radar-axe" }));
    svg.append(forme("polygon", { points: pts.map((p) => `${p.x},${p.y}`).join(" "), class: "radar-zone" }));
    contenu.push(svg);
  }
  const liste = element("ul", { classe: "radar-liste" });
  for (const m of radar) {
    const li = element("li");
    const barre = element("span", { classe: "radar-barre", attributs: { "aria-hidden": "true" } });
    barre.style.setProperty("--part", `${Math.round(m.part * 100)}%`);
    li.append(element("span", { texte: t(`matiere_${m.matiere}`) }), barre,
      element("span", { classe: "doux petit", texte: t("radarLigneCourte", { maitrisees: m.maitrisees + m.aRevoir, total: m.total, enCours: m.enCours }) }));
    liste.append(li);
  }
  contenu.push(liste);
  zone.replaceChildren(...contenu);
}

function ouvrirPasseport() {
  const p = retention.passeport({
    badges: progression.avancementBadges(etat.progres).map((b) => ({ id: b.id, nom: `${b.icone} ${t(`badge_${b.id}`)}`, obtenu: b.obtenu })),
    notions: etat.evenements?.notions ?? {}, titre: (id) => notionParId(id)?.titre ?? id
  });
  const corps = $("#passeport-corps");
  const pseudo = etat.pseudo ? element("p", { classe: "passeport-nom", texte: etat.pseudo }) : null;
  const badges = element("ul", { classe: "passeport-badges" });
  for (const b of p.badges) badges.append(element("li", { texte: b.nom }));
  const notions = element("ul", { classe: "passeport-notions" });
  for (const n of p.notions) notions.append(element("li", { texte: t("passeportNotion", { titre: n.titre, n: n.validations, date: dateCourte(n.date) }) }));
  // Export bilan (ADR 0050, branche F) : niveau, série et maîtrise par matière, imprimés avec le passeport.
  const jour = progression.jourLocal();
  const radar = retention.radarMatieres(etat.notions, (id) => evenements.maitriseNotion(etat.evenements?.notions?.[id], jour).etat);
  const bilan = element("ul", { classe: "passeport-bilan" });
  bilan.append(element("li", { texte: t("bilanNiveau", { niveau: progression.niveau(etat.progres).niveau, xp: etat.progres.xp ?? 0, serie: progression.serieCourante(etat.progres, jour) }) }),
    ...radar.map((m) => element("li", { texte: t("radarLigne", { matiere: t(`matiere_${m.matiere}`), maitrisees: m.maitrisees + m.aRevoir, total: m.total, enCours: m.enCours }) })));
  corps.replaceChildren(...[pseudo,
    element("h3", { cle: "bilanTitre" }), bilan,
    element("h3", { cle: "passeportBadges" }), p.badges.length ? badges : element("p", { classe: "doux", cle: "passeportAucunBadge" }),
    element("h3", { cle: "passeportNotions" }), p.notions.length ? notions : element("p", { classe: "doux", cle: "passeportAucuneNotion" }),
    element("p", { classe: "doux petit", texte: t("passeportNote", { date: dateCourte(progression.jourLocal()) }) })].filter(Boolean));
  $("#passeport").showModal();
}

/**
 * Carnet d'orientation (ADR 0050, branche D, rendu modifiable au §9) : objectif, goûts, matières préférées, métiers
 * suivis et découverts, notes personnelles. Tout reste sur l'appareil ; seuls les choix guidés (codes) peuvent être
 * partagés avec les agents, jamais les notes. Imprimable ; jamais une décision ni un pronostic.
 */
const carnetUi = { edition: false, brouillon: null, metiersSuivis: null };

const nomMetier = (id) => espaceMetiers.carte?.metiers.get(id)?.nom ?? String(id).replace(/-/g, " ");
const metiersSuivis = () => suivi.actives(etat.suivi ?? suivi.etatInitial()).filter((a) => a.type === "metier").map((a) => a.id);

/** Carte des métiers (fichier statique du build), chargée une fois, sans rendre l'Espace Métiers. */
async function chargerCarteMetiers() {
  if (espaceMetiers.carte) return espaceMetiers.carte;
  espaceMetiers.chargement ??= (async () => {
    const [donnees, graphe] = await Promise.all([fetch("metiers.json"), fetch("referentiel-graphe.json")].map(async (r) => {
      const reponse = await r;
      if (!reponse.ok) throw new Error(String(reponse.status));
      return reponse.json();
    }));
    espaceMetiers.carte = metiers.preparerCarte(donnees);
    espaceMetiers.graphe = grapheRef.decompacter(graphe);
    espaceMetiers.couleurs3d = couleursGraphe(grapheRef.indicateurs(espaceMetiers.graphe).disciplines.map((d) => d.discipline));
  })();
  try { await espaceMetiers.chargement; } catch { espaceMetiers.chargement = null; }
  return espaceMetiers.carte;
}

/** Enregistre le carnet (et l'objectif dans la boussole, une seule valeur pour les deux). */
function sauverCarnet(c) {
  etat.carnet = carnetModule.normaliser(c);
  carnetModule.sauver(stockage(), etat.carnet);
  if (etat.carnet.objectif) ecrireCle(preferences(), CLE_BOUSSOLE, JSON.stringify({ objectif: etat.carnet.objectif, jour: progression.jourLocal() }));
  rendreMonCap();
}

/** Suivre ou ne plus suivre un métier (actions de web/suivi.js, source unique des métiers suivis). */
function suivreMetier(id, suivre) {
  const action = { type: "metier", id };
  sauverSuivi(suivre ? suivi.accepter(etat.suivi, action, { agent: "orientation", jour: progression.jourLocal() }) : suivi.retirer(etat.suivi, action));
}

async function ouvrirCarnet({ edition = false } = {}) {
  await chargerCarteMetiers();
  etat.carnet ??= carnetModule.charger(stockage());
  carnetUi.edition = edition;
  carnetUi.brouillon = carnetModule.normaliser({ ...etat.carnet, objectif: etat.carnet.objectif ?? objectifBoussole() });
  carnetUi.metiersSuivis = metiersSuivis();
  rendreCarnet();
  if (!$("#carnet-orientation").open) $("#carnet-orientation").showModal();
}

function rendreCarnet() {
  const c = carnetUi.brouillon;
  const decouverts = etatLia().metiers ?? [];
  const suivis = carnetUi.metiersSuivis;
  $("#carnet-actions-lecture").hidden = carnetUi.edition;
  $("#carnet-actions-edition").hidden = !carnetUi.edition;
  $("#carnet-orientation").classList.toggle("en-edition", carnetUi.edition);
  const liste = (ids, action) => {
    const ul = element("ul", { classe: "carnet-liste" });
    for (const id of ids) {
      const li = element("li", { attributs: { "data-carnet-metier": id } });
      li.append(element("span", { texte: nomMetier(id) }));
      if (action) li.append(action(id));
      ul.append(li);
    }
    return ul;
  };
  const puces = (champ, codes, libelle) => {
    const zone = element("div", { classe: "puces carnet-puces", attributs: { role: "group" } });
    for (const code of codes) {
      const choisi = c[champ].includes(code);
      if (!carnetUi.edition && !choisi) continue;
      const b = element(carnetUi.edition ? "button" : "span", { classe: `puce${choisi ? " choisie" : ""}`, texte: libelle(code),
        attributs: carnetUi.edition ? { type: "button", "aria-pressed": String(choisi), [`data-carnet-${champ}`]: code } : {} });
      if (carnetUi.edition) b.addEventListener("click", () => { carnetUi.brouillon = carnetModule.basculer(carnetUi.brouillon, champ, code); rendreCarnet(); });
      zone.append(b);
    }
    return zone.childElementCount ? zone : element("p", { classe: "doux", cle: "carnetRienChoisi" });
  };
  const blocs = [etat.pseudo ? element("p", { classe: "passeport-nom", texte: etat.pseudo }) : null];
  // Objectif
  blocs.push(element("h3", { cle: "carnetObjectif" }));
  if (carnetUi.edition) {
    const choix = element("select", { attributs: { id: "carnet-objectif", "aria-label": t("carnetObjectif") } });
    choix.append(option("", t("carnetObjectifAucun")), ...carnetModule.OBJECTIFS.map((o) => option(o, t(`boussoleObjectif_${o}`))));
    choix.value = c.objectif ?? "";
    choix.addEventListener("change", () => { carnetUi.brouillon = carnetModule.normaliser({ ...carnetUi.brouillon, objectif: choix.value || null }); });
    blocs.push(choix);
  } else blocs.push(c.objectif ? element("p", { texte: t(`monCapObjectif_${c.objectif}`) }) : element("p", { classe: "doux", cle: "carnetRienChoisi" }));
  // Goûts et matières
  blocs.push(element("h3", { cle: "carnetGouts" }), puces("gouts", Object.keys(carnetModule.GOUTS), (g) => t(`gout_${g}`)));
  blocs.push(element("h3", { cle: "carnetMatieres" }), puces("matieres", carnetModule.MATIERES_CARNET, (m) => t(`matiere_${m}`)));
  // Métiers suivis
  blocs.push(element("h3", { cle: "carnetSuivis" }));
  if (suivis.length) blocs.push(liste(suivis, carnetUi.edition ? (id) => {
    const b = element("button", { classe: "secondaire petit-bouton", cle: "carnetRetirer", attributs: { type: "button", "data-carnet-retirer": id } });
    b.addEventListener("click", () => { carnetUi.metiersSuivis = carnetUi.metiersSuivis.filter((x) => x !== id); rendreCarnet(); });
    return b;
  } : null));
  else blocs.push(element("p", { classe: "doux", cle: "carnetAucunSuivi" }));
  if (carnetUi.edition) {
    const champ = element("input", { attributs: { type: "search", id: "carnet-recherche-metier", list: "carnet-metiers-liste", maxlength: "80", "aria-label": t("carnetAjouterMetier"), placeholder: t("carnetAjouterMetier") } });
    const options = element("datalist", { attributs: { id: "carnet-metiers-liste" } });
    for (const m of espaceMetiers.carte?.metiers.values() ?? []) options.append(element("option", { attributs: { value: m.nom } }));
    const ajouter = element("button", { classe: "secondaire petit-bouton", cle: "carnetAjouter", attributs: { type: "button", id: "carnet-ajouter-metier" } });
    ajouter.addEventListener("click", () => {
      const cherche = champ.value.trim().toLowerCase();
      const m = [...(espaceMetiers.carte?.metiers.values() ?? [])].find((x) => x.nom.toLowerCase() === cherche);
      if (!m) { champ.setCustomValidity(t("carnetMetierInconnu")); champ.reportValidity(); return; }
      champ.setCustomValidity("");
      if (!carnetUi.metiersSuivis.includes(m.id)) carnetUi.metiersSuivis = [...carnetUi.metiersSuivis, m.id];
      rendreCarnet();
      $("#carnet-recherche-metier")?.focus();
    });
    const ligne = element("div", { classe: "actions-ligne carnet-ajout" });
    ligne.append(champ, options, ajouter);
    blocs.push(ligne);
  }
  // Métiers découverts
  blocs.push(element("h3", { cle: "carnetDecouverts" }));
  const aDecouvrir = decouverts.slice(-20).filter((id) => !suivis.includes(id));
  if (aDecouvrir.length) blocs.push(liste(aDecouvrir, carnetUi.edition ? (id) => {
    const b = element("button", { classe: "secondaire petit-bouton", cle: "carnetSuivre", attributs: { type: "button", "data-carnet-suivre": id } });
    b.addEventListener("click", () => { carnetUi.metiersSuivis = [...carnetUi.metiersSuivis, id]; rendreCarnet(); });
    return b;
  } : null));
  else blocs.push(element("p", { classe: "doux", cle: "carnetAucunDecouvert" }));
  // Notes personnelles (sur l'appareil seulement)
  blocs.push(element("h3", { cle: "carnetNotes" }));
  if (carnetUi.edition) {
    const zone = element("textarea", { attributs: { id: "carnet-notes", rows: "4", maxlength: String(carnetModule.MAX_NOTES), "aria-describedby": "carnet-notes-aide" } });
    zone.value = c.notes;
    const aide = element("p", { classe: "doux petit", attributs: { id: "carnet-notes-aide" } });
    const majAide = () => { aide.textContent = t("carnetNotesAide", { n: zone.value.length, max: carnetModule.MAX_NOTES }); };
    zone.addEventListener("input", () => { carnetUi.brouillon = carnetModule.normaliser({ ...carnetUi.brouillon, notes: zone.value }); majAide(); });
    majAide();
    blocs.push(zone, aide);
  } else blocs.push(c.notes ? element("p", { classe: "carnet-notes", texte: c.notes }) : element("p", { classe: "doux", cle: "carnetAucuneNote" }));
  blocs.push(element("p", { classe: "rappel-orientation", cle: "liaRappelOrientation" }),
    element("p", { classe: "doux petit", texte: t("carnetNote", { date: dateCourte(progression.jourLocal()) }) }));
  $("#carnet-corps").replaceChildren(...blocs.filter(Boolean));
}

/* ---------- Entretien guidé avec Clara (ADR 0050 §9) : sans modèle, il remplit le carnet ---------- */

async function lancerEntretien() {
  if ($("#carnet-orientation").open) $("#carnet-orientation").close();
  await chargerCarteMetiers();
  etat.carnet ??= carnetModule.charger(stockage());
  etat.entretien = { carnet: carnetModule.normaliser(etat.carnet), etape: entretien.ETAPES[0].id };
  entrerImmersion("orientation");
  incrusterFil();
  const { li, bulle } = creerMessage({ agent: "orientation" });
  bulle.append(element("p", { classe: "texte", cle: "entretienAccueil" }));
  defiler(li);
  poserEtape(etat.entretien.etape);
}

/** Libellé d'un choix d'étape (goûts, matières, façons de travailler). */
const libelleChoix = (etape, code) => (etape.champ === "matieres" ? t(`matiere_${code}`) : t(Object.hasOwn(carnetModule.GOUTS, code) ? `gout_${code}` : `entretienChoix_${code}`));

function poserEtape(id) {
  const etape = entretien.ETAPES.find((e) => e.id === id);
  const { li, bulle } = creerMessage({ agent: "orientation" });
  li.dataset.etapeEntretien = id;
  bulle.append(element("p", { classe: "texte", cle: `entretienQ_${id}` }));
  const choisis = new Set();
  const zone = element("div", { classe: "puces entretien-choix", attributs: { role: "group", "aria-label": t(`entretienQ_${id}`) } });
  const continuer = element("button", { classe: "bouton petit-bouton", cle: "entretienContinuer", attributs: { type: "button", "data-entretien-continuer": id } });
  const passer = element("button", { classe: "secondaire petit-bouton", cle: "entretienPasser", attributs: { type: "button" } });
  const repondre = () => {
    for (const b of zone.querySelectorAll("button")) b.disabled = true;
    continuer.remove(); passer.remove();
    const reponses = [...choisis];
    if (reponses.length) ajouterQuestion(reponses.map((c) => libelleChoix(etape, c)).join(", "));
    etat.entretien.carnet = entretien.appliquer(etat.entretien.carnet, id, reponses);
    const apres = entretien.suivante(id);
    if (apres) { etat.entretien.etape = apres; poserEtape(apres); } else finirEntretien();
  };
  for (const code of etape.choix) {
    const b = element("button", { classe: "puce", texte: libelleChoix(etape, code), attributs: { type: "button", "aria-pressed": "false", "data-entretien-choix": code } });
    b.addEventListener("click", () => {
      if (!etape.max) { choisis.clear(); choisis.add(code); repondre(); return; }
      if (choisis.has(code)) choisis.delete(code); else if (choisis.size < etape.max) choisis.add(code);
      for (const x of zone.querySelectorAll("button")) x.setAttribute("aria-pressed", String(choisis.has(x.dataset.entretienChoix)));
    });
    zone.append(b);
  }
  bulle.append(zone);
  if (etape.max) bulle.append(element("p", { classe: "doux petit", texte: t("entretienMax", { n: etape.max }) }));
  const actions = element("div", { classe: "actions-ligne" });
  continuer.addEventListener("click", repondre);
  passer.addEventListener("click", () => { choisis.clear(); repondre(); });
  actions.append(...(etape.max ? [continuer] : []), passer);
  bulle.append(actions);
  defiler(li);
}

function finirEntretien() {
  const c = etat.entretien.carnet;
  sauverCarnet(c);
  const pistes = carnetModule.pistesMetiers(espaceMetiers.carte, c, { exclure: metiersSuivis() });
  const { li, bulle } = creerMessage({ agent: "orientation" });
  li.dataset.entretienFin = "";
  const resume = [
    c.gouts.length ? t("entretienResumeGouts", { liste: c.gouts.map((g) => t(`gout_${g}`).toLowerCase()).join(", ") }) : "",
    c.matieres.length ? t("entretienResumeMatieres", { liste: c.matieres.map((m) => t(`matiere_${m}`)).join(", ") }) : ""
  ].filter(Boolean).join(" ");
  bulle.append(element("p", { classe: "texte", texte: resume || t("entretienResumeVide") }));
  if (pistes.length) {
    bulle.append(element("p", { classe: "texte", cle: "entretienPistes" }));
    const ul = element("ul", { classe: "carnet-liste entretien-pistes" });
    for (const id of pistes) {
      const ligne = element("li", { attributs: { "data-piste": id } });
      const suivre = element("button", { classe: "secondaire petit-bouton", cle: "carnetSuivre", attributs: { type: "button" } });
      suivre.addEventListener("click", () => { suivreMetier(id, true); suivre.disabled = true; suivre.textContent = t("entretienSuivi"); });
      ligne.append(element("span", { texte: nomMetier(id) }), suivre);
      ul.append(ligne);
    }
    bulle.append(ul);
  }
  bulle.append(element("p", { classe: "rappel-orientation", cle: "liaRappelOrientation" }));
  const actions = element("div", { classe: "actions-ligne" });
  const carnetBouton = element("button", { classe: "bouton petit-bouton", cle: "entretienOuvrirCarnet", attributs: { type: "button", id: "entretien-ouvrir-carnet" } });
  carnetBouton.addEventListener("click", () => void ouvrirCarnet());
  actions.append(carnetBouton);
  // Avec l'IA de Lia : l'avis de Clara, à partir des choix du carnet (jamais des notes).
  if (liaIaPossible()) actions.append(puceAgent("orientation", t("entretienAvis")));
  bulle.append(actions);
  defiler(li);
  enregistrerFil("orientation", [{ auteur: "moi", texte: t("entretienJournal") }, { auteur: "orientation", texte: [resume, pistes.map(nomMetier).join(", ")].filter(Boolean).join(" ") }]);
  etat.entretien = null;
}

/** Enregistre la modification : carnet, puis métiers suivis ajoutés ou retirés (actions de suivi). */
function enregistrerCarnet() {
  const avant = new Set(metiersSuivis());
  const apres = new Set(carnetUi.metiersSuivis);
  for (const id of apres) if (!avant.has(id)) suivreMetier(id, true);
  for (const id of avant) if (!apres.has(id)) suivreMetier(id, false);
  sauverCarnet(carnetUi.brouillon);
  notifier(t("carnetEnregistre"), "📒");
  void ouvrirCarnet();
}

/* ---------- Tests de positionnement (ADR 0048) ---------- */

/** État de l'écran : banque chargée à la demande, cible en cours de réglage, test affiché, contenus et questions IA en cache. */
const posi = { banque: null, chargement: null, cible: null, duree: "standard", test: null, contenus: new Map(), ia: new Map(), resultat: null };
const CIBLE_VIDE = () => ({ matieres: [], classes: [], disciplines: [], metiers: [], notions: [] });
const CLASSES_POSITIONNEMENT = ["CP", "CE1", "CE2", "CM1", "CM2", "6e", "5e", "4e", "3e", "seconde", "premiere", "terminale"];
const METHODE_QCM = Object.freeze({ id: "catalogue-qcm", version: 1, mode: "deterministic" });

const libelleClasse = (c) => (["seconde", "premiere", "terminale"].includes(c) ? t(`niveau_${c}`) : c);

/** Libellés lisibles d'une cible (matières, classes, disciplines, métiers, notions), pour les résumés et les cartes. */
function libellesCible(cible, noms = {}) {
  const b = posi.banque;
  const nom = (type, id) => noms[type]?.find((x) => x.id === id)?.nom ?? b?.[type]?.[id]?.nom ?? b?.notions?.[id]?.titre ?? id;
  return [
    ...cible.matieres.map((m) => t(`matiere_${m}`)), ...cible.classes.map(libelleClasse),
    ...cible.disciplines.map((d) => nom("disciplines", d)), ...cible.metiers.map((m) => nom("metiers", m)),
    ...cible.notions.map((n) => noms.notions?.find((x) => x.id === n)?.nom ?? b?.notions?.[n]?.titre ?? n)
  ];
}

async function chargerBanquePositionnement() {
  if (posi.banque) return posi.banque;
  posi.chargement ??= chargerJson("positionnement.json").then((b) => { posi.banque = b; return b; }).finally(() => { posi.chargement = null; });
  return posi.chargement;
}

async function contenuPositionnement(id) {
  if (!posi.contenus.has(id)) {
    try { posi.contenus.set(id, await chargerJson(`contenus/${encodeURIComponent(id)}.json`)); } catch { posi.contenus.set(id, null); }
  }
  return posi.contenus.get(id);
}

function sauverPositionnement(etatSuivant) {
  etat.positionnement = etatSuivant;
  positionnement.sauver(stockage(), etat.positionnement);
  rendreMonCap();
}

/** Ouvre l'écran (depuis la navigation, l'accueil ou une carte de Lia) ; `cible` préremplit le configurateur. */
function ouvrirPositionnementAvec(cible) {
  posi.cible = { ...CIBLE_VIDE(), ...(cible ?? {}) };
  posi.test = null;
  if (etat.ecran === "positionnement") void ouvrirPositionnement(); else naviguer("positionnement");
}

async function ouvrirPositionnement() {
  const corps = $("#positionnement-corps");
  corps.replaceChildren(element("p", { classe: "doux", cle: "chargement", attributs: { role: "status" } }));
  try { await chargerBanquePositionnement(); } catch {
    corps.replaceChildren(element("p", { classe: "doux", cle: "positionnementIndisponible" }));
    return;
  }
  const enCours = positionnement.testEnCours(etat.positionnement);
  if (posi.test && !posi.test.termine) { void questionPositionnement(); return; }
  if (!posi.cible && enCours) { posi.test = enCours; void questionPositionnement(); return; }
  posi.cible ??= CIBLE_VIDE();
  configurateurPositionnement();
}

/** Bloc de consentement : stockage sur l'appareil par défaut, synchronisation chiffrée seulement si acceptée. */
function blocConsentement() {
  const bloc = element("details", { classe: "positionnement-donnees" });
  bloc.append(element("summary", { cle: "positionnementDonneesTitre" }),
    element("p", { cle: "positionnementDonneesLocal" }), element("p", { cle: "positionnementCgu" }), element("p", { classe: "doux petit", cle: "positionnementMineurs" }));
  const c = etat.positionnement.consentement;
  const etiquette = element("label", { classe: "case-memoire" });
  const caseSynchro = element("input", { attributs: { type: "checkbox", id: "positionnement-synchro" } });
  caseSynchro.checked = c.synchro;
  etiquette.append(caseSynchro, element("span", { cle: "positionnementSynchroLabel" }));
  caseSynchro.addEventListener("change", () => {
    sauverPositionnement(caseSynchro.checked
      ? positionnement.consentir(etat.positionnement, { synchro: true, jour: progression.jourLocal() })
      : positionnement.retirerSynchro(etat.positionnement));
    etatConsentement.textContent = t(caseSynchro.checked ? "positionnementSynchroOui" : "positionnementSynchroNon");
  });
  const etatConsentement = element("p", { classe: "doux petit", texte: t(c.synchro ? "positionnementSynchroOui" : "positionnementSynchroNon"), attributs: { "aria-live": "polite" } });
  bloc.append(etiquette, etatConsentement);
  return bloc;
}

function configurateurPositionnement() {
  const b = posi.banque;
  const corps = $("#positionnement-corps");
  const cible = posi.cible;
  const puceCible = (type, id, texte) => {
    const actif = cible[type].includes(id);
    const bouton = element("button", { classe: "puce-niveau", texte, attributs: { type: "button", "aria-pressed": String(actif), "data-cible": `${type}:${id}` } });
    bouton.addEventListener("click", () => {
      cible[type] = actif ? cible[type].filter((x) => x !== id) : [...cible[type], id].slice(0, positionnement.MAX_CIBLES);
      configurateurPositionnement();
    });
    return bouton;
  };
  const groupe = (cle, puces) => {
    const g = element("fieldset", { classe: "positionnement-groupe" });
    g.append(element("legend", { cle }));
    const zone = element("div", { classe: "puces-niveaux" });
    zone.append(...puces);
    g.append(zone);
    return g;
  };
  const matieres = [...new Set(Object.values(b.notions).map((n) => n.matiere))].sort((x, y) => t(`matiere_${x}`).localeCompare(t(`matiere_${y}`)));
  // Métiers et disciplines : recherche dans la liste du référentiel, puis ajout comme cible.
  const recherche = element("div", { classe: "positionnement-recherche" });
  const champ = element("input", { attributs: { type: "search", id: "positionnement-recherche", list: "positionnement-options", autocomplete: "off", "aria-label": t("positionnementRechercheAria") } });
  champ.placeholder = t("positionnementRecherche");
  const options = element("datalist", { attributs: { id: "positionnement-options" } });
  const entrees = [
    ...Object.entries(b.disciplines).map(([id, d]) => ["disciplines", id, d.nom]),
    ...Object.entries(b.metiers).map(([id, m]) => ["metiers", id, m.nom])
  ];
  for (const [, , nom] of entrees) options.append(element("option", { attributs: { value: nom } }));
  const ajouter = element("button", { classe: "secondaire petit-bouton", cle: "positionnementAjouter", attributs: { type: "button" } });
  ajouter.addEventListener("click", () => {
    const trouve = entrees.find(([, , nom]) => nom.toLowerCase() === champ.value.trim().toLowerCase());
    if (!trouve) { champ.setCustomValidity(t("positionnementInconnu")); champ.reportValidity(); return; }
    const [type, id] = trouve;
    if (!cible[type].includes(id)) cible[type] = [...cible[type], id].slice(0, positionnement.MAX_CIBLES);
    configurateurPositionnement();
  });
  champ.addEventListener("input", () => champ.setCustomValidity(""));
  recherche.append(champ, options, ajouter);
  const choisis = element("div", { classe: "puces-niveaux positionnement-choisis" });
  for (const type of ["disciplines", "metiers", "notions"]) {
    for (const id of cible[type]) choisis.append(puceCible(type, id, `${libellesCible({ ...CIBLE_VIDE(), [type]: [id] })[0]} ×`));
  }
  // Durée et résumé : nombre de notions ciblées, et plan en plusieurs sessions si nécessaire.
  const durees = element("div", { classe: "puces-niveaux", attributs: { role: "radiogroup", "aria-label": t("positionnementDuree") } });
  for (const d of Object.keys(positionnement.DUREES)) {
    const bouton = element("button", { classe: "puce-niveau", texte: t(`positionnementDuree_${d}`, { n: positionnement.DUREES[d] }), attributs: { type: "button", role: "radio", "aria-checked": String(posi.duree === d), "data-duree": d } });
    bouton.addEventListener("click", () => { posi.duree = d; configurateurPositionnement(); });
    durees.append(bouton);
  }
  const notions = positionnement.notionsDeCible(b, cible);
  const { plan, ecartees } = positionnement.planifier(b, cible, posi.duree, { id: "apercu", jour: progression.jourLocal() });
  const resume = element("p", { classe: "positionnement-resume", attributs: { role: "status", "aria-live": "polite" } });
  resume.textContent = !notions.length ? t("positionnementResumeVide")
    : plan.sessions.length > 1 ? t("positionnementResumePlan", { n: notions.length, k: plan.sessions.length }) + (ecartees ? ` ${t("positionnementEcartees", { n: ecartees })}` : "")
      : t("positionnementResumeSession", { n: notions.length });
  const commencer = element("button", { classe: "bouton", cle: plan.sessions.length > 1 ? "positionnementCommencerPlan" : "positionnementCommencer", attributs: { type: "button", id: "positionnement-commencer" } });
  commencer.disabled = !notions.length;
  commencer.addEventListener("click", () => demarrerPositionnement());
  const intro = element("p", { classe: "doux", cle: "positionnementConfigIntro" });
  corps.replaceChildren(intro,
    groupe("positionnementMatieres", matieres.map((m) => puceCible("matieres", m, t(`matiere_${m}`)))),
    groupe("positionnementClasses", CLASSES_POSITIONNEMENT.map((c) => puceCible("classes", c, libelleClasse(c)))),
    groupe("positionnementMetiers", [recherche, choisis]),
    groupe("positionnementDuree", [durees]),
    resume, commencer, blocConsentement());
}

function demarrerPositionnement() {
  const jour = progression.jourLocal();
  const id = `p${Date.now().toString(36)}`;
  const { plan } = positionnement.planifier(posi.banque, posi.cible, posi.duree, { id, jour });
  let etatSuivant = etat.positionnement;
  if (plan.sessions.length > 1) etatSuivant = positionnement.enregistrerPlan(etatSuivant, plan);
  const session = plan.sessions[0];
  posi.test = positionnement.creerTest({ id: `${id}-1`, jour, cible: posi.cible, duree: posi.duree, notions: session.notions, plan: plan.sessions.length > 1 ? id : null });
  sauverPositionnement(positionnement.enregistrerTest(etatSuivant, posi.test));
  posi.cible = null;
  void questionPositionnement();
}

/** Question IA (complément du catalogue) : un défi de la notion, demandé une fois puis gardé en mémoire ; null sinon. */
async function questionIaPositionnement(notion) {
  if (!etat.llmDisponible || !etat.llmActif) return null;
  if (!posi.ia.has(notion)) {
    posi.ia.set(notion, []);
    try {
      const r = await fetch(`${etat.config.apiUrl}/api/defi`, {
        method: "POST", credentials: "include", headers: { "content-type": "application/json", ...enteteFamille() },
        body: JSON.stringify({ langue: etat.langue, usage: "positionnement", notion, utiliserLlm: true })
      });
      const d = await r.json();
      if (d.source === "ia" && Array.isArray(d.defis)) posi.ia.set(notion, d.defis.filter((x) => x.notion === notion && Array.isArray(x.choix) && Number.isInteger(x.bonne)));
    } catch { console.error("positionnement : question IA indisponible"); }
  }
  return posi.ia.get(notion).shift() ?? null;
}

async function questionPositionnement() {
  const test = posi.test;
  const corps = $("#positionnement-corps");
  const q = positionnement.prochaine(test, posi.banque);
  if (!q) { terminerPositionnement(); return; }
  let question = null, source = "catalogue", exercice = q.exercice;
  if (q.exercice) {
    const contenu = await contenuPositionnement(q.notion);
    const ex = positionnement.exerciceParRef(contenu, q.exercice);
    if (ex) question = ex;
  } else {
    const ia = await questionIaPositionnement(q.notion);
    if (ia) {
      question = { type: "qcm", question: ia.enonce, choix: ia.choix, bonne: ia.bonne, explication: ia.explication };
      source = "ia";
      exercice = `ia-${test.items.filter((i) => i.source === "ia").length + 1}`;
    }
  }
  if (posi.test !== test) return;
  if (!question) {
    // Notion impossible à évaluer (ni exercice, ni IA) : notée « non évaluée », on passe à la suite.
    posi.test = positionnement.repondre(test, { notion: q.notion, exercice: null, source: "aucune", juste: null });
    sauverPositionnement(positionnement.enregistrerTest(etat.positionnement, posi.test));
    void questionPositionnement();
    return;
  }
  const notion = posi.banque.notions[q.notion];
  const haut = element("div", { classe: "defi-haut" });
  haut.append(element("span", { classe: "pastille", cle: `positionnementEtape_${q.etape}` }),
    element("span", { classe: "doux petit math", texte: t("positionnementProgression", { n: test.items.length + 1, m: positionnement.DUREES[test.duree] }) }));
  const etiquette = element("p", { classe: "defi-etiquette doux petit", texte: `${t(`matiere_${notion.matiere}`)} · ${notion.titre}` });
  if (source === "ia") etiquette.append(element("span", { classe: "pastille pastille-proposition", cle: "positionnementIa" }));
  const enonce = element("p", { classe: "defi-question", texte: String(question.question), attributs: { id: "positionnement-question" } });
  const retour = element("div", { attributs: { id: "positionnement-retour", "aria-live": "assertive" } });
  const noter = (juste, explication) => {
    posi.test = positionnement.repondre(posi.test, { notion: q.notion, exercice, source, juste });
    sauverPositionnement(positionnement.enregistrerTest(etat.positionnement, posi.test));
    const bloc = element("div", { classe: `retour-defi ${juste ? "juste" : "faux"}` });
    bloc.append(element("strong", { cle: juste ? "defiJuste" : "defiFaux" }), element("span", { texte: explication ?? "" }));
    const suite = element("div", { classe: "defi-suite" });
    const arreter = element("button", { classe: "bouton secondaire-bouton", cle: "positionnementArreter", attributs: { type: "button" } });
    arreter.addEventListener("click", terminerPositionnement);
    const suivant = element("button", { classe: "bouton", cle: "defiSuivante", attributs: { type: "button", id: "positionnement-suivant" } });
    suivant.addEventListener("click", () => void questionPositionnement());
    suite.append(arreter, suivant);
    retour.replaceChildren(bloc, suite);
    suivant.focus();
  };
  let saisie;
  if (question.type === "qcm") {
    saisie = element("div", { classe: "reponses", attributs: { role: "group", "aria-labelledby": "positionnement-question" } });
    question.choix.forEach((c, i) => {
      const bouton = element("button", { classe: "reponse", attributs: { type: "button", "data-choix": String(i) } });
      bouton.append(element("span", { classe: "lettre", texte: "ABCDEF"[i], attributs: { "aria-hidden": "true" } }), element("span", { texte: String(c) }));
      bouton.addEventListener("click", () => {
        const r = corrigerCritere({ method: METHODE_QCM }, { type: "qcm", choix: question.choix, bonne: question.bonne }, { responseState: "provided", value: i });
        const juste = r.outcome === "success";
        saisie.querySelectorAll(".reponse").forEach((x, j) => { x.disabled = true; x.classList.add(j === question.bonne ? "juste" : j === i ? "faux" : "estompee"); });
        noter(juste, question.explication);
      });
      saisie.append(bouton);
    });
  } else {
    saisie = element("form", { classe: "jeu-lia-nombre" });
    const champ = element("input", { attributs: { type: "text", inputmode: "decimal", autocomplete: "off", maxlength: "40", "aria-label": t("guideReponseNombre") } });
    const valider = element("button", { classe: "bouton petit-bouton", cle: "guideValider", attributs: { type: "submit" } });
    const aide = element("p", { classe: "doux petit", attributs: { "aria-live": "polite" } });
    saisie.append(champ, ...(typeof question.unite === "string" ? [element("span", { classe: "doux", texte: question.unite })] : []), valider, aide);
    saisie.addEventListener("submit", (e) => {
      e.preventDefault();
      const valeur = champ.value.trim();
      const r = corrigerCritere({ method: METHODE_NOMBRE }, { type: "nombre", reponse: question.reponse, tolerance: question.tolerance, fractionIrreductible: question.fractionIrreductible === true },
        { responseState: valeur ? "provided" : "empty", value: valeur });
      if (r.outcome !== "success" && r.outcome !== "failure") { aide.textContent = t("guideNombreIllisible"); return; }
      champ.disabled = true; valider.disabled = true;
      const juste = r.outcome === "success";
      const attendu = `${String(question.reponse).replace(".", etat.langue === "fr" ? "," : ".")}${typeof question.unite === "string" ? ` ${question.unite}` : ""}`;
      noter(juste, `${juste ? "" : `${t("positionnementReponseAttendue", { reponse: attendu })} `}${question.solution ?? ""}`.trim());
    });
  }
  corps.replaceChildren(haut, etiquette, enonce, saisie, retour);
  corps.querySelector(".reponse, .jeu-lia-nombre input")?.focus();
}

function terminerPositionnement() {
  posi.test = positionnement.terminer(posi.test);
  sauverPositionnement(positionnement.enregistrerTest(etat.positionnement, posi.test));
  actualiserLia();
  resultatsPositionnement(posi.test);
}

/** Carte de positionnement : synthèse par matière, notions par état, plan de travail, sources (pages des questions). */
function resultatsPositionnement(test) {
  const b = posi.banque;
  const r = positionnement.classer(test, b);
  const corps = $("#positionnement-corps");
  const bloc = element("div", { classe: "positionnement-resultat" });
  bloc.append(element("h3", { cle: "positionnementCarte" }), element("p", { classe: "score", texte: `${r.justes}/${r.total}` }));
  const matieres = element("ul", { classe: "positionnement-matieres" });
  for (const [m, n] of Object.entries(r.parMatiere)) {
    const total = n.acquis + n.fragile + n["a-travailler"];
    const li = element("li");
    const barre = element("span", { classe: "positionnement-barre", attributs: { "aria-hidden": "true" } });
    for (const e of positionnement.ETATS) if (n[e]) barre.append(element("span", { classe: `etat-${e}`, attributs: { style: `flex: ${n[e]}` } }));
    li.append(element("strong", { texte: t(`matiere_${m}`) }), barre,
      element("span", { classe: "doux petit", texte: t("positionnementCompte", { acquis: n.acquis, fragile: n.fragile, travailler: n["a-travailler"], total }) }));
    matieres.append(li);
  }
  bloc.append(matieres);
  const notion = (id) => {
    const bouton = element("button", { classe: "puce puce-guide", texte: b.notions[id]?.titre ?? id, attributs: { type: "button", "data-guide-notion": id } });
    bouton.addEventListener("click", () => ouvrirNotion(notionParId(id) ?? { id, titre: b.notions[id]?.titre ?? id }));
    return bouton;
  };
  for (const e of positionnement.ETATS) {
    const ids = Object.keys(r.notions).filter((id) => r.notions[id] === e);
    if (!ids.length) continue;
    const zone = element("div", { classe: "puces" });
    zone.append(...ids.map(notion));
    bloc.append(element("h4", { cle: `positionnementEtat_${e}` }), zone);
  }
  if (r.plan.length) {
    bloc.append(element("h4", { cle: "positionnementPlanTravail" }));
    const ol = element("ol", { classe: "positionnement-plan" });
    for (const id of r.plan.slice(0, 8)) { const li = element("li"); li.append(notion(id)); ol.append(li); }
    const suivre = element("button", { classe: "bouton secondaire-bouton", cle: "positionnementSuivrePlan", attributs: { type: "button", id: "positionnement-suivre" } });
    suivre.addEventListener("click", () => {
      const etapes = r.plan.slice(0, lia.MAX_ETAPES).map((id) => ({ id }));
      modifierLia((x) => lia.suivre(x, { cible: etapes.at(-1), etapes }));
      suivre.disabled = true;
      notifier(t("positionnementPlanSuivi"), "🧭");
    });
    bloc.append(ol, suivre);
  }
  // Sources : les pages d'où viennent les questions ; les questions IA sont signalées comme telles.
  const pages = [...new Set(test.items.filter((i) => i.source === "catalogue").map((i) => i.notion))];
  const sources = element("footer", { classe: "references-guide" });
  const details = element("details", { classe: "details-sources" });
  details.append(element("summary", { texte: `${t("guideSources")} (${pages.length})` }));
  const liste = element("ul");
  for (const id of pages) {
    const li = element("li");
    const lien = element("a", { texte: b.notions[id]?.titre ?? id, attributs: { href: `${etat.config.apiUrl}/maquettes/${encodeURIComponent(id)}?lang=${encodeURIComponent(etat.langue)}`, target: "_blank", rel: "noopener noreferrer" } });
    lien.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      ouvrirNotion(notionParId(id) ?? { id, titre: b.notions[id]?.titre ?? id });
    });
    li.append(lien);
    liste.append(li);
  }
  details.append(liste);
  if (test.items.some((i) => i.source === "ia")) details.append(element("p", { classe: "doux petit", cle: "positionnementSourcesIa" }));
  sources.append(details);
  bloc.append(sources);
  const actions = element("div", { classe: "defi-suite" });
  const plan = etat.positionnement.plans.find((p) => p.id === test.plan);
  const prochaine = plan ? positionnement.prochaineSession(etat.positionnement, plan) : null;
  if (prochaine) {
    const suite = element("button", { classe: "bouton", texte: t("positionnementSessionSuivante", { n: plan.sessions.indexOf(prochaine) + 1, k: plan.sessions.length }), attributs: { type: "button", id: "positionnement-session-suivante" } });
    suite.addEventListener("click", () => {
      posi.test = positionnement.creerTest({ id: `${plan.id}-${plan.sessions.indexOf(prochaine) + 1}`, jour: progression.jourLocal(), cible: plan.cible, duree: plan.duree, notions: prochaine.notions, plan: plan.id });
      sauverPositionnement(positionnement.enregistrerTest(etat.positionnement, posi.test));
      void questionPositionnement();
    });
    actions.append(suite);
  }
  const nouveau = element("button", { classe: "bouton secondaire-bouton", cle: "positionnementNouveau", attributs: { type: "button" } });
  nouveau.addEventListener("click", () => ouvrirPositionnementAvec(null));
  actions.append(nouveau);
  bloc.append(actions);
  corps.replaceChildren(bloc, blocConsentement());
}

/* ---------- Mon cap : expéditions, positionnement, parcours et défis réunis à l'accueil ---------- */

function rendreMonCap() {
  const zone = $("#mon-cap-liste");
  if (!zone || !etat.positionnement) return;
  const lignes = [];
  const ligne = (icone, texte, cle, action, attributs = {}) => {
    const li = element("li", { classe: "mon-cap-ligne" });
    const b = element("button", { classe: "secondaire petit-bouton", cle, attributs: { type: "button", ...attributs } });
    b.addEventListener("click", action);
    li.append(element("span", { classe: "mon-cap-icone", texte: icone, attributs: { "aria-hidden": "true" } }), element("span", { classe: "mon-cap-texte", texte }), b);
    lignes.push(li);
  };
  const enCours = positionnement.testEnCours(etat.positionnement);
  if (enCours) {
    ligne("🎯", t("monCapTestEnCours", { n: enCours.items.length, m: positionnement.DUREES[enCours.duree] }), "monCapReprendre", () => { posi.cible = null; posi.test = enCours; naviguer("positionnement"); }, { "data-cap": "test" });
  }
  for (const plan of etat.positionnement.plans) {
    const session = positionnement.prochaineSession(etat.positionnement, plan);
    if (session && !enCours) {
      ligne("🗺️", t("monCapPlan", { n: plan.sessions.indexOf(session) + 1, k: plan.sessions.length }), "monCapContinuer", () => {
        posi.cible = null;
        posi.test = positionnement.creerTest({ id: `${plan.id}-${plan.sessions.indexOf(session) + 1}`, jour: progression.jourLocal(), cible: plan.cible, duree: plan.duree, notions: session.notions, plan: plan.id });
        sauverPositionnement(positionnement.enregistrerTest(etat.positionnement, posi.test));
        naviguer("positionnement");
      }, { "data-cap": "plan" });
    }
  }
  for (const [cible, etapes] of Object.entries(etatLia().expeditions)) {
    const { faites, total, prochaine } = lia.avancement(etapes, acquise);
    const titre = notionParId(cible)?.titre ?? cible;
    if (!prochaine) continue;
    ligne("🧭", t("monCapExpedition", { titre, n: faites, m: total }), "monCapContinuer", () => ouvrirNotion(notionParId(prochaine) ?? { id: prochaine, titre: prochaine }), { "data-cap": "expedition" });
  }
  // Objectif choisi dans la boussole (branche A) : une entrée directe vers ce qui y répond.
  const objectif = objectifBoussole();
  const actionsObjectif = { comprendre: () => naviguer("education"), positionner: () => ouvrirPositionnementAvec(null), reviser: () => naviguer("defi"), metiers: () => naviguer("metiers") };
  if (objectif) ligne("🧭", t(`monCapObjectif_${objectif}`), "monCapContinuer", actionsObjectif[objectif], { "data-cap": "objectif" });
  // Micro-quiz (lot E3) : quelques questions au bon moment (révisions, jalons J+1 / J+7 / J+30, lacunes).
  const micro = etat.evenements ? selectionMicroQuiz() : [];
  if (micro.length) ligne("🧠", t("monCapMicroQuiz", { n: micro.length }), "monCapJouer", ouvrirMicroQuiz, { "data-cap": "micro-quiz" });
  // Mon suivi (lot 9) : actions acceptées depuis une réponse d'agent ; « Fait » les retire de la liste.
  for (const a of suivi.actives(etat.suivi ?? suivi.etatInitial()).slice(-3).reverse()) {
    ligne("📌", libelleAction(a), "suiviFait", () => sauverSuivi(suivi.changerEtat(etat.suivi, a, "faite")), { "data-cap": "suivi" });
  }
  if (!enCours) ligne("🎯", t("monCapPositionner"), "monCapCommencer", () => ouvrirPositionnementAvec(null), { "data-cap": "positionner" });
  if (etat.progres && etat.progres.defiJour !== progression.jourLocal()) ligne("⚡", t("monCapDefi"), "monCapJouer", () => naviguer("defi"), { "data-cap": "defi" });
  zone.replaceChildren(...lignes.slice(0, 6));
  $("#mon-cap").hidden = !lignes.length;
}

/** Progression : historique des tests de positionnement terminés, avec leur carte. */
function rendreHistoriquePositionnement() {
  const zone = $("#historique-positionnement");
  if (!zone || !etat.positionnement) return;
  const termines = [...etat.positionnement.tests].filter((x) => x.termine).reverse().slice(0, 6);
  $("#bloc-positionnement").hidden = !termines.length;
  zone.replaceChildren(...termines.map((x) => {
    const justes = x.items.filter((i) => i.juste).length, total = x.items.filter((i) => i.juste !== null).length;
    const li = element("li");
    const voir = element("button", { classe: "lien-fleche", cle: "positionnementVoirCarte", attributs: { type: "button" } });
    voir.addEventListener("click", async () => {
      naviguer("positionnement");
      try { await chargerBanquePositionnement(); } catch { return; }
      posi.test = x;
      resultatsPositionnement(x);
    });
    li.append(element("span", { texte: `${dateCourte(x.cree)} · ${libellesCible(x.cible).slice(0, 3).join(", ") || t("positionnementSansCible")} · ${justes}/${total}` }), voir);
    return li;
  }));
}

demarrer();
