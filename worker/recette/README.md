# Recette de référence

Source versionnée du Worker de recette `kermiclab-recette` : la référence testée et validée avant la mise en production.

| Étape | Worker | Responsable | Rôle |
|---|---|---|---|
| Préproduction | `kermiclab-preprod` | Dot | Prototypes et itérations libres, sans attente. |
| **Recette** | `kermiclab-recette` | Claude | Construite depuis ce dossier, rejoue la campagne de recette, sert de référence. |
| Production | `kermiclab-api` et site | Claude, sur validation du propriétaire | Mise en ligne depuis la recette validée. |

La recette lit les versions de la préproduction en lecture seule. Elle n'écrit jamais dans la préproduction ni dans sa D1.

## Contenu

| Fichier | Nature |
|---|---|
| `manifeste.json` | Version importée, empreinte du module d'origine, commit de base, empreinte de chaque partie et de chaque ressource. |
| `recette.js` | Code de recette lisible : comptes fictifs, API de recette (agenda, relectures, programme, vue scolaire, offres), raccordement de Lia. |
| `ressources/` | Ressources propres à la recette : maquette `/maquette-parcours`, pages des comptes fictifs, `config.json`. Un chemin servi sans extension est rangé sous `<chemin>/index.html`. Les images et polices (captures du guide de parcours) sont versionnées telles quelles, sans marqueurs : le manifeste les note `binaire: true`. |
| `generated/application.js.fragment` | Application groupée et minifiée, construite depuis le dépôt (commit de base du manifeste). Fichier généré, à ne pas modifier. |
| `generated/colle.js.fragment` | Colle minifiée : métadonnées, hôte attendu, IA simulée, point d'entrée et contrôle de l'identité Access. Fichier généré. |
| `importer.mjs`, `construire.mjs` | Import d'une version de la préproduction et construction du module déployable. |

Les ressources identiques au site construit (`dist/`, `npm run build`) ne sont pas recopiées : le manifeste les désigne par leur chemin et leur empreinte. Les empreintes de ces ressources sont celles du build commun retenu pour le candidat ; le bloc `source` conserve séparément la provenance de l’instantané importé. Le labo À petits pas est lui aussi épinglé à l’artefact autonome du build.

L'hôte de la préproduction et l'adresse du propriétaire ne sont pas versionnés. Ils sont remplacés par les marqueurs `__HOTE_RECETTE__` et `__PROPRIETAIRE_RECETTE__`, que la construction réinjecte.

## Importer une version de la préproduction

Quand Dot signale une version prête pour la recette (version Cloudflare et empreinte), télécharge le module en lecture seule puis importe-le après `npm run build` :

```sh
curl -s -H "Authorization: Bearer $JETON" \
  "https://api.cloudflare.com/client/v4/accounts/$COMPTE/workers/scripts/kermiclab-preprod/content/v2" -o version.multipart
node worker/recette/importer.mjs version.multipart --version <id> --empreinte <sha256 annoncée>
```

L'import refuse un module dont l'empreinte diffère de celle annoncée. Il réécrit `ressources/`, les fragments, `recette.js` et le manifeste : les corrections faites en recette sont à reporter dans la préproduction, ou à réappliquer après l'import.

## Aligner la D1 de recette

```sh
NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… node worker/recette/aligner-d1.mjs              # comparaison
NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… node worker/recette/aligner-d1.mjs --appliquer  # alignement
```

Avec `--structure preproduction` (ou `recette`), le script écrit `d1-structure.sql`. Ce fichier contient le schéma des objets propres à la recette (`maquette_*`), dans un ordre stable. Il est régénéré à chaque import : la migration additive d'un lot apparaît dans le diff de son commit.

`aligner-d1.mjs` lit la D1 de préproduction par des `SELECT`. Il recrée ensuite la D1 de recette à l'identique, sans les sessions, et la remet au niveau des migrations du dépôt avec le suivi `d1_migrations`. Le rejeu rend les créations idempotentes et n'ajoute une colonne que si elle manque. Il s'arrête avant la première migration qu'il ne sait pas rejouer en entier (une instruction de données, par exemple) : ni elle ni les suivantes ne sont entamées, et `d1_migrations` liste exactement les migrations rejouées. `wrangler d1 migrations apply` reprend alors les autres telles quelles. La base de production est refusée en cible comme en source. L'alignement efface les données créées pendant une campagne de recette.

