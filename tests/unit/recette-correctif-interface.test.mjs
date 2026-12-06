import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MOTEURS, PLANNING, corrigerMoteur, corrigerPlanning } from "../../worker/recette/correctifs/interface-formulaire-bureau.mjs";

// Correctifs d'interface de la maquette (relais de Dot, PR 507) : worker/recette/README.md.
const MOTEUR = [
  "globalThis.renderConnectedWork = async function renderConnectedWork({raw}) {",
  " const evaluationExtras={\"accords\":{\"title\":\"Les accords\",\"subject\":\"francais\",\"questions\":[]}};",
  " const availableNotions=target=>{",
  "  if(!target)return [];",
  "  if(adultOrigin===\"famille\")return Object.entries(sujets);",
  " };",
  " const enrol='<form>'+",
  "  '<label class=\"list-search\">Intitulé (facultatif) <input name=\"libelle\" maxlength=\"60\"></label>'+",
  "  '</form>';",
  " if(assign){",
  "  target.addEventListener(\"change\",syncOptions);syncOptions();",
  " }",
  " function focus(id){host.querySelector(id)?.focus();}",
  "};",
].join("\n");
const PLAN = [
  " const list='<li><div></span></div><a class=\"secondary\" href=\"'+esc(itemHref(x,role,connected))+'\">'+(x.kind===\"travail\"?\"Voir le travail\":\"Voir dans Mon Agenda\")+'</a></li>';",
  " const resume=",
  "   '<p class=\"desk-month-summary\" role=\"status\">'+n+'</p>';",
  " document.addEventListener(\"click\",ev=>{",
  "  const b=ev.target.closest(\"[data-month-shift],[data-month-day],[data-month-kind]\"), node=b?.closest(\"#bureau-planning\");if(!node)return;",
  " });",
].join("\n");

test("le correctif du moteur filtre les notions familiales, annonce la règle du titre et ouvre un travail sur place", () => {
  const s = corrigerMoteur(MOTEUR);
  assert.match(s, /return Object\.entries\(sujets\)\.filter\(\(\[id\]\)=>!Object\.hasOwn\(evaluationExtras,id\)\);/);
  assert.match(s, /aria-describedby="libelle-regle"><\/label><p class="mini" id="libelle-regle">Lettres, chiffres/);
  assert.match(s, /titre\.addEventListener\("input"/);
  assert.match(s, /globalThis\.bureauTravaux=\{ouvrir\(id,origine\)/);
  assert.throws(() => corrigerMoteur(s), /déjà corrigé/);
});

test("le correctif du planning ajoute « Ouvrir ce travail », son ouverture sur place et le périmètre des filtres", () => {
  const s = corrigerPlanning(PLAN);
  assert.match(s, /data-month-open="'\+esc\(x\.id\)\+'" data-month-origin="'\+esc\(x\.origin\)\+'"/);
  assert.match(s, /"Ouvrir ce travail":"Voir le travail"/);
  assert.match(s, /globalThis\.bureauTravaux\?\.ouvrir\(ouvrir\.dataset\.monthOpen,ouvrir\.dataset\.monthOrigin\)/);
  assert.match(s, /Terminés : travaux remis et séances faites\. Un brouillon non remis reste dans « Faire mes travaux »/);
  assert.throws(() => corrigerPlanning(s), /déjà corrigé/);
});

test("les quatre moteurs et le planning de la source de recette portent les correctifs", () => {
  for (const f of MOTEURS) {
    const js = readFileSync(f, "utf8");
    for (const marque of ["!Object.hasOwn(evaluationExtras,id)", 'id="libelle-regle"', 'titre.addEventListener("input"', "globalThis.bureauTravaux="]) assert.ok(js.includes(marque), `${f.pathname} : ${marque}`);
  }
  const plan = readFileSync(PLANNING, "utf8");
  for (const marque of ["data-month-open", "globalThis.bureauTravaux?.ouvrir", "desk-month-scope"]) assert.ok(plan.includes(marque), marque);
});

test("la règle de l'intitulé est vérifiée pendant la saisie, comme à l'envoi", () => {
  const js = readFileSync(MOTEURS[0], "utf8");
  const debut = js.indexOf("  // Même règle que la vérification à l’envoi"), fin = js.indexOf("  });", debut) + "  });".length;
  const known = { "libelle-caracteres": "caractères", "libelle-chiffres": "chiffres" };
  let ecouteur = null; const champ = { value: "", validite: "", attributs: {}, setCustomValidity(m) { this.validite = m; }, setAttribute(k, v) { this.attributs[k] = v; }, addEventListener(t, f) { if (t === "input") ecouteur = f; } };
  const statut = { textContent: "" };
  const assign = { elements: { namedItem: () => champ }, querySelector: () => statut };
  new Function("assign", "known", js.slice(debut, fin))(assign, known);
  const saisir = (v) => { champ.value = v; ecouteur(); return { validite: champ.validite, statut: statut.textContent, invalide: champ.attributs["aria-invalid"] }; };
  assert.deepEqual(saisir("Revoir les fractions (1)"), { validite: "", statut: "", invalide: "false" });
  assert.deepEqual(saisir("Devoir #2"), { validite: "caractères", statut: "caractères", invalide: "true" });
  assert.deepEqual(saisir("Code 1234567"), { validite: "chiffres", statut: "chiffres", invalide: "true" });
  assert.deepEqual(saisir(""), { validite: "", statut: "", invalide: "false" });
});
