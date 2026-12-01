// Graphe typé de KermicLab (ADR 0050, cible « KermicLab v4 ») : projection explicable des données réelles, jamais une
// source de vérité. Les nœuds et les arêtes viennent du catalogue, du référentiel, des métiers, de l'équipe et du
// registre des agents ; chaque arête porte un sens contrôlé (ontologie de referentiel/ontologie/relations.json), un
// état d'implémentation distinct (existant / suggéré), un poids, une confiance, une provenance et une version.
// Module pur, partagé par le build (dist/admin/graphe-type.json), `npm run check:graphe` et le back-office.

export const VERSION_GRAPHE_TYPE = 1;
export const IMPLEMENTATIONS = Object.freeze(["existant", "suggere"]);
export const STATUTS = Object.freeze(["publie", "brouillon"]);

/** Identifiant d'un nœud : « type:id » (« notion:fractions », « agent:lia »). */
export const noeudId = (type, id) => `${type}:${id}`;
export const typeDuNoeud = (id) => String(id).split(":")[0];

/**
 * Constructeur : nœuds et arêtes dédoublonnés. Une arête est identifiée par son type, sa source et sa cible ; la
 * dernière déclaration d'une arête suggérée ne remplace jamais une arête existante.
 */
export function creerConstructeur() {
  const noeuds = new Map();
  const aretes = new Map();
  return {
    noeud(type, id, attributs = {}) {
      const cle = noeudId(type, id);
      noeuds.set(cle, { ...(noeuds.get(cle) ?? { id: cle, type }), ...attributs });
      return cle;
    },
    arete(relationType, source, target, { provenance, version = "1", poids = 1, confiance = 1, statut = "publie", implementation = "existant", libelle } = {}) {
      const id = `${relationType}|${source}|${target}`;
      const avant = aretes.get(id);
      if (avant && avant.implementation === "existant" && implementation === "suggere") return id;
      aretes.set(id, {
        id, source, target, relationType, statut, implementation, poids, confiance, provenance, version: String(version),
        ...(libelle ? { libelle } : {})
      });
      return id;
    },
    aNoeud: (cle) => noeuds.has(cle),
    resultat: () => ({ version: VERSION_GRAPHE_TYPE, noeuds: [...noeuds.values()], aretes: [...aretes.values()] })
  };
}

/** Cycles d'une relation acyclique (liste des nœuds d'un cycle trouvé, ou null). */
function trouverCycle(aretes) {
  const suivants = new Map();
  for (const a of aretes) {
    if (!suivants.has(a.source)) suivants.set(a.source, []);
    suivants.get(a.source).push(a.target);
  }
  const etat = new Map(); // 1 en cours, 2 fini
  for (const depart of suivants.keys()) {
    if (etat.get(depart) === 2) continue;
    const pile = [[depart, 0]];
    const chemin = [depart];
    etat.set(depart, 1);
    while (pile.length) {
      const sommet = pile[pile.length - 1];
      const voisins = suivants.get(sommet[0]) ?? [];
      if (sommet[1] >= voisins.length) {
        etat.set(sommet[0], 2);
        pile.pop();
        chemin.pop();
        continue;
      }
      const v = voisins[sommet[1]++];
      if (etat.get(v) === 1) return [...chemin.slice(chemin.indexOf(v)), v];
      if (!etat.has(v)) { etat.set(v, 1); pile.push([v, 0]); chemin.push(v); }
    }
  }
  return null;
}

/**
 * Erreurs du graphe (liste vide si tout va bien) : types de nœuds et de relations connus, extrémités existantes,
 * domaine et portée respectés, provenance renseignée, poids et confiance dans [0, 1], statut et implémentation
 * connus, aucun cycle dans une relation acyclique (PREREQUISITE, PART_OF).
 */
