# Préproduction « Claude » et plan des transformations du schéma de production

**Statut : livré pour la recette (environnement) · plan en revue (schéma).** Aucune migration de production n'est appliquée par ce document. La mise en production reste une décision du propriétaire.

Ce document accompagne la PR brouillon de refonte des profils, droits et offres (Kermic974/KermicLab#507), construite avec Dot. Dot livre la recette ; Claude contrôle la recette, gère les PR en coédition et tient cet environnement de comparaison.

## 1. Environnement de recette livré

| Élément | Valeur |
|---|---|
| Adresse | `https://kermiclab-lia-recette-claude.kermic.workers.dev` |
| Contenu servi | **La maquette de recette de Dot** (`/recette/personas`, `/maquette-parcours`), recopiée depuis le Worker `kermiclab-lia-recette`. Seul l'hôte attendu par son contrôle d'accès change. Version de Dot du 2026-12-06 à 10:19 (`30085a59`), avec le correctif des évaluations (PC25, PC27) |
| IA | Comme dans la recette de Dot : le vrai modèle (liaison `LIA_REAL_AI`, AI Gateway `kermiclab-dialogue-final-20261204`) seulement pour les comptes pilotes autorisés, simulé pour les autres |
| Autre mode disponible | L'application de production (`main`) : `worker/wrangler.preprod-claude.toml` et `worker/preprod/` (voir plus bas). Déployé et validé le 2026-12-06, puis remplacé par la maquette à la demande du propriétaire |
| Base D1 | `kermiclab-lia-recette-claude`, alignée sur la migration 0018, avec le suivi `d1_migrations`. Elle contient les données fictives de la recette de Dot, sans les sessions |
| Stockage R2 | `kermiclab-preprod-claude` |
| Secrets | `LLM_SESSION_SECRET`, `COMPTES_LOCAUX_SECRET`, `BACKOFFICE_JETON` : valeurs aléatoires de préproduction. Aucun secret de production n'est copié |
| Accès | Application Cloudflare Access « KermicLab Lia — préprod Claude », réservée au propriétaire. Le point d'entrée revérifie aussi l'hôte et l'identité Access sur **chaque** requête, pages du site comprises |
| Prévisualisations | Désactivées |

### Recopier une nouvelle version de la maquette de Dot

La source de la maquette n'est pas dans le dépôt (demandée sur #507). En attendant, la recopie passe par l'API Cloudflare, et le correctif des évaluations (PC25, PC27) s'applique avec `node worker/preprod/corriger-maquette-evaluations.mjs <module> <module corrigé>` avant la publication, tant qu'il n'est pas reporté dans la source : lire le module `recette.mjs` de `kermiclab-lia-recette`, remplacer `"kermiclab-lia-recette.kermic.workers.dev"` par `"kermiclab-lia-recette-claude.kermic.workers.dev"` (une seule occurrence attendue), puis le publier sur `kermiclab-lia-recette-claude` avec les liaisons `DB` (D1 de préproduction Claude) et `LIA_REAL_AI`, en gardant les secrets (`keep_bindings: ["secret_text"]`). Avant de publier, vérifier que la D1 de préproduction contient toutes les colonnes de la D1 de Dot.

### Déployer l'application de production à la place

Depuis `worker/`, avec un jeton Cloudflare limité au compte (Workers Scripts, D1 et R2 en écriture) :

```sh
(cd .. && npm run build)
node preprod/preparer-site-preprod-claude.mjs https://kermiclab-lia-recette-claude.kermic.workers.dev
npx wrangler d1 migrations apply kermiclab-lia-recette-claude --remote -c wrangler.preprod-claude.toml
npx wrangler deploy -c wrangler.preprod-claude.toml
```

Le site est embarqué dans le Worker (`preprod/generated/site.js`, ignoré par Git) et décodé une seule fois par fichier, avec le décodeur natif. La raison : l'envoi des fichiers statiques Workers utilise un jeton propre à l'envoi, qu'un proxy réécrivant l'en-tête `Authorization` remplace. `preprod/site-statique.js` reprend les règles Cloudflare Pages du dépôt : `_headers` (la CSP de production, sans l'API de production), `_redirects`, `chemin.html`, `chemin/index.html`, et le repli sur `/index.html`.

### Limites connues

- **Fonctions IA basées sur Claude (mode application de production)** : il faut le secret `AI_GATEWAY_TOKEN`, que seul le propriétaire peut saisir (tableau de bord du Worker, *Settings → Add variable → Secret*). Sans lui, seules les fonctions Workers AI (Llama) répondent.
- **Comptes (mode application de production)** : l'application de production n'a pas le sélecteur de comptes fictifs de la maquette. On y crée un compte.
- **Recherche Web** : le mode `pilote-lumni` est actif, mais sans compte pilote ni jeton Brave. Aucune recherche n'aboutit.

### Recette connectée

Le cahier des 38 tests connectés de la PR 507 y a été joué le 2026-12-06 : 21 tests P0 réussis sur 21, deux échecs et quatre parcours bloqués en P1 et P2. Voir le [rapport](../recette/pr-507/tests-connectes-claude-2026-12-06.md).

### Retrait

Supprimer le Worker `kermiclab-lia-recette-claude`, l'application Access « KermicLab Lia — préprod Claude », la base D1 `kermiclab-lia-recette-claude` et le bucket `kermiclab-preprod-claude`. Révoquer ensuite le jeton d'API `kermiclab-preprod-claude`.

## 2. État du schéma : production et recette

Comparaison de structure faite le 2026-12-06, sans lecture de données de production :

- La production (`kermiclab-kpi`) a 56 tables et est à la migration **0018**.
- La recette de Dot (`kermiclab-lia-recette`) a les 55 autres tables de production à l'identique, **mais il lui manque 0017 et 0018**, et elle n'a pas de table `d1_migrations` (écart signalé sur #507). La préproduction Claude a été réalignée.
- La recette ajoute **19 tables `maquette_*`**, 5 index et 1 vue. Ce sont les besoins de données de la refonte. Aucune n'existe en production.

## 3. Classement des structures de recette

| Table de recette | Rôle constaté | Décision proposée |
|---|---|---|
| `maquette_lia_smoke`, `maquette_recette_execution`, `maquette_lia_autorisations` | Outillage de recette (sonde du modèle réel, rapport d'exécution, droit pilote) | **Ne pas migrer** |
| `maquette_offres_recette` | Forfait choisi par compte, devis en attente (jeton haché, échéance) | **Lot A**, table `offres_comptes` |
| `maquette_offres_relais` | Quota délégué par un parent ou un enseignant à un enfant | **Lot A**, table `offres_relais` |
| `maquette_offres_usage` | Consommation par compte, périmètre, période et acteur | **Lot A**, table `offres_usage` |
| `maquette_foyers_coparents` + vue `maquette_foyers_liens` | Second parent rattaché, avec consentement versionné | **Lot B**, table `familles_coparents` et vue `familles_foyers_liens` |
| `maquette_famille_preferences`, `maquette_famille_controles` | Réglages d'un enfant par le parent (alias, rythme, mode, accessibilité, IA) | **Lot B**, tables `familles_preferences` et `familles_controles` |
| `maquette_echanges_pedagogiques` | Fil parent et professeur sur un enfant, **avec le texte du message** | **Lot C, bloqué** : contraire à AGENTS.md (« ni texte de message dans D1 »). Arbitrage requis |
| `maquette_relectures` | Accusé de relecture d'une activité par le parent ou le professeur | **Lot C**, table `relectures_activites` |
| `maquette_agendas`, `maquette_carnets_metiers` | Documents JSON versionnés par compte | **Lot D**, tables `agendas` et `carnets_metiers` |
| `maquette_progres_notions` | Progression par notion. La contrainte limite `niveau` à « 3e » (maquette) | **Lot D**, table `progres_notions` avec la liste des niveaux du référentiel |
| `maquette_programme_activites`, `maquette_programme_accords`, `maquette_programme_resultats`, `maquette_programme_ia_usage` | Programme d'activités proposé par le parent ou le professeur, accords et résultats | **Lot D**, préfixe `programme_` |
| `maquette_experiences` | Records des jeux (2048, cercle) | **Lot D**, à confirmer : la progression des jeux est aujourd'hui locale |

## 4. Plan des migrations de production

Les règles de `worker/migrations/README.md` s'appliquent sans exception : des ajouts seulement, une migration par changement, et une compatibilité avec le Worker précédent puisque le retour arrière ne restaure jamais la base. Chaque migration est reportée dans les schémas de référence `worker/schema*.sql` (test `tests/unit/migrations.test.mjs`).

| Ordre | Migration | Contenu | Jalon de #507 | Condition d'entrée |
|---|---|---|---|---|
| 1 | `0019_offres_comptes.sql` | `offres_comptes`, `offres_relais`, `offres_usage` et leurs index | S01 et S02 | Règles d'offres de S01 validées ; unité et remise à zéro des quotas arbitrées (S02) |
| 2 | `0020_familles_foyers.sql` | `familles_coparents` et la vue `familles_foyers_liens` | S03 | Texte de consentement du second parent validé (version citée dans `consentement_version`) |
| 3 | `0021_familles_reglages.sql` | `familles_preferences`, `familles_controles` et leurs index | S03 | Parcours Famille validé |
| 4 | `0022_relectures_activites.sql` | `relectures_activites` | S03 | Parcours Prof validé |
| 5 | `0023_suivi_eleve.sql` | `agendas`, `carnets_metiers`, `progres_notions`, `programme_*` | S03 et suivants | Périmètre confirmé lot par lot ; aucune donnée de jeu non validée |
| — | Échanges pédagogiques | Aucune migration tant que le stockage du texte n'est pas arbitré | — | ADR : stockage local et chiffré, ou conservation courte, ou contenu hors D1 |

### Corrections obligatoires par rapport aux tables de recette

1. **Suppression des comptes.** Plusieurs tables de recette n'ont pas de clé étrangère vers `comptes_locaux` (`offres_*`, `familles_*`, `carnets_metiers`, coparents). En production, chaque colonne d'identifiant de compte doit avoir `REFERENCES comptes_locaux(id) ON DELETE CASCADE`. La suppression de compte côté Worker doit être étendue et testée pour chaque nouvelle table (droit à l'effacement des mineurs).
2. **Contraintes de maquette** : remplacer `niveau = '3e'` par la liste des niveaux et revoir les bornes fixées pour la recette (`nb BETWEEN 1 AND 3`, `quota BETWEEN 1 AND 5000`) avec les valeurs du plan d'offres.
3. **Données sensibles** : ne garder que l'empreinte des jetons de devis (déjà le cas), sans IP ni texte libre. L'alias d'enfant (`alias`) relève des mêmes règles que `familles_liens.prenom`.
4. **Pas de migration de données au moment du déploiement.** Les tables naissent vides. Le passage des souscriptions et rôles actuels vers `offres_comptes` se fait par un import idempotent et rejouable, comparé sur fixtures en préproduction (S01), puis basculé par un réglage. L'ancien chemin reste lisible jusqu'à la validation.

### Procédure pour chaque migration

1. Écrire la migration et la reporter dans le schéma de référence. Faire passer `npm run ci`.
2. L'appliquer sur la préproduction Claude (`wrangler d1 migrations apply kermiclab-lia-recette-claude --remote -c wrangler.preprod-claude.toml`), déployer, puis rejouer la recette du jalon.
3. Tester le retour arrière : redéployer la version précédente du Worker sur le schéma migré, puis vérifier les parcours existants.
4. Avant la production : noter le signet D1 Time Travel de `kermiclab-kpi` (`wrangler d1 time-travel info kermiclab-kpi`), puis laisser le job « Déploiement Cloudflare » appliquer la migration après la fusion validée par le propriétaire.
5. Après le déploiement : vérifier le schéma (structure seule) et la présence de la migration dans `d1_migrations`.

## 5. Décisions attendues du propriétaire

- [ ] Stockage des échanges pédagogiques entre parent et professeur (texte en D1 interdit aujourd'hui).
- [ ] Unité, période et remise à zéro des quotas d'offres (S02), avant la migration 0019.
- [ ] Version du consentement du second parent, avant la migration 0020.
- [ ] Les records de jeux (`maquette_experiences`) restent-ils locaux ?
- [ ] Jeton AI Gateway de la préproduction : dédié (recommandé) ou celui de production.
