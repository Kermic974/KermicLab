const careerGuide=[
 {id:"batir",job:"architecte",mini:"arch",icon:"plan",label:"Imaginer un lieu",headline:"Dessiner un abri à l’échelle",copy:"Les angles et les longueurs changent quand tu modifies la pente du toit.",notion:"angles"},
 {id:"observer",job:"meteorologue",mini:"weather",icon:"weather",label:"Comprendre le temps",headline:"Préparer un bulletin météo",copy:"Repère les variations de température et explique ce que les données disent vraiment.",notion:"statistiques"},
 {id:"creer",job:"concepteur-de-jeux-video",mini:"dev",icon:"game",label:"Créer un jeu",headline:"Tester une règle de déplacement",copy:"Essaie deux vitesses. Puis observe dans 2048 comment le double d’une tuile change les décisions du joueur.",notion:"objets-connectes-et-programmation-c4",experience:"jouer-2048",experienceNotion:"puissances",experienceLabel:"Observer les règles dans 2048"},
 {id:"analyser",job:"ingenieur-chimiste",icon:"lab",label:"Enquêter en sciences",headline:"Mesurer l’acidité d’une solution",copy:"Identifie le point d’équivalence sur une courbe de titrage. Le laboratoire de préprod permet de le faire sans matériel.",notion:"acides-et-bases",experience:"labo-titrage",experienceNotion:"acides-et-bases",experienceLabel:"Ouvrir le labo de titrage"}
];

