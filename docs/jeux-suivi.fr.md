# Jeux, engagement et réussite

[English](jeux-suivi.md) · [Ajouter un jeu](jeux.md) · [ADR 0053 proposé](decisions/0053-suivi-jeux.md)

## Les neuf jeux

La [catégorie de la fiche](decisions/0039-refonte-ux.md) regroupe les jeux à l'écran. Le filtre par famille précise le choix. Par exemple, « calcul » couvre les jeux de nombres et de logique. Le tableau indique ce que le jeu observe pendant une partie.

| Jeu | Catégorie · famille | Intention | Interaction et résultat | Critère de réussite et limites |
|---|---|---|---|---|
| [2048](../catalogue/2048/fiche.md) | Calcul · Nombres | Mobiliser | Fusion de tuiles, objectif | Atteindre la tuile du grade. Une impasse avant cette cible compte comme échec. |
| [Démineur](../catalogue/demineur/fiche.md) | Calcul · Logique | Pratiquer | Grille, partie | Ouvrir toutes les cases sûres. Une mine déclenchée termine la partie en échec. |
| [Sudoku](../catalogue/sudoku/fiche.md) | Calcul · Logique | Pratiquer | Saisie, grille | Résoudre la grille. Les conflits et les erreurs constatées à la vérification comptent pour l’autonomie. |
| [Échecs](../catalogue/echecs/fiche.md) | Stratégie · Stratégie | Pratiquer | Déplacements, partie | Gagner contre l’ordinateur. Résultat neutre en cas de match nul ou de partie à deux. |
| [Belote](../catalogue/belote/fiche.md) | Stratégie · Cartes | Pratiquer | Choix, partie | Gagner la partie. Les conseils comptent comme aides. |
| [Poker Texas Hold’em](../catalogue/poker-texas-holdem/fiche.md) | Stratégie · Cartes | Pratiquer | Choix, manche | Gagner la manche. Une égalité est neutre. Jetons et mises restent hors du bilan. |
| [Mots fléchés](../catalogue/mots-fleches/fiche.md) | Mots · Langage | Consolider | Saisie, grille | Résoudre la grille. Le jeu relève les erreurs lors de la vérification et compte les indices. |
| [Mots croisés](../catalogue/mots-croises/fiche.md) | Mots · Langage | Consolider | Saisie, grille | Terminer la grille de l’étape. La réussite sur le vocabulaire mathématique ne suffit pas à établir une maîtrise scolaire. |
| [Pendu](../catalogue/pendu/fiche.md) | Mots · Langage | Consolider | Saisie, mot | Trouver le mot avant épuisement des essais. Le jeu compte les lettres erronées et les indices. |

Une grille partielle vérifiée sans erreur reste en cours. Le jeu ne compte aucune faute pour une case encore vide. Les six Académies des Échecs, du Démineur, de la Belote, des Mots fléchés, du Pendu et du Poker distinguent leçons, révisions et défis. L’activité libre et les exercices disposent de tentatives indépendantes.

Dans « Mes mots » du Pendu, une tentative couvre une séance d’orthographe. Le jeu transmet un booléen par correction. La séance réussit si tous les mots sont corrects. Une révision lancée ensuite ouvre une nouvelle tentative. Seul l’identifiant fixe `mes-mots` désigne cette activité. Listes, définitions, mots et saisies restent dans le jeu.

## Classification et portée pédagogique

Le [registre](../web/contrat-jeux.js) emploie les codes du [contrat S6](../experiences/README.md). Il classe l’interaction libre comme `manipulation`, les leçons guidées comme `guided-activity` et les révisions, défis et exercices d’orthographe comme `exercise`. Les grades décrivent la difficulté propre au jeu. Cette classification applicative en `review` ne publie aucune expérience S6 et ne change aucun niveau scolaire.

