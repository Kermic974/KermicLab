// Prototype V2 hors ligne. Non importé par les routes du Worker.
// Corpus, contexte et politique sont fournis par le serveur de recette, jamais par un élève.
import { urlWebAutorisee } from "../../worker/src/web-research-policy.js";

const HOTE_FICTIF = "sources-recette.example.org";
const DROIT_FICTIF = "fixture-interne";
const MAX_EXTRAITS = 2;
const MAX_TEXTE = 600;
const MAX_REPONSE = 1500;
const ID = /^[a-z0-9][a-z0-9-]{0,47}$/;
const DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

function texteValide(valeur, max) {
  return typeof valeur === "string" && valeur.length <= max && valeur.trim() !== "" &&
    !/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(valeur);
}

function dateValide(valeur) {
  if (typeof valeur !== "string" || !DATE.test(valeur)) return NaN;
  const ms = Date.parse(valeur);
  return Number.isFinite(ms) && new Date(ms).toISOString() === valeur ? ms : NaN;
}

function sourceValide(source, contexte, politique, maintenant, sourceAdmise) {
  if (typeof source?.id !== "string" || !ID.test(source.id) ||
      source.notion !== contexte.notion || source.langue !== contexte.langue || source.niveau !== contexte.niveau ||
      !texteValide(source.titre, 120) || !texteValide(source.editeur, 80) ||
      !texteValide(source.texte, MAX_TEXTE) || !urlWebAutorisee(source.url, politique)) return false;
  const url = new URL(source.url);
  const consultee = dateValide(source.consulteeLe);
  const expiration = dateValide(source.expireLe);
  return url.href === source.url && !url.search && !url.hash &&
    consultee <= maintenant && maintenant < expiration && sourceAdmise(source, url) === true;
}

const sourceFictive = (source, url) => source.droit === DROIT_FICTIF && url.hostname === HOTE_FICTIF;

/**
 * Une simulation de synthèse reçoit des données textuelles, sans URL, outils ou politique.
 * La restitution associe les seuls identifiants sélectionnés à la provenance du corpus.
 * Cela vérifie l'attribution structurelle, pas la véracité pédagogique d'une synthèse.
 */
export async function enrichirDepuisCorpusRecette({
  contexte, corpus, catalogue, relirePolitique, synthetiser, horloge = Date.now, sourceAdmise = sourceFictive,
} = {}) {
  const repli = () => ({ reponse: catalogue, citations: [] });
  if (!contexte || !Array.isArray(corpus) || corpus.length > 32 ||
      typeof relirePolitique !== "function" || typeof synthetiser !== "function" ||
      ![contexte.notion, contexte.langue, contexte.niveau].every((v) => typeof v === "string" && ID.test(v)) ||
      typeof contexte.agentId !== "string" || !ID.test(contexte.agentId) ||
      !Array.isArray(contexte.delegation) ||
      !contexte.delegation.every((v) => typeof v === "string" && ID.test(v))) return repli();
  const { notion, langue, niveau, agentId } = contexte;
  const portee = Object.freeze({ agentId, delegation: Object.freeze([...contexte.delegation]) });
  const cadre = { notion, langue, niveau };
  try {
    const politique = await relirePolitique(portee);
    if (politique?.autorise !== true) return repli();
    const maintenant = horloge();
    const idsVus = new Set();
    const extraits = [];
    for (const source of corpus) {
      if (!sourceValide(source, cadre, politique, maintenant, sourceAdmise)) continue;
      if (idsVus.has(source.id)) return repli();
      idsVus.add(source.id);
      if (extraits.length >= MAX_EXTRAITS) continue;
      const { id, url, titre, editeur, consulteeLe, expireLe, droit, texte } = source;
      extraits.push(Object.freeze({ id, url, titre, editeur, consulteeLe, expireLe, droit, texte, ...cadre }));
    }
    if (!extraits.length) return repli();

    const donnees = Object.freeze(extraits.map(({ id, texte }) => Object.freeze({ id, texte })));
    const sortie = await synthetiser(donnees);
    const reponse = sortie?.reponse;
    if (!texteValide(reponse, MAX_REPONSE) || !Array.isArray(sortie?.citations) ||
        !sortie.citations.length || sortie.citations.length > extraits.length ||
        new Set(sortie.citations).size !== sortie.citations.length) return repli();
    const cites = sortie.citations.map((id) => extraits.find((source) => source.id === id));
    if (cites.some((source) => !source)) return repli();
    // Toute source mise à disposition de la synthèse compte, même si elle n'a pas été citée.
    const recente = await relirePolitique(portee);
    const restitution = horloge();
    if (!extraits.every((source) => sourceValide(source, cadre, recente, restitution, sourceAdmise))) return repli();
    return {
      reponse,
      citations: cites.map(({ id, url, titre, editeur, consulteeLe }) => ({ id, url, titre, editeur, consulteeLe })),
    };
  } catch {
    return repli();
  }
}

// Le parcours 03 reste strictement fictif, même si un appelant fournit une autre politique.
export function enrichirDepuisExtraitsFictifs(options) {
  return enrichirDepuisCorpusRecette({ ...options, sourceAdmise: sourceFictive });
}
