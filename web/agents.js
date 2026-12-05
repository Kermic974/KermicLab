// Agents et groupes de KermicLab (sprint « Lia et l'équipe », ADR 0049) : logique pure partagée par le build, le site
// (saisie à @mentions, onglet Conversations) et le Worker (validation des destinataires). Aucun appel réseau.
//
// Le registre réunit les agents de referentiel/agents/ (Lia, Métiers, Orientation, Modérateur) et les 22 professeurs
// de referentiel/equipe-professorale/ (données publiées par web/equipe-professorale.js), chacun avec une mention courte.
// Lia est l'interlocutrice principale : une mention de groupe (@tous par défaut) lui demande de consulter les membres
// pertinents, sans parler à leur place.

import { ETAPES, ORDRE_MATIERES } from "./equipe-professorale.js";

export const ROLES = Object.freeze(["orchestratrice", "expert-metiers", "conseil-orientation", "moderation", "accompagnement", "service"]);
/** Rôles tenus par un seul agent (les autres rôles regroupent plusieurs agents). */
const ROLES_UNIQUES = Object.freeze(["orchestratrice", "expert-metiers", "conseil-orientation", "moderation"]);
/** Natures d'agents (ADR 0050) : seul un agent conversationnel peut être mentionné ou consulté. */
export const NATURES = Object.freeze(["conversationnel", "service", "arriere-plan"]);
export const STATUTS_AGENT = Object.freeze(["actif", "prepare", "suggere"]);
export const GROUPE_DEFAUT = "tous";
export const LIA = "lia";
export const MODERATEUR = "moderateur";
export const TAILLE_MAX_PORTRAIT_AGENT = { svg: 8 * 1024, webp: 40 * 1024 };
/** Destinataires explicites retenus dans un message (au-delà, les mentions sont ignorées). */
export const MAX_DESTINATAIRES = 4;

/** Mentions courtes des matières (groupe « @maths » : les professeurs de mathématiques de toutes les étapes). */
export const MENTIONS_MATIERES = Object.freeze({
  maths: ["mathematiques"], francais: ["francais"], "histoire-geo": ["histoire", "geographie", "emc"], svt: ["svt"],
  "physique-chimie": ["physique-chimie"], technologie: ["technologie"], anglais: ["anglais"],
  arts: ["arts-plastiques", "musique"], eps: ["eps"], philosophie: ["philosophie"], ses: ["ses"]
});

/** Lettres sans accents, en minuscules, sans espaces : « Léa » → « lea ». */
export const normaliser = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");

/**
 * Erreurs de cohérence des fiches d'agents (liste vide si tout va bien), en plus du schéma JSON : identifiants et
 * mentions uniques, un seul agent par rôle, clé d'accroche et portrait nommés d'après l'identifiant, Lia et le
 * Modérateur présents et non consultables.
 */
