// Déploie la recette de référence et son service Stripe (API Cloudflare, script multipart). Jamais la préproduction de Dot.
//
//   CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… node worker/recette/deployer.mjs stripe <module construit> --message "…"
//   CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… node worker/recette/deployer.mjs recette <module construit> --message "…"
//
// - stripe : Worker kermiclab-stripe-recette-claude, module worker.mjs, sans URL publique ni URL d'aperçu ; il n'est joint
//   que par la liaison de service de la recette. Ses clés de test (STRIPE_READ_TEST_KEY, STRIPE_COUPON_TEST_KEY,
//   STRIPE_TEACHER_TEST_KEY) sont des secrets posés par le propriétaire et conservés à chaque déploiement.
// - recette : Worker kermiclab-recette, module recette.mjs, liaisons DB (D1 historique inchangée), LIA_REAL_AI et
//   STRIPE_RECETTE vers le service Stripe de la recette, qui doit être déployé avant.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const CIBLES = {
  recette: { script: "kermiclab-recette", database: "kermiclab-lia-recette-claude", module: "recette.mjs", compatibilite: "2026-10-01", options: ["nodejs_compat"] },
  stripe: { script: "kermiclab-stripe-recette-claude", module: "worker.mjs", compatibilite: "2026-12-01", options: [] },
};
const INTERDITS = new Set(["kermiclab-preprod", "kermiclab-lia-recette", "kermiclab-lia-recette-claude", "kermiclab-stripe-recette", "kermiclab-recherche-web-recette"]);

/** Métadonnées du téléversement : liaisons de la cible, secrets conservés, journaux activés. */
export function metadonnees(cible, { d1 = "", message = "" } = {}) {
  const c = CIBLES[cible];
  if (!c) throw new Error("cible inconnue : " + cible);
  if (INTERDITS.has(c.script)) throw new Error("Worker de la préproduction : déploiement interdit");
  const liaisons = cible === "recette"
    ? [{ type: "d1", name: "DB", id: d1 }, { type: "ai", name: "LIA_REAL_AI" }, { type: "service", name: "STRIPE_RECETTE", service: CIBLES.stripe.script }]
    : [];
  if (cible === "recette" && !/^[0-9a-f-]{36}$/.test(d1)) throw new Error("identifiant de la D1 de recette attendu");
  return { main_module: c.module, compatibility_date: c.compatibilite, compatibility_flags: c.options, bindings: liaisons, keep_bindings: ["secret_text"], observability: { enabled: true }, annotations: { "workers/message": message.slice(0, 100) } };
}

async function api(chemin, options = {}) {
  const compte = process.env.CLOUDFLARE_ACCOUNT_ID, jeton = process.env.CLOUDFLARE_API_TOKEN;
  if (!compte || !jeton) throw new Error("CLOUDFLARE_ACCOUNT_ID et CLOUDFLARE_API_TOKEN requis");
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${compte}${chemin}`, { ...options, headers: { authorization: "Bearer " + jeton, ...(options.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.success === false) throw new Error(`${options.method || "GET"} ${chemin} : ${r.status} ${JSON.stringify(j.errors || []).slice(0, 200)}`);
  return j.result;
}

export async function deployer(cible, code, message) {
  const c = CIBLES[cible];
  let d1 = "";
  if (cible === "recette") {
    d1 = ((await api(`/d1/database?name=${c.database}`)) || []).find((b) => b.name === c.database)?.uuid || "";
    await api(`/workers/scripts/${CIBLES.stripe.script}/settings`).catch(() => { throw new Error("service Stripe de la recette absent : déployer d'abord la cible stripe"); });
  }
  const meta = metadonnees(cible, { d1, message });
  const formulaire = new FormData();
  formulaire.append("metadata", new Blob([JSON.stringify(meta)], { type: "application/json" }));
  formulaire.append(c.module, new Blob([code], { type: "application/javascript+module" }), c.module);
  const resultat = await api(`/workers/scripts/${c.script}`, { method: "PUT", body: formulaire });
  if (cible === "stripe") await api(`/workers/scripts/${c.script}/subdomain`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ enabled: false, previews_enabled: false }) });
  return { script: c.script, etiquette: resultat?.etag || null, liaisons: meta.bindings.map((b) => b.name) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cible, fichier, ...reste] = process.argv.slice(2);
  const i = reste.indexOf("--message");
  if (!CIBLES[cible] || !fichier) { console.error("usage : deployer.mjs <recette|stripe> <module> --message \"…\""); process.exit(2); }
  deployer(cible, readFileSync(fichier, "utf8"), i >= 0 ? reste[i + 1] || "" : "")
    .then((r) => console.log(JSON.stringify(r)))
    .catch((e) => { console.error("ERREUR", e.message); process.exit(1); });
}
