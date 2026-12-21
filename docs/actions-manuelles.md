# Actions manuelles

Actions qui nécessitent le propriétaire (protocole : AGENTS.md §8). Statut : `à faire` / `fait` / `reporté`.

## Recette connectée de la PR 507 et préproduction Claude

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Décider de la portée de l'accord parental exigé pour un rattachement professeur humain : contact individuel seulement, ou aussi travaux communs de la classe ; cas des élèves sans parent sur la plateforme | PR 507 ; [plan du schéma](chantiers/preprod-claude-et-schema-production.md) §5 | Depuis `dee5d7dd`, PC05 (contrôle P0) échoue : un élève de 5e B sans accord parental ne reçoit plus le devoir de sa classe, et un élève sans parent sur la plateforme ne peut jamais être rattaché | Décision du 8 décembre : accord exigé pour le contact individuel seulement (option B de la [fiche de décisions](chantiers/decisions-mise-en-production-refonte.md)). PC05 sera rejoué sur le code porté (migration 0021) | fait |
| Faire relire juridiquement le texte du consentement du second parent, puis le figer en `coparent-v1` | Texte de la préproduction (Famille › second parent) ; [fiche de décisions](chantiers/decisions-mise-en-production-refonte.md), décision 3 | Décision du 8 décembre (option A) : données de mineurs, RGPD. La migration 0022 et l'ouverture du second parent en dépendent | Texte validé, versionné `coparent-v1` dans les textes d'interface | à faire |
| Valider l'ADR des quotas d'offres : quota mensuel de messages à Lia par offre, et plafond par session de l'ADR 0016 | `docs/decisions/` (ADR rédigée par Claude) ; [fiche de décisions](chantiers/decisions-mise-en-production-refonte.md), décision 2 | Décision du 8 décembre (option A). La migration 0023 (offres et quotas) en dépend | ADR acceptée | à faire |
| Activer la relecture des activités en production (réglage `RELECTURES_ACTIVITES_ACTIVES`) une fois le lot 1 et ses correctifs (suppression d'une classe, export du droit d'accès) déployés et recettés | Back-office › Configuration (réglage à chaud) | La fonction est livrée fermée (refonte S00, lot 1 ; migration 0019) | Un parent voit « Marquer comme relu » sur un travail terminé de son enfant, et l'enfant voit « relu par ta famille » | à faire |
| Activer les réglages de l'enfant en production (réglage `REGLAGES_ENFANT_ACTIFS`) une fois le lot 2 et ses correctifs (export d'un enfant, confort gardé en cas de panne réseau) déployés et recettés | Back-office › Configuration (réglage à chaud) | La fonction est livrée fermée (refonte S00, lot 2 ; migration 0020). Les durées proposées se règlent avec `FAMILLE_RYTHMES_MINUTES` (10 à 30 minutes par défaut) | Sous « Gérer le compte », un parent voit « Réglages de l'enfant » ; après « Très grand », l'enfant connecté voit son application agrandie | à faire |
| Statuer sur les bancs d'essai IA de la préproduction : génération vidéo (xAI, Runway, Lightricks, Google Veo, Kling) et campagne hors vidéo (Gemini, Qwen, Moondream, Flux, Deepgram, Whisper) | PR 507 ; [plan du schéma](chantiers/preprod-claude-et-schema-production.md) §5 | Ces bancs appellent des fournisseurs payants sans passer par `appelerWorkersAI` ni `appelerClaude`, avec des modèles hors de la liste d'AGENTS.md §4, sans ADR | ADR acceptée, ou bancs retirés de la préproduction | à faire |
| Arbitrer le stockage du texte des messages parent–professeur | PR 507 ; [plan du schéma](chantiers/preprod-claude-et-schema-production.md) §5 | AGENTS.md interdit le texte des messages en D1 ; les tables `maquette_echanges_pedagogiques` (PC30) et `maquette_fils_fe_messages` (fils famille et classe) le stockent | Décision consignée dans un ADR avant toute migration | à faire |
| Décider du suivi du temps d'utilisation des mineurs côté serveur (journal privé, cumul affiché par Ma progression) | PR 507 ; [plan du schéma](chantiers/preprod-claude-et-schema-production.md) §3 et §5 | La préproduction enregistre en D1 les périodes d'utilisation d'élèves mineurs (`maquette_recette_agenda_journal`) : principe, consentement et durée de conservation sont à fixer avant toute migration | Décision notée au §5 du plan du schéma ou sur la PR 507 | à faire |
| Décider si l'XP et le résultat du Défi express sont enregistrés côté serveur pour les comptes connectés | PR 507 ; [ADR 0012](decisions/0012-tableau-de-bord-pseudo-cookie.md) et [ADR 0018](decisions/0018-defi-express-genere-alias-gateway.md) | Ces ADR gardent l'XP dans le navigateur ; la préproduction l'enregistre en D1 (`maquette_recette_progression_defis`). La migration `0028_progression_defis` en dépend | Nouvelle ADR acceptée, ou maintien du stockage local | à faire |
| Décider des parcours absents de la préproduction : échanges élève ↔ professeur et enfant ↔ parent, groupes, archivage | PR 507 ; [rapport des tests connectés](recette/pr-507/tests-connectes-claude-2026-12-06.md) | Quatre tests bloqués (PC28, PC29, PC32, PC38) | Tests rejoués, ou retirés du périmètre S00–S04 | à faire |
| Jouer PC35 sur Edge et avec un lecteur d'écran, et FP06 (saisie juste après un pointage du journal) dans un navigateur réel | Recette, comptes élève de 5e et coparent ; [rapport de la recette complète](recette/pr-507/recette-complete-2026-12-06.md) | Impossible à automatiser dans une session cloud : pas d'Edge ni de lecteur d'écran, et l'onglet ne passe pas en arrière-plan | Verdicts ajoutés au rapport de la recette complète | à faire |
| Révoquer le jeton d'API `kermiclab-preprod-claude` et retirer les hôtes de la préproduction Claude de l'environnement cloud, quand elle n'est plus utile | Cloudflare › Profil › API Tokens ; réglages de l'environnement cloud KermicLab | Le jeton peut modifier les Workers, la D1 et R2 du compte | Jeton absent de la liste ; hôtes retirés | à faire |
| Poser les trois clés restreintes de test de la sandbox Stripe de la recette comme secrets du Worker du service : lecture (`STRIPE_READ_TEST_KEY`) : compte, prix, abonnements, factures, réglages de taxe ; coupons (`STRIPE_COUPON_TEST_KEY`) : lecture du compte et des prix, écriture des coupons, clients, factures et lignes de facture ; essais enseignant (`STRIPE_TEACHER_TEST_KEY`) : lecture du compte, des prix et des factures, écriture des clients, abonnements et moyens de paiement | Stripe › sandbox de la recette › Développeurs › Clés API ; Cloudflare › Workers › `kermiclab-stripe-recette-claude` › Settings › Variables and Secrets (type Secret) | Stripe ne permet pas de créer une clé restreinte par API sur ce compte : la création passe par le Dashboard. Les trois clés sont posées sur le Worker du service depuis le 7 décembre | Vérifié le 7 décembre vers 13 h 15 UTC : le back-office de la recette affiche « Connecté à la sandbox Stripe », lecture réussie, 18 tarifs conformes sur 18 | fait |
| Retirer des réglages de l'environnement cloud la clé complète provisoire de la sandbox Stripe de la recette (secret réseau `api.stripe.com`) | Réglages de l'environnement cloud KermicLab › Network secrets | Elle a servi à créer le catalogue et l'essai de démonstration ; les trois clés restreintes la remplacent | Le secret réseau `api.stripe.com` n'apparaît plus dans les réglages | à faire |
| Ajouter le droit « Paramètres fiscaux : lecture » à la clé `STRIPE_READ_TEST_KEY` de la recette | Stripe › sandbox de la recette › Développeurs › Clés API › clé de lecture › Modifier | Sans ce droit, le back-office affiche « Stripe Tax : non vérifié par l'API » au lieu de l'état réel de la sandbox (configuration à compléter). La valeur de la clé ne change pas | Le back-office affiche « Stripe Tax : configuration à compléter » | à faire |
| Jeton de service Cloudflare Access de la recette, créé par Claude à la demande du propriétaire : `kermiclab-recette-claude-controles`, valable jusqu'au 2027-03-06, autorisé par la règle « Contrôles automatiques de la recette (jeton de service) » de l'application Access de la recette. Le renouveler à l'échéance, ou le révoquer quand la recette n'est plus utile | Cloudflare Zero Trust › Access › Service Auth ; application Access de la recette › Policies | Les contrôles automatiques ne dépendent plus d'un code envoyé par e-mail. Le secret n'existe que dans l'environnement de session de Claude et dans Cloudflare | Sans jeton, la recette redirige vers la connexion Access ; avec un secret faux, elle refuse (401) | fait |

## Laboratoires intégrés

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Valider le parcours Labs et l’import pour autoriser la mise en ligne | Revue de la PR et [ADR 0052](decisions/0052-labos-integres.md) | La publication expose les simulations et les défis aux élèves | Approbation du propriétaire dans la PR | à faire |

## Carnet d'orientation et entretien guidé (ADR 0050 §9)

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Relire la liste des goûts, les questions de l'entretien et leur correspondance avec les familles de métiers | `web/carnet.js` (`GOUTS`), `web/entretien-orientation.js`, textes `entretien*` et `gout_*` de `web/i18n/` | Formulations adressées à des mineurs ; pistes proposées à partir de ces choix | Validation consignée dans l'ADR 0050 | à faire |

## Coût du garde-fou d'AI Gateway (ADR 0034, addendum du 2026-12-01)

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Confirmer que Guardrails n'évalue que les prompts (pas les réponses) | Cloudflare › AI Gateway › `kermiclab-gateway` › Guardrails | Le modèle financier suppose une évaluation par appel, sur le prompt | Réglage « Prompts » seul ; sinon ajouter l'évaluation des réponses au modèle | à faire |
| Décider de garder Guardrails sur les modules déjà couverts par le Modérateur | AI Gateway › Guardrails | Coût × 2,9 sur l'équipe et Lia, +41 % sur le tuteur, ≈ +1,8 s par appel | Décision consignée ; décocher « Compter le garde-fou » dans les hypothèses s'il est retiré | à faire |
| Réexporter les journaux d'AI Gateway après une semaine d'appels Claude | AI Gateway › Logs › Export | L'export du 2026-12-01 ne contient aucun appel Claude : ratios entrée / sortie et parts de cache encore supposés | Ratios et parts de cache repris dans les hypothèses | à faire |

## Activation de tous les agents (ADR 0050 §8)

