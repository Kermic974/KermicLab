// Corrige les évaluations de la maquette de recette (PR 507, tests PC25 et PC27) dans le bundle déployé.
// La source de la maquette n'est pas encore dans le dépôt : ce script modifie les quatre copies du script
// des travaux embarquées dans le module du Worker (carte des ressources gzip + base64), puis écrit le module corrigé.
//
//   node worker/preprod/corriger-maquette-evaluations.mjs <module ou multipart téléchargé> <module corrigé>
//
// PC25 : une banque par origine (devoir du professeur, consolidation familiale) et un ordre stable par travail.
// PC27 : après la remise, l'élève voit quoi revoir et où ; le détail des réponses reste dans l'onglet.
// Aucune donnée supplémentaire n'est envoyée au serveur : seuls le résultat et les compteurs sont transmis.
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";

const RESSOURCES = ["bureau-connexion.js", "compte-connexion.js", "connexion.js", "famille-connexion.js"].map((f) => "/maquette-parcours/" + f);

const BANQUE = ` const bank={
  fractions:{
   professeur:[
    ["Combien valent 1/4 + 2/4 ?",["3/8","3/4","2/16"],1],
    ["Quelle fraction est égale à 1/2 ?",["2/4","1/4","2/3"],0],
    ["Quelle fraction est la plus grande ?",["1/8","3/8","5/8"],2],
    ["Combien valent les trois quarts de 12 ?",["3","8","9"],2],
    ["Comment simplifier 6/9 ?",["2/3","3/4","6/3"],0]
   ],
   famille:[
    ["Combien valent 2/5 + 1/5 ?",["3/10","3/5","2/25"],1],
    ["Quelle fraction est égale à 3/4 ?",["6/8","3/8","4/3"],0],
    ["Quelle fraction est la plus petite ?",["5/6","1/6","3/6"],1],
    ["Combien valent les deux tiers de 15 ?",["5","10","30"],1],
    ["Comment simplifier 8/12 ?",["2/3","3/4","4/8"],0]
   ]
  },
  pythagore:{
   professeur:[
    ["Dans un triangle rectangle, comment appelle-t-on le côté opposé à l’angle droit ?",["La hauteur","L’hypoténuse","La médiane"],1],
    ["Un triangle est rectangle en A. Quelle égalité est vraie ?",["AB² = AC² + BC²","BC = AB + AC","BC² = AB² + AC²"],2],
    ["Les deux côtés de l’angle droit font 6 cm et 8 cm. Quelle est la longueur de l’hypoténuse ?",["10 cm","14 cm","100 cm"],0],
    ["L’hypoténuse mesure 13 cm et un côté de l’angle droit 5 cm. Quelle est la longueur de l’autre côté ?",["8 cm","12 cm","18 cm"],1],
    ["Un triangle a des côtés de 5, 12 et 13 cm. Que permet de conclure la réciproque du théorème ?",["Il est isocèle","Il est rectangle","Il est équilatéral"],1]
   ],
   famille:[
    ["Le triangle ABC est rectangle en B. Quel côté est l’hypoténuse ?",["[AB]","[AC]","[BC]"],1],
    ["Les deux côtés de l’angle droit mesurent 3 cm et 4 cm. Quelle est la longueur de l’hypoténuse ?",["5 cm","7 cm","25 cm"],0],
    ["L’hypoténuse mesure 10 cm et un côté de l’angle droit 6 cm. Quelle est la longueur de l’autre côté ?",["4 cm","8 cm","16 cm"],1],
    ["Un triangle a des côtés de 6, 8 et 10 cm. Est-il rectangle ?",["Oui, car 6² + 8² = 10²","Non, car 6 + 8 ≠ 10","On ne peut pas savoir"],0],
    ["Un triangle a des côtés de 4, 5 et 6 cm. Que peut-on conclure ?",["Il est rectangle","Il n’est pas rectangle","Il est isocèle"],1]
   ]
  }
 };
`;

const SUPPORTED = ` // Ordre stable propre à chaque travail : deux travaux sur la même notion ne se ressemblent pas.
 const ordre=(id,n)=>{
  let h=2166136261;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
  const t=Array.from({length:n},(_,i)=>i);
  for(let i=n-1;i>0;i--){h=Math.imul(h^(h>>>15),2246822507)>>>0;h=(h^(h>>>13))>>>0;const j=h%(i+1);[t[i],t[j]]=[t[j],t[i]];}
  return t;
 };
 // Banque propre à l'origine : une consolidation familiale ne reprend pas les questions du devoir du professeur.
 const supported=(a,origine)=>{
  if (a.type!=="evaluation"||a.statut!=="active"||echeancePassee(a))return [];
  const n=a.parametres?.nbQuestions, keys=[...new Set(list(a.parametres?.notions))];
  const serie=origine==="famille"?"famille":"professeur";
  if (!Number.isSafeInteger(n)||n<5||!keys.length||keys.some(k=>!Object.hasOwn(bank,k))||n>keys.length*5)return [];
  const pool=Array.from({length:n},(_,i)=>bank[keys[i%keys.length]][serie][Math.floor(i/keys.length)]);
  return ordre(a.id,pool.length).map(i=>pool[i]);
 };
`;

