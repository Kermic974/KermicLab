# ADR 0053 — Catégorisation et suivi des jeux

- Proposition du 27 décembre 2026, en attente de revue du propriétaire.
- Périmètre des cinq lots dans les [guides français](../jeux-suivi.fr.md) et [anglais](../jeux-suivi.md).

## Décision proposée

Conserver les neuf pages autonomes, leurs moteurs et leurs trophées. Compléter le catalogue par une classification commune, observer les tentatives dans le tableau de bord et présenter aux tuteurs rattachés un bilan limité aux jeux autorisés.

### Catalogue et contrats pédagogiques

La catégorie `categorie` de la fiche garde les trois valeurs de l’[ADR 0039](0039-refonte-ux.md). Le registre `web/contrat-jeux.js` précise famille, intention, interaction, restitution et difficulté éditoriale. Il emploie les codes [S6](0033-adoption-contrats-s6.md) `manipulation` pour la partie, `guided-activity` pour une leçon guidée et `exercise` pour les défis, révisions et séances d’orthographe. Ces modes sont indépendants. Une activité libre reste une manipulation même si le jeu comprend une Académie.

Le champ `ciblesEditoriales` associe aux neuf fiches les [treize notions candidates](../experiences/cibles-et-extension-s6.md#cibles-des-jeux) présentes dans l’[annexe de migration](../../experiences/perimetre-migration-v1.json) de l’[ADR 0042](0042-extension-migration-s6.md). Pour chaque fiche, le test croise les objets éditoriaux du référentiel avec les `allowedTargets` de l’annexe. Les associations historiques `notions-liees` conservent leur rôle de navigation.

Le statut applicatif `review` maintient la classification en attente de relecture. Ce registre n’exporte aucune expérience S6, ne modifie aucun objet S4 et ne crée aucun droit de publication. Les compteurs de jeu restent séparés des décisions d’évaluation [S7](0043-adoption-evaluation-s7.md). Une évaluation scolaire demanderait notamment des critères préparés, des cibles Skill ou MicroSkill explicites et une méthode de correction versionnée. Ces indicateurs descriptifs ne modifient ni les révisions scolaires, ni la maîtrise, ni les gains d’XP scolaire. L’adoption de politiques S8 ou S9 reste hors de ce périmètre.

### Transport

Le pont `gabarit/jeux/suivi.js` réutilise les noms de messages de l’ADR 0025 avec `v: 2`. Le protocole scolaire reste en v1. Le jeu vérifie la fenêtre parente et l’origine exacte HTTP(S) déclarée dans ses métadonnées. Le tableau de bord vérifie la fenêtre source, son origine opaque et l’identifiant du jeu attendu. En mode autonome ou sans origine déclarée, le jeu ne transmet rien. La file d’attente avant accord du parent contient au plus 256 événements.

Un message `kermiclab:evenement` porte le jeu dans `notion`, la version SemVer de la page, un UUID aléatoire `tentative`, un identifiant éditorial `activite`, un `mode`, un numéro `sequence` et un `evenement`.

| Événement | Traitement |
|---|---|
| `demarre` | Séquence zéro à la première action effective. Ouvrir ou restaurer le jeu ne suffit pas. |
| `interaction` | Action sans correction, y compris la vérification d’une grille partielle sans faute. |
| `reponse` | Un booléen `correct` uniquement. La séance de mots personnels conserve l’identifiant fixe `mes-mots`. |
| `indice` | Aide effectivement présentée. |
| `termine` | Résultat définitif parmi `reussite`, `echec`, `abandon` et `neutre`. |
| `efface` | Effacement explicite du suivi de ce jeu depuis l’Académie. |

La validation du message rejette les champs inattendus. Le journal exige des séquences contiguës et une activité, un mode et une version stables. Un doublon ou un résultat tardif ne peut modifier une tentative close. Les canaux partie, Académie et orthographe restent indépendants. Le remplacement d’une activité commencée dans le même canal ou l’interruption du cadre entraîne un abandon. Les parties d’échecs à deux gardent un résultat neutre.

### Conservation et indicateurs

La clé facultative `jeux` complète l’enveloppe locale v1 `kermiclab:evenements`. Le journal conserve les 64 dernières tentatives par jeu et au plus sept jours actifs distincts par tentative. Il exclut réponses brutes, listes personnelles et horaires précis. Les réglages de mémorisation, l’export, l’import, l’effacement et la synchronisation chiffrée existants s’appliquent. L’allègement d’un instantané trop volumineux peut omettre cette enveloppe facultative. Les anciens trophées ne sont pas convertis en tentatives.

Le [tableau des indicateurs](../jeux-suivi.fr.md#lire-la-progression) précise les dénominateurs. Le détail par mode et activité ainsi que le bilan utilisent la dernière version jouée dans la fenêtre conservée. Le temps actif reste cumulé toutes versions confondues. Un abandon réduit la complétion sans être compté comme défaite. Une partie nulle compte pour la complétion uniquement. Une réussite après correction ne compte pas comme réussite autonome. Une mesure impossible est signalée à l’écran.

### Droits et partage

Le champ facultatif `bilan.jeux = { v: 1, jour, jeux: { [id]: compteurs } }` passe par `normaliserBilanJeux`. Seuls les jeux connus, leurs versions, les compteurs bornés et les données de progression prévues sont conservés. Le serveur lit ces bilans JSON dans les tables existantes. Aucun journal de tentative n’entre dans les bilans. La date et la provenance déclarative restent visibles.

Le parent rattaché voit tous les jeux mesurés. Pour le professeur, le serveur applique `bilanPourProfesseur` avant transmission. Seules les associations explicites du champ `cibles` dans le registre serveur sont admises. La projection canonique doit relier le slug à l’identifiant prévu. La matière suivie doit aussi correspondre à celle de la fiche publiée dans le catalogue servi. La seule association proposée est 2048 et `notion.mathematiques.puissances` via `puissances` en mathématiques. Les tuiles matérialisent les puissances successives de deux. Une réussite ne démontre pas à elle seule la maîtrise des règles de calcul.

Aucun total global des jeux ne contourne le filtre. Les statistiques générales historiques de temps et d’XP restent distinctes. Les permissions, accords et rattachements des ADR 0029 et 0030, la cadence d’envoi et l’effacement en cascade restent en vigueur. Aucun nouveau canal de notification ou d’export externe n’est ouvert.

## Vérification et décision humaine

Les tests du registre contrôlent les catégories, les types, les cibles et le filtre disciplinaire. Les tests de suivi vérifient la confidentialité, l’ordre des événements, les dénominateurs et l’interruption. Les parcours navigateur et les tests du Worker couvrent le pont réel et les droits des tuteurs. Exécuter `npm run ci` et consigner les [relectures humaines](../actions-manuelles.md) avant activation. Le retour arrière consiste à retirer l’instrumentation et le champ facultatif des bilans en conservant les trophées et le protocole scolaire v1.
