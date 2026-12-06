import { lireLabosPublies, publierHtmlLabo, verifierTextesLabos } from "./lib/labs-publication.mjs";
import { LABOS_RETIRES } from "../web/labos.js";
import { lierReferencesRemediation } from "./lib/remediation-tdah.mjs";
import { fileURLToPath } from "node:url";
// Construit : 1) l'index du catalogue + pages pour le Worker, 2) le site statique dist/ publié sur Cloudflare Pages :
//    le tableau de bord élève (avec le chat) à la racine et l'application autonome du cercle trigonométrique sous /cercle/.
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { appliquerCsp, chargerCatalogue, indicateurReferentiel, indicateurRelecture, lireMetaHtml } from "./lib/catalogue.mjs";
import { collectionTrophees } from "./lib/trophees.mjs";
import { ajouterBoiteIdees, preparerPageServie } from "./lib/idees.mjs";
import { articlesPublies, chargerArticles, construireBlog, jourDePublication } from "./lib/blog.mjs";
import { echapperXml, genererSeoStatique } from "./lib/seo.mjs";

import { synchroniserProjectionV0 } from "./lib/referentiel-projection.mjs";
import { compacter, construireGraphe, disposer } from "../web/graphe-referentiel.js";
import { couvertureMetiers, enrichirMetiers, verifierMetiers } from "../web/metiers.js";
import { intitule as intituleEquipe, publier as publierEquipe, sectionEquipeHtml, verifierFiches as verifierEquipe } from "../web/equipe-professorale.js";
import { lireFiches as lireFichesEquipe, lireFichesAgents } from "./check-equipe.mjs";
import { construireRegistre, verifierAgents } from "../web/agents.js";
import { compacterGrapheType, statistiques, verifierGraphe } from "../web/graphe-type.js";
import { grapheDuDepot } from "./lib/graphe-type.mjs";
import { destinationsParNotion, reperesAvecSources, sourcesMetiers } from "./lib/guide-donnees.mjs";
import { banquePositionnement } from "./lib/positionnement-banque.mjs";
import { exercicesEnigme, phrasesChasse } from "../worker/src/enigmes.js";
import { contenuDePage } from "../worker/src/contexte-llm.js";
import { libellesMicroskills } from "./lib/libelles-microskills.mjs";
import { reperesNationaux } from "./lib/sources-ouvertes.mjs";
import { versionnerModules } from "./lib/versions-modules.mjs";
import { FICHIER_RELEVE_PUBLIC, releverPerimetrePublic } from "./lib/releve-perimetre-public.mjs";
import { FICHIER_CATALOGUE_WORKER, serialiserCatalogueWorker, verifierArtefactsServisS6 } from "./lib/experiences-artefacts-servis.mjs";
import { preparerPublicationExperiences } from "./check-experiences.mjs";

const racine = fileURLToPath(new URL("..", import.meta.url));
const options = process.argv.slice(2);
const optionRecette = options.find(arg => arg === "--recette-s7-s10" || arg.startsWith("--recette-s7-s10="));
const origineRecette = optionRecette ? URL.parse(optionRecette.slice("--recette-s7-s10=".length)) : null;
if (optionRecette && (!origineRecette || origineRecette.protocol !== "https:" || origineRecette.href !== `${origineRecette.origin}/` ||
    ["kermiclab.online", "www.kermiclab.online", "kermiclab.pages.dev", "kermiclab-api.kermic.workers.dev"].includes(origineRecette.hostname))) {
  throw new Error("Une origine HTTPS de recette distincte est requise pour --recette-s7-s10.");
}
const recetteS7S10 = origineRecette !== null;
const relectureMathematiques = options.includes("--relecture-lot-mathematiques");
if (relectureMathematiques && !recetteS7S10) {
  throw new Error("--relecture-lot-mathematiques exige une origine de recette privée --recette-s7-s10.");
}
const { version } = JSON.parse(await readFile(`${racine}package.json`, "utf8"));
const labos = await lireLabosPublies(racine);
for (const fiche of await synchroniserProjectionV0(racine, { ecrire: true })) console.log("Projection S4 mise à jour : " + fiche);
const { sources, ...catalogue } = await chargerCatalogue([`${racine}catalogue`, `${racine}catalogue-prive`]);

// Les pages sources restent lisibles hors ligne : on y réécrit les hashes CSP à jour.
for (const s of sources) if (!s.aJour) { await writeFile(s.fichier, s.html); console.log(`CSP mise à jour : ${s.fichier}`); }
const fichierIndex = `${racine}index.html`;
const sourceIndex = await readFile(fichierIndex, "utf8");
const index = appliquerCsp(sourceIndex, { styles: true });
if (sourceIndex !== index) { await writeFile(fichierIndex, index); console.log(`CSP mise à jour : ${fichierIndex}`); }
const { publication: publicationExperiences, selection, fermetures } = await preparerPublicationExperiences(racine);

