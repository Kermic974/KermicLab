# ADR 0044 — Lecture statique des sources S6

- Date : 2026-11-24.
- Statut : proposé avec la PR du pilote, après l'adoption de S6 v1.0.1 / ADR 0042 par #426.
- Dépendance : livraison S6 #384 ; les expériences sont également nécessaires aux évaluations S7 (#427).

## Décision proposée

Lire HTML avec **parse5 8.1.1** et JavaScript avec **Acorn 8.19.0**, dépendances de développement verrouillées. Aucun des deux n'est ajouté aux pages, au Worker ou au navigateur apprenant. Le parseur HTML suit la structure réellement interprétée par le navigateur ; le parseur JavaScript fournit un AST sans exécuter le module. Une expression régulière seule ne suffit pas à identifier un objet imbriqué, une chaîne contenant une accolade ou un élément HTML réparé.

Les sources restent les pages et modules existants, sans nouveau format de texte pédagogique. Les ancres sont les IDs HTML stables et les propriétés techniques `experienceId` des unités JSON/JavaScript. Une ancre absente ou dupliquée est refusée. Le lecteur retourne des données statiques et des empreintes de règles préparées, jamais un callback exécutable ni une fonction sérialisée. Les règles dynamiques restent dans les moteurs existants ; leur empreinte structurelle et celle de leur contexte rendent un changement détectable, sans prétendre le valider pédagogiquement.

Le lecteur n'utilise ni import dynamique des pages, ni eval, ni VM, ni DOM actif. Les expressions non littérales sont identifiées comme expressions préparées avec empreinte, pas calculées avec des effets de bord. Elles ne deviennent pas une réponse attendue déterministe par cette lecture seule. Un adaptateur de tâche doit fournir le contrat préparé exact et être vérifié contre son moteur avant publication.

Une unité ancrée peut aussi être référencée par `ancre:champ` pour un champ pédagogique nommé et autorisé (par exemple paragraphes, memo, solution, check). Ce sélecteur lie une propriété stable, jamais une position de tableau ; il permet de référencer un mémo ou un texte existant sans changer sa forme ni le recopier. La liste des champs est fermée dans l'adaptateur, les collisions sont refusées et les données individuelles ne deviennent pas des sélecteurs. Les contrôles de contenu déclaratif et d'absence d'état individuel s'appliquent aussi aux valeurs sélectionnées.

Les empreintes ignorent les positions, commentaires et orthographe des littéraux de l'AST ; elles conservent sa structure et ses dépendances de contexte. L'ajout initial d'ancres est vérifié séparément contre la source historique selon l'ADR 0042 ; il ne donne aucune exemption aux changements pédagogiques ou au versionnement des expériences S6.

## Alternatives et vérification

Regex seule : ambiguïtés de structure. Exécuter la source : effets de bord et confusion avec le runtime. Dupliquer le contenu dans un manifeste : seconde source éditoriale. Les parseurs statiques évitent ces trois problèmes, au prix de deux dépendances de développement.

Tester HTML réparé, ancres dupliquées/absentes, littéraux imbriqués, code avec effets de bord non exécuté, module importé non exécuté et modification de règle détectée. L'index n'atteste ni correction scientifique ni accessibilité ; les revues et gates S6 restent distinctes. Tout ajout de tâche dynamique exige ses preuves de parité.

Sources des API : [parse5](https://parse5.js.org/modules/parse5.html), [Acorn](https://github.com/acornjs/acorn/tree/master/acorn). Installation verrouillée via npm, audit sans vulnérabilité signalée au relevé.

English summary: development-only static parsers resolve existing HTML/JS anchors without running source code. Prepared rules are fingerprinted, not executed or promoted into verified answers.
