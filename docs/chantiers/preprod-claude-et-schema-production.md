# Environnement de recette Claude et plan des transformations du schéma de production

**Statut : recette de référence en place (environnement) · plan finalisé, décisions 1 à 5 prises le 8 décembre, portage en production en cours (schéma).** Aucune migration de production n'est appliquée par ce document. La mise en production reste une décision du propriétaire.

Ce document accompagne la PR brouillon de refonte des profils, droits et offres (Kermic974/KermicLab#507). Chaque environnement a un responsable :
- **Préproduction** (Worker `kermiclab-lia-recette`) : Dot y itère librement.
- **Recette** (Worker `kermiclab-lia-recette-claude`) : Claude la construit depuis Git. C'est la référence testée et validée.
- **Production** : Claude la déploie, sur validation du propriétaire.

La recette lit la préproduction en lecture seule et ne bloque jamais Dot.

## 1. Environnement de recette

| Élément | Valeur |
|---|---|
| Worker | `kermiclab-lia-recette-claude` (sous-domaine workers.dev du compte, prévisualisations désactivées) |
| Contenu servi | La source versionnée de [`worker/recette/`](../../worker/recette/README.md) : dernière version de préproduction importée (tableau « Versions importées » du README), avec le correctif des évaluations (PC25, PC27) |
| IA | Comme en préproduction : le vrai modèle (liaison `LIA_REAL_AI`) seulement pour les comptes pilotes autorisés, simulé pour les autres |
| Autre mode disponible | L'application de production (`main`) : `worker/wrangler.preprod-claude.toml` et `worker/preprod/` (voir plus bas) |
| Base D1 | `kermiclab-lia-recette-claude`, alignée sur la migration 0018, avec le suivi `d1_migrations`. Elle contient les données fictives de la préproduction, sans les sessions. Le réalignement copie l'état courant de la D1 de préproduction, qui peut avoir de l'avance sur la version importée : c'est sans effet tant que les ajouts restent additifs |
| Paiement | Service Stripe propre à la recette (Worker `kermiclab-stripe-recette-claude`, sans URL publique), joint par la liaison `STRIPE_RECETTE`. Il utilise une sandbox Stripe dédiée à la recette, distincte de celle de la préproduction ; ses clés de test sont des secrets posés par le propriétaire ([README](../../worker/recette/README.md), section « Service Stripe de la recette ») |
| Stockage R2 | `kermiclab-preprod-claude` |
| Secrets | `LLM_SESSION_SECRET`, `COMPTES_LOCAUX_SECRET`, `BACKOFFICE_JETON` : valeurs aléatoires propres à la recette. Aucun secret de production n'est copié |
| Accès | Application Cloudflare Access réservée au propriétaire, plus un jeton de service pour les contrôles automatiques. Le point d'entrée revérifie l'hôte et l'identité Access sur chaque requête ; le jeton est vérifié par sa signature (correctif `acces-jeton-service.mjs`) |

### Construire et déployer la recette depuis Git

Voir [`worker/recette/README.md`](../../worker/recette/README.md). Les étapes :
1. Importer une version signalée par Dot (lecture seule, empreinte vérifiée).
2. Réappliquer les correctifs de recette non encore reportés en préproduction (`worker/recette/correctifs/`).
3. Construire le module pour l'hôte de la recette.
4. Aligner la D1 de recette sur la D1 de préproduction (structure et données fictives, sans les sessions).
5. Publier le module, puis rejouer la campagne de recette.

### Déployer l'application de production à la place

Depuis `worker/`, avec un jeton Cloudflare limité au compte (Workers Scripts, D1 et R2 en écriture) :

```sh
(cd .. && npm run build)
node preprod/preparer-site-preprod-claude.mjs https://<hôte de la recette>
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

Supprimer les Workers `kermiclab-lia-recette-claude` et `kermiclab-stripe-recette-claude`, la sandbox Stripe de la recette, l'application Access de la recette, la base D1 `kermiclab-lia-recette-claude` et le bucket `kermiclab-preprod-claude`. Révoquer ensuite le jeton d'API `kermiclab-preprod-claude`.

## 2. État du schéma : production, recette et préproduction

Relevé du 8 décembre 2026 à 6 h 40 UTC, structure seule, sans lecture de données de production :

- **Production** (`kermiclab-kpi`) : 56 tables, au niveau de la migration **0018** (comparaison du 6 décembre ; aucune migration n'a été ajoutée depuis dans `worker/migrations`).
- **Recette** (`kermiclab-lia-recette-claude`) : copie de la D1 de préproduction, remise au niveau des 18 migrations du dépôt. Sa table `d1_migrations` liste exactement ces 18 migrations (alignement du 7 décembre).
- **Préproduction de Dot** (`kermiclab-lia-recette`, version `fa738e25`) : **106 tables `maquette_*`**, 24 index et 2 vues ([`worker/recette/d1-structure.sql`](../../worker/recette/d1-structure.sql)). Le relevé est identique à celui de l'import de `fa738e25`. Il manque toujours à la préproduction les migrations 0017 et 0018, et elle n'a pas de table `d1_migrations` (écart signalé sur #507). Aucune de ces 106 tables n'existe en production.

## 3. Classement des 106 tables de la préproduction

Chaque table reçoit un seul verdict. Les 24 index suivent leur table. Une table créée par une version ultérieure de la préproduction est classée à l'import de cette version.

| Verdict | Nombre | Suite |
|---|---|---|
| Reprise en production | 18 tables et 1 vue (19 tables et 1 vue en production) | Migrations 0019 à 0028 (§ 4), chacune après sa condition d'entrée |
| Bloquée par une décision ou une ADR | 47 tables et 1 vue | Aucune migration avant la décision nommée |
| Sans migration | 41 tables | Outillage, démonstration, sandbox Stripe, ou besoin déjà couvert en production |

### 3.1 Tables reprises en production

| Table de préproduction | Table de production | Lot | Migration |
|---|---|---|---|
| `maquette_offres_recette`, `maquette_offres_relais`, `maquette_offres_usage` | `offres_comptes`, `offres_relais`, `offres_usage` et son détail `offres_usage_acteurs` | A, offres | 0023 |
| `maquette_foyers_coparents`, vue `maquette_foyers_liens` | `familles_coparents`, vue `familles_foyers_liens` | B, familles | 0022 |
| `maquette_famille_preferences`, `maquette_famille_controles` | `familles_preferences`, `familles_controles` | B | 0020 |
| `maquette_relectures` | `relectures_activites` | Relectures | 0019 |
| `maquette_recette_accords_professeurs` | `familles_accords_professeurs` | B | 0021 |
| `maquette_agendas`, `maquette_carnets_metiers` | `agendas`, `carnets_metiers` | D, suivi de l'élève | 0024 |
| `maquette_progres_notions` | `progres_notions` | D | 0025 |
| `maquette_programme_activites`, `maquette_programme_accords`, `maquette_programme_resultats`, `maquette_programme_ia_usage`, `maquette_recette_programmes_parents` | `programme_activites`, `programme_accords`, `programme_resultats`, `programme_ia_usage`, `programme_regles` | D | 0026 |
| `maquette_recette_professeurs_ia` | `professeurs_ia_choisis` | D | 0027 |
| `maquette_recette_progression_defis` | `progression_defis` | D | 0028 |

### 3.2 Tables bloquées par une décision ou une ADR

Les noms sont donnés sans leur préfixe (`maquette_` ou `maquette_recette_`).

| Tables | Rôle constaté | Bloquées par |
|---|---|---|
| `echanges_pedagogiques`, `fils_fe_messages` | Fils parent–professeur et famille–classe, avec le texte des messages | Lot C. AGENTS.md interdit le texte de message en D1. Depuis `d4d7b5db`, la préproduction ne les lit ni ne les écrit plus ; il en reste 25 lignes à purger en préproduction |
| `fils_fe_ressources` | Notion partagée dans un fil famille ou classe, sans texte | Lot C, avec les fils |
| `hum_*` (21 tables) | Messagerie entre personnes chiffrée par appareil : messages chiffrés, clés de fil enveloppées pour chaque appareil, rotation, pages coéditées, conseillers et votes, camarades, favoris, ressources | Lot C : ADR sur le chiffrement de bout en bout entre mineurs, l'approbation et la perte des appareils, la conservation et la modération |
| `signalements`, `signalements_audit`, `moderateurs` | Signalement d'un message, suivi, journal ; modérateurs désignés par l'empreinte de leur identité | Lot C : qui lit un message signalé quand les échanges sont chiffrés, et combien de temps le journal est gardé |
| `svt_parent_demandes`, `svt_parent_votes`, `svt_prof_option` | Activation de Lia dans un fil de groupe de l'exposé : demande de l'élève, vote de chaque parent, option du professeur | Lot C (fils de groupe) et ADR 0051 (exposé). L'accord par activité suivra la décision 4 |
| `agenda_prive`, `agenda_journal` | Journal privé et facultatif du temps d'utilisation, 90 jours visibles par le compte seul | Lot E : principe, consentement, conservation et effacement du suivi du temps des mineurs |
| `etablissements`, `etablissements_niveaux`, vue `classes_etablissements`, `solo_etablissements` | Établissements fictifs avec agrément simulé, classes par niveau, rattachement proposé d'un compte solo | Lot F : modèle et source des établissements (référentiel officiel, agrément réel) |
| `expose_web`, `expose_sources`, `expose_groupe_budget`, `expose_groupe_recu` | Recherche web de l'exposé de SVT par Brave Search | ADR 0051 (recherche web), au statut proposé |
| `lia_dictee_quota`, `lia_voix_quota`, `preferences_lia`, `lia_voix` | Dictée et voix de Lia : quotas quotidiens, choix de voix, de palette et d'images, jetons à usage unique | ADR des fournisseurs de voix, de transcription et d'images, hors de la liste d'AGENTS.md § 4 |
| `experiences` | Records des jeux (2048, cercle) | Décision : records locaux, comme aujourd'hui, ou en base |
| `prospects` | Choix d'un prospect sans compte | Décision : conserver ou non ces choix, et combien de temps |
| `privacy_requests`, `privacy_events` | Demande de suppression différée : délai de 7 jours, mode prioritaire, retrait de la demande | Lot G, nouveau : la production efface un compte immédiatement (`effacerCompteLocal`). Une suppression différée demande une ADR (délai, rétractation, information de la famille) |

### 3.3 Tables sans migration

| Tables (sans préfixe) | Raison |
|---|---|
| `lia_smoke`, `execution`, `lia_autorisations`, `rapprochement_stripe` | Outillage de recette : sonde du modèle réel, rapport d'exécution, droit pilote, rapprochement avec la sandbox Stripe |
| `admin_agent_revision` | Réglage d'administration des budgets d'un agent. En production, il relève du registre `worker/src/configuration.js` et de la table `reglages` (ADR 0026) |
| `finance_attribution`, `finance_benchmark`, `finance_cf` | Rapports financiers d'administration, calculés pour la préproduction |
| `ai_bench`, `video_benchmark`, `video_runs`, `video_temoins` | Bancs d'essai de fournisseurs d'IA hors AGENTS.md § 4 : outil de préproduction, à ne pas reporter dans `worker/src` |
| `privacy_fixtures`, `privacy_guard` | Fixture et verrou des essais de suppression |
| `progression_evenements` | Historique Démo amorcé par la préproduction (provenance `demo-amorcage`) |
| `carnet_traces`, `positionnements_metiers`, `orientation_personnelle`, `decisions_ia_demo` | Orientation et décisions amorcées pour la démonstration. Le parcours réel définira son propre stockage |
| `claire_examens`, `claire_fiche`, `cisse_carnet`, `histoires_foyers`, `histoires_membres` | Fiches de personnages et histoires de foyers de démonstration |
| `identites_familles`, `foyers_demographiques`, `enfants_hors_plateforme` | Cohorte fictive : noms de famille, composition des foyers, âge d'un enfant hors plateforme. Ces données dépassent le minimum autorisé en production (prénom ou surnom, tranche d'âge) |
| `foyer_parent_essai`, `foyer_parent_fiches`, `foyer_parent_notions` | Foyer générique de démonstration : fiches des enfants, notions, essai |
| `agenda_complements`, `agenda_previsions` | Créneaux et prévisionnel de classe amorcés pour la démonstration (`demo-amorcage`). Un prévisionnel de classe réel se concevra avec le lot D |
| `coupons`, `coupon_commandes`, `essais_enseignants`, `souscriptions_foyer`, `abonnements_cartes`, `transitions_stripe` | Paiements en sandbox Stripe. Le modèle de paiement de production suivra l'ADR Stripe (§ 5) |
| `cahiers_appels`, `cahiers_exemples`, `cahiers_exemples_v2` | Mes cahiers : la production a déjà son quota (`cahiers_llm_v2`, ADR 0022). Les cahiers d'exemple sont du contenu, à publier par le catalogue s'ils sont retenus |

## 4. Plan des migrations de production

Les règles de `worker/migrations/README.md` s'appliquent sans exception : des ajouts seulement, une migration par changement, et une compatibilité avec le Worker précédent, puisque le retour arrière ne restaure jamais la base. Chaque migration est reportée dans les schémas de référence `worker/schema*.sql` (test `tests/unit/migrations.test.mjs`).

Les numéros suivent l'ordre de livraison décidé par le propriétaire le 8 décembre, du plus sûr au plus large : les relectures, puis la famille, puis les offres et les quotas. Chaque lot fait l'objet d'une PR vers `main` avec sa migration. Il part désactivé par un réglage, est recetté sur le code porté, puis activé sur l'accord du propriétaire. Le numéro réel est attribué à la création du fichier (`npx wrangler d1 migrations create`). Les dix brouillons ci-dessous ont été exécutés deux fois de suite sur les schémas de référence de production, clés étrangères actives : ils créent 19 tables et 1 vue, la suppression d'un compte efface en cascade les lignes qui le désignent sans rendre de quota à un payeur, et les contraintes refusent les valeurs invalides.

| Ordre | Migration | Tables | Condition d'entrée | Jalon de #507 |
|---|---|---|---|---|
| 1 | `0019_relectures_activites.sql` | `relectures_activites` | Décision 5 prise le 8 décembre : parcours Famille et Professeur validés hors des écarts suivis à part — **livrée** (présente dans `worker/migrations/`, portée fermée par le réglage `RELECTURES_ACTIVITES_ACTIVES`) | S03 |
| 2 | `0020_familles_reglages.sql` | `familles_preferences`, `familles_controles` | Décision 5 prise le 8 décembre — **livrée** (présente dans `worker/migrations/`, portée fermée par les réglages `REGLAGES_ENFANT_ACTIFS` et `FAMILLE_RYTHMES_MINUTES`) | S03 |
| 3 | `0021_familles_accords_professeurs.sql` | `familles_accords_professeurs` | Décision 4 prise le 8 décembre (option B) ; PC05 rejoué sur le code porté | S01, S03 |
| 4 | `0022_familles_coparents.sql` | `familles_coparents`, vue `familles_foyers_liens` | Décision 3 prise le 8 décembre ; relecture juridique du texte `coparent-v1` | S03 |
| 5 | `0023_offres_comptes.sql` | `offres_comptes`, `offres_relais`, `offres_usage`, `offres_usage_acteurs` | Décisions 1 et 2 prises le 8 décembre ; ADR des quotas ; import des souscriptions actuelles comparé sur fixtures | S01, S02 |
| 6 | `0024_agendas_carnets.sql` | `agendas`, `carnets_metiers` | Périmètre de Mon Agenda et du carnet métiers confirmé, intitulés saisis traités (ci-dessous) | S03 et suivants |
| 7 | `0025_progres_notions.sql` | `progres_notions` | Niveaux du référentiel au-delà de la 3e | S03 et suivants |
| 8 | `0026_programmes.sql` | `programme_activites`, `programme_accords`, `programme_resultats`, `programme_ia_usage`, `programme_regles` | Programme d'activités validé ; quota d'IA du programme déclaré dans le registre de configuration | S03 et suivants |
| 9 | `0027_professeurs_ia_choisis.sql` | `professeurs_ia_choisis` | Agents limités à l'équipe professorale du référentiel (ADR 0047) | S03 et suivants |
| 10 | `0028_progression_defis.sql` | `progression_defis` | Nouvelle ADR : XP et résultat du Défi express côté serveur, alors que les ADR 0012 et 0018 les gardent dans le navigateur | S03 et suivants |

### Règles communes à chaque nouvelle table

1. **Suppression des comptes.** Chaque colonne qui désigne un compte porte `REFERENCES comptes_locaux(id) ON DELETE CASCADE`, avec un index pour que la cascade trouve ses lignes sans parcourir la table. La suppression explicite est aussi ajoutée au lot d'`effacerCompteLocal` (`worker/src/compte-local.js`), dans un module de domaine comme `instructionsEffacementFamille`, avec un test par table. Un parent supprimé n'efface pas le compte de son enfant : seules les lignes qui les relient disparaissent. La rupture d'un lien familial efface aussi les réglages et accords qui en dépendent.
2. **Registre des données.** Chaque table entre dans `REGISTRE` (`worker/src/donnees.js`) avec sa finalité, son contenu, sa catégorie de données et sa durée de conservation ; un test l'exige. Les tables alimentées par des requêtes portent `controle: true`.
3. **Paramètres.** Les quotas, bornes et listes appelés à évoluer (offres, niveaux, rythmes, durées, nombre d'essais) sont déclarés dans `worker/src/configuration.js` et vérifiés par le Worker. Une contrainte `CHECK` ne fige que des listes fermées, car une migration ne peut pas modifier une contrainte existante.
4. **Données sensibles.** Ni IP ni texte de message. Un jeton n'est gardé que sous forme d'empreinte. Un texte saisi (alias, intitulé de séance) a une longueur bornée, passe par la pseudonymisation et la modération avant écriture, et entre dans le contrôle de non-conservation.
5. **Pas de migration de données au déploiement.** Les tables naissent vides. Le passage des souscriptions et des rôles actuels (`souscriptions_changements`, `attributions_roles`) vers `offres_comptes` se fait par un import idempotent et rejouable, comparé sur fixtures en recette (S01), puis basculé par un réglage. L'ancien chemin reste lisible jusqu'à la validation.
6. **Retour arrière.** Chaque migration ne fait qu'ajouter : la version précédente du Worker ignore les nouvelles tables. L'étape 3 de la procédure le vérifie à chaque fois.

### 0019 : relectures des activités (premier lot)

**État au 8 décembre.** Portée dans le code de l'application : migration `worker/migrations/0019_relectures_activites.sql`, module `worker/src/relectures-activites.js`, routes `POST /api/famille/activites/{id}/relire` et `POST /api/professeur/activites/{id}/relire`, bouton « Marquer comme relu » dans les cartes d'activité, mention « relu par… » côté élève. Fermée par défaut par le réglage `RELECTURES_ACTIVITES_ACTIVES`, que le propriétaire active après la recette.
Fusionnée dans `main` le 8 décembre (PR #519). Correctifs suivant la relecture automatique de la PR : la suppression d'une classe efface les relectures de ses activités et celles du professeur pour ses élèves ; l'export du droit d'accès porte les relectures, ainsi que les activités et résultats de la famille, qu'il omettait aussi.

```sql
-- Accusé de relecture d'une activité par le parent ou le professeur. Aucun texte.
CREATE TABLE IF NOT EXISTS relectures_activites (
  origine TEXT NOT NULL CHECK (origine IN ('famille', 'professeur')),
  activite_id TEXT NOT NULL,
  eleve_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  auteur_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  revu_le TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (origine, activite_id, eleve_id, auteur_id)
);
CREATE INDEX IF NOT EXISTS relectures_activites_eleve ON relectures_activites(eleve_id);
CREATE INDEX IF NOT EXISTS relectures_activites_auteur ON relectures_activites(auteur_id);
```

- `activite_id` désigne une ligne de `familles_activites` ou de `professeurs_activites` selon `origine` : aucune clé étrangère n'est possible. La suppression d'une activité efface ses relectures dans le même lot, dans les modules famille et professeur.
- À ne pas confondre avec `relectures_humaines` (relecture des notions par des adultes, ADR 0039).
- **Registre.** Pseudonyme, jusqu'à la suppression de l'activité ou d'un compte.

### 0020 : réglages de l'enfant par le parent (deuxième lot)

**État au 8 décembre.** Portée dans le code de l'application : migration `worker/migrations/0020_familles_reglages.sql`, module `worker/src/familles-reglages.js`, routes `PUT /api/famille/enfants/{id}/preferences` et `PUT /api/famille/enfants/{id}/confort`, réglages de chaque enfant dans le tableau du parent, confort de lecture dans la situation de l'enfant (`GET /api/famille/moi`). Côté interface : section « Réglages de l'enfant » sous « Gérer le compte » (nom d'affichage, durée habituelle, façon de travailler ; taille du texte, contraste, animations, avec un aperçu), et confort appliqué à toute l'application quand l'enfant est connecté. Fermée par défaut par le réglage `REGLAGES_ENFANT_ACTIFS` ; durées proposées par `FAMILLE_RYTHMES_MINUTES` (10 à 30 minutes par défaut).

Deux écarts avec le brouillon ci-dessous, reportés dans la migration : `alias` accepte `NULL` (la préproduction admet un profil sans nom d'affichage, que la contrainte `NOT NULL` aurait refusé) et `ia` vaut 0 par défaut. L'autorisation des fonctionnalités IA, liée à l'offre de l'enfant en préproduction, arrive avec le lot des offres (0023) : un interrupteur sans effet aurait trompé le parent. Le bouton « Préparer une séance de N min » attend Mon Agenda (0024).

Fusionné dans `main` le 8 décembre (PR #526). Correctifs suivant la relecture automatique de la PR : l'export du droit d'accès d'un enfant porte aussi les activités données à toute sa famille, et celui d'un élève les activités de sa classe ; une panne réseau ne retire plus le confort de lecture de l'enfant (seule une réponse du serveur le change).

```sql
CREATE TABLE IF NOT EXISTS familles_preferences (
  parent_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  enfant_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL CHECK (revision >= 1),
  alias TEXT CHECK (alias IS NULL OR length(alias) BETWEEN 1 AND 30),
  rythme INTEGER NOT NULL CHECK (rythme > 0),
  mode TEXT NOT NULL CHECK (mode IN ('ensemble', 'autonome', 'alternance')),
  PRIMARY KEY (parent_id, enfant_id)
);
CREATE INDEX IF NOT EXISTS familles_preferences_enfant ON familles_preferences(enfant_id);

CREATE TABLE IF NOT EXISTS familles_controles (
  parent_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  enfant_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL CHECK (revision >= 1),
  texte TEXT NOT NULL CHECK (texte IN ('standard', 'agrandi', 'tres-grand')),
  contraste INTEGER NOT NULL CHECK (contraste IN (0, 1)),
  animations INTEGER NOT NULL CHECK (animations IN (0, 1)),
  ia INTEGER NOT NULL DEFAULT 0 CHECK (ia IN (0, 1)),
  modifie INTEGER NOT NULL,
  PRIMARY KEY (parent_id, enfant_id)
);
CREATE INDEX IF NOT EXISTS familles_controles_enfant ON familles_controles(enfant_id, modifie DESC);
```

- **Écarts.** Clés étrangères ajoutées. Le rythme, limité de 10 à 30 minutes dans la maquette, devient un paramètre du registre de configuration. L'alias suit les règles de `familles_liens.prenom` : prénom ou surnom, longueur bornée, modéré.
- **Registre.** `familles_preferences` : donnée minimale (alias). `familles_controles` : pseudonyme. Les deux sont gardées jusqu'à la rupture du lien ou la suppression d'un compte. **Effacement** : au détachement de l'enfant et à l'effacement d'un compte (cascade des clés étrangères et effacement explicite, comme pour les relectures) ; les deux tables figurent dans l'export du droit d'accès.

### 0021 : accords des parents aux rattachements professeur (lot B)

```sql
-- Décision d'un parent habilité sur le rattachement d'un professeur humain à son enfant.
CREATE TABLE IF NOT EXISTS familles_accords_professeurs (
  enfant_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  professeur_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  parent_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  decision TEXT NOT NULL CHECK (decision IN ('accepte', 'refuse')),
  decision_le TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (enfant_id, professeur_id, parent_id)
);
CREATE INDEX IF NOT EXISTS familles_accords_professeurs_professeur ON familles_accords_professeurs(professeur_id);
CREATE INDEX IF NOT EXISTS familles_accords_professeurs_parent ON familles_accords_professeurs(parent_id);
```

- **Écarts.** La colonne `origine` (amorçage de démonstration ou recette) disparaît. Les clés étrangères, absentes en préproduction, sont ajoutées.
- **Décision 4 (option B, retenue le 8 décembre).** L'accord ne conditionne que le contact individuel. Les travaux communs de la classe arrivent sans accord, ce qui règle PC05, et un élève sans parent sur la plateforme reste joignable par sa classe.
- **Registre.** Pseudonyme, jusqu'au retrait de l'accord ou la suppression d'un compte.

### 0022 : second parent (lot B)

```sql
-- Second parent rattaché à un enfant, avec la version du consentement qu'il a donné.
CREATE TABLE IF NOT EXISTS familles_coparents (
  enfant_id TEXT PRIMARY KEY NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  parent_reference TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  parent_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  consentement_version TEXT NOT NULL CHECK (length(consentement_version) > 0),
  lie_le TEXT NOT NULL DEFAULT (date('now')),
  CHECK (parent_reference <> parent_id)
);
CREATE INDEX IF NOT EXISTS familles_coparents_parent ON familles_coparents(parent_id);
CREATE INDEX IF NOT EXISTS familles_coparents_reference ON familles_coparents(parent_reference);

-- Liens d'un enfant avec ses parents : le parent de référence (familles_liens) et le second parent consenti.
CREATE VIEW IF NOT EXISTS familles_foyers_liens AS
  SELECT enfant_id, parent_id, prenom, tranche_age, consentement_version, lie_le, recherche_web FROM familles_liens
  UNION ALL
  SELECT f.enfant_id, c.parent_id, f.prenom, f.tranche_age, c.consentement_version, c.lie_le, 0
  FROM familles_coparents c
  JOIN familles_liens f ON f.enfant_id = c.enfant_id AND f.parent_id = c.parent_reference
  WHERE length(f.consentement_version) > 0;
```

- **Écarts.** Les clés étrangères, absentes en préproduction, sont ajoutées. La version acceptée (`coparent-v1`, décision 3) est vérifiée par le Worker : un nouveau texte n'exige pas de migration, mais un nouveau consentement.
- **Règles reprises de la recette.** Le second parent est en lecture seule (refus `foyer-relecture-seule`). Il n'hérite pas de la recherche web, qui garde son consentement distinct (migration 0015). Il voit les deux origines des travaux, école et famille (PC15, à corriger par Dot avant la validation).
- **Registre.** Pseudonyme, jusqu'à la suppression de l'un des trois comptes ou la rupture du lien. **Effacement** : ajout à `instructionsEffacementFamille`.

### 0023 : offres des comptes (lot A)

```sql
-- Offre de chaque compte local. Le devis en attente ne garde que l'empreinte de son jeton.
CREATE TABLE IF NOT EXISTS offres_comptes (
  compte_id TEXT PRIMARY KEY NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0),
  offre TEXT,
  cycle TEXT CHECK (cycle IS NULL OR cycle IN ('mensuel', 'annuel')),
  enfants_supplementaires INTEGER NOT NULL DEFAULT 0 CHECK (enfants_supplementaires >= 0),
  attente_jeton_hash TEXT,
  attente_expire INTEGER,
  attente_devis TEXT CHECK (attente_devis IS NULL OR json_valid(attente_devis)),
  modifie_le TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK ((attente_jeton_hash IS NULL AND attente_expire IS NULL AND attente_devis IS NULL)
      OR (attente_jeton_hash IS NOT NULL AND attente_expire IS NOT NULL AND attente_devis IS NOT NULL))
);

