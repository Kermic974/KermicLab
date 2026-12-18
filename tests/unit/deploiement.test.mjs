import { fileURLToPath } from "node:url";
import { test } from "node:test";
import assert from "node:assert/strict";
import { clientCloudflare, prendreInstantane, retablir, validerInstantane, testerFumee, fumeeAvecReprises, rapportFumee } from "../../scripts/deploiement.mjs";

// Sûreté du déploiement : instantané, test de fumée, retour arrière (issue #178). Aucun appel réseau réel.
const API = "https://kermiclab-api.kermic.workers.dev", SITE = "https://kermiclab.pages.dev";
const reponse = (corps, status = 200) => new Response(typeof corps === "string" ? corps : JSON.stringify(corps), { status });

function faussesApis(etat = {}) {
  const appels = [];
  const f = async (url, init = {}) => {
    appels.push({ url, methode: init.method ?? "GET", corps: init.body && JSON.parse(init.body), auth: init.headers?.authorization, ua: init.headers?.["user-agent"] });
    const u = new URL(url);
    if (u.pathname.endsWith("/workers/scripts/kermiclab-api/deployments") && (init.method ?? "GET") === "GET") {
      return reponse({ success: true, result: { deployments: [
        { id: "ancien", created_on: "2026-11-01T00:00:00Z", versions: [{ version_id: "v-ancienne", percentage: 100 }] },
        { id: "courant", created_on: "2026-11-07T00:00:00Z", versions: [{ version_id: "v-courante", percentage: 100 }] }
      ] } });
    }
    if (u.pathname.endsWith("/pages/projects/kermiclab/deployments")) {
      // Comme en production le 2026-11-07 : le plus récent est en échec, il ne peut pas servir de cible.
      const deploie = (id, created_on, status = "success", extra = {}) =>
        ({ id, created_on, environment: "production", is_skipped: false, latest_stage: { name: "deploy", status }, ...extra });
      return reponse({ success: true, result: [
        deploie("pages-en-echec", "2026-11-07T17:00:00Z", "failure"),
        deploie("pages-ignore", "2026-11-07T16:59:00Z", "success", { is_skipped: true }),
        deploie("pages-courant", "2026-11-07T16:50:00Z"),
        deploie("pages-ancien", "2026-11-06T10:00:00Z")
      ] });
    }
    if (init.method === "POST") return etat.refus ? reponse({ success: false, errors: [{ code: 10000, message: "refusé" }] }, 403) : reponse({ success: true, result: {} });
    if (url === `${API}/api/sante`) return etat.santeKo ? reponse("", 502) : reponse({ ok: true, maquettes: 174 });
    if (url === `${API}/api/catalogue`) return reponse({ notions: [{ id: "fractions" }] });
    if (url === `${API}/maquettes/trigo-cercle?lang=fr`) return reponse('<script type="application/json" id="kermiclab-meta">{}</script>');
    if (url === `${API}/api/suggestions?lang=fr`) return reponse({ suggestions: ["C'est quoi le sinus ?"] });
    if (url === `${API}/api/llm/status`) return reponse({ actif: false, defi: { ia: false } });
    if (url === `${SITE}/`) return reponse('<title>KermicLab</title><link rel="stylesheet" href="style.css?v=0123456789"><script type="module" src="app.js?v=abcdef0123"></script>');
    if (url === `${SITE}/app.js?v=abcdef0123`) return reponse(etat.appVide ? "" : "export {};");
    if (url === `${SITE}/style.css?v=0123456789`) return reponse("body{}");
    if (url === `${SITE}/i18n/fr.json`) return reponse({ application: "Application" });
    if (url === `${SITE}/blog/`) return etat.blogKo ? reponse("introuvable", 404) : reponse("<h1>Blog</h1>");
    if (url === `${SITE}/showcase/`) return etat.vitrineKo ? reponse("introuvable", 404) : reponse("<a>Créer mon compte</a>");
    if (url === `${SITE}/landing/bien-demarrer.html?profil=parent`) return reponse("<h1>Bien démarrer</h1>");
    if (url === `${SITE}/config.json`) return reponse({ apiUrl: etat.apiUrl ?? API });
    return reponse("introuvable", 404);
  };
  return { f, appels };
}

test("instantané : déploiement courant du Worker et dernier déploiement Pages de production réussi (ni en échec, ni ignoré)", async () => {
  const { f, appels } = faussesApis();
  const cf = clientCloudflare({ jeton: "jeton-test", compte: "compte", fetch: f });
  assert.deepEqual(await prendreInstantane(cf, { worker: "kermiclab-api", projet: "kermiclab" }), {
    worker: { nom: "kermiclab-api", versions: [{ version_id: "v-courante", percentage: 100 }] },
    pages: { projet: "kermiclab", deploiement: "pages-courant" }
  });
  assert.ok(appels.every((a) => a.auth === "Bearer jeton-test" && a.url.startsWith("https://api.cloudflare.com/client/v4/accounts/compte/")));
  assert.match(appels[1].url, /env=production/);
});

