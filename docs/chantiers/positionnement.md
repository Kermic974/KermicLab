# Chantier : tests de positionnement

**Niveau actuel : 1 (livré et fusionné ; validation juridique des conditions d’utilisation en attente avant l’annonce de la synchronisation)** — décision : [ADR 0048](../decisions/0048-tests-de-positionnement-donnees-locales.md).

## Ce qui existe

| Élément | Où |
|---|---|
| Modèle de données local, ciblage, moteur en étapes, classement, plan en sessions | `web/positionnement.js` |
| Banque publiée (477 notions, 2 896 exercices, 51 disciplines, 1 131 métiers) | `scripts/lib/positionnement-banque.mjs` → `dist/positionnement.json` |
| Demande « Me positionner … » et repérage de la cible dans le chat | `worker/src/positionnement-cible.js`, `worker/src/index.js` |
| Questions IA en complément (quota `POSITIONNEMENT_GENERATIONS_JOUR`) | `/api/defi` avec `usage: "positionnement"` |
| Écran (configurateur, questions, carte), « Mon cap », historique | `web/app.js`, `web/index.html` (`#positionnement`, `#mon-cap`, `#bloc-positionnement`) |
| Synchronisation chiffrée sur consentement | `clesAEnvoyer()` dans `web/app.js`, ADR 0024 |

## Prochaines étapes

- Validation juridique des conditions d'utilisation `cgu-donnees-v1` (mineurs) avant d'annoncer la synchronisation.
- Rattacher les questions aux MicroSkills du référentiel (S4) pour un positionnement plus fin que la notion.
- Positionnement d'une classe par le professeur (résultats agrégés, sans données nominatives côté serveur).
- Questions IA relues : file de relecture des questions générées les plus utilisées.
