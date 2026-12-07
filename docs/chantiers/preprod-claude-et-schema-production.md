# Environnement de recette Claude et plan des transformations du schéma de production

**Statut : recette de référence en place (environnement) · plan en revue (schéma).** Aucune migration de production n'est appliquée par ce document. La mise en production reste une décision du propriétaire.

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

## 2. État du schéma : production et recette

Comparaison de structure faite le 2026-12-06, sans lecture de données de production :

- La production (`kermiclab-kpi`) a 56 tables et est à la migration **0018**.
- La recette de Dot (`kermiclab-lia-recette`) a les 55 autres tables de production à l'identique, **mais il lui manque 0017 et 0018**, et elle n'a pas de table `d1_migrations` (écart signalé sur #507). La préproduction Claude a été réalignée.
- Au relevé qui suit l'import de `fa738e25` (7 décembre, 10 h 15 UTC), la D1 de préproduction compte **106 tables `maquette_*`**, 24 index et 2 vues ([`worker/recette/d1-structure.sql`](../../worker/recette/d1-structure.sql), régénéré à chaque import). Ce relevé inclut des tables de versions déployées ensuite et pas encore annoncées. Ce sont les besoins de données de la refonte. Aucune n'existe en production.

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
| `maquette_fils_fe_messages` | Fils famille et classe sur un enfant (lot 2), **avec le texte du message** (500 caractères au plus) | **Lot C, bloqué** : même arbitrage que les échanges pédagogiques |
| `maquette_fils_fe_ressources` | Notion partagée dans un fil famille ou classe (lot 4), sans texte | **Lot C**, avec les fils : table `fils_ressources`, clés étrangères vers `comptes_locaux` à ajouter |
| `maquette_relectures` | Accusé de relecture d'une activité par le parent ou le professeur | **Lot C**, table `relectures_activites` |
| `maquette_agendas`, `maquette_carnets_metiers` | Documents JSON versionnés par compte | **Lot D**, tables `agendas` et `carnets_metiers` |
| `maquette_progres_notions` | Progression par notion. La contrainte limite `niveau` à « 3e » (maquette) | **Lot D**, table `progres_notions` avec la liste des niveaux du référentiel |
| `maquette_programme_activites`, `maquette_programme_accords`, `maquette_programme_resultats`, `maquette_programme_ia_usage` | Programme d'activités proposé par le parent ou le professeur, accords et résultats | **Lot D**, préfixe `programme_` |
| `maquette_experiences` | Records des jeux (2048, cercle) | **Lot D**, à confirmer : la progression des jeux est aujourd'hui locale |
| `maquette_recette_progression_defis` | Résultat du Défi express (lot 13) : un par compte et par jour de La Réunion, score sur 5, 5 XP par bonne réponse, calculé par le Worker | **Lot D**, table `progression_defis`, après une ADR : en production, l'XP et le défi du jour restent aujourd'hui dans le navigateur (ADR 0012 et 0018). Garder l'identifiant de notion seul (le thème s'en déduit). Un résultat ponctuel ne devient pas une maîtrise, et les records de jeu ne deviennent pas de l'XP |
| `maquette_recette_progression_evenements` | Historique Démo amorcé par la préproduction (623 entrées, provenance `demo-amorcage`), relu par Mon Agenda et Ma progression | **Ne pas migrer** : données de démonstration de la recette |
| `maquette_recette_agenda_prive`, `maquette_recette_agenda_journal` | Journal privé du temps d'utilisation, facultatif (lot 8) : réglage, puis périodes mesurées dans l'onglet actif, 90 jours visibles par le compte seul. Ma progression (lot 13) en affiche le cumul | **Lot E, bloqué** : décision du propriétaire sur le suivi du temps des mineurs côté serveur |
| `maquette_recette_accords_professeurs` | Accord individuel d'un parent habilité avant l'activation d'un rattachement professeur humain (`dee5d7dd`) ; sans accord, le contact et le lien de classe sont désactivés | **Lot B**, table `familles_accords_professeurs`. Clés étrangères vers `comptes_locaux` à ajouter (absentes en recette) |
| `maquette_recette_etablissements`, `maquette_recette_etablissements_niveaux`, vue `maquette_recette_classes_etablissements` | Établissements fictifs avec agrément simulé, classes rattachées par niveau (`2bbd0fbe`) | **Lot F, à arbitrer** : modèle et source des établissements en production (référentiel officiel, agrément réel) |
| `maquette_recette_programmes_parents` | Règles de programme d'un parent pour un enfant (`a28f5e7b`) | **Lot D**, avec `programme_*` |
| `maquette_recette_professeurs_ia` | Professeurs IA choisis pour un enfant, par le parent ou l'enfant, avec un motif (`635dc770`) | **Lot D**, table `professeurs_ia_choisis` |
| `maquette_recette_prospects` | Choix d'un prospect sans compte (`9dc9516f`) | **À arbitrer** : conserver ou non des choix sans compte, et combien de temps |
| `maquette_recette_carnet_traces`, `maquette_recette_positionnements_metiers`, `maquette_recette_orientation_personnelle`, `maquette_recette_decisions_ia_demo` | Données d'orientation et de décision amorcées pour la démonstration (`ffc043b1`, `9b8e793d`, `1280e468`, `635dc770`) | **Ne pas migrer** : données de démonstration. Le parcours réel définira son propre stockage |
| Tables des versions suivantes, non encore annoncées : `coupons`, `essais_enseignants`, `souscriptions_foyer`, `foyer_parent_*`, `identites_familles`, `foyers_demographiques`, `enfants_hors_plateforme`, `claire_*`, `privacy_*` (préfixe `maquette_recette_`) | Essais et coupons Stripe en sandbox, identité et composition des foyers, âge d'enfants hors plateforme, demandes de confidentialité | **À classer à leur import**. L'identité et la composition des foyers relèvent des mêmes règles que les données des mineurs |
| Tables apparues dans la nuit du 6 au 7 décembre, versions non annoncées (`70b8d902`) : `video_benchmark`, `video_runs`, `video_temoins`, `ai_bench`, `lia_voix`, `finance_*`, `transitions_stripe`, `abonnements_cartes`, `coupon_commandes`, `histoires_foyers`, `histoires_membres`, `cisse_carnet`, `solo_etablissements`, `admin_agent_revision` (préfixe `maquette_` ou `maquette_recette_`) | Bancs d'essai de génération vidéo et vocale par plusieurs fournisseurs d'IA, finances et transitions Stripe en sandbox, histoires de foyers de démonstration | **À classer avec Dot**. Les bancs d'essai IA relèvent de l'outillage, **ne pas migrer**, et leurs fournisseurs demandent une ADR |
| `hum_*` (21 tables, préfixe `maquette_recette_`, versions `b04bd7ef` à `721ecf7c`) : `hum_fils`, `hum_membres`, `hum_messages`, `hum_appareils_v1`/`_v2`, `hum_enveloppes_v1`/`_v2`, `hum_epoch_v1`/`_v2`, `hum_rotation`, `hum_pages`, `hum_page_blocs`, `hum_conseillers`, `hum_conseillers_votes` (et leurs `_v2`), `hum_camarades`, `hum_defis_v2`, `hum_favoris`, `hum_ressources`, `hum_titres` | Messagerie entre personnes chiffrée par appareil : la D1 ne garde que des messages chiffrés (vecteur d'initialisation et texte chiffré), avec une clé de fil enveloppée pour chaque appareil approuvé et une rotation des clés. S'y ajoutent la coédition de pages, les conseillers avec votes, les favoris et les ressources partagées | **Lot C, à arbitrer**. Réponse possible à l'interdiction du texte en clair en D1, à confirmer par une ADR : chiffrement de bout en bout entre mineurs, approbation et perte des appareils, conservation, modération |
| `signalements`, `signalements_audit`, `moderateurs` (préfixe `maquette_recette_`) | Signalement d'un message (harcèlement, menace, discrimination, données, autre), suivi et journal ; modérateurs désignés par l'empreinte de leur identité | **À arbitrer avec le lot C** : qui lit un message signalé quand les échanges sont chiffrés, et comment le journal est conservé |
| `expose_web`, `expose_sources`, `expose_groupe_budget`, `expose_groupe_recu` (préfixe `maquette_recette_`) | Recherche web de l'exposé de SVT par Brave Search : jeton par compte et scénario, sources retenues, budget du scénario de groupe | **Ne pas migrer avant l'ADR 0051** (recherche web, statut proposé) |
| `lia_dictee_quota`, `lia_voix_quota`, `preferences_lia` (préfixe `maquette_recette_`) | Quotas de dictée et de voix de Lia, préférences de Lia par compte | **À classer avec Dot** : quotas à rapprocher de la décision sur les quotas (migration 0019) |
| `svt_parent_demandes`, `svt_parent_votes`, `svt_prof_option` (préfixe `maquette_recette_`, versions `05de68d2` et suivantes) | Activation de Lia dans un fil de groupe de l'exposé : demande par élève, vote d'accord de chaque parent (oui ou non), option du professeur | **À classer avec le consentement IA** (lot B et décision sur l'accord parental) : même règle qu'un accord par activité |
| `cahiers_appels`, `cahiers_exemples`, `cahiers_exemples_v2` (préfixe `maquette_recette_`) | Mes cahiers : compteur d'appels de génération par compte et par jour, cahiers d'exemple par type (sans compte associé) | **À rapprocher de l'ADR 0022** (Mes cahiers) : le compteur relève des quotas, les exemples sont du contenu |
| `rapprochement_stripe` (préfixe `maquette_recette_`) | Rapprochement des abonnements de démonstration avec la sandbox Stripe | **Ne pas migrer** : outil de recette |

## 4. Plan des migrations de production

Les règles de `worker/migrations/README.md` s'appliquent sans exception : des ajouts seulement, une migration par changement, et une compatibilité avec le Worker précédent puisque le retour arrière ne restaure jamais la base. Chaque migration est reportée dans les schémas de référence `worker/schema*.sql` (test `tests/unit/migrations.test.mjs`).

| Ordre | Migration | Contenu | Jalon de #507 | Condition d'entrée |
|---|---|---|---|---|
| 1 | `0019_offres_comptes.sql` | `offres_comptes`, `offres_relais`, `offres_usage` et leurs index | S01 et S02 | Règles d'offres de S01 validées ; unité et remise à zéro des quotas arbitrées (S02) |
| 2 | `0020_familles_foyers.sql` | `familles_coparents` et la vue `familles_foyers_liens` | S03 | Texte de consentement du second parent validé (version citée dans `consentement_version`) |
| 3 | `0021_familles_reglages.sql` | `familles_preferences`, `familles_controles` et leurs index | S03 | Parcours Famille validé |
| 4 | `0022_relectures_activites.sql` | `relectures_activites` | S03 | Parcours Prof validé |
| 5 | `0023_suivi_eleve.sql` | `agendas`, `carnets_metiers`, `progres_notions`, `programme_*` | S03 et suivants | Périmètre confirmé lot par lot ; aucune donnée de jeu non validée |
| 6 | `0024_progression_defis.sql` | `progression_defis` et son index | S03 et suivants | Nouvelle ADR : XP et résultat du Défi express enregistrés côté serveur pour les comptes connectés, alors que les ADR 0012 et 0018 les gardent dans le navigateur. Règles de [`docs/gamification.md`](../gamification.md) inchangées |
| — | Échanges pédagogiques et fils famille ou classe | Depuis `d4d7b5db`, la préproduction ne lit ni n'écrit plus aucun texte de message ; il en reste 25 en D1 de préproduction, à purger. Aucune migration avant une messagerie conçue avec canal, espace de revue, habilitation humaine et conservation définis (`fils_ressources` suit les fils) | — | ADR : canal, revue, habilitation, durée de conservation |
| — | Journal du temps d'utilisation | Aucune migration avant la décision du propriétaire | — | Principe, consentement, durée de conservation et effacement décidés pour les mineurs |

### Corrections obligatoires par rapport aux tables de recette

1. **Suppression des comptes.** Plusieurs tables de recette n'ont pas de clé étrangère vers `comptes_locaux` (`offres_*`, `familles_*`, `carnets_metiers`, coparents, `fils_fe_*`). En production, chaque colonne d'identifiant de compte doit avoir `REFERENCES comptes_locaux(id) ON DELETE CASCADE`. La suppression de compte côté Worker doit être étendue et testée pour chaque nouvelle table (droit à l'effacement des mineurs).
2. **Contraintes de maquette** : remplacer `niveau = '3e'` par la liste des niveaux et revoir les bornes fixées pour la recette (`nb BETWEEN 1 AND 3`, `quota BETWEEN 1 AND 5000`) avec les valeurs du plan d'offres.
3. **Données sensibles** : ne garder que l'empreinte des jetons de devis (déjà le cas), sans IP ni texte libre. L'alias d'enfant (`alias`) relève des mêmes règles que `familles_liens.prenom`.
4. **Pas de migration de données au moment du déploiement.** Les tables naissent vides. Le passage des souscriptions et rôles actuels vers `offres_comptes` se fait par un import idempotent et rejouable, comparé sur fixtures en préproduction (S01), puis basculé par un réglage. L'ancien chemin reste lisible jusqu'à la validation.

### Procédure pour chaque migration

1. Écrire la migration et la reporter dans le schéma de référence. Faire passer `npm run ci`.
2. L'appliquer sur la D1 de recette (`wrangler d1 migrations apply kermiclab-lia-recette-claude --remote -c wrangler.preprod-claude.toml`), déployer, puis rejouer la recette du jalon.
3. Tester le retour arrière : redéployer la version précédente du Worker sur le schéma migré, puis vérifier les parcours existants.
4. Avant la production : noter le signet D1 Time Travel de `kermiclab-kpi` (`wrangler d1 time-travel info kermiclab-kpi`), puis laisser le job « Déploiement Cloudflare » appliquer la migration après la fusion validée par le propriétaire.
5. Après le déploiement : vérifier le schéma (structure seule) et la présence de la migration dans `d1_migrations`.

## 5. Décisions attendues du propriétaire

Les décisions qui bloquent les premières migrations (0019 à 0022 et le lot B) sont détaillées, avec une option recommandée, dans la [fiche de décisions](decisions-mise-en-production-refonte.md). Le chemin d'un correctif, de la préproduction à la recette puis à la production, suit la [procédure de promotion](promotion-preprod-recette-production.md).

- [ ] Stockage des échanges pédagogiques entre parent et professeur (texte en D1 interdit aujourd'hui).
- [ ] Unité, période et remise à zéro des quotas d'offres (S02), avant la migration 0019.
- [ ] Version du consentement du second parent, avant la migration 0020.
- [ ] Messagerie entre personnes chiffrée par appareil (tables `hum_*`), et modération des signalements alors que les messages sont chiffrés : ADR avant la migration du lot C.
- [ ] Accord parental exigé pour activer un rattachement professeur humain (`dee5d7dd`), avant la migration du lot B. Sans accord, l'élève perd aussi les travaux communs de sa classe : au point de contrôle du 7 décembre, PC05 (contrôle P0) échoue parce qu'un camarade de 5e B sans accord enregistré ne reçoit pas le devoir de classe. Un élève sans parent sur la plateforme ne peut jamais être rattaché. À trancher : accord requis pour tous les rattachements, ou seulement pour le contact individuel.
- [ ] Les records de jeux (`maquette_experiences`) restent-ils locaux ?
- [ ] Suivi du temps d'utilisation des mineurs côté serveur (journal privé du lot 8, cumul affiché par Ma progression au lot 13) : principe, consentement et durée de conservation, avant toute migration du journal.
- [ ] XP et résultat du Défi express enregistrés côté serveur pour les comptes connectés (aujourd'hui locaux, ADR 0012 et 0018) : nouvelle ADR avant la migration 0024.
- [ ] Jeton AI Gateway de la préproduction : dédié (recommandé) ou celui de production.
- [ ] Paiement : Stripe comme fournisseur, avec des sandbox distinctes pour la préproduction et la recette (consigne du propriétaire du 6 décembre). Une ADR avant toute utilisation en production.
- [ ] Établissements : modèle et source des données (référentiel officiel, agrément) avant toute migration du lot F.
- [ ] Prospects sans compte : conserver ou non leurs choix, et pendant combien de temps.
- [ ] Fournisseurs et modèles d'IA essayés en préproduction par des bancs d'essai, hors de la liste des modèles d'AGENTS.md : ADR avant tout usage.
  - Génération vidéo (nuit du 6 décembre) : xAI, Runway, Lightricks, Google Vertex AI (Veo) et Kling, facturés à la seconde.
  - Campagne hors vidéo (7 décembre, 00:04–00:07 UTC, version non annoncée `097bb2b5`) : texte, vision, illustration, voix et transcription. Modèles : Gemini Flash Lite et Flash TTS, Qwen, Moondream, Flux, Deepgram Aura et Nova, Whisper.
  - Ces bancs appellent les modèles directement par la liaison IA et AI Gateway, sans passer par `appelerWorkersAI` ni `appelerClaude`. AGENTS.md §4 réserve pourtant les appels aux fournisseurs à ces deux fonctions. Ce code reste un outil de préproduction : il ne doit pas être reporté dans `worker/src`.
