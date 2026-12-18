import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { servir, navigateur, ouvrir, racine } from "./outils.mjs";

let serveur, nav;
before(async () => { serveur = await servir(`${racine}dist`); nav = await navigateur(); });
after(async () => { await nav?.close(); await serveur?.fermer(); });

async function ouvrirOnglet(page,tab) {
  const b=page.locator(`[data-tab="${tab}"]`);
  if(["brain","sort","journey","mise-en-situation","memo"].includes(tab) && !(await b.isVisible())){
    await page.locator("#labMore summary").click();
  }
  await b.click();
}

test("Labo adultes : parcours autonome, points uniques, récompenses, effacement et hors ligne", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url);
  page.on("dialog", d => d.accept());
  const requetes = [];
  page.on("request", r => requetes.push(r.url()));
  await page.goto(`${serveur.url}/labs/remediation-tdah/`);
  const meta = JSON.parse(await page.locator("#kermiclab-meta").textContent());
  assert.equal(meta.id, "remediation-tdah");
  assert.deepEqual(meta.onglets.slice(0, 3), ["explication", "application", "mise-en-situation"]);
  assert.equal(await page.locator("#connexion").isVisible(), false);
  await contexte.setOffline(true);
  await ouvrirOnglet(page,"home");
  await page.locator("#dailyEnergy").selectOption("1");
  await ouvrirOnglet(page,"brain");
  await page.locator("#title").fill("Une démarche fictive");
  await page.locator("#addForm button").click();
  await page.locator("#inbox [data-open]").click();
  await page.locator("#stepText").fill("Ouvrir le dossier");
  await page.locator("#stepForm button").click();
  await page.locator("[data-step]").check();
  const points = await page.evaluate(() => totalXP());
  assert.equal(points, 25);
  await page.locator("[data-step]").uncheck();
  await page.locator("[data-step]").check();
  assert.equal(await page.evaluate(() => totalXP()), points);
  await page.locator("#actionDetails [data-done]").click();
  await ouvrirOnglet(page,"journey");
  await page.locator("#rewardTitle").fill("Un moment lecture");
  await page.locator("#rewardCost").fill("20");
  await page.locator("#rewardForm button").click();
  await page.locator("[data-claim]").click();
  assert.equal(await page.evaluate(() => balance()), 25);
  await ouvrirOnglet(page,"mise-en-situation");
  await page.locator("[data-practice=flou]").click();
  assert.match(await page.locator("#practiceFeedback").textContent(), /correspond au repère/);
  await contexte.setOffline(false);
  await page.reload();
  assert.equal(await page.evaluate(() => totalXP()), 45);
  assert.equal(await page.evaluate(() => state.rewards[0].claimed.length), 1);
  assert.equal(requetes.every(url => url === `${serveur.url}/labs/remediation-tdah/`), true);
  await page.locator("#clearLocal").click();
  await page.waitForLoadState("load");
  await page.waitForFunction(() => state.tasks.length === 0);
  assert.equal(await page.evaluate(() => totalXP()), 0);
  const ancienneSauvegarde = {
    version: 1,
    tasks: [{ id: "ancienne-tache", title: "Exemple fictif", domain: "Pro", energy: 2, priorities: [],
      steps: [{ id: "ancienne-etape", text: "Ouvrir le dossier", done: "2026-11-24" }], done: "2026-11-24" }],
    days: {}, tomorrows: {}
  };
  await page.locator("#importFile").setInputFiles({ name: "sauvegarde.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(ancienneSauvegarde)) });
  await page.waitForFunction(() => state.tasks.length === 1);
  assert.equal(await page.evaluate(() => totalXP()), 30);
  const invalide = { ...ancienneSauvegarde, days: { '<img src=x onerror="alert(1)">': { win: "", note: "" } } };
  await page.locator("#importFile").setInputFiles({ name: "invalide.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(invalide)) });
  await page.waitForFunction(() => document.getElementById("toast").textContent.includes("non reconnu"));
  assert.equal(await page.evaluate(() => totalXP()), 30);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("Labo adultes : les suggestions ouvrent et modifient les tâches hors ligne", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { viewport: { width: 390, height: 844 } });
  await page.goto(`${serveur.url}/labs/remediation-tdah/`);
  await contexte.setOffline(true);
  await ouvrirOnglet(page,"home");
  await page.locator("#dailyEnergy").selectOption("2");
  await ouvrirOnglet(page,"brain");
  await page.locator("#title").fill("Préparer le dossier");
  await page.locator("#addForm button").click();
  const sauvegarde = () => page.evaluate(() => localStorage.getItem("petits-pas-v1"));
  const avant = await sauvegarde();

  await page.locator("#brain [data-plan]").click();
  const proposition = page.locator("#localPlanResults .task");
  assert.match(await proposition.innerText(), /Préparer le dossier/);
  assert.equal(await sauvegarde(), avant);
  await proposition.getByRole("button", { name: "Modifier la tâche" }).click();
  await page.locator("#taskEditTitle").fill("Tâche non enregistrée");
  await page.keyboard.press("Escape");
  assert.equal(await sauvegarde(), avant);
  await proposition.getByRole("button", { name: "Modifier la tâche" }).click();
  await page.locator("#taskEditTitle").fill("Préparer le dossier demain");
  await page.locator("#taskEditEnergy").selectOption("1");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  assert.match(await proposition.innerText(), /Préparer le dossier demain/);

  await proposition.getByRole("button", { name: "Choisir cette priorité" }).click();
  assert.equal(await page.locator("#priorityCount").innerText(), "1 / 3");
  await proposition.getByRole("button", { name: "Travailler sur la tâche" }).click();
  assert.equal(await page.locator("#stepText").evaluate(element => element === document.activeElement), true);
  await page.locator("#stepText").fill("Ouvrir le dossier");
  await page.locator("#stepForm button").click();
  await page.locator("[data-tab=home]").click();
  await page.locator("#localPlan").click();
  assert.match(await proposition.innerText(), /Prochaine mini-étape : Ouvrir le dossier/);
  await proposition.getByRole("button", { name: "Essayer cinq minutes" }).click();
  assert.equal(await page.locator("#startTimer").innerText(), "Mettre en pause");
  await contexte.setOffline(false);
  await page.reload();
  await ouvrirOnglet(page,"home");
  assert.match(await page.locator("#priorities").innerText(), /Préparer le dossier demain/);
  await page.locator("#priorities [data-priority]").click();
  assert.equal(await page.locator("#priorityCount").innerText(), "0 / 3");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("Labo adultes : clavier, mobile et absence de débordement", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { viewport: { width: 390, height: 844 } });
  await page.goto(`${serveur.url}/labs/remediation-tdah/`);
  await page.locator("[data-tab=explication]").focus();
  for (const bouton of await page.locator("header nav > button").all()) {
    const taille = await bouton.boundingBox();
    assert.ok(taille.width >= 44 && taille.height <= 80, "Navigation mobile lisible, sans mots découpés en colonnes");
  }
  await page.keyboard.press("Enter");
  assert.equal(await page.locator("#explication").isVisible(), true);
  for (const tab of ["home", "brain", "sort", "action", "review", "journey", "mise-en-situation", "memo"]) {
    await ouvrirOnglet(page,tab);
    assert.equal(await page.locator(`#${tab}`).isVisible(), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `Pas de débordement dans ${tab}`);
  }
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("Labo adultes : cibles tactiles et navigation responsive", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url);
  await page.goto(`${serveur.url}/labs/remediation-tdah/`);
  for (const width of [320, 375, 390, 430, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    const nav = await page.locator('.lab-nav > button, .lab-nav > details > summary').evaluateAll(elements=>elements.map(x=>Math.round(x.getBoundingClientRect().top)));
    assert.equal(new Set(nav).size,1,`Une seule rangée à ${width}px`);
    for (const tab of ["home", "brain", "sort", "action", "review", "journey", "explication", "mise-en-situation"]) {
      const bouton = page.locator(`[data-tab="${tab}"]`);
      if (["brain","sort","journey","mise-en-situation"].includes(tab) && !(await bouton.isVisible())) await page.locator("#labMore summary").click();
      const taille = await bouton.boundingBox();
      await bouton.click();
      const selection = await bouton.getAttribute("aria-current");
      assert.equal(selection, "page");
      assert.equal(await page.locator(`#${tab}`).isVisible(), true);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${width}px : ${tab}`);
      assert.ok(taille.height >= 48 && taille.width >= 44, `Cible tactile ${tab} à ${width}px`);
      assert.ok(taille.height <= 80, `Libellé compact ${tab} à ${width}px`);
    }
  }
  await ouvrirOnglet(page,"brain");
  assert.ok((await page.locator("#title").boundingBox()).height >= 48);
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement.matches(":focus-visible")), true);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("Labo adultes : décharge validée, petit pas et reprise issus des données locales", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { viewport: { width: 375, height: 820 } });
  try {
    await page.goto(`${serveur.url}/labs/remediation-tdah/`);
    await contexte.setOffline(true);
    await ouvrirOnglet(page,"brain");
    await page.locator("#dechargeTexte").fill("Préparer le dossier\nIdée : faire un classeur\nPréparer le dossier");
    await page.getByRole("button", { name: "Préparer le tri" }).click();
    assert.equal(await page.evaluate(() => state.tasks.length), 0);
    assert.equal(await page.locator("#dechargeLignes [data-garder]").last().isChecked(), false);
    await page.locator("#dechargeLignes [data-texte]").first().fill("Préparer le dossier KermicLab");
    await page.getByRole("button", { name: "Enregistrer la sélection" }).click();
    assert.equal(await page.evaluate(() => state.tasks.length), 1);
    assert.match(await page.locator("#pochetteNotes").innerText(), /faire un classeur/);
    await page.locator("[data-tab=home]").click();
    await ouvrirOnglet(page,"home");
  await page.locator("#dailyEnergy").selectOption("1");
    await page.locator("#tempsDisponible").selectOption("2");
    await page.locator("#suggestTask").click();
    assert.match(await page.locator("#pasSuggestion").innerText(), /Aucune tâche/);
    await ouvrirOnglet(page,"home");
  await page.locator("#dailyEnergy").selectOption("2");
    assert.match(await page.locator("#pasSuggestion").innerText(), /dossier KermicLab.*2 min/);
    await page.locator("#ouvrirPetitPas").click();
    assert.equal(await page.locator("#clock").innerText(), "02:00");
    await page.locator("#stepText").fill("Ouvrir la pochette");
    await page.locator("#stepForm button").click();
    if(!(await page.locator("#blocageRapide").isVisible())) await page.locator("#labMore summary").click();
    await page.locator("#blocageRapide").click();
    await page.locator("#feeling").selectOption("flou");
    assert.match(await page.locator("#advice").innerText(), /première ligne/);
    await page.locator("#pauseReprise").click();
    assert.match(await page.locator("#repriseTexte").innerText(), /Ouvrir la pochette/);
    await contexte.setOffline(false);
    await page.reload();
    await ouvrirOnglet(page,"home");
    assert.match(await page.locator("#repriseTexte").innerText(), /Ouvrir la pochette/);
    await page.locator("#repriseOuvrir").click();
    assert.match(await page.locator("#focusName").innerText(), /dossier KermicLab/);
    await page.locator("[data-tab=home]").click();
    await page.locator("#repriseOublier").click();
    await page.reload();
    await ouvrirOnglet(page,"home");
    assert.equal(await page.locator("#repriseLocale").isVisible(), false);
    assert.deepEqual(erreurs, []);
  } finally {
    await contexte.close();
  }
});

test("Labo adultes : les neuf espaces sont accessibles sans JavaScript", async () => {
  const contexte = await nav.newContext({ javaScriptEnabled: false });
  try {
    const page = await contexte.newPage();
    await page.goto(`${serveur.url}/labs/remediation-tdah/`);
    const liens = page.getByRole("navigation", { name: "Navigation sans JavaScript" }).getByRole("link");
    assert.equal(await liens.count(), 9);
    for (const lien of await liens.all()) {
      const ancre = await lien.getAttribute("href");
      assert.equal(await page.locator(ancre).isVisible(), true, ancre);
    }
  } finally {
    await contexte.close();
  }
});

test("Labo adultes : les repères embarqués proviennent des notions publiques", async () => {
  const contexte = await nav.newContext();
  try {
    const page = await contexte.newPage();
    await page.goto(`${serveur.url}/labs/remediation-tdah/`);
    await contexte.setOffline(true);
    await page.locator("[data-tab=explication]").click();
    assert.match(await page.locator('[data-notion="problemes-a-etapes-cm"]').innerText(), /inconnue intermédiaire/);
    assert.match(await page.locator('[data-notion="algorithmes-programmation-cm"]').innerText(), /ordre des instructions/);
  } finally {
    await contexte.close();
  }
});

test("Micro-skills : rebond contextualisé vers les mémos et les notions sans gain de maîtrise fictif", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url);
  await page.goto(`${serveur.url}/labs/remediation-tdah/`);
  await ouvrirOnglet(page,"brain");
  await page.locator("#title").fill("Un exemple fictif à découper");
  await page.locator("#addForm button").click();
  await page.locator("#inbox [data-open]").click();
  await page.locator("#stepText").fill("Ouvrir le document");
  await page.locator("#stepForm button").click();
  const id = "microskill.transversal.decomposer-une-tache-en-actions-simples";
  const points = await page.evaluate(() => totalXP());
  await page.locator(`[data-retenir="${id}"]`).click();
  assert.equal(await page.locator("#memo").isVisible(), true);
  const carte = page.locator(`[data-competence="${id}"]`);
  assert.match(await carte.textContent(), /Pratiqué aujourd’hui/);
  assert.match(await carte.textContent(), /Une case correspond à une action simple/);
  assert.match(await carte.textContent(), /Trouver l'inconnue intermédiaire/);
  await carte.locator("summary").first().click();
  assert.equal(await carte.locator("code").textContent(), id);
  assert.equal(await page.evaluate(() => totalXP()), points, "Lire un mémo ne valide pas une maîtrise et ne donne pas de points");
  await carte.locator("[data-pratiquer]").click();
  assert.equal(await page.locator("#stepText").isVisible(), true);
  assert.equal(await page.locator("#actionDetails .steps").textContent(), "Ouvrir le document");
  await page.reload();
  assert.equal(await page.locator("#memo").isVisible(), true, "Le lien profond retrouve le repère");
  assert.equal(await page.locator("#filtreMicroSkill").inputValue(), id);
  assert.match(await page.locator(`[data-competence="${id}"]`).textContent(), /Pratiqué aujourd’hui/);
  await contexte.route("**/maquettes/problemes-a-etapes-cm?lang=fr", route => route.fulfill({ contentType: "text/html", body: "<title>Notion liée</title><p>Lecture complète</p>" }));
  const ouverture = page.waitForEvent("popup");
  await page.locator('[data-notion-connexe="problemes-a-etapes-cm"]').click();
  const notion = await ouverture;
  await notion.waitForLoadState();
  assert.equal(new URL(notion.url()).pathname, "/maquettes/problemes-a-etapes-cm");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("Micro-skills : décharge, priorité de l’assistant et démarrages courts enregistrent la bonne pratique", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { viewport: { width: 390, height: 844 } });
  try {
    await page.goto(`${serveur.url}/labs/remediation-tdah/`);
    const signaux = () => page.evaluate(() => (state.pratiquesMicroSkills || []).filter(p => p.jour === day()).map(p => p.signal).sort());
    await ouvrirOnglet(page,"brain");
    await page.locator("#dechargeTexte").fill("Préparer le dossier");
    await page.getByRole("button", { name: "Préparer le tri" }).click();
    await page.getByRole("button", { name: "Enregistrer la sélection" }).click();
    assert.ok((await signaux()).includes("depot"), "La décharge mentale externalise les tâches");

    await page.locator("[data-tab=home]").click();
    await ouvrirOnglet(page,"home");
  await page.locator("#dailyEnergy").selectOption("2");
    await page.locator("#brain [data-plan], #localPlan").first().click();
    await page.locator("#localPlanResults .task").first().getByRole("button", { name: "Choisir cette priorité" }).click();
    assert.ok((await signaux()).includes("priorite"), "La priorité choisie dans l’assistant est une pratique");

    await page.evaluate(() => { recordSession("15"); recordSession("2"); });
    const apres = await signaux();
    assert.ok(apres.includes("demarrage"), "Un démarrage court est un démarrage");
    assert.equal(apres.includes("pause"), false, "Un démarrage court n’est pas une pause");
    await page.evaluate(() => recordSession("break"));
    assert.ok((await signaux()).includes("pause"));
    assert.deepEqual(erreurs, []);
  } finally {
    await contexte.close();
  }
});

test("Recette : créer, préparer un petit pas, faire une pause, reprendre et retrouver le bilan", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { viewport: { width: 390, height: 844 } });
  page.on("dialog", dialog => dialog.accept());
  await page.goto(`${serveur.url}/labs/remediation-tdah/?recette=1`);
  assert.equal(await page.locator("#pp-banner").isVisible(), true);
  assert.equal(await page.locator("#importBtn").isVisible(), false);
  await page.locator("#lab-dash-primary").click();
  await page.locator("#pp-new-title").fill("Préparer une démo fictive");
  await page.locator("#pp-new-form button[type=submit]").click();
  assert.equal(await page.locator("#action").isVisible(), true);
  assert.equal(await page.getByRole("heading", { name: "Mon espace monotâche" }).isVisible(), true);
  assert.equal(await page.locator("#startTimer").innerText(), "Démarrer");
  await page.locator("#pp-smaller").click();
  assert.equal(await page.locator("#stepText").evaluate(element => element === document.activeElement), true);
  await page.locator("#stepText").fill("Relire le scénario");
  await page.locator("#stepForm button").click();
  await page.locator("#startTimer").click();
  await page.locator("#pp-pause").click();
  assert.equal(await page.locator("#home").isVisible(), true);
  assert.match(await page.locator("#pp-direct-step").innerText(), /Relire le scénario/);
  assert.equal(await page.locator("#pp-primary").innerText(), "Reprendre");
  await page.locator("#pp-primary").click();
  assert.equal(await page.locator("#startTimer").innerText(), "Démarrer");
  await page.locator("[data-step]").check();
  await page.locator("#actionDetails [data-done]").click();
  await page.locator("#pp-note").fill("Scénario relu, réalisable sans aide.");
  await page.reload();
  await page.locator("[data-tab=action]").click();
  assert.equal(await page.locator("#pp-note").inputValue(), "Scénario relu, réalisable sans aide.");
  assert.equal(await page.locator("#pp-card-state").innerText(), "Terminée");
  assert.equal(await page.evaluate(() => localStorage.getItem("petits-pas-v1")), null);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("petits-pas-preprod-sprint-v1")).tasks.length), 1);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("Recette : version visible, durée par tâche et heure de sauvegarde persistante", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url);
  try {
    await page.clock.install({ time:new Date("2026-12-09T10:00:00Z") });
    await page.goto(`${serveur.url}/labs/remediation-tdah/?recette=1`);
    assert.equal(await page.locator("#lab-version").innerText(), "Version 2.4.7");
    await page.locator("#lab-dash-demo").click();
    await page.locator("#lab-dash-primary").click();
    const stamp = () => page.locator("#lastSaveTime").getAttribute("datetime");
    const duration = page.locator("#pp-duration");
    const avant = await stamp();
    await page.clock.runFor(1000);
    await duration.click();
    await duration.pressSequentially("10");
    await page.locator("#pp-note").click();
    assert.notEqual(await stamp(), avant);
    await page.locator("#startTimer").click();
    await page.clock.runFor(6000);
    await page.locator("#pp-pause").click();
    await page.locator("#pp-primary").click();
    assert.equal(await duration.inputValue(), "10.1");
    await page.locator("#timerMode").selectOption("break");
    await page.locator("#startTimer").click();
    await page.clock.runFor(6000);
    await page.locator("#startTimer").click();
    assert.equal(await duration.inputValue(), "10.1");
    const apres = await stamp();
    await page.clock.runFor(1000);
    await page.reload();
    assert.equal(await stamp(), apres);
    await page.locator("[data-tab=action]").click();
    assert.equal(await duration.inputValue(), "10.1");
    await page.locator("#taskSelect").selectOption({ label:"Ranger le bureau (démonstration)" });
    assert.equal(await duration.inputValue(), "");
    assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); }
});

test("Tableau de bord : parcours direct sur téléphone et PC",async()=>{
  for(const width of [320,1280]){
    const {page,contexte,erreurs}=await ouvrir(nav,serveur.url,{viewport:{width,height:800}});
    try{
      await page.goto(`${serveur.url}/labs/remediation-tdah/?recette=1`);
      assert.equal(await page.locator("#dashboard").isVisible(),true);
      assert.deepEqual(await page.locator('.lab-nav > button').allTextContents(),["Accueil","Le plan","Aujourd’hui","Agir","Bilan"]);
      assert.equal(await page.locator(".lab-nav [aria-current=page]").innerText(),"Accueil");
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      await page.locator("#lab-dash-demo").click();
      assert.equal(await page.locator("#lab-dash-primary").innerText(),"Reprendre");
      await page.locator("#lab-dash-primary").click();
      assert.equal(await page.getByRole("heading",{name:"Mon espace monotâche"}).isVisible(),true);
      await ouvrirOnglet(page,"review");
      assert.equal(await page.locator("#review").isVisible(),true);
      await ouvrirOnglet(page,"dashboard");
      await ouvrirOnglet(page,"brain");
      assert.equal(await page.locator("#brain").isVisible(),true);
      assert.deepEqual(erreurs,[]);
    }finally{await contexte.close()}
  }
});

test("Recette : le lien de démonstration ouvre le plan sans écraser d’autres données",async()=>{
  const {page,contexte,erreurs}=await ouvrir(nav,serveur.url);
  try{
    await page.goto(`${serveur.url}/labs/remediation-tdah/?recette=1&demo=1`);
    assert.equal(await page.locator("#lab-dash-plan-list button").count(),3);
    assert.equal(await page.locator("#lab-priority-ratio").innerText(),"1 / 3");
    assert.equal(await page.locator("#lab-step-ratio").innerText(),"3 / 7");
    assert.equal(await page.locator("#lab-step-progress").getAttribute("max"),"7");
    assert.equal(await page.locator("#lab-dash-primary").innerText(),"Reprendre");
    await page.reload();
    assert.equal(await page.locator("#lab-dash-plan-list button").count(),3);
    await page.locator("#lab-dash-primary").click();
    assert.equal(await page.locator("#pp-step-count").innerText(),"1 / 3 mini-étapes cochées");
    await ouvrirOnglet(page,"review");
    assert.match(await page.locator("#win").inputValue(),/rassemblé les documents/);
    await page.goto(`${serveur.url}/labs/remediation-tdah/?demo=1`);
    assert.equal(await page.locator("#lab-dash-plan").isVisible(),false);
    assert.equal(await page.locator("#lab-dash-primary").innerText(),"Nouvelle tâche");
    assert.deepEqual(erreurs,[]);
  }finally{await contexte.close()}
});

test("Le Plan : accès direct aux quatre gestes et reprise de la tâche de démonstration",async()=>{
  const {page,contexte,erreurs}=await ouvrir(nav,serveur.url,{viewport:{width:320,height:800}});
  const url=`${serveur.url}/labs/remediation-tdah/?recette=1&demo=1#le-plan`;
  try{
    await page.goto(url);
    assert.equal(await page.locator("#explication").isVisible(),true);
    assert.equal(await page.locator(".plan-steps button").count(),4);
    assert.match(await page.locator("#plan-next-copy").innerText(),/trois décisions/);
    await page.locator("#plan-next-btn").click();
    assert.equal(await page.locator("#action").isVisible(),true);
    for(const id of ["brain","home","action","review"]){
      await ouvrirOnglet(page,"explication");
      await page.locator(`.plan-steps [data-go="${id}"]`).click();
      assert.equal(await page.locator(`#${id}`).isVisible(),true);
    }
    await ouvrirOnglet(page,"explication");
    assert.equal(await page.locator(".plan-reperes li").count(),7);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    assert.deepEqual(erreurs,[]);
  }finally{await contexte.close()}
});

test("Recette : prochain petit pas visible et compte-rendu PDF sans données personnelles",async()=>{
  const {page,contexte,erreurs}=await ouvrir(nav,serveur.url,{viewport:{width:390,height:844}});
  try{
    await page.goto(`${serveur.url}/labs/remediation-tdah/?recette=1&demo=1`);
    await page.locator("#lab-dash-primary").click();
    assert.match(await page.locator("#pp-current").innerText(),/trois décisions/);
    await page.locator("#pp-do-step").click();
    assert.match(await page.locator("#pp-current").innerText(),/synthèse/);
    assert.equal(await page.locator("#pp-step-count").innerText(),"2 / 3 mini-étapes cochées");
    await page.locator("#pp-note").fill("ANNOTATION_TEST_QUI_DOIT_RESTER_PRIVEE");
    await ouvrirOnglet(page,"journey");
    await page.locator("#nickname").fill("IDENTITE_PRIVEE_TEST");
    await ouvrirOnglet(page,"review");
    assert.equal(await page.locator("#history button").count()>=4,true);
    await page.locator("#win").fill("BILAN_PRIVE_TEST");
    const fichier=page.waitForEvent("download");
    await page.locator("#export-anonyme").click();
    const recu=await fichier;
    assert.equal(recu.suggestedFilename(),"a-petits-pas-bilan-anonyme.pdf");
    const fs=await import("node:fs/promises");
    const pdf=await fs.readFile(await recu.path(),"latin1");
    assert.match(pdf,/^%PDF-1\.4/);
    assert.match(pdf,/\/Count 2\b/);
    const affichage=[...pdf.matchAll(/<([0-9a-f]+)> Tj/g)].map(x=>Buffer.from(x[1],"hex").toString("latin1")).join("\n");
    for(const nom of ["Accueil","Le Plan","Aujourd'hui","Agir","Bilan","Vider la tête","Classer","Mon parcours","S'entraîner","À retenir"])assert.ok(affichage.includes(nom),nom);
    assert.doesNotMatch(affichage,/PRIVEE|PRIVE|Préparer le dossier du projet|20\d\d[-/]\d\d|@/);
    assert.doesNotMatch(pdf,/\/(Author|CreationDate|ModDate|Metadata|ID)\b/);
    if(process.env.PP_PDF_CHECK)await fs.copyFile(await recu.path(),process.env.PP_PDF_CHECK);
    assert.deepEqual(erreurs,[]);
  }finally{await contexte.close()}
});
