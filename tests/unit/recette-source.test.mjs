import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { BINAIRES, MARQUEUR_HOTE, MARQUEUR_PROPRIETAIRE, decouper, estTexte, rangement, sha256 } from "../../worker/recette/importer.mjs";
import { comparer, construire } from "../../worker/recette/construire.mjs";

// Source versionnée de la recette de référence (worker/recette/README.md).
const dossier = fileURLToPath(new URL("../../worker/recette/", import.meta.url));
const racine = join(dossier, "../..");
const manifeste = JSON.parse(readFileSync(join(dossier, "manifeste.json"), "utf8"));
const fichiers = [];
const parcourir = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) parcourir(p); else fichiers.push(p); } };
parcourir(dossier);

test("le manifeste décrit une version importée et des fichiers présents", () => {
  assert.match(manifeste.source.version, /^[0-9a-f-]{36}$/);
  assert.match(manifeste.source.empreinte, /^[0-9a-f]{64}$/);
  for (const { fichier } of Object.values(manifeste.parties)) assert.ok(existsSync(join(dossier, fichier)), fichier);
  const chemins = new Set();
  for (const r of manifeste.ressources) {
    assert.ok(!chemins.has(r.chemin), `chemin servi en double : ${r.chemin}`); chemins.add(r.chemin);
    assert.ok(Boolean(r.fichier) !== Boolean(r.depot), `${r.chemin} : soit un fichier de recette, soit une ressource du dépôt`);
    if (r.fichier) { assert.equal(r.fichier, rangement(r.chemin)); assert.ok(existsSync(join(dossier, r.fichier)), r.fichier); }
    else assert.match(r.depot, /^dist\//);
  }
});

test("ni l'adresse du propriétaire ni l'hôte de la préproduction ne sont versionnés", () => {
  for (const f of fichiers) {
    const t = readFileSync(f, "utf8");
    assert.doesNotMatch(t, /kermiclab-(?:lia-recette(?:-claude)?|preprod|recette)\.kermic\.workers\.dev/, relative(racine, f));
    assert.doesNotMatch(t, /kermic974@|@gmail\.com|cloudflareaccess\.com/, relative(racine, f));
    assert.doesNotMatch(t, /\b(sub|acct|cus)_[A-Za-z0-9]{14,}\b|\b(sk|rk)_(test|live)_[A-Za-z0-9]+/, relative(racine, f) + " : identifiant ou clé Stripe");
  }
  const colle = readFileSync(join(dossier, manifeste.parties.colle.fichier), "utf8");
  assert.ok(colle.includes(`var V8="${MARQUEUR_HOTE}"`));
  // Contrôle du propriétaire : dans la colle d'origine, ou dans accesRecetteAutorise() après le correctif acces-jeton-service.
  const recette = readFileSync(join(dossier, manifeste.parties.recette.fichier), "utf8");
  assert.ok(colle.includes(`!=="${MARQUEUR_PROPRIETAIRE}"`) || (colle.includes("!(await accesRecetteAutorise(e,t))") && recette.includes(`=== "${MARQUEUR_PROPRIETAIRE}"`)));
});

test("les images et polices sont versionnées telles quelles, sans marqueurs", () => {
  assert.equal(estTexte(Buffer.from("<p>é</p>")), true);
  assert.equal(estTexte(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46])), false);
  for (const r of manifeste.ressources.filter((x) => x.binaire)) {
    assert.match(r.type, BINAIRES, r.chemin);
    assert.ok(r.fichier, `${r.chemin} : une ressource binaire est un fichier de recette`);
    assert.equal(sha256(readFileSync(join(dossier, r.fichier))), r.sha256, r.fichier);
  }
});

test("la découpe sépare application, ressources, colle et code de recette", () => {
  const entree = (chemin, texte) => `"${chemin}":["text/html; charset=utf-8","${gzipSync(Buffer.from(texte)).toString("base64")}"]`;
  const module = "var a=1;var K2={" + entree("/page", "<p>un</p>") + "," + entree("/x/app.js", "x()") +
    '},Y2={commit:"0"};var V8="hote.exemple";let LEe={};export{LEe as default};\nfunction recette(){}\n';
  const p = decouper(module);
  assert.equal(p.application, "var a=1;var K2={");
  assert.ok(p.colle.startsWith("},Y2=") && p.colle.endsWith("export{LEe as default};"));
  assert.equal(p.recette, "\nfunction recette(){}\n");
  assert.deepEqual(p.ressources.map((r) => [r.chemin, r.contenu.toString()]), [["/page", "<p>un</p>"], ["/x/app.js", "x()"]]);
  assert.equal(rangement("/page"), "ressources/page/index.html");
  assert.equal(rangement("/x/app.js"), "ressources/x/app.js");
  assert.throws(() => decouper("var x=1;"), /Structure du module inattendue/);
});

