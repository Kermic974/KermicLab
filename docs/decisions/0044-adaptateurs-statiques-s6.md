# ADR 0044 — Lecture statique des sources S6

- Date : 2026-11-24.
- Statut : proposé avec la PR du pilote, après l'adoption de S6 v1.0.1 / ADR 0042 par #426.
- Dépendance : livraison S6 #384 ; les expériences sont également nécessaires aux évaluations S7 (#427).

## Décision proposée

Lire HTML avec **parse5 8.1.1** et JavaScript avec **Acorn 8.19.0**, dépendances de développement verrouillées. Aucun des deux n'est ajouté aux pages, au Worker ou au navigateur apprenant. Le parseur HTML suit la structure réellement interprétée par le navigateur ; le parseur JavaScript fournit un AST sans exécuter le module. Une expression régulière seule ne suffit pas à identifier un objet imbriqué, une chaîne contenant une accolade ou un élément HTML réparé.

Les sources restent les pages et modules existants, sans nouveau format de texte pédagogique. Les ancres sont les IDs HTML stables et les propriétés techniques `experienceId` des unités JSON/JavaScript. Une ancre absente ou dupliquée est refusée. Le lecteur retourne des données statiques et des empreintes de règles préparées, jamais un callback exécutable ni une fonction sérialisée. Les règles dynamiques restent dans les moteurs existants ; leur empreinte structurelle et celle de leur contexte rendent un changement détectable, sans prétendre le valider pédagogiquement.

Le lecteur n'utilise ni import dynamique des pages, ni eval, ni VM, ni DOM actif. Les expressions non littérales sont identifiées comme expressions préparées avec empreinte, pas calculées avec des effets de bord. Elles ne deviennent pas une réponse attendue déterministe par cette lecture seule. Un adaptateur de tâche doit fournir le contrat préparé exact et être vérifié contre son moteur avant publication.

Une unité ancrée peut aussi être référencée par `ancre:champ` pour un champ pédagogique nommé et autorisé (par exemple paragraphes, memo, solution, check). Ce sélecteur lie une propriété stable, jamais une position de tableau ; il permet de référencer un mémo ou un texte existant sans changer sa forme ni le recopier. La liste des champs est fermée dans l'adaptateur, les collisions sont refusées et les données individuelles ne deviennent pas des sélecteurs. Les contrôles de contenu déclaratif et d'absence d'état individuel s'appliquent aussi aux valeurs sélectionnées.

Pour les déclarations nommées exportées directement d'un module (`export function nom` ou `export const nom`), `export:nom` référence l'API préparée. Une fonction donne seulement son descripteur AST/empreinte, pas son code ni sa valeur de retour. Les variables locales, exports par alias/réexport et scripts inline n'obtiennent pas ces ancres. Les noms font partie du contrat de source : renommer ou supprimer un export rend la référence introuvable. Toute collision avec une ancre déclarée est refusée. Cela permet de désigner les générateurs existants `placeQuestion`, `quizQuestion` et le barème `scorePlacement`, sans les convertir artificiellement en question fixe ; le format de tâche et sa qualification restent à livrer.

Le complément proposé par l'ADR 0045 ajoute les sélecteurs qualifiés `function:` et `binding:` pour les déclarations de fonction et les bindings de fonction explicites. Un callback anonyme n'est pas nommé artificiellement. En HTML, le script possède une ancre dédiée (`data-experience-id`, sinon ID HTML) qui préfixe ses règles ; les ancres des unités pédagogiques ne sont pas réécrites. Le script d'interface des échecs reçoit uniquement cette métadonnée technique, avec preuve de conservation de tout le fichier historique. Les descripteurs ne contiennent ni fonction exécutable ni état de partie.

Les empreintes ignorent les positions, commentaires et orthographe des littéraux de l'AST ; elles conservent sa structure et ses dépendances de contexte. L'ajout initial d'ancres est vérifié séparément contre la source historique selon l'ADR 0042 ; il ne donne aucune exemption aux changements pédagogiques ou au versionnement des expériences S6.

## Fermeture des imports du cercle — complément à adopter

L'audit réel des deux modules pédagogiques conduit à six fichiers : `lessons.js`, `challenges.js`, `core/angle.js`, `core/exact-values.js`, `core/engine.js` et `core/format.js`. Les quatre modules `core/` ne font pas partie des chemins de l'annexe S6 v1.0.1. Le relevé [dependances-pilote-s6.proposition.json](../experiences/dependances-pilote-s6.proposition.json) est donc une **proposition**, pas une modification implicite de l'annexe ni une autorisation du lecteur.

`node scripts/inventorier-dependances-pilote-s6.mjs` recalcule ce relevé depuis la révision historique exacte de #426 (`6f121846…`). Le graphe est fermé sur une liste explicite ; les imports relatifs et réexports sont suivis transitivement, les cycles sont autorisés, un fichier manquant ou hors liste est refusé. Les imports dynamiques et les chargements CommonJS reconnus sont refusés. Le lecteur ne lance aucun code, même si une source contient une instruction à effets de bord. Cette analyse ne certifie pas la sûreté ni la correction du moteur exécuté par le navigateur : sa qualification et sa revue restent requises.

Deux empreintes ont des finalités distinctes : SHA-256 du fichier avec fins de ligne LF pour l'archive précise ; SHA-256 de l'AST et du graphe pour détecter une évolution de règle ou de dépendance sans traiter un commentaire comme une nouvelle règle. Aucune donnée de partie n'est incluse. Le graphe préparé exclut les modules `store`, `state` et l'interface : les actions et paramètres de l'interface doivent encore être décrits par leurs sources propres et qualifiés, pas assimilés à cette fermeture mathématique.

Avant branchement, la proposition doit devenir une extension normative explicite avec chemins/hashes figés, contrôle du lecteur courant et historique, et preuve qu'une modification d'un module importé invalide la signature d'expérience concernée. Le graphe d'audit livré ici n'est pas encore consommé par le validateur S6 et ne comble pas à lui seul le contrat des tâches paramétriques.

## Alternatives et vérification

Regex seule : ambiguïtés de structure. Exécuter la source : effets de bord et confusion avec le runtime. Dupliquer le contenu dans un manifeste : seconde source éditoriale. Les parseurs statiques évitent ces trois problèmes, au prix de deux dépendances de développement.

Tester HTML réparé, ancres dupliquées/absentes, littéraux imbriqués, code avec effets de bord non exécuté, module importé non exécuté et modification de règle détectée. L'index n'atteste ni correction scientifique ni accessibilité ; les revues et gates S6 restent distinctes. Tout ajout de tâche dynamique exige ses preuves de parité.

Sources des API : [parse5](https://parse5.js.org/modules/parse5.html), [Acorn](https://github.com/acornjs/acorn/tree/master/acorn). Installation verrouillée via npm, audit sans vulnérabilité signalée au relevé.

English summary: development-only static parsers resolve existing HTML/JS anchors without running source code. Prepared rules are fingerprinted, not executed or promoted into verified answers.
