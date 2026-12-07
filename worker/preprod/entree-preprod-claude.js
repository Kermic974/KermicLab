// Point d'entrée de la préproduction « Claude » : l'application de production
// (worker/src/index.js et le site construit) derrière Cloudflare Access.
// Défense en profondeur : en plus de l'application Access attachée au Worker,
// chaque requête, site compris, doit venir de
// l'hôte attendu et porter l'identité Access du propriétaire de la recette.
import application from "../src/index.js";
import { servirSite } from "./site-statique.js";
import { RECETTE_S7 } from "./generated/site.js";
import { creerWorkerPreprodClaude } from "./routeur-preprod-claude.js";

export { identiteAutorisee } from "./routeur-preprod-claude.js";
export default creerWorkerPreprodClaude({ application, servirSite, recetteS7: RECETTE_S7 });
