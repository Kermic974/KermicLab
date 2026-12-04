import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { configurationPublique } from "../../worker/src/configuration.js";

// require() respecte NODE_PATH (Playwright préinstallé globalement) ; en CI il est installé par le workflow.
const { chromium } = createRequire(import.meta.url)("playwright");

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp" };

/** Petit serveur statique pour les tests de rendu. */
export async function servir(dossier, { headers = {} } = {}) {
  dossier = path.resolve(dossier);
  const serveur = createServer(async (req, res) => {
    const chemin = path.join(dossier, decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/\/$/, "/index.html"));
    const relatif = path.relative(dossier, chemin);
    if (path.isAbsolute(relatif) || relatif === ".." || relatif.startsWith(".." + path.sep)) { res.writeHead(403).end(); return; }
    try {
      const contenu = await readFile(chemin);
      res.writeHead(200, { "content-type": TYPES[path.extname(chemin)] ?? "application/octet-stream", ...headers }).end(contenu);
    } catch { res.writeHead(404).end("introuvable"); }
  });
  await new Promise((ok) => serveur.listen(0, "127.0.0.1", ok));
  return { url: `http://127.0.0.1:${serveur.address().port}`, fermer: () => new Promise((ok) => serveur.close(ok)) };
}

export async function navigateur() {
  return chromium.launch();
}

/** Ouvre une page en collectant les erreurs console (dont violations CSP). */
export async function ouvrir(nav, url, options = {}) {
  const { audience = "refuse", ...optionsContexte } = options;
  const contexte = await nav.newContext(optionsContexte);
  const page = await contexte.newPage();
  // Mesure d'audience Cloudflare : neutralisée dans les tests (pas de réseau, pas de comptage).
  await page.route("https://static.cloudflareinsights.com/**", (r) => r.fulfill({ contentType: "text/javascript", body: "" }));
  // Google Analytics (ADR 0027) : jamais joint dans les tests. Le bandeau de consentement est écarté par un refus
  // déjà enregistré, sauf pour le test qui le vérifie (`options.audience === null`).
  await page.route(/^https:\/\/[^/]*(googletagmanager|google-analytics|analytics\.google)\.com\//, (r) => r.fulfill({ contentType: "text/javascript", body: "" }));
  if (audience !== null) await contexte.addInitScript((choix) => { try { localStorage.setItem("kermiclab_audience", choix); } catch { /* stockage indisponible */ } }, audience);
  // Charte graphique (ADR 0026) : charte d'origine par défaut ; un test peut redéfinir cette route après coup.
  await page.route(/\/api\/theme$/, (r) => r.fulfill({
    contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ theme: { id: "indigo" } })
  }));
  // Parcours publiés depuis le back-office : aucun par défaut ; un test peut redéfinir cette route après coup.
  await page.route(/\/api\/parcours$/, (r) => r.fulfill({
    contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ parcours: [] })
  }));
  await page.route(/\/api\/labos$/, (r) => r.fulfill({
    contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ labs: [] })
  }));
  const erreurs = [];
  page.on("console", (m) => { if (m.type() === "error") erreurs.push(m.text()); });
  page.on("pageerror", (e) => erreurs.push(e.message));
  return { page, contexte, erreurs };
}

export const racine = fileURLToPath(new URL("../..", import.meta.url));

/**
 * Capture d'écran pour la documentation, uniquement si KERMICLAB_CAPTURES désigne un dossier
 * (`npm run test:captures`, et la CI qui publie l'artefact « captures ») : sinon, aucun coût.
 * Les noms sont normalisés (lettres, chiffres, tirets) ; un même nom écrase la capture précédente.
 */
export async function capturer(page, nom, { pleinePage = false } = {}) {
  const dossier = process.env.KERMICLAB_CAPTURES;
  if (!dossier) return null;
  const fichier = String(nom).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const chemin = path.resolve(racine, dossier, `${fichier}.png`);
  await page.waitForTimeout(250); // fin des animations d'apparition
  await page.screenshot({ path: chemin, fullPage: pleinePage, animations: "disabled" });
  return chemin;
}

/** Simule le Worker kermiclab-api (API et maquettes) à l'adresse configurée dans dist/config.json. */
/** Lot de défis tel que le renvoie `/api/defi` (ADR 0018) ; `n` défis valides, la page complète avec sa banque. */
export function defisIa(api, n = 5) {
  return Array.from({ length: n }, (_, i) => ({
    notion: i % 2 ? "fractions" : "pythagore", titre: i % 2 ? "Les fractions" : "Le théorème de Pythagore",
    format: i === 1 ? "vrai-faux" : "qcm", enonce: `Défi inédit ${i + 1} ?`,
    choix: i === 1 ? ["Vrai", "Faux"] : [`Réponse A${i + 1}`, `Réponse B${i + 1}`, `Réponse C${i + 1}`],
    bonne: i === 1 ? 0 : 2, explication: `Explication ${i + 1}.`,
    url: `${api}/maquettes/${i % 2 ? "fractions" : "pythagore"}?lang=fr`
  }));
}