const careerSubjects={"addition-c2":"mathematiques","addition-soustraction-posees-cm":"mathematiques","algorithmes-programmation-cm":"mathematiques","angles-cm":"mathematiques","calcul-mental-cm":"mathematiques","calcul-avec-decimaux-cm":"mathematiques","cercle-compas-cm":"mathematiques","comparer-et-ranger-c2":"mathematiques","division-euclidienne-cm":"mathematiques","doubles-et-moities-c2":"mathematiques","droites-cm":"mathematiques","durees-et-horaires-cm":"mathematiques","echelle-et-plans-cm":"mathematiques","figures-planes-c2":"mathematiques","fractions-operations-cm":"mathematiques","fractions-cm":"mathematiques","fractions-simples-c2":"mathematiques","grands-nombres-cm":"mathematiques","heure-et-calendrier-c2":"mathematiques","longueurs-masses-contenances-cm":"mathematiques","masses-et-contenances-c2":"mathematiques","longueurs-et-mesures-c2":"mathematiques","monnaie-et-euro-c2":"mathematiques","moyenne-et-proportions-cm":"mathematiques","multiples-et-diviseurs-cm":"mathematiques","multiplication-posee-cm":"mathematiques","tables-de-multiplication-c2":"mathematiques","multiplication-posee-ce2-c2":"mathematiques","nombres-decimaux-cm":"mathematiques","nombres-jusqu-a-1000-c2":"mathematiques","nombres-jusqu-a-10000-c2":"mathematiques","nombres-jusqu-a-100-c2":"mathematiques","division-et-partage-c2":"mathematiques","perimetre-aire-cm":"mathematiques","perimetre-et-calcul-mental-c2":"mathematiques","proportionnalite-cm":"mathematiques","reproduire-et-agrandir-cm":"mathematiques","problemes-c2":"mathematiques","problemes-a-etapes-cm":"mathematiques","reperage-plan-cm":"mathematiques","solides-c2":"mathematiques","solides-cm":"mathematiques","soustraction-c2":"mathematiques","symetrie-axiale-cm":"mathematiques","symetrie-et-reperage-c2":"mathematiques","tableaux-graphiques-cm":"mathematiques","tableaux-et-algorithmes-c2":"mathematiques","polygones-cm":"mathematiques","volumes-contenances-cm":"mathematiques","algorithmique-6e":"mathematiques","algorithmique-et-scratch-c4":"mathematiques","angles":"mathematiques","calcul-litteral":"mathematiques","arithmetique":"mathematiques","divisions-6e":"mathematiques","constructions-geometriques-6e":"mathematiques","equations":"mathematiques","fonctions-affines":"mathematiques","fractions":"mathematiques","grandeurs-et-mesures-6e":"mathematiques","nombres-decimaux":"mathematiques","entiers-et-operations-6e":"mathematiques","nombres-relatifs":"mathematiques","notion-de-fonction-c4":"mathematiques","parallelogrammes-et-symetrie-centrale-c4":"mathematiques","perimetres-aires":"mathematiques","pourcentages-et-evolutions-c4":"mathematiques","priorites-operatoires":"mathematiques","probabilites":"mathematiques","proportionnalite":"mathematiques","puissances":"mathematiques","racines-carrees-c4":"mathematiques","reperage-et-donnees-6e":"mathematiques","statistiques":"mathematiques","symetrie-axiale-6e":"mathematiques","pythagore":"mathematiques","thales":"mathematiques","transformations":"mathematiques","triangles-et-constructions-c4":"mathematiques","triangles-et-quadrilateres-6e":"mathematiques","trigonometrie-triangle-rectangle-c4":"mathematiques","vitesse":"mathematiques","volumes":"mathematiques","algorithmique-python-l":"mathematiques","trigo-cercle":"mathematiques","droites-et-systemes":"mathematiques","ensembles-et-logique-l":"mathematiques","fonctions-de-reference-et-transformations-l":"mathematiques","fonctions-de-reference":"mathematiques","geometrie-repere-l":"mathematiques","inequations-et-signe-l":"mathematiques","statistiques-et-echantillonnage-l":"mathematiques","vecteurs":"mathematiques","derivation":"mathematiques","exponentielle":"mathematiques","probabilites-conditionnelles":"mathematiques","produit-scalaire":"mathematiques","second-degre":"mathematiques","suites":"mathematiques","trigonometrie-radian-l":"mathematiques","variables-aleatoires-l":"mathematiques","convexite-l":"mathematiques","denombrement":"mathematiques","geometrie-dans-l-espace":"mathematiques","orthogonalite-et-espace-l":"mathematiques","limites-de-suites-l":"mathematiques","limites-et-continuite":"mathematiques","logarithme":"mathematiques","loi-binomiale":"mathematiques","lois-et-concentration-l":"mathematiques","nombres-complexes-l":"mathematiques","primitives-et-equations-differentielles-l":"mathematiques","integrales":"mathematiques","recurrence":"mathematiques","air-et-matiere-cm":"physique-chimie","eau-air-et-matiere-c2":"physique-chimie","electricite-circuits-cm":"physique-chimie","energie-et-sources-cm":"physique-chimie","etats-et-changements-cm":"physique-chimie","lumiere-et-ombres-cm":"physique-chimie","melanges-et-solutions-cm":"physique-chimie","mouvement-et-vitesse-cm":"physique-chimie","acides-et-bases":"physique-chimie","atomes-et-molecules":"physique-chimie","electricite":"physique-chimie","energie":"physique-chimie","energie-et-signaux-6e":"physique-chimie","etats-de-la-matiere":"physique-chimie","etats-matiere-et-melanges-6e":"physique-chimie","forces-et-poids":"physique-chimie","masse-volumique-et-melanges":"physique-chimie","masse-et-volume-6e":"physique-chimie","mouvement-et-vitesse-6e":"physique-chimie","mouvements":"physique-chimie","lumiere-et-son-6e":"physique-chimie","son-et-lumiere":"physique-chimie","signaux-et-information-c4":"physique-chimie","transformations-chimiques-c4":"physique-chimie","tableau-periodique":"physique-chimie","lois-de-l-electricite-l":"physique-chimie","mouvement-et-interactions-l":"physique-chimie","quantite-de-matiere":"physique-chimie","refraction-et-lentilles":"physique-chimie","solutions-et-concentration-l":"physique-chimie","structure-electronique-et-liaisons-l":"physique-chimie","absorbance-et-dosages":"physique-chimie","acides-bases-et-ph-l":"physique-chimie","conversions-d-energie-l":"physique-chimie","univers-et-atome-l":"physique-chimie","ondes":"physique-chimie","oxydoreduction":"physique-chimie","soleil-et-energie-terrestre-l":"physique-chimie","energie-mecanique":"physique-chimie","cinetique-chimique":"physique-chimie","condensateur-et-circuit-rc":"physique-chimie","diffraction-et-interferences":"physique-chimie","gravitation-et-satellites":"physique-chimie","lois-de-newton":"physique-chimie","radioactivite":"physique-chimie","thermodynamique":"physique-chimie","alimentation-digestion-cm":"svt","animaux-et-plantes-c2":"svt","biodiversite-et-chaines-cm":"svt","classification-du-vivant-cm":"svt","developpement-vegetaux-cm":"svt","evolution-et-fossiles-cm":"svt","milieux-et-saisons-c2":"svt","corps-et-sante-c2":"svt","reproduction-et-puberte-cm":"svt","respiration-circulation-cm":"svt","besoins-et-vie-c2":"svt","terre-et-systeme-solaire-cm":"svt","volcans-et-seismes-cm":"svt","la-cellule":"svt","classification-du-vivant-6e":"svt","ecosystemes-et-biodiversite":"svt","evolution":"svt","organisme-et-effort-6e":"svt","genetique-et-heredite":"svt","meteo-et-climat-c4":"svt","microbes-et-sante-c4":"svt","nutrition-et-alimentation-6e":"svt","nutrition-et-digestion":"svt","photosynthese":"svt","reproduction-et-cycles-de-vie-6e":"svt","reproduction-humaine":"svt","respiration-et-circulation":"svt","sante-et-prevention-c4":"svt","seismes-et-volcans":"svt","systeme-immunitaire":"svt","terre-dans-le-systeme-solaire-6e":"svt","agrosystemes-et-sols":"svt","biodiversite-et-ecosystemes-l":"svt","metabolisme-et-enzymes":"svt","microbiote-et-sante-l":"svt","adn-et-division-cellulaire":"svt","expression-genetique":"svt","mutations-et-variabilite":"svt","photosynthese-et-productivite-l":"svt","structure-de-la-terre":"svt","systeme-nerveux":"svt","cerveau-et-plasticite-l":"svt","climat-et-effet-de-serre":"svt","contraction-musculaire":"svt","domestication-et-selection-l":"svt","evolution-et-selection-naturelle":"svt","glycemie-et-diabete":"svt","histoire-de-la-terre-et-datation":"svt","immunite-adaptative":"svt","meiose-et-brassage-genetique":"svt","science-donnees-et-decision-l":"svt","age-industriel-cm":"histoire","clovis-charlemagne-cm":"histoire","prehistoire-cm":"histoire","guerres-mondiales-cm":"histoire","france-europe-depuis-1945-cm":"histoire","francois-ier-cm":"histoire","gaulois-gallo-romains-cm":"histoire","grandes-periodes-c2":"histoire","henri-iv-cm":"histoire","louis-ix-cm":"histoire","louis-xiv-cm":"histoire","republique-ecole-cm":"histoire","revolution-empire-cm":"histoire","se-reperer-dans-le-temps-c2":"histoire","antiquite":"histoire","chretientes-et-islam-c4":"histoire","colonisations-c4":"histoire","construction-europeenne":"histoire","peuplement-neolithique-6e":"histoire","decolonisation":"histoire","empire-romain-christianisme-6e":"histoire","grece-et-citoyennete-6e":"histoire","guerre-froide":"histoire","lumieres":"histoire","premieres-civilisations-6e":"histoire","monde-depuis-1990":"histoire","monotheisme-juif-6e":"histoire","moyen-age":"histoire","napoleon":"histoire","premiere-guerre-mondiale":"histoire","voyages-d-ulysse-6e":"histoire","renaissance":"histoire","revolution-francaise":"histoire","revolution-industrielle":"histoire","rome-republique-empire-6e":"histoire","seconde-guerre-mondiale":"histoire","feodalite-eglise-et-pouvoirs-c4":"histoire","societe-et-culture-au-xixe-c4":"histoire","temps-modernes":"histoire","totalitarismes":"histoire","traites-et-esclavage-c4":"histoire","ve-republique":"histoire","antiquite-democratie-et-empire-l":"histoire","mediterranee-medievale-l":"histoire","renaissance-reforme-et-etat-l":"histoire","hggsp-puissance-et-frontieres-l":"histoire","hggsp-savoirs-et-memoires-l":"histoire","revolutions-et-nations-xix-l":"histoire","guerre-froide-et-decolonisation-l":"histoire","guerres-mondiales-et-memoires-l":"histoire","communiquer-numerique-cm":"geographie","france-europe-monde-cm":"geographie","habiter-ville-campagne-cm":"geographie","lire-une-carte-cm":"geographie","mieux-habiter-cm":"geographie","paysages-et-ressources-cm":"geographie","paysages-et-habiter-c2":"geographie","planete-terre-et-cartes-c2":"geographie","se-deplacer-transports-cm":"geographie","se-reperer-dans-l-espace-c2":"geographie","monde-en-villes-cm":"geographie","afrique-australe":"geographie","changement-climatique":"geographie","dynamiques-territoriales":"geographie","espaces-productifs":"geographie","espaces-ruraux":"geographie","france-regions":"geographie","france-territoires":"geographie","habiter-la-terre-6e":"geographie","habiter-le-littoral-6e":"geographie","habiter-un-espace-de-faible-densite-6e":"geographie","habiter-une-metropole-6e":"geographie","habiter-6e":"geographie","croquis-et-cartes-c4":"geographie","mers-oceans":"geographie","metropolisation":"geographie","migrations":"geographie","mobilites":"geographie","mondialisation":"geographie","question-demographique-c4":"geographie","ressources":"geographie","risques-naturels":"geographie","tourisme":"geographie","union-europeenne":"geographie","urbanisation":"geographie","societes-et-environnement-l":"geographie","territoires-urbains-et-ruraux-l":"geographie","france-et-europe-dans-la-mondialisation-l":"geographie","espaces-et-puissances-mondiales-l":"geographie","dynamiques-regionales-et-developpement-l":"geographie","devise-republique-cm":"emc","droits-de-l-enfant-cm":"emc","citoyen-et-engagement-cm":"emc","laicite-et-liberte-cm":"emc","regles-et-justice-cm":"emc","republique-et-citoyens-c2":"emc","respect-et-egalite-cm":"emc","securite-ecrans-et-environnement-c2":"emc","securite-et-prevention-cm":"emc","numerique-responsable-cm":"emc","vivre-ensemble-c2":"emc","citoyennete":"emc","defense-et-paix-c4":"emc","democratie":"emc","discrimination":"emc","droit-et-regle-6e":"emc","droits-de-lhomme":"emc","egalite":"emc","engagement-civique":"emc","esprit-critique-et-medias-6e":"emc","esprit-critique-et-medias-c4":"emc","etat-de-droit":"emc","fraternite":"emc","interet-general":"emc","justice":"emc","laicite":"emc","liberte":"emc","numerique-et-donnees-c4":"emc","engagement-et-solidarite-6e":"emc","regles-vivre-ensemble-6e":"emc","emc-numerique-et-citoyennete-l":"emc","emc-democratie-et-institutions-l":"emc","emc-egalite-et-lutte-discriminations-l":"emc","emc-engagement-et-defense-l":"emc","emc-libertes-et-droits-l":"emc","emc-justice-et-securite-l":"emc","hlp-humanites-litterature-et-philosophie-l":"philosophie","art":"philosophie","bonheur":"philosophie","conscience":"philosophie","devoir":"philosophie","etat":"philosophie","inconscient":"philosophie","justice-philosophie":"philosophie","langage":"philosophie","liberte-philosophie":"philosophie","nature":"philosophie","philosophie-liberte-et-justice-l":"philosophie","raison":"philosophie","religion":"philosophie","science":"philosophie","technique":"philosophie","temps":"philosophie","travail":"philosophie","verite":"philosophie","materiaux-et-recyclage-cm":"technologie","objets-electriques-et-materiaux-c2":"technologie","objets-techniques-cm":"technologie","energie-et-materiaux-c4":"technologie","materiaux-et-environnement-6e":"technologie","objets-connectes-et-programmation-c4":"technologie","objets-techniques-6e":"technologie","programmation-et-robots-6e":"technologie","conception-et-prototypage-c4":"technologie","snt-internet-et-reseaux-l":"technologie","snt-donnees-et-web-l":"technologie","nsi-bases-de-donnees-et-systemes-l":"technologie","nsi-algorithmes-et-donnees-l":"technologie","si-conception-et-modelisation-l":"technologie","anglais-vocabulaire-quotidien-cm":"anglais","anglais-bonjour-c2":"anglais","anglais-gouts-et-actions-cm":"anglais","anglais-famille-et-animaux-c2":"anglais","anglais-lieux-et-pays-cm":"anglais","anglais-se-presenter-cm":"anglais","anglais-3e-c4":"anglais","anglais-4e-c4":"anglais","anglais-5e-c4":"anglais","anglais-routine-et-habiletes-6e":"anglais","anglais-se-presenter-6e":"anglais","anglais-culture-et-civilisation-l":"anglais","anglais-grammaire-et-temps-l":"anglais","anglais-expression-orale-et-ecrite-l":"anglais","arts-couleurs-cm":"arts-plastiques","arts-couleurs-et-formes-c2":"arts-plastiques","arts-formes-et-composition-cm":"arts-plastiques","arts-oeuvre-et-engagement-c4":"arts-plastiques","arts-image-et-representation-c4":"arts-plastiques","arts-representation-et-espace-6e":"arts-plastiques","arts-plastiques-creation-et-engagement-l":"arts-plastiques","musique-sons-et-chansons-c2":"musique","musique-notes-et-rythme-cm":"musique","musique-voix-et-ecoute-cm":"musique","musique-creation-et-engagement-c4":"musique","musique-genres-et-formes-c4":"musique","musique-lire-et-chanter-6e":"musique","musique-ecoute-creation-et-histoire-l":"musique","eps-bouger-et-jouer-c2":"eps","eps-sante-et-echauffement-cm":"eps","eps-jeux-collectifs-et-athletisme-cm":"eps","eps-endurance-et-sante-c4":"eps","eps-sports-collectifs-et-arbitrage-c4":"eps","eps-endurance-et-sports-collectifs-6e":"eps","eps-sante-et-performance-l":"eps","accords-cm":"francais","lecture-comprehension-cm":"francais","conjugaison-cm":"francais","discours-rapporte-cm":"francais","ecrire-un-recit-cm":"francais","ecrire-et-comptines-c2":"francais","fonctions-dans-la-phrase-cm":"francais","formation-des-mots-cm":"francais","groupe-nominal-cm":"francais","homophones-et-orthographe-c2":"francais","homophones-cm":"francais","lettres-et-sons-c2":"francais","lire-et-comprendre-c2":"francais","nature-des-mots-cm":"francais","noms-et-determinants-c2":"francais","orthographe-lexicale-cm":"francais","temps-des-verbes-c2":"francais","la-phrase-c2":"francais","singulier-pluriel-masculin-feminin-c2":"francais","poesie-cm":"francais","ponctuation-et-dialogue-cm":"francais","pronoms-et-reprises-cm":"francais","resumer-et-expliquer-cm":"francais","syllabes-et-mots-c2":"francais","types-de-textes-cm":"francais","types-et-formes-de-phrases-cm":"francais","verbe-sujet-adjectif-c2":"francais","vocabulaire-cm":"francais","vocabulaire-et-dictionnaire-c2":"francais","accords":"francais","orthographe-grammaticale-6e":"francais","analyse-texte":"francais","argumentation":"francais","contes-fables-mythes-6e":"francais","denoncer-les-travers-de-la-societe-c4":"francais","ecrire-pour-raconter-et-decrire-6e":"francais","ecrire-et-reecrire-c4":"francais","figures-de-style":"francais","grammaire-de-la-phrase-5e-c4":"francais","recit-d-aventures-6e":"francais","poesie-6e":"francais","grammaire-phrase-complexe":"francais","poesie":"francais","recits-d-aventures-et-voyages-c4":"francais","roman":"francais","sujet-verbe-complements-6e":"francais","conjugaison-temps":"francais","temps-du-recit-6e":"francais","theatre":"francais","vocabulaire-et-etymologie-6e":"francais","vocabulaire-et-orthographe-c4":"francais","langue-et-style-l":"francais","argumentation-et-litterature-d-idees-l":"francais","poesie-et-lyrisme-l":"francais","roman-et-recit-l":"francais","theatre-et-representation-l":"francais","litterature-didees":"francais","oral-et-eaf-l":"francais","chomage":"ses","croissance-economique":"ses","inegalites":"ses","marche-concurrentiel":"ses","ses-marches-et-prix-l":"ses","monnaie":"ses","socialisation":"ses","ses-economie-et-croissance-l":"ses","mobilite-sociale":"ses","mondialisation-commerce":"ses","opinion-publique":"ses","ses-structure-sociale-et-sociologie-l":"ses","ses-travail-chomage-et-protection-l":"ses","justice-sociale":"ses"};
const careerPublishedIds=new Set(Object.keys(careerSubjects));
/* Comptage des seules notions publiées, dédupliquées par slug.
   Les six familles et l’échelle sont identiques pour toutes les fiches. */
