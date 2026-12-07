// Aligne la D1 de recette sur la D1 de préproduction : structure et données fictives, sans les sessions.
// La préproduction n'est lue que par des SELECT ; seule la base de recette est écrite.
//
//   CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… node worker/recette/aligner-d1.mjs [--appliquer]
//   CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… node worker/recette/aligner-d1.mjs --structure [preproduction|recette]
//
// --structure écrit worker/recette/d1-structure.sql : le schéma des objets propres à la recette (maquette_*),
// dans un ordre stable, pour que chaque import montre sa migration additive dans Git. Aucune écriture dans D1.
//
// Sans --appliquer : comparaison seule. Avec --appliquer : la base de recette est vidée puis recréée à
// l'identique de la préproduction, puis remise au niveau des migrations du dépôt (worker/migrations) avec
// le suivi d1_migrations. Les données créées pendant une campagne de recette sont donc effacées.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const SOURCE = { nom: "kermiclab-lia-recette", id: "cfb5c241-1475-4459-a59e-05e1c7f73054" };
export const CIBLE = { nom: "kermiclab-lia-recette-claude", id: "0aad0bea-f4c6-4b0a-a3a8-8abed4ed266d" };
const INTERDITES = new Set(["4b383c6e-8a00-4950-baf3-7951ac60c375"]); // production (kermiclab-kpi)
const EXCLUES = /^(sessions|sessions_locales)$/;
const systeme = (t = "") => `${t}name NOT LIKE 'sqlite_%' AND ${t}name NOT LIKE '_cf_%' AND ${t}name NOT LIKE 'd1_%'`;

/** Littéral SQL d'une valeur lue dans D1. */
export const litteral = (v) => v === null || v === undefined ? "NULL" : typeof v === "number" ? (Number.isFinite(v) ? String(v) : "NULL") : "'" + String(v).replaceAll("'", "''") + "'";

// Commentaires, littéraux et identifiants entre guillemets, reconnus de gauche à droite : un « -- » dans un littéral
// n'ouvre pas de commentaire, une apostrophe dans un commentaire n'ouvre pas de littéral.
const JETONS = /--[^\n]*|\/\*[\s\S]*?\*\/|'(?:[^']|'')*'|"(?:[^"]|"")*"|`[^`]*`|\[[^\]]*\]/g;

/** Découpe un fichier de migration en instructions. Les commentaires sont retirés. Un point-virgule ou un mot clé écrit
 *  dans un littéral ne compte pas. Le corps BEGIN … END d'un déclencheur reste entier, CASE … END compris ; BEGIN
 *  TRANSACTION n'ouvre pas de corps. */
export function instructions(texte) {
  const blanc = (m) => " ".repeat(m.length);
  const sansCommentaires = texte.replace(JETONS, (m) => (m.startsWith("--") || m.startsWith("/*") ? blanc(m) : m));
  const squelette = texte.replace(JETONS, blanc); // mêmes positions, littéraux masqués
  const motSuivant = /\s*(\w*)/y;
  const sortie = [];
  let debut = 0, profondeur = 0;
  const couper = (fin) => { const instr = sansCommentaires.slice(debut, fin).trim(); if (instr) sortie.push(instr); };
  for (const m of squelette.matchAll(/;|\b(BEGIN|CASE|END)\b/gi)) {
    if (m[0] === ";") {
      if (profondeur > 0) continue;
      couper(m.index);
      debut = m.index + 1;
      profondeur = 0;
      continue;
    }
    const mot = m[1].toUpperCase();
    motSuivant.lastIndex = m.index + m[0].length;
    const suite = motSuivant.exec(squelette)[1].toUpperCase();
    if (mot === "BEGIN" && /^(|TRANSACTION|DEFERRED|IMMEDIATE|EXCLUSIVE)$/.test(suite)) continue;
    if (mot === "END" && suite === "TRANSACTION") continue;
    profondeur += mot === "END" ? -1 : 1;
  }
  couper(squelette.length);
  return sortie;
}

