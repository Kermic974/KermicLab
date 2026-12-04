import assert from "node:assert/strict";
import worker, { _reinitialiser } from "../../worker/src/index.js";
import indexWeb from "../../worker/src/web-research-index.js";
import { sha256Hex } from "../../web/compte-local.js";
import { creerD1Complet } from "./d1-complet.mjs";

const COMPTE = "00000000-0000-4000-8000-000000000001";
const AGENT = "prof-college-maths";
const JETON = "J".repeat(43);
const DOMAINE = "www.lumni.fr";
const MARQUEUR = "MARQUEUR_RECETTE";
const EXTRAIT = "EXTRAIT_FOURNISSEUR_FICTIF";
const REPONSE = "Commençons par repérer ce que tu connais déjà.";
const THEMES = {
  fractions: "Comment comprendre les fractions ?",
  pythagore: "Peux-tu m’expliquer le théorème de Pythagore ?"
};
const CAS = [
  ["plateforme-arretee", "Plateforme désactivée", 0, 0],
  ["sans-consentement", "Sans accord parental", 0, 0],
  ["profil-bloque", "Profil sans accès Web", 0, 0],
  ["professeur-bloque", "Web interdit pour ce professeur", 0, 0],
  ["tour-sans-web", "Recherche désactivée pour ce tour", 0, 0],
  ["fractions", "Fractions", 1, 4],
  ["pythagore", "Pythagore", 1, 4],
  ["quota", "Quota Web épuisé", 0, 0],
  ["revocation-en-cours", "Révocation pendant l’appel", 1, 0],
  ["apres-revocation", "Tour suivant, après révocation", 0, 0],
  ["panne-index", "Panne de l’index", 1, 0]
];