test("retour arrière : redéploie les versions du Worker puis restaure Pages", async () => {
  const { f, appels } = faussesApis();
  const cf = clientCloudflare({ jeton: "j", compte: "c", fetch: f });
  const faits = await retablir(cf, {
    worker: { nom: "kermiclab-api", versions: [{ version_id: "v-courante", percentage: 100 }] },
    pages: { projet: "kermiclab", deploiement: "pages-courant" }
  });
  assert.equal(faits.length, 2);
  assert.equal(appels[0].methode, "POST");
  assert.match(appels[0].url, /\/workers\/scripts\/kermiclab-api\/deployments$/);
  assert.deepEqual(appels[0].corps.versions, [{ version_id: "v-courante", percentage: 100 }]);
  assert.equal(appels[0].corps.strategy, "percentage");
  assert.match(appels[1].url, /\/pages\/projects\/kermiclab\/deployments\/pages-courant\/rollback$/);
  assert.deepEqual(await retablir(cf, { worker: null, pages: null }), [], "instantané vide : aucun appel");
});

test("API Cloudflare : une erreur est remontée avec son code, sans le jeton", async () => {
  const cf = clientCloudflare({ jeton: "secret-a-ne-pas-afficher", compte: "c", fetch: faussesApis({ refus: true }).f });
  await assert.rejects(() => retablir(cf, { worker: { nom: "kermiclab-api", versions: [{ version_id: "v", percentage: 100 }] } }),
    (e) => /HTTP 403 \(10000 refusé\)/.test(e.message) && !e.message.includes("secret-a-ne-pas-afficher"));
});

test("test de fumée : réussi quand API, page servie, site et configuration répondent", async () => {
  const { f, appels } = faussesApis();
  assert.deepEqual(await testerFumee({ api: API, site: SITE, fetch: f }), []);
  assert.ok(appels.every((a) => a.methode === "GET"), "lectures seulement : aucun KPI écrit");
  assert.ok(appels.every((a) => a.ua === "kermiclab-test-de-fumee (CI)"), "requêtes identifiées");
  assert.ok(!appels.some((a) => a.url.includes("/api/chat")));
});

test("test de fumée : ressources de la page d'accueil, blog et état de l'IA contrôlés sans appel à un modèle", async () => {
  const { f, appels } = faussesApis();
  const rapport = [];
  let t = 0;
  assert.deepEqual(await testerFumee({ api: API, site: SITE, fetch: f, rapport, horloge: () => (t += 5) }), []);
  assert.deepEqual(rapport.map((l) => l.etape), [
    "API santé", "API catalogue", "API suggestions du chat", "API état de l'IA et du défi", "Page servie", "Site",
    "Ressource app.js", "Ressource style.css", "Configuration du site", "Textes du site", "Blog", "Vitrine", "Landing bien-demarrer"
  ]);
  assert.ok(rapport.every((l) => l.statut === "200" && l.dureeMs === 5 && l.diagnostic === ""));
  assert.ok(appels.some((a) => a.url === `${SITE}/app.js?v=abcdef0123`), "la ressource est demandée avec son empreinte");
  assert.ok(!appels.some((a) => /\/api\/(chat|defi|cahier|support|idee)/.test(a.url)), "aucune route qui écrit ou appelle un modèle");
});

test("test de fumée : rapport par étape (route, statut, durée, diagnostic borné), sans corps de réponse", async () => {
  const { f } = faussesApis({ blogKo: true, appVide: true });
  const rapport = [];
  const echecs = await testerFumee({ api: API, site: SITE, fetch: f, rapport, horloge: () => 0 });
  assert.deepEqual(echecs, ["Ressource app.js : fichier vide", "Blog : HTTP 404"]);
  const texte = rapportFumee(rapport);
  assert.match(texte, /\*\*2 contrôle\(s\) en échec sur 13\.\*\*/);
  assert.match(texte, /\| ❌ \| Blog \| `https:\/\/kermiclab\.pages\.dev\/blog\/` \| 404 \| 0 ms \| HTTP 404 \|/);
  assert.match(texte, /\| ✅ \| API santé \| `https:\/\/kermiclab-api\.kermic\.workers\.dev\/api\/sante` \| 200 \| 0 ms \| — \|/);
  assert.doesNotMatch(texte, /introuvable|export \{\}/, "les corps de réponse ne sont jamais recopiés");
  // Un diagnostic long (réponse inattendue) est borné à 200 caractères.
  const bavard = async (url, init) => (url.endsWith("/api/sante") ? reponse({ ok: false, detail: "x".repeat(1000) }) : f(url, init));
  const long = [];
  await testerFumee({ api: API, site: SITE, fetch: bavard, rapport: long });
  assert.equal(long[0].diagnostic.length, 200);
  assert.match(rapportFumee([{ etape: "a|b", route: "u", statut: "200", dureeMs: 1, diagnostic: "" }]), /a\\\|b/);
  // Une barre oblique inverse est échappée elle aussi : « \| » ne peut pas fermer la cellule.
  const piege = rapportFumee([{ etape: "x", route: "u", statut: "500", dureeMs: 1, diagnostic: "a\\|b" }]);
  assert.ok(piege.includes("| a\\\\\\|b |"), piege);
});

