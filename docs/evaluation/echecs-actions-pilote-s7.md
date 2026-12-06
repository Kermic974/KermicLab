# Preuve locale pour les actions fixes des Échecs

Le [test navigateur](../../tests/e2e/echecs-actions-s7.test.mjs) ouvre la page Échecs dont les octets correspondent à `chess-runtime@2`, révision `12446a6a13c501467fe7151b7055434289a0a6fa`. Il résout les ancres et positions initiales des 21 séquences de l’Académie et des quatre énigmes avec les profils S6 `chess-sequence@1` et `chess-mate-puzzle@1`.

Les quatre énigmes sont jouées de bout en bout. Le test vérifie les 64 cases rendues et le refus d’un coup légal qui ne fait pas mat. Le mat légal déclenche le retour de la position préparée. Après les quatre énigmes, la page revient à la position de départ et le stockage garde son état initial.

Le test de l’Académie rejoue séparément les deux branches de `echecs-exercice-mat-escalier-2`. Après `a2a7` ou `b1b7`, le moteur joue `g8h8`. Déplacer de nouveau la première tour donne échec sans mat. Le contrôleur maintient le plateau de cette branche et ne modifie pas la progression. Le mat avec l’autre tour valide la carte `mat-escalier/1`. Le navigateur conserve seulement les champs de progression V0 et le choix d’onglet. Les coups et positions calculées servent aux vérifications en mémoire.

La preuve concerne les règles du moteur V0 et couvre au navigateur un exercice de séquence et les quatre énigmes. L’adoption des profils S6, la revue des cibles et la décision sur les observations S7 par étape ou par séquence restent nécessaires. Le test se lance avec `node --test tests/e2e/echecs-actions-s7.test.mjs`.
