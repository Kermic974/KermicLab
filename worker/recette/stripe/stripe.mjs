// Service Stripe de la recette : Worker kermiclab-stripe-recette-claude, joint par la recette via la liaison STRIPE_RECETTE.
// La recette a sa propre sandbox Stripe, dédiée et distincte de celle de la préproduction (consigne du propriétaire).
//
//   node worker/recette/stripe/stripe.mjs importer <version téléchargée : réponse JSON de l'API ou module .mjs> --version <id Cloudflare>
//   STRIPE_COMPTE_RECETTE=acct_… [STRIPE_ABONNEMENT_FAMILLE=sub_…] node worker/recette/stripe/stripe.mjs construire --sortie <fichier>
//
// L'import lit le service de la préproduction (lecture seule) et remplace l'identifiant de sa sandbox et son abonnement de
// démonstration par des marqueurs : aucun identifiant Stripe n'entre dans Git. La construction rend les marqueurs avec les
// identifiants de la sandbox de la recette. Sans STRIPE_COMPTE_RECETTE, le service se construit mais refuse toute clé
// (« mauvais-compte ») : c'est l'état tant que la sandbox de la recette n'est pas créée.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const MARQUEUR_COMPTE = "__STRIPE_COMPTE_RECETTE__";
export const MARQUEUR_ABONNEMENT = "__STRIPE_ABONNEMENT_FAMILLE__";
export const SERVICE = new URL("./service.mjs", import.meta.url);
export const MANIFESTE = new URL("./manifeste.json", import.meta.url);
const COMPTE = /\bacct_[A-Za-z0-9]{8,}\b/g;
const ABONNEMENT = /\bsub_[A-Za-z0-9]{14,}\b/g;
const CLE = /\b(sk|rk)_(test|live)_[A-Za-z0-9]+/;
const sha256 = (texte) => createHash("sha256").update(texte).digest("hex");

/** Remplace le compte sandbox de la préproduction et son abonnement de démonstration par des marqueurs. */
export function masquer(source) {
  if (CLE.test(source)) throw new Error("clé Stripe dans le service : import refusé");
  if (source.includes(MARQUEUR_COMPTE) || source.includes(MARQUEUR_ABONNEMENT)) throw new Error("service déjà masqué");
  const comptes = [...new Set(source.match(COMPTE) || [])];
  if (comptes.length !== 1) throw new Error(`un seul compte Stripe attendu dans le service, ${comptes.length} trouvé(s)`);
  const abonnements = [...new Set(source.match(ABONNEMENT) || [])];
  if (abonnements.length > 1) throw new Error(`au plus un abonnement de démonstration attendu, ${abonnements.length} trouvés`);
  let masque = source.split(comptes[0]).join(MARQUEUR_COMPTE);
  if (abonnements.length) masque = masque.split(abonnements[0]).join(MARQUEUR_ABONNEMENT);
  return { masque, compte: comptes[0], abonnement: abonnements[0] || "" };
}

/** Empreinte du compte sandbox de la préproduction, relevée à l'import : la recette ne doit jamais l'utiliser. */
export const empreinteCompte = (compte) => sha256("stripe-compte:" + compte);
const lireManifeste = () => { try { return JSON.parse(readFileSync(MANIFESTE, "utf8")); } catch { return {}; } };

/** Vérifie qu'un compte est celui d'une sandbox dédiée à la recette, et non celui de la préproduction. */
export function verifierCompteRecette(compte, manifeste = lireManifeste()) {
  if (!/^acct_[A-Za-z0-9]+$/.test(compte)) throw new Error("STRIPE_COMPTE_RECETTE : identifiant acct_… attendu");
  if (manifeste.empreinteComptePreproduction && empreinteCompte(compte) === manifeste.empreinteComptePreproduction)
    throw new Error("ce compte est la sandbox de la préproduction : la recette doit avoir sa propre sandbox");
  return compte;
}

/** Rend les marqueurs avec les identifiants de la sandbox de la recette. */
export function rendre(source, { compte = "", abonnement = "", manifeste } = {}) {
  if (compte) verifierCompteRecette(compte, manifeste);
  if (abonnement && !/^sub_[A-Za-z0-9]+$/.test(abonnement)) throw new Error("STRIPE_ABONNEMENT_FAMILLE : identifiant sub_… attendu");
  if (!source.includes(MARQUEUR_COMPTE)) throw new Error("marqueur de compte absent du service");
  return source.split(MARQUEUR_COMPTE).join(compte).split(MARQUEUR_ABONNEMENT).join(abonnement);
}

/** Catalogue attendu par le service : clé de recherche → { montant en centimes, intervalle }. Lu dans le service lui-même. */
export function catalogueAttendu(source) {
  const m = source.match(/const expected=new Map\((\[\[.*?\]\])\.flatMap/s);
  if (!m) throw new Error("catalogue du service introuvable (const expected)");
  const offres = JSON.parse(m[1]);
  const intervalles = ["week", "month", "year"];
  return offres.flatMap(([offre, montants]) => intervalles.map((intervalle, i) => ({ offre, cle: `kermiclab-${offre}-${intervalle}`, montant: montants[i], intervalle })));
}

/** Lit un module téléchargé : réponse JSON de l'API des versions (include=modules) ou module brut. */
export function lireTelechargement(brut) {
  const texte = brut.toString("utf8");
  if (!texte.trimStart().startsWith("{")) return texte;
  const v = JSON.parse(texte).result;
  const m = v.modules.find((x) => x.name === v.main_module) || v.modules[0];
  if (v.modules.length !== 1) throw new Error(`un seul module attendu, ${v.modules.length} trouvés`);
  return Buffer.from(m.content_base64, "base64").toString("utf8");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [commande, ...args] = process.argv.slice(2);
  const option = (nom) => { const i = args.indexOf(nom); return i >= 0 ? args[i + 1] : undefined; };
  if (commande === "importer") {
    const fichier = args.find((a) => !a.startsWith("--") && a !== option("--version"));
    const version = option("--version");
    if (!fichier || !version) throw new Error("usage : importer <fichier> --version <id>");
    const original = lireTelechargement(readFileSync(fichier));
    const { masque, compte, abonnement } = masquer(original);
    if (rendre(masque, { compte, abonnement, manifeste: {} }) !== original) throw new Error("le service masqué ne se reconstruit pas à l'identique");
    writeFileSync(SERVICE, masque);
    writeFileSync(MANIFESTE, JSON.stringify({ version, empreinteOriginale: sha256(original), empreinteMasquee: sha256(masque), prix: catalogueAttendu(masque).length, empreinteComptePreproduction: empreinteCompte(compte) }, null, 2) + "\n");
    console.log(`service ${version} importé : compte et abonnement de démonstration remplacés par des marqueurs, ${catalogueAttendu(masque).length} prix attendus`);
  } else if (commande === "construire") {
    const sortie = option("--sortie");
    if (!sortie) throw new Error("usage : construire --sortie <fichier>");
    const module = rendre(readFileSync(SERVICE, "utf8"), { compte: process.env.STRIPE_COMPTE_RECETTE || "", abonnement: process.env.STRIPE_ABONNEMENT_FAMILLE || "" });
    writeFileSync(sortie, module);
    console.log(JSON.stringify({ sortie, empreinte: sha256(module), compte: process.env.STRIPE_COMPTE_RECETTE ? "renseigné" : "absent", abonnement: process.env.STRIPE_ABONNEMENT_FAMILLE ? "renseigné" : "absent" }));
  } else {
    console.error("commandes : importer, construire");
    process.exit(2);
  }
}