const careerRadar=(()=>{
 const axes=[
  {label:"Mathématiques",short:"Maths",subjects:["mathematiques"]},
  {label:"Sciences",short:"Sciences",subjects:["physique-chimie","svt"]},
  {label:"Technologie",short:"Techno",subjects:["technologie"]},
  {label:"Langues et expression",short:"Langues",subjects:["francais","anglais"]},
  {label:"Histoire, géographie et société",short:"Société",subjects:["histoire","geographie","emc","philosophie","ses"]},
  {label:"Arts et sport",short:"Arts · sport",subjects:["arts-plastiques","musique","eps"]}
 ];
 const bySubject=new Map(axes.flatMap((axis,i)=>axis.subjects.map(sub=>[sub,i])));
 function group(entries,subjects){
  const found=axes.map(()=>[]),seen=new Set();
  for(const entry of entries){
   if(seen.has(entry.slug))continue;
   const i=Object.hasOwn(subjects,entry.slug)?bySubject.get(subjects[entry.slug]):undefined;
   if(i===undefined)continue;
   seen.add(entry.slug);found[i].push(entry);
  }
  return found;
 }
 function scale(max){
  // Quatre anneaux à unité commune, loin des échelles normalisées par métier.
  const interval=max>40?Math.ceil(max/20)*5:max>20?10:max>12?5:max>8?3:max>4?2:1;
  return {interval,limit:interval*4};
 }
 const plural=n=>n+(n===1?" notion":" notions");
 const point=(i,r)=>{
  const angle=i*Math.PI/3-Math.PI/2;
  return [(160+Math.cos(angle)*r).toFixed(2),(120+Math.sin(angle)*r).toFixed(2)];
 };
 const xy=p=>'x="'+p[0]+'" y="'+p[1]+'"';
 function byTeacher(entries,teacher){
  const buckets=new Map();
  for(const entry of entries){
   const prof=teacher(entry.slug)||{agent:"lia",label:"Lia"};
   if(!buckets.has(prof.agent))buckets.set(prof.agent,{id:prof.agent,label:prof.label,entries:[]});
   buckets.get(prof.agent).entries.push(entry);
  }
  return [...buckets.values()].sort((a,b)=>Number(a.id==="lia")-Number(b.id==="lia")||
   b.entries.length-a.entries.length||a.label.localeCompare(b.label,"fr"));
 }
 function render(groups,range,link,esc,teacher){
  const total=groups.reduce((a,g)=>a+g.length,0);
  if(!total)return '<section class="career-block career-detail-notions" id="radar-metier"><h4>Les notions liées à ce métier</h4><p>Aucune notion publiée n’est reliée à cette fiche dans le catalogue actuel.</p></section>';
  const labels=axes.map((a,i)=>{
   const right=i===1||i===2,left=i===4||i===5;
   const [x,y]=point(i,98);
   return '<text class="career-radar-label" '+xy([right?239:left?81:x,y])+' text-anchor="'+(right?"start":left?"end":"middle")+'" dominant-baseline="middle">'+esc(a.short)+'</text>';
  }).join("");
  const points=r=>axes.map((_,i)=>point(i,r(i)).join(",")).join(" ");
  const web=[.25,.5,.75,1].map(level=>'<polygon class="career-radar-ring" points="'+points(()=>81*level)+'"/>').join("");
  const rays=axes.map((_,i)=>{const [x,y]=point(i,81);return '<line class="career-radar-ray" x1="160" y1="120" x2="'+x+'" y2="'+y+'"/>';}).join("");
  const radius=i=>81*groups[i].length/range.limit;
  const nodes=groups.map((g,i)=>{const [x,y]=point(i,radius(i));return g.length?'<circle class="career-radar-dot" cx="'+x+'" cy="'+y+'" r="3.8"/>':"";}).join("");
  const counts=axes.map((a,i)=>'<li><span>'+esc(a.label)+'</span><strong>'+plural(groups[i].length)+'</strong></li>').join("");
  const buckets=byTeacher(groups.flat(),teacher);
  const rows=buckets.map((bucket,i)=>{
   const items=[...bucket.entries].sort((a,b)=>a.titre.localeCompare(b.titre,'fr'));
   const fallback=bucket.id==="lia";
   const head='<span class="career-radar-axis">'+esc(fallback?"Lia · sans professeur dédié":bucket.label)+'</span><span class="career-radar-value">'+plural(items.length)+'</span>';
   const renderList=xs=>'<ul class="career-radar-lessons">'+xs.map(n=>'<li>'+link(n.slug,n.titre,bucket)+'</li>').join("")+'</ul>';
   const more=items.length>5?'<details class="career-teacher-more"><summary>Afficher '+plural(items.length-5)+' de plus</summary>'+renderList(items.slice(5))+'</details>':"";
   return '<li'+(fallback?' class="career-radar-fallback"':'')+'><details'+(i===0?' open':'')+'><summary class="career-radar-row">'+head+'</summary>'+renderList(items.slice(0,5))+more+'</details></li>';
  }).join("");
  const axisLabels=[0,1,2,3,4].map(i=>String(i*range.interval)).join(" · ");
  return '<section class="career-block career-detail-notions career-radar" id="radar-metier" aria-labelledby="titre-radar-metier" tabindex="-1">'+
   '<div class="career-radar-head"><div><p class="kicker">LES COURS DERRIÈRE LE MÉTIER</p><h4 id="titre-radar-metier">Quelles notions explorer&nbsp;?</h4></div><strong class="career-radar-total">'+plural(total)+(total===1?' liée':' liées')+'</strong></div>'+
   '<p class="career-radar-explain">Chaque axe compte les fiches de cours publiées et liées au métier. Ce n’est ni une note ni un niveau à atteindre.</p>'+
   '<div class="career-radar-body"><figure class="career-radar-figure"><svg class="career-radar-chart" viewBox="0 0 320 241" aria-hidden="true" focusable="false">'+web+rays+
   '<polygon class="career-radar-shape" points="'+points(radius)+'"/>'+nodes+labels+'</svg><figcaption>Échelle commune&nbsp;: '+axisLabels+' notions par axe</figcaption><details class="career-radar-counts"><summary>Détail du radar par matière</summary><ul>'+counts+'</ul></details></figure>'+
   '<div class="career-radar-text"><h5>Notions par professeur IA</h5><p class="mini">Ouvre un groupe pour lire une notion ou poser une question.</p><ul class="career-radar-axes">'+rows+'</ul></div></div></section>';
 }
 return {group,scale,byTeacher,render};
})();

