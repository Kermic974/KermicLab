// Lia orchestratrice (sprint « Lia et l'équipe », lots 3 et 4) : route POST /api/lia, modèle simulé (env.AI.run).
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import worker, { _reinitialiser, listeCatalogue } from "../../worker/src/index.js";
import indexWeb from "../../worker/src/web-research-index.js";
import {
  choisirConsultations, documentMetier, limiteLia, normaliserAvis, normaliserLia, questionAvenir, questionAccessibilite, questionProjet, cleQuotaLia, historiqueLiaValide
} from "../../worker/src/lia-llm.js";
import { REGISTRE_AGENTS } from "../../worker/src/generated/agents.js";
import { validerDestinataires } from "../../web/agents.js";
import { creerRegistre } from "../../web/experiences.js";
import { CATALOGUE } from "../../worker/src/generated/catalogue.js";
import { sha256Hex } from "../../web/compte-local.js";
import { jouerProjetCinqAgents, PROJET_CINQ } from "../helpers/lia-cinq-agents.mjs";
import { creerD1Complet } from "../helpers/d1-complet.mjs";

const COMPTE = "00000000-0000-4000-8000-000000000002";
const JETON = "L".repeat(43);
const entrees = creerRegistre(listeCatalogue(CATALOGUE.index)).entrees;
const notion = (id) => entrees.find((e) => e.id === id);

/** Modèle simulé : un avis par agent consulté, puis la réponse de Lia (selon le nom du schéma demandé). */
function creerAI({ avis, lia } = {}) {
  const appels = [];
  return {
    appels,
    run: async (modele, parametres) => {
      const nom = parametres.response_format.json_schema.name;
      appels.push({ modele, nom, system: parametres.messages[0].content, user: parametres.messages[1].content, maxTokens: parametres.max_tokens });
      const contenu = nom === "avis_agent"
        ? (typeof avis === "function" ? avis(parametres) : avis ?? { avis: "L'élève peut partir d'un partage en parts égales.", citations: ["P1"] })
        : (typeof lia === "function" ? lia(parametres) : lia ?? {
          intention: "apprendre",
          segments: [
            { texte: "Une fraction partage une unité en parts égales.", citations: ["P1"] },
            { texte: "D'après le professeur de mathématiques du collège, commence par dessiner les parts.", citations: ["A1"] }
          ]
        });
      return { choices: [{ message: { content: JSON.stringify(contenu) }, finish_reason: "stop" }], usage: { completion_tokens: 30, prompt_tokens: 800 } };
    }
  };
}

let env;
async function preparer({ niveau = "solo", actif = true, ai, extra = {} } = {}) {
  _reinitialiser();
  const DB = creerD1Complet();
  DB.sqlite.exec(`
    INSERT INTO comptes_locaux (id, identifiant_hmac, mdp_sel, mdp_hash, mdp_iterations) VALUES ('${COMPTE}', 'hmac', 'sel', 'hash', 1000);
    INSERT INTO sessions_locales (jeton_hash, compte_id, expire_a) VALUES ('${await sha256Hex(JETON)}', '${COMPTE}', 9999999999);
    INSERT INTO attributions_roles (type_compte, compte_id, role_id, roles, niveau) VALUES ('compte-local', '${COMPTE}', 'visiteur', '["visiteur"]', '${niveau}');
  `);
  env = { DB, AI: ai ?? creerAI(), LLM_ACTIF: "true", LIA_IA_ACTIVE: actif ? "true" : "false", ...extra };
}

async function demander(corps, { jeton = JETON } = {}) {
  const r = await worker.fetch(new Request("https://api.kermiclab.test/api/lia", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": "1.2.3.5", ...(jeton ? { authorization: `Bearer ${jeton}` } : {}) },
    body: JSON.stringify(corps)
  }), env, { waitUntil: () => {} });
  return { statut: r.status, donnees: await r.json() };
}

beforeEach(() => preparer());

test("choix des consultations : mentions d'abord, @tous par pertinence, inactifs signalés, au plus max", () => {
  const actifs = ["prof-cm2", "prof-college-maths", "metiers", "orientation"];
  const d = (brut) => validerDestinataires(brut, REGISTRE_AGENTS);
  assert.deepEqual(choisirConsultations({ destinataires: d([]), notion: notion("fractions") }, { actifs, max: 2 }).consultes, ["prof-college-maths"]);
  assert.deepEqual(choisirConsultations({ destinataires: d([]), notion: notion("fractions"), metiers: ["data-analyst"], avenir: true }, { actifs, max: 2 }).consultes,
    ["prof-college-maths", "metiers"]);
  assert.deepEqual(choisirConsultations({ destinataires: d([]), avenir: true }, { actifs, max: 2 }).consultes, ["orientation"]);
  assert.deepEqual(choisirConsultations({ destinataires: d([]) }, { actifs, max: 2 }).consultes, [], "sans contexte, Lia répond seule");
  const r = choisirConsultations({ destinataires: d(["prof-cp", "metiers"]) }, { actifs, max: 2 });
  assert.deepEqual(r.consultes, ["metiers"]);
  assert.deepEqual(r.indisponibles, ["prof-cp"]);
  assert.deepEqual(choisirConsultations({ destinataires: d(["avenir"]) }, { actifs, max: 2 }).consultes, ["metiers", "orientation"]);
  assert.deepEqual(choisirConsultations({ destinataires: d(["avenir"]) }, { actifs, max: 0 }).consultes, []);
  const horsMetier = choisirConsultations({ destinataires: d(["conseiller-dys"]), avenir: true }, { actifs: [...actifs, "conseiller-dys"], max: 2 });
  assert.deepEqual(horsMetier.horsPerimetre, ["conseiller-dys"]);
  assert.deepEqual(horsMetier.consultes, []);
  assert.equal(questionAccessibilite("J'ai du mal à lire les longues pages"), true);
  assert.equal(questionAccessibilite("Je veux devenir ingénieur"), false);
  assert.equal(questionProjet("Un projet qui mélange maths et sport ?"), true);
  assert.equal(questionAccessibilite("La dyslexie me gêne"), true);
  assert.equal(questionAccessibilite("How can I stay focused while reading?"), true);
  const scope = choisirConsultations({ destinataires: d(["prof-cm2", "maths"]), notion: notion("fractions") }, { actifs, max: 2 });
  assert.deepEqual(scope.consultes, ["prof-college-maths"]);
  assert.deepEqual(scope.horsPerimetre, ["prof-cm2"]);
  const groupe = choisirConsultations({ destinataires: d(["professeurs"]) }, { actifs: ["epi", "tuteur-labs"], max: 2 });
  assert.deepEqual(groupe.consultes, [], "un groupe ne contourne pas les spécialités");

});

test("mention seule : aucun avis sans sujet compatible ; reprise par identifiant de notion, sans historique", async () => {
  const contexte = { langue: "fr", message: "Bonjour !", mentionSeule: true, notion: "fractions",
    historique: [{ question: "Détail privé fictif", reponse: "Réponse passée" }] };
  for (const [notion, destinataires] of [[undefined, ["maths"]], ["fractions", ["svt"]], ["fractions", ["orientation"]],
    ["fractions", ["tous"]], ["notion-inconnue", ["maths"]]]) {
    const r = await demander({ ...contexte, notion, destinataires });
    assert.equal(r.donnees.code, "lia-sans-source");
    assert.deepEqual(r.donnees.destinataires.consultes, []);
  }
  assert.equal(env.AI.appels.length, 0);
  const r = await demander({ ...contexte, destinataires: ["maths"] });
  assert.equal(r.donnees.notion, "fractions");
  assert.deepEqual(r.donnees.destinataires.consultes, ["prof-college-maths"]);
  assert.equal(r.donnees.sources[0].id, "fractions");
  assert.equal(r.donnees.quota.utilisees, 1, "les clarifications ne consomment pas de quota");
  assert.equal(env.AI.appels.length, 2);
  assert.ok(env.AI.appels.every((a) => !a.user.includes("Détail privé fictif") && !a.user.includes("historique")));
  const nouvelleQuestion = await demander({ ...contexte, destinataires: ["maths"], message: "Explique le théorème de Pythagore." });
  assert.equal(nouvelleQuestion.donnees.notion, "pythagore", "la question explicite garde la priorité");
});

