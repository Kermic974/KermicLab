# ADR 0046 — Assistant du chat : Lia, guide d'expédition (tranche V1, sources partout)

- Date : 2026-11-30 — Statut : **accepté** (propositions validées par le propriétaire le 2026-11-30)
- Contexte : l'assistant du chat ouvre la bonne page puis s'efface ; seules les réponses du tuteur IA citent une source,
  et le graphe des prérequis comme les liens jeux ↔ notions restent invisibles dans le dialogue. Le propriétaire demande
  un agent plus immersif et plus ludique, dont **les sources sont toujours citées**. Analyse et feuille de route :
  [chantier assistant vNext](../chantiers/assistant-vnext.md). Le nom de la compagne est **Lia**.

## Décision

1. **Contrat de citation** : toute réponse de `/api/chat` porte `sources` non vide, sauf les erreurs techniques
   (type `erreur` ou statut 5xx). Deux types, toujours construits par le serveur (`worker/src/guide.js`) :
   - `maquette` : page du catalogue visible (titre, version, langue, adresse `/maquettes/<id>` de l'API) ;
   - `kermiclab` : page du site d'une liste fermée (`confidentialite.html`), citée par les refus et la progression.
   Les réponses sans modèle citent les pages qu'elles nomment ou proposent (questions d'exemple routées par
   `routerLocal`) ; le navigateur revérifie chaque source (origine de l'API ou liste fermée) avant d'afficher un lien.
2. **Cartes de repérage**, sans modèle, ajoutées aux réponses `maquette` (`cartes`) : `lieu` (durée, onglets,
   classes), `tu-es-ici` (3 prérequis au plus, 3 notions qui demandent celle-ci), `entrainement` (jeux dont
   `notionsLiees` contient la notion, ou notions travaillées par un jeu). Calculées sur l'index visible : une fiche
   masquée dans le back-office n'apparaît ni dans les cartes ni dans les sources. Un clic ouvre la notion dans la bulle
   (`ouvrirNotion`), sans appel au chat (zéro token).
3. **Aucune nouvelle donnée** : pas de table, pas de texte journalisé, pas de dépendance, pas de paramètre de
   configuration (fonctions pures et déterministes ; la progression reste sur l'appareil).

## Conséquences

- Les réponses du chat sont un peu plus longues ; au-delà de deux sources, la liste est repliée sous « Sources citées
  (n) » pour garder le fil lisible sur mobile.
- Un test d'invariant (`tests/unit/worker.test.mjs`) parcourt tous les chemins de `traiterChat` (page, formules, jeux,
  labs, progression, hors catalogue, relance sans IA, refus, réponse IA, limite de débit) et exige une source valide.
- Tranches suivantes (chantier) : expéditions et compagnon visuel (V2), métiers et données ouvertes (V3), tuteur IA à
  citations par passage (V4), énigmes et chasse aux sources (V5). Chacune fera l'objet d'une PR distincte.

## Tranche V2 — expéditions, boussole, trophées et visage de Lia (2026-11-30)

1. **Repérage sans modèle** (`intentionGuide`, `worker/src/conversation.js`) : « Qu'est-ce que je dois savoir avant ? »,
   « Et après ? », « Un jeu sur cette notion », « Lance une expédition » (et l'anglais), évalués avant les questions sur
   l'application. Ils portent sur la notion ouverte, que le navigateur envoie dans le champ facultatif `notion` : un
   identifiant public, validé contre l'index visible, qui choisit des fiches et n'autorise rien d'autre (ni IA, ni
   donnée). Absent ou inconnu → invitation à ouvrir une notion, avec questions du catalogue et sources.
2. **Expédition** (`expedition`, `worker/src/guide.js`) : au plus 4 étapes avant la cible, cherchées jusqu'à 3 crans de
   prérequis (les plus proches d'abord), ordonnées pour qu'une étape suive toujours ses propres prérequis ; même index,
   même expédition. Une page qui a un chemin propose « Lance une expédition » en première relance.
3. **Côté appareil** (`web/lia.js`) : l'avancement d'une expédition suit la maîtrise locale (`evenements.maitriseNotion`) ;
   l'expédition suivie, les sources ouvertes et les trophées d'explorateur (Enquêteur : 10 sources citées ouvertes ;
   Cartographe : une expédition suivie entièrement maîtrisée ; Éclaireur : notions découvertes dans 3 matières) vivent
   dans le module « lia » des trophées (ADR 0032). Le module n'apparaît qu'après une première interaction avec Lia.
   « Où j'en suis ? » ajoute une **boussole** : notions découvertes par matière et prochaine étape de la recommandation.
4. **Visage de Lia** : avatar SVG original dessiné par le DOM, décoratif, clignement coupé par `prefers-reduced-motion` ;
   l'assistant se présente sous le nom de Lia. Le prompt du tuteur IA est inchangé (V4).

Toujours aucune table, aucun texte conservé, aucune dépendance ni paramètre de configuration.

## Tranche V3 — destinations métiers et repères nationaux (2026-11-30)

1. **Données calculées au build** (`scripts/lib/guide-donnees.mjs` → `worker/src/generated/guide-donnees.js`, non
   versionné) : pour chaque notion, au plus 3 métiers reliés par la chaîne notion → discipline → métier du référentiel
   (ADR 0041, 0042, 0045), correspondances relues d'abord, puis perspectives BMO les plus fortes ; les sources du
   référentiel (ONISEP Idéo, ODbL ; France Travail ROME 4.0 et BMO, Licence Ouverte) ; les repères nationaux DEPP
   (ADR 0044) avec l'adresse du jeu de leur niveau.
2. **« À quoi ça sert ? »** (nouvelle intention de repérage) : carte `destination` (métier, discipline, un geste
   professionnel, mention « lien à relire » si une des deux correspondances est au statut `proposition`), sources de
   type `donnees-ouvertes` (producteur, jeu, licence, date d'extraction, adresse). Le navigateur n'affiche que les
   adresses https de `www.data.gouv.fr`, `data.gouv.fr` et `data.education.gouv.fr`. Un clic ouvre le métier dans
   l'Espace Métiers et compte pour le trophée **Visionnaire** (3 métiers découverts).
3. **« Le savais-tu ? »** réservé aux adultes (arbitrage du propriétaire) : la case « Je suis un adulte (parent,
   enseignant) » de l'écran Profil, gardé sur l'appareil, ajoute `profil: "adulte"` à la demande. Ce n'est pas une
   autorisation (la donnée est publique) mais un choix pédagogique : un élève ne voit pas ces pourcentages. La carte
   `repere` (taux, niveau, compétence, année) accompagne la page servie et « À quoi ça sert ? », avec sa source DEPP et,
   tant que la table de correspondance n'est pas relue, la mention « proposé par KermicLab, à relire ».
4. **Écarté** : les programmes officiels (le jeu DGESCO s'arrête aux textes de 2020-2021 pour l'école et le collège,
   ADR 0044) ; le ton adapté à l'âge, reporté.

Toujours aucune table ni texte conservé ; le champ `profil` n'est ni journalisé ni stocké. La page de confidentialité
décrit les deux identifiants envoyés (notion ouverte, profil adulte).

## Tranche V4 — tuteur IA à citations par passage (2026-11-30)

Constat : pour les pages générées par le gabarit (presque tout le catalogue), le tuteur v1 ne recevait que le titre de
la page, le contenu étant dans un script JSON retiré par `textePedagogique`.

1. **Passages numérotés** (`documentsTuteur`, `worker/src/contexte-llm.js`) : le contenu embarqué
   (`kermiclab-contenu`) est découpé onglet par onglet (niveaux d'explication, mémo, exercices, mise en situation ;
   figures et réponses codées exclues) en passages de 600 caractères au plus, numérotés P1, P2… La page ouverte reçoit
   6 000 caractères, chaque prérequis 1 500. Une page écrite à la main est découpée à partir de son texte publié.
   Nombre de documents : paramètre `DOCUMENTS_TUTEUR` (1 à 3, défaut 2 : la page et un prérequis).
2. **Prompt `tuteur-catalogue-v2`** (skill `tuteur` 2.0.0) : Lia se présente ; sortie JSON en `segments`
   ({ texte, citations }) ; chaque segment cite 1 à 3 passages fournis. Le serveur rejette toute citation inconnue, tout
   segment sans citation, tout lien, plus de 5 segments ; il construit lui-même une source par passage cité (page, onglet,
   titre du passage, version) et numérote les notes dans l'ordre de première citation.
3. **Trois nouvelles relances fermées** : « Raconte-moi une histoire », « Relie à la vraie vie », « Pose-moi une question
   piège » (et l'anglais), avec une consigne chacune. Quatre relances sont proposées à la fois ; après une relance, les
   quatre suivantes. Aucun texte libre n'atteint le modèle.
4. **Repli sans IA** : sortie invalide ou fournisseurs indisponibles → réponse de type `conversation`
   (`tuteur-repli`) avec les cartes de repérage et les sources de la page, au lieu d'une erreur 503. Le quota épuisé
   garde sa réponse 429.

Modèles, quotas, pseudonymisation et télémétrie inchangés. À essayer avec les vrais fournisseurs avant la production
(`docs/actions-manuelles.md`).

## Tranche V5 — énigmes et chasse aux sources (2026-11-30)

1. **Énigme** (« Une énigme », « A riddle ») : un QCM publié et corrigé du catalogue (onglets S'entraîner et Défi ;
   `exercicesQcm`, `worker/src/enigmes.js`), sur la notion ouverte, sinon l'**énigme du jour**, identique pour tous le
   même jour (rotation sur les notions visibles). Rien n'est généré : la question, les choix et l'explication sont ceux
   de la page, qui est citée. La bonne réponse accompagne la carte (contenu public) : la vérification se fait sur
   l'appareil, en une seule tentative, avec l'explication publiée.
2. **Chasse aux sources** (« Une chasse aux sources ») : Lia cite une phrase de l'explication de la page ; il faut
   ouvrir la page et retrouver dans quel niveau elle se trouve (« Nulle part sur la page » s'ajoute quand la page n'a que
   deux niveaux). Les réponses restent verrouillées tant que la page citée n'a pas été ouverte : vérifier une source
   devient la règle du jeu.
3. **Trophées** : Sphinx (5 énigmes résolues) et Détective (3 chasses réussies), dans le module « lia » (6 trophées
   d'explorateur au total). « Une énigme » est proposé dès le message d'accueil.
4. Le build compte les énigmes et les phrases de chasse par notion (`guide-donnees.js`) ; le Worker relit le contenu de
   la seule page choisie. Énigmes disponibles pour 458 notions, chasses pour 476.

Toujours sans modèle, sans table et sans texte conservé.

## Sprint « Lia, cap et positionnement » — PR 1 (2026-11-30)

Plan : `docs/chantiers/assistant-vnext.md` (§13). Arbitrages du propriétaire : saisie collée en haut partout ; banque de
positionnement catalogue + IA ; propositions retenues ci-dessous.

1. **Saisie toujours visible** : dans le panneau, la zone de saisie précède le fil ; à l'accueil, le champ reste collé
   sous la barre de navigation pendant le défilement des réponses (`scroll-margin-top` sur les messages).
2. **Barre d'actions de Lia** sous chaque page du chat : six formules fermées déjà reconnues par `intentionGuide`
   (aucun texte libre, aucun modèle) ; l'action porte sur la page de la bulle. Formulations reconnues élargies.
3. **Énigmes numériques** : `exercicesEnigme` (worker/src/enigmes.js) ajoute les 837 exercices à réponse numérique,
   corrigés sur l'appareil par la méthode figée `catalogue-number` (web/evaluation-correction-v1.js, S7) ; une saisie
   illisible ne coûte pas la tentative ; la saisie n'est pas conservée. Énigmes pour 476 notions.
   **Langue** : énigmes et chasses choisies parmi les notions de la langue demandée ; à défaut, contenu français
   annoncé comme une traduction manquante.
4. **Qualité du tuteur IA** : compteurs `valide`, `citation-refusee`, `sortie-invalide`, `refus-modele`, `repli` dans
   `telemetrie_llm` (module suffixé `-qualite`, sans texte ni tokens, exclus des totaux d'appels), tableau « Qualité des
   réponses » dans le back-office (part par module et modèle).
5. **Badge « relue »** : la relecture de l'index (`relecture`) donne « Relue par l'équipe le … » sur la carte de la notion
   et les sources, seulement si la version relue est la version publiée.

## Sprint « Lia, cap et positionnement » — lot 3 (2026-11-30)

1. **Sources au passage près** : le gabarit lit l'ancre `#onglet=<id>&bloc=<n>` (onglet activé, niveau, formule ou
   exercice déplié et entouré ; étape de défi verrouillée jamais dévoilée). Les passages du tuteur portent leur `bloc`
   (rang du niveau ou de l'exercice) ; `ancrePassage()` (worker/src/contexte-llm.js) ajoute l'ancre aux sources du
   tuteur, des énigmes (onglet et exercice) et de l'aperçu ; une chasse aux sources ne cite que l'onglet, pour ne pas
   donner la réponse. Le site transmet l'ancre à la bulle (`ouvrirNotion(n, { ancre })`). Pages du gabarit
   régénérées par le build, sans changement de version de fiche (contenu inchangé).
2. **Première réponse en aperçu** (demande du propriétaire) : une page servie par le chat arrive avec `apercu`, le début
   de son explication (premier niveau, 420 caractères au plus, coupé en fin de phrase ; résumé de la fiche pour un jeu),
   tiré sans modèle (`apercuDePage`). Le chat affiche l'aperçu, cité en source au passage exact ; la page n'est chargée
   qu'au clic sur « Ouvrir la notion ».
