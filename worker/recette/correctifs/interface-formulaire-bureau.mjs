// Correctifs d'interface de la maquette, demandés au relais de Dot (PR 507), appliqués à la source de la recette.
// À réappliquer après un import de la préproduction tant qu'ils n'y sont pas reportés :
//
//   node worker/recette/correctifs/interface-formulaire-bureau.mjs
//
// 1. Formulaire d'attribution familial : la route /api/famille/activites vérifie la matière par l'index du
//    catalogue du Worker, qui ne connaît pas les évaluations de recette par matière (evaluationExtras) : elle les
//    refuse (notion-hors-profil). Le verrou serveur est conservé ; le formulaire ne les propose plus aux parents.
//    La règle de l'intitulé est affichée sous le champ et vérifiée pendant la saisie, avant l'envoi.
// 2. Planning de Mon Bureau : « Ouvrir ce travail » sélectionne le travail dans « Faire mes travaux » sans recharger
//    la page, donc sans perdre le jour choisi. Les filtres « Travaux » et « Terminés » disent ce qu'ils couvrent :
//    un brouillon non remis n'apparaît pas dans « Terminés » et se reprend depuis « Faire mes travaux ».
import { readFileSync, writeFileSync } from "node:fs";

export const MOTEURS = ["bureau-connexion.js", "compte-connexion.js", "connexion.js", "famille-connexion.js"].map((f) => new URL("../ressources/maquette-parcours/" + f, import.meta.url));
export const PLANNING = new URL("../ressources/maquette-parcours/agenda-accompagnement.js", import.meta.url);

function remplacerUneFois(texte, ancien, nouveau, nom) {
  const n = texte.split(ancien).length - 1;
  if (n !== 1) throw new Error(`${nom} : ${n} occurrence(s) au lieu d'une`);
  return texte.replace(ancien, () => nouveau);
}

const REGLE = "Lettres, chiffres, espaces et signes simples (apostrophe, point, tiret, parenthèses) ; 60 caractères au plus, sans longue suite de chiffres.";

export function corrigerMoteur(js) {
  if (js.includes("globalThis.bureauTravaux=")) throw new Error("moteur déjà corrigé");
  let s = remplacerUneFois(js, '  if(adultOrigin==="famille")return Object.entries(sujets);',
    '  // La route familiale vérifie la matière par l’index du catalogue du Worker, qui refuse les évaluations de recette par matière.\n' +
    '  if(adultOrigin==="famille")return Object.entries(sujets).filter(([id])=>!Object.hasOwn(evaluationExtras,id));', "notions familiales");
  s = remplacerUneFois(s, `'<label class="list-search">Intitulé (facultatif) <input name="libelle" maxlength="60"></label>'+`,
    `'<label class="list-search">Intitulé (facultatif) <input name="libelle" maxlength="60" aria-describedby="libelle-regle"></label><p class="mini" id="libelle-regle">${REGLE}</p>'+`, "règle de l'intitulé");
  s = remplacerUneFois(s, '  target.addEventListener("change",syncOptions);syncOptions();',
    '  target.addEventListener("change",syncOptions);syncOptions();\n' +
    '  // Même règle que la vérification à l’envoi, annoncée pendant la saisie.\n' +
    '  const titre=assign.elements.namedItem("libelle"), statutTitre=assign.querySelector("[data-travaux-status]");\n' +
    '  titre.addEventListener("input",()=>{\n' +
    '   const v=String(titre.value||"").normalize("NFC").trim().replace(/\\s+/g," ");\n' +
    '   const code=!v?"":!/^[\\p{L}\\p{N} .\'’()-]+$/u.test(v)||!/[\\p{L}\\p{N}]/u.test(v)?"libelle-caracteres":/\\d{6,}/.test(v.replace(/\\s/g,""))?"libelle-chiffres":"";\n' +
    '   titre.setCustomValidity(code?known[code]:"");titre.setAttribute("aria-invalid",String(Boolean(code)));\n' +
    '   if(code)statutTitre.textContent=known[code];\n' +
    '   else if(statutTitre.textContent===known["libelle-caracteres"]||statutTitre.textContent===known["libelle-chiffres"])statutTitre.textContent="";\n' +
    '  });', "vérification pendant la saisie");
  s = remplacerUneFois(s, " function focus(id){host.querySelector(id)?.focus();}",
    " // Ouverture depuis le planning du Bureau : sélectionne le travail sans recharger la page, le jour choisi reste affiché.\n" +
    ' globalThis.bureauTravaux={ouvrir(id,origine){\n' +
    '  const x=items.find(i=>i.id===id&&i.origine===origine);if(!x||busy)return false;\n' +
    '  switchTo(x);status=x.done?"done":"pending";origin="all";render();\n' +
    '  host.scrollIntoView?.({block:"start"});focus("#work-v2-title");return true;\n' +
    ' }};\n' +
    " function focus(id){host.querySelector(id)?.focus();}", "ouverture depuis le planning");
  return s;
}

export function corrigerPlanning(js) {
  if (js.includes("data-month-open")) throw new Error("planning déjà corrigé");
  let s = remplacerUneFois(js, `</div><a class="secondary" href="'+esc(itemHref(x,role,connected))+'">'+(x.kind==="travail"?"Voir le travail":"Voir dans Mon Agenda")+'</a></li>'`,
    `</div><a class="secondary" href="'+esc(itemHref(x,role,connected))+'"'+(x.kind==="travail"&&role==="eleve"&&connected&&x.id?' data-month-open="'+esc(x.id)+'" data-month-origin="'+esc(x.origin)+'"':"")+'>'+(x.kind==="travail"?(role==="eleve"&&connected&&x.id?"Ouvrir ce travail":"Voir le travail"):"Voir dans Mon Agenda")+'</a></li>'`, "lien du travail");
  s = remplacerUneFois(s, `'<p class="desk-month-summary" role="status">'`,
    `(kind==="termines"?'<p class="desk-month-scope">Terminés : travaux remis et séances faites. Un brouillon non remis reste dans « Faire mes travaux », avec son échéance.</p>':kind==="travaux"?'<p class="desk-month-scope">Travaux : échéances des travaux, remis ou non. Un brouillon se reprend depuis « Faire mes travaux ».</p>':"")+'<p class="desk-month-summary" role="status">'`, "périmètre des filtres");
  s = remplacerUneFois(s, '  const b=ev.target.closest("[data-month-shift],[data-month-day],[data-month-kind]"), node=b?.closest("#bureau-planning");if(!node)return;',
    '  const ouvrir=ev.target.closest("a[data-month-open]");\n' +
    '  if(ouvrir?.closest("#bureau-planning")&&!(ev.metaKey||ev.ctrlKey||ev.altKey||ev.shiftKey)&&globalThis.bureauTravaux?.ouvrir(ouvrir.dataset.monthOpen,ouvrir.dataset.monthOrigin)){ev.preventDefault();return;}\n' +
    '  const b=ev.target.closest("[data-month-shift],[data-month-day],[data-month-kind]"), node=b?.closest("#bureau-planning");if(!node)return;', "clic sur « Ouvrir ce travail »");
  return s;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  for (const [fichiers, corriger, marqueur] of [[MOTEURS, corrigerMoteur, "globalThis.bureauTravaux="], [[PLANNING], corrigerPlanning, "data-month-open"]]) {
    for (const f of fichiers) {
      const js = readFileSync(f, "utf8"), nom = f.pathname.split("/").pop();
      if (js.includes(marqueur)) { console.log("déjà corrigé :", nom); continue; }
      writeFileSync(f, corriger(js));
      console.log("corrigé :", nom);
    }
  }
}