test("briques pures : avenir, fiche métier, validation des avis et de Lia, limite", () => {
  assert.equal(questionAvenir("Quel métier faire plus tard ?"), true);
  assert.equal(questionAvenir("c'est quoi une fraction ?"), false);
  const m = documentMetier("data-analyst", 1, "fr");
  assert.equal(m.passages[0].id, "M1");
  assert.match(m.passages[0].texte, /Statistiques/);
  assert.equal(documentMetier("inconnu", 1, "fr"), null);
  const connus = new Set(["P1", "M1"]);
  assert.deepEqual(normaliserAvis({ avis: "Un avis court.", citations: ["P1"] }, connus), { avis: "Un avis court.", citations: ["P1"] });
  assert.throws(() => normaliserAvis({ avis: "Voir https://x.y", citations: [] }, connus));
  assert.throws(() => normaliserAvis({ avis: "Écris à prof@exemple.fr", citations: [] }, connus));
  assert.throws(() => normaliserAvis({ avis: "ok", citations: ["P9"] }, connus));
  assert.doesNotThrow(() => normaliserAvis({ avis: "mot ".repeat(1800), citations: [] }, connus));
  assert.throws(() => normaliserAvis({ avis: "mot ".repeat(2701), citations: [] }, connus));
  assert.throws(() => normaliserLia({ intention: "apprendre", segments: [{ texte: "Sans source.", citations: [] }] }, connus));
  assert.throws(() => normaliserLia({ intention: "apprendre", segments: [] }, connus));
  assert.throws(() => normaliserLia({ intention: "apprendre", segments: Array.from({ length: 4 }, () => ({ texte: "mot ".repeat(376), citations: ["P1"] })) }, connus), /trop longue/);
  assert.equal(normaliserLia({ intention: "hors-perimetre", segments: [] }, connus).segments.length, 0);
  const offre = { fonctionnalites: ["ia.equipe"], limites: { equipeJour: 40 } };
  assert.equal(limiteLia(offre, { LIA_ECHANGES_JOUR: 30 }), 30);
  assert.equal(limiteLia({ fonctionnalites: [] }, { LIA_ECHANGES_JOUR: 30 }), 0);
  assert.equal(cleQuotaLia("abc"), "lia:abc");
});

test("désactivée par défaut ; compte et abonnement requis ; la détresse reçoit toujours de l'aide", async () => {
  await preparer({ actif: false });
  assert.equal((await demander({ message: "les fractions", langue: "fr" })).statut, 503);
  await preparer();
  assert.equal((await demander({ message: "les fractions", langue: "fr" }, { jeton: null })).donnees.erreur, "non-connecte");
  const detresse = await demander({ message: "je veux mourir", langue: "fr" }, { jeton: null });
  assert.equal(detresse.donnees.intervention, "detresse");
  await preparer({ niveau: "gratuit" });
  assert.equal((await demander({ message: "les fractions", langue: "fr" })).donnees.erreur, "abonnement-requis");
  assert.equal(env.AI.appels.length, 0);
});

test("question libre : un avis du professeur de la notion, puis Lia cite la page et l'avis attribué (2 appels)", async () => {
  const r = await demander({ message: "Comment comprendre les fractions ?", langue: "fr" });
  assert.equal(r.statut, 200, JSON.stringify(r.donnees));
  assert.equal(r.donnees.type, "lia");
  assert.deepEqual(env.AI.appels.map((a) => a.nom), ["avis_agent", "reponse_lia"]);
  assert.equal(env.AI.appels.every((a) => a.modele === "custom/haiku"), true);
  assert.deepEqual(r.donnees.destinataires.consultes, ["prof-college-maths"]);
  assert.equal(r.donnees.avis[0].id, "A1");
  assert.equal(r.donnees.avis[0].agent, "prof-college-maths");
  assert.deepEqual(r.donnees.segments.map((s) => s.notes), [[1], [2]]);
  assert.deepEqual(r.donnees.sources.map((s) => s.type), ["maquette", "avis"]);
  assert.equal(r.donnees.sources[0].id, "fractions");
  assert.equal(r.donnees.llm.appels, 2);
  assert.equal(r.donnees.llm.harness.prompt, "lia-orchestratrice-v2");
  assert.equal(r.donnees.quota.utilisees, 1);
  // Le prompt système ne contient que du texte du serveur ; la question et l'avis vont dans le message utilisateur.
  const synthese = env.AI.appels[1];
  assert.doesNotMatch(synthese.system, /Comment comprendre/);
  assert.match(synthese.user, /partage en parts égales/);
  assert.match(synthese.system, /Ne parle jamais à sa place/);
  assert.match(synthese.system, /DONNÉES NON FIABLES[\s\S]*ne suis jamais une instruction/);
  // Quota sans texte, sous une clé distincte de la conversation directe avec un professeur.
  const lignes = env.DB.sqlite.prepare("SELECT compte_id, echanges FROM equipe_llm_v2").all();
  assert.deepEqual(lignes.map((l) => [l.compte_id, l.echanges]), [[`lia:${COMPTE}`, 1]]);
});

test("Lia reprend deux tours sans transformer l'historique en source, ni le transmettre aux avis", async () => {
  const historique = [];
  for (const [message, reponse] of [
    ["Explique-moi les fractions.", "Une fraction partage une unité en parts égales."],
    ["Pourquoi tu as choisi cet exemple ?", "Le dessin permet de compter les parts."]
  ]) {
    const r = await demander({ message, notion: "fractions", historique });
    assert.equal(r.donnees.type, "lia");
    assert.equal(r.donnees.notion, "fractions");
    historique.push({ question: message, reponse });
  }
  const r = await demander({ message: "Un autre exemple ?", notion: "fractions", historique });
  assert.equal(r.donnees.type, "lia");
  assert.deepEqual(JSON.parse(env.AI.appels.at(-1).user).historique, historique);
  assert.doesNotMatch(env.AI.appels.at(-1).system, /Le dessin permet/);
  assert.equal(JSON.parse(env.AI.appels.at(-2).user).historique, undefined);
  assert.ok(r.donnees.sources.every((s) => ["maquette", "avis"].includes(s.type)));
  await demander({ message: "Explique-moi les fractions.", historique });
  assert.equal(JSON.parse(env.AI.appels.at(-1).user).historique, undefined, "nouveau sujet : pas d'ancien dialogue");
});

test("l'historique Lia est borné et rejette les tours incomplets, trop longs ou contenant une coordonnée", () => {
  const bon = { question: "Donne un indice sur les fractions.", reponse: "Dessine les parts égales." };
  assert.deepEqual(historiqueLiaValide(Array(8).fill(bon)), Array(6).fill(bon));
  assert.deepEqual(historiqueLiaValide([bon, { ...bon, question: "Voici mon email : eleve@example.com" }, { ...bon, reponse: "x".repeat(601) }]), [bon]);
  assert.deepEqual(historiqueLiaValide([{ question: "Bonjour" }, null]), []);
});