export function verifierGraphe(graphe, ontologie) {
  const erreurs = [];
  const types = new Set(Object.keys(ontologie.noeuds));
  const parId = new Map(graphe.noeuds.map((n) => [n.id, n]));
  for (const n of graphe.noeuds) if (!types.has(n.type)) erreurs.push(`${n.id} : type de nœud inconnu`);
  const parRelation = new Map();
  for (const a of graphe.aretes) {
    const r = ontologie.relations[a.relationType];
    if (!r) { erreurs.push(`${a.id} : relation inconnue`); continue; }
    const s = parId.get(a.source);
    const c = parId.get(a.target);
    if (!s || !c) { erreurs.push(`${a.id} : extrémité absente`); continue; }
    if (!r.domaine.includes("*") && !r.domaine.includes(s.type)) erreurs.push(`${a.id} : ${s.type} hors du domaine de ${a.relationType}`);
    if (!r.portee.includes("*") && !r.portee.includes(c.type)) erreurs.push(`${a.id} : ${c.type} hors de la portée de ${a.relationType}`);
    if (a.source === a.target) erreurs.push(`${a.id} : boucle sur elle-même`);
    if (typeof a.provenance !== "string" || !a.provenance) erreurs.push(`${a.id} : provenance absente`);
    for (const champ of ["poids", "confiance"]) if (!(typeof a[champ] === "number" && a[champ] >= 0 && a[champ] <= 1)) erreurs.push(`${a.id} : ${champ} hors de [0, 1]`);
    if (!STATUTS.includes(a.statut)) erreurs.push(`${a.id} : statut inconnu`);
    if (!IMPLEMENTATIONS.includes(a.implementation)) erreurs.push(`${a.id} : implémentation inconnue`);
    if (r.acyclique) {
      if (!parRelation.has(a.relationType)) parRelation.set(a.relationType, []);
      parRelation.get(a.relationType).push(a);
    }
  }
  for (const [relation, aretes] of parRelation) {
    const cycle = trouverCycle(aretes);
    if (cycle) erreurs.push(`${relation} : cycle ${cycle.join(" → ")}`);
  }
  return erreurs;
}

/** Relations d'alignement d'une ressource (lot E1) et types de ressources qui doivent en avoir une. */
export const ALIGNEMENTS = Object.freeze(["TEACHES", "ASSESSES", "PRACTICES", "REMEDIATES"]);
export const RESSOURCES = Object.freeze(["page", "exercice", "lab", "jeu"]);

/** Ressources publiées sans aucun alignement (identifiants) : le contrôle les refuse. */
export function ressourcesSansAlignement(graphe) {
  const alignees = new Set(graphe.aretes.filter((a) => ALIGNEMENTS.includes(a.relationType)).map((a) => a.source));
  return graphe.noeuds.filter((n) => RESSOURCES.includes(n.type) && !alignees.has(n.id)).map((n) => n.id);
}

/** Comptes du graphe : nœuds par type, arêtes par relation et par implémentation. */
export function statistiques(graphe) {
  const compter = (liste, cle) => liste.reduce((o, x) => ({ ...o, [x[cle]]: (o[x[cle]] ?? 0) + 1 }), {});
  return {
    noeuds: graphe.noeuds.length, aretes: graphe.aretes.length,
    parType: compter(graphe.noeuds, "type"), parRelation: compter(graphe.aretes, "relationType"), parImplementation: compter(graphe.aretes, "implementation")
  };
}

const matiereDe = (m) => String(m.sujet ?? "").split("/")[0] || "autres";

/**
 * Graphe typé à partir des données réelles. Paramètres (tous facultatifs sauf `maquettes`) :
 * - `maquettes` : index du catalogue (pages et jeux), avec prérequis, classes, compétences et notions liées ;
 * - `exercices` : { notion: ["app-1", …] } (banque de positionnement, exercices corrigés publiés) ;
 * - `projection` : référentiel (`notions`, `competences`, `fiches`) pour les MicroSkills ;
 * - `labs` : [{ id, notions }] (referentiel/ressources/labs.json) ;
 * - `disciplines` : [{ id, nom, notions }] et `metiers` : [{ id, nom, disciplines }] (référentiel des métiers) ;
 * - `professeurs` : [{ id, nom, couvre(notion) }] ; `agents` : fiches du registre (capacités, liaisons, sphère) ;
 * - `spheres` : [{ id, titre }].
 */