export async function jouerRecetteProfesseurV1() {
  let db, requetes, index, donneesModele, condition;
  const fetchAvant = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    const cible = new URL(url);
    requetes.push(cible);
    if (condition === "revocation-en-cours") db.sqlite.exec("UPDATE familles_liens SET recherche_web = 0");
    if (condition === "panne-index") return new Response(null, { status: 503 });
    const suffixe = cible.searchParams.get("q")?.split(" ").at(-1) ?? "inconnu";
    return Response.json({ web: { results: [1, 2, 3, 4].map((n) => ({
      url: `https://${DOMAINE}/recette-fictive-${suffixe}-${n}`, description: EXTRAIT
    })) } });
  };
  try {
    let env;
    const bilan = [];
    for (const [id, libelle, appelsAttendus, liensAttendus] of CAS) {
      condition = id;
      requetes = [];
      index = [];
      donneesModele = [];
      // Seul le cas « après révocation » réutilise la même base et le même compte.
      if (id !== "apres-revocation") {
        db?.sqlite.close();
        db = creerD1Complet();
        _reinitialiser();
        db.sqlite.exec(`
          INSERT INTO comptes_locaux (id, identifiant_hmac, mdp_sel, mdp_hash, mdp_iterations)
            VALUES ('${COMPTE}', 'hmac', 'sel', 'hash', 1000);
          INSERT INTO sessions_locales (jeton_hash, compte_id, expire_a)
            VALUES ('${await sha256Hex(JETON)}', '${COMPTE}', 9999999999);
          INSERT INTO attributions_roles (type_compte, compte_id, role_id, roles, niveau)
            VALUES ('compte-local', '${COMPTE}', 'visiteur', '["visiteur"]', 'solo');
          INSERT INTO attributions_roles (type_compte, compte_id, role_id) VALUES ('compte-local', 'parent', 'parent');
          INSERT INTO familles_liens (enfant_id, parent_id, prenom, tranche_age, consentement_version, origine, recherche_web)
            VALUES ('${COMPTE}', 'parent', 'A', '11-14', 'v', 'invitation', ${Number(id !== "sans-consentement")});
          INSERT INTO reglages (cle, valeur)
            VALUES ('param:WEB_RESEARCH_ACTIF', '${id !== "plateforme-arretee"}'),
              ('param:WEB_RESEARCH_APPELS_JOUR', '1');
          INSERT INTO web_research_profils VALUES ('${COMPTE}', ${Number(id !== "profil-bloque")}, '{"${AGENT}":true}');
          INSERT INTO web_research_agents VALUES ('${AGENT}', ${Number(id !== "professeur-bloque")});
          INSERT INTO web_research_listes VALUES ('${AGENT}', '${DOMAINE}', 'validee');
        `);
        if (id === "quota") {
          db.sqlite.prepare("INSERT INTO web_research_quotas VALUES (?, ?, 1)").run(COMPTE, new Date().toISOString().slice(0, 10));
        }
        env = {
          DB: db, LLM_ACTIF: "true", EQUIPE_PROFESSORALE_ACTIVE: "true",
          AI: { async run(_modele, parametres) {
            donneesModele.push(parametres);
            return {
              choices: [{ message: { content: JSON.stringify({
                reponse: REPONSE, type: "question", indice_niveau: 0, notions: [],
                action: { type: "aucune", id: "" }, passage_a: "", choix: []
              }) }, finish_reason: "stop" }],
              usage: { completion_tokens: 32, prompt_tokens: 900 }
            };
          } },
          WEB_RESEARCH_INDEX: { async fetch(r) {
            index.push(await r.clone().json());
            return indexWeb.fetch(r, { WEB_RESEARCH_BRAVE_TOKEN: "valeur-fictive" });
          } }
        };
      } else {
        // Réinitialiser le quota, pas le consentement, pour isoler la cause du refus.
        db.sqlite.exec("DELETE FROM web_research_quotas");
      }
      const sujet = id === "pythagore" ? id : "fractions";
      const r = await worker.fetch(new Request("https://api.kermiclab.test/api/equipe-professorale", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${JETON}` },
        body: JSON.stringify({ agent: AGENT, langue: "fr", message: `${THEMES[sujet]} ${MARQUEUR}.`, rechercheWeb: id !== "tour-sans-web" })
      }), env, { waitUntil() {} });
      assert.equal(r.status, 200, id);
      const sortie = await r.json();
      assert.equal(sortie.agent, AGENT, id);
      assert.equal(sortie.reponse, REPONSE, id);
      assert.equal(index.length, appelsAttendus, id);
      assert.equal(requetes.length, appelsAttendus, id);
      assert.equal(donneesModele.length, 1, id);
      if (appelsAttendus) {
        assert.deepEqual(index, [{ sujet, langue: "fr", domaines: [DOMAINE], limite: 4 }], id);
        assert.equal(requetes[0].origin, "https://api.search.brave.com", id);
        assert.equal(requetes[0].searchParams.get("q"), `site:${DOMAINE} ${sujet}`, id);
        assert.equal(requetes[0].searchParams.get("safesearch"), "strict", id);
      }
      assert.equal(sortie.sourcesWeb?.length ?? 0, liensAttendus, id);
      assert.equal(sortie.complementV2, undefined, id);
      for (const [i, source] of (sortie.sourcesWeb ?? []).entries()) {
        assert.equal(source.domaine, DOMAINE, id);
        assert.equal(source.url, `https://${DOMAINE}/recette-fictive-${sujet}-${i + 1}`, id);
      }
      const textesDb = db.toutLeTexte().map(({ valeur }) => valeur);
      for (const marqueur of [MARQUEUR, EXTRAIT, "recette-fictive-"]) {
        assert.equal(textesDb.some((v) => v.includes(marqueur)), false, id);
      }
      assert.equal(JSON.stringify(donneesModele).includes(EXTRAIT), false, id);
      assert.equal(JSON.stringify(donneesModele).includes("recette-fictive-"), false, id);
      bilan.push({ id, libelle, http: r.status, appels: index.length, liens: sortie.sourcesWeb?.length ?? 0 });
    }
    return bilan;
  } finally {
    globalThis.fetch = fetchAvant;
    db?.sqlite.close();
  }
}
