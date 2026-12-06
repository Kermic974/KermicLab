import { methodeConnue, motifsPrepares } from "../../web/evaluation-correction-v1.js";
import { ajouterEvenementEvaluation, evaluerCritereSoumis, jourValide, referenceEgale } from "../../web/evaluation-journal.js";

const reference = ({ id, version }) => ({ id, version });
const formatS6 = { qcm: "qcm", nombre: "number" };
const identiteV0 = /^[a-z0-9][a-z0-9-]{0,39}(?![\s\S])/;

function exiger(condition, message) {
  if (!condition) throw new Error("Recette S7 : " + message);
}

function lireLiaisons(page, contenu, liaisons, validerDefinition) {
  const preparations = new Map(), index = new Map();
  const idsS6 = new Set(), idsS7 = new Set();
  for (const exercice of [...contenu.application.exercices, ...contenu.situation.etapes]) {
    const id = exercice.legacyEventId;
    if (id === undefined) continue; // Le repli par rang reste réservé à V0.
    exiger(typeof id === "string" && identiteV0.test(id) && !preparations.has(id), "identité historique invalide ou dupliquée.");
    preparations.set(id, exercice);
  }
  for (const { legacyEventId, definition, experience } of liaisons) {
    exiger(!index.has(legacyEventId) && !idsS6.has(experience?.id) && !idsS7.has(definition?.id), "liaison d'évaluation ambiguë.");
    const prepare = preparations.get(legacyEventId);
    const attendu = experience?.task?.expected, consigne = experience?.task?.prompt;
    const chemin = `catalogue/${page.id}/contenu.json`;
    const ancreExacte = ref => ref?.format === "catalogue-json" && ref.path === chemin && ref.anchor === prepare.experienceId;
    exiger(prepare && prepare.experienceId === experience?.id && experience.type === "exercise" &&
      ["draft", "review", "validated"].includes(experience.status) && !experience.sourceClosure && !experience.task?.prepared &&
      experience.task?.format === formatS6[prepare.type] && ancreExacte(attendu) && ancreExacte(consigne), "source littérale S6 introuvable.");
    exiger(validerDefinition(definition) && definition.status !== "deprecated" && definition.criteria.length === 1 &&
      referenceEgale(definition.experience, experience), "définition S7 ou révision incompatible.");
    const critere = definition.criteria[0], methode = methodeConnue(critere.method);
    exiger(referenceEgale(critere.unit, experience) && methode?.mode === "deterministic" &&
      methode.format === experience.task.format && critere.observationKinds.includes("answer"), "critère littéral incompatible.");
    index.set(legacyEventId, { prepare, definition, experience, critere });
    idsS6.add(experience.id);
    idsS7.add(definition.id);
  }
  return index;
}

/** Pont local de recette. Les liaisons sont préparées hors du navigateur, puis résolues dans la page exacte. */
export function creerPontRecetteGabarit({ page, versionPage, contenu, liaisons, validerDefinition, validerJournal, jour,
  creerId }) {
  exiger(page && versionPage && page.id === versionPage.id && page.version === versionPage.version && page.langue === versionPage.langue,
    "page, version ou langue différente de la recette.");
  exiger(typeof validerDefinition === "function", "validateur de définition requis.");
  const index = lireLiaisons(page, structuredClone(contenu), structuredClone(liaisons), validerDefinition);
  return creerPontRecette({ index, jour, validerJournal, creerId });
}

/** Journal de recette en mémoire. L'adaptateur doit valider ses liaisons avant de les fournir. */
export function creerPontRecette({ index, jour, validerJournal,
  creerId = type => type + "." + crypto.randomUUID().replaceAll("-", "") }) {
  exiger(jourValide(jour) && [validerJournal, creerId].every(f => typeof f === "function"), "jour, validateur et identités requis.");
  const journals = new Map();
  const contexteDe = ({ definition, experience, prepare }) => ({
    validateJournal: validerJournal,
    resolveDefinition: ref => referenceEgale(ref, definition) ? definition : null,
    resolveExperience: ref => referenceEgale(ref, experience) ? experience : null,
    prepareDe: ref => referenceEgale(ref, experience) ? prepare : null,
    knownPatterns: critere => referenceEgale(critere.unit, experience) ? motifsPrepares(prepare) : null
  });
  const journalDe = (id, liaison) => journals.get(id) ?? { formatVersion: 1, attempt: {
    id: creerId("attempt"), recordType: "attempt", definition: reference(liaison.definition), experience: reference(liaison.experience),
    openedOn: jour, origin: "local-session"
  }, events: [] };
  const enregistrement = (recordType, journal) => ({ id: creerId(recordType), recordType, attemptId: journal.attempt.id,
    sequence: journal.events.length + 1, day: jour });
  const ferme = journal => journal.events.at(-1)?.recordType === "closure";
  const limiteAtteinte = (journal, liaison) =>
    journal.events.filter(e => e.recordType === "submission").length >= liaison.definition.submissionPolicy.maxSubmissions;
  const actif = (journal, liaison) => !ferme(journal) && !limiteAtteinte(journal, liaison);
  const cloturer = (journal, raison, contexte) =>
    ajouterEvenementEvaluation(journal, { ...enregistrement("closure", journal), reason: raison }, contexte).journal;

  return Object.freeze({
    indice(id, rang) {
      const liaison = index.get(id);
      if (!liaison?.critere.observationKinds.includes("help")) return;
      const journal = journalDe(id, liaison);
      if (!actif(journal, liaison)) return;
      const observation = { ...enregistrement("observation", journal), criterionId: liaison.critere.id,
        kind: "help", helpRank: rang, origin: "local-evaluator" };
      journals.set(id, ajouterEvenementEvaluation(journal, observation, contexteDe(liaison)).journal);
    },
    reponse(id, valeur) {
      const liaison = index.get(id);
      if (!liaison) return;
      const etat = typeof valeur === "string" && !valeur.trim() ? "empty" : "provided";
      if (etat === "empty" && !liaison.definition.submissionPolicy.allowPartial) return;
      const initial = journalDe(id, liaison);
      if (!actif(initial, liaison)) return;
      const contexte = contexteDe(liaison), criterionId = liaison.critere.id;
      const observation = { ...enregistrement("observation", initial), criterionId,
        kind: "answer", responseState: etat, origin: "local-evaluator" };
      let { journal } = ajouterEvenementEvaluation(initial, observation, contexte);
      const soumission = { ...enregistrement("submission", journal),
        observations: [...initial.events.filter(e => e.recordType === "observation" && e.kind === "help").map(e => e.id), observation.id] };
      journal = ajouterEvenementEvaluation(journal, soumission, contexte).journal;
      // La valeur ne quitte ni cet appel ni la correction V1. La mise à jour est atomique après validation.
      journal = evaluerCritereSoumis(journal, { id: creerId("decision"), day: jour, submissionId: soumission.id,
        criterionId, entree: { responseState: etat, value: valeur } }, contexte).journal;
      if (journal.events.at(-1).outcome === "success" || limiteAtteinte(journal, liaison)) {
        journal = cloturer(journal, "completed", contexte);
      }
      journals.set(id, journal);
    },
    abandonner(id) {
      const journal = journals.get(id);
      if (journal && !ferme(journal)) journals.set(id, cloturer(journal, "abandoned", contexteDe(index.get(id))));
    },
    relever() { return structuredClone([...journals.values()]); }
  });
}
