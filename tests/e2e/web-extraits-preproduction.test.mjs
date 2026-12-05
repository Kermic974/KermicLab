import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import preproduction from "../../scripts/lib/web-extraits-preproduction.mjs";
import { creerD1Complet } from "../helpers/d1-complet.mjs";
import { navigateur, capturer } from "./outils.mjs";

const TYPES = { html: "text/html", css: "text/css", js: "text/javascript", json: "application/json", svg: "image/svg+xml", webp: "image/webp", png: "image/png" };

let numeroScenario = 0;

async function serveurRecette(t) {
  // Le serveur local simule un client distinct par scénario (plage de documentation RFC 5737).
  // Lia et le professeur partagent toujours le même limiteur au sein d’un scénario.
  const ipRecette = `192.0.2.${++numeroScenario}`;
  const DB = creerD1Complet();
  DB.sqlite.exec(await readFile(new URL("../../scripts/lib/web-extraits-preproduction.sql", import.meta.url), "utf8"));
  const appels = [];
  const dossier = process.env.KERMICLAB_RECETTE03_PAQUET;
  const paquet = dossier ? (await import(pathToFileURL(resolve(dossier, "recette-03.worker.mjs")).href)).default : null;
  const valeurs = dossier ? new Map((await readFile(resolve(dossier, "recette-03.valeurs.ndjson"), "utf8"))
    .trim().split("\n").map((ligne) => { const { key, value } = JSON.parse(ligne); return [key, value]; })) : null;
  let origine;
  const attentes = new Set();
  const serveur = createServer(async (req, res) => {
    try {
      const u = new URL(req.url, origine);
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = chunks.length ? Buffer.concat(chunks).toString() : undefined;
      const headers = new Headers(req.headers);
      headers.set("cf-connecting-ip", ipRecette);
      const r = new Request(u, { method: req.method, headers, ...(body ? { body } : {}) });
      const autorise = req.headers.cookie?.split(/;\s*/).includes("recette_access=fictif");
      if (body && ["/api/lia", "/api/equipe-professorale"].includes(u.pathname)) appels.push({ chemin: u.pathname, corps: JSON.parse(body), autorise });
      const ASSETS = { async fetch() {
        if (!/^\/[A-Za-z0-9._/-]*$/.test(u.pathname) || u.pathname.split("/").includes("..")) return new Response(null, { status: 404 });
        const relatif = u.pathname === "/" ? "index.html" : u.pathname.slice(1);
        try {
          let contenu = await readFile(new URL(`../../dist/${relatif}`, import.meta.url));
          if (relatif === "index.html") contenu = contenu.toString().replace(/^.*static\.cloudflareinsights\.com.*$/m, "");
          return new Response(contenu, { headers: { "content-type": TYPES[relatif.split(".").at(-1)] ?? "application/octet-stream" } });
        } catch { return new Response(null, { status: 404 }); }
      } };
      const ctx = { access: { async getIdentity() { return autorise ? { email: "proprietaire@example.test" } : null; } },
        waitUntil(p) { const a=Promise.resolve(p).catch(() => {}); attentes.add(a); void a.finally(() => attentes.delete(a)); } };
      const reponse = await (paquet ?? preproduction).fetch(r, { DB, ASSETS, ...(valeurs ? { ACTIFS: { get: async (k) => valeurs.get(k) ?? null } } : {}), ORIGINE_RECETTE: origine, PROPRIETAIRE_RECETTE: "proprietaire@example.test",
        EXPIRE_RECETTE_MS: Date.now() + 60000 }, ctx);
      res.writeHead(reponse.status, Object.fromEntries(reponse.headers));
      res.end(Buffer.from(await reponse.arrayBuffer()));
    } catch { res.writeHead(500).end(); }
  });
  await new Promise((ok) => serveur.listen(0, "127.0.0.1", ok));
  origine = `http://127.0.0.1:${serveur.address().port}`;
  t.after(async () => { await new Promise((ok) => serveur.close(ok)); await Promise.all(attentes); DB.sqlite.close(); });
  return { origine, appels, DB };
}

const valeursFictives = new Set([
  "Atelier de partage", "Éditeur fictif", "https://sources-recette.example.org/fractions",
  "On peut représenter un huitième avec une part sur huit.",
  "Extrait fictif : huit parts égales représentent huit huitièmes.",
]);

function contientDonneeDeSource(v) {
  if (typeof v === "string") return valeursFictives.has(v);
  return v !== null && typeof v === "object" &&
    (Object.hasOwn(v, "complementV2") || Object.values(v).some(contientDonneeDeSource));
}

function verifierNonConservation(traces) {
  for (const trace of traces) {
    let valeur = trace;
    try { valeur = JSON.parse(trace); } catch { /* certaines préférences sont du texte brut */ }
    assert.equal(contientDonneeDeSource(valeur), false, "aucune donnée de source fictive ne doit être conservée");
  }
}

function absentPartout(v) {
  if (!v || typeof v !== "object") return true;
  return !Object.hasOwn(v, "complementV2") && !Object.hasOwn(v, "citations") && Object.values(v).every(absentPartout);
}

test("recette 03 : refus d’accès sur le HTML, les ressources et l’API sans identité", async (t) => {
  const { origine } = await serveurRecette(t);
  for (const chemin of ["/", "/app.js", "/recette", "/api/catalogue"]) assert.equal((await fetch(origine + chemin)).status, 403);
  const navigateurSimule = { cookie: "recette_access=fictif", "sec-fetch-site": "cross-site", origin: "https://autre.example.test",
    "content-type": "application/json" };
  assert.equal((await fetch(origine + "/recette/session", {method:"POST", headers:navigateurSimule, body:'{"cas":"autorise"}'})).status, 403);
});

