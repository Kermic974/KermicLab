# Assistant KermicLab vNext — « Lia, guide d'expédition »

Statut : **propositions validées** par le propriétaire le 2026-11-30 ([ADR 0046](../decisions/0046-assistant-lia-guide-expedition.md)).
Niveau de maturité : **V1 à V5 livrées** (sources partout, cartes de repérage ; expéditions, boussole, trophées d'explorateur, visage de Lia ; métiers et repères nationaux ; tuteur IA à citations par passage ; énigmes et chasse aux sources). Reste : essai du tuteur V4 sur les vrais modèles (actions manuelles) et ton adapté à l'âge (reporté).
Date : 2026-11-30. Périmètre : l'assistant public du chat (`/api/chat`), pas l'assistant administrateur (ADR 0035)
ni l'agent À petits pas (`agent-petits-pas.md`).

## 1. État des lieux : ce que fait l'assistant aujourd'hui

| Fonction | Où | Modèle | Sources citées ? |
|---|---|---|---|
| Routage déterministe question → page (questions d'exemple exactes, puis score de mots-clés) | `worker/src/router.js` | aucun (zéro token) | indirectement : la page servie (titre, version, URL), pas de bloc « sources » |
| Formules et questions sur l'application (bonjour, aide, merci, au revoir, jeux, labs, progression) | `worker/src/conversation.js`, `reponseConversation` (`worker/src/index.js`) | aucun | **non** |
| Hors catalogue : suggestions tournantes + issue `maquette-manquante` | `reponseHorsCatalogue` (`worker/src/index.js`) | aucun | **non** |
| Tuteur IA : 3 relances fermées (« plus simplement », « un exemple », « un petit défi ») sur la page déjà servie | `worker/src/contexte-llm.js`, `tuteur-llm.js`, `llm.js` | Workers AI Llama 3.3, repli `claude-haiku-5-5`, 1 000 tokens par session | **oui**, une seule : la page entière (`source_ids` ≤ 1, ajoutée par le serveur) |
| Progression (XP, série, trophées), recommandation de la prochaine notion | `web/progression.js`, `web/recommandation.js`, `gabarit/jeux/evenements.js` | aucun, calcul local | sans objet (données de l'appareil) |

Points forts à garder : déterminisme, zéro token pour l'essentiel, IA bornée à des relances fermées, pseudonymisation
imposée (`llm.js`), sources ajoutées par le serveur et jamais inventées par le modèle, sortie JSON validée.

### Données du site que l'assistant n'exploite pas

| Donnée | Volume | Fichier | Usage actuel |
|---|---|---|---|
| Graphe des prérequis et compétences | 477 fiches sur 486 ont `prerequis` et `competences` | `catalogue/*/fiche.md` | recommandation locale, graphe du back-office (ADR 0040) |
| Jeux reliés aux notions | 9 jeux, champ `notionsLiees` | `catalogue/<jeu>/fiche.md` | écran Jeux |
| Contenu structuré par onglet (explication, mémo, application, mise en situation, exercices corrigés) | toutes les notions au gabarit | `catalogue/*/contenu.json` | page seulement ; le tuteur reçoit le texte aplati, sans repère d'onglet |
| Métiers (ONISEP Idéo, ROME 4.0, BMO France Travail) et chaîne notion → discipline → métier | 1 131 métiers | `referentiel/metiers-v0.json`, `referentiel/sources/` | Espace Métiers seulement |
| Repères nationaux DEPP, programmes DGESCO, calendrier scolaire | 3 jeux, Licence Ouverte 2.0 | `referentiel/sources-ouvertes/` (ADR 0044) | tableaux Professeur et Famille, cahier de vacances |
| Relecture humaine et versions | `relue`, `relue-version` | `fiche.md` | back-office |
| Blog | articles `validé` | `blog/` | page `/blog` |

### Limites constatées

1. **Un aiguilleur plutôt qu'un guide** : l'assistant ouvre une page puis s'efface ; il ne dit pas d'où vient la notion
   (prérequis), où elle mène, quel jeu l'entraîne ni à quel métier elle sert.
2. **Citations incomplètes** : seules les réponses du tuteur IA portent un bloc `sources`. Les réponses déterministes
   (jeux, labs, aide, hors catalogue) n'en ont pas, et la citation du tuteur désigne la page entière, pas l'onglet ou
   le passage utilisé.
3. **Peu de jeu dans le dialogue** : textes fixes, aucune quête, aucun défi dans le chat, aucune récompense liée à
   l'exploration du savoir ou à la vérification des sources.

## 2. Proposition : Lia, guide d'expédition

Une métaphore unique et originale : le savoir est un **territoire** ; chaque notion est un lieu, les prérequis sont
des chemins, les jeux sont des terrains d'entraînement, les métiers sont des destinations. Lia, la compagne de route, aide
l'utilisateur à s'y repérer, propose des expéditions et **montre toujours sur quelle carte il s'appuie** (les sources).

Principes : déterministe d'abord (zéro token pour 90 % des échanges), IA seulement en relance fermée, aucune donnée
personnelle, progression calculée sur l'appareil, **aucune réponse sans source**.

### 2.1 Les cartes de réponse

Chaque réponse devient une bulle courte suivie de **cartes** (composants du chat, textes dans `web/i18n/`) :

| Carte | Contenu | Données | Source citée |
|---|---|---|---|
| **Lieu** (la notion servie) | titre, niveau, durée, onglets, badge « relue par l'équipe vX » | `fiche.md` | page, version, onglet |
| **Tu es ici** | 2 prérequis en amont, 2 suites en aval, état local (maîtrisée, à revoir, nouvelle) | graphe des prérequis + maîtrise locale | fiches concernées |
| **Terrain d'entraînement** | jeu qui travaille la notion | `notionsLiees` | fiche du jeu |
| **Destination** (« À quoi ça sert ? ») | 1 à 3 métiers, un geste métier, perspective d'embauche | chaîne notion → discipline → métier | Onisep Idéo (ODbL 1.0), France Travail ROME / BMO, avec date |
| **Expédition** (quête) | 3 à 5 étapes ordonnées par le graphe | prérequis | chaque fiche de l'étape |
| **Énigme** | exercice corrigé tiré du contenu, réponse cachée | `contenu.json` | page et onglet de l'exercice |
| **Le savais-tu ?** (adultes : parent, professeur) | repère national de maîtrise, programme officiel | sources ouvertes (ADR 0044) | DEPP / DGESCO, Licence Ouverte 2.0, date d'extraction |

### 2.2 Nouvelles intentions, toutes sans modèle

Reconnues comme celles de `conversation.js` (motifs fermés, messages courts), en plus du routage du catalogue :

- « qu'est-ce que je dois savoir avant ? » → carte **Tu es ici** (amont) ;
- « et après ? » / « on continue ? » → recommandation (`recommandation.js`) + carte **Lieu** ;
- « à quoi ça sert ? » / « quel métier ? » → carte **Destination** ;
- « un jeu sur … » → carte **Terrain d'entraînement** ;
- « lance une expédition » / « une quête » → carte **Expédition** ;
- « une énigme » → carte **Énigme** ;
- « où j'en suis ? » (existant) → enrichi d'une **boussole** : notions maîtrisées par matière, prochaine étape.

La notion courante vient du dernier routage côté serveur (comme `sessions_llm.maquette_id`) ou, sans session, de
l'identifiant envoyé par le navigateur, **uniquement pour choisir des fiches publiques** (jamais pour autoriser l'IA).

### 2.3 Mécaniques ludiques

- **Expéditions** : parcours générés de façon déterministe à partir des prérequis (même notion cible → même
  expédition), validés étape par étape par les événements pédagogiques existants (`evenements.js`, ADR 0025). XP et
  trophées passent par la gamification unifiée (ADR 0032).
- **Chasse aux sources** : Lia pose une question et cite l'onglet où se trouve la réponse sans la donner ;
  l'utilisateur ouvre la source et répond. Apprend à vérifier une information (lien direct avec les notions
  `esprit-critique-et-medias-6e` et `esprit-critique-et-medias-c4`).
- **Trophées d'explorateur** : « Cartographe » (terminer une expédition), « Enquêteur » (ouvrir 10 sources citées),
  « Éclaireur » (découvrir une notion dans 3 matières), « Visionnaire » (consulter 3 destinations métiers).
- **Énigme du jour** : identique pour tous le même jour (même rotation que `jourCourant()`), sans classement ni
  donnée envoyée.
- **Ton adapté à l'âge** : tranche choisie sur l'appareil (7–10, 11–14, 15–18, adulte), jamais envoyée en clair ;
  elle choisit la variante des textes i18n et, pour l'IA, une catégorie fermée du message.
- **Compagnon visuel** : avatar SVG en ligne, original, quelques expressions (accueil, réflexion, bravo) ;
  animations coupées par `prefers-reduced-motion`, sons désactivés par défaut, tout accessible au clavier.

### 2.4 Tuteur IA v2 : citations au passage près

- **Passages numérotés** : `sourceContexte` découpe la page par onglet et par bloc (`P1`… `Pn`, avec onglet et
  ancre) au lieu d'un texte aplati de 12 000 caractères. Jusqu'à 3 documents : la page, puis au plus 2 prérequis
  (paramètre `MAX_SOURCES_GUIDE`, 1–3, registre `configuration.js`).
- **Schéma de sortie** : `segments: [{ texte, citations: ["P3"] }]`, chaque segment cite au moins un passage fourni.
  Le serveur rejette toute citation inconnue, tout segment sans citation et tout lien, puis construit lui-même les
  références (titre, version, onglet, URL avec ancre). Échec → réponse déterministe de repli (carte **Lieu**).
- **Relances fermées élargies** (aucun texte libre vers le modèle) : les trois actuelles, plus « Raconte-moi une
  histoire » (mise en situation), « Relie à la vraie vie » et « Pose-moi une question piège ».
- Affichage : notes ①②③ dans la bulle, liste des sources en dessous, métadonnées LLM inchangées.
- Modèles inchangés (AGENTS.md §4) : Workers AI Llama 3.3, repli `claude-haiku-5-5`, quota de session existant.
  Nouvelle version de skill : `tuteur` 2.0.0, prompt `tuteur-catalogue-v2`.

## 3. Contrat de citation (exigence : toujours citer)

1. **Toute réponse** de `/api/chat` porte `sources: [...]` non vide. Types : `maquette` (id, titre, version, onglet,
   url, relue), `referentiel` (fichier, version), `donnees-ouvertes` (producteur, jeu, licence, date, url), `metier`
   (producteur, fiche, licence, date), `kermiclab` (page d'aide, confidentialité, règles de l'assistant).
2. Les refus citent la règle appliquée (page de confidentialité ou règles de l'assistant) ; les erreurs techniques
   sont les seules exceptions.
3. Les sources sont **toujours construites par le serveur** à partir de l'index généré, jamais par le modèle ni par
   le navigateur ; seules les origines connues sont affichées (contrôle existant de `referencesLlm`).
4. Les licences sont respectées : ODbL pour l'Onisep, Licence Ouverte 2.0 pour les jeux Éducation nationale,
   mention du producteur et de la date d'extraction.
5. Les correspondances au statut `proposition` (notion → discipline → métier, compétence → notion) sont signalées
   comme telles à l'écran tant qu'un humain ne les a pas relues.
6. **Test d'invariant** : tous les chemins de `traiterChat` sont parcourus et chaque réponse non-erreur doit avoir au
   moins une source valide.

## 4. Architecture

| Élément | Rôle |
|---|---|
| `scripts/` (build) → `worker/src/generated/guide-index.json` | index déterministe : prérequis inverses, jeux ↔ notions, notion → métiers, notion → repère national et programme, passages numérotés par onglet |
| `worker/src/guide.js` (nouveau) | intentions étendues et construction des cartes et sources ; fonctions pures, testables |
| `worker/src/conversation.js` | nouvelles intentions fermées |
| `worker/src/contexte-llm.js`, `llm.js` | passages numérotés, schéma `segments` et validation des citations |
| `worker/src/configuration.js` | `MAX_SOURCES_GUIDE`, `GUIDE_ACTIF`, éventuellement `GUIDE_METIERS_ACTIF` (registre, `wrangler.toml`, `.env.example`, libellés `configParam_*`) |
| `web/app.js` + `web/guide.js` (nouveau) | rendu des cartes, boussole, expéditions, chasse aux sources ; calculs locaux |
| `web/i18n/*.json` | tous les textes, variantes par tranche d'âge |
| Télémétrie | catégories seulement : type de carte, intention, source ouverte (oui ou non) ; jamais de texte |

Aucune nouvelle dépendance, aucune nouvelle table D1 : la progression reste locale, les index sont statiques.

## 5. Phasage proposé

| Tranche | Contenu | Tokens | Risque |
|---|---|---|---|
| **V1 — Sources partout** (livrée) | contrat de citation sur toutes les réponses, cartes **Lieu**, **Tu es ici**, **Terrain d'entraînement**, test d'invariant | 0 | faible |
| **V2 — Expéditions** (livrée) | intentions étendues, expéditions déterministes, boussole, trophées d'explorateur, compagnon visuel | 0 | faible |
| **V3 — Destinations et données ouvertes** (livrée) | carte **Destination** (métiers), **Le savais-tu ?** réservé aux profils adultes | 0 | moyen : correspondances à relire |
| **V4 — Tuteur IA v2** (livrée) | passages numérotés, citations par segment, nouvelles relances fermées | quota existant | moyen : validation stricte des sorties |
| **V5 — Énigmes et chasse aux sources** (livrée) | énigme du jour, chasse aux sources | 0 | faible |

## 6. Indicateurs

- Part des réponses avec au moins une source : **100 %** (hors erreurs techniques), vérifiée par test.
- Taux d'ouverture des sources citées, profondeur d'exploration (notions par session), complétion des expéditions.
- Part des échanges servis sans modèle (objectif ≥ 90 %), tokens moyens par session.
- Tous mesurés en compteurs agrégés (`kpi.js`, `telemetrie.js`), sans texte ni identifiant.

## 7. Points arbitrés

Le propriétaire a validé l'ensemble des propositions ci-dessous le 2026-11-30.

1. Nom du compagnon : **Lia** ; métaphore de l'expédition retenue.
2. Tranche d'âge choisie sur l'appareil (proposé) ou déduite du niveau des notions ouvertes.
3. Repères nationaux DEPP : réservés aux adultes (proposé) pour ne pas décourager les élèves.
4. Affichage des correspondances métiers au statut `proposition` avant relecture humaine, ou attente de la relecture.
5. Liste des nouvelles relances IA fermées (§2.4).
6. Ordre des tranches (V1 d'abord recommandé : elle répond directement à l'exigence de citation).

## 8. V1 livrée : écarts avec le cadrage

- Badge « relue par l'équipe » de la carte **Lieu** reporté : l'index du catalogue ne porte pas encore les champs de
  relecture (aucune notion relue à ce jour).
- Pas de paramètre `GUIDE_ACTIF` : les cartes sont déterministes et sans coût ; un interrupteur sera ajouté avec la
  première tranche qui consomme des tokens (V4).
- La progression (« où j'en suis ? ») cite la page de confidentialité, puisque ses chiffres sont calculés sur l'appareil.

## 9. V2 livrée : écarts avec le cadrage

- Intentions livrées : avant, après, jeu lié, expédition. « À quoi ça sert ? » (métiers) reste en V3 et « une énigme »
  en V5.
- Le ton adapté à l'âge (§2.3) est reporté : il demande des variantes de tous les textes ; à arbitrer avec la V3.
- Le trophée Éclaireur compte les matières des notions découvertes (progression locale), pas seulement celles ouvertes
  depuis le chat.
- Le bouton flottant du chat garde son robot (repère connu des utilisateurs) ; le visage de Lia apparaît dans le fil.

## 10. V3 livrée : écarts avec le cadrage

- Programmes officiels non affichés : le jeu DGESCO publié s'arrête aux textes de 2020-2021 pour l'école et le
  collège ; les citer induirait en erreur. À reprendre quand le jeu sera à jour.
- Destinations calculées pour 370 notions sur 477 ; repères nationaux pour 40 notions (primaire, CP à CM2).
- 1 093 des 1 131 métiers et 37 des 51 disciplines sont encore au statut `proposition` : la plupart des cartes portent
  « lien à relire ». La relecture du référentiel des métiers (chantier Métiers) les fera disparaître sans changer le code.
- Trophée Visionnaire ajouté aux trophées d'explorateur (3 métiers découverts depuis le chat).

## 11. V4 livrée : écarts avec le cadrage

- Paramètre nommé `DOCUMENTS_TUTEUR` (et non `MAX_SOURCES_GUIDE`) : il fixe le nombre de documents fournis au tuteur.
- Les sources citées pointent vers la page (sans ancre d'onglet : les pages n'en exposent pas encore) ; l'onglet et le
  titre du passage figurent dans la description.
- Découverte : le tuteur v1 ne recevait que le titre des pages du gabarit. La V4 corrige ce défaut.
- Non essayé sur les vrais modèles depuis la session de développement : action manuelle consignée.

## 12. V5 livrée : écarts avec le cadrage

- La chasse aux sources demande de retrouver le **niveau** de l'explication où se trouve une phrase (et non de répondre
  à une question dont la réponse est dans un onglet) : la réponse est ainsi toujours vérifiable dans la page, sans
  ambiguïté ni génération.
- Les énigmes sont des QCM publiés ; les exercices à réponse numérique ne sont pas proposés en énigme (V5).
- Pas d'XP pour les énigmes : seuls les trophées Sphinx et Détective les récompensent, pour ne pas fausser l'XP
  d'apprentissage (ADR 0032).

## Bilan

Les cinq tranches sont livrées. Toutes les réponses du chat citent leurs sources (test d'invariant). Seul le tuteur IA
(V4) consomme des tokens ; tout le reste est déterministe et gratuit.

## 13. Sprint « Lia, cap et positionnement »

Plan approuvé le 2026-11-30, livré en trois PR :

| PR | Contenu | État |
|---|---|---|
| PR 1 | Saisie toujours visible, barre d'actions de Lia, énigmes numériques et langue, qualité du tuteur IA dans le back-office, badge « relue » | livrée ([#464](https://github.com/Kermic974/KermicLab/pull/464)) |
| PR 2 | Tests de positionnement en étapes (cible métier, discipline, matière, classe ou mélange ; plan en plusieurs sessions), banque catalogue + IA, données locales par défaut et synchronisation sur consentement (ADR 0048), carte « Mon cap » et visibilité des parcours ; **notions sans nouvel onglet** (demande du 2026-11-30) : bulle agrandie, navigation Avant / Après / Retour, sources et « Plein écran » ouverts dans la bulle | livrée |
| PR 3 | Sources au passage près : ancre d'onglet et de bloc dans le gabarit des pages ; **première réponse en aperçu** (demande du 2026-11-30) : l'essentiel de la notion d'abord, la page à ouvrir ensuite | livrée |

## 14. Sprint « Lia et l'équipe » (ADR 0049)

Demande du 2026-11-30 : Lia interlocutrice privilégiée qui consulte les autres agents sans prendre leur rôle, @mentions
d'agents et de groupes (par défaut, tous), agents Métiers, Conseiller d'orientation et Modérateur en arrière-plan,
onglet Conversations conforme et auditable, refonte de l'accueil et d'Éducation. Ajouts du propriétaire en cours de
sprint : **campagne de charge × 50** des plafonds de tokens des offres (qualité des réponses contre budget, pour
dimensionner les tarifs) et **progression partagée avec tous les agents** (lecture, et écriture confirmée pour le suivi).

| PR | Lots | Contenu | État |
|---|---|---|---|
| A « Agents et Conversations » | 0, 1, 2, 5, 6 | Aperçus Pages sur option (`ORIGINES_APERCU`) ; registre des agents et des groupes ; saisie à @mentions ; Modérateur (détresse → numéros d'aide) ; écran « Mes conversations » avec trace d'audit, export, effacement, consentement `cgu-donnees-v2` | livrée sur la branche (avec le lot 3 du sprint précédent) |
| B « Lia orchestratrice, Métiers et Orientation » | 3, 4, 8, 9 | Lia via Haiku (≤ 3 appels, avis A1/A2 cités et attribués) ; agents Métiers et Orientation (orientation désactivée jusqu'à validation) ; campagne de charge × 50 bornée (date de fin, budget, A/B, télémétrie sans texte, tranche recommandée) ; progression lue par rôle en identifiants publics et actions de suivi confirmées sur l'appareil (aucune validation ni XP par un agent) | livrée sur la branche |
| C « Refonte de l'accueil et d'Éducation » | 7 | Accueil : Lia et l'équipe disponible, Mon cap, Conversations récentes, À la une, accès rapides ; Éducation : Ma classe, Ton équipe, arbre des notions, Pour s'entraîner | à faire |

Écarts : la mention reste du texte dans un `textarea` (rangée « À : » au-dessus du champ) plutôt qu'une pastille
éditable ; l'écran Conversations est un sous-écran (`#conversations`, ouvert depuis le chat et l'accueil) et non une
entrée de la navigation principale, en attendant la refonte de l'accueil (lot 7) ; les compteurs par agent côté serveur
sont les compteurs de qualité `lia-avis-<agent>` (lot 3). PR B : le budget de la campagne de charge est estimé avec les
hypothèses de prix des finances (pas de facturation réelle) ; les propositions de tarifs se lisent dans le rapport
(coût par appel de la tranche recommandée) et se reportent à la main dans l'écran Souscriptions ; les plafonds sont
appliqués après les bornes du registre plutôt qu'en relevant celles-ci.

## 15. Cible « KermicLab v4 » (ADR 0050)

Demande du 2026-12-01 : atteindre la modélisation fusionnée « KermicLab v4 » (cartographie 3D de 12 sphères et 41
agents, rapport « Data Architecture v2.0 »). Arbitrages : socle D1 + Git, registre + fonctions réelles, traces
d'apprentissage sur l'appareil. Demande associée : un lot complet de visuels à chaque passe e2e (captures).

| PR | Lots | Contenu | État |
|---|---|---|---|
| D « Graphe typé et agents gouvernés » | D1–D4 | Ontologie et graphe typé (check:graphe), registre des 41 agents et 12 sphères, agents versionnés et observés (migration 0012, écran Agents), cartographie 3D réelle (écran Cartographie, plan des 6 branches, revue des 12 sphères) | livrée sur la branche |
| E « Ressources, maîtrise et rétention » | E1–E3 | Alignements des ressources, maîtrise avec confiance et recommandation expliquée, micro-quiz et répétition espacée, radar, passeport, défis de classe | livrée sur la branche |
| F « Branches A, B, D, E, F » | F1–F5 | Boussole, lecture facilitée, lecteur vocal (le défi express n'a pas de chronomètre : il est « zen » par construction) ; labs et missions ; un jour dans ce métier, carnet, auditeur (`check:qualite`) ; copilote de classe, groupes de besoin, classement anonymisé (désactivé par défaut), points de liaison ; Gardien RGPD, éco-sobriété (Télémétrie), bilan imprimable, banc de tests hors ligne | livrée sur la branche |
| G « Hub Lia & 12 univers » | G | Accueil : équipe disponible (mentions), conversations récentes, 12 univers menant aux écrans réels (`web/univers.js`, `dist/spheres.json`) ; Éducation garde équipe, arbre des notions et « Pour s'entraîner » | livrée sur la branche |

Écarts : PostgreSQL et pgvector ne sont pas déployés (transposition D1 + Git) ; les chiffres du document (477 notions,
44 labs, 24 cahiers…) sont remplacés par les comptes réels ; la couverture 66/66 des paires de sphères repose en
partie sur des ponts « suggérés », affichés comme tels. Restent « suggérés » : EPI et Tuteur Labs (Lia ne reçoit pas
encore le lab ouvert comme contexte) ; « préparés » (fonction livrée, validation attendue) : Conseiller DYS, Orientation,
Copilote enseignant, Médiateur, Quêtes et tournois, Cahiers DYS, Métiers, Coordination.

## 16. Activation de tous les agents (ADR 0050 §8)

Demande du 2026-12-01 : « Prépare l'activation de tous les agents : harness complet + statut activé et disponible dans
les souscriptions test ». Arbitrages : offre « Test » **et** offres en projet ; agents à valider actifs, validation
suivie en action manuelle et réservés aux offres « projet » ; harness complet (skill, réglages, jeux d'évaluation,
contexte lab). Demande associée : la carte de chat de l'accueil passe dans un onglet dédié aux discussions.

| Lot | Contenu | État |
|---|---|---|
| 1 | 40 fiches actives, conversationnels actifs par défaut, `check:equipe` exige l'action manuelle des agents à valider | livré sur la branche |
| 2 | Skills `avis-<agent>`, module Harness « Agents », interrupteurs allumés dans `wrangler.toml` | livré sur la branche |
| 3 | Offre « Test », règle `projet` / `active` + `AGENTS_VALIDES` | livré sur la branche |
| 4 | Lab ouvert → Tuteur des labs (`generated/labs.js`) | livré sur la branche |
| 5 | Jeux d'évaluation : Conseiller accessibilité, projets, Tuteur des labs, équipe professorale | livré sur la branche |
| 6 | Onglet « Discussions » : question, équipe disponible, journal ; entrée « Discuter avec Lia » sur l'accueil | livré sur la branche |

Écart : `/api/llm/status` reste public (sans compte) et liste tous les agents ouverts ; un agent retiré d'une offre
« active » est signalé dans `destinataires.indisponibles` de la réponse.