const SUITE = ` const nomsNotions={fractions:"les fractions",pythagore:"le théorème de Pythagore"};
 // Après la remise : quoi revoir et où. Le détail des réponses n'existe que dans l'onglet de remise.
 function suite(x){
  const r=x.result, n=r?.reussis, total=r?.total;
  if(!Number.isInteger(n)||!Number.isInteger(total)||total<=0||n<0||n>total)return "";
  const notions=(x.notions||[]).filter(k=>Object.hasOwn(nomsNotions,k));
  const liens=notions.map(k=>'<a class="secondary" href="'+root+'/parcours?notion='+encodeURIComponent(k)+'">Revoir '+esc(nomsNotions[k])+'</a> '+
   '<a class="secondary" href="'+root+'/agenda?notion='+encodeURIComponent(k)+'&amp;revision='+encodeURIComponent(nomsNotions[k])+'#ag-form">Planifier une révision</a>').join(" ");
  if(n===total)return '<div class="work-v2-next"><p>Toutes les réponses sont justes.</p>'+(liens?'<p class="work-v2-next-links">'+liens+'</p>':"")+'</div>';
  const detail=sessionGet("correction:"+idOf(x));
  const lignes=Array.isArray(detail)?detail.filter(c=>c&&typeof c.q==="string"&&typeof c.bonne==="string").slice(0,10):[];
  const reste=total-n;
  return '<div class="work-v2-next"><h5>À revoir</h5><p>'+reste+' question'+(reste>1?"s":"")+' à reprendre'+(notions.length?' sur '+notions.map(k=>esc(nomsNotions[k])).join(" et "):"")+'.</p>'+
   (lignes.length?'<ol class="work-v2-correction">'+lignes.map(c=>'<li><strong>'+esc(c.q)+'</strong><p>Ta réponse : '+esc(typeof c.ta==="string"?c.ta:"Sans réponse")+'</p><p>Bonne réponse : '+esc(c.bonne)+'</p></li>').join("")+'</ol>'
    :'<p>Le détail des réponses reste dans l’onglet où le travail a été remis.</p>')+
   (liens?'<p class="work-v2-next-links">'+liens+'</p>':"")+'</div>';
 }
`;

function remplacerUneFois(texte, ancien, nouveau, nom) {
  const n = texte.split(ancien).length - 1;
  if (n !== 1) throw new Error(`${nom} : ${n} occurrence(s) au lieu d'une`);
  return texte.replace(ancien, () => nouveau);
}

function remplacerBloc(texte, debut, fin, nouveau, nom) {
  const i = texte.indexOf(debut);
  if (i < 0 || texte.indexOf(debut, i + 1) >= 0) throw new Error(`${nom} : début introuvable ou multiple`);
  const j = texte.indexOf(fin, i);
  if (j < 0) throw new Error(`${nom} : fin introuvable`);
  return texte.slice(0, i) + nouveau + texte.slice(j);
}

export function corrigerScript(js) {
  if (js.includes("const nomsNotions=")) throw new Error("script déjà corrigé");
  let s = remplacerBloc(js, " const bank={", " const kinds=", BANQUE, "banque");
  s = remplacerBloc(s, " const supported=a=>{", " const family=globalThis.familyDashboard;", SUPPORTED, "supported");
  s = remplacerUneFois(s, "questions:supported(a)", "questions:supported(a,origine)", "appel de supported");
  s = remplacerUneFois(s, " function overview(x){", SUITE + " function overview(x){", "fonction suite");
  s = remplacerUneFois(s, "'<p>La relecture n’a pas pu être vérifiée.</p>')+'</div>';", "'<p>La relecture n’a pas pu être vérifiée.</p>')+suite(x)+'</div>';", "écran du résultat");
  s = remplacerUneFois(s, 'drafts.delete(choice);sessionRemove("brouillon:"+choice);sessionSet("remise",choice);',
    'sessionSet("correction:"+choice,x.questions.map(([q,o,c],i)=>d.answers[i]===c?null:{q,ta:o[d.answers[i]]??null,bonne:o[c]}).filter(Boolean));' +
    'drafts.delete(choice);sessionRemove("brouillon:"+choice);sessionSet("remise",choice);', "correction à la remise");
  return s;
}

export function corrigerModule(module) {
  let sortie = module;
  for (const chemin of RESSOURCES) {
    const motif = new RegExp('"' + chemin.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&") + '":\\["([^"]+)","([A-Za-z0-9+/=]+)"\\]', "g");
    const trouves = [...sortie.matchAll(motif)];
    if (trouves.length !== 1) throw new Error(`${chemin} : ${trouves.length} entrée(s) dans la carte des ressources`);
    const [entree, type, donnees] = trouves[0];
    const corrige = corrigerScript(gunzipSync(Buffer.from(donnees, "base64")).toString("utf8"));
    const nouvelle = `"${chemin}":["${type}","${gzipSync(Buffer.from(corrige, "utf8"), { level: 9 }).toString("base64")}"]`;
    sortie = sortie.replace(entree, () => nouvelle);
  }
  return sortie;
}

function lireModule(chemin) {
  const brut = readFileSync(chemin, "utf8");
  if (!brut.startsWith("--")) return brut;
  return brut.slice(brut.indexOf("\r\n\r\n") + 4, brut.lastIndexOf("\r\n--"));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [entree, sortie] = process.argv.slice(2);
  if (!entree || !sortie) throw new Error("Usage : node worker/preprod/corriger-maquette-evaluations.mjs <module ou multipart> <module corrigé>");
  writeFileSync(sortie, corrigerModule(lireModule(entree)));
  console.log(JSON.stringify({ ressources: RESSOURCES.length, sortie }));
}
