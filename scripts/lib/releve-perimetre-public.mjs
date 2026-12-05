import { createHash } from "node:crypto";
import { readFile, readdir, realpath } from "node:fs/promises";
import { relative, resolve, sep } from "node:path";
import { adresseLabo, MODES_CERCLE } from "../../web/labos.js";
import { lireMetaHtml } from "./catalogue.mjs";
import { routeDepuisFichier } from "./seo.mjs";

export const FICHIER_RELEVE_PUBLIC = "worker/src/generated/releve-perimetre-public.json";
const ANNEXE = "experiences/perimetre-migration-v1.json";
const REGISTRE_LABOS = "referentiel/ressources/labs.json";
const REDIRECTIONS = "dist/_redirects";
const PEDAGOGIE_CERCLE = ["src/pedagogy/challenges.js", "src/pedagogy/lessons.js"];
const ETATS = ["inchange", "evolue", "ajoute", "retire"];
const parTexte = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const decoder = new TextDecoder("utf-8", { fatal: true });
const cle = ({ kind, id }) => `${kind}:${id}`;

function empreinte(texte) {
  return createHash("sha256").update(texte.replace(/\r\n/g, "\n"), "utf8").digest("hex");
}

function indexerEntrees(entrees) {
  const index = new Map();
  for (const entree of entrees) {
    const identite = cle(entree);
    if (index.has(identite)) throw new Error(`Entrée de périmètre dupliquée : ${identite}`);
    const chemins = entree.sources.map(({ path }) => path);
    if (new Set(chemins).size !== chemins.length) throw new Error(`Sources dupliquées : ${identite}`);
    index.set(identite, entree);
  }
  return index;
}

function referenceHistorique(entree) {
  if (!entree) return null;
  return {
    version: entree.version, discipline: entree.discipline,
    sources: [...entree.sources].sort((a, b) => parTexte(a.path, b.path))
  };
}

/** Compare les identités fiche/lab et les empreintes des deux inventaires. */
export function rapprocherPerimetres(annexe, actuel) {
  const avant = indexerEntrees(annexe.entries), apres = indexerEntrees(actuel);
  const lignes = [...new Set([...avant.keys(), ...apres.keys()])].sort(parTexte).map(identite => {
    const historique = avant.get(identite), construit = apres.get(identite);
    const { id, kind } = construit ?? historique;
    const sourcesAvant = new Map(historique?.sources.map(({ path, sha256LF }) => [path, sha256LF]));
    const sourcesApres = new Map(construit?.sources.map(({ path, sha256LF }) => [path, sha256LF]));
    const chemins = [...new Set([...sourcesAvant.keys(), ...sourcesApres.keys()])].sort(parTexte);
    const sourcesModifiees = chemins.filter(chemin => sourcesAvant.get(chemin) !== sourcesApres.get(chemin));
    let etat = "inchange";
    if (!historique) etat = "ajoute";
    else if (!construit) etat = "retire";
    else if (historique.version !== construit.version || sourcesModifiees.length) etat = "evolue";
    return { kind, id, etat, historique: referenceHistorique(historique), construit: construit ?? null, sourcesModifiees };
  });
  const etats = Object.fromEntries(ETATS.map(etat => [etat, lignes.filter(ligne => ligne.etat === etat).length]));
  return { compteurs: { historique: avant.size, construit: apres.size, ...etats }, entrees: lignes };
}

async function listerHtml(dossier, prefixe) {
  let entrees;
  try { entrees = await readdir(resolve(dossier, prefixe), { withFileTypes: true }); }
  catch (erreur) { if (erreur.code === "ENOENT") return []; throw erreur; }
  const resultats = [];
  for (const entree of entrees) {
    const chemin = `${prefixe}/${entree.name}`;
    if (entree.isDirectory()) resultats.push(...await listerHtml(dossier, chemin));
    else if (entree.name.toLowerCase().endsWith(".html")) resultats.push(chemin);
  }
  return resultats.sort(parTexte);
}

function releverRedirections(texte) {
  return texte.split(/\r?\n/).flatMap(ligne => {
    const [route, destination, code, ...options] = ligne.trim().split(/\s+/);
    if (!route.startsWith("/labs/") && !route.startsWith("/cercle/")) return [];
    const nature = code === "200" ? "reecriture" :
      route.replace(/\/$/, "") === "/labs/experiences" ? "ancien-lanceur" : "ancienne-route";
    return [{ route, destination, statutHttp: Number(code ?? 302), nature, ...(options.length ? { options } : {}) }];
  }).sort((a, b) => parTexte(a.route, b.route));
}

