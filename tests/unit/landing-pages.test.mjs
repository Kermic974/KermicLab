import test from "node:test";
import assert from "node:assert/strict";
import { access, mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { publierLandingPages } from "../../scripts/lib/landing-pages.mjs";

const racine = fileURLToPath(new URL("../../", import.meta.url));
const source = join(racine, "LandingPages");
const checkout = "https://www.kermiclab.online/#compte";
const reperes = ["agenda", "discuter", "parcours", "atelier"];

test("aucune landing n’est publiée par défaut ; seuls les fichiers publics sont copiés sur activation", async () => {
  const dist = await mkdtemp(join(tmpdir(), "kermiclab-landing-"));
  try {
    assert.equal(await publierLandingPages(racine, dist), false);
    await assert.rejects(access(join(dist, "LandingPages")), { code: "ENOENT" });
    assert.equal(await publierLandingPages(racine, dist, true), true);
    const cible = join(dist, "LandingPages");
    const fichiers = await readdir(cible, { recursive: true });
    assert.equal(fichiers.filter((p) => p.endsWith(".html")).length, 7);
    assert.ok(!fichiers.some((p) => /\.md$/i.test(p)));
    assert.ok(fichiers.includes(join("assets", "famille.jpg")));
  } finally { await rm(dist, { recursive: true, force: true }); }
});

test("liens et fragments valides ; aucune collecte ni intégration de recette", async () => {
  const docs = (await readdir(source)).filter((f) => f.endsWith(".html"));
  const html = Object.fromEntries(await Promise.all(docs.map(async (f) => [f, await readFile(join(source, f), "utf8")])));
  for (const [nom, contenu] of Object.entries(html)) {
    assert.match(contenu, /content="noindex,nofollow"/, nom);
    assert.doesNotMatch(contenu, /sibforms|\.workers\.dev|<(form|iframe|script)\b/i, nom);
    for (const [, lien] of contenu.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      if (lien === checkout) continue;
      assert.doesNotMatch(lien, /^(?:[a-z][a-z+.-]*:|\/)/i, lien);
      const [fichier, ancre] = lien.split("#");
      if (fichier) await access(join(source, fichier));
      if (ancre) assert.ok(html[fichier || nom]?.includes(`id="${ancre}"`), `${nom} : ${lien}`);
    }
  }
  for (const repere of reperes) assert.ok(html["index.html"].includes(`href="repere-${repere}.html"`));
  assert.ok(html["index.html"].includes('href="offres.html"'));
  assert.equal(html["offres.html"].split(checkout).length - 1, 2);
  assert.match(html["offres.html"], /0,50 €[\s\S]*299,90 €/);
});

test("chaque page publique permet de rejoindre tous les repères sans passer par l’accueil", async () => {
  const contenu = async (nom) => readFile(join(source, nom + ".html"), "utf8");
  const pages = ["index", "offres", ...reperes.map((r) => "repere-" + r)];
  for (const nom of pages) {
    const page = await contenu(nom);
    for (const adresse of ["index.html", "index.html#livre", "offres.html", ...reperes.map((r) => "repere-" + r + ".html")]) {
      assert.ok(page.includes(`href="${adresse}"`), `${nom} : lien manquant vers ${adresse}`);
    }
    assert.doesNotMatch(page, /href="confirmation\.html"/);
  }
  for (const [i, repere] of reperes.entries()) {
    const page = await contenu("repere-" + repere);
    assert.ok(page.includes(`Étape ${i + 1} sur 4`));
    const offre = { agenda: "parent", discuter: "parent", parcours: "solo-ia", atelier: "gratuit" }[repere];
    assert.ok(page.includes(`href="offres.html#${offre}"`));
    const sortie = page.match(/class="story-actions">(.*?)<\/div>/s)?.[1];
    const suivant = i + 1 < reperes.length ? `repere-${reperes[i+1]}.html` : "offres.html";
    assert.ok(sortie?.includes(`href="${suivant}"`));
  }
  const confirmation = await contenu("confirmation");
  assert.match(confirmation, /href="index.html#livre"/);
  assert.match(confirmation, /href="offres.html"/);
});