export async function simulerApiKermiclab(page, { origine, api, htmlMaquette, jeux = false, llmActif = true, defi = null, cahier = null, lia = false }) {
  const requetes = [];
  await page.route(`${api}/auth/me`, (route) => route.fulfill({
    contentType: "application/json",
    headers: {
      "access-control-allow-origin": origine,
      "access-control-allow-credentials": "true"
    },
    body: JSON.stringify({ connecte: false })
  }));
  await page.route(`${api}/maquettes/**`, (route) => route.fulfill({ contentType: "text/html", body: htmlMaquette }));
  await page.route(`${api}/api/llm/status`, (route) => route.fulfill({
    contentType: "application/json", headers: { "access-control-allow-origin": "*" },
    body: JSON.stringify({
      actif: llmActif, defi: { ia: llmActif, generationsParJour: 3 }, cahiers: { ia: llmActif, generationsParJour: 2 },
      skills: { tuteur: llmActif, "cadrage-idee": llmActif, "defi-express": llmActif, "constructeur-cahier": llmActif },
      // Lia et les agents (ADR 0049/0050) : ouverts seulement si le test le demande.
      ...(lia ? { lia: { ia: true, agents: ["metiers", "orientation", "conseiller-dys", "epi", "tuteur-labs"], consultations: 2 } } : {}),
      configuration: configurationPublique({ LLM_ACTIF: String(llmActif), DEFI_GENERATIONS_JOUR: "3" })
    })
  }));
  await page.route(`${api}/api/defi`, async (route) => {
    const corps = route.request().postDataJSON();
    requetes.push({ defi: corps });
    const reponse = defi ? defi(corps) : { source: "banque", raison: "ia-inactive", defis: [], quota: { limite: 3, utilisees: 0, restantes: 3 } };
    return route.fulfill({
      contentType: "application/json",
      headers: { "access-control-allow-origin": origine, "access-control-allow-credentials": "true" },
      body: JSON.stringify(reponse)
    });
  });
  await page.route(`${api}/api/cahier`, async (route) => {
    const corps = route.request().postDataJSON();
    requetes.push({ cahier: corps });
    const reponse = cahier ? cahier(corps) : { source: "aucune", raison: "ia-inactive", cahier: null, quota: { limite: 2, utilisees: 0, restantes: 2 } };
    return route.fulfill({
      contentType: "application/json",
      headers: { "access-control-allow-origin": origine, "access-control-allow-credentials": "true" },
      body: JSON.stringify(reponse)
    });
  });
  await page.route(`${api}/api/relectures/statut**`, (route) => route.fulfill({
    contentType: "application/json",
    headers: { "access-control-allow-origin": origine },
    body: JSON.stringify({ notion_id: "pythagore", statut: "non-relue", grille: "v1", date: null, code: null, decision: null, version: null })
  }));
  await page.route(`${api}/api/suggestions**`, (route) => route.fulfill({
    contentType: "application/json", headers: { "access-control-allow-origin": "*" },
    body: JSON.stringify({ suggestions: ["C'est quoi le sinus ?", "Je ne comprends pas les radians"] })
  }));
  await page.route(`${api}/api/catalogue`, (route) => route.fulfill({
    contentType: "application/json", headers: { "access-control-allow-origin": "*" },
    body: JSON.stringify({ notions: [
      { id: "fractions", titre: "Les fractions", version: "1.0.0", niveau: "college" },
      { id: "pythagore", titre: "Le théorème de Pythagore", version: "1.0.0", niveau: "college", niveaux: ["cycle-4"], prerequis: ["fractions"] },
      { id: "trigo-cercle", titre: "Le cercle trigonométrique", version: "1.0.0", niveau: "seconde" },
      { id: "derivation", titre: "La dérivation", version: "1.0.0", niveau: "premiere" },
      { id: "electricite", titre: "Circuits électriques et loi d'Ohm", version: "1.0.0", niveau: "college", matiere: "physique-chimie" },
      { id: "art", titre: "L'art", version: "1.0.0", niveau: "terminale", matiere: "philosophie" },
      ...(Array.isArray(jeux) ? jeux : jeux ? [{ id: "echecs", titre: "Les échecs", version: "1.0.0", niveau: "autres", matiere: "jeux" }] : [])
    ].map((n) => ({ matiere: "mathematiques", ...n })) })
  }));
  await page.route(`${api}/api/chat`, async (route) => {
    const corps = route.request().postDataJSON();
    requetes.push(corps);
    const sinus = /sinus|sine/i.test(corps.message);
    return route.fulfill({
      contentType: "application/json",
      headers: { "access-control-allow-origin": origine, "access-control-allow-credentials": "true" },
      body: JSON.stringify(sinus
        ? { type: "maquette", texte: "Voici la page.", suggestions: ["Que vaut sin(30°) ?"], maquette: { id: "trigo-cercle", titre: "Le cercle trigonométrique", version: "1.0.0", langue: "fr", url: `${api}/maquettes/trigo-cercle?lang=fr` } }
        : /volcan/i.test(corps.message)
          ? { type: "hors-catalogue", texte: "Pas encore de page.", suggestions: ["C'est quoi le sinus ?"] }
          : { type: "reponse", texte: "Réponse simple." })
    });
  });
  return requetes;
}

/**
 * Ordre de navigation « raccourcis » (web/config.json, clé navigation) : la disposition d'avant « Mon tableau de bord »,
 * avec Profil et les entrées liées au rôle (Ma famille, Contributions, Professeur) directement dans les barres.
 * Sert aux tests de ces raccourcis et prouve que l'ordre se règle par la configuration.
 */
export const NAVIGATION_RACCOURCIS = ["accueil", "education", "labs", "jeux", "progression", "profil", "famille", "contributions", "suivi", "classes", "eleves"];

/** Sert config.json avec des clés surchargées (ex. { navigation: NAVIGATION_RACCOURCIS }). */
export async function surchargerConfig(page, origine, surcharge) {
  const base = JSON.parse(await readFile(`${racine}dist/config.json`, "utf8"));
  await page.route(`${origine}/config.json`, (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify({ ...base, ...surcharge }) }));
}
