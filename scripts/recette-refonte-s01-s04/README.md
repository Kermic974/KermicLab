# Banc isolé de démarrage S01–S04
Node ≥ 22.13, sans installation ni configuration distante :
`node --test scripts/recette-refonte-s01-s04/recette.test.mjs`

Cas fictifs et SQLite en mémoire. Ce dossier ne fait pas partie du Worker ; aucun service externe, aucun secret requis, aucune écriture à distance. Le rapport est un comparatif entre S00 (préprod observée) et les comportements témoins locaux, non une validation de livraison.

- S01 : règles, ambiguïtés et idempotence locale ; préparer un adaptateur à partir des sources fiables (rôles explicites, liens, offres) puis éprouver la migration D1 additive sur copie isolée.
- S02 : réserve SQLite, période UTC, simulation de panne, consentement et concurrence sur une instance. Reste la concurrence multi-instance D1, la gestion des réservations expirées, l’adaptateur des compteurs effectifs et le suivi de coût fournisseur séparé.
- S03 : rendu isolé et cloisonnement des préférences en mémoire ; relier Mon compte/Famille/Classes, faire le parcours d’accord et vérifier mobile/clavier avec des sessions de recette.
- S04 : aperçu, attribution fictive, révision et restauration en mémoire ; relier aux contrôles et au journal persistants, sans usurper de session. La restauration ne porte que sur la configuration Harness de ce banc.

PC05 expose deux règles candidates pour la réception d’un devoir (avec ou sans responsable), la messagerie reste soumise au consentement. Pas de changement de règle active. PC02 et les non-régressions live restent à rejouer dans la recette dédiée.

Ne lancer aucune promotion à partir du seul résultat de ce banc.
