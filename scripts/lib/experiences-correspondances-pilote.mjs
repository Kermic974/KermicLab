import { parse as analyserHTML } from "parse5";
import { parse as analyserJS } from "acorn";
import { valeurAncreValide } from "./ancres-json.mjs";
import { lireFrontMatter } from "./fiche-catalogue.mjs";

const fichesJSON = ["acides-et-bases", "adn-et-division-cellulaire", "analyse-texte", "antiquite", "fractions", "liberte-philosophie", "pythagore"];
const semver = /^(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)(?![\s\S])/;
const inventaire = nom => "docs/experiences/inventaire-pilote-" + nom + "-s6.json";
const ref = ({ id, version }) => ({ id, version });
const comparer = (a, b) => a < b ? -1 : a > b ? 1 : 0;
function exiger(v, message) { if (!v) throw new Error("Correspondances S6 : " + message); }

function scriptInline(html, attribut, identifiant, type) {
  const document = analyserHTML(html, { onParseError(e) {
    exiger(e.code !== "duplicate-attribute", "attribut HTML ambigu.");
  } });
  const pile = [document], candidats = [];
  while (pile.length) {
    const n = pile.pop();
    if (n.tagName === "script" && n.attrs.some(a => a.name === attribut && a.value === identifiant)) {
      exiger(!n.attrs.some(a => a.name === "src") && n.attrs.find(a => a.name === "type")?.value === type,
        "type de script incompatible : " + identifiant);
      candidats.push(n.childNodes.map(c => c.value || "").join(""));
    }
    pile.push(...(n.childNodes || []));
  }
  exiger(candidats.length === 1, "script absent ou ambigu : " + identifiant);
  return candidats[0];
}

function defisCercle(html) {
  const script = scriptInline(html, "data-experience-id", "catalogue-cercle-interface", undefined);
  const { body } = analyserJS(script, { ecmaVersion: 2022 });
  const bloc = body.length === 1 && body[0].expression?.type === "CallExpression" && body[0].expression.callee.body;
  exiger(bloc?.type === "BlockStatement", "contrôleur du cercle inattendu.");
  const declarations = bloc.body.flatMap(n => n.type === "VariableDeclaration" && n.kind === "const" ? n.declarations : []);
  const definitions = declarations.filter(n => n.id.type === "Identifier" && n.id.name === "DEFIS");
  exiger(definitions.length === 1 && definitions[0].init?.type === "ArrayExpression", "tableau de défis absent ou ambigu.");
  return definitions[0].init.elements.map(unite => {
    exiger(unite?.type === "ObjectExpression" && unite.properties.every(p => p.type === "Property" && !p.computed && p.kind === "init"), "défi non déclaratif.");
    const identite = champ => {
      const champs = unite.properties.filter(p => (p.key.name ?? p.key.value) === champ);
      exiger(champs.length === 1 && champs[0].value.type === "Literal", "identité de défi absente ou ambiguë : " + champ);
      return champs[0].value.value;
    };
    return { experienceId: identite("experienceId"), legacyEventId: identite("legacyEventId") };
  });
}

async function inventaireVerifie(lecteur, nom, revision) {
  const path = inventaire(nom);
  const normaliser = s => s.replace(/\r\n/g, "\n");
  const archive = normaliser(await lecteur.lireInventairePilote(path, revision));
  exiger(normaliser(await lecteur.lireInventairePilote(path)) === archive, "inventaire courant différent de sa preuve : " + path);
  return JSON.parse(archive);
}

/** Projette les correspondances du pilote après contrôle de ses définitions et sources.
 * Les espaces événement v1 et stockage local ne sont jamais fusionnés.
 */