export function construireGrapheType({ maquettes, exercices = {}, projection = null, labs = [], disciplines = [], metiers = [], professeurs = [], agents = [], spheres = [], competences = [] }) {
  const g = creerConstructeur();
  const notions = maquettes.filter((m) => !String(m.sujet).startsWith("jeux/"));
  const ids = new Set(notions.map((m) => m.id));
  for (const s of spheres) g.noeud("sphere", s.id, { titre: s.titre });
  for (const m of notions) {
    const n = g.noeud("notion", m.id, { titre: m.titre, matiere: matiereDe(m), niveau: m.niveau ?? "autres", sphere: "education" });
    const page = g.noeud("page", m.id, { titre: m.titre, version: m.version, sphere: "education" });
    g.arete("TEACHES", page, n, { provenance: `catalogue/${m.id}`, version: m.version });
    const matiere = g.noeud("matiere", matiereDe(m), { titre: matiereDe(m) });
    g.arete("ALIGNS_WITH", n, matiere, { provenance: `catalogue/${m.id}`, version: m.version });
    for (const c of m.classes ?? []) g.arete("ALIGNS_WITH", n, g.noeud("classe", c, { titre: c }), { provenance: `catalogue/${m.id}`, version: m.version });
    for (const ref of exercices[m.id] ?? []) {
      const e = g.noeud("exercice", `${m.id}/${ref}`, { titre: `${m.titre} · ${ref}`, sphere: "defis" });
      g.arete("ASSESSES", e, n, { provenance: `catalogue/${m.id}#${ref}`, version: m.version });
    }
  }
  for (const m of notions) {
    for (const p of m.prerequis ?? []) {
      if (!ids.has(p) || p === m.id) continue;
      g.arete("PREREQUISITE", noeudId("notion", p), noeudId("notion", m.id), { provenance: `catalogue/${m.id}`, version: m.version, poids: 0.9 });
      // Lot E1 : la page d'un prérequis aide à combler une lacune sur la notion qui en dépend.
      g.arete("REMEDIATES", noeudId("page", p), noeudId("notion", m.id), { provenance: `catalogue/${m.id}`, version: m.version, poids: 0.8, confiance: 0.9 });
    }
  }
  // MicroSkills du référentiel (projection v0) : rattachées aux notions qui les mobilisent.
  const slugs = new Map(Object.entries(projection?.competences ?? {}).map(([id, slug]) => [slug, id]));
  for (const [slug, fiche] of Object.entries(projection?.fiches ?? {})) {
    if (!ids.has(slug)) continue;
    for (const c of fiche?.competences ?? []) {
      const ms = g.noeud("microskill", slugs.get(c) ?? c, { titre: c.replace(/-/g, " ") });
      g.arete("PART_OF", ms, noeudId("notion", slug), { provenance: "referentiel/projection-v0", confiance: 0.9 });
    }
  }
  for (const j of maquettes.filter((m) => String(m.sujet).startsWith("jeux/"))) {
    const jeu = g.noeud("jeu", j.id, { titre: j.titre, sphere: "jeux" });
    for (const n of j.notionsLiees ?? []) if (ids.has(n)) g.arete("PRACTICES", jeu, noeudId("notion", n), { provenance: `catalogue/${j.id}`, version: j.version });
  }
  for (const l of labs) {
    const lab = g.noeud("lab", l.id, { titre: l.titre ?? l.id, sphere: "labs" });
    for (const n of l.notions ?? []) if (ids.has(n)) g.arete("PRACTICES", lab, noeudId("notion", n), { provenance: "referentiel/ressources/labs.json" });
  }
  // Compétences transversales (lot E1) : ressources qui ne visent pas une notion précise.
  for (const c of competences) {
    const comp = g.noeud("competence", c.id, { titre: c.titre, sphere: "education" });
    for (const r of c.ressources ?? []) if (g.aNoeud(r)) g.arete("PRACTICES", r, comp, { provenance: "referentiel/ressources/competences-transversales.json", confiance: 0.9 });
  }
  // Métiers : une notion s'applique dans une discipline professionnelle, qui fait partie de métiers.
  const disciplinesConnues = new Set();
  for (const d of disciplines) {
    const noeud = g.noeud("discipline", d.id, { titre: d.nom, sphere: "metiers" });
    disciplinesConnues.add(d.id);
    for (const n of d.notions ?? []) if (ids.has(n)) g.arete("APPLIED_IN", noeudId("notion", n), noeud, { provenance: "referentiel/metiers-v0", confiance: 0.8 });
  }
  for (const m of metiers) {
    const metier = g.noeud("metier", m.id, { titre: m.nom, sphere: "metiers" });
    for (const d of m.disciplines ?? []) if (disciplinesConnues.has(d)) g.arete("PART_OF", noeudId("discipline", d), metier, { provenance: "referentiel/metiers-v0", confiance: 0.8 });
  }
  // Agents : professeurs (notions de leur périmètre), puis le registre (capacités, sphère, liaisons).
  for (const p of professeurs) {
    const a = g.noeud("agent", p.id, { titre: p.nom ?? p.id, sphere: "professeurs", nature: "conversationnel", statut: p.statut ?? "prepare" });
    for (const m of notions) if (p.couvre(m)) g.arete("TEACHES", a, noeudId("notion", m.id), { provenance: `referentiel/equipe-professorale/${p.id}`, confiance: 0.8 });
    g.arete("PART_OF", a, g.noeud("sphere", "professeurs"), { provenance: `referentiel/equipe-professorale/${p.id}` });
  }
  for (const f of agents) {
    const a = g.noeud("agent", f.id, { titre: f.nom, sphere: f.sphere, nature: f.nature, statut: f.statut });
    if (f.sphere) g.arete("PART_OF", a, g.noeud("sphere", f.sphere), { provenance: `referentiel/agents/${f.id}` });
    for (const c of f.capacites ?? []) {
      g.arete("HAS_CAPABILITY", a, g.noeud("capacite", c.code, { titre: c.code, risque: c.niveau_risque }), { provenance: `referentiel/agents/${f.id}`, version: f.version });
    }
  }
  for (const f of agents) {
    for (const l of f.liaisons ?? []) {
      const [type, id] = String(l.cible).includes(":") ? l.cible.split(":") : ["agent", l.cible];
      const cible = noeudId(type, id);
      if (!g.aNoeud(cible)) continue;
      g.arete(l.type, noeudId("agent", f.id), cible, {
        provenance: `referentiel/agents/${f.id}`, version: f.version, implementation: l.statut === "suggere" ? "suggere" : "existant",
        statut: l.statut === "suggere" ? "brouillon" : "publie", confiance: l.statut === "suggere" ? 0.5 : 1, ...(l.libelle ? { libelle: l.libelle } : {})
      });
    }
  }
  return g.resultat();
}

