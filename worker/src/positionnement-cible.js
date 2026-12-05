// Tests de positionnement (ADR 0048) : demande reconnue sans modèle et cible repérée dans le message (matières, classes,
// disciplines et métiers du référentiel). Le message n'est ni conservé ni envoyé : seuls des identifiants publics
// repérés sont renvoyés, pour préremplir le configurateur du test sur l'appareil.
import { normaliser } from "./texte.js";

const MATIERES = Object.freeze({
  mathematiques: ["maths", "math", "mathematiques", "mathematique", "mathematics"], francais: ["francais", "french"],
  svt: ["svt", "sciences de la vie et de la terre", "biologie", "biology"], "physique-chimie": ["physique chimie", "physique", "chimie", "physics", "chemistry"],
  histoire: ["histoire", "history"], geographie: ["geographie", "geo", "geography"], emc: ["emc", "education morale et civique", "civics"],
  philosophie: ["philosophie", "philo", "philosophy"], anglais: ["anglais", "english"], ses: ["ses", "economie", "economics"],
  technologie: ["technologie", "techno", "technology"], "arts-plastiques": ["arts plastiques", "art"], eps: ["eps", "sport"], musique: ["musique", "music"]
});
const CLASSES = Object.freeze({
  CP: ["cp"], CE1: ["ce1"], CE2: ["ce2"], CM1: ["cm1"], CM2: ["cm2"], "6e": ["6e", "6eme", "sixieme"], "5e": ["5e", "5eme", "cinquieme"],
  "4e": ["4e", "4eme", "quatrieme"], "3e": ["3e", "3eme", "troisieme"], seconde: ["seconde", "2nde"], premiere: ["premiere", "1re", "1ere"],
  terminale: ["terminale", "tle"]
});
const MAX_PAR_TYPE = 3;

const DEMANDE = /^(?:(?:je veux|je voudrais|j aimerais|peux tu|tu peux|on peut|lance|lancer|commence|commencer|faire|fais|propose|propose moi|donne moi)\s+)?(?:(?:me|mon|un|le|une|ton)\s+)?(?:test(?:s)? de positionnement|positionnement|me positionner|me situer|me tester|tester mon niveau|evaluer mon niveau|evaluation de niveau|bilan de niveau|test de niveau|placement test|level test|test my level|where do i stand)\b|^ou (?:j en suis|en suis je) (?:en|sur|pour|dans)\b/;

/** Demande de test de positionnement, sans modèle (message de 25 mots au plus). */
export function intentionPositionnement(message) {
  const texte = normaliser(message).replace(/\s+/g, " ").trim();
  return Boolean(texte) && texte.split(" ").length <= 25 && DEMANDE.test(texte);
}

/** Variantes d'un nom de métier : complet, et sans sa forme féminine (« Agent, agente arboricole » → « agent arboricole »). */
function variantes(nom) {
  const n = normaliser(nom).replace(/\s+/g, " ").trim();
  const sortie = new Set([n]);
  const [masculin, reste] = String(nom).split(",");
  if (reste) {
    const suite = normaliser(reste).trim().split(" ").slice(1).join(" ");
    sortie.add(normaliser(`${masculin} ${suite}`).replace(/\s+/g, " ").trim());
  }
  return [...sortie].filter((v) => v.length >= 4);
}

const INDEX_NOMS = new WeakMap();
function indexNoms(dictionnaire) {
  let index = INDEX_NOMS.get(dictionnaire);
  if (!index) {
    index = Object.entries(dictionnaire).flatMap(([id, nom]) => variantes(nom).map((v) => [v, id])).sort((a, b) => b[0].length - a[0].length);
    INDEX_NOMS.set(dictionnaire, index);
  }
  return index;
}

/** Repère, sans modèle, les cibles nommées dans un message : correspondances de mots entiers, les plus longues d'abord. */
export function cibleDuMessage(message, ciblage = {}) {
  let texte = ` ${normaliser(message).replace(/\s+/g, " ").trim()} `;
  const trouves = (table) => {
    const ids = [];
    for (const [variante, id] of table) {
      if (ids.length >= MAX_PAR_TYPE || !texte.includes(` ${variante} `)) continue;
      if (!ids.includes(id)) ids.push(id);
      texte = texte.replaceAll(` ${variante} `, " ");
    }
    return ids;
  };
  const metiers = trouves(indexNoms(ciblage.metiers ?? {}));
  const disciplines = trouves(indexNoms(ciblage.disciplines ?? {}));
  const synonymes = (dico) => Object.entries(dico).flatMap(([id, mots]) => mots.map((m) => [m, id])).sort((a, b) => b[0].length - a[0].length);
  const classes = trouves(synonymes(CLASSES));
  const matieres = trouves(synonymes(MATIERES));
  return { matieres, classes, disciplines, metiers };
}
