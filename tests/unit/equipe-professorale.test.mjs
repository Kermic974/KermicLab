// Équipe professorale (ADR 0047, phase 0) : fiches du dépôt, cohérence, périmètre déterministe et page /equipe.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  couvre, etapeDe, intitule, lienProfesseur, mentionImage, professeurDeLAdresse, professeurDeLaNotion, notionsDuProfesseur, professeursDeLaClasse, publier, sectionEquipeHtml, verifierFiches
} from "../../web/equipe-professorale.js";
import { controlerEquipe, lireFiches } from "../../scripts/check-equipe.mjs";

const fiches = (await lireFiches()).map((l) => l.fiche);
const donnees = publier(fiches);
const textes = JSON.parse(await readFile(new URL("../../web/i18n/fr.json", import.meta.url), "utf8"));
const prof = (id) => donnees.professeurs.find((p) => p.id === id);

test("check:equipe : les 22 fiches du dépôt sont valides", async () => {
  const { fiches: n, erreurs } = await controlerEquipe();
  assert.equal(n, 22);
  assert.deepEqual(erreurs, []);
});

test("cohérence : doublon, classe hors étape, accroche, portrait et origine déclarée", () => {
  const base = structuredClone(fiches.find((f) => f.id === "prof-cm2"));
  assert.deepEqual(verifierFiches([base]), []);
  const erreurs = verifierFiches([
    base, base,
    { ...base, id: "prof-x", classes: ["6e"] },
    { ...base, id: "prof-y", accroche_cle_i18n: "equipeAccroche_autre", portrait: { fichier: "equipe/autre.svg", origine: "dessin-vectoriel" } },
    { ...base, id: "prof-z", accroche_cle_i18n: "equipeAccroche_prof-z", portrait: { fichier: "equipe/prof-z.webp", origine: "generee-ia" } }
  ]).join("\n");
  assert.match(erreurs, /prof-cm2 : identifiant en double/);
  assert.match(erreurs, /prof-x : classe 6e hors de l'étape primaire/);
  assert.match(erreurs, /prof-y : clé d'accroche/);
  assert.match(erreurs, /prof-y : portrait attendu/);
  assert.match(erreurs, /prof-z : un portrait generee-ia déclare son outil et sa date/);
});

test("publication : ordre des étapes puis des classes ou des matières, sans consignes du modèle", () => {
  const ids = donnees.professeurs.map((p) => p.id);
  assert.deepEqual(ids.slice(0, 6), ["prof-cp", "prof-ce1", "prof-ce2", "prof-cm1", "prof-cm2", "prof-college-maths"]);
  assert.equal(ids.at(-1), "prof-lycee-anglais");
  for (const p of donnees.professeurs) {
    assert.equal(p.registre, undefined);
    assert.equal(p.pedagogie, undefined);
    assert.match(p.portrait, /^equipe\/prof-[a-z0-9-]+\.svg$/);
  }
  assert.equal(mentionImage(donnees), "equipeMentionDessin");
  assert.equal(mentionImage({ professeurs: [{ origine: "generee-ia" }] }), "equipeMentionGeneree");
});

test("périmètre : classe au primaire, niveau collège, classe du lycée, matière dans tous les cas", () => {
  const notion = (niveau, matiere, classes) => ({ type: "notion", id: `${niveau}-${matiere}`, niveau, matiere, ...(classes ? { classes } : {}) });
  assert.ok(couvre(prof("prof-cm2"), notion("primaire", "mathematiques", ["CM1", "CM2"])));
  assert.ok(!couvre(prof("prof-cp"), notion("primaire", "mathematiques", ["CM1", "CM2"])));
  assert.ok(!couvre(prof("prof-cm2"), notion("primaire", "mathematiques")), "une notion du primaire sans classe n'est rattachée à personne");
  assert.ok(couvre(prof("prof-college-svt"), notion("college", "svt", ["4e"])));
  assert.ok(couvre(prof("prof-college-svt"), notion("college", "svt")));
  assert.ok(!couvre(prof("prof-college-svt"), notion("seconde", "svt")));
  assert.ok(couvre(prof("prof-lycee-philosophie"), notion("terminale", "philosophie")));
  assert.ok(!couvre(prof("prof-lycee-francais"), notion("terminale", "francais")), "pas de français en terminale");
  assert.ok(couvre(prof("prof-college-histoire-geo"), notion("college", "emc")));
  assert.ok(!couvre(prof("prof-college-maths"), { ...notion("college", "mathematiques"), type: "jeu" }));
  const entrees = [notion("college", "svt"), notion("college", "mathematiques"), notion("college", "svt", ["3e"])];
  assert.equal(notionsDuProfesseur(prof("prof-college-svt"), entrees).length, 2);
});

test("ma classe : professeurs proposés pour une classe ou un niveau", () => {
  assert.equal(etapeDe("CE2"), "primaire");
  assert.equal(etapeDe("4e"), "college");
  assert.equal(etapeDe("premiere"), "lycee");
  assert.equal(etapeDe("autres"), null);
  assert.deepEqual(professeursDeLaClasse(donnees.professeurs, "CE2").map((p) => p.id), ["prof-ce2"]);
  assert.equal(professeursDeLaClasse(donnees.professeurs, "5e").length, 9);
  assert.equal(professeursDeLaClasse(donnees.professeurs, "college").length, 9);
  assert.equal(professeursDeLaClasse(donnees.professeurs, "primaire").length, 5);
  const terminale = professeursDeLaClasse(donnees.professeurs, "terminale").map((p) => p.id);
  assert.ok(terminale.includes("prof-lycee-philosophie") && !terminale.includes("prof-lycee-francais"));
  assert.deepEqual(professeursDeLaClasse(donnees.professeurs, null), []);
});

test("page /equipe : section statique échappée, intitulés et portraits locaux", () => {
  assert.equal(intitule(prof("prof-cm2"), textes), "Lina, CM2");
  assert.equal(intitule(prof("prof-college-maths"), textes), "Maths, collège");
  const html = sectionEquipeHtml(donnees, textes);
  assert.equal(html.match(/<li>/g).length, 22);
  assert.equal(html.match(/<img src="equipe\/prof-[a-z0-9-]+\.svg"/g).length, 22);
  assert.match(html, /<h2 id="equipe-professorale-titre">L&#39;équipe professorale<\/h2>/);
  assert.match(html, /Leurs portraits sont des dessins\./);
  const piege = sectionEquipeHtml({ professeurs: [{ ...prof("prof-cm2"), nom: "<script>" }] }, textes);
  assert.ok(!piege.includes("<script>") && piege.includes("&lt;script&gt;"));
});

test("phases 2 et 3 : professeur d'une notion, lien profond et lecture de l'adresse", () => {
  const notion = (niveau, matiere, classes) => ({ type: "notion", id: "n", niveau, matiere, ...(classes ? { classes } : {}) });
  assert.equal(professeurDeLaNotion(donnees.professeurs, notion("primaire", "mathematiques", ["CM1", "CM2"]), "CM2").id, "prof-cm2", "celui de « Ma classe » d'abord");
  assert.equal(professeurDeLaNotion(donnees.professeurs, notion("primaire", "mathematiques", ["CM1", "CM2"])).id, "prof-cm1", "sinon le premier");
  assert.equal(professeurDeLaNotion(donnees.professeurs, notion("terminale", "philosophie")).id, "prof-lycee-philosophie");
  assert.equal(professeurDeLaNotion(donnees.professeurs, notion("autres", "mathematiques")), null);
  assert.equal(lienProfesseur("https://kermiclab.online/", "prof-cm2"), "https://kermiclab.online/?professeur=prof-cm2#education");
  assert.equal(lienProfesseur("https://kermiclab.online/?x=1#jeux", "prof-cp"), "https://kermiclab.online/?professeur=prof-cp#education");
  assert.throws(() => lienProfesseur("https://kermiclab.online/", "<script>"));
  assert.equal(professeurDeLAdresse("?professeur=prof-cm2", donnees.professeurs), "prof-cm2");
  assert.equal(professeurDeLAdresse("?professeur=prof-inconnu", donnees.professeurs), null);
  assert.equal(professeurDeLAdresse("?professeur=%3Cscript%3E", donnees.professeurs), null);
  assert.equal(professeurDeLAdresse("", donnees.professeurs), null);
});
