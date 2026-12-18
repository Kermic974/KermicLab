// Correctif des évaluations de la maquette (PR 507, tests PC25 et PC27), appliqué à la source de la recette.
// À réappliquer après un import de la préproduction tant qu'il n'y est pas reporté :
//
//   node worker/recette/correctifs/evaluations-pc25-pc27.mjs
//
// PC25 : une banque par origine (devoir du professeur, consolidation familiale) et un ordre stable par travail.
// PC27 : après la remise, l'élève voit quoi revoir et où ; le détail des réponses reste dans l'onglet.
// Aucune donnée supplémentaire n'est envoyée au serveur : seuls le résultat et les compteurs sont transmis.
import { readFileSync, writeFileSync } from "node:fs";

export const FICHIERS = ["bureau-connexion.js", "compte-connexion.js", "connexion.js", "famille-connexion.js"].map((f) => new URL("../ressources/maquette-parcours/" + f, import.meta.url));

// Banques de consolidation familiale, ajoutées à côté de la banque de la préproduction (qui reste intacte).
const BANQUE_FAMILLE = ` // Banques de consolidation familiale : une consolidation ne reprend pas les questions du devoir du professeur (PC25).
 const bankFamille={
  fractions:[
   ["Combien valent 2/5 + 1/5 ?",["3/10","3/5","2/25"],1],
   ["Quelle fraction est égale à 3/4 ?",["6/8","3/8","4/3"],0],
   ["Quelle fraction est la plus petite ?",["5/6","1/6","3/6"],1],
   ["Combien valent les deux tiers de 15 ?",["5","10","30"],1],
   ["Comment simplifier 8/12 ?",["2/3","3/4","4/8"],0]
  ],
  pythagore:[
   ["Le triangle ABC est rectangle en B. Quel côté est l’hypoténuse ?",["[AB]","[AC]","[BC]"],1],
   ["Les deux côtés de l’angle droit mesurent 3 cm et 4 cm. Quelle est la longueur de l’hypoténuse ?",["5 cm","7 cm","25 cm"],0],
   ["L’hypoténuse mesure 10 cm et un côté de l’angle droit 6 cm. Quelle est la longueur de l’autre côté ?",["4 cm","8 cm","16 cm"],1],
   ["Un triangle a des côtés de 6, 8 et 10 cm. Est-il rectangle ?",["Oui, car 6² + 8² = 10²","Non, car 6 + 8 ≠ 10","On ne peut pas savoir"],0],
   ["Un triangle a des côtés de 4, 5 et 6 cm. Que peut-on conclure ?",["Il est rectangle","Il n’est pas rectangle","Il est isocèle"],1]
  ]
 };
`;

const SUPPORTED = ` // Ordre stable propre à chaque travail : deux travaux sur la même notion ne se ressemblent pas.
 const ordre=(id,n)=>{
  let h=2166136261;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
  const t=Array.from({length:n},(_,i)=>i);
  for(let i=n-1;i>0;i--){h=Math.imul(h^(h>>>15),2246822507)>>>0;h=(h^(h>>>13))>>>0;const j=h%(i+1);[t[i],t[j]]=[t[j],t[i]];}
  return t;
 };
 // Une consolidation familiale prend sa banque propre quand elle existe ; sinon la banque commune de la notion.
 const banque=(k,origine)=>origine==="famille"&&Object.hasOwn(bankFamille,k)?bankFamille[k]:bank[k];
 const supported=(a,origine)=>{
  if (a.type!=="evaluation"||a.statut!=="active"||echeancePassee(a))return [];
  const n=a.parametres?.nbQuestions, keys=[...new Set(list(a.parametres?.notions))];
  if (!Number.isSafeInteger(n)||n<5||!keys.length||keys.some(k=>!Object.hasOwn(bank,k))||n>keys.length*5)return [];
  const pool=Array.from({length:n},(_,i)=>banque(keys[i%keys.length],origine)[Math.floor(i/keys.length)]);
  return ordre(a.id,pool.length).map(i=>pool[i]);
 };
`;

