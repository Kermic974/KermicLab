// Construit le module déployable de la recette de référence depuis le dépôt (voir README.md).
//
//   PROPRIETAIRE_RECETTE=<adresse Access> [JETON_SERVICE_RECETTE=<id client> EQUIPE_ACCESS=<domaine de l'équipe Access>] \
//     node worker/recette/construire.mjs --hote <hôte workers.dev> --sortie <fichier>
//       [--accepter-depot]            accepte des ressources de dist/ différentes de celles de l'import
//       [--verifier <module>]         compare le résultat à un module de référence (même hôte et même propriétaire)
//
// Les ressources reprises du site (dist/, `npm run build`) sont vérifiées par empreinte : une dérive du dépôt
// depuis l'import arrête la construction, sauf --accepter-depot. Les fichiers propres à la recette sont la source :
// leurs écarts avec l'import sont signalés, pas refusés.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { MARQUEUR_HOTE, MARQUEUR_PROPRIETAIRE, decouper, lireModule, sha256 } from "./importer.mjs";
import { MARQUEUR_EQUIPE, MARQUEUR_JETON, MARQUEUR_JETON_QA, actualiserAccesRecette } from "./correctifs/acces-jeton-service.mjs";
import { MARQUEUR_ABONNEMENT } from "./correctifs/identifiants-stripe.mjs";
import { integrerPetitsPasAtelier } from "./atelier-petits-pas.mjs";
import { integrerComptePilote } from "./compte-pilote.mjs";
import { integrerDroitsStripeApplication } from "./correctifs/droits-stripe-application.mjs";

const ICI = dirname(fileURLToPath(import.meta.url));
const RACINE = join(ICI, "../..");

export function construire({ hote, proprietaire, jetonService = "", jetonServiceQA = "", equipeAccess = "", abonnementStripe = "", comptePilote = "", accepterDepot = false, lire = (chemin) => readFileSync(chemin) } = {}) {
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(hote || "")) throw new Error("Hôte invalide (attendu : nom.compte.workers.dev).");
  if (!/^[^@\s"]+@[^@\s"]+\.[a-z]{2,}$/i.test(proprietaire || "")) throw new Error("PROPRIETAIRE_RECETTE manquant ou invalide.");
  const manifeste = JSON.parse(lire(join(ICI, "manifeste.json")).toString("utf8"));
  // Jeton de service des contrôles automatiques (correctif acces-jeton-service.mjs) : facultatif ; absent, sa voie reste fermée.
  if (jetonService && !/^[a-f0-9]{32}\.access$/.test(jetonService)) throw new Error("JETON_SERVICE_RECETTE invalide (attendu : identifiant client d'un jeton de service Access).");
  if (equipeAccess && !/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(equipeAccess)) throw new Error("EQUIPE_ACCESS invalide (attendu : le domaine de l'équipe Access).");
  if (jetonServiceQA && (!/^[a-f0-9]{32}[.]access$/.test(jetonServiceQA) || !equipeAccess ||
      !["preprod", "recette"].includes(comptePilote) || hote !== "kermiclab-" + comptePilote + ".kermic.workers.dev" ||
      jetonServiceQA === jetonService)) throw new Error("JETON_SERVICE_QA invalide ou hors environnement de test.");
  // Abonnement familial de la sandbox Stripe de la recette (correctif identifiants-stripe.mjs) : facultatif.
  if (abonnementStripe && !/^sub_[A-Za-z0-9]+$/.test(abonnementStripe)) throw new Error("STRIPE_ABONNEMENT_FAMILLE invalide (attendu : sub_…).");
  const rendre = (t) => t.split(MARQUEUR_HOTE).join(hote).split(MARQUEUR_PROPRIETAIRE).join(proprietaire).split(MARQUEUR_ABONNEMENT).join(abonnementStripe)
    .split(MARQUEUR_JETON).join(jetonService && equipeAccess ? jetonService : "").split(MARQUEUR_JETON_QA).join(jetonServiceQA).split(MARQUEUR_EQUIPE).join((jetonService || jetonServiceQA) && equipeAccess ? equipeAccess : "");
  const modifies = [], derives = [];
  const partie = (nom, adapter = (t) => t) => {
    const { fichier, sha256: attendu } = manifeste.parties[nom];
    const contenu = lire(join(ICI, fichier));
    if (sha256(contenu) !== attendu) modifies.push(fichier);
    return rendre(adapter(contenu.toString("utf8")));
  };
  const entrees = manifeste.ressources.map((r) => {
    let contenu;
    if (r.depot) {
      contenu = lire(join(RACINE, r.depot));
      if (sha256(contenu) !== r.sha256) derives.push(r.depot);
    } else {
      contenu = lire(join(ICI, r.fichier));
      if (sha256(contenu) !== r.sha256) modifies.push(r.fichier);
      if (!r.binaire) contenu = Buffer.from(rendre(contenu.toString("utf8")), "utf8");
    }
    return `"${r.chemin}":["${r.type}","${gzipSync(contenu, { level: 9 }).toString("base64")}"]`;
  });
  if (derives.length && !accepterDepot) {
    throw new Error(`Ressources du dépôt modifiées depuis l'import (${derives.length}) : ${derives.slice(0, 5).join(", ")}… Relancer npm run build sur le bon commit, ou --accepter-depot.`);
  }
  const module = partie("application", comptePilote ? integrerDroitsStripeApplication : undefined) + entrees.join(",") + integrerPetitsPasAtelier(integrerComptePilote(partie("colle"), comptePilote)) + partie("recette", actualiserAccesRecette);
  return { module, empreinte: sha256(Buffer.from(module, "utf8")), modifies, derives, source: manifeste.source };
}

