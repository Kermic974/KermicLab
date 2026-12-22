import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { readdir, readFile } from "node:fs/promises";
import { creerD1Complet } from "../helpers/d1-complet.mjs";
import worker from "../../worker/src/index.js";
import { integrerHtmlLabo } from "../../worker/src/labos-html.js";
import { adresseLabo, lireAdresseLabo, lireSignalLabo, tropheeLabo } from "../../web/labos.js";

const cle = "a".repeat(40);
const origine = "https://www.kermiclab.test";
const html = `<!doctype html><html lang="fr"><head><title>Levier</title></head><body>
<h1>Levier</h1><p id="sortie">Les bras sont de même longueur.</p>
<script>document.getElementById("sortie").dataset.pret = "oui";</script>
</body></html>`;
const entree = {
  id: "levier", categorie: "sciences", nom: "Levier", description: "Compare les bras du levier.",
  quiz: { question: "Les bras ont-ils la même longueur ?", choix: ["Oui", "Non", "Variable"], reponse: 0 },
  html
};

test("les routes, catégories et artefacts issus de l'inventaire concordent", async () => {
  const dist = new URL("../../dist/", import.meta.url);
  const { labs } = JSON.parse(await readFile(new URL("labs.json", dist), "utf8"));
  const redirects = await readFile(new URL("_redirects", dist), "utf8");
  assert.equal(labs.length, 9);
  const fournaise = labs.find(({ id }) => id === "fournaise");
  assert.equal(fournaise?.url, "labs/fournaise/");
  assert.deepEqual(fournaise.defis, ["ecart-sismique", "limite-prevision"]);
  const htmlFournaise = await readFile(new URL("labs/fournaise/index.html", dist), "utf8");
  assert.match(htmlFournaise, /id="sismicite-conclusion"/);
  assert.match(htmlFournaise, /connect-src 'none'/);
  assert.doesNotMatch(htmlFournaise, /<script[^>]+src=/i);
  assert.equal(new Set(labs.map((l) => l.categorie)).size, 4);
  assert.ok(labs.every((l) => l.defis.length >= 2));
  assert.deepEqual((await readdir(new URL("labs/experiences/", dist))).sort(), ["atomes", "marche-ses", "quantique", "titrage"]);
  for (const id of ["titrage-v4", "titrage-v5"]) {
    assert.match(redirects, new RegExp(`/labs/experiences/${id}/ /#labs/titrage 301`));
  }
  for (const labo of labs) {
    const fichier = new URL(labo.url, dist);
    fichier.pathname += "index.html";
    assert.match(await readFile(fichier, "utf8"), /id="kermiclab-pont-labo"/);
  }
});

test("les adresses et les étoiles restent liées à un labo et à ses jalons", () => {
  assert.deepEqual(lireAdresseLabo("#labs/cercle?mode=play"), { id: "cercle", adresse: "#labs/cercle?mode=play" });
  assert.deepEqual(lireAdresseLabo("#labs/atomes?mode=play"), { id: "atomes", adresse: "#labs/atomes" });
  assert.equal(lireAdresseLabo("#labs/../cercle"), null);
  assert.equal(adresseLabo("business-plan", { activite: "boulangerie" }), "#labs/business-plan?activite=boulangerie");
  const labo = { defis: ["a", "b"] };
  const t = (id) => id;
  const debut = tropheeLabo(labo, null, "a", t);
  assert.equal(debut.etoiles, 1);
  assert.equal(debut.badges[0].obtenu, false);
  assert.equal(tropheeLabo(labo, debut, "a", t), null);
  assert.equal(tropheeLabo(labo, debut, "autre", t), null);
  const fin = tropheeLabo(labo, debut, "b", t);
  assert.deepEqual(fin.etat, { v: 1, jalons: ["a", "b"] });
  assert.equal(fin.badges[0].obtenu, true);
  const source = {};
  const message = { source, origin: origine, data: { type: "kermiclab:labo", v: 1, action: "reussite", jalon: "a" } };
  assert.deepEqual(lireSignalLabo(message, source, origine), { action: "reussite", jalon: "a" });
  assert.equal(lireSignalLabo(message, {}, origine), null);
  assert.equal(lireSignalLabo(message, source, "null"), null);
});