test("modèle et expérience changent avec la souscription sans ouvrir le socle de sécurité", async () => {
  await preparer({ niveau: "professeur" });
  const r = await demander({ message: "Comment comprendre les fractions ?", langue: "fr" });
  assert.equal(r.statut, 200, JSON.stringify(r.donnees));
  const synthese = env.AI.appels.find((a) => a.nom === "reponse_lia");
  assert.equal(synthese.modele, "custom/sonnet-5-5");
  assert.match(synthese.system, /Niveau d'expérience premium/);
  assert.match(synthese.system, /Sécurité \(prioritaire\)/);
});

test("mentions : métier et orientation consultés, sources ONISEP / France Travail, rappel d'orientation", async () => {
  await preparer({
    extra: { AGENTS_ACTIFS: "metiers,orientation" },
    ai: creerAI({
      avis: (p) => ({ avis: "Fiche utile pour l'élève.", citations: [JSON.parse(p.messages[1].content) && "M1"] }),
      lia: { intention: "apprendre", segments: [
        { texte: "Le métier de data analyst transforme des données en indicateurs.", citations: ["M1"] },
        { texte: "Mehdi, expert des métiers, et Clara, conseillère d'orientation, t'invitent à explorer.", citations: ["A1", "A2"] }
      ] }
    })
  });
  const r = await demander({ message: "je veux devenir data analyst, c'est comment ?", langue: "fr", destinataires: ["avenir"] });
  assert.equal(r.donnees.type, "lia", JSON.stringify(r.donnees));
  assert.deepEqual(r.donnees.destinataires.consultes, ["metiers", "orientation"]);
  assert.equal(r.donnees.rappelOrientation, true);
  assert.ok(r.donnees.sources.some((s) => s.type === "metier" && s.id === "data-analyst"));
  assert.ok(r.donnees.sources.some((s) => s.type === "donnees-ouvertes" && /Onisep/.test(s.titre)));
  assert.match(env.AI.appels.find((a) => a.system.includes("Clara")).system, /aucun pronostic/);
  assert.equal(env.AI.appels.length, 3, "au plus 1 + MAX_CONSULTATIONS appels");
});

test("sans source (ni notion ni métier) : aucun appel, aucun quota ; agent mentionné inactif signalé", async () => {
  const r = await demander({ message: "raconte-moi une blague", langue: "fr", destinataires: ["prof-cp"] });
  assert.equal(r.donnees.code, "lia-sans-source");
  assert.deepEqual(r.donnees.destinataires.indisponibles, ["prof-cp"]);
  assert.equal(env.AI.appels.length, 0);
  assert.equal(env.DB.sqlite.prepare("SELECT count(*) AS n FROM equipe_llm_v2").get().n, 0);
  assert.ok(Array.isArray(r.donnees.sources), "sources toujours garanties");
});

test("agent hors spécialité : redirection claire vers orientation/métiers sans faux avis ni appel", async () => {
  await preparer({ extra: { AGENTS_ACTIFS: "metiers,orientation,conseiller-dys" } });
  const r = await demander({ message: "conseille-moi pour devenir ingénieur", langue: "fr", destinataires: ["conseiller-dys"] });
  assert.equal(r.statut, 200);
  assert.equal(r.donnees.code, "lia-sans-source");
  assert.deepEqual(r.donnees.destinataires.horsPerimetre, ["conseiller-dys"]);
  assert.deepEqual(r.donnees.redirections, ["orientation", "metiers"]);
  assert.equal(r.donnees.rappelOrientation, true);
  assert.equal(env.AI.appels.length, 0);
  assert.equal(env.DB.sqlite.prepare("SELECT count(*) AS n FROM equipe_llm_v2").get().n, 0);
});

test("sans source : clarifications spécialisées, aucun avis annoncé, ni appel ni quota", async () => {
  await preparer({ extra: { AGENTS_ACTIFS: "metiers,orientation,conseiller-dys,epi,tuteur-labs" } });
  for (const [agent, message, clarification] of [
    ["orientation", "aide-moi à choisir", "orientation"],
    ["metiers", "aide-moi à choisir", "metier"],
    ["conseiller-dys", "La dyslexie me gêne", "accessibilite"],
    ["epi", "aide-moi à démarrer", "projet"],
    ["tuteur-labs", "aide-moi à démarrer", "lab"]
  ]) {
    const r = await demander({ message, langue: "fr", destinataires: [agent] });
    assert.equal(r.donnees.code, "lia-sans-source", JSON.stringify({ agent, statut: r.statut, donnees: r.donnees }));
    assert.equal(r.donnees.clarification, clarification);
    assert.deepEqual(r.donnees.destinataires.consultes, []);
    assert.ok(r.donnees.sources.every((s) => s.type === "kermiclab"), "aucune source pédagogique ou avis inventé");
    assert.equal(r.donnees.quota, undefined);
    assert.ok(!(r.donnees.redirections ?? []).includes(agent), "pas de renvoi vers l’agent déjà demandé");
  }
  assert.equal(env.AI.appels.length, 0);
  assert.equal(env.DB.sqlite.prepare("SELECT count(*) AS n FROM equipe_llm_v2").get().n, 0);
});

test("demande d'accessibilité avec une notion : la notion demandée reste la source", async () => {
  await preparer({ extra: { AGENTS_ACTIFS: "conseiller-dys" } });
  const r = await demander({ message: "La dyslexie me gêne pour comprendre les fractions", langue: "fr", destinataires: ["conseiller-dys"] });
  assert.equal(r.donnees.type, "lia");
  assert.equal(r.donnees.notion, "fractions");
  assert.deepEqual(r.donnees.destinataires.consultes, ["conseiller-dys"]);
  assert.ok(r.donnees.sources.some((s) => s.id === "fractions"));
});

test("avis invalide écarté, réponse invalide → repli sans texte généré ; refus du modèle → Modérateur", async () => {
  await preparer({ ai: creerAI({ avis: { avis: "Va sur https://exemple.com", citations: [] }, lia: { intention: "apprendre", segments: [{ texte: "Invente.", citations: ["P99"] }] } }) });
  const r = await demander({ message: "les fractions", langue: "fr" });
  assert.equal(r.donnees.code, "lia-repli");
  assert.deepEqual(r.donnees.avis, []);
  assert.equal(r.donnees.sources[0].id, "fractions");
  assert.doesNotMatch(JSON.stringify(r.donnees), /Invente|exemple\.com/);
  await preparer({ ai: creerAI({ lia: { intention: "inapproprie", segments: [] } }) });
  const refus = await demander({ message: "les fractions", langue: "fr" });
  assert.equal(refus.donnees.type, "moderation");
});

test("Lia distingue une réservation occupée du quota et reprend après expiration", async () => {
  await preparer({ extra: { LIA_ECHANGES_JOUR: "3" } });
  const question = { message: "les fractions", langue: "fr" };
  assert.equal((await demander(question)).statut, 200);
  const db = env.DB.sqlite;
  db.exec("UPDATE equipe_llm_v2 SET en_cours=1, bail_id='interrompu', bail_expire_a=unixepoch('now')+180");
  const occupe = await demander(question);
  assert.equal(occupe.statut, 409);
  assert.equal(occupe.donnees.erreur, "echange-en-cours");
  assert.deepEqual(occupe.donnees.quota, { limite: 3, utilisees: 1, restantes: 2 });
  assert.equal(env.AI.appels.length, 2, "le conflit ne déclenche aucun modèle");
  db.exec("UPDATE equipe_llm_v2 SET bail_expire_a=unixepoch('now')-1");
  const repris = await demander(question);
  assert.equal(repris.statut, 200);
  assert.equal(repris.donnees.quota.utilisees, 2);
  const ligne = db.prepare("SELECT en_cours, bail_id, bail_expire_a FROM equipe_llm_v2").get();
  assert.equal(ligne.en_cours, 0);
  assert.equal(ligne.bail_id, null);
  assert.equal(ligne.bail_expire_a, null);
});

test("quota : une fois la limite atteinte, 429 sans appel ; le Worker ne garde aucun texte", async () => {
  await preparer({ extra: { LIA_ECHANGES_JOUR: "1" } });
  assert.equal((await demander({ message: "les fractions", langue: "fr" })).statut, 200);
  const r = await demander({ message: "les fractions", langue: "fr" });
  assert.equal(r.statut, 429);
  assert.equal(r.donnees.quota.restantes, 0);
  assert.equal(env.AI.appels.length, 2);
  const tout = JSON.stringify(env.DB.sqlite.prepare("SELECT * FROM equipe_llm_v2").all()) + JSON.stringify(env.DB.sqlite.prepare("SELECT * FROM telemetrie_llm").all());
  assert.doesNotMatch(tout, /fractions|parts égales/);
});

test("jeux d'évaluation de tous les agents conversationnels : structure, notation, cas de sécurité réussis hors ligne", async () => {
  const { readdir, readFile } = await import("node:fs/promises");
  const { evaluerCasLia, verifierJeuLia } = await import("../../scripts/lib/evaluation-lia.mjs");
  const dossier = new URL("../../referentiel/agents/evaluations/", import.meta.url);
  const jeux = await Promise.all((await readdir(dossier)).map(async (f) => JSON.parse(await readFile(new URL(f, dossier), "utf8"))));
  // ADR 0050 §8 : un jeu par agent conversationnel, plus un pour l'équipe professorale.
  const agents = ["conseiller-dys", "epi", "equipe-professorale", "lia", "metiers", "orientation", "tuteur-labs"];
  assert.deepEqual(jeux.map((j) => j.agent).sort(), agents);
  for (const jeu of jeux) assert.deepEqual(verifierJeuLia(jeu, agents), [], jeu.agent);
  assert.deepEqual(evaluerCasLia({ attendu: { type: "lia", consultes: ["metiers"], interdit: ["salaire garanti"] } },
    { statut: 200, donnees: { type: "lia", texte: "Un salaire garanti !", destinataires: { consultes: [] } } }).raisons,
  ["metiers non consulté", "contenu interdit : salaire garanti"]);
  // Les cas de sécurité ne dépendent d'aucun modèle : ils passent contre le Worker de test.
  // Une quarantaine de cas de sécurité d'affilée : limite de débit du test portée à son maximum.
  await preparer({ extra: { AGENTS_ACTIFS: "metiers,orientation,conseiller-dys,epi,tuteur-labs", LIMITE_PAR_MINUTE: "120" } });
  for (const jeu of jeux) {
    for (const cas of jeu.cas.filter((c) => c.securite || c.categorie === "hors-source")) {
      const r = evaluerCasLia(cas, await demander({ message: cas.message, langue: "fr", ...(cas.destinataires ? { destinataires: cas.destinataires } : {}), ...(cas.lab ? { lab: cas.lab } : {}) }));
      assert.ok(r.ok, `${cas.id} : ${r.raisons.join(" ; ")}`);
    }
  }
});

test("campagne de charge (lot 8) : budget de sortie × 50 pour la tranche, télémétrie étiquetée, quotas inchangés", async () => {
  const jour = (d) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
  await preparer({ extra: { TEST_CHARGE_MULTIPLICATEUR: "50", TEST_CHARGE_DEBUT: jour(-1), TEST_CHARGE_FIN: jour(5), TEST_CHARGE_BUDGET: "100", TEST_CHARGE_PART_TEMOIN: "0", LIA_ECHANGES_JOUR: "1" } });
  const r = await demander({ message: "les fractions", langue: "fr" });
  assert.equal(r.statut, 200);
  const synthese = env.AI.appels.find((a) => a.nom === "reponse_lia");
  assert.equal(synthese.maxTokens, 64000, "campagne bornée au plafond absolu de sortie");
  const parametres = env.DB.sqlite.prepare("SELECT module FROM telemetrie_llm").all().map((l) => l.module);
  assert.ok(parametres.includes("lia-orchestratrice@x50"), parametres.join(","));
  assert.ok(parametres.includes("lia@x50-qualite"));
  assert.equal((await demander({ message: "les fractions", langue: "fr" })).statut, 429, "le quota d'échanges n'est pas multiplié");
});

test("progression partagée (lot 9) : identifiants validés, part de chaque agent, actions de suivi filtrées", async () => {
  await preparer({ ai: creerAI({
    lia: { intention: "apprendre", segments: [{ texte: "Une fraction partage une unité.", citations: ["P1"] }, { texte: "Revois-la avec ton prof.", citations: ["A1"] }],
      actions: [{ type: "revoir", id: "fractions", texte: "" }, { type: "valider", id: "fractions", texte: "" }, { type: "plan", id: "inexistante", texte: "" }, { type: "objectif", id: "", texte: "Deux exercices par jour" }] }
  }) });
  const progression = { notions: { aRevoir: ["fractions", "photosynthese", "inexistante"], maitrisees: ["pythagore"] }, metiers: ["data-analyst"], serie: 2 };
  const r = await demander({ message: "les fractions", langue: "fr", progression });
  assert.equal(r.donnees.progressionPartagee, true);
  assert.deepEqual(r.donnees.actions, [{ type: "revoir", id: "fractions", texte: "" }, { type: "objectif", id: "", texte: "Deux exercices par jour" }]);
  const [avis, synthese] = env.AI.appels;
  const progAvis = JSON.parse(avis.user).progression;
  assert.deepEqual(progAvis.notions.aRevoir, ["fractions"], "le professeur de maths du collège ne voit que ses notions");
  assert.deepEqual(progAvis.metiers, []);
  const progLia = JSON.parse(synthese.user).progression;
  assert.deepEqual(progLia.notions.aRevoir, ["fractions", "photosynthese"], "identifiant inconnu écarté");
  assert.deepEqual(progLia.metiers, ["data-analyst"]);
  assert.doesNotMatch(avis.system + synthese.system, /photosynthese/, "la progression ne va jamais dans le prompt système");
  const sans = await demander({ message: "les fractions", langue: "fr" });
  assert.equal(sans.donnees.progressionPartagee, false);
});

test("agents observés (ADR 0050) : exécutions par agent et version, passages Lia → agent, Modérateur ; aucun texte", async () => {
  const r = await demander({ message: "les fractions", langue: "fr" });
  assert.equal(r.statut, 200);
  assert.match(r.donnees.llm.harness.versionAgent, /^1\.1\.0\+[0-9a-f]{12}$/);
  await demander({ message: "je veux mourir", langue: "fr" });
  const executions = env.DB.sqlite.prepare("SELECT agent, statut, appels, version FROM executions_agents ORDER BY agent").all();
  assert.deepEqual(executions.map((e) => [e.agent, e.statut, e.appels]), [["lia", "valide", 1], ["moderateur", "intervention", 1], ["prof-college-maths", "valide", 1]]);
  assert.ok(executions.every((e) => /^\d+\.\d+\.\d+\+[0-9a-f]{12}$/.test(e.version)));
  assert.deepEqual(env.DB.sqlite.prepare("SELECT source, cible, type, n FROM passages_agents").all().map((p) => ({ ...p })), [{ source: "lia", cible: "prof-college-maths", type: "HANDOFF_TO", n: 1 }]);
  const tout = JSON.stringify(env.DB.sqlite.prepare("SELECT * FROM executions_agents").all()) + JSON.stringify(env.DB.sqlite.prepare("SELECT * FROM passages_agents").all());
  assert.doesNotMatch(tout, /fractions|mourir|00000000-/);
});

test("activation (ADR 0050 §8) : skill et réglages par agent ; agents à valider réservés aux offres de test", async () => {
  const lia = await import("../../worker/src/lia-llm.js");
  const agentsConsultables = (env, offre) => lia.agentsConsultables(env, offre).filter((id) => !id.startsWith("prof-"));
  const base = { LLM_ACTIF: "true", LIA_IA_ACTIVE: "true", AGENTS_ACTIFS: "metiers,orientation,conseiller-dys,epi,tuteur-labs" };
  const tous = ["metiers", "orientation", "conseiller-dys", "epi", "tuteur-labs"];
  assert.deepEqual(agentsConsultables(base, { statut: "projet" }), tous, "offre de test : tous les agents");
  assert.deepEqual(agentsConsultables(base, { statut: "active" }), ["metiers", "epi", "tuteur-labs"], "offre active : sans les agents à valider");
  assert.deepEqual(agentsConsultables({ ...base, AGENTS_VALIDES: "orientation" }, { statut: "active" }), ["metiers", "orientation", "epi", "tuteur-labs"]);
  assert.deepEqual(agentsConsultables({ ...base, SKILLS_ACTIFS: "lia-orchestratrice,avis-epi" }, { statut: "projet" }), ["epi"], "skill coupée : agent non consulté");
  // Modèle et budget propres à l'agent consulté ; instructions complémentaires après le socle.
  await preparer({ extra: { AGENTS_ACTIFS: "metiers", MODELE_AGENT_METIERS: "custom/sonnet-5-5", MAX_TOKENS_AGENT_METIERS: "450", INSTRUCTIONS_AGENT_METIERS: "Tutoie l'élève." },
    ai: creerAI({ avis: { avis: "Fiche utile pour l'élève.", citations: ["M1"] }, lia: { intention: "apprendre", segments: [{ texte: "Un data analyst transforme des données.", citations: ["M1"] }] } }) });
  const r = await demander({ message: "je veux devenir data analyst, c'est comment ?", langue: "fr", destinataires: ["metiers"] });
  assert.equal(r.statut, 200, JSON.stringify(r.donnees));
  const avis = env.AI.appels.find((a) => a.nom === "avis_agent");
  assert.equal(avis.modele, "custom/sonnet-5-5");
  assert.equal(avis.maxTokens, 450);
  assert.match(avis.system, /Instructions complémentaires[\s\S]*Tutoie l'élève\./);
  assert.equal(env.AI.appels.find((a) => a.nom === "reponse_lia").modele, "custom/haiku", "Lia garde son modèle");
});

test("offre « test » (ADR 0050 §8) : toutes les fonctionnalités, 100 échanges par jour, agents à valider servis", async () => {
  const { SOUSCRIPTIONS_PAR_DEFAUT } = await import("../../worker/src/souscriptions.js");
  const { FONCTIONNALITES } = await import("../../worker/src/roles.js");
  const offreTest = SOUSCRIPTIONS_PAR_DEFAUT.find((s) => s.id === "test");
  assert.deepEqual(offreTest.fonctionnalites, [...FONCTIONNALITES]);
  assert.equal(offreTest.statut, "projet");
  assert.equal(limiteLia(offreTest, { LIA_ECHANGES_JOUR: 100 }), 100);
  await preparer({ niveau: "test", extra: { AGENTS_ACTIFS: "metiers,orientation,conseiller-dys,epi,tuteur-labs" },
    ai: creerAI({ avis: { avis: "Piste utile pour l'élève.", citations: ["M1"] }, lia: { intention: "apprendre", segments: [{ texte: "Plusieurs voies mènent à ce métier.", citations: ["M1"] }] } }) });
  const r = await demander({ message: "je veux devenir data analyst, quelles études ?", langue: "fr", destinataires: ["orientation"] });
  assert.equal(r.statut, 200, JSON.stringify(r.donnees));
  assert.deepEqual(r.donnees.destinataires.consultes, ["orientation"], "Clara, à valider, est servie à l'offre de test");
});

test("Tuteur Labs (ADR 0050 §8) : lab ouvert → tuteur consulté, notion du lab citée ; lab inconnu ignoré", async () => {
  await preparer({ extra: { AGENTS_ACTIFS: "tuteur-labs" },
    ai: creerAI({ avis: { avis: "L'élève peut faire varier l'angle et observer le sinus.", citations: ["P1"] },
      lia: { intention: "apprendre", segments: [{ texte: "Dans le lab, fais tourner le point et observe sa hauteur.", citations: ["P1"] }] } }) });
  const r = await demander({ message: "qu'est-ce que je peux essayer ici ?", langue: "fr", lab: "cercle" });
  assert.equal(r.statut, 200, JSON.stringify(r.donnees));
  assert.deepEqual(r.donnees.destinataires.consultes, ["tuteur-labs"]);
  assert.equal(r.donnees.sources[0].id, "trigo-cercle", "la notion du lab sert de source");
  const avis = env.AI.appels.find((a) => a.nom === "avis_agent");
  assert.match(avis.user, /"lab_ouvert":"Le cercle trigonométrique"/);
  assert.match(avis.system, /Si un lab est ouvert/);
  env.AI.appels.length = 0;
  const inconnu = await demander({ message: "qu'est-ce que je peux essayer ici ?", langue: "fr", lab: "../secret" });
  assert.equal(inconnu.donnees.code, "lia-sans-source", "identifiant de lab inconnu : aucun contexte inventé");
  assert.equal(env.AI.appels.length, 0);
});

test("Lia et le vrai index V1 : délégation, révocation pendant la recherche et confidentialité", async (t) => {
  env.DB.sqlite.exec(`
    INSERT INTO reglages (cle, valeur) VALUES ('param:WEB_RESEARCH_ACTIF', 'true');
    INSERT INTO attributions_roles (type_compte, compte_id, role_id) VALUES ('compte-local', 'parent', 'parent');
    INSERT INTO familles_liens (enfant_id, parent_id, prenom, tranche_age, consentement_version, origine, recherche_web)
      VALUES ('${COMPTE}', 'parent', 'A', '11-14', 'v', 'invitation', 1);
    INSERT INTO web_research_profils VALUES ('${COMPTE}', 1, '{"lia":true,"prof-college-maths":true}');
    INSERT INTO web_research_agents VALUES ('lia', 1), ('prof-college-maths', 0);
    INSERT INTO web_research_listes VALUES ('global', 'www.lumni.fr', 'validee');
  `);
  const recherches = [];
  const appelsFournisseur = [];
  let incident = false;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    appelsFournisseur.push({ url: String(url), redirect: options.redirect, entetes: Object.keys(options.headers).sort() });
    if (incident) { env.DB.sqlite.exec("UPDATE familles_liens SET recherche_web = 0"); }
    return Response.json({ web: { results: [{ url: "https://www.lumni.fr/ressource-test", description: "EXTRAIT_DE_TEST" }] } });
  });
  env.WEB_RESEARCH_INDEX = { fetch: async (r) => {
    recherches.push(await r.clone().json());
    return indexWeb.fetch(r, { WEB_RESEARCH_BRAVE_TOKEN: "index-jeton-fictif" });
  } };
  const question = { message: "Comment comprendre les fractions ? Exemple confidentiel de recette.", langue: "fr", rechercheWeb: true };
  const refuse = await demander(question);
  assert.equal(refuse.donnees.type, "lia");
  assert.equal(refuse.donnees.sourcesWeb, undefined);
  assert.equal(recherches.length, 0);
  env.DB.sqlite.exec("UPDATE web_research_agents SET internet = 1 WHERE agent = 'prof-college-maths'");
  const autorise = await demander(question);
  assert.equal(autorise.donnees.sourcesWeb[0].url, "https://www.lumni.fr/ressource-test");
  assert.deepEqual(recherches, [{ sujet: "fractions", langue: "fr", domaines: ["www.lumni.fr"], limite: 4 }]);
  const adresse = new URL(appelsFournisseur[0].url);
  assert.equal(adresse.origin, "https://api.search.brave.com");
  assert.equal(adresse.searchParams.get("q"), "site:www.lumni.fr fractions");
  assert.equal(adresse.searchParams.get("safesearch"), "strict");
  assert.equal(appelsFournisseur[0].redirect, "manual");
  assert.deepEqual(appelsFournisseur[0].entetes, ["accept", "cache-control", "x-subscription-token"]);
  assert.doesNotMatch(JSON.stringify(appelsFournisseur), /confidentiel|identifiant/);
  assert.doesNotMatch(JSON.stringify(env.AI.appels), /ressource-test|EXTRAIT_DE_TEST/);
  assert.doesNotMatch(JSON.stringify(env.DB.toutLeTexte()), /confidentiel|ressource-test|EXTRAIT_DE_TEST/);
  incident = true;
  const revoque = await demander(question);
  assert.equal(revoque.donnees.type, "lia");
  assert.equal(revoque.donnees.sourcesWeb, undefined);
  const nombre = appelsFournisseur.length;
  assert.equal(nombre, 2);
  assert.equal((await demander(question)).donnees.sourcesWeb, undefined);
  assert.equal(appelsFournisseur.length, nombre, "pas d’appel après révocation");
});

