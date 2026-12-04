import { preparerScenarioExtraits } from "./web-extraits-scenario.mjs";
import worker from "../../worker/src/index.js";
import { MAX_CARACTERES_TOUR_LIA } from "../../web/continuite-lia.js";

// Même fil Lia ; les quatre spécialités interviennent à leur tour. Modèle simulé.
export const PROJET_CINQ = [
  { id: "prof-college-maths", notion: "fractions", discipline: "Maths",
    question: "Sur mon affiche sur l’eau, comment représenter les fractions 1/4 et 3/4 ?",
    avis: "Dessiner quatre parts de même taille ; colorier une part, puis trois.",
    reponse: ["Dessine quatre cases de même taille. Colorie-en une pour représenter 1/4, et trois pour 3/4.", "Légende le dessin : les quatre cases représentent le même volume de référence."] },
  { id: "prof-college-physique-chimie", notion: "masse-volumique-et-melanges", discipline: "Physique-chimie",
    question: "Sur la même affiche, comment expliquer la différence entre un mélange homogène et un mélange hétérogène ?",
    avis: "Comparer deux mélanges en demandant si les constituants sont encore visibles à l’œil nu.",
    reponse: ["Dans un mélange homogène, on ne distingue pas les constituants à l’œil nu ; dans un mélange hétérogène, on en distingue au moins deux.", "Pour l’affiche, juxtapose deux dessins et précise sur quoi tu te bases pour les distinguer."] },
  { id: "prof-college-technologie", notion: "objets-techniques-6e", discipline: "Technologie",
    question: "Pour la partie technologie de l’affiche, quelle est la fonction d’usage d’un robinet ?",
    avis: "Distinguer ce que le robinet permet de faire de la façon dont son mécanisme le fait.",
    reponse: ["Sa fonction d’usage est de laisser passer et de régler ou arrêter l’eau quand on en a besoin.", "Sur ton schéma, sépare le service rendu par le robinet du mécanisme qui l’assure."] },
  { id: "prof-college-francais", notion: "argumentation", discipline: "Français",
    question: "Enfin, comment formuler un argument et un exemple pour convaincre de fermer le robinet ?",
    avis: "Donner une raison générale, puis un cas concret qui l’illustre.",
    reponse: ["Énonce une raison : fermer le robinet quand on ne s’en sert pas évite de laisser couler de l’eau inutilement.", "Ajoute un exemple : on peut le fermer pendant qu’on se brosse les dents. Place l’exemple sous l’argument."] },
];
const JETON = "F".repeat(43);

export async function jouerProjetCinqAgents({ web = false, configurer, executer, suite = [], appelerModele, apresTour } = {}) {
  const { db } = await preparerScenarioExtraits();
  const historique = [];
  try {
    await configurer?.(db);
    const traces = [];
    for (const cas of [...PROJET_CINQ, ...suite]) {
      const schemas = [];
      const AI = { async run(_, parametres) {
        const name = parametres.response_format.json_schema.name;
        schemas.push(name);
        if (appelerModele) return appelerModele({ modele: _, parametres, cas });
        const contenu = name === "avis_agent" ? { avis: cas.avis, citations: ["P1"] }
          : { intention: "apprendre", segments: cas.reponse.map((texte, i) => ({ texte, citations: [cas.citations?.[i] ?? "A1"] })), actions: [] };
        return { choices: [{ message: { content: JSON.stringify(contenu) }, finish_reason: "stop" }] };
      } };
      const requete = new Request("https://api.kermiclab.test/api/lia", {
        method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${JETON}` },
        body: JSON.stringify({ message: cas.question, notion: cas.notion, langue: "fr", destinataires: cas.id ? [cas.id] : [], historique,
          ...(cas.mode === "resume" ? { historiqueResume: historique, notionsResume: [...new Set(traces.filter((t) => t.cas.mode !== "web").map((t) => t.donnees.notion))] } : {}),
          rechercheWeb: web && (suite.length === 0 || cas.mode === "web") }),
      });
      const env = { DB: db, AI, LLM_ACTIF: "true", LIA_IA_ACTIVE: "true", MAX_CONSULTATIONS: "1",
        EQUIPE_AGENTS_ACTIFS: PROJET_CINQ.map(({ id }) => id).join(",") };
      const r = await (executer ? executer({ requete, env, cas }) : worker.fetch(requete, env, { waitUntil: () => {} }));
      const donnees = await r.json();
      const trace = { cas, statut: r.status, donnees, schemas };
      traces.push(trace);
      await apresTour?.(trace);
      if (donnees.texte && !["resume", "web"].includes(cas.mode)) historique.push({ question: cas.question.slice(0, MAX_CARACTERES_TOUR_LIA),
        reponse: donnees.texte.slice(0, MAX_CARACTERES_TOUR_LIA) });
    }
    return traces;
  } finally { db.sqlite.close(); }
}