L'alignement copie l'état courant de la préproduction, qui peut avoir de l'avance sur la version importée : une table ajoutée par une version pas encore annoncée arrive dans la D1 de recette avant son code. C'est sans effet tant que les ajouts restent additifs. `d1-structure.sql`, lui, est relevé au moment de l'import.

## Construire, vérifier, déployer

```sh
npm run build
PROPRIETAIRE_RECETTE=<adresse Access> \
  JETON_SERVICE_RECETTE=<identifiant client du jeton de service> EQUIPE_ACCESS=<domaine de l'équipe Access> \
  node worker/recette/construire.mjs --hote <nouvel hôte workers.dev de la recette> --sortie recette.mjs
```

`JETON_SERVICE_RECETTE` et `EQUIPE_ACCESS` sont facultatifs. Sans eux, seule la connexion du propriétaire ouvre la recette.

- Les fichiers modifiés depuis l'import sont listés (`modifiesDepuisImport`).
- Une ressource du dépôt modifiée depuis l'import arrête la construction, sauf avec `--accepter-depot`.
- `--verifier <module>` compare le résultat à un module de référence. Les parties de code et les ressources décompressées doivent être identiques. Seul l'encodage gzip peut différer, donc l'empreinte du module aussi.

Le déploiement passe par `deployer.mjs` (API Cloudflare, script multipart), qui garde les secrets (`keep_bindings: ["secret_text"]`) et active les journaux. Le service Stripe se déploie en premier, car la recette le joint par une liaison de service :

```sh
CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… node worker/recette/deployer.mjs stripe stripe-recette.mjs --message "…"
CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… node worker/recette/deployer.mjs recette recette.mjs --message "…"
```

- `recette` publie `recette.mjs` sur le Worker `kermiclab-recette`, avec les liaisons `DB` (D1 historique, inchangée), `LIA_REAL_AI` et `STRIPE_RECETTE`.
- `stripe` publie le service Stripe sur le Worker `kermiclab-stripe-recette-claude`, sans URL publique ni URL d'aperçu.
- Les Workers de la préproduction de Dot sont refusés.

Le message de déploiement cite le commit, la version importée et l'empreinte construite.

### Service Stripe de la recette

La recette a sa propre sandbox Stripe, dédiée et distincte de celle de la préproduction (consigne du propriétaire). Elle ne se relie jamais au service Stripe de Dot.

