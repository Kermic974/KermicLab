// Read-only gate: select exactly the CI artifact for a current internal PR.
export async function selectionnerCandidat({ github, owner, repo, runId, numero, attendu }) {
  const contexte = { owner, repo };
  const id = Number(runId);
  if (!Number.isSafeInteger(id) || id < 1) throw Error("Run CI invalide");
  const { data: workflow } = await github.rest.actions.getWorkflow({ ...contexte, workflow_id: "ci.yml" });
  const { data: run } = await github.rest.actions.getWorkflowRun({ ...contexte, run_id: id });
  if (run.workflow_id !== workflow.id || run.event !== "pull_request" ||
      run.status !== "completed" || run.conclusion !== "success") throw Error("CI de PR non validée");
  const canon = owner + "/" + repo;
  if (run.head_repository?.full_name?.toLowerCase() !== canon.toLowerCase() ||
      !/^[a-f0-9]{40}$/.test(run.head_sha)) throw Error("Source de build non autorisée");
  let associes = run.pull_requests ?? [];
  if (associes.length === 0) {
    associes = await github.paginate(github.rest.repos.listPullRequestsAssociatedWithCommit,
      { ...contexte, commit_sha: run.head_sha, per_page: 100 });
    associes = associes.filter(pr => pr.head?.sha === run.head_sha && pr.base?.ref === "main" && pr.state === "open");
  }
  const n = numero ? Number(numero) : associes.length === 1 ? associes[0].number : null;
  if (!Number.isSafeInteger(n) || n < 1 || !associes.some(p => p.number === n)) {
    throw Error("Le run ne désigne pas cette PR de manière vérifiable");
  }
  const { data: pr } = await github.rest.pulls.get({ ...contexte, pull_number: n });
  if (pr.state !== "open" || pr.base.ref !== "main" || pr.head.sha !== run.head_sha ||
      pr.head.repo?.full_name?.toLowerCase() !== canon.toLowerCase() ||
      pr.base.repo?.full_name?.toLowerCase() !== canon.toLowerCase()) {
    throw Error("PR fermée, remplacée, externe ou hors main");
  }
  const artefacts = await github.paginate(github.rest.actions.listWorkflowRunArtifacts,
    { ...contexte, run_id: id, per_page: 100 });
  const builds = artefacts.filter(a => a.name === "build" && !a.expired);
  if (builds.length !== 1) throw Error("Il faut un seul artefact build non expiré");
  const build = builds[0];
  if (!/^sha256:[a-f0-9]{64}$/.test(build.digest ?? "") ||
      !Number.isSafeInteger(build.id) || build.id < 1 || !Number.isSafeInteger(build.size_in_bytes) || build.size_in_bytes < 1 ||
      (build.workflow_run && (build.workflow_run.id !== id || build.workflow_run.head_sha !== run.head_sha))) {
    throw Error("Empreinte ou provenance de l’artefact invalide");
  }
  if (attendu != null && build.digest !== attendu) throw Error("L’empreinte diffère de celle validée en recette");
  return { schema: 1, depot: canon, pr: n, commit: run.head_sha, ci: id, artefact: build.id,
    empreinte: build.digest, expire: build.expires_at ?? null };
}
