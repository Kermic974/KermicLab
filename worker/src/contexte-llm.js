import { normaliser } from "./texte.js";
import { harnessSkill } from "./configuration.js";

/** Skill du tuteur (version et prompt déclarés dans configuration.js). */
export const HARNESS_LLM = harnessSkill("tuteur");

/** Relances fermées du tuteur (V4 : trois nouvelles, toujours une liste fermée : aucun texte libre vers le modèle). */
const RELANCES = {
  fr: ["Explique plus simplement", "Donne-moi un exemple", "Propose un petit défi", "Raconte-moi une histoire", "Relie à la vraie vie", "Pose-moi une question piège", "Aide-moi à vérifier", "Donne-moi une astuce pour retenir", "Quelles erreurs éviter ?"],
  en: ["Explain more simply", "Give me an example", "Suggest a small challenge", "Tell me a story", "Connect it to real life", "Ask me a trick question", "Help me check my understanding", "Give me a memory tip", "What mistakes should I avoid?"]
};
/** Relances proposées à la fois. */
const MAX_RELANCES_TUTEUR = 4;
const QUESTIONS_SUIVI = new Map([
  ...Object.values(RELANCES).flat(),
  "plus simplement", "un exemple", "un défi", "donne-moi un exemple concret",
  "peux-tu expliquer plus simplement ?", "vérifie ma compréhension", "quelle erreur éviter",
  "more simply", "an example", "a challenge", "check my understanding", "a memory trick"
].map((question) => [normaliser(question), question]));

