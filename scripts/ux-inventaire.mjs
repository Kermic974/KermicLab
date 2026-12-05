import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chargerCatalogue } from "./lib/catalogue.mjs";
import { collectionTrophees } from "./lib/trophees.mjs";
import { normaliserSource } from "./ux-sources.mjs";
import { parse as analyserHTML } from "parse5";
import { parse as analyserJS } from "acorn";

const racine = fileURLToPath(new URL("../", import.meta.url));
const echapper = (texte) => String(texte).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const lire = (fichier) => readFile(path.join(racine, fichier), "utf8");

/** Déclarations statiques uniquement : ordre des propriétés libre, aucun script exécuté. */
export function ongletsDeclares(html) {
  const resultat = [], ids = new Set(), pile = [analyserHTML(html)];
  function visiter(n) {
    if (!n || typeof n !== "object") return;
    if (n.type === "CallExpression" && n.callee?.type === "Identifier" && n.callee.name === "enregistrerOnglet") {
      const definition = n.arguments[0];
      if (definition?.type !== "ObjectExpression") throw new Error("Déclaration d'onglet non statique.");
      if (definition.properties.some(p => p.type !== "Property" || p.computed || p.kind !== "init")) throw new Error("Propriété dynamique d'onglet non supportée.");
      function champ(nom, facultatif = false) {
        const trouves = definition.properties.filter(p => p.type === "Property" && !p.computed && (p.key.name || p.key.value) === nom);
        if (!trouves.length && facultatif) return undefined;
        if (trouves.length !== 1 || trouves[0].value.type !== "Literal") throw new Error("Champ d'onglet absent, ambigu ou non littéral.");
        return trouves[0].value.value;
      }
      const id = champ("id"), titre = champ("titre"), actif = champ("actif", true);
      if (typeof id !== "string" || !id || typeof titre !== "string" || !titre || (actif !== undefined && typeof actif !== "boolean") || ids.has(id))
        throw new Error("Identité ou statut d'onglet invalide.");
      ids.add(id);
      if (actif !== false) resultat.push({ id, titre });
    }
    for (const enfant of Object.values(n)) {
      if (Array.isArray(enfant)) enfant.forEach(visiter);
      else if (enfant && typeof enfant === "object") visiter(enfant);
    }
  }
  while (pile.length) {
    const n = pile.pop(), attrs = new Map((n.attrs || []).map(a => [a.name, a.value]));
    if (n.tagName === "script" && !attrs.has("src") && [undefined, "module", "text/javascript", "application/javascript"].includes(attrs.get("type")))
      visiter(analyserJS((n.childNodes || []).map(c => c.value || "").join(""), { ecmaVersion: 2022, sourceType: attrs.get("type") === "module" ? "module" : "script" }));
    // Le contenu d'un template est inerte : ne pas parcourir n.content.
    pile.push(...[...(n.childNodes || [])].reverse());
  }
  return resultat;
}

async function sources(dossier) {
  const fichiers = [];
  for (const entree of await readdir(path.join(racine, dossier), { withFileTypes: true })) {
    const nom = `${dossier}/${entree.name}`;
    if (entree.isDirectory()) fichiers.push(...await sources(nom));
    else fichiers.push(nom);
  }
  return fichiers;
}