test("la construction réinjecte l'hôte et le propriétaire et reste équivalente à elle-même", { skip: !existsSync(join(racine, "dist/index.html")) && "dist/ absent : lancer npm run build" }, () => {
  const options = { hote: "recette.exemple.workers.dev", proprietaire: "proprietaire@example.org" };
  const r = construire(options);
  assert.ok(!r.module.includes(MARQUEUR_HOTE) && !r.module.includes(MARQUEUR_PROPRIETAIRE));
  assert.ok(r.module.includes('var V8="recette.exemple.workers.dev"'));
  assert.ok(!r.module.includes("function servirComptePilote("), "aucun compte pilote sans activation");
  const pilote = construire({ ...options, comptePilote: "recette" });
  assert.ok(pilote.module.includes('servirComptePilote(e,n,r,t,J2,EE,{...{hote:V8,mode:"recette"},lectureSessionCompteQA:lecturesSessionCompteQA.has(e)})'));
  assert.ok(pilote.module.includes('kermiclab-compte-pilote'));

  const proprietaires = manifeste.ressources.filter((x) => x.fichier).map((x) => x.fichier).concat(Object.values(manifeste.parties).map((x) => x.fichier));
  for (const f of r.modifies) assert.ok(proprietaires.includes(f), f);
  const servies = new Map(decouper(r.module).ressources.map((x) => [x.chemin, x.contenu]));
  assert.equal(servies.size, manifeste.ressources.length);
  for (const x of manifeste.ressources.filter((y) => y.binaire)) assert.ok(servies.get(x.chemin).equals(readFileSync(join(dossier, x.fichier))), `${x.chemin} reconstruite à l'octet près`);
  assert.deepEqual(comparer(r.module, construire(options).module), []);
  assert.deepEqual(decouper(r.module).ressources, decouper(pilote.module).ressources,
    "les mêmes fichiers ne prouvent pas la parité du Worker");
  assert.ok(comparer(r.module, pilote.module).includes("colle"),
    "la comparaison doit refuser un écart de code même si les fichiers sont identiques");

  assert.equal(r.empreinte, sha256(Buffer.from(r.module, "utf8")));
  assert.throws(() => construire({ ...options, proprietaire: "" }), /PROPRIETAIRE_RECETTE/);
});

test("un chemin de ressource ne peut pas sortir de worker/recette à l'import", () => {
  assert.equal(rangement("/maquette-parcours/agenda"), "ressources/maquette-parcours/agenda/index.html");
  assert.equal(rangement("/maquette-parcours/bureau-cahiers.js"), "ressources/maquette-parcours/bureau-cahiers.js");
  for (const piege of ["/../.github/workflows/x.yml", "/maquette/../../package.json", "/a\\b.js", "relatif/a.js", "/a b.js", "/./a.js", "/a/%2e%2e/b"])
    assert.throws(() => rangement(piege), /Chemin de ressource refusé/, piege);
});

test("pré-prod et recette partagent les mêmes fichiers et le même code hors paramètres de cible", {
  skip: !existsSync(join(racine, "dist/index.html")) && "dist/ absent : lancer npm run build",
}, () => {
  const fabriquer = (mode) => {
    const hote = `${mode}.exemple.workers.dev`;
    const r = construire({ hote, proprietaire: "proprietaire@example.org", comptePilote: mode });
    assert.deepEqual(r.derives, []);
    const d = decouper(r.module);
    const normaliser = (t) => t.replaceAll(hote, "__HOTE_TEST__")
      .replaceAll(`{hote:V8,mode:"${mode}"}`, "{hote:V8,mode:__MODE_TEST__}");
    const commun = {
      application: normaliser(d.application),
      colle: normaliser(d.colle),
      recette: normaliser(d.recette),
      ressources: d.ressources.map(({ chemin, type, contenu }) =>
        [chemin, type, estTexte(contenu) ? sha256(Buffer.from(normaliser(contenu.toString("utf8")))) : sha256(contenu)]),
    };
    return { commun, d };
  };
  const recette = fabriquer("recette"), preprod = fabriquer("preprod");
  assert.deepEqual(recette.commun, preprod.commun);
  const lab = manifeste.ressources.find((r) => r.chemin === "/maquette-parcours/contenu-remediation-tdah.html");
  assert.equal(lab.depot, "dist/labs/remediation-tdah/index.html");
  assert.equal(sha256(recette.d.ressources.find((r) => r.chemin === lab.chemin).contenu), lab.sha256);
  for (const cible of ["dist/app.js", lab.depot]) {
    assert.throws(() => construire({
      hote: "recette.exemple.workers.dev", proprietaire: "proprietaire@example.org",
      lire: (chemin) => chemin === join(racine, cible) ? Buffer.from("ressource locale différente") : readFileSync(chemin),
    }), /Ressources du dépôt modifiées/);
  }
});
