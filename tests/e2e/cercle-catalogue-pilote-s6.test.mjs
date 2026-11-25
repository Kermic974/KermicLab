import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { servir, navigateur, ouvrir, racine } from "./outils.mjs";
import { appliquerCsp } from "../../scripts/lib/catalogue.mjs";

let serveur, nav;
const html = await readFile(new URL("../../catalogue/trigo-cercle/page.html", import.meta.url), "utf8");
const cibles = [30, 45, 60, 90, 120, 180, 270, 150, 60, 270];
before(async () => { serveur = await servir(racine); nav = await navigateur(); });
after(async () => { await nav?.close(); await serveur?.fermer(); });

for (const { width, inverse } of [{ width: 1280, inverse: false }, { width: 360, inverse: false }, { width: 1280, inverse: true }]) test(`catalogue cercle S6 : dix défis, événements et agrégat V0 à ${width}px${inverse ? " après inversion" : ""}`, async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, `${serveur.url}/__s6-parent`, { viewport: { width, height: 900 } });
  try {
    const externes = [];
    page.on("request", r => { if (new URL(r.url()).origin !== serveur.url) externes.push(r.url()); });
    await contexte.addInitScript(() => {
      Math.random = () => 0;
      if (localStorage.getItem("kermiclab:trigo-cercle:record") === null) localStorage.setItem("kermiclab:trigo-cercle:record", "777");
    });
    let source = html.replace(/(<script type="application\/json" id="kermiclab-meta">)([\s\S]*?)(<\/script>)/, (_m, a, b, c) =>
      a + JSON.stringify({ ...JSON.parse(b), allowedParentOrigins: [serveur.url] }) + c);
    if (inverse) source = source.replace(/const DEFIS = \[([\s\S]*?)\n  \];/, (_m, bloc) => {
      const unites = bloc.match(/\{ experienceId: "catalogue-cercle-defi-[^}]+\}/g);
      assert.equal(unites.length, 10);
      return "const DEFIS = [\n" + unites.reverse().join(",\n") + "\n  ];";
    });
    source = appliquerCsp(source);
    const angles = inverse ? [...cibles].reverse() : cibles;
    const identites = Array.from({ length: 10 }, (_, i) => "defi-" + (i + 1));
    if (inverse) identites.reverse();
    await page.route("**/catalogue/trigo-cercle/page.html", r => r.fulfill({ contentType: "text/html", body: source }));
    await page.route("**/__s6-parent", r => r.fulfill({ contentType: "text/html", body: `<!doctype html><html><body style="margin:0"><script>
      window.evenements=[];
      window.addEventListener('message',e=>{
        if(e.origin!==location.origin||e.source!==document.querySelector('iframe')?.contentWindow)return;
        if(e.data?.type==='kermiclab:evenements:pret')e.source.postMessage({type:'kermiclab:evenements:ecouter',v:1,notion:'trigo-cercle'},location.origin);
        if(e.data?.type==='kermiclab:evenement')window.evenements.push(e.data);
      });</script><iframe title="Pilote S6" style="width:100%;height:850px;border:0" src="/catalogue/trigo-cercle/page.html"></iframe></body></html>` }));
    await page.goto(`${serveur.url}/__s6-parent`);
    await page.waitForFunction(() => window.evenements.some(e => e.evenement === "demarre"));
    const cadre = page.frameLocator("iframe");
    assert.equal(await cadre.locator('[role="tab"]').count(), 3, "Le self-test reste inactif.");
    await cadre.locator('[data-onglet="application"]').click();
    const curseur = cadre.locator('[data-entree="angle"]');
    await curseur.focus(); await page.keyboard.press("Home");
    assert.equal(await cadre.locator('[data-sortie="cos"]').textContent(), "1,000");
    for (let i = 0; i < 90; i++) await page.keyboard.press("ArrowRight");
    assert.equal(await cadre.locator('[data-sortie="sin"]').textContent(), "1,000");
    assert.equal(await cadre.locator('[data-sortie="tan"]').textContent(), "non définie");
    await cadre.locator('[data-onglet="mise-en-situation"]').click();
    const svg = cadre.locator('[data-cercle="defi"]');
    async function placer(deg) {
      await svg.scrollIntoViewIfNeeded();
      const boite = await svg.boundingBox(), rad = deg * Math.PI / 180;
      await svg.click({ position: { x: (Math.cos(rad) + 1.35) / 2.7 * boite.width, y: (-Math.sin(rad) + 1.35) / 2.7 * boite.height } });
    }
    await placer((angles[0] + 180) % 360);
    assert.match(await cadre.locator('[data-sortie="retour"]').getAttribute("class"), /\bko\b/);
    for (let tour = 1; tour <= 10; tour++) {
      await cadre.locator('[data-action="nouveau-defi"]').click();
      await placer(angles[tour % 10]);
      assert.match(await cadre.locator('[data-sortie="retour"]').getAttribute("class"), /\bok\b/);
    }
    await page.waitForFunction(() => window.evenements.some(e => e.evenement === "termine"));
    const events = await page.evaluate(() => window.evenements);
    const reponses = events.filter(e => e.evenement === "reponse");
    assert.deepEqual(reponses.map(e => [e.exercice, e.correct, e.essai]), [[identites[0], false, 1], ...Array.from({ length: 10 }, (_, i) => [identites[(i + 1) % 10], true, i === 9 ? 2 : 1])]);
    assert.ok(reponses.every(e => e.version === "1.1.1"));
    assert.equal(events.filter(e => e.evenement === "termine").length, 1);
    assert.equal(events.filter(e => e.evenement === "indice").length, 1);
    assert.equal(await cadre.locator('[data-sortie="points"]').textContent(), "140");
    assert.equal(await cadre.locator('[data-sortie="record"]').textContent(), "777");
    assert.equal(await page.evaluate(() => localStorage.getItem("kermiclab:trigo-cercle:record")), "777");
    assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter(k => /attempt|journal|evaluation/i.test(k))), []);
    assert.equal(await cadre.locator("html").evaluate(n => n.scrollWidth > innerWidth), false);
    assert.deepEqual(externes, []); assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); }
});
