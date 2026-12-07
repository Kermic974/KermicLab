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

async function lire(requete, base, { sansLignes = false } = {}) {
  const objets = await requete(base, `SELECT type, name, tbl_name, sql FROM sqlite_master WHERE sql IS NOT NULL AND ${systeme()} ORDER BY rowid`);
  const lignes = {};
  for (const t of sansLignes ? [] : objets.filter((o) => o.type === "table")) {
    lignes[t.name] = [];
    for (let decalage = 0; ; decalage += 500) {
      const lot = await requete(base, `SELECT * FROM "${t.name}" LIMIT 500 OFFSET ${decalage}`);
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
  const colonnes = new Set((await requete(CIBLE.id, `SELECT m.name t, p.name c FROM sqlite_master m JOIN pragma_table_info(m.name) p WHERE m.type='table' AND ${systeme("m.")}`)).map((x) => `${x.t}.${x.c}`));
  const tables = new Set([...colonnes].map((x) => x.split(".")[0]));
  for (const f of migrations) {
    for (const instr of readFileSync(new URL(f, dossier), "utf8").replace(/--[^\n]*/g, "").split(";").map((x) => x.trim()).filter(Boolean)) {
      const ajout = instr.match(/^ALTER TABLE (\w+) ADD COLUMN (\w+)/i);
      const creation = instr.match(/^CREATE TABLE IF NOT EXISTS (\w+)/i);
      if ((ajout && tables.has(ajout[1]) && !colonnes.has(`${ajout[1]}.${ajout[2]}`)) || (creation && !tables.has(creation[1]))) await requete(CIBLE.id, instr + ";");
    }
  }
  await requete(CIBLE.id, "CREATE TABLE IF NOT EXISTS d1_migrations(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL);\n" +
    `INSERT OR IGNORE INTO d1_migrations(name) VALUES ${migrations.map((f) => `('${f}')`).join(",")};`);
  const apres = compter((await lire(requete, CIBLE.id)).lignes);
  const restants = Object.keys(avant.source).filter((t) => !EXCLUES.test(t) && avant.source[t] !== apres[t]);
  return { ecarts, avant, apres, restants, migrations: migrations.length };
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
  console.log(JSON.stringify({ ecarts: r.ecarts.map((t) => `${t} : préproduction ${r.avant.source[t] ?? "absente"}, recette ${r.avant.cible[t] ?? "absente"}`), restants: r.restants, migrations: r.migrations }, null, 1));
  if (r.restants?.length) process.exitCode = 1;
}