const careerPositionFixture=[{"id":"acides-et-bases","score":70},{"id":"anglais-3e-c4","score":81},{"id":"arts-oeuvre-et-engagement-c4","score":100},{"id":"conception-et-prototypage-c4","score":75},{"id":"construction-europeenne","score":82},{"id":"eps-endurance-et-sante-c4","score":95},{"id":"forces-et-poids","score":85},{"id":"france-regions","score":82},{"id":"grammaire-phrase-complexe","score":78},{"id":"musique-creation-et-engagement-c4","score":88},{"id":"numerique-et-donnees-c4","score":91},{"id":"objets-connectes-et-programmation-c4","score":97},{"id":"probabilites","score":92},{"id":"seconde-guerre-mondiale","score":95},{"id":"statistiques","score":88},{"id":"systeme-immunitaire","score":75},{"id":"union-europeenne","score":79},{"id":"vocabulaire-et-orthographe-c4","score":73},{"id":"volumes","score":89}];
/* Positionnement de recette : un axe par notion, sur une échelle 0–100.
   Les résultats du Parcours et les scores simulés ne se mélangent jamais. */
const careerPosition=(()=>{
 const PAGE=6,root="/maquette-parcours", slugOK=id=>typeof id==="string"&&/^[a-z0-9-]{1,140}$/.test(id);
 const example=rows=>({valid:true, scores:new Map(rows.filter(r=>slugOK(r?.id)&&Number.isInteger(r.score)&&r.score>=0&&r.score<=100)
  .map(r=>[r.id,{value:r.score}])), prepared:new Set()});
 function simulation(data){
  return data?.simulation===true&&data.niveau==="3e"&&Array.isArray(data.notions)?example(data.notions):null;
 }
 function results(data){
  const max=data?.questionTotal;
  if(data?.role!=="enfant"||data.niveau!=="3e"||!Number.isInteger(max)||max<1||max>30||!Array.isArray(data.resultats)||!data.notions||typeof data.notions!=="object")return null;
  const scores=new Map(),prepared=new Set();
  for(const r of data.resultats){
   if(!slugOK(r?.notion)||!Object.hasOwn(data.notions,r.notion))continue;
   if(r.prepare===1)prepared.add(r.notion);
   if(Number.isInteger(r.essais)&&r.essais>0&&Number.isInteger(r.meilleur)&&r.meilleur>=0&&r.meilleur<=max)
    scores.set(r.notion,{value:Math.round(100*r.meilleur/max),raw:r.meilleur,total:max});
  }
  return {valid:true,scores,prepared};
 }
 async function load(conn){
  const out=await Promise.allSettled([
   conn.request("/maquette/programme-3e"),
   conn.request("/maquette/progression")
  ]);
  return {real:out[0].status==="fulfilled"?results(out[0].value):null,sim:out[1].status==="fulfilled"?simulation(out[1].value):null};
 }
 const ring=[.25,.5,.75,1];
 function plot(entries){
  const slots=Math.max(3,entries.length);
  const point=(i,r)=>{
   const a=2*Math.PI*i/slots-Math.PI/2;
   return [(140+Math.cos(a)*r).toFixed(2),(113+Math.sin(a)*r).toFixed(2)];
  };
  const full=(_,i)=>i;
  const slotList=Array.from({length:slots},full);
  const web=ring.map(r=>'<polygon class="cp-grid" points="'+slotList.map(i=>point(i,83*r).join(",")).join(" ")+'"/>').join("");
  const line=(i,j,cls,ir,jr)=>{
   const [x,y]=point(i,ir),[u,v]=point(j,jr);
   return '<line class="'+cls+'" x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'"/>';
  };
  const radius=i=>83*entries[i].record.value/100;
  const all=entries.length>=3&&entries.every(x=>x.record);
  const area=all?'<polygon class="cp-area" points="'+entries.map((_,i)=>point(i,radius(i)).join(",")).join(" ")+'"/>':"";
  const rays=entries.map((n,i)=>line(i,i,n.record?"cp-axis":"cp-axis cp-axis--missing",0,83)).join("");
  const arc=entries.map((n,i)=>{
   const j=i+1;if(all||j>=entries.length||!n.record||!entries[j].record)return "";
   return line(i,j,"cp-trace",radius(i),radius(j));
  }).join("");
  const dots=entries.map((n,i)=>{
   const [x,y]=point(i,100),[u,v]=n.record?point(i,radius(i)):["",""];
   return '<text class="cp-num" x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="middle">'+(i+1)+'</text>'+
    (n.record?'<circle class="cp-point" cx="'+u+'" cy="'+v+'" r="4"/>':"");
  }).join("");
  return '<svg class="cp-chart" viewBox="0 0 280 226" aria-hidden="true" focusable="false">'+web+rays+area+arc+dots+'</svg>';
 }
 function render(entries,model,esc){
  const modelState=model.mode,source=model.source,pending=model.pending;
  const basics='<p class="kicker">PROGRESSION · UN AXE PAR NOTION</p><h4 id="titre-positionnement-metier">Mon radar de positionnement</h4>';
  const shell=body=>'<section class="career-block career-position" id="positionnement-metier" aria-labelledby="titre-positionnement-metier" tabindex="-1">'+basics+body+'</section>';
  if(modelState==="private")return shell('<p>Le positionnement personnel est réservé au compte élève. Les notions et les professeurs restent accessibles sur cette fiche.</p>');
  if(!entries.length)return shell('<p>Aucune notion publiée n’est reliée à ce métier.</p>');
  if(pending)return shell('<p role="status">Chargement du positionnement…</p>');
  const sourceControls=model.connected?
   '<div class="cp-controls" role="group" aria-label="Source du positionnement"><button type="button" class="secondary" data-position-source="real" aria-pressed="'+(source==="real")+'">Essais du Parcours 3e</button><button type="button" class="secondary" data-position-source="sim" aria-pressed="'+(source==="sim")+'">Scores simulés</button></div>':"";
  const data=model[source];
  if(!data)return shell(sourceControls+'<p>Impossible de charger cette source. Aucun score n’est affiché.</p>');
  const rows=entries.map(n=>({...n,record:data.scores.get(n.slug)||null,prepared:data.prepared.has(n.slug)}))
   .sort((a,b)=>Number(!!b.record)-Number(!!a.record)||(a.record&&b.record?a.record.value-b.record.value:0)||a.titre.localeCompare(b.titre,"fr"));
  const scored=rows.filter(n=>!!n.record).length;
  const filtered=model.filter==="scored"?rows.filter(n=>!!n.record):model.filter==="missing"?rows.filter(n=>!n.record):rows;
  const totalPages=Math.max(1,Math.ceil(filtered.length/PAGE)),page=Math.min(Math.max(0,model.page||0),totalPages-1);
  const items=filtered.slice(page*PAGE,(page+1)*PAGE);
  const note=source==="sim"?'<span class="demo-badge">Scores simulés</span> Exemple du jeu de données de recette.':'Meilleur score obtenu à un essai du Parcours 3e en préprod. Ce n’est pas une note scolaire.';
  const lines=items.map((n,i)=>'<li><span class="cp-index" aria-hidden="true">'+(i+1)+'</span><div><a href="'+root+'/parcours?notion='+encodeURIComponent(n.slug)+'">'+esc(n.titre)+'</a><span class="cp-status">'+
   (n.record?'<strong>'+n.record.value+'&nbsp;%</strong>'+(n.record.total?' · '+n.record.raw+'/'+n.record.total+' bonnes réponses':''):(n.prepared?'Préparée, non évaluée':'Non évaluée'))+'</span></div></li>').join("");
  const filters=Object.entries({all:"Toutes",scored:"Évaluées",missing:"Non évaluées"}).map(([k,v])=>'<button type="button" class="secondary" data-position-filter="'+k+'" aria-pressed="'+(model.filter===k)+'">'+v+'</button>').join("");
  const nav=totalPages>1?'<div class="cp-controls cp-pager"><button type="button" class="secondary" data-position-page="'+(page-1)+'"'+(page===0?' disabled':'')+'>Précédentes</button><span>Page '+(page+1)+' sur '+totalPages+'</span><button type="button" class="secondary" data-position-page="'+(page+1)+'"'+(page+1===totalPages?' disabled':'')+'>Suivantes</button></div>':"";
  return shell(sourceControls+'<p class="cp-note">'+note+'</p><p><strong>'+scored+' sur '+rows.length+'</strong> '+(source==="sim"?"avec un score simulé":"avec un résultat")+'. Sans résultat ne veut pas dire zéro.</p>'+
   '<div class="cp-controls" role="group" aria-label="Filtrer les notions du radar">'+filters+'</div>'+
   (items.length?'<div class="cp-body"><figure>'+plot(items)+'<figcaption>0 à 100&nbsp;%. Axe pointillé&nbsp;: sans résultat.</figcaption></figure><ol class="cp-notions" aria-label="Résultats affichés">'+lines+'</ol></div>':'<p>Aucune notion pour ce filtre.</p>')+nav);
 }
 return {example,simulation,results,load,render};
})();