await mkdir(`${racine}worker/src/generated`, { recursive: true });
await writeFile(`${racine}${FICHIER_CATALOGUE_WORKER}`, serialiserCatalogueWorker(catalogue));
await writeFile(`${racine}worker/src/generated/catalogue-index.json`, `${JSON.stringify(catalogue.index, null, 2)}\n`);

await rm(`${racine}dist`, { recursive: true, force: true });
await cp(`${racine}web`, `${racine}dist`, { recursive: true });
// Module partagé des jeux (révisions de Leitner, ADR 0015) servi aussi au tableau de bord comme module ES (issue #187) :
// une seule source, gabarit/jeux/progression.js, pas de second moteur.
await writeFile(`${racine}dist/progression-jeux.js`,
  `${await readFile(`${racine}gabarit/jeux/progression.js`, "utf8")}\nexport { ProgressionJeux };\n`);
for (const fichier of (await readdir(`${racine}dist`)).filter((f) => f.endsWith(".html"))) {
  const chemin = `${racine}dist/${fichier}`;
  let html = (await readFile(chemin, "utf8")).replace(
    '<span class="pied-version" id="version-site"></span>',
    `<span class="pied-version" id="version-site">v${version}</span>`
  );
  if (recetteS7S10) {
    html = html.replace(/<script\b[^>]*\bsrc="https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js"[^>]*>\s*<\/script>/g, "");
  }
  await writeFile(chemin, ajouterBoiteIdees(html, { page: fichier, version, externe: true }));
}
await ecrireContenus(`${racine}dist/contenus`, [`${racine}catalogue`, `${racine}catalogue-prive`], catalogue.index);
await writeFile(`${racine}dist/trophees.json`, `${JSON.stringify(collectionTrophees(catalogue))}\n`);
// Données de Lia (V3, ADR 0046) : destinations métiers et repères nationaux par notion, embarqués dans le Worker.
const guideDonnees = { destinations: {}, sourcesMetiers: [], reperes: {}, enigmes: {}, chasses: {} };
// V5 : nombre d'énigmes (QCM publiés) et de phrases de chasse aux sources par notion (page française).
for (const m of catalogue.index.maquettes) {
  const contenu = contenuDePage(catalogue.pages[m.id]?.fr);
  if (!contenu) continue;
  const enigmes = exercicesEnigme(contenu).length;
  const chasses = phrasesChasse(contenu).phrases.length;
  if (enigmes) guideDonnees.enigmes[m.id] = enigmes;
  if (chasses) guideDonnees.chasses[m.id] = chasses;
}
// Graphe du référentiel (ADR 0040), disposition 3D calculée ici une fois pour toutes (déterministe) : lu par le
// back-office et par l'Espace Métiers. Données de l'Espace Métiers (ADR 0041) : validées contre le référentiel.
{
  const projection = JSON.parse(await readFile(`${racine}referentiel/projection-v0.json`, "utf8"));
  const metiers = JSON.parse(await readFile(`${racine}referentiel/metiers-v0.json`, "utf8"));
  const erreurs = verifierMetiers(metiers, new Set(Object.values(projection.notions)));
  if (erreurs.length) throw new Error(`referentiel/metiers-v0.json :\n- ${erreurs.join("\n- ")}`);
  // Couche métiers (chantier Métiers, lot 4) : chaque métier relié aux notions de ses disciplines.
  const graphe = construireGraphe(projection, { metiers });
  await writeFile(`${racine}dist/referentiel-graphe.json`, `${JSON.stringify(compacter(graphe, disposer(graphe)))}\n`);
  console.log(`Graphe du référentiel : ${graphe.noeuds.length} nœuds (dont ${graphe.noeuds.filter((n) => n.type === "metier").length} métiers), ${graphe.liens.length} relations${graphe.ignores ? `, ${graphe.ignores} référence(s) inconnue(s) ignorée(s)` : ""}.`);
  const titres = new Map(catalogue.index.maquettes.map((m) => [m.id, m.titre]));
  const publie = enrichirMetiers(metiers, projection, titres, await libellesMicroskills(`${racine}referentiel/objets`));
  await writeFile(`${racine}dist/metiers.json`, `${JSON.stringify(publie)}\n`);
  guideDonnees.destinations = destinationsParNotion(metiers, projection);
  // Tests de positionnement (ADR 0048) : banque publiée, lue à la demande par le site.
  const contenus = new Map(catalogue.index.maquettes.map((m) => [m.id, contenuDePage(catalogue.pages[m.id]?.fr)]));
  const banque = banquePositionnement({ maquettes: catalogue.index.maquettes, contenus, metiers, projection });
  await writeFile(`${racine}dist/positionnement.json`, `${JSON.stringify(banque)}\n`);
  const nbExercices = Object.values(banque.notions).reduce((s, n) => s + n.exercices.length, 0);
  // Noms des métiers et disciplines ciblables : le Worker les repère dans « Me positionner pour devenir … ».
  guideDonnees.ciblage = {
    metiers: Object.fromEntries(Object.entries(banque.metiers).map(([id, m]) => [id, m.nom])),
    disciplines: Object.fromEntries(Object.entries(banque.disciplines).map(([id, d]) => [id, d.nom]))
  };
  console.log(`Positionnement : ${Object.keys(banque.notions).length} notions, ${nbExercices} exercices corrigés, ${Object.keys(banque.disciplines).length} disciplines, ${Object.keys(banque.metiers).length} métiers ciblables.`);
  guideDonnees.sourcesMetiers = sourcesMetiers(metiers);
  // Agent Métiers (sprint « Lia et l'équipe », lot 4) : fiche compacte de chaque métier, texte du serveur cité ONISEP /
  // France Travail ; ses notions du catalogue viennent de ses disciplines (mêmes liens que le positionnement).
  const fichesMetiers = Object.fromEntries(publie.metiers.map((m) => {
    const disciplines = (banque.metiers[m.id]?.disciplines ?? []).filter((d) => banque.disciplines[d]);
    const p = m.perspectives;
    return [m.id, {
      nom: m.nom, contexte: m.contexte ?? "", gestes: (m.gestes ?? []).slice(0, 4),
      disciplines: disciplines.map((d) => banque.disciplines[d].nom),
      notions: [...new Set(disciplines.flatMap((d) => banque.disciplines[d].notions))].filter((id) => titres.has(id)).slice(0, 8),
      ...(m.niveauAcces ? { niveauAcces: m.niveauAcces } : {}),
      ...(m.transitions?.length ? { transitions: m.transitions } : {}),
      ...(p ? { perspectives: { annee: p.annee, palier: p.palier, projets: p.projets, partDifficile: p.partDifficile } } : {})
    }];
  }));
  await writeFile(`${racine}worker/src/generated/metiers-agents.js`,
    `// Généré par npm run build depuis referentiel/metiers-v0.json : ne pas modifier.\nexport const METIERS_AGENTS = ${JSON.stringify(fichesMetiers)};\n`);
  console.log(`Espace Métiers : ${metiers.metiers.length} métiers, ${metiers.disciplines.length} disciplines, ${Object.keys(publie.notions).length} notions reliées.`);
  // Couverture (chantier Métiers, docs/chantiers/metiers.md) : information, jamais bloquante.
  const c = couvertureMetiers(metiers, Object.values(projection.notions));
  const statuts = (s) => Object.entries(s).map(([k, n]) => `${k} ${n}`).join(", ");
  console.log(`Couverture métiers : ${c.notions.reliees}/${c.notions.total} notions reliées ; ONISEP ${c.avecOnisep}/${c.metiers}, ROME ${c.avecRome}/${c.metiers}, niveau d'accès ${c.avecNiveau}/${c.metiers}, contextes de travail ROME 4.0 ${c.avecContextes}/${c.metiers}, métiers proches ${c.avecProches}/${c.metiers}, perspectives BMO ${c.avecPerspectives}/${c.metiers}, tension (API Marché du travail) ${c.avecTension}/${c.metiers} ; correspondances métiers (${statuts(c.correspondances.metiers)}), disciplines (${statuts(c.correspondances.disciplines)}).`);
}
// Équipe professorale (ADR 0047) : données de l'écran Éducation et section statique de la page /equipe, en français et
// en anglais, générées depuis les fiches (referentiel/equipe-professorale/). Le schéma est contrôlé par check:equipe.
{
  const fiches = (await lireFichesEquipe()).map((l) => l.fiche);
  const erreurs = verifierEquipe(fiches);
  if (erreurs.length) throw new Error(`referentiel/equipe-professorale :\n- ${erreurs.join("\n- ")}`);
  const equipe = publierEquipe(fiches);
  await writeFile(`${racine}dist/equipe-professorale.json`, `${JSON.stringify(equipe)}\n`);
  // Worker (phase 1) : fiches complètes (consignes du modèle comprises) et intitulés dans chaque langue.
  const textesParLangue = Object.fromEntries(await Promise.all(["fr", "en"].map(async (l) => [l, JSON.parse(await readFile(`${racine}web/i18n/${l}.json`, "utf8"))])));
  const pourWorker = fiches.map((f) => ({ ...f, intitules: Object.fromEntries(Object.entries(textesParLangue).map(([l, tx]) => [l, intituleEquipe(f, tx)])) }));
  await writeFile(`${racine}worker/src/generated/equipe-professorale.js`,
    `// Généré par npm run build depuis referentiel/equipe-professorale/ : ne pas modifier.\nexport const EQUIPE = ${JSON.stringify(pourWorker, null, 2)};\n`);
  const chemin = `${racine}dist/equipe.html`;
  let html = await readFile(chemin, "utf8");
  for (const [langue, niveauTitre] of [["fr", 2], ["en", 3]]) {
    const marque = `<!-- equipe-professorale:${langue} -->`;
    if (!html.includes(marque)) throw new Error(`web/equipe.html : marque ${marque} introuvable`);
    const textes = JSON.parse(await readFile(`${racine}web/i18n/${langue}.json`, "utf8"));
    html = html.replace(marque, sectionEquipeHtml(equipe, textes, { niveauTitre, langue, id: `equipe-professorale${langue === "fr" ? "" : `-${langue}`}` }));
  }
  await writeFile(chemin, html);
  console.log(`Équipe professorale : ${equipe.professeurs.length} professeurs numériques.`);
  // Agents et groupes (sprint « Lia et l'équipe », ADR 0049) : registre unifié des @mentions, publié pour le site et
  // embarqué dans le Worker (validation des destinataires, consultations de Lia). Les missions restent côté serveur.
  const fichesAgents = (await lireFichesAgents()).map((l) => l.fiche);
  const erreursAgents = verifierAgents(fichesAgents);
  if (erreursAgents.length) throw new Error(`referentiel/agents :\n- ${erreursAgents.join("\n- ")}`);
  const registre = construireRegistre(fichesAgents, equipe.professeurs);
  await writeFile(`${racine}dist/agents.json`, `${JSON.stringify(registre)}\n`);
  // Versions d'agents (ADR 0050) : version de la fiche + empreinte de la fiche et du module qui porte son prompt.
  const sourcePrompt = async (chemin) => readFile(`${racine}${chemin}`, "utf8");
  const [srcLia, srcEquipe, srcModerateur] = await Promise.all(["worker/src/lia-llm.js", "worker/src/equipe-llm.js", "worker/src/moderateur.js"].map(sourcePrompt));
  const empreinteDe = (...parties) => createHash("sha256").update(parties.join("\n")).digest("hex").slice(0, 12);
  const versions = Object.fromEntries([
    ...fichesAgents.map((f) => [f.id, { version: f.version, empreinte: empreinteDe(JSON.stringify(f), f.id === "moderateur" ? srcModerateur : f.nature === "conversationnel" ? srcLia : "") }]),
    ...fiches.map((f) => [f.id, { version: f.version, empreinte: empreinteDe(JSON.stringify(f), srcEquipe) }])
  ]);
  await writeFile(`${racine}worker/src/generated/agents.js`,
    `// Généré par npm run build depuis referentiel/agents/ et referentiel/equipe-professorale/ : ne pas modifier.\nexport const VERSIONS_AGENTS = ${JSON.stringify(versions)};\nexport const REGISTRE_AGENTS = ${JSON.stringify(registre)};\nexport const MISSIONS_AGENTS = ${JSON.stringify(Object.fromEntries(fichesAgents.map((f) => [f.id, { nom: f.nom, role: f.role, mission: f.mission, donnees: f.donnees, version: f.version, nature: f.nature, statut: f.statut, capacites: f.capacites.map((c) => c.code) }])), null, 2)};\n`);
  console.log(`Agents : ${registre.agents.length} (dont ${fichesAgents.length} hors équipe), ${registre.groupes.length} groupes.`);
}
// Graphe typé (ADR 0050) : projection explicable des données réelles, lue par la Cartographie du back-office.
{
  const { graphe, ontologie, spheres } = await grapheDuDepot(new URL(`file://${racine}`));
  const erreurs = verifierGraphe(graphe, ontologie);
  if (erreurs.length) throw new Error(`graphe typé :\n- ${erreurs.slice(0, 20).join("\n- ")}`);
  await mkdir(`${racine}dist/admin`, { recursive: true });
  const branches = JSON.parse(await readFile(`${racine}referentiel/ontologie/branches-v4.json`, "utf8")).branches;
  // Labs (branche B) : publiés pour le site (« Tester dans le lab », missions guidées).
  const labsPublies = labos.map(({ source, chemin, ...labo }) => labo);
  await writeFile(`${racine}dist/labs.json`, `${JSON.stringify({ labs: labsPublies })}\n`);
  // Tuteur Labs (ADR 0050 §8) : le Worker reçoit l'identifiant du lab ouvert ; titre (français et anglais) et notions.
  const textesLabs = Object.fromEntries(await Promise.all(["fr", "en"].map(async (l) => [l, JSON.parse(await readFile(`${racine}web/i18n/${l}.json`, "utf8"))])));
  verifierTextesLabos(labos, textesLabs);
  await writeFile(`${racine}worker/src/generated/labs.js`, `// Généré par npm run build depuis referentiel/ressources/labs.json : ne pas modifier.\nexport const LABS = ${JSON.stringify(Object.fromEntries(labsPublies.map((l) => [l.id, { titre: { fr: textesLabs.fr[l.titre] ?? l.id, en: textesLabs.en[l.titre] ?? l.id }, notions: l.notions }])))};\n`);
  // Hub Lia & 12 univers (ADR 0050, lot G) : sphères publiées pour l'accueil (numéro, titre, couleur).
  const spheresPubliees = JSON.parse(await readFile(`${racine}referentiel/ontologie/spheres.json`, "utf8")).spheres.map(({ id, num, titre, couleur }) => ({ id, num, titre, couleur }));
  await writeFile(`${racine}dist/spheres.json`, `${JSON.stringify({ spheres: spheresPubliees })}\n`);
  await writeFile(`${racine}dist/admin/graphe-type.json`, `${JSON.stringify({ ...compacterGrapheType(graphe, { ontologie, spheres }), branches })}\n`);
  const s = statistiques(graphe);
  console.log(`Graphe typé : ${s.noeuds} nœuds, ${s.aretes} arêtes, ${Object.keys(s.parRelation).length} types de relation.`);
}
// Sources ouvertes (ADR 0044) : repères nationaux (tableau de bord Professeur) et calendrier scolaire.
{
  const lire = async (nom) => JSON.parse(await readFile(`${racine}referentiel/sources-ouvertes/${nom}`, "utf8"));
  const publie = reperesNationaux(await lire("correspondances-evaluations.json"), (await lire("evaluations-nationales.json")).evaluations);
  await writeFile(`${racine}dist/reperes-nationaux.json`, `${JSON.stringify(publie)}\n`);
  guideDonnees.reperes = reperesAvecSources(publie, (await lire("evaluations-nationales.json")).source);
  await writeFile(`${racine}worker/src/generated/guide-donnees.js`,
    `// Fichier généré par scripts/build.mjs — ne pas modifier.\nexport const GUIDE_DONNEES = ${JSON.stringify(guideDonnees)};\n`);
  console.log(`Lia : destinations métiers pour ${Object.keys(guideDonnees.destinations).length} notions, repères nationaux pour ${Object.keys(guideDonnees.reperes).length}, énigmes pour ${Object.keys(guideDonnees.enigmes).length}, chasses aux sources pour ${Object.keys(guideDonnees.chasses).length}.`);
  console.log(`Repères nationaux : ${Object.keys(publie.reperes).length} notions (statut ${publie.statut}).`);
  // Calendrier scolaire (ADR 0044) : préremplit les dates du cahier de vacances selon la zone choisie (jamais envoyée).
  const calendrier = await lire("calendrier-scolaire.json");
  await writeFile(`${racine}dist/calendrier-scolaire.json`, `${JSON.stringify({ licence: calendrier.source.licence, periodes: calendrier.periodes })}\n`);
  console.log(`Calendrier scolaire : ${calendrier.periodes.length} périodes de vacances.`);
}
await versionnerRessources(`${racine}dist`);
// Blog (issue #277) : écrit après la boîte à idées et le versionnement, qui ne parcourent que les pages de la racine
// de dist/. Une page par dossier (blog/<slug>/index.html) : Pages la sert à /blog/<slug>/ sans réécriture.
// Publication programmée (issue #312) : un article validé daté dans le futur attend sa date (heure de La Réunion).
const jourBlog = jourDePublication();
const blog = await construireBlog(`${racine}blog`, `${racine}dist/blog`, { jour: jourBlog });
// Inventaire des articles publiés, lu par le back-office (ADR 0026) : titre, auteur et date, déjà publics.
await writeFile(`${racine}dist/blog/index.json`, `${JSON.stringify({
  articles: articlesPublies(await chargerArticles(`${racine}blog`), { jour: jourBlog }).map(({ slug, titre, auteur, date }) => ({ slug, titre, auteur, date }))
})}\n`);
// Back-office : même empreinte de contenu que le site pour ses propres fichiers (cache du navigateur). Les modules
// importés par admin.js passent d'abord, pour que l'empreinte d'admin.js change aussi quand seul un module change.
{
  const empreinte = async (fichier) => createHash("sha256").update(await readFile(`${racine}dist/${fichier}`)).digest("hex").slice(0, 10);
  let adminJs = await readFile(`${racine}dist/admin/admin.js`, "utf8");
  for (const module of ["./financier.js", "../graphe-referentiel.js", "../graphe-vue.js", "../labos.js"]) {
    const avant = adminJs;
    adminJs = adminJs.replaceAll(`from "${module}"`, `from "${module}?v=${await empreinte(`admin/${module}`)}"`);
    if (adminJs === avant) throw new Error(`Back-office : import de ${module} introuvable dans admin.js`);
  }
  // Le graphe du référentiel (ADR 0040) suit la même règle : son URL porte l'empreinte de son contenu.
  const avantGraphe = adminJs;
  adminJs = adminJs.replace('fetch("../referentiel-graphe.json")', `fetch("../referentiel-graphe.json?v=${await empreinte("referentiel-graphe.json")}")`);
  if (adminJs === avantGraphe) throw new Error("Back-office : chargement de referentiel-graphe.json introuvable dans admin.js");
  await writeFile(`${racine}dist/admin/admin.js`, adminJs);
  const versions = { "admin.css": await empreinte("admin/admin.css"), "admin.js": await empreinte("admin/admin.js"), "../style.css": await empreinte("style.css") };
  const page = `${racine}dist/admin/index.html`;
  await writeFile(page, (await readFile(page, "utf8")).replace(/(href|src)="(admin\.css|admin\.js|\.\.\/style\.css)"/g, (tout, attribut, fichier) => `${attribut}="${fichier}?v=${versions[fichier]}"`));
}
// Le chat (Pages) appelle l'API du Worker kermiclab-api ; KERMICLAB_API_URL permet de pointer ailleurs (CI, local).
const API_PAR_DEFAUT = "https://kermiclab-api.kermic.workers.dev";
const apiUrl = recetteS7S10 ? "" : (process.env.KERMICLAB_API_URL ?? API_PAR_DEFAUT).replace(/\/$/, "");
const langues = (await readdir(`${racine}web/i18n`)).filter((f) => f.endsWith(".json")).map((f) => f.replace(".json", "")).sort();
// Google Analytics 4, soumis au consentement (ADR 0027, web/audience.js). L'identifiant de mesure est public.
// KERMICLAB_GA_ID permet d'en changer ; vide, la mesure est désactivée (ni bandeau, ni origine Google dans la CSP).
const GA_PAR_DEFAUT = "G-7ZGW294NN8";
const mesureGoogle = recetteS7S10 ? "" : (process.env.KERMICLAB_GA_ID ?? GA_PAR_DEFAUT).trim();
if (mesureGoogle && !/^G-[A-Z0-9]{6,12}$/.test(mesureGoogle)) throw new Error(`KERMICLAB_GA_ID invalide : « ${mesureGoogle} » (attendu : G-XXXXXXXXXX)`);
const config = { apiUrl, langues, connexionActive: false, testRolesTemporaire: !recetteS7S10, mesureGoogle };
if (recetteS7S10) config.origineRecette = origineRecette.origin;
await writeFile(`${racine}dist/config.json`, `${JSON.stringify(config, null, 2)}\n`);
const apiOrigine = apiUrl ? ` ${new URL(apiUrl).origin}` : "";
const insights = recetteS7S10 ? { script: "", connect: "" } : {
  script: " https://static.cloudflareinsights.com", connect: " https://cloudflareinsights.com"
};
const ga = mesureGoogle
  ? { script: " https://*.googletagmanager.com", img: " https://*.google-analytics.com https://*.googletagmanager.com", connect: " https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com" }
  : { script: "", img: "", connect: "" };
