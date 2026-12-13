import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { navigateur } from "./outils.mjs";

const origine = "https://agenda-recette.example.test";
const dossier = new URL("../../worker/recette/ressources/", import.meta.url);
const chemin = "/maquette-parcours/agenda";
const travail = "6804b9e8-92c7-4e16-a272-42f34b15ec12";
const titre = "Devoir fictif de sciences";
const date = n => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

test("Agenda recette : le retour depuis Mon Bureau garde la semaine et la vue choisies", { timeout: 45000 }, async t => {
  const avant = date(7);
  const suivante = date(14);
  const echeance = date(45);
  const navigateurAgenda = await navigateur();
  t.after(() => navigateurAgenda.close());
  const page = await navigateurAgenda.newPage();
  const app = await page.context();
  await app.route("**/*", async r => {
    const u = new URL(r.request().url());
    if (u.origin !== origine) return r.abort();
    if (u.pathname.endsWith("/connexion.js")) {
      // Injecter une session et une échéance fictives ; ni compte ni Worker distant.
      return r.fulfill({ contentType: "text/javascript", body: `
        const recetteConnexion={
          liveHere:true,account:"eleve-qa",role:"eleve",
          mountNotice(){},
          async start(out, hooks){
            hooks.agenda({role:"eleve",schoolOnly:true,missions:[{
              id:${JSON.stringify(travail)},origin:"enseigner",title:${JSON.stringify(titre)},
              end:${JSON.stringify(echeance)},status:"todo"
            }]},{objectif:90,revision:0,seances:[]},null,{});
          }
        };
      ` });
    }
    if (u.pathname === "/maquette-parcours/bureau") {
      assert.equal(u.searchParams.get("travail"), travail);
      assert.equal(u.searchParams.get("origine"), "professeur");
      return r.fulfill({contentType:"text/html", body:`<!doctype html><h1>${titre}</h1>`});
    }
    if (!u.pathname.startsWith("/maquette-parcours/")) return r.fulfill({ status:404 });
    const suffix = u.pathname === chemin ? "/index.html" : "";
    const type = suffix ? "text/html" : u.pathname.endsWith(".js") ? "text/javascript" : "text/css";
    try { return await r.fulfill({ contentType:type, body:await readFile(new URL(u.pathname.slice(1)+suffix,dossier)) }); }
    catch (e) { if (e.code === "ENOENT") return r.fulfill({status:404}); throw e; }
  });
  const lien = origine+chemin+"?vue=semaine&date="+avant+"&origineTest=agenda#ag-calendar";
  await page.goto(lien);
  const dateChoisie = page.locator("#ag-reference");
  await dateChoisie.waitFor();
  assert.equal(await dateChoisie.inputValue(), avant, "le lien direct garde la priorité");
  const longueur = await page.evaluate(() => history.length);
  await page.getByRole("button",{name:"Semaine suivante",exact:true}).click();
  assert.equal(await dateChoisie.inputValue(), suivante);
  await page.getByRole("button",{name:"Mois",exact:true}).click();
  assert.equal(await page.evaluate(() => history.length), longueur, "les commandes n’ajoutent pas d’entrée d’historique");
  await page.getByRole("link",{name:"Ouvrir ce travail",exact:true}).click();
  await page.getByRole("heading",{name:titre,exact:true}).waitFor();
  await page.goBack();
  // Forcer la reconstruction de l’écran ; le cache arrière ne doit pas masquer le défaut.
  await page.reload();
  await dateChoisie.waitFor();
  assert.equal(await dateChoisie.inputValue(), suivante);
  assert.equal(await page.getByRole("button",{name:"Mois",exact:true}).getAttribute("aria-pressed"), "true");
  const retour = new URL(page.url());
  assert.equal(retour.searchParams.get("origineTest"), "agenda", "les autres paramètres restent intacts");
  assert.equal(retour.hash, "#ag-calendar");
  await page.goto(lien);
  await dateChoisie.waitFor();
  assert.equal(await dateChoisie.inputValue(), avant, "un nouveau lien explicite n’hérite pas de la période précédente");
});
