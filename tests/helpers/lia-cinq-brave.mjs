import assert from "node:assert/strict";
import worker from "../../worker/src/index.js";
import index from "../../worker/src/web-research-index.js";
import { jouerRecetteExtraits } from "../../scripts/lib/web-extraits-worker-recette.mjs";
import { CORPUS_INTERNE, HOTE_CORPUS, restituerPassage, verifierSourceEditoriale } from
  "../../scripts/lib/web-extraits-corpus-editorial.mjs";
import { jouerSuiteFinaleLia } from "./lia-suite-finale.mjs";

const HOTE = "www.lumni.fr";
const LIEN_TEST = `https://${HOTE}/recette-brave-fictive-fractions`;
const EXTRAIT_TEST = "marqueur-passage-brave-fictif-non-conserve";
const URL_BRAVE = "https://api.search.brave.com/res/v1/web/search";
const PROF = "prof-college-maths";
const SUJET = { notion: "fractions", langue: "fr", niveau: "6e" };

export async function jouerRecetteCinqBrave() {
  const etats = [
    { id: "sans-web", titre: "Avant : liens désactivés pour le tour", web: false, appels: 0, liens: 0, corpus: 0 },
    { id: "accord", titre: "Accord parental : deux blocs distincts", web: true, appels: 1, liens: 1, corpus: 1 },
    { id: "sans-accord", titre: "Sans accord parental", web: true, appels: 0, liens: 0, corpus: 0 },
    { id: "revocation", titre: "Accord retiré pendant la recherche", web: true, appels: 1, liens: 0, corpus: 0 },
    { id: "indisponible", titre: "Brave indisponible : corpus préservé", web: true, appels: 1, liens: 0, corpus: 1 },
  ];
  const fetchInitial = globalThis.fetch;
  let totalBrave = 0, autresSorties = 0;
  try {
    const bilan = [];
    let origine;
    for (const casWeb of etats) {
      let db, appels = 0;
      const messagesModele = [];
      const requetesIndex = [];
      globalThis.fetch = async (entree, options) => {
        const url = new URL(entree);
        // Aucun appel au vrai fetch, y compris si un composant tente une autre sortie.
        if (url.origin + url.pathname !== URL_BRAVE) {
          autresSorties++;
          throw new Error("Sortie réseau inattendue (bloquée)");
        }
        assert.ok(++totalBrave <= 3, "plafond de recette de 3 appels simulés");
        appels++;
        assert.equal(url.searchParams.get("q"), `site:${HOTE} fractions`);
        assert.equal(url.searchParams.get("safesearch"), "strict");
        assert.equal(options.redirect, "manual");
        assert.equal(options.headers["x-subscription-token"], "valeur-fictive");
        if (casWeb.id === "revocation") db.sqlite.exec("UPDATE familles_liens SET recherche_web=0");
        if (casWeb.id === "indisponible") return new Response(null, { status: 503 });
        return Response.json({ web: { results: [
          { url: LIEN_TEST, title: "titre fictif", description: EXTRAIT_TEST },
          { url: "https://example.org/hors-recette", description: EXTRAIT_TEST },
          { url: `${LIEN_TEST}?suivi=1`, description: EXTRAIT_TEST },
          { url: LIEN_TEST, description: EXTRAIT_TEST },
        ] } });
      };
      const indexWebRecette = { async fetch(r) {
        const d = await r.json();
        requetesIndex.push(d);
        // Périmètre du pilote V1, fixe. Le domaine de provenance V2 n'est jamais envoyé à Brave.
        if (!d.domaines.includes(HOTE)) return Response.json([]);
        return index.fetch(new Request(r.url, { method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ ...d, domaines: [HOTE] }) }), { WEB_RESEARCH_BRAVE_TOKEN: "valeur-fictive" });
      } };
      let stockage = [];
      const tours = await jouerSuiteFinaleLia({ web: casWeb.web,
        configurer: (base) => {
          db = base;
          db.sqlite.prepare("DELETE FROM web_research_listes").run();
          const source = db.sqlite.prepare("INSERT INTO web_research_listes VALUES ('global',?, 'validee')");
          source.run(HOTE);
          source.run(HOTE_CORPUS);
          const param = db.sqlite.prepare("INSERT INTO reglages (cle, valeur) VALUES (?, ?)");
          param.run("param:WEB_RESEARCH_APPELS_JOUR", "1");
          if (casWeb.id === "sans-accord") db.sqlite.exec("UPDATE familles_liens SET recherche_web=0");
        },
        executer: async ({ requete, env, cas }) => {
          const ai = { async run(modele, p) { messagesModele.push(p.messages); return env.AI.run(modele, p); } };
          if (cas.mode !== "web") {
            // Les autres professeurs ne sont pas habilités au Web dans cette base de recette.
            const r = await worker.fetch(requete, { ...env, AI: ai, WEB_RESEARCH_INDEX: indexWebRecette }, { waitUntil: () => {} });
            stockage = db.toutLeTexte();
            return r;
          }
          const r = await jouerRecetteExtraits({ requete, db, aiSimulee: ai, scenario: SUJET,
            corpus: CORPUS_INTERNE, synthetiser: restituerPassage, sourceAdmise: verifierSourceEditoriale(),
            horloge: () => Date.parse("2026-12-04T12:00:00.000Z"), indexWebRecette });
          return Response.json(r.donnees, { status: r.statut });
        },
      });
      const base = tours.map(({ donnees, cas, statut }) => {
        const { sourcesWeb: _v1, complementV2: _v2, ...reste } = donnees;
        assert.equal(statut, 200);
        assert.equal(reste.notion, cas.notion);
        assert.deepEqual(reste.destinataires?.consultes, cas.id && cas.mode !== "web" ? [cas.id] : []);
        if (cas.mode === "web") assert.equal(reste.type, "recherche-web");
        // Les durées réelles varient ; les étapes et leurs statuts restent comparés.
        const diagnostic = reste.llm?.diagnostic;
        if (diagnostic) reste.llm = { ...reste.llm, diagnostic: {
          etapes: diagnostic.etapes.map(({ etape, statut }) => ({ etape, statut }))
        } };
        return reste;
      });
      if (!origine) origine = base;
      assert.deepEqual(base, origine, `réponse et avis inchangés : ${casWeb.id}`);
      assert.equal(appels, casWeb.appels);
      assert.equal(requetesIndex.length, casWeb.appels);
      assert.ok(requetesIndex.every((d) => d.sujet === "fractions" && d.langue === "fr" && d.limite === 4));
      const tourWeb = tours.find(({ cas }) => cas.mode === "web");
      assert.deepEqual(tourWeb.schemas, [], "le skill n’appelle aucun modèle");
      const premierWeb = tourWeb.donnees;
      assert.deepEqual(tours.at(-1).schemas, ["reponse_lia"]);
      const promptResume = messagesModele.at(-1);
      const historiqueResume = JSON.parse(promptResume[1].content).historique;
      assert.equal(historiqueResume.length, 6);
      assert.match(historiqueResume.at(-1).question, /racine carrée/);
      assert.deepEqual(tours.at(-1).donnees.sources.map((s) => s.id),
        ["fractions", "masse-volumique-et-melanges", "objets-techniques-6e", "argumentation", "pythagore"]);
      const first = premierWeb;
      assert.equal(first.sourcesWeb?.length ?? 0, casWeb.liens);
      assert.equal(first.complementV2?.citations?.length ?? 0, casWeb.corpus);
      if (casWeb.liens) {
        assert.deepEqual(Object.keys(first.sourcesWeb[0]).sort(), ["consulteLe", "domaine", "url"]);
        assert.equal(first.sourcesWeb[0].domaine, HOTE);
        assert.equal(first.sourcesWeb[0].url, LIEN_TEST);
      }
      assert.equal(tours.some(({ cas, donnees }) => cas.mode !== "web" && (donnees.sourcesWeb || donnees.complementV2)), false);
      for (const donnees of [messagesModele, stockage, tours]) {
        assert.ok(!JSON.stringify(donnees).includes(EXTRAIT_TEST), "l’extrait Brave ne sort pas de l’index");
      }
      for (const donnees of [messagesModele, stockage]) {
        assert.ok(!JSON.stringify(donnees).includes(LIEN_TEST), "pas de lien Brave dans le modèle ni D1");
      }
      bilan.push({ id: casWeb.id, titre: casWeb.titre, appels, tours, liens: casWeb.liens, corpus: casWeb.corpus });
    }
    assert.equal(totalBrave, 3);
    assert.equal(autresSorties, 0);
    return bilan;
  } finally { globalThis.fetch = fetchInitial; }
}
