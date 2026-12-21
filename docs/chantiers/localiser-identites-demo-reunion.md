# Localiser les identités de démo à La Réunion

**Statut : proposition fusionnée (PR #522, 19 décembre 2026).** La PR qui a porté cette proposition ne contenait ni migration, ni données d’utilisateurs, ni exécution sur un environnement ; le manifeste et le lot pilote restent à préparer avant toute écriture en préproduction. La cible est la préproduction, uniquement pour des personas attestés fictifs. L’application publique et la recette de référence en cours ne changent pas.

## Objectif et périmètre

Ancrer les histoires et la vitrine à La Réunion avec des identités d’affichage naturelles et variées. Des noms comme **Payet**, **Waro** ou **Boyer** servent de pistes éditoriales, pas d’affectations automatiques. Ne pas déduire une origine, une religion, une commune ou un rôle à partir d’un patronyme ; varier les histoires et les compositions de foyer sans associer un nom à un stéréotype.

- Changer uniquement les libellés de personnes et, si nécessaire, le libellé d’affichage du foyer. Garder les prénoms de récit quand ils aident à suivre l’histoire.
- Préserver les identifiants de compte et de foyer, les slugs techniques, les identifiants de connexion, les sessions, les liens familiaux/scolaires, les consentements, l’historique, les messages et toutes les références Stripe. Aucun remplacement global de chaînes.
- Le schéma versionné [de la recette](../../worker/recette/d1-structure.sql) documente `maquette_recette_identites_familles(compte_id, nom_famille, nom_affiche, type)`. C’est un point de départ pour cartographier les lectures ; ce n’est ni une attestation du schéma actif en préproduction, ni la preuve que chaque écran le lit. Vérifier également les projections des fiches de foyer et les intitulés d’affichage codés en dur ; traiter les écarts dans des changements ciblés.
- Les documents, captures et verdicts de recette historiques restent intacts. Pour les futurs supports de démonstration, utiliser le nouveau libellé une fois validé et expliciter que les personnes sont fictives.

## Manifeste interne à préparer avant le lot pilote

| Champ | Règle |
| --- | --- |
| `persona_ref` et `foyer_ref` | Références fictives existantes vérifiées, uniques et stables ; aucune correspondance fondée uniquement sur le nom |
| `nom_affiche_attendu` | Valeur constatée au moment du dry-run ; condition stricte de l’écriture |
| `nom_affiche_cible`, `nom_famille_cible` | Valeurs relues, accents inclus ; un foyer ne doit pas obligatoirement partager un seul nom |
| `surfaces_concernees` | Annuaire, profil, famille, classe et autres vues qui affichent réellement le libellé |
| `preuve_demo` | Référence à une fixture ou au registre des comptes de démonstration ; absent ou ambigu = exclusion |

Conserver le manifeste réalisé dans l’espace de travail privé, pas dans Git. Dans Git, ne conserver que des exemples fictifs, des compteurs et les verdicts de contrôle expurgés. Ne pas exporter de coordonnées, de textes de conversations, de jetons ni de références de paiements.

## Déroulé et recette

1. **Inventorier en lecture seule** le Worker `kermiclab-preprod` et vérifier son binding D1 contre la référence attendue. Refuser toute cible inconnue, tout Worker de recette/production et toute correspondance multiple. Limiter le premier lot à deux foyers de démo approuvés.
2. **Produire un dry-run** : compter lignes proposées, ignorées, inattendues et collisions d’affichage plausibles. Relever les écrans où le libellé est calculé ou dénormalisé. Faire relire le lot ; ne provisionner, supprimer ou fusionner aucun compte.
3. **Après validation explicite du lot**, préparer le delta et son inverse. Faire les écritures atomiquement par foyer si le mécanisme le permet, avec conditions sur l’identifiant stable et la valeur d’origine ; si la condition ne correspond plus, arrêter et revoir le lot plutôt que d’écraser. Un second passage ne doit rien modifier. Ne pas démarrer de synchronisation automatique vers la recette en cours.
4. **Jouer les vérifications** : nouveaux libellés dans le sélecteur, la fiche de compte, Famille et Classe ; reconnexion inchangée ; mêmes membres, rôles, rattachements, consentements et volumes d’historique. Vérifier l’affichage mobile et des homonymes, et la non-régression des liens directs. Comparer les compteurs avant/après sans lire les messages.
5. **Retour arrière** : conserver le delta inverse jusqu’à la fin de la recette ; inverser uniquement les lignes du lot dont la valeur actuelle correspond exactement à la valeur appliquée. En cas d’écart, arrêter l’inversion pour examen et ne pas modifier les références techniques. Rejouer les contrôles du point 4. Étendre ensuite par lots après validation du pilote.

## Critères d’acceptation du lot pilote

- Zéro compte créé/supprimé, zéro identifiant ou rattachement changé ; aucune écriture hors préproduction.
- 100 % des personas du lot attestés fictifs et retrouvés par leur référence stable, sans ambiguïté.
- Affichage cohérent sur les écrans évalués ; aucun écart de connexion, d’accès ou d’historique.
- Dry-run, test d’idempotence et procédure d’annulation vérifiés ; lot élargi seulement après arbitrage.