test("l'intégrateur distingue le texte, les ressources et le JavaScript dans l'arbre HTML", async () => {
  const fiche = { id: "balance", nom: "Balance", categorie: "sciences" };
  const code = 'const mesure = "Une charge < deux charges";';
  const document = `<!doctype html><!-- Atelier --><!-- Balance --><html lang="fr-FR"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width">
    <script type="application/json" id="kermiclab-meta">{"id":"ancien"}</script>
    <style>body { background: white; }</style>
    </head><body><p>Une référence à &lt;script&gt; dans le cours.</p><script>${code}</script></body></html>`;
  const integration = await integrerHtmlLabo(document, fiche);
  const empreinte = createHash("sha256").update(code).digest("base64");
  assert.ok(integration.csp.includes(`'sha256-${empreinte}'`));
  assert.ok(integration.html.includes(`<script>${code}</script>`));
  assert.match(integration.html, /<meta name="viewport" content="width=device-width">/);
  assert.equal(integration.html.split('name="viewport"').length, 2);
  assert.equal(integration.html.split('id="kermiclab-meta"').length, 2);
  assert.match(integration.texte, /référence à <script> dans le cours/);
  assert.doesNotMatch(integration.texte, /const mesure|background: white/);
  const avecRessource = document.replace("<p>", '<p style="background-image:url(illustration.svg)">');
  assert.deepEqual(await integrerHtmlLabo(avecRessource, fiche), { erreur: "labo-html-ressource" });
});

test("import, aperçu isolé, publication puis retrait par le back-office", async () => {
  const DB = creerD1Complet();
  const env = { DB, BACKOFFICE_JETON: cle, ORIGINES_AUTORISEES: origine };
  const appel = (chemin, { method = "GET", data, admin = false } = {}) => worker.fetch(new Request(`https://api.kermiclab.test/api/${chemin}`, {
    method, headers: { origin: origine, ...(admin && { authorization: `Bearer ${cle}` }), ...(data && { "content-type": "application/json" }) },
    body: data ? JSON.stringify(data) : undefined
  }), env, { waitUntil() {} });
  const importer = (data) => appel("admin/labos", { method: "POST", data, admin: true });
  const rendreVisible = (revision, publie) => appel("admin/labos/levier", { method: "PUT", data: { revision, publie }, admin: true });
  try {
    assert.equal((await appel("admin/labos", { method: "POST", data: entree })).status, 401);
    assert.deepEqual(await (await appel("labos")).json(), { labs: [] });
    for (const id of ["cercle", "titrage-v5", "mini-cercle"]) {
      assert.equal((await importer({ ...entree, id })).status, 400);
    }
    const externe = html.replace("</head>", '<link rel="stylesheet" href="style.css"></head>');
    assert.equal((await importer({ ...entree, html: externe })).status, 400);
    const donnees = html.replace("Levier</h1>", "contact@example.org</h1>");
    assert.equal((await importer({ ...entree, html: donnees })).status, 400);
    assert.equal((await importer({ ...entree, html: "a".repeat(512 * 1024 + 1) })).status, 413);
    const brouillon = await importer(entree);
    assert.equal(brouillon.status, 201);
    const { revision: premiereRevision } = await brouillon.json();
    assert.equal((await appel("labos/levier")).status, 404);
    const apercu = await appel(`labos/apercu/${premiereRevision}`);
    assert.equal(apercu.status, 200);
    assert.match(apercu.headers.get("content-security-policy"), /sandbox allow-scripts allow-downloads; frame-ancestors 'self' https:\/\/www\.kermiclab\.test$/);
    assert.match(await apercu.text(), /name="viewport".*id="kermiclab-meta"/s);
    const remplacement = await importer({ ...entree, description: "Fais varier la longueur des bras." });
    const { revision } = await remplacement.json();
    assert.notEqual(revision, premiereRevision);
    assert.equal((await rendreVisible(premiereRevision, true)).status, 409);
    assert.equal((await appel(`labos/apercu/${premiereRevision}`)).status, 404);
    assert.equal((await rendreVisible(revision, true)).status, 200);
    assert.equal((await appel("labos/levier")).status, 200);
    const { labs } = await (await appel("labos")).json();
    assert.equal(labs[0].description, "Fais varier la longueur des bras.");
    assert.equal(labs[0].revision, undefined);
    assert.equal(labs[0].html, undefined);
    assert.equal((await importer(entree)).status, 409);
    assert.equal((await rendreVisible(revision, false)).status, 200);
    assert.deepEqual(await (await appel("labos")).json(), { labs: [] });
    assert.equal((await appel("labos/levier")).status, 404);
    assert.ok(DB.sqlite.prepare("SELECT action, cible FROM journal_admin").all().every((ligne) => ligne.cible === "levier"));
  } finally { DB.sqlite.close(); }
});