export function verifierAgents(fiches) {
  const erreurs = [];
  const ids = new Set();
  const mentions = new Set();
  const roles = new Set();
  for (const f of fiches) {
    if (ids.has(f.id)) erreurs.push(`${f.id} : identifiant en double`);
    ids.add(f.id);
    if (mentions.has(f.mention)) erreurs.push(`${f.id} : mention @${f.mention} en double`);
    mentions.add(f.mention);
    if (ROLES_UNIQUES.includes(f.role) && roles.has(f.role)) erreurs.push(`${f.id} : rôle ${f.role} en double`);
    roles.add(f.role);
    // ADR 0050 : un agent consulté par Lia doit en avoir la capacité ; un service ne se mentionne ni ne se consulte.
    if (f.nature && f.nature !== "conversationnel" && (f.mentionnable || f.consultable) && f.id !== LIA) erreurs.push(`${f.id} : un agent ${f.nature} n'est ni mentionnable ni consultable`);
    if (f.consultable && !(f.capacites ?? []).some((c) => c.code === "avis")) erreurs.push(`${f.id} : consultable sans la capacité « avis »`);
    if (f.id.startsWith("prof-")) erreurs.push(`${f.id} : le préfixe prof- est réservé à l'équipe professorale`);
    if (f.mention in MENTIONS_MATIERES || [GROUPE_DEFAUT, "avenir", ...ETAPES].includes(f.mention)) erreurs.push(`${f.id} : la mention @${f.mention} est celle d'un groupe`);
    if (f.accroche_cle_i18n !== `agentAccroche_${f.id}`) erreurs.push(`${f.id} : clé d'accroche attendue agentAccroche_${f.id}`);
    if (!new RegExp(`^agents/${f.id}\\.(svg|webp)$`).test(f.portrait?.fichier ?? "")) erreurs.push(`${f.id} : portrait attendu agents/${f.id}.svg ou .webp`);
    if (f.portrait?.origine && f.portrait.origine !== "dessin-vectoriel" && !(f.portrait.outil && f.portrait.date)) {
      erreurs.push(`${f.id} : un portrait ${f.portrait.origine} déclare son outil et sa date`);
    }
  }
  const lia = fiches.find((f) => f.id === LIA);
  if (!lia || lia.role !== "orchestratrice") erreurs.push(`lia : fiche de l'orchestratrice absente`);
  else if (lia.consultable) erreurs.push(`lia : l'orchestratrice ne se consulte pas elle-même`);
  // Liaisons : cible existante (agent du registre, professeur « prof-… » ou ressource préfixée « lab:… »).
  for (const f of fiches) {
    for (const l of f.liaisons ?? []) {
      const cible = String(l.cible);
      if (!cible.includes(":") && !ids.has(cible) && !cible.startsWith("prof-")) erreurs.push(`${f.id} : liaison vers un agent inconnu (${cible})`);
      if (cible === f.id) erreurs.push(`${f.id} : liaison vers lui-même`);
    }
  }
  const mod = fiches.find((f) => f.id === MODERATEUR);
  if (!mod || mod.role !== "moderation") erreurs.push(`moderateur : fiche du Modérateur absente`);
  else if (mod.consultable || mod.mentionnable) erreurs.push(`moderateur : le Modérateur agit en arrière-plan (ni mention ni consultation)`);
  return erreurs;
}

/**
 * Couverture de la cartographie « KermicLab v4 » : identifiants du document repris par aucune fiche (liste vide si
 * tous le sont). `idsV4` : referentiel/ontologie/agents-v4.json.
 */
export function absentsDeLaCartographie(fiches, idsV4) {
  const repris = new Set(fiches.flatMap((f) => f.correspondance_v4 ?? []));
  return idsV4.filter((id) => !repris.has(id));
}

/** Mention d'un professeur : son identifiant sans « prof- » (« cm2 », « college-maths »), plus son prénom au primaire. */
export function mentionsDuProfesseur(prof) {
  const principale = prof.id.replace(/^prof-/, "").replace("mathematiques", "maths");
  const prenom = prof.nom ? normaliser(prof.nom) : "";
  return { mention: principale, alias: prenom && prenom !== principale ? [prenom] : [] };
}

/**
 * Registre publié (dist/agents.json) : agents puis professeurs, et groupes. `professeurs` : liste publiée par
 * `publier()` de web/equipe-professorale.js. Les consignes destinées au modèle n'y figurent pas.
 */
export function construireRegistre(fiches, professeurs) {
  const agents = [...fiches]
    .sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role))
    .map((f) => ({
      id: f.id, type: "agent", nom: f.nom, role: f.role, mention: f.mention, alias: [], mentionnable: f.mentionnable,
      consultable: f.consultable, active: f.active_par_defaut, accroche: f.accroche_cle_i18n, portrait: f.portrait.fichier,
      sphere: f.sphere ?? null, nature: f.nature ?? "conversationnel", statut: f.statut ?? "prepare"
    }));
  const profs = professeurs.map((p) => ({
    id: p.id, type: "professeur", nom: p.nom ?? null, role: "professeur", ...mentionsDuProfesseur(p), mentionnable: true,
    consultable: true, active: false, etape: p.etape, classes: [...p.classes], matieres: [...p.matieres], accroche: p.accroche, portrait: p.portrait,
    sphere: "professeurs", nature: "conversationnel", statut: "prepare"
  }));
  const consultables = [...agents, ...profs].filter((a) => a.consultable).map((a) => a.id);
  const groupes = [
    { id: GROUPE_DEFAUT, mention: GROUPE_DEFAUT, membres: consultables },
    ...ETAPES.map((etape) => ({ id: etape, mention: etape, membres: profs.filter((p) => p.etape === etape).map((p) => p.id) })),
    ...Object.entries(MENTIONS_MATIERES)
      .map(([mention, matieres]) => ({ id: mention, mention, membres: profs.filter((p) => p.matieres.some((m) => matieres.includes(m))).map((p) => p.id) }))
      .filter((g) => g.membres.length),
    { id: "avenir", mention: "avenir", membres: agents.filter((a) => ["expert-metiers", "conseil-orientation"].includes(a.role)).map((a) => a.id) },
    // Sphère « Professeurs » (ADR 0050) : les professeurs et les agents d'accompagnement qui en font partie.
    { id: "professeurs", mention: "professeurs", membres: [...profs, ...agents.filter((a) => a.sphere === "professeurs" && a.consultable)].map((a) => a.id) }
  ];
  return { version: 1, agents: [...agents, ...profs], groupes };
}