export async function construireCorrespondancesPilote({ lecteur, experiences, revisionInventaires }) {
  exiger(experiences instanceof Map && typeof revisionInventaires === "string" && /^[a-f0-9]{40}(?![\s\S])/.test(revisionInventaires), "snapshot canonique et révision d'inventaire exacts requis.");
  const [json, cercle, echecs] = await Promise.all(["json", "cercle-catalogue", "echecs"].map(nom => inventaireVerifie(lecteur, nom, revisionInventaires)));
  const lire = path => lecteur.lireSourceCourante(path);
  const evenements = [], cartes = [], cibles = new Set();
  const clesEvenements = new Set(), clesCartes = new Set();

  async function lirePage(slug, html = null) {
    const fiche = lireFrontMatter(await lire(`catalogue/${slug}/fiche.md`));
    exiger(fiche.id === slug && semver.test(fiche.version), "version publique absente : " + slug);
    if (html !== null) {
      const meta = JSON.parse(scriptInline(html, "id", "kermiclab-meta", "application/json"));
      exiger(meta.id === slug && meta.version === fiche.version, "versions fiche/HTML différentes : " + slug);
    }
    return { id: slug, version: fiche.version };
  }

  function rattacher(page, unite, o, path, format, champ, historique, espace, espaceCles, compose = {}) {
    const ancre = o.experienceId;
    exiger(valeurAncreValide("experienceId", ancre) && valeurAncreValide(champ, o[champ]), "identité persistante absente : " + page.id);
    exiger(o[champ] === historique && unite[champ] === historique, "clé historique différente : " + page.id + "/" + ancre);
    const e = experiences.get(unite.experience?.id)?.objet, source = { path, format, anchor: ancre };
    exiger(e?.type === "exercise" && e.id === unite.experience.id && e.version === unite.experience.version &&
      e.provenance?.migration?.slug === page.id && (e.sources ?? []).some(s => s.path === path && s.format === format && s.anchor === ancre),
      "exercice canonique absent, obsolète ou mal rattaché : " + ancre);
    const cle = `${page.id}@${page.version}:${historique}`;
    exiger(!espaceCles.has(cle) && !cibles.has(e.id), "correspondance ambiguë : " + cle);
    espaceCles.add(cle); cibles.add(e.id);
    espace.push({ page, [champ]: historique, experience: ref(e), source, ...compose });
  }

  function indexer(unites, ancre) {
    const index = new Map();
    for (const unite of unites) {
      const id = ancre(unite);
      exiger(valeurAncreValide("experienceId", id) && !index.has(id), "ancre d'inventaire absente ou dupliquée : " + id);
      index.set(id, unite);
    }
    return index;
  }

  function obtenir(index, ancre) {
    const unite = index.get(ancre);
    exiger(unite, "unité instrumentée absente de l'inventaire : " + ancre);
    index.delete(ancre);
    return unite;
  }

  const jsonInstrumente = json.units.filter(u => ["application.exercice", "situation.etape"].includes(u.part) || Object.hasOwn(u, "legacyEventId"));
  const rangs = new Map();
  for (const unite of jsonInstrumente) {
    const prefixe = { "application.exercice": "app", "situation.etape": "defi" }[unite.part];
    const cle = unite.slug + ":" + prefixe, rang = (rangs.get(cle) ?? 0) + 1;
    exiger(prefixe && unite.legacyEventId === `${prefixe}-${rang}`, "rang historique JSON incompatible : " + unite.legacyEventId);
    rangs.set(cle, rang);
  }
  const indexJSON = indexer(jsonInstrumente, u => u.sources?.[0]?.anchor);
  for (const slug of fichesJSON) {
    const page = await lirePage(slug), path = `catalogue/${slug}/contenu.json`;
    const contenu = JSON.parse(await lire(path));
    for (const [prefixe, exercices] of [["app", contenu.application.exercices], ["defi", contenu.situation.etapes]]) {
      for (const o of exercices) {
        const unite = obtenir(indexJSON, o.experienceId), id = unite.legacyEventId;
        exiger(unite.slug === slug && unite.sources[0].path === path && typeof id === "string" && id.startsWith(prefixe + "-"),
          "dispositif ou fiche incompatible : " + o.experienceId);
        rattacher(page, unite, o, path, "catalogue-json", "legacyEventId", id, evenements, clesEvenements);
      }
    }
  }
  exiger(indexJSON.size === 0, "exercice JSON inventorié absent du gabarit.");

  const lireJeu = async id => {
    const path = `catalogue/${id}/page.html`, html = await lire(path);
    return { path, html, page: await lirePage(id, html) };
  };
  const c = await lireJeu("trigo-cercle"), indexCercle = indexer(cercle.units, u => u.sourceAnchor);
  for (const o of defisCercle(c.html)) {
    const unite = obtenir(indexCercle, o.experienceId);
    exiger(Number.isInteger(unite.sourceOrder) && unite.sourceOrder >= 1, "ordre historique des défis inconnu.");
    rattacher(c.page, unite, o, c.path, "html", "legacyEventId", "defi-" + unite.sourceOrder, evenements, clesEvenements);
  }
  exiger(indexCercle.size === 0, "défi inventorié absent du cercle.");

  const e = await lireJeu("echecs"), indexEchecs = indexer(echecs.units, u => u.sourceAnchor);
  const parcours = JSON.parse(scriptInline(e.html, "id", "parcours-echecs", "application/json"));
  for (const grade of parcours.grades) for (const lecon of grade.lecons) for (const o of lecon.exercices) {
    const unite = obtenir(indexEchecs, o.experienceId);
    exiger(unite.gradeId === grade.id && unite.lessonId === lecon.id && unite.legacyEventId === null && Number.isInteger(unite.sourceOrder) && unite.sourceOrder >= 0,
      "leçon, rang historique ou espace d'identité incompatible : " + o.experienceId);
    rattacher(e.page, unite, o, e.path, "html", "legacyStorageId", lecon.id + "/" + unite.sourceOrder, cartes, clesCartes, { lessonId: lecon.id });
  }
  exiger(indexEchecs.size === 0, "exercice inventorié absent de l'Académie.");

  const trier = (liste, champ) => liste.sort((a, b) => comparer(a.page.id, b.page.id) || comparer(a[champ], b[champ]));
  return { formatVersion: 1, events: trier(evenements, "legacyEventId"), storage: trier(cartes, "legacyStorageId") };
}
