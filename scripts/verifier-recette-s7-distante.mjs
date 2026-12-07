import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { clientCloudflare } from "./deploiement.mjs";
import { releverBuildRecette } from "./relever-build-recette-s7-s10.mjs";

const workerRecette = "kermiclab-recette-s7";
const workerPreprodClaude = "kermiclab-lia-recette-claude";
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}(?![\s\S])/i;
const issuerValide = /^https:\/\/[a-z0-9][a-z0-9-]*\.cloudflareaccess\.com(?![\s\S])/;
const jetonAccessValide = /^(?:[\w-]+\.){2}[\w-]+(?![\s\S])/;
const empreinte = octets => createHash("sha256").update(octets).digest("hex");

async function observerDeploiement(cf, hote, message) {
  const surSousDomaine = hote.endsWith(".workers.dev");
  const worker = surSousDomaine ? workerPreprodClaude : workerRecette;
  const racine = `/workers/scripts/${worker}`;
  if (surSousDomaine) {
    const [{ subdomain }, { enabled, previews_enabled: apercus }] = await Promise.all([
      cf("GET", "/workers/subdomain"), cf("GET", racine + "/subdomain")
    ]);
    assert.ok(typeof subdomain === "string" && hote === `${worker}.${subdomain}.workers.dev` && enabled === true && apercus === false,
      "L’hôte doit désigner le Worker de préproduction Claude, sans URL d’aperçu.");
  } else {
    const domaines = await cf("GET", "/workers/domains?hostname=" + encodeURIComponent(hote));
    const correspondances = domaines.filter(d => d.hostname === hote);
    assert.ok(correspondances.length === 1 && correspondances[0].service === workerRecette,
      "Le domaine doit désigner le Worker S7 dédié.");
  }
  const { deployments } = await cf("GET", racine + "/deployments");
  const courant = deployments[0]; // L'API place en tête le déploiement qui sert le trafic.
  assert.ok(uuid.test(courant?.id) && courant.versions?.length === 1 && courant.versions[0].percentage === 100 &&
    uuid.test(courant.versions[0].version_id), "Un déploiement et une version à 100 % sont requis.");
  assert.ok(courant.annotations?.["workers/message"] === message, "Le déploiement actif ne référence pas le relevé local.");
  return { worker, id: courant.id, version: courant.versions[0].version_id };
}

function refusAccess(reponse, url, issuer) {
  if ([401, 403].includes(reponse.status)) return true;
  if (![302, 303, 307, 308].includes(reponse.status)) return false;
  const location = reponse.headers.get("location");
  const cible = location && URL.parse(location, url);
  return cible?.origin === issuer && cible.pathname.startsWith("/cdn-cgi/access/login/");
}

function sourcesObservees(configuration) {
  const assets = [
    { route: "/", fichier: "index.html" }, { route: "/style.css", fichier: "style.css" },
    { route: "/app.js", fichier: "app.js" }, { route: "/config.json", fichier: "config.json" },
    { route: "/api/sante" }
  ];
  for (const [route, { id, version }] of Object.entries(configuration.routesRecetteS7)) {
    const maquette = route === `/maquettes/${id}`;
    assert.match(id, /^[a-z0-9]+(?:-[a-z0-9]+)*(?![\s\S])/);
    assert.ok(maquette || [`/labs/${id}/`, `/labs/experiences/${id}/`].includes(route), "Route de recette inattendue.");
    const fichier = `recette-s7/${id}/index.html`;
    assets.push({ route: maquette ? route + "?lang=fr" : route, fichier, copie: true, marqueur: maquette ? `${id}@${version}` : null },
      { route: `/recette-s7/${id}/`, fichier, copie: true });
  }
  return assets;
}