const SUITE = ` const nomsNotions={fractions:"les fractions",pythagore:"le théorème de Pythagore"};
 // Après la remise : quoi revoir et où. Le détail des réponses n'existe que dans l'onglet de remise.
 function suite(x){
  const r=x.result, n=r?.reussis, total=r?.total;
  if(!Number.isInteger(n)||!Number.isInteger(total)||total<=0||n<0||n>total)return "";
  const notions=(x.notions||[]).filter(k=>/^[a-z0-9][a-z0-9-]{0,100}$/.test(k));
  const nom=k=>Object.hasOwn(nomsNotions,k)?nomsNotions[k]:"la notion";
  const liens=notions.map(k=>'<a class="secondary" href="'+root+'/parcours?notion='+encodeURIComponent(k)+'">Revoir '+esc(nom(k))+'</a> '+
   '<a class="secondary" href="'+root+'/agenda?notion='+encodeURIComponent(k)+'&amp;revision='+encodeURIComponent(nom(k))+'#ag-form">Planifier une révision</a>').join(" ");
  if(n===total)return '<div class="work-v2-next"><p>Toutes les réponses sont justes.</p>'+(liens?'<p class="work-v2-next-links">'+liens+'</p>':"")+'</div>';
  const detail=sessionGet("correction:"+idOf(x));
  const lignes=Array.isArray(detail)?detail.filter(c=>c&&typeof c.q==="string"&&typeof c.bonne==="string").slice(0,10):[];
  const reste=total-n;
  return '<div class="work-v2-next"><h5>À revoir</h5><p>'+reste+' question'+(reste>1?"s":"")+' à reprendre'+(notions.some(k=>Object.hasOwn(nomsNotions,k))?' sur '+notions.filter(k=>Object.hasOwn(nomsNotions,k)).map(k=>esc(nomsNotions[k])).join(" et "):"")+'.</p>'+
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
  if (js.includes("const nomsNotions=") || js.includes("const bankFamille=")) throw new Error("script déjà corrigé");
  // Ancre en début de ligne : la page Mon compte déclare aussi un « kinds » (établissements), indenté de deux espaces.
  let s = remplacerUneFois(js, "\n const kinds=", "\n" + BANQUE_FAMILLE + " const kinds=", "banque familiale");
  s = remplacerBloc(s, " const supported=a=>{", " const family=globalThis.familyDashboard;", SUPPORTED, "supported");
  s = remplacerUneFois(s, "questions:supported(a)", "questions:supported(a,origine)", "appel de supported");
  s = remplacerUneFois(s, " function overview(x){", SUITE + " function overview(x){", "fonction suite");
  s = remplacerUneFois(s, "'<p>La relecture n’a pas pu être vérifiée.</p>')+'</div>';", "'<p>La relecture n’a pas pu être vérifiée.</p>')+suite(x)+'</div>';", "écran du résultat");
  s = remplacerUneFois(s, 'drafts.delete(choice);sessionRemove("brouillon:"+choice);sessionSet("remise",choice);',
    'sessionSet("correction:"+choice,x.questions.map(([q,o,c],i)=>d.answers[i]===c?null:{q,ta:o[d.answers[i]]??null,bonne:o[c]}).filter(Boolean));' +
    'drafts.delete(choice);sessionRemove("brouillon:"+choice);sessionSet("remise",choice);', "correction à la remise");
  return s;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  for (const f of FICHIERS) {
    const js = readFileSync(f, "utf8");
    if (js.includes("const bankFamille=")) { console.log("déjà corrigé :", f.pathname.split("/").pop()); continue; }
    writeFileSync(f, corrigerScript(js));
    console.log("corrigé :", f.pathname.split("/").pop());
  }
}