/**
 * Paires de sphères reliées par au moins une arête (agents compris) : « Revue 12 sphères ». Une arête relie deux
 * sphères quand ses extrémités portent des sphères différentes.
 */
export function pairesDeSpheres(graphe) {
  const sphere = new Map(graphe.noeuds.map((n) => [n.id, n.type === "sphere" ? n.id.slice(7) : n.sphere]));
  const paires = new Set();
  for (const a of graphe.aretes) {
    const s = sphere.get(a.source);
    const c = sphere.get(a.target);
    if (s && c && s !== c) paires.add([s, c].sort().join("|"));
  }
  return paires;
}

/* ---------- Disposition par sphère et format compact (lot D4, écran Cartographie) ---------- */

/** Centres des 12 sphères (repris de la cartographie v4), en unités de la vue. */
const CENTRES = Object.freeze({
  accueil: [0, 0, 0], professeurs: [-3.2, 2.35, 1.55], education: [3.1, 2.4, 1.4], cahiers: [-3.45, 0.35, -2], harness: [-1.65, -2.55, -2.45],
  labs: [3.45, 0.1, -1.75], metiers: [2.95, -2.35, 1.6], defis: [-2.9, -1.85, 2.2], jeux: [0, -3.15, 2.15], progression: [0, 3.35, -0.95],
  espaces: [-1.5, 2.9, -2.55], gouvernance: [1.55, -2.9, -2.35]
});
const ECHELLE = 320;
/** Sphère par défaut d'un type de nœud sans sphère déclarée. */
const SPHERE_DU_TYPE = Object.freeze({
  notion: "education", page: "education", microskill: "education", matiere: "education", classe: "education", exercice: "defis",
  lab: "labs", jeu: "jeux", discipline: "metiers", metier: "metiers", capacite: "harness", politique: "gouvernance"
});
export const sphereDe = (n) => (n.type === "sphere" ? n.id.slice("sphere:".length) : n.sphere ?? SPHERE_DU_TYPE[n.type] ?? "accueil");

/**
 * Position 3D déterministe de chaque nœud : le centre de sa sphère, puis une spirale de Fibonacci (agents au plus près
 * du centre, ressources autour), dans l'ordre stable des identifiants.
 */
