# À petits pas : préparer le tri assisté

Suite du chantier IA contextuelle #451 et du parcours idée → action. Base initiale : tête candidate de #531. Ne modifie pas #531, ne rend pas le labo connecté et n'ajoute pas de route active. La numérotation proposée 2.5.0 à 2.5.3 suit la 2.4.7.

Statut : lot 2.5.0 livré par la PR #532 fusionnée le 19 décembre 2026 (`worker/src/petits-pas-tri.js`, `tests/unit/petits-pas-tri.test.mjs`) : contrat pur, garde-fous et scénario fictif, sans réseau ni stockage. Lots 2.5.1 à 2.5.3 à venir ; le labo reste local, aucune route active.

| Lot | Livraison | Validation |
| --- | --- | --- |
| 2.5.0 | Contrat pur, garde-fous et scénario fictif | Aucun réseau, aucun stockage, aucune écriture automatique |
| 2.5.1 | Adaptateur Worker derrière configuration éteinte par défaut, appel au profil léger existant | Session valide, droit IA et accès adulte explicite, accord par requête, quotas et panne avec repli |
| 2.5.2 | Relecture des catégories puis validation locale ; laisser en idée, créer ou rattacher après choix | Aucune action automatique ; annulation possible ; mode local intact |
| 2.5.3 | Revue de confidentialité, coûts, mobile, hors ligne et recette distincte | Conditions de conservation fournisseur vérifiées ; approbation avant données réelles ou prod |

Le bouton actuel « Préparer le tri » reste local. L’option IA sera distincte : l’utilisateur rédige de courts résumés non sensibles pour les idées qu’il choisit, relit la sélection exacte puis donne son accord sur ce seul envoi. Le contrat n’accepte ni identifiants locaux, profil, agenda, capture brute, bilans ni appréciation d’un état de santé. Ne pas traiter des propos sensibles à distance. Le consentement ne dispense pas de contrôler les accès, la rétention et la confidentialité. L’écran ne doit pas promettre qu’un résumé est anonyme.

La route réservée à l’application connectée devra garder le HTML autonome sans réseau, sans clé dans le navigateur, et réutiliser le Worker, les réglages `PETITS_PAS_IA_ACTIF`, le profil léger `MODELE_PETITS_PAS_HAIKU` après vérification et le routage serveur déjà disponible. Pas de nouveau fournisseur. Pas de texte dans les journaux, le cache ou la télémétrie ; les seules métriques envisagées sont agrégées. Pas de diagnostic ni de recommandation clinique. En cas d’échec, proposer le tri local sans renvoyer le contenu au fournisseur. Les sorties validées sont des catégories, pas des ordres et jamais du HTML.

Le premier lot n’effectue aucun appel à un modèle. Les données de test sont fictives. Les modèles et le bouton réel restent à raccorder et à recetter dans les lots suivants.