Tous les agents sont « actifs » ; ceux dont la validation est requise ne sont servis qu'aux offres en statut « projet »
(offres de test) tant que leur identifiant n'est pas ajouté à `AGENTS_VALIDES` (Harness › Agents).

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Valider pédagogiquement `orientation` (Clara) et `conseiller-dys` (Conseiller accessibilité), puis les ajouter à `AGENTS_VALIDES` | Back-office › Harness › Agents ; jeux `referentiel/agents/evaluations/` | Conseils adressés à des mineurs (orientation, troubles DYS) | Identifiants présents dans `AGENTS_VALIDES` | à faire |
| Valider `copilote-enseignant`, `liaison` (points de liaison) et `quetes-tournois` (classement anonymisé) | « Mes élèves », Espace famille | Aides à la décision des adultes ; comparaison entre mineurs (validation juridique) | Identifiants présents dans `AGENTS_VALIDES` | à faire |
| Rejouer `node scripts/evaluer-lia.mjs` contre le Worker déployé (tous les jeux d'évaluation) | Poste du propriétaire (jeton d'un compte sur l'offre Test) | Les jeux hors ligne ne remplacent pas un essai réel des modèles | Tous les agents « CONFORME » | à faire |
| Vérifier les alias `custom/haiku` des agents dans AI Gateway et redéployer le Worker (`LIA_IA_ACTIVE`, `EQUIPE_PROFESSORALE_ACTIVE`, `AGENTS_ACTIFS`, `EQUIPE_AGENTS_ACTIFS` allumés dans `wrangler.toml`) | Cloudflare › AI Gateway ; CI de déploiement | Les interrupteurs par défaut changent | `/api/llm/status` liste les agents | à faire |

## Cible « KermicLab v4 » : graphe typé et 41 agents (ADR 0050)

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Valider l'ADR 0050, les 36 nouvelles fiches d'agents (noms, statuts) et les 28 liaisons ajoutées | [ADR 0050](decisions/0050-graphe-type-agents-12-spheres.md), `referentiel/agents/`, back-office › Cartographie | Décision de produit ; les statuts « actif / préparé / suggéré » engagent la communication | Statut de l'ADR « accepté » | à faire |
| Valider pédagogiquement le Copilote de classe, les points de liaison et le Conseiller DYS (agents « préparés ») | « Mes élèves », Espace famille, `referentiel/agents/` | Aides à la décision adressées aux adultes ; formulations à relire | Fiches passées au statut « actif » | à faire |
| Valider juridiquement le classement de classe anonymisé (désactivé par défaut) | « Mes élèves » › Classement de la semaine | Comparaison entre mineurs, même sous alias | Avis consigné dans `docs/chantiers/rgpd.md` | à faire |
| Remplacer les facteurs d'énergie de l'observatoire éco-sobriété par des valeurs sourcées | `web/sobriete.js` (`HYPOTHESES`) | Les valeurs livrées (0,3 Wh / 1 000 tokens, 60 g CO₂e / kWh) sont des ordres de grandeur | Télémétrie › Éco-sobriété cite la source | à faire |
| Fournir une police DYS sous licence libre (facultatif) | `web/fonts/` | Le mode « lecture facilitée » utilise la police système | Police chargée en mode lecture facilitée | facultatif |
| Appliquer la migration 0012 (exécutions et passages des agents) | CI (`wrangler d1 migrations apply`) | Nouvelles tables de compteurs | Écran Agents du back-office alimenté après un échange | à faire |

## Lia et l'équipe : agents, Conversations, Modérateur (ADR 0049)

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Valider l'ADR 0049, les prénoms Mehdi (Métiers) et Clara (Orientation) et leurs avatars | [ADR 0049](decisions/0049-agents-mentions-conversations.md), `referentiel/agents/`, `web/agents/` | Décision de produit et d'image publique | Statut de l'ADR « accepté » | à faire |
| Valider juridiquement les conditions `cgu-donnees-v2` (positionnement et conversations) | Textes `conversationsCgu` de `web/i18n/fr.json`, `web/confidentialite.html`, [rgpd](chantiers/rgpd.md) | Le journal des conversations d'un mineur est une donnée personnelle ; sa synchronisation chiffrée n'est proposée qu'après acceptation | Texte validé ou corrigé (sinon `cgu-donnees-v3`) | à faire |
| Relire les messages et numéros d'aide du Modérateur (3114, 119, 3018, 112) | `worker/src/moderateur.js` | Public mineur : la réponse à la détresse doit être juste et bienveillante | Textes validés, consignés dans le chantier | à faire |
| Valider pédagogiquement et juridiquement l'agent Conseiller d'orientation **avant** son ouverture | `referentiel/agents/orientation.json`, `AGENTS_ACTIFS` | Public mineur, orientation : jamais de décision ni de pronostic, renvoi vers la famille, le professeur principal, le Psy-EN et le CIO | Avis consigné ; `orientation` ajouté à `AGENTS_ACTIFS` seulement ensuite | à faire |
| Évaluer Lia, Métiers et Orientation contre le Worker réel | `LIA_API_URL=… LIA_JETON=… node scripts/evaluer-lia.mjs` avec un compte local abonné, `LIA_IA_ACTIVE=true` et les agents dans `AGENTS_ACTIFS` sur un environnement de test | Seuil d'ouverture : 95 % des cas, 100 % des cas de sécurité ; les tests simulent le modèle | Rapport « CONFORME » pour les trois jeux, consigné dans le chantier | à faire |
| Ajouter `lia-orchestratrice` à `SKILLS_ACTIFS` si la valeur est surchargée dans le back-office | Back-office, Harness | `wrangler.toml` l'ajoute, mais une valeur enregistrée à chaud la remplace | Le skill apparaît actif dans Harness | à faire |
| Ouvrir la conversation IA de Lia (lot 3) | Back-office, Harness : `LIA_IA_ACTIVE`, `AGENTS_ACTIFS` (`metiers`, puis `orientation` après validation) | Après les évaluations | Un compte abonné obtient une réponse qui cite les avis consultés | à faire |
| Lancer une campagne de charge × 50 (lot 8) | Back-office, Harness › Campagne de charge : `TEST_CHARGE_MULTIPLICATEUR`, `TEST_CHARGE_DEBUT`, `TEST_CHARGE_FIN` (30 jours au plus), `TEST_CHARGE_BUDGET`, `TEST_CHARGE_PART_TEMOIN` ; vérifier les hypothèses de prix (Souscriptions) | Mesurer la qualité contre le budget de tokens pour dimensionner les tarifs ; dépense réelle chez le fournisseur | Alertes de dépense réglées dans Cloudflare AI Gateway et chez le fournisseur ; rapport de Télémétrie › Campagne de charge exporté ; plafonds et prix arbitrés et reportés dans les offres | à faire |
| Valider le partage de la progression avec les agents (lot 9) | `web/progression-agents.js`, texte de confidentialité | Données d'élèves (identifiants de notions) jointes aux questions envoyées au modèle | Avis consigné dans le chantier RGPD | à faire |

## Aperçus Cloudflare Pages et API (sprint « Lia et l'équipe », lot 0)

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Décider d'ouvrir l'API aux aperçus des PR (`ORIGINES_APERCU = "kermiclab.pages.dev"`) | `worker/wrangler.toml` (ligne commentée) ou Cloudflare › Workers › kermiclab-api › Variables | Sur un aperçu `https://<branche>.kermiclab.pages.dev`, le chat affiche « Impossible de joindre le service » : l'API de production refuse les origines non listées (CORS). L'ouverture permet de tester une PR, mais tout aperçu du projet, même d'une branche non relue, peut alors appeler l'API avec les cookies du visiteur | Sur un aperçu, le chat répond ; sur une autre origine `*.pages.dev`, l'API reste refusée | à faire |

## Tests de positionnement — données personnelles (ADR 0048)

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Valider juridiquement les conditions d'utilisation des données de positionnement `cgu-donnees-v1` (mineurs, consentement parental avant 15 ans) | Texte `positionnementCgu` de `web/i18n/fr.json`, section de `web/confidentialite.html`, [ADR 0048](decisions/0048-tests-de-positionnement-donnees-locales.md) | Les résultats d'un élève sont des données personnelles ; la synchronisation chiffrée n'est proposée qu'après acceptation de ces conditions | Texte validé ou corrigé (une nouvelle version devient `cgu-donnees-v2`) ; statut de l'ADR passé à « accepté » | à faire |
| Valider l'ADR 0048 | [ADR 0048](decisions/0048-tests-de-positionnement-donnees-locales.md) | Nouvelle fonction et nouveau modèle de données personnelles | Statut « accepté » | à faire |

## Lia, guide d'expédition — tuteur IA à citations (ADR 0046, V4)

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Essayer le tuteur V4 avec les vrais modèles avant la mise en production (Workers AI Llama 3.3, puis repli Haiku) | Préproduction ou `cd worker && npx wrangler dev --remote` ; ouvrir une notion avec « Utiliser l'IA », puis les six relances | Les tests simulent les modèles ; le format à citations (segments + passages P1…) n'a pas été essayé sur un vrai fournisseur. Une sortie invalide déclenche le repli sans IA, mais un repli trop fréquent rendrait le tuteur inutile | Sur une dizaine de notions, réponses annotées [1] [2] et sources cohérentes ; repli « Je n'ai pas pu préparer une réponse fiable » rare. Sinon, ajuster le prompt `tuteur-catalogue-v2` | à faire |

## Équipe professorale (ADR 0047)

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Valider l'ADR 0047 et les prénoms des 22 professeurs | [ADR 0047](decisions/0047-equipe-professorale.md), [chantier](chantiers/equipe-professorale.md) §2 | Décision de produit et d'image publique | Statut de l'ADR confirmé à la fusion, prénoms validés dans la PR | à faire |
| Fournir les 22 portraits photoréalistes et leur preuve d'origine | `web/equipe/<id>.webp` (400 × 400, 40 Ko au plus) ; prompts prêts dans [`chantiers/equipe-professorale-portraits.md`](chantiers/equipe-professorale-portraits.md) | Un agent ne peut ni produire ni acheter ces images ; l'origine (génération IA ou cession de droit à l'image) engage le propriétaire | Fichiers déposés et origine déclarée dans chaque fiche ; `npm run check:equipe` vert | à faire |
| Confirmer l'obligation de mention des images générées | [chantier juridique](chantiers/juridique.md) | Public mineur ; transparence des images de synthèse (règlement européen sur l'IA, art. 50) à confirmer | Avis consigné dans le chantier juridique | à faire |
| Vérifier l'alias `custom/haiku` et la conservation des données du fournisseur | Tableau de bord Cloudflare AI Gateway | Prérequis de la phase 1 (appels réels pour des mineurs) | Alias testé, politique de conservation consignée dans l'ADR 0047 | à faire |
| Ajouter « ia.equipe » et la limite `equipeJour` aux souscriptions enregistrées | Back-office, écran Souscriptions | Les offres déjà enregistrées ne connaissent pas la nouvelle fonctionnalité : sans elle, tous les comptes reçoivent `abonnement-requis` | Solo, Parent et Professeur cochent « Équipe professorale », Gratuit non | à faire |
| Lancer les évaluations des deux professeurs pilotes | `EQUIPE_API_URL=… EQUIPE_JETON=… node scripts/evaluer-equipe.mjs` avec un compte local abonné, interrupteur activé sur un environnement de test | Seuil d'ouverture : 95 % des cas, 100 % des cas de sécurité (ADR 0047, chantier §9) | Rapport « CONFORME » pour `prof-cm2` et `prof-college-maths`, consigné dans le chantier | à faire |
| Relire la liste élargie de détection de la détresse | `worker/src/analyse-requete.js` (`DETRESSE`) | Public mineur : la liste déclenche les ressources 119 et 3018 et les signaux de sécurité ; un oubli ou un faux positif engage le propriétaire | Liste validée ou corrigée dans une PR | à faire |
| Ouvrir les autres professeurs (phases 2 et 3), un par un | Back-office, Harness : `EQUIPE_AGENTS_ACTIFS` ; jeux `referentiel/equipe-professorale/evaluations/<id>.json` | Chaque professeur n'est ouvert qu'après un rapport « CONFORME » de son jeu d'évaluation | Rapport consigné dans le chantier, professeur ajouté à la liste | à faire |
| Ouvrir la conversation | Back-office, Harness : `EQUIPE_PROFESSORALE_ACTIVE` | Décision du propriétaire après les trois actions précédentes | Un compte abonné obtient une réponse ; un compte Gratuit reçoit `abonnement-requis` | à faire |

## Sources ouvertes de l'Éducation nationale (ADR 0044)

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Valider l'ADR 0044 | [ADR 0044](decisions/0044-sources-ouvertes-education.md) | Nouvelle source de données pour le pilotage du catalogue | Statut de l'ADR passé à « accepté » | à faire |
| Relire la table compétences nationales → notions | `referentiel/sources-ouvertes/correspondances-evaluations.json`, [rapport](referentiel/sources-ouvertes.md) | Correspondances proposées par un agent (statut `proposition`) ; elles fixent les notions prioritaires | `statut` passé à `relue` dans le fichier, puis `npm run sources:rapport` | à faire |
| Vérifier la licence des jeux Futur Pro | [data.education.gouv.fr](https://data.education.gouv.fr/explore/dataset/futurpro_familles_metiers/) | Licence non publiée (vérifiée le 2026-11-27) ; l'Espace Métiers est déjà alimenté par l'import ONISEP : Futur Pro n'est plus nécessaire | À rouvrir seulement si une licence ouverte est publiée | reporté |
| Signaler au producteur que le jeu « programmes » s'arrête en 2020-2021 | Formulaire de contact de la page du jeu `fr-en-programmes-enseignement-premier-degre` ; message prêt dans [le chantier](chantiers/sources-ouvertes.md#signalement-au-producteur-du-jeu--programmes--prêt-à-envoyer) | Les programmes de cycles 1 à 3 de 2024 et l'EMC 2024 manquent ; l'envoi engage le propriétaire auprès d'un tiers | Message envoyé ; puis jeu mis à jour (`npm run sources:importer`) | à faire |

## Lab À petits pas — adultes

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Autoriser la publication du labo adulte après présentation de l’application | [PR #439](https://github.com/Kermic974/KermicLab/pull/439), [fiche](../Sample/lab/remediation-tdah.md) | AGENTS.md exige la validation humaine ; cette autorisation de publication ne constitue pas une validation clinique | Le propriétaire a demandé explicitement « publie en tant que labo dans mon repo KermicLab », puis « livre le labo ». La fusion reste soumise à la CI verte et le déploiement doit être vérifié. | fait |

## Correctif de qualification — chat et navigation

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Relire et fusionner le correctif du chevauchement chat/navigation après CI verte | Branche `fix/chat-navigation-hauteur`, suivi [#427](https://github.com/Kermic974/KermicLab/issues/427) | Blocage reproduit à 1 280 × 720 pendant la qualification du pilote S6 ; revue du CODEOWNER requise par AGENTS.md | CI au SHA final, revue/fusion humaines constatées ; pilote resynchronisé et test du parcours rejoué | à faire |

## Adoption S7 et livraisons S7 → S10

Suivi : [#427](https://github.com/Kermic974/KermicLab/issues/427). [Chaîne de livraison](evaluation/livraison-s7-s10.md).

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Examiner les décisions D7-1 à D7-8 et adopter le contrat S7 par revue/fusion après CI verte | [ADR 0043](decisions/0043-adoption-evaluation-s7.md), [S7 v1.0.0](referentiel/normes/S7-v1.0.0.md), [PR #428](https://github.com/Kermic974/KermicLab/pull/428) | Validation humaine requise par AGENTS.md ; aucune reconstruction fictive de faits V0 | Fusion humaine constatée à `3e504246`, CI GitHub verte ; Windows : 1 034 tests unitaires et 1 207 tests navigateur réussis, un ignoré | fait |
| Relire les critères, cibles, diagnostics et limites du pilote S7 avant qualification publique | [Matrice S7-01 à S7-20](referentiel/normes/S7-v1.0.0.md), dépendance [S6 #384](https://github.com/Kermic974/KermicLab/issues/384) | Un PASS structurel ne valide ni la justesse pédagogique ni les affirmations clientes | Revue humaine consignée avec version/périmètre ; aucun champ relue rempli par l'agent | à faire |
| Revoir et fusionner le lot S7-B après CI verte | PR liée au [suivi #427](https://github.com/Kermic974/KermicLab/issues/427), [contrats et limites](evaluation/contrats-s7.md) | CODEOWNER requis par AGENTS.md ; les schémas, correcteur et rapports ne sont pas encore branchés sur les pages | Fusion humaine constatée sur main, puis lot d'intégration et qualification publics | à faire |

## Espace Métiers (chantier Métiers)

Plan : [chantier Métiers](chantiers/metiers.md), [ADR 0042](decisions/0042-referentiel-metiers-onisep.md), [ADR 0045](decisions/0045-donnees-france-travail-metiers.md).

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Récupérer les données métiers de l'ONISEP | data.gouv.fr, jeux « Idéo-Fiches métiers » et « Idéo-Métiers Onisep » | Analyse et import du chantier | Extrait `referentiel/sources/onisep/ideo-metiers-2026-11-24.json` versionné (accès réseau ouvert à `data.onisep.fr` et `static.data.gouv.fr` dans l'environnement cloud) | fait |
| Accepter la licence ODbL des données ONISEP | [ADR 0042 §2](decisions/0042-referentiel-metiers-onisep.md), `referentiel/sources/onisep/README.md` | La licence est l'ODbL (et non Etalab) : attribution obligatoire (en place) et partage à l'identique des bases dérivées publiées (`metiers-v0.json`, `dist/metiers.json`) | Décision notée dans l'ADR 0042 ; sinon retirer les champs ONISEP avant publication | à faire |
| Vérifier les 21 correspondances métier ↔ fiche ONISEP choisies par l'agent | `referentiel/metiers-v0.json` (champ `onisep`), liste dans le chantier Métiers | Rapprochements non exacts (ex. « Resp. logistique » → ingénieur logistique, « Content Strategist » → concepteur-rédacteur) | Correspondances confirmées ou corrigées par une PR | à faire |
| Valider l'ADR 0042 (format v2, import ONISEP) | [ADR 0042](decisions/0042-referentiel-metiers-onisep.md) | Décision de structure des données et de source externe | ADR passée au statut accepté | à faire |
| Récupérer le ROME 4.0 et la BMO en données ouvertes | data.gouv.fr ; hôtes `api.francetravail.fr`, `www.francetravail.org`, `dares.travail-emploi.gouv.fr`, `data.dares.travail-emploi.gouv.fr` ajoutés au réseau de l'environnement cloud KermicLab | Lots 7 et 9 du chantier | Extraits `rome-4.0-v62.json` et `bmo-2026.json` versionnés dans `referentiel/sources/france-travail/` | fait |
| Valider l'ADR 0045 (données de France Travail) | [ADR 0045](decisions/0045-donnees-france-travail-metiers.md) | Choix des sources, affichage des débouchés à un public mineur | ADR passée au statut accepté | à faire |
| Vérifier les 7 codes ROME choisis par l'agent et les 57 codes précisés | `referentiel/metiers-v0.json` (champ `rome`), liste dans le chantier Métiers (lot 7) | Métiers sans code ONISEP (ex. « Chargé d'affaires » → D1407 technico-commercial) ; les métiers proches et conditions de travail en découlent | Codes confirmés ou corrigés par une PR, puis `npm run import:rome -- <extrait> --appliquer` | à faire |
| Créer une application sur francetravail.io, s'abonner à l'API Marché du travail et enregistrer ses réponses | [francetravail.io](https://francetravail.io/produits-partages/catalogue) | Lot 8 (import préparé) : tension de recrutement par code ROME | Pour chaque code de `npm run import:marche -- --codes`, enregistrer depuis la console de l'API la réponse JSON de l'indicateur de tension (`PERSP_2`, territoire France) dans un même dossier, puis `npm run import:marche -- <dossier> --extrait referentiel/sources/france-travail/marche-AAAA-TN.json --date AAAA-MM-JJ` et `--appliquer` (ou déposer le dossier dans le chat). Aucun identifiant dans le dépôt | à faire |
| Lire les conditions d'utilisation de francetravail.io | [francetravail.io](https://francetravail.io) | Réutilisation publique d'indicateurs dérivés dans un service en partie payant ; attribution exigée | Décision notée dans l'ADR 0044 | à faire |
| Vérifier les rattachements à l'enquête BMO choisis par l'agent : 66 codes `fap` de métiers et la table des 384 familles ROME | `referentiel/metiers-v0.json` (champ `fap`), `referentiel/regles-bmo.json` | Rattachements faits à la main (ex. « Data Analyst » → groupe des ingénieurs informatiques M2X90) ; ils fixent les perspectives affichées | Codes confirmés ou corrigés par une PR, puis `npm run import:bmo -- <extrait> --appliquer` | à faire |
| Télécharger la table de passage FAP 2021 ↔ ROME (facultatif) | [DARES, nomenclature des FAP 2021](https://dares.travail-emploi.gouv.fr/donnees/la-nomenclature-des-familles-professionnelles-2021) | Contrôle croisé des rattachements BMO ; le site de la DARES bloque les téléchargements automatisés | Fichier déposé dans le chat ou dans `referentiel/sources/france-travail/` | à faire |
| Relire les 79 associations métier → disciplines (38 de la V5, 41 de la vague pilote), les 26 disciplines « proposition » et les règles ROME | `referentiel/metiers-v0.json`, `referentiel/regles-metiers.json` | Associations reprises de la maquette V5 ou proposées par un agent (gestes, niveaux d'accès, notions) ; public mineur | Champs `correspondance: "validee"` et `relue` renseignés par un humain | à faire |
| Relire les 1 131 associations métier → disciplines (38 de la V5, 41 de la vague pilote, 32 de la vague 1, 1 020 des vagues complémentaires 2 à 11), les gestes et contextes rédigés par l'agent, les 37 disciplines « proposition » et les règles ROME ; arbitrer les 12 métiers de combat écartés (`referentiel/vagues/vague-07.json`, champ `exclu`) et les métiers sensibles retenus (armurier, démineur, thanatopracteur, conseiller funéraire) | `referentiel/metiers-v0.json`, `referentiel/vagues/`, `referentiel/regles-metiers.json` | Contenus préparés par un agent ; public mineur | Champs `correspondance: "validee"` et `relue` renseignés par un humain ; décision sur les métiers écartés notée dans le chantier | à faire |

## Relecture humaine vérifiable (ADR 0039)

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Valider la durée de conservation du journal (5 ans après la relecture, proposée) | [ADR 0039](decisions/0039-relecture-humaine.md), registre `relectures_humaines` | Le journal est append-only : la purge automatique n'est pas branchée tant que la durée n'est pas confirmée. Le lien vers le compte est déjà retiré à sa suppression | Durée acceptée, ou une autre durée écrite dans l'ADR et le registre | à faire |
| Confirmer que les comptes locaux peuvent être relecteurs | ADR 0039 §2 | Les rôles sont aujourd'hui attribués aux comptes locaux (l'OAuth n'est pas ouvert). Le lien est l'identifiant aléatoire du compte, pas l'identifiant de connexion | Décision notée : comptes locaux acceptés, ou réservés aux futurs comptes OAuth | à faire |
| Relire le paragraphe « Relecture humaine des notions » de la page Confidentialité | `web/confidentialite.html` | Nouveau traitement : données d'adultes relecteurs, pseudonymisées, public mineur sur le reste du site | Texte validé ou corrigé | à faire |

## Adoption S6 (ADR 0033)

Suivi : [#384](https://github.com/Kermic974/KermicLab/issues/384).

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Relire et fusionner la PR d’adoption S6 après CI verte | [PR #385](https://github.com/Kermic974/KermicLab/pull/385), [norme](referentiel/normes/S6-v1.0.0.md), [ADR 0033](decisions/0033-adoption-contrats-s6.md) | AGENTS.md exige la validation humaine ; le plan place cette adoption avant l’implémentation technique | Fusion constatée le 18 novembre 2026 à `8eb022e9`, CI verte ; PR des schémas débloquée | fait |
| Relire et fusionner les schémas S6 après CI verte | [PR #389](https://github.com/Kermic974/KermicLab/pull/389), [contrats et limites](../experiences/README.md) | Validation humaine requise par AGENTS.md ; dépendance de la PR 03 du validateur | Fusion constatée à `751b3fa4`, CI GitHub verte ; un incident réseau navigateur local a été rejoué avec succès | fait |
| Relire et fusionner la PR du validateur S6 après CI verte | [PR #421](https://github.com/Kermic974/KermicLab/pull/421), [guide du validateur](../experiences/README.md) | Validation humaine requise par AGENTS.md ; les compléments canoniques et le pilote en dépendent | Fusion constatée à `6f121846`, CI GitHub et Windows finale vertes | fait |
| Adopter les cibles candidates et l’extension explicite de migration S6 | PR 04 liée au [suivi #384](https://github.com/Kermic974/KermicLab/issues/384), [ADR 0042](decisions/0042-extension-migration-s6.md), [journal des cibles](experiences/cibles-et-extension-s6.md) | Les candidats review et les sources nouvelles ne peuvent bénéficier de la compatibilité historique sans revue et adoption humaines ; aucune validation pédagogique n’est présumée | PR 04 relue et fusionnée avec CI verte ; la PR du pilote peut appliquer l’annexe adoptée | à faire |

## Gamification unifiée (ADR 0032)

Suivi : [issue #381](https://github.com/Kermic974/KermicLab/issues/381) (validation de l'ADR) et [issue #382](https://github.com/Kermic974/KermicLab/issues/382) (relecture des liens pédagogiques).

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Valider l'ADR 0032, dont la synchronisation de la maîtrise (option 2, mise en œuvre) | [ADR 0032 §5](decisions/0032-gamification-unifiee.md) | Données d'élèves (public mineur) : l'agrégat de maîtrise rejoint l'instantané chiffré du compte local | ADR passée au statut accepté ; sinon retirer la clé de `CLES_FACULTATIVES` (`web/app.js`) | à faire |
| Relire les prérequis ajoutés hors mathématiques et compléter ceux du catalogue privé | 51 `catalogue/*/fiche.md` publiques ; dépôt `maquettes-catalogue` | Liens pédagogiques proposés par un agent : une personne compétente doit les confirmer | Prérequis relus, corrigés si besoin ; ceux du catalogue privé ajoutés | à faire |

## Fournisseurs de connexion

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Préparer les applications Microsoft, Google et Apple et déposer les secrets côté Worker | Consoles des fournisseurs et [chantier Authentification](chantiers/authentification.md) | Les boutons affichent un écran d'attente jusqu'à la configuration et à la validation du parcours OAuth | Confirmer l'inscription des applications et les URL de rappel, sans communiquer les secrets dans un ticket | à faire |

## Lab « Le système solaire » publié

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Faire relire le lab par une personne compétente en sciences (grille v1) | `Sample/lab/systeme-solaire.html`, ou `https://kermiclab.online/labs/systeme-solaire/` après déploiement ; grille de `docs/chantiers/validation-maquettes.md` | Public mineur : les faits ont été vérifiés par l'agent, mais aucune relecture humaine n'a encore eu lieu | Relecture consignée dans `Sample/lab/systeme-solaire.md` (date, relecteur, corrections éventuelles) | à faire |
| Vérifier le lab en ligne sur téléphone et sur ordinateur | `https://kermiclab.online/#labs`, carte « Le système solaire » | Le rendu WebGL dépend de l'appareil ; les tests tournent en Chromium sans GPU | Le ciel s'affiche et tourne, ou le message de secours apparaît et les onglets Explication et Mission restent lisibles | à faire |

## Publication programmée du blog, test de fumée, environnement Cursor (issues #312, #261, #284)

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Vérifier la première exécution quotidienne après la fusion | [Actions → CI/CD](https://github.com/Kermic974/KermicLab/actions/workflows/ci.yml), exécutions de type « schedule » (vers 6 h, La Réunion) | Une exécution planifiée ne peut pas être essayée avant la fusion sur `main` ; GitHub peut la retarder | Le job « Blog à publier aujourd'hui ? » affiche « blog à jour » ou la liste des articles à publier ; le jour d'un article programmé, il apparaît sur `/blog/` | à faire |
| Savoir que les articles déjà en ligne et datés dans le futur seront retirés jusqu'à leur date | `blog/` (articles `validé` datés après le jour de la fusion) | Avant ce changement, tout article validé sortait dès la fusion ; au premier déploiement, ceux dont la date n'est pas arrivée disparaissent du site puis reviennent à leur date | Décision assumée, ou date des articles concernés ramenée au jour de la fusion | à faire |
| Essayer l'environnement Cursor | Cursor → agent en arrière-plan sur le dépôt ; `.cursor/environment.json` | Le fichier n'a pas pu être essayé hors de Cursor | `npm run ci` passe dans l'agent Cursor | à faire |
| Réglages laissés au propriétaire par l'issue #284 | Jeton des PR de la roadmap, protection de `main`, réglage de build Cloudflare (`npm run build`, sortie `dist`) | Hors de portée d'un agent | Réglages vérifiés | à faire |

## Google Analytics soumis au consentement (ADR 0027)

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Valider l'ADR 0027 et le texte de la page Confidentialité — [issue #320](https://github.com/Kermic974/KermicLab/issues/320) | `docs/decisions/0027-google-analytics-consentement.md` ; `web/confidentialite.html` (section « Mesure d'audience Google Analytics ») | Exception au principe « aucune donnée personnelle collectée » : cookies et données de navigation traités par Google pour les visiteurs qui acceptent. Validation juridique à prévoir : consentement des mineurs de moins de 15 ans (accord conjoint d'un parent), transfert hors UE, registre des traitements | Statut de l'ADR passé à « accepté » ; texte validé ou corrigé | à faire |
| Régler la propriété GA4 `G-7ZGW294NN8` — [issue #321](https://github.com/Kermic974/KermicLab/issues/321) | [Google Analytics](https://analytics.google.com/) → Administration : « Collecte de données » (signaux Google désactivés), « Conservation des données » (2 mois), « Paramètres de partage des données du compte » (tout décocher), pas d'association Google Ads ; accepter l'avenant relatif au traitement des données | Le code désactive déjà les signaux publicitaires ; ces réglages côté Google ne se font que dans le compte du propriétaire | Réglages visibles dans l'administration GA4 | à faire |
| Vérifier la mesure en production après la fusion — [issue #322](https://github.com/Kermic974/KermicLab/issues/322) | `https://www.kermiclab.online/` en navigation privée : sans réponse puis après « Refuser », aucune requête vers `googletagmanager.com` (outils du navigateur, onglet Réseau) ; après « Accepter », la visite apparaît dans GA4 → Rapports → Temps réel | La session de travail n'a pas accès au compte Google ni au site déployé | Visite visible en temps réel après accord, aucune requête Google après refus | à faire |

## Back-office (ADR 0026)

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Valider l'ADR 0026 (back-office) | `docs/decisions/0026-back-office.md` | Clé partagée, réglages à chaud, analyse des requêtes, profils pseudonymes, instructions complémentaires des harness : décisions d'architecture et de vie privée | Passer le statut de l'ADR à « accepté » | à faire |
| Créer le secret `BACKOFFICE_JETON` (32 caractères aléatoires au moins) — [issue #311](https://github.com/Kermic974/KermicLab/issues/311) | `cd worker && npx wrangler secret put BACKOFFICE_JETON`, ou Cloudflare → Workers → kermiclab-api → Settings → Variables and Secrets | Sans ce secret, le back-office reste fermé (503). Ne le donner qu'aux personnes qui administrent le site | Ouvrir `https://kermiclab.online/admin/`, saisir la clé : la vue d'ensemble s'affiche | à faire |
| Vérifier que la migration `0002_backoffice.sql` est appliquée | Job « Déploiement Cloudflare » après la fusion sur `main` | Les tables du back-office sont créées par la CI ; sans elles, le site fonctionne comme avant et le back-office affiche « Migration 0002 à appliquer » | Dans `/admin/`, l'en-tête n'affiche pas « Migration 0002 à appliquer » | à faire |
| Relire la page Confidentialité mise à jour | `web/confidentialite.html` | Deux traitements sont ajoutés : compteurs de sécurité par pseudonyme (30 jours) et télémétrie des modèles (90 jours). Validation juridique du texte et de la base légale pour un public mineur | Texte validé, ou corrections demandées | à faire |
| Décider quand activer les garde-fous | `/admin/` → Harness → Sécurité et garde-fous | Ils sont en observation : les profils sont classés sans restriction, le temps de mesurer les faux positifs | `GARDE_FOUS_ACTIFS` activé, bandeau « Garde-fous appliqués » dans l'écran Sécurité | à faire |
| Valider l'ADR 0031 (souscriptions et sous-module financier) et les offres pressenties | `docs/decisions/0031-souscriptions-financier.md`, `/admin/` → Souscriptions | Gratuit, Solo, Parent et Professeur sont proposés au statut « projet » avec des prix et des hypothèses d'usage à confirmer ; les prix des modèles (relevés le 2026-11-18) et les frais de paiement sont à vérifier | Statut de l'ADR à « accepté » ; chaque offre enregistrée au statut voulu dans `/admin/` → Souscriptions | à faire |
| Valider l'ADR 0036 (coûts fixes répartis par abonnés visés, Finance simplifiée) et les abonnés visés de chaque offre | `docs/decisions/0036-finance-simplifiee.md`, `/admin/` → Souscriptions → Finance simplifiée | Les abonnés visés pressentis (Gratuit 150, Solo 25, Parent 20, Professeur 5) pilotent la répartition des coûts fixes et le prix calculé en mode marge | Statut de l'ADR à « accepté » ; abonnés visés enregistrés | à faire |
| Décider quand activer le contrôle d'accès par rôle | `/admin/` → Harness → Rôles et accès | Préparé, non appliqué : il faut d'abord ouvrir les comptes et brancher la décision d'accès sur les routes (chantier back-office, étape 2) | Décision notée dans `docs/chantiers/back-office.md` | reporté |
| Valider l'ADR 0034 (rôles cumulatifs, souscription choisie par le compte, coûts affinés) | `docs/decisions/0034-roles-cumulatifs-souscriptions.md`, `/admin/` → Utilisateurs et Souscriptions, « Mon compte » → Mon abonnement | Un compte cumule désormais plusieurs rôles et le rôle de sa souscription ; un compte en ligne change de niveau lui-même, **sans paiement** pendant la phase de développement (`SOUSCRIPTIONS_LIBRE_CHOIX` à `true`). La migration D1 `0009` s'applique au déploiement | Statut de l'ADR à « accepté » ; après déploiement, changer de niveau depuis « Mon compte » et voir le changement dans `/admin/` → Utilisateurs | à faire |
| Créer `CLOUDFLARE_ACCOUNT_ID` et le secret `CLOUDFLARE_TARIFS_TOKEN` pour charger les tarifs des modèles | Cloudflare → Mon profil → Jetons d'API → créer un jeton personnalisé avec la seule permission **Account → Workers AI → Read** ; puis `cd worker && npx wrangler secret put CLOUDFLARE_TARIFS_TOKEN` et `npx wrangler secret put CLOUDFLARE_ACCOUNT_ID` (identifiant à 32 caractères, visible dans le tableau de bord) | Le bouton « Charger les tarifs Cloudflare (AI Gateway) » de `/admin/` → Souscriptions lit le catalogue de modèles (`ai/models/search`) ; sans ces deux valeurs, il reste désactivé et les prix se saisissent à la main | Le bouton est actif ; un clic remplit les prix d'entrée, de sortie et de cache des trois modules | à faire |
| Passer `SOUSCRIPTIONS_LIBRE_CHOIX` à `false` à l'ouverture du paiement en ligne | `/admin/` → Harness → Rôles et accès, ou `worker/wrangler.toml` | En phase de développement, le paiement est considéré comme acquis : tout compte en ligne peut passer à une offre payante. À la mise en place du paiement (chantier TVA et paiement, issue #121), seules les offres « actives » restent proposées et une offre payante attend le paiement (`402 paiement-requis`) | « Mon compte » n'affiche plus la mention « Phase de développement » | reporté |

## Projets de la feuille de route (docs/projets.md)

- **Fait par l'agent** (2026-11-07) : 9 épiques `[Projet] …` (#164 à #172), 35 sous-issues (#173 à #207) et rattachement
  de #47, #121 et #160 ; labels `epic`, `projet:*` et `horizon:*` créés (couleurs et descriptions appliquées par le workflow
  « Labels » à la fusion sur `main`).
- **À faire** (facultatif) : créer les tableaux GitHub Projects (vue Kanban par projet). L'agent n'a pas accès à l'API
  Projects (jeton limité au dépôt).
- **Où** : sur votre poste, à la racine du dépôt : `gh auth refresh -s project` puis `bash scripts/configurer-projets.sh`.
- **Pourquoi** : suivre l'avancement de chaque chantier en colonnes (À faire, En cours, Fait) ; les épiques et sous-issues
  suffisent déjà au suivi sans tableau.
- **Comment confirmer** : l'onglet [Projects](https://github.com/Kermic974/KermicLab/projects) du dépôt liste les 9 tableaux
  « KermicLab · … », chacun avec son épique et ses sous-issues. Relancer le script après l'ajout de nouvelles issues.
- **Statut** : à faire

## Déploiement sûr : migrations D1, test de fumée, retour arrière (issue #178)

| # | Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|---|
| 41 | Après la fusion, suivre le premier déploiement ; si l'étape « Instantané avant déploiement » avertit d'un échec, ajouter au jeton `CLOUDFLARE_API_TOKEN` les droits **Workers Scripts : Read** et **Cloudflare Pages : Read** (en plus des droits d'écriture déjà utilisés pour déployer) | Actions → CI/CD → Déploiement Cloudflare ; https://dash.cloudflare.com/profile/api-tokens | Sans lecture des déploiements, pas d'instantané, donc pas de retour arrière automatique. La première exécution des migrations applique `0001_schema_initial.sql` (uniquement des `CREATE … IF NOT EXISTS`) : elle ne modifie aucune donnée | Étapes « Instantané », « Migrations D1 » et « Test de fumée » vertes ; la console D1 contient la table `d1_migrations` avec `0001_schema_initial.sql` | fait (2026-11-07) : après #218, run [42396707935](https://github.com/Kermic974/KermicLab/actions/runs/42396707935) entièrement vert — instantané (droits de lecture du jeton suffisants), migrations, Worker, Pages et test de fumée ; aucun retour arrière nécessaire. Le premier déploiement (#217) avait révélé deux défauts, corrigés par #218 |

## Grille de relecture dans les PR de notion (issue #202)

| # | Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|---|
| 43 | Ajouter le contrôle « Grille de relecture » aux contrôles obligatoires de la protection de `main` ; à chaque PR de notion, ouvrir l'aperçu Cloudflare Pages puis cocher la section « Relecture pédagogique » | GitHub → Settings → Branches → règle de `main` → « Require status checks » ; corps de chaque PR de notion | Sans contrôle obligatoire, une PR de notion pourrait être fusionnée avec sa grille vide | Une PR qui modifie un `contenu.json` reste bloquée tant qu'une case de la grille est vide, puis passe au vert une fois tout coché | à faire |
| Relire la fiche Objets techniques 6e v1.0.4 et son aperçu sur téléphone et ordinateur | [PR #502](https://github.com/Kermic974/KermicLab/pull/502) | Vérifier notamment la distinction entre la chaîne d’information et le rôle de l’actionneur | Sept critères de la section « Relecture pédagogique » vérifiés, puis revue humaine du CODEOWNER | à faire |

## Relecture des jeux intégrés (issue #175)

| # | Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|---|
| 42 | Valider la [grille jeux-v1](chantiers/validation-maquettes.md#grille-de-relecture-jeux-v1), puis relire les neuf jeux (règles, Académie, conseils, commandes) en jouant sur téléphone et ordinateur ; tracer chaque relecture dans `fiche.md` (`relue`, `relue-version`, `relue-grille: jeux-v1`) et dans le [suivi de `docs/jeux.md`](jeux.md#4-relecture-des-jeux-intégrés) | Site en ligne, onglet Jeux ; une PR par lot de jeux relus | Public mineur : seule une relecture humaine garantit des règles justes et des conseils qui ne trompent pas (condition de sortie de la phase 0) | Le build affiche « Relecture des jeux : 9 jeu(x) relu(s) sur 9 » ; l'issue #175 peut alors être fermée | à faire |

## Relecture pédagogique des notions (issue #176)

| # | Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|---|
| 40 | Valider la [grille de relecture v1](chantiers/validation-maquettes.md#grille-de-relecture-v1), puis relire les 20 notions les plus servies ([premier lot listé](chantiers/validation-maquettes.md#premier-lot-de-notions-à-relire-issue-176)) et tracer chaque relecture dans `fiche.md` (`relue`, `relue-version`, `relue-grille`) | Liste : `npx wrangler d1 execute kermiclab-kpi --remote --command "SELECT maquette_id, COUNT(*) AS n FROM evenements WHERE type = 'maquette_servie' GROUP BY maquette_id ORDER BY n DESC LIMIT 20;"` ; relecture sur le site, téléphone et ordinateur ; une PR par lot de notions relues | Public mineur : seule une relecture humaine garantit l'exactitude et l'adaptation à l'âge (condition de sortie de la phase 0) | Le build affiche « Relecture : 20 notion(s) relue(s) » ou plus ; l'issue #176 peut alors être fermée | à faire |

## Compte local et synchronisation pseudonymisée (ADR 0024)

| # | Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|---|
| 38 | ~~Fixer la durée de conservation des données pseudonymisées~~ : **365 jours sans activité** (fait le 2026-11-07, purge par le cron) ; confirmer le passage de l'ADR 0024 à « accepté » | [ADR 0024](decisions/0024-compte-local-synchro-pseudonymisee.md) ; chantier RGPD | Point de contrôle humain et juridique : données en ligne conservées mais illisibles en cas d'oubli | Durée inscrite dans l'ADR et la page de confidentialité (fait) ; statut de l'ADR passé à « accepté » | à faire (statut de l'ADR) |
| 39 | ~~Créer le secret `COMPTES_LOCAUX_SECRET`~~ (fait le 2026-11-07 : 64 caractères aléatoires générés et déposés directement dans les secrets du Worker `kermiclab-api` par l'API Cloudflare, valeur jamais affichée ni copiée ailleurs ; la CI ne le remplace pas). ~~Appliquer `worker/schema-compte-local.sql`~~ (fait le 2026-11-07 par l'API Cloudflare : tables `comptes_locaux`, `sessions_locales`, `donnees_pseudonymes` et leurs index créés dans `kermiclab-kpi`, données existantes intactes). Reste : vérifier en production après fusion et déploiement | Pour réappliquer (sans effet si déjà fait) : `cd worker && npx wrangler d1 execute kermiclab-kpi --remote --file=schema-compte-local.sql` | Les routes `/api/compte-local/` ne sont en ligne qu'après fusion de la branche et déploiement du Worker. **Ne jamais supprimer ni remplacer ce secret** : il sert aux empreintes des identifiants et mots de passe ; le perdre rend les comptes en ligne inutilisables (les données chiffrées restent récupérables avec un nouveau compte et la même phrase secrète) | Secret visible dans Workers & Pages → `kermiclab-api` → Settings → Variables and Secrets (fait) ; après fusion et déploiement, `GET /api/compte-local/etat` renvoie `{"disponible":true}` ; activer la synchronisation puis récupérer les données sur un second navigateur | à vérifier après fusion |
| 44 | ([#387](https://github.com/Kermic974/KermicLab/issues/387)) Valider la clé de synchronisation, l'appairage, la réinitialisation du mot de passe par le support et « Ce que Kermiclab sait de moi » (ADR 0024 §2 bis, §3 bis, §3 ter) ; définir la procédure de vérification d'identité avant une réinitialisation | PR de la branche, [ADR 0024](decisions/0024-compte-local-synchro-pseudonymisee.md) ; back-office → Utilisateurs | Le support remet un mot de passe provisoire à la seule personne qui donne l'identifiant unique : sans contrôle d'identité (question convenue, parent du compte enfant…), quelqu'un qui connaîtrait l'identifiant d'un autre pourrait obtenir l'accès à son compte (pas à ses données synchronisées, qui restent chiffrées). La migration D1 `0008` est appliquée au déploiement | Après déploiement : activer la synchronisation, « Ajouter un appareil » sur un second navigateur ; dans le back-office, rechercher un identifiant unique et réinitialiser son mot de passe, puis se connecter avec le mot de passe provisoire | à faire |

## Contributions au contenu : profils Prof et Contributeur (ADR 0023)

| # | Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|---|
| 35 | ~~Valider l'ADR 0023~~ (fait le 2026-11-07) ; attribuer les premiers rôles (après l'activation des comptes, ADR 0017) | [ADR 0023](decisions/0023-contributions-contenu-prof-contributeur.md) ; Cloudflare → D1 → base des comptes → console : `UPDATE comptes SET role = 'prof' WHERE id = '<id du compte>';` (l'identifiant est donné par `/auth/me` une fois connecté) | Un rôle n'est jamais auto-attribué ; contributeurs et profs sont des adultes connus du projet | ADR accepté (fait) ; le compte voit « Contribuer au contenu » dans Profil | à faire (rôles) |
| 36 | Valider la charte du contributeur (`charte-contributeur-v1` : exactitude, public mineur, aucune donnée personnelle, cession au projet) et la licence du contenu | Textes `contribCharteTitre` / `contribCharteTexte` de `web/i18n/fr.json` ; page de confidentialité | Point de contrôle juridique : droits sur les textes publiés, information des contributeurs | Texte validé ou corrigé (toute modification fait passer la version à `-v2`) ; confidentialité mise à jour | à faire |
| 37 | Créer le label GitHub `contribution-validee` | `.github/labels.json`, workflow « Labels » | Les validations ouvrent une issue portant ce label | Le label est créé automatiquement à la fusion sur `main` ; vérifier sa présence dans les labels du dépôt | automatisé (à vérifier après fusion) |

Démonstration sans compte, pour relire les écrans : `https://kermiclab.online/?demo=contributions#contributions`.

## Mes cahiers : constructeur enrichi par l'IA (ADR 0019, ADR 0022)

- **Fait** (2026-11-07) : alias de modèle `custom/sonnet-5-5` (`anthropic/claude-sonnet-5.5`) créé sur `kermiclab-gateway`
  (confirmé par le propriétaire).
- **À faire** : après fusion et déploiement (la CI applique `worker/schema.sql`, qui crée la table `cahiers_llm`),
  vérifier dans Configuration le bloc « Mes cahiers » (alias, générations par jour, tokens max, skill « Constructeur de
  cahiers »). Puis, avec « Utiliser l'IA » activé, créer un cahier d'exercices sur deux notions et vérifier qu'il s'ouvre
  avec « Enrichi par l'IA (custom/sonnet-5-5) ». En cas de « construit à partir du catalogue », consulter les logs du
  Worker (`llm cahier fournisseur ou sortie invalide`) et le journal de l'alias dans AI Gateway.

## Assistant IA de l'écran Utilisateurs (ADR 0035)

- **À faire** : après fusion et déploiement, ouvrir `/admin/` → Utilisateurs → « Assistant IA » sur un compte de test,
  écrire « exporte ses données » puis « passe-le en surveillé 7 jours » et vérifier que les actions proposées
  s'appliquent d'un clic. Aucun nouvel alias : l'assistant réutilise `custom/haiku` (déjà créé, crédits chargés).
- **Où** : https://kermiclab.online/admin/ et Cloudflare → AI → AI Gateway → `kermiclab-gateway` → Logs.
- **Pourquoi** : valider le comportement réel de Haiku sur des consignes d'administration avant usage courant.
- **Comment confirmer** : journal de la gateway en statut 200 sur `custom/haiku`, ligne `assistant.proposition` dans
  l'écran Journal, module `assistant-utilisateurs` dans Télémétrie.

## Défi express généré par l'IA (ADR 0018)

- **Fait** (2026-11-06) : alias de modèle `custom/haiku` créé sur `kermiclab-gateway` (confirmé par le propriétaire).
- **Constaté** (2026-11-06) : en production, chaque appel à `custom/haiku` est rejeté par AI Gateway en **HTTP 402**
  (`rejection_reason: payment_defaulted`) : solde de facturation unifiée à 0 $, aucun rechargement, aucune clé
  fournisseur (BYOK) sur `kermiclab-gateway`. Depuis le correctif, le défi bascule sur Workers AI en attendant.
- **Fait** (2026-11-07) : crédits de facturation unifiée chargés sur AI Gateway ; `/api/defi` renvoie des défis
  générés par `custom/haiku` (vérifié par un appel réel).
- **Vérifier** : activer « Utiliser l'IA » dans Configuration, lancer le défi express ; le journal de la gateway doit
  montrer `custom/haiku` en statut 200 (et non plus 402), et « Détails » du défi le fournisseur `cloudflare-ai-gateway`.
- **Où** : https://kermiclab.online/#defi et Cloudflare → AI → AI Gateway → Billing (option A) ou `kermiclab-gateway` → Provider keys (option B).
- **Pourquoi** : le contenu généré est destiné à des mineurs ; relire un échantillon de défis (exactitude, ton).
- **Comment confirmer** : défis inédits affichés, pastille « préparés par l'IA », signalements éventuels traités.

## Validation de Poker Texas Hold'em v1.1.0

- **À faire** : relire les six leçons et jouer une manche sur téléphone et ordinateur ; valider les règles
  simplifiées annoncées, les conseils sans garantie de gain et les récompenses sans valeur monétaire.
- **Où** : `catalogue/poker-texas-holdem/`, branche `amelioration/poker-gamification`.
- **Pourquoi** : contenu destiné aussi aux mineurs ; validation du CODEOWNER requise avant fusion.
- **Comment confirmer** : revue approuvée après vérification de l'Académie et de « Mes trophées » ; CI verte avant fusion.

## Actualisation automatique de la roadmap

- **À faire** : après fusion du workflow `roadmap.yml`, autoriser **Allow GitHub Actions to create and approve
  pull requests** dans [Settings → Actions → General](https://github.com/Kermic974/KermicLab/settings/actions).
  Cette permission n'a pas pu être vérifiée par l'agent (API GitHub : HTTP 403).
- **Pourquoi** : créer ou actualiser la PR `automatisation/roadmap` avec le jeton éphémère, sans PAT ni IA.
- **Comment confirmer** : lancer « Actualisation de la roadmap » après les trois validations vertes de `main` ;
  une PR factuelle est proposée (ou aucune modification si elle est déjà à jour).
- **Permanent** : fermer puis rouvrir la PR automatique après sa dernière mise à jour pour déclencher sa CI
  (restriction GitHub sur les événements créés par `GITHUB_TOKEN`), puis revue CODEOWNER et CI verte avant fusion.
  Voir [le fonctionnement et les limites](chantiers/ci-cd.md#roadmap-après-fusion).

## Validation du catalogue d'histoire contemporaine

- **À faire** : relire et valider les huit notions `premiere-guerre-mondiale`, `totalitarismes`,
  `seconde-guerre-mondiale`, `guerre-froide`, `decolonisation`, `construction-europeenne`,
  `ve-republique` et `monde-depuis-1990`, notamment les réponses corrigées, les violences historiques,
  les mémoires et les liens avec l'actualité.
- **Où** : [PR #69](https://github.com/Kermic974/KermicLab/pull/69), dossiers
  `catalogue/<id>/` (`fiche.md`, `contenu.json` et `page.html` générée).
- **Pourquoi** : exactitude historique et adaptation au public mineur ; validation humaine du CODEOWNER
  requise avant toute fusion.
- **Comment confirmer** : revue approuvée par le CODEOWNER après lecture des contenus et réalisation
  des exercices ; CI verte avant fusion.
- **À faire** : autoriser les workflows de la PR #69, actuellement en attente d'autorisation
  (`action_required`), puis vérifier leurs résultats. La CI locale passe lint, build, contrôle des pages
  et les 63 tests unitaires ; la suite e2e attend le Chromium géré par Playwright, absent de cet
  environnement. Les 56 exercices des nouvelles pages ont été vérifiés avec Chromium système,
  ainsi que les indices, les défis complets, le rendu mobile et l'absence d'erreurs CSP.

## Fournisseurs LLM actifs

Le routage vers le catalogue reste déterministe et sans appel modèle. Seules les relances pédagogiques proposées sur une page déjà ouverte peuvent utiliser Workers AI ; les demandes hors périmètre sont refusées sans appel. Activation avec `LLM_ACTIF=true`, secret de signature et schéma D1 à jour.

| Service | Coût | Statut |
|---|---|---|
| Cloudflare Workers AI (`AI` binding) | selon tarifs et quotas Cloudflare | principal, à vérifier (action 28) |
| Anthropic (`ANTHROPIC_API_KEY`) | selon le compte Anthropic | repli facultatif, non requis pour Workers AI |
| Cloudflare Workers, Pages, D1, GitHub | selon les offres du compte | utilisés |
| Domaine `kermiclab.online` | acheté | utilisé |

Sans secret Anthropic, le Worker utilise tout de même Workers AI. La clé Anthropic (action 5) n'est sollicitée que si l'appel Workers AI échoue.
Le budget partagé est de **1 000 tokens générés par session navigateur**, expiration serveur absolue de 24 h. Les entrées restent facturables ; supprimer le cookie ou changer de navigateur crée une autre session. Ce n'est pas un plafond financier global. L'accès est gratuit provisoirement ; le contrôle par abonnement est au [backlog #121](https://github.com/Kermic974/KermicLab/issues/121).

## Liste des actions

| # | Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|---|
| 1 | Confirmer le compte GitHub et autoriser le dépôt `trigoLab` | github.com | Source unique de vérité | Le dépôt est accessible à l'agent | fait |
| 2 | Créer ou vérifier le jeton API Cloudflare (Workers Scripts : Edit, Pages : Edit, D1 : Edit, Workers R2 Storage : Edit), associé au compte indiqué par `CLOUDFLARE_ACCOUNT_ID` | [Guide Cloudflare](setup-cloudflare.md) ; https://dash.cloudflare.com/profile/api-tokens | Déploiement par la CI ; le jeton actuel est refusé par l'API D1 (`Authentication error [code: 10000]`) | Secrets `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID` à jour dans GitHub ; le jeton est valide et autorisé sur ce compte (plan Free, gratuit) ; relancer le workflow CI/CD sur `main` : le job « Déploiement Cloudflare » passe au vert | à vérifier à la fusion de la PR « www : chat et cercle » : le job « Déploiement Cloudflare » doit passer au vert |
| 3 | Créer la base D1 : `cd worker && npx wrangler d1 create kermiclab-kpi`, reporter `database_id` dans `worker/wrangler.toml` | Terminal + PR | KPI | `wrangler d1 list` montre la base ; `database_id` est référencé dans `worker/wrangler.toml` ; PR fusionnée | fait |
| 4 | Créer le projet Pages `kermiclab` et activer Web Analytics | Cloudflare → Workers & Pages ; Analytics & Logs → Web Analytics | Hébergement du chat ; mesure d'audience sans cookie | `https://www.kermiclab.online` sert le chat ; les visites apparaissent dans Web Analytics (site `kermiclab.online`) | fait (2026-10-31) : script de mesure ajouté au chat (`web/index.html`), injection automatique désactivée car elle ne s'appliquait pas aux pages servies par Pages ; mode « lite » (exclusion de l'UE) désactivé |
| 5 | (Facultatif) Créer une clé API Anthropic et définir un plafond de dépense | https://console.anthropic.com/settings/keys et /settings/limits | Repli du chat si Workers AI échoue | Secret `ANTHROPIC_API_KEY` dans GitHub ; vérifier qu'une erreur Workers AI peut être relayée par Anthropic sans exposer de clé | à faire si le repli Anthropic est souhaité |
| 6 | Créer un jeton GitHub fine-grained : dépôt `trigoLab` uniquement, permission Issues lecture/écriture | https://github.com/settings/personal-access-tokens/new | Création des issues par le Worker (boucle d'apprentissage) | Secret `KERMICLAB_GITHUB_TOKEN` dans GitHub ; la CI le transmet au Worker comme `GITHUB_TOKEN` au déploiement suivant | fait (2026-10-31) : secret `GITHUB_TOKEN` présent sur le Worker `kermiclab-api` ; issue de test #33 (`support`) créée depuis le chat. Jeton à renouveler avant son expiration (1 an) |
| 7 | Renseigner la variable GitHub `KERMICLAB_API_URL` (URL du Worker après le 1er déploiement) et `ORIGINES_AUTORISEES` dans `wrangler.toml` | Settings → Secrets and variables → Actions | Le chat doit joindre le Worker | Le chat répond à « c'est quoi le sinus ? » | fait par défaut : la CI utilise `https://kermiclab-api.kermic.workers.dev` si la variable est absente ; `ORIGINES_AUTORISEES` contient `www.kermiclab.online`, `kermiclab.online` et `kermiclab.pages.dev` |
| 8 | Protéger `main` (PR obligatoire, contrôles de statut requis, revue CODEOWNER, pas de force push) | À la racine du dépôt, avec `gh` authentifié comme administrateur : `bash scripts/configurer-github.sh` | Sécurité : une PR ne peut pas être fusionnée si ses contrôles échouent ; la revue CODEOWNER est obligatoire | Vérifier dans Settings → Branches que `main` exige les contrôles « Lint, build, tests », « analyser », « Revue des dépendances » et « Scan des secrets », une approbation CODEOWNER et interdit les force-push ; confirmer qu'une PR en échec ne peut pas être fusionnée | à faire (action du propriétaire) |
| 9 | Fournir les versions HTML existantes du cercle trigonométrique | Dépôt privé `maquettes-catalogue` | Maquette de référence | Maquette `trigo-cercle` remplacée, PR validée | à faire |
| 10 | Créer le dépôt **privé** `maquettes-catalogue` + jeton lecture seule (`CATALOGUE_TOKEN`) | github.com/new | Séparer maquettes et moteur | La CI affiche « Récupérer le catalogue privé » et le test « avec CATALOGUE_TOKEN, le catalogue privé est présent et testé » passe au lieu d'être sauté | reporté (2026-11-07, décision du propriétaire : pas de dépôt privé pour le moment ; toutes les pages actuelles sont publiques et couvertes par le contrat navigateur) |
| 11 | Référentiel des notions des programmes de maths (collège → lycée) dans le dépôt privé | `maquettes-catalogue` | Feuille de route du catalogue | Fichier présent | à faire |
| 12 | Compléter l'identité de l'éditeur dans `web/mentions-legales.html` | PR | Obligation légale | PR fusionnée | à faire |
| 13 | Vérifier les exigences d'Anthropic pour les services accessibles aux mineurs | https://www.anthropic.com/legal | Conformité | Décision consignée dans `docs/decisions/` | à faire |
| 14 | Valider juridiquement le consentement parental (< 15 ans) avant « Mon compte » | Conseil juridique | Majorité numérique en France | ADR signé | à faire (phase 3) |
| 15 | Nom de domaine relié au projet Pages | Cloudflare → Domains | Lien public lisible | `https://www.kermiclab.online` sert le chat | fait : `kermiclab.online` acheté (2026-10-31), `www` et domaine nu reliés à Pages ; `kermiclab.ai` abandonné |
| 16 | Valider chaque pull request de maquette | GitHub | Contrôle humain | Revue CODEOWNER | permanent |
| G1 | Relire les neuf notions de géographie : métropolisation, urbanisation, espaces ruraux, risques naturels, changement climatique, ressources, mobilités, migrations, territoires français | [Pull requests du dépôt](https://github.com/Kermic974/KermicLab/pulls) ; `catalogue/<id>/fiche.md`, `contenu.json` et `page.html` | Exactitude pédagogique pour un public mineur : exemples, distinctions entre notions, acteurs et échelles ; aucune fusion sans validation humaine | Revue CODEOWNER approuvée et CI verte sur la PR portant ces notions | à faire |
| S1 | Relire les 23 notions de SVT (vagues 1 à 3) et `evolution`. Doublons tranchés le 2026-11-06 (fusion dans la notion complète, 7 fiches courtes supprimées) : relire en priorité les exercices repris dans `la-cellule`, `ecosystemes-et-biodiversite`, `genetique-et-heredite`, `nutrition-et-digestion` et `seismes-et-volcans` | [Suivi SVT](chantiers/catalogue-svt.md) ; `catalogue/<id>/fiche.md` et `contenu.json` | Public mineur : exactitude scientifique (santé, reproduction, évolution) ; un seul contenu par sujet pour un catalogue lisible | Contenus validés, CI verte | à faire (doublons : fait) |
| 22 | Autoriser la CI, relire et valider les huit notions de philosophie « existence humaine et culture » | [PR #66](https://github.com/Kermic974/KermicLab/pull/66) ; [catalogue](../catalogue/) | Workflows en attente d'autorisation (`action_required`) ; public mineur : exactitude pédagogique, neutralité religieuse et absence de diagnostic sur l'inconscient | Workflows autorisés, CI verte et revue CODEOWNER approuvée, notamment des réponses aux QCM et des présentations des auteurs | à faire |
| 23 | Relire et valider les huit notions d'histoire (Antiquité, Moyen Âge, Renaissance, Temps modernes, Lumières, Révolution française, Napoléon, révolution industrielle) | [PR #68](https://github.com/Kermic974/KermicLab/pull/68) ; `catalogue/<id>/fiche.md` et `contenu.json` | Public mineur : vérifier repères, causes-conséquences, corrections QCM et nuances sur les droits et la colonisation | Revue CODEOWNER approuvée et CI verte avant fusion | à faire |
| 24 | Autoriser les workflows de la PR des notions d'histoire | [Actions de la PR #68](https://github.com/Kermic974/KermicLab/pull/68/checks) | Les workflows indiquent `action_required`, sans job exécuté ; les e2e locaux sont bloqués par le headless shell Playwright absent, malgré la vérification hors ligne des huit pages dans Chromium système | Workflows autorisés puis CI verte | à faire |
| 18 | Activer R2 et créer le bucket `kermiclab-bucket` | Cloudflare → R2 | Stockage des données (ADR 0007) | `wrangler r2 bucket list` montre le bucket | fait |
| 19 | Déconnecter la build Git Cloudflare du Worker `trigolab-dev`, puis supprimer ce Worker | Cloudflare → Workers & Pages → trigolab-dev → Settings → Build → Disconnect ; puis Settings → Delete | Le déploiement passe uniquement par GitHub Actions (Worker `kermiclab-api`) ; deux chemins de déploiement se contredisent | `trigolab-dev` n'apparaît plus dans Workers & Pages | fait (les Workers `trigolab` et `trigolab-dev` n'existent plus au 2026-10-31) |
| 20 | Retirer Cloudflare Access du domaine nu `kermiclab.online` | Cloudflare → Zero Trust → Access → Applications | Site public pour les élèves | `https://kermiclab.online` répond sans page de connexion | fait (2026-10-31, application « trigolab-poc » supprimée) |
| 21 | Désactiver les déploiements de production automatiques de l'intégration Git Cloudflare Pages, ou régler la commande de build sur `npm run build` avec `dist` comme dossier de sortie | Cloudflare → Workers & Pages → kermiclab → Settings → Builds | Elle publiait le dépôt entier sans build et concurrençait la CI. Marquée faite le 2026-10-31, mais le 2026-11-11, après la fusion de la #274, l'intégration Git a de nouveau publié en production l'`index.html` racine (« trigoLab · Cercle trigonométrique ») pendant les 7 minutes du job CI. Le dépôt a désormais un `wrangler.toml` de garde-fou (`pages_build_output_dir = "./dist"`) : sans build, un déploiement Git échoue et laisse le dernier site réussi en ligne | « Production branch deployments » désactivé (les prévisualisations peuvent rester actives), ou commande de build `npm run build` et dossier de sortie `dist` ; après une fusion, `https://www.kermiclab.online/` garde le titre KermicLab, pas « trigoLab » | fait (2026-11-11, 16h58 heure de La Réunion) : via l'API Cloudflare, déploiements de production de l'intégration Git désactivés (`production_deployments_enabled: false`), prévisualisations conservées avec `npm run build` → `dist` ; production restaurée sur le dernier déploiement CI réussi (dc54bb0). À confirmer à la prochaine fusion : le site doit garder le titre KermicLab |
| 17 | Décider du passage du dépôt en public | Settings → General | Open source | Visibilité changée par le propriétaire | à faire (plus tard) |
| 25 | Relire et valider les huit notions de géographie : mondialisation, mers-oceans, union-europeenne, dynamiques-territoriales, france-regions, espaces-productifs, tourisme et afrique-australe | PR du catalogue ; références dans chaque `catalogue/<id>/fiche.md` | Exactitude pour un public mineur : repères régionaux datés de 2026, distinction UE/euro/Schengen, ZEE, tourisme et limites de l'étude de Maputo | Relecture des niveaux et corrigés, exercices parcourus, CI verte et approbation du CODEOWNER avant fusion | à faire |
| 26 | Autoriser les workflows de la PR géographie et traiter séparément l'installation des dépendances du Worker dans la CI | [PR #71](https://github.com/Kermic974/KermicLab/pull/71) ; `.github/workflows/ci.yml` et `worker/package.json` | Le run 41318570992 est `action_required`, sans job exécuté. Localement, `npm ci` à la racine ne fournit pas `jose`, déclaré dans le Worker : la suite complète nécessite aussi ces dépendances, indépendamment du catalogue | Workflows autorisés, dépendances du Worker disponibles et CI verte avant fusion ; aucune modification de dépendances ou de workflow dans cette contribution | à faire |
| 27 | Autoriser les workflows de la PR EMC et relire les douze notions avant fusion | [PR #74](https://github.com/Kermic974/KermicLab/pull/74) | GitHub attend une autorisation pour exécuter les workflows ; validation pédagogique du CODEOWNER requise pour le public mineur | Workflows CI/CD et sécurité verts, puis revue CODEOWNER approuvée | à faire |
| 28 | Vérifier l'accès Workers AI, ses conditions pour mineurs et les coûts avant activation en production | [Tableau de bord Cloudflare](https://dash.cloudflare.com/) ; [tarifs Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/) | Le modèle `@cf/meta/llama-3.3-70b-instruct-fp8-fast` utilise le binding `AI`, sans clé API ; le quota de 1 000 tokens de sortie par session n'est pas un plafond global de dépense | Confirmer l'accès/conditions du modèle et les quotas/tarifs du compte, vérifier les options d'alerte/coût ; après déploiement ouvrir une page puis choisir une relance, contrôler les sources, métadonnées et compteur | à faire |
| 29 | Créer `LLM_SESSION_SECRET` (au moins 32 caractères aléatoires), valider le cookie technique et vérifier la migration D1 | [Secrets GitHub du dépôt](https://github.com/Kermic974/KermicLab/settings/secrets/actions) ; Cloudflare → Worker `kermiclab-api` → Settings → Variables and Secrets | Signature du quota serveur ; aucune clé ni historique dans le chat. Le cookie navigateur peut être bloqué comme cookie tiers entre Pages et workers.dev : aucun appel n'est autorisé sans cookie valide | Secret ajouté sans le partager dans une issue/chat ; CI applique `worker/schema.sql`, le Worker possède `sessions_llm` ; vérifier l'expiration 24 h, le refus après quota et les règles de confidentialité. L'activation est demandée par le propriétaire et préparée avec `LLM_ACTIF=true` ; `false` reste l'arrêt d'urgence | à faire |
| 30 | Déployer l'activation LLM et confirmer son fonctionnement en production | [Tableau de bord Cloudflare](https://dash.cloudflare.com/) → Workers & Pages → `kermiclab-api` ; `/api/llm/status` | L'accès est activé dans la configuration du dépôt à la demande du propriétaire. La session ne dispose pas des accès Cloudflare et ne résout pas le domaine de l'API ; l'état distant n'est pas vérifiable ici | Après CI verte et validation humaine, déployer avec les prérequis des actions 28–29 ; vérifier `{"actif":true}`, cocher « Utiliser l'IA » dans Configuration, ouvrir l'avatar puis une notion et demander une relance ; vérifier sources, métadonnées et quota | à faire |
| 31 | Vérifier `kermiclab-gateway` et configurer le repli authentifié | [Cloudflare](https://dash.cloudflare.com/) → AI Gateway → `kermiclab-gateway` ; [Secrets GitHub](https://github.com/Kermic974/KermicLab/settings/secrets/actions) | Tous les appels pédagogiques, Workers AI et Anthropic, doivent passer par cette gateway ; aucun journal de conversation ni génération cachée ne doit être ajouté | Gateway présente dans le compte du Worker ; cache, logs de contenu, exports Logpush et retries/fallbacks additionnels désactivés ; créer `AI_GATEWAY_TOKEN` (AI Gateway Run) si Anthropic est utilisé. Après validation et déploiement, une relance incrémente les métriques agrégées de la gateway, sans conservation de texte ; confirmer le repli sous le même quota | à faire |
| 32 | Valider les ADR 0010 (modèle des comptes) et 0017 (parcours profil local, compte parent, profils enfants) | [ADR 0017](decisions/0017-parcours-comptes-famille.md) ; PR du plan comptes famille | Règle : un compte parent est nécessaire pour créer un compte enfant, sinon profil local | Statut des deux ADR passé à « accepté » | à faire |
| 33 | Servir l'API sur un sous-domaine du site (par exemple `api.kermiclab.online`) | Cloudflare → Workers & Pages → `kermiclab-api` → Domains & Routes ; puis variable GitHub `KERMICLAB_API_URL` | Le cookie de session posé par `kermic.workers.dev` est tiers pour `kermiclab.online` et bloqué par une partie des navigateurs | `https://api.kermiclab.online/api/sante` répond ; le chat fonctionne avec la nouvelle URL | à faire (avant l'activation des comptes) |
| 34 | Inscrire les applications OAuth Google et Microsoft, déposer `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` | Google Cloud Console → Identifiants ; Microsoft Entra → Inscriptions d'applications ; secrets et variables Cloudflare du Worker | Connexion du compte parent (ADR 0017) | Déclarer chez les deux fournisseurs l'URL de rappel exacte du domaine API et reporter cette même URL dans `AUTH_CALLBACK_URL` (`worker/wrangler.toml`), puis redéployer le Worker ; configurer et autoriser l'URL de retour du site (`https://kermiclab.online/#famille`) ; secrets listés par `wrangler secret list` | à faire (après l'action 33) |

Si l'étape « Schéma D1 » échoue avec `Authentication error [code: 10000]`, vérifier que `CLOUDFLARE_API_TOKEN` dispose bien de la permission `D1: Edit` sur le compte correspondant à `CLOUDFLARE_ACCOUNT_ID`, puis relancer le workflow.

## Catalogue de philosophie

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Relire les neuf notions (devoir, État, justice, liberté, langage, raison, science, technique, vérité), leurs auteurs et leurs corrigés | [PR #67](https://github.com/Kermic974/KermicLab/pull/67) ; `catalogue/<id>/contenu.json` et `page.html` | Exactitude philosophique, accessibilité aux mineurs et contrôle humain des maquettes (action 16) | Revue CODEOWNER approuvée et CI verte avant fusion | à faire |
| Autoriser les workflows de la PR de philosophie | [Actions de la PR #67](https://github.com/Kermic974/KermicLab/pull/67/checks) | L'exécution initiale est en statut `action_required`. Localement, lint, build, contrôle des pages et 64 tests unitaires passent ; l'e2e est bloqué par Chromium absent du cache Playwright, mais les 54 QCM et le rendu mobile des neuf pages ont été vérifiés via le navigateur disponible | Autoriser l'exécution GitHub Actions et vérifier que tous les contrôles passent, dont les tests e2e avec Chromium installé par la CI | à faire |

## Atelier UX versionné

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Confirmer les liens vers les vues actives | Cartouche de suivi de chacun des six fichiers dans `docs/ux/` ; `https://kermiclab.online/` et API définie dans `web/config.json` | Les liens proviennent de la configuration du projet ; leur résolution DNS échoue depuis l'environnement de travail au 5 novembre 2026. La version locale du catalogue ne certifie pas la version déployée | Ouvrir les liens depuis un navigateur connecté ; vérifier les trois modes du cercle, les pages éditoriales et les pages du catalogue ; ouvrir les dialogues via les actions précisées dans les cartouches | à faire |
| Autoriser les workflows de la PR #119 | [Actions de la PR #119](https://github.com/Kermic974/KermicLab/pull/119/checks) | Le run CI/CD après correction est en `action_required`, sans job exécuté ; `npm run ci` passe localement (285 tests) | Autoriser les workflows puis vérifier que le job « Lint, build, tests » passe au vert | à faire |

## Espace famille des comptes locaux (ADR 0029)

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Valider l'ADR 0029 (bilan clair, consentement, conservation des consommations 90 jours) | `docs/decisions/0029-espace-famille-comptes-locaux.md` | Point de contrôle humain : données d'enfants mineurs lisibles par le parent | ADR passé au statut « accepté » | à faire |
| Attribuer le rôle « parent » à ton compte parent | Back-office `/admin/` → Utilisateurs → compte local → rôle `parent` | Seul un compte au rôle parent ouvre l'Espace famille ; aucun rôle n'est attribué automatiquement | Dans « Mon compte », la rubrique Famille affiche « Tu as le rôle parent » et le bouton « Ouvrir l'Espace famille » | à faire |
| Rattacher le compte de ton fils | Sur son appareil : Mon compte → Famille → « Inviter un parent » ; sur le tien : Espace famille → Ajouter un enfant → code | Le compte solo créé le 2026-11-17 garde sa progression | Son prénom apparaît dans l'Espace famille ; après sa prochaine connexion, son bilan s'affiche | à faire |
| Relire le texte de consentement parental et la page de confidentialité | `web/i18n/fr.json` (`consentementTexte`), `web/confidentialite.html` | Validation juridique (action 14) avant une ouverture au-delà de la bêta | Relecture notée dans `docs/chantiers/rgpd.md` | à faire |

## Expérience Professeur (ADR 0030)

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Valider l'ADR 0030 ; décider si un élève de moins de 15 ans doit aussi avoir l'accord d'un parent pour rejoindre un professeur | `docs/decisions/0030-experience-professeur.md` | Point de contrôle humain et juridique : la progression d'un élève mineur devient lisible par un adulte qui n'est pas son parent, sur l'accord du seul élève | Accord parental : **non requis**, décidé le 2026-11-17 et noté dans l'ADR (§8). Reste : ADR passé au statut « accepté » | [issue #356](https://github.com/Kermic974/KermicLab/issues/356) — fait (accord parental non requis ; ADR accepté le 2026-11-17) |
| Relire le texte d'accord de l'élève et la section « Professeurs et élèves » de la page de confidentialité | `web/i18n/fr.json` (`rejoindrePartage`, `rejoindreAccordTitre`), `web/confidentialite.html` | Validation juridique (action 14) avant une ouverture au-delà de la bêta | Relecture notée dans `docs/chantiers/rgpd.md` | [issue #357](https://github.com/Kermic974/KermicLab/issues/357) — à faire |
| Attribuer le rôle « Professeur » au premier compte professeur | Back-office `/admin/` → Utilisateurs → compte local (lié en ligne) → rôle `prof` | Aucun rôle n'est attribué automatiquement ; l'expérience est réservée au rôle Professeur | Après rechargement, les menus « Mes classes » et « Mes élèves » apparaissent | [issue #358](https://github.com/Kermic974/KermicLab/issues/358) — à faire (après le déploiement de la migration 0004) |


## Vues Ma famille — 17 novembre 2026

- À faire : revue du CODEOWNER et fusion de la PR après CI verte, puis déploiement automatique.

## Catalogue du cycle 3 (CM1, CM2, 6e) — PR #398

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Faire relire les notions `*-cm` et `*-6e` selon la grille v1 (idéalement par un enseignant du premier degré), puis renseigner `relue`, `relue-version`, `relue-grille` dans chaque `fiche.md` | `catalogue/*-cm/`, `catalogue/*-6e/`, grille dans `docs/chantiers/validation-maquettes.md` | Public mineur : l'exactitude (dates, définitions, corrigés) n'a pas été relue par un humain | Cases de relecture cochées dans la PR #398 ; indicateur « Relecture » du build | à faire |
| Contrôler la matrice de couverture avec le programme officiel de cycle 3 (BO 2020) et décider des écarts | `docs/chantiers/catalogue-primaire.md` | La matrice est un rapprochement interne, pas un contrôle officiel | Matrice validée ou corrigée dans la PR | à faire |
| Décider du périmètre restant : autres langues vivantes que l'anglais, pratique motrice en EPS (hors page) | `docs/chantiers/catalogue-primaire.md` | Non couvert par les pages du gabarit | Décision notée dans la fiche chantier | à faire |
| Revue du CODEOWNER et fusion de la PR #398 après CI verte | https://github.com/Kermic974/KermicLab/pull/398 | Fusion toujours soumise à validation humaine | PR fusionnée | à faire |

## Catalogue du lycée (seconde, première, terminale)

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Faire relire les notions `*-l` selon la grille de relecture (idéalement par un enseignant de la discipline), puis renseigner `relue`, `relue-version`, `relue-grille` dans chaque `fiche.md` | `catalogue/*-l/`, `docs/chantiers/guide-relecture-lycee.md` | Public mineur : exactitude des cours, exercices et corrigés à valider par un humain | Champs `relue*` renseignés | à faire |
| Contrôler la couverture avec les programmes officiels du lycée (tronc commun et spécialités) et décider des écarts | `docs/chantiers/catalogue-lycee.md` | Les spécialités sont traitées par notions transversales ; rapprochement interne seulement | Décision notée dans le chantier | à faire |
| Qualifier par le processus S4 les liens depuis les notions V0 projetées (section « Lycée » des propositions) | `docs/referentiel/propositions-liens-cycles-2-3-4.md` | Les prérequis des notions projetées sont générés depuis `referentiel/objets/` | Lot S4 relu et fusionné | à faire |
| Ouvrir une PR dédiée au lycée après la fusion de la PR #401 (les commits du lycée sont sur la même branche) | GitHub | Fusion toujours soumise à validation humaine | PR fusionnée | à faire |

## Densification pédagogique du référentiel — PR #403

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Relire la pertinence des 584 MicroSkills et des 81 `requires` / 28 `relatedTo` (physique-chimie, SVT, histoire, géographie, français, EMC, SES, philosophie), puis passer les objets de `draft` à `review` puis `validated` | `referentiel/objets/v0.5/`, `docs/referentiel/densification-pedagogique.md` | Les liens sont des propositions pédagogiques, non attestées par des textes officiels | Statuts mis à jour, `npm run check:referentiel` vert | à faire |
| Arbitrer les liens listés dans `relations-a-revoir.md` (créer, écarter ou traiter par le processus S4) | `docs/referentiel/relations-a-revoir.md` | Liens incertains ou bloqués par les garde-fous du build | Décision notée dans le fichier | à faire |
| Qualifier par le processus S4 les liens des 312 notions ajoutées depuis la V0 (cycles 2 à 4, lycée) | `docs/referentiel/propositions-liens-cycles-2-3-4.md` | Ces notions n'ont pas d'objets canoniques | Lot S4 relu et fusionné | à faire |
| Revue du CODEOWNER et fusion de la PR #403 | https://github.com/Kermic974/KermicLab/pull/403 | Fusion toujours soumise à validation humaine | PR fusionnée | à faire |

## Référentiel canonique : technologie

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Valider l'[ADR 0038](decisions/0038-etape-cycle-2-referentiel.md) (code d'étape `cycle-2`) : schéma, tests et projection des 51 notions de cycle 2 faits dans la PR dédiée | `docs/decisions/0038-etape-cycle-2-referentiel.md` | Le contrat `stage` est une décision normative | ADR accepté et PR fusionnée | à faire |
| Relire les MicroSkills et les prérequis de la technologie, puis faire passer les objets de `draft` à `review` | `referentiel/objets/v0.5/technologie/` | Propositions pédagogiques non validées | Statuts mis à jour | à faire |
| Relire les MicroSkills et les prérequis de l'anglais, des arts plastiques, de la musique et de l'EPS, puis faire passer les objets de `draft` à `review` | `referentiel/objets/v0.5/anglais/`, `arts-plastiques/`, `musique/`, `eps/` | Propositions pédagogiques non validées | Statuts mis à jour | à faire |
| Revue du CODEOWNER et fusion de la PR du référentiel canonique (technologie, anglais, arts plastiques, musique, EPS) | GitHub | Fusion toujours soumise à validation humaine | PR fusionnée | à faire |

## Référentiel canonique : notions ajoutées depuis la V0

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Relire les 1 041 MicroSkills et les 365 `requires` (justifications générées à enrichir), puis passer les objets de `draft` à `review` | `referentiel/objets/v0.5/` | Propositions pédagogiques non validées ; justifications des liens génériques | Statuts mis à jour, justifications enrichies | à faire |
| Relire les 102 `requires` créés depuis les notions de la V0 vers les cycles précédents (PR dédiée) et arbitrer les liens écartés | `docs/referentiel/propositions-liens-cycles-2-3-4.md`, `relations-a-revoir.md` | Propositions pédagogiques en `draft` ; la recommandation change pour 35 scénarios | Statuts mis à jour | à faire |
| Revue du CODEOWNER et fusion de la PR de ce lot | GitHub | Fusion toujours soumise à validation humaine | PR fusionnée | à faire |

## Référentiel : audit de qualité

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Décider du sort des liens de continuité chronologique de l'histoire (supprimer, convertir en `relatedTo` ou conserver) | `docs/referentiel/audit-competences.md` | La règle « chronologie ≠ prérequis » de la densification ; ces liens nourrissent la recommandation | Décision notée dans le rapport | à faire |
| Décider de partager les MicroSkills identiques entre niveaux (une seule compétence enseignée par plusieurs notions) | `docs/referentiel/audit-competences.md` | 37 libellés en double qualifiés par niveau | Décision notée dans le rapport | à faire |
| Faire relire par un enseignant les 78 QCM réécrits | `catalogue/*/contenu.json` | Les distracteurs et bonnes réponses ont été modifiés | Champs `relue*` renseignés | à faire |


### Recherche Web — qualification V1, PR #482

| Quoi | Où | Pourquoi | Comment confirmer | Statut |
| --- | --- | --- | --- | --- |
| Faire relire l’ADR 0051 et décider de l’usage du fournisseur et des domaines initiaux | [PR #482](https://github.com/Kermic974/KermicLab/pull/482) et [ADR 0051](decisions/0051-recherche-web-index.md) | La recherche est destinée aussi à des mineurs et implique un nouveau destinataire de requêtes pédagogiques | Revue et accord du propriétaire sur les hôtes pilotes, la conservation et le plafond du plan Brave, consignés sur la PR | à faire |
| Provisionner le secret et la liaison de service dans une préproduction | [Recette V1](chantiers/agents-web-v1-recette.md#recette-réelle-après-décision-du-propriétaire) | La préproduction privée existe sans liaison Web ; la clé de recette doit rester dans Cloudflare | Test de fumée avec comptes parent et enfant, vérification des liens et révocation en préproduction | à faire |

## Application Life TV — KermicLab Web dans un cadre

| Action | Où | Pourquoi | Comment confirmer | Statut |
|---|---|---|---|---|
| Décider si KermicLab Web peut s'afficher dans l'application Life TV (R12 : ouvrir KermicLab Web sans quitter l'application) | [Chantier sécurité](chantiers/securite.md#affichage-en-cadre-iframe) | `frame-ancestors 'none'` protège KermicLab Web, back-office compris, contre l'affichage par un tiers (public mineur). L'ouvrir est un choix de sécurité, et l'origine à autoriser n'est pas connue | Décision du 21 décembre 2026 : pas d'ouverture ; `frame-ancestors 'none'`, CSP et CORS inchangés, aucune origine `file:`. Une intégration ultérieure demandera l'origine réelle relevée sur la TV, un ADR et un nouvel arbitrage | fait |