await writeFile(`${racine}dist/_headers`, `/*
  Content-Security-Policy: default-src 'self'; script-src 'self'${insights.script}${ga.script}; style-src 'self'; img-src 'self' data:${ga.img}; connect-src 'self'${apiOrigine}${insights.connect}${ga.connect}; frame-src 'self'${apiOrigine}; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/cercle/*
  ! Content-Security-Policy

/labs/*
  ! Content-Security-Policy
${recetteS7S10 ? `
/recette-s7/*
  ! Content-Security-Policy
  Content-Security-Policy: frame-ancestors 'self'
  Cache-Control: no-store
  X-Robots-Tag: noindex
` : ""}`);
// L'ancienne maquette /dashboard/ est devenue l'accueil : les liens existants y mènent.
// Ne pas réécrire /equipe vers equipe.html : Pages sert déjà chaque page.html à l'adresse sans
// extension et renvoie l'adresse avec extension vers elle. Une réécriture 200 boucle (308).
const redirectionsLabos = [
  "/labs/experiences /#labs 301",
  ...LABOS_RETIRES.map((id) => `/labs/experiences/${id} /#labs/titrage 301`)
];
await writeFile(`${racine}dist/_redirects`, ["/dashboard/* / 301", "/dashboard / 301",
  ...redirectionsLabos.flatMap((regle) => [regle, regle.replace(" ", "/ ")]), ""].join("\n"));
// L'application autonome porte sa propre CSP (meta, hashes des scripts et styles en ligne) : celle du chat,
// sans 'unsafe-inline', la bloquerait ; on la retire donc pour /cercle/*.

// Labs publiés hors catalogue (page autonome, CSP propre en meta, contrôlée par check:pages) : /labs/<id>/.
// Écrits avant la génération SEO pour recevoir l'adresse canonique et figurer dans le sitemap.
const sourceRemediation = `${racine}Sample/lab/remediation-tdah.html`;
const avantRemediation = await readFile(sourceRemediation, "utf8");
const apresRemediation = await lierReferencesRemediation(avantRemediation, racine, origineRecette?.origin ?? apiUrl);
if (!recetteS7S10 && avantRemediation !== apresRemediation) await writeFile(sourceRemediation, apresRemediation);
// Repères éditoriaux publics, embarqués au build pour rester lisibles hors ligne.
const reperesPetitsPas = await Promise.all(["problemes-a-etapes-cm", "algorithmes-programmation-cm"].map(async id => {
  const notion = catalogue.index.maquettes.find(notion => notion.id === id);
  const contenu = JSON.parse(await readFile(`${racine}catalogue/${id}/contenu.json`, "utf8"));
  const repere = contenu.niveaux[0]?.aRetenir;
  if (!notion || typeof repere !== "string" || !repere.trim()) throw new Error(`Repère À petits pas absent : ${id}`);
  return `<li data-notion="${id}"><strong>${echapperXml(notion.titre)}</strong> — ${echapperXml(repere)}</li>`;
}));
for (const lab of labos) {
  const dossier = `${racine}dist/${lab.chemin}`;
  await mkdir(dossier, { recursive: true });
  const fichier = `${racine}${lab.source}`;
  const source = lab.id === "cercle" ? index : lab.id === "remediation-tdah" ? apresRemediation : await readFile(fichier, "utf8");
  const autonome = appliquerCsp(source, { styles: lab.id === "cercle" });
  if (source !== autonome && !(recetteS7S10 && lab.id === "remediation-tdah")) await writeFile(fichier, autonome);
  const page = lab.id === "remediation-tdah"
    ? autonome.replace("<!-- petits-pas:reperes-catalogue -->", `<div class="card"><h3>Repères du catalogue KermicLab</h3><ul>${reperesPetitsPas.join("")}</ul></div>`)
    : autonome;
  await writeFile(`${dossier}index.html`, publierHtmlLabo(page, { cercle: lab.id === "cercle" }));
}

// Génère les métadonnées des pages publiées, le fichier robots.txt et le sitemap XML.
await genererSeoStatique(`${racine}dist`);

const relevePerimetre = await releverPerimetrePublic({ racine, catalogue, sources, labos });
const artefactsS6 = await verifierArtefactsServisS6({ racine, selection, fermetures, sources, releve: relevePerimetre });
if (artefactsS6.length) relevePerimetre.artefactsS6 = artefactsS6;
await writeFile(`${racine}${FICHIER_RELEVE_PUBLIC}`, `${JSON.stringify(relevePerimetre, null, 2)}\n`);
if (publicationExperiences !== null) {
  await mkdir(`${racine}dist/experiences`, { recursive: true });
  await writeFile(`${racine}dist/experiences/index.json`, publicationExperiences.index);
  await writeFile(`${racine}dist/experiences/correspondances-v1.json`, publicationExperiences.correspondances);
}

if (recetteS7S10) {
  const { construirePagesRecetteGabaritS7, construirePagesRelectureMathematiquesS7 } = await import("./lib/gabarit-recette-s7.mjs");
  const { preparerRecetteSolaireS7 } = await import("./lib/solaire-recette-s7.mjs");
  const [pages, solaire] = await Promise.all([
    construirePagesRecetteGabaritS7(origineRecette.origin, jourBlog),
    preparerRecetteSolaireS7(origineRecette.origin, jourBlog)
  ]);
  pages.set("systeme-solaire", solaire.recette);
  if (relectureMathematiques) {
    const apercus = await construirePagesRelectureMathematiquesS7(origineRecette.origin, jourBlog);
    for (const [slug, html] of apercus) {
      if (pages.has(slug)) throw new Error("Fiche déjà présente en recette : " + slug);
      pages.set(slug, html);
    }
  }
  const routesRecetteS7 = {};
  for (const [slug, html] of pages) {
    const meta = lireMetaHtml(html);
    if (meta.id !== slug || meta.langue !== "fr") throw new Error("Page de recette incompatible : " + slug);
    const labo = slug === "systeme-solaire" ? labos.find(l => l.id === slug) : null;
    if (slug === "systeme-solaire" && !labo) throw new Error("Le laboratoire solaire du catalogue est requis pour la recette.");
    const route = labo ? "/" + labo.chemin : "/maquettes/" + slug;
    const servie = labo ? publierHtmlLabo(html) : appliquerCsp(preparerPageServie(html, { page: slug, version: meta.version }));
    routesRecetteS7[route] = { id: slug, version: meta.version };
    const dossier = `${racine}dist/recette-s7/${slug}`;
    await mkdir(dossier, { recursive: true });
    await writeFile(`${dossier}/index.html`, servie);
  }
  await writeFile(`${racine}dist/config.json`, `${JSON.stringify({ ...config, routesRecetteS7 }, null, 2)}\n`);
  console.log(`Recette S7 : ${pages.size} fiches isolées sous /recette-s7/.`);
}

console.log(`Catalogue : ${catalogue.index.maquettes.map((m) => `${m.id}@${m.version}`).join(", ")}`);
const referentiel = indicateurReferentiel(catalogue.index.maquettes);
console.log(`Référentiel : prérequis renseignés pour ${referentiel.avecPrerequis} notion(s) sur ${referentiel.notions}.`);
console.log(`Indices gradués : ${catalogue.indices.avecIndice} exercice(s) sur ${catalogue.indices.exercices} ont au moins un indice, ${catalogue.indices.complets} en ont 3.`);
const relecture = indicateurRelecture(catalogue.index.maquettes);
console.log(`Relecture : ${relecture.relues} notion(s) relue(s) sur ${relecture.notions}, ${relecture.aRevoir} à revoir (version modifiée depuis la relecture).`);
console.log(`Relecture des jeux : ${relecture.jeux.relus} jeu(x) relu(s) sur ${relecture.jeux.total}, ${relecture.jeux.aRevoir} à revoir.`);
console.log(`Blog : ${blog.publies.length} article(s) publié(s) sous /blog/ au ${jourBlog}${blog.programmes.length ? `, ${blog.programmes.length} programmé(s)` : ""}${blog.ignores.length ? `, ${blog.ignores.length} non validé(s) ignoré(s)` : ""}.`);
console.log(`Site statique : dist/ (chat à la racine, application sous /cercle/, labs sous /labs/ ; API ${apiUrl || "même origine"})`);

/**
 * Empreinte du CSS et du graphe JavaScript complet. Versionner seulement certains imports directs permettait
 * à un module périmé gardé en cache de bloquer tout le démarrage (export manquant).
 */
async function versionnerRessources(dossier) {
  const empreinte = (texte) => createHash("sha256").update(texte).digest("hex").slice(0, 10);
  const versions = { "style.css": empreinte(await readFile(`${dossier}/style.css`)) };
  let app = await readFile(`${dossier}/app.js`, "utf8");
  // Données chargées par app.js (Espace Métiers, ADR 0041 ; repères nationaux, ADR 0044) : leur URL porte aussi l'empreinte de leur contenu.
  for (const donnees of ["metiers.json", "referentiel-graphe.json", "reperes-nationaux.json", "calendrier-scolaire.json", "equipe-professorale.json", "agents.json", "labs.json", "spheres.json"]) {
    const avant = app;
    app = app.replaceAll(`fetch("${donnees}")`, `fetch("${donnees}?v=${empreinte(await readFile(`${dossier}/${donnees}`))}")`);
    if (app === avant) throw new Error(`versionnerRessources : chargement de ${donnees} introuvable dans app.js`);
  }
  await writeFile(`${dossier}/app.js`, app);
  versions["app.js"] = versions["audience.js"] = await versionnerModules(dossier, ["app.js", "audience.js"]);
  for (const page of (await readdir(dossier)).filter((f) => f.endsWith(".html"))) {
    const source = await readFile(`${dossier}/${page}`, "utf8");
    const html = source.replace(/(href|src)="(style\.css|app\.js|audience\.js)"/g, (tout, attribut, fichier) => `${attribut}="${fichier}?v=${versions[fichier]}"`);
    await writeFile(`${dossier}/${page}`, html);
  }
}

/**
 * Contenus des notions du gabarit (`contenu.json`) pour le formulaire de contribution (ADR 0023) : `contenus/index.json`
 * (id, titre, version, matière) et `contenus/<id>.json`. Ce sont les textes déjà publiés dans les pages ; rien d'autre n'est copié.
 */
async function ecrireContenus(sortie, dossiers, index) {
  await mkdir(sortie, { recursive: true });
  const notions = [];
  for (const dossier of dossiers) {
    let noms;
    try { noms = (await readdir(dossier)).sort(); } catch { continue; }
    for (const nom of noms) {
      const fiche = index.maquettes.find((m) => m.id === nom);
      if (!fiche) continue;
      // Lecture directe (sans vérification préalable de l'existence) : un dossier sans contenu.json est ignoré.
      let source;
      try { source = await readFile(`${dossier}/${nom}/contenu.json`, "utf8"); } catch (e) { if (e.code === "ENOENT" || e.code === "ENOTDIR") continue; throw e; }
      await writeFile(`${sortie}/${nom}.json`, `${JSON.stringify(JSON.parse(source))}\n`);
      notions.push({ id: nom, titre: fiche.titre, version: fiche.version, matiere: String(fiche.sujet ?? "").split("/")[0] || "autres" });
    }
  }
  notions.sort((a, b) => a.titre.localeCompare(b.titre, "fr"));
  await writeFile(`${sortie}/index.json`, `${JSON.stringify({ notions })}\n`);
}
