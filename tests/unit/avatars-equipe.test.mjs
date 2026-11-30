// Avatars vectoriels de l'équipe professorale (ADR 0046) : les SVG du dépôt sont exactement ceux du générateur.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROFESSEURS, avatarSvg } from "../../scripts/generer-avatars-equipe.mjs";

test("22 professeurs, identifiants uniques", () => {
  assert.equal(PROFESSEURS.length, 22);
  assert.equal(new Set(PROFESSEURS.map((p) => p.id)).size, 22);
});

test("chaque avatar est à jour, léger, accessible et sans ressource externe", () => {
  for (const p of PROFESSEURS) {
    const fichier = readFileSync(new URL(`../../web/equipe/${p.id}.svg`, import.meta.url), "utf8");
    assert.equal(fichier, avatarSvg(p), `${p.id}.svg : relancer node scripts/generer-avatars-equipe.mjs`);
    assert.ok(Buffer.byteLength(fichier) < 8000, `${p.id}.svg trop lourd`);
    assert.match(fichier, /<title id="titre-[^"]+">[^<]+<\/title>/);
    assert.doesNotMatch(fichier, /href|<script|url\((?!#)/i);
  }
});
