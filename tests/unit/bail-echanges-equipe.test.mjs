import { test } from "node:test";
import assert from "node:assert/strict";
import { creerD1Complet } from "../helpers/d1-complet.mjs";
import { DUREE_BAIL_EQUIPE_S, libererEchangeEquipe, reserverEchangeEquipe } from "../../worker/src/equipe-llm.js";

const COMPTE = "lia:recette";
const DEBUT = Date.parse("2026-12-04T22:00:00Z");
const fin = DEBUT + 1000 * DUREE_BAIL_EQUIPE_S;
const lire = ({ DB }, jour) => DB.sqlite.prepare("SELECT echanges, en_cours, bail_id FROM equipe_llm_v2 WHERE compte_id = ? AND jour = ?").get(COMPTE, jour);

test("un seul bail concurrent ; une interruption n'empêche pas la reprise après trois minutes", async () => {
  const env = { DB: creerD1Complet() };
  const reservations = await Promise.all(Array.from({ length: 5 }, () => reserverEchangeEquipe(env, COMPTE, 2, DEBUT)));
  const actives = reservations.filter(Boolean);
  assert.equal(actives.length, 1);
  const a = actives[0];
  assert.equal(a.echanges, 1);
  assert.equal(await reserverEchangeEquipe(env, COMPTE, 2, fin - 1), null);
  const b = await reserverEchangeEquipe(env, COMPTE, 2, fin);
  assert.equal(b.echanges, 2);
  assert.notEqual(a.bail, b.bail);
  await libererEchangeEquipe(env, COMPTE, a);
  assert.equal(lire(env, b.jour).bail_id, b.bail, "l'ancien appel ne libère pas le nouveau");
  assert.equal(await reserverEchangeEquipe(env, COMPTE, 2, fin * 2 - DEBUT), null, "pas de dépassement du plafond même après expiration");
  await libererEchangeEquipe(env, COMPTE, b);
  assert.equal(lire(env, b.jour).en_cours, 0);
  assert.equal(lire(env, b.jour).echanges, 2);
});

test("une libération tardive ne touche pas le bail du jour UTC suivant", async () => {
  const env = { DB: creerD1Complet() };
  const a = await reserverEchangeEquipe(env, COMPTE, 2, Date.parse("2026-12-04T23:59:59Z"));
  const b = await reserverEchangeEquipe(env, COMPTE, 2, Date.parse("2026-12-05T00:00:01Z"));
  await libererEchangeEquipe(env, COMPTE, a);
  assert.equal(lire(env, a.jour).en_cours, 0);
  assert.equal(lire(env, b.jour).bail_id, b.bail);
  assert.equal(b.echanges, 1);
});

test("un verrou de l'ancien Worker n'est pas repris sans échéance connue", async () => {
  const env = { DB: creerD1Complet() };
  env.DB.sqlite.prepare("INSERT INTO equipe_llm_v2 (compte_id, jour, echanges, en_cours, expire_a) VALUES (?, ?, 1, 1, ?)").run(COMPTE, "2026-12-04", Math.floor(DEBUT / 1000) + 172800);
  assert.equal(await reserverEchangeEquipe(env, COMPTE, 2, fin), null);
  assert.equal(lire(env, "2026-12-04").echanges, 1);
  const lendemain = await reserverEchangeEquipe(env, COMPTE, 2, Date.parse("2026-12-05T00:01:00Z"));
  assert.equal(lendemain.echanges, 1);
});