for (const cas of ["autorise", "sans-accord", "agent-interdit", "revocation", "citation-invalide", "indisponible"]) {
  test(`recette 03 intégrée : ${cas}, Lia et professeur, sans interception des réponses API`, { timeout: 90000 }, async (t) => {
    const { origine, appels, DB } = await serveurRecette(t);
    const nav = await navigateur();
    t.after(() => nav.close());
    for (const agent of ["lia", "professeur"]) {
      const mobile = agent === "professeur" && cas === "autorise";
      const contexte = await nav.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 }, locale: "fr-FR", isMobile: mobile, hasTouch: mobile });
      const externes = [];
      await contexte.route("**/*", (route) => {
        if (new URL(route.request().url()).origin === origine) return route.continue();
        externes.push(route.request().url()); return route.abort();
      });
      await contexte.addCookies([{ name: "recette_access", value: "fictif", url: origine }]);
      const page = await contexte.newPage();
      const incidents = [];
      page.on("pageerror", (e) => incidents.push(e.message));
      await page.goto(origine + "/recette");
      await page.getByLabel("Scénario de recette").selectOption(cas);
      await page.getByRole("button", { name: "Ouvrir l’interface de recette" }).click();
      await page.waitForURL(/#conversations$/);
      await page.waitForLoadState("networkidle");
      const champ = page.locator("#question-accueil");
      const api = agent === "lia" ? "/api/lia" : "/api/equipe-professorale";
      const envoi = async (texte) => {
        const attente = page.waitForResponse((r) => new URL(r.url()).pathname === api && r.request().method() === "POST");
        if (agent === "lia") { await champ.fill(texte); await champ.press("Enter"); }
        else {
          const fiche = page.locator("#equipe-fiche");
          await fiche.getByLabel("Ta question au professeur").fill(texte);
          await fiche.getByRole("button", { name: "Envoyer", exact: true }).click();
        }
        const r = await attente;
        assert.equal(r.status(), 200);
        return r.json();
      };
      if (agent === "professeur") {
        await champ.fill("Les fractions"); await champ.press("Enter");
        const ficheNotion = page.locator('#fil [data-maquette="fractions"]').first();
        await ficheNotion.waitFor();
        await page.locator("[data-nav=education]:visible").first().click();
        const section = page.locator("#equipe-professorale");
        await section.getByRole("button", { name: /Collège/ }).click();
        await section.locator('[data-professeur="prof-college-maths"]').click();
        await page.locator("#equipe-fiche").getByRole("heading", { name: "Pose ta question" }).waitFor();
      }
      const attendu = agent === "lia" ? /Commence par partager une unité/ : /numérateur/;
      const fil = agent === "lia" ? page.locator("#fil") : page.locator("#equipe-fiche");
      if (agent === "lia") {
        const cours = await envoi("@maths explique-moi les fractions");
        await fil.getByText(attendu).first().waitFor();
        assert.equal(appels.at(-1)?.corps.rechercheWeb, false, "une question ordinaire ne demande pas le Web");
        assert.equal(cours.complementV2, undefined);
        assert.equal(cours.sourcesWeb, undefined);
      }
      const result = await envoi(agent === "lia" ? "@maths Enrichis le sujet des fractions avec Brave." : "Comment comprendre les fractions ?");
      const message = agent === "lia" ? fil.locator(".reponse-recherche-web") : fil;
      if (agent === "lia") {
        assert.equal(appels.at(-1)?.corps.rechercheWeb, true, "seule la demande explicite active l’enrichissement");
        assert.equal(result.type, "recherche-web");
        assert.deepEqual(result.destinataires?.consultes, [], "le skill ne consulte aucun professeur");
        assert.deepEqual(result.destinataires?.encadrementWeb, ["prof-college-maths"]);
        assert.deepEqual(result.sourcesWeb, [], "aucun index Brave n’est lié à cette recette");
        await message.waitFor();
      } else {
        await fil.getByText(attendu).first().waitFor();
        assert.equal(result.sourcesWeb, undefined);
      }
      const bloc = message.getByRole("region", { name: "Complément avec sources citées" });
      assert.equal(Boolean(result.complementV2), cas === "autorise", `${cas}/${agent}`);
      if (cas === "autorise") {
        await bloc.waitFor();
        assert.match(await bloc.innerText(), /Atelier de partage[\s\S]*Éditeur fictif/);
        assert.equal(await bloc.locator("a").count(), 0);
        await capturer(page, `recette-03-${agent}-autorise`);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        const traces = await page.evaluate(() => [...Object.values(sessionStorage), ...Object.values(localStorage)]);
        verifierNonConservation(traces);
        await page.reload();
        await page.waitForLoadState("networkidle");
        assert.equal(await page.locator(".complement-web-v2").count(), 0, "le rechargement ne restaure aucune citation");
      } else {
        assert.equal(await bloc.count(), 0);
        if (cas === "revocation") assert.equal(DB.sqlite.prepare("SELECT count(*) AS n FROM familles_liens WHERE recherche_web=0").get().n, agent === "lia" ? 1 : 2);
      }
      assert.equal(appels.at(-1)?.autorise, true, "cookie de même origine sur la vraie requête");
      assert.ok(absentPartout(appels.at(-1)?.corps));
      assert.deepEqual(externes, []);
      assert.deepEqual(incidents, []);
      await contexte.close();
    }
    const textes = DB.toutLeTexte().filter(({ table }) => table !== "web_research_listes").map(({ valeur }) => valeur);
    verifierNonConservation(textes);
  });
}
