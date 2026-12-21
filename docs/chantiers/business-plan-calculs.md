# Lab Business Plan · cohérence du prévisionnel à 36 mois

Correctif de la version 1.0.1, livré par la PR #549 fusionnée le 19 décembre 2026. Le moteur reste un modèle pédagogique et non un plan comptable réel.

| Incohérence de la V30 | Règle de la version corrigée |
| --- | --- |
| M0 cumulait une activité théorique et un solde d'ouverture déjà net du financement et de l'investissement | M0 est réservé au démarrage : ouverture = trésorerie initiale, variation = financements − investissement − stock. Les ventes, le résultat et les échéances commencent à M1. |
| Un décalage d'encaissement revenait à une facture de M0 (y compris répétée sous un délai de 120 jours) | Les échéances sont réparties entre deux mois de 30 jours, à partir des factures effectives de M1. À 15 jours, la moitié de M1 arrive en M1 et la moitié en M2 ; à 120 jours, rien n'est encaissé avant M5. |
| La capacité n'écrêtait pas les ventes | Le plafond s'applique au volume servi. Les ventes projetées et leurs coûts directs viennent du catalogue et du mix. Les hausses de demande restantes n'augmentent pas le volume vendu au-delà du plafond. |
| Un métier sans prévisionnel dédié réutilisait le café | Utiliser le gabarit Services pour les métiers concernés, l'accompagner d'un volume et d'une capacité adaptés au profil de départ, et conserver ses propres offres. Les paramètres restent indicatifs et modifiables. |
| TVA des offres ignorée, crédits de TVA perdus, impôt simulé absent du cash | TVA des ventes au mix produit et TVA d'achat au taux global des coûts directs. Crédit reporté à l'échéance suivante. Par convention pédagogique, TVA sur facturation et impôt payé le mois simulé ; aucun calendrier fiscal réel ni remboursement automatique de crédit. |
| Un GO à 1 € avait la même présentation qu'une réserve robuste | Sous deux mois de frais fixes, afficher « GO fragile » sans confondre ce seuil pédagogique avec les objectifs de l'utilisateur. |
| La commande de Trésorerie exportait quelques indicateurs unitaires | Exporter M0 à M36, les flux et les soldes calculés à partir des mêmes données que l'écran. |

Les délais sont une approximation linéaire et le stock initial n'est pas un simulateur de réapprovisionnement. Les sommes de TVA non versées et les factures restant à régler après M36 ne sont pas assimilées à des mouvements à M36. L'aperçu du constructeur de scénarios est indicatif, distinct de la projection appliquée. Les variantes déjà sauvegardées ne sont pas migrées et doivent être rejouées avant toute comparaison.

Tests : `node --test tests/e2e/business-plan-calculs.test.mjs`, puis recette du labo intégré. Le test vérifie les identités de flux de M0 à M36, le plafonnement, les délais de 15 à 120 jours, le changement de métier, le GO fragile et l'export.
