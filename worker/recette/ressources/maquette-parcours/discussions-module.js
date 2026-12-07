function klLiaMicrophoneUI(host,{request,getComposer,eligible,ready}){
 if(host.querySelector('[data-kl-voice-input]'))return;
 const control=document.createElement('div');control.dataset.klVoiceInput='';control.className='kl-voice-input';
 const el=(tag,val)=>{const a=document.createElement(tag);if(val)a.textContent=val;return a;};
 const mic=el('button','Dicter'), stop=el('button','Transcrire'), cancel=el('button','Annuler la dictée');
 for(const b of [mic,stop,cancel]){b.type='button';b.className='secondary';}
 const label=el('label'), vocal=el('input');vocal.type='checkbox';
 label.append(vocal,document.createTextNode(' Mode vocal : écouter les réponses de Lia'));
 const status=el('p');status.setAttribute('role','status');
 const info=el('small','Micro sur demande, 12 secondes max. « Transcrire » envoie l’extrait à Cloudflare ; le texte reste modifiable avant l’envoi à Lia.');
 stop.hidden=cancel.hidden=true;
 control.append(mic,stop,cancel,label,info,status);
 host.append(control);
 let capture=null,pending=false;
 const stopped=(copy)=>{stop.hidden=cancel.hidden=true;mic.disabled=false;status.textContent=copy;};
 function closeRecord(){
  const p=capture;if(!p)return null;
  capture=null;clearTimeout(p.timer);p.stream.getTracks().forEach(x=>x.stop());
  try{p.node?.disconnect();p.source?.disconnect();p.gain?.disconnect();}catch{}
  void p.ctx.close().catch(()=>{});
  return p;
 }
 async function transcribe(){
  if(!capture||pending)return;
  const p=closeRecord();pending=true;mic.disabled=true;stop.hidden=cancel.hidden=true;
  const valid=()=>control.isConnected&&eligible()&&getComposer()===p.composer;
  if(!valid()){pending=false;stopped('Dictée annulée.');return;}
  try{
   if(p.length<p.rate/10){status.textContent='Extrait trop court. Aucun fichier envoyé.';return;}
   status.textContent='Transcription en cours…';
   const n=Math.min(192000,Math.floor(p.length*16000/p.rate)), wav=new Uint8Array(44+2*n),d=new DataView(wav.buffer);
   const ascii=(o,s)=>[...s].forEach((v,i)=>wav[o+i]=v.charCodeAt(0));
   ascii(0,'RIFF');d.setUint32(4,wav.length-8,true);ascii(8,'WAVE');ascii(12,'fmt ');d.setUint32(16,16,true);
   d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,16000,true);d.setUint32(28,32000,true);
   d.setUint16(32,2,true);d.setUint16(34,16,true);ascii(36,'data');d.setUint32(40,2*n,true);
   const input=new Float32Array(p.length);let ix=0;for(const f of p.frames){input.set(f,ix);ix+=f.length;f.fill(0);}
   for(let i=0;i<n;i++){const start=Math.floor(i*p.rate/16000),end=Math.max(start+1,Math.floor((i+1)*p.rate/16000));let s=0;for(let j=start;j<end;j++)s+=input[j]||0;s/=end-start;d.setInt16(44+2*i,Math.round(Math.max(-1,Math.min(1,s))*32767),true);}
   input.fill(0);let binary='';for(let i=0;i<wav.length;i+=12000)binary+=String.fromCharCode(...wav.subarray(i,i+12000));
   const audio=btoa(binary);wav.fill(0);binary='';
   const result=await request('/maquette/lia-dictee','POST',{audio});
   if(!valid())return;
   const box=p.composer, limit=box.maxLength>0?box.maxLength:2000;
   box.value=[box.value,result.texte].filter(Boolean).join(' ').slice(0,limit);
   box.dispatchEvent(new Event('input',{bubbles:true}));box.focus();
   status.textContent='Transcription ajoutée au brouillon. Relis-la avant d’envoyer.';
  }catch(e){if(valid())status.textContent=e?.status===429?'Limite de dictée atteinte. Tu peux écrire.':'Transcription indisponible. Essaie de parler plus près du micro ou écris ton message.';}
  finally{pending=false;mic.disabled=false;}
 }
 mic.addEventListener('click',async()=>{
  if(pending||capture||!eligible())return;
  const C=window.AudioContext||window.webkitAudioContext, composer=getComposer();
  if(!C||!navigator.mediaDevices?.getUserMedia||!composer){status.textContent='Micro indisponible sur ce navigateur. Tu peux toujours écrire.';return;}
  mic.disabled=true;pending=true;
  let ctx,stream;
  try{
   ctx=new C();const resume=ctx.resume();
   stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});
   await resume;
   if(!eligible()||!control.isConnected||getComposer()!==composer)throw Error('session-changee');
   const p={ctx,stream,composer,rate:ctx.sampleRate,frames:[],length:0};
   p.source=ctx.createMediaStreamSource(stream);p.node=ctx.createScriptProcessor(2048,1,1);p.gain=ctx.createGain();p.gain.gain.value=0;
   p.node.onaudioprocess=e=>{
    if(capture!==p)return;
    if(!eligible()||!control.isConnected||getComposer()!==p.composer){closeRecord();return;}
    const chunk=e.inputBuffer.getChannelData(0), cap=Math.max(0,Math.floor(p.rate*12)-p.length);
    if(cap){const copy=Float32Array.from(chunk.subarray(0,cap));p.frames.push(copy);p.length+=copy.length;}
    if(p.length>=Math.floor(p.rate*12)){clearTimeout(p.timer);p.stream.getTracks().forEach(t=>t.stop());status.textContent='12 secondes enregistrées. Transcris ou annule.';}
   };
   capture=p;p.source.connect(p.node);p.node.connect(p.gain);p.gain.connect(ctx.destination);
   p.timer=window.setTimeout(()=>{if(capture!==p)return;p.stream.getTracks().forEach(t=>t.stop());status.textContent='Enregistrement terminé. Transcris ou annule.';},12000);
   stop.hidden=cancel.hidden=false;status.textContent='Micro ouvert. Parle, puis choisis Transcrire.';
  }catch{stream?.getTracks().forEach(t=>t.stop());if(ctx)void ctx.close().catch(()=>{});stopped('Impossible d’ouvrir le micro. Vérifie l’autorisation du navigateur.');}
  finally{pending=false;}
 });
 stop.addEventListener('click',transcribe);
 const discard=()=>{const p=closeRecord();if(p){p.frames.forEach(f=>f.fill(0));stopped('Dictée annulée. Aucun son envoyé.');}};
 cancel.addEventListener('click',discard);window.addEventListener('pagehide',discard,{once:true});
 vocal.addEventListener('change',()=>{if(vocal.checked&&eligible()){ready(true);status.textContent='Mode vocal activé. La prochaine réponse de Lia pourra être lue à voix haute.';}else{ready(false);status.textContent='Mode vocal désactivé.';}});
}

const klLiaVoiceTicket=/^\d{10}\.[0-9a-f]{32}\.[0-9a-f]{64}$/;
function klLiaVoiceControls(request){
 let spokenMode=false;
 // WAV data lives only in this mount's memory. No blob URL, service worker cache, storage or autoplay.
 let ctx, playing=null, pending=false, generation=0;
 const replay=new Map();
 function stop(){
  generation++;
  const current=playing;
  playing=null;
  if(current){
   current.button.textContent="Écouter Lia";
   current.button.setAttribute("aria-pressed","false");
   try{current.source.stop();}catch{}
  }
 }
 function clear(){stop();replay.clear();if(ctx)void ctx.close().catch(()=>{});}
 window.addEventListener("pagehide",clear,{once:true});
 async function click(ev,button,turn){
  if(!(ev?.isTrusted||ev===null&&spokenMode)||!turn||!klLiaVoiceTicket.test(turn.liaVoix||""))return;
  if(playing?.button===button){stop();return;}
  if(pending)return;
  stop();
  const id=generation;
  const status=button.parentElement.querySelector("[data-kl-lia-voice-status]");
  try{
   const AudioClass=window.AudioContext||window.webkitAudioContext;
   if(!AudioClass){status.textContent="Ce navigateur ne permet pas l’écoute. Le texte reste disponible.";return;}
   ctx??=new AudioClass();
   // This call is synchronous with the explicit click so browsers can grant media activation.
   const resume=ctx.resume();
   pending=true;
   button.disabled=true;
   status.textContent="Préparation de la voix…";
   await resume;
   let buffer=replay.get(turn.liaVoix);
   if(!buffer){
    const wav=await request("/maquette/lia-voix","POST",{texte:turn.text,preuve:turn.liaVoix});
    if(!(wav instanceof ArrayBuffer)||wav.byteLength<=44||wav.byteLength>8*1024*1024+44)throw Error("audio");
    buffer=await ctx.decodeAudioData(wav);
    replay.set(turn.liaVoix,buffer);
    if(replay.size>3)replay.delete(replay.keys().next().value);
   }
   if(!button.isConnected||id!==generation)return;
   const source=ctx.createBufferSource();
   source.buffer=buffer;
   source.connect(ctx.destination);
   source.onended=()=>{
    source.disconnect();
    if(playing?.source===source){playing=null;button.textContent="Écouter Lia";button.setAttribute("aria-pressed","false");status.textContent="Lecture terminée.";}
   };
   source.start();
   playing={source,button};
   button.textContent="Arrêter la lecture";
   button.setAttribute("aria-pressed","true");
   status.textContent="Lecture en cours.";
  }catch(err){
   status.textContent=err?.status===429?"Quota IA atteint. Le texte reste disponible.":err?.status===403?"Écoute non autorisée ou réponse trop ancienne. Le texte reste disponible.":"La voix de Lia est indisponible. Le texte reste disponible.";
  }finally{pending=false;button.disabled=false;}
 }
 function arm(){try{const A=window.AudioContext||window.webkitAudioContext;if(A){ctx??=new A();void ctx.resume().catch(()=>{});}}catch{}}
 function mode(on){spokenMode=!!on;if(on)arm();else stop();}
 return {click,stop,clear,arm,mode};
}

const contenusPublies={"notions":[["L'addition","Maths","primaire",["CP","CE1","CE2"]],["Additions et soustractions posées","Maths","primaire",["CM1","CM2"]],["Algorithmes et programmation","Maths","primaire",["CM1","CM2"]],["Les angles","Maths","primaire",["CM1","CM2"]],["Le calcul mental","Maths","primaire",["CM1","CM2"]],["Calculer avec des nombres décimaux","Maths","primaire",["CM2"]],["Le cercle et le compas","Maths","primaire",["CM1","CM2"]],["Comparer et ranger des nombres","Maths","primaire",["CP","CE1","CE2"]],["La division euclidienne","Maths","primaire",["CM1","CM2"]],["Les doubles et les moitiés","Maths","primaire",["CP","CE1"]],["Droites parallèles et perpendiculaires","Maths","primaire",["CM1","CM2"]],["Durées et horaires","Maths","primaire",["CM1","CM2"]],["Échelles et plans","Maths","primaire",["CM2"]],["Les figures planes","Maths","primaire",["CP","CE1","CE2"]],["Fractions : décimales, sommes et comparaisons","Maths","primaire",["CM2"]],["Les fractions au CM","Maths","primaire",["CM1","CM2"]],["Les fractions simples : moitié, tiers, quart","Maths","primaire",["CE1","CE2"]],["Les grands nombres (jusqu'au milliard)","Maths","primaire",["CM1","CM2"]],["L'heure, les jours et le calendrier","Maths","primaire",["CP","CE1","CE2"]],["Longueurs, masses et contenances","Maths","primaire",["CM1","CM2"]],["Masses et contenances","Maths","primaire",["CE1","CE2"]],["Mesurer des longueurs","Maths","primaire",["CE1","CE2"]],["La monnaie : euros et centimes","Maths","primaire",["CP","CE1","CE2"]],["Moyenne, pourcentages et comparaison de données","Maths","primaire",["CM2"]],["Multiples, diviseurs et critères de divisibilité","Maths","primaire",["CM2"]],["La multiplication posée et les tables","Maths","primaire",["CM1","CM2"]],["Multiplier : sens et tables","Maths","primaire",["CE1","CE2"]],["Multiplier un grand nombre (CE2)","Maths","primaire",["CE2"]],["Les nombres décimaux au CM","Maths","primaire",["CM1","CM2"]],["Les nombres jusqu'à 1 000","Maths","primaire",["CE1"]],["Les nombres jusqu'à 10 000","Maths","primaire",["CE2"]],["Les nombres jusqu'à 100","Maths","primaire",["CP"]],["Partager et regrouper","Maths","primaire",["CE2"]],["Périmètre et aire","Maths","primaire",["CM1","CM2"]],["Périmètre et calcul mental","Maths","primaire",["CE2"]],["La proportionnalité","Maths","primaire",["CM2"]],["Reproduire, décrire et agrandir une figure","Maths","primaire",["CM1","CM2"]],["Résoudre des petits problèmes","Maths","primaire",["CP","CE1","CE2"]],["Résoudre des problèmes à plusieurs étapes","Maths","primaire",["CM1","CM2"]],["Se repérer : quadrillage, plan et coordonnées","Maths","primaire",["CM1","CM2"]],["Les solides","Maths","primaire",["CP","CE1","CE2"]],["Les solides","Maths","primaire",["CM1","CM2"]],["La soustraction","Maths","primaire",["CP","CE1","CE2"]],["La symétrie axiale","Maths","primaire",["CM1","CM2"]],["Symétrie et repérage sur quadrillage","Maths","primaire",["CE1","CE2"]],["Tableaux et graphiques","Maths","primaire",["CM1","CM2"]],["Tableaux, graphiques et petits programmes","Maths","primaire",["CE1","CE2"]],["Triangles et quadrilatères","Maths","primaire",["CM1","CM2"]],["Volumes et contenances","Maths","primaire",["CM2"]],["Algorithmes et programmation en 6e","Maths","college",["6e"]],["Algorithmique et programmation","Maths","college",["5e","4e","3e"]],["Les angles et les triangles","Maths","college",["6e","5e"]],["Le calcul littéral","Maths","college",["5e","4e","3e"]],["Diviseurs, multiples et nombres premiers","Maths","college",["5e","3e"]],["Divisions et multiples en 6e","Maths","college",["6e"]],["Droites, cercles et constructions en 6e","Maths","college",["6e"]],["Les équations et inéquations","Maths","college",["4e","3e"]],["Les fonctions affines et linéaires","Maths","college",["3e"]],["Les fractions","Maths","college",["6e","5e","4e"]],["Grandeurs et mesures en 6e : longueurs, durées, masses","Maths","college",["6e"]],["Les nombres décimaux","Maths","college",["6e"]],["Nombres entiers et opérations en 6e","Maths","college",["6e"]],["Les nombres relatifs","Maths","college",["5e","4e"]],["La notion de fonction","Maths","college",["3e"]],["Parallélogrammes et symétrie centrale","Maths","college",["5e"]],["Périmètres et aires","Maths","college",["6e","5e"]],["Pourcentages, évolutions et taux","Maths","college",["5e","4e"]],["Les priorités opératoires","Maths","college",["5e"]],["Les probabilités","Maths","college",["5e","4e","3e"]],["Proportionnalité et pourcentages","Maths","college",["6e","5e","4e"]],["Les puissances","Maths","college",["4e"]],["Les racines carrées","Maths","college",["3e"]],["Repérage, tableaux et graphiques en 6e","Maths","college",["6e"]],["Les statistiques","Maths","college",["5e","4e","3e"]],["Symétrie axiale en 6e","Maths","college",["6e"]],["Le théorème de Pythagore","Maths","college",["4e"]],["Le théorème de Thalès","Maths","college",["4e","3e"]],["Les transformations","Maths","college",["6e","5e","4e","3e"]],["Triangles : angles, droites remarquables et constructions","Maths","college",["5e","4e"]],["Triangles et quadrilatères en 6e","Maths","college",["6e"]],["Trigonométrie dans le triangle rectangle","Maths","college",["4e","3e"]],["Vitesse et grandeurs composées","Maths","college",["4e","3e"]],["Les volumes","Maths","college",["6e","5e","4e","3e"]],["Algorithmique et programmation en Python","Maths","seconde",[]],["Le cercle trigonométrique","Maths","seconde",[]],["Droites et systèmes d'équations","Maths","seconde",[]],["Ensembles, intervalles et raisonnement logique","Maths","seconde",[]],["Fonctions : transformations de courbes et variations","Maths","seconde",[]],["Les fonctions de référence","Maths","seconde",[]],["Géométrie repérée : distances, milieux et équations de droites","Maths","seconde",[]],["Inéquations, tableaux de signes et valeur absolue","Maths","seconde",[]],["Statistiques, probabilités et échantillonnage en seconde","Maths","seconde",[]],["Les vecteurs","Maths","seconde",[]],["La dérivation","Maths","premiere",[]],["La fonction exponentielle","Maths","premiere",[]],["Probabilités conditionnelles","Maths","premiere",[]],["Le produit scalaire","Maths","premiere",[]],["Le second degré","Maths","premiere",[]],["Les suites numériques","Maths","premiere",[]],["Trigonométrie : radian, cosinus et sinus d'un réel","Maths","premiere",[]],["Variables aléatoires : espérance, variance et écart type","Maths","premiere",[]],["Convexité, dérivée seconde et points d'inflexion","Maths","terminale",[]],["Le dénombrement","Maths","terminale",[]],["Géométrie dans l'espace","Maths","terminale",[]],["Géométrie dans l'espace : orthogonalité, droites et plans","Maths","terminale",[]],["Limites de suites et théorèmes de comparaison","Maths","terminale",[]],["Limites et continuité","Maths","terminale",[]],["Le logarithme népérien","Maths","terminale",[]],["La loi binomiale","Maths","terminale",[]],["Lois de probabilité : binomiale, concentration et grands nombres","Maths","terminale",[]],["Nombres complexes : forme algébrique et module","Maths","terminale",[]],["Primitives et équations différentielles","Maths","terminale",[]],["Primitives et intégrales","Maths","terminale",[]],["Le raisonnement par récurrence","Maths","terminale",[]],["L'air, un gaz qui occupe de la place","Physique-chimie","primaire",["CM1","CM2"]],["L'eau, l'air et les matières","Physique-chimie","primaire",["CE1","CE2"]],["Électricité : circuits, conducteurs et sécurité","Physique-chimie","primaire",["CM1","CM2"]],["L'énergie et ses sources","Physique-chimie","primaire",["CM1","CM2"]],["Les états de la matière et leurs changements","Physique-chimie","primaire",["CM1","CM2"]],["Lumière, ombres et son","Physique-chimie","primaire",["CM1","CM2"]],["Mélanges, dissolution et séparation","Physique-chimie","primaire",["CM1","CM2"]],["Mouvement et vitesse","Physique-chimie","primaire",["CM2"]],["Acides, bases et pH","Physique-chimie","college",["3e"]],["Atomes, molécules et transformations chimiques","Physique-chimie","college",["4e","3e"]],["Circuits électriques et loi d'Ohm","Physique-chimie","college",["5e","4e"]],["L'énergie et ses conversions","Physique-chimie","college",["5e","3e"]],["Énergie, signaux lumineux et sonores en 6e","Physique-chimie","college",["6e"]],["Les états de la matière","Physique-chimie","college",["5e"]],["États de la matière, mélanges et masse en 6e","Physique-chimie","college",["6e"]],["Forces, poids et gravitation","Physique-chimie","college",["3e"]],["Masse volumique, mélanges et solutions","Physique-chimie","college",["5e","4e"]],["Masse, volume et mélanges en 6e","Physique-chimie","college",["6e"]],["Mouvement, vitesse et référentiel en 6e","Physique-chimie","college",["6e"]],["Mouvements et référentiels","Physique-chimie","college",["4e"]],["Signaux lumineux et sonores en 6e","Physique-chimie","college",["6e"]],["Signaux sonores et lumineux","Physique-chimie","college",["4e"]],["Signaux, ondes et transmission de l'information","Physique-chimie","college",["4e","3e"]],["Transformations chimiques et réactions","Physique-chimie","college",["4e","3e"]],["L'atome et le tableau périodique","Physique-chimie","seconde",[]],["Circuits électriques : loi d'Ohm, puissance et énergie","Physique-chimie","seconde",[]],["Mouvement et interactions : vecteur vitesse, inertie et forces","Physique-chimie","seconde",[]],["La quantité de matière (la mole)","Physique-chimie","seconde",[]],["Réfraction et lentilles","Physique-chimie","seconde",[]],["Solutions, concentration et dilution","Physique-chimie","seconde",[]],["Structure électronique, ions et liaisons covalentes","Physique-chimie","seconde",[]],["Absorbance et dosages","Physique-chimie","premiere",[]],["Acides, bases et pH","Physique-chimie","premiere",[]],["Conversions d'énergie, rendement et bilan","Physique-chimie","premiere",[]],["Enseignement scientifique : l'Univers, les atomes et les spectres","Physique-chimie","premiere",[]],["Les ondes mécaniques","Physique-chimie","premiere",[]],["L'oxydoréduction","Physique-chimie","premiere",[]],["Le Soleil, la Terre et le climat : bilan radiatif","Physique-chimie","premiere",[]],["Travail et énergie mécanique","Physique-chimie","premiere",[]],["La cinétique chimique","Physique-chimie","terminale",[]],["Le condensateur et le circuit RC","Physique-chimie","terminale",[]],["Diffraction et interférences","Physique-chimie","terminale",[]],["Gravitation, satellites et lois de Kepler","Physique-chimie","terminale",[]],["Les lois de Newton","Physique-chimie","terminale",[]],["La radioactivité","Physique-chimie","terminale",[]],["Thermodynamique et transferts thermiques","Physique-chimie","terminale",[]],["L'alimentation et la digestion","SVT","primaire",["CM1","CM2"]],["Les animaux et les plantes","SVT","primaire",["CP","CE1"]],["Biodiversité et chaînes alimentaires","SVT","primaire",["CM1","CM2"]],["Classer les êtres vivants","SVT","primaire",["CM1","CM2"]],["Le développement des végétaux","SVT","primaire",["CM1","CM2"]],["Fossiles et évolution des espèces","SVT","primaire",["CM2"]],["Les milieux de vie et les saisons","SVT","primaire",["CE1","CE2"]],["Mon corps et ma santé","SVT","primaire",["CP","CE1","CE2"]],["Naissance, croissance et puberté","SVT","primaire",["CM2"]],["Respiration, cœur et circulation du sang","SVT","primaire",["CM2"]],["Se nourrir, grandir, se reproduire","SVT","primaire",["CE1","CE2"]],["La Terre, la Lune et le système solaire","SVT","primaire",["CM1","CM2"]],["Volcans, séismes et risques naturels","SVT","primaire",["CM2"]],["La cellule, unité du vivant","SVT","college",["6e","5e"]],["Classer le vivant et la biodiversité en 6e","SVT","college",["6e"]],["Écosystèmes et biodiversité","SVT","college",["6e","5e"]],["L'évolution des êtres vivants","SVT","college",["3e"]],["Fonctionnement de l'organisme à l'effort","SVT","college",["6e"]],["Génétique et hérédité","SVT","college",["3e"]],["Météorologie et climat","SVT","college",["4e"]],["Micro-organismes, hygiène et santé","SVT","college",["4e"]],["Nutrition et alimentation en 6e","SVT","college",["6e"]],["Nutrition et digestion","SVT","college",["5e"]],["La photosynthèse et les besoins des plantes","SVT","college",["6e","5e"]],["Reproduction et cycles de vie en 6e","SVT","college",["6e"]],["La reproduction humaine","SVT","college",["4e"]],["Respiration et circulation sanguine","SVT","college",["5e"]],["Santé : sommeil, addictions et prévention","SVT","college",["3e"]],["Séismes, volcans et tectonique des plaques","SVT","college",["4e"]],["Le système immunitaire","SVT","college",["3e"]],["La Terre dans le système solaire en 6e","SVT","college",["6e"]],["Agrosystèmes et sols","SVT","seconde",[]],["Biodiversité et écosystèmes","SVT","seconde",[]],["Métabolisme et enzymes","SVT","seconde",[]],["Microbiote, santé et alimentation","SVT","seconde",[]],["L'ADN, sa réplication et la mitose","SVT","premiere",[]],["L'expression des gènes","SVT","premiere",[]],["Mutations et variabilité génétique","SVT","premiere",[]],["Photosynthèse, production végétale et cycle du carbone","SVT","premiere",[]],["La structure interne de la Terre","SVT","premiere",[]],["Le système nerveux et les réflexes","SVT","premiere",[]],["Le cerveau, la plasticité et l'apprentissage","SVT","terminale",[]],["Climat et effet de serre","SVT","terminale",[]],["La contraction musculaire","SVT","terminale",[]],["Domestication, sélection et agriculture","SVT","terminale",[]],["Évolution et sélection naturelle","SVT","terminale",[]],["Glycémie et diabète","SVT","terminale",[]],["Histoire de la Terre et datation","SVT","terminale",[]],["L'immunité adaptative","SVT","terminale",[]],["Méiose et brassage génétique","SVT","terminale",[]],["Science, données et décision : modèles, risques et incertitudes","SVT","terminale",[]],["L'âge industriel en France","Histoire","primaire",["CM2"]],["Clovis et Charlemagne","Histoire","primaire",["CM1"]],["De la Préhistoire à l'Antiquité : les premières traces","Histoire","primaire",["CM1"]],["Les deux guerres mondiales","Histoire","primaire",["CM2"]],["La France depuis 1945 et la construction européenne","Histoire","primaire",["CM2"]],["François Ier et la Renaissance","Histoire","primaire",["CM1"]],["Les Gaulois et les Gallo-Romains","Histoire","primaire",["CM1"]],["Les grandes périodes de l'histoire","Histoire","primaire",["CE2"]],["Henri IV et l'édit de Nantes","Histoire","primaire",["CM1"]],["Louis IX (Saint Louis) et le Moyen Âge chrétien","Histoire","primaire",["CM1"]],["Louis XIV, le Roi-Soleil","Histoire","primaire",["CM1"]],["La République, l'école et les libertés","Histoire","primaire",["CM2"]],["La Révolution française et l'Empire","Histoire","primaire",["CM2"]],["Se repérer dans le temps : jours, mois, générations","Histoire","primaire",["CP","CE1"]],["L'Antiquité : Grèce et Rome","Histoire","college",["6e"]],["Chrétientés et islam (VIe-XIIIe siècles)","Histoire","college",["5e"]],["Les colonisations au XIXe siècle","Histoire","college",["4e"]],["La construction européenne","Histoire","college",["3e"]],["Les débuts de l'humanité et le Néolithique","Histoire","college",["6e"]],["La décolonisation","Histoire","college",["3e"]],["L'Empire romain et la naissance du christianisme","Histoire","college",["6e"]],["La Grèce antique : citoyens et démocratie","Histoire","college",["6e"]],["La guerre froide","Histoire","college",["3e"]],["Les Lumières","Histoire","college",["4e"]],["Mésopotamie et Égypte : les premiers États","Histoire","college",["6e"]],["Le monde depuis 1990","Histoire","college",["3e"]],["Le monothéisme juif dans un monde polythéiste","Histoire","college",["6e"]],["Le Moyen Âge","Histoire","college",["5e"]],["Napoléon : du Consulat à l'Empire","Histoire","college",["4e"]],["La Première Guerre mondiale","Histoire","college",["3e"]],["Récits fondateurs : les voyages d'Ulysse et la Méditerranée","Histoire","college",["6e"]],["La Renaissance","Histoire","college",["5e"]],["La Révolution française","Histoire","college",["4e"]],["La révolution industrielle","Histoire","college",["4e"]],["Rome : de la République à l'Empire","Histoire","college",["6e"]],["La Seconde Guerre mondiale","Histoire","college",["3e"]],["Seigneurs, paysans, Église et pouvoir royal","Histoire","college",["5e"]],["Société, droits et culture au XIXe siècle","Histoire","college",["4e"]],["Les Temps modernes","Histoire","college",["5e"]],["Les totalitarismes","Histoire","college",["3e"]],["Les traites négrières et l'esclavage","Histoire","college",["4e"]],["La Ve République","Histoire","college",["3e"]],["Citoyenneté et empire dans l'Antiquité (Athènes, Rome)","Histoire","seconde",[]],["La Méditerranée médiévale : échanges et affrontements","Histoire","seconde",[]],["Renaissance, Réforme et construction de l'État moderne","Histoire","seconde",[]],["HGGSP : puissance, frontières et conflits","Histoire","premiere",[]],["HGGSP : savoirs, mémoires et enjeux","Histoire","premiere",[]],["Révolutions, nations et libertés au XIXe siècle","Histoire","premiere",[]],["Guerre froide, décolonisation et nouveaux conflits","Histoire","terminale",[]],["Guerres mondiales, génocides et mémoires","Histoire","terminale",[]],["Communiquer d'un bout à l'autre du monde","Géographie","primaire",["CM2"]],["La France, l'Europe et le monde","Géographie","primaire",["CM2"]],["Habiter en ville ou à la campagne","Géographie","primaire",["CM1"]],["Lire une carte et se repérer","Géographie","primaire",["CM1","CM2"]],["Mieux habiter : ville durable et risques","Géographie","primaire",["CM2"]],["Paysages de France et ressources","Géographie","primaire",["CM1"]],["Les paysages et la façon d'habiter","Géographie","primaire",["CE1","CE2"]],["La planète Terre : continents et océans","Géographie","primaire",["CE2"]],["Se déplacer et transporter","Géographie","primaire",["CM2"]],["Se repérer dans l'espace, lire un plan","Géographie","primaire",["CP","CE1","CE2"]],["La Terre : continents, océans et villes du monde","Géographie","primaire",["CM2"]],["L'Afrique australe : réseaux et contrastes","Géographie","college",["4e"]],["Le changement climatique","Géographie","college",["5e"]],["Les dynamiques territoriales","Géographie","college",["3e"]],["Les espaces productifs","Géographie","college",["3e"]],["Les espaces ruraux","Géographie","college",["6e"]],["La France et ses régions","Géographie","college",["3e"]],["La France et ses territoires","Géographie","college",["3e"]],["Habiter la Terre : répartition et inégalités","Géographie","college",["6e"]],["Habiter le littoral","Géographie","college",["6e"]],["Habiter un espace de faible densité","Géographie","college",["6e"]],["Habiter une métropole","Géographie","college",["6e"]],["Habiter une métropole, un littoral, un désert","Géographie","college",["6e"]],["Lire des cartes, réaliser un croquis","Géographie","college",["5e","4e","3e"]],["Mers et océans dans la mondialisation","Géographie","college",["4e"]],["La métropolisation","Géographie","college",["4e"]],["Les migrations","Géographie","college",["4e"]],["Les mobilités","Géographie","college",["4e"]],["La mondialisation","Géographie","college",["4e"]],["La question démographique et l'inégal accès aux ressources","Géographie","college",["5e"]],["Les ressources et leur gestion","Géographie","college",["5e"]],["Les risques naturels","Géographie","college",["5e"]],["Le tourisme et les territoires","Géographie","college",["4e"]],["L'Union européenne et ses territoires","Géographie","college",["3e"]],["L'urbanisation","Géographie","college",["4e"]],["Sociétés et environnement : risques, ressources et développement durable","Géographie","seconde",[]],["Territoires urbains et ruraux : villes, périphéries et réseaux","Géographie","seconde",[]],["La France et l'Europe dans la mondialisation","Géographie","premiere",[]],["Espaces, puissances et conflits dans le monde","Géographie","terminale",[]],["Régions du monde : inégalités de développement et mutations","Géographie","terminale",[]],["La devise et les symboles de la République","EMC","primaire",["CM1","CM2"]],["Les droits de l'enfant","EMC","primaire",["CM1","CM2"]],["Être citoyen : voter, s'engager, participer","EMC","primaire",["CM1","CM2"]],["La laïcité et la liberté d'expression","EMC","primaire",["CM2"]],["Règles, lois et justice","EMC","primaire",["CM1","CM2"]],["La République, ses symboles et les droits","EMC","primaire",["CE1","CE2"]],["Respect, égalité et lutte contre le harcèlement","EMC","primaire",["CM1","CM2"]],["Sécurité, écrans et protection de la planète","EMC","primaire",["CP","CE1","CE2"]],["Sécurité, prévention et premiers secours","EMC","primaire",["CM1","CM2"]],["Un usage responsable d'Internet et des écrans","EMC","primaire",["CM1","CM2"]],["Vivre ensemble : respect, règles et émotions","EMC","primaire",["CP","CE1","CE2"]],["La citoyenneté","EMC","college",["3e"]],["Défense, paix et sécurité collective","EMC","college",["3e"]],["La démocratie","EMC","college",["3e"]],["La discrimination","EMC","college",["5e"]],["Le droit et la règle : lois, règlement, justice","EMC","college",["6e"]],["Les droits de l'homme","EMC","college",["4e"]],["L'égalité","EMC","college",["5e"]],["L'engagement civique","EMC","college",["3e"]],["Esprit critique : s'informer et vérifier","EMC","college",["6e"]],["Esprit critique, médias et information","EMC","college",["5e","4e"]],["L'État de droit","EMC","college",["4e"]],["La fraternité","EMC","college",["5e"]],["L'intérêt général","EMC","college",["3e"]],["La justice","EMC","college",["4e"]],["La laïcité","EMC","college",["4e"]],["La liberté","EMC","college",["4e"]],["Le numérique : données personnelles, réseaux et droits","EMC","college",["4e","3e"]],["S'engager : solidarité, délégués et vie du collège","EMC","college",["6e"]],["Vivre ensemble : règles, égalité et lutte contre les discriminations","EMC","college",["6e"]],["Citoyenneté et numérique : informations, données et responsabilité","EMC","seconde",[]],["Démocratie, institutions et participation","EMC","seconde",[]],["Égalité, discriminations et lutte contre les préjugés","EMC","seconde",[]],["Engagement, défense et solidarité","EMC","seconde",[]],["Libertés fondamentales, droits et limites","EMC","seconde",[]],["Justice, sécurité et état de droit","EMC","premiere",[]],["HLP : humanités, littérature et philosophie","Philosophie","premiere",[]],["L'art","Philosophie","terminale",[]],["Le bonheur","Philosophie","terminale",[]],["La conscience","Philosophie","terminale",[]],["Le devoir","Philosophie","terminale",[]],["L'État","Philosophie","terminale",[]],["L'inconscient","Philosophie","terminale",[]],["La justice en philosophie","Philosophie","terminale",[]],["Le langage","Philosophie","terminale",[]],["La liberté en philosophie","Philosophie","terminale",[]],["La nature","Philosophie","terminale",[]],["Philosophie : liberté, justice et État","Philosophie","terminale",[]],["La raison","Philosophie","terminale",[]],["La religion","Philosophie","terminale",[]],["La science","Philosophie","terminale",[]],["La technique","Philosophie","terminale",[]],["Le temps","Philosophie","terminale",[]],["Le travail","Philosophie","terminale",[]],["La vérité","Philosophie","terminale",[]],["Matériaux, déchets et recyclage","Technologie","primaire",["CM1","CM2"]],["Les objets : matériaux, électricité et mouvement","Technologie","primaire",["CE1","CE2"]],["Les objets techniques : besoin, fonction, matériaux","Technologie","primaire",["CM1","CM2"]],["Énergie, matériaux et développement durable","Technologie","college",["5e","4e","3e"]],["Matériaux, impact environnemental et recyclage en 6e","Technologie","college",["6e"]],["Objets connectés, capteurs et programmation","Technologie","college",["4e","3e"]],["Objets techniques, matériaux et programmation en 6e","Technologie","college",["6e"]],["Programmer un objet : capteurs, algorithmes et robots","Technologie","college",["6e"]],["Technologie : concevoir, prototyper, tester","Technologie","college",["5e","4e","3e"]],["Internet, réseaux et protocoles","Technologie","seconde",[]],["Web, données et réseaux sociaux","Technologie","seconde",[]],["NSI : bases de données, SQL et systèmes","Technologie","premiere",[]],["NSI : structures de données et algorithmes","Technologie","premiere",[]],["Sciences de l'ingénieur : conception, performances et simulation","Technologie","premiere",[]],["Anglais : couleurs, nombres, famille et objets","Anglais","primaire",["CM1","CM2"]],["Anglais : dire bonjour, compter, les couleurs","Anglais","primaire",["CP","CE1"]],["Anglais : goûts, nourriture et actions du quotidien","Anglais","primaire",["CM2"]],["Anglais : la famille, les animaux, les objets","Anglais","primaire",["CE1","CE2"]],["Anglais : lieux, pays et directions","Anglais","primaire",["CM2"]],["Anglais : se présenter et saluer","Anglais","primaire",["CM1","CM2"]],["Anglais 3e : conditionnel, passif et expression de l'opinion","Anglais","college",["3e"]],["Anglais 4e : present perfect, futur et modaux","Anglais","college",["4e"]],["Anglais 5e : passé, comparaison et vie quotidienne","Anglais","college",["5e"]],["Anglais 6e : routine quotidienne, goûts et capacités","Anglais","college",["6e"]],["Anglais 6e : se présenter, famille et école","Anglais","college",["6e"]],["Anglais : cultures, sociétés et mondes anglophones","Anglais","seconde",[]],["Anglais : temps, modaux et structures","Anglais","seconde",[]],["Anglais : s'exprimer, argumenter et écrire","Anglais","premiere",[]],["Arts plastiques : couleurs et matières","Arts plastiques","primaire",["CM1","CM2"]],["Arts plastiques : couleurs, formes et œuvres","Arts plastiques","primaire",["CP","CE1","CE2"]],["Arts plastiques : lignes, formes, perspective et artistes","Arts plastiques","primaire",["CM2"]],["Arts plastiques : art, société et engagement","Arts plastiques","college",["3e"]],["Arts plastiques : l'image, la représentation et les dispositifs","Arts plastiques","college",["5e","4e"]],["Arts plastiques 6e : représenter l'espace, la matière et la couleur","Arts plastiques","college",["6e"]],["Arts plastiques : création, œuvre et regard","Arts plastiques","seconde",[]],["Musique : les sons, le rythme et les chansons","Musique","primaire",["CP","CE1","CE2"]],["Musique : notes, rythme et instruments","Musique","primaire",["CM1","CM2"]],["Musique : voix, chant et culture musicale","Musique","primaire",["CM2"]],["Musique : création, engagement et culture","Musique","college",["3e"]],["Musique : genres, formes et écoute","Musique","college",["5e","4e"]],["Musique 6e : rythme, mélodie et écoute","Musique","college",["6e"]],["Musique : écoute, création et histoire des styles","Musique","seconde",[]],["EPS : bouger, jouer et rester en sécurité","EPS","primaire",["CP","CE1","CE2"]],["EPS : échauffement, santé et effort","EPS","primaire",["CM1","CM2"]],["EPS : jeux collectifs, athlétisme et natation","EPS","primaire",["CM1","CM2"]],["EPS : endurance, force et santé au collège","EPS","college",["5e","4e","3e"]],["EPS : sports collectifs, tactique et arbitrage","EPS","college",["5e","4e","3e"]],["EPS 6e : endurance, santé et sports collectifs","EPS","college",["6e"]],["EPS : santé, entraînement et projet de pratique","EPS","seconde",[]],["Les accords : sujet-verbe, groupe nominal, participe passé","Français","primaire",["CM1","CM2"]],["Comprendre un texte","Français","primaire",["CM1","CM2"]],["La conjugaison : temps simples et composés","Français","primaire",["CM1","CM2"]],["Le discours rapporté et le théâtre","Français","primaire",["CM2"]],["Écrire un récit","Français","primaire",["CM1","CM2"]],["Écrire une phrase, un texte, un poème","Français","primaire",["CP","CE1","CE2"]],["Les fonctions dans la phrase","Français","primaire",["CM1","CM2"]],["La formation des mots","Français","primaire",["CM1","CM2"]],["Le groupe nominal et ses expansions","Français","primaire",["CM1","CM2"]],["Homophones et mots à connaître","Français","primaire",["CE1","CE2"]],["Les homophones grammaticaux","Français","primaire",["CM1","CM2"]],["Les lettres et les sons","Français","primaire",["CP"]],["Lire et comprendre un texte","Français","primaire",["CP","CE1","CE2"]],["La nature des mots","Français","primaire",["CM1","CM2"]],["Le nom et le déterminant","Français","primaire",["CE1"]],["L'orthographe des mots","Français","primaire",["CM1","CM2"]],["Passé, présent, futur : conjuguer les verbes","Français","primaire",["CE1","CE2"]],["La phrase : majuscule, point et sens","Français","primaire",["CP","CE1"]],["Pluriel, féminin et accords","Français","primaire",["CE1","CE2"]],["La poésie : vers, strophes et rimes","Français","primaire",["CM1","CM2"]],["La ponctuation et le dialogue","Français","primaire",["CM1","CM2"]],["Pronoms, reprises et cohérence d'un texte","Français","primaire",["CM2"]],["Résumer, expliquer et écrire un texte documentaire","Français","primaire",["CM1","CM2"]],["Les syllabes et la lecture de mots","Français","primaire",["CP"]],["Les types de textes","Français","primaire",["CM1","CM2"]],["Types et formes de phrases","Français","primaire",["CM1","CM2"]],["Le verbe, le sujet et l'adjectif","Français","primaire",["CE1","CE2"]],["Le vocabulaire : sens des mots, synonymes, contraires","Français","primaire",["CM1","CM2"]],["Vocabulaire, ordre alphabétique et dictionnaire","Français","primaire",["CE1","CE2"]],["Les accords dans la phrase","Français","college",["5e","4e"]],["Accords et orthographe grammaticale en 6e","Français","college",["6e"]],["Analyser un texte","Français","college",["5e","4e","3e"]],["L'argumentation","Français","college",["4e","3e"]],["Contes, fables et récits mythologiques","Français","college",["6e"]],["Dénoncer les travers de la société : satire et fables","Français","college",["3e"]],["Écrire pour raconter, décrire et exprimer en 6e","Français","college",["6e"]],["Écrire, argumenter et réécrire au collège","Français","college",["5e","4e","3e"]],["Les figures de style","Français","college",["5e","4e","3e"]],["Grammaire de la phrase en 5e : fonctions, expansions, propositions","Français","college",["5e"]],["Lire un récit d'aventures","Français","college",["6e"]],["Le monde poétique en 6e","Français","college",["6e"]],["La phrase complexe","Français","college",["4e","3e"]],["La poésie","Français","college",["5e","4e","3e"]],["Récits d'aventures, voyages et héros","Français","college",["5e"]],["Le roman","Français","college",["4e","3e"]],["Sujet, verbe et compléments en 6e","Français","college",["6e"]],["Les temps de la conjugaison","Français","college",["6e","5e"]],["Les temps du récit : passé simple et imparfait","Français","college",["6e"]],["Le théâtre","Français","college",["5e","4e","3e"]],["Vocabulaire, étymologie et familles de mots en 6e","Français","college",["6e"]],["Vocabulaire, orthographe et accords au collège","Français","college",["5e","4e","3e"]],["Étude de la langue : syntaxe, énonciation et registres","Français","seconde",[]],["Littérature d'idées, argumentation et dissertation","Français","seconde",[]],["La poésie du Moyen Âge au XXIe siècle","Français","seconde",[]],["Le roman et le récit du XVIIIe au XXIe siècle","Français","seconde",[]],["Le théâtre : tragédie, comédie et mise en scène","Français","seconde",[]],["La littérature d'idées","Français","premiere",[]],["L'oral du baccalauréat de français : lecture et entretien","Français","premiere",[]],["Le chômage","SES","seconde",[]],["La croissance économique","SES","seconde",[]],["Les inégalités économiques et sociales","SES","seconde",[]],["Le marché concurrentiel","SES","seconde",[]],["Marché, prix et défaillances","SES","seconde",[]],["La monnaie","SES","seconde",[]],["La socialisation","SES","seconde",[]],["Croissance, cycles et soutenabilité","SES","premiere",[]],["La mobilité sociale","SES","premiere",[]],["Mondialisation et commerce international","SES","premiere",[]],["L'opinion publique","SES","premiere",[]],["Structure sociale, socialisation et inégalités","SES","premiere",[]],["Travail, emploi, chômage et protection sociale","SES","premiere",[]],["La justice sociale","SES","terminale",[]]],"jeux":[["2048","calcul"],["Belote","strategie"],["Démineur","calcul"],["Échecs","strategie"],["Mots croisés","mots"],["Mots fléchés","mots"],["Le pendu","mots"],["Poker Texas Hold'em","strategie"],["Sudoku","calcul"]],"labs":[["cercle","Le cercle trigonométrique","Fais tourner le point sur le cercle, observe les valeurs du sinus et du cosinus et entraîne-toi à ton rythme.","mathematiques"],["business-plan","Lab Business Plan","Compare des scénarios métier et évalue leur faisabilité sur 36 mois.","economie"],["quantique","Physique quantique","Fentes de Young, effet tunnel, puits de potentiel et qubit.","sciences"],["atomes","Atomes, molécules et particules","Construis des atomes et compare leurs isotopes.","sciences"],["marche-ses","Marché, offre et demande","Fais varier l’offre ou la demande et observe le nouvel équilibre.","economie"],["titrage","Titrage pH-métrique et colorimétrique V6","Compare le saut de pH et le virage de l’indicateur.","sciences"],["systeme-solaire","Le système solaire","Le Soleil, les huit planètes, le jour, la nuit et l’année : manipule le modèle, lis les explications et la fiche, gagne des badges et réponds à cinq questions.","sciences"],["remediation-tdah","À petits pas · Organisation et attention","Un outil personnel pour organiser ses tâches, avancer par mini-étapes et suivre ses efforts avec des récompenses locales. Adapté d’un plan TDAH adulte ; sans diagnostic ni envoi de données.","apprentissage"]],"metiers":[["Designer UX/UI","Numérique et technologies","","Prototypage Figma","Tests utilisateurs"],["Data Analyst","Numérique et technologies","bac+3","Requêtage SQL","Nettoyage données"],["Développeur Web","Numérique et technologies","bac+2","Intégration HTML/CSS","Débogage JS"],["Architecte Cloud","Numérique et technologies","bac+5","Déploiement CI/CD","Sécurisation IAM"],["Ébéniste","Artisanat et création","cap","Tenon-mortaise","Finition au tampon"],["Céramiste","Artisanat et création","cap","Tournage grès","Formulation émaux"],["Maroquinier","Artisanat et création","cap","Coupe couteau à pied","Point sellier"],["Menuisier Agenceur","Artisanat et création","cap","Prise cotes laser","Usinage CNC"],["Acheteur Industriel","Commerce et gestion","bac+3","Analyse coûts TCO","Négociation"],["Chargé d’Affaires","Commerce et gestion","","Chiffrage devis","Prospection B2B"],["Resp. Logistique","Commerce et gestion","bac+5","Stock de sécurité","Planification flux"],["Contrôleur Gestion","Commerce et gestion","bac+5","Modélisation budget","Analyse des écarts"],["Content Strategist","Communication et médias","bac+2","Ligne éditoriale","Rédaction SEO"],["Traffic Manager","Communication et médias","bac+2","A/B Testing","Optimisation ROAS"],["Brand Manager","Communication et médias","bac+5","Positionnement marque","Veille culturelle"],["Community Builder","Communication et médias","bac+3","Animation groupe","Modération active"],["Ing. Biomédical","Sciences et ingénierie","bac+5","Calibration capteurs","Conformité normes"],["Éco-concepteur","Sciences et ingénierie","bac+5","Analyse Cycle Vie","Substitution matériaux"],["Géomètre-topographe","Sciences et ingénierie","bac+2","Réaliser un levé","Calculer des coordonnées"],["Ingénieur génie civil","Sciences et ingénierie","bac+5","Dimensionner une structure","Modéliser des efforts"],["Technicien de laboratoire","Numérique et technologies","bac+2","Préparer un protocole","Réaliser un dosage"],["Biologiste de l’environnement","Sciences et ingénierie","bac+8","Échantillonner un milieu","Identifier des indicateurs"],["Agronome","Sciences et ingénierie","bac+5","Analyser un sol","Comparer des rendements"],["Urbaniste","Sciences et ingénierie","bac+5","Diagnostiquer un territoire","Cartographier des usages"],["Professeur de sciences","Sciences et ingénierie","bac+5","Construire une séquence","Conduire une expérimentation"],["Journaliste scientifique","Communication et médias","","Vérifier une source","Vulgariser un résultat"],["Analyste des risques","Commerce et gestion","bac+5","Construire une matrice de risques","Estimer une probabilité"],["Médiateur scientifique","Communication et médias","bac+3","Adapter un discours","Concevoir un atelier"],["Médecin généraliste","Santé et soins","bac+9","Conduire un entretien clinique","Établir une orientation diagnostique"],["Infirmier","Santé et soins","bac+3","Surveiller des paramètres cliniques","Réaliser un soin protocolisé"],["Aide-soignant","Santé et soins","bac","Accompagner les gestes quotidiens","Observer une évolution clinique"],["Pharmacien","Santé et soins","bac+6","Analyser une prescription","Sécuriser une dispensation"],["Sage-femme","Santé et soins","bac+6","Suivre une grossesse","Accompagner un accouchement"],["Kinésithérapeute","Santé et soins","bac+5","Évaluer une capacité fonctionnelle","Construire un programme de rééducation"],["Dentiste","Santé et soins","bac+6","Réaliser un examen bucco-dentaire","Planifier un soin dentaire"],["Technicien de laboratoire médical","Santé et soins","bac+2","Préparer un échantillon biologique","Exécuter une analyse contrôlée"],["Manipulateur en électroradiologie médicale","Santé et soins","bac+3","Préparer un protocole d’imagerie","Positionner un patient"],["Psychologue","Santé et soins","bac+5","Conduire un entretien psychologique","Analyser une situation clinique"],["Boulanger","Artisanat et création","cap","Pétrissage et façonnage","Calcul des proportions de recette"],["Pâtissier","Artisanat et création","cap","Pesée précise des ingrédients","Tempérage du chocolat"],["Cuisinier","Services, droit, sport et tourisme","cap","Mise en place des postes","Respect des règles d’hygiène"],["Fleuriste","Artisanat et création","cap","Composition florale","Entretien des végétaux"],["Coiffeur","Artisanat et création","cap","Coupe et coiffage","Préparation des colorations"],["Électricien du bâtiment","Bâtiment, industrie et transport","cap","Lecture de schémas électriques","Tirage et raccordement de câbles"],["Plombier-chauffagiste","Bâtiment, industrie et transport","cap","Façonnage de tuyauteries","Pose d’équipements sanitaires"],["Maçon","Bâtiment, industrie et transport","cap","Implantation de l’ouvrage","Dosage du béton"],["Charpentier","Bâtiment, industrie et transport","cap","Épure et traçage","Taille des assemblages"],["Mécanicien automobile","Bâtiment, industrie et transport","bac","Diagnostic électronique","Remplacement de pièces"],["Soudeur","Bâtiment, industrie et transport","cap","Lecture de plan de pièce","Réglage du poste de soudage"],["Technicien de maintenance industrielle","Bâtiment, industrie et transport","bac+2","Diagnostic de panne","Maintenance préventive"],["Ingénieur en mécanique","Bâtiment, industrie et transport","bac+5","Calcul de structures","Modélisation 3D"],["Pilote de ligne","Bâtiment, industrie et transport","bac+3","Préparation du plan de vol","Communication radio en anglais"],["Technicien réseaux","Numérique et technologies","bac+2","Câblage et brassage","Configuration d’équipements"],["Traducteur-interprète","Communication et médias","bac+5","Traduction de documents","Interprétation orale"],["Journaliste","Communication et médias","bac+3","Enquête et vérification des sources","Rédaction d’articles"],["Ingénieur du son","Communication et médias","bac+2","Placement des micros","Mixage"],["Musicien","Artisanat et création","bac","Déchiffrage de partition","Répétition en ensemble"],["Restaurateur d’œuvres d’art","Artisanat et création","bac+5","Constat d’état","Nettoyage et consolidation"],["Professeur des écoles","Services, droit, sport et tourisme","bac+5","Préparation de séquences","Différenciation pédagogique"],["Professeur de musique","Services, droit, sport et tourisme","bac+2","Choix du répertoire","Direction de chœur"],["Bibliothécaire","Services, droit, sport et tourisme","bac","Catalogage","Conseil de lecture"],["Guide-conférencier","Services, droit, sport et tourisme","bac+3","Préparation d’un parcours de visite","Commentaire d’œuvres"],["Avocat","Services, droit, sport et tourisme","bac+7","Analyse d’un dossier","Rédaction de conclusions"],["Greffier","Services, droit, sport et tourisme","bac+2","Tenue des audiences","Rédaction des actes"],["Gardien de la paix","Services, droit, sport et tourisme","bac","Patrouille et prévention","Rédaction de procès-verbaux"],["Éducateur sportif","Services, droit, sport et tourisme","bac","Conception de séances","Sécurité des pratiquants"],["Archéologue","Sciences et ingénierie","bac+5","Fouille stratigraphique","Relevé et inventaire"],["Géologue","Sciences et ingénierie","bac+5","Relevé de terrain","Analyse d’échantillons"],["Météorologue","Sciences et ingénierie","bac+5","Analyse des données d’observation","Lecture de modèles numériques"],["Agriculteur","Agriculture et nature","bac","Préparation des sols","Suivi des cultures"],["Jardinier paysagiste","Agriculture et nature","cap","Plantation et taille","Lecture d’un plan d’aménagement"],["Vétérinaire","Agriculture et nature","bac+6","Examen clinique","Diagnostic et prescription"],["Diététicien","Santé et soins","bac+2","Bilan alimentaire","Élaboration de menus adaptés"],["Opticien-lunetier","Santé et soins","bac+2","Contrôle de la vue","Choix et montage des verres"],["Ambulancier","Santé et soins","cap","Transport sécurisé du patient","Gestes d’urgence"],["Auxiliaire de puériculture","Santé et soins","bac","Soins d’hygiène du nourrisson","Éveil et jeux"],["Comptable","Commerce et gestion","bac+2","Saisie des écritures","Rapprochement bancaire"],["Conseiller bancaire","Commerce et gestion","bac+2","Analyse de la situation du client","Simulation de prêt"],["Vendeur-conseil","Commerce et gestion","cap","Accueil et écoute du client","Mise en rayon"],["Maître-nageur sauveteur","Services, droit, sport et tourisme","bac","Surveillance des bassins","Sauvetage aquatique"],["Professeur d’EPS","Services, droit, sport et tourisme","bac+5","Conception de cycles sportifs","Évaluation des performances"],["Moniteur de ski","Services, droit, sport et tourisme","bac+2","Démonstration technique","Lecture de la neige et de la météo"],["Entraîneur sportif","Services, droit, sport et tourisme","bac+2","Planification des entraînements","Analyse de la performance"],["Guide de haute montagne","Agriculture et nature","bac+3","Choix d’itinéraire","Évaluation du risque d’avalanche"],["Luthier","Artisanat et création","cap","Choix et travail du bois","Réglage du son de l’instrument"],["Accordeur de piano","Artisanat et création","cap","Écoute des intervalles","Réglage de la mécanique"],["Chanteur","Artisanat et création","bac","Échauffement vocal","Interprétation d’un répertoire"],["Danseur","Artisanat et création","bac","Entraînement quotidien","Mémorisation de chorégraphies"],["Comédien","Artisanat et création","bac","Apprentissage du texte","Travail de la voix et du corps"],["Hôtesse de l’air, steward","Bâtiment, industrie et transport","bac","Démonstration des consignes de sécurité","Accueil des passagers en plusieurs langues"],["Conseiller en voyages","Commerce et gestion","bac+2","Conception d’itinéraires","Calcul de devis"],["Archiviste","Services, droit, sport et tourisme","bac+3","Classement et cotation","Conservation des documents"],["Conservateur du patrimoine","Services, droit, sport et tourisme","bac+5","Inventaire des collections","Conception d’expositions"],["Libraire","Commerce et gestion","bac","Sélection des ouvrages","Conseil de lecture"],["Écrivain","Communication et médias","bac+3","Recherche documentaire","Rédaction et réécriture"],["Correcteur","Communication et médias","bac+3","Correction orthographique et grammaticale","Vérification typographique"],["Géomaticien","Numérique et technologies","bac+2","Collecte de données géographiques","Cartographie numérique"],["Cartographe","Numérique et technologies","bac+5","Choix des projections et des échelles","Sémiologie graphique"],["Statisticien","Sciences et ingénierie","bac+3","Conception d’enquêtes","Traitement de données"],["Actuaire","Commerce et gestion","bac+5","Modélisation des risques","Calcul de tarifs"],["Analyste financier","Commerce et gestion","bac+5","Analyse des comptes","Modélisation financière"],["Notaire","Services, droit, sport et tourisme","bac+7","Rédaction d’actes","Conseil juridique"],["Sapeur-pompier","Services, droit, sport et tourisme","sans-diplome","Secours à personne","Lutte contre l’incendie"],["Éducateur spécialisé","Services, droit, sport et tourisme","bac+3","Accompagnement éducatif","Travail en équipe pluridisciplinaire"],["Assistant de service social","Services, droit, sport et tourisme","bac+3","Accueil et écoute","Montage de dossiers d’aide"],["Conseiller principal d’éducation","Services, droit, sport et tourisme","bac+5","Suivi de la vie scolaire","Médiation des conflits"],["Généticien","Sciences et ingénierie","bac+5","Séquençage et analyse d’ADN","Interprétation de résultats"],["Ingénieur opticien","Sciences et ingénierie","bac+5","Conception de systèmes optiques","Simulation numérique"],["Astrophysicien","Sciences et ingénierie","bac+8","Observation au télescope","Modélisation numérique"],["Ingénieur chimiste","Sciences et ingénierie","bac+5","Mise au point de procédés","Contrôle de la qualité"],["Animateur nature","Agriculture et nature","bac+2","Préparation de sorties","Observation de la faune et de la flore"],["Animateur socioculturel, animatrice socioculturelle","Services, droit, sport et tourisme","cap","Monter un projet d’animation","Animer un groupe"],["Médecin de secours en montagne","Santé et soins","bac+9","Soigner sur le lieu de l’accident","Évacuer un blessé avec l’équipe de secours"],["Moniteur, monitrice d'escalade","Services, droit, sport et tourisme","bac+2","Installer les cordes et vérifier les nœuds","Enseigner les gestes de grimpe"],["Agent, agente de développement sportif","Services, droit, sport et tourisme","bac+2","Monter des projets sportifs","Chercher des financements"],["Gestionnaire du sport","Services, droit, sport et tourisme","bac+5","Gérer le budget d’un équipement","Organiser le planning des activités"],["Puériculteur, puéricultrice","Santé et soins","bac+4","Surveiller la croissance des bébés","Conseiller les parents"],["Sportif, sportive de haut niveau","Services, droit, sport et tourisme","","S’entraîner chaque jour","Préparer les compétitions"],["Technicien, technicienne de l'intervention sociale et familiale","Services, droit, sport et tourisme","bac","Aider une famille dans la vie quotidienne","Accompagner les enfants"],["Moniteur-éducateur, monitrice-éducatrice","Services, droit, sport et tourisme","bac","Organiser la vie quotidienne d’un groupe","Proposer des activités éducatives"],["Ingénieur, ingénieure d'application","Santé et soins","bac+5","Présenter un appareil aux équipes","Former les utilisateurs"],["Chargé, chargée de pharmacovigilance","Santé et soins","bac+6","Recueillir les effets indésirables","Analyser les signalements"],["Chef, cheffe de mission humanitaire","Services, droit, sport et tourisme","bac+4","Coordonner une équipe sur le terrain","Gérer le budget de la mission"],["Ostéopathe","Santé et soins","bac+5","Écouter le patient","Examiner la mobilité du corps"],["Thanatopracteur, thanatopractrice","Santé et soins","","Préparer le défunt avec respect","Appliquer des soins de conservation"],["Orthoprothésiste","Santé et soins","cap","Prendre les mesures du patient","Fabriquer une prothèse sur mesure"],["Ergothérapeute","Santé et soins","bac+3","Évaluer l’autonomie au quotidien","Proposer des activités de rééducation"],["Podo-orthésiste","Santé et soins","cap","Examiner la marche","Mouler le pied"],["Attaché, attachée de recherche clinique","Santé et soins","bac+5","Vérifier le déroulement d’une étude","Contrôler les données recueillies"],["Assistant, assistante dentaire","Santé et soins","bac","Préparer les instruments","Assister le dentiste pendant les soins"],["Chirurgien, chirurgienne","Santé et soins","bac+9","Préparer l’opération","Opérer avec précision"],["Pédiatre","Santé et soins","bac+9","Examiner l’enfant","Suivre sa croissance et ses vaccins"],["Conseiller, conseillère en insertion sociale et professionnelle","Services, droit, sport et tourisme","bac+2","Faire le point sur le parcours","Construire un projet professionnel"],["Infirmier, infirmière humanitaire","Santé et soins","bac+3","Soigner dans des conditions difficiles","Former les soignants locaux"],["Médecin humanitaire","Santé et soins","bac+9","Soigner sur le terrain","Organiser les soins d’urgence"],["Moniteur, monitrice d'activités équestres","Services, droit, sport et tourisme","bac","Préparer les chevaux","Enseigner l’équitation"],["Masseur-kinésithérapeute, masseuse-kinésithérapeute du sport","Santé et soins","bac+5","Masser avant et après l’effort","Rééduquer après une blessure"],["Prothésiste dentaire","Artisanat et création","bac","Lire l’empreinte dentaire","Modeler une couronne ou un appareil"],["Pharmacien industriel, pharmacienne industrielle","Santé et soins","bac+6","Contrôler la qualité des médicaments","Suivre la fabrication"],["Visiteur médical, visiteuse médicale","Santé et soins","bac+3","Présenter un médicament aux médecins","Organiser ses tournées"],["Médecin spécialiste","Santé et soins","bac+9","Examiner un organe ou une maladie précise","Prescrire des examens"],["Esthéticien-cosméticien, esthéticienne-cosméticienne","Artisanat et création","cap","Réaliser des soins du visage et du corps","Conseiller des produits"],["Directeur, directrice de golf","Services, droit, sport et tourisme","bac+3","Gérer le budget","Organiser les compétitions"],["Assistant maternel, assistante maternelle","Services, droit, sport et tourisme","cap","Accueillir les enfants chez soi","Organiser repas, siestes et jeux"],["Réflexologue","Santé et soins","bac+2","Écouter les besoins de la personne","Pratiquer des pressions sur les pieds ou les mains"],["Mannequin","Communication et médias","sans-diplome","Poser pour des photographes","Défiler"],["Pilote automobile","Services, droit, sport et tourisme","","S’entraîner sur circuit","Régler la voiture avec les ingénieurs"],["Chiropracteur, chiropractrice","Santé et soins","bac+5","Examiner la colonne vertébrale","Réaliser des ajustements manuels"],["Éducateur sportif public en situation de handicap, éducatrice sportive public en situation de handicap","Services, droit, sport et tourisme","bac","Adapter les règles du jeu","Encadrer une séance en sécurité"],["Préparateur, préparatrice physique","Services, droit, sport et tourisme","bac","Tester la condition physique","Programmer les entraînements"],["Secrétaire médical, secrétaire médicale","Santé et soins","bac","Accueillir les patients","Gérer les rendez-vous"],["Ingénieur, ingénieure en imagerie médicale","Santé et soins","bac+5","Régler les appareils d’imagerie","Améliorer les images"],["Brancardier, brancardière","Services, droit, sport et tourisme","bac","Transporter les patients","Installer le malade en sécurité"],["Médecin du sport","Santé et soins","bac+9","Faire passer des tests d’effort","Soigner les blessures du sport"],["Moniteur, monitrice de voile","Services, droit, sport et tourisme","bac","Préparer les bateaux","Lire le vent et la météo"],["Footballeur, footballeuse","Services, droit, sport et tourisme","cap","S’entraîner avec l’équipe","Travailler la tactique"],["Éducateur, éducatrice de jeunes enfants","Services, droit, sport et tourisme","bac+3","Proposer des activités d’éveil","Observer le développement"],["Conseiller, conseillère en économie sociale et familiale","Services, droit, sport et tourisme","bac+3","Aider à gérer un budget","Conseiller sur le logement ou l’alimentation"],["Audioprothésiste","Santé et soins","bac+3","Mesurer l’audition","Choisir et régler un appareil auditif"],["Arbitre","Services, droit, sport et tourisme","","Faire respecter les règles du jeu","Se placer pour bien voir l’action"],["Anesthésiste-réanimateur, anesthésiste-réanimatrice","Santé et soins","bac+9","Endormir le patient avant l’opération","Surveiller ses fonctions vitales"],["Éducateur technique spécialisé, éducatrice technique spécialisée","Services, droit, sport et tourisme","bac+3","Encadrer un atelier","Transmettre un savoir-faire"],["Directeur, directrice d'accueil collectif de mineurs (ACM)","Services, droit, sport et tourisme","bac","Préparer le projet du séjour","Encadrer l’équipe d’animation"],["Conseiller sportif en salle de remise en forme, conseillère sportive en salle de remise en forme","Services, droit, sport et tourisme","bac","Faire un bilan de forme","Créer un programme d’exercices"],["Psychiatre","Santé et soins","bac+9","Écouter et évaluer le patient","Poser un diagnostic"],["Monteur-vendeur, monteuse-vendeuse en optique-lunetterie","Artisanat et création","bac","Prendre les mesures du visage","Monter les verres sur la monture"],["Orthophoniste","Santé et soins","bac+5","Évaluer le langage","Proposer des exercices de rééducation"],["Accompagnant éducatif et social, accompagnante éducative et sociale","Services, droit, sport et tourisme","cap","Aider aux gestes du quotidien","Proposer des activités"],["Accompagnateur de moyenne montagne, accompagnatrice en moyenne montagne","Agriculture et nature","bac+2","Préparer l’itinéraire","Faire découvrir la nature"],["Accompagnateur, accompagnatrice de tourisme équestre","Agriculture et nature","cap","Préparer les chevaux et l’itinéraire","Conduire une randonnée à cheval"],["Agent hydrothermal, agente hydrothermale","Santé et soins","cap","Préparer les bains et les soins","Accueillir les curistes"],["Animateur, animatrice d'activités physiques et sportives pour tous","Services, droit, sport et tourisme","bac","Proposer des activités variées","Adapter la séance au public"],["Pisteur, pisteuse secouriste","Santé et soins","","Ouvrir et baliser les pistes","Porter secours aux skieurs"],["Ingénieur, ingénieure de recherche clinique et épidémiologique","Santé et soins","bac+5","Concevoir une étude","Analyser des données de santé"],["Gynécologue-obstétricien, gynécologue-obstétricienne","Santé et soins","bac+9","Suivre la grossesse","Réaliser les accouchements"],["Opérateur, opératrice en téléassistance","Services, droit, sport et tourisme","sans-diplome","Répondre aux appels","Évaluer la situation"],["Agent, agente de joueurs","Commerce et gestion","","Repérer des talents","Négocier les contrats"],["Préparateur, préparatrice en pharmacie","Santé et soins","bac+2","Préparer les ordonnances","Gérer les stocks de médicaments"],["Pédicure-podologue","Santé et soins","bac+3","Soigner les pieds","Analyser la marche"],["Psychomotricien, psychomotricienne","Santé et soins","bac+3","Observer le développement moteur","Proposer des jeux et des exercices"],["Orthoptiste","Santé et soins","bac+3","Mesurer la vision","Proposer une rééducation des yeux"],["Éducateur, éducatrice de la protection judiciaire de la jeunesse","Services, droit, sport et tourisme","bac+3","Suivre un jeune confié par la justice","Construire un projet avec lui"],["Art-thérapeute","Santé et soins","bac+4","Proposer une activité artistique","Observer ce qui s’exprime"],["Orthodontiste","Santé et soins","bac+8","Examiner la position des dents","Poser un appareil"],["Médecin scolaire","Santé et soins","bac+9","Réaliser les bilans de santé","Repérer les troubles de l’apprentissage"],["Conseiller, conseillère funéraire","Services, droit, sport et tourisme","cap","Accueillir la famille","Organiser les obsèques"],["Assistant médical","Santé et soins","bac","Accueillir le patient","Prendre les mesures de base"],["Médecin urgentiste","Santé et soins","bac+9","Évaluer l’urgence","Soigner rapidement"],["Accompagnant, accompagnante d'élèves en situation de handicap","Services, droit, sport et tourisme","cap","Aider l’élève en classe","Adapter les supports"],["Assistant, assistante d'éducation","Services, droit, sport et tourisme","bac","Surveiller la cour et l’étude","Aider aux devoirs"],["Pharmacien chercheur, pharmacienne chercheuse","Santé et soins","bac+8","Concevoir des expériences","Tester de nouvelles molécules"],["Pharmacien hospitalier, pharmacienne hospitalière","Santé et soins","bac+9","Préparer des traitements","Vérifier les prescriptions"],["Médecin régulateur du Samu, médecin régulatrice du Samu","Santé et soins","bac+9","Écouter l’appel","Évaluer la gravité"],["Ostéopathe animalier, ostéopathe animalière","Agriculture et nature","bac+5","Observer l’animal en mouvement","Pratiquer des gestes manuels"],["Technicien biomédical, technicienne biomédicale","Santé et soins","bac+3","Installer les appareils médicaux","Réaliser la maintenance"],["Assistant familial, assistante familiale","Services, droit, sport et tourisme","bac","Accueillir un enfant chez soi","L’accompagner au quotidien"],["Chef, cheffe de service socio-éducatif","Services, droit, sport et tourisme","bac+4","Encadrer une équipe d’éducateurs","Coordonner les projets"],["Directeur, directrice d'établissement ou de service d'intervention sociale","Services, droit, sport et tourisme","bac+5","Piloter le projet de l’établissement","Gérer le budget et l’équipe"],["Inspecteur, inspectrice de l'action sanitaire et sociale","Services, droit, sport et tourisme","bac+3","Contrôler des établissements","Analyser des besoins de santé"],["Moniteur, monitrice de judo","Services, droit, sport et tourisme","bac","Enseigner les techniques","Faire respecter le code moral"],["Assistant, assistante de régulation médicale","Santé et soins","bac+1","Répondre aux appels d’urgence","Localiser l’appelant"],["Équithérapeute","Santé et soins","bac+4","Préparer la séance avec le cheval","Accompagner la personne"],["Instructeur, instructrice pour l'autonomie des personnes déficientes visuelles","Services, droit, sport et tourisme","bac+4","Apprendre à se déplacer avec une canne","Entraîner aux gestes du quotidien"],["Coordinateur, coordinatrice en MDPH","Services, droit, sport et tourisme","bac+3","Étudier les demandes","Réunir l’équipe d’évaluation"],["Moniteur, monitrice d'atelier","Services, droit, sport et tourisme","bac","Organiser le travail de l’atelier","Transmettre les gestes techniques"],["Chargé, chargée d'accompagnement des étudiants en situation de handicap","Services, droit, sport et tourisme","bac+3","Accueillir l’étudiant","Organiser les aménagements d’études"],["Transcripteur-adaptateur, transcripteuse-adaptatrice","Services, droit, sport et tourisme","bac+3","Transcrire un texte en braille","Adapter les images en relief"],["Job coach (conseiller en emploi accompagné), job coach (conseillère en emploi accompagné)","Services, droit, sport et tourisme","bac+3","Accompagner la personne au travail","Conseiller l’employeur"],["Infirmier, infirmière scolaire","Santé et soins","bac+3","Accueillir les élèves à l’infirmerie","Mener des actions de prévention"],["Infirmier coordinateur, infirmière coordinatrice","Santé et soins","bac+3","Organiser les soins","Encadrer l’équipe soignante"],["Agent territorial spécialisé des écoles maternelles, agente territoriale spécialisée des écoles maternelles","Services, droit, sport et tourisme","cap","Aider l’enseignant en classe","Préparer le matériel"],["Designer, designeuse graphique","Communication et médias","bac+3","Imaginer une identité visuelle","Choisir couleurs et typographies"],["Styliste","Artisanat et création","bac+3","Dessiner une collection","Choisir tissus et couleurs"],["Bronzier, bronzière","Artisanat et création","cap","Préparer le moule","Couler le bronze"],["Encadreur, encadreuse","Artisanat et création","cap","Choisir la baguette et le passe-partout","Couper et assembler le cadre"],["Accessoiriste","Artisanat et création","cap","Trouver ou fabriquer les objets d’une scène","Préparer les accessoires avant chaque prise"],["Metteur, metteuse en scène","Artisanat et création","bac+3","Choisir la façon de raconter l’histoire","Diriger les comédiens"],["Créateur, créatrice textile","Artisanat et création","bac+3","Inventer des motifs","Tester les fibres et les couleurs"],["Vitrailliste","Artisanat et création","cap","Dessiner la maquette du vitrail","Couper et peindre le verre"],["Maquilleur, maquilleuse artistique","Artisanat et création","bac+1","Lire le scénario ou le projet","Créer un maquillage ou un personnage"],["Critique d'art","Communication et médias","bac+3","Visiter expositions et ateliers","Analyser une œuvre"],["Tapissier, tapissière d'ameublement","Artisanat et création","cap","Démonter et regarnir un siège","Tendre et clouer le tissu"],["Machiniste-constructeur, machiniste-constructrice ou machiniste plateau","Artisanat et création","cap","Construire les éléments de décor","Monter et démonter sur scène"],["Brodeur, brodeuse","Artisanat et création","cap","Reporter le motif sur le tissu","Broder à la main ou à la machine"],["Agent, agente artistique","Commerce et gestion","bac+3","Repérer des talents","Négocier les contrats"],["Concepteur, conceptrice designer packaging (emballage)","Artisanat et création","bac+3","Étudier le produit et son public","Dessiner l’emballage"],["Réalisateur, réalisatrice 3D","Numérique et technologies","bac+4","Modéliser les objets et les décors","Régler lumières et caméras virtuelles"],["Décorateur, décoratrice d'intérieur","Artisanat et création","bac+2","Écouter les envies du client","Proposer couleurs, meubles et lumières"],["Architecte d'intérieur","Artisanat et création","bac+4","Dessiner les plans d’aménagement","Choisir les matériaux"],["Décorateur-scénographe, décoratrice-scénographe","Artisanat et création","bac+3","Imaginer l’espace du spectacle","Réaliser la maquette du décor"],["Enseignant, enseignante d'art","Services, droit, sport et tourisme","bac+3","Préparer des ateliers de création","Montrer les techniques"],["Tailleur, tailleuse de pierre","Bâtiment, industrie et transport","cap","Lire le plan de la pièce","Tailler la pierre au ciseau ou à la machine"],["Éclairagiste","Artisanat et création","bac+2","Lire le projet du spectacle","Choisir et régler les projecteurs"],["Orfèvre","Artisanat et création","cap","Mettre en forme le métal","Assembler et souder les pièces"],["Disc-jockey (disque-jockey)","Artisanat et création","sans-diplome","Sélectionner les morceaux","Enchaîner les titres en rythme"],["Régisseur, régisseuse lumière","Artisanat et création","bac","Installer les projecteurs","Programmer la console"],["Architecte du patrimoine","Bâtiment, industrie et transport","bac+7","Étudier l’histoire du bâtiment","Faire le diagnostic"],["Responsable de casting (régisseur de distribution), responsable de casting (régisseuse de distribution)","Artisanat et création","bac","Lire le scénario","Organiser les auditions"],["Sculpteur, sculptrice sur bois","Artisanat et création","cap","Choisir le bois","Dégrossir puis sculpter"],["Antiquaire","Commerce et gestion","bac+3","Chercher et acheter des objets anciens","Estimer leur valeur"],["Attaché territorial, attachée territoriale","Services, droit, sport et tourisme","bac+3","Préparer des dossiers","Gérer un budget"],["Animateur, animatrice du patrimoine","Services, droit, sport et tourisme","bac+3","Préparer des visites","Animer des ateliers"],["Costumier, costumière","Artisanat et création","bac+3","Étudier les personnages","Couper et coudre les costumes"],["Webdesigner, webdesigneuse","Numérique et technologies","bac+3","Dessiner les pages d’un site","Choisir images et couleurs"],["Régisseur, régisseuse de spectacles","Artisanat et création","bac+2","Préparer la fiche technique","Coordonner les équipes techniques"],["Staffeur-ornemaniste, staffeuse-ornemaniste","Artisanat et création","cap","Réaliser un moule","Couler le plâtre"],["Mosaïste d'art","Artisanat et création","bac+3","Dessiner le motif","Tailler les tesselles"],["Graveur, graveuse sur métal","Artisanat et création","cap","Reporter le dessin sur le métal","Graver au burin ou à la machine"],["Directeur, directrice artistique","Communication et médias","bac+3","Définir le style d’un projet","Encadrer graphistes et photographes"],["Modéliste","Artisanat et création","bac+2","Traduire le dessin en patron","Réaliser le prototype"],["Verrier, verrière au chalumeau","Artisanat et création","cap","Chauffer le verre à la flamme","Façonner la pièce"],["Designer industriel, designeuse industrielle","Bâtiment, industrie et transport","bac+2","Étudier les usages","Dessiner et modéliser l’objet"],["Responsable de projets culturels","Services, droit, sport et tourisme","bac+3","Monter un projet culturel","Trouver des financements"],["Relieur-doreur, relieuse-doreuse","Artisanat et création","cap","Coudre les cahiers du livre","Fabriquer la couverture"],["Auteur-compositeur-interprète, autrice-compositrice-interprète","Artisanat et création","bac","Écrire des paroles","Composer la musique"],["Chef, cheffe d'orchestre","Artisanat et création","bac+5","Étudier la partition","Diriger les répétitions"],["Horloger, horlogère","Artisanat et création","cap","Démonter un mouvement","Réparer et régler les pièces"],["Chorégraphe","Artisanat et création","bac","Imaginer les mouvements","Faire répéter les danseurs"],["Commissaire-priseur, commissaire-priseuse (ventes volontaires)","Commerce et gestion","bac+5","Estimer des objets","Préparer le catalogue de vente"],["Bijoutier, bijoutière","Artisanat et création","cap","Dessiner le bijou","Façonner le métal"],["Dessinateur, dessinatrice de BD","Artisanat et création","bac+3","Écrire le découpage","Dessiner les planches"],["Modeleur, modeleuse 3D","Numérique et technologies","bac+3","Modéliser formes et volumes","Appliquer textures et matières"],["Animateur, animatrice 2D et 3D","Numérique et technologies","bac+3","Étudier le mouvement","Animer les personnages image par image"],["Artiste de cirque","Artisanat et création","bac","S’entraîner chaque jour","Créer un numéro"],["Illustrateur, illustratrice","Artisanat et création","bac+3","Lire le texte à illustrer","Faire des croquis"],["Ferronnier, ferronnière d'art","Artisanat et création","cap","Chauffer le métal à la forge","Façonner et souder"],["Intégrateur, intégratrice web","Numérique et technologies","bac+2","Transformer la maquette en pages web","Vérifier l’affichage sur tous les écrans"],["Concepteur, conceptrice de niveaux de jeu Web","Numérique et technologies","bac+3","Imaginer le parcours du joueur","Placer obstacles et récompenses"],["Producteur, productrice","Communication et médias","bac+3","Choisir les projets","Trouver le financement"],["Facteur, factrice d'instruments","Artisanat et création","cap","Choisir les matériaux","Fabriquer et assembler"],["Souffleur, souffleuse de verre","Artisanat et création","cap","Cueillir le verre en fusion","Souffler et façonner"],["Concepteur, conceptrice de jeux vidéo","Numérique et technologies","bac+3","Imaginer les règles du jeu","Écrire le document de conception"],["Modiste","Artisanat et création","cap","Dessiner le chapeau","Mettre en forme le feutre ou la paille"],["Cascadeur, cascadeuse","Artisanat et création","","Préparer la cascade","S’entraîner et se protéger"],["Directeur, directrice de création","Communication et médias","bac+3","Fixer la direction créative","Animer les équipes"],["Agent, agente de développement touristique","Services, droit, sport et tourisme","bac+5","Étudier les atouts d’un territoire","Monter des projets touristiques"],["Designer, designeuse d'interaction","Numérique et technologies","bac+3","Observer les usagers","Imaginer les interactions"],["UX designer (concepteur de l'expérience utilisateur), UX designer (conceptrice de l'expérience utilisateur)","Numérique et technologies","bac+3","Interroger les utilisateurs","Dessiner les parcours"],["Truqueur, truqueuse (truquiste)","Artisanat et création","bac+3","Préparer les effets spéciaux","Assembler images et trucages"],["Polisseur, polisseuse en bijouterie, joaillerie ou en orfèvrerie","Artisanat et création","cap","Préparer la surface","Polir à la machine ou à la main"],["Lapidaire","Artisanat et création","cap","Observer la pierre","Tailler les facettes"],["Sertisseur, sertisseuse","Artisanat et création","cap","Préparer l’emplacement","Fixer la pierre dans le métal"],["Musicien intervenant, musicienne intervenante","Services, droit, sport et tourisme","bac+3","Préparer des ateliers musicaux","Faire chanter et jouer les élèves"],["Artiste graffeur professionnel, artiste graffeuse professionnelle","Artisanat et création","bac","Répondre à une commande","Préparer le mur"],["UI designer (concepteur d'interface utilisateur), UI designer (conceptrice d'interface utilisateur)","Numérique et technologies","bac+3","Dessiner les écrans","Choisir boutons et icônes"],["Campaniste","Artisanat et création","cap","Installer les cloches","Entretenir les mécanismes"],["Sculpteur, sculptrice ornemaniste sur pierre","Artisanat et création","cap","Dessiner l’ornement","Sculpter la pierre"],["Décorateur, décoratrice sur verre","Artisanat et création","cap","Dessiner le décor","Peindre ou graver le verre"],["Rentrayeur, rentrayeuse de tapis et tapisserie","Artisanat et création","cap","Analyser l’usure","Reprendre les fils"],["Fleuriste de mode","Artisanat et création","cap","Dessiner la fleur","Couper et teindre les tissus"],["Archetier, archetière","Artisanat et création","cap","Choisir le bois","Façonner la baguette"],["Vannier, vannière","Artisanat et création","cap","Préparer l’osier","Tresser la forme"],["Fondeur, fondeuse de cloches","Artisanat et création","cap","Préparer le moule","Couler le métal"],["Opérateur, opératrice en signalétique","Artisanat et création","cap","Préparer les fichiers","Découper et imprimer"],["Technicien de bureau d'études et des méthodes (mode)","Artisanat et création","bac+2","Mettre au point le patron","Organiser la fabrication"],["Chef, cheffe de projet développement (mode)","Artisanat et création","bac+5","Planifier la collection","Coordonner les équipes"],["Chef, cheffe de produit marketing (mercatique) mode","Commerce et gestion","bac+5","Étudier les tendances","Définir l’offre"],["Designer, designeuse d'objets sportifs","Artisanat et création","bac+3","Étudier les besoins des sportifs","Dessiner l’objet"],["Designer, designeuse d'objet de mode","Artisanat et création","bac+3","Imaginer accessoires et objets","Choisir les matières"],["Directeur, directrice de collection de mode","Artisanat et création","bac+3","Fixer l’esprit de la collection","Encadrer les stylistes"],["Rédacteur, rédactrice de mode","Communication et médias","bac+3","Suivre les défilés","Rédiger articles et légendes"],["Responsable de bureau d'études et des méthodes (textile)","Artisanat et création","bac+2","Encadrer l’équipe technique","Optimiser la fabrication"],["Responsable de marque","Commerce et gestion","bac+3","Définir l’image de la marque","Suivre les ventes"],["Responsable de production (mode)","Artisanat et création","bac+2","Planifier la fabrication","Choisir les ateliers"],["Joaillier, joaillière","Artisanat et création","cap","Dessiner le bijou","Monter la structure en métal précieux"],["Polisseur, polisseuse en horlogerie","Artisanat et création","cap","Préparer les pièces","Polir avec précision"],["Concepteur, conceptrice numérique en bijouterie-joaillerie","Artisanat et création","cap","Modéliser le bijou en 3D","Préparer l’impression du modèle"],["Monteur-assembleur, monteuse-assembleuse en bijouterie","Artisanat et création","cap","Préparer les éléments","Assembler et souder"],["Designer, designeuse en bijouterie, joaillerie","Artisanat et création","bac+3","Rechercher des idées","Dessiner les bijoux"],["Designer, designeuse en horlogerie","Artisanat et création","bac+3","Imaginer la forme de la montre","Choisir matières et couleurs"],["Palefrenier, palefrenière","Agriculture et nature","cap","Nourrir et abreuver les chevaux","Nettoyer les box"],["Économe de flux","Agriculture et nature","bac+2","Mesurer les consommations d’eau et d’énergie","Proposer des économies"],["Ingénieur, ingénieure en génie climatique","Bâtiment, industrie et transport","bac+5","Calculer les besoins en chaleur et en froid","Concevoir les installations"],["Apiculteur, apicultrice","Agriculture et nature","bac","Installer et visiter les ruches","Surveiller la santé des abeilles"],["Garde (chasse, pêche, littoral, rivière, parcs nationaux)","Agriculture et nature","cap","Surveiller un espace naturel","Informer le public"],["Chef, cheffe de cultures légumières","Agriculture et nature","bac","Planifier les semis","Suivre la croissance des légumes"],["Technicien, technicienne de maintenance en génie climatique","Bâtiment, industrie et transport","bac","Diagnostiquer une panne","Entretenir chaudières et climatiseurs"],["Aquaculteur, aquacultrice","Agriculture et nature","cap","Nourrir poissons ou coquillages","Surveiller la qualité de l’eau"],["Développeur rural humanitaire, développeuse rurale humanitaire","Agriculture et nature","bac+3","Étudier les besoins d’un village","Monter des projets agricoles"],["Ingénieur, ingénieure en expérimentation et production végétales","Agriculture et nature","bac+5","Concevoir des essais en champ","Analyser les résultats"],["Chargé, chargée d'affaires en génie climatique","Bâtiment, industrie et transport","bac+2","Étudier la demande du client","Chiffrer le projet"],["Conducteur, conductrice de travaux en entreprise de travaux agricoles","Agriculture et nature","bac+2","Planifier les chantiers agricoles","Organiser les équipes et les machines"],["Cavalier, cavalière d'entraînement (lad-jockey, lad-driver)","Agriculture et nature","cap","Monter les chevaux à l’entraînement","Observer leur forme"],["Ingénieur forestier, ingénieure forestière","Agriculture et nature","bac+5","Inventorier la forêt","Planifier les coupes et plantations"],["Horticulteur, horticultrice","Agriculture et nature","cap","Semer et bouturer","Soigner les plantes en serre"],["Paysagiste","Agriculture et nature","bac+5","Étudier le site","Dessiner le projet"],["Technicien, technicienne d'exploitation du réseau gaz","Bâtiment, industrie et transport","bac+2","Surveiller le réseau","Intervenir sur les installations"],["Ingénieur pétrolier, ingénieure pétrolière","Bâtiment, industrie et transport","bac+5","Étudier les gisements","Concevoir l’extraction"],["Technicien, technicienne paysagiste","Agriculture et nature","bac","Préparer les plans d’aménagement","Organiser les chantiers"],["Maraîcher, maraîchère","Agriculture et nature","bac","Préparer la terre","Planter et entretenir"],["Climatologue","Sciences et ingénierie","bac+8","Analyser des données climatiques","Faire tourner des modèles"],["Ingénieur, ingénieure forage","Bâtiment, industrie et transport","bac+5","Préparer le programme de forage","Superviser les opérations"],["Ingénieur, ingénieure analyste de l'air","Agriculture et nature","bac+5","Mesurer la pollution de l’air","Analyser les échantillons"],["Animateur, animatrice de bassin versant","Agriculture et nature","bac+2","Rencontrer les acteurs de l’eau","Monter des actions de protection"],["Pépiniériste","Agriculture et nature","cap","Semer et greffer","Élever les jeunes arbres"],["Conseiller, conseillère d'élevage","Agriculture et nature","bac","Visiter les élevages","Analyser les résultats"],["Employé, employée d'élevage","Agriculture et nature","cap","Nourrir les animaux","Nettoyer les bâtiments"],["Monteur, monteuse en installations thermiques et climatiques","Bâtiment, industrie et transport","cap","Lire les plans","Poser tuyaux et appareils"],["Conseiller, conseillère agricole","Agriculture et nature","bac+2","Analyser une exploitation","Proposer des améliorations"],["Technicien forestier, technicienne forestière","Agriculture et nature","bac","Repérer et marquer les arbres","Organiser les coupes"],["Technicien, technicienne en traitement des déchets","Agriculture et nature","bac+2","Contrôler les déchets entrants","Piloter les installations de tri"],["Chef, cheffe de projet éolien","Agriculture et nature","bac+5","Trouver un site","Mener les études et les autorisations"],["Ingénieur, ingénieure recherche et développement en énergies renouvelables","Sciences et ingénierie","bac+5","Concevoir des prototypes","Mener des essais"],["Ingénieur, ingénieure gaz","Bâtiment, industrie et transport","bac+5","Concevoir les installations","Optimiser le réseau"],["Technicien, technicienne d'exploitation de l'eau (industrie papiers cartons)","Bâtiment, industrie et transport","bac+2","Surveiller le traitement de l’eau","Faire des analyses"],["Ingénieur, ingénieure hydroécologue","Agriculture et nature","bac+5","Étudier les milieux aquatiques","Évaluer l’impact des aménagements"],["Chef, cheffe de station de traitement des eaux","Agriculture et nature","bac+5","Piloter la station","Contrôler la qualité de l’eau"],["Responsable d'élevage agricole","Agriculture et nature","bac","Organiser le travail de l’élevage","Suivre la santé et la reproduction"],["Chef, cheffe de projet sites et sols pollués","Agriculture et nature","bac+5","Diagnostiquer la pollution","Choisir la méthode de dépollution"],["Technicien, technicienne de maintenance éolienne","Bâtiment, industrie et transport","bac+2","Grimper dans l’éolienne","Contrôler les pièces"],["Conseiller, conseillère en développement rural","Agriculture et nature","bac+2","Accompagner les porteurs de projets","Monter des dossiers de financement"],["Technicien, technicienne frigoriste","Bâtiment, industrie et transport","bac","Installer les équipements de froid","Contrôler les fluides"],["Technicien, technicienne en énergies renouvelables","Bâtiment, industrie et transport","bac","Installer des panneaux ou des pompes à chaleur","Mettre en service"],["Professeur, professeure dans l'enseignement agricole","Services, droit, sport et tourisme","bac+5","Préparer des cours","Encadrer des travaux pratiques"],["Ingénieur, ingénieure environnement","Agriculture et nature","bac+5","Évaluer l’impact d’un projet","Proposer des solutions moins polluantes"],["Conseiller, conseillère énergie","Agriculture et nature","bac+2","Analyser les factures et les logements","Proposer des travaux"],["Géothermicien, géothermicienne","Sciences et ingénierie","bac+5","Étudier le sous-sol","Concevoir l’installation"],["Entraîneur, entraîneuse de chevaux","Agriculture et nature","cap","Programmer l’entraînement","Observer chaque cheval"],["Chargé, chargée de recherche et développement déchets","Agriculture et nature","bac+5","Tester de nouveaux procédés","Analyser les matières"],["Ingénieur, ingénieure combustion et brûleurs","Bâtiment, industrie et transport","bac+5","Concevoir des brûleurs","Mesurer les rejets"],["Ingénieur, ingénieure efficacité énergétique du bâtiment","Bâtiment, industrie et transport","bac+5","Faire le bilan énergétique","Proposer des travaux"],["Agent, agente d'exploitation de l'eau","Agriculture et nature","cap","Surveiller les installations","Faire des prélèvements"],["Ingénieur en chef territorial, ingénieure en chef territoriale","Services, droit, sport et tourisme","bac+5","Piloter les services techniques","Gérer de grands projets"],["Toiletteur, toiletteuse d'animaux","Agriculture et nature","cap","Laver et sécher l’animal","Tondre et couper"],["Agent, agente de propreté et d'hygiène","Services, droit, sport et tourisme","cap","Nettoyer les locaux","Utiliser les bons produits"],["Agent, agente de propreté urbaine","Services, droit, sport et tourisme","cap","Nettoyer les rues","Vider les poubelles publiques"],["Ingénieur, ingénieure frigoriste","Bâtiment, industrie et transport","bac+5","Concevoir des systèmes de froid","Choisir les fluides"],["Hydrogéologue","Sciences et ingénierie","bac+5","Étudier les nappes d’eau souterraines","Diriger des forages"],["Chargé, chargée d'études naturalistes","Agriculture et nature","bac+5","Inventorier faune et flore","Rédiger des rapports"],["Chargé, chargée d'études en valorisation agricole des déchets","Agriculture et nature","bac+5","Analyser les boues et composts","Organiser l’épandage"],["Ingénieur, ingénieure process aval","Bâtiment, industrie et transport","bac+5","Concevoir les unités de traitement","Optimiser la production"],["Halieute","Sciences et ingénierie","bac+5","Étudier les populations de poissons","Analyser les captures"],["Expert, experte bilan carbone","Agriculture et nature","bac+5","Mesurer les émissions de gaz à effet de serre","Identifier les leviers"],["Technicien, technicienne en expérimentation et production végétales","Agriculture et nature","bac+2","Mettre en place les essais","Relever les mesures"],["Matelot, matelote à la pêche","Agriculture et nature","cap","Préparer les filets","Trier le poisson"],["Maréchal-ferrant, maréchale-ferrante","Artisanat et création","cap","Parer le sabot","Forger le fer"],["Teinturier-blanchisseur, teinturière-blanchisseuse","Artisanat et création","cap","Trier le linge","Choisir le traitement"],["Volcanologue","Sciences et ingénierie","bac+5","Observer les volcans sur le terrain","Mesurer gaz et séismes"],["Bûcheron, bûcheronne","Agriculture et nature","cap","Abattre les arbres","Couper en billes"],["Responsable de réseau eau potable","Agriculture et nature","bac+3","Gérer le réseau","Programmer les travaux"],["Ingénieur, ingénieure fluides, énergies, réseaux, environnement","Bâtiment, industrie et transport","bac+5","Concevoir les réseaux d’un bâtiment","Calculer les consommations"],["Rudologue","Agriculture et nature","bac+5","Étudier les déchets produits","Proposer des solutions de réduction"],["Ingénieur, ingénieure radioprotection","Sciences et ingénierie","bac+5","Mesurer les rayonnements","Former les travailleurs"],["Conducteur, conductrice d'engins forestiers de récolte en entreprises de travaux forestiers","Agriculture et nature","cap","Conduire l’abatteuse","Abattre et façonner les arbres"],["Technicien, technicienne de mesure de la pollution","Agriculture et nature","bac+2","Installer les capteurs","Prélever des échantillons"],["Conseiller, conseillère en environnement","Agriculture et nature","bac+5","Faire un diagnostic","Proposer des actions"],["Technicien pétrolier, technicienne pétrolière","Bâtiment, industrie et transport","bac+2","Surveiller les installations","Réaliser des mesures"],["Agent, agente arboricole","Agriculture et nature","cap","Planter et tailler les arbres fruitiers","Protéger les vergers"],["Patron pêcheur, patronne pêcheuse","Agriculture et nature","bac","Diriger le bateau","Choisir les zones de pêche"],["Ingénieur, ingénieure réservoir","Bâtiment, industrie et transport","bac+5","Modéliser le gisement","Estimer les réserves"],["Responsable de réseau d'assainissement","Agriculture et nature","bac+3","Gérer le réseau d’égouts","Programmer l’entretien"],["Glaciologue","Sciences et ingénierie","bac+8","Mesurer les glaciers","Analyser les carottes de glace"],["Inséminateur, inséminatrice","Agriculture et nature","bac","Choisir les reproducteurs","Réaliser l’insémination"],["Gardien, gardienne d'immeubles","Services, droit, sport et tourisme","cap","Accueillir les habitants","Entretenir les parties communes"],["Contrôleur, contrôleuse de performances","Agriculture et nature","bac+2","Peser et mesurer les animaux","Prélever le lait"],["Technicien thermicien, technicienne thermicienne","Bâtiment, industrie et transport","bac+2","Calculer les besoins en chaleur","Dimensionner les installations"],["Chargé, chargée HSE (hygiène sécurité environnement)","Agriculture et nature","bac+5","Repérer les risques","Former le personnel"],["Agent, agente de développement des énergies renouvelables","Agriculture et nature","bac+2","Informer les habitants","Monter des projets locaux"],["Ingénieur, ingénieure en énergie solaire","Agriculture et nature","bac+5","Concevoir des centrales solaires","Calculer la production"],["Technicien, technicienne d'intervention clientèle gaz","Bâtiment, industrie et transport","bac","Mettre en service les compteurs","Contrôler les installations"],["Élagueur, élagueuse","Agriculture et nature","bac","Grimper dans les arbres","Tailler et couper les branches"],["Ouvrier, ouvrière agricole","Agriculture et nature","cap","Préparer les sols","Conduire le tracteur"],["Soigneur, soigneuse d'animaux","Agriculture et nature","cap","Nourrir les animaux","Nettoyer les enclos"],["Responsable de la collecte des déchets ménagers","Agriculture et nature","bac+3","Organiser les tournées","Encadrer les équipes"],["Agent, agente de développement local","Services, droit, sport et tourisme","bac+3","Rencontrer les acteurs locaux","Monter des projets"],["Développeur, développeuse économique","Services, droit, sport et tourisme","bac+5","Accueillir les entreprises","Monter des projets d’implantation"],["Responsable de site de traitement des déchets","Agriculture et nature","bac+3","Piloter le site","Encadrer les équipes"],["Chef, cheffe de projet biodiversité","Agriculture et nature","bac+5","Diagnostiquer un site","Monter des actions de protection"],["Consultant, consultante green IT (écotechniques de l'information et de la communication)","Numérique et technologies","bac+5","Mesurer l’impact du numérique","Proposer des pratiques sobres"],["Éducateur canin, éducatrice canine","Agriculture et nature","cap","Observer le chien","Apprendre les ordres de base"],["Éducateur de chiens guides d'aveugles","Agriculture et nature","bac+2","Éduquer le chien","Le tester en ville"],["Agent, agente valoriste","Agriculture et nature","cap","Trier les objets collectés","Réparer ou démonter"],["Technicien valoriste","Agriculture et nature","bac","Analyser les flux de déchets","Organiser le tri"],["Berger, bergère","Agriculture et nature","cap","Garder le troupeau","Soigner les animaux"],["Technicien éco-concepteur, technicienne éco-conceptrice","Agriculture et nature","bac+2","Analyser le cycle de vie d’un produit","Proposer des matériaux durables"],["Technicien, technicienne forage","Bâtiment, industrie et transport","bac+2","Installer la foreuse","Conduire le forage"],["Ingénieur, ingénieure projet hydrogène","Agriculture et nature","bac+5","Concevoir l’installation","Coordonner les partenaires"],["Agent, agente machiniste","Services, droit, sport et tourisme","cap","Conduire la balayeuse","Nettoyer les voies"],["Laveur, laveuse de vitres","Services, droit, sport et tourisme","cap","Préparer le matériel","Nettoyer les surfaces vitrées"],["Responsable d'approvisionnement en exploitations forestières","Agriculture et nature","bac+2","Acheter les coupes de bois","Organiser l’exploitation"],["Technicien, technicienne en prévention des risques industriels","Bâtiment, industrie et transport","bac+2","Analyser les risques","Contrôler les installations"],["Céréalier, céréalière","Agriculture et nature","cap","Préparer les sols","Semer et traiter"],["Chargé, chargée d'études en risques naturels","Agriculture et nature","bac+5","Cartographier les risques","Analyser les données"],["Chargé, chargée d'études PLU (ou PLUI)","Services, droit, sport et tourisme","bac+5","Analyser le territoire","Rédiger les règles d’urbanisme"],["Chef, cheffe de silo","Agriculture et nature","bac+2","Réceptionner les grains","Contrôler la qualité"],["Ingénieur social, ingénieure sociale","Services, droit, sport et tourisme","bac+7","Analyser les besoins sociaux","Concevoir des projets"],["Inspecteur, inspectrice des installations classées","Services, droit, sport et tourisme","bac+5","Inspecter les usines","Vérifier les règles"],["Responsable de service urbanisme","Services, droit, sport et tourisme","bac+5","Instruire les permis de construire","Préparer les projets d’aménagement"],["Responsable des espaces verts","Agriculture et nature","bac+2","Planifier l’entretien","Encadrer les jardiniers"],["Responsable RSE (responsabilité sociétale des entreprises)","Commerce et gestion","bac+5","Faire un état des lieux","Fixer des objectifs"],["Technicien d'exploitation de l'eau","Agriculture et nature","bac+2","Surveiller les installations","Analyser l’eau"],["Technicien, technicienne de rivière","Agriculture et nature","bac+2","Surveiller les berges","Organiser les travaux d’entretien"],["Éducateur, éducatrice de chiens d'assistance","Agriculture et nature","bac","Apprendre au chien des gestes d’aide","Tester en situation"],["Commerçant, commerçante en alimentation","Commerce et gestion","cap","Choisir les produits","Conseiller les clients"],["Opérateur, opératrice de fabrication de produits alimentaires","Bâtiment, industrie et transport","cap","Préparer les ingrédients","Surveiller la machine"],["Employé, employée de chai","Agriculture et nature","cap","Surveiller la fermentation","Entretenir les cuves et barriques"],["Mouleur-noyauteur, mouleuse-noyauteuse","Bâtiment, industrie et transport","cap","Préparer le moule en sable","Placer les noyaux"],["Technicien, technicienne des industries du verre","Bâtiment, industrie et transport","bac","Régler les fours","Surveiller la fabrication"],["Ouvrier forestier, ouvrière forestière","Agriculture et nature","cap","Planter et entretenir","Débroussailler"],["Chef, cheffe d'équipe (fabrication)","Bâtiment, industrie et transport","bac+2","Organiser le travail de l’équipe","Contrôler la production"],["Ingénieur électricien, ingénieure électricienne","Bâtiment, industrie et transport","bac+5","Concevoir des installations électriques","Calculer les puissances"],["Ingénieur aromaticien, ingénieure aromaticienne","Bâtiment, industrie et transport","bac+5","Créer des arômes","Analyser les composés"],["Chocolatier-confiseur, chocolatière-confiseuse","Artisanat et création","cap","Tempérer le chocolat","Façonner bonbons et confiseries"],["Sellier, sellière","Artisanat et création","cap","Couper le cuir","Coudre à la main ou à la machine"],["Ingénieur technico-commercial en électronique, ingénieure technico-commerciale en électronique","Commerce et gestion","bac+5","Comprendre le besoin du client","Proposer une solution technique"],["Responsable qualité en agroalimentaire","Bâtiment, industrie et transport","bac+2","Définir les contrôles","Analyser les non-conformités"],["Charcutier-traiteur, charcutière-traiteuse","Artisanat et création","cap","Préparer les viandes","Cuisiner pâtés et plats"],["Oenologue","Agriculture et nature","bac+5","Analyser le raisin et le vin","Conseiller la vinification"],["Technicien, technicienne en optique de précision","Bâtiment, industrie et transport","bac+2","Usiner les pièces optiques","Polir les lentilles"],["Viticulteur, viticultrice","Agriculture et nature","cap","Tailler la vigne","Suivre la maturité du raisin"],["Technicien, technicienne qualité","Bâtiment, industrie et transport","bac+2","Contrôler les produits","Mesurer et noter les écarts"],["Monteur-câbleur, monteuse-câbleuse","Bâtiment, industrie et transport","bac","Lire le schéma","Préparer et poser les câbles"],["Technicien intégrateur électronique, technicienne intégratrice électronique","Bâtiment, industrie et transport","bac+2","Assembler les cartes","Intégrer les logiciels"],["Responsable assurance qualité","Bâtiment, industrie et transport","bac+5","Écrire les procédures","Organiser les audits"],["Technicien, technicienne radioprotection","Bâtiment, industrie et transport","bac","Mesurer les rayonnements","Contrôler les zones"],["Ingénieur, ingénieure calcul","Bâtiment, industrie et transport","bac+5","Modéliser les pièces","Simuler les efforts"],["Responsable de production alimentaire","Bâtiment, industrie et transport","bac+5","Planifier la production","Encadrer les équipes"],["Consultant, consultante en management de l'innovation","Commerce et gestion","bac+5","Repérer les idées nouvelles","Organiser les projets"],["Ingénieur, ingénieure recherche et développement en sport","Bâtiment, industrie et transport","bac+5","Étudier les besoins des sportifs","Concevoir des équipements"],["Ingénieur, ingénieure production en mécanique","Bâtiment, industrie et transport","bac+5","Organiser la production","Améliorer les procédés"],["Boucher, bouchère","Artisanat et création","cap","Découper la viande","Préparer les commandes"],["Chef, cheffe de chantier en installations électriques","Bâtiment, industrie et transport","bac","Organiser le chantier","Encadrer les électriciens"],["Tailleur-couturier, tailleuse-couturière","Artisanat et création","cap","Prendre les mesures","Couper le tissu"],["Installateur, installatrice en télécoms","Numérique et technologies","bac","Poser les câbles et équipements","Raccorder les lignes"],["Dessinateur, dessinatrice en construction mécanique","Bâtiment, industrie et transport","bac+2","Dessiner les pièces sur ordinateur","Coter les plans"],["Ingénieur, ingénieure nucléaire","Bâtiment, industrie et transport","bac+5","Concevoir les installations","Analyser la sûreté"],["Ingénieur, ingénieure métallurgiste","Bâtiment, industrie et transport","bac+5","Choisir les alliages","Contrôler les traitements"],["Ingénieur, ingénieure matériaux","Bâtiment, industrie et transport","bac+5","Choisir le bon matériau","Tester sa résistance"],["Électromécanicien, électromécanicienne en remontées mécaniques","Bâtiment, industrie et transport","bac","Surveiller les installations","Réaliser la maintenance"],["Glacier-sorbetier, glacière-sorbetière","Artisanat et création","cap","Préparer les mélanges","Turbiner les glaces"],["Microtechnicien, microtechnicienne","Bâtiment, industrie et transport","bac","Assembler des pièces minuscules","Régler les mécanismes"],["Technicien électrotechnicien, technicienne électrotechnicienne","Bâtiment, industrie et transport","bac+2","Installer les équipements électriques","Programmer les automatismes"],["Cordonnier, cordonnière","Artisanat et création","cap","Réparer semelles et talons","Recoudre le cuir"],["Conducteur-opérateur, conductrice-opératrice de scierie","Bâtiment, industrie et transport","cap","Régler la scie","Découper les grumes"],["Responsable de scierie","Bâtiment, industrie et transport","bac","Acheter le bois","Organiser la production"],["Électromécanicien, électromécanicienne","Bâtiment, industrie et transport","bac","Diagnostiquer une panne","Réparer moteurs et circuits"],["Bottier, bottière","Artisanat et création","cap","Prendre l’empreinte du pied","Couper et monter le cuir"],["Nivoculteur, nivocultrice","Agriculture et nature","bac","Produire la neige","Surveiller la météo"],["Technicien, technicienne télécoms et réseaux","Numérique et technologies","bac+2","Installer les équipements","Configurer les réseaux"],["Ingénieur électronicien des systèmes de la sécurité aérienne (IESSA), ingénieure électronicienne des systèmes de la sécurité aérienne (IESSA)","Bâtiment, industrie et transport","bac+5","Installer radars et radios","Assurer leur maintenance"],["Ingénieur, ingénieure textile","Bâtiment, industrie et transport","bac+5","Développer de nouveaux tissus","Améliorer les procédés"],["Ingénieur, ingénieure méthodes mécaniques","Bâtiment, industrie et transport","bac+5","Définir les étapes de fabrication","Choisir les machines"],["Fromager, fromagère","Artisanat et création","cap","Affiner les fromages","Conseiller les clients"],["Technico-commercial, technico-commerciale en agroalimentaire","Commerce et gestion","bac+2","Présenter les produits","Négocier avec les clients"],["Conducteur, conductrice de ligne de production alimentaire","Bâtiment, industrie et transport","bac","Démarrer et régler la ligne","Surveiller la production"],["Monteur, monteuse en réseaux d'énergie (électricité)","Bâtiment, industrie et transport","bac","Poser les lignes et câbles","Raccorder les postes"],["Cogniticien, cogniticienne","Numérique et technologies","bac+5","Recueillir le savoir des experts","Le modéliser"],["Consultant, consultante en solutions intégrées","Numérique et technologies","bac+5","Analyser les besoins de l’entreprise","Paramétrer le logiciel"],["Poissonnier, poissonnière","Artisanat et création","cap","Choisir le poisson","Le préparer et le découper"],["Ingénieur, ingénieure traitement de l'image","Numérique et technologies","bac+5","Développer des algorithmes","Analyser les images"],["Vendeur, vendeuse conseil caviste","Commerce et gestion","bac","Sélectionner les vins","Conseiller les clients"],["Retoucheur, retoucheuse","Artisanat et création","cap","Prendre les mesures","Ajuster le vêtement"],["Fondeur, fondeuse","Bâtiment, industrie et transport","cap","Préparer le métal","Couler dans le moule"],["Technicien, technicienne de contrôle","Bâtiment, industrie et transport","bac+2","Mesurer les pièces","Comparer aux normes"],["Affûteur, affûteuse","Artisanat et création","cap","Contrôler l’usure","Affûter les lames"],["Technicien, technicienne plasturgiste","Bâtiment, industrie et transport","bac","Régler les presses","Mettre au point la fabrication"],["Régleur, régleuse plasturgie","Bâtiment, industrie et transport","bac","Installer le moule","Régler la machine"],["Ingénieur, ingénieure en fonderie","Bâtiment, industrie et transport","bac+5","Concevoir les moules","Choisir les alliages"],["Coupeur, coupeuse","Artisanat et création","bac","Placer les patrons","Couper le tissu ou le cuir"],["Chargé, chargée de recherche en acoustique musicale","Sciences et ingénierie","bac+8","Étudier le son des instruments","Faire des mesures"],["Prototypiste en matériaux souples","Artisanat et création","bac","Lire le dessin","Réaliser le premier modèle"],["Ingénieur, ingénieure en caractérisation des matériaux","Sciences et ingénierie","bac+5","Préparer les échantillons","Mesurer leurs propriétés"],["Technicien, technicienne céramiste","Bâtiment, industrie et transport","bac+2","Préparer les pâtes","Régler la cuisson"],["Auditeur, auditrice qualité","Bâtiment, industrie et transport","bac+5","Préparer l’audit","Vérifier les pratiques"],["Ingénieur, ingénieure plasturgiste","Bâtiment, industrie et transport","bac+5","Concevoir les pièces plastiques","Choisir les matières"],["Ascensoriste","Bâtiment, industrie et transport","bac","Installer les ascenseurs","Réaliser la maintenance"],["Domoticien, domoticienne","Bâtiment, industrie et transport","bac+2","Installer les équipements connectés","Programmer les automatismes"],["Tonnelier, tonnelière","Artisanat et création","cap","Choisir le bois","Cintrer les douelles"],["Ingénieur, ingénieure en photonique","Sciences et ingénierie","bac+5","Concevoir des systèmes lumineux","Faire des expériences"],["Consultant, consultante en validation","Bâtiment, industrie et transport","bac+5","Écrire les protocoles","Tester les équipements"],["Opérateur, opératrice en traitement des matériaux","Bâtiment, industrie et transport","bac","Préparer les pièces","Conduire le traitement"],["Responsable du soutien logistique intégré","Bâtiment, industrie et transport","bac+5","Prévoir la maintenance","Organiser les pièces de rechange"],["Responsable de maintenance des installations ferroviaires","Bâtiment, industrie et transport","bac+2","Planifier l’entretien","Encadrer les équipes"],["Technicien, technicienne en lignes haute tension","Bâtiment, industrie et transport","bac+2","Inspecter les lignes","Réparer en hauteur"],["Ingénieur électronicien, ingénieure électronicienne","Bâtiment, industrie et transport","bac+5","Concevoir des circuits","Simuler et tester"],["Dépanneur, dépanneuse en électroménager","Bâtiment, industrie et transport","bac","Diagnostiquer la panne","Remplacer les pièces"],["Ingénieur, ingénieure recherche et développement en agroalimentaire","Bâtiment, industrie et transport","bac+5","Imaginer de nouveaux produits","Tester les recettes"],["Ingénieur, ingénieure télécoms et réseaux","Numérique et technologies","bac+5","Concevoir les réseaux","Choisir les équipements"],["Charpentier, charpentière de marine","Artisanat et création","cap","Lire les plans du bateau","Façonner le bois"],["Chef, cheffe d'exploitation des remontées mécaniques","Bâtiment, industrie et transport","bac+5","Organiser l’exploitation","Encadrer le personnel"],["Ingénieur concepteur en mécanique, ingénieure conceptrice en mécanique","Bâtiment, industrie et transport","bac+5","Concevoir le mécanisme","Modéliser en 3D"],["Ouvrier, ouvrière plasturgiste","Bâtiment, industrie et transport","cap","Surveiller la machine","Retirer et contrôler les pièces"],["Couturier industriel, couturière industrielle","Bâtiment, industrie et transport","cap","Assembler les pièces","Régler la machine à coudre"],["Électromécanicien de chantier TP (travaux publics)","Bâtiment, industrie et transport","bac","Entretenir les engins","Réparer sur le chantier"],["Électrobobinier","Bâtiment, industrie et transport","bac","Démonter le moteur","Refaire le bobinage"],["Adjoint, adjointe technique des établissements d'enseignement","Services, droit, sport et tourisme","cap","Entretenir les locaux","Préparer les salles"],["Stratifieur, stratifieuse mouliste","Bâtiment, industrie et transport","cap","Préparer le moule","Poser les couches de fibres"],["Modeleur céramiste industriel, modeleuse céramiste industrielle","Bâtiment, industrie et transport","cap","Créer le modèle","Fabriquer les moules"],["Architecte IOT","Numérique et technologies","bac+5","Concevoir l’architecture des objets connectés","Choisir capteurs et réseaux"],["Robinétier, robinétière nucléaire","Bâtiment, industrie et transport","bac+2","Contrôler les vannes","Réaliser la maintenance"],["Fourreur, fourreuse","Artisanat et création","cap","Choisir les peaux","Couper et assembler"],["Technicien, technicienne laboratoire route","Bâtiment, industrie et transport","bac+2","Prélever des échantillons","Tester les matériaux"],["Monteur, monteuse en réseaux de communication (fibre)","Numérique et technologies","cap","Tirer la fibre","Raccorder les boîtiers"],["Technicien, technicienne textile","Bâtiment, industrie et transport","bac+2","Régler les machines textiles","Contrôler la qualité"],["Pâtissier, pâtissière de restaurant","Artisanat et création","cap","Préparer les desserts","Dresser les assiettes"],["Technicien, technicienne de maintenance en infrastructure aéroportuaire","Bâtiment, industrie et transport","bac","Entretenir les équipements de l’aéroport","Dépanner rapidement"],["Technicien, technicienne de production en biologie","Bâtiment, industrie et transport","bac+2","Préparer les cultures","Surveiller la production"],["Patronnier-gradeur, patronnière-gradeuse","Artisanat et création","cap","Réaliser les patrons","Décliner les tailles"],["Piqueur, piqueuse en maroquinerie","Artisanat et création","cap","Assembler les pièces","Piquer à la machine"],["Technicien, technicienne produit (mode)","Bâtiment, industrie et transport","bac+2","Suivre le développement du vêtement","Rédiger les fiches techniques"],["Ingénieur, ingénieure recherche et développement textile","Bâtiment, industrie et transport","bac+5","Concevoir des textiles innovants","Tester les fibres"],["Analyste laboratoire textile","Bâtiment, industrie et transport","bac+2","Préparer les échantillons","Réaliser les tests"],["Conducteur, conductrice d'équipement d'ennoblissement textile","Bâtiment, industrie et transport","bac","Préparer les bains","Régler la machine"],["Tuyauteur industriel, tuyauteuse industrielle","Bâtiment, industrie et transport","cap","Lire les plans","Découper et souder les tuyaux"],["Agent, agente de contrôle non destructif","Bâtiment, industrie et transport","bac+1","Préparer la pièce","Utiliser ultrasons ou rayons X"],["Peintre en bâtiment","Bâtiment, industrie et transport","cap","Préparer les murs","Appliquer peintures et enduits"],["Mécanicien et technicien moto, mécanicienne et technicienne moto","Bâtiment, industrie et transport","cap","Diagnostiquer la panne","Réparer moteur et freins"],["Mécanicien, mécanicienne d'entretien d'avion","Bâtiment, industrie et transport","cap","Inspecter l’avion","Remplacer les pièces"],["Conducteur, conductrice de travaux","Bâtiment, industrie et transport","bac+5","Planifier le chantier","Coordonner les entreprises"],["Conducteur, conductrice d'engins de travaux publics","Bâtiment, industrie et transport","cap","Conduire pelles et bulldozers","Terrasser selon le plan"],["Conducteur, conductrice de machines à papier","Bâtiment, industrie et transport","bac","Régler la machine","Surveiller la production"],["Constructeur, constructrice de réseaux de canalisations","Bâtiment, industrie et transport","cap","Creuser les tranchées","Poser les canalisations"],["Étanchéiste","Bâtiment, industrie et transport","cap","Préparer le support","Poser les membranes"],["Informaticien industriel, informaticienne industrielle","Bâtiment, industrie et transport","bac+2","Programmer les automates","Superviser les lignes"],["Carrossier, carrossière","Bâtiment, industrie et transport","cap","Débosseler","Remplacer les éléments"],["Façadier, façadière","Bâtiment, industrie et transport","cap","Préparer la façade","Poser enduits et isolants"],["Technicien, technicienne prototypiste en agroéquipement","Bâtiment, industrie et transport","bac","Fabriquer le prototype","Tester la machine"],["Formateur, formatrice technique en agroéquipement","Bâtiment, industrie et transport","bac+2","Préparer les formations","Montrer les réglages des machines"],["Ingénieur, ingénieure études et développement en logiciels de simulation","Numérique et technologies","bac+5","Modéliser un phénomène","Programmer la simulation"],["Serrurier-métallier, serrurière-métallière","Bâtiment, industrie et transport","cap","Mesurer et découper le métal","Souder et assembler"],["Opérateur, opératrice sur machine à commande numérique","Bâtiment, industrie et transport","bac","Charger le programme","Régler la machine"],["Architecte","Bâtiment, industrie et transport","bac+5","Rencontrer le client","Dessiner le projet"],["Constructeur, constructrice en ouvrages d'art","Bâtiment, industrie et transport","cap","Coffrer et ferrailler","Couler le béton"],["Vendeur, vendeuse conseil en matériel agricole","Commerce et gestion","bac+2","Comprendre les besoins de l’agriculteur","Présenter les machines"],["Ingénieur, ingénieure production en aéronautique","Bâtiment, industrie et transport","bac+5","Organiser la fabrication","Améliorer les procédés"],["Ingénieur, ingénieure intégration satellite","Bâtiment, industrie et transport","bac+5","Assembler les équipements","Préparer les tests"],["Couvreur, couvreuse","Bâtiment, industrie et transport","cap","Poser la charpente de toit","Couvrir de tuiles ou d’ardoises"],["Conducteur, conductrice de machines à imprimer","Bâtiment, industrie et transport","bac","Préparer la machine","Régler couleurs et papier"],["Économiste de la construction","Bâtiment, industrie et transport","bac+5","Estimer le coût du projet","Rédiger les descriptifs"],["Conducteur, conductrice de machines agricoles","Agriculture et nature","cap","Préparer la machine","Réaliser les travaux des champs"],["Charpentier, charpentière métallique","Bâtiment, industrie et transport","cap","Lire les plans","Assembler les poutres"],["Contrôleur, contrôleuse technique automobile","Bâtiment, industrie et transport","bac","Contrôler les points de sécurité","Mesurer les émissions"],["Façonnier, façonnière des industries graphiques","Bâtiment, industrie et transport","cap","Plier et couper","Assembler et relier"],["Miroitier, miroitière","Artisanat et création","cap","Mesurer et couper le verre","Façonner les bords"],["Mécanicien, mécanicienne de maintenance des matériels agricoles ou d'espaces verts","Bâtiment, industrie et transport","cap","Diagnostiquer la panne","Réparer les machines"],["Ingénieur, ingénieure en automatisme","Bâtiment, industrie et transport","bac+5","Concevoir les automatismes","Programmer les systèmes"],["Chargé, chargée d'affaires en génie mécanique","Bâtiment, industrie et transport","bac+3","Comprendre le besoin du client","Chiffrer la solution"],["Ingénieur, ingénieure essais","Bâtiment, industrie et transport","bac+5","Concevoir les essais","Mesurer et analyser"],["Aérodynamicien, aérodynamicienne","Sciences et ingénierie","bac+5","Modéliser l’écoulement de l’air","Faire des essais en soufflerie"],["Électronicien, électronicienne automobile","Bâtiment, industrie et transport","cap","Diagnostiquer l’électronique du véhicule","Réparer les systèmes"],["Agenceur, agenceuse de cuisines et salles de bains","Bâtiment, industrie et transport","cap","Mesurer la pièce","Dessiner l’aménagement"],["Mécanicien, mécanicienne en engins de travaux publics","Bâtiment, industrie et transport","bac+2","Diagnostiquer","Réparer l’hydraulique et les moteurs"],["Carreleur-mosaïste, carreleuse-mosaïste","Bâtiment, industrie et transport","cap","Préparer le support","Poser carrelage et mosaïque"],["Cordiste","Bâtiment, industrie et transport","cap","S’équiper et s’encorder","Travailler suspendu"],["Chef, cheffe de chantier","Bâtiment, industrie et transport","bac+2","Organiser le travail des équipes","Contrôler la qualité"],["Dessinateur-projeteur, dessinatrice-projeteuse","Bâtiment, industrie et transport","bac+2","Dessiner les plans","Modéliser en 3D"],["Ingénieur, ingénieure en métrologie","Bâtiment, industrie et transport","bac+5","Définir les méthodes de mesure","Étalonner les instruments"],["Technicien, technicienne en métrologie","Bâtiment, industrie et transport","bac+2","Étalonner les instruments","Mesurer les pièces"],["Ingénieur, ingénieure de maintenance industrielle","Bâtiment, industrie et transport","bac+5","Planifier la maintenance","Analyser les pannes"],["Ingénieur, ingénieure qualité moteur","Bâtiment, industrie et transport","bac+5","Analyser les défauts","Mettre en place des contrôles"],["Chargé, chargée d'études de prix","Bâtiment, industrie et transport","bac+2","Lire le dossier","Calculer les quantités"],["Serrurier dépanneur, serrurière dépanneuse","Bâtiment, industrie et transport","cap","Ouvrir une porte bloquée","Changer une serrure"],["Technicien, technicienne en mécanique","Bâtiment, industrie et transport","bac+2","Concevoir et modifier des pièces","Réaliser des essais"],["Plâtrier, plâtrière","Bâtiment, industrie et transport","cap","Monter les cloisons","Enduire les murs"],["Technicien, technicienne de forge","Bâtiment, industrie et transport","bac+2","Chauffer le métal","Le forger à la presse"],["Technicien, technicienne de fabrication de mobilier et de menuiserie","Bâtiment, industrie et transport","bac","Préparer la fabrication","Régler les machines"],["Technicien, technicienne d'essais","Bâtiment, industrie et transport","bac+2","Préparer le banc d’essai","Mesurer les résultats"],["Ajusteur-monteur, ajusteuse-monteuse","Bâtiment, industrie et transport","bac","Ajuster les pièces","Assembler les ensembles"],["Chaudronnier, chaudronnière","Bâtiment, industrie et transport","cap","Tracer et découper la tôle","Former et souder"],["Décolleteur, décolleteuse","Bâtiment, industrie et transport","cap","Régler le tour","Lancer la production"],["Mécanicien, mécanicienne marine navigant","Bâtiment, industrie et transport","cap","Surveiller les moteurs du navire","Réaliser l’entretien"],["Assistant, assistante en architecture","Bâtiment, industrie et transport","bac","Dessiner les plans","Préparer les dossiers"],["Solier-moquettiste, solière-moquettiste","Bâtiment, industrie et transport","cap","Préparer le sol","Poser moquettes et revêtements"],["Officier, officière de l'armée de l'air","Services, droit, sport et tourisme","bac+2","Commander une unité","Préparer les missions"],["Mécanicien, mécanicienne bateaux","Bâtiment, industrie et transport","cap","Diagnostiquer le moteur","Réparer et entretenir"],["Mécanicien-outilleur, mécanicienne-outilleuse","Bâtiment, industrie et transport","cap","Lire le plan de l’outil","Usiner les pièces"],["Militaire technicien de l'air (MTA), militaire technicienne de l'air (MTA)","Services, droit, sport et tourisme","sans-diplome","Entretenir les équipements","Préparer les avions"],["Grutier, grutière","Bâtiment, industrie et transport","cap","Vérifier la grue","Lever et déplacer les charges"],["Ingénieur, ingénieure en acoustique","Bâtiment, industrie et transport","bac+5","Mesurer le bruit","Concevoir des solutions"],["Technicien démonstrateur en matériel agricole, technicienne démonstratrice en matériel agricole","Commerce et gestion","bac","Préparer les démonstrations","Présenter les machines"],["Conducteur, conductrice de machine onduleuse","Bâtiment, industrie et transport","bac","Régler la machine","Surveiller la fabrication du carton"],["Énergéticien, énergéticienne","Bâtiment, industrie et transport","bac","Analyser les consommations","Proposer des économies"],["Technicien, technicienne en automatisme","Bâtiment, industrie et transport","bac+2","Installer les automates","Programmer les séquences"],["Ingénieur, ingénieure en aéronautique","Bâtiment, industrie et transport","bac+5","Concevoir des avions ou des pièces","Calculer les performances"],["Ingénieur, ingénieure en construction navale","Bâtiment, industrie et transport","bac+5","Concevoir le navire","Calculer la structure"],["Pilote de ligne automatisée","Bâtiment, industrie et transport","bac","Démarrer la ligne","Surveiller les automates"],["Roboticien, roboticienne","Bâtiment, industrie et transport","bac+5","Concevoir le robot","Programmer ses mouvements"],["Architecte naval, architecte navale","Bâtiment, industrie et transport","bac+5","Dessiner le bateau","Calculer flottaison et stabilité"],["Expert, experte automobile","Bâtiment, industrie et transport","bac+2","Examiner le véhicule","Évaluer les dégâts"],["BIM manager (responsable modélisation des données du bâtiment), BIM manageuse (responsable modélisation des données du bâtiment)","Bâtiment, industrie et transport","bac+5","Organiser la maquette numérique","Coordonner les intervenants"],["Constructeur, constructrice de routes et d'aménagements urbains","Bâtiment, industrie et transport","cap","Préparer le terrain","Poser les couches de la route"],["Hydraulicien, hydraulicienne","Bâtiment, industrie et transport","bac+5","Étudier les écoulements d’eau","Dimensionner les ouvrages"],["Diagnostiqueur, diagnostiqueuse immobilier","Bâtiment, industrie et transport","bac+2","Inspecter le logement","Mesurer la performance énergétique"],["Ingénieur, ingénieure maintenance aéronautique","Bâtiment, industrie et transport","bac+5","Planifier l’entretien des avions","Analyser les incidents"],["Programmiste","Bâtiment, industrie et transport","bac+5","Analyser les besoins","Définir le programme du bâtiment"],["Ingénieur, ingénieure d'affaires en génie électrique","Commerce et gestion","bac+5","Comprendre le besoin","Proposer une solution"],["Ingénieur, ingénieure recherche et développement en agroéquipement","Bâtiment, industrie et transport","bac+5","Imaginer de nouvelles machines","Concevoir et simuler"],["Ingénieur, ingénieure en construction automobile","Bâtiment, industrie et transport","bac+5","Concevoir les pièces","Simuler et tester"],["Ingénieur, ingénieure structures","Bâtiment, industrie et transport","bac+5","Calculer les efforts","Dimensionner la structure"],["Mécatronicien, mécatronicienne","Bâtiment, industrie et transport","bac+3","Assembler mécanique et électronique","Programmer le système"],["Technicien, technicienne de maintenance des matériels agricoles ou d'espaces verts","Bâtiment, industrie et transport","bac","Diagnostiquer avec l’ordinateur","Réparer et régler"],["Chercheur, chercheuse en robotique médicale","Sciences et ingénierie","bac+5","Concevoir des robots d’assistance","Faire des expériences"],["Poseur de voies ferrées","Bâtiment, industrie et transport","cap","Poser rails et traverses","Régler la voie"],["Préposé au tir","Bâtiment, industrie et transport","cap","Préparer le plan de tir","Placer les charges en sécurité"],["Monteur-échafaudeur, monteuse-échafaudeuse","Bâtiment, industrie et transport","cap","Monter l’échafaudage","Vérifier sa stabilité"],["Armurier, armurière","Artisanat et création","cap","Entretenir et réparer les mécanismes","Contrôler la sécurité"],["Technicien, technicienne BIM modeleur (modélisation des données du bâtiment)","Bâtiment, industrie et transport","bac+2","Modéliser le bâtiment","Mettre à jour la maquette"],["Démolisseur, démolisseuse","Bâtiment, industrie et transport","cap","Préparer le chantier","Démonter et démolir"],["Conducteur, conductrice d'engins de damage","Bâtiment, industrie et transport","cap","Préparer les pistes","Conduire la dameuse"],["Chef, cheffe d'équipe TP (travaux publics)","Bâtiment, industrie et transport","bac","Organiser les tâches","Encadrer l’équipe"],["Manager, manageuse de proximité","Bâtiment, industrie et transport","bac+3","Animer l’équipe","Suivre les résultats"],["Manager, manageuse d'unité opérationnelle","Bâtiment, industrie et transport","bac+5","Piloter l’activité","Gérer le budget"],["Mécanicien-réparateur, mécanicienne-réparatrice de véhicules industriels","Bâtiment, industrie et transport","cap","Diagnostiquer camions et bus","Réparer les systèmes"],["Architecte-ingénieur, architecte-ingénieure","Bâtiment, industrie et transport","bac+5","Concevoir le bâtiment","Calculer sa structure"],["Responsable de parc automobile","Bâtiment, industrie et transport","bac+2","Gérer les véhicules","Organiser l’entretien"],["Conseiller, conseillère technique en accessibilité","Bâtiment, industrie et transport","bac+2","Diagnostiquer les lieux","Proposer des aménagements"],["Technicien, technicienne d’étude de prix en cabinet d’économiste de la construction","Bâtiment, industrie et transport","bac","Calculer les quantités","Chiffrer les ouvrages"],["Contrôleur aérien, contrôleuse aérienne","Bâtiment, industrie et transport","bac+5","Suivre les avions sur le radar","Donner les autorisations par radio"],["Matelot, matelote de la marine marchande","Bâtiment, industrie et transport","cap","Manœuvrer à bord","Entretenir le navire"],["Inspecteur, inspectrice des douanes","Bâtiment, industrie et transport","bac+3","Contrôler les marchandises","Mener des enquêtes"],["Médiateur social, médiatrice sociale","Services, droit, sport et tourisme","cap","Aller à la rencontre des habitants","Apaiser les conflits"],["Technicien, technicienne logistique","Bâtiment, industrie et transport","bac+2","Organiser les flux de marchandises","Optimiser les stocks"],["Conducteur, conductrice de train","Bâtiment, industrie et transport","cap","Préparer le train","Conduire en respectant la signalisation"],["Agent, agente de constatation des douanes","Services, droit, sport et tourisme","sans-diplome","Contrôler les bagages et les véhicules","Vérifier les documents"],["Magasinier, magasinière cariste","Bâtiment, industrie et transport","cap","Réceptionner les marchandises","Conduire le chariot élévateur"],["Agent, agente de sûreté ferroviaire","Services, droit, sport et tourisme","cap","Patrouiller dans les trains et les gares","Prévenir les incidents"],["Commercial, commerciale à bord des trains","Services, droit, sport et tourisme","bac","Accueillir les voyageurs","Contrôler les billets"],["Officier, officière de police","Services, droit, sport et tourisme","bac+3","Diriger une équipe d’enquêteurs","Mener des investigations"],["Chauffeur-livreur, chauffeuse-livreuse","Bâtiment, industrie et transport","cap","Charger le véhicule","Organiser sa tournée"],["Inspecteur, inspectrice du permis de conduire et de la sécurité routière","Services, droit, sport et tourisme","bac","Faire passer l’examen","Évaluer la conduite"],["Gendarme","Services, droit, sport et tourisme","bac","Patrouiller","Accueillir et aider la population"],["Agent, agente de sécurité","Services, droit, sport et tourisme","cap","Surveiller un site","Contrôler les accès"],["Pilote d'hélicoptère","Bâtiment, industrie et transport","bac","Préparer le vol","Piloter l’hélicoptère"],["Technicien, technicienne packaging","Bâtiment, industrie et transport","bac+2","Concevoir l’emballage","Tester sa résistance"],["Agent, agente de transit","Commerce et gestion","bac","Organiser le transport international","Préparer les documents douaniers"],["Consignataire de navire","Commerce et gestion","bac+2","Préparer l’escale","Coordonner les services du port"],["Officier marinier, officière marinière","Services, droit, sport et tourisme","bac","Encadrer une équipe de marins","Assurer une spécialité technique"],["Conducteur, conductrice de métro","Bâtiment, industrie et transport","cap","Conduire la rame","Surveiller les quais"],["Convoyeur, convoyeuse de fonds","Services, droit, sport et tourisme","cap","Préparer la tournée","Transporter l’argent en sécurité"],["Motard, motarde de la police ou de la gendarmerie","Services, droit, sport et tourisme","bac","Patrouiller à moto","Contrôler la circulation"],["Logisticien, logisticienne de l'humanitaire","Bâtiment, industrie et transport","bac+2","Acheminer l’aide","Gérer les stocks"],["Déclarant, déclarante en douane","Commerce et gestion","bac+2","Préparer les déclarations","Calculer les droits"],["Déménageur, déménageuse","Bâtiment, industrie et transport","cap","Emballer les objets","Porter et charger"],["Officier, officière de la Marine nationale","Services, droit, sport et tourisme","bac+2","Commander une équipe ou un navire","Préparer les missions"],["Officier, officière de l'armée de terre","Services, droit, sport et tourisme","bac+2","Commander une unité","Préparer les missions"],["Batelier, batelière","Bâtiment, industrie et transport","cap","Piloter la péniche","Charger la cargaison"],["Gardien, gardienne de police municipale","Services, droit, sport et tourisme","sans-diplome","Patrouiller dans la commune","Faire respecter les règles"],["Sous-officier, sous-officière de l'armée de terre","Services, droit, sport et tourisme","bac","Encadrer un groupe","Assurer une spécialité"],["Ingénieur, ingénieure d'études en sûreté nucléaire","Bâtiment, industrie et transport","bac+5","Analyser les risques","Contrôler les installations"],["Officier, officière de la marine marchande","Bâtiment, industrie et transport","bac+5","Conduire le navire","Gérer la cargaison"],["Chauffeur, chauffeuse de taxi","Bâtiment, industrie et transport","cap","Prendre en charge les clients","Choisir le meilleur trajet"],["Conducteur routier, conductrice routière","Bâtiment, industrie et transport","cap","Préparer le trajet","Conduire le poids lourd"],["Militaire du rang de l'armée de terre","Services, droit, sport et tourisme","sans-diplome","Suivre l’entraînement","Exercer une spécialité"],["Officier, officière de gendarmerie","Services, droit, sport et tourisme","bac+5","Commander une unité","Diriger les enquêtes"],["Sous-officier, sous-officière de l'armée de l'air","Services, droit, sport et tourisme","bac","Encadrer une équipe","Assurer une spécialité technique"],["Conseiller, conseillère pénitentiaire d'insertion et de probation","Services, droit, sport et tourisme","bac+3","Suivre les personnes condamnées","Préparer leur réinsertion"],["Responsable approvisionnement","Commerce et gestion","bac+5","Prévoir les besoins","Passer les commandes"],["Facteur, factrice","Bâtiment, industrie et transport","cap","Trier le courrier","Faire sa tournée"],["Commissaire de police","Services, droit, sport et tourisme","bac+5","Diriger un commissariat","Organiser les enquêtes"],["Chef, cheffe de projet démantèlement nucléaire","Bâtiment, industrie et transport","bac+5","Planifier le démantèlement","Gérer les déchets"],["Directeur, directrice des services pénitentiaires","Services, droit, sport et tourisme","bac+3","Diriger un établissement","Encadrer le personnel"],["Démineur, démineuse","Services, droit, sport et tourisme","bac","Repérer les engins dangereux","Les neutraliser en sécurité"],["Enquêteur privé, enquêtrice privée","Services, droit, sport et tourisme","bac+3","Recueillir des informations","Vérifier des faits"],["Skipper","Bâtiment, industrie et transport","bac","Préparer la navigation","Conduire le voilier"],["Chef, cheffe de projet packaging (conditionnement)","Bâtiment, industrie et transport","bac+5","Définir l’emballage","Coordonner fournisseurs et équipes"],["Matelot, matelote de la Marine nationale","Services, droit, sport et tourisme","cap","Participer à la vie du bord","Exercer une spécialité"],["Technicien, technicienne de la circulation ferroviaire SNCF","Bâtiment, industrie et transport","bac+2","Commander les aiguillages","Autoriser le départ des trains"],["Conducteur, conductrice de bus ou d'autocar","Bâtiment, industrie et transport","cap","Conduire en sécurité","Accueillir les voyageurs"],["Surveillant, surveillante de centre pénitentiaire","Services, droit, sport et tourisme","bac","Surveiller les détenus","Assurer la sécurité"],["Gestionnaire de flux reverse logistic (logistique inversée)","Bâtiment, industrie et transport","bac+2","Organiser les retours","Trier et réparer ou recycler"],["Officier, officière de sapeur-pompier","Services, droit, sport et tourisme","bac+2","Commander les secours","Organiser les interventions"],["Maître-chien, maîtresse-chien","Services, droit, sport et tourisme","cap","Éduquer le chien","Patrouiller avec lui"],["Agent, agente d'opérations aériennes","Bâtiment, industrie et transport","bac+1","Préparer le vol","Calculer le chargement"],["Pharmacien distributeur en gros, pharmacienne distributrice en gros","Santé et soins","bac+6","Garantir la qualité des stocks","Organiser la distribution"],["Surveillant, surveillante du Jardin du Luxembourg","Services, droit, sport et tourisme","sans-diplome","Surveiller le jardin","Renseigner les visiteurs"],["Surveillant, surveillante du Palais du Luxembourg","Services, droit, sport et tourisme","sans-diplome","Contrôler les accès","Surveiller le Palais"],["Ouvrier autoroutier, ouvrière autoroutière","Bâtiment, industrie et transport","cap","Entretenir la chaussée","Baliser les chantiers"],["Conducteur, conductrice de matériel roulant de collecte de déchets","Agriculture et nature","cap","Conduire la benne","Suivre la tournée"],["Agent, agente de sûreté aéroportuaire","Services, droit, sport et tourisme","cap","Contrôler les passagers","Inspecter les bagages"],["Opérateur, opératrice en station de télésurveillance","Services, droit, sport et tourisme","cap","Surveiller les écrans d’alarme","Analyser les alertes"],["Préparateur, préparatrice de commandes","Bâtiment, industrie et transport","cap","Lire le bon de commande","Prélever les produits"],["Affréteur, affréteuse","Commerce et gestion","bac+2","Trouver un transporteur","Négocier les prix"],["Agent, agente de planning (planification)","Bâtiment, industrie et transport","bac+2","Préparer les plannings","Affecter véhicules et équipes"],["Chef, cheffe de quai","Bâtiment, industrie et transport","bac","Organiser les chargements","Encadrer les équipes"],["Commercial transport, commerciale transport","Commerce et gestion","bac+2","Prospecter des clients","Proposer des solutions de transport"],["Dispatcheur, dispatcheuse","Bâtiment, industrie et transport","bac+2","Répartir les missions","Suivre les véhicules"],["Pilote de port","Bâtiment, industrie et transport","bac+5","Monter à bord du navire","Guider son entrée au port"],["Responsable d'entrepôt","Bâtiment, industrie et transport","bac+2","Organiser le stockage","Encadrer l’équipe"],["Chauffeur accompagnateur de personnes à mobilité réduite, chauffeuse accompagnatrice de personnes à mobilité réduite","Bâtiment, industrie et transport","cap","Aider à monter dans le véhicule","Conduire en sécurité"],["Capitaine pénitentiaire","Services, droit, sport et tourisme","bac+3","Encadrer les surveillants","Organiser la sécurité"],["Ingénieur, ingénieure d'exploitation dans l'aérien","Bâtiment, industrie et transport","bac+5","Organiser les vols","Optimiser les rotations"],["Directeur, directrice pénitentiaire d'insertion et de probation","Services, droit, sport et tourisme","bac+3","Diriger le service","Piloter les projets de réinsertion"],["Officier, officière géographe","Services, droit, sport et tourisme","bac+3","Produire des cartes","Analyser le terrain"],["Officier expert imagerie, officière experte imagerie","Services, droit, sport et tourisme","bac+3","Analyser des images satellites","Repérer les changements"],["Analyste du renseignement","Services, droit, sport et tourisme","bac","Rassembler des informations","Les recouper"],["Chef, cheffe d'équipe des risques NRBC (nucléaires, biologiques ou chimiques)","Services, droit, sport et tourisme","bac","Détecter les produits dangereux","Décontaminer"],["Détecteur, détectrice","Services, droit, sport et tourisme","bac","Écouter les sons sous-marins","Identifier les bruits"],["Gendarme technologies numériques","Services, droit, sport et tourisme","bac","Analyser les traces numériques","Lutter contre la cybercriminalité"],["Officier, officière spécialiste de la conduite des opérations maritimes","Services, droit, sport et tourisme","bac+3","Préparer les opérations","Coordonner les moyens"],["Pilote de drone (armée)","Services, droit, sport et tourisme","bac","Préparer la mission","Piloter le drone à distance"],["Pilote de l'aéronautique navale","Services, droit, sport et tourisme","bac+3","Préparer le vol","Décoller et apponter"],["Plongeur démineur, plongeuse démineuse","Services, droit, sport et tourisme","sans-diplome","Plonger en sécurité","Repérer les engins sous l’eau"],["Garde à la Garde républicaine","Services, droit, sport et tourisme","bac","Assurer la sécurité des institutions","Participer aux cérémonies"],["Sous-officier, sous-officière en escadron de gendarmerie mobile","Services, droit, sport et tourisme","bac","Maintenir l’ordre","Renforcer les brigades"],["Commandant, commandante d'unité de sécurité routière","Services, droit, sport et tourisme","bac+5","Organiser les contrôles","Prévenir les accidents"],["Commandant, commandante d'une brigade de recherches","Services, droit, sport et tourisme","bac+5","Diriger les enquêtes","Coordonner les enquêteurs"],["Guetteur, guetteuse de la flotte","Services, droit, sport et tourisme","bac","Observer la mer et le ciel","Transmettre les messages"],["Opérateur, opératrice de central opérations sur sous-marins (OPSOUM)","Services, droit, sport et tourisme","sans-diplome","Surveiller les capteurs","Établir la situation"],["Contrôleur, contrôleuse des opérations aériennes","Services, droit, sport et tourisme","bac","Suivre les avions militaires","Guider les équipages"],["Opérateur, opératrice planification et conduite des opérations aériennes","Services, droit, sport et tourisme","bac","Préparer les plans de vol","Coordonner les moyens"],["Officier, officière airspace management","Services, droit, sport et tourisme","bac+3","Organiser l’espace aérien","Attribuer les zones"],["Policier enquêteur, policière enquêtrice","Services, droit, sport et tourisme","bac+3","Recueillir les témoignages","Rechercher les preuves"],["Marin des douanes","Services, droit, sport et tourisme","sans-diplome","Patrouiller en mer","Contrôler les navires"],["Enquêteur, enquêtrice (douanes)","Bâtiment, industrie et transport","bac","Analyser les flux de marchandises","Enquêter sur les fraudes"],["Technicien, technicienne du ministère de la justice","Services, droit, sport et tourisme","bac","Entretenir les bâtiments judiciaires","Gérer le matériel"],["Pilote d'avion bombardier d'eau","Services, droit, sport et tourisme","bac+3","Écoper l’eau","Larguer sur le feu"],["Analyste numérique","Services, droit, sport et tourisme","bac+3","Analyser les données numériques","Repérer les menaces"],["Ingénieur, ingénieure système","Numérique et technologies","bac+5","Concevoir l’architecture du système","Intégrer matériel et logiciel"],["Administrateur, administratrice de base de données","Numérique et technologies","bac+3","Organiser les données","Garantir leur sécurité"],["Gestionnaire de parc informatique","Numérique et technologies","bac+5","Installer les postes","Suivre le matériel et les licences"],["Zoologiste","Sciences et ingénierie","bac+8","Observer les animaux","Mener des études"],["Formulateur, formulatrice","Sciences et ingénierie","bac+2","Choisir les ingrédients","Mettre au point la formule"],["Testeur, testeuse en informatique","Numérique et technologies","bac+2","Écrire les scénarios de test","Tester le logiciel"],["Professeur de maths ou de physique-chimie, professeure de mathématiques ou de physique-chimie","Services, droit, sport et tourisme","bac+5","Préparer les cours","Faire faire des exercices et expériences"],["Ingénieur, ingénieure brevets","Sciences et ingénierie","bac+5","Analyser une invention","Rédiger le brevet"],["Géologue modélisateur, géologue modélisatrice","Sciences et ingénierie","bac+5","Collecter les données du sous-sol","Construire un modèle 3D"],["Ingénieur, ingénieure hydrogéomorphologue","Sciences et ingénierie","bac+5","Étudier les rivières","Comprendre l’érosion"],["Ingénieur analogicien, ingénieure analogicienne","Bâtiment, industrie et transport","bac+5","Concevoir des circuits analogiques","Simuler et mesurer"],["Biostatisticien, biostatisticienne","Sciences et ingénierie","bac+5","Concevoir le plan d’analyse","Traiter les données"],["Hacker, hackeuse (pirate informatique) éthique","Numérique et technologies","bac+3","Rechercher les failles","Tester la sécurité avec autorisation"],["Documentaliste","Services, droit, sport et tourisme","bac+2","Rechercher et sélectionner l’information","Classer les documents"],["Bio-informaticien, bio-informaticienne","Sciences et ingénierie","bac+5","Programmer des outils d’analyse","Traiter les données génétiques"],["Chef, cheffe de projet informatique","Numérique et technologies","bac+5","Recueillir les besoins","Planifier le projet"],["Ingénieur technico-commercial en informatique, ingénieure technico-commerciale en informatique","Commerce et gestion","bac+5","Comprendre les besoins du client","Proposer une solution"],["Consultant, consultante en systèmes d'information","Numérique et technologies","bac+5","Analyser l’organisation","Proposer des améliorations"],["Chef de produit technique en informatique","Numérique et technologies","bac+5","Définir le produit","Suivre son développement"],["Statisticien, statisticienne en analyse sensorielle","Sciences et ingénierie","bac+5","Organiser les dégustations","Analyser les réponses"],["Hydrobiologiste","Sciences et ingénierie","bac+5","Prélever dans les milieux aquatiques","Identifier les espèces"],["Ingénieur, ingénieure en électronique numérique","Bâtiment, industrie et transport","bac+5","Concevoir des circuits numériques","Programmer les composants"],["Ingénieur, ingénieure systèmes embarqués","Numérique et technologies","bac+5","Concevoir le logiciel embarqué","Le tester sur le matériel"],["Ingénieur, ingénieure réalité virtuelle","Numérique et technologies","bac+5","Concevoir l’environnement virtuel","Programmer les interactions"],["Technicien, technicienne biologiste","Sciences et ingénierie","bac+2","Préparer les échantillons","Réaliser les analyses"],["Opérateur, opératrice de raffinerie","Bâtiment, industrie et transport","bac","Surveiller les installations","Ajuster les réglages"],["Animalier, animalière de laboratoire","Sciences et ingénierie","bac","Soigner les animaux","Veiller à leur bien-être"],["Consultant, consultante SaaS (logiciel à la demande)","Numérique et technologies","bac+5","Analyser les besoins","Paramétrer le logiciel en ligne"],["Géologue minier, géologue minière","Sciences et ingénierie","bac+5","Rechercher les gisements","Estimer les réserves"],["Consultant, consultante web analytique","Numérique et technologies","bac+3","Mesurer l’audience des sites","Analyser les parcours"],["Conseiller, conseillère en génétique","Santé et soins","bac+5","Expliquer les résultats génétiques","Accompagner les familles"],["Responsable de laboratoire de contrôle en chimie","Sciences et ingénierie","bac+5","Organiser les analyses","Valider les résultats"],["Physicien médical, physicienne médicale","Santé et soins","bac+7","Calculer les doses de rayons","Contrôler les appareils"],["Ingénieur, ingénieure environnement et risques industriels","Bâtiment, industrie et transport","bac+5","Évaluer les risques","Proposer des mesures de prévention"],["Pédologue","Sciences et ingénierie","bac+5","Étudier les sols","Faire des prélèvements"],["Écotoxicologue","Sciences et ingénierie","bac+5","Mesurer les polluants","Étudier leurs effets sur le vivant"],["Océanologue","Sciences et ingénierie","bac+8","Mener des campagnes en mer","Analyser les données"],["Webmestre (administrateur de site), webmestre (administratrice de site)","Numérique et technologies","bac+2","Mettre à jour le site","Surveiller son fonctionnement"],["Botaniste","Sciences et ingénierie","bac+8","Observer et identifier les plantes","Constituer des herbiers"],["Parfumeur, parfumeuse","Artisanat et création","bac+3","Sentir et mémoriser les odeurs","Composer le parfum"],["Expert, experte en sécurité informatique","Numérique et technologies","bac+5","Analyser les risques","Mettre en place les protections"],["Économètre statisticien, économètre statisticienne","Sciences et ingénierie","bac+5","Construire des modèles","Analyser des données économiques"],["Géochimiste","Sciences et ingénierie","bac+5","Prélever roches et eaux","Analyser leur composition"],["Architecte des systèmes d'information","Numérique et technologies","bac+5","Concevoir l’architecture","Choisir les technologies"],["Responsable de plateforme biotechnologique","Sciences et ingénierie","bac+5","Gérer les équipements","Organiser les expériences"],["Responsable biométrie","Sciences et ingénierie","bac+5","Concevoir les plans d’étude","Analyser les données"],["Chef, cheffe de projet web-mobile","Numérique et technologies","bac+5","Définir le projet","Coordonner les développeurs"],["Ingénieur, ingénieure procédés en chimie","Bâtiment, industrie et transport","bac+5","Concevoir le procédé","Optimiser la production"],["Coloriste (papier-carton)","Bâtiment, industrie et transport","bac","Analyser la couleur demandée","Préparer la formule"],["Data scientist (expert en mégadonnées), data scientist (experte en mégadonnées)","Numérique et technologies","bac+5","Collecter et nettoyer les données","Construire des modèles"],["Architecte réseaux","Numérique et technologies","bac+5","Concevoir le réseau","Choisir les équipements"],["Technicien, technicienne de maintenance en informatique","Numérique et technologies","bac","Diagnostiquer la panne","Remplacer les composants"],["Chercheur, chercheuse en chimie","Sciences et ingénierie","bac+8","Concevoir des expériences","Synthétiser des molécules"],["Ingénieur, ingénieure de la police technique et scientifique","Services, droit, sport et tourisme","bac+5","Analyser les traces","Diriger le laboratoire"],["Architecte produit industriel","Bâtiment, industrie et transport","bac+5","Définir l’architecture du produit","Coordonner les équipes"],["Data manager (gestionnaire des données)","Numérique et technologies","bac+3","Organiser les données","Vérifier leur qualité"],["Chargé, chargée des méthodes outils et qualité en informatique","Numérique et technologies","bac+5","Définir les méthodes","Choisir les outils"],["Consultant, consultante informatique","Numérique et technologies","bac+5","Analyser les besoins","Proposer des solutions"],["Spécialiste de l'accessibilité numérique","Numérique et technologies","bac+5","Auditer un site","Proposer des corrections"],["Consultant, consultante en conduite de changement","Commerce et gestion","bac+5","Analyser l’impact du changement","Préparer la communication"],["Statisticien industriel, statisticienne industrielle","Bâtiment, industrie et transport","bac+5","Analyser les données de production","Repérer les dérives"],["Responsable de fabrication en chimie","Bâtiment, industrie et transport","bac+5","Planifier la production","Encadrer les équipes"],["Ingénieur, ingénieure de recherche (papiers-cartons)","Sciences et ingénierie","bac+5","Concevoir des essais","Tester de nouveaux procédés"],["Administrateur, administratrice de réseaux","Numérique et technologies","bac+2","Installer et configurer","Surveiller le réseau"],["Chargé, chargée d'études économiques","Commerce et gestion","bac+5","Collecter les données","Analyser les tendances"],["Ingénieur papetier, ingénieure papetière","Bâtiment, industrie et transport","bac+5","Concevoir les procédés","Optimiser la production"],["Chercheur, chercheuse en biologie","Sciences et ingénierie","bac+8","Formuler une question","Mener des expériences"],["Gestionnaire de données cliniques","Santé et soins","bac+5","Préparer les bases de données","Vérifier les données"],["Microbiologiste","Sciences et ingénierie","bac+5","Cultiver les microbes","Les identifier"],["Histologiste","Sciences et ingénierie","bac+5","Préparer les tissus","Les observer au microscope"],["Ingénieur, ingénieure logiciel","Numérique et technologies","bac+5","Concevoir le logiciel","Programmer et tester"],["Géotechnicien, géotechnicienne","Bâtiment, industrie et transport","bac+5","Étudier le sol","Réaliser des sondages"],["Bactériologiste","Sciences et ingénierie","bac+8","Cultiver les bactéries","Les identifier"],["Administrateur, administratrice de logiciels de laboratoire","Numérique et technologies","bac+3","Installer les logiciels","Former les utilisateurs"],["Architecte web","Numérique et technologies","bac+5","Concevoir la structure du site","Choisir les technologies"],["Cryptologue","Numérique et technologies","bac+5","Concevoir des codes secrets","Analyser leur solidité"],["Ingénieur, ingénieure support","Numérique et technologies","bac+5","Analyser les problèmes signalés","Trouver une solution"],["Spécialiste des affaires réglementaires en chimie","Sciences et ingénierie","bac+5","Suivre la réglementation","Préparer les dossiers"],["Ingénieur, ingénieure chimiste en développement analytique","Sciences et ingénierie","bac+5","Mettre au point des méthodes d’analyse","Les valider"],["Responsable des ouvrages hydroélectriques","Bâtiment, industrie et transport","bac+5","Surveiller les barrages","Planifier la maintenance"],["Géophysicien, géophysicienne","Sciences et ingénierie","bac+8","Mesurer les propriétés du sous-sol","Traiter les données"],["Hotliner (téléassistant en informatique), hotlineuse (téléassistante en informatique)","Numérique et technologies","bac+2","Répondre aux appels","Diagnostiquer à distance"],["Chercheur, chercheuse en physique","Sciences et ingénierie","bac+8","Formuler une hypothèse","Mener des expériences ou des calculs"],["Biologiste médical, biologiste médicale","Santé et soins","bac+9","Superviser les analyses","Interpréter les résultats"],["Chercheur, chercheuse en biologie du sport","Sciences et ingénierie","bac+8","Étudier le corps à l’effort","Mener des expériences"],["Neurobiologiste","Sciences et ingénierie","bac+8","Étudier le système nerveux","Mener des expériences"],["Ingénieur technico-commercial en chimie, ingénieure technico-commerciale en chimie","Commerce et gestion","bac+5","Présenter les produits","Conseiller techniquement"],["Coordonnateur, coordonnatrice d'études cliniques","Santé et soins","bac+5","Organiser l’étude","Suivre les patients inclus"],["Rédacteur médical, rédactrice médicale","Communication et médias","bac+5","Lire les études","Rédiger des documents"],["Ingénieur, ingénieure production dans les biotechnologies","Bâtiment, industrie et transport","bac+5","Organiser la production","Contrôler la qualité"],["Architecte big data (mégadonnées)","Numérique et technologies","bac+5","Concevoir les infrastructures de données","Choisir les technologies"],["Technicien, technicienne de police technique et scientifique","Services, droit, sport et tourisme","bac","Relever les traces","Photographier la scène"],["Hydrologue","Sciences et ingénierie","bac+5","Mesurer les débits","Étudier les crues"],["Consultant, consultante en informatique décisionnelle","Numérique et technologies","bac+5","Recueillir les besoins","Construire les tableaux de bord"],["Anatomiste","Sciences et ingénierie","bac+9","Étudier la structure du corps","Enseigner"],["Paléontologue","Sciences et ingénierie","bac+8","Fouiller les sites","Étudier les fossiles"],["Ingénieur mathématicien, ingénieure mathématicienne","Sciences et ingénierie","bac+5","Modéliser un problème","Développer des algorithmes"],["Statisticien, statisticienne en géomarketing","Commerce et gestion","bac+5","Analyser les données d’un territoire","Cartographier les clients"],["Enseignant, enseignante en activité physique adaptée","Services, droit, sport et tourisme","bac+3","Évaluer les capacités","Adapter les activités"],["Technicien, technicienne en traitement des matériaux","Bâtiment, industrie et transport","bac+2","Préparer les pièces","Réaliser le traitement"],["Responsable de laboratoire de contrôle en biologie","Sciences et ingénierie","bac+5","Organiser les analyses","Valider les résultats"],["Aide-chimiste","Sciences et ingénierie","cap","Préparer le matériel","Réaliser des manipulations simples"],["Spécialiste en shiatsu","Santé et soins","","Écouter la personne","Pratiquer des pressions avec les doigts"],["Astronaute","Sciences et ingénierie","bac+5","S’entraîner intensément","Réaliser des expériences dans l’espace"],["Technicien, technicienne de maintenance météo et climat","Bâtiment, industrie et transport","bac","Installer les capteurs","Entretenir les stations"],["Product owner (responsable de produit numérique)","Numérique et technologies","bac+5","Recueillir les besoins","Prioriser les fonctionnalités"],["Scrum master (animateur d'équipe Agile), scrum master (animatrice d'équipe Agile)","Numérique et technologies","bac+5","Animer les réunions d’équipe","Lever les obstacles"],["Technicien, technicienne de recherche en biologie","Sciences et ingénierie","bac+2","Préparer les expériences","Réaliser les manipulations"],["Technico-commercial, technico-commerciale en biologie","Commerce et gestion","bac+3","Présenter le matériel de laboratoire","Conseiller les clients"],["Coloriste (textile)","Bâtiment, industrie et transport","bac+2","Analyser la couleur demandée","Préparer les teintures"],["Horairiste","Bâtiment, industrie et transport","bac+2","Construire les horaires","Optimiser les rotations"],["Ingénieur, ingénieure machine learning (apprentissage automatique)","Numérique et technologies","bac+5","Préparer les données","Entraîner les modèles"],["Gestionnaire de crise cyber","Numérique et technologies","bac+5","Coordonner la réponse","Informer les décideurs"],["Analyste SOC","Numérique et technologies","bac+3","Surveiller les alertes","Analyser les incidents"],["Architecte en cybersécurité","Numérique et technologies","bac+5","Concevoir la protection des systèmes","Choisir les solutions"],["Chef, cheffe de publicité","Communication et médias","bac+5","Comprendre les besoins de l’annonceur","Coordonner la campagne"],["Responsable de formation","Services, droit, sport et tourisme","bac+3","Recenser les besoins","Organiser les formations"],["Secrétaire de rédaction","Communication et médias","bac+3","Relire et corriger les articles","Organiser la mise en page"],["Chargé, chargée de communication interne","Communication et médias","bac+2","Informer les salariés","Animer les outils internes"],["Secrétaire d'édition","Communication et médias","bac+3","Suivre la fabrication du livre","Relire les épreuves"],["Géographe","Sciences et ingénierie","bac+8","Observer un territoire","Analyser des cartes et des données"],["Médiateur familial, médiatrice familiale","Services, droit, sport et tourisme","bac+3","Recevoir les membres de la famille","Faciliter le dialogue"],["Responsable de laboratoire de recherche","Sciences et ingénierie","bac+8","Définir les axes de recherche","Encadrer les chercheurs"],["Localisateur, localisatrice","Communication et médias","bac+5","Traduire les textes d’un jeu ou d’un logiciel","Adapter à la culture du pays"],["Directeur, directrice de bibliothèque-médiathèque","Services, droit, sport et tourisme","bac+5","Définir le projet de l’établissement","Gérer budget et équipe"],["Sérigraphe","Artisanat et création","cap","Préparer l’écran","Choisir et mélanger les encres"],["Assistant réalisateur, assistante réalisatrice","Communication et médias","bac+3","Préparer le plan de tournage","Coordonner l’équipe"],["Démographe","Sciences et ingénierie","bac+5","Collecter les données de population","Analyser naissances et migrations"],["Sociologue","Sciences et ingénierie","bac+5","Mener des enquêtes","Analyser les comportements collectifs"],["Chargé, chargée de production","Communication et médias","bac+2","Organiser le projet","Gérer le budget"],["Régisseur général cinéma, régisseuse générale cinéma","Communication et médias","bac+2","Repérer les lieux","Organiser la logistique"],["Journaliste radio et TV","Communication et médias","bac+3","Enquêter et vérifier","Préparer le reportage"],["Cadreur, cadreuse","Communication et médias","bac+2","Choisir les cadrages","Manier la caméra"],["Chef, cheffe de fabrication des industries graphiques","Bâtiment, industrie et transport","bac+2","Choisir papier et impression","Planifier la fabrication"],["Psychanalyste","Santé et soins","bac+5","Écouter le patient","L’aider à comprendre son histoire"],["Formateur, formatrice d'adultes","Services, droit, sport et tourisme","bac+3","Préparer les séances","Animer la formation"],["Secrétaire des Affaires étrangères","Services, droit, sport et tourisme","bac+3","Préparer des dossiers","Représenter la France"],["Chargé, chargée des relations publiques","Communication et médias","bac+3","Soigner l’image de l’organisation","Organiser des événements"],["Mixeur, mixeuse son","Communication et médias","bac+2","Équilibrer les sons","Ajouter effets et musique"],["Audio-descripteur, audio-descriptrice","Communication et médias","","Visionner le film","Écrire la description des images"],["Rédacteur, rédactrice on line (en ligne)","Communication et médias","bac+3","Rechercher l’information","Écrire pour le web"],["Traducteur, traductrice technique","Communication et médias","bac+5","Comprendre le document","Traduire avec précision"],["Rédacteur, rédactrice technique","Communication et médias","bac+3","Comprendre le produit","Rédiger les modes d’emploi"],["Psychologue de l'Éducation nationale spécialité éducation, développement et apprentissages","Services, droit, sport et tourisme","bac+5","Observer et évaluer les élèves","Conseiller les familles et enseignants"],["Journaliste sportif, journaliste sportive","Communication et médias","bac+3","Suivre les compétitions","Interviewer les sportifs"],["Ergonome du sport","Sciences et ingénierie","bac+5","Observer le geste sportif","Analyser le matériel"],["Opérateur, opératrice prépresse","Communication et médias","bac","Préparer les fichiers","Contrôler couleurs et mise en page"],["Ethnologue","Sciences et ingénierie","bac+5","Vivre auprès d’un groupe","Observer ses coutumes"],["Scripte","Communication et médias","bac+2","Noter chaque prise","Veiller à la continuité"],["Professeur, professeure de lycée professionnel","Services, droit, sport et tourisme","bac+5","Préparer les cours et ateliers","Accompagner les stages"],["Acheteur, acheteuse d'espaces publicitaires","Communication et médias","bac+2","Choisir les médias","Négocier les prix"],["Linguiste","Sciences et ingénierie","bac+5","Étudier une langue","Analyser ses règles"],["Bruiteur, bruiteuse","Communication et médias","bac+2","Regarder la scène","Créer les bruits avec des objets"],["Chargé, chargée de projet événementiel","Communication et médias","bac+3","Concevoir l’événement","Trouver les prestataires"],["Réalisateur, réalisatrice de films","Communication et médias","bac+5","Écrire ou choisir le scénario","Diriger le tournage"],["Écrivain public, écrivaine publique","Services, droit, sport et tourisme","bac+3","Écouter la demande","Rédiger courriers et documents"],["Technicien réalisateur radio, technicienne réalisatrice radio","Communication et médias","bac+2","Régler les micros et la console","Lancer sons et musiques"],["Nettoyeur, nettoyeuse Web","Numérique et technologies","bac+2","Rechercher les contenus gênants","Demander leur suppression"],["Professeur, professeure de sport","Services, droit, sport et tourisme","bac+3","Encadrer des activités sportives","Former des éducateurs"],["Maquettiste","Communication et médias","bac+3","Organiser textes et images","Choisir la typographie"],["Chargé, chargée d'études en marketing (mercatique)","Commerce et gestion","bac+5","Concevoir des enquêtes","Analyser les résultats"],["Concepteur, conceptrice multimédia","Communication et médias","bac+2","Imaginer le contenu","Associer textes, sons et images"],["Animateur, animatrice de radio et de télévision","Communication et médias","bac+2","Préparer l’émission","Animer en direct"],["Iconographe","Communication et médias","bac+2","Rechercher les images","Négocier les droits"],["Reporter-photographe, reportrice-photographe","Communication et médias","bac+2","Couvrir un événement","Prendre les photos"],["Formateur, formatrice en informatique","Services, droit, sport et tourisme","bac+3","Préparer les supports","Animer les sessions"],["Directeur, directrice des effets spéciaux","Communication et médias","bac+3","Concevoir les effets","Encadrer l’équipe"],["Designer, designeuse sonore","Communication et médias","bac+3","Créer des ambiances sonores","Enregistrer et transformer des sons"],["Psychologue de l'éducation nationale spécialité éducation, développement et conseil en orientation scolaire et professionnelle","Services, droit, sport et tourisme","bac+5","Recevoir les élèves","Les aider à construire leur projet"],["Ludothécaire","Services, droit, sport et tourisme","bac","Choisir et prêter les jeux","Animer des séances de jeu"],["Directeur, directrice de communication","Communication et médias","bac+5","Définir la stratégie","Gérer l’image de l’organisation"],["Chef monteur, cheffe monteuse","Communication et médias","bac+2","Visionner les images","Assembler les plans"],["Chargé, chargée d'études média","Communication et médias","bac+5","Mesurer les audiences","Analyser les données"],["Journaliste reporter d'images","Communication et médias","bac+3","Filmer le reportage","Interviewer les témoins"],["Éditeur, éditrice","Communication et médias","bac+5","Choisir les manuscrits","Accompagner les auteurs"],["Enseignant, enseignante de la conduite automobile et de la sécurité routière","Services, droit, sport et tourisme","bac","Enseigner le code de la route","Accompagner en voiture"],["Chef, cheffe de projet multimédia","Communication et médias","bac+5","Définir le projet","Coordonner les créatifs et développeurs"],["Perchman, perchwoman (perchiste)","Communication et médias","bac+2","Placer le micro","Suivre les acteurs"],["Scénariste","Communication et médias","bac+3","Imaginer l’histoire","Écrire les scènes et dialogues"],["Directeur, directrice de la photographie","Communication et médias","bac+2","Choisir la lumière","Décider des cadrages"],["Enseignant spécialisé, enseignante spécialisée","Services, droit, sport et tourisme","bac+5","Adapter son enseignement","Suivre chaque élève"],["Veilleur, veilleuse stratégique","Commerce et gestion","bac+5","Surveiller l’information","Analyser les tendances"],["Chef, cheffe de projet communication digitale","Communication et médias","bac+5","Définir la stratégie en ligne","Piloter les contenus"],["Attaché, attachée de presse","Communication et médias","bac+4","Rédiger les communiqués","Contacter les journalistes"],["Enseignant-chercheur, enseignante-chercheuse","Services, droit, sport et tourisme","bac+8","Donner des cours à l’université","Mener des recherches"],["Photographe","Artisanat et création","bac+2","Préparer la séance","Prendre les photos"],["Ergonome","Sciences et ingénierie","bac+5","Observer le travail","Repérer les difficultés"],["Professeur-documentaliste, professeure-documentaliste","Services, droit, sport et tourisme","bac+5","Gérer le CDI","Former à la recherche d’information"],["Rédacteur, rédactrice en chef","Communication et médias","bac+3","Choisir les sujets","Diriger les journalistes"],["Interprète français (langue des signes française)","Services, droit, sport et tourisme","bac+5","Traduire en langue des signes","Rester fidèle au message"],["Documentariste","Communication et médias","bac+5","Choisir un sujet","Enquêter et filmer"],["Animateur, animatrice de site Web","Numérique et technologies","bac+5","Publier les contenus","Animer la communauté"],["Chef, cheffe d'établissement scolaire","Services, droit, sport et tourisme","bac+5","Diriger le collège ou le lycée","Encadrer les équipes"],["Influenceur, influenceuse","Communication et médias","bac+2","Créer du contenu","Animer sa communauté"],["Interprète de l'écrit","Services, droit, sport et tourisme","bac","Lire avec la personne sourde","Expliquer en langue des signes"],["Codeur, codeuse en LfPC (langue française parlée complétée)","Services, droit, sport et tourisme","bac+3","Coder la parole avec les mains","Accompagner l’élève en classe"],["Traducteur français écrit","Communication et médias","bac+5","Traduire des textes en français","Respecter le sens"],["Intermédiateur, intermédiatrice LSF","Services, droit, sport et tourisme","bac+5","Faciliter la compréhension","Reformuler les échanges"],["Technicien, technicienne photo","Artisanat et création","bac","Préparer le matériel","Développer et tirer"],["Chargé, chargée de post-production","Communication et médias","bac+2","Organiser montage et mixage","Suivre le budget"],["Concepteur, conceptrice pédagogique multimodal","Services, droit, sport et tourisme","bac+3","Analyser les objectifs","Concevoir les contenus"],["E-sportif (joueur de sport électronique), e-sportive (joueuse de sport électronique)","Communication et médias","sans-diplome","S’entraîner aux jeux","Travailler la stratégie en équipe"],["Agent, agente de bibliothèque-médiathèque","Services, droit, sport et tourisme","cap","Accueillir le public","Ranger et prêter les documents"],["Chargé, chargée d'orientation et d'insertion professionnelle","Services, droit, sport et tourisme","bac+3","Recevoir les étudiants","Les aider à construire leur projet"],["Enseignant référent à la scolarisation des élèves en situation de handicap, enseignante référente à la scolarisation des élèves en situation de handicap","Services, droit, sport et tourisme","bac+5","Suivre le parcours des élèves","Réunir les équipes"],["Professeur, professeure ressource","Services, droit, sport et tourisme","bac+5","Conseiller les collègues","Adapter les supports"],["Professeur, professeure de langue des signes française (LSF)","Services, droit, sport et tourisme","bac+3","Préparer les cours","Enseigner la LSF"],["Superviseur, superviseure de production virtuelle","Communication et médias","bac+4","Préparer les décors virtuels","Synchroniser caméras et écrans"],["Pilote de drone","Communication et médias","","Préparer le vol","Piloter le drone"],["Chargé, chargée de la protection du renseignement","Services, droit, sport et tourisme","bac+5","Identifier les informations sensibles","Former les personnes"],["Directeur, directrice d'hôtel","Services, droit, sport et tourisme","bac+2","Diriger les équipes","Veiller à la satisfaction des clients"],["Assistant commercial, assistante commerciale","Commerce et gestion","bac","Suivre les commandes","Répondre aux clients"],["Contrôleur, contrôleuse des douanes","Services, droit, sport et tourisme","bac","Contrôler les déclarations","Vérifier les marchandises"],["Auditeur, auditrice interne","Commerce et gestion","bac+5","Analyser les procédures","Repérer les risques"],["Juriste d'entreprise","Services, droit, sport et tourisme","bac+5","Rédiger les contrats","Conseiller la direction"],["Juge des contentieux de la protection","Services, droit, sport et tourisme","bac+7","Écouter les parties","Appliquer la loi"],["Juriste en droit social","Services, droit, sport et tourisme","bac+5","Appliquer le droit du travail","Conseiller employeurs et salariés"],["Collaborateur, collaboratrice de commissaire de justice","Services, droit, sport et tourisme","bac+3","Préparer les actes","Suivre les dossiers"],["Administrateur territorial, administratrice territoriale","Services, droit, sport et tourisme","bac+3","Piloter les politiques locales","Encadrer les services"],["Référent, référente handicap","Services, droit, sport et tourisme","bac+3","Accueillir les personnes concernées","Organiser les aménagements"],["Directeur, directrice de restaurant","Services, droit, sport et tourisme","bac+2","Encadrer la salle et la cuisine","Accueillir les clients"],["Expert-comptable, experte-comptable","Commerce et gestion","bac+8","Tenir et vérifier les comptes","Conseiller le chef d’entreprise"],["Collaborateur, collaboratrice de notaire","Services, droit, sport et tourisme","bac+2","Préparer les actes","Recevoir les clients"],["Chef, cheffe comptable","Commerce et gestion","bac+5","Superviser la comptabilité","Préparer les bilans"],["Responsable de la rémunération (payroll manager)","Commerce et gestion","bac+3","Définir la politique salariale","Analyser les salaires"],["Chargé, chargée de recherche en recrutement","Commerce et gestion","bac+5","Identifier des candidats","Les contacter"],["Chef, cheffe d'exploitation d'usine d'incinération","Agriculture et nature","bac+5","Piloter l’usine","Contrôler les rejets"],["Chargé, chargée de valorisation de la recherche","Sciences et ingénierie","bac+5","Repérer les découvertes utiles","Protéger les inventions"],["Assistant, assistante de direction","Commerce et gestion","bac+2","Organiser l’agenda","Préparer les réunions"],["Auxiliaire vétérinaire","Agriculture et nature","bac+1","Accueillir les propriétaires","Assister le vétérinaire"],["Juriste en propriété intellectuelle","Services, droit, sport et tourisme","bac+5","Protéger marques et inventions","Rédiger les dépôts"],["Chargé, chargée de veille législative et réglementaire","Services, droit, sport et tourisme","bac+5","Suivre les nouvelles lois","Analyser leur impact"],["Credit manager (responsable du crédit)","Commerce et gestion","bac+5","Évaluer les clients","Surveiller les paiements"],["Administrateur, administratrice de spectacle","Communication et médias","bac+3","Gérer le budget","Établir les contrats"],["Juge des enfants","Services, droit, sport et tourisme","bac+7","Écouter l’enfant et sa famille","Prendre des mesures de protection"],["Contrôleur, contrôleuse des finances publiques","Services, droit, sport et tourisme","bac","Contrôler les déclarations","Calculer les impôts"],["Secrétaire de mairie","Services, droit, sport et tourisme","bac","Préparer le conseil municipal","Gérer l’état civil"],["Directeur, directrice de magasin à grande surface","Commerce et gestion","bac+2","Fixer les objectifs","Encadrer les équipes"],["Directeur, directrice d'agence bancaire","Commerce et gestion","bac+5","Encadrer les conseillers","Développer la clientèle"],["Adjoint administratif, adjointe administrative","Services, droit, sport et tourisme","sans-diplome","Accueillir le public","Traiter les dossiers"],["Auditeur, auditrice externe","Commerce et gestion","bac+5","Examiner les comptes","Vérifier les procédures"],["Fiscaliste (conformité et contrôle interne)","Commerce et gestion","bac+5","Analyser les règles fiscales","Vérifier les déclarations"],["Substitut, substitute du procureur","Services, droit, sport et tourisme","bac+7","Diriger les enquêtes","Décider des poursuites"],["Gestionnaire de contrats informatiques","Numérique et technologies","bac+5","Négocier les contrats","Suivre les licences"],["Secrétaire (office-manager)","Commerce et gestion","bac","Organiser l’accueil et l’agenda","Gérer le courrier"],["Attaché, attachée d'administration de l'État","Services, droit, sport et tourisme","bac+3","Préparer les décisions","Encadrer une équipe"],["Directeur, directrice d'hôpital","Santé et soins","bac+3","Piloter l’établissement","Gérer budget et personnel"],["Responsable des ressources humaines","Commerce et gestion","bac+5","Recruter","Gérer les carrières"],["Généalogiste","Services, droit, sport et tourisme","bac+3","Rechercher dans les archives","Reconstituer les familles"],["Juriste en droit immobilier","Services, droit, sport et tourisme","bac+5","Rédiger les actes","Conseiller sur les ventes et locations"],["Greffier, greffière des tribunaux de commerce","Services, droit, sport et tourisme","bac+5","Tenir le registre des entreprises","Assister les juges"],["Responsable du recrutement","Commerce et gestion","bac+5","Définir les besoins","Organiser les recrutements"],["Magistrat, magistrate","Services, droit, sport et tourisme","bac+7","Étudier les dossiers","Diriger l’audience"],["Rédacteur territorial, rédactrice territoriale","Services, droit, sport et tourisme","bac","Instruire les dossiers","Rédiger les actes"],["Administrateur, administratrice judiciaire","Services, droit, sport et tourisme","bac+4","Analyser la situation de l’entreprise","Proposer un plan de redressement"],["Assistant, assistante de gestion en PME","Commerce et gestion","bac+2","Suivre les factures","Gérer les plannings"],["Assistant, assistante en ressources humaines","Commerce et gestion","bac+2","Préparer les contrats","Suivre les absences"],["Juge d'instruction","Services, droit, sport et tourisme","bac+7","Mener l’enquête","Entendre les témoins"],["Juriste droit de l'environnement","Services, droit, sport et tourisme","bac+5","Analyser les règles environnementales","Conseiller les projets"],["Administrateur, administratrice de mission humanitaire","Services, droit, sport et tourisme","bac+4","Gérer budget et personnel","Préparer les rapports"],["Mandataire judiciaire","Services, droit, sport et tourisme","bac+5","Recenser les dettes","Représenter les créanciers"],["Secrétaire juridique","Services, droit, sport et tourisme","bac+2","Préparer les actes","Gérer les dossiers"],["Commissaire de justice","Services, droit, sport et tourisme","bac+7","Signifier les actes","Faire exécuter les décisions"],["Secrétaire administratif, secrétaire administrative","Services, droit, sport et tourisme","bac","Traiter les dossiers","Rédiger les documents"],["Chargé, chargée d'études ressources humaines","Commerce et gestion","bac+5","Analyser les données sociales","Mener des études"],["Directeur, directrice de magasin de sport","Commerce et gestion","bac+3","Gérer l’équipe de vente","Organiser le magasin"],["Juriste international, juriste internationale","Services, droit, sport et tourisme","bac+5","Analyser les droits de plusieurs pays","Rédiger des contrats internationaux"],["Juriste contentieux","Services, droit, sport et tourisme","bac+5","Analyser le litige","Préparer les dossiers"],["Juriste droit des affaires","Services, droit, sport et tourisme","bac+5","Rédiger les statuts et contrats","Accompagner les opérations"],["Avocat, avocate d'affaires","Services, droit, sport et tourisme","bac+7","Conseiller les entreprises","Négocier les contrats"],["Collaborateur, collaboratrice de cabinet d'expertise comptable","Commerce et gestion","bac+2","Tenir les comptes des clients","Préparer les déclarations"],["Administrateur, administratrice du Sénat","Services, droit, sport et tourisme","bac+3","Préparer les travaux des sénateurs","Rédiger des rapports"],["Administrateur adjoint du Sénat, administratrice adjointe du Sénat","Services, droit, sport et tourisme","bac+3","Suivre les textes de loi","Préparer les dossiers"],["Ambassadeur, ambassadrice","Services, droit, sport et tourisme","bac+3","Représenter la France","Négocier avec le pays d’accueil"],["Préfet, préfète","Services, droit, sport et tourisme","bac+5","Représenter l’État dans le département","Garantir la sécurité"],["Délégué, déléguée à la protection des données (data protection officer)","Numérique et technologies","bac+5","Recenser les données personnelles","Vérifier le respect du RGPD"],["Mandataire judiciaire à la protection des majeurs","Services, droit, sport et tourisme","bac+3","Gérer le budget de la personne","L’accompagner dans ses démarches"],["Agent administratif des finances publiques, agente administrative des finances publiques","Services, droit, sport et tourisme","sans-diplome","Accueillir les usagers","Traiter les dossiers"],["Inspecteur, inspectrice des finances publiques","Services, droit, sport et tourisme","bac+3","Contrôler les comptes","Diriger une équipe"],["Chargé, chargée de recrutement en agence d'emploi","Commerce et gestion","bac+3","Recevoir les candidats","Les présenter aux entreprises"],["Analyste criminel, analyste criminelle","Services, droit, sport et tourisme","bac","Rassembler les données des enquêtes","Repérer des liens"],["Conseiller territorial des APS (activités physiques et sportives), conseillère territoriale des APS (activités physiques et sportives)","Services, droit, sport et tourisme","bac+3","Développer les activités sportives","Accompagner les clubs"],["Diplomate","Services, droit, sport et tourisme","bac+5","Représenter son pays","Négocier"],["Formaliste","Services, droit, sport et tourisme","bac+3","Préparer les formalités","Déposer les dossiers"],["Inspecteur, inspectrice des fraudes","Services, droit, sport et tourisme","bac+3","Contrôler les produits","Vérifier l’étiquetage"],["Inspecteur, inspectrice du travail","Services, droit, sport et tourisme","bac+3","Contrôler les entreprises","Faire respecter le droit du travail"],["Juriste du sport","Services, droit, sport et tourisme","bac+5","Rédiger les contrats sportifs","Conseiller clubs et fédérations"],["Juriste nouvelles technologies","Services, droit, sport et tourisme","bac+5","Analyser les questions numériques","Rédiger les contrats"],["Juriste RGPD","Services, droit, sport et tourisme","bac+5","Vérifier la conformité","Rédiger les politiques"],["Magistrat administratif, magistrate administrative","Services, droit, sport et tourisme","bac+3","Étudier les recours","Juger les litiges avec l’administration"],["Greffier administratif, greffière administrative","Services, droit, sport et tourisme","bac+2","Enregistrer les recours","Préparer les audiences"],["Comptable fonds d’investissement","Commerce et gestion","bac+5","Tenir les comptes du fonds","Calculer les valeurs"],["Gestionnaire reporting (rapports financiers)","Commerce et gestion","bac+5","Rassembler les chiffres","Préparer les rapports financiers"],["Juriste gestion d’actifs","Commerce et gestion","bac+5","Vérifier la conformité des fonds","Rédiger les documents"],["Attaché, attachée parlementaire","Services, droit, sport et tourisme","bac+5","Préparer les dossiers","Rédiger notes et discours"],["Consultant, consultante en protection de données personnelles","Numérique et technologies","bac+5","Auditer les traitements","Proposer des mesures"],["Psychologue criminologue","Services, droit, sport et tourisme","bac+5","Évaluer les personnes","Conseiller la justice"],["Auditeur, auditrice (douanes)","Services, droit, sport et tourisme","bac+3","Contrôler les entreprises","Vérifier les déclarations"],["Cibleur, cibleuse","Services, droit, sport et tourisme","bac","Analyser les données des échanges","Repérer les envois suspects"],["Agent chargé des poursuites judiciaires et du contentieux, agente chargée des poursuites judiciaires et du contentieux","Services, droit, sport et tourisme","bac+3","Préparer les poursuites","Suivre les procédures"],["Réceptionniste","Services, droit, sport et tourisme","bac","Accueillir les clients","Gérer les réservations"],["Sommelier, sommelière","Services, droit, sport et tourisme","cap","Choisir les vins","Conseiller les clients"],["Gouvernant, gouvernante","Services, droit, sport et tourisme","bac","Organiser le ménage des chambres","Encadrer l’équipe"],["Accompagnateur, accompagnatrice de voyages","Services, droit, sport et tourisme","bac+2","Accueillir le groupe","Veiller au bon déroulement"],["Ingénieur technico-commercial, ingénieure technico-commerciale","Commerce et gestion","bac+5","Analyser les besoins techniques","Proposer une solution"],["Conseiller, conseillère microcrédit","Commerce et gestion","bac+2","Étudier le projet","Évaluer la capacité de remboursement"],["Conseiller, conseillère en fusion-acquisition","Commerce et gestion","bac+5","Analyser les entreprises","Évaluer leur valeur"],["Traiteur organisateur de réception, traiteuse organisatrice de réception","Artisanat et création","cap","Élaborer le menu","Préparer les plats"],["Vendeur, vendeuse d'articles de sport","Commerce et gestion","bac","Conseiller selon la pratique","Présenter les produits"],["Barman, barmaid","Services, droit, sport et tourisme","cap","Préparer les boissons","Accueillir les clients"],["Marchandiseur, marchandiseuse","Commerce et gestion","bac+2","Mettre en place les produits","Vérifier les prix"],["Caissier, caissière","Commerce et gestion","cap","Enregistrer les achats","Encaisser"],["Gestionnaire de patrimoine","Commerce et gestion","bac+5","Faire le bilan du client","Proposer des placements"],["Inspecteur, inspectrice de banque","Commerce et gestion","bac+5","Contrôler les agences","Vérifier les procédures"],["Agent immobilier, agente immobilière","Commerce et gestion","bac+2","Estimer les biens","Faire visiter"],["Guichetier, guichetière","Commerce et gestion","bac+2","Accueillir les clients","Réaliser les opérations"],["Gérant, gérante de restauration collective","Services, droit, sport et tourisme","cap","Planifier les menus","Encadrer l’équipe"],["Hôte, hôtesse d'accueil","Services, droit, sport et tourisme","bac","Accueillir les visiteurs","Orienter et renseigner"],["Chef, cheffe de rayon","Commerce et gestion","bac+2","Gérer l’assortiment","Encadrer l’équipe"],["Étalagiste","Commerce et gestion","bac","Imaginer la vitrine","Choisir couleurs et objets"],["Vendeur-magasinier, vendeuse-magasinière en fournitures automobiles","Commerce et gestion","cap","Identifier la pièce","Conseiller le client"],["Expert, experte en assurances","Commerce et gestion","bac+2","Examiner les dégâts","Évaluer le montant"],["Salesman (vendeur salle de marché), salesman (vendeuse salle de marché)","Commerce et gestion","bac+5","Suivre les marchés","Proposer des produits financiers"],["Yield manager (gestionnaire de rendement)","Commerce et gestion","bac+2","Analyser la demande","Ajuster les prix"],["Responsable e-CRM (gestion de la relation client digitale)","Commerce et gestion","bac+5","Analyser les données clients","Concevoir des campagnes"],["Administrateur, administratrice de biens","Commerce et gestion","bac+2","Gérer les locations","Encaisser les loyers"],["Agent général d'assurances, agente générale d'assurances","Commerce et gestion","bac+2","Conseiller les clients","Proposer des contrats"],["Directeur, directrice d'office de tourisme","Services, droit, sport et tourisme","bac+5","Définir la stratégie touristique","Encadrer l’équipe"],["Conseiller, conseillère en séjour","Services, droit, sport et tourisme","bac+2","Accueillir les visiteurs","Conseiller sorties et visites"],["Commercial, commerciale export","Commerce et gestion","bac+2","Prospecter à l’étranger","Négocier les contrats"],["Consultant, consultante","Commerce et gestion","bac+5","Analyser la situation","Proposer des solutions"],["Expert immobilier, experte immobilière","Commerce et gestion","bac+5","Visiter le bien","Analyser le marché"],["Souscripteur, souscriptrice","Commerce et gestion","bac+5","Analyser le risque","Fixer les conditions du contrat"],["Chargé, chargée de référencement Web","Numérique et technologies","bac+3","Analyser les mots-clés","Optimiser le site"],["Personnel de hall d'hôtel de luxe","Services, droit, sport et tourisme","cap","Accueillir les clients","Gérer bagages et voitures"],["Femme, valet de chambre","Services, droit, sport et tourisme","cap","Nettoyer et préparer les chambres","Changer le linge"],["Serveur, serveuse en restauration (restaurant, café-bar-brasserie)","Services, droit, sport et tourisme","cap","Accueillir les clients","Prendre les commandes"],["Chef, cheffe des ventes","Commerce et gestion","bac+2","Fixer les objectifs","Animer l’équipe commerciale"],["Responsable du service après-vente","Commerce et gestion","bac","Organiser les réparations","Traiter les réclamations"],["Vendeur, vendeuse en micro-informatique et multimédia","Commerce et gestion","bac","Conseiller selon l’usage","Présenter les appareils"],["Agent, agente d'escale et relation client","Services, droit, sport et tourisme","bac+1","Enregistrer les passagers","Gérer l’embarquement"],["Collecteur, collectrice de fonds","Commerce et gestion","bac+5","Préparer les campagnes de dons","Contacter les donateurs"],["Responsable achats en chimie","Commerce et gestion","bac+3","Choisir les fournisseurs","Négocier les prix"],["Maître, maîtresse d'hôtel","Services, droit, sport et tourisme","bac","Accueillir et placer les clients","Diriger le service en salle"],["Employé, employée de restaurant (restauration collective)","Services, droit, sport et tourisme","cap","Préparer les plats simples","Servir les repas"],["Responsable de la promotion des ventes","Commerce et gestion","bac+2","Imaginer les opérations promotionnelles","Coordonner les magasins"],["Gérant, gérante de portefeuille","Commerce et gestion","bac+5","Analyser les marchés","Choisir les placements"],["Analyste de crédit","Commerce et gestion","bac+5","Étudier les demandes de prêt","Évaluer le risque"],["Chargé, chargée de clientèle banque","Commerce et gestion","bac+2","Conseiller les clients","Proposer des produits"],["Chef, cheffe de produit touristique","Services, droit, sport et tourisme","bac+5","Concevoir des séjours","Choisir les prestataires"],["Trader (opérateur de marché), trader (opératrice de marché)","Commerce et gestion","bac+5","Suivre les marchés","Acheter et vendre"],["Responsable du back-office (service d'appui)","Commerce et gestion","bac+5","Contrôler les opérations","Encadrer l’équipe"],["Conseiller, conseillère relation client à distance","Commerce et gestion","cap","Répondre aux appels et messages","Trouver une solution"],["Syndic de copropriété","Commerce et gestion","bac+2","Gérer l’immeuble","Organiser l’assemblée générale"],["Vendeur, vendeuse en animalerie","Commerce et gestion","bac","Soigner les animaux du magasin","Conseiller les clients"],["Animateur, animatrice de tourisme","Services, droit, sport et tourisme","bac","Préparer les animations","Animer jeux et soirées"],["Directeur, directrice d'agences de voyages","Services, droit, sport et tourisme","bac+2","Encadrer les agences","Développer les ventes"],["Gestionnaire actif","Commerce et gestion","bac+5","Analyser les entreprises","Construire le portefeuille"],["Responsable des produits structurés actions","Commerce et gestion","bac+5","Concevoir les produits","Calculer les risques"],["Responsable e-commerce","Commerce et gestion","bac+5","Piloter le site de vente","Animer les promotions"],["Vendeur spécialisé en bricolage, vendeuse spécialisée en bricolage","Commerce et gestion","bac","Conseiller sur les travaux","Présenter les outils et matériaux"],["Gestionnaire de contrats d'assurance","Commerce et gestion","bac+2","Créer et modifier les contrats","Répondre aux clients"],["Conseiller, conseillère en assurances","Commerce et gestion","bac+2","Analyser les besoins","Proposer des garanties"],["Courtier, courtière","Commerce et gestion","bac+2","Comparer les offres","Négocier pour le client"],["E-merchandiser (marchandiseur en mode), e-merchandiseuse","Commerce et gestion","bac+5","Mettre en valeur les produits en ligne","Organiser les pages"],["Kiosquier, kiosquière","Commerce et gestion","bac","Réceptionner journaux et magazines","Mettre en place l’étalage"],["Gardien, gardienne de refuge de montagne","Agriculture et nature","bac+2","Accueillir les randonneurs","Préparer les repas"],["Chef, cheffe de rang","Services, droit, sport et tourisme","cap","Accueillir les clients","Prendre les commandes"],["Chef, cheffe de partie","Services, droit, sport et tourisme","cap","Préparer son poste","Cuisiner une partie du menu"],["Commis, commise de cuisine","Services, droit, sport et tourisme","cap","Éplucher et découper","Préparer les ingrédients"],["Employé polyvalent en restauration rapide, employée polyvalente en restauration rapide","Services, droit, sport et tourisme","cap","Préparer les commandes","Servir les clients"],["Responsable des achats","Commerce et gestion","bac+5","Choisir les fournisseurs","Négocier les contrats"],["Spécialiste pricing (tarification)","Commerce et gestion","bac+5","Analyser les prix du marché","Calculer les marges"],["Commercial itinérant, commerciale itinérante","Commerce et gestion","bac","Organiser ses tournées","Rencontrer les clients"],["Commercial, commerciale sédentaire","Commerce et gestion","bac","Répondre aux demandes","Établir les devis"],["Manager opérationnel en restauration rapide, manageuse opérationnelle en restauration rapide","Services, droit, sport et tourisme","bac+2","Organiser les équipes","Garantir qualité et rapidité"],["Acheteur, acheteuse (mode)","Commerce et gestion","bac+3","Repérer les tendances","Choisir les produits"],["Demand planner (prévisionniste des ventes)","Commerce et gestion","bac+5","Analyser les ventes passées","Prévoir la demande"],["Développeur foncier, développeuse foncière","Commerce et gestion","bac+5","Rechercher des terrains","Négocier avec les propriétaires"],["Responsable marketing sportif","Commerce et gestion","bac+5","Développer l’image du club ou de la marque","Trouver des partenaires"],["Responsable marketing (mercatique) (mode)","Commerce et gestion","bac+5","Analyser le marché","Définir l’offre"],["Vendeur, vendeuse de matériel médical, paramédical","Commerce et gestion","cap","Conseiller les patients et soignants","Présenter le matériel"],["Commercial, commerciale (relation clientèle et réseaux)","Commerce et gestion","bac+5","Prospecter de nouveaux clients","Présenter l’offre"],["Ingénieur financier, ingénieure financière","Commerce et gestion","bac+5","Modéliser des produits financiers","Mesurer les risques"]]};
/* One destination per published experience; preview and production never share progress. */
const liensContenus=(()=>{
 const root="/maquette-parcours";
 const slug=id=>typeof id==="string"&&/^[a-z0-9][a-z0-9-]{0,100}$/.test(id);
 const local={
  "lab:cercle":"/labo-cercle","lab:atomes":"/labo-atomes","lab:titrage":"/labo-titrage",
  "lab:business-plan":"/labo-business-plan", "lab:quantique":"/labo-quantique", "lab:marche-ses":"/labo-marche-ses", "lab:systeme-solaire":"/labo-systeme-solaire", "lab:remediation-tdah":"/labo-remediation-tdah",
  "jeu:2048":"/jouer-2048","jeu:sudoku":"/jouer-sudoku",
  "jeu:belote":"/jouer-belote","jeu:demineur":"/jouer-demineur","jeu:echecs":"/jouer-echecs",
  "jeu:mots-croises":"/jouer-mots-croises","jeu:mots-fleches":"/jouer-mots-fleches","jeu:pendu":"/jouer-pendu",
  "jeu:poker-texas-holdem":"/jouer-poker-texas-holdem"
 };
 const gameLabels={"2048":"2048","Belote":"belote","Démineur":"demineur","Échecs":"echecs","Mots croisés":"mots-croises","Mots fléchés":"mots-fleches","Le pendu":"pendu","Poker Texas Hold'em":"poker-texas-holdem","Sudoku":"sudoku"};
 function gameId(label){return Object.hasOwn(gameLabels,label)?gameLabels[label]:null;}
 function notion(id){return slug(id)?root+"/parcours?notion="+encodeURIComponent(id):root+"/parcours#notions";}
 function experience(kind,row,from){
  const key=kind+":"+row.id;
  if(Object.hasOwn(local,key))return {href:root+local[key]+(slug(from)?"?notion="+encodeURIComponent(from):""),local:true};
  return null;
 }
 return {root,notion,experience,slug,gameId};
})();
const jobs = {
 arch: {title:"Architecture", icon:"◭", line:"Plans, angles et mesures", goal:"Dessiner un abri à l’échelle", why:"Tu relies l’inclinaison d’un toit à sa hauteur, puis tu reportes les mesures sur un plan.", lab:"Incliner un toit", label:"Angle du toit", unit:"°", min:15,max:60,initial:30, domain:"Géométrie · Technologie", starter:"À quoi sert la pente d’un toit ?", gesture:"Sur une base de 4 m, augmente l’angle et observe la hauteur.", clue:"Plus la pente est forte, plus la hauteur monte pour une base fixe. Sur une base de 4 m, compare 30° et 45° avant de passer au plan.",
 college:[["Angles et inclinaison","Manipuler",5],["Lire un plan à l’échelle","Observer",12],["Comparer deux toits","Vérifier",8]], lycee:[["Tangente et inclinaison","Manipuler",8],["Hauteur et contraintes de plan","Observer",16],["Justifier le choix d’une pente","Vérifier",10]], task:"Dessine deux toits pour la même base. Compare leurs hauteurs et explique ton choix.", horizon:"Assembler un plan coté"},
 weather: {title:"Météorologie", icon:"◉", line:"Courbes, données et incertitude", goal:"Préparer un bulletin météo", why:"Tu lis l’évolution d’une mesure, repères les écarts et expliques ce que les données permettent vraiment de dire.", lab:"Lire une série de températures", label:"Heure de la mesure", unit:" h", min:0,max:23,initial:14,domain:"Sciences · Statistiques", starter:"Comment résumer une journée de températures ?", gesture:"Déplace l’heure pour repérer les moments frais ou chauds.", clue:"Le maximum et le minimum donnent deux repères. Compare aussi la forme de la courbe : une seule valeur ne décrit pas la journée.",
 college:[["Lire les axes d’un graphique","Manipuler",5],["Comparer minimum et maximum","Observer",10],["Expliquer une variation","Vérifier",8]], lycee:[["Lire et interpoler une série","Manipuler",8],["Calculer et commenter une dispersion","Observer",15],["Rédiger un bulletin avec ses limites","Vérifier",10]], task:"Rédige trois lignes pour décrire la journée. Cite deux valeurs et une limite de ton observation.", horizon:"Produire un bulletin argumenté"},
 dev: {title:"Développement de jeux",icon:"✚",line:"Repères, vitesse et logique",goal:"Fabriquer un déplacement de jeu",why:"Tu associes un geste de joueur à un calcul, puis tu règles la vitesse pour que le mouvement reste lisible.",lab:"Régler la vitesse d’un personnage",label:"Vitesse par image",unit:" px",min:1,max:12,initial:5,domain:"Maths · Numérique",starter:"Comment déplacer un personnage sans à-coups ?",gesture:"Teste la distance parcourue après six images à vitesse constante.",clue:"Pour avancer régulièrement, ajoute le même déplacement à chaque image. À 5 px par image, six images donnent 30 px.",
 college:[["Se repérer sur une grille","Manipuler",5],["Décrire un déplacement régulier","Observer",12],["Tester une règle de mouvement","Vérifier",8]],lycee:[["Décomposer un vecteur déplacement","Manipuler",8],["Relier vitesse, durée et distance","Observer",15],["Vérifier une trajectoire simulée","Vérifier",10]],task:"Choisis deux vitesses et explique laquelle convient le mieux à une action précise.",horizon:"Définir une règle de déplacement"},
 libre: {title:"Découverte libre",icon:"◇",line:"Mettre une notion à l’épreuve",goal:"Explorer des notions sans métier",why:"Tu choisis des activités générales selon ton niveau, sans modifier ce que tu as déjà commencé.",lab:"Faire tourner un point",label:"Angle du point",unit:"°",min:0,max:360,initial:45,domain:"Géométrie · Mesures",starter:"Quel lien entre un angle et une position ?",gesture:"Fais tourner le point et observe sa position sur le cercle.",clue:"L’angle décrit une rotation. À 90°, le point est en haut ; à 180°, il est à gauche. Compare ces positions avant de regarder les nombres.",
 college:[["Reconnaître les angles usuels","Manipuler",5],["Lire une position dans un repère","Observer",10],["Expliquer une rotation","Vérifier",8]],lycee:[["Explorer le cercle trigonométrique","Manipuler",8],["Relier coordonnées et angle","Observer",15],["Comparer sinus et cosinus","Vérifier",10]],task:"Choisis deux angles et explique comment la position du point change.",horizon:"Relier une figure à ses mesures"}
};
/* Ten fictitious, editorially written conversations for the private prototype. */
const demoDiscussions=(()=>{
 const action=(author,text)=>({type:"agent",author,text});
 const question=(author,text)=>({type:"user",author,text});
 const make=(id,title,kind,days,participants,summary,turns)=>({
  id:"exemple-discussion-"+id,title,kind,days,participants,summary,turns
 });
 return {
  eleve:[
   make("e-triangle","Le triangle 6–8 : pourquoi l’hypoténuse vaut 10 ?","Profs",0,["Camille","Prof de maths","Lia"],
    "On commence par identifier l’hypoténuse. Pour les côtés perpendiculaires 6 et 8 cm, on calcule 36 + 64 = 100, puis √100 = 10 cm.",[
    question("Camille","Je trouve 100. Est-ce que le troisième côté mesure 100 cm ?"),
    action("Prof de maths","100 cm² est le carré de la longueur cherchée, pas la longueur. La longueur de l’hypoténuse est donc √100 = 10 cm."),
    question("Camille","Comment savoir quel côté je dois chercher ?"),
    action("Lia","Sur ton dessin, repère l’angle droit. L’hypoténuse est le côté en face : c’est lui que tu isoles dans ce calcul.")
   ]),
   make("e-meteo","Une station météo, trois relevés","Groupes",1,["Groupe Sciences 4e","Prof de sciences","Lia"],
    "Le groupe affiche heure, température et unité dans un tableau. Trois mesures ne suffisent pas à repérer le vrai maximum de la journée.",[
    question("Groupe Sciences 4e","On a mesuré 19 °C à 8 h, 27 °C à midi et 23 °C à 16 h. On écrit que le maximum est à midi ?"),
    action("Prof de sciences","Écrivez plutôt : le relevé le plus élevé est 27 °C à midi. On n’a pas mesuré la température aux autres heures."),
    action("Lia","Dans le tableau, garde l’heure et l’unité. Dans le bilan, précise qu’il y a trois relevés : c’est la limite de votre conclusion.")
   ]),
   make("e-orientation","J’aime les plans : quel métier explorer ?","Conseillers",3,["Camille","Conseiller d’orientation","Lia"],
    "Camille compare le travail d’un architecte et celui d’un géomètre. L’essai consiste à tracer un plan à l’échelle et à relever trois mesures, sans choisir un métier tout de suite.",[
    question("Camille","J’aime dessiner des plans mais aussi mesurer sur le terrain. Comment choisir ?"),
    action("Conseiller d’orientation","Essaie deux gestes : dessiner une petite pièce à l’échelle, puis relever ses dimensions pour vérifier ton plan. Note lequel tu as envie de refaire."),
    question("Camille","Je dois déjà choisir une voie ?"),
    action("Lia","Non. Garde un exemple de chaque geste dans ton cahier. Le but ici est de mieux connaître tes préférences.")
   ]),
   make("e-fractions","Pourquoi 3/4 est plus grand que 2/3 ?","Lia",4,["Camille","Lia"],
    "Ramener les fractions au même dénominateur donne 9/12 et 8/12. On compare donc des parts de même taille.",[
    question("Camille","J’ai l’impression que le 4 rend forcément les parts plus petites."),
    action("Lia","Une part sur quatre est bien plus petite qu’une part sur trois si le tout est identique. Mais tu compares trois parts à deux. Découpe les deux rectangles en douze parts : 3/4 = 9/12 et 2/3 = 8/12.")
   ])
  ],
  parent:[
   make("p-revision","Réviser 15 minutes sans faire à sa place","Conseillers",0,["Parent de Camille","Conseiller méthodologie","Lia"],
    "Une séance courte : Camille choisit un exemple, explique sa démarche et indique le point à reprendre. Le parent écoute et pose une question plutôt que de corriger à sa place.",[
    question("Parent de Camille","Nous avons 15 minutes avant le dîner. Comment l’aider à revoir les fractions ?"),
    action("Conseiller méthodologie","Demande d’abord à Camille de choisir un exemple. Laisse quelques minutes de recherche sans l’interrompre, puis demande : pourquoi as-tu choisi cette méthode ?"),
    action("Lia","Pour finir, notez une seule chose à reprendre demain. Pas besoin de terminer toute la fiche ce soir.")
   ]),
   make("p-famille","Deux travaux à rendre : établir une priorité","Groupes",2,["Groupe Famille","Conseillère pédagogique","Lia"],
    "Le travail en retard passe avant l’activité familiale facultative. Les dates et l’origine des devoirs restent distinctes.",[
    question("Groupe Famille","Il y a une lecture en retard et un relevé de pluie à commencer. Par quoi démarrer ?"),
    action("Conseillère pédagogique","Commencer par lire la partie déjà attendue. Pour le relevé, fixer ensuite trois moments possibles sans que cela repousse le travail de classe."),
    action("Lia","Dans la vue Famille, vérifiez l’échéance et le statut de chaque travail séparément.")
   ])
  ],
  prof:[
   make("t-groupes","4e B : organiser une reprise de Pythagore","Groupes",1,["Groupe Équipe pédagogique","Prof de maths","Conseiller méthodologie","Lia"],
    "Deux besoins sont distingués : repérer l’hypoténuse, puis rédiger la justification. Une figure à annoter et un court énoncé permettent d’observer ces compétences séparément.",[
    question("Groupe Équipe pédagogique","Les résultats vont de 5/10 à 9/10. Que travailler pendant la reprise ?"),
    action("Prof de maths","Faire annoter une figure avant tout calcul. Certains élèves raisonnent bien mais choisissent le mauvais côté."),
    action("Conseiller méthodologie","Sépare le repérage et la rédaction en deux temps. Prévois une phrase-cadre pour ceux qui en ont besoin."),
    action("Lia","Bilan proposé : chaque élève indique le côté recherché et justifie en une phrase comment il l’a identifié.")
   ]),
   make("t-techno","Plans à l’échelle : une activité Maths–Techno","Profs",4,["Mme Rivière","Prof de technologie","Prof de maths"],
    "Les élèves relèvent une mesure, dessinent le plan au 1:50 et retrouvent une longueur réelle à partir de la mesure sur le plan.",[
    question("Mme Rivière","Peut-on préparer une activité commune sur les plans à l’échelle ?"),
    action("Prof de technologie","Partons d’un plan d’abri simple : une largeur réelle de 4 m devient 8 cm sur un plan au 1:50."),
    action("Prof de maths","On demandera aussi le calcul inverse, en gardant la même unité de chaque côté avant de convertir.")
   ])
  ],
  solo:[
   make("s-meteo","Rédiger un bulletin à partir d’une seule station","Profs",1,["Robin","Prof de sciences","Lia"],
    "Robin présente d’abord le lieu, la journée et les valeurs observées. Le bulletin ne généralise pas les mesures locales à tout le territoire.",[
    question("Robin","Puis-je dire qu’il a fait chaud partout si ma station a mesuré 28 °C ?"),
    action("Prof de sciences","Non. Une station te renseigne sur son emplacement et le moment du relevé. Compare plusieurs stations si tu veux parler d’une zone plus large."),
    action("Lia","Exemple de formulation : « À notre station, le relevé de 14 h indique 28 °C. Nous n’avons pas de mesure pour les autres secteurs. »")
   ]),
   make("s-orientation","Des données météo aux métiers de l’environnement","Conseillers",5,["Robin","Conseillère d’orientation","Lia"],
    "Pour comparer deux métiers, Robin essaie de commenter un graphique météo puis de rédiger un conseil pour un public non spécialiste.",[
    question("Robin","J’aime lire les données et les raconter. Quel essai pourrait m’aider à choisir une piste ?"),
    action("Conseillère d’orientation","Essaie de commenter une petite série météo pour un autre élève. Compare ensuite ce que tu as préféré : vérifier les chiffres ou rendre l’explication claire."),
    action("Lia","Tu peux garder les deux traces dans ton cahier. Cela te servira à comparer des métiers sans figer ton parcours.")
   ])
  ]
 };
})();
/* Scenario only. No account identifiers, server state, or actual personal data. */
const demoPersonas=(()=> {
 const key="kermiclab:maquette-parcours-v1";
 const meta={
   eleve:{name:"Camille",label:"Élève de 4e",context:"Camille est en 4e B. La famille et le professeur lui donnent des travaux distincts."},
   parent:{name:"Parent de Camille",label:"Famille",context:"Un enfant rattaché : Camille, 4e B. Le parent voit le suivi des devoirs, pas le cahier ou les discussions privées."},
   prof:{name:"Mme Rivière",label:"Professeure de maths",context:"4e B, 4 élèves fictifs. L’espace professeur n’affiche que le travail de cette classe."},
   solo:{name:"Robin",label:"Exploration autonome · lycée",context:"Robin explore la météorologie en autonomie. Aucun parent, professeur ou devoir imposé."}
 };
 const roster=[["Camille","Évaluation Pythagore : 8/10 · Fractions à rendre"],["Noa","Évaluation Pythagore : 9/10 · À l’aise sur la justification"],["Sacha","Évaluation Pythagore : 5/10 · Revoir l’hypoténuse"],["Charlie","Évaluation Pythagore : pas encore rendue"]];
 const date=(day=0,base=new Date())=>{const d=new Date(base);d.setDate(d.getDate()+day);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");};
 const mission=(id,origin,title,end,status,extra={})=>({id,origin,title,end,status,...extra});
 const examples=()=>[
  mission("famille-base","famille","Relire les unités de mesure",date(-2),"done",{subject:"Sciences",kind:"Révision",doneOn:date(-3)}),
  mission("famille-lecture","famille","Lire le chapitre sur la digestion",date(-1),"todo",{subject:"SVT",kind:"Lecture"}),
  mission("famille-pluie","famille","Tenir un relevé de pluie pendant trois jours",date(4),"todo",{subject:"Sciences",kind:"Observation"}),
  mission("classe-pythagore","enseigner","Évaluation : théorème de Pythagore",date(-3),"done",{subject:"Maths",kind:"Évaluation",score:8,total:10,doneOn:date(-3)}),
  mission("classe-base","enseigner","Comparer deux triangles",date(2),"todo",{subject:"Maths",kind:"Devoir"}),
  mission("classe-fractions","enseigner","Comparer et ranger des fractions",date(5),"todo",{subject:"Maths",kind:"Devoir"}),
  mission("classe-reperage","enseigner","Repérer les points d’une figure",date(-8),"archive",{subject:"Maths",kind:"Activité"})
 ];
 const storyMeta={title:"De Pythagore au plan d’un meuble",child:"Camille",className:"4e B",teacher:"Mme Rivière",
  evalId:"classe-pythagore", homeId:"famille-diagonale", followId:"classe-base"};
 function ensureStory(data){
  if(data.storySeed===1)return;
  if(!data.missions.some(m=>m.id===storyMeta.homeId))data.missions.push(mission(storyMeta.homeId,"famille","Mesurer la diagonale d’un meuble",date(2),"todo",{subject:"Maths à la maison",kind:"Entraînement"}));
  data.storySeed=1;
 }
 function story(s){
  if(!["eleve","parent","prof"].includes(s.role))return null;
  const byId=id=>s.missions.find(m=>m.id===id);
  return {...storyMeta,evaluation:byId(storyMeta.evalId),home:byId(storyMeta.homeId),followUp:byId(storyMeta.followId)};
 }
 const fil=(id,title,question,answer,context)=>[{id,title,turns:[
   {type:"user",author:"Toi",text:question},
   {type:"agent",author:"Lia (simulé)",text:answer,context}
 ]}];
 const apt=(title,offset,time,job)=>({title,slot:date(offset)+" · "+time,job});
 function seed(role){
  const common={job:"arch",level:"college",completed:{},appointments:[],notes:{},favs:[],threads:[],agendaGoal:90};
  const items={
    eleve:{completed:{"arch:college":[0],"libre:college":[0,1]},appointments:[apt("Lire un plan à l’échelle",1,"17:15","Architecture"),apt("Correction Pythagore",3,"18:00","Maths")],notes:{"arch:college":"Avec une base de 4 m, un toit à 45° monte plus haut qu’à 30°. Je vérifierai avec le plan à l’échelle."},threads:fil("cam-toit","Pente et hauteur du toit","Si je relève le toit, que devient sa hauteur ?","Pour la même base au sol, la hauteur augmente. Essaie 30° puis 45° et compare.", "arch")},
    parent:{job:"libre",appointments:[apt("Faire le point sur les lectures avec Camille",2,"18:30","Famille")],threads:fil("par-devoir","Préparer une courte séance","Comment organiser 15 minutes de révision ?","Choisis une seule notion, prévois un exemple et termine en demandant à Camille d’expliquer sa démarche.",null)},
    prof:{job:"arch",appointments:[apt("Retour collectif sur Pythagore",3,"10:00","4e B · Maths")],threads:fil("pro-plans","Une activité sur les plans","Comment faire travailler l’échelle avec la 4e B ?","Propose deux plans du même abri et demande aux élèves de retrouver une longueur réelle.", "arch")},
    solo:{job:"weather",level:"lycee",completed:{"weather:lycee":[0,1]},appointments:[apt("Rédiger un bulletin avec ses limites",1,"16:45","Météorologie")],notes:{"weather:lycee":"Une seule station ne décrit pas tout un territoire. Je précise le lieu et l’heure de mes mesures."},threads:fil("solo-meteo","Variations de température","Un pic de température suffit-il à décrire la journée ?","Non. Compare le minimum, le maximum et la variation sur toute la journée.", "weather")}
  };
  return {...common,...items[role]};
 }
 const keys=Object.keys(seed("eleve"));
 const validRole=r=>Object.hasOwn(meta,r)?r:"eleve";
 const read=()=>{try{return JSON.parse(sessionStorage.getItem(key)||"null");}catch{return null;}};
 const write=o=>{try{sessionStorage.setItem(key,JSON.stringify(o));}catch{/* stockage bloqué */}};
 let envelope;
 function hydrate(){
  if(envelope)return;
  const old=read(), role=validRole(old?.role);
  const profiles=Object.fromEntries(Object.keys(meta).map(p=>[p,seed(p)]));
  if(old?.version===2&&old.profiles){
   for(const p of Object.keys(meta))profiles[p]={...profiles[p],...(old.profiles[p]||{})};
   envelope={version:2,role,profiles,missions:Array.isArray(old.missions)?old.missions:examples()};
  }else{
   if(old?.job){
    for(const k of keys){
     const x=old[k], blank=x===null||x===undefined||(typeof x==="object"&&!Object.keys(x).length);
     if(!blank&&!(k==="job"&&x==="arch")&&!(k==="level"&&x==="college"))profiles[role][k]=x;
    }
   }
   const missions=examples();
   for(const m of Array.isArray(old?.missions)?old.missions:[]){
    if(!m||typeof m.id!=="string")continue;
    const known=missions.find(x=>x.id===m.id);
    if(known&&m.status!=="todo")known.status=m.status;
    if(!known)missions.push(m);
   }
   envelope={version:2,role,profiles,missions};
  }
  envelope.discussionSeed=old?.discussionSeed===1?1:0;
  if(!envelope.discussionSeed){
   for(const [p,fixtures] of Object.entries(demoDiscussions)){
    const list=Array.isArray(profiles[p].threads)?profiles[p].threads:[];
    const ids=new Set(list.map(t=>t.id));
    profiles[p].threads=[...list,...fixtures.filter(t=>!ids.has(t.id))];
   }
   envelope.discussionSeed=1;
  }
  envelope.storySeed=old?.storySeed===1?1:0;
  ensureStory(envelope);
  write(envelope);
 }
 function load(r){hydrate(); const role=validRole(r||envelope.role);return {...envelope.profiles[role],role,missions:envelope.missions};}
 function save(s){hydrate();const role=validRole(s.role);envelope.profiles[role]=Object.fromEntries(keys.map(k=>[k,s[k]]));envelope.role=role;envelope.missions=s.missions;write(envelope);}
 function switchTo(s,r){save(s);const next=load(r);save(next);return next;}
 function reset(){envelope=null;write(null);return load();}
 function viewed(s,scope=s.role){
  if(scope==="solo")return [];
  if(scope==="parent")return s.missions.filter(m=>m.origin==="famille");
  if(scope==="prof")return s.missions.filter(m=>m.origin==="enseigner");
  return s.missions;
 }
 const status=m=>m.status==="todo"&&m.end&&m.end<date()?"late":m.status;
 const label={todo:"À faire",done:"Terminé",archive:"Archivé",late:"En retard"};
 const verdict=m=>label[status(m)]||label.todo;
 const score=m=>m.status==="done"&&Number.isInteger(m.score)&&m.total>0?m.score+"/"+m.total:"";
 return {meta,roster,load,save,switchTo,reset,viewed,status,verdict,score,date,story};
})();
/* Civil dates, independent from UTC offset and daylight saving. */
const agendaCalendar=(()=>{
 const day=(iso)=>{
  if(!/^\d{4}-\d{2}-\d{2}$/.test(iso||""))return null;
  const d=new Date(iso+"T12:00:00Z");
  return Number.isNaN(d.getTime())||d.toISOString().slice(0,10)!==iso?null:d;
 };
 const iso=d=>d.toISOString().slice(0,10);
 const move=(d,n)=>{const x=day(d);x.setUTCDate(x.getUTCDate()+n);return iso(x);};
 const monday=d=>move(d,-((day(d).getUTCDay()+6)%7));
 function month(d,offset=0){
  const x=day(d);x.setUTCDate(1);x.setUTCMonth(x.getUTCMonth()+offset);return iso(x);
 }
 const clock=time=>{if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time||""))return null;const [h,m]=time.split(":").map(Number);return h*60+m;};
 return {day,move,monday,month,clock};
})();

function createRichAgenda(get,{persist=()=>{save();return true;},connected=false}={}){
 const views={kanban:"Kanban",jour:"Jour",semaine:"Semaine",mois:"Mois",liste:"Liste"};
 const categories={parcours:"Parcours",atelier:"Atelier",devoir:"Devoir",revision:"Révision",autre:"Autre"};
 const weekdays=["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"];
 const calendar=agendaCalendar;
 const todayDate=()=>connected?new Intl.DateTimeFormat("sv-SE",{timeZone:"Indian/Reunion",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()):demoPersonas.date();
 const isNotion=s=>typeof s==="string"&&/^[a-z0-9][a-z0-9-]{0,100}$/.test(s);
 const params=new URLSearchParams(location.search);
 const notion=params.get("notion")||"";
 let pref=isNotion(notion)?(params.get("revision")||"").replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,81):"";
 const startingView=()=>{
  const requested=params.get("vue");
  if(Object.hasOwn(views,requested))return requested;
  const scope=connected?"recette:"+recetteConnexion.account:"demo:"+get().role;
  return globalThis.maquetteAccount?.view(scope)||"kanban";
 };
 const requestedDate=params.get("date");
 let view=startingView(),anchor=calendar.day(requestedDate||"")?requestedDate:todayDate(),edit=null,busy=false,jumpToProposal=!!pref,filter="all",remove=null,saveIssue="",markDone=false,restored=null;
 let initialList=true,detailPage=0,latePage=0,unknownPage=0,weeks=[],seek=null,boardFocus="all",openedEvent="",shownItems=[];
 const boardPages={late:0,todo:0,planned:0,done:0};
 const lanes={
  late:["En retard","Travaux dont la date est passée.","Aucune échéance dépassée."],
  todo:["À faire","Travaux à rendre et séances passées à renseigner.","Rien à faire pour cette période."],
  planned:["Planifié","Prochains créneaux réservés dans l’agenda.","Aucun créneau planifié cette semaine."],
  done:["Terminé","Séances faites et travaux déjà remis.","Rien de terminé pour cette période."]
 };
 const weekly=()=>view==="liste"||view==="kanban";
 const resetBoard=()=>{for(const k of Object.keys(boardPages))boardPages[k]=0;};
 const timeFormat=minutes=>String(Math.floor(minutes/60)).padStart(2,"0")+":"+String(minutes%60).padStart(2,"0");
 const finishTime=e=>e.hour&&e.duration?timeFormat(calendar.clock(e.hour)+e.duration):"";
 const timeSpan=e=>e.hour?(finishTime(e)?e.hour+" – "+finishTime(e):e.hour):"";
 const keyOf=e=>e.kind==="seance"?"s-"+e.i:"t-"+e.origin+"-"+e.id;
 const pageSize=8;
 const filters={all:"Tout",seance:"Séances",travail:"Travaux",termine:"Terminés"};
 const profileIntro={
  eleve:"Repère ton prochain créneau et ce qui est à rendre. Garde du temps pour réviser à ton rythme.",
  parent:"Retrouve les échéances et prévois un temps de travail ensemble. Ce que tu planifies ici reste dans ton agenda.",
  prof:"Retrouve les échéances de tes travaux et réserve du temps pour préparer tes séances.",
  solo:"Organise tes séances en autonomie et mesure le temps que tu consacres à tes apprentissages."
 };
 const shortcut=(href,copy,kind="secondary")=>'<a class="'+kind+'" href="'+esc(href)+'">'+esc(copy)+'</a>';
 const action=(code,copy,val="",label="")=>'<button type="button" class="secondary" data-action="'+code+'" data-val="'+esc(val)+'"'+(label?' aria-label="'+esc(label)+'"':'')+'>'+esc(copy)+'</button>';
 const icons={
  clock:'<circle cx="24" cy="24" r="13"/><path d="M24 16v9l6 4"/>',
  work:'<rect x="14" y="12" width="21" height="27" rx="4"/><path d="M19 19h11m-11 5h11m-11 5h8"/>',
  effort:'<path d="M13 31l8-8 6 4 9-12m-5 0h5v5M12 37h25"/>'
 };
 const badge=name=>'<svg class="ag-icon" width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+icons[name]+'</svg>';
 const numLabel=(n,s,p)=>n+" "+(n===1?s:p);
 const notionFor=id=>path+"/parcours?notion="+encodeURIComponent(id);
 const programmeURL=id=>path+"/programme-3e?bloc="+encodeURIComponent(id);
 function workLink(e,small=false){
  const child=model().role==="eleve";
  const ep=e.origin==="enseigner"?"professeur":"famille";
  const target=child?(connected&&/^[0-9a-f-]{36}$/i.test(e.id||"")?path+"/bureau?travail="+encodeURIComponent(e.id)+"&origine="+ep+"#bureau-travaux":path+"/famille"):path+"/"+workPage();
  return shortcut(target,small?"Voir le travail":"Ouvrir "+(child?"ce travail":"le suivi"));
 }
 const validInt=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
 const enMinutes=n=>{if(n<60)return n+" min";return Math.floor(n/60)+" h"+(n%60?" "+String(n%60).padStart(2,"0"):"");};
 const dateMonth=d=>new Intl.DateTimeFormat("fr-FR",{month:"long",year:"numeric",timeZone:"UTC"}).format(calendar.day(d));
 const focus=id=>document.getElementById(id)?.focus();
 const take=id=>document.getElementById(id)?.value;
 const model=()=>get();
 const dayControl=(d,label,attrs="")=>'<button type="button" class="ag-day-control" data-ag-day="'+esc(d)+'" '+attrs+'>'+label+'</button>';
 const weekLabel=(a,b)=>{
  const short=new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"long",timeZone:"UTC"});
  const full=new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
  const start=a.slice(0,7)===b.slice(0,7)?String(Number(a.slice(8))):a.slice(0,4)===b.slice(0,4)?short.format(calendar.day(a)):full.format(calendar.day(a));
  return "Du "+start+" au "+full.format(calendar.day(b));
 };
 const oneDay=(day)=>new Intl.DateTimeFormat("fr-FR",{weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(calendar.day(day));
 function range(){
  if(view==="jour")return [anchor,anchor];
  if(weekly()||view==="semaine"){const start=calendar.monday(anchor);return [start,calendar.move(start,6)];}
  return [calendar.month(anchor),calendar.move(calendar.month(anchor,1),-1)];
 }
 function label(){
  if(view==="jour")return oneDay(anchor);
  if(weekly()||view==="semaine")return weekLabel(...range());
  return dateMonth(anchor);
 }
 function prepareWeeks(dated,today){
  const current=calendar.monday(today);
  const eventWeeks=dated.filter(e=>e.day).map(e=>calendar.monday(e.day));
  if(initialList){
   initialList=false;
   const near=dated.find(e=>e.day>=today);
   if(near&&weekly()&&!jumpToProposal&&!requestedDate&&!eventWeeks.includes(current))anchor=near.day;
  }
  weeks=[...new Set([current,calendar.monday(anchor),...eventWeeks])].sort();
 }
 function pagination(total,index,key,name){
  const size=Math.max(1,Math.ceil(total/pageSize));
  if(size===1)return "";
  return '<nav class="ag-entry-pager" aria-label="'+esc(name)+'">'+periodButton("ag-slice", "Page précédente", "‹", key+":-1",index===0)+
  '<span id="ag-page-'+key+'" tabindex="-1">Page '+(index+1)+' sur '+size+' · '+(index*pageSize+1)+' à '+Math.min(total,(index+1)*pageSize)+' sur '+total+'</span>'+
  periodButton("ag-slice","Page suivante","›",key+":1",index===size-1)+'</nav>';
 }
 function periodButton(code,label,arrow,val="",disabled=false){
  return '<button type="button" class="secondary ag-period-button" data-action="'+code+'" data-val="'+esc(val)+'"'+(disabled?' disabled':'')+'><span aria-hidden="true">'+arrow+'</span><span>'+esc(label)+'</span></button>';
 }
 const pageIndex=(index,total)=>Math.min(Math.max(0,index),Math.max(0,Math.ceil(total/pageSize)-1));
 function slice(items,key){
  const total=items.length;
  if(key==="detail"){detailPage=pageIndex(detailPage,total);return items.slice(detailPage*pageSize,(detailPage+1)*pageSize);}
  if(key==="late"){latePage=pageIndex(latePage,total);return items.slice(latePage*pageSize,(latePage+1)*pageSize);}
  unknownPage=pageIndex(unknownPage,total); return items.slice(unknownPage*pageSize,(unknownPage+1)*pageSize);
 }
 function item(e,late=false){
  const assignment=e.kind==="travail";
  const origin=e.origin==="enseigner"?"Professeur":"Famille";
  const time=assignment?(e.done?"Remis":"À rendre"):timeSpan(e)||"Sans heure";
  const chips=assignment?'<span class="ag-chip ag-chip-work">'+origin+'</span>':`<span class="ag-chip ag-chip-session">${esc(categories[e.category]||"Séance")}</span>`;
  const status=late?"En retard":e.done?(assignment?"Remis":"Faite"):assignment?e.workKind||"À faire":"Prévue";
  const copy=assignment?e.workKind||"Travail donné":[e.detail,e.duration?enMinutes(e.duration)+" prévues":"Durée non renseignée",e.done&&e.actual?enMinutes(e.actual)+" réalisées":""].filter(Boolean).join(" · ");
  const sessionLinks=e.programme?shortcut(programmeURL(e.programme),"Ouvrir cette étape"):(isNotion(e.notion)?shortcut(notionFor(e.notion),"Ouvrir la notion"):"")+
    action("ag-edit","Modifier",e.i,"Modifier : "+e.title)+(!e.done?action("ag-finish","Marquer faite",e.i,"Marquer faite : "+e.title):"")+
    action("ag-delete","Retirer la séance",e.i,"Retirer : "+e.title);
  const links=assignment?workLink(e,true):sessionLinks;
  const confirm=!assignment&&remove===e.i?'<div class="ag-remove" role="group" aria-label="Confirmer le retrait"><p>Retirer cette séance de ton agenda ?</p>'+actions(action("ag-confirm-delete","Confirmer le retrait",e.i)+action("ag-abort-delete","Garder la séance",e.i))+'</div>':"";
  return '<article class="module-row ag-event'+(late?' ag-event-late':'')+'" data-ag-entry="'+esc(keyOf(e))+'"><div class="ag-event-time">'+esc(time)+'</div><div class="ag-event-in"><div class="ag-event-meta">'+chips+'<span class="ag-chip'+(late?' ag-chip-late':e.done?' ag-chip-done':'')+'">'+esc(status)+'</span></div><h4 tabindex="-1">'+esc(e.title)+'</h4><p>'+esc(copy)+'</p><div class="ag-event-actions">'+links+'</div>'+confirm+'</div></article>';
 }
 function programmeTimeOverlap(bloc,start,duration){
  const at=calendar.clock(bloc.heure);
  return at!==null&&at<start+duration&&at+bloc.minutes>start;
 }
 function dayItems(day,items){return items.filter(x=>x.day===day);}
 function dayDetail(day,items){
  const entries=dayItems(day,items), d=calendar.day(day);
  const short=new Intl.DateTimeFormat("fr-FR",{weekday:"long",month:"long",timeZone:"UTC"}).formatToParts(d);
  const part=k=>short.find(x=>x.type===k)?.value||"";
  return '<section class="agenda-day"><div class="ag-day-heading"><span class="ag-day-num" aria-hidden="true">'+d.getUTCDate()+'</span><h3><time datetime="'+esc(day)+'" aria-label="'+esc(oneDay(day))+'">'+esc(part("weekday"))+' <span class="ag-day-month">'+esc(part("month"))+'</span></time>'+
   (day===todayDate()?' <span class="ag-chip ag-chip-session">Aujourd’hui</span>':'')+'</h3></div>'+
   (entries.length?entries.map(e=>item(e,e.kind==="travail"&&!e.done&&e.day<todayDate())).join(""):"<p class='mini ag-day-empty'>Rien de prévu pour ce jour.</p>")+'</section>';
 }
 function detail(items){
  const entries=dayItems(anchor,items);
  const grouping=entries.reduce((bins,e)=>{
   const key=e.kind==="travail"?0:!e.hour?1:Number(e.hour.slice(0,2))<12?2:Number(e.hour.slice(0,2))<18?3:4;
   bins[key].push(e);return bins;
  },[[],[],[],[],[]]);
  const order=grouping.flat(), found=openedEvent?order.findIndex(e=>keyOf(e)===openedEvent):-1;
  if(found>=0)detailPage=Math.floor(found/pageSize);
  openedEvent="";
  const visible=new Set(slice(order,"detail").map(keyOf));
  const labels=["Échéances du jour","Sans horaire","Matin","Après-midi","Soir"];
  const heading='<div class="ag-day-detail-head"><div><p class="ag-overline">DÉTAIL DU JOUR</p><h3 id="ag-day-detail" tabindex="-1">'+esc(oneDay(anchor))+'</h3><p class="mini">'+esc(numLabel(entries.length,"événement","événements"))+'</p></div>'+
   action("ag-plan-day","Planifier ce jour",anchor)+'</div>';
  if(!entries.length){
   const next=items.find(e=>e.day>anchor);
   return '<section class="ag-day-detail">'+heading+'<div class="ag-planning-empty"><h4>Rien de prévu ce jour-là</h4><p>Tu peux réserver un créneau ou passer à la prochaine date qui contient un événement.</p>'+
    (next?action("ag-jump","Voir le prochain événement",next.day):"")+'</div></section>';
  }
  return '<section class="ag-day-detail">'+heading+grouping.map((events,i)=>{
   const seen=events.filter(e=>visible.has(keyOf(e)));if(!seen.length)return "";
   return '<section class="ag-day-band"><h4>'+labels[i]+'</h4>'+seen.map(e=>item(e,e.kind==="travail"&&!e.done&&e.day<todayDate())).join("")+'</section>';
  }).join("")+pagination(entries.length,detailPage,"detail","Pages du jour")+'</section>';
 }
 function markDay(d){return d===todayDate()?' data-ag-today="true"':"";}
 const toneFor=e=>e.done?"done":e.kind==="travail"?"work":e.category==="atelier"?"lab":"session";
 function calendarLegend(){
  return '<ul class="ag-cal-legend" aria-label="Légende du calendrier"><li class="ag-tone-session">Séance</li><li class="ag-tone-lab">Atelier</li><li class="ag-tone-work">Travail à rendre</li><li class="ag-tone-done">Terminé</li></ul>';
 }
 function eventChip(e){
  const kind=e.kind==="travail"?(e.done?"Travail remis":"À rendre"):timeSpan(e)||"Séance";
  return '<button type="button" class="ag-cal-event ag-tone-'+toneFor(e)+'" data-ag-event="'+esc(keyOf(e))+'" data-ag-date="'+esc(e.day)+'" aria-label="'+esc([kind,e.title,oneDay(e.day)].join(" : "))+'">'+
   '<span class="ag-cal-time">'+esc(kind)+'</span><span class="ag-cal-title">'+esc(e.title)+'</span></button>';
 }
 function calendarCell(d,entries,{monthly=false,outside=false}={}){
  const total=entries.length;
  const max=monthly?2:4;
  const work=entries.filter(e=>e.kind==="travail"&&!e.done).length;
  const sessions=entries.filter(e=>e.kind==="seance"&&!e.done).length;
  const done=entries.filter(e=>e.done).length;
  const dateTitle=esc(oneDay(d)+' : '+numLabel(total,"événement","événements"));
  const count=total?'<span class="ag-cal-count" aria-hidden="true">'+total+'</span>':"";
  const mobileCount='<span class="ag-cal-mobile-count" aria-hidden="true">'+[[sessions,"session"],[work,"work"],[done,"done"]].filter(x=>x[0]).map(([n,k])=>'<span class="ag-tone-'+k+'">'+n+'</span>').join("")+'</span>';
  const main='<button type="button" class="ag-day-control ag-cal-date" data-ag-day="'+esc(d)+'" aria-label="'+dateTitle+'" aria-pressed="'+(d===anchor)+'"'+markDay(d)+'>'+
   '<span class="ag-cal-num">'+Number(d.slice(8))+'</span>'+(!monthly?'<span class="ag-cal-weekday">'+esc(weekdays[(calendar.day(d).getUTCDay()+6)%7])+'</span>':"")+count+(monthly?mobileCount:"")+'</button>';
  const firstWork=entries.find(e=>e.kind==="travail"&&!e.done)||entries.find(e=>e.kind==="travail");
  const firstSlot=entries.find(e=>e.kind==="seance");
  const featured=[firstWork,firstSlot].filter(Boolean);
  const preview=monthly?[...featured,...entries.filter(e=>!featured.includes(e))]:entries;
  const content=preview.slice(0,max).map(eventChip).join("")+
   (total>max?'<button type="button" class="ag-cal-more" data-ag-day="'+esc(d)+'" data-ag-reveal aria-label="'+esc("Voir tous les événements : "+oneDay(d))+'">+'+(total-max)+' autre'+(total-max===1?"":"s")+'</button>':"");
  return '<div class="ag-cal-cell'+(monthly?" ag-cal-cell-month":"")+'"'+(outside?' data-other-month="true"':"")+(d===anchor?' data-selected="true"':"")+(total?' data-has-events="true"':"")+'>'+main+
   '<div class="ag-cal-preview">'+(content||(!monthly?'<span class="ag-cal-free">Libre</span>':""))+'</div></div>';
 }
 function week(items){
  const [start]=range();
  return calendarLegend()+'<div class="ag-week ag-rich-week" aria-label="Planning de la semaine">'+Array.from({length:7},(_,i)=>{
   const d=calendar.move(start,i);return calendarCell(d,dayItems(d,items));
  }).join("")+'</div>'+detail(items);
 }
 function month(items){
  const start=calendar.monday(calendar.month(anchor));
  return calendarLegend()+'<p class="mini ag-month-tip">Sélectionne une date ou un événement pour voir le détail du jour.</p><div class="ag-month ag-rich-month" aria-label="Calendrier du mois">'+weekdays.map(d=>'<span class="ag-weekday">'+d+'</span>').join("")+Array.from({length:42},(_,i)=>{
   const d=calendar.move(start,i);
   return calendarCell(d,dayItems(d,items),{monthly:true,outside:d.slice(0,7)!==anchor.slice(0,7)});
  }).join("")+'</div>'+detail(items);
 }
 function boardStatus(e,today){
  if(e.done)return "done";
  if(e.kind==="travail")return e.day&&e.day<today?"late":"todo";
  return e.day&&e.day>=today?"planned":"todo";
 }
 function boardScope(e,today,a,b){
  const status=boardStatus(e,today);
  return status==="late"||!e.day||(e.day>=a&&e.day<=b);
 }
 function kanbanCard(e,k){
  const assignment=e.kind==="travail", origin=e.origin==="enseigner"?"Professeur":"Famille";
  const tag=assignment?origin:categories[e.category]||"Séance";
  const date=e.day?new Intl.DateTimeFormat("fr-FR",{weekday:"short",day:"numeric",month:"short",timeZone:"UTC"}).format(calendar.day(e.day)):"Sans date";
  const line=assignment?(k==="done"?"Échéance initiale : ":"")+(k==="late"?"Échu le ":"")+date:[date,timeSpan(e)].filter(Boolean).join(" · ");
  let note=assignment?e.workKind||"Travail donné":(e.done&&e.actual?enMinutes(e.actual)+" réalisées":e.duration?enMinutes(e.duration)+" prévues":"");
  if(k==="todo"&&!assignment)note="Séance à renseigner"+(note?" · "+note:"");
  const controls=assignment?workLink(e,true):e.programme?shortcut(programmeURL(e.programme),"Ouvrir cette étape"):(!e.done?action("ag-finish","Marquer faite",e.i,"Marquer faite : "+e.title):"")+
   (isNotion(e.notion)?shortcut(notionFor(e.notion),"Ouvrir la notion"):"")+(e.day?action("ag-open-day","Voir le jour",e.day,"Voir le jour : "+e.title):action("ag-edit","Modifier",e.i,"Modifier : "+e.title));
  return '<li class="ag-kanban-card ag-board-'+k+'"><p class="ag-kanban-date">'+esc(line)+'</p><p class="ag-kanban-tag" aria-label="'+(assignment?"Origine":"Type")+'">'+esc(tag)+'</p><h4>'+esc(e.title)+'</h4>'+(note?'<p class="ag-kanban-note">'+esc(note)+'</p>':"")+
   '<div class="ag-kanban-actions">'+controls+'</div></li>';
 }
 function board(items,today){
  const [a,b]=range(), scoped=items.filter(e=>boardScope(e,today,a,b));
  const groups=Object.fromEntries(Object.keys(lanes).map(k=>[k,scoped.filter(e=>boardStatus(e,today)===k)]));
  const jumps='<div class="ag-board-jumps" role="group" aria-label="Afficher les colonnes du Kanban">'+Object.entries({all:["Toutes"],...lanes}).map(([k,[label]])=>'<button type="button" class="secondary" data-ag-lane="'+k+'" aria-pressed="'+(boardFocus===k)+'">'+esc(label)+(k!=="all"?' <span>'+groups[k].length+'</span>':"")+'</button>').join("")+'</div>';
  const columns=Object.entries(lanes).filter(([k])=>boardFocus==="all"||boardFocus===k).map(([k,[title,desc,empty]])=>{
   const items=groups[k], page=boardPages[k]=pageIndex(boardPages[k],items.length), count=items.length;
   return '<section class="ag-kanban-lane ag-board-'+k+'" aria-labelledby="ag-lane-'+k+'"><div class="ag-kanban-head"><h3 id="ag-lane-'+k+'" tabindex="-1">'+esc(title)+' <span>'+count+'</span></h3><p>'+esc(desc)+'</p></div>'+
    (count?'<ul>'+items.slice(page*pageSize,(page+1)*pageSize).map(e=>kanbanCard(e,k)).join("")+'</ul>':'<p class="ag-kanban-empty">'+esc(empty)+'</p>')+
    pagination(count,page,k,"Pages : "+title)+'</section>';
  }).join("");
  return '<div class="ag-board">'+jumps+'<div class="ag-kanban'+(boardFocus!=="all"?" ag-kanban-one":"")+'">'+columns+'</div></div>';
 }
 function list(items){
  const [a,b]=range(), entries=items.filter(e=>e.day&&e.day>=a&&e.day<=b);
  if(seek){
   const index=entries.findIndex(e=>e.kind==="seance"&&e.day===seek.day&&e.hour===seek.time&&e.title===seek.title);
   if(index!==-1)detailPage=Math.floor(index/pageSize);
   seek=null;
  }
  const visible=slice(entries,"detail");
  const days=[...new Set(visible.map(e=>e.day))];
  const next=items.find(e=>e.day>b);
  return (days.length?days.map(d=>dayDetail(d,visible)).join(""):'<div class="ag-planning-empty"><h3>Rien sur cette période</h3><p>'+(filter==="all"?"Aucune séance ni échéance datée cette semaine.":"Aucun événement ne correspond à ce filtre cette semaine.")+'</p>'+
   (next?action("ag-jump","Voir le prochain événement",next.day):"")+(filter!=="all"?action("ag-clear-filter","Tout afficher"):"")+'</div>')+
   pagination(entries.length,detailPage,"detail","Pages de la semaine");
 }
 function effort(items){
  const [a,b]=range(), sessions=items.filter(e=>e.kind==="seance"&&e.day&&e.day>=a&&e.day<=b);
  const completed=sessions.filter(e=>e.done), estimates=sessions.filter(e=>e.duration);
  const planned=estimates.reduce((sum,e)=>sum+e.duration,0), actual=completed.reduce((sum,e)=>sum+(e.actual||0),0);
  const summaries=Object.entries(categories).map(([k,n])=>{
   const bin=sessions.filter(e=>(e.category||"autre")===k);
   if(!bin.length)return "";
   const pre=bin.reduce((a,e)=>a+(e.duration||0),0), act=bin.reduce((a,e)=>a+(e.done?(e.actual||0):0),0);
   return row(n,enMinutes(pre)+" prévues · "+enMinutes(act)+" réalisées");
  }).join("");
  const weekStart=calendar.monday(anchor), weekEnd=calendar.move(weekStart,6);
  const weekActual=items.filter(e=>e.kind==="seance"&&e.done&&e.day>=weekStart&&e.day<=weekEnd).reduce((sum,e)=>sum+(e.actual||0),0);
  const goal=model().agendaGoal;
  const goalCopy=goal?'<label for="ag-progress">'+enMinutes(weekActual)+' réalisées sur '+enMinutes(goal)+'</label><progress id="ag-progress" value="'+Math.min(goal,weekActual)+'" max="'+goal+'"></progress>':'<p class="mini">Aucun objectif défini.</p>';
  const tracking='<div class="ag-stats"><div><strong>'+enMinutes(planned)+'</strong><span>Prévues</span></div><div><strong>'+enMinutes(actual)+'</strong><span>Réalisées</span></div><div><strong>'+completed.length+'/'+sessions.length+'</strong><span>Séances faites</span></div></div>'+(estimates.length<sessions.length?'<p class="mini">Les séances sans durée renseignée ne comptent pas dans le total prévu.</p>':'')+summaries+'<hr><h3>Objectif de la semaine</h3><p class="mini">Du '+esc(dateLong(weekStart))+' au '+esc(dateLong(weekEnd))+'.</p>'+goalCopy+'<form class="module-form ag-goal" data-form="schedule-goal"><label class="module-control">Objectif en minutes <input id="ag-goal" type="number" min="0" max="2400" value="'+esc(goal??0)+'" required></label><button class="secondary">Enregistrer</button><p class="mini">0 désactive l’objectif. Le réalisé est saisi quand tu termines une séance.</p></form>';
  return '<section class="card ag-tools-card" id="ag-effort" aria-labelledby="ag-effort-title"><p class="ag-overline">TEMPS DE TRAVAIL</p><h2 id="ag-effort-title">Suivi de l’effort</h2><p class="mini">Les chiffres couvrent la période de la vue, indépendamment des filtres. Les échéances ne sont pas comptées comme des séances.</p>'+tracking+'</section>';
 }
 function form(){
  const target=edit===null?null:model().appointments[edit];
  const d=target&&agendaDate(target.slot);
  const next=steps().find((_,i)=>!checked().includes(i));
  const options=Object.entries(categories).map(([id,title])=>option(id,title,restored?.category||target?.category||(pref?"revision":"parcours"))).join("");
  const title=restored?.title??target?.title??(pref?"Réviser : "+pref:connected?"":next?.[0])??"";
  const done=target?.done||markDone||restored?.done;
  const linked=target?.notion||(pref?notion:"");
  const source=isNotion(linked)?'<div class="ag-proposal"><strong>Liée à une notion de Mon Parcours</strong><p>Tu peux ouvrir la fiche sans quitter ton parcours de révision.</p>'+shortcut(notionFor(linked),"Ouvrir la notion")+'</div>':"";
  return '<p class="mini">'+(connected?"Séances et objectifs enregistrés pour ce compte de préprod. Dates et heures de La Réunion.":"Données fictives, dans cet onglet seulement.")+'</p>'+source+
  '<form class="module-form" data-form="schedule" id="ag-form"><label class="module-control">Nom de la séance <input id="schedule-title" maxlength="90" value="'+esc(title)+'" required></label>'+
  '<div class="schedule-fields"><label class="module-control">Date <input id="schedule-date" type="date" value="'+esc(restored?.day||d?.[1]||anchor)+'" required></label>'+
  '<label class="module-control">Heure <input id="schedule-time" type="time" value="'+esc(restored?.time||d?.[2]||"")+'" required></label>'+
  '<label class="module-control">Durée prévue (min) <input id="schedule-duration" type="number" min="1" max="240" value="'+esc(restored?.duration??target?.duration??25)+'" required></label>'+
  '<label class="module-control">Type <select id="schedule-category">'+options+'</select></label>'+
  '<label class="module-control">Statut <select id="schedule-status">'+option("plan","Prévue",done?"done":"plan")+option("done","Faite",done?"done":"plan")+'</select></label>'+
  '<label class="module-control">Temps réalisé (min) <input id="schedule-actual" type="number" min="1" max="720" value="'+esc(restored?.actual||target?.actual||"")+'" '+(done?"required":"disabled")+'></label></div>'+
  actions('<button class="primary">'+(target?"Enregistrer la séance":"Ajouter à mon agenda")+'</button>'+(target||restored?action("ag-cancel","Annuler la modification"):""))+
  '<p id="agenda-error" role="alert"></p></form>';
 }
 function highlights(all,today){
  const now=new Intl.DateTimeFormat("fr-FR",{hour:"2-digit",minute:"2-digit",hourCycle:"h23",...(connected?{timeZone:"Indian/Reunion"}:{})}).format(new Date());
  const future=all.find(e=>e.kind==="seance"&&!e.done&&(e.day>today||(e.day===today&&e.hour>=now)));
  const due=all.find(e=>e.kind==="travail"&&e.day&&e.day>=today);
  const late=all.filter(e=>e.kind==="travail"&&e.day&&e.day<today).length;
  const start=calendar.monday(today),end=calendar.move(start,6);
  const sessions=all.filter(e=>e.kind==="seance"&&e.day>=start&&e.day<=end);
  const mins=sessions.filter(e=>e.done).reduce((a,e)=>a+(e.actual||0),0), prep=sessions.reduce((a,e)=>a+(e.duration||0),0);
  const display=(theme,ico,title,value,detail,cta)=>'<article class="ag-highlight '+theme+'">'+badge(ico)+'<div><h2>'+esc(title)+'</h2><p class="ag-highlight-title">'+esc(value)+'</p><p>'+esc(detail)+'</p>'+cta+'</div></article>';
  return '<div class="ag-highlights">'+
   display("ag-planning","clock","Prochaine séance",future?.title||"Pas encore de créneau",future?dateLong(future.day)+(future.hour?" · "+future.hour:"")+(future.duration?" · "+enMinutes(future.duration):""):"Choisis un moment pour avancer.",future?(future.programme?shortcut(programmeURL(future.programme),"Ouvrir cette étape"):action("ag-open-day","Voir le créneau",future.day)):shortcut("#ag-form","Planifier une séance"))+
   display("ag-deadline","work","Prochaine échéance",due?.title||(late?numLabel(late,"travail en retard","travaux en retard"):"Aucun travail daté à venir"),(due?dateLong(due.day)+" · "+(due.origin==="enseigner"?"Professeur":"Famille")+(late?" · "+numLabel(late,"retard","retards"):""):(model().role==="solo"?"Ton agenda n’impose aucun travail.":late?"Retrouve les travaux à consulter.":"Les travaux datés apparaîtront ici.")),due?workLink(due):late?action("ag-open-late","Voir les retards"):shortcut(path+"/bureau","Ouvrir Mon Bureau"))+
   display("ag-effort","effort","Effort cette semaine",enMinutes(mins)+" réalisées",enMinutes(prep)+" prévues"+(model().agendaGoal?" · Objectif : "+enMinutes(model().agendaGoal):""),shortcut("#ag-effort","Voir mon suivi"))+'</div>';
 }
 function render(){
  const intro=document.getElementById("ag-profile-copy");
  if(intro)intro.textContent=profileIntro[model().role]||profileIntro.eleve;
  const all=agendaItems(), today=todayDate();
  const options=agendaItems(true);
  const items=options.filter(e=>filter==="all"||(filter==="termine"?e.done:e.kind===filter));
  const due=items.filter(e=>e.kind==="travail"&&!e.done&&e.day&&e.day<today);
  const rest=items.filter(e=>!(e.kind==="travail"&&!e.done&&e.day&&e.day<today));
  const unknown=rest.filter(e=>!e.day);
  prepareWeeks(rest,today);
  const [start,end]=range();
  const weekIndex=weeks.indexOf(calendar.monday(anchor));
  const shown=view==="kanban"?items.filter(e=>boardScope(e,today,start,end)):rest.filter(e=>e.day&&e.day>=start&&e.day<=end);
  shownItems=rest;
  const calendarView=view==="kanban"?board(items,today):view==="jour"?detail(rest):view==="semaine"?week(rest):view==="mois"?month(rest):list(rest);
  const unit={kanban:"semaine",jour:"jour",semaine:"semaine",mois:"mois",liste:"semaine"}[view];
  const prevText=unit==="semaine"?"Semaine précédente":unit==="jour"?"Jour précédent":"Mois précédent";
  const nextText=unit==="semaine"?"Semaine suivante":unit==="jour"?"Jour suivant":"Mois suivant";
  const weekLegend=weekly()?" · Semaine "+(weekIndex+1)+" sur "+weeks.length:"";
  const toolbar='<div class="ag-planning-controls"><div class="ag-planning-tabs">'+tabs("Vues de l’agenda",views,view).replaceAll("data-tab=", "data-ag-view=")+
   '<div class="ag-date-tools">'+btn("ag-today","Aujourd’hui")+
   '<label class="module-control">Aller à une date <input id="ag-reference" type="date" value="'+esc(anchor)+'"></label></div></div>'+
   '<div class="ag-period"><div class="ag-period-caption"><p class="ag-overline">'+(view==="liste"?"LISTE PAR SEMAINE":"VUE "+esc(views[view].toLocaleUpperCase("fr")))+'</p>'+
   '<p class="ag-period-date" id="ag-period-label" tabindex="-1">'+esc(label())+'</p><p class="ag-period-meta">'+esc(numLabel(shown.length,"événement","événements")+weekLegend)+'</p></div>'+
   '<div class="ag-period-controls" role="group" aria-label="Changer de période">'+periodButton("ag-prev",prevText,"‹","",weekly()&&weekIndex===0)+
   periodButton("ag-next",nextText,"›","",weekly()&&weekIndex===weeks.length-1)+'</div></div>'+
   '<div class="ag-filter" role="group" aria-label="Filtrer les événements"><span>Afficher</span>'+Object.entries(filters).map(([id,label])=>'<button class="secondary" type="button" data-ag-filter="'+id+'" aria-pressed="'+(filter===id)+'">'+label+'</button>').join("")+'</div></div>';
  const late=view!=="kanban"&&due.length?'<section class="ag-separate ag-overdue" id="ag-overdue" aria-labelledby="ag-overdue-title"><h3 id="ag-overdue-title" tabindex="-1">Échéances dépassées <span class="ag-chip ag-chip-late">'+due.length+'</span></h3>'+
   slice(due,"late").map(e=>item(e,true)).join("")+pagination(due.length,latePage,"late","Pages des échéances dépassées")+'</section>':"";
  const undated=view!=="kanban"&&unknown.length?'<section class="ag-separate"><h3>Sans date précise</h3>'+slice(unknown,"unknown").map(e=>item(e)).join("")+pagination(unknown.length,unknownPage,"unknown","Pages des événements sans date")+'</section>':"";
  const notice=saveIssue?'<p class="ag-save-issue" role="alert">'+esc(saveIssue)+'</p>':"";
  const programLink=model().programme3e?'<aside class="ag-proposal"><strong>Parcours 3e · préparation et validation des acquis</strong> '+shortcut(path+"/programme-3e","Ouvrir le programme et la charge de travail")+'</aside>':"";
  const quick='<aside class="ag-proposal" aria-label="Raccourcis Mon Agenda"><strong>Organiser la suite</strong><p>Prépare un brouillon avec Lia, ou ajoute un créneau toi-même.</p>'+actions(
   shortcut(path+"/discuter?"+new URLSearchParams({depuis:"agenda",vue:view,date:anchor}),"Préparer mon planning avec Lia","primary")+shortcut("#ag-form","Planifier une séance")+
   ((model().role==="parent"||model().role==="eleve"&&!model().schoolOnly)?shortcut(path+"/famille","Espace famille"):"")+
   shortcut(path,"Retour à l’accueil"))+'</aside>';
  out.innerHTML=highlights(all,today)+quick+programLink+notice+'<section class="card ag-calendar-card" id="ag-calendar" aria-labelledby="ag-calendar-title"><p class="ag-overline">MES CRÉNEAUX ET TRAVAUX</p>'+
  '<h2 id="ag-calendar-title">Mon planning</h2>'+toolbar+(weekly()?'<p class="mini ag-period-help">Les flèches te font passer d’une semaine à l’autre. Pour aller directement à une date, utilise le calendrier.</p>':"")+calendarView+
  late+undated+
  '</section><div class="ag-bottom"><section class="card ag-tools-card" aria-labelledby="ag-plan-title"><p class="ag-overline">PRÉPARER LA SUITE</p><h2 id="ag-plan-title">'+(edit===null?"Planifier une séance":markDone?"Renseigner le temps réalisé":"Modifier la séance")+'</h2>'+form()+'</section>'+effort(all)+'</div>';
  if(jumpToProposal){jumpToProposal=false;focus("schedule-title");}
 }
 function shift(n){
  let next;
  if(view==="jour")next=calendar.move(anchor,n);
  if(view==="semaine")next=calendar.move(anchor,n*7);
  if(view==="mois")next=calendar.month(anchor,n);
  if(weekly())next=weeks[weeks.indexOf(calendar.monday(anchor))+n];
  if(calendar.day(next)){anchor=next;detailPage=0;remove=null;resetBoard();}
 }
 function announcePeriod(){say(label());}
 async function click(e){
  if(busy)return;
  const b=e.target.closest("button");if(!b)return;
  if(b.dataset.agLane==="all"||Object.hasOwn(lanes,b.dataset.agLane)){
   boardFocus=b.dataset.agLane;render();out.querySelector('[data-ag-lane="'+boardFocus+'"]')?.focus();return;
  }
  if(b.dataset.agEvent&&calendar.day(b.dataset.agDate)){
   const key=b.dataset.agEvent;
   if(!shownItems.some(e=>keyOf(e)===key&&e.day===b.dataset.agDate))return;
   anchor=b.dataset.agDate;openedEvent=key;remove=null;render();
   [...out.querySelectorAll("[data-ag-entry]")].find(el=>el.dataset.agEntry===key)?.querySelector("h4")?.focus();
   return;
  }
  if(Object.hasOwn(filters,b.dataset.agFilter)){filter=b.dataset.agFilter;detailPage=latePage=unknownPage=0;remove=null;resetBoard();render();out.querySelector('[data-ag-filter="'+filter+'"]')?.focus();return;}
  if(Object.hasOwn(views,b.dataset.agView)){view=b.dataset.agView;detailPage=0;remove=null;resetBoard();render();announcePeriod();out.querySelector('[data-ag-view="'+view+'"]')?.focus();return;}
  if(calendar.day(b.dataset.agDay)){anchor=b.dataset.agDay;detailPage=0;remove=null;render();announcePeriod();if(b.hasAttribute("data-ag-reveal"))focus("ag-day-detail");else out.querySelector('[data-ag-day="'+anchor+'"]')?.focus();return;}
  const a=b.dataset.action;if(!a?.startsWith("ag-"))return;
  if(a==="ag-prev"||a==="ag-next"){
   shift(a==="ag-prev"?-1:1);render();announcePeriod();
   const same=out.querySelector('[data-action="'+a+'"]');if(same&&!same.disabled)same.focus();else focus("ag-period-label");
   return;
  }
  if(a==="ag-slice"){
   const [key,direction]=b.dataset.val.split(":");
   const delta=Number(direction);if(![1,-1].includes(delta))return;
   if(view==="kanban"&&Object.hasOwn(lanes,key))boardPages[key]+=delta;else if(key==="detail")detailPage+=delta;else if(key==="late")latePage+=delta;else if(key==="unknown")unknownPage+=delta;else return;
   remove=null;render();focus("ag-page-"+key);return;
  }
  if(a==="ag-clear-filter"){filter="all";detailPage=0;resetBoard();render();focus("ag-period-label");return;}
  if(a==="ag-today"){anchor=todayDate();detailPage=0;resetBoard();edit=null;markDone=false;restored=null;render();focus("ag-period-label");announcePeriod();return;}
  if(a==="ag-open-late"){filter="travail";view="kanban";boardFocus="late";detailPage=latePage=0;resetBoard();render();focus("ag-lane-late");return;}
  if(a==="ag-plan-day"&&calendar.day(b.dataset.val)){anchor=b.dataset.val;edit=null;markDone=false;restored=null;render();focus("schedule-time");return;}
  if((a==="ag-open-day"||a==="ag-jump")&&calendar.day(b.dataset.val)){
   anchor=b.dataset.val;detailPage=0;remove=null;
   if(a==="ag-open-day"){view="jour";filter="all";}
   render();focus("ag-period-label");announcePeriod();return;
  }
  if((a==="ag-edit"||a==="ag-finish")&&model().appointments[Number(b.dataset.val)]){
   edit=Number(b.dataset.val);markDone=a==="ag-finish";restored=null;remove=null;
   const d=agendaDate(model().appointments[edit].slot);
   if(d)anchor=d[1];
   render();focus(markDone?"schedule-actual":"schedule-title");
  }
  if(a==="ag-cancel"){edit=null;markDone=false;restored=null;render();focus("schedule-title");}
  const i=Number(b.dataset.val);
  if(a==="ag-delete"&&Number.isInteger(i)&&model().appointments[i]){
   remove=i;render();out.querySelector('[data-action="ag-abort-delete"]')?.focus();
  }
  if(a==="ag-abort-delete"){remove=null;render();out.querySelector('[data-action="ag-delete"][data-val="'+i+'"]')?.focus();}
  if(a==="ag-confirm-delete"&&i===remove&&model().appointments[i]){
   model().appointments.splice(i,1);remove=null;edit=null;markDone=false;restored=null;
   saveIssue="";const ok=await persistAgenda();focus("ag-reference");
   if(ok)say("Séance retirée.");
   else{saveIssue="La séance n’a pas été retirée. Réessaie depuis l’agenda actualisé.";render();focus("ag-reference");}
  }

 }
 function change(e){
  if(e.target.id==="ag-reference"&&calendar.day(e.target.value)){anchor=e.target.value;detailPage=0;resetBoard();edit=null;markDone=false;restored=null;render();focus("ag-reference");announcePeriod();}
  if(e.target.id==="schedule-status"){const actual=document.getElementById("schedule-actual");actual.disabled=e.target.value!=="done";actual.required=!actual.disabled;}
 }
 function persistAgenda(){
  if(!connected){const result=persist();render();return result;}
  return persistAsync();
 }
 async function persistAsync(){
  busy=true;
  const controls=[...out.querySelectorAll("button,input,select")].filter(x=>!x.disabled);
  for(const x of controls)x.disabled=true;
  try{return await persist();}finally{busy=false;render();}
 }
 async function submit(e){
  const f=e.target.dataset.form;
  if(["schedule-goal","schedule"].includes(f)&&busy){e.preventDefault();return;}
  if(f==="schedule-goal"){
   e.preventDefault();
   const n=Number(take("ag-goal"));if(!validInt(n,0,2400))return;
   model().agendaGoal=n;saveIssue="";const ok=await persistAgenda();if(!ok){saveIssue="L’objectif n’a pas été enregistré. Réessaie.";render();}focus("ag-goal");if(ok)say("Objectif hebdomadaire enregistré.");return;
  }
  if(f!=="schedule")return;
  e.preventDefault();
  const title=take("schedule-title").trim().slice(0,90), day=take("schedule-date"), time=take("schedule-time");
  const duration=Number(take("schedule-duration")), category=take("schedule-category"), done=take("schedule-status")==="done";
  const actual=done?Number(take("schedule-actual")):0, start=calendar.clock(time);
  const error=document.getElementById("agenda-error");
  if(!title||!calendar.day(day)||start===null||!validInt(duration,1,240)||!Object.hasOwn(categories,category)||(done&&!validInt(actual,1,720))){error.textContent="Vérifie le titre, la date, l’heure et les durées. Une séance faite nécessite un temps réalisé.";return;}
  if(start+duration>1440){error.textContent="La séance doit finir avant ou à minuit. Sinon, coupe-la en deux créneaux.";return;}
  const appointments=model().appointments;
  if((model().programme3e?.blocs||[]).some(b=>b.date===day&&programmeTimeOverlap(b,start,duration))){
   error.textContent="Ce créneau chevauche une étape du parcours de 3e.";return;
  }
  if(appointments.some((entry,i)=>{
   if(i===edit)return false;
   const d=agendaDate(entry.slot);if(d?.[1]!==day)return false;
   const begin=calendar.clock(d[2]);
   return begin===start||(entry.duration&&begin<start+duration&&begin+entry.duration>start);
  })){error.textContent="Ce créneau est déjà utilisé ou chevauche une autre séance.";return;}
  if(edit===null&&appointments.length>=30){error.textContent="La maquette accepte 30 séances au maximum.";return;}
  const creating=edit===null, old=appointments[edit], linked=creating?(pref?notion:""):old?.notion;
  const entry={title,slot:day+" · "+time,job:old?.job||(model().role==="parent"?"Famille":model().role==="prof"?"Classe":connected?"Travail personnel":j().title),duration,category,done,actual,...(isNotion(linked)?{notion:linked}:{})};
  if(creating)appointments.push(entry);else if(old)appointments[edit]=entry;
  const proposal=creating?pref:"";
  if(proposal)pref="";
  saveIssue="";restored=null;markDone=false;edit=null;anchor=day;
  if(filter==="travail"||filter==="termine"&&!done)filter="all";
  if(view==="liste")seek={title,day,time};
  const ok=await persistAgenda();
  if(ok){focus("ag-reference");say("Séance enregistrée dans Mon Agenda.");}
  else{
   if(creating){pref=proposal;restored={title,day,time,duration,category,done,actual};}
   saveIssue=creating?"La séance n’a pas été enregistrée. Tes champs sont conservés pour réessayer.":"La modification n’a pas été enregistrée. Rouvre la séance dans l’agenda actualisé.";
   render();focus(creating?"schedule-title":"ag-reference");
  }

 }
 out.addEventListener("click",click);out.addEventListener("change",change);out.addEventListener("submit",submit);
 return {render,reset(){view=startingView();anchor=todayDate();edit=null;filter="all";boardFocus="all";resetBoard();remove=null;restored=null;markDone=false;saveIssue="";initialList=true;detailPage=latePage=unknownPage=0;seek=null;}};
}
/* Motifs vectoriels originaux. Aucun média ni script n’est chargé depuis un tiers. */
const atelierVisuals=(()=>{
 const motifs={
  labs:'<path d="M75 26h30m-21 0v22L66 82c-4 8 1 13 10 13h30c9 0 14-5 10-13l-18-34V26M73 77h35"/><circle cx="92" cy="85" r="3"/>',
  jeux:'<rect x="62" y="32" width="58" height="54" rx="14"/><path d="M73 51h20m-10-10v20m18 7h3m8-11h3"/><circle cx="101" cy="49" r="2"/>',
  defis:'<path d="M75 91V31c18-14 26 15 42 3v32c-16 12-24-17-42-3m18 24 6 6 13-15"/>',
  "2048":'<rect x="67" y="29" width="52" height="60" rx="10"/><path d="M73 59h40M93 35v46M79 46h8m-4-4v8m16 20h8"/>',
  belote:'<rect x="66" y="35" width="33" height="53" rx="6" transform="rotate(-13 82 62)"/><rect x="89" y="34" width="31" height="53" rx="6" transform="rotate(13 105 60)"/><path d="M104 60c-14-9-8-16 0-10 7-6 13 1 0 10Z"/>',
  demineur:'<path d="M75 84V38c18-9 20 9 40 1v25c-20 8-22-9-40-1m-6 21h33"/><circle cx="112" cy="80" r="6"/>',
  echecs:'<path d="M72 85h44l-6-11H78l-6 11Zm12-11 5-11h-8l6-14 6 3 6-14 12 11 1 14-8 11H84Zm16-22h2"/>',
  "mots-croises":'<path d="M83 29h17v18h18v18h-18v18H83V65H65V47h18V29Zm0 18h17M83 65h17m-17-18v18m17-18v18"/>',
  "mots-fleches":'<rect x="68" y="33" width="48" height="52" rx="7"/><path d="M84 33v52m16-52v52M68 50h48M68 67h48m-44-24h8m-3-3 3 3-3 3"/>',
  pendu:'<rect x="66" y="31" width="54" height="57" rx="9"/><path d="m76 58 7-16 7 16m-11-6h8m11-10v16m0-16c11-1 12 7 1 8m-1 0c13-2 14 9 0 8m-20 12h33"/>',
  "poker-texas-holdem":'<ellipse cx="88" cy="73" rx="20" ry="13"/><path d="M68 73v9c0 7 20 12 36 4m-19-20v9m15-42h23v34h-15m-4-23 6-5 6 5-6 6Z"/>',
  sudoku:'<rect x="67" y="31" width="52" height="55" rx="8"/><path d="M84 31v55m17-55v55M67 49h52M67 68h52m-46-27h5m29 18h5M91 77h5"/>'
 };
 const colors={labs:["#c8d8ff","#244f8a","#ecf2ff"],jeux:["#a8ead4","#195647","#f4fff9"],defis:["#ffdb98","#75470a","#fff8e6"],calcul:["#bdd1ff","#254d8a","#f2f6ff"],strategie:["#b5eddc","#185947","#f1fff8"],mots:["#e3ceff","#563680","#faf3ff"]};
 function mark(type,id=type){
  const [tile,ink,paper]=colors[type]||colors.jeux;
  return '<svg viewBox="0 0 184 112" aria-hidden="true" focusable="false"><path d="M20 79C38 34 65 93 94 52c16-23 39-35 69-22" fill="none" stroke="'+ink+'" stroke-opacity=".27" stroke-width="2" stroke-dasharray="3 5"/><circle cx="132" cy="67" r="28" fill="'+tile+'"/><path d="M39 33v13m-7-6h14m107 35v13m-6-6h12" stroke="'+ink+'" stroke-width="1.7" stroke-linecap="round"/><rect x="53" y="17" width="80" height="83" rx="19" fill="'+paper+'" stroke="'+ink+'" stroke-opacity=".24"/><g stroke="'+ink+'" stroke-width="2.85" fill="none" stroke-linejoin="round" stroke-linecap="round">'+(motifs[id]||motifs[type]||motifs.jeux)+'</g></svg>';
 }
 return Object.freeze({mark});
})();
/** Interactive demos and editorial previews, isolated from the published game engines. */
function createAtelier({state, out, save, say, esc, catalog, jobs, quizzes, path}) {
 const tabs={labs:"Labos",jeux:"Jeux",defis:"Défis"};
 const quizFallback={
  arch:["Que devient la hauteur si la pente augmente, à base constante ?",["Elle augmente","Elle baisse"],0,"La pente plus forte donne une hauteur plus grande."],
  weather:["Quelle donnée décrit la valeur la plus élevée ?",["Le maximum","La moyenne"],0,"Le maximum est la plus grande mesure de la série."],
  dev:["Six déplacements de 5 pixels donnent…",["30 pixels","11 pixels"],0,"Le déplacement total est 6 × 5 pixels."],
  libre:["À 90°, que pointe le rayon du cercle ?",["Vers le haut","Vers la droite"],0,"Avec l’angle mesuré depuis l’axe horizontal, 90° correspond à un quart de tour."]
 };
 const game=[
  ["Quelle fraction de la grille reste blanche si 3 cases sur 8 sont colorées ?",["3/8","5/8","3/5"],1,"Il reste 8 − 3 = 5 cases blanches sur 8."],
  ["Quelle écriture donne la même quantité que 2/4 ?",["1/2","2/8","3/4"],0,"En divisant le numérateur et le dénominateur par 2, on trouve 1/2."],
  ["Laquelle de ces fractions est la plus grande ?",["2/8","3/8","5/8"],2,"Les parts sont de même taille ; 5 parts sont plus que 3 ou 2."]
 ];
 let active=Object.hasOwn(tabs,location.hash.slice(1))?location.hash.slice(1):location.hash==="#atelier-mini"?"jeux":"labs", angle=30, gameIndex=0, gameScore=0, answer=null, challenge=null;
 const button=(action,label,val,disabled=false)=>'<button type="button" class="secondary" data-atelier-action="'+action+'"'+(val===undefined?"":' data-atelier-value="'+esc(val)+'"')+(disabled?" disabled":"")+'>'+esc(label)+'</button>';
 const card=(title,body)=>'<article class="card module-card atelier-card"><h2>'+esc(title)+'</h2>'+body+'</article>';
 const get=id=>out.querySelector("#"+id);
 const datum=()=>((quizzes&&quizzes[state().job])||quizFallback[state().job]||quizFallback.libre);
 const decimals=new Intl.NumberFormat("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2});
 function updateLab(){
  const h=4*Math.tan(angle*Math.PI/180), y=Math.max(16,123-h*14);
  get("atelier-angle").textContent=angle+"°";
  get("atelier-height").textContent=decimals.format(h)+" m";
  get("atelier-figure").setAttribute("d","M45 123 H225 L225 "+y+" Z");
 }
 function showLab(){
  return card("Mini-labo · Incliner un toit",'<p>La base reste à 4 m. Modifie la pente pour voir combien de hauteur tu gagnes.</p><svg class="atelier-diagram" aria-hidden="true" viewBox="0 0 270 145"><path id="atelier-figure" d="M45 123 H225 L225 91 Z"/><path class="atelier-base" d="M45 127 H225"/><text x="115" y="142">4 m au sol</text></svg><label class="module-control" for="atelier-pente">Pente du toit<input id="atelier-pente" type="range" min="15" max="60" step="1" value="'+angle+'"></label><p class="atelier-readout"><span>Angle : <output id="atelier-angle" for="atelier-pente">'+angle+'°</output></span><span>Hauteur : <output id="atelier-height" for="atelier-pente"></output></span></p><p class="mini">Essaie d’abord 30°, puis 45°, et compare les deux hauteurs.</p><a class="secondary" href="'+path+'/metiers#geste">Explorer le geste d’un autre métier</a>');
 }
 function showGame(){
  if(gameIndex>=game.length) return card("Jeu · La grille des fractions",'<p class="atelier-result"><strong>Partie terminée : '+gameScore+'/'+game.length+'</strong></p><p>Tu peux rejouer sans limite, à ton rythme.</p>'+button("restart","Rejouer"));
  const [q,options,correct,explain]=game[gameIndex];
  const grille=gameIndex===0?'<div class="atelier-fraction" role="img" aria-label="Grille de huit cases dont trois sont colorées">'+Array.from({length:8},(_,i)=>'<span'+(i<3?' class="colored"':'')+'></span>').join("")+'</div>':"";
  return card("Jeu · La grille des fractions",'<p class="mini">Question '+(gameIndex+1)+' / '+game.length+' · Sans chronomètre</p><p><strong>'+esc(q)+'</strong></p>'+grille+'<div class="atelier-answers">'+options.map((x,i)=>button("answer",x,i,answer!==null)).join("")+'</div>'+(answer===null?"":'<p class="atelier-result" id="atelier-feedback" tabindex="-1"><strong>'+(answer===correct?"Bien joué.":"Pas cette fois.")+'</strong> '+esc(explain)+'</p>'+button("next",gameIndex+1===game.length?"Voir le score":"Question suivante")));
 }
 function showChallenge(){
  const job=jobs[state().job]||jobs.libre;
  const [q,options,correct,explain]=datum();
  return card("Défi · "+(job.title||"Vérifier le geste"),'<p class="mini">Le défi change avec le métier. Il ne valide aucun devoir.</p><p><strong>'+esc(q)+'</strong></p><div class="atelier-answers">'+options.map((x,i)=>button("challenge",x,i,challenge!==null)).join("")+'</div>'+(challenge===null?"":'<p class="atelier-result" id="atelier-feedback" tabindex="-1"><strong>'+(challenge===correct?"Exact.":"À retenter.")+'</strong> '+esc(explain)+'</p>'+button("retry","Recommencer"))+'<p><a href="'+path+'/parcours">Voir le parcours lié</a></p>');
 }
 const normalize=v=>String(v??"").toLocaleLowerCase("fr").normalize("NFD").replace(/\p{Diacritic}/gu,"");
 const query=typeof URLSearchParams==="function"?new URLSearchParams(location.search):null;
 let published=null, search="", availability="all", attempted=false, pendingCatalogue=false, focusBook=true;
 const discipline={mathematiques:"Mathématiques",sciences:"Sciences",economie:"Économie",apprentissage:"Apprentissage",calcul:"Calcul",strategie:"Stratégie",mots:"Mots"};
 const art={
  labs:'<svg viewBox="0 0 120 64" aria-hidden="true" focusable="false"><circle cx="87" cy="27" r="23" fill="currentColor" opacity=".14"/><path d="M48 13h23m-18 0v15L40 50q-2 5 4 5h31q6-1 4-5L66 28V13M48 39h24" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="56" cy="46" r="2" fill="currentColor"/></svg>',
  jeux:'<svg viewBox="0 0 120 64" aria-hidden="true" focusable="false"><circle cx="83" cy="30" r="24" fill="currentColor" opacity=".14"/><rect x="36" y="12" width="49" height="44" rx="8" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M44 26h13m-7-7v14m15 8h13m-7-7v13" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>',
 };
 const visual=(kind,id)=>typeof atelierVisuals!=="undefined"?atelierVisuals.mark(kind,id):art[kind]||art.jeux;
 const link=(href,label,external=false,klass="secondary")=>'<a class="'+klass+'" href="'+esc(href)+'"'+(external?' target="_blank" rel="noopener noreferrer"':"")+'>'+esc(label)+'</a>';
 function catalogue(){
  const labs=active==="labs";
  if(!labs&&active!=="jeux")return "";
  const type=labs?"lab":"jeu";
  const notions=new Map(published?.notions.filter(r=>r.type==="notion").map(n=>[n.id,n])||[]);
  const dataset=published?(labs?published.labs:published.notions.filter(r=>r.type==="jeu")):(labs?catalog.labs.map(r=>({id:/cercle trigonométrique/i.test(r[1])?"cercle":r[0],titre:r[1],description:r[2],niveaux:r[3]})):catalog.jeux.map(r=>({id:liensContenus.gameId(r[0]),titre:r[0],categorie:r[1]})).filter(r=>r.id));
  const all=dataset.map(r=>({r,target:liensContenus.experience(type,r)}));
  const terms=normalize(search).trim().split(/\s+/).filter(Boolean);
  const items=all.filter(({r,target})=>(availability==="all"||(availability==="preprod"&&target?.local)||(availability==="fiche"&&!target))&&terms.every(w=>normalize([r.titre,r.resume,r.description,discipline[r.categorie],r.niveaux,...(r.notions||r.notionsLiees||[]).map(id=>notions.get(id)?.titre||id)].join(" ")).includes(w)))
   .sort((a,b)=>Number(Boolean(b.target?.local))-Number(Boolean(a.target?.local)));
  return '<section class="atelier-catalog" id="atelier-catalogue" aria-labelledby="atelier-catalog-title"><div class="atelier-catalog-head"><div><p class="kicker">'+(labs?"MANIPULER · OBSERVER":"JOUER · S’ENTRAÎNER")+'</p><h2 id="atelier-catalog-title" tabindex="-1">'+(labs?"Labos publiés":"Jeux publiés")+'</h2><p class="muted">'+(labs?"Les labos publiés se lancent ici. Les manipulations isolées ne modifient pas les résultats de ton compte.":"Tous les jeux publiés se lancent ici, sans ouvrir la production.")+'</p></div>'+
   '<p class="atelier-catalog-stats">'+all.filter(x=>x.target?.local).length+' jouables en préprod</p></div>'+
   '<div class="atelier-catalog-filters"><label class="module-control">Rechercher <input type="search" id="atelier-search" '+(pendingCatalogue?"disabled ":"")+'value="'+esc(search)+'" placeholder="'+(labs?"Ex. atomes, cercle…":"Ex. Sudoku, 2048…")+'"></label>'+
   (labs?'<label class="module-control">Disponibilité <select id="atelier-availability"'+(pendingCatalogue?" disabled":"")+'>'+[["all","Tout afficher"],["preprod","Jouable en préprod"],["fiche","Fiche sans version jouable"]].map(([id,label])=>'<option value="'+id+'"'+(id===availability?' selected':'')+'>'+label+'</option>').join("")+'</select></label>':"")+'</div>'+
   '<p id="atelier-catalog-count" role="status">'+(pendingCatalogue?'Chargement du catalogue…':items.length+' résultat'+(items.length===1?"":"s"))+'</p><div class="atelier-catalog-grid">'+items.map(({r,target})=>{
    const ids=(r.notions||r.notionsLiees||[]).filter(id=>notions.has(id));
    const selected=query?.get("selection")===r.id;
    const label=target?.local?"Jouable en préprod":"Fiche de référence";
    return '<article class="card atelier-entry'+(selected?' atelier-entry-selected':'')+'" id="atelier-fiche-'+esc(r.id)+'" tabindex="-1"><div class="atelier-cover atelier-cover--'+(labs?"labs":Object.hasOwn(discipline,r.categorie)?r.categorie:"jeux")+'">'+visual(labs?"labs":r.categorie,labs?"labs":r.id)+'</div><div class="atelier-entry-body">'+
      '<div class="atelier-tags"><span class="atelier-chip'+(target?.local?' atelier-chip-local':'')+'">'+label+'</span>'+
      (discipline[r.categorie]?'<span class="atelier-chip">'+esc(discipline[r.categorie])+'</span>':"")+'</div>'+
      '<h3>'+esc(r.titre)+'</h3>'+(r.niveaux?'<p class="atelier-level">'+esc(r.niveaux)+'</p>':"")+
      (r.description||r.resume?'<p>'+esc(r.description||r.resume)+'</p>':"")+
      (ids.length?'<p class="atelier-related"><strong>Notions liées</strong> '+ids.map(id=>link(liensContenus.notion(id),notions.get(id).titre,false,"atelier-text-link")).join(" ")+'</p>':"")+
      (target?'<p class="atelier-play">'+link(target.href,labs?"Lancer le labo":"Jouer ici",false,"primary")+'</p>':"")+
      '</div></article>';
   }).join("")+'</div>'+(items.length?"":'<p class="atelier-empty">Aucune expérience ne correspond. Essaie un terme plus court ou enlève un filtre.</p>')+'</section>';
 }
 function render(data){
  if(data&&Array.isArray(data.notions)&&Array.isArray(data.labs))published=data;
  if(!published&&!attempted&&typeof fetch==="function"&&typeof recetteConnexion!=="undefined"&&!recetteConnexion.active){
   attempted=true;pendingCatalogue=true;
   void fetch(path+"/catalogue-recette.json",{credentials:"same-origin",redirect:"error"}).then(r=>r.ok?r.json():null).catch(()=>null).then(d=>{pendingCatalogue=false;render(d);});
  }
  const modes={labs:"Manipuler une expérience",jeux:"Jouer avec la logique et les mots",defis:"Se tester en quelques minutes"};
  const labels=Object.entries(tabs).map(([id,title])=>'<button type="button" class="atelier-world atelier-world--'+id+'" data-atelier-tab="'+id+'" aria-label="'+title+'" aria-pressed="'+(active===id)+'"><span class="atelier-world-art">'+visual(id,id)+'</span><span class="atelier-world-copy"><strong>'+title+'</strong><small>'+modes[id]+'</small></span><span class="atelier-world-arrow" aria-hidden="true">→</span></button>').join("");
  const first='<div id="atelier-choix" class="atelier-switch" role="group" aria-label="Choisir le catalogue">'+labels+'</div>';
  const footer='<aside class="card atelier-upcoming"><div><p class="kicker">À VENIR</p><h2>Ateliers et jeux en construction</h2><p class="muted">Les fiches « En cours » ne se lancent pas.</p></div>'+link(path+'/nouveautes',"Voir les nouveautés")+'</aside>';
  const demo=(active==="labs"?showLab():active==="jeux"?showGame():showChallenge());
  const demoLabel=active==="labs"?"Essayer le mini-labo du toit":"Essayer la grille des fractions";
  out.innerHTML=first+(active==="defis"?'<div class="atelier-demo atelier-demo-open">'+demo+'</div>':catalogue()+'<details class="atelier-demo" id="atelier-mini"'+((query?.get("mini")==="1"||gameIndex||answer!==null)?' open':'')+'><summary>'+demoLabel+' <span class="demo-badge">Démo</span></summary>'+demo+'</details>')+footer;
  if(active==="labs")updateLab();
  if(published&&focusBook){
   focusBook=false;
   const selected=query?.get("selection"),found=liensContenus.slug(selected)?out.querySelector("#atelier-fiche-"+selected):null;
   if(found)found.focus();
   else if(["#labs","#jeux"].includes(location.hash))out.querySelector("#atelier-catalog-title")?.focus();
   else if(location.hash==="#atelier-mini")out.querySelector("#atelier-mini summary")?.focus();
   else if(location.hash==="#defis")out.querySelector('[data-atelier-tab="defis"]')?.focus();
  }

 }
 if(typeof window!=="undefined")window.addEventListener("hashchange",()=>{
  const section=location.hash.slice(1);
  if(Object.hasOwn(tabs,section)&&section!==active){active=section;search="";availability="all";render();}
 });
 function reset(){ angle=30; gameIndex=0; gameScore=0; answer=null; challenge=null; }
 out.addEventListener("input",e=>{
  if(e.target.id==="atelier-search"){
   search=e.target.value;
   const replacement=document.createElement("div");replacement.innerHTML=catalogue();
   const old=out.querySelector(".atelier-catalog-grid"),fresh=replacement.querySelector(".atelier-catalog-grid");
   if(old&&fresh){old.replaceWith(fresh);const counter=out.querySelector("#atelier-catalog-count");counter.textContent=replacement.querySelector("#atelier-catalog-count").textContent;
    out.querySelector(".atelier-empty")?.remove();const empty=replacement.querySelector(".atelier-empty");if(empty)fresh.after(empty);}
   return;
  }
  if(e.target.id!=="atelier-pente")return;
  angle=Number(e.target.value);
  updateLab();
 });
 out.addEventListener("change",e=>{if(e.target.id==="atelier-availability"&&["all","preprod","production"].includes(e.target.value)){availability=e.target.value;render();out.querySelector("#atelier-availability")?.focus();}});
 out.addEventListener("click",e=>{
  const target=e.target.closest("button"); if(!target||target.disabled)return;
  const tab=target.dataset.atelierTab, action=target.dataset.atelierAction;
  if(Object.hasOwn(tabs,tab)){
   active=tab;search="";availability="all"; if(typeof history!=="undefined"&&location.hash!=="#"+tab)history.replaceState(null,"","#"+tab); render();
   out.querySelector('[data-atelier-tab="'+tab+'"]').focus(); return;
  }
  if(!action)return;
  const value=Number(target.dataset.atelierValue);
  if(action==="answer"&&active==="jeux"&&answer===null&&gameIndex<game.length&&Number.isInteger(value)&&value>=0&&value<3){
   answer=value;if(answer===game[gameIndex][2])gameScore++;
   render();get("atelier-feedback")?.focus();
  } else if(action==="next"&&active==="jeux"&&answer!==null){
   gameIndex++;answer=null;render();
   out.querySelector('[data-atelier-action]')?.focus();if(gameIndex===game.length)say("Partie terminée : "+gameScore+" sur "+game.length+".");
  } else if(action==="restart"&&active==="jeux"){
   gameIndex=0;gameScore=0;answer=null;render();
   out.querySelector('[data-atelier-action="answer"]')?.focus();
  } else if(action==="challenge"&&active==="defis"&&challenge===null&&Number.isInteger(value)&&value>=0&&value<datum()[1].length){
   challenge=value;render();get("atelier-feedback")?.focus();
  } else if(action==="retry"&&active==="defis"){
   challenge=null;render();out.querySelector('[data-atelier-action="challenge"]')?.focus();
  }
 });
 return {render,reset};
}
/* Shared UI for the local examples and the authenticated stage worker. */
const discussionUi=(()=>{
 const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function action(name,label,val="",cls="secondary"){
  return '<button type="button" class="'+cls+'" data-action="'+esc(name)+'" data-val="'+esc(val)+'">'+esc(label)+'</button>';
 }
 const options=(xs,value)=>Object.entries(xs).map(([k,v])=>'<option value="'+esc(k)+'"'+(k===value?" selected":"")+'>'+esc(v)+'</option>').join("");
 const fold=s=>String(s??"").normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase();
 const tests=[
  ["fractions","Fractions","Comparer 2/3 et 3/4 : par où commencer ?"],
  ["pythagore","Pythagore","Dans un triangle rectangle, les côtés de l’angle droit mesurent 6 et 8 cm. Quelle est l’hypoténuse ?"]
 ];
 const team={lia:"Lia · coordination", "prof-college-maths":"Prof de maths · collège",orientation:"Clara · orientation",metiers:"Mehdi · métiers","conseiller-dys":"Conseiller accessibilité",maths:"Groupe Maths"};
 const descriptions={lia:"Réunit les avis et reformule la démarche.", "prof-college-maths":"Peut éclairer une notion de maths au collège.",orientation:"Explore les pistes d’orientation.",metiers:"Relie une notion à un métier.","conseiller-dys":"Propose des reformulations et des repères accessibles.",maths:"Demande un éclairage à l’équipe de maths."};
 // The visual roster must not add recipients or imply a real model call.
 const imageFor=id=>["lia","prof-college-maths","orientation","metiers","conseiller-dys"].includes(id)
  ? '<img src="/maquette-parcours/identite-'+id+'.svg" alt="" width="64" height="64" decoding="async">' : null;
 const links={
  fractions:{titre:"Les fractions",url:"/maquette-parcours/parcours?notion=fractions"},
  pythagore:{titre:"Le théorème de Pythagore",url:"/maquette-parcours/parcours?notion=pythagore"}
 };
 const titles={journal:"Échange",ressources:"Ressources",synthese:"Résumé"};
 function matches(f,query){return fold(f.title+" "+(f.participants||[]).join(" ")+" "+(f.turns||[]).slice(-16).map(t=>t.text).join(" ")).includes(fold(query.trim()));}
 const icon=(name)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+({
  send:'<path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13"/>',
  list:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  down:'<path d="M12 5v14m-5-5 5 5 5-5"/>'
 }[name]||"")+'</svg>';
 function frame({filtered,total,kind,category,query="",th,view,body,composer="",teamHtml,mode,listOpen=false,footer=""}){
  const summary=filtered.map(f=>{
   const selected=f.id===th?.id,k=kind(f),last=f.turns?.at(-1);
   const preview=(last?.text||"Aucun message").replace(/\s+/g," ").slice(0,115);
   return '<li><button type="button" class="discussion-fil" data-action="thread" data-val="'+esc(f.id)+'"'+(selected?' aria-current="true"':'')+'><span class="discussion-thread-icon" aria-hidden="true">'+(k==="Lia"?imageFor("lia"):esc(k==="perso"?"•":k[0]))+'</span><span class="discussion-thread-copy"><strong>'+esc(f.title)+'</strong><span>'+esc(preview)+'</span></span></button></li>';
  }).join("");
  const tabs=Object.entries(titles).map(([id,label])=>'<button type="button" class="secondary" data-tab="'+id+'" aria-pressed="'+(view===id)+'">'+(id==="journal"?"Messages":label)+'</button>').join("");
  const people=th?.participants?.length?'<p class="thread-participants"><span>Participants : '+esc(th.participants.join(", "))+'</span></p>':"";
  const manage=th?'<details class="discussion-manage"><summary aria-label="Gérer le fil" title="Gérer le fil">⋯</summary><div>'+action("rename","Renommer le fil")+action("remove","Retirer le fil")+'</div></details>':"";
  const tools='<div class="discussion-mobile-actions"><button type="button" class="secondary discussion-list-toggle" data-action="show-list" aria-controls="discussion-fils" aria-expanded="'+listOpen+'">'+icon("list")+(listOpen?"Masquer les fils":"Mes fils")+'</button></div>';
  return '<div class="discussion-workspace"'+(listOpen?' data-fils-ouverts="true"':'')+'>'+tools+'<aside class="card discussion-sidebar" id="discussion-fils" aria-labelledby="discussion-historique"><div class="discussion-section-title"><h2 id="discussion-historique">Mes fils</h2>'+action("new","+ Nouveau fil","","discussion-new")+'</div><label class="sr" for="chat-search">Chercher un fil</label><input id="chat-search" type="search" value="'+esc(query)+'" placeholder="Rechercher dans les fils"><label class="module-control discussion-filter"><span class="sr">Type de fil</span><select id="chat-filter">'+options({"all":"Tous les fils",Groupes:"Groupes",Profs:"Profs",Conseillers:"Conseillers",Lia:"Lia",perso:"Fils ajoutés"},category)+'</select></label><p class="sr" id="discussion-fil-count">'+filtered.length+' fil(s) affiché(s) sur '+total+'</p><ul class="discussion-fils-list">'+summary+'</ul>'+(summary?"":'<p class="discussion-empty">'+(total?"Aucun fil pour ce filtre.":"Tes conversations apparaîtront ici.")+'</p>')+'</aside>'+
   '<article class="card discussion-main"><header class="discussion-head"><div class="discussion-top"><span class="discussion-avatar" aria-hidden="true">'+imageFor("lia")+'</span><div class="discussion-heading"><p class="kicker">'+esc(mode)+'</p><h2 id="discussion-title" tabindex="-1">'+esc(th?.title||"Nouveau fil avec Lia")+'</h2>'+people+'</div>'+manage+'</div><div class="discussion-tabbar"><div class="discussion-tabs" role="group" aria-label="Vue du fil">'+tabs+'</div><details class="discussion-team"><summary>Équipe</summary><div class="discussion-team-content">'+teamHtml+'</div></details></div></header>'+
   (view==="journal"?'<section class="discussion-view discussion-feed" aria-label="Messages du fil" tabindex="0">'+body+'</section><div class="discussion-dock"><button hidden type="button" class="secondary discussion-jump">'+icon("down")+' Derniers messages</button>'+composer+'</div>':'<section class="discussion-view discussion-info" aria-label="'+titles[view]+'">'+body+'</section>')+footer+'</article></div>';
 }
 function thread(f,id="",busy=false){
  const turns=f?.turns||[];
  const timeFormatter=new Intl.DateTimeFormat("fr-FR",{hour:"2-digit",minute:"2-digit",timeZone:"Indian/Reunion"});
  const rows=turns.map((t,i)=>{
   const user=t.type==="user",err=t.type==="err", previous=turns[i-1];
   const same=i>0&&!err&&previous.type===t.type&&previous.author===t.author;
   const author=String(t.author||"");
   const agentId=Object.hasOwn(team,t.agent)?t.agent:/^Lia(?:\b| ·)/u.test(author)?"lia":null;
   const validTime=Number.isFinite(t.at)&&t.at>0&&t.at<=8640000000000000;
   const when=validTime?'<time datetime="'+new Date(t.at).toISOString()+'">'+timeFormatter.format(t.at)+'</time>':"";
   const bubble='<div class="discussion-bubble">'+(same?'':'<strong>'+esc(user?"Toi":author.replace(" · Worker préprod",""))+'</strong>')+'<p>'+esc(t.text)+'</p>'+(!user&&!err&&agentId==="lia"&&klLiaVoiceTicket.test(t.liaVoix||"")?'<div><button type="button" class="secondary" data-action="lia-voix" data-val="'+i+'" aria-pressed="false">Écouter Lia</button> <small data-kl-lia-voice-status role="status"></small></div>':"")+when+'</div>';
   return '<li class="discussion-message '+(user?"user":err?"thread-error":"agent")+(same?" discussion-continuation":"")+'">'+(user?"":'<span class="message-avatar" aria-hidden="true">'+(same?"":err?"!":imageFor(agentId)||esc(author.slice(0,1)||"•"))+'</span>')+bubble+'</li>';
  }).join("");
  const waiting=busy?'<li class="discussion-message agent discussion-wait"><span class="message-avatar" aria-hidden="true">'+imageFor("lia")+'</span><div class="discussion-bubble" role="status"><span>Réponse en préparation</span><span aria-hidden="true" class="discussion-dots"><i></i><i></i><i></i></span></div></li>':"";
  return rows||waiting?'<ol'+(id?' id="'+esc(id)+'"':'')+' class="thread" aria-label="Messages">'+rows+waiting+'</ol>':'<div class="discussion-welcome"><span class="discussion-avatar" aria-hidden="true">'+imageFor("lia")+'</span><h3>Qu’est-ce que tu veux comprendre aujourd’hui&nbsp;?</h3><p>Pose une question à Lia ou pars d’un exemple.</p></div>';
 }
 // Keep the reading position on re-render; only a new/send action forces the tail.
 function feedController(out){
  const anchors=new Map();
  function before(key){
   const f=out.querySelector(".discussion-feed");
   if(f)anchors.set(key,{top:f.scrollTop,near:f.scrollHeight-f.clientHeight-f.scrollTop<65});
  }
  function after(key,{tail=false}={}){
   const f=out.querySelector(".discussion-feed"),jump=out.querySelector(".discussion-jump");
   if(!f||!jump)return;
   const prev=anchors.get(key);
   f.scrollTop=tail||!prev||prev.near?f.scrollHeight:prev.top;
   const signal=()=>{jump.hidden=f.scrollHeight-f.clientHeight-f.scrollTop<65;};
   f.addEventListener("scroll",signal,{passive:true});
   jump.addEventListener("click",()=>{f.scrollTop=f.scrollHeight;f.focus({preventScroll:true});signal();});
   signal();
  }
  return {before,after};
 }
 function submitKey(ev){
  const area=ev.target;
  const desktop=typeof matchMedia==="function"&&matchMedia("(pointer:fine) and (hover:hover)").matches;
  if(!["recette-message","module-question"].includes(area.id)||ev.key!=="Enter"||ev.isComposing||ev.keyCode===229||ev.shiftKey||ev.altKey||!(desktop||ev.ctrlKey||ev.metaKey))return;
  ev.preventDefault();
  if(area.value.trim()&&!area.form?.querySelector('button[type="submit"]')?.disabled)area.form?.requestSubmit();
 }
 function sendButton(label,busy=false){
  return '<button class="primary discussion-send-button" type="submit" aria-label="'+esc(label)+'" title="'+esc(label)+'"'+(busy?" disabled":"")+'>'+icon("send")+'<span>Envoyer</span></button>';
 }
 function teamPanel(connected,selected){
  const items=Object.entries(team).map(([id,label])=>'<li><span class="team-avatar" aria-hidden="true">'+(imageFor(id)||esc(label[0]))+'</span><div><strong>'+esc(label)+'</strong><p>'+esc(descriptions[id])+'</p>'+
    (connected&&id!=="lia"?'<button type="button" class="discussion-mention" data-action="mention" data-val="'+id+'" aria-pressed="'+(selected===id)+'">'+(selected===id?"@ Sélectionné":"@ Solliciter")+'</button>':"")+'</div></li>').join("");
  return '<div class="discussion-team-details"><p><strong>Qui peut aider ?</strong></p><ul>'+items+'</ul></div><p class="mini">'+(connected?"Une mention est une demande. Seuls les avis confirmés par le Worker sont attribués.":"Équipe d’exemple. Dans ce mode, personne n’est contacté.")+'</p>';
 }
 function resources(f,connected){
  const found=(f?.sources||[]).slice(0,12);
  const related=new Set(f?.related||[]);
  const ref=found.map(x=>'<li><strong>'+esc(x.title)+'</strong>'+(x.excerpt?'<p>'+esc(x.excerpt)+'</p>':'')+(x.notion&&links[x.notion]?'<a href="'+links[x.notion].url+'">Ouvrir la fiche en préprod</a>':'')+'</li>').join("");
  const suggestions=[...related].filter(k=>Object.hasOwn(links,k)).map(k=>'<li><a href="'+links[k].url+'">'+esc(links[k].titre)+'</a></li>').join("");
  return '<h3>Ressources</h3>'+(ref?'<h4>Sources renvoyées par le Worker</h4><ul class="discussion-resource-list">'+ref+'</ul>':'<p>Aucune source citée dans ce fil.</p>')+
   (suggestions?'<h4>Fiches du catalogue liées au sujet</h4><ul class="discussion-resource-list">'+suggestions+'</ul>':'')+
   '<p class="mini">Une suggestion du catalogue n’est pas une citation. La recherche Web est désactivée ici.</p>';
 }
 function formActions(f,pending,expected){
  return pending?'<div class="discussion-operation">'+(pending==="rename"?'<form data-form="rename-chat"><label class="module-control">Titre du fil <input id="chat-rename" maxlength="70" required value="'+esc(f?.title)+'"></label><button class="primary" type="submit">Enregistrer le titre</button></form>':'<p>Retirer ce fil de l’historique de '+(expected?"ce compte dans cet onglet":"ce profil dans cet onglet")+' ?</p>'+action("confirm-remove","Retirer le fil"))+action("cancel-op","Annuler")+'</div>':"";
 }
 return {esc,action,options,fold,frame,thread,team,teamPanel,resources,matches,links,tests,formActions,feedController,submitKey,sendButton};
})();
/* Le Worker reçoit un message par envoi. L'historique reste dans cet onglet, séparé par compte. */
function suiviBrouillonLia(loc,role){
 if(loc.hash||role!=="eleve")return null;
 const q=new URLSearchParams(loc.search||"");
 if(q.get("depuis")!=="suivi")return null;
 const drafts={
  reviser:"Aide-moi à préparer mon prochain cours. Demande-moi la matière et la notion, puis propose une révision de 15 minutes avec un exemple différent du devoir.",
  blocage:"Aide-moi à formuler mon blocage pour que je puisse en parler à mon professeur. Pose une question à la fois, puis donne-moi une piste sans faire le travail à ma place.",
  retour:"Aide-moi à tirer une prochaine étape d’un retour de mon professeur. Demande-moi de le résumer sans citer de nom ni de note, puis propose une façon de vérifier que j’ai compris."
 };
 const k=q.get("objectif");
 return Object.hasOwn(drafts,k)?{label:"Mon suivi scolaire",returnTo:"/maquette-parcours/suivi#aide-scolaire",text:drafts[k]}:null;
}
function liaisonProgrammeParent(loc,role){
 if(role!=="parent"||loc.hash||typeof URLSearchParams!=="function")return null;
 const q=new URLSearchParams(loc.search||"");
 if(q.getAll("depuis").length!==1||q.get("depuis")!=="agenda"||q.getAll("objectif").length!==1)return null;
 const i=q.get("objectif");
 return i==="suivi-parent"?"guide":i==="conseil-suivi-parent"?"conseil":null;
}
function brouillonProgrammeParent(){
 return {label:"Programme de suivi parental",returnTo:"/maquette-parcours/discuter?depuis=agenda&objectif=suivi-parent",text:"Propose deux rythmes légers pour accompagner un enfant fictif : un point de suivi, une sollicitation non intrusive et un court travail collaboratif. Explique comment tester un rythme pendant deux semaines et quand l’alléger. Ne demande ni nom, ni note, ni emploi du temps réel ; aucun outil externe."};
}
function afficherLiaProgrammeParent(options={}){
 const models=[["leger","Reprendre sans surcharger","Un point court pour écouter ce qui a été facile, puis noter une seule prochaine action."],["regulier","Faire le point régulièrement","Alterner une courte sollicitation et un bilan. L’enfant choisit d’abord ce qu’il veut raconter."],["collectif","Travailler ensemble","Prévoir un temps commun. Laisser l’enfant expliquer sa démarche avant de proposer un exemple."]];
 const choices=models.map(([key,title,desc])=>'<li class="lia-programme-modele"><strong>'+title+'</strong><p>'+desc+'</p><a class="secondary" href="/maquette-parcours/agenda?modele='+key+'#programme-parent">Prévisualiser le modèle · '+title+'</a></li>').join("");
 return '<section class="card lia-programme" aria-labelledby="titre-lia-programme"><p class="eyebrow">LIA · CONSEILS SANS IA</p><h2 id="titre-lia-programme">Quel rythme de suivi convient à votre famille ?</h2><p>Choisissez un point de départ. Le modèle ouvre un brouillon dans Mon Agenda : vous pouvez tout modifier avant d’enregistrer. Aucun message ni rendez-vous n’est créé à cette étape.</p><ul class="lia-programme-modeles">'+choices+'</ul>'+(options.allowAI?'<p><a class="secondary" href="/maquette-parcours/discuter?depuis=agenda&amp;objectif=conseil-suivi-parent">Préparer une question facultative à Lia IA</a> <small>Exemple fictif, sans reprise de vos données. Le clic n’envoie rien.</small></p>':'')+'</section>';
}
function planningLia(loc,role){
 const programme=liaisonProgrammeParent(loc,role);
 if(programme)return programme==="conseil"?brouillonProgrammeParent():null;
 const suivi=suiviBrouillonLia(loc,role);if(suivi)return suivi;
 if(loc.hash||typeof URLSearchParams!=="function")return null;
 const tutor=typeof bureauTuteur!=="undefined"?bureauTuteur.fromLocation(loc,role):null;
 if(tutor)return tutor;
 const q=new URLSearchParams(loc.search||""),src=q.get("depuis");
 if(src==="compte"){
  if(role==="eleve")return null;
  const sujets={
   session:"Explique-moi la différence entre changer de compte, fermer une session et supprimer un compte.",
   agenda:"Aide-moi à choisir entre une vue Liste, Kanban, Semaine ou Mois pour mon agenda. Donne un exemple concret pour chaque.",
   offres:"Explique-moi la différence entre un forfait de recette, les droits de mon compte, un quota et un solde restant. Ne présume pas de mon offre.",
   donnees:"Aide-moi à distinguer ce qu’on peut garder dans une session, ce qui peut être enregistré sur un compte et ce qu’il ne faut pas partager dans une discussion."
  };
  const id=q.get("sujet");if(!Object.hasOwn(sujets,id))return null;
  return {label:"Mon compte",returnTo:"/maquette-parcours/compte#aide-compte-lia",text:sujets[id]};
 }
 if(src!=="agenda"&&src!=="famille")return null;
 if(src==="famille"&&!["parent","eleve"].includes(role))return null;
 const day=q.get("date")||"", view=q.get("vue");
 const keep=src==="agenda"&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&["kanban","jour","semaine","mois","liste"].includes(view);
 const returnTo="/maquette-parcours/"+src+(keep?"?"+new URLSearchParams({vue:view,date:day})+"#ag-calendar":"");
 const text=src==="famille"?(role==="parent"?
  (q.get("objectif")==="accompagner"?"Aide-moi à organiser un accompagnement pédagogique : que laisser faire en autonomie, quelle question poser au professeur et comment animer un point de 15 minutes sans donner les réponses ?":"Aide-moi à préparer une courte séance de révision en famille sans donner les réponses. Propose trois étapes et une question pour vérifier la compréhension.") :
  "Aide-moi à choisir par quel devoir commencer. Donne-moi une méthode simple pour repérer les priorités, sans faire le travail à ma place."):
  (role==="parent"?"Aide-moi à répartir mes tâches de parent sur la semaine et à garder de courts créneaux pour accompagner mes enfants.":
   role==="prof"?"Aide-moi à organiser une semaine de préparation et de suivi des travaux, avec des créneaux courts et des priorités.":
   "Aide-moi à construire un planning de révision réaliste avec des séances courtes, des pauses et une façon de vérifier mes progrès.");
 return {label:src==="famille"?"Espace famille":"Mon Agenda",returnTo,text,...(src==="agenda"&&role==="parent"?{source:"agenda-parent",title:"Organiser ma semaine"}:{})};
}
function mountRecipeDiscussion(out,{id,role,schoolOnly,request,explain,real=false,authorized=false,sonnet=false,blockedIA=false}){
 const ui=discussionUi, e=ui.esc;
 const liaVoice=klLiaVoiceControls(request);
 let claireVocal=false;
 const storage="kermiclab:maquette:discussions-recette:v1:"+id;
 const legal=new Set(["fractions","pythagore"]), tabs=new Set(["journal","ressources","synthese"]);
 const kinds=new Set(["all","Groupes","Profs","Conseillers","Lia","perso"]);
 const list=x=>Array.isArray(x)?x:[];
 const clip=(v,n)=>typeof v==="string"?v.slice(0,n):"";
 function load(){
  try{return list(JSON.parse(sessionStorage.getItem(storage))).slice(0,30).filter(f=>typeof f?.id==="string"&&/^[a-z0-9-]{1,65}$/.test(f.id)&&typeof f.title==="string"&&Array.isArray(f.turns));}
  catch{return [];}
 }
 const claireExamples=role==="eleve"&&["enfant-foyer-claire","d18d8ccd-e720-47b1-a500-ddf7f240f86d"].includes(id)?[{"id":"demo-claire-ia-lia","title":"Lia · Cinq minutes d’oral, cinq voix","kind":"Lia","participants":["Lia"],"demoClaire":true,"turns":[{"type":"user","author":"Claire","text":"On a cinq minutes pour cinq et j’ai peur que nos parties se répètent. Comment on s’y prend ?"},{"type":"agent","author":"Lia","text":"Essayez 35 s d’accroche, 55 s sur les deux pollinisateurs, 70 s pour le schéma, 75 s sur ce qui change pour les plantes, puis 45 s pour le quiz et la conclusion. Ça fait 4 min 40 : gardez les 20 s restantes pour passer la parole."},{"type":"user","author":"Claire","text":"Et si on dépasse à la répétition ?"},{"type":"agent","author":"Lia","text":"Coupez d’abord ce qui fait doublon, pas les explications. Faites une deuxième répétition avec chacun trois mots-clés sur sa fiche, sans lire de phrases entières."}],"pairs":[{"question":"On a cinq minutes pour cinq et j’ai peur que nos parties se répètent. Comment on s’y prend ?","reponse":"Essayez 35 s d’accroche, 55 s sur les deux pollinisateurs, 70 s pour le schéma, 75 s sur ce qui change pour les plantes, puis 45 s pour le quiz et la conclusion. Ça fait 4 min 40 : gardez les 20 s restantes pour passer la parole."},{"question":"Et si on dépasse à la répétition ?","reponse":"Coupez d’abord ce qui fait doublon, pas les explications. Faites une deuxième répétition avec chacun trois mots-clés sur sa fiche, sans lire de phrases entières."}],"sources":[],"related":[],"summary":"Une trame de 5 minutes et une répétition chronométrée."},{"id":"demo-claire-ia-clara","title":"Clara · Explorer le métier de vétérinaire équin","kind":"Conseillers","participants":["Clara · orientation"],"demoClaire":true,"turns":[{"type":"user","author":"Claire","text":"J’aime être à l’écurie et j’aimerais devenir vétérinaire équin. Comment vérifier que c’est le soin qui m’attire, pas seulement la présence des chevaux ?"},{"type":"agent","author":"Clara · orientation","text":"Après une séance d’équitation, fais deux colonnes : ce que tu as aimé faire et ce que tu aimerais comprendre. Puis prépare deux questions à poser à un professionnel : « Qu’est-ce qui prend le plus de temps dans ta journée ? » et « Quelle partie du métier t’a le plus surprise ? »"},{"type":"user","author":"Claire","text":"Je dois déjà choisir une voie ?"},{"type":"agent","author":"Clara · orientation","text":"Non. Garde tes observations et compare-les plus tard. En 3e, tu peux explorer le métier sans décider tout de suite de ton parcours."}],"pairs":[{"question":"J’aime être à l’écurie et j’aimerais devenir vétérinaire équin. Comment vérifier que c’est le soin qui m’attire, pas seulement la présence des chevaux ?","reponse":"Après une séance d’équitation, fais deux colonnes : ce que tu as aimé faire et ce que tu aimerais comprendre. Puis prépare deux questions à poser à un professionnel : « Qu’est-ce qui prend le plus de temps dans ta journée ? » et « Quelle partie du métier t’a le plus surprise ? »"},{"question":"Je dois déjà choisir une voie ?","reponse":"Non. Garde tes observations et compare-les plus tard. En 3e, tu peux explorer le métier sans décider tout de suite de ton parcours."}],"sources":[],"related":[],"summary":"Distinguer ce qui plaît à Claire à l’écurie de ce qu’elle veut découvrir dans le soin."},{"id":"demo-claire-ia-mehdi","title":"Mehdi · Qui intervient quand un cheval boite ?","kind":"Conseillers","participants":["Mehdi · métiers"],"demoClaire":true,"turns":[{"type":"user","author":"Claire","text":"Je voudrais expliquer à la classe les rôles autour d’un cheval qui boite, sans dire que tout le monde fait la même chose."},{"type":"agent","author":"Mehdi · métiers","text":"Le soigneur connaît le cheval au quotidien : il observe et transmet ce qui a changé. Le vétérinaire examine l’animal et établit le diagnostic. Le maréchal-ferrant intervient sur le pied et peut adapter son travail selon les indications du vétérinaire. Dans ta fiche, distingue observer, diagnostiquer et intervenir."},{"type":"user","author":"Claire","text":"Je pars plutôt d’un tableau ou d’une histoire ?"},{"type":"agent","author":"Mehdi · métiers","text":"Commence par une courte histoire, puis résume les rôles dans un tableau à trois colonnes. Tu peux demander à quelqu’un de désigner, pour chaque action, la personne la mieux placée."}],"pairs":[{"question":"Je voudrais expliquer à la classe les rôles autour d’un cheval qui boite, sans dire que tout le monde fait la même chose.","reponse":"Le soigneur connaît le cheval au quotidien : il observe et transmet ce qui a changé. Le vétérinaire examine l’animal et établit le diagnostic. Le maréchal-ferrant intervient sur le pied et peut adapter son travail selon les indications du vétérinaire. Dans ta fiche, distingue observer, diagnostiquer et intervenir."},{"question":"Je pars plutôt d’un tableau ou d’une histoire ?","reponse":"Commence par une courte histoire, puis résume les rôles dans un tableau à trois colonnes. Tu peux demander à quelqu’un de désigner, pour chaque action, la personne la mieux placée."}],"sources":[],"related":[],"summary":"Comparer les rôles du vétérinaire, du maréchal-ferrant et du soigneur."},{"id":"demo-claire-ia-svt","title":"Prof IA de SVT · Du pollen au fruit","kind":"Profs","participants":["Prof IA de SVT"],"demoClaire":true,"turns":[{"type":"user","author":"Claire","text":"Sur notre schéma de fleur, est-ce que la flèche qui transporte le pollen peut aussi représenter la fécondation ?"},{"type":"agent","author":"Prof IA de SVT","text":"Mieux vaut deux flèches. La pollinisation, c’est le transport du pollen jusqu’au stigmate. La fécondation arrive plus tard, quand un gamète mâle rencontre un gamète femelle dans l’ovule. Utilise deux couleurs et une légende qui indique aussi l’ordre des étapes."},{"type":"user","author":"Claire","text":"Donc une fleur visitée donne forcément un fruit ?"},{"type":"agent","author":"Prof IA de SVT","text":"Non. Une visite ne prouve ni le dépôt de pollen compatible ni la fécondation. Dans l’exposé, dis « après une fécondation réussie, l’ovaire peut se développer en fruit » : cela rend la condition explicite."}],"pairs":[{"question":"Sur notre schéma de fleur, est-ce que la flèche qui transporte le pollen peut aussi représenter la fécondation ?","reponse":"Mieux vaut deux flèches. La pollinisation, c’est le transport du pollen jusqu’au stigmate. La fécondation arrive plus tard, quand un gamète mâle rencontre un gamète femelle dans l’ovule. Utilise deux couleurs et une légende qui indique aussi l’ordre des étapes."},{"question":"Donc une fleur visitée donne forcément un fruit ?","reponse":"Non. Une visite ne prouve ni le dépôt de pollen compatible ni la fécondation. Dans l’exposé, dis « après une fécondation réussie, l’ovaire peut se développer en fruit » : cela rend la condition explicite."}],"sources":[],"related":[],"summary":"Ne pas confondre transport du pollen et fécondation."},{"id":"demo-claire-ia-maths","title":"Prof IA de maths · Comparer deux relevés de visites","kind":"Profs","participants":["Prof IA de maths"],"demoClaire":true,"turns":[{"type":"user","author":"Claire","text":"Je note 8 visites en 20 minutes près d’une fleur et 9 en 30 minutes près d’une autre. La deuxième a donc attiré davantage d’insectes ?"},{"type":"agent","author":"Prof IA de maths","text":"Elle a reçu plus de visites au total, mais tu l’as observée plus longtemps. Ramène à 10 minutes : 8 ÷ 2 = 4 visites contre 9 ÷ 3 = 3. La première a donc eu la fréquence observée la plus élevée."},{"type":"user","author":"Claire","text":"Ça veut dire que les insectes préfèrent la première ?"},{"type":"agent","author":"Prof IA de maths","text":"Pas encore. Tu peux comparer les fréquences observées, mais pas conclure à une préférence à partir de deux relevés. Répète aux mêmes heures et note la météo avant d’interpréter."}],"pairs":[{"question":"Je note 8 visites en 20 minutes près d’une fleur et 9 en 30 minutes près d’une autre. La deuxième a donc attiré davantage d’insectes ?","reponse":"Elle a reçu plus de visites au total, mais tu l’as observée plus longtemps. Ramène à 10 minutes : 8 ÷ 2 = 4 visites contre 9 ÷ 3 = 3. La première a donc eu la fréquence observée la plus élevée."},{"question":"Ça veut dire que les insectes préfèrent la première ?","reponse":"Pas encore. Tu peux comparer les fréquences observées, mais pas conclure à une préférence à partir de deux relevés. Répète aux mêmes heures et note la météo avant d’interpréter."}],"sources":[],"related":[],"summary":"Ramener des observations de durées différentes à un même intervalle."},{"id":"demo-claire-ia-francais","title":"Prof IA de français · Une accroche sans raccourci","kind":"Profs","participants":["Prof IA de français"],"demoClaire":true,"turns":[{"type":"user","author":"Claire","text":"Je veux commencer par « Sans abeilles, plus aucun fruit ! » Ça attire l’attention, mais c’est peut-être trop fort ?"},{"type":"agent","author":"Prof IA de français","text":"Oui, « aucun » affirme trop. Transforme-la en question : « Quels fruits de notre goûter dépendent du passage d’un insecte sur une fleur ? » Cela ouvre ton sujet sans inventer la réponse. Ensuite, annonce ce que vous allez montrer."},{"type":"user","author":"Claire","text":"Comment je passe la parole sans dire « voilà, à toi » ?"},{"type":"agent","author":"Prof IA de français","text":"Relie la dernière idée à la suivante : « Pour comprendre ce que cette visite change pour la plante, regardons le trajet du pollen sur le schéma. » Puis tourne-toi vers la personne qui présente le schéma."}],"pairs":[{"question":"Je veux commencer par « Sans abeilles, plus aucun fruit ! » Ça attire l’attention, mais c’est peut-être trop fort ?","reponse":"Oui, « aucun » affirme trop. Transforme-la en question : « Quels fruits de notre goûter dépendent du passage d’un insecte sur une fleur ? » Cela ouvre ton sujet sans inventer la réponse. Ensuite, annonce ce que vous allez montrer."},{"question":"Comment je passe la parole sans dire « voilà, à toi » ?","reponse":"Relie la dernière idée à la suivante : « Pour comprendre ce que cette visite change pour la plante, regardons le trajet du pollen sur le schéma. » Puis tourne-toi vers la personne qui présente le schéma."}],"sources":[],"related":[],"summary":"Une question qui donne envie d’écouter, suivie d’une affirmation qu’on peut justifier."}]:[];
 let threads=load().map(f=>f.turns[0]?.text=== "Aide-moi à répartir mes tâches de parent sur la semaine et à garder de courts créneaux pour accompagner mes enfants."&&f.title===f.turns[0].text.slice(0,65)?{...f,title:"Organiser ma semaine",origin:"agenda-parent"}:f).filter(f=>!String(f.id).startsWith("demo-claire-ia-")).concat(claireExamples), selected=/^#fil=([0-9a-z-]+)$/.exec(location.hash)?.[1]||threads[0]?.id,
  query="", category="all", view="journal", listOpen=false, busy=false, actionPending="", status="", quota=null, mentionOpen=false;
 const drafts=new Map(), feed=ui.feedController(out);
 const exposeWebView=new Map(), firstExposeKey="svt-pollinisateurs-reunion-3eb";
 let exposeWebBusy=false;
 const exposeWebCopy={
  "autorisation-requise":"Recherche non lancée : les autorisations Web de la plateforme, de Lia et du profil, dont l’accord parental, doivent être actives.",
  "aucune-source-autorisee":"Recherche non lancée : aucune source autorisée à la fois pour la matière et le profil.",
  "autorisation-revoquee":"Autorisation retirée : aucun lien n’est affiché.",
  "quota-web-indisponible":"Le quota Web n’est pas disponible. Aucun appel n’a été lancé.",
  "budget-expose-epuise":"Le seul appel autorisé pour cet exposé a déjà été réservé. Pas de relance automatique.",
  "liaison-indisponible":"La recherche n’a pas pu être confirmée. Pas de relance automatique.",
  "aucun-resultat-confirme":"Aucune source admissible n’a été confirmée lors de la tentative."
 };
 function exposeWebPanel(f){
  if(f?.scenarioWeb!==firstExposeKey)return "";
  const result=exposeWebView.get(f.id);
  const links=list(result?.liens).slice(0,4).flatMap(x=>{
   try{
    const u=new URL(x?.url);
    if(u.protocol!=="https:"||u.hostname!==x.domaine||u.username||u.password||u.port||u.search||u.hash)return [];
    const name=decodeURIComponent(u.pathname.split("/").filter(Boolean).at(-1)||u.hostname).replace(/[-_]+/g," ").slice(0,140);
    return ['<li><a href="'+e(u.href)+'" target="_blank" rel="noopener noreferrer">'+e(name)+'</a> <span class="mini">· '+e(u.hostname)+'</span></li>'];
   }catch{return [];}
  });
  const button=exposeWebBusy||result?.liaison===1||result?.statut==="budget-expose-epuise"?"":ui.action("expose-web","Chercher des sources Web pour l’exposé SVT");
  return '<aside class="discussion-career" aria-label="Sources Web pour l’exposé"><strong>Sources Web pour l’exposé · 1 appel maximum</strong><p>Brave reçoit seulement les mots-clés pédagogiques, pas ta discussion. Les liens ne sont pas lus automatiquement. Vérifie le domaine après ouverture. Ne saisis aucune donnée personnelle. Garde une idée par source, reformule-la et cite le titre et l’éditeur. Distingue une explication générale des exemples de La Réunion.</p>'+
   (exposeWebBusy?'<p role="status">Recherche en cours…</p>':result?'<p role="status">'+e(links.length?"Sources trouvées par la recherche Web. Vérifie leur pertinence avant de les citer.":exposeWebCopy[result.statut]||exposeWebCopy["liaison-indisponible"])+'</p>':"")+
   (links.length?'<ol>'+links.join("")+'</ol>':"")+button+'</aside>';
 }
 async function outboundExposeWeb(){
  const f=active();if(busy||exposeWebBusy||f?.scenarioWeb!==firstExposeKey||exposeWebView.get(f.id)?.liaison===1)return;
  exposeWebBusy=true;render();
  try{
   const r=await request("/api/lia","POST",{message:"Chercher des sources Web pour l’exposé SVT",rechercheWeb:true,source:"expose-svt-recherche"});
   if(r?.type!=="sources-expose")throw Error("Réponse inattendue");
   exposeWebView.set(f.id,{statut:r.statut,liaison:r.liaison,liens:r.liens});
  }catch{exposeWebView.set(f.id,{statut:"liaison-indisponible",liaison:0,liens:[]});}
  finally{exposeWebBusy=false;render();}
 }

 let painted, sending=null;
 // Les fiches Métiers fixent le professeur à partir des données publiées, pas du paramètre agent.
 const career=typeof careerTeaching!=="undefined"?careerTeaching.fromLocation(location):null;
 const planning=planningLia(location,schoolOnly&&role==="eleve"&&new URLSearchParams(location.search).get("depuis")==="famille"?"solo":role);
 const bound=()=>typeof notionDialogue!=="undefined"?notionDialogue.describe(active()?.notionAnchor):null;
 const hand=()=>typeof notionDialogue!=="undefined"?notionDialogue.handoff(active()):null;
 const tutorRoutes=Object.freeze({"prof-college-maths":{"label":"Prof de maths · collège","notion":"pythagore","title":"Pythagore"},"prof-college-svt":{"label":"Prof de SVT · collège","notion":"genetique-et-heredite","title":"Génétique et hérédité"},"prof-college-francais":{"label":"Prof de français · collège","notion":"ecrire-et-reecrire-c4","title":"Écrire, argumenter et réécrire"}}), tutorId=!location.hash&&role==="eleve"?new URLSearchParams(location.search).get("tuteur"):null;
 const tutor=tutorId&&Object.hasOwn(tutorRoutes,tutorId)?tutorRoutes[tutorId]:null;
 const knownNotion=slug=>legal.has(slug)||!!tutor&&slug===tutor.notion||!!career&&slug===career.slug||!!bound()&&slug===active()?.notionAnchor;
 const team=career?{...ui.team,[career.agent]:career.agent==="lia"?ui.team.lia:career.label}:tutor?{...ui.team,[tutorId]:tutor.label}:ui.team;
 const linkedAgent=typeof URLSearchParams==="function"&&!location.hash?new URLSearchParams(location.search||"").get("agent"):null;
 if(career){
  selected=undefined;
  drafts.set(selected,{text:career.text,notion:career.slug,agent:career.agent,career});
 }else if(tutor){
  selected=undefined;drafts.set(selected,{text:"",notion:tutor.notion,agent:tutorId});
 }else if(planning){
  selected=undefined;drafts.set(selected,{text:planning.text,notion:"",agent:"lia"});
 }else if(linkedAgent&&linkedAgent!=="lia"&&Object.hasOwn(ui.team,linkedAgent)){
  selected=undefined;
  drafts.set(selected,{text:"",notion:"",agent:linkedAgent});
 }
 let writeError=false;
 const active=()=>threads.find(f=>f.id===selected)||null;
 const kind=f=>f?.kind||"Lia";
 function update(){
  try{sessionStorage.setItem(storage,JSON.stringify(threads.filter(f=>!f.demoClaire)));writeError=false;}
  catch{writeError=true;}
 }
 const defaults=()=>({text:"",notion:"",agent:"lia"});
 const draft=()=>{
  const h=hand(), f=active();
  return drafts.get(selected)||{...defaults(),text:h&&!f.turns.length?h.draft:"",agent:h?.agent||bound()?.agent||"lia",notion:h?.mode==="lia"?"":f?.notionAnchor||f?.notion||""};
 };
 const recipients=()=>bound()?{...team,[bound().agent]:bound().label}:team;
 function snapshot(){
  const v=out.querySelector("#recette-message");
  if(v){const d=draft();drafts.set(selected,{...d,text:v.value,notion:out.querySelector("#recette-notion").value});}
 }
 function anchor(f){
  if(typeof history==="undefined")return;
  history.replaceState(null,"",location.pathname+location.search+(f?"#fil="+f.id:""));
 }
 function open(f){
  selected=f?.id;view="journal";listOpen=false;mentionOpen=false;actionPending="";status="";anchor(f);
 }
 function create(){
  if(threads.filter(f=>!f.demoClaire).length>=30){status="Cet onglet contient déjà 30 fils. Retire un fil pour en créer un autre.";return null;}
  const f={id:crypto.randomUUID(),title:"Nouveau fil",kind:"Lia",turns:[],pairs:[],sources:[],related:[],participants:[]};
  threads.unshift(f);open(f);category="all";query="";update();return f;
 }
 function summary(f){
  if(f?.demoClaire)return '<h3>Résumé de la démonstration</h3><p>'+e(f.summary)+'</p>';
   const pairs=list(f?.pairs);
  if(!pairs.length)return '<h3>Résumé du fil</h3><p>Aucun échange à résumer.</p>';
  const items=pairs.slice(-8).map(x=>'<li><strong>'+e(x.question)+'</strong><p>'+e(x.reponse?x.reponse.slice(0,260)+(x.reponse.length>260?"…":""):"Question restée ouverte.")+'</p></li>').join("");
  return '<h3>Résumé du fil</h3><p class="mini">Récapitulatif local des derniers échanges. Les questions sans synthèse restent visibles.</p>'+
   (real&&sonnet?'<p class="mini">Si tu envoies le brouillon, Lia recevra au plus les trois derniers échanges pertinents.</p>'+ui.action("draft-summary","Préparer une demande de résumé à Lia (Sonnet)"):"")+'<ol class="discussion-resource-list">'+items+'</ol>';
 }
 function exchange(f){
  if(f?.demoClaire)return {body:'<aside class="discussion-career" aria-label="Fil de démonstration"><strong>Démo · réponses simulées</strong><p>Exemple fictif, écrit pour la recette. Aucun appel IA. Ouvre un nouveau fil pour poser ta propre question.</p></aside>'+ui.thread(f,"recette-fil",false),composer:""};
  const d=draft(), fixed=bound(), h=hand(), choices=recipients();
  const suggestions=ui.tests.map(([id,n])=>ui.action("starter",n,id,"discussion-chip")).join("");
  const mention=mentionOpen?'<div class="discussion-picker" id="discussion-picker" aria-label="Choisir un destinataire">'+Object.entries(choices).map(([id,name])=>ui.action("mention",name,id)).join("")+'</div>':"";
  const selectedRecipient=d.agent!=="lia"?'<p class="discussion-recipient">Destinataire demandé : <strong>'+e(choices[d.agent])+'</strong> '+ui.action("mention","Retirer la mention","lia")+'</p>':"";
  const opt=ui.options(fixed?{...(h?.mode==="lia"?{"":"Lia choisit les notions"}:{}),[f.notionAnchor]:fixed.title}:{"":"Laisser le Worker choisir",fractions:"Fractions",pythagore:"Pythagore",...(tutor?{[tutor.notion]:tutor.title}:{}),...(d.career?{[d.career.slug]:d.career.title}:{})},d.notion);
  const related=d.career?'<aside class="discussion-career" aria-label="Contexte du brouillon"><strong>'+e(d.career.job)+' · '+e(d.career.title)+'</strong><p>'+
   (d.career.agent==="lia"?'Pas de professeur dédié pour cette notion et ce niveau. Le brouillon est proposé à Lia.':'Le professeur de la matière est demandé à Lia. Son avis dépend des autorisations du compte.')+
   '</p><a href="'+e(d.career.notionUrl)+'">Lire la notion</a> <a href="'+e(d.career.jobUrl)+'">Retour au métier</a></aside>':"";
  const agendaOrigin=planning?.source==="agenda-parent"||f?.origin==="agenda-parent";
  const context=agendaOrigin?'<aside class="discussion-career" aria-label="Contexte Agenda"><strong>Mon Agenda · Aide à la planification</strong><p>Seule ta question est transmise. Aucun événement de ton agenda n’est ajouté.</p><a href="'+e(planning?.returnTo||"/maquette-parcours/agenda")+'">Retour à Mon Agenda</a></aside>':planning?'<aside class="discussion-career" aria-label="Contexte du brouillon"><strong>Depuis '+e(planning.label)+'</strong><p>Aucun événement, nom, réponse d’évaluation ni résultat ajouté à ton message.</p><a href="'+e(planning.returnTo)+'">Retour : '+e(planning.label)+'</a></aside>':"";
  const notionLink=h?notionDialogue.handoffPanel(f):fixed?'<aside class="discussion-career"><strong>Discussion de notion · '+e(fixed.title)+'</strong><p><a href="'+e(notionDialogue.url(f.notionAnchor,f.notionMetier))+'">Revenir à la fiche et poursuivre</a></p></aside>':"";
  const samples='<details class="discussion-samples"><summary>Exemples et notion</summary><div class="discussion-starters">'+(fixed?"":suggestions)+'</div><label class="module-control discussion-option">Notion <select id="recette-notion">'+opt+'</select></label></details>';
  return {body:notionLink+related+context+ui.thread(f,"recette-fil",!!sending&&f?.id===sending)+exposeWebPanel(f),
   composer:blockedIA?'<aside class="discussion-career"><strong>Échanges IA non disponibles</strong><p>Vérifie le forfait de recette, le solde de ton périmètre et, pour un élève, l’accord parental. Les guides de notion restent disponibles sans IA.</p><a href="/maquette-parcours/parcours#notions">Ouvrir les notions</a></aside>':'<form class="module-form discussion-composer" id="recette-question-form" aria-describedby="discussion-scope"><label class="sr" for="recette-message">Ta question</label><textarea id="recette-message" maxlength="500" rows="2" required placeholder="Écris à Lia…">'+e(d.text)+'</textarea><div class="discussion-send"><div class="discussion-composer-tools"><button type="button" class="secondary discussion-agent-toggle" data-action="toggle-mention" aria-label="Choisir un agent" aria-expanded="'+mentionOpen+'">Choisir un agent</button>'+samples+'</div>'+ui.sendButton("Envoyer à Lia",busy)+'</div>'+selectedRecipient+mention+'</form>'};
 }
 function render({tail=false}={}){
  liaVoice.stop();
  feed.before(painted);
  const f=active(), filtered=threads.filter(t=>(category==="all"||kind(t)===category)&&ui.matches(t,query));
  const quotaText=quota===null?"":'<span class="discussion-quota">Échanges restants : '+quota+'</span>';
  const pending=f?.demoClaire?"":ui.formActions(f,actionPending,true);
  const scope='<footer class="discussion-footer"><p id="recette-message-status" role="status">'+e(status)+'</p><p id="discussion-scope" class="mini">Worker de préprod · '+(real?("Claude Haiku pour la discussion. "+(sonnet?"Sonnet pour les résumés. ":"Résumé local uniquement pour le moment. ")+"En cliquant sur Envoyer à Lia, tu envoies ton message au modèle. Utilise seulement des exemples fictifs."):authorized?"Compte Parent autorisé pour le modèle réel. Le contrôle fournisseur n’est pas encore confirmé ; la réponse reste simulée.":"Mode simulé, aucun appel au modèle.")+' · Web désactivé. Les fils restent dans cet onglet, séparés par compte.'+(writeError?" Le navigateur ne permet pas la sauvegarde locale.":"")+'</p>'+quotaText+(authorized&&!real?'<p class="mini">Le contrôle utilise uniquement un exemple fictif avec chacun des deux modèles ; aucun message de ce fil n’est utilisé.</p>'+ui.action("verify-provider","Valider les modèles IA"):"")+'</footer>';
  const chat=view==="journal"?exchange(f):null;
  const guideParent=liaisonProgrammeParent(location,role)==="guide"?afficherLiaProgrammeParent({allowAI:real&&authorized&&!blockedIA}):"";
  out.innerHTML=guideParent+ui.frame({filtered,total:threads.length,kind,category,query,th:f,view,mode:f?.demoClaire?"Démo · échanges simulés":real?"Compte de recette · IA réelle":"Compte de recette · Simulé",listOpen,
   body:pending+(chat?.body??(view==="ressources"?ui.resources(f,true):summary(f))),composer:chat?.composer,teamHtml:ui.teamPanel(true,draft().agent),footer:scope});
  painted=selected;feed.after(selected,{tail});
  const c=out.querySelector('#recette-question-form');
  const isLia=()=>id==='enfant-foyer-claire'&&!blockedIA&&draft().agent==='lia'&&!out.querySelector('article.discussion-main[data-kl-show-human]');
  if(c&&isLia()){
   klLiaMicrophoneUI(c,{request,getComposer:()=>out.querySelector('#recette-message'),eligible:isLia,
     ready:on=>{claireVocal=on;liaVoice.mode(on);}});
   const toggle=c.querySelector('[data-kl-voice-input] input[type=checkbox]');if(toggle)toggle.checked=claireVocal;
  }
 }
 function focus(id){out.querySelector(id)?.focus();}
 function search(v){
  snapshot();const input=out.querySelector("#chat-search");query=clip(v,100);const pos=input.selectionStart;
  render();const next=out.querySelector("#chat-search");next.focus();next.setSelectionRange?.(Math.min(pos??query.length,query.length),Math.min(pos??query.length,query.length));
 }
 const onInput=ev=>{if(ev.target.id==="chat-search")search(ev.target.value);};
 const onChange=ev=>{
  if(ev.target.id==="chat-filter"&&kinds.has(ev.target.value)){
   snapshot();category=ev.target.value;render();focus("#chat-filter");
  }
 };
 const onClick=ev=>{
  const button=ev.target.closest("button"), name=button?.dataset.action, value=button?.dataset.val;
  const tab=button?.dataset.tab;
  if(!button||!name&&!tab)return;
  if(name==="lia-voix"){if(/^\d{1,2}$/.test(value))void liaVoice.click(ev,button,active()?.turns[Number(value)]);return;}
  snapshot();
  if(name==="expose-web"){void outboundExposeWeb();return;}
  if(active()?.demoClaire&&["rename","remove","confirm-remove","draft-summary","starter","compose"].includes(name))return;
  if(tab&&tabs.has(tab)){view=tab;actionPending="";render();focus('[data-tab="'+tab+'"]');return;}
  if(name==="show-list"){listOpen=!listOpen;render();focus(listOpen?"#chat-search":'[data-action="show-list"]');return;}
  if(name==="compose"){view="journal";listOpen=false;actionPending="";render();focus("#recette-message");return;}
  if(name==="thread"){
   const f=threads.find(t=>t.id===value);if(!f)return;
   open(f);render();focus("#discussion-title");return;
  }
  if(name==="new"){const f=create();render();if(f)focus("#recette-message");return;}
  if(name==="draft-summary"&&real&&sonnet&&active()&&!busy){
   const f=active(), entries=list(f.pairs).filter(x=>x?.question&&x?.reponse).slice(-3);
   if(!entries.length)return;
   drafts.set(selected,{...draft(),agent:"lia",text:"Résume les derniers échanges de ce fil : ce que nous avons compris, la question encore ouverte et la prochaine étape.",useHistory:true});
   view="journal";render();focus("#recette-message");return;
  }
  if(name==="verify-provider"&&authorized&&!real&&!busy){
   snapshot();busy=true;status="Contrôle des deux modèles en cours…";render();
   request("/maquette/lia-mode","POST")
    .then(x=>{real=x.reel===true;sonnet=x.sonnet===true;status=real?(sonnet?"Haiku et Sonnet validés. Tu peux envoyer ta question.":"Haiku validé ; résumé local uniquement pour le moment."):"Haiku n’est pas encore confirmé. La simulation reste active.";})
    .catch(e=>{status=explain(e);})
    .finally(()=>{busy=false;render();focus("#recette-message");});
   return;
  }
  if(name==="starter"){
   const example=ui.tests.find(x=>x[0]===value);if(!example)return;
   drafts.set(selected,{...draft(),text:example[2],notion:example[0]});render();focus("#recette-message");return;
  }
  if(name==="toggle-mention"){mentionOpen=!mentionOpen;render();focus(mentionOpen?"#discussion-picker button":'[data-action="toggle-mention"]');return;}
  if(name==="mention"&&Object.hasOwn(recipients(),value)){
   drafts.set(selected,{...draft(),agent:value});view="journal";mentionOpen=false;render();focus("#recette-message");return;
  }
  if(name==="rename"||name==="remove"){
   if(busy)return;actionPending=name;render();focus(name==="rename"?"#chat-rename":'[data-action="confirm-remove"]');return;
  }
  if(name==="cancel-op"){actionPending="";render();focus("#discussion-title");return;}
  if(name==="confirm-remove"&&!busy&&active()){
   threads=threads.filter(t=>t.id!==selected);drafts.delete(selected);open(threads[0]);update();render();focus("#discussion-title");
  }
 };
 async function message(){
  snapshot();
  if(busy)return;
  const h=hand(), d={...draft()}, text=d.text.trim();if(!text)return;
  const f=active()||create();if(!f){render();return;}
  if(!f.turns.length&&!f.notionAnchor){f.title=planning?.title||text.slice(0,65);if(planning?.source)f.origin=planning.source;}
  if(d.agent!=="lia"){f.kind=d.agent==="maths"?"Groupes":d.agent.startsWith("prof-")?"Profs":"Conseillers";}
  if(legal.has(d.notion)){f.related=[...new Set([...list(f.related),d.notion])];}
  const prior=list(f.pairs).filter(x=>x.reponse&&(!d.notion||!x.notion||x.notion===d.notion)).slice(-3);
  const wantsRecap=/^(?:(?:fais(?:-moi)?|donne(?:-moi)?|r[eé]dige|pr[eé]pare)\s+(?:(?:un|le)\s+)?r[eé]sum[eé]\b|r[eé]sum[eé]r?\b|synth[eé]tis[eé]r?\b)/i.test(text);
  const recapPairs=list(f.turns).slice(-24).reduce((p,t)=>{
    if(t.type==="user"&&typeof t.text==="string")p.push({question:t.text.slice(0,420),reponse:""});
    else if(t.type==="agent"&&t.agent==="lia"&&typeof t.text==="string"&&p.length&&!p.at(-1).reponse)p.at(-1).reponse=t.text.slice(0,420);
    return p;
  },[]).filter(pair=>!/r[eé]sum[eé]|synth[eé]tis/i.test(pair.question)).slice(-4);
  const pair={question:text,reponse:"",notion:d.notion||""};
  f.pairs=[...list(f.pairs),pair].slice(-10);
  f.turns=[...f.turns,{type:"user",author:"Toi",text,at:Date.now()}].slice(-36);
  drafts.set(f.id,{...d,text:"",agent:h?.agent||bound()?.agent||"lia",useHistory:false});busy=true;sending=f.id;status="";update();render({tail:true});focus("#recette-message");
  let sendFailed=false,voiceTurn=null;
  try{
   const context=h&&h.recap?[{question:h.question,reponse:h.recap},...prior.slice(-2).map(x=>({question:x.question.slice(0,450),reponse:x.reponse.slice(0,450)}))]:null;
   const fromAgenda=f.origin==="agenda-parent"&&d.agent==="lia"&&!d.notion;
   const body={message:text,langue:"fr",rechercheWeb:false,...(fromAgenda?{source:"agenda-parent"}:{}),
     ...(knownNotion(d.notion)?{notion:d.notion}:{}),
     ...(d.agent!=="lia"?{destinataires:[d.agent]}:{}),
     ...(!fromAgenda&&(wantsRecap?{historique:recapPairs}:context?{historique:context}:prior.length&&(!!bound()||d.useHistory||/^(?:(?:fais(?:-moi)?|donne(?:-moi)?|r[eé]dige|pr[eé]pare)\s+(?:(?:un|le)\s+)?r[eé]sum[eé]\b|r[eé]sum[eé]r?\b|synth[eé]tis[eé]r?\b)/i.test(text)||/^(?:(?:et\b|donc\b|pourquoi\b|comment\b|peux-tu\b|tu peux\b)|.{0,45}\b(?:reprends|rappelle|explique autrement)\b)/i.test(text))?
      {historique:prior.map(x=>({question:x.question.slice(0,450),reponse:x.reponse.slice(0,450)}))}:{}))};
   const res=await request("/api/lia","POST",body);
   const answer=clip(res.texte,2600)||list(res.segments).slice(0,8).map(s=>clip(s.texte,400)).join(" ").trim();
   const notion=legal.has(res.notion)?res.notion:d.notion;
   if(knownNotion(notion)){f.notion=notion;pair.notion=notion;f.related=[...new Set([...list(f.related),notion])];}
   const exposeGuide=res.type==="guide"&&res.skill==="oral-expose-v1"&&res.recetteLia?.appels===0;
   if(exposeGuide&&res.scenarioWeb===firstExposeKey)f.scenarioWeb=firstExposeKey;
   pair.reponse=res.type==="lia"||exposeGuide?answer:"";
   if(answer)f.turns.push({type:"agent",author:res.type==="lia"?"Lia · Worker préprod":exposeGuide?"Lia · guide oral sans IA":res.type==="guide"?"Guide Mon Agenda · sans IA":"Message du Worker",text:answer,agent:res.type==="lia"||exposeGuide?"lia":null,at:Date.now()});
   if(answer&&(res.type==="lia"||exposeGuide)&&klLiaVoiceTicket.test(res.liaVoix||"")){voiceTurn=f.turns.at(-1);Object.defineProperty(voiceTurn,"liaVoix",{value:res.liaVoix});}
   if(!answer||(res.type!=="lia"&&!exposeGuide)){sendFailed=true;const currentDraft=drafts.get(f.id);if(!currentDraft?.text?.trim())drafts.set(f.id,{...d,text});f.turns.push({type:"err",author:"Pas encore de réponse",text:"La question reste ouverte. Elle a été conservée pour que tu puisses la préciser ou la renvoyer."});}
   for(const a of list(res.avis).slice(0,4))if(clip(a.texte,1200))f.turns.push({type:"agent",author:clip(a.nom||a.agent,60)||"Avis du Worker",text:clip(a.texte,1200),agent:clip(a.agent||a.id,75),at:Date.now()});
   const related=list(res.sources).slice(0,12).flatMap(x=>{
    if(!x||!clip(x.titre,100))return [];
    return [{title:clip(x.titre,100),excerpt:clip(x.description,420),notion:x.type==="maquette"&&legal.has(x.id)?x.id:null}];
   });
   f.sources=[...new Map([...list(f.sources),...related].map(x=>[x.title+":"+x.excerpt,x])).values()].slice(-12);
   f.participants=[...new Set(["Lia",...list(f.participants),...list(res.avis).map(a=>clip(a.nom||a.agent,60)).filter(Boolean)])].slice(0,10);
   f.turns=f.turns.slice(-36);
   const count=res.llm?.quota?.restants??res.quota?.restantes??res.quota?.restants;
   if(Number.isSafeInteger(count)&&count>=0)quota=count;
   const consulted=list(res.destinataires?.consultes);
   const models=list(res.recetteLia?.modeles).map(m=>m==="anthropic/claude-haiku-5.5"?"Claude Haiku 5.5":m==="anthropic/claude-sonnet-5.5"?"Claude Sonnet 5.5":null).filter(Boolean);
   if(active()===f)status=(exposeGuide?"Guide Lia préparé sans appel IA, sans Web et sans modifier l’agenda.":res.recetteLia?.mode==="reel"&&models.length?"Appel réel confirmé : "+models.join(", ")+".":res.recetteLia?.mode==="guide"?"Guide sans IA : aucune réponse du modèle n’a été confirmée.":res.recetteLia?.mode==="fallback"?"Aucun appel réel confirmé pour ce tour.":Number.isInteger(res.llm?.appels)&&!real?res.llm.appels+" appel(s) simulé(s) sur le Worker.":"Réponse reçue du Worker.")+
    (d.agent!=="lia"&&!consulted.some(x=>x===d.agent||x?.id===d.agent||x?.agent===d.agent)&&!list(res.avis).some(a=>a?.agent===d.agent||a?.id===d.agent)?" Aucun avis du destinataire demandé n’a été confirmé.":"");
  }catch(err){
   sendFailed=true;snapshot();
   const currentDraft=drafts.get(f.id);
   if(!currentDraft?.text?.trim())drafts.set(f.id,{...d,text});
   f.turns=[...f.turns,{type:"err",author:"Envoi non abouti",text:explain(err)}].slice(-36);
   if(active()===f)status=explain(err)+(!currentDraft?.text?.trim()?" Ta question est remise dans le brouillon.":" Le nouveau brouillon a été conservé.");
  }finally{
   const composing=out.querySelector("#recette-message")===document.activeElement;
   if(!sendFailed)snapshot();
   busy=false;sending=null;update();render();
   if(claireVocal&&id==='enfant-foyer-claire'&&d.agent==='lia'&&voiceTurn&&active()===f&&view==='journal'&&!out.querySelector('article.discussion-main[data-kl-show-human]')){
    const i=f.turns.indexOf(voiceTurn),read=out.querySelector('[data-action="lia-voix"][data-val="'+i+'"]');
    if(read)void liaVoice.click(null,read,voiceTurn);
   }
   if(composing&&active()===f&&view==="journal")out.querySelector("#recette-message")?.focus({preventScroll:true});
  }
 }
 out.addEventListener("keydown",ui.submitKey);
 function onSubmit(ev){
  if(ev.target.id==="recette-question-form"){ev.preventDefault();if(!active()?.demoClaire)void message();}
  else if(ev.target.dataset.form==="rename-chat"){
   ev.preventDefault();const title=out.querySelector("#chat-rename").value.trim().slice(0,70),f=active();if(!title||!f)return;
   f.title=title;actionPending="";update();render();focus("#discussion-title");
  }
 }
 out.addEventListener("input",onInput);out.addEventListener("change",onChange);out.addEventListener("click",onClick);out.addEventListener("submit",onSubmit);
 render();
}

/* Le Bureau réutilise la même hiérarchie en démo et en recette connectée. */
const bureauUi=(()=>{
 const root="/maquette-parcours";
 const roleViews={
  eleve:{title:"Ton espace pour avancer",tip:"Retrouve la prochaine séance, les travaux reçus et ton suivi, sans passer d’un écran à l’autre.",tasks:"Travaux donnés par ta famille et tes professeurs",href:"/famille",action:"Voir mes travaux",agenda:"Ouvrir mon agenda"},
  parent:{title:"Accompagner au bon moment",tip:"Suis les travaux donnés à la maison et repère la prochaine échéance avant d’en parler ensemble.",tasks:"Travaux donnés en famille",href:"/famille",action:"Ouvrir l’espace famille",agenda:"Ouvrir mon agenda"},
  prof:{title:"Préparer la suite avec ta classe",tip:"Retrouve tes travaux attribués, les prochaines échéances et les raccourcis vers ta classe.",tasks:"Travaux donnés à mes élèves",href:"/enseigner",action:"Ouvrir l’espace prof",agenda:"Ouvrir mon agenda"},
  solo:{title:"Choisir ton prochain pas",tip:"Planifie une séance à ton rythme, puis ouvre ton parcours, une notion ou un atelier.",tasks:"Travail en autonomie",href:"/apprendre",action:"Ouvrir le catalogue",agenda:"Ouvrir mon agenda"}
 };
 const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function today(){
  const parts=new Intl.DateTimeFormat("en",{timeZone:"Indian/Reunion",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
  const get=n=>parts.find(p=>p.type===n)?.value;
  return [get("year"),get("month"),get("day")].join("-");
 }
 function civil(d){
  if(typeof d!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(d))return "";
  const value=new Date(d+"T12:00:00Z");
  return Number.isFinite(value.getTime())&&value.toISOString().slice(0,10)===d?d:"";
 }
 const human=d=>civil(d)?new Intl.DateTimeFormat("fr-FR",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"}).format(new Date(d+"T12:00:00Z")):"";
 const dateTag=d=>civil(d)?'<time datetime="'+esc(d)+'">'+esc(human(d))+'</time>':"";
 const timeTag=t=>/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(t||"")?'<time datetime="'+t+'">'+t.slice(0,2).replace(/^0/,"")+' h'+(t.slice(3)==="00"?"":" "+t.slice(3))+'</time>':"";
 const link=(href,label,kind="secondary")=>'<a class="'+kind+'" href="'+esc(href)+'">'+esc(label)+'</a>';
 const panel=(name,body,extra="")=>'<section class="card desk-panel" '+extra+'><h2>'+esc(name)+'</h2>'+body+'</section>';
 const jobFrom=m=>m.origin==="famille"?"Famille":m.origin==="enseigner"?"Professeur":"";
 const titleList=xs=>'<ul class="desk-links-list">'+xs.map(x=>'<li>'+link(x.href,x.label)+(x.info?'<p>'+esc(x.info)+'</p>':'')+'</li>').join("")+'</ul>';
 const illustration='<svg class="desk-hero-art" viewBox="0 0 310 200" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><path d="M37 134C-1 75 29 11 109 16c64 3 81 45 150 36 42-5 56 50 31 97-27 53-188 64-253-15Z" fill="#253e74"/><path d="M46 156c70 18 153 15 213-88" fill="none" stroke="#90b5fa" stroke-width="2" stroke-dasharray="4 7"/><g transform="translate(52 32) rotate(-8 76 57)"><rect x="4" y="6" width="146" height="112" rx="14" fill="#0c1d3f"/><rect width="146" height="112" rx="14" fill="#eaf3ff"/><path d="M0 14A14 14 0 0 1 14 0h118a14 14 0 0 1 14 14v20H0Z" fill="#668bf1"/><path d="M30-6v15m87-15v15" stroke="#bceadf" stroke-width="5" stroke-linecap="round"/><g fill="#cbdcf9"><rect x="18" y="49" width="24" height="15" rx="4"/><rect x="51" y="49" width="24" height="15" rx="4"/><rect x="84" y="49" width="40" height="15" rx="4"/><rect x="18" y="75" width="24" height="15" rx="4"/><rect x="84" y="75" width="40" height="15" rx="4"/></g><rect x="51" y="75" width="24" height="15" rx="4" fill="#4177de"/><path d="m57 82 4 4 7-7" fill="none" stroke="white" stroke-width="2" stroke-linecap="round"/></g><g transform="translate(168 107) rotate(6)"><rect width="105" height="53" rx="12" fill="#d2f3e9"/><circle cx="23" cy="27" r="13" fill="#24796f"/><path d="m18 27 3 3 7-7" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="43" y="17" width="44" height="5" rx="3" fill="#386e76"/><rect x="43" y="30" width="31" height="5" rx="3" fill="#70aaa1"/></g><path d="M259 39v12m-6-6h12M40 104v12m-6-6h12" stroke="#a5cbff" stroke-width="2" stroke-linecap="round"/><circle cx="117" cy="174" r="5" fill="#a5cbff"/></svg>';
 function sessions(rows){
  const current=today();
  return (Array.isArray(rows)?rows:[]).flatMap(a=>{
   const [day,hour]=String(a.slot||"").split(" · ");
   return civil(day)&&day>=current&&!a.done?[{title:a.title,day,hour,minutes:a.duration,job:a.job}]:[];
  }).sort((a,b)=>(a.day+a.hour).localeCompare(b.day+b.hour));
 }
 function tasks(rows){
  const active=(Array.isArray(rows)?rows:[]).filter(a=>a&&a.status!=="archive");
  const now=today();
  const next=active.filter(a=>a.status!=="done").slice().sort((a,b)=>{
   const date=x=>civil(x.end)||"9999";
   const group=x=>date(x)==="9999"?2:date(x)<now?0:1;
   return group(a)-group(b)||date(a).localeCompare(date(b));
  });
  return {next,done:active.length-next.length,late:next.filter(t=>civil(t.end)&&t.end<now).length};
 }
 function deadline(t){
  if(!civil(t?.end))return '<span class="desk-status">Pas d’échéance</span>';
  return '<span class="desk-status'+(t.end<today()?' desk-status--late':'')+'">'+(t.end<today()?"Échéance passée · ":"À rendre le ")+dateTag(t.end)+'</span>';
 }
 function taskRows(ts,role){
  return ts.length?'<ul class="desk-task-list">'+ts.map(t=>'<li><div><strong>'+esc(t.title)+'</strong><p>'+esc([jobFrom(t),t.kind].filter(Boolean).join(" · "))+'</p></div>'+deadline(t)+'</li>').join("")+'</ul>':
    '<p class="desk-empty">'+(role==="solo"?"Aucun devoir imposé. Tu peux choisir un contenu ou réserver un créneau.":"Aucun travail actif à reprendre.")+'</p>';
 }
 function sessionRows(ts,unavailable){
  if(unavailable)return '<p class="desk-empty">L’agenda connecté n’a pas pu être lu. Les travaux restent accessibles.</p>';
  return ts.length?'<ol class="desk-session-list">'+ts.map(t=>'<li><div>'+dateTag(t.day)+(t.hour?' · '+timeTag(t.hour):'')+'</div><strong>'+esc(t.title)+'</strong><p>'+esc([Number.isInteger(t.minutes)&&t.minutes>0?t.minutes+" min":"",t.job].filter(Boolean).join(" · "))+'</p></li>').join("")+'</ol>':
    '<p class="desk-empty">Aucune prochaine séance datée.</p>';
 }
 const people={
  coach:["Coach de suivi","Planifier","agenda"],
  equipe:["Équipe professorale","Apprendre et s’évaluer","equipe"],
  famille:["Copilote famille","Accompagner à la maison","equipe"],
  enseignant:["Copilote enseignant","Préparer et relire","equipe"],
  lia:["Lia","Comprendre et relire","dialogue"],
  mehdi:["Mehdi","Explorer les métiers","orientation"],
  labo:["Tuteur des Labs","Pratiquer en atelier","labo"]
 };
 const arts={
  agenda:'<rect x="76" y="13" width="93" height="67" rx="12" fill="white"/><path d="M76 25a12 12 0 0 1 12-12h69a12 12 0 0 1 12 12v13H76" fill="currentColor"/><path d="M94 8v18m57-18v18" stroke="#fff" stroke-width="4" stroke-linecap="round"/><g fill="currentColor" opacity=".17"><rect x="89" y="45" width="18" height="10" rx="3"/><rect x="114" y="45" width="18" height="10" rx="3"/><rect x="139" y="45" width="18" height="10" rx="3"/><rect x="89" y="61" width="18" height="10" rx="3"/><rect x="139" y="61" width="18" height="10" rx="3"/></g><rect x="114" y="61" width="18" height="10" rx="3" fill="currentColor"/><path d="m118 66 3 2 6-5" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>',
  equipe:'<g transform="rotate(-8 122 48)"><rect x="89" y="13" width="66" height="67" rx="10" fill="white"/><rect x="104" y="6" width="36" height="15" rx="5" fill="currentColor"/><path d="M102 36h38m-38 12h38m-38 12h23" stroke="currentColor" stroke-opacity=".44" stroke-width="3" stroke-linecap="round"/><circle cx="148" cy="65" r="13" fill="currentColor"/><path d="m142 65 4 4 7-8" stroke="#fff" stroke-width="2.1" fill="none" stroke-linecap="round"/></g>',
  dialogue:'<path d="M68 20h70a10 10 0 0 1 10 10v17a10 10 0 0 1-10 10h-24L94 68V57H68a10 10 0 0 1-10-10V30a10 10 0 0 1 10-10Z" fill="white"/><path d="M75 34h54M75 43h38" stroke="currentColor" stroke-width="3" stroke-opacity=".46" stroke-linecap="round"/><path d="M131 49h32a9 9 0 0 1 9 9v9a9 9 0 0 1-9 9h-5v8l-11-8h-16a9 9 0 0 1-9-9v-9a9 9 0 0 1 9-9Z" fill="currentColor"/><circle cx="138" cy="62" r="2" fill="white"/><circle cx="146" cy="62" r="2" fill="white"/><circle cx="154" cy="62" r="2" fill="white"/>',
  orientation:'<circle cx="121" cy="47" r="38" fill="#fff"/><circle cx="121" cy="47" r="29" fill="none" stroke="currentColor" stroke-width="2" opacity=".48"/><path d="m131 23 3 32-25 16-2-29z" fill="currentColor"/><path d="m131 23-10 24-12 24-2-29z" fill="white" opacity=".42"/><circle cx="121" cy="47" r="4" fill="white"/><path d="M121 11v9m0 54v8M86 47h8m54 0h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  labo:'<circle cx="119" cy="47" r="37" fill="white"/><path d="M107 20h24m-20 1v19l-15 25a7 7 0 0 0 6 10h35a7 7 0 0 0 6-10l-15-25V21" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M104 60h31l5 8-3 3h-35l-3-3Z" fill="currentColor" opacity=".55"/><circle cx="120" cy="49" r="3" fill="currentColor"/><circle cx="125" cy="55" r="2" fill="currentColor"/>'
 };
 const atr=(id)=>'<svg viewBox="0 0 238 92" aria-hidden="true" focusable="false"><path d="M29 79C67 37 106 64 145 41c21-13 41-24 67-20" stroke="currentColor" stroke-opacity=".31" stroke-width="1.7" fill="none" stroke-dasharray="3 5"/><circle cx="35" cy="26" r="7" fill="currentColor" opacity=".21"/><circle cx="199" cy="67" r="6" fill="currentColor" opacity=".25"/><path d="M48 51v14m-7-7h14m132-29v12m-6-6h12" stroke="currentColor" stroke-opacity=".57" stroke-width="2" stroke-linecap="round"/>'+arts[id]+'</svg>';
 function agentCard(id,title,info,body,actions){
  const [name,mission,art]=people[id];
  return '<section class="card desk-agent desk-agent--'+id+'" aria-labelledby="desk-agent-'+id+'"><div class="desk-agent-art">'+atr(art)+'</div><div class="desk-agent-content"><p class="desk-agent-label">'+esc(name)+' <span aria-hidden="true">·</span> '+esc(mission)+'</p><h3 id="desk-agent-'+id+'">'+esc(title)+'</h3><p class="desk-agent-info">'+esc(info)+'</p><div class="desk-agent-actions">'+actions+'</div>'+body+'</div></section>';
 }
 function render({role,label,connected=false,schoolOnly=false,missions=[],appointments=[],agendaUnavailable=false,progress=null,workAnchor=false,extras="",supports={}}){
  const copy=roleViews[role]||roleViews.solo;
  const planned=sessions(appointments), t=tasks(missions), first=planned[0], priority=t.next[0];
  const href=workAnchor?"#bureau-travaux":root+copy.href;
  const qualified=connected?"Compte de recette":"Démonstration";
  const progressReady=connected&&role==="eleve"&&progress?.niveau==="3e"&&progress.simulation===true&&Number.isSafeInteger(progress.ouvertes)&&Number.isSafeInteger(progress.total)&&Number.isFinite(progress.moyenne);
  const numbers=new Intl.NumberFormat("fr-FR",{maximumFractionDigits:2});
  const right=first?'<p>Prochaine séance</p><strong>'+esc(first.title)+'</strong><div>'+dateTag(first.day)+(first.hour?' · '+timeTag(first.hour):'')+'</div>':
    priority?'<p>Travail à reprendre</p><strong>'+esc(priority.title)+'</strong><div>'+deadline(priority)+'</div>':
    '<p>Ton agenda</p><strong>'+esc(agendaUnavailable?"Agenda temporairement indisponible":"Pas de séance à venir")+'</strong><div>'+esc(agendaUnavailable?"Ouvre l’agenda pour réessayer.":"Choisis le moment où tu veux travailler.")+'</div>';
  const counters=role==="solo"?'<div><dt>Prochaines séances</dt><dd>'+(agendaUnavailable?"Indisponible":planned.length)+'</dd></div><div><dt>Devoirs</dt><dd>Aucun devoir imposé</dd></div>':
   '<div><dt>Travaux à faire</dt><dd>'+t.next.length+'</dd></div><div><dt>Terminés</dt><dd>'+t.done+'</dd></div><div><dt>Échéances passées</dt><dd>'+t.late+'</dd></div>';
  const summary=progressReady?'<div class="desk-inline-progress"><h4>Mon suivi en 3e</h4><p class="desk-progress-numbers"><strong>'+progress.ouvertes+' / '+progress.total+'</strong> notions ouvertes · <strong>'+numbers.format(progress.moyenne)+' %</strong> de moyenne</p><p><span class="demo-badge">Scores simulés</span></p>'+link(root+"/suivi","Consulter Mon suivi")+'</div>':"";
  const taskAction=role==="eleve"? (workAnchor?"Ouvrir mes évaluations":"Voir mes travaux") : copy.action;
  const placement=role==="parent"?"famille":role==="prof"?"enseignant":"equipe";
  const plan=agentCard("coach","Les prochains créneaux", "Un créneau clair pour savoir quand reprendre.",sessionRows(planned.slice(0,3),agendaUnavailable),link(root+"/agenda","Voir tout l’agenda","primary"));
  const visibleWork=role==="eleve"?t.next.filter(x=>x.origin!=="famille"):t.next;
  const work=agentCard(placement,role==="eleve"?"Travaux donnés par mes professeurs":copy.tasks,role==="eleve"?"Les consignes, les échéances et ta progression.":role==="parent"?"Les travaux de la maison et les résultats partagés.":"Les travaux envoyés et les retours à relire.",
   taskRows(visibleWork.slice(0,3),role)+(visibleWork.length>3?'<p class="mini">Et '+(visibleWork.length-3)+' autre(s) dans les travaux.</p>':'')+summary+(supports.work||""),
   link(href,role==="eleve"&&workAnchor?"Voir mes évaluations":copy.action,"primary")+
   (connected&&role==="eleve"&&!schoolOnly?link(root+"/discuter?agent=prof-college-maths","Solliciter le prof de maths"):""));
  const homeTasks=t.next.filter(x=>x.origin==="famille");
  const homeCard=role==="eleve"&&!schoolOnly?agentCard("famille","Travaux donnés par ma famille","Retrouve les activités proposées à la maison sans les confondre avec les devoirs de classe.",
    taskRows(homeTasks.slice(0,3),role)+(homeTasks.length>3?'<p class="mini">Et '+(homeTasks.length-3)+' autre(s) dans les travaux.</p>':''),
    link(root+"/famille","Ouvrir Famille","primary")):"";
  const lia=agentCard("lia","Questions, fils et notes","Reprends une discussion ou ouvre ta question. Tes notes ne sont pas envoyées à Lia.",supports.lia||"<p>Retrouve tes fils, les ressources et le résumé de l’échange.</p>",link(root+"/discuter","Discuter avec Lia","primary"));
  const mehdi=agentCard("mehdi","Des notions aux métiers","Relie ce que tu apprends à un geste ou à un projet concret.",supports.orientation||"<p>Le référentiel et la Boussole restent à portée de main.</p>",
   link(root+"/metiers","Explorer Métiers","primary")+(connected?link(root+"/discuter?agent=metiers","Solliciter Mehdi"):link(root+"/parcours#notions","Ouvrir mes notions")));
  const labo=agentCard("labo","Essayer par toi-même","Passe d’une notion à une expérience ou à un défi.","<p>Manipule dans un labo ou joue dans la préprod. Les liens externes sont signalés dans L’atelier.</p>",link(root+"/atelier#labs","Voir les labos","primary")+link(root+"/atelier#jeux","Voir les jeux"));
  const cards=role==="solo"?plan+lia+mehdi+labo:role==="eleve"?work+plan+homeCard+lia+mehdi+labo:work+plan+lia;
  const note=connected?"Choisis l’aide dont tu as besoin : préparer un travail, planifier une séance ou reprendre une discussion. Le mode de réponse de Lia est indiqué dans Discuter.":"Explore l’équipe de démonstration. Aucun agent n’est contacté." ;
  return '<div class="desk-dashboard"><section class="desk-hero" aria-labelledby="desk-title"><div class="desk-hero-copy"><p class="desk-overline">'+esc(qualified)+'</p><p class="desk-badge">'+esc(label)+'</p><h2 id="desk-title">'+esc(copy.title)+'</h2><p>'+esc(copy.tip)+'</p><div class="desk-actions">'+link(href,taskAction,"primary")+link(root+"/agenda",copy.agenda)+'</div></div><div class="desk-hero-side">'+illustration+'<div class="desk-next">'+right+'</div></div></section>'+
    '<dl class="desk-counts">'+counters+'</dl><section class="desk-team" aria-labelledby="desk-team-title"><div class="desk-team-head"><h2 id="desk-team-title">Ton équipe d’accompagnement</h2><p>'+esc(note)+'</p></div><div class="desk-agent-grid">'+cards+'</div></section>'+
    (extras?'<details class="desk-reperes"><summary>Repères du compte</summary><div class="desk-grid">'+extras+'</div></details>':"")+'</div>';
 }
 return {render,panel,titleList,link};
})();
"use strict";
const moduleId=document.body.dataset.module;
const ids={apprendre:"Apprendre",suivi:"Mon suivi",agenda:"Mon Agenda",bureau:"Mon Bureau",discuter:"Discuter",famille:"Famille",enseigner:"Espace prof"};
const names={eleve:"Enfant-élève",solo:"Solo",parent:"Parent",prof:"Professeur"};
const path="/maquette-parcours";
const refMetiers=moduleId==="apprendre"&&location.hash==="#referentiel-metiers";
const learnHash=moduleId==="apprendre"&&["#cahier","#favoris","#catalogue"].includes(location.hash)?location.hash.slice(1):null;
const firstThread=moduleId==="discuter"?/^#fil=([0-9a-z-]+)$/.exec(location.hash)?.[1]:null;
let state=demoPersonas.load();
const save=()=>demoPersonas.save(state);
const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const normalize=v=>String(v).normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase();
const out=$("module-body");
const say=s=>{$("module-status").textContent=s;};
const learningKey=()=>state.job+":"+state.level;
const j=()=>jobs[state.job];
const steps=()=>j()[state.level];
const checked=()=>state.completed[learningKey()]||[];
const rolesAllowed=()=>["apprendre","suivi","agenda","bureau","discuter","atelier","compte",...(["eleve","parent"].includes(state.role)?["famille"]:[]),...(state.role==="prof"?["enseigner"]:[])];
const moduleLink=(key,label=ids[key])=>'<a class="secondary" href="'+path+'/'+key+'">'+label+'</a>';
const card=(title,body)=>'<article class="card module-card"><h2>'+title+'</h2>'+body+'</article>';
const actions=body=>'<div class="actions">'+body+'</div>';
const tabs=(kind,obj,active)=>'<div class="module-options" role="group" aria-label="'+esc(kind)+'">'+Object.entries(obj).map(([id,label])=>'<button type="button" class="secondary" data-tab="'+esc(id)+'" aria-pressed="'+(id===active)+'">'+esc(label)+'</button>').join("")+'</div>';
const progress=(n,d,label)=>'<p><strong>'+n+' / '+d+'</strong> '+esc(label)+'</p><progress value="'+n+'" max="'+Math.max(d,1)+'" aria-label="'+esc(label)+'"></progress>';
const row=(title,detail,buttons="")=>'<div class="module-row"><div><strong>'+esc(title)+'</strong><p class="mini">'+esc(detail)+'</p></div>'+buttons+'</div>';
const btn=(action,label,val="")=>'<button type="button" class="secondary" data-action="'+action+'" data-val="'+esc(val)+'">'+esc(label)+'</button>';
const option=(value,label,current)=>'<option value="'+esc(value)+'"'+(value===current?' selected':'')+'>'+esc(label)+'</option>';
const missionDetails=m=>[(m.origin==="enseigner"?"Classe":"Famille"),m.subject,m.kind,m.end?"échéance "+m.end:"",demoPersonas.verdict(m),demoPersonas.score(m)].filter(Boolean).join(" · ");
const kpis=missions=>{
 const active=missions.filter(m=>m.status!=="archive");
 const count=k=>active.filter(m=>demoPersonas.status(m)===k).length;
 return '<p class="module-kpis"><span class="tag">'+count("done")+' terminé(s)</span><span class="tag">'+count("todo")+' à faire</span><span class="tag">'+count("late")+' en retard</span></p>';
};
const startTabs={apprendre:"parcours",suivi:"tableau",discuter:"journal",famille:"devoirs",enseigner:"classe"};
let current=learnHash||(refMetiers?"catalogue":startTabs[moduleId]), dataSet=refMetiers?"metiers":"notions", query="", selectedLevel="", page=12, missionFilter="all", discussionId=state.threads.some(t=>t.id===firstThread)?firstThread:null, chatFilter="all";
let workshopFeedback="";
function nav(){
 $("module-role").value=state.role;
 $("scenario-persona").textContent=demoPersonas.meta[state.role].name+" · "+demoPersonas.meta[state.role].label;
 $("sandbox-info").textContent=demoPersonas.meta[state.role].context+" Scénario local et fictif.";
}
function ready(){
 if(rolesAllowed().includes(moduleId))return true;
 const allowed=moduleId==="famille"?"Parent ou Enfant-élève":"Professeur";
 out.innerHTML=card("Aperçu réservé à ce profil","<p>Choisis <strong>"+allowed+"</strong> dans le sélecteur pour essayer ce module. Le changement de profil ne donne aucun droit dans KermicLab.</p>"+actions(moduleLink("apprendre","Aller à Apprendre")));
 return false;
}
function render(){
 nav();if(!ready())return;
 if(moduleId==="compte")return renderDemoAccount();
 if(moduleId==="apprendre")return renderLearn();
 if(moduleId==="suivi")return renderFollow();
 if(moduleId==="agenda")return richAgenda.render();
 if(moduleId==="atelier")return atelier.render();
 if(moduleId==="bureau")return renderDesk();
 if(moduleId==="discuter")return renderChat();
 return renderMissions(moduleId);
}
function renderDemoAccount(){
 const p=demoPersonas.meta[state.role], ui=globalThis.maquetteAccount, scope="demo:"+state.role;
 const session='<p><strong>'+esc(p.name)+' · '+esc(p.label)+'</strong></p><p>Tu utilises un profil de démonstration, sans compte connecté.</p><a class="primary" href="/maquette-parcours/comptes-recette?maquette=compte">Connecter un compte de recette</a>';
 if(!ui){out.innerHTML=card("Session et accès",session)+card("Profil et préférences",jobPicker());return;}
 out.innerHTML=ui.nav()+'<div class="module-grid account-grid">'+
 ui.panel("session-compte","Session et accès",session)+
 ui.pref(scope,'<p><span class="demo-badge">Démo</span> Choisis un métier et un niveau pour explorer un parcours. Cela ne change aucun droit.</p>'+jobPicker())+
 ui.panel("offre-compte","Offre et quotas","<p>Le mode démo ne lit aucun abonnement ni quota. Connecte un compte de recette pour consulter son offre.</p>")+
 ui.panel("donnees-compte","Compte et données","<p>Les données fictives de la démo restent dans cet onglet. Aucun identifiant de production n’est demandé ici.</p>"+actions(moduleLink("bureau","Explorer le bureau")+moduleLink("discuter","Essayer une discussion")))+'</div>';
 ui.bind(out,scope);
}
function jobPicker(){
 return '<label class="module-control">Métier <select id="module-job">'+Object.entries(jobs).map(([id,v])=>option(id,v.title,state.job)).join("")+'</select></label><label class="module-control">Niveau <select id="module-level">'+option("college","Collège",state.level)+option("lycee","Lycée",state.level)+'</select></label>';
}
const chooseQuiz={
 arch:["Quand tu augmentes la pente sans changer la base, la hauteur…","augmente","diminue"],
 weather:["Le maximum de la série est…","la mesure la plus élevée","la température à chaque heure"],
 dev:["À 5 pixels par image, en six images le personnage avance de…","30 pixels","11 pixels"],
 libre:["À 90°, sur le cercle du mini-atelier, le point est…","en haut","à gauche"]
};
function renderLearn(){
 const t=tabs("Outils pour apprendre",{parcours:"Mon parcours",catalogue:"Catalogue publié",cahier:"Mon cahier",favoris:"Mes favoris"},current);
 let body="";
 if(current==="catalogue"){
  body=card("Chercher un contenu",'<div class="module-grid"><label class="module-control">Contenus <select id="data-set">'+Object.entries({notions:"Notions",labs:"Labs",jeux:"Jeux",metiers:"Métiers"}).map(([id,n])=>option(id,n,dataSet)).join("")+'</select></label><label class="module-control">Recherche <input id="module-query" type="search" placeholder="Ex. Pythagore" value="'+esc(query)+'"></label>'+(dataSet==="notions"?'<label class="module-control">Niveau <select id="catalog-level">'+[["","Tous"],["primaire","Primaire"],["college","Collège"],["lycee","Lycée"]].map(([k,n])=>option(k,n,selectedLevel)).join("")+'</select></label>':'')+'</div><div id="module-results" class="module-catalog"></div><button id="module-more" type="button" class="secondary" data-action="more">Afficher plus</button><p class="module-backlinks"><a href="'+path+'/nouveautes">Voir les nouveautés « En cours »</a></p>');
 } else if(current==="cahier"){
  body=card("Mon cahier d’exploration",'<p>'+esc(j().task)+'</p><form class="module-form" data-form="note"><label class="module-control">Ma conclusion pour '+esc(j().title)+'<textarea id="module-note" rows="5" maxlength="400">'+esc(state.notes[learningKey()])+'</textarea></label><button class="primary">Enregistrer ma note</button></form>');
 } else if(current==="favoris"){
  body=card("Contenus gardés pour plus tard",state.favs.length?state.favs.map(x=>row(x.title,x.detail,btn("unfav","Retirer",x.id))).join(""):"<p>Aucun favori. Cherche un contenu dans le catalogue et garde-le pour plus tard.</p>");
 }else{
  const quiz=chooseQuiz[state.job];
  body='<div class="module-grid">'+card(esc(j().goal),'<p>'+esc(j().why)+'</p>'+jobPicker()+progress(checked().length,steps().length,"étapes terminées")+steps().map(([title,type,mn],i)=>row(title,type+" · "+mn+" min",btn("step",checked().includes(i)?"Annuler la validation":"Marquer faite",String(i)))).join(""))+
  card("Vérifier le geste du métier",'<p>'+quiz[0]+'</p>'+actions(btn("quiz",quiz[1],"ok")+btn("quiz",quiz[2],"no"))+(workshopFeedback?'<p class="module-block">'+esc(workshopFeedback)+'</p>':'')+'<p><a href="'+path+'/metiers#geste">Manipuler le mini-atelier</a></p>')+'</div>';
 }
 out.innerHTML=t+body;
 if(current==="catalogue")renderCatalog();
}
function catalog(){
 if(dataSet==="notions")return contenusPublies.notions.map(([title,mat,n,classes],ix)=>({id:"notion"+ix,title,detail:[mat,classes?.join(", ")].filter(Boolean).join(" · "),n}));
 if(dataSet==="labs")return contenusPublies.labs.map(([id,title,desc,cat])=>({id:"lab"+id,title,detail:cat+" · "+desc}));
 if(dataSet==="jeux")return contenusPublies.jeux.map(([title,cat],ix)=>({id:"jeu"+ix,title,detail:cat||"Jeu publié"}));
 return contenusPublies.metiers.map(([title,cat,n,...gestes],ix)=>({id:"metier"+ix,title,detail:[cat,n,...gestes].filter(Boolean).join(" · ")}));
}
function renderCatalog(){
 const results=$("module-results");if(!results)return;
 const q=normalize(query.trim());
 const items=catalog().filter(x=>(!selectedLevel||dataSet!=="notions"||selectedLevel===x.n||(selectedLevel==="lycee"&&["seconde","premiere","terminale"].includes(x.n)))&&normalize(x.title+" "+x.detail).includes(q));
 results.innerHTML='<p class="mini" aria-live="polite">'+Math.min(page,items.length)+' sur '+items.length+'</p>'+items.slice(0,page).map(x=>row(x.title,x.detail,btn(state.favs.some(f=>f.id===x.id)?"unfav":"fav",state.favs.some(f=>f.id===x.id)?"Retirer des favoris":"Garder",x.id))).join("");
 $("module-more").hidden=items.length<=page;
}
function renderFollow(){
 const t=tabs("Outils de suivi",{tableau:"Tableau de bord",agenda:"Agenda",trophees:"Jalons"},current);
 const counts=Object.entries(state.completed).filter(([,v])=>Array.isArray(v)&&v.length);
 const schedule=state.appointments.map((e,i)=>row(e.title,e.slot+" · "+e.job,btn("remove-slot","Retirer",i))).join("");
 if(current==="agenda"){
  const next=steps().find((_,i)=>!checked().includes(i));
  out.innerHTML=t+card("Mes séances",schedule||"<p>Aucune séance prévue.</p>")+(next?card("Ajouter la prochaine étape",'<p>'+esc(next[0])+'</p><form class="module-form" data-form="agenda"><label class="module-control">Date <input id="module-date" type="date" required></label><label class="module-control">Heure <input id="module-time" type="time" required></label><button class="primary">Planifier la séance</button><p id="agenda-error" role="alert"></p></form>'):"");return;
 }
 if(current==="trophees"){
  out.innerHTML=t+card("Jalons de la maquette",counts.length?counts.map(([id,v])=>{const [job,level]=id.split(":");return row((jobs[job]?.title||job)+" · "+(level==="lycee"?"Lycée":"Collège"),v.length+" étape(s) validée(s)"+(v.length===3?" · parcours terminé":""));}).join(""):"<p>Valide une étape dans Apprendre pour faire apparaître ton premier jalon.</p>");return;
 }
 const next=steps().find((_,i)=>!checked().includes(i));
 const scope=demoPersonas.viewed(state).filter(m=>m.status!=="archive");
 out.innerHTML=t+'<div class="module-grid">'+card("Le cap actuel",'<p>'+esc(j().goal)+'</p>'+progress(checked().length,steps().length,"étapes terminées")+'<p>'+(next?"À reprendre : "+esc(next[0]):"Ce parcours est terminé.")+'</p>'+actions(moduleLink("apprendre","Ouvrir mon parcours")))+card("Rendez-vous à venir",schedule||"<p>Aucune séance prévue.</p>") +card(state.role==="solo"?"Exploration autonome":"Travail donné",state.role==="solo"?'<p>Aucun travail imposé ni rattachement. Les notes et le parcours de Robin ne sont pas ceux de Camille.</p>':kpis(scope)+scope.map(m=>row(m.title,missionDetails(m))).join("")+actions(moduleLink(state.role==="prof"?"enseigner":"famille","Ouvrir les travaux")))+'</div>';
}
const dateLong=iso=>{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(iso||""))return "Sans jour précis";
 const d=new Date(iso+"T12:00:00Z");
 return Number.isNaN(d.getTime())?iso:new Intl.DateTimeFormat("fr-FR",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"}).format(d);
};
const agendaDate=slot=>/^(\d{4}-\d{2}-\d{2}) · (\d{2}:\d{2})$/.exec(slot||"");
const nativeTasks=(withDone=false)=>((moduleId==="agenda"&&connected?.active&&state.role==="parent")?state.missions:demoPersonas.viewed(state)).filter(m=>m.status==="todo"||(withDone&&m.status==="done"));
const workPage=()=>state.role==="prof"?"enseigner":"famille";
const sortByDue=(a,b)=>(a.end||"9999").localeCompare(b.end||"9999");
const agendaItems=(withDone=false)=>{
 const personal=state.appointments.map((e,i)=>{
  const d=agendaDate(e.slot);
  return {kind:"seance",title:e.title,day:d?.[1]||"",hour:d?.[2]||"",detail:e.job+(d?"":" · "+e.slot),duration:e.duration,actual:e.actual,category:e.category,done:e.done===true,notion:e.notion,i};
 });
 const homework=nativeTasks(withDone).map(m=>({kind:"travail",title:m.title,day:agendaCalendar.day(m.end)?m.end:"",hour:"",detail:missionDetails(m),origin:m.origin,id:m.id,workKind:m.kind,done:m.status==="done"}));
 const programme=state.programme3e;
 const notes=new Map((programme?.resultats||[]).map(r=>[r.notion,r]));
 const communes=(programme?.blocs||[]).map(b=>({
  kind:"seance",title:(b.phase==="preparer"?"Préparation":b.phase==="valider"?"Validation":"Renforcement")+" · "+b.titre,
  day:b.date,hour:b.heure,detail:b.notions.length?b.notions.length+" notion"+(b.notions.length===1?"":"s"):"Bilan du parcours",
  category:"parcours",duration:b.minutes,programme:b.id,
  done:b.notions.length>0&&b.notions.every(id=>b.phase==="valider"?(notes.get(id)?.meilleur??-1)>=programme.seuil:notes.get(id)?.prepare===1),i:"p-"+b.id
 }));
 return [...personal,...homework,...communes].sort((a,b)=>(a.day||"9999").localeCompare(b.day||"9999")||a.hour.localeCompare(b.hour)||a.title.localeCompare(b.title));
};
function renderSharedStory(){
 const story=demoPersonas.story(state);if(!story)return "";
 const {evaluation,home,followUp}=story;
 const status=m=>m?demoPersonas.verdict(m):"Non disponible";
 const result=evaluation&&demoPersonas.score(evaluation);
 const prof=state.role==="prof", parent=state.role==="parent", child=state.role==="eleve";
 const homeTitle=prof?"Entraînement à la maison":home?.title||"Entraînement à la maison";
 const homeStatus=home?.confirmedOn?"Confirmé par le parent":prof?"Pas encore confirmé par la famille":status(home);
 const nextStatus=followUp?.reviewedOn?"Relu par le professeur":status(followUp);
 const sharedNote=prof?"Le professeur voit seulement la confirmation de la famille, pas le détail de l’exercice.":parent?"Le parent voit le résultat partagé de Camille et la suite prévue en classe, pas les travaux des autres élèves.":"Les travaux de la famille et de la classe restent distincts. Ton cahier et tes discussions ne sont pas partagés.";
 const step=(title,label,text)=>'<li><span class="tag">'+esc(label)+'</span><h3>'+esc(title)+'</h3><p>'+esc(text)+'</p></li>';
 const recap=[
   step("En classe : faire le point sur Pythagore",result?(result+" · résultat partagé"):status(evaluation),"Mme Rivière demande à Camille de repérer l’hypoténuse avant de calculer. Le point à consolider : expliquer pourquoi on prend la racine carrée."),
   step(homeTitle,homeStatus,prof?"Un entraînement lié à la notion est proposé à la maison. Seule sa confirmation est partagée avec l’enseignante.":"À la maison, Camille mesure ou calcule une diagonale et compare les deux valeurs. Cet entraînement prépare le retour en classe."),
   step("Retour en classe : comparer deux triangles",nextStatus,"Camille repère les hypoténuses et explique la méthode dans sa copie. Mme Rivière peut relire le travail après sa remise.")
 ].join("");
 const followDate=followUp?.end&&!followUp.reviewedOn?'<p class="mini">Prochaine échéance en classe : '+esc(dateLong(followUp.end))+'.</p>':"";
 const action=parent&&home?.status==="done"&&!home.confirmedOn?btn("confirm-story","Confirmer l’entraînement à la maison",home.id):prof&&followUp?.status==="done"&&!followUp.reviewedOn?btn("review-story","Marquer le travail de classe comme relu",followUp.id):child?moduleLink("famille","Ouvrir mes devoirs")+(state.threads.some(t=>t.id==="exemple-discussion-e-triangle")?'<a class="secondary" href="'+path+'/discuter#fil=exemple-discussion-e-triangle">Relire le fil du triangle 6–8</a>':''):"";
 return '<section id="fil-camille" class="card module-card story-card" tabindex="-1" aria-labelledby="titre-fil-camille"><p class="kicker">SCÉNARIO COMMUN · '+esc(story.className)+'</p><h2 id="titre-fil-camille">'+esc(story.title)+'</h2><p>Le même parcours de Camille, vu depuis la maison et la classe.</p><ol class="story-steps">'+recap+'</ol>'+followDate+'<p class="mini">'+esc(sharedNote)+'</p>'+(action?actions(action):'')+'</section>';
}
function renderDesk(){
 const note=state.notes[learningKey()], lastThread=state.threads[0], next=steps().find((_,i)=>!checked().includes(i)), p=demoPersonas.meta[state.role];
 const lk=bureauUi.link;
 const pathBody=next?'<p><strong>'+esc(next[0])+'</strong></p><p class="muted">'+esc(next[1])+' · '+next[2]+' min</p>':"<p>Le parcours en cours est terminé.</p>";
 const orientation='<div class="desk-agent-recap"><h4>Reprendre mon parcours</h4>'+pathBody+progress(checked().length,steps().length,"étapes terminées")+
  '<p><strong>Mes favoris</strong></p>'+(state.favs.length?state.favs.slice(0,3).map(f=>row(f.title,f.detail)).join("")+lk(path+"/apprendre#favoris","Voir mes favoris"):'<p>Garde une notion, un jeu ou un labo pour le retrouver ici.</p>'+lk(path+"/apprendre#catalogue","Ouvrir le catalogue"))+'</div>';
 const liaison='<div class="desk-agent-recap"><h4>Dernière discussion</h4>'+(lastThread?'<p>'+esc(lastThread.title)+'</p>'+lk(path+"/discuter#fil="+encodeURIComponent(lastThread.id),"Ouvrir le fil"):'<p>Aucun fil pour l’instant.</p>')+
  '<h4>Mon cahier</h4>'+(note?'<p>'+esc(note)+'</p>'+lk(path+"/apprendre#cahier","Ouvrir le cahier"):'<p>Aucune note sur ce parcours.</p>'+lk(path+"/apprendre#cahier","Écrire une note"))+'</div>';
 const rep=(state.role==="parent"||state.role==="prof")?bureauUi.panel("Reprendre mon parcours",pathBody+lk(path+"/parcours","Ouvrir mon parcours")):"";
 out.innerHTML=bureauUi.render({role:state.role,label:p.name+" · "+p.label,missions:demoPersonas.viewed(state),appointments:state.appointments,extras:rep,supports:{lia:liaison,orientation}})+renderSharedStory();
}
const agents={lia:"Lia",maths:"Prof de maths",sciences:"Prof de sciences",techno:"Prof de technologie"};
function thread(){
 if(!discussionId)discussionId=state.threads[0]?.id||null;
 return state.threads.find(f=>f.id===discussionId)||null;
}
const chatKinds={all:"Tous les fils",Groupes:"Groupes",Profs:"Profs",Conseillers:"Conseillers",Lia:"Lia",perso:"Fils ajoutés"};
function chatKind(f){return f.kind||(["cam-toit","par-devoir","pro-plans","solo-meteo"].includes(f.id)?"Lia":"perso");}
const chatAge=n=>n===0?"Aujourd’hui":n===1?"Hier":Number.isInteger(n)?"Il y a "+n+" jours":"";
let chatSearch="",chatListOpen=false,chatPending="",chatPainted;
const demoFeed=moduleId==="discuter"?discussionUi.feedController(out):null;
function renderChat(){
 const th=thread(), u=discussionUi, nctx=typeof notionDialogue!=="undefined"?notionDialogue.describe(th?.notionAnchor):null, view=current==="synthese"||current==="ressources"?current:"journal";
 const filtered=state.threads.filter(f=>(chatFilter==="all"||chatKind(f)===chatFilter)&&u.matches(f,chatSearch));
 demoFeed?.before(chatPainted);
 let body="",composer="";
 if(view==="synthese"){
  const answers=th?.turns.filter(x=>x.type==="agent"&&x.context&&Object.hasOwn(jobs,x.context))||[];
  const contextNotes=[...new Set(answers.map(x=>x.context))].map(id=>row(jobs[id].title,jobs[id].clue)).join("");
  const recap=th?.summary?'<p>'+esc(th.summary)+'</p>':"";
  body='<h3>Résumé du fil</h3>'+(th&&(recap||contextNotes)?'<p><strong>'+esc(th.title)+'</strong></p>'+recap+contextNotes+'<p class="mini">Résumé fictif, limité au fil sélectionné.</p>':"<p>Aucune réponse à résumer dans le fil sélectionné.</p>");
 }else if(view==="ressources"){
  const sample=u.fold((th?.title||"")+" "+(th?.turns||[]).map(t=>t.text).join(" "));
  const related=[...(sample.includes("fraction")?["fractions"]:[]),...(/pythagore|hypotenuse/.test(sample)?["pythagore"]:[])];
  body=u.resources({...th,related},false);
 }else{
  const h=typeof notionDialogue!=="undefined"?notionDialogue.handoff(th):null;
  const d=chatDraft.get(th?.id), possible=nctx?{...agents,[nctx.agent]:nctx.label}:agents;
  body=(h?notionDialogue.handoffPanel(th):nctx?'<aside class="discussion-career"><strong>Discussion de notion · '+esc(nctx.title)+'</strong><p><a href="'+esc(notionDialogue.url(th.notionAnchor,th.notionMetier))+'">Revenir à la fiche et poursuivre</a></p></aside>':"")+u.thread(th);
  composer='<form class="module-form discussion-composer" data-form="chat" aria-describedby="discussion-scope"><label class="sr" for="module-question">Question de démo</label><textarea id="module-question" rows="2" maxlength="280" required placeholder="Écris un message de démo…">'+esc(d?.text??(h&&!th.turns.length?h.draft:""))+'</textarea><div class="discussion-send"><div class="discussion-composer-tools"><details class="discussion-samples"><summary>Exemples et agent</summary><label class="module-control discussion-option">Interlocuteur <select id="module-agent">'+u.options(possible,d?.agent||h?.agent||nctx?.agent||"lia")+'</select></label><div class="discussion-starters">'+u.action("prompt","Utiliser la question du parcours","","discussion-chip")+'</div></details></div>'+u.sendButton("Envoyer")+'</div></form>';
 }
 const footer='<footer class="discussion-footer"><p id="discussion-scope" class="mini"><span class="demo-badge">Démo</span> Réponses prédéfinies. Le texte ne part vers aucun modèle et le Web est désactivé.</p></footer>';
 out.innerHTML=planningChatBack()+u.frame({filtered,total:state.threads.length,kind:chatKind,category:chatFilter,query:chatSearch,th,view,mode:"Aperçu de démonstration",listOpen:chatListOpen,body:u.formActions(th,chatPending,false)+body,composer,teamHtml:u.teamPanel(false),footer});
  chatPainted=th?.id;demoFeed?.after(chatPainted);
}
function planningChatBack(){
 const p=moduleId==="discuter"&&planningLia(location,state.role);
 return p?'<aside class="discussion-career"><strong>Depuis '+esc(p.label)+'</strong><p>Ceci est un brouillon de démo. Aucun événement, nom ni résultat ajouté.</p><a href="'+esc(p.returnTo)+'">Retour : '+esc(p.label)+'</a></aside>':"";
}
const chatDraft=new Map();
function retenirBrouillon(){
 const q=$("module-question");
 if(q)chatDraft.set(thread()?.id,{text:q.value,agent:$("module-agent").value});
}
function renderDemoFamily(){
 const f=globalThis.familyDashboard,parent=state.role==="parent",story=demoPersonas.story(state);
 const items=demoPersonas.viewed(state,parent?"parent":"eleve");
 const review=m=>parent&&m.id===story?.home?.id&&m.status==="done"&&!m.confirmedOn;
 const entries=items.map(m=>({title:m.title,end:m.end,person:parent?"Camille":"",archived:m.status==="archive",done:m.status==="done",review:review(m),origin:m.origin==="famille"?"Famille":"Classe"}));
 const subtitle=parent?"Travaux donnés par la famille":"Mes travaux de la famille et de la classe";
 const filtered=items.filter(m=>missionFilter==="all"?m.status!=="archive":demoPersonas.status(m)===missionFilter)
  .sort((a,b)=>(a.status==="done")-(b.status==="done")||(a.end||"9999").localeCompare(b.end||"9999"));
 const rows=filtered.map(m=>row(m.title,missionDetails(m),parent?m.status==="archive"?"":btn("archive","Archiver",m.id):
  m.status==="archive"?"":btn("mission-done",m.status==="done"?"Remettre à faire":"Marquer terminé",m.id))).join("");
 const filter='<label class="module-control">Afficher <select id="mission-filter">'+Object.entries({all:"Actifs",todo:"À faire",late:"En retard",done:"Terminés",archive:"Archivés"}).map(([v,n])=>option(v,n,missionFilter)).join("")+'</select></label>';
 const shared=demoPersonas.viewed(state,"prof").filter(m=>m.status!=="archive");
 out.innerHTML=f.overview({parent,connected:false,people:[{label:"Camille",detail:"4e B · Démo"}],entries,canAssign:parent})+
  '<div class="family-work-grid">'+
  (parent?f.panel("famille-relecture","À relire",items.some(review)?
    '<p>La diagonale du meuble : Camille a terminé l’entraînement.</p>'+btn("confirm-story","Confirmer l’entraînement à la maison",story.home.id):
    '<p>Aucune confirmation de travail à donner pour le moment.</p>')+
   f.panel("famille-attribuer","Attribuer un travail",'<p>Démo : le travail fictif apparaît aussi dans le profil Élève de cet onglet.</p><form data-form="mission" class="module-form"><label class="module-control">Titre du travail <input id="mission-title" maxlength="90" required placeholder="Ex. Comparer deux fractions"></label><label class="module-control">Échéance facultative <input id="mission-end" type="date"></label><button class="primary">Donner le travail</button></form>')+
   f.panel("famille-autorisations","Réglages et aide",'<p>Recherche Web désactivée. Le profil de démonstration ne change aucun droit.</p><div class="family-actions">'+f.link(path+"/compte","Ouvrir Mon compte")+f.link("/maquette-parcours/comptes-recette?maquette=famille","Choisir un compte de recette")+'</div>'):"")+
   f.panel(parent?"famille-travaux":"famille-devoirs",subtitle,filter+(rows||"<p>Aucun travail dans cette vue.</p>"))+
   (parent?f.panel("famille-classe","Travaux de classe partagés",'<p>Consultation uniquement. Les travaux des autres élèves et les discussions de Camille ne sont pas affichés.</p>'+shared.map(m=>row(m.title,missionDetails(m))).join("")):"")+
   '</div>'+renderSharedStory();
}
function renderMissions(origin){
 if(origin==="famille"&&globalThis.familyDashboard)return renderDemoFamily();
 const teacher=origin==="enseigner", adult=teacher?state.role==="prof":state.role==="parent";
 const t=tabs(teacher?"Outils du professeur":"Outils famille",teacher?{classe:"Ma classe",devoirs:"Travaux donnés",bilan:"Suivi"}:{devoirs:"Devoirs",bilan:"Bilan",autorisations:"Autorisations"},current);
 const every=demoPersonas.viewed(state,teacher?"prof":adult?"parent":"eleve");
 if(current==="classe"){
  out.innerHTML=t+renderSharedStory()+'<div class="module-grid">'+card("4e B · Maths",'<p>4 élèves fictifs · Dernière évaluation : Pythagore</p>'+demoPersonas.roster.map(([name,detail])=>{
    if(name!=="Camille")return row(name,detail);
    const exam=every.find(m=>m.id==="classe-pythagore");
    const result=exam&&demoPersonas.score(exam);
    const active=every.filter(m=>m.status!=="archive");
    return row(name,(result?"Évaluation Pythagore : "+result+" · ":"")+active.filter(m=>m.status==="done").length+"/"+active.length+" travaux terminés");
   }).join("")+actions(btn("go-tab","Voir les travaux donnés","devoirs")))+card("Périmètre du professeur","<p>Tu vois uniquement le travail de la classe. Les devoirs donnés dans la famille et les échanges privés de Camille ne sont pas affichés.</p><p><a href='/maquette-parcours/comptes-recette'>Vérifier le compte Professeur de recette</a>.</p>")+'</div>' ;return;
 }
 if(current==="autorisations"){
  out.innerHTML=t+renderSharedStory()+card("Autorisations du profil fictif","<p>Recherche Web : <strong>désactivée</strong> dans cette maquette.</p><p>Le sélecteur de profil ne modifie aucun droit. Pour vérifier le périmètre réel du compte, passe par les comptes de recette.</p><a class='secondary' href='/maquette-parcours/comptes-recette'>Ouvrir les comptes de recette</a>");return;
 }
 if(current==="bilan"){
  const active=every.filter(m=>m.status!=="archive");
  out.innerHTML=t+renderSharedStory()+card("Progression des travaux",kpis(active)+progress(active.filter(m=>m.status==="done").length,active.length,"travaux terminés")+active.map(m=>row(m.title,missionDetails(m))).join(""));return;
 }
 const visible=every.filter(m=>missionFilter==="all"?m.status!=="archive":demoPersonas.status(m)===missionFilter);
 const list=visible.map(m=>row(m.title,missionDetails(m),adult?m.status==="archive"?"":btn("archive","Archiver",m.id):m.status==="archive"?"":btn("mission-done",m.status==="done"?"Remettre à faire":"Marquer terminé",m.id))).join("");
 const form='<form data-form="mission" class="module-form"><label class="module-control">Titre du travail <input id="mission-title" maxlength="90" required placeholder="Ex. Comparer deux fractions"></label><label class="module-control">Échéance facultative <input id="mission-end" type="date"></label><button class="primary">Donner le travail</button></form><p class="mini">Exemple fictif, ne saisis pas de nom ni de donnée personnelle.</p>';
 out.innerHTML=t+renderSharedStory()+'<div class="module-grid">'+card(adult?"Travaux donnés":"Mes devoirs",kpis(every)+'<label class="module-control">Afficher <select id="mission-filter">'+Object.entries({all:"Actifs",todo:"À faire",late:"En retard",done:"Terminés",archive:"Archivés"}).map(([id,n])=>option(id,n,missionFilter)).join("")+'</select></label>'+(list||"<p>Aucun travail dans cette vue.</p>"))+(adult?card(teacher?"Donner un travail à la classe":"Donner un travail à l’enfant",form):card("Ce qui est obligatoire","<p>Les devoirs de la famille et de la classe sont identifiés. Changer de métier ne les remplace pas.</p>"))+'</div>';
}
function update(){save();render();}
function focusAction(attr,value){const el=[...out.querySelectorAll("["+attr+"]")].find(x=>x.getAttribute(attr)===value);el?.focus();}
$("module-role").addEventListener("change",e=>{if(!Object.hasOwn(names,e.target.value))return;state=demoPersonas.switchTo(state,e.target.value);current=startTabs[moduleId];missionFilter="all";discussionId=null;chatFilter="all";if(moduleId==="discuter"){chatDraft.clear();chatSearch="";chatPending="";chatListOpen=false;}richAgenda?.reset();atelier?.reset();workshopFeedback="";update();say("Aperçu : "+names[state.role]);});
out.addEventListener("input",e=>{
 if(moduleId==="discuter"&&e.target.id==="chat-search"&&!connected?.liveHere){
  retenirBrouillon();chatSearch=e.target.value.slice(0,100);const pos=e.target.selectionStart;
  render();const next=$("chat-search");next.focus();next.setSelectionRange?.(Math.min(pos??chatSearch.length,chatSearch.length),Math.min(pos??chatSearch.length,chatSearch.length));return;
 }
 if(e.target.id==="module-query"){query=e.target.value;page=12;renderCatalog();}});
out.addEventListener("change",e=>{
 if(moduleId==="discuter"&&connected?.liveHere)return;
 const id=e.target.id,v=e.target.value;
 if(!recetteConnectedEdit()&&id==="module-job"&&Object.hasOwn(jobs,v)){state.job=v;workshopFeedback="";update();$("module-job")?.focus();}
 if(!recetteConnectedEdit()&&id==="module-level"&&["college","lycee"].includes(v)){state.level=v;update();$("module-level")?.focus();}
 if(id==="data-set"&&["notions","labs","jeux","metiers"].includes(v)){dataSet=v;page=12;render();$("data-set")?.focus();}
 if(id==="catalog-level"){selectedLevel=v;page=12;renderCatalog();}
 if(id==="chat-filter"&&Object.hasOwn(chatKinds,v)){
  retenirBrouillon();chatFilter=v;
  const next=state.threads.find(f=>v==="all"||chatKind(f)===v);
  if(next)discussionId=next.id;
  render();$("chat-filter")?.focus();
 }
 if(id==="mission-filter"){missionFilter=v;render();$("mission-filter")?.focus();}
});
out.addEventListener("click",e=>{
 if(moduleId==="discuter"&&connected?.liveHere)return;
 if(!rolesAllowed().includes(moduleId))return;
 const b=e.target.closest("button");if(!b)return;
 if(b.dataset.tab){if(moduleId==="discuter"){retenirBrouillon();chatPending="";}current=b.dataset.tab;render();focusAction("data-tab",current);return;}
 const a=b.dataset.action, v=b.dataset.val;if(!a)return;
 if(a==="step"){const i=Number(v);if(!steps()[i])return;state.completed[learningKey()]=checked().includes(i)?checked().filter(x=>x!==i):[...checked(),i];update();focusAction("data-val",v);say("Progression mise à jour.");}
 if(a==="quiz"){workshopFeedback=v==="ok"?"Exact. "+j().clue:"Pas encore. Reviens au geste et vérifie ton hypothèse.";render();focusAction("data-val",v);say(workshopFeedback);}
 if(a==="more"){page+=12;renderCatalog();}
 if(a==="fav"){const item=catalog().find(x=>x.id===v);if(!item||state.favs.length>=80||state.favs.some(x=>x.id===v))return;state.favs.push(item);save();renderCatalog();focusAction("data-val",v);say("Favori ajouté.");}
 if(a==="unfav"){state.favs=state.favs.filter(x=>x.id!==v);save();if(current==="catalogue"){renderCatalog();focusAction("data-val",v);}else render();say("Favori retiré.");}
 if(a==="remove-slot"){state.appointments.splice(Number(v),1);update();say("Séance retirée.");}
 if(moduleId==="discuter"){
  retenirBrouillon();
  if(a==="show-list"){chatListOpen=!chatListOpen;render();(chatListOpen?$("chat-search"):out.querySelector('[data-action="show-list"]'))?.focus();return;}
  if(a==="compose"){current="journal";chatPending="";chatListOpen=false;render();$("module-question")?.focus();return;}
  if(a==="thread"){if(!state.threads.some(x=>x.id===v))return;discussionId=v;current="journal";chatPending="";chatListOpen=false;if(typeof history!=="undefined")history.replaceState(null,"","#fil="+v);render();$("discussion-title")?.focus();return;}
  if(a==="new"){if(state.threads.length>=30){say("Cet onglet contient déjà 30 fils.");return;}const id=crypto.randomUUID();state.threads=[{id,title:"Nouveau fil",turns:[]},...state.threads];chatFilter="all";chatSearch="";chatPending="";current="journal";chatListOpen=false;discussionId=id;update();$("module-question")?.focus();return;}
  if(a==="prompt"){const input=$("module-question");if(input){input.value=j().starter;input.focus();}return;}
  if(a==="rename"||a==="remove"){chatPending=a;render();(a==="rename"?$("chat-rename"):out.querySelector('[data-action="confirm-remove"]'))?.focus();return;}
  if(a==="cancel-op"){chatPending="";render();$("discussion-title")?.focus();return;}
  if(a==="confirm-remove"&&thread()){state.threads=state.threads.filter(t=>t.id!==discussionId);chatDraft.delete(discussionId);discussionId=null;chatPending="";update();$("discussion-title")?.focus();say("Fil retiré de ce profil de démonstration.");return;}
 }
 if(a==="go-tab"){current=v;render();focusAction("data-tab",v);}
 if(a==="confirm-story"||a==="review-story"){
  const story=demoPersonas.story(state);
  if(a==="confirm-story"&&state.role==="parent"&&story?.home?.id===v&&story.home.status==="done")story.home.confirmedOn=demoPersonas.date();
  else if(a==="review-story"&&state.role==="prof"&&story?.followUp?.id===v&&story.followUp.status==="done")story.followUp.reviewedOn=demoPersonas.date();
  else return;
  update();$("fil-camille")?.focus();say(a==="confirm-story"?"Entraînement confirmé.":"Relecture enregistrée.");
 }
 if(a==="archive"||a==="mission-done"){
  const m=state.missions.find(x=>x.id===v);if(!m)return;
  if(a==="archive"&&m.origin===moduleId&&["prof","parent"].includes(state.role))m.status="archive";
  if(a==="mission-done"&&state.role==="eleve"&&m.status!=="archive"){
   m.status=m.status==="done"?"todo":"done";
   if(m.status==="done")m.doneOn=demoPersonas.date();
   else { delete m.doneOn; delete m.confirmedOn; delete m.reviewedOn; }
  }
  update();say("Travail mis à jour.");
 }
});
if(moduleId==="discuter")out.addEventListener("keydown",discussionUi.submitKey);
out.addEventListener("submit",e=>{
 if(moduleId==="compte"&&e.target.hasAttribute("data-account-prefs"))return;
 if(moduleId==="discuter"&&connected?.liveHere)return;
 e.preventDefault();
 if(!rolesAllowed().includes(moduleId))return;
 if(e.target.dataset.form==="note"){state.notes[learningKey()]=$("module-note").value.slice(0,400);save();say("Note enregistrée.");e.target.querySelector("button").textContent="Note enregistrée";}
 if(e.target.dataset.form==="agenda"){
  const next=steps().find((_,i)=>!checked().includes(i)), date=$("module-date").value, time=$("module-time").value;
  if(!next||!date||!time)return;
  const slot=date+" · "+time;
  if(state.appointments.some(a=>a.slot===slot)){$("agenda-error").textContent="Ce créneau est déjà utilisé.";return;}
  if(state.appointments.length>=30)return;
  state.appointments.push({title:next[0],slot,job:j().title});update();say("Séance ajoutée à l’agenda.");
 }
 if(e.target.dataset.form==="rename-chat"&&moduleId==="discuter"&&thread()){
  const title=$("chat-rename").value.trim().slice(0,70);if(!title)return;
  thread().title=title;chatPending="";update();$("discussion-title")?.focus();say("Titre du fil enregistré.");return;
 }
 if(e.target.dataset.form==="chat"){
  const text=$("module-question").value.trim().slice(0,280), agent=$("module-agent").value;
  let f=thread();const nctx=typeof notionDialogue!=="undefined"?notionDialogue.describe(f?.notionAnchor):null;
  if(!text||!Object.hasOwn(agents,agent)&&agent!==nctx?.agent)return;
  if(!f){f={id:crypto.randomUUID(),title:"Nouveau fil",turns:[]};state.threads.unshift(f);discussionId=f.id;}
  if(!f.turns.length&&!f.notionAnchor)f.title=text.slice(0,60);
  const related=normalize(text)===normalize(j().starter);
  f.turns=[...f.turns,{type:"user",author:"Toi",text,at:Date.now()},{type:"agent",author:(nctx&&agent===nctx.agent?nctx.label:agents[agent])+" (simulé)",agent,at:Date.now(),text:nctx?(agent==="lia"&&notionDialogue.handoff(f)?.mode==="lia"?"Repartons du repère transmis depuis « "+notionDialogue.handoff(f).src.title+" ». Compare la situation de départ à un exemple dans une autre matière : qu’est-ce qui reste identique et qu’est-ce qui change ?":notionDialogue.demoReply(nctx,text)):related?j().clue:"Ce prototype ne traite pas de questions libres. Utilise la question proposée pour tester le contexte du parcours.",context:related?state.job:null}].slice(-30);
  chatDraft.delete(f.id);update();const feed=out.querySelector(".discussion-feed");if(feed)feed.scrollTop=feed.scrollHeight;$("module-question")?.focus();say("Réponse simulée ajoutée.");
 }
 if(e.target.dataset.form==="mission"&&((moduleId==="famille"&&state.role==="parent")||(moduleId==="enseigner"&&state.role==="prof"))){
  const title=$("mission-title").value.trim().slice(0,90);
  if(!title||state.missions.length>=40)return;
  state.missions.push({id:crypto.randomUUID(),origin:moduleId,title,end:$("mission-end").value,status:"todo"});
  missionFilter="all";update();say("Travail donné dans la maquette.");
 }
});
const connected=typeof recetteConnexion!=="undefined"?recetteConnexion:null;
const recetteConnectedEdit=()=>moduleId==="compte"&&!!connected?.liveHere;
function anchorPreferences(){if(moduleId==="compte")globalThis.maquetteAccount?.focus();}
let storedAgenda=null;
const applyAgenda=doc=>{
 storedAgenda={objectif:doc.objectif,revision:doc.revision,seances:doc.seances.map(e=>({...e}))};
 state.appointments=storedAgenda.seances.map(e=>({...e}));
 state.agendaGoal=storedAgenda.objectif;
};
async function persistWorkerAgenda(){
 try{
  const fresh=await connected.request("/maquette/agenda","PUT",{revision:storedAgenda.revision,objectif:state.agendaGoal,seances:state.appointments});
  applyAgenda(fresh);connected.note("Agenda enregistré sur le Worker.");return true;
 }catch(error){
  if(error.status===409){
   try{applyAgenda(await connected.request("/maquette/agenda"));}
   catch{applyAgenda(storedAgenda);}
  }else applyAgenda(storedAgenda);
  connected.note(error.status===409?"L’agenda a changé ailleurs. La dernière version chargée est affichée ; refais la modification si nécessaire.":connected.explain(error),true);
  say("La modification de l’agenda n’a pas été enregistrée.");return false;
 }
}
const withWorker=!!connected?.liveHere&&moduleId==="agenda";
const richAgenda=moduleId==="agenda"?createRichAgenda(()=>state,withWorker?{persist:persistWorkerAgenda,connected:true}:undefined):null;
const atelier=moduleId==="atelier"?createAtelier({state:()=>state,out,save,say,esc,catalog:contenusPublies,jobs,quizzes:undefined,path}):null;
if(connected?.liveHere){
 if(moduleId==="atelier"){
  state=demoPersonas.load(connected.role);
  out.addEventListener("recette-atelier-ready",event=>atelier.render(event.detail));
 }
 connected.mountNotice();
 void connected.start(out,{agenda(who,doc,programme){
   state={...state,programme3e:programme?.niveau==="3e"?programme:null,role:who.role,schoolOnly:who.schoolOnly,missions:who.role==="parent"?[...who.missions,...(who.travauxClasses||[])]:who.missions,appointments:[]};
   applyAgenda(doc);richAgenda.render();
 }}).then(anchorPreferences);
}else{
 const liaDraft=moduleId==="discuter"&&planningLia(location,state.role);
 if(liaDraft){discussionId=":brouillon-planning";chatDraft.set(undefined,{agent:"lia",text:liaDraft.text});}
 render();connected?.mountNotice();anchorPreferences();if(moduleId==="famille")globalThis.familyDashboard?.focusAnchor();
}
