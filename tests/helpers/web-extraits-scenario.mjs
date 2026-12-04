import { _reinitialiser } from "../../worker/src/index.js";
import { jouerRecetteExtraits } from "../../scripts/lib/web-extraits-worker-recette.mjs";
import { creerD1Complet } from "./d1-complet.mjs";
import { sha256Hex } from "../../web/compte-local.js";

const COMPTE = "00000000-0000-4000-8000-000000000221";
const JETON = "F".repeat(43);
export const PROF = "prof-college-maths";
const SUJET = { notion: "fractions", niveau: "6e", langue: "fr" };
const QUESTION = "Comment comprendre les fractions ? Exemple privé de recette.";
export const EXTRAIT = {
  ...SUJET, id: "parts", url: "https://sources-recette.example.org/fractions",
  titre: "Atelier de partage", editeur: "Éditeur fictif", droit: "fixture-interne",
  consulteeLe: "2026-12-01T00:00:00.000Z", expireLe: "2026-12-05T00:00:00.000Z",
  texte: "Extrait fictif : huit parts égales permettent de représenter les huitièmes.",
};
export const SORTIES = {
  avis_agent: { avis: "Commence par dessiner les parts.", citations: ["P1"] },
  reponse_lia: { intention: "apprendre", segments: [{ texte: "Commence par partager une unité.", citations: ["P1"] }] },
  reponse_professeur: {
    reponse: "Que sait-on déjà du numérateur ?", type: "question", indice_niveau: 0,
    notions: ["fractions"], action: { type: "aucune", id: "" }, passage_a: "", choix: [],
  },
};

export async function preparerScenarioExtraits({ scenario = SUJET, question = QUESTION } = {}) {
  _reinitialiser();
  const db = creerD1Complet();
  db.sqlite.exec(`
    INSERT INTO comptes_locaux (id, identifiant_hmac, mdp_sel, mdp_hash, mdp_iterations)
      VALUES ('${COMPTE}', 'hmac', 'sel', 'hash', 1000);
    INSERT INTO sessions_locales (jeton_hash, compte_id, expire_a) VALUES ('${await sha256Hex(JETON)}', '${COMPTE}', 9999999999);
    INSERT INTO attributions_roles (type_compte, compte_id, role_id, roles, niveau)
      VALUES ('compte-local', '${COMPTE}', 'visiteur', '["visiteur"]', 'solo'), ('compte-local', 'parent', 'parent', '["parent"]', 'parent');
    INSERT INTO familles_liens (enfant_id, parent_id, prenom, tranche_age, consentement_version, origine, recherche_web)
      VALUES ('${COMPTE}', 'parent', 'A', '11-14', 'v', 'invitation', 1);
    INSERT INTO reglages (cle, valeur) VALUES ('param:WEB_RESEARCH_ACTIF', 'true');
    INSERT INTO web_research_profils VALUES ('${COMPTE}', 1, '{"lia":true,"${PROF}":true}');
    INSERT INTO web_research_agents VALUES ('lia', 1), ('${PROF}', 1);
    INSERT INTO web_research_listes VALUES ('global', 'sources-recette.example.org', 'validee');
  `);
  const modeles = [];
  const appelsV2 = [];
  const aiSimulee = { async run(_, parametres) {
    const nom = parametres.response_format.json_schema.name;
    modeles.push({ nom, messages: parametres.messages });
    return { choices: [{ message: { content: JSON.stringify(nom === "reponse_professeur" && scenario.notion !== SUJET.notion
      ? { ...SORTIES[nom], reponse: "Que sait-on du triangle ?", notions: [scenario.notion] } : SORTIES[nom]) }, finish_reason: "stop" }],
      usage: { completion_tokens: 31, prompt_tokens: 800 } };
  } };
  async function jouer({ lia = true, corps = {}, jeton = JETON, incident, citation = "parts", corpus = [EXTRAIT], sourceAdmise, synthese, horloge = () => Date.parse("2026-12-03T00:00:00.000Z") } = {}) {
    const requete = new Request(`https://api.kermiclab.test/api/${lia ? "lia" : "equipe-professorale"}`, {
      method: "POST",
      headers: { "content-type": "application/json", ...(jeton ? { authorization: `Bearer ${jeton}` } : {}) },
      body: JSON.stringify({ message: question, langue: "fr", ...(lia ? { destinataires: ["maths"] } : { agent: PROF, notion: scenario.notion }), ...corps }),
    });
    return jouerRecetteExtraits({
      requete, db, aiSimulee, scenario, corpus, sourceAdmise, horloge,
      synthetiser: async (passages) => {
        appelsV2.push(passages);
        if (incident) await incident();
        if (synthese) return synthese(passages);
        return { reponse: "On peut représenter un huitième avec une part sur huit.", citations: [citation] };
      },
    });
  }
  return { db, jouer, modeles, appelsV2 };
}

