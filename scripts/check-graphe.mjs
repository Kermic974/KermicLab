#!/usr/bin/env node
// Contrôle du graphe typé (ADR 0050) : ontologie respectée (types, domaine, portée), provenance de chaque arête,
// aucun cycle de prérequis, et comptes réels. Lit les artefacts du build : à lancer après `npm run build`.
import { grapheDuDepot } from "./lib/graphe-type.mjs";
import { ressourcesSansAlignement, statistiques, verifierGraphe } from "../web/graphe-type.js";

const racine = new URL("../", import.meta.url);

export async function controlerGraphe(base = racine) {
  const { graphe, ontologie } = await grapheDuDepot(base);
  // Lot E1 : aucune ressource publiée (page, exercice, lab, jeu) sans alignement sur une notion ou une compétence.
  const sans = ressourcesSansAlignement(graphe).map((id) => `${id} : ressource sans alignement`);
  return { erreurs: [...verifierGraphe(graphe, ontologie), ...sans], stats: statistiques(graphe) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { erreurs, stats } = await controlerGraphe();
  for (const e of erreurs.slice(0, 50)) console.error(`ERREUR ${e}`);
  console.log(erreurs.length ? `FAIL (${erreurs.length} erreur(s))` : `Graphe typé OK : ${stats.noeuds} nœuds, ${stats.aretes} arêtes (${Object.entries(stats.parRelation).map(([r, n]) => `${r} ${n}`).join(", ")}).`);
  process.exitCode = erreurs.length ? 1 : 0;
}