/* Explorer les liens du référentiel sans confondre filtre et ouverture d’un cours. */
const careerNotionExplore=(()=>{
 const size=5;
 const subjects={
  mathematiques:"Mathématiques", "physique-chimie":"Physique-chimie", svt:"SVT", technologie:"Technologie",
  francais:"Français", anglais:"Anglais", histoire:"Histoire", geographie:"Géographie", emc:"EMC", philosophie:"Philosophie",
  ses:"SES", "arts-plastiques":"Arts plastiques", musique:"Musique", eps:"EPS", other:"Autres"
 };
 const subjectFor=(entry,lookup)=>lookup[entry.slug]&&Object.hasOwn(subjects,lookup[entry.slug])?lookup[entry.slug]:"other";
 const fold=value=>String(value??"").normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase();
 const sort=(a,b)=>a.localeCompare(b,"fr");
 function listing(entries,subjectIndex,state){
  const words=fold(state.query).trim().split(/\s+/).filter(Boolean);
  const items=entries.filter(n=>(!state.subject||subjectFor(n,subjectIndex)===state.subject)&&words.every(w=>fold(n.titre+" "+subjects[subjectFor(n,subjectIndex)]).includes(w)))
   .sort((a,b)=>sort(a.titre,b.titre));
  const pages=Math.max(1,Math.ceil(items.length/size)), page=Math.min(pages-1,Math.max(0,state.page||0));
  return {length:items.length, pages,page, items:items.slice(page*size,(page+1)*size)};
 }
 const noun=(size,one,many)=>size+" "+(size===1?one:many);
 function panel(entries,subjectIndex,state,count,esc){
  const {length,pages,page,items}=listing(entries,subjectIndex,state);
  return '<p id="career-explore-count" class="mini" role="status">'+noun(length,"notion trouvée","notions trouvées")+'</p>'+
   (items.length?'<ul class="career-explore-list">'+items.map(n=>{
    const subject=subjects[subjectFor(n,subjectIndex)], links=noun(count(n.id),"métier lié","métiers liés");
    return '<li><button type="button" class="career-explore-row" data-career-action="explore-notion" data-career-val="'+esc(n.id)+'" aria-label="'+esc("Voir "+links+" à la notion « "+n.titre+" »")+'">'+
     '<span class="career-explore-name"><strong>'+esc(n.titre)+'</strong><span>'+esc(subject)+'</span></span><span class="career-explore-target"><span>'+esc(links)+'</span><span aria-hidden="true">→</span></span></button></li>';
   }).join("")+'</ul>':'<p class="career-explore-empty">Aucune notion ne correspond à cette recherche.</p>')+
   (pages>1?'<div class="career-explore-nav"><button type="button" class="secondary" data-career-action="explore-page" data-career-val="'+(page-1)+'"'+(page===0?' disabled':'')+'>Précédentes</button><span>Page '+(page+1)+' sur '+pages+'</span><button type="button" class="secondary" data-career-action="explore-page" data-career-val="'+(page+1)+'"'+(page+1===pages?' disabled':'')+'>Suivantes</button></div>':"");
 }
 function section(entries,subjectsIndex,state,count,esc){
  if(!entries.length)return "";
  const opts=[...new Set(entries.map(n=>subjectFor(n,subjectsIndex)))].sort((a,b)=>sort(subjects[a],subjects[b]));
  return '<details class="career-block career-explore" id="career-notion-explore"'+(state.open?' open':'')+'><summary><span>Explorer les métiers par notion</span><strong>'+noun(entries.length,"notion","notions")+'</strong></summary>'+
   '<p>Choisis une notion pour voir les métiers qui y sont liés. Pour lire le cours, utilise les liens de Mon parcours dans la fiche.</p>'+
   '<div class="career-explore-controls"><label class="career-field" for="career-explore-query">Chercher une notion<input id="career-explore-query" type="search" autocomplete="off" maxlength="80" placeholder="Ex. climat, statistiques…" value="'+esc(state.query)+'"></label>'+
   '<label class="career-field" for="career-explore-subject">Matière<select id="career-explore-subject"><option value="">Toutes les matières</option>'+
   opts.map(k=>'<option value="'+esc(k)+'"'+(state.subject===k?' selected':'')+'>'+esc(subjects[k])+'</option>').join("")+'</select></label></div>'+
   '<div id="career-explore-results" tabindex="-1">'+panel(entries,subjectsIndex,state,count,esc)+'</div></details>';
 }
 return {section,panel,listing};
})();

