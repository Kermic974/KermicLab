// Prépare la sandbox Stripe dédiée à la recette : le catalogue attendu par le service (prix récurrents en euros retrouvés par
// leur clé de recherche) et, en option, l'abonnement d'essai de la famille de démonstration.
//
//   STRIPE_CLE_CATALOGUE=rk_test_… node worker/recette/stripe/catalogue.mjs                      relevé seul, aucune écriture
//   STRIPE_CLE_CATALOGUE=rk_test_… node worker/recette/stripe/catalogue.mjs --appliquer [--famille]
//
// La clé est une clé restreinte de test de la sandbox de la recette : lecture du compte, écriture des produits et des prix,
// et, avec --famille, des clients et des abonnements. Elle n'est ni écrite ni affichée. Le script refuse une clé live et la
// sandbox de la préproduction. Il ne modifie ni ne supprime aucun objet existant : un prix non conforme est seulement signalé.
// Le relevé donne l'identifiant du compte (STRIPE_COMPTE_RECETTE) et celui de l'abonnement de démonstration
// (STRIPE_ABONNEMENT_FAMILLE), à fournir à la construction du service et de la recette.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SERVICE, catalogueAttendu, verifierCompteRecette } from "./stripe.mjs";

const API = "https://api.stripe.com";
export const MARQUE_DEMO = "famille-recette";

export function client(cle, http = fetch) {
  if (!/^rk_test_[A-Za-z0-9]+$/.test(cle || "")) throw new Error("STRIPE_CLE_CATALOGUE : clé restreinte de test rk_test_… attendue");
  return async (methode, chemin, champs) => {
    const corps = champs ? new URLSearchParams(champs).toString() : undefined;
    const r = await http(API + chemin, { method: methode, redirect: "manual", headers: { authorization: "Bearer " + cle, ...(corps ? { "content-type": "application/x-www-form-urlencoded" } : {}) }, body: corps });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`${methode} ${chemin.split("?")[0]} : ${r.status} ${j?.error?.code || j?.error?.type || ""}`.trim());
    return j;
  };
}

/** Compare les prix actifs au catalogue attendu : conformes, manquants, non conformes ou en double. */
export function comparerCatalogue(attendus, prix) {
  const parCle = new Map();
  for (const p of prix) if (p.lookup_key) parCle.set(p.lookup_key, [...(parCle.get(p.lookup_key) || []), p]);
  const conformes = [], manquants = [], ecarts = [];
  for (const a of attendus) {
    const trouves = parCle.get(a.cle) || [];
    if (!trouves.length) { manquants.push(a); continue; }
    const ok = trouves.length === 1 && trouves[0].currency === "eur" && trouves[0].active === true && trouves[0].type === "recurring" && trouves[0].unit_amount === a.montant && trouves[0].recurring?.interval === a.intervalle && trouves[0].recurring?.interval_count === 1 && trouves[0].livemode === false;
    (ok ? conformes : ecarts).push(ok ? a : { ...a, trouves: trouves.length });
  }
  return { conformes, manquants, ecarts };
}

export async function preparer({ appel, attendus, appliquer = false, famille = false, journal = console.log, manifeste }) {
  const compte = await appel("GET", "/v1/account");
  verifierCompteRecette(compte.id, manifeste);
  const prix = (await appel("GET", "/v1/prices?active=true&limit=100")).data || [];
  const etat = comparerCatalogue(attendus, prix);
  const crees = [];
  if (appliquer && etat.manquants.length) {
    const produits = (await appel("GET", "/v1/products?active=true&limit=100")).data || [];
    const produitDe = new Map(produits.filter((p) => p.metadata?.kermiclab_offre).map((p) => [p.metadata.kermiclab_offre, p.id]));
    for (const a of etat.manquants) {
      if (!produitDe.has(a.offre)) produitDe.set(a.offre, (await appel("POST", "/v1/products", { name: `KermicLab ${a.offre} (recette)`, "metadata[kermiclab_offre]": a.offre })).id);
      const p = await appel("POST", "/v1/prices", { product: produitDe.get(a.offre), currency: "eur", unit_amount: String(a.montant), "recurring[interval]": a.intervalle, "recurring[interval_count]": "1", lookup_key: a.cle });
      crees.push(a.cle); journal(`prix créé : ${a.cle} (${a.montant} c / ${a.intervalle})`);
    }
  }
  let abonnement = null;
  if (famille) {
    const clients = (await appel("GET", "/v1/customers?limit=100")).data || [];
    let demo = clients.find((c) => c.metadata?.kermiclab_demo === MARQUE_DEMO);
    if (!demo && appliquer) demo = await appel("POST", "/v1/customers", { name: "Famille de démonstration (recette)", "metadata[kermiclab_demo]": MARQUE_DEMO });
    if (demo) {
      const subs = (await appel("GET", `/v1/subscriptions?customer=${demo.id}&status=all&limit=10`)).data || [];
      let sub = subs.find((s) => ["trialing", "active"].includes(s.status));
      if (!sub && appliquer) {
        const parent = (await appel("GET", "/v1/prices?" + new URLSearchParams({ "lookup_keys[]": "kermiclab-parent-month", active: "true" }))).data?.[0];
        if (!parent) throw new Error("prix kermiclab-parent-month absent : créer d'abord le catalogue");
        sub = await appel("POST", "/v1/subscriptions", { customer: demo.id, "items[0][price]": parent.id, trial_period_days: "30", "trial_settings[end_behavior][missing_payment_method]": "cancel" });
        journal("abonnement d'essai de la famille de démonstration créé");
      }
      if (sub) abonnement = { id: sub.id, statut: sub.status };
    }
  }
  return { compte: compte.id, conformes: etat.conformes.length, attendus: attendus.length, manquants: appliquer ? etat.manquants.length - crees.length : etat.manquants.length, crees: crees.length, ecarts: etat.ecarts.map((e) => e.cle), abonnement };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const attendus = catalogueAttendu(readFileSync(SERVICE, "utf8"));
  preparer({ appel: client(process.env.STRIPE_CLE_CATALOGUE), attendus, appliquer: args.includes("--appliquer"), famille: args.includes("--famille") })
    .then((r) => console.log(JSON.stringify(r, null, 1)))
    .catch((e) => { console.error("ERREUR", e.message); process.exit(1); });
}
