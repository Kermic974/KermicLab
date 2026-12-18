import { test } from "node:test";
import assert from "node:assert/strict";
import { TAILLE_LOT, instructions, lire, lots, plan, rejeu, rejouerMigrations, structure } from "../../worker/recette/aligner-d1.mjs";

// Alignement de la D1 de recette (worker/recette/README.md) : lots sous la limite de taille de D1.
test("les instructions sont regroupées en lots sous la limite, une ligne trop longue part seule en requête paramétrée", () => {
  const objets = [{ type: "table", name: "t", sql: "CREATE TABLE t (id INTEGER, doc TEXT)" }];
  const lignes = { t: [{ id: 1, doc: "x".repeat(10) }, { id: 2, doc: "é'".repeat(TAILLE_LOT) }, ...Array.from({ length: 3000 }, (_, i) => ({ id: i + 3, doc: "y".repeat(100) }))] };
  const instructions = plan(objets, lignes, { parametres: true });
  const grosse = instructions.find((i) => typeof i !== "string");
  assert.deepEqual(grosse.params[0], 2);
  assert.equal(grosse.sql, 'INSERT INTO "t" ("id","doc") VALUES (?,?)');
  const l = lots(instructions);
  for (const lot of l) if (Array.isArray(lot)) assert.ok(lot.join("\n").length <= TAILLE_LOT);
  assert.equal(l.flat().length, instructions.length, "aucune instruction perdue");
  assert.ok(plan(objets, lignes).every((i) => typeof i === "string"), "sans parametres, le plan reste textuel");
});

test("la structure versionnée n'accepte que des créations d'objets attendus, sur des noms simples", () => {
  const table = { type: "table", name: "maquette_t", tbl_name: "maquette_t", sql: "CREATE TABLE maquette_t (id INTEGER)" };
  assert.match(structure([table]), /CREATE TABLE maquette_t \(id INTEGER\);/);
  assert.throws(() => structure([{ ...table, sql: "DROP TABLE maquette_t" }]), /inattendu/);
  assert.throws(() => structure([{ ...table, name: "maquette_t\"; --" }]), /inattendu/);
  assert.throws(() => structure([{ ...table, type: "autre" }]), /inattendu/);
});

test("le rejeu des migrations garde les déclencheurs entiers et rend les créations idempotentes", () => {
  const texte = "-- commentaire\nCREATE TABLE t (id INTEGER);\nCREATE INDEX i ON t(id);\nCREATE TRIGGER g BEFORE DELETE ON t BEGIN SELECT RAISE(ABORT, 'non'); END;\nALTER TABLE t ADD COLUMN c TEXT;\nUPDATE t SET c = 'x';";
  const instr = instructions(texte);
  assert.equal(instr.length, 5);
  assert.match(instr[2], /^CREATE TRIGGER g .*END$/s);
  assert.equal(rejeu(instr[0], new Set()).sql, "CREATE TABLE IF NOT EXISTS t (id INTEGER)");
  assert.equal(rejeu(instr[0], new Set()).table, "t");
  assert.equal(rejeu(instr[1], new Set()).sql, "CREATE INDEX IF NOT EXISTS i ON t(id)");
  assert.match(rejeu(instr[2], new Set()).sql, /^CREATE TRIGGER IF NOT EXISTS g /);
  assert.equal(rejeu(instr[3], new Set(["t.c"])).action, "deja");
  assert.equal(rejeu(instr[3], new Set()).colonne, "t.c");
  assert.equal(rejeu(instr[4], new Set()).action, "ignorer", "une instruction de données n'est pas rejouée : la migration reste non inscrite");
});

test("le découpage ne se laisse tromper ni par CASE … END, ni par un littéral, ni par un commentaire, ni par une transaction", () => {
  const declencheur = "CREATE TRIGGER g AFTER UPDATE ON t BEGIN UPDATE u SET v = CASE WHEN new.a THEN 1 ELSE 0 END; DELETE FROM w; END";
  assert.deepEqual(instructions(declencheur + ";\nUPDATE t SET a = CASE b WHEN 1 THEN 'x' END;"), [declencheur, "UPDATE t SET a = CASE b WHEN 1 THEN 'x' END"]);
  assert.deepEqual(instructions("INSERT INTO t VALUES ('a; end -- b', \"case\");\n/* bloc ; END */ DELETE FROM t;"), ["INSERT INTO t VALUES ('a; end -- b', \"case\")", "DELETE FROM t"]);
  assert.deepEqual(instructions("BEGIN TRANSACTION;\nCREATE TABLE t (id INTEGER);\nCOMMIT;"), ["BEGIN TRANSACTION", "CREATE TABLE t (id INTEGER)", "COMMIT"]);
});

test("le rejeu s'arrête avant une migration qui ne se rejoue pas en entier : ni elle ni les suivantes ne sont entamées", async () => {
  const fichiers = {
    "0001_a.sql": "CREATE TABLE a (id INTEGER);",
    "0002_b.sql": "CREATE TABLE b (id INTEGER);\nUPDATE a SET id = 1;",
    "0003_c.sql": "ALTER TABLE a ADD COLUMN c TEXT;",
  };
  const executees = [];
  const r = await rejouerMigrations(Object.keys(fichiers), { lireFichier: (f) => fichiers[f], executer: async (sql) => executees.push(sql), lireColonnes: async () => new Set() });
  assert.deepEqual(r, { inscrites: ["0001_a.sql"], nonInscrites: ["0002_b.sql", "0003_c.sql"] });
  assert.deepEqual(executees, ["CREATE TABLE IF NOT EXISTS a (id INTEGER);"], "aucune instruction de 0002 ni de 0003");
});

test("la copie lit chaque table dans un ordre stable entre les pages", async () => {
  const vues = [];
  const requete = async (base, sql) => {
    vues.push(sql);
    if (sql.startsWith("SELECT type, name")) return [{ type: "table", name: "a", tbl_name: "a", sql: "CREATE TABLE a (id INTEGER)" }, { type: "table", name: "b", tbl_name: "b", sql: "CREATE TABLE b (k TEXT PRIMARY KEY, v TEXT) WITHOUT ROWID" }];
    if (sql.startsWith("SELECT name FROM pragma_table_info")) return [{ name: "k" }];
    return [];
  };
  await lire(requete, "base");
  assert.ok(vues.some((q) => /FROM "a" ORDER BY rowid LIMIT 500 OFFSET 0/.test(q)));
  assert.ok(vues.some((q) => /FROM "b" ORDER BY "k" LIMIT 500 OFFSET 0/.test(q)));
});
