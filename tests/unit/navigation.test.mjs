import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as navigation from "../../web/navigation.js";

test("navigation : sept destinations par défaut dont Discussions (ADR 0050 §8) et Métiers (ADR 0041), « Mon tableau de bord » fusionné avec l'Accueil (ADR 0039)", () => {
  assert.deepEqual(navigation.ORDRE_NAVIGATION_DEFAUT, ["accueil", "discussions", "education", "labs", "metiers", "jeux", "progression"]);
  assert.ok(navigation.ENTREES_NAVIGATION.includes("tableau-de-bord"), "l'entrée reste configurable");
  assert.deepEqual(navigation.ordreNavigation(undefined), [...navigation.ORDRE_NAVIGATION_DEFAUT]);
  assert.deepEqual(navigation.ordreNavigation([]), [...navigation.ORDRE_NAVIGATION_DEFAUT]);
  assert.deepEqual(navigation.ordreNavigation("accueil"), [...navigation.ORDRE_NAVIGATION_DEFAUT]);
});

test("navigation : ordre configuré, identifiants inconnus et doublons écartés", () => {
  assert.deepEqual(navigation.ordreNavigation(["jeux", "accueil", "inconnu", 3, "jeux", "contributions"]), ["jeux", "accueil", "contributions"]);
  assert.deepEqual(navigation.ordreNavigation(["inconnu"]), [...navigation.ORDRE_NAVIGATION_DEFAUT]);
});

test("navigation : config.json déclare un ordre valide, l'Accueil en premier", async () => {
  const config = JSON.parse(await readFile("web/config.json", "utf8"));
  const ordre = navigation.ordreNavigation(config.navigation);
  assert.deepEqual(ordre, config.navigation, "chaque identifiant de config.json est connu");
  assert.equal(ordre[0], "accueil");
});

test("navigation : chaque entrée connue existe dans la page, une seule fois par barre", async () => {
  const html = await readFile("web/index.html", "utf8");
  for (const groupe of ["barre", "mobile"]) {
    const ids = [...html.matchAll(new RegExp(`data-nav-groupe="${groupe}" data-nav-id="([^"]+)"`, "g"))].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, `pas de doublon dans la barre ${groupe}`);
    for (const id of ids) assert.ok(navigation.ENTREES_NAVIGATION.includes(id), `${id} est déclaré dans ENTREES_NAVIGATION`);
    for (const id of navigation.ORDRE_NAVIGATION_DEFAUT) assert.ok(ids.includes(id), `${id} présent dans la barre ${groupe}`);
  }
});

test("navigation : vue ouverte par « Mon tableau de bord »", () => {
  const tout = ["profil", "compte", "contributions", "suivi", "classes", "eleves"];
  assert.equal(navigation.vueTableauDeBord(), "profil");
  assert.equal(navigation.vueTableauDeBord({ disponibles: tout, prof: true }), "classes");
  assert.equal(navigation.vueTableauDeBord({ disponibles: ["profil", "espace-famille"] }), "espace-famille");
  assert.equal(navigation.vueTableauDeBord({ disponibles: ["profil", "compte"], prof: true }), "profil");
  assert.equal(navigation.vueTableauDeBord({ derniere: "classes", disponibles: tout, prof: true }), "classes");
  assert.equal(navigation.vueTableauDeBord({ derniere: "espace-famille", disponibles: ["profil", "compte"] }), "profil", "vue plus proposée : défaut");
});

test("espaces colorés : chaque écran a son espace, les vues du tableau de bord prennent celui de leur rôle", () => {
  assert.equal(navigation.espaceDe("education"), "education");
  assert.equal(navigation.espaceDe("defi"), "education", "le défi est un sous-écran d'Éducation");
  assert.equal(navigation.espaceDe("espace-famille"), "famille");
  for (const vue of ["suivi", "classes", "eleves"]) assert.equal(navigation.espaceDe(vue), "professeur");
  assert.equal(navigation.espaceDe("contributions"), "contributions");
  for (const ecran of ["accueil", "profil", "compte", "apropos", "inconnu", undefined]) assert.equal(navigation.espaceDe(ecran), "accueil");
  const ecrans = ["accueil", "education", "defi", "labs", "metiers", "jeux", "progression", "famille", "espace-famille", "suivi", "classes", "eleves", "contributions", "profil"];
  assert.deepEqual([...new Set(ecrans.map(navigation.espaceDe))].sort(), [...navigation.ESPACES].sort(), "tous les espaces sont atteints");
});

test("menu « Mes espaces » : sections selon la famille, le rôle de professeur et les contributions", async () => {
  const { sectionsEspaces } = await import("../../web/navigation.js");
  assert.deepEqual(sectionsEspaces({}), [], "aucun espace : pas de menu");
  const parent = sectionsEspaces({ famille: "parent", enfants: [{ id: "e1", prenom: "Noé" }, { id: 3 }, null] });
  assert.deepEqual(parent.map((s) => s.id), ["famille"]);
  assert.deepEqual(parent[0].liens, [
    { type: "ecran", cle: "espace-famille" },
    { type: "compte", cle: "famille:e1", texte: "Noé" },
    { type: "action", action: "activite-famille" },
    { type: "action", action: "ajouter-enfant" },
  ], "un raccourci par enfant valide, puis les actions");
  assert.deepEqual(sectionsEspaces({ famille: "membre" })[0].liens, [{ type: "ecran", cle: "compte", texte: "famille" }]);
  const tout = sectionsEspaces({ famille: "parent", prof: true, classes: [{ id: "c1", nom: "4e B" }], contributions: true });
  assert.deepEqual(tout.map((s) => s.id), ["famille", "professeur", "contributions"]);
  assert.deepEqual(tout[1].liens.filter((l) => l.type === "ecran").map((l) => l.cle), ["classes", "suivi", "eleves"]);
  assert.deepEqual(tout[1].liens.find((l) => l.type === "classe"), { type: "classe", id: "c1", texte: "4e B" });
});

test("sous-navigation : vues regroupées par espace", async () => {
  const { groupeVue } = await import("../../web/navigation.js");
  assert.equal(groupeVue("profil"), groupeVue("compte"));
  assert.equal(groupeVue("suivi"), "professeur");
  assert.equal(groupeVue("classes"), groupeVue("eleves"));
  assert.notEqual(groupeVue("espace-famille"), groupeVue("compte"));
  assert.equal(groupeVue("inconnu"), null);
});