/** Le build fournit les maquettes, les pages embarquées et le registre de labos qu'il vient d'utiliser. */
export async function releverPerimetrePublic({ racine, catalogue, sources, labos }) {
  const depot = await realpath(racine);
  async function lire(chemin, facultatif = false) {
    const absolu = resolve(depot, chemin);
    try {
      if (await realpath(absolu) !== absolu) throw new Error(`Source ou artefact avec alias : ${chemin}`);
      return decoder.decode(await readFile(absolu));
    } catch (erreur) {
      if (facultatif && erreur.code === "ENOENT") return null;
      throw erreur;
    }
  }
  async function releverFichiers(chemins, facultatif = false) {
    const lignes = [];
    for (const path of [...new Set(chemins)].sort(parTexte)) {
      const texte = await lire(path, facultatif);
      if (texte !== null) lignes.push({ path, sha256LF: empreinte(texte) });
    }
    return lignes;
  }

  const annexe = JSON.parse(await lire(ANNEXE)), actuel = [], pagesPubliques = new Map();
  for (const { fichier } of sources) {
    const chemin = relative(racine, fichier).split(sep).join("/");
    const page = /^catalogue\/([a-z0-9]+(?:-[a-z0-9]+)*)\/page(?:\.[A-Za-z0-9-]+)?\.html$/.exec(chemin);
    if (!page) {
      if (chemin.startsWith("catalogue/")) throw new Error(`Page publique non répertoriable : ${chemin}`);
      continue; // Le rapport ne révèle ni l'identité ni les chemins du catalogue privé.
    }
    const [, id] = page;
    if (!pagesPubliques.has(id)) pagesPubliques.set(id, []);
    pagesPubliques.get(id).push(chemin);
  }
  const maquettes = new Map(catalogue.index.maquettes.map(maquette => [maquette.id, maquette]));
  for (const [id, pages] of pagesPubliques) {
    const maquette = maquettes.get(id);
    if (!maquette || !catalogue.pages[id]?.fr || pages.length !== maquette.langues.length) throw new Error(`Fiche publique sans artefact complet : ${id}`);
    const dossier = `catalogue/${id}`;
    const contenu = await lire(`${dossier}/contenu.json`, true);
    const chemins = [`${dossier}/fiche.md`, ...pages.filter(path => contenu === null || path !== `${dossier}/page.html`)];
    if (contenu !== null) chemins.push(`${dossier}/contenu.json`);
    // L'annexe réunissait les modules d'enseignement du cercle avec la fiche. Ils restent comparés ici.
    if (id === "trigo-cercle") chemins.push(...PEDAGOGIE_CERCLE);
    const routes = [...maquette.langues].sort(parTexte).map(langue => {
      const html = catalogue.pages[id][langue];
      if (typeof html !== "string") throw new Error(`Page Worker absente : ${id}/${langue}`);
      return { route: `/maquettes/${id}?lang=${langue}`, langue, sha256LF: empreinte(html) };
    });
    actuel.push({ id, kind: "fiche", version: maquette.version, discipline: maquette.sujet.split("/")[0], sources: await releverFichiers(chemins), routes });
  }

  const cheminsLabos = new Set();
  for (const labo of labos) {
    const autonome = labo.id === "cercle", fichierDist = `${labo.chemin}index.html`;
    const route = routeDepuisFichier(fichierDist);
    const html = await lire(`dist/${fichierDist}`);
    cheminsLabos.add(fichierDist);
    const meta = autonome ? { version: html.match(/^const VERSION = '([^']+)';$/m)?.[1] } : lireMetaHtml(html);
    if (typeof meta.version !== "string" || !meta.version) throw new Error(`Version de labo absente : ${labo.id}`);
    const sourcesLabo = await releverFichiers([labo.source, ...(autonome ? ["src/ui/main.js", ...PEDAGOGIE_CERCLE] : [])]);
    if (!autonome) sourcesLabo.push(...await releverFichiers([labo.source.replace(/\.html$/, ".md")], true));
    sourcesLabo.sort((a, b) => parTexte(a.path, b.path));
    const entree = {
      id: labo.id, kind: "lab", version: meta.version, categorie: labo.categorie, notionsAssociees: [...labo.notions].sort(parTexte),
      sources: sourcesLabo, routes: [{ route, fichier: `dist/${fichierDist}`, sha256LF: empreinte(html) }],
      adresseIntegree: `/${adresseLabo(labo.id)}`, adresseDirecte: `/${labo.url}`
    };
    if (meta.id) entree.identiteHtml = meta.id;
    if (autonome) {
      entree.rattachementHistorique = { kind: "fiche", id: "trigo-cercle" };
      entree.adressesSecondaires = MODES_CERCLE.flatMap(mode => [`${route}?mode=${mode}`, `/${adresseLabo(labo.id, { mode })}`]);
    }
    actuel.push(entree);
  }

  const pagesSecondaires = (await Promise.all(["labs", "cercle"].map(dossier => listerHtml(resolve(depot, "dist"), dossier)))).flat()
    .filter(fichier => !cheminsLabos.has(fichier)).sort(parTexte);
  const redirections = await lire(REDIRECTIONS);
  const comparaison = rapprocherPerimetres(annexe, actuel);
  return {
    formatVersion: 1,
    annexe: { fichier: ANNEXE, revision: annexe.sourceRevision, specification: annexe.specificationVersion },
    entreesDeReleve: await releverFichiers([ANNEXE, REGISTRE_LABOS, REDIRECTIONS]),
    ...comparaison,
    surfaces: {
      lanceur: { nature: "navigation", route: "/#labs", fichier: "dist/index.html", sha256LF: empreinte(await lire("dist/index.html")) },
      redirections: releverRedirections(redirections),
      pagesSecondaires: await Promise.all(pagesSecondaires.map(async fichier => ({ route: routeDepuisFichier(fichier), fichier: `dist/${fichier}`, sha256LF: empreinte(await lire(`dist/${fichier}`)) })))
    }
  };
}
