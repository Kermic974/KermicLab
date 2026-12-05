// Registre des agents et des groupes (sprint « Lia et l'équipe », ADR 0049) : web/agents.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  GROUPE_DEFAUT, MAX_DESTINATAIRES, analyserMentions, construireRegistre, insererMention, membresDuGroupe,
  mentionEnCours, mentionsDuProfesseur, suggestionsMention, validerDestinataires, verifierAgents
} from "../../web/agents.js";
import { publier } from "../../web/equipe-professorale.js";
import { controlerAgents, lireFiches, lireFichesAgents } from "../../scripts/check-equipe.mjs";
import { AGENTS_CONSULTABLES, lireConfiguration } from "../../worker/src/configuration.js";

const fichesAgents = (await lireFichesAgents()).map((l) => l.fiche);
const professeurs = publier((await lireFiches()).map((l) => l.fiche)).professeurs;
const registre = construireRegistre(fichesAgents, professeurs);
const agent = (id) => registre.agents.find((a) => a.id === id);

test("fiches d'agents : schéma, cohérence, accroches et portraits", async () => {
  const { fiches, erreurs } = await controlerAgents();
  assert.deepEqual(erreurs, []);
  assert.equal(fiches, 40, "4 agents du sprint « Lia et l'équipe » + 36 de la cartographie v4");
});

test("verifierAgents : doublons, rôle réservé, Lia et Modérateur obligatoires", () => {
  const lia = fichesAgents.find((f) => f.id === "lia");
  const mod = fichesAgents.find((f) => f.id === "moderateur");
  assert.ok(verifierAgents([lia, lia, mod]).some((e) => e.includes("identifiant en double")));
  assert.ok(verifierAgents([mod]).some((e) => e.includes("orchestratrice absente")));
  assert.ok(verifierAgents([lia, { ...mod, mentionnable: true }]).some((e) => e.includes("arrière-plan")));
  assert.ok(verifierAgents([lia, mod, { ...lia, id: "x", role: "expert-metiers", mention: "tous", accroche_cle_i18n: "agentAccroche_x", portrait: { fichier: "agents/x.svg", origine: "dessin-vectoriel" } }])
    .some((e) => e.includes("celle d'un groupe")));
});

test("configuration : agents consultables alignés sur les fiches, Lia IA désactivée par défaut", () => {
  assert.deepEqual([...AGENTS_CONSULTABLES].sort(), fichesAgents.filter((f) => f.consultable).map((f) => f.id).sort());
  const c = lireConfiguration({});
  assert.equal(c.LIA_IA_ACTIVE, false);
  assert.deepEqual(c.AGENTS_ACTIFS, []);
  assert.equal(c.MAX_CONSULTATIONS, 2);
  for (const id of AGENTS_CONSULTABLES) {
    const cle = `MAX_TOKENS_AGENT_${id.toUpperCase().replace(/-/g, "_")}`;
    assert.equal(c[cle], 2500);
    assert.equal(lireConfiguration({ [cle]: "2501" })[cle], 2500);
  }
  assert.equal(lireConfiguration({ MAX_CONSULTATIONS: "9" }).MAX_CONSULTATIONS, 9);
  assert.equal(lireConfiguration({ MAX_CONSULTATIONS: "11" }).MAX_CONSULTATIONS, 10);
  assert.deepEqual(lireConfiguration({ AGENTS_ACTIFS: "metiers,inconnu" }).AGENTS_ACTIFS, ["metiers"]);
});

test("registre : 40 agents puis 22 professeurs, mentions uniques, Modérateur ni mentionnable ni consultable", () => {
  assert.equal(registre.agents.length, 62);
  assert.deepEqual(registre.agents.slice(0, 4).map((a) => a.id), ["lia", "metiers", "orientation", "moderateur"]);
  assert.ok(registre.agents.filter((a) => a.nature !== "conversationnel").every((a) => !a.mentionnable && !a.consultable), "un service ne se mentionne pas");
  assert.equal(new Set(registre.agents.map((a) => a.sphere)).size, 12, "les 12 sphères ont un agent");
  const mentions = registre.agents.flatMap((a) => [a.mention, ...a.alias]);
  assert.equal(new Set(mentions).size, mentions.length, "mentions et alias uniques");
  assert.equal(agent("moderateur").mentionnable, false);
  assert.equal(agent("lia").consultable, false);
  assert.deepEqual(mentionsDuProfesseur({ id: "prof-cm2", nom: "Lina" }), { mention: "cm2", alias: ["lina"] });
  assert.deepEqual(mentionsDuProfesseur({ id: "prof-college-maths", nom: null }), { mention: "college-maths", alias: [] });
  for (const a of registre.agents) assert.ok(!("mission" in a), "les missions restent côté serveur");
});