/** Compare deux modules : parties de code identiques et ressources décompressées identiques (l'encodage gzip peut varier). */
export function comparer(moduleA, moduleB) {
  const a = decouper(moduleA), b = decouper(moduleB), ecarts = [];
  for (const nom of ["application", "colle", "recette"]) if (a[nom] !== b[nom]) ecarts.push(nom);
  if (a.ressources.length !== b.ressources.length) ecarts.push(`ressources : ${a.ressources.length} au lieu de ${b.ressources.length}`);
  a.ressources.forEach((r, i) => {
    const s = b.ressources[i];
    if (!s || r.chemin !== s.chemin || r.type !== s.type || !r.contenu.equals(s.contenu)) ecarts.push(r.chemin);
  });
  return ecarts;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const option = (nom) => { const i = args.indexOf(nom); return i >= 0 ? args[i + 1] : undefined; };
  const sortie = option("--sortie");
  if (!sortie) throw new Error("Usage : PROPRIETAIRE_RECETTE=… node worker/recette/construire.mjs --hote <hôte> --sortie <fichier> [--accepter-depot] [--verifier <module>]");
  const r = construire({ hote: option("--hote"), comptePilote: process.env.COMPTE_PILOTE || "", proprietaire: process.env.PROPRIETAIRE_RECETTE, jetonService: process.env.JETON_SERVICE_RECETTE || "", jetonServiceQA: process.env.JETON_SERVICE_QA || "", equipeAccess: process.env.EQUIPE_ACCESS || "", abonnementStripe: process.env.STRIPE_ABONNEMENT_FAMILLE || "", accepterDepot: args.includes("--accepter-depot") });
  writeFileSync(sortie, r.module);
  const bilan = { sortie, empreinte: r.empreinte, versionImportee: r.source.version, modifiesDepuisImport: r.modifies, ressourcesDuDepotModifiees: r.derives.length };
  const reference = option("--verifier");
  if (reference) bilan.ecartsAvecReference = comparer(r.module, lireModule(readFileSync(reference)));
  console.log(JSON.stringify(bilan, null, 1));
  if (bilan.ecartsAvecReference?.length) process.exitCode = 1;
}