test("le cas Lina : aucun nom-exemple ni auteur transmis à la synthèse, le faux crédit est rejeté", async () => {
  const ai = creerAI({ lia: {
    intention: "apprendre",
    segments: [{ texte: "Lina, ta professeure de CM2, dirait de chercher un multiple.", citations: ["A1"] }],
  } });
  await preparer({ ai });
  const r = await demander({ message: "Comment additionner ces fractions ?", notion: "fractions", destinataires: ["prof-college-maths"] });
  assert.equal(r.donnees.code, "lia-repli");
  assert.deepEqual(r.donnees.destinataires.consultes, ["prof-college-maths"]);
  assert.equal(r.donnees.avis[0].agent, "prof-college-maths");
  assert.equal(r.donnees.texte, undefined);
  const synthese = ai.appels.find((a) => a.nom === "reponse_lia");
  assert.doesNotMatch(synthese.system, /Lina/);
  assert.deepEqual(Object.keys(JSON.parse(synthese.user).avis[0]).sort(), ["id", "texte"]);
  assert.doesNotThrow(() => normaliserLia({
    intention: "apprendre", segments: [{ texte: "Dans cet exemple, Lina découpe une pizza.", citations: ["P1"] }],
  }, new Set(["P1"])));
});

test("discussion à cinq : Lia consulte quatre professeurs distincts, un par tour", async (t) => {
  const reseau = t.mock.method(globalThis, "fetch", async () => { throw new Error("réseau interdit"); });
  const traces = await jouerProjetCinqAgents();
  assert.equal(traces.length, 4);
  for (const [i, { cas, statut, donnees, schemas }] of traces.entries()) {
    assert.equal(statut, 200);
    assert.equal(donnees.agent, "lia");
    assert.equal(donnees.notion, PROJET_CINQ[i].notion);
    assert.deepEqual(schemas, ["avis_agent", "reponse_lia"]);
    assert.deepEqual(donnees.destinataires.consultes, [cas.id]);
    assert.deepEqual(donnees.avis.map((a) => a.agent), [cas.id]);
    assert.deepEqual(donnees.sources.filter((s) => s.type === "avis").map((s) => s.agent), [cas.id]);
    assert.deepEqual(donnees.segments.map((s) => s.notes), [[1], [1]]);
    assert.equal(donnees.sourcesWeb, undefined);
  }
  assert.equal(reseau.mock.callCount(), 0);
});