test("groupes : tous (consultables), étapes, matières, avenir", () => {
  const tous = membresDuGroupe(registre, GROUPE_DEFAUT);
  assert.equal(tous.length, 27, "22 professeurs + Métiers, Orientation, Conseiller accessibilité, Projets, Tuteur des labs");
  assert.equal(membresDuGroupe(registre, "professeurs").length, 24, "22 professeurs + accompagnement de la sphère");
  assert.ok(!tous.includes("lia") && !tous.includes("moderateur"));
  assert.equal(membresDuGroupe(registre, "primaire").length, 5);
  const maths = membresDuGroupe(registre, "maths");
  assert.ok(maths.includes("prof-college-maths") && maths.includes("prof-lycee-maths") && maths.includes("prof-cm2"), "professeurs des écoles compris");
  assert.ok(maths.every((id) => agent(id).matieres.includes("mathematiques")));
  assert.deepEqual(membresDuGroupe(registre, "avenir"), ["metiers", "orientation"]);
  assert.deepEqual(membresDuGroupe(registre, "inconnu"), []);
});

test("analyserMentions : agents, alias, groupes, inconnues, défaut @tous", () => {
  assert.deepEqual(analyserMentions("Comment réviser les fractions ?", registre),
    { agents: [], groupes: ["tous"], explicite: false, inconnues: [], texte: "Comment réviser les fractions ?" });
  const r = analyserMentions("@Lina et @metiers, que pensez-vous de @avenir ? @zorro", registre);
  assert.deepEqual(r.agents, ["prof-cm2", "metiers"]);
  assert.deepEqual(r.groupes, ["avenir"]);
  assert.deepEqual(r.inconnues, ["zorro"]);
  assert.equal(r.texte, "et , que pensez-vous de ? @zorro");
  assert.deepEqual(analyserMentions("@moderateur bonjour", registre).agents, [], "Modérateur non mentionnable");
  assert.deepEqual(analyserMentions("écris à jean@exemple.fr", registre).inconnues, [], "adresse ignorée");
  const beaucoup = analyserMentions("@cm1 @cm2 @ce1 @ce2 @cp @maths", registre);
  assert.equal(beaucoup.agents.length + beaucoup.groupes.length, MAX_DESTINATAIRES);
  assert.deepEqual(analyserMentions("@Léa ?", registre).agents, ["prof-cp"], "accents ignorés");
});

test("une adresse initiale ou une @mention de nom public route sans deviner", () => {
  for (const texte of ["Clara, je cherche une formation", "@Clara je cherche une formation"]) {
    const r = analyserMentions(texte, registre);
    assert.deepEqual(r.agents, ["orientation"]);
    assert.equal(r.texte, "je cherche une formation");
  }
  assert.deepEqual(analyserMentions("Conseiller accessibilité : je perds le fil", registre).agents, ["conseiller-dys"]);
  assert.deepEqual(analyserMentions("La fille de Clara, que fait-elle ?", registre).agents, []);
  assert.deepEqual(analyserMentions("Clara, demande à @metiers", registre).agents, ["metiers"], "l’adresse @ prime");
  assert.deepEqual(analyserMentions("Modérateur : qui es-tu ?", registre).agents, []);
  const ambigu = { ...registre, agents: [...registre.agents, { id: "autre", nom: "Clara", mention: "autre", mentionnable: true }] };
  assert.deepEqual(analyserMentions("Clara, aide-moi", ambigu).agents, []);
  assert.deepEqual(analyserMentions("@Clara aide-moi", ambigu).agents, []);
});

test("validerDestinataires : seuls les identifiants connus, bornés, défaut @tous", () => {
  assert.deepEqual(validerDestinataires(["metiers", "moderateur", "<script>", 3, "lycee", "metiers"], registre), { agents: ["metiers"], groupes: ["lycee"] });
  assert.deepEqual(validerDestinataires("tous", registre), { agents: [], groupes: ["tous"] });
  assert.deepEqual(validerDestinataires([], registre), { agents: [], groupes: ["tous"] });
  const max = validerDestinataires(["prof-cp", "prof-ce1", "prof-ce2", "prof-cm1", "prof-cm2"], registre);
  assert.equal(max.agents.length, MAX_DESTINATAIRES);
});

test("suggestions, mention en cours et insertion", () => {
  const vide = suggestionsMention("", registre);
  assert.equal(vide[0].id, "tous");
  assert.equal(vide[1].id, "lia");
  assert.ok(suggestionsMention("ma", registre).some((s) => s.id === "maths"));
  assert.equal(suggestionsMention("li", registre)[0].id, "lia", "Lia avant Lina");
  assert.equal(suggestionsMention("li", registre).find((x) => x.id === "prof-cm2").mention, "lina", "prénom tapé gardé");
  assert.equal(suggestionsMention("cm", registre).find((x) => x.id === "prof-cm2").mention, "cm2");
  assert.equal(suggestionsMention("", registre, { classe: "CM2", max: 30 }).filter((s) => s.type === "agent").find((s) => s.id.startsWith("prof-")).id, "prof-cm2");
  assert.deepEqual(mentionEnCours("Bonjour @ma", 11), { debut: 8, prefixe: "ma" });
  assert.equal(mentionEnCours("jean@ex", 7), null);
  assert.equal(mentionEnCours("Bonjour", 7), null);
  assert.deepEqual(insererMention("Bonjour @ma suite", 11, "maths"), { texte: "Bonjour @maths suite", curseur: 15 });
  assert.deepEqual(insererMention("@ma, une question", 3, "maths"), { texte: "@maths, une question", curseur: 6 });
  assert.deepEqual(insererMention("", 0, "lia"), { texte: "@lia ", curseur: 5 });
});