-- Quota délégué par un parent ou un enseignant à un enfant.
CREATE TABLE IF NOT EXISTS offres_relais (
  compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  enfant_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  perimetre TEXT NOT NULL CHECK (perimetre IN ('parent', 'enseignant')),
  quota INTEGER NOT NULL CHECK (typeof(quota) = 'integer' AND quota >= 1),
  PRIMARY KEY (compte_id, enfant_id, perimetre),
  CHECK (compte_id <> enfant_id)
);
CREATE INDEX IF NOT EXISTS offres_relais_enfant ON offres_relais(enfant_id, perimetre);

-- Messages à Lia consommés par compte payeur, périmètre et mois civil de La Réunion : le compteur du quota.
-- Supprimer le compte qui a écrit ne rend pas de quota au payeur.
CREATE TABLE IF NOT EXISTS offres_usage (
  compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  perimetre TEXT NOT NULL CHECK (perimetre IN ('solo', 'parent', 'enseignant')),
  periode TEXT NOT NULL CHECK (periode GLOB '[0-9][0-9][0-9][0-9]-0[1-9]' OR periode GLOB '[0-9][0-9][0-9][0-9]-1[0-2]'),
  utilise INTEGER NOT NULL CHECK (typeof(utilise) = 'integer' AND utilise > 0),
  PRIMARY KEY (compte_id, perimetre, periode)
);