/** Les noms publics ambigus ne permettent jamais de choisir un agent. */
function nomsMentionnables(registre) {
  const noms = new Map();
  for (const agent of registre.agents) {
    if (!agent.mentionnable || !agent.nom) continue;
    const nom = normaliser(agent.nom);
    if (nom) noms.set(nom, noms.has(nom) ? null : agent.id);
  }
  return noms;
}

/** Index des mentions (mention ou alias → { type: "agent" | "groupe", id }). Les groupes priment sur les alias. */
function indexMentions(registre) {
  const index = new Map();
  const noms = nomsMentionnables(registre);
  for (const [nom, id] of noms) {
    if (id && !nom.includes("-")) index.set(nom, { type: "agent", id });
  }
  for (const a of registre.agents) {
    if (!a.mentionnable) continue;
    for (const m of a.alias ?? []) if (!index.has(m) && noms.get(m) !== null) index.set(m, { type: "agent", id: a.id });
  }
  for (const g of registre.groupes) index.set(g.mention, { type: "groupe", id: g.id });
  for (const a of registre.agents) if (a.mentionnable) index.set(a.mention, { type: "agent", id: a.id });
  return index;
}

const MOTIF_MENTION = /(^|[\s(«"'])@([A-Za-zÀ-ÿ0-9][A-Za-zÀ-ÿ0-9-]{0,40})/g;

/** Positions des @mentions reconnues, sans modifier le texte affiché. */
export function mentionsReconnues(texte, registre) {
  const index = indexMentions(registre);
  return Array.from(String(texte ?? "").matchAll(MOTIF_MENTION))
    .filter((m) => index.has(normaliser(m[2])))
    .map((m) => ({ debut: m.index + m[1].length, fin: m.index + m[0].length }));
}

/**
 * Mentions d'un message : agents et groupes reconnus (dans l'ordre, sans doublon, au plus MAX_DESTINATAIRES),
 * mentions inconnues, et texte sans les mentions reconnues. Sans mention reconnue, le groupe par défaut (@tous).
 */
export function analyserMentions(texte, registre) {
  const index = indexMentions(registre);
  const agents = [];
  const groupes = [];
  const inconnues = [];
  let reste = String(texte ?? "").replace(MOTIF_MENTION, (tout, avant, brut) => {
    const cible = index.get(normaliser(brut));
    if (!cible) { inconnues.push(brut); return tout; }
    const liste = cible.type === "agent" ? agents : groupes;
    if (!liste.includes(cible.id) && agents.length + groupes.length < MAX_DESTINATAIRES) liste.push(cible.id);
    return avant;
  }).replace(/\s{2,}/g, " ").trim();
  // Un nom cité dans le corps du texte n'est pas une adresse. Seule l'apostrophe initiale « Clara, … »
  // ou « Clara : … » est reconnue, et une @mention explicite garde la priorité.
  if (!agents.length && !groupes.length && !inconnues.length) {
    const adresse = reste.match(/^([\p{L}\p{M}][\p{L}\p{M} ’'-]{0,64})\s*[,:]\s*(.*)$/su);
    const id = adresse && nomsMentionnables(registre).get(normaliser(adresse[1]));
    if (id) { agents.push(id); reste = adresse[2].trim(); }
  }
  const explicite = agents.length + groupes.length > 0;
  return { agents, groupes: explicite ? groupes : [GROUPE_DEFAUT], explicite, inconnues, texte: reste };
}

/** Membres d'un groupe (identifiants), ou liste vide. */
export const membresDuGroupe = (registre, id) => registre.groupes.find((g) => g.id === id)?.membres ?? [];

/**
 * Destinataires reçus par le Worker : seuls les identifiants connus et mentionnables d'agents et de groupes sont
 * gardés (au plus MAX_DESTINATAIRES) ; le reste est ignoré, jamais renvoyé tel quel.
 */
export function validerDestinataires(brut, registre) {
  const agents = new Set(registre.agents.filter((a) => a.mentionnable).map((a) => a.id));
  const groupes = new Set(registre.groupes.map((g) => g.id));
  const sortie = { agents: [], groupes: [] };
  for (const v of Array.isArray(brut) ? brut.slice(0, 12) : []) {
    if (typeof v !== "string" || sortie.agents.length + sortie.groupes.length >= MAX_DESTINATAIRES) continue;
    if (agents.has(v) && !sortie.agents.includes(v)) sortie.agents.push(v);
    else if (groupes.has(v) && !sortie.groupes.includes(v)) sortie.groupes.push(v);
  }
  if (!sortie.agents.length && !sortie.groupes.length) sortie.groupes.push(GROUPE_DEFAUT);
  return sortie;
}

/**
 * Suggestions de la liste « @ » pour un début de mention : groupes d'abord quand le préfixe est vide, puis agents et
 * professeurs dont la mention, un alias ou le nom commence par le préfixe. `classe` (facultative) met en tête les
 * professeurs de la classe choisie.
 */
export function suggestionsMention(prefixe, registre, { max = 8, classe = null } = {}) {
  const p = normaliser(prefixe);
  const correspond = (valeurs) => valeurs.some((v) => v && normaliser(v).startsWith(p));
  const groupes = registre.groupes.filter((g) => correspond([g.mention])).map((g) => ({ type: "groupe", id: g.id, mention: g.mention, membres: g.membres.length }));
  const rangClasse = (a) => (classe && a.classes?.includes(classe) ? 0 : 1);
  const rangMatiere = (a) => Math.min(...(a.matieres ?? []).map((m) => { const i = ORDRE_MATIERES.indexOf(m); return i < 0 ? 99 : i; }), 99);
  const agents = registre.agents
    .filter((a) => a.mentionnable && correspond([a.mention, ...(a.alias ?? []), a.nom]))
    .sort((a, b) => (a.type === b.type ? 0 : a.type === "agent" ? -1 : 1) || rangClasse(a) - rangClasse(b)
      || ETAPES.indexOf(a.etape) - ETAPES.indexOf(b.etape) || rangMatiere(a) - rangMatiere(b))
    // Le prénom tapé (« @li » → Lina) est gardé tel quel plutôt que remplacé par la mention de la classe (« @cm2 »).
    .map((a) => ({ type: "agent", id: a.id, mention: p && !a.mention.startsWith(p) ? (a.alias ?? []).find((x) => x.startsWith(p)) ?? a.mention : a.mention }));
  return (p ? [...agents, ...groupes] : [...groupes.slice(0, 1), ...agents, ...groupes.slice(1)]).slice(0, max);
}

/** Début de mention en cours de saisie juste avant le curseur (« … @ma| » → { debut, prefixe: "ma" }), sinon null. */
export function mentionEnCours(texte, curseur) {
  const avant = String(texte ?? "").slice(0, curseur);
  const m = avant.match(/(^|[\s(«"'])@([A-Za-zÀ-ÿ0-9-]{0,40})$/);
  return m ? { debut: avant.length - m[2].length - 1, prefixe: m[2] } : null;
}

/** Insère la mention choisie à la place du début saisi ; renvoie le texte et la nouvelle position du curseur. */
export function insererMention(texte, curseur, mention) {
  const enCours = mentionEnCours(texte, curseur);
  const debut = enCours ? enCours.debut : curseur;
  const suite = String(texte ?? "").slice(curseur);
  const apres = enCours ? suite.replace(/^[A-Za-zÀ-ÿ0-9-]*/, "") : suite;
  const espace = /^[\s,.;:!?)\]}»"'…]/.test(apres) ? "" : " ";
  const insere = `@${mention}${espace}`;
  const nouveau = `${String(texte ?? "").slice(0, debut)}${insere}${apres}`;
  return { texte: nouveau, curseur: debut + insere.length + (/^\s/.test(apres) ? 1 : 0) };
}