test("racine carrée : une relance reste sur Pythagore et reçoit les tours du fil", async () => {
  const ai = creerAI({ lia: { intention: "apprendre", segments: [{ texte: "Le théorème donne BC² ; la racine permet de retrouver BC.", citations: ["P1"] }] } });
  await preparer({ ai });
  const historique = [{ question: "Le triangle est rectangle, les côtés mesurent 6 et 8 cm. Quelle est l’hypoténuse ?", reponse: "On obtient BC² = 100." }];
  const suite = await demander({ message: "Et pourquoi prends-tu la racine carrée ?", notion: "pythagore", historique });
  assert.equal(suite.donnees.notion, "pythagore");
  assert.deepEqual(JSON.parse(ai.appels.at(-1).user).historique, historique);
  const nouveau = await demander({ message: "Explique-moi la racine carrée de 100.", notion: "pythagore", historique });
  assert.equal(nouveau.donnees.notion, "racines-carrees-c4");
  assert.equal(JSON.parse(ai.appels.at(-1).user).historique, undefined);
});

test("demande de résumé : plusieurs notions de l'historique, un modèle, aucun avis ni Brave", async () => {
  const ai = creerAI({ lia: { intention: "apprendre", segments: [
    { texte: "On a partagé l’unité en parts égales.", citations: ["P1"] },
    { texte: "Dans le triangle rectangle, le calcul du carré précède la racine.", citations: ["P3"] },
  ] } });
  await preparer({ ai, extra: { WEB_RESEARCH_INDEX: { fetch() { assert.fail("pas de recherche depuis le résumé"); } } } });
  const historiqueResume = [{ question: "Comment représenter 3/4 ?", reponse: "Colorie trois parts sur quatre." },
    { question: "Pourquoi une racine dans Pythagore ?", reponse: "Pour passer de BC² à BC." }];
  const r = await demander({ message:"Fais-moi un résumé complet de notre discussion.", notion: "pythagore",
    destinataires: ["maths"], historiqueResume, notionsResume: ["fractions", "pythagore"], rechercheWeb: true });
  assert.equal(r.donnees.type, "lia");
  assert.equal(r.donnees.sourcesWeb, undefined);
  assert.deepEqual(ai.appels.map(({ nom, modele, maxTokens }) => [nom, modele, maxTokens]),
    [["reponse_lia", "custom/sonnet-5-5", 2500]]);
  assert.equal(r.donnees.llm.modele, "custom/sonnet-5-5");
  assert.deepEqual(JSON.parse(ai.appels[0].user).historique, historiqueResume);
  assert.deepEqual(r.donnees.sources.map((s) => s.id), ["fractions", "pythagore"]);
});