export function questionDeSuivi(message) {
  if (!/^[\p{Script=Latin}\p{M}\s?'’!,.:—-]+$/u.test(message)) return null;
  return QUESTIONS_SUIVI.get(normaliser(message)) || null;
}
export const estQuestionDeSuivi = (message) => Boolean(questionDeSuivi(message));
/**
 * Relances proposées : les quatre premières, ou, après une relance, les quatre suivantes dans l'ordre (sans elle) : les
 * six finissent toutes par être proposées.
 */
export function relancesContexte(langue, derniere = null) {
  const liste = RELANCES[langue] || RELANCES.fr;
  const i = liste.indexOf(derniere);
  if (i < 0) return liste.slice(0, MAX_RELANCES_TUTEUR);
  return Array.from({ length: liste.length - 1 }, (_, k) => liste[(i + 1 + k) % liste.length]).slice(0, MAX_RELANCES_TUTEUR);
}

/** Extrait uniquement le texte pédagogique publié, jamais les scripts, styles ou liens du modèle. */
export function textePedagogique(html) {
  return html
    .replace(/<(script|style|nav|header|footer)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(?:nbsp|amp|lt|gt|quot|apos);/g, (e) => ({
      "&nbsp;": " ", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&apos;": "'"
    })[e])
    .replace(/&#(x[\da-f]+|\d+);/gi, (e, n) => {
      const code = n[0].toLowerCase() === "x" ? parseInt(n.slice(1), 16) : Number(n);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : " ";
    })
    .replace(/\s+/g, " ").trim().slice(0, 12000);
}

/* ---------- V4 : passages numérotés (Lia, ADR 0046) ---------- */

/** Libellés des onglets cités dans les sources du tuteur. */
export const LIBELLES_ONGLETS = {
  fr: { explication: "Explication", memo: "Mémo", application: "S'entraîner", "mise-en-situation": "Défi", page: "Page" },
  en: { explication: "Explanation", memo: "Summary", application: "Practise", "mise-en-situation": "Challenge", page: "Page" }
};
/** Taille d'un passage et budgets de texte par document (caractères) : la page d'abord, ses prérequis ensuite. */
export const TAILLE_PASSAGE = 600;
export const BUDGET_PAGE = 6000;
export const BUDGET_PREREQUIS = 1500;
/** Champs d'un contenu qui ne sont pas du texte pédagogique (figures, réglages, réponses codées). */
const CHAMPS_EXCLUS = new Set(["type", "figure", "id", "image", "svg", "couleur", "couleurs", "bonne", "indices", "niveau", "titresOnglets"]);

const nettoyer = (t) => String(t).replace(/\*\*|__|`/g, "").replace(/\s+/g, " ").trim();

/** Contenu de notion embarqué par le gabarit (`<script type="application/json" id="kermiclab-contenu">`), ou null. */
export function contenuDePage(html) {
  const m = String(html ?? "").match(/<script type="application\/json" id="kermiclab-contenu">([\s\S]*?)<\/script>/);
  if (!m) return null;
  try { return JSON.parse(m[1]); } catch { return null; }
}

/** Texte d'une valeur de contenu, champs non pédagogiques exclus, en profondeur. */
function aplatir(valeur) {
  if (typeof valeur === "string") return nettoyer(valeur);
  if (typeof valeur === "number") return String(valeur);
  if (Array.isArray(valeur)) return valeur.map(aplatir).filter(Boolean).join(" ");
  if (valeur && typeof valeur === "object") {
    return Object.entries(valeur).filter(([cle]) => !CHAMPS_EXCLUS.has(cle)).map(([, v]) => aplatir(v)).filter(Boolean).join(" ");
  }
  return "";
}

/** Découpe un texte en morceaux d'au plus `taille` caractères, de préférence en fin de phrase. */
export function decouper(texte, taille = TAILLE_PASSAGE) {
  const morceaux = [];
  let reste = nettoyer(texte);
  while (reste.length > taille) {
    const coupe = Math.max(reste.lastIndexOf(". ", taille), reste.lastIndexOf(" ", taille));
    const n = coupe > taille / 2 ? coupe + 1 : taille;
    morceaux.push(reste.slice(0, n).trim());
    reste = reste.slice(n).trim();
  }
  if (reste) morceaux.push(reste);
  return morceaux;
}

/** Passages d'une page, onglet par onglet, dans l'ordre de lecture : [{ onglet, titre, texte }]. */
export function passagesDePage(html) {
  const c = contenuDePage(html);
  const bruts = [];
  // `bloc` (lot 3) : rang du niveau ou de l'exercice dans son onglet, lu par l'ancre « #onglet=…&bloc=… » du gabarit.
  const ajouter = (onglet, titre, valeur, bloc = null) => {
    for (const texte of decouper(aplatir(valeur))) bruts.push({ onglet, titre: nettoyer(titre ?? ""), texte, ...(bloc ? { bloc } : {}) });
  };
  if (c && typeof c === "object") {
    (Array.isArray(c.niveaux) ? c.niveaux : []).forEach((n, i) => ajouter("explication", n?.titre, { ...n, titre: undefined }, i + 1));
    if (c.memo) ajouter("memo", "Mémo", c.memo);
    if (c.application?.intro) ajouter("application", "", c.application.intro);
    (Array.isArray(c.application?.exercices) ? c.application.exercices : []).forEach((e, i) => ajouter("application", e?.titre, { ...e, titre: undefined }, i + 1));
    if (c.situation) {
      ajouter("mise-en-situation", c.situation.titre, c.situation.histoire);
      (Array.isArray(c.situation.etapes) ? c.situation.etapes : []).forEach((e, i) => ajouter("mise-en-situation", e?.titre, { ...e, titre: undefined }, i + 1));
    }
  }
  // Page écrite à la main (ou contenu illisible) : le texte publié, découpé, sous l'onglet générique « page ».
  if (!bruts.length) for (const texte of decouper(textePedagogique(html))) bruts.push({ onglet: "page", titre: "", texte });
  return bruts.filter((p) => p.texte);
}

/**
 * Documents fournis au tuteur (V4) : la page ouverte, puis au plus `nombre - 1` de ses prérequis visibles, chacun réduit
 * à son budget de texte. Les passages sont numérotés P1, P2… sur l'ensemble : le modèle cite ces identifiants et le
 * serveur reconstruit lui-même les sources. null si la page n'a aucun passage.
 */
export function documentsTuteur(catalogue, id, langue, origine, nombre = 2) {
  const parId = new Map(catalogue.index.maquettes.map((m) => [m.id, m]));
  const page = parId.get(id);
  if (!page) return null;
  const ids = [id, ...(page.prerequis ?? []).filter((p) => parId.has(p)).slice(0, Math.max(0, nombre - 1))];
  let numero = 0;
  const documents = [];
  for (const [rang, docId] of ids.entries()) {
    const m = parId.get(docId);
    const langueSource = m.langues.includes(langue) ? langue : "fr";
    const html = catalogue.pages[docId]?.[langueSource];
    if (!html) continue;
    const budget = rang === 0 ? BUDGET_PAGE : BUDGET_PREREQUIS;
    const passages = [];
    let total = 0;
    for (const p of passagesDePage(html)) {
      if (total + p.texte.length > budget) break;
      total += p.texte.length;
      numero += 1;
      passages.push({ id: `P${numero}`, ...p });
    }
    if (!passages.length) continue;
    const relue = m.relecture?.date && m.relecture.version === m.version ? { relue: m.relecture.date } : {};
    documents.push({
      ...relue, id: m.id, titre: m.titre, version: m.version, langue: langueSource, role: rang === 0 ? "page" : "prerequis",
      url: `${origine}/maquettes/${encodeURIComponent(m.id)}?lang=${langueSource}`, passages
    });
  }
  return documents[0]?.id === id ? documents : null;
}

/** Ancre d'un passage dans sa page (lot 3) : « #onglet=…&bloc=… », rien pour une page écrite à la main. */
export function ancrePassage(onglet, bloc) {
  if (!onglet || onglet === "page") return "";
  return `#onglet=${encodeURIComponent(onglet)}${Number.isInteger(bloc) && bloc > 0 ? `&bloc=${bloc}` : ""}`;
}

/**
 * Sources numérotées d'une réponse du tuteur : une par passage cité, dans l'ordre de première citation. Les citations
 * ont déjà été validées contre les documents (normaliserResultat).
 */
export function sourcesCitees(documents, segments, langue) {
  const passages = new Map(documents.flatMap((d) => d.passages.map((p) => [p.id, { d, p }])));
  const ordre = [];
  const sortie = segments.map((s) => {
    const notes = [];
    for (const c of s.citations) {
      if (!ordre.includes(c)) ordre.push(c);
      const n = ordre.indexOf(c) + 1;
      if (!notes.includes(n)) notes.push(n);
    }
    return { texte: s.texte.trim(), notes };
  });
  const libelles = LIBELLES_ONGLETS[langue] ?? LIBELLES_ONGLETS.fr;
  const sources = ordre.map((c, i) => {
    const { d, p } = passages.get(c);
    const lieu = [libelles[p.onglet] ?? p.onglet, p.titre].filter(Boolean).join(" · ");
    return {
      type: "maquette", id: d.id, titre: d.titre, version: d.version, langue: d.langue, note: i + 1, passage: c, onglet: p.onglet,
      ...(d.relue ? { relue: d.relue } : {}),
      description: `${lieu} — v${d.version}`, url: `${d.url}${ancrePassage(p.onglet, p.bloc)}`
    };
  });
  return { segments: sortie, sources };
}

/* ---------- Première réponse : aperçu de la notion (sprint « Lia, cap et positionnement ») ---------- */

/** Longueur maximale de l'aperçu (caractères) : une ou deux phrases à lire avant d'ouvrir la notion. */
export const TAILLE_APERCU = 420;

/**
 * Aperçu d'une page, sans modèle : le début de son explication (premier niveau), coupé en fin de phrase ; pour une page
 * écrite à la main, le début de son texte publié, sans le titre ; à défaut, le résumé de la fiche. null si rien.
 */
export function apercuDePage(html, maquette) {
  const passages = passagesDePage(html);
  const premier = passages.find((p) => p.onglet === "explication") ?? passages[0];
  let texte = premier?.texte ?? "";
  if (premier?.onglet === "page") {
    // Page écrite à la main (jeux, cercle) : le résumé de la fiche s'il existe, sinon le début du texte, sans le titre
    // ni la phrase d'accueil commune aux pages.
    texte = maquette?.resume ? nettoyer(maquette.resume)
      : texte.replace(/^.{0,120}?\s[–-]\s*Kermiclab\s*/i, "").replace(/^Une seule page pour toute la notion[^.]*\.\s*/i, "");
  }
  if (!texte && maquette?.resume) texte = nettoyer(maquette.resume);
  if (!texte) return null;
  if (texte.length > TAILLE_APERCU) {
    const coupe = texte.lastIndexOf(". ", TAILLE_APERCU);
    texte = coupe > TAILLE_APERCU / 3 ? texte.slice(0, coupe + 1) : `${texte.slice(0, TAILLE_APERCU).replace(/\s+\S*$/, "")} …`;
  }
  return { texte, titre: premier?.onglet === "explication" ? premier.titre : "", onglet: premier?.onglet === "explication" ? "explication" : null, ...(premier?.bloc ? { bloc: premier.bloc } : {}) };
}