test("test de fumée : chaque échec est nommé", async () => {
  const { f } = faussesApis({ santeKo: true, apiUrl: "https://autre.example" });
  const echecs = await testerFumee({ api: API, site: SITE, fetch: f });
  assert.deepEqual(echecs, ["API santé : HTTP 502", `Configuration du site : apiUrl https://autre.example ≠ ${API}`]);
});

test("test de fumée : reprises le temps de la propagation, puis échec définitif", async () => {
  let n = 0;
  const { f } = faussesApis();
  const instable = async (url, init) => (url.endsWith("/api/sante") && n++ < 2 ? reponse("", 503) : f(url, init));
  const attentes = [];
  assert.deepEqual(await fumeeAvecReprises({ api: API, site: SITE, fetch: instable }, { dormir: async (ms) => attentes.push(ms) }), []);
  assert.equal(attentes.length, 2);
  const toujoursKo = faussesApis({ santeKo: true }).f;
  const echecs = await fumeeAvecReprises({ api: API, site: SITE, fetch: toujoursKo }, { essais: 3, dormir: async () => {} });
  assert.deepEqual(echecs, ["API santé : HTTP 502"]);
});

test("instantané relu : validé strictement avant tout appel (noms attendus, UUID, pourcentages)", () => {
  const attendus = { worker: "kermiclab-api", projet: "kermiclab" };
  const uuid = "023e105f-2a42-4f8b-a1c1-73f6a2a30c0f", uuid2 = "3f1c2b6a-9d4e-4c1a-8b7e-2a5d6c7e8f90";
  const bon = { worker: { nom: "kermiclab-api", versions: [{ version_id: uuid, percentage: 100, extra: "ignoré" }] },
    pages: { projet: "kermiclab", deploiement: uuid2 } };
  assert.deepEqual(validerInstantane(bon, attendus), {
    worker: { nom: "kermiclab-api", versions: [{ version_id: uuid, percentage: 100 }] }, pages: { projet: "kermiclab", deploiement: uuid2 }
  });
  assert.deepEqual(validerInstantane({ worker: null, pages: null }, attendus), { worker: null, pages: null });
  const cas = [
    [{ worker: { ...bon.worker, nom: "autre-worker" } }, /Worker inattendu/],
    [{ worker: { ...bon.worker, nom: "../../zones" } }, /Worker inattendu/],
    [{ worker: { nom: "kermiclab-api", versions: [{ version_id: "pas-un-uuid", percentage: 100 }] } }, /versions du Worker invalides/],
    [{ worker: { nom: "kermiclab-api", versions: [{ version_id: uuid, percentage: 60 }] } }, /versions du Worker invalides/],
    [{ worker: { nom: "kermiclab-api", versions: [] } }, /versions du Worker invalides/],
    [{ pages: { projet: "autre", deploiement: uuid2 } }, /projet Pages inattendu/],
    [{ pages: { projet: "kermiclab", deploiement: "x/../rollback" } }, /identifiant de déploiement Pages invalide/]
  ];
  for (const [instantane, message] of cas) assert.throws(() => validerInstantane(instantane, attendus), message);
});

test("retour (ligne de commande) : instantané reçu par variable d'environnement, validé avant tout appel réseau", async () => {
  const { spawnSync } = await import("node:child_process");
  const lancer = (INSTANTANE) => spawnSync(process.execPath, ["scripts/deploiement.mjs", "retour"], {
    cwd: fileURLToPath(new URL("../..", import.meta.url)), encoding: "utf8",
    // Adresse d'API injoignable : un appel réseau ferait échouer autrement qu'attendu.
    env: { PATH: process.env.PATH, CLOUDFLARE_API_TOKEN: "jeton-test", CLOUDFLARE_ACCOUNT_ID: "compte", ...(INSTANTANE !== undefined && { INSTANTANE }) }
  });
  const absent = lancer(undefined);
  assert.notEqual(absent.status, 0);
  assert.match(absent.stderr, /variable INSTANTANE absente/);
  const piege = lancer(JSON.stringify({ worker: { nom: "../../zones", versions: [] } }));
  assert.notEqual(piege.status, 0);
  assert.match(piege.stderr, /Worker inattendu/);
  assert.doesNotMatch(piege.stderr + piege.stdout, /jeton-test/, "le jeton n'apparaît jamais");
  const vide = lancer(JSON.stringify({ worker: null, pages: null }));
  assert.equal(vide.status, 0, vide.stderr);
  assert.match(vide.stdout, /Instantané vide : rien à rétablir/);
});
