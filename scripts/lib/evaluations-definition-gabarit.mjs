import assert from "node:assert/strict";
import { methodeConnue } from "../../web/evaluation-correction-v1.js";

const reference = ({ id, version }) => ({ id, version });

export function definirEvaluationGabarit(experience, cible, notion, provenance) {
  const format = experience.task.format;
  const method = { id: "catalogue-" + format, version: 1, mode: "deterministic" };
  assert.equal(methodeConnue(method)?.format, format);
  const observationKinds = ["answer"];
  if (experience.task.hints?.length) observationKinds.push("help");
  const feedback = experience.task.feedback || [];
  assert.ok(feedback.length <= 1, experience.id + " : choix de feedback à établir.");
  const ref = reference(experience);
  return {
    id: experience.id.replace(/^experience\./, "evaluation."), type: "evaluation", version: 1,
    status: "draft", label: experience.label, experience: ref,
    submissionPolicy: { allowPartial: false, maxSubmissions: 99 },
    criteria: [{ id: "reponse", unit: ref, method, observationKinds,
      bindings: [{ target: reference(cible), relation: "direct" }],
      contextTargets: [reference(notion)],
      ...(feedback.length ? { feedback: { source: feedback[0], required: false } } : {}) }],
    provenance
  };
}
