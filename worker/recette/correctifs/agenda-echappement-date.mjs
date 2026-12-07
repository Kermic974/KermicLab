// Correctif de recette : échapper la date du champ « Aller à une date » de Mon Agenda.
// À réappliquer après un import :
//
//   node worker/recette/correctifs/agenda-echappement-date.mjs
//
// La vue de Mon Agenda insère la date affichée (anchor) dans la page sans l'échapper (alerte CodeQL de la PR 516,
// « Client-side cross-site scripting »). La faille n'est pas exploitable aujourd'hui : chaque date passe d'abord par le
// contrôle strict du format AAAA-MM-JJ (agendaCalendar.day). Mais un seul contrôle oublié l'ouvrirait. Le correctif
// échappe la date à l'affichage : une date valide est rendue à l'identique. Choix du propriétaire du 7 décembre,
// à reporter en préproduction. Le même code d'agenda figure dans chacune des six pages de la maquette.
import { readFileSync, writeFileSync } from "node:fs";

const DOSSIER = new URL("../ressources/maquette-parcours/", import.meta.url);
export const FICHIERS = ["agenda-module.js", "bureau-module.js", "compte-module.js", "discussions-module.js", "famille-module.js", "modules.js"]
  .map((f) => new URL(f, DOSSIER));
export const AVANT = `<input id="ag-reference" type="date" value="'+anchor+'">`;
export const APRES = `<input id="ag-reference" type="date" value="'+esc(anchor)+'">`;

const compter = (source, motif) => source.split(motif).length - 1;

export function corrigerAgenda(source) {
  const avant = compter(source, AVANT), apres = compter(source, APRES);
  if (avant + apres !== 1) throw new Error(`champ « Aller à une date » trouvé ${avant + apres} fois au lieu d'une : correctif à revoir`);
  return avant ? source.split(AVANT).join(APRES) : source;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  let corriges = 0;
  for (const fichier of FICHIERS) {
    const avant = readFileSync(fichier, "utf8");
    const apres = corrigerAgenda(avant);
    if (apres !== avant) { writeFileSync(fichier, apres); corriges++; }
  }
  console.log(corriges ? `date de Mon Agenda échappée dans ${corriges} fichier(s)` : "date de Mon Agenda déjà échappée partout");
}