// Vérifie le routage, la barrière Access et les octets publics du build privé servis après autorisation.
export async function verifierRecetteS7Distante({ releve, issuer, jetonAccess, cf, lireAsset, fetch: f = fetch }) {
  const { origine, fiches } = releve.recette;
  const url = new URL(origine);
  assert.ok(url.protocol === "https:" && url.origin === origine && issuerValide.test(issuer), "Origines de recette et Access requises.");
  assert.ok(typeof jetonAccess === "string" && jetonAccess.length <= 8192 && jetonAccessValide.test(jetonAccess),
    "Une session Access valide est requise dans KERMICLAB_RECETTE_ACCESS_JWT.");
  const configuration = JSON.parse(await lireAsset("config.json"));
  assert.ok(configuration.origineRecette === origine && configuration.apiUrl === "" &&
    Object.keys(configuration.routesRecetteS7).length === fiches, "Configuration locale incompatible avec le relevé.");
  const avant = await observerDeploiement(cf, url.hostname, releve.messageDeploiement);
  const routes = await Promise.all(sourcesObservees(configuration).map(async ({ route, fichier, copie, marqueur }) => {
    const adresse = origine + route;
    const charger = (headers = {}) => f(adresse, { redirect: "manual", signal: AbortSignal.timeout(15000), headers });
    const refus = await charger();
    const refusee = refusAccess(refus, adresse, issuer);
    await refus.body?.cancel();
    assert.ok(refusee, `Accès hors session non refusé à ${route} (HTTP ${refus.status}).`);

    const autorisee = await charger({ cookie: `CF_Authorization=${jetonAccess}` });
    assert.equal(autorisee.status, 200, `Accès autorisé indisponible à ${route}.`);
    assert.equal(autorisee.headers.get("cache-control"), "private, no-store", route);
    if (copie) assert.equal(autorisee.headers.get("content-security-policy"), "frame-ancestors 'self'", route);
    if (marqueur) assert.equal(autorisee.headers.get("x-kermiclab-maquette"), marqueur, route);
    const octets = Buffer.from(await autorisee.arrayBuffer());
    const sha256 = empreinte(octets);
    if (fichier) assert.equal(sha256, empreinte(await lireAsset(fichier)), `Octets servis différents à ${route}.`);
    else {
      let sante;
      try { sante = JSON.parse(octets); } catch { throw new Error("Réponse JSON de santé requise."); }
      assert.ok(sante?.ok === true && Number.isInteger(sante.maquettes) && sante.maquettes > 0, "API de santé inattendue.");
    }
    return { route, refus: refus.status, acces: autorisee.status, ...(fichier ? { sha256 } : {}) };
  }));
  assert.deepEqual(await observerDeploiement(cf, url.hostname, releve.messageDeploiement), avant,
    "Le déploiement Cloudflare a changé pendant le contrôle.");
  return { formatVersion: 1, controle: "acces-et-artefacts", releve, deploiement: avant, routes };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { values } = parseArgs({ options: {
    origine: { type: "string" }, jour: { type: "string" }, worker: { type: "string" },
    issuer: { type: "string" }, compte: { type: "string" }
  } });
  const { origine, jour, worker, issuer, compte } = values;
  const { CLOUDFLARE_API_TOKEN: jeton, KERMICLAB_RECETTE_ACCESS_JWT: jetonAccess } = process.env;
  assert.ok(origine && jour && worker && issuer && /^[0-9a-f]{32}(?![\s\S])/i.test(compte),
    "Options requises : --origine --jour --worker --issuer --compte.");
  assert.ok(jeton, "CLOUDFLARE_API_TOKEN avec accès Workers en lecture requis.");
  const cwd = process.cwd();
  const cf = clientCloudflare({ jeton, compte, fetch: (url, options) => fetch(url, {
    ...options, redirect: "error", signal: AbortSignal.timeout(15000)
  }) });
  const relever = () => releverBuildRecette({ cwd, origine, jour, worker });
  const releve = await relever();
  const rapport = await verifierRecetteS7Distante({ releve, issuer, jetonAccess, cf,
    lireAsset: fichier => readFile(resolve(cwd, "dist", fichier)) });
  assert.deepEqual(await relever(), releve, "Le build local a changé pendant le contrôle.");
  console.log(JSON.stringify(rapport, null, 2));
}