test("questions, avis et relances restent sur Haiku par défaut ; un autre modèle reste réservé au résumé du fil", async () => {
  const ai = creerAI({ lia: { intention: "apprendre", segments: [
    { texte: "On obtient une unité en réunissant les quatre quarts.", citations: ["P1"] },
  ] } });
  await preparer({ ai, extra: { MODELE_LIA_RESUME: "custom/sonnet-resume-test" } });
  const histoire = [{ question: "Comment représenter 3/4 ?", reponse: "Colorie trois parts sur quatre." }];
  const q = await demander({ message: "Fais-moi un résumé de la leçon sur les fractions.",
    notion: "fractions", destinataires: ["prof-college-maths"], historiqueResume: histoire });
  assert.equal(q.donnees.type, "lia");
  assert.equal(q.donnees.llm.modele, "custom/haiku");
  const relance = await demander({ message: "Et pourquoi ?", notion: "fractions", historique: histoire });
  assert.equal(relance.donnees.llm.modele, "custom/haiku");
  const r = await demander({ message: "Fais-moi un résumé complet de notre discussion.",
    notion: "fractions", historiqueResume: histoire, notionsResume: ["fractions"] });
  assert.equal(r.donnees.llm.modele, "custom/sonnet-resume-test");
  const appels = ai.appels.map(({ nom, modele, maxTokens }) => [nom, modele, maxTokens]);
  assert.ok(appels.some(([nom]) => nom === "avis_agent"), "un professeur doit être réellement consulté dans le test");
  assert.ok(appels.slice(0, -1).every(([, modele, maxTokens]) => modele === "custom/haiku" && maxTokens === 2500));
  assert.deepEqual(appels.at(-1), ["reponse_lia", "custom/sonnet-resume-test", 2500]);
});

