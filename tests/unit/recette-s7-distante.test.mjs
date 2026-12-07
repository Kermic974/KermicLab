import assert from "node:assert/strict";
import { test } from "node:test";
import { verifierRecetteS7Distante } from "../../scripts/verifier-recette-s7-distante.mjs";

const origine = "https://recette.example.invalid";
const issuer = "https://recette.cloudflareaccess.com";
const jetonAccess = "entete.payload.signature";
const worker = "kermiclab-recette-s7";
const id = "a0cb5774-8308-4be7-9e07-63e3a8b73fd1";
const version = "9f7e50cd-5a6f-4231-8c48-3e99611fb54f";
const workerClaude = "kermiclab-lia-recette-claude";

function fixture(origineObservee = origine) {
  const hote = new URL(origineObservee).hostname;
  const sousDomaine = hote.endsWith(".workers.dev");
  const nomWorker = sousDomaine ? workerClaude : worker;
  const releve = { recette: { origine: origineObservee, fiches: 2 }, messageDeploiement: "Recette S7 empreinte" };
  const domaines = [{ hostname: hote, service: nomWorker }];
  const exposition = { enabled: true, previews_enabled: false };
  const deployments = [{ id, versions: [{ version_id: version, percentage: 100 }],
    annotations: { "workers/message": releve.messageDeploiement } }];
  const appelsCloudflare = [];
  const routes = new Map([
    ["/", "index.html"], ["/style.css", "style.css"], ["/app.js", "app.js"], ["/config.json", "config.json"],
    ["/api/sante", null], ["/maquettes/fractions?lang=fr", "recette-s7/fractions/index.html"],
    ["/recette-s7/fractions/", "recette-s7/fractions/index.html"],
    ["/labs/systeme-solaire/", "recette-s7/systeme-solaire/index.html"],
    ["/recette-s7/systeme-solaire/", "recette-s7/systeme-solaire/index.html"]
  ]);
  const fichiers = new Map([...routes.values()].filter(Boolean).map(f => [f, `contenu de ${f}`]));
  fichiers.set("config.json", JSON.stringify({ origineRecette: origineObservee, apiUrl: "", routesRecetteS7: {
    "/maquettes/fractions": { id: "fractions", version: "0.1.3" },
    "/labs/systeme-solaire/": { id: "systeme-solaire", version: "0.1.0" }
  } }));
  const appelsSite = [];
  const options = { releve, issuer, jetonAccess,
    cf: async (method, route) => {
      assert.equal(method, "GET");
      appelsCloudflare.push(route);
      if (!sousDomaine && route === `/workers/domains?hostname=${hote}`) return domaines;
      if (sousDomaine && route === "/workers/subdomain") return { subdomain: "compte-qa" };
      if (sousDomaine && route === `/workers/scripts/${nomWorker}/subdomain`) return exposition;
      assert.equal(route, `/workers/scripts/${nomWorker}/deployments`);
      return { deployments };
    },
    lireAsset: async fichier => {
      assert.ok(fichiers.has(fichier));
      return Buffer.from(fichiers.get(fichier));
    },
    fetch: async (adresse, { headers, redirect, signal }) => {
      const { origin, pathname, search } = new URL(adresse), route = pathname + search;
      assert.equal(origin, origineObservee);
      assert.equal(redirect, "manual");
      assert.ok(signal instanceof AbortSignal && routes.has(route));
      appelsSite.push({ route, avecSession: Boolean(headers.cookie) });
      if (!headers.cookie) return route === "/" ? new Response(null, {
        status: 302, headers: { location: `${issuer}/cdn-cgi/access/login/${hote}?state=synthetique` }
      }) : new Response(null, { status: 403 });
      assert.equal(headers.cookie, `CF_Authorization=${jetonAccess}`);
      const renvoi = { "cache-control": "private, no-store" };
      if (route.startsWith("/maquettes/") || route.startsWith("/labs/") || route.startsWith("/recette-s7/"))
        renvoi["content-security-policy"] = "frame-ancestors 'self'";
      if (route.startsWith("/maquettes/")) renvoi["x-kermiclab-maquette"] = "fractions@0.1.3";
      return new Response(fichiers.get(routes.get(route)) ?? JSON.stringify({ ok: true, maquettes: 2 }), { headers: renvoi });
    }
  };
  return { options, domaines, deployments, exposition, appelsCloudflare, appelsSite, routes };
}