-- Détail du compteur par compte qui a écrit, affiché au payeur. Il disparaît avec ce compte.
CREATE TABLE IF NOT EXISTS offres_usage_acteurs (
  compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  perimetre TEXT NOT NULL CHECK (perimetre IN ('solo', 'parent', 'enseignant')),
  periode TEXT NOT NULL CHECK (periode GLOB '[0-9][0-9][0-9][0-9]-0[1-9]' OR periode GLOB '[0-9][0-9][0-9][0-9]-1[0-2]'),
  acteur_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  utilise INTEGER NOT NULL CHECK (typeof(utilise) = 'integer' AND utilise > 0),
  PRIMARY KEY (compte_id, perimetre, periode, acteur_id)
);
CREATE INDEX IF NOT EXISTS offres_usage_acteurs_acteur ON offres_usage_acteurs(acteur_id);
```

- **Écarts avec la préproduction.** Le forfait, stocké en JSON en préproduction, devient trois colonnes (`offre`, `cycle`, `enfants_supplementaires`). La liste des offres, les prix et les plafonds restent dans le registre de configuration (décision 1). La borne de maquette `quota BETWEEN 1 AND 5000` cède la place au plafond de l'offre. La période suit la décision 2 : mois civil à l'heure de La Réunion, de `01` à `12`. Le compteur de la préproduction est séparé en deux : le total du payeur (`offres_usage`), qui fait foi pour le quota, et le détail par compte qui a écrit (`offres_usage_acteurs`), affiché au payeur. Le Worker incrémente les deux dans le même lot. Le cycle hebdomadaire est écarté (décision 1, option A).
- **Registre.** Les quatre tables sont pseudonymes, avec `controle: true`. `offres_comptes` et `offres_relais` sont gardées jusqu'à la suppression du compte. `offres_usage` et `offres_usage_acteurs` ne gardent que le mois en cours et le précédent ; le cron quotidien purge le reste.
- **Effacement.** Nouveau module `instructionsEffacementOffres` : lignes où le compte est payeur ou enfant d'un relais, et, dans le détail, lignes où il a écrit. Le total du payeur reste : supprimer un enfant ne rend pas de quota.

### 0024 : Mon Agenda et carnet métiers (lot D)

```sql
CREATE TABLE IF NOT EXISTS agendas (
  compte_id TEXT PRIMARY KEY NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL CHECK (revision >= 1),
  document TEXT NOT NULL CHECK (json_valid(document)),
  modifie_le TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS carnets_metiers (
  compte_id TEXT PRIMARY KEY NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL CHECK (revision >= 1),
  document TEXT NOT NULL CHECK (json_valid(document)),
  modifie_le TEXT NOT NULL DEFAULT (datetime('now'))
);
```

- **Écarts.** `json_valid` est ajouté à l'agenda, et la clé étrangère au carnet.
- **Intitulés saisis.** Le document de l'agenda contient des intitulés tapés par l'élève (90 caractères au plus). Ils passent par la pseudonymisation avant écriture, et le Worker borne la taille du document. À trancher au moment du lot : garder ces intitulés, ou les limiter à des choix fermés.
- **Registre.** Donnée minimale, jusqu'à la suppression du compte.

### 0025 : progression par notion (lot D)

```sql
CREATE TABLE IF NOT EXISTS progres_notions (
  compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  notion_id TEXT NOT NULL,
  niveau TEXT NOT NULL CHECK (length(niveau) > 0),
  score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
  ouvert_le TEXT NOT NULL DEFAULT (datetime('now')),
  valide_le TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (compte_id, notion_id)
);
```

- **Écart.** La contrainte de maquette `niveau = '3e'` disparaît : le Worker vérifie le niveau contre le référentiel des notions.
- La table existante `progres` tient la progression des profils `eleves` des comptes famille ; `progres_notions` tient celle des comptes locaux. Même finalité, comptes différents : à rapprocher si les deux modèles de compte fusionnent.
- **Registre.** Pseudonyme, jusqu'à la suppression du compte.

### 0026 : programmes d'activités (lot D)

```sql
CREATE TABLE IF NOT EXISTS programme_activites (
  id TEXT PRIMARY KEY NOT NULL,
  compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  origine TEXT NOT NULL CHECK (origine IN ('parent', 'professeur')),
  notion TEXT NOT NULL,
  jour TEXT NOT NULL,
  heure TEXT NOT NULL,
  minutes INTEGER NOT NULL CHECK (minutes > 0),
  ia INTEGER NOT NULL CHECK (ia IN (0, 1))
);
CREATE INDEX IF NOT EXISTS programme_activites_compte ON programme_activites(compte_id, jour);

CREATE TABLE IF NOT EXISTS programme_accords (
  compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  activite TEXT NOT NULL,
  persona TEXT NOT NULL CHECK (persona IN ('parent', 'professeur')),
  accord INTEGER NOT NULL CHECK (accord IN (0, 1)),
  PRIMARY KEY (compte_id, activite, persona)
);

CREATE TABLE IF NOT EXISTS programme_resultats (
  compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  notion TEXT NOT NULL,
  prepare INTEGER NOT NULL DEFAULT 0 CHECK (prepare IN (0, 1)),
  essais INTEGER NOT NULL DEFAULT 0 CHECK (essais >= 0),
  meilleur INTEGER CHECK (meilleur IS NULL OR meilleur >= 0),
  PRIMARY KEY (compte_id, notion)
);

CREATE TABLE IF NOT EXISTS programme_ia_usage (
  compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  jour TEXT NOT NULL,
  nb INTEGER NOT NULL CHECK (nb >= 1),
  PRIMARY KEY (compte_id, jour)
);

CREATE TABLE IF NOT EXISTS programme_regles (
  parent_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  enfant_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL CHECK (revision >= 1),
  regles TEXT NOT NULL CHECK (json_valid(regles) AND json_type(regles) = 'array'),
  PRIMARY KEY (parent_id, enfant_id)
);
CREATE INDEX IF NOT EXISTS programme_regles_enfant ON programme_regles(enfant_id);
```

- **Écarts.** Les bornes de maquette (durée de 5 à 45 minutes, 20 essais, meilleur résultat sur 3, 3 appels d'IA par jour) passent dans le registre de configuration. `maquette_recette_programmes_parents` devient `programme_regles`.
- **Registre.** Pseudonyme, jusqu'à la suppression du compte. `programme_ia_usage` est un compteur quotidien, purgé après 48 heures comme `equipe_llm_v2`.

### 0027 : professeurs IA choisis (lot D)

```sql
CREATE TABLE IF NOT EXISTS professeurs_ia_choisis (
  enfant_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  agent TEXT NOT NULL,
  ajoute_par TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  origine TEXT NOT NULL CHECK (origine IN ('parent', 'enfant')),
  motif TEXT NOT NULL CHECK (motif IN ('soutien', 'interet', 'choix')),
  date_ajout TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (enfant_id, agent)
);
CREATE INDEX IF NOT EXISTS professeurs_ia_choisis_ajoute_par ON professeurs_ia_choisis(ajoute_par);
```

- **Écart.** La colonne `simulation` (démonstration) disparaît. Le Worker n'accepte que les agents de l'équipe professorale du référentiel (ADR 0047).
- **Registre.** Pseudonyme, jusqu'au retrait du choix ou la suppression d'un compte.

### 0028 : résultat du Défi express (lot D, après ADR)

```sql
CREATE TABLE IF NOT EXISTS progression_defis (
  compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  jour TEXT NOT NULL,
  notion TEXT NOT NULL,
  score INTEGER NOT NULL CHECK (score >= 0),
  total INTEGER NOT NULL CHECK (total >= 1),
  xp INTEGER NOT NULL CHECK (xp >= 0),
  PRIMARY KEY (compte_id, jour),
  CHECK (score <= total)
);
```

- **Écarts.** La colonne `theme` disparaît, car le thème se déduit de la notion. Les règles de la préproduction (5 questions, 5 XP par bonne réponse) passent dans le Worker et `docs/gamification.md`, pour que les changer n'exige pas de migration.
- **Garde-fous.** Un résultat ponctuel ne devient pas une maîtrise, et les records de jeu ne deviennent pas de l'XP.
- **Registre.** Pseudonyme ; la durée de conservation est fixée par l'ADR.

### Procédure pour chaque migration

1. Écrire la migration et la reporter dans le schéma de référence. Ajouter la table au registre des données et à l'effacement des comptes. Faire passer `npm run ci`.
2. L'appliquer sur la D1 de recette (`wrangler d1 migrations apply kermiclab-lia-recette-claude --remote -c wrangler.preprod-claude.toml`), déployer, puis rejouer la recette du jalon. L'alignement de la D1 de recette rejoue ensuite cette migration comme les autres.
3. Tester le retour arrière : redéployer la version précédente du Worker sur le schéma migré, puis vérifier les parcours existants.
4. Avant la production : noter le signet D1 Time Travel de `kermiclab-kpi` (`wrangler d1 time-travel info kermiclab-kpi`), puis laisser le job « Déploiement Cloudflare » appliquer la migration après la fusion validée par le propriétaire.
5. Après le déploiement : vérifier le schéma (structure seule) et la présence de la migration dans `d1_migrations`.

## 5. Décisions attendues du propriétaire

Les cinq décisions qui ouvrent les migrations 0019 à 0023 ont été prises le 8 décembre : le propriétaire a retenu les options recommandées de la [fiche de décisions](decisions-mise-en-production-refonte.md). Le chemin d'un correctif, de la préproduction à la recette puis à la production, suit la [procédure de promotion](promotion-preprod-recette-production.md).

**Décisions qui ouvrent les migrations reprises (§ 3.1)**
- [x] Décision 1 : grille des offres de la préproduction, en mensuel et en annuel (option A, 0023).
- [x] Décision 2 : un message à Lia par unité, par mois civil à l'heure de La Réunion, avec le plafond par session de l'ADR 0016 (option A, 0023). L'ADR des deux niveaux reste à écrire.
- [x] Décision 3 : texte de la préproduction, relu juridiquement puis figé en `coparent-v1` (option A, 0022). La relecture reste à faire.
- [x] Décision 4 : accord parental exigé pour le contact individuel seulement (option B, 0021, PC05).
- [x] Décision 5 : parcours Famille et Professeur validés sur la recette de `fa738e25`, hors des écarts PC15, PC05 et FER1 (option A, 0019, 0020).
- [ ] Périmètre du lot D : intitulés saisis de Mon Agenda, carnet métiers, programmes et professeurs IA (0024 à 0027).
- [ ] ADR : XP et résultat du Défi express côté serveur (0028).

**Décisions qui débloquent les tables du § 3.2**
- [ ] ADR : messagerie entre personnes chiffrée par appareil, et modération des signalements alors que les messages sont chiffrés (lot C, 30 tables). Elle tranche aussi le stockage des échanges pédagogiques, dont le texte est interdit en D1 aujourd'hui.
- [ ] Suivi du temps d'utilisation des mineurs côté serveur : principe, consentement, conservation et effacement (lot E).
- [ ] Établissements : modèle et source des données, référentiel officiel et agrément (lot F).
- [ ] ADR 0051 : recherche web de l'exposé et ses domaines initiaux.
- [ ] ADR des fournisseurs de voix, de transcription et d'images de Lia.
- [ ] Records de jeux : locaux ou en base.
- [ ] Prospects sans compte : conserver ou non leurs choix, et combien de temps.
- [ ] Suppression différée des comptes (lot G) : ADR sur le délai, la rétractation et l'information de la famille.

**Autres décisions**
- [ ] Paiement : ADR Stripe avant toute table de paiement en production. Les sandbox distinctes de la préproduction et de la recette sont en place depuis le 7 décembre (consigne du propriétaire du 6 décembre).
- [ ] Jeton AI Gateway de la préproduction : dédié (recommandé) ou celui de production.
- [ ] Bancs d'essai IA de la préproduction, hors de la liste des modèles d'AGENTS.md : ADR avant tout usage. Ils appellent les modèles directement par la liaison IA et AI Gateway, sans `appelerWorkersAI` ni `appelerClaude` ; ce code reste un outil de préproduction.
  - Génération vidéo (nuit du 6 décembre) : xAI, Runway, Lightricks, Google Vertex AI (Veo) et Kling, facturés à la seconde.
  - Campagne hors vidéo (7 décembre, version non annoncée `097bb2b5`) : Gemini Flash Lite et Flash TTS, Qwen, Moondream, Flux, Deepgram Aura et Nova, Whisper.