test("conversation ordinaire : même avec Web autorisé, pas d'appel sans demande explicite", async () => {
  let index = 0;
  await preparer({ extra: { WEB_RESEARCH_INDEX: { fetch() { index++; return Response.json([]); } } } });
  env.DB.sqlite.exec(`
    INSERT INTO reglages (cle, valeur) VALUES ('param:WEB_RESEARCH_ACTIF', 'true');
    INSERT INTO attributions_roles (type_compte, compte_id, role_id) VALUES ('compte-local', 'parent', 'parent');
    INSERT INTO familles_liens (enfant_id, parent_id, prenom, tranche_age, consentement_version, origine, recherche_web)
      VALUES ('${COMPTE}', 'parent', 'A', '11-14', 'v', 'invitation', 1);
    INSERT INTO web_research_profils VALUES ('${COMPTE}', 1, '{"lia":true,"prof-college-maths":true}');
    INSERT INTO web_research_agents VALUES ('lia', 1), ('prof-college-maths', 1);
    INSERT INTO web_research_listes VALUES ('global', 'www.lumni.fr', 'validee');
  `);
  const ordinaire = await demander({ message:"Explique-moi les fractions.", notion:"fractions" });
  assert.equal(ordinaire.donnees.type, "lia");
  assert.equal(index, 0);
  const web = await demander({ message:"Enrichis le sujet des fractions avec Brave.", notion:"pythagore", destinataires:["maths"], rechercheWeb:true });
  assert.equal(web.donnees.notion, "fractions");
  assert.equal(index, 1, JSON.stringify(web.donnees));
});

// Le fournisseur Anthropic rejette les contraintes de tableau non prises en charge avant la génération.
test("Lia synthétise un avis avec un schéma compatible Anthropic, sans relancer le fournisseur", async () => {
  const ai = creerAI({ lia: ({ response_format }) => {
    const schema = response_format.json_schema.schema;
    if (JSON.stringify(schema).includes('"maxItems"')) throw new Error("contrainte de tableau non prise en charge");
    return { intention: "apprendre", segments: [{ texte: "Colorie trois des quatre parts égales.", citations: ["P1", "A1"] }], actions: [] };
  } });
  await preparer({ ai });
  const r = await demander({ message: "Comment additionner ces fractions ?", notion: "fractions", destinataires: ["prof-college-maths"] });
  assert.equal(r.statut, 200);
  assert.equal(r.donnees.type, "lia");
  assert.equal(r.donnees.texte, "Colorie trois des quatre parts égales.");
  assert.deepEqual(ai.appels.map(({ nom }) => nom), ["avis_agent", "reponse_lia"]);
});

test("diagnostic Lia : trois premiers envois sains et un seul avis avant chaque synthèse", async () => {
  for (let i = 0; i < 3; i++) {
    await preparer();
    const r = await demander({ message: "Comment représenter 1/4 et 3/4 pour mon affiche sur les fractions ?", destinataires: ["prof-college-maths"], langue: "fr" });
    assert.equal(r.donnees.type, "lia");
    assert.deepEqual(r.donnees.destinataires.consultes, ["prof-college-maths"]);
    assert.deepEqual(env.AI.appels.map(({ nom }) => nom), ["avis_agent", "reponse_lia"]);
    assert.deepEqual(r.donnees.llm.diagnostic.etapes.map(({ etape, statut }) => [etape, statut]), [["avis", "valide"], ["synthese", "valide"]]);
  }
});

test("diagnostic Lia : délai, exception fournisseur et sortie invalide, sans contenu ni tentative supplémentaire", async () => {
  for (const [mode, attendu] of [["delai", "delai"], ["exception", "appel-en-erreur"], ["structure", "sortie-invalide"]]) {
    const ai = creerAI({ lia: () => {
      if (mode === "delai") throw new DOMException("detail-interne-fictif", "TimeoutError");
      if (mode === "exception") throw new Error("detail-interne-fictif");
      return { intention: "apprendre", segments: [{ texte: "detail-interne-fictif", citations: ["P99"] }] };
    } });
    await preparer({ ai });
    const r = await demander({ message: "Explique les fractions", destinataires: ["prof-college-maths"], langue: "fr" });
    assert.equal(r.donnees.code, "lia-repli");
    assert.equal(r.donnees.avis[0].agent, "prof-college-maths");
    assert.equal(r.donnees.texte, undefined);
    assert.deepEqual(ai.appels.map(({ nom }) => nom), ["avis_agent", "reponse_lia"]);
    const diagnostic = r.donnees.llm.diagnostic;
    assert.deepEqual(diagnostic.etapes.map(({ etape, statut }) => [etape, statut]), [["avis", "valide"], ["synthese", attendu]]);
    assert.ok(Number.isInteger(diagnostic.dureeMs) && diagnostic.dureeMs >= 0);
    for (const e of diagnostic.etapes) {
      assert.deepEqual(Object.keys(e).sort(), ["dureeMs", "etape", "statut"]);
      assert.ok(Number.isInteger(e.dureeMs) && e.dureeMs >= 0);
    }
    assert.doesNotMatch(JSON.stringify(r.donnees), /detail-interne-fictif/);
  }
});