(() => {
 "use strict";
 const ref=referentielMetiers, root=document.getElementById("referentiel");
 if(!root)return;
 const path="/maquette-parcours", $=id=>document.getElementById(id);
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const normalize=v=>String(v??"").normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase();
 const by=(list,key="id")=>new Map(list.map(x=>[x[key],x]));
 const jobsBy=by(ref.metiers), disciplinesBy=by(ref.disciplines), categoriesBy=by(ref.categories), contextsBy=by(ref.contextes);
 const curated={architecte:"arch",meteorologue:"weather","concepteur-de-jeux-video":"dev"};
 const selectedJob={arch:"architecte",weather:"meteorologue",dev:"concepteur-de-jeux-video"};
 const guide=careerGuide.filter(item=>jobsBy.has(item.job)&&careerPublishedIds.has(item.notion));
 const symbols={
  plan:'<path d="M5 24V15L16 5l11 10v9M2 17 16 4l14 13M13 24v-7h6v7M4 27h24"/>',
  weather:'<circle cx="23" cy="10" r="5"/><path d="M7 25a5 5 0 0 1-1-10 8 8 0 0 1 15 0 5 5 0 0 1 1 10H7Zm15-24v3m8 6h2"/>',
  game:'<path d="M7 10h18l4 14q0 4-4 3l-5-5h-8l-5 5q-4 1-4-3l4-14Zm0 7h8m-4-4v8m10-5h1m2 3h1"/>',
  lab:'<path d="M12 4h8m-6 0v9L6 25q-2 4 3 4h14q5 0 3-4l-8-12V4M10 22h12m-5-3h1m-5 6h1"/>'
 };
 const icon=key=>'<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+symbols[key]+'</svg>';
 const getNotion=id=>Object.hasOwn(ref.notions,id)?ref.notions[id]:null;
 const idsFor=m=>[...new Set((m?.disciplines||[]).flatMap(d=>disciplinesBy.get(d)?.notions||[]))].filter(getNotion);
 const linksByJob=new Map(ref.metiers.map(m=>[m.id,idsFor(m)])), linksByNotion=new Map();
 for(const [job,ids] of linksByJob)for(const id of ids){
  if(!linksByNotion.has(id))linksByNotion.set(id,new Set());
  linksByNotion.get(id).add(job);
 }
 const notionCount=id=>linksByNotion.get(id)?.size||0;
 const exploreEntries=m=>(linksByJob.get(m.id)||[]).map(id=>({id,...getNotion(id)}));
 let exploreState={job:null,query:"",subject:"",page:0,open:false}, notionReturn=null;
 function exploreMarkup(m){
  if(exploreState.job!==m.id)exploreState={job:m.id,query:"",subject:"",page:0,open:false};
  return careerNotionExplore.section(exploreEntries(m),careerSubjects,exploreState,notionCount,esc);
 }
 function refillExplore(){
  const m=jobsBy.get(selected),area=$("career-explore-results");
  if(m&&area)area.innerHTML=careerNotionExplore.panel(exploreEntries(m),careerSubjects,exploreState,notionCount,esc);
 }
 const radarData=m=>careerRadar.group(idsFor(m).map(getNotion),careerSubjects);
 const radarRange=careerRadar.scale(ref.metiers.reduce((max,m)=>Math.max(max,...radarData(m).map(group=>group.length)),0));
 const category=m=>categoriesBy.get(m.categorie)?.libelle||"Famille non renseignée";
 const lvl=m=>Object.hasOwn(ref.niveaux,m.niveauAcces)?ref.niveaux[m.niveauAcces]:"";
 const contents=ref.metiers.map(m=>({m, index:normalize([m.nom,category(m),...(m.synonymes||[]),...(m.gestes||[]),...(m.disciplines||[]).flatMap(id=>[disciplinesBy.get(id)?.nom,...(disciplinesBy.get(id)?.savoirFaire||[])]),...idsFor(m).map(id=>getNotion(id)?.titre)].filter(Boolean).join(" "))}));
 const option=(id,label)=>'<option value="'+esc(id)+'">'+esc(label)+'</option>';
 $("career-category").innerHTML=option("","Toutes les familles")+ref.categories.map(c=>option(c.id,c.libelle)).join("");
 $("career-level").innerHTML=option("","Tous les niveaux")+Object.entries(ref.niveaux).map(([id,label])=>option(id,label)).join("");
 $("career-sources").innerHTML="Données du référentiel public KermicLab, relevées le 5 décembre 2026. Sources : "+ref.sources.map(s=>esc(s.producteur)+" · "+(/^https:\/\/www\.data\.gouv\.fr\/datasets\/[a-z0-9-]+$/.test(s.url)?'<a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.nom)+'</a>':esc(s.nom))+" ("+esc(s.date)+", "+esc(s.licence)+")").join(" ; ")+".";
 const directJob=typeof URLSearchParams==="function"?new URLSearchParams(location.search||"").get("metier"):null;
 let selected=jobsBy.has(directJob)?directJob:Object.hasOwn(selectedJob,state.job)?selectedJob[state.job]:"architecte", count=18, facet=null, currentView="referentiel";
 const conn=typeof recetteConnexion==="undefined"?null:recetteConnexion;
 const connected=!!conn?.active, owns=connected&&conn.role==="eleve";
 const position={mode:connected&&!owns?"private":"public",connected:owns,pending:owns,source:owns?"real":"sim",filter:"all",page:0,job:null,
  real:null,sim:connected?null:careerPosition.example(careerPositionFixture)};
 let positionDemo=null;
function afficherPositionnementMetierDemo(data){
 if(data?.source!=="simulation"||data.reference!==100||!Array.isArray(data.axes)||data.axes.length!==6)return "";
 const axes=data.axes;
 if(axes.some(x=>!Number.isInteger(x?.indice)||x.indice<0||x.indice>125))return "";
 const h=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const moyenne=axes.reduce((a,x)=>a+x.indice,0)/axes.length, f=new Intl.NumberFormat("fr-FR",{maximumFractionDigits:1});
 const pt=(i,v)=>{const a=i*Math.PI/3-Math.PI/2,r=v*.74;return [120+r*Math.cos(a),116+r*Math.sin(a)].map(x=>x.toFixed(1));};
 const shape=v=>axes.map((_,i)=>pt(i,typeof v==="number"?v:v[i]).join(",")).join(" ");
 const lines=axes.map((_,i)=>{const [x,y]=pt(i,125),[tx,ty]=pt(i,143);return '<path d="M120 116 L'+x+' '+y+'"/><text x="'+tx+'" y="'+ty+'" dy=".35em" text-anchor="middle">'+(i+1)+'</text>';}).join("");
 const graph='<svg class="pos-demo-graph" viewBox="0 0 240 232" aria-hidden="true"><g class="pos-demo-axes">'+lines+'</g>'+[50,75,125].map(v=>'<polygon class="pos-demo-grid" points="'+shape(v)+'"/>').join("")+'<polygon class="pos-demo-target" points="'+shape(100)+'"/><polygon class="pos-demo-score" points="'+shape(axes.map(x=>x.indice))+'"/>'+axes.map((x,i)=>{const [a,b]=pt(i,x.indice);return '<circle cx="'+a+'" cy="'+b+'" r="3.3" class="pos-demo-dot"/>';}).join("")+'</svg>';
 const verdict=i=>i>100?"Au-dessus de l’attendu":i===100?"À l’attendu":"À consolider";
 const rows=axes.map((x,i)=>'<tr><th scope="row"><span class="pos-demo-number">'+(i+1)+'</span>'+h(x.label)+'</th><td><strong>'+h(x.indice)+' %</strong><small>'+h(verdict(x.indice))+'</small></td></tr>').join("");
 const diag=axes.map((x,i)=>'<li><strong>'+h(x.label)+' · '+h(x.indice)+' %</strong><p><b>Mise en situation :</b> '+h(x.scenario)+'</p><p><b>Retour simulé :</b> '+h(x.retour)+'</p></li>').join("");
 return '<section class="pos-demo-card" id="positionnement-metier-demo" aria-labelledby="titre-pos-demo"><header><p class="kicker">TEST SIMULÉ · BASE 100</p><h3 id="titre-pos-demo">Mon positionnement métier</h3><p>'+h(data.profession)+' · Trois disciplines et trois gestes métier, pondérés à parts égales.</p></header>'+
 '<div class="pos-demo-kpi"><div><strong>'+h(f.format(moyenne))+' %</strong><span>Indice moyen</span></div><div><strong>'+Math.min(...axes.map(x=>x.indice))+'–'+Math.max(...axes.map(x=>x.indice))+' %</strong><span>Étendue des axes</span></div><div><strong>'+axes.filter(x=>x.indice>=100).length+' / 6</strong><span>Axes à l’attendu ou au-dessus</span></div></div>'+
 '<div class="pos-demo-body"><figure>'+graph+'<figcaption><span>Indice simulé</span> <span>Attendu : 100 %</span></figcaption></figure><table><caption class="sr">Résultats simulés par axe</caption><thead><tr><th scope="col">Axe</th><th scope="col">Indice</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
 '<details><summary>Voir les six mises en situation et les pistes de travail</summary><ol class="pos-demo-scenarios">'+diag+'</ol></details><p class="mini">100 % représente l’attendu du scénario. Au-delà, la performance simulée le dépasse. Ces indices ne sont ni des notes d’examen ni une validation professionnelle.</p></section>';
}
 function positionMarkup(m){
  if(position.job!==m.id){position.job=m.id;position.filter="all";position.page=0;}
  return careerPosition.render(radarData(m).flat(),position,esc);
 }
 function refreshPosition(){
  const place=$("positionnement-metier"),job=jobsBy.get(selected);
  if(job&&place)place.outerHTML=positionMarkup(job);
 }
 if(connected&&conn.role==="parent")void conn.request("/maquette/positionnement-metier-demo").then(data=>{
  positionDemo=data?.positionnement||null;if(positionDemo?.metier!==selected)return;renderDetail();
  if(location.hash==="#positionnement-metier-demo")document.getElementById("positionnement-metier-demo")?.scrollIntoView();
 }).catch(()=>{});
 if(owns)void careerPosition.load(conn).then(data=>{
  position.pending=false;Object.assign(position,data);refreshPosition();
 });
 const button=(type,id,label)=>'<button type="button" class="career-chip" data-career-action="'+type+'" data-career-val="'+esc(id)+'">'+esc(label)+'</button>';
 const chips=(title,vals)=>vals.length?'<section class="career-block"><h4>'+title+'</h4><div class="career-chips">'+vals.join("")+'</div></section>':"";
 const carnet=()=>typeof klCareerPath==="undefined"?null:klCareerPath;
 const notionLink=(slug,label,id=selected)=>'<a class="career-chip" href="'+esc(carnet()?.notionURL(id,slug)||path+'/parcours?notion='+encodeURIComponent(slug))+'">'+esc(label)+'</a>';
 const withTeacher=(m,slug,title,group)=>{
  const read=notionLink(slug,title,m.id);
  const name=group.label;
  const action=group.id==="lia"?"Demander à Lia":"Poser une question";
  return '<div class="career-notion-with-teacher">'+read+'<a class="career-teacher" href="'+esc(careerTeaching.href(m.id,slug))+'" aria-label="'+esc("Demander à "+name+" : "+title)+'">'+esc(action)+' <span aria-hidden="true">↗</span></a></div>';
 };
 const pistes=$("career-piste-list"), scenario=$("career-scenario");
 const boussoleLink=(item,hash="pistes-metiers")=>path+"/metiers?"+new URLSearchParams({metier:item.job})+"#"+hash;
 const notebookURL=(id="")=>carnet()?.url(id,"carnet-metiers")||path+"/parcours#carnet-metiers";
 const pathFor=id=>carnet()?.url(id)||path+"/parcours#fil-metiers";
 const guideForLocation=()=>guide.find(item=>item.job===new URLSearchParams(location.search).get("metier"));
 let activePiste=null;
 pistes.innerHTML=guide.map(item=>'<button type="button" class="career-piste career-piste--'+item.id+'" data-career-piste="'+item.id+'" aria-pressed="false" aria-controls="career-scenario">'+icon(item.icon)+'<strong>'+esc(item.label)+'</strong><small>'+esc(jobsBy.get(item.job).nom)+'</small><span class="career-piste-saved" hidden>Dans mon carnet</span></button>').join("");
 function updateBoussole(){
  const api=carnet(), id=activePiste?.job, kept=!!(id&&api?.saved(id));
  pistes.querySelectorAll("[data-career-piste]").forEach(b=>{
   const item=guide.find(g=>g.id===b.dataset.careerPiste);
   b.querySelector(".career-piste-saved").hidden=!api?.saved(item.job);
  });
  document.querySelector("[data-boussole-notebook]").href=notebookURL(id);
  const status=scenario.querySelector("[data-boussole-status]"), resume=scenario.querySelector("[data-boussole-resume]");
  if(status){
   status.dataset.saved=String(kept);
   status.textContent=kept?"Dans mon carnet":api?.action(id)?"Pas encore dans mon carnet":"Carnet indisponible pour cette session";
  }
  if(resume)resume.textContent=kept?"Reprendre le parcours":"Voir le parcours associé";
  const footer=$("boussole").querySelector('a[href="'+path+'/parcours#fil-metiers"],[data-boussole-carry]');
  if(footer){
   const item=activePiste||guide.find(g=>g.mini===state.job);
   footer.dataset.boussoleCarry="";
   footer.href=item?pathFor(item.job):notebookURL();
   footer.textContent=item?(api?.saved(item.job)?"Reprendre le parcours · ":"Voir le parcours · ")+jobsBy.get(item.job).nom:"Ouvrir mon carnet métiers";
  }
  for(const node of document.querySelectorAll("#career-detail [data-keep-career],#career-scenario [data-keep-career]")){
   const state=!!api?.saved(node.dataset.keepCareer);
   node.setAttribute("aria-pressed",String(state));
   node.textContent=state?"Retirer de mon carnet":"Garder dans mon carnet";
  }
 }
 document.addEventListener("carnet-maquette-change",updateBoussole);
 function showPiste(item,{focus=false,persist=false}={}){
  activePiste=item;
  if(persist)history.replaceState(null,"",boussoleLink(item));
  pistes.querySelectorAll("[data-career-piste]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.careerPiste===item.id)));
  const job=jobsBy.get(item.job), notion=getNotion(item.notion)?.titre, api=carnet();
  const experienceQuery=new URLSearchParams(careerPublishedIds.has(item.experienceNotion)?{notion:item.experienceNotion,metier:item.job}:{metier:item.job});
  scenario.innerHTML='<header class="career-boussole-scenario-head"><p class="kicker">PISTE CHOISIE · '+esc(job.nom)+'</p><h3 id="career-scenario-title" tabindex="-1">'+esc(item.headline)+'</h3><p>'+esc(item.copy)+'</p></header>'+
   '<div class="career-boussole-work"><section aria-labelledby="career-geste-title"><h4 id="career-geste-title">Essaie avec Mehdi</h4><div class="actions">'+
   (item.mini?'<button type="button" class="primary" data-career-start="'+item.id+'">Essayer le mini-atelier</button>':'')+
   (item.experience?'<a class="'+(item.mini?'secondary':'primary')+'" href="'+esc(path+'/'+item.experience+'?'+experienceQuery)+'">'+esc(item.experienceLabel)+'</a>':'')+
   '</div></section><section aria-labelledby="career-boussole-notion-title"><h4 id="career-boussole-notion-title">Fais le lien avec le cours</h4>'+
   (notion?'<p>'+esc(notion)+'</p>':'')+'<div class="actions"><a class="secondary" href="'+esc(api?.notionURL(item.job,item.notion)||path+'/parcours?notion='+encodeURIComponent(item.notion))+'">Comprendre la notion</a><button type="button" class="secondary" data-career-focus-job="'+item.job+'">Lire la fiche métier</button></div></section></div>'+
   '<section class="career-boussole-keep" aria-labelledby="career-keep-title"><div><h4 id="career-keep-title">Retrouve cette piste plus tard</h4><p class="mini">Une piste gardée te permet de reprendre les notions liées, sans modifier tes devoirs.</p><span class="career-boussole-status" data-boussole-status></span></div><div class="actions">'+
   (api?.action(item.job)||"")+'<a class="primary" data-boussole-resume href="'+esc(pathFor(item.job))+'">Voir le parcours associé</a><a href="'+esc(notebookURL(item.job))+'">Voir la piste dans mon carnet</a></div></section>';
  scenario.hidden=false;
  updateBoussole();
  if(focus)$("career-scenario-title").focus();
 }
 pistes.addEventListener("click",e=>{const b=e.target.closest("[data-career-piste]");const item=guide.find(g=>g.id===b?.dataset.careerPiste);if(item)showPiste(item,{focus:true,persist:true});});
 scenario.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  const item=guide.find(g=>g.id===b.dataset.careerStart&&g.mini);
  if(item)openGeste(item.mini);
  if(jobsBy.has(b.dataset.careerFocusJob)){
   clear();selected=b.dataset.careerFocusJob;switchView("referentiel");
   history.replaceState(null,"",carnet()?.jobURL(selected)||path+"/metiers#career-detail");
   $("career-detail").focus();
  }
 });
 document.addEventListener("click",e=>{
  if(e.target.closest("[data-keep-career],[data-remove-career]"))queueMicrotask(updateBoussole);
  if(e.target.closest("#boussole [data-job],#reset-job"))queueMicrotask(()=>{
   const item=guide.find(g=>g.mini===state.job);
   if(item&&item!==activePiste)showPiste(item);
   else if(!item){activePiste=null;scenario.hidden=true;pistes.querySelectorAll("[data-career-piste]").forEach(b=>b.setAttribute("aria-pressed","false"));}
   updateBoussole();
  });
 });
 window.addEventListener("pageshow",updateBoussole);
 const activeDisc=m=>(m.disciplines||[]).map(id=>disciplinesBy.get(id)).filter(Boolean);
 function matches(){
  const q=normalize($("career-search").value).trim().split(/\s+/).filter(Boolean);
  const c=$("career-category").value,l=$("career-level").value;
  return contents.filter(({m,index})=>(!c||m.categorie===c)&&(!l||m.niveauAcces===l)&&q.every(x=>index.includes(x))&&(!facet||(
   facet.type==="discipline"?(m.disciplines||[]).includes(facet.id):facet.type==="notion"?linksByNotion.get(facet.id)?.has(m.id):(m.gestes||[]).includes(facet.id)))).map(x=>x.m);
 }
 const orderVisible=visible=>{
  const index=visible.findIndex(x=>x.id===selected);
  return index>=18?[visible[index],...visible.slice(0,index),...visible.slice(index+1)]:visible;
 };
 function renderList(visible){
  $("career-count").textContent=visible.length+" métier(s) affiché(s) · "+ref.disciplines.length+" disciplines et "+Object.keys(ref.notions).length+" notions dans le référentiel";
  const old=$("career-refine");
  if(old)old.remove();
  if(facet){
   const label=facet.type==="discipline"?disciplinesBy.get(facet.id)?.nom:facet.type==="notion"?getNotion(facet.id)?.titre:facet.id;
   $("career-count").insertAdjacentHTML("afterend",'<p id="career-refine" class="career-focus">Lien exploré : <strong>'+esc(label)+'</strong> '+button("clear-facet","x",notionReturn?"Revenir à la fiche":"Retirer ce filtre")+'</p>');
  }
  $("career-results").innerHTML=visible.length?orderVisible(visible).slice(0,count).map(m=>'<li><button type="button" class="career-result" data-career-job="'+esc(m.id)+'" aria-pressed="'+(selected===m.id)+'"><strong>'+esc(m.nom)+'</strong><span class="tag">'+esc(category(m))+'</span><span class="mini">'+esc(activeDisc(m).map(d=>d.nom).join(" · "))+'</span></button></li>').join(""):"<li>Aucun métier ne correspond à ces filtres.</li>";
  $("career-more").hidden=visible.length<=count;
 }
 function legend(label,cls,n){return '<li><span class="career-dot '+cls+'" aria-hidden="true"></span>'+esc(label)+'<strong>'+n+'</strong></li>';}
 function ringNodes(values,r,offset){
  const n=values.length||1;
  return values.map((value,i)=>{
   const a=(offset+(n===1?0:(i/(n-1)-.5)*155))*Math.PI/180;
   return {id:value,x:(195+Math.cos(a)*r).toFixed(1),y:(165+Math.sin(a)*r).toFixed(1)};
  });
 }
 function renderRings(m){
  if(!m){$("career-rings").innerHTML="<p>Sélectionne un métier dans la liste pour voir ses liens.</p>";return;}
  const recentD=activeDisc(m), allN=idsFor(m), allG=m.gestes||[];
  const discipline=ringNodes(recentD.slice(0,8).map(d=>d.id),70,-75), notion=ringNodes(allN.slice(0,14),33,-70), job=ringNodes([m.id],106,-70)[0], geste=ringNodes(allG.slice(0,8),142,-65);
  const line=(a,b)=>'<line x1="'+a.x+'" y1="'+a.y+'" x2="'+b.x+'" y2="'+b.y+'"/>';
  const links=discipline.flatMap(d=>[line(d,job),...notion.filter(n=>(disciplinesBy.get(d.id)?.notions||[]).includes(n.id)).map(n=>line(n,d))]).concat(geste.map(g=>line(job,g))).join("");
  const points=(nodes,name)=>nodes.map(n=>'<circle class="career-ring-node '+name+'" r="'+(name==="metier"?8:5)+'" cx="'+n.x+'" cy="'+n.y+'"/>').join("");
  const rings=[33,70,106,142].map(r=>'<circle class="career-ring-guide" cx="195" cy="165" r="'+r+'"/>').join("");
  $("career-rings").innerHTML='<figure class="career-map-figure"><svg class="career-graph" role="img" aria-label="'+esc("Carte des liens pour "+m.nom)+ '" viewBox="32 2 326 326">'+rings+'<g class="career-ring-lines">'+links+'</g>'+points(notion,"notion")+points(discipline,"discipline")+points([job],"metier")+points(geste,"geste")+'</svg><figcaption><strong>'+esc(m.nom)+'</strong><ul class="career-legend">'+legend("Notions KermicLab","notion",allN.length)+legend("Disciplines","discipline",recentD.length)+legend("Métier","metier",1)+legend("Gestes métier","geste",allG.length)+'</ul></figcaption></figure>'+
  '<p class="mini">Le dessin montre jusqu’à 14 notions et 8 éléments par autre anneau. La fiche donne la liste textuelle.</p>';
 }
 function renderDetail(){
  const m=jobsBy.get(selected);
  if(!m){$("career-detail").innerHTML='<h3>Fiche du métier</h3><p class="muted">Choisis un métier dans la liste pour voir ses gestes et les notions liées.</p>';renderRings(null);return;}
  const disc=activeDisc(m), isFavorite=state.favs.some(x=>x.id==="ref-metier-"+m.id);
  const conditions=(m.contextes||[]).map(id=>contextsBy.get(id)).filter(Boolean);
  const byType=new Map();
  conditions.forEach(c=>byType.set(c.type,[...(byType.get(c.type)||[]),c.libelle]));
  const descriptions=[...byType].map(([k,vals])=>'<p><strong>'+esc(k)+' :</strong> '+esc(vals.join(" · "))+'</p>').join("");
  $("career-detail").innerHTML='<p class="kicker">FICHE MÉTIER</p><h3>'+esc(m.nom)+'</h3><p class="mini">'+esc([category(m),lvl(m),m.rome?.length?"ROME "+m.rome.join(", "):""].filter(Boolean).join(" · "))+'</p>'+
   '<p>'+esc(m.contexte||"")+'</p>'+(m.correspondance==="proposition"?'<p class="career-warning mini">Fiche proposée, en cours de relecture.</p>':'')+
   '<div class="actions">'+(carnet()?'<a class="primary" href="'+esc(carnet().url(m.id))+'">Voir le parcours associé</a>'+carnet().action(m.id)+'<a class="secondary" href="'+esc(carnet().url(m.id,"carnet-metiers"))+'">Ouvrir mon carnet</a>':button("carnet",m.id,isFavorite?"Retirer du carnet":"Garder dans mon carnet"))+(guide.some(item=>item.job===m.id)?'<a class="secondary" href="'+esc(boussoleLink(guide.find(item=>item.job===m.id)))+'">Explorer la piste dans la Boussole</a>':'')+'</div>'+
   chips("Disciplines mobilisées",disc.map(d=>button("discipline",d.id,d.nom)))+
   chips("Gestes métier",(m.gestes||[]).map(g=>button("geste",g,g)))+
   positionMarkup(m)+(positionDemo?.metier===m.id?afficherPositionnementMetierDemo(positionDemo):"")+
   careerRadar.render(radarData(m),radarRange,(slug,title,group)=>withTeacher(m,slug,title,group),esc,careerTeaching.teacher)+
   exploreMarkup(m)+
   (descriptions?'<details class="career-block"><summary>Conditions de travail</summary>'+descriptions+'</details>':'')+
   chips("Métiers proches",(m.proches||[]).map(id=>jobsBy.get(id)).filter(Boolean).map(x=>button("related",x.id,x.nom)));
  renderRings(m);
 }
 function refresh(reset=false){
  if(reset)count=18;
  const visible=matches();
  if(!visible.some(x=>x.id===selected))selected=visible[0]?.id||"";
  renderList(visible);renderDetail();
 }
 function choose(id){
  if(!jobsBy.has(id))return;
  selected=id;
  renderList(matches());renderDetail();$("career-detail").focus();
 }
 function switchView(id){
  if(id!=="boussole"&&id!=="referentiel")return;
  currentView=id;
  root.hidden=id!=="referentiel";$("boussole").hidden=id!=="boussole";
  document.querySelectorAll("[data-career-view]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.careerView===id)));
  if(id==="referentiel")refresh();
 }
 function openGeste(id){
  switchView("boussole");pick(id);location.hash="geste";
  updateBoussole();
  $("geste")?.focus();
 }
 function hashView(){
  if(["#boussole","#geste","#explorer","#pistes-metiers"].includes(location.hash)){
   const item=guideForLocation();if(item&&item!==activePiste)showPiste(item);
   switchView("boussole");
   if(location.hash==="#pistes-metiers")$("pistes-metiers")?.scrollIntoView?.({block:"start"});
  }
  else if(location.hash==="#referentiel"||["#career-detail","#radar-metier","#positionnement-metier","#career-notion-explore"].includes(location.hash)||!location.hash){
   switchView("referentiel");
   if(location.hash==="#career-notion-explore"&&$("career-notion-explore"))$("career-notion-explore").open=true;
   if(["#career-detail","#radar-metier","#positionnement-metier","#career-notion-explore"].includes(location.hash))$(location.hash.slice(1))?.scrollIntoView?.({block:"start"});
  }
 }
 document.querySelector(".career-views").addEventListener("click",e=>{
  const id=e.target.closest("[data-career-view]")?.dataset.careerView;if(!id)return;
  switchView(id);location.hash=id;
 });
 for(const id of ["career-category","career-level"])$(id).addEventListener("change",()=>{facet=null;notionReturn=null;refresh(true);});
 $("career-search").addEventListener("input",()=>{facet=null;notionReturn=null;refresh(true);});
 const clear=()=>{facet=null;notionReturn=null;for(const id of ["career-category","career-level","career-search"])$(id).value="";};
 $("career-reset").addEventListener("click",()=>{clear();refresh(true);$("career-search").focus();});
 $("career-more").addEventListener("click",()=>{
  const results=matches(), index=count;count+=18;renderList(results);
  [...$("career-results").querySelectorAll("[data-career-job]")][index]?.focus();
 });
 $("career-results").addEventListener("click",e=>{
  const id=e.target.closest("[data-career-job]")?.dataset.careerJob;if(id)choose(id);
 });
 root.addEventListener("input",e=>{
  if(e.target.id!=="career-explore-query")return;
  exploreState.query=e.target.value.slice(0,80);exploreState.open=true;exploreState.page=0;refillExplore();
 });
 root.addEventListener("change",e=>{
  if(e.target.id!=="career-explore-subject")return;
  exploreState.subject=e.target.value;exploreState.open=true;exploreState.page=0;refillExplore();
 });
 root.addEventListener("click",e=>{
  const control=e.target.closest("[data-position-source],[data-position-filter],[data-position-page]");
  if(control&&(control.dataset.positionSource!==undefined||control.dataset.positionFilter!==undefined||control.dataset.positionPage!==undefined)){
   const {positionSource,positionFilter,positionPage}=control.dataset;
   if(position.connected&&["real","sim"].includes(positionSource)){position.source=positionSource;position.filter="all";position.page=0;}
   else if(["all","scored","missing"].includes(positionFilter)){position.filter=positionFilter;position.page=0;}
   else if(/^\d{1,2}$/.test(positionPage||"")&&!control.disabled){position.page=Number(positionPage);refreshPosition();$("positionnement-metier")?.focus({preventScroll:true});return;}
   else return;
   refreshPosition();$("positionnement-metier")?.querySelector('[aria-pressed="true"][data-position-'+(positionSource?"source":"filter")+']')?.focus({preventScroll:true});return;
  }
  const b=e.target.closest("[data-career-action]");if(!b)return;
  const a=b.dataset.careerAction,id=b.dataset.careerVal;
  if(a==="explore-page"&&!b.disabled&&/^\d{1,2}$/.test(id)){
   exploreState.page=Number(id);exploreState.open=true;refillExplore();$("career-explore-results")?.focus({preventScroll:true});return;
  }
  if(a==="explore-notion"&&linksByNotion.get(id)?.has(selected)){
   const memory={job:selected,priorFacet:facet,query:$("career-search").value,category:$("career-category").value,level:$("career-level").value,local:{...exploreState,open:true}};
   clear();notionReturn=memory;facet={type:"notion",id};refresh(true);$("career-list-title")?.focus();return;
  }
  if(["discipline","geste"].includes(a)){notionReturn=null;facet={type:a,id};refresh(true);$("career-detail").focus();return;}
  if(a==="clear-facet"){
   const prev=notionReturn;notionReturn=null;facet=null;
   if(prev){facet=prev.priorFacet;selected=prev.job;$("career-search").value=prev.query;$("career-category").value=prev.category;$("career-level").value=prev.level;exploreState=prev.local;}
   refresh(true);$(prev?"career-explore-query":"career-search")?.focus();return;
  }
  if(a==="related"&&jobsBy.has(id)){clear();selected=id;refresh(true);$("career-detail").focus();return;}
  if(a==="carnet"&&jobsBy.has(id)){
   const key="ref-metier-"+id, index=state.favs.findIndex(x=>x.id===key), m=jobsBy.get(id);
   if(index>=0){state.favs.splice(index,1);announce("Métier retiré du carnet.");}
   else if(state.favs.length<80){state.favs.push({id:key,title:m.nom,detail:"Métier · "+category(m)});announce("Métier ajouté au carnet.");}
   else {announce("Le carnet accepte 80 favoris au maximum.");return;}
   save();renderDetail();$("career-detail").querySelector('[data-career-action="carnet"]')?.focus();return;
  }
  if(a==="boussole"&&Object.hasOwn(curated,id))openGeste(curated[id]);
 });
 $("reset-demo").addEventListener("click",()=>{activePiste=null;if(guideForLocation())history.replaceState(null,"",path+"/metiers"+location.hash);selected="architecte";clear();if(currentView==="referentiel")refresh(true);pistes.querySelectorAll("[data-career-piste]").forEach(b=>b.setAttribute("aria-pressed","false"));scenario.hidden=true;scenario.innerHTML="";updateBoussole();});
 document.querySelectorAll('a[href="#boussole"],a[href="#referentiel"]').forEach(a=>a.addEventListener("click",()=>{
  const id=a.getAttribute("href").slice(1);switchView(id);
 }));
 window.addEventListener("hashchange",hashView);
 hashView();updateBoussole();
})();
