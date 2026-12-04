import { CORPUS_INTERNE, HOTE_CORPUS, restituerPassage, verifierSourceEditoriale } from
  "../../scripts/lib/web-extraits-corpus-editorial.mjs";
import { preparerScenarioExtraits } from "./web-extraits-scenario.mjs";

const SUJETS = {
  fractions: { niveau: "6e", question: "Comment comprendre les fractions ?" },
  pythagore: { niveau: "4e", question: "Comment appliquer le théorème de Pythagore ?" },
};
export const HORLOGE_04 = () => Date.parse("2026-12-04T12:00:00.000Z");

export async function jouerEditorial({ notion = "fractions", cas = "accord", lia = true } = {}) {
  const { niveau, question } = SUJETS[notion];
  const scenario = { notion, niveau, langue: "fr" };
  const { db, jouer, appelsV2, modeles } = await preparerScenarioExtraits({ scenario, question });
  const retraits = new Set();
  const passage = CORPUS_INTERNE.find((source) => source.notion === notion);
  try {
    db.sqlite.prepare("INSERT INTO web_research_listes VALUES ('global', ?, 'validee')").run(HOTE_CORPUS);
    const refuser = () => db.sqlite.exec("UPDATE familles_liens SET recherche_web = 0");
    if (cas === "sans-accord") refuser();
    if (cas === "hote-retire") db.sqlite.prepare("DELETE FROM web_research_listes WHERE domaine = ?").run(HOTE_CORPUS);
    let corpus = CORPUS_INTERNE;
    if (cas === "hors-sujet") corpus = CORPUS_INTERNE.filter((source) => source.notion !== notion);
    if (cas === "alteration") corpus = [{ ...passage, texte: "Passage modifié après la revue." }];
    if (cas === "non-approuve") corpus = [{ ...passage, id: "passage-hors-registre" }];
    if (cas === "retire") retraits.add(passage.id);
    const options = { lia, corpus, sourceAdmise: verifierSourceEditoriale(() => retraits),
      horloge: cas === "expire" ? () => Date.parse(passage.expireLe) : HORLOGE_04,
      synthese: cas === "fausse-citation" ? () => ({ reponse: "Citation fabriquée", citations: ["absente"] }) : restituerPassage,
      incident: cas === "retrait-en-cours" ? () => retraits.add(passage.id) : cas === "revocation" ? refuser : undefined,
    };
    const resultat = await jouer(options);
    const stockage = db.toutLeTexte();
    const quotaV1 = db.sqlite.prepare("SELECT count(*) AS n FROM web_research_quotas").get().n;
    return { ...resultat, appelsV2, modeles, stockage, quotaV1, passage };
  } finally { db.sqlite.close(); }
}
