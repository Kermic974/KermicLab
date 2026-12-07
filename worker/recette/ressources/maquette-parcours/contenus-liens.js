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