test("recette distante : déploiement exact, refus hors session et empreintes des copies servies", async () => {
  const { options, appelsCloudflare, appelsSite, routes } = fixture();
  const rapport = await verifierRecetteS7Distante(options);
  assert.deepEqual(rapport.deploiement, { worker, id, version });
  assert.equal(rapport.controle, "acces-et-artefacts");
  assert.deepEqual(rapport.routes.map(r => r.route), [...routes.keys()]);
  assert.deepEqual(appelsCloudflare.slice(0, 2), appelsCloudflare.slice(2));
  for (const [route, fichier] of routes) {
    const preuve = rapport.routes.find(r => r.route === route);
    assert.equal(preuve.acces, 200);
    assert.equal(preuve.refus, route === "/" ? 302 : 403);
    if (fichier) assert.match(preuve.sha256, /^[0-9a-f]{64}$/);
    else assert.equal(preuve.sha256, undefined);
    assert.deepEqual(appelsSite.filter(a => a.route === route).map(a => a.avecSession), [false, true]);
  }
  assert.ok(!JSON.stringify(rapport).includes(jetonAccess));
});

test("recette distante : la préproduction Claude est résolue sur le sous-domaine du compte", async () => {
  const hote = `https://${workerClaude}.compte-qa.workers.dev`;
  const cible = fixture(hote);
  const rapport = await verifierRecetteS7Distante(cible.options);
  assert.deepEqual(rapport.deploiement, { worker: workerClaude, id, version });
  const appels = ["/workers/subdomain", `/workers/scripts/${workerClaude}/subdomain`, `/workers/scripts/${workerClaude}/deployments`];
  assert.deepEqual(cible.appelsCloudflare, [...appels, ...appels]);
  const mauvaisCompte = fixture(`https://${workerClaude}.autre.workers.dev`);
  await assert.rejects(verifierRecetteS7Distante(mauvaisCompte.options), /préproduction Claude/);
  cible.exposition.previews_enabled = true;
  await assert.rejects(verifierRecetteS7Distante(cible.options), /URL d’aperçu/);
  assert.deepEqual(mauvaisCompte.appelsSite, []);
});

test("recette distante : aucune session envoyée si le domaine, la version ou le relevé divergent", async () => {
  const domaine = fixture();
  domaine.domaines[0].service = "kermiclab-production";
  await assert.rejects(verifierRecetteS7Distante(domaine.options), /Worker S7 dédié/);
  const trafic = fixture();
  trafic.deployments[0].versions[0].percentage = 50;
  await assert.rejects(verifierRecetteS7Distante(trafic.options), /100 %/);
  const preuve = fixture();
  preuve.deployments[0].annotations["workers/message"] = "Autre build";
  await assert.rejects(verifierRecetteS7Distante(preuve.options), /ne référence pas le relevé local/);
  assert.deepEqual([domaine.appelsSite, trafic.appelsSite, preuve.appelsSite], [[], [], []]);
});

test("recette distante : redirection inconnue, page divergente et changement de déploiement refusés", async () => {
  const redirection = fixture();
  const { fetch: f1 } = redirection.options;
  redirection.options.fetch = (url, opts) => url === origine + "/" && !opts.headers.cookie
    ? new Response(null, { status: 302, headers: { location: "https://autre.example.invalid/" } }) : f1(url, opts);
  await assert.rejects(verifierRecetteS7Distante(redirection.options), /hors session non refusé/);

  const octets = fixture();
  const { fetch: f2 } = octets.options;
  octets.options.fetch = (url, opts) => url === origine + "/style.css" && opts.headers.cookie
    ? new Response("Autre fichier", { headers: { "cache-control": "private, no-store" } }) : f2(url, opts);
  await assert.rejects(verifierRecetteS7Distante(octets.options), /Octets servis différents/);

  const instable = fixture();
  const { cf } = instable.options;
  instable.options.cf = async (method, route) => {
    if (instable.appelsSite.length > 0) instable.deployments[0].id = "5b2931a6-66e2-41ec-a430-1ffb499316ff";
    return cf(method, route);
  };
  await assert.rejects(verifierRecetteS7Distante(instable.options), /changé pendant le contrôle/);
});
