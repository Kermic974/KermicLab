# À petits pas · Pilotage KermicLab

Ce registre n'est pas le carnet personnel. Aucun import, aucune lecture de son stockage local,
aucune synchronisation des comptes élèves, du carnet ou de la télémétrie. Le build du
labo affiche un lien sans référent uniquement lorsque `KERMICLAB_PILOTAGE_URL` est configurée.
Le clic ouvre l’espace séparé ; aucune donnée du navigateur n’accompagne le lien.
Renoncer au lien est réversible : retirer la variable, sans supprimer les données projet.

## Droits et traces

- D1 dédiée à la recette. Ne jamais substituer une base de comptes, de tâches personnelles ou de production.
- Chaque acteur a une clé longue et aléatoire distincte, côté serveur (`PILOTAGE_DOT`,
  `PILOTAGE_CODEX`, `PILOTAGE_ARBITRAGE`). Ne pas utiliser la clé d’administration générale.
  Désactiver/remplacer séparément les clés. Ne pas les mettre dans un dépôt, un lien, un prompt
  ou une variable publique. L’interface ne conserve la clé qu’en mémoire, jusqu’à fermeture/actualisation de la page.
- Arbitrage crée et voit toutes les étapes ; chaque acteur lit et modifie uniquement ses étapes.
  Arbitrage peut créer sa propre étape de validation. Les rôles viennent de la clé, jamais du corps de requête.
- Un compteur de révision empêche l’écrasement concurrent. Le même événement rejoué ne
  produit pas de doublon. Une clôture demande un lien de preuve admissible, dont
  la pertinence demeure à vérifier par l’arbitrage. Ni lecture ni validation automatique du lien.
- Les titres et preuves doivent rester des références projet, sans nom d’élève ni données privées.
- L’API ne permet pas de lancer des travaux ou de déclencher un déploiement.

## Contrat API

Requêtes `Authorization: Bearer …`, au domaine dédié uniquement.
`GET /api/etapes` renvoie les étapes visibles par l’acteur.
`POST /api/etapes` (arbitrage) accepte `{id,titre,domaine,acteur}`.
`POST /api/progression` accepte `{id,evenement,revision,statut,preuve?}`, où
`revision` vient du dernier GET et `evenement` est un UUID déterminé par l’appelant et conservé pour tout rejeu de la même action.
Un statut terminé exige la preuve. Retenter après un 409 nécessite une relecture et un nouvel arbitrage,
jamais un écrasement silencieux. Pas de connecteur Dot/Codex automatique livré avec cette première version.

## Mise en recette et validation

1. Utiliser uniquement une D1 de recette dédiée. La configuration versionnée contient
   un identifiant fictif pour les essais locaux, aucune route et aucune prévisualisation publique.
2. Appliquer la migration à cette base, créer les trois secrets par acteur et préparer
   l’accès privé de recette sans élargir les droits du compte Cloudflare ni du dépôt.
3. Construire la recette d’À petits pas avec une URL HTTPS autorisée
   (`pilotage-recette.kermiclab.online` ou l’hôte Workers dédié). Une URL
   `http://127.0.0.1:<port>` est acceptée pour un essai local.
4. Depuis le labo rendu, ouvrir le lien, créer une étape attribuée à Dot, la relire comme Dot,
   vérifier qu’elle reste invisible à Codex, la terminer avec un lien de preuve,
   puis vérifier la vue arbitrage, la persistance et l’intégrité du carnet personnel.
5. Le branchement de production requiert une décision séparée, une base distincte et une revue
   de l’authentification, des limites, de la rotation et de la remise sécurisée des clés d’acteur.

Référence Cloudflare : [requêtes préparées D1](https://developers.cloudflare.com/d1/worker-api/prepared-statements/).