export async function construireInventaire() {
  const catalogue = await chargerCatalogue([path.join(racine, "catalogue")]);
  const modules = new Map(collectionTrophees(catalogue).modules.map((m) => [m.id, m.progression]));
  const index = await lire("web/index.html");
  const fr = JSON.parse(await lire("web/i18n/fr.json"));
  const { apiUrl } = JSON.parse(await lire("web/config.json"));
  const fichiers = [...(await Promise.all(["web", "catalogue", "gabarit", "src"].map(sources))).flat(),
    "scripts/roadmap.mjs"].sort();
  const empreinte = createHash("sha256");
  for (const fichier of fichiers) empreinte.update(fichier).update("\0")
    .update(normaliserSource(fichier, await readFile(path.join(racine, fichier)))).update("\0");
  const dialogues = [...index.matchAll(/<dialog id="([^"]+)"/g)].map((m) => m[1]);
  const navigation = [...new Set([...index.matchAll(/data-nav="([^"]+)"/g)].map((m) => m[1]))];
  const ecrans = [...new Set([...index.matchAll(/data-ecrans="([^"]+)"/g)].flatMap((m) => m[1].split(" ")))];
  const lignes = [];
  for (const notion of catalogue.index.maquettes) {
    const html = catalogue.pages[notion.id].fr;
    const contenu = html.match(/<script type="application\/json" id="kermiclab-contenu">([\s\S]*?)<\/script>/)?.[1];
    const c = contenu ? JSON.parse(contenu) : null;
    const jeu = notion.sujet.startsWith("jeux/");
    const onglets = c ? notion.onglets.map((id) => c.titresOnglets?.[id] ?? id) :
      ongletsDeclares(html).map(o => o.titre);
    if (!onglets.length) throw new Error(`Inventaire UX : onglets absents pour ${notion.id}`);
    const cible = jeu ? `jeux.html#jeu-${notion.id}` : notion.id === "trigo-cercle" ? "notion.html#cercle-catalogue" : "notion.html";
    const p = modules.get(notion.id);
    const progression = !p ? "Non compatible avec Mes badges" :
      [p.genre, p.etoilesTotal === undefined ? "" : `${p.etoilesTotal} étoiles`,
        p.leconsTotal === undefined ? "" : `${p.leconsTotal} leçons`,
        p.gradesTotal === undefined ? "" : `${p.gradesTotal} grades`,
        p.record === undefined ? "" : "record", `${p.badges.length} badges`].filter(Boolean).join(" · ");
    const matiere = notion.sujet.split("/")[0];
    const active = `${apiUrl}/maquettes/${encodeURIComponent(notion.id)}?lang=fr`;
    const source = `https://github.com/Kermic974/KermicLab/blob/main/catalogue/${encodeURIComponent(notion.id)}/${c ? "contenu.json" : "page.html"}`;
    lignes.push(`<tr data-notion="${echapper(notion.id)}"><td><a href="${echapper(cible)}">${echapper(notion.titre)}</a><br><code>${echapper(notion.id)}</code><br><a data-lien-actif href="${echapper(active)}" target="_blank" rel="noopener noreferrer">Vue active</a> · <a data-lien-actif href="${echapper(source)}" target="_blank" rel="noopener noreferrer">Source main</a></td><td>${echapper(fr[`matiere_${matiere}`] ?? `${matiere} (libellé absent du site)`)}</td><td>${echapper(fr[`niveau_${notion.niveau}`])}</td><td>${echapper(notion.version)}</td><td>${echapper(onglets.join(" · "))}</td><td>${echapper(c?.application?.figure?.type ?? "—")}</td><td>${echapper(progression)}</td></tr>`);
  }
  const jeux = catalogue.index.maquettes.filter((n) => n.sujet.startsWith("jeux/")).length;
  const liensDialogues = { "dialogue-pseudo": "premiere-visite", "bulle-lab": "bulle", defi: "defi", progres: "badges", signalement: "support", "dialogue-idee": "idees", "constructeur-cahier": "cahiers", "constructeur-vacances": "cahiers", "lecture-cahier": "cahiers", "calibrage-cahier": "cahiers", "dialogue-rejoindre": "rejoindre", "dialogue-activite": "suivi", "visuel-prof": "suivi", "dialogue-quiz": "activites-eleve", passeport: "badges", "carnet-orientation": "metiers" };
  for (const id of dialogues) if (!liensDialogues[id]) throw new Error(`Inventaire UX : dialogue non représenté ${id}`);
  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'">
  <title>Atelier UX · Inventaire vérifiable · KermicLab</title>
  <style>
    * { box-sizing: border-box; } body { margin: 0; color: #222; background: #f5f5f5; font: 16px/1.6 system-ui, sans-serif; }
    header, main, footer { max-width: 1400px; margin: auto; padding: 1rem; min-width: 0; }
    a { color: inherit; } :focus-visible { outline: 3px solid #222; outline-offset: 3px; }
    nav { display: flex; flex-wrap: wrap; gap: 1rem; } nav a { padding: .6rem; min-height: 44px; }
    section { border-top: 2px solid #555; padding-top: 1rem; margin: 2rem 0; }
    code { overflow-wrap: anywhere; } .tableau { overflow-x: auto; } table { border-collapse: collapse; background: white; }
    th, td { padding: .7rem; border: 1px solid #bbb; text-align: left; vertical-align: top; min-width: 130px; }
    summary { cursor: pointer; min-height: 32px; } details { padding: 1rem; background: white; border: 1px solid #ccc; }
  </style>
</head>
<body>
  <header><h1>Inventaire des écrans · KermicLab</h1><p>Généré depuis les sources publiques, pas depuis une estimation ni une capture de production.</p>
    <nav aria-label="Atelier"><a href="index.html">Site et parcours principal</a><a href="notion.html">Page de notion</a><a href="cercle.html">Application cercle</a><a href="jeux.html">Les neuf jeux</a><a href="editorial.html">Pages annexes</a></nav>
  </header>
  <main>
    <section data-ecran="inventaire-perimetre"><h2>Périmètre et traçabilité</h2>
      <p>${catalogue.index.maquettes.length} pages publiques : ${catalogue.index.maquettes.length - jeux - 1} notions du gabarit, une notion cercle écrite à la main et ${jeux} jeux ; plus l'application /cercle/, le tableau de bord et quatre pages éditoriales.</p>
      <p>${modules.size} modules compatibles avec Mes badges (écran Progression), dont le mini-cercle d'Éducation ; seuls les modules lancés sur l'appareil y sont affichés. Les badges d'exploration du tableau de bord sont distincts des badges de jeux.</p>
      <p>Empreinte SHA-256 de web/, catalogue/, gabarit/, src/ et du générateur de roadmap : <code data-empreinte>${empreinte.digest("hex")}</code>. Seul le contenu factuel entre les marqueurs roadmap:auto est exclu ; son générateur et le reste de la page restent suivis.</p>
      <p>Le catalogue privé et le déploiement effectif ne sont pas vérifiés. Les contenus pédagogiques sont représentés par leur gabarit, pas recopiés intégralement. Les options masquées ne sont pas déclarées actives. Les états clair/sombre et français/anglais partagent les mêmes structures ; l'atelier est figé en français.</p>
      <p>Régénérer et versionner : <code>node scripts/ux-suivi.mjs --version=X.Y.Z</code>. Les tests détectent une dérive des sources, des squelettes, des dialogues, de la navigation et des onglets des jeux ; relire les squelettes manuels avant de valider une nouvelle version.</p>
    </section>
    <section data-ecran="inventaire-site"><h2>Coquille, dialogues et variantes</h2>
      <p>Navigation actuelle : ${navigation.map(echapper).join(" · ")}. Écrans dédiés accessibles par fragment d'URL : ${ecrans.map((e) => echapper(["famille", "contributions"].includes(e) ? `${e} (masqué tant que connexionActive vaut false)` : e === "espace-famille" ? `${e} (rôle parent, ADR 0029)` : ["suivi", "classes", "eleves"].includes(e) ? `${e} (rôle Professeur, ADR 0030)` : e)).join(" · ")}. Six destinations par défaut, dans l'ordre réglé par la clé navigation de web/config.json (ADR 0031) : Accueil, Éducation (notions, Lab du cercle, cahiers, défi), Labs, Métiers (notions → disciplines → métiers → gestes, ADR 0041), Jeux et Progression (dont Mes badges) ; le défi est un sous-écran d'Éducation ; Profil, Mon compte, l'Espace famille, les Contributions, Suivi de classe, Mes classes et Mes élèves sont des vues de Mon tableau de bord, choisies par sa barre de filtres selon le rôle. Les anciennes adresses #labs, #notions, #catalogue, #cahiers et #badges restent valides. L'écran Profil (pseudo, mémoire, effacement) s'ouvre aussi depuis la carte de compte en bas de la barre latérale ou l'avatar de l'en-tête sur mobile. Couverture détaillée dans le squelette principal, avec variantes vides, chargement, erreur, réussite, mémoire et notifications.</p>
      <ul>${dialogues.map((id) => `<li data-dialogue="${echapper(id)}"><a href="index.html#${liensDialogues[id]}">${echapper(id)}</a></li>`).join("")}</ul>
      <p>Éditorial : <a href="editorial.html#feuille-de-route">Feuille de route</a>, <a href="editorial.html#confidentialite">Confidentialité</a>, <a href="editorial.html#mentions-legales">Mentions légales</a>, <a href="editorial.html#equipe">L'équipe</a>. Participation : lien externe, pas d'écran interne. Worker : aucune page d'erreur HTML dédiée, 404 textuelle.</p>
    </section>
    <section data-ecran="inventaire-catalogue"><h2>Toutes les pages publiques</h2><p>Chaque ligne relie le squelette, la vue active de l'API et sa source sur main ; la version indiquée est celle du catalogue local, pas une certification du déploiement. Les liens externes ne chargent rien avant un clic. Les onglets ci-dessous sont actifs ; Auto-évaluation est inactive et Se connecter est masqué dans les pages autonomes.</p>
      <div class="tableau" role="region" aria-label="Toutes les pages du catalogue, défilement horizontal" tabindex="0"><table><caption>Catalogue public, versions et variantes réelles</caption><thead><tr><th>Titre et ID</th><th>Matière</th><th>Niveau</th><th>Version</th><th>Onglets</th><th>Figure</th><th>Mes badges</th></tr></thead><tbody>${lignes.join("\n")}</tbody></table></div>
    </section>
    <details><summary>Limites et écarts observés dans les sources</summary><p>Français et SES ont des pages mais ne figurent pas dans la liste fixe de matières du tableau de bord ; leurs libellés de traduction sont absents. La feuille de route juxtapose un bilan éditorial plus ancien (huit jeux) et un suivi automatique (neuf jeux). Mots croisés ne remonte pas dans Mes badges. Ces écarts sont documentés, pas corrigés par les artefacts UX.</p></details>
  </main>
  <footer><a href="index.html">Retour à l'atelier</a> · fichier autonome hors ligne</footer>
</body>
</html>
`;
}