- `stripe/service.mjs` est le service Stripe de la préproduction, version `4b18c6ab` (voir `stripe/manifeste.json`). L'identifiant de sa sandbox et son abonnement de démonstration y sont remplacés par les marqueurs `__STRIPE_COMPTE_RECETTE__` et `__STRIPE_ABONNEMENT_FAMILLE__`. Pour réimporter une version : `node worker/recette/stripe/stripe.mjs importer <réponse JSON de l'API des versions> --version <id>`.
- La construction rend ces marqueurs avec la sandbox de la recette : `STRIPE_COMPTE_RECETTE=acct_… STRIPE_ABONNEMENT_FAMILLE=sub_… node worker/recette/stripe/stripe.mjs construire --sortie stripe-recette.mjs`. Elle refuse la sandbox de la préproduction, reconnue à son empreinte notée dans le manifeste. Sans compte, le service se construit mais n'accepte aucune clé. `STRIPE_ABONNEMENT_FAMILLE` sert aussi à construire la recette (`construire.mjs`).
- `stripe/catalogue.mjs` prépare la sandbox : les 18 prix récurrents en euros que le service retrouve par clé de recherche (`kermiclab-<offre>-<semaine, mois ou an>`) et, avec `--famille`, l'abonnement d'essai de la famille de démonstration. Sans `--appliquer`, il ne fait qu'un relevé. Il ne modifie ni ne supprime aucun objet existant.
- Les trois clés restreintes de test du service sont des secrets du Worker `kermiclab-stripe-recette-claude`, posés par le propriétaire : `STRIPE_READ_TEST_KEY`, `STRIPE_COUPON_TEST_KEY` et `STRIPE_TEACHER_TEST_KEY` (droits dans `docs/actions-manuelles.md`). Le back-office de la recette affiche l'état du service : clé absente, droits insuffisants, mauvais compte, ou connecté avec le nombre de prix conformes.
- Aucun identifiant ni aucune clé Stripe n'entre dans Git (`tests/unit/recette-source.test.mjs`).
## Versions importées

Chaque version de la préproduction est importée par un commit distinct, dans l'ordre, puis vérifiée. Reconstruite pour l'hôte de la préproduction, elle doit être équivalente à l'original : aucun écart dans les parties de code ni dans les ressources décompressées (282 à la version `9dc9516f`).

| Version de préproduction | Empreinte | Contenu | Commit d'import |
|---|---|---|---|
| `3a0d9f68` | `f2058ab9…` | Référence N du rejeu FE01–FE03 | `140396a0` |
| `29b33d2e` | `fd3306ef…` | Lot 1 : contexte de rôle dans Discuter | `5e10f7b9` |
| `202a51ad` | `3bea8fb8…` | Lot 2 : lecture du coparent, évaluations par matière, fils partagés FE | `4459c32b` |
| `d175a2ac` | `69bbd3ad…` | Lot 3 : index serveur des deux notions de recette | `9a12b9bb` |
| `0cea0977` | `0e3f3de9…` | Lot 4 : contrôle de la fiche de classe, routes et schéma additif du partage de ressources | `df75324b` |
| `8d541d26` | `ce4a6764…` | Lot 5 : interface et validations connectées de la fiche de classe et du partage | `54db13af` |
| `96bb40da` | `773a077f…` | Lot 6 : agendas des classes 2026–2027, calendrier officiel de La Réunion | `cf9a390c` |
| `226a5a38` | `5c4a2945…` | Lot 7 : libellés de matière et décompte des évaluations | `98e8a46a` |
| `eb7d33f6` | `4394b8d3…` (calculée, non annoncée) | Lot 8 : calques de Mon Agenda et journal privé, avec leur migration additive | `52348c4b` |
| `f73c5431` | `41272486…` | Lot 9 : historique fictif synchronisé | `967e4e75` |
| `31513fbc` | `986f0387…` | Lot 10 : suivi parental en semaines et vacances, suivi du temps dans Famille et Bureau | `0d63f4b3` |
| `3939994c` | `2ffc60f3…` | Lot 11 : notions évaluables fournies par le serveur, validation de l'intitulé, accès direct au travail depuis le planning | `0bb1e8b0` |
| `37dde3c5` | `1a6f495f…` | Lot 12 : affichage mobile et texte à 200 % de l'agenda | `32658685` |
| `7773d4cf` | `c73be2ca…` | Lot 13 : Ma progression, Défi express du jour, guide de parcours illustré (dix captures), table additive `maquette_recette_progression_defis` | `35f516bf` |
| `059f2ecb` | `f41c1612…` | Ma progression dans la navigation commune, repères de l'historique Démo par rôle | `de4995ac` |
| `c9899972` | `c9d42ec8…` | Activité sur 7 et 30 jours, apprentissages et badges de l'historique Démo, en-tête commun (avec les versions intermédiaires `31f64cac` et `397b62f2`) | `b849131f` |
| `c13bd31b` | `5f8cd8fd…` | Historique Démo relu depuis la D1, table additive `maquette_recette_progression_evenements` | `c63bb750` |
| `187822bd` | `f24253c8…` | KPI visuels et micro-compétences (repères éditoriaux, pas des acquis validés) | `d4d48d9d` |
| `b2b6392f` | `12dc4cd1…` | Mon compte Élève et Enfant d'après les rattachements vérifiés ; radars de positionnement | `dc7fa5c2` |
| `b67a3bf3` | `32fe4589…` | Agenda Démo intégré, table additive `maquette_recette_agenda_previsions` | `4ca16299` |
| `502f9ea8` | `bb1065a4…` | Complément de l'agenda annuel d'Éloi, table additive `maquette_recette_agenda_complements` | `3e32591d` |
| `e78459fc` | `376e70ac…` | Mon Agenda ouvre la semaine du prochain cours | `3d554137` |
| `227da110` | `f3682fcb…` | Suivi de l'effort raccordé aux séances personnelles de l'historique Démo | `f56b763b` |
| `f6d189d6` | `8e4424d4…` | Nouveau Mon suivi | `e4681b08` |
| `2c095c99` | `600fbf86…` | Planning commun à Mon Agenda et Mon Bureau | `dd496528` |
| `2bbd0fbe` | `02609fc3…` | Suivi scolaire et établissements fictifs | `95eff13d` |
| `68d2a8f0` | `24bed613…` | Suivi du foyer dans Ma progression (coparent en lecture seule) | `2c4cfbd4` |
| `6d21b7e1` | `792a0f43…` | Mes actions d'accompagnement | `a33d499a` |
| `a28f5e7b` | `26a7e758…` | Objectifs personnels, rythme parental et Lia | `0283133e` |
| `9b8e793d` | `856f6b79…` | Positionnements métiers simulés | `b1240c20` |
| `ffc043b1` | `44c5e0b6…` | Traces des parcours métiers | `c3d9c678` |
| `e4cf521a` | `8160fa3a…` | Temps des parcours métiers dans Mon Agenda | `79cde8bf` |
| `635dc770` | `12683e36…` | Espace Famille : historique, Discuter, professeurs IA | `c016cd3f` |
| `d4d7b5db` | `aa783210…` (calculée, non annoncée) | Plus aucune lecture ni écriture de message en clair ; modération et signalement en démonstration | `50f844d2` |
| `dee5d7dd` | `d8977417…` (calculée, non annoncée) | Validation parentale avant l'activation d'un rattachement professeur | `1126b950` |
| `1280e468` | `7582f6e8…` (calculée, non annoncée) | Orientation : reconversion et exploration par persona | `d104fa77` |
| `9dc9516f` | `8f389db0…` (calculée, non annoncée) | Parcours prospect sans compte, sans paiement | `5d83da43` |
| `70b8d902` | `c7787096…` (calculée, non annoncée) | Version active au point de contrôle du 6 décembre à 23 h 50 UTC, importée pour que le code concorde avec les données de la préproduction (une quarantaine de versions intermédiaires non annoncées) : essais Stripe en sandbox, foyers et établissements, finances, bancs d'essai vidéo et voix | `eb25665d` |
| `b04bd7ef` | `cd424203…` (calculée, annoncée par Dot) | Camarades de la 3e B pour l'exposé de SVT | `9af23593` |
| `4dd66591` | `8bcd087c…` (calculée, annoncée par Dot) | Effectifs des trois cycles ; 3e B à 25 élèves | `49f0b10e` |
| `3bd7b2bd` | `2c2e1082…` (calculée, annoncée par Dot) | Fils de démonstration de Lia et skill de l'oral | `88f6c2eb` |
| `ca0f4373` | `3cc38555…` (calculée, annoncée par Dot) | Gestion des professeurs IA en bas de Discuter | `0bfaecb8` |
| `84580ff0` | `bfb9bd02…` (calculée, annoncée par Dot) | Recherche web Brave de l'exposé et listes par matière | `faa47839` |
| `6664e9bc` | `462066d1…` (annoncée par Dot, conforme) | Guide des liens externes et témoin opérateur | `45e26722` |
| `721ecf7c` | `137c48fe…` (calculée, non annoncée) | Version active au point de contrôle du 7 décembre à 5 h 10 UTC : coédition chiffrée, vote avant Lia, budget Brave du scénario de groupe | `0773e474` |
| `05de68d2` | `ec1c5335…` (annoncée par Dot, conforme) | Correction du suivi coparental (PC15), messagerie des binômes Liang et Marin, campagne cinq foyers | `043426bb` |
| `fa738e25` | `8c72daa9…` (calculée, non annoncée) | Version active au point de contrôle du 7 décembre à 10 h 15 UTC : cahiers guidés de Mon Bureau, reprise après limite de passerelle, foyer Andriamanga | `faf5ad5c` |

Les tables ajoutées par `b67a3bf3` et `502f9ea8` n'apparaissent dans `d1-structure.sql` qu'au relevé suivant l'import de `2c095c99` : la structure de la D1 n'est relevée qu'au présent.

Les correctifs de recette sont réappliqués après chaque import, tant que la préproduction ne les a pas intégrés :
- `correctifs/acces-jeton-service.mjs` : accès des contrôles automatiques par un jeton de service Cloudflare Access. Le point d'entrée de la préproduction n'accepte que l'adresse du propriétaire. Le correctif accepte en plus le seul jeton de service dont l'identifiant est donné à la construction. Il vérifie le jeton Access signé : signature RS256 avec les clés publiques de l'équipe, émetteur, audience de l'application, expiration. Tout autre appel est refusé. Ce correctif est propre à la recette et n'a pas vocation à être reporté en préproduction ;
- `correctifs/identifiants-stripe.mjs` : la préproduction et la recette ont des sandbox Stripe distinctes. Le correctif remplace l'abonnement de la sandbox de la préproduction par le marqueur `__STRIPE_ABONNEMENT_FAMILLE__`, rendu depuis `STRIPE_ABONNEMENT_FAMILLE` (vide par défaut). Sans liaison `STRIPE_RECETTE`, les écrans Stripe de la recette indiquent que la liaison est indisponible ;
- `correctifs/evaluations-pc25-pc27.mjs` : banque de consolidation familiale distincte (PC25), et indication de quoi revoir après la remise (PC27) ;
- `correctifs/agenda-echappement-date.mjs` : Mon Agenda échappe la date du champ « Aller à une date » (alerte CodeQL de la PR 516), dans les six pages de la maquette qui portent son code. Chaque date passe déjà par le contrôle strict du format AAAA-MM-JJ : le correctif garde la page sûre si un contrôle venait à manquer, et rend une date valide à l'identique. Choix du propriétaire du 7 décembre, à reporter en préproduction. Le correctif s'arrête en erreur si le champ change de forme ;
- le correctif d'interface du formulaire familial et du planning de Mon Bureau (commit `c593670f`) est retiré : la préproduction l'a intégré à sa façon au lot 11 (`3939994c`), avec des notions évaluables fournies par le serveur.

## Limites

- Les deux fragments minifiés sont générés hors du dépôt. Le commit de base (`dae56c17`, branche `feat/web-knowledge-v2-v3`) ne contient ni le code de recette ni le script d'assemblage. Le fragment d'application contient aussi du code serveur propre à la préproduction : le lot 3 y modifie l'index des notions de recette. Reconstruire ce fragment depuis `worker/src` perdrait ces ajouts. Il faudra d'abord les reporter dans le dépôt.
- Les données fictives (comptes, classes, cohortes, historique Démo amorcé) vivent dans la D1 de recette. Les scripts SQL rejouables qui les créeraient restent à écrire.

### Comptes techniques de test

Le module est désactivé par défaut. Pour le build d’un environnement de test protégé, définir COMPTE_PILOTE à « preprod » ou « recette » et utiliser son propre --hote. Le module n’accepte que l’hôte exact du build, après le contrôle Cloudflare Access. Ne pas configurer ce mode en production.

### Pilote droits Solo Stripe (recette uniquement)

La preuve d'achat est dérivée d'une facture payée du même abonnement et de la
ligne qui couvre la période de l'item Stripe (Basil). Le rapprochement n'utilise
ni le retour du navigateur ni l'écriture d'un rôle permanent. Le droit de test
expire à la borne exclusive de cette période. La demande d'annulation arrête le
renouvellement ; la résiliation immédiate reste réservée au vieux banc d'achat.

Préparer un nouveau candidat sans activer de production : appliquer
`stripe-droits-qa.sql` **dans la seule D1 recette**, après les migrations des
comptes jetables et des achats QA ; publier le service d'achat isolé et le
candidat recette, garder les versions de repli, les routes Access et les
plafonds. Activer explicitement `QA_STRIPE_DROITS_V1=1` dans ces deux Workers
seulement. Sans cette variable, l'ancien banc est inchangé. En recette, la colle la
transmet aussi à `/api/lia` : sans elle, un achat « Solo avec IA » affiche l'offre
mais Lia répond « abonnement requis ». Utiliser uniquement
des comptes jetables, les prix mensuels Solo configurés (sans IA 0,99 €, avec
IA 4,99 € dans le Sandbox existant), et aucune vraie carte. Les six essais et
le banc historique mensuel→annuel ne sont pas modifiés. Ce lot ne règle ni les
renouvellements, ni les remboursements, ni la mise en service des paiements
réels. Aucun client réel ne doit jamais prendre ses droits de ce registre QA.

Vérifier après achat puis reconnexion : libellé et capacité IA effective (pas
seulement la carte Mon compte). Annuler, vérifier que les droits restent actifs
et que la date est visible. À l'échéance, le calcul côté Worker retire l'offre et
le rapprochement confirme la fermeture Stripe avant nettoyage. Pour un rejeu
accéléré, lier `STRIPE_DROITS_TEST_CLOCK` à une horloge Sandbox fraîche et prête dans
le service d’achat avant de créer les clients. Vérifier la capacité de lecture
de l’horloge avec la clé restreinte. L’avancer après confirmation de l’arrêt du
renouvellement sur les comptes de ce run, puis rapprocher la clôture avant de
supprimer les comptes. Le test local utilise une horloge injectée et n’est pas
une preuve hébergée.

Registre de traitement propre à la D1 de recette, hors schéma de production :
`stripe_droits_qa` ne conserve que la référence de dossier, les références
facture/abonnement Sandbox, la formule, la période UTC et l'indicateur d'arrêt
du renouvellement. Aucun texte libre ni moyen de paiement. La ligne de droits
est supprimée à la suppression du jetable ; la ligne d'achat anonyme reste pour
le quota de sécurité.
