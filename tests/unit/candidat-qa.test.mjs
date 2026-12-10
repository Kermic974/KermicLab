import test from "node:test";
import assert from "node:assert/strict";
import { selectionnerCandidat } from "../../scripts/selectionner-candidat-qa.mjs";
const repo = { full_name: "Kermic974/KermicLab" };
const sha = "a".repeat(40);
const digest = "sha256:" + "b".repeat(64);
function creer() {
  const run = { workflow_id: 3, event: "pull_request", status: "completed", conclusion: "success",
    head_sha: sha, head_repository: repo, pull_requests: [{ number: 536 }] };
  const pr = { state: "open", base: { ref: "main", repo }, head: { sha, repo } };
  const art = { id: 8, name: "build", digest, expired: false, size_in_bytes: 20,
    workflow_run: { id: 100, head_sha: sha } };
  const actions = { getWorkflow: async () => ({ data: { id: 3 } }), getWorkflowRun: async () => ({ data: run }),
    listWorkflowRunArtifacts: () => {} };
  const github = { rest: { actions, repos: { listPullRequestsAssociatedWithCommit: () => {} }, pulls: { get: async () => ({ data: pr }) } },
    paginate: async (method) => method === actions.listWorkflowRunArtifacts ? [art] : [] };
  return { run, pr, art, args: { github, owner: "Kermic974", repo: "KermicLab", runId: "100" } };
}
test("trace le même build de recette à pré-prod", async () => {
  const { args } = creer();
  const candidat = await selectionnerCandidat(args);
  assert.deepEqual(await selectionnerCandidat({ ...args, numero: "536", attendu: digest }), candidat);
  assert.equal(candidat.commit, sha);
  assert.equal(candidat.artefact, 8);
});
test("refuse un SHA remplacé, une PR externe ou un autre workflow", async () => {
  for (const manipuler of [x => x.pr.head.sha = "c".repeat(40), x => x.run.head_repository = { full_name: "externe/fork" },
    x => x.run.workflow_id = 4, x => x.run.conclusion = "failure", x => x.run.pull_requests = []]) {
    const x = creer();
    manipuler(x);
    await assert.rejects(() => selectionnerCandidat(x.args));
  }
});
test("refuse un artefact expiré, ambigu ou une autre empreinte", async () => {
  for (const manipuler of [x => x.art.expired = true, x => x.art.digest = "",
    x => x.args.github.paginate = async () => [x.art, { ...x.art, id: 9 }],
    x => x.args.attendu = "sha256:" + "c".repeat(64)]) {
    const x = creer();
    manipuler(x);
    await assert.rejects(() => selectionnerCandidat(x.args));
  }
});