/** Façon de rejouer une instruction de migration sur la D1 de recette : créations rendues idempotentes, ajout de
 *  colonne seulement s'il manque, et toute autre instruction (données, suppression) laissée à « migrations apply ». */
export function rejeu(instr, colonnes) {
  let m;
  if ((m = instr.match(/^CREATE\s+(TABLE|(?:UNIQUE\s+)?INDEX|VIEW|TRIGGER)\s+(?:IF\s+NOT\s+EXISTS\s+)?/i)))
    return { action: "executer", sql: instr.replace(m[0], `CREATE ${m[1].toUpperCase().replace(/\s+/g, " ")} IF NOT EXISTS `), table: /^TABLE$/i.test(m[1]) ? (instr.slice(m[0].length).match(/^"?(\w+)/) || [])[1] : null };
  if ((m = instr.match(/^ALTER\s+TABLE\s+"?(\w+)"?\s+ADD\s+COLUMN\s+"?(\w+)"?/i)))
    return colonnes.has(`${m[1]}.${m[2]}`) ? { action: "deja" } : { action: "executer", sql: instr, colonne: `${m[1]}.${m[2]}` };
  return { action: "ignorer" };
}

/** Rejoue dans l'ordre les migrations du dépôt. Une migration qui ne se rejoue pas en entier arrête le rejeu avant sa
 *  première instruction : ni elle ni les suivantes ne sont entamées. « migrations apply » les reprend alors telles
 *  quelles, sans tomber sur une table ou une colonne déjà créée par un rejeu partiel. */
export async function rejouerMigrations(fichiers, { lireFichier, executer, lireColonnes }) {
  let colonnes = await lireColonnes();
  const inscrites = [], nonInscrites = [];
  for (const f of fichiers) {
    const liste = instructions(lireFichier(f));
    if (nonInscrites.length || liste.some((instr) => rejeu(instr, colonnes).action === "ignorer")) { nonInscrites.push(f); continue; }
    for (const instr of liste) {
      const r = rejeu(instr, colonnes);
      if (r.action === "deja") continue;
      await executer(r.sql + ";");
      if (r.table || r.colonne) colonnes = await lireColonnes();
    }
    inscrites.push(f);
  }
  return { inscrites, nonInscrites };
}

export const TAILLE_LOT = 90000;

/** Instructions qui recréent la cible à partir des objets et des lignes de la source. Avec parametres, une ligne dont
 *  l'instruction dépasserait TAILLE_LOT devient { sql, params } (requête paramétrée, envoyée seule). */
export function plan(objets, lignes, { parametres = false } = {}) {
  const tables = objets.filter((o) => o.type === "table");
  const instructions = [];
  for (const t of tables) instructions.push(t.sql + ";");
  for (const t of tables) {
    if (EXCLUES.test(t.name)) continue;
    for (const ligne of lignes[t.name] || []) {
      const colonnes = Object.keys(ligne);
      const tete = `INSERT INTO "${t.name}" (${colonnes.map((c) => `"${c}"`).join(",")})`;
      const texte = `${tete} VALUES (${colonnes.map((c) => litteral(ligne[c])).join(",")});`;
      if (parametres && texte.length > TAILLE_LOT) instructions.push({ sql: `${tete} VALUES (${colonnes.map(() => "?").join(",")})`, params: colonnes.map((c) => ligne[c] ?? null) });
      else instructions.push(texte);
    }
  }
  for (const o of objets.filter((x) => x.type !== "table")) instructions.push(o.sql + ";");
  return instructions;
}

/** Regroupe les instructions en lots de TAILLE_LOT caractères au plus ; une requête paramétrée forme un lot à elle seule. */
export function lots(instructions, taille = TAILLE_LOT) {
  const sortie = [];
  let courant = [], longueur = 0;
  for (const i of instructions) {
    if (typeof i !== "string") { if (courant.length) sortie.push(courant); sortie.push(i); courant = []; longueur = 0; continue; }
    if (courant.length && longueur + i.length + 1 > taille) { sortie.push(courant); courant = []; longueur = 0; }
    courant.push(i); longueur += i.length + 1;
  }
  if (courant.length) sortie.push(courant);
  return sortie;
}

function clientD1({ jeton, compte, appel = fetch }) {
  return async (base, sql, params) => {
    if (INTERDITES.has(base)) throw new Error("Base de production refusée.");
    const r = await appel(`https://api.cloudflare.com/client/v4/accounts/${compte}/d1/database/${base}/query`, {
      method: "POST", headers: { authorization: `Bearer ${jeton}`, "content-type": "application/json" }, body: JSON.stringify(params ? { sql, params } : { sql }),
    });
    const d = await r.json();
    if (!d.success) throw new Error(`D1 ${r.status} : ${JSON.stringify(d.errors).slice(0, 300)}`);
    return d.result.at(-1).results;
  };
}

export async function lire(requete, base, { sansLignes = false } = {}) {
  const objets = await requete(base, `SELECT type, name, tbl_name, sql FROM sqlite_master WHERE sql IS NOT NULL AND ${systeme()} ORDER BY rowid`);
  const lignes = {};
  for (const t of sansLignes ? [] : objets.filter((o) => o.type === "table")) {
    lignes[t.name] = [];
    // Ordre stable entre les pages : rowid, ou la clé primaire d'une table WITHOUT ROWID.
    const cle = /WITHOUT\s+ROWID/i.test(t.sql || "")
      ? (await requete(base, `SELECT name FROM pragma_table_info('${t.name.replaceAll("'", "''")}') WHERE pk > 0 ORDER BY pk`)).map((c) => `"${c.name}"`).join(", ")
      : "rowid";
    for (let decalage = 0; ; decalage += 500) {
      const lot = await requete(base, `SELECT * FROM "${t.name}" ORDER BY ${cle || "1"} LIMIT 500 OFFSET ${decalage}`);
      lignes[t.name].push(...lot);
      if (lot.length < 500) break;
    }
  }
  return { objets, lignes };
}

/** Schéma des objets propres à la recette (tables maquette_* et leurs index, vues et déclencheurs), ordre stable. */
export function structure(objets) {
  const rang = { table: 0, index: 1, trigger: 2, view: 3 };
  const propres = objets.filter((o) => /^maquette_/.test(o.tbl_name || o.name) || /^maquette_/.test(o.name))
    .sort((a, b) => (a.tbl_name || a.name).localeCompare(b.tbl_name || b.name) || rang[a.type] - rang[b.type] || a.name.localeCompare(b.name));
  // Seules des créations d'objets attendus, sur des noms simples, entrent dans le fichier versionné.
  for (const o of propres)
    if (!Object.hasOwn(rang, o.type) || !/^[A-Za-z0-9_]+$/.test(o.name) || !/^CREATE\s+(?:TABLE|(?:UNIQUE\s+)?INDEX|VIEW|TRIGGER)\b/i.test(String(o.sql).trim()))
      throw new Error(`Objet de structure inattendu : ${JSON.stringify(String(o.name).slice(0, 80))}`);
  return "-- Schéma D1 propre à la recette (tables maquette_*), généré par aligner-d1.mjs --structure. Ne pas modifier.\n" +
    propres.map((o) => o.sql.trim().replace(/\s+$/, "") + ";").join("\n\n") + "\n";
}

export async function exporterStructure({ jeton, compte, depuis = "preproduction", appel } = {}) {
  const base = { preproduction: SOURCE.id, recette: CIBLE.id }[depuis];
  if (!base) throw new Error("--structure attend preproduction ou recette.");
  const { objets } = await lire(clientD1({ jeton, compte, appel }), base, { sansLignes: true });
  return structure(objets);
}

export async function aligner({ jeton, compte, appliquer = false, appel } = {}) {
  if (SOURCE.id === CIBLE.id) throw new Error("Source et cible identiques.");
  const requete = clientD1({ jeton, compte, appel });
  const source = await lire(requete, SOURCE.id), cible = await lire(requete, CIBLE.id);
  const compter = (l) => Object.fromEntries(Object.entries(l).map(([t, v]) => [t, v.length]));
  const avant = { source: compter(source.lignes), cible: compter(cible.lignes) };
  const ecarts = Object.keys({ ...avant.source, ...avant.cible }).filter((t) => !EXCLUES.test(t) && avant.source[t] !== avant.cible[t]);
  if (!appliquer) return { ecarts, avant };

  const suppression = [...cible.objets].reverse().filter((o) => o.type === "table" || o.type === "view").map((o) => `DROP ${o.type === "view" ? "VIEW" : "TABLE"} IF EXISTS "${o.name}";`);
  await requete(CIBLE.id, "PRAGMA defer_foreign_keys = on;\n" + suppression.join("\n"));
  // Lots limités en taille : D1 refuse une requête de plus de 100 Ko (SQLITE_TOOBIG). Une ligne trop longue part seule,
  // en requête paramétrée.
  for (const lot of lots(plan(source.objets, source.lignes, { parametres: true }))) {
    if (lot.params) await requete(CIBLE.id, lot.sql, lot.params);
    else await requete(CIBLE.id, "PRAGMA defer_foreign_keys = on;\n" + lot.join("\n"));
  }

  // Migrations du dépôt absentes de la préproduction, puis suivi d1_migrations.
  const dossier = new URL("../migrations/", import.meta.url);
  // Migrations du dépôt seulement (worker/migrations), envoyées à la seule D1 de recette (CIBLE) : la production est refusée.
  const migrations = readdirSync(dossier).filter((f) => /^\d{4}_[a-z0-9_]+\.sql$/.test(f)).sort();
  const lireColonnes = async () => new Set((await requete(CIBLE.id, `SELECT m.name t, p.name c FROM sqlite_master m JOIN pragma_table_info(m.name) p WHERE m.type='table' AND ${systeme("m.")}`)).map((x) => `${x.t}.${x.c}`));
  const { inscrites, nonInscrites } = await rejouerMigrations(migrations, {
    lireFichier: (f) => readFileSync(new URL(f, dossier), "utf8"),
    executer: (sql) => requete(CIBLE.id, sql),
    lireColonnes,
  });
  // Le suivi d1_migrations, qui survit à la recréation des tables, est réécrit : il liste exactement les migrations
  // rejouées, et « migrations apply » reprendra à la première qui ne l'est pas.
  await requete(CIBLE.id, "CREATE TABLE IF NOT EXISTS d1_migrations(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL);\nDELETE FROM d1_migrations;" +
    (inscrites.length ? `\nINSERT INTO d1_migrations(name) VALUES ${inscrites.map((f) => `('${f}')`).join(",")};` : ""));
  const apres = compter((await lire(requete, CIBLE.id)).lignes);
  const restants = Object.keys(avant.source).filter((t) => !EXCLUES.test(t) && avant.source[t] !== apres[t]);
  return { ecarts, avant, apres, restants, migrations: inscrites.length, migrationsNonInscrites: nonInscrites };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const jeton = process.env.CLOUDFLARE_API_TOKEN, compte = process.env.CLOUDFLARE_ACCOUNT_ID;
  if (!jeton || !compte) throw new Error("CLOUDFLARE_API_TOKEN et CLOUDFLARE_ACCOUNT_ID sont requis.");
  const i = process.argv.indexOf("--structure");
  if (i >= 0) {
    const fichier = new URL("./d1-structure.sql", import.meta.url);
    writeFileSync(fichier, await exporterStructure({ jeton, compte, depuis: process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[i + 1] : "preproduction" }));
    console.log(JSON.stringify({ structure: fichier.pathname }));
    process.exit(0);
  }
  const r = await aligner({ jeton, compte, appliquer: process.argv.includes("--appliquer") });
  console.log(JSON.stringify({ ecarts: r.ecarts.map((t) => `${t} : préproduction ${r.avant.source[t] ?? "absente"}, recette ${r.avant.cible[t] ?? "absente"}`), restants: r.restants, migrations: r.migrations, migrationsNonInscrites: r.migrationsNonInscrites }, null, 1));
  if (r.restants?.length) process.exitCode = 1;
}
