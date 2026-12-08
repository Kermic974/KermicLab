import test from "node:test";
import vm from "node:vm";
import assert from "node:assert/strict";
import { access, mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse } from "parse5";
import { publierLandingPages } from "../../scripts/lib/landing-pages.mjs";

const racine = fileURLToPath(new URL("../../", import.meta.url));
const source = join(racine, "LandingPages");
const checkout = "https://www.kermiclab.online/#compte";
const rendezVous = "https://meet.brevo.com/mickael-kerbidi/kermiclab-appel-etablissements";
const reperes = ["agenda", "discuter", "parcours", "atelier"];
const profils = ["parent", "eleve", "enseignant", "parent-enseignant", "solo", "etablissement"];

function* noeuds(noeud) {
  if (noeud.tagName) yield noeud;
  for (const enfant of noeud.childNodes ?? []) yield* noeuds(enfant);
  if (noeud.content) yield* noeuds(noeud.content);
}

function attribut(noeud, nom) {
  return noeud.attrs?.find(({ name }) => name === nom)?.value;
}

function liens(contenu, attributs = ["href", "src"]) {
  return Array.from(noeuds(parse(contenu))).flatMap((noeud) =>
    attributs.map((nom) => attribut(noeud, nom)).filter((valeur) => valeur !== undefined)
  );
}

async function lire(nom) {
  return readFile(join(source, nom), "utf8");
}

test("les 15 pages sont copiées uniquement sur activation ; les guides restent des sources de campagne", async () => {
  const dist = await mkdtemp(join(tmpdir(), "kermiclab-landing-"));
  try {
    assert.equal(await publierLandingPages(racine, dist), false);
    await assert.rejects(access(join(dist, "LandingPages")), { code: "ENOENT" });
    assert.equal(await publierLandingPages(racine, dist, true), true);
    const cible = join(dist, "LandingPages");
    const fichiers = await readdir(cible, { recursive: true });
    assert.equal(fichiers.filter((p) => p.endsWith(".html")).length, 15);
    assert.ok(!fichiers.some((p) => /\.(?:md|pdf|py)$/i.test(p)));
    assert.ok(fichiers.includes(join("assets", "famille.jpg")));
    for (const nom of ["general", ...profils]) {
      const pdf = await readFile(join(source, "guides", `KermicLab-livre-blanc-${nom}-V4.pdf`));
      assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
    }
  } finally { await rm(dist, { recursive: true, force: true }); }
});

test("liens et fragments valides ; aucune collecte ni intégration de recette", async () => {
  const docs = (await readdir(source)).filter((f) => f.endsWith(".html"));
  const html = Object.fromEntries(await Promise.all(docs.map(async (f) => [f, await lire(f)])));
  const scriptsLocaux = new Set(["offres-cycle.js", "offres-profils.js", "repere-profil.js", "bien-demarrer.js", "confirmation-page.js"]);
  for (const [nom, contenu] of Object.entries(html)) {
    assert.match(contenu, /content="noindex,nofollow"/, nom);
    assert.doesNotMatch(contenu, /sibforms|\.workers\.dev|\.chatgpt\.site/i, nom);
    const elements = Array.from(noeuds(parse(contenu)));
    for (const balise of elements) {
      assert.ok(!["form", "iframe"].includes(balise.tagName), `${nom} : balise interdite ${balise.tagName}`);
      if (balise.tagName === "script") {
        const fichier = attribut(balise, "src");
        assert.ok(scriptsLocaux.has(fichier), `${nom} : script interdit ${fichier ?? "en ligne"}`);
      }
    }
    for (const balise of elements) {
      for (const cle of ["href", "src"]) {
        const lien = attribut(balise, cle);
        if (lien === undefined) continue;
        if (cle === "href" && (lien === checkout || lien === rendezVous)) continue;
        assert.doesNotMatch(lien, /^(?:[a-z][a-z+.-]*:|\/)/i, lien);
        const [chemin, ancre] = lien.split("#");
        const [fichier] = chemin.split("?");
        if (fichier) await access(join(source, fichier));
        if (ancre) assert.ok(html[fichier || nom]?.includes(`id="${ancre}"`), `${nom} : ${lien}`);
      }
    }
  }
  assert.match(html["index.html"], /<fieldset id="livre-inscription" disabled/);
  assert.match(html["index.html"], /Aucune réponse n’est envoyée ici/);
  assert.doesNotMatch(html["index.html"], /action=|type="submit"/);
  assert.match(html["confirmation.html"], /Aucun email n’est envoyé depuis cet aperçu/);
});

test("les six profils, quatre repères et le parcours d’offre sont reliés", async () => {
  const accueil = await lire("index.html");
  assert.ok(accueil.indexOf('id="profils"') < accueil.indexOf('id="approche"'));
  for (const profil of profils) {
    assert.ok(accueil.includes(`href="profil-${profil}.html"`), profil);
    assert.match(await lire(`profil-${profil}.html`), /href="offres\.html(?:[?#][^"]*)?"/);
  }
  for (const repere of reperes) {
    assert.ok(accueil.includes(`href="repere-${repere}.html"`), repere);
    const page = await lire(`repere-${repere}.html`);
    assert.match(page, /href="offres\.html(?:[?#][^"]*)?"/);
    assert.match(page, /repere-profil\.js/);
  }
  const offres = await lire("offres.html");
  assert.ok(!liens(offres, ["href"]).some((lien) => lien === checkout));
  assert.match(offres, /href="bien-demarrer\.html\?offre=parent/);
  assert.match(offres, /id="comparer"/);
  const demarrer = await lire("bien-demarrer.html");
  assert.equal(liens(demarrer, ["href"]).filter((lien) => lien === checkout).length, 1);
  assert.match(demarrer, /rien n’est transmis depuis ce comparatif/);
  assert.ok(liens(await lire("profil-etablissement.html"), ["href"]).some((lien) => lien === rendezVous));
});
test("les trois périodes changent les cartes sans afficher de gain pour le gratuit", async () => {
  const script = await readFile(join(source, "offres-cycle.js"), "utf8");
  const items = [0,99,499,799,2499,2999].map((cents) => {
    const price = { textContent: cents === 0 ? "0 €" : "", append(node) { this.unit = node.textContent; } };
    const saving = { hidden: true };
    return { dataset: { monthCents: String(cents) }, querySelector: (id) => id === ".price" ? price : saving, price, saving };
  });
  const info = {};
  const tabs = { hidden: true, addEventListener(_type, callback) { this.select = (value) => callback({ target: { name: "cycle", checked: true, value } }); } };
  vm.runInNewContext(script, { document: { getElementById: (id) => id === "cycles" ? tabs : info, querySelectorAll: () => items, createElement: () => ({}) } });
  assert.equal(tabs.hidden, false);
  tabs.select("hebdo");
  assert.match(items[1].price.textContent, /^0,50/);
  assert.match(items[3].price.textContent, /^2,66/);
  tabs.select("annuel");
  assert.match(items[3].price.textContent, /^79,90/);
  assert.match(items[3].saving.textContent, /^15,98/);
  assert.equal(items[3].saving.hidden, false);
  assert.equal(items[0].price.textContent, "0 €");
  assert.equal(items[0].saving.hidden, true);
  tabs.select("mensuel");
  assert.match(items[3].price.textContent, /^7,99/);
  assert.equal(items[3].saving.hidden, true);
});