export function disposerParSphere(graphe) {
  const parSphere = new Map();
  for (const n of graphe.noeuds) {
    const s = sphereDe(n);
    if (!parSphere.has(s)) parSphere.set(s, []);
    parSphere.get(s).push(n);
  }
  const positions = new Map();
  const rang = (n) => (n.type === "sphere" ? 0 : n.type === "agent" ? 1 : 2);
  for (const [s, noeuds] of parSphere) {
    const c = (CENTRES[s] ?? [0, 0, 0]).map((v) => v * ECHELLE);
    const tries = [...noeuds].sort((a, b) => rang(a) - rang(b) || a.id.localeCompare(b.id));
    const total = tries.length;
    tries.forEach((n, i) => {
      if (n.type === "sphere") { positions.set(n.id, c); return; }
      const rayon = n.type === "agent" ? 70 : 90 + Math.sqrt(total) * 3.2;
      const y = 1 - (2 * (i + 0.5)) / total;
      const r = Math.sqrt(1 - y * y);
      const phi = i * Math.PI * (3 - Math.sqrt(5));
      positions.set(n.id, [c[0] + Math.cos(phi) * r * rayon, c[1] + y * rayon, c[2] + Math.sin(phi) * r * rayon].map((v) => Math.round(v)));
    });
  }
  return positions;
}

/**
 * Format compact publié (dist/admin/graphe-type.json) : tables de types, relations et provenances, nœuds
 * [id, type, titre, sphère, statut, nature, x, y, z] et arêtes [source, cible, relation, suggérée (0/1), poids,
 * confiance, provenance]. `decompacterGrapheType` en refait des objets.
 */
export function compacterGrapheType(graphe, { ontologie, spheres }) {
  const positions = disposerParSphere(graphe);
  const types = [...new Set(graphe.noeuds.map((n) => n.type))];
  const relations = [...new Set(graphe.aretes.map((a) => a.relationType))];
  const provenances = [...new Set(graphe.aretes.map((a) => a.provenance))];
  const index = new Map(graphe.noeuds.map((n, i) => [n.id, i]));
  return {
    version: VERSION_GRAPHE_TYPE, ontologie: ontologie.version, spheres, types, relations, provenances,
    noeuds: graphe.noeuds.map((n) => [n.id, types.indexOf(n.type), n.titre ?? n.id, sphereDe(n), n.statut ?? "", n.nature ?? "", ...positions.get(n.id)]),
    aretes: graphe.aretes.map((a) => [index.get(a.source), index.get(a.target), relations.indexOf(a.relationType), a.implementation === "suggere" ? 1 : 0, a.poids, a.confiance, provenances.indexOf(a.provenance)])
  };
}

export function decompacterGrapheType(d) {
  if (d?.version !== VERSION_GRAPHE_TYPE || !Array.isArray(d.noeuds) || !Array.isArray(d.aretes)) throw new Error("graphe-type-invalide");
  const noeuds = d.noeuds.map(([id, t, titre, sphere, statut, nature, x, y, z], i) => ({ i, id, type: d.types[t], titre, sphere, statut, nature, x, y, z }));
  const aretes = d.aretes.filter(([s, c]) => noeuds[s] && noeuds[c]).map(([s, c, r, sug, poids, confiance, p]) => ({
    a: s, b: c, relationType: d.relations[r], implementation: sug ? "suggere" : "existant", poids, confiance, provenance: d.provenances[p]
  }));
  const voisins = noeuds.map(() => []);
  aretes.forEach((l, k) => { voisins[l.a].push(k); voisins[l.b].push(k); });
  return { spheres: d.spheres, noeuds, aretes, voisins };
}

/** Revue des 12 sphères : nombre d'arêtes entre chaque paire de sphères (graphe décompacté), et paires couvertes. */
export function revueSpheres(g) {
  const ids = g.spheres.map((s) => s.id);
  const matrice = Object.fromEntries(ids.map((a) => [a, Object.fromEntries(ids.map((b) => [b, 0]))]));
  for (const l of g.aretes) {
    const a = g.noeuds[l.a].sphere, b = g.noeuds[l.b].sphere;
    if (a === b || !matrice[a] || !matrice[b]) continue;
    matrice[a][b] += 1; matrice[b][a] += 1;
  }
  let couvertes = 0;
  for (let i = 0; i < ids.length; i += 1) for (let j = i + 1; j < ids.length; j += 1) if (matrice[ids[i]][ids[j]] > 0) couvertes += 1;
  return { matrice, couvertes, total: (ids.length * (ids.length - 1)) / 2 };
}