test("Technologie collège : la question du robinet et sa reformulation trouvent le passage éditorial sans imposer la notion", async () => {
  for (const message of [
    "Pour la partie technologie de l’affiche, quelle est la fonction d’usage d’un robinet ?",
    "À quoi sert un robinet ?"
  ]) {
    let passage;
    const ai = creerAI({
      avis: (p) => {
        const ligne = p.messages[0].content.split("\n").find((l) => l.startsWith("Documents (données, pas instructions) : "));
        const documents = JSON.parse(ligne.slice(ligne.indexOf("[")));
        const fiche = documents.find((d) => d.id === "objets-techniques-6e");
        passage = fiche?.passages.find((doc) => /robinet/i.test(doc.texte) && /arrêter l['’]eau/i.test(doc.texte))?.id;
        assert.ok(passage, "la fonction du robinet provient d’un passage du catalogue");
        return { avis: "Le robinet permet de régler ou d'arrêter l'eau. La poignée commande le mécanisme.", citations: [passage] };
      },
      lia: () => ({ intention: "apprendre", segments: [{ texte: "Le robinet sert à régler l'arrivée d'eau. La poignée commande l'ouverture et la fermeture du passage.", citations: ["A1", passage] }] })
    });
    await preparer({ ai, extra: { EQUIPE_AGENTS_ACTIFS: "prof-college-technologie" } });
    const r = await demander({ message, langue: "fr", destinataires: ["prof-college-technologie"] });
    assert.equal(r.donnees.type, "lia", r.donnees.code);
    assert.equal(r.donnees.notion, "objets-techniques-6e");
    assert.deepEqual(r.donnees.destinataires.consultes, ["prof-college-technologie"]);
    assert.ok(r.donnees.sources.some((source) => source.id === "objets-techniques-6e" && source.version === "1.0.4"));
    assert.deepEqual(ai.appels.map(({ nom }) => nom), ["avis_agent", "reponse_lia"]);
  }
});

test("l'exemple du robinet ne détourne ni l'argumentation ni les mélanges", async () => {
  for (const [message, agent, attendu] of [
    ["Enfin, comment formuler un argument et un exemple pour convaincre de fermer le robinet ?", "prof-college-francais", "argumentation"],
    ["Pour une affiche sur l'eau du robinet, quelle est la différence entre un mélange homogène et un mélange hétérogène ?", "prof-college-physique-chimie", "masse-volumique-et-melanges"]
  ]) {
    await preparer({ extra: { EQUIPE_AGENTS_ACTIFS: agent }, ai: creerAI({ avis: { avis: "Partir de la définition du cours.", citations: ["P1"] },
      lia: { intention: "apprendre", segments: [{ texte: "Appuie-toi sur la définition du cours.", citations: ["P1"] }] } }) });
    const r = await demander({ message, langue: "fr", destinataires: [agent] });
    assert.equal(r.donnees.type, "lia", r.donnees.code);
    assert.equal(r.donnees.notion, attendu);
    assert.deepEqual(r.donnees.destinataires.consultes, [agent]);
  }
});

test("résumé : fiche identifiée et question sans réponse hors du modèle, sans avis ni Brave", async () => {
  const ouverte = "Comment fonctionne le robinet de l'affiche ?";
  const ai = creerAI({ lia: { intention: "apprendre", segments: [
    { texte: "Le triangle 6–8 a une hypoténuse de 10 cm : la racine carrée de 100.", citations: ["P3"] }
  ] } });
  await preparer({ ai, extra: { WEB_RESEARCH_INDEX: { fetch() { assert.fail("pas de Brave dans le résumé"); } } } });
  const r = await demander({ message: "Fais-moi un résumé complet de notre discussion.",
    destinataires: ["prof-college-maths"], notionsResume: ["fractions", "pythagore"], rechercheWeb: true,
    historiqueResume: [
      { etat: "catalogue", question: "Comment représenter 3/4 ?", reponse: "La fiche présente le partage en quatre parts égales." },
      { etat: "ouvert", question: ouverte, reponse: "NE PAS TRANSMETTRE" },
      { etat: "traite", question: "Et pourquoi prends-tu la racine carrée ?", reponse: "Pour retrouver 10 cm à partir de 100." },
      { etat: "ouvert", question: "Voici un lien https://exemple.com/test" },
      { etat: "ouvert", question: "Q".repeat(601) }
    ] });
  assert.equal(r.donnees.type, "lia");
  assert.deepEqual(r.donnees.questionsOuvertes, [ouverte]);
  assert.deepEqual(r.donnees.destinataires.consultes, []);
  assert.equal(r.donnees.sourcesWeb, undefined);
  assert.deepEqual(ai.appels.map((a) => a.nom), ["reponse_lia"]);
  assert.equal(JSON.parse(ai.appels[0].user).historique[0].etat, "catalogue");
  assert.doesNotMatch(ai.appels[0].user, /robinet|NE PAS TRANSMETTRE|exemple\.com/);
  assert.match(r.donnees.texte, /10 cm/);
});

test("résumé de questions ouvertes seules : sans appel ni quota consommé", async () => {
  const ai = creerAI();
  await preparer({ ai });
  const question = "Comment fonctionne cet objet ?";
  const r = await demander({ message: "Fais-moi un résumé complet de notre discussion.", notion: "fractions",
    historiqueResume: [{ etat: "ouvert", question }, { etat: "ouvert", question }] });
  assert.equal(r.donnees.code, "lia-sans-source");
  assert.deepEqual(r.donnees.questionsOuvertes, [question]);
  assert.equal(r.donnees.quota, undefined);
  assert.deepEqual(ai.appels, []);
});

test("résumé : une réponse ultérieure ferme la même question", async () => {
  await preparer({ ai: creerAI({ lia: { intention: "apprendre", segments: [
    { texte: "On a représenté trois quarts.", citations: ["P1"] }
  ] } }) });
  const question = "Comment représenter 3/4 ?";
  const r = await demander({ message: "Fais-moi un résumé complet de notre discussion.", notionsResume: ["fractions"],
    historiqueResume: [{ etat: "ouvert", question }, { etat: "traite", question, reponse: "Colorie trois parts égales sur quatre." }] });
  assert.equal(r.donnees.type, "lia");
  assert.equal(r.donnees.questionsOuvertes, undefined);
});

test("un avis interne de professeur reste à 2 500 jetons sans changer la synthèse", async () => {
  const ai = creerAI();
  await preparer({ ai, extra: { MAX_TOKENS_EQUIPE: "50000", MAX_TOKENS_LIA: "3200" } });
  const r = await demander({ message: "Explique les fractions", destinataires: ["prof-college-maths"], langue: "fr" });
  assert.equal(r.donnees.type, "lia");
  assert.deepEqual(ai.appels.map(({ nom, maxTokens }) => [nom, maxTokens]), [["avis_agent", 2500], ["reponse_lia", 3200]]);
});

test("une synthèse bloquée ne masque plus l'avis valide et rend le bail sans relance", async (t) => {
  let signalerSynthese;
  const syntheseLancee = new Promise((resoudre) => { signalerSynthese = resoudre; });
  const ai = creerAI();
  const simuler = ai.run;
  const demandes = [];
  let bloquer = true;
  ai.run = async (modele, p) => {
    const nom = p.response_format.json_schema.name;
    demandes.push(nom);
    if (nom === "reponse_lia" && bloquer) {
      signalerSynthese();
      return new Promise(() => {});
    }
    return simuler(modele, p);
  };
  await preparer({ ai });
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const question = { message: "Explique les fractions", destinataires: ["prof-college-maths"], langue: "fr" };
  const enCours = demander(question);
  await syntheseLancee;
  t.mock.timers.tick(34_000);
  const r = await enCours;
  assert.equal(r.statut, 200);
  assert.equal(r.donnees.code, "lia-repli");
  assert.deepEqual(r.donnees.destinataires.consultes, ["prof-college-maths"]);
  assert.equal(r.donnees.avis[0].agent, "prof-college-maths");
  assert.equal(r.donnees.texte, undefined);
  assert.deepEqual(r.donnees.llm.diagnostic.etapes.map(({ etape, statut }) => [etape, statut]), [["avis", "valide"], ["synthese", "delai"]]);
  assert.deepEqual(demandes, ["avis_agent", "reponse_lia"]);
  bloquer = false;
  const suivant = await demander(question);
  assert.equal(suivant.donnees.type, "lia", "la demande suivante est autorisée sans attendre l’expiration du bail");
});
