import { createHash } from "node:crypto";
import { lstat, readFile, realpath } from "node:fs/promises";
import { resolve } from "node:path";
import { appliquerCsp, lireMetaHtml, preparerHtmlMaquette } from "./catalogue.mjs";
import { creerLecteurPreuvesPublication } from "./experiences-publication-preuves.mjs";
import { publierHtmlLabo } from "./labs-publication.mjs";
import { appliquerMetadonnees } from "./seo.mjs";

export const FICHIER_CATALOGUE_WORKER = "worker/src/generated/catalogue.js";
const enteteCatalogue = "// Fichier généré par scripts/build.mjs — ne pas modifier.\nexport const CATALOGUE = ";
const finCatalogue = ";\n";
const decoder = new TextDecoder("utf-8", { fatal: true });
const sha256LF = texte => createHash("sha256").update(texte.replace(/\r\n/g, "\n")).digest("hex");
const cle = ({ kind, id }) => kind + ":" + id;

export function serialiserCatalogueWorker(catalogue) {
  return enteteCatalogue + JSON.stringify(catalogue) + finCatalogue;
}

function exiger(condition, message) {
  if (!condition) throw new Error("Artefacts S6 : " + message);
}

/** Rejoue l'enveloppe publique sur les sources du build et relit les sorties écrites. */
export async function verifierArtefactsServisS6({ racine, selection, fermetures, sources, releve }) {
  if (!selection.length) return [];
  const depot = await realpath(racine);
  async function lire(path) {
    const fichier = resolve(depot, path);
    exiger((await lstat(fichier)).isFile() && await realpath(fichier) === fichier, "fichier régulier requis : " + path);
    return decoder.decode(await readFile(fichier));
  }
  const catalogue = await lire(FICHIER_CATALOGUE_WORKER);
  exiger(catalogue.startsWith(enteteCatalogue) && catalogue.endsWith(finCatalogue), "module Worker généré illisible.");
  const { index, pages } = JSON.parse(catalogue.slice(enteteCatalogue.length, -finCatalogue.length));
  const maquettes = new Map(index.maquettes.map(m => [m.id, m]));
  const sourcesConstruites = new Map(sources.map(({ fichier, html }) => [resolve(fichier), html]));
  const constructions = new Map(releve.entrees.filter(e => e.construit).map(e => [cle(e), e.construit]));
  const preuves = [];

  function noter({ rattachement, route, fichier, source, html, attendu, shaReleve }) {
    exiger(html === attendu, "sortie différente de la transformation attendue : " + route);
    const empreinte = sha256LF(html);
    exiger(empreinte === shaReleve, "empreinte différente du relevé : " + route);
    preuves.push({ rattachement, route, fichier, source, sha256LF: empreinte });
  }
  async function verifierLabo({ rattachement, id, chemin, fichierSource, cercle = false }) {
    const route = "/" + chemin, fichier = `dist/${chemin}index.html`;
    const labo = constructions.get("lab:" + id);
    exiger(labo?.routes.length === 1 && labo.routes[0].route === route && labo.routes[0].fichier === fichier,
      "route statique absente ou différente : " + route);
    if (cercle) exiger(cle(labo.rattachementHistorique ?? {}) === cle(rattachement), "rattachement du cercle différent.");
    const [texte, html] = await Promise.all([lire(fichierSource), lire(fichier)]);
    const source = { path: fichierSource, sha256LF: sha256LF(texte) };
    exiger(labo.sources.some(s => s.path === source.path && s.sha256LF === source.sha256LF), "source différente du relevé : " + fichierSource);
    if (cercle) {
      const fermeture = fermetures.get("circle-runtime@1");
      exiger(fermeture?.lifecycle === "current", "fermeture du cercle autonome absente.");
      const lecteur = creerLecteurPreuvesPublication(depot);
      const archive = await lecteur.lireFichierAssemblageCercle(fichierSource, fermeture.sourceRevision);
      exiger(sha256LF(archive) === source.sha256LF, "source du cercle différente du livrable Git.");
    }
    const attendu = appliquerMetadonnees(publierHtmlLabo(appliquerCsp(texte, { styles: cercle }), { cercle }), route);
    noter({ rattachement, route, fichier, source, html, attendu, shaReleve: labo.routes[0].sha256LF });
  }

  for (const { kind, id } of selection) {
    const rattachement = { kind, id };
    if (kind === "lab") {
      exiger(id === "systeme-solaire", "labo sélectionné sans preuve de rendu : " + id);
      await verifierLabo({ rattachement, id, chemin: "labs/systeme-solaire/", fichierSource: "Sample/lab/systeme-solaire.html" });
      continue;
    }
    const construit = constructions.get(cle(rattachement)), fiche = maquettes.get(id);
    exiger(fiche && construit && fiche.version === construit.version &&
      fiche.langues.length === construit.routes.length, "fiche du pilote absente ou incomplète : " + id);
    for (const r of construit.routes) {
      const { langue, route } = r;
      exiger(fiche.langues.includes(langue) && route === `/maquettes/${id}?lang=${langue}`, "route de maquette différente : " + route);
      const path = `catalogue/${id}/page${langue === "fr" ? "" : "." + langue}.html`;
      const texte = await lire(path);
      exiger(texte === sourcesConstruites.get(resolve(depot, path)), "source de maquette différente du rendu du build : " + path);
      const meta = lireMetaHtml(texte);
      exiger(meta.id === id && meta.langue === langue && meta.version === fiche.version, "métadonnées de maquette différentes : " + route);
      noter({ rattachement, route, fichier: FICHIER_CATALOGUE_WORKER, source: { path, sha256LF: sha256LF(texte) },
        html: pages[id]?.[langue], attendu: preparerHtmlMaquette(texte, fiche), shaReleve: r.sha256LF });
    }
    if (id === "trigo-cercle") await verifierLabo({ rattachement, id: "cercle", chemin: "cercle/", fichierSource: "index.html", cercle: true });
  }
  return preuves;
}