Les [treize notions éditoriales candidates](experiences/cibles-et-extension-s6.md#cibles-des-jeux) figurent dans `ciblesEditoriales` selon le périmètre de chaque jeu dans l’[annexe S6](../experiences/perimetre-migration-v1.json). Les jeux de lettres partagent par exemple la notion de contraintes lexicales. Chaque exercice à qualifier devra justifier ses propres cibles. Le bilan décrit des résultats déclarés par l’appareil. Il ne certifie aucune compétence au sens de [S7](../evaluations/README.md) et n’attribue ni XP scolaire ni maîtrise.

## Lire la progression

Le détail local regroupe les tentatives par mode et activité. Le bilan porte sur la dernière version jouée parmi les **64 dernières tentatives par jeu**. Les sept derniers jours d’activité se calculent dans cette fenêtre. Les trophées antérieurs sont conservés sans reconstituer de tentatives.

| Indicateur | Calcul ou portée |
|---|---|
| Engagement | Tentatives commencées, en cours et abandonnées, jours actifs distincts sur les sept derniers jours. Le temps actif cumulé provient du minuteur existant, toutes versions confondues. |
| Complétion | Tentatives terminées, y compris les résultats neutres, divisées par les tentatives commencées. |
| Réussite | Réussites divisées par les réussites et échecs réunis. Les abandons, tentatives en cours et résultats neutres sont exclus. |
| Autonomie | Réussites sans erreur observée ni indice parmi celles où les erreurs sont observables. Cela couvre les Académies, l’orthographe, les grilles de Sudoku et de mots et le Pendu. |
| Consolidation | Révisions réussies sans erreur ni aide divisées par les révisions terminées. |
| Progression | Leçons ou grades acquis sur le total fourni par le jeu. Pour 2048, un grade correspond à un seuil de tuile atteint. Pour Sudoku et Mots croisés, il correspond à une grille de grade résolue. |

Par exemple, une victoire, une défaite, un nul et un abandon donnent 3/4 de complétion et 1/2 de réussite. En l’absence de dénominateur, l’indicateur affiche « Non mesuré ». Ouvrir ou restaurer un jeu ne démarre aucune tentative. Interrompre une tentative commencée compte comme abandon.

## Partage et conservation

- **Famille**. Le parent rattaché voit la date du bilan et les compteurs des jeux pratiqués.
- **Professeur**. Le serveur vérifie les matières suivies et la cible explicite de partage dans le catalogue publié. Seul 2048 peut apparaître pour les mathématiques si la fiche Puissances est disponible. Les huit autres jeux restent accessibles au parent en attendant la qualification de leurs liens disciplinaires. Les cibles candidates et les liens de navigation ne donnent aucun droit d’accès.
- **Données**. Les tuteurs reçoivent des totaux par jeu. Les réponses et le journal détaillé en sont exclus. Les autorisations et l’effacement liés au rattachement restent en vigueur. Aucun nouveau destinataire ni envoi externe.
- **Appareil**. Le journal suit les règles existantes de mémorisation, d’effacement, d’export, d’import et de synchronisation chiffrée du compte. L’allègement d’une sauvegarde trop volumineuse peut omettre l’enveloppe facultative des événements. En mode autonome, le jeu fonctionne hors ligne et ne transmet aucun événement au tableau de bord.

## Lots et vérifications

1. Documenter les neuf jeux et vérifier leur classification avec [les tests du registre](../tests/unit/contrat-jeux.test.mjs).
2. Contrôler le pont v2, la déduplication et la conservation bornée dans `tests/unit/suivi-jeux.test.mjs`.
3. Instrumenter les six Académies, leurs parties et les compteurs privés de « Mes mots ».
4. Suivre les parties de 2048, Sudoku et Mots croisés.
5. Intégrer le filtre par famille, la progression et les bilans Famille et Professeur. Vérifier les permissions côté serveur et les parcours du tableau de bord dans `tests/e2e/suivi-jeux.test.mjs`.

Conserver les tests de chaque moteur et de chaque page, puis lancer `npm run ci` avant revue. La relecture sur téléphone et ordinateur, la qualification des liens disciplinaires et la décision sur l’ADR sont inscrites dans le [registre des actions manuelles](actions-manuelles.md).
