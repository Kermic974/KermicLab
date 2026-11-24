# ADR 0045 — Tâches préparées et identités historiques S6

- Date : 2026-11-24.
- Statut : proposition issue de la migration réelle ; adoption humaine requise avant usage public.
- Dépendances : #426 / ADR 0042 adopté à `0a12f6ac` ; pilote S6 #384 ; intégration S7 #427.

## Problème constaté

Le lecteur initial de S6 n'accepte qu'une question textuelle, un QCM/nombre littéral ou une action dont les critères sont une liste de textes. Le réel contient déjà des règles préparées différentes : huit leçons à prédicat et deux générateurs de défis dans l'application du cercle, ainsi que des séquences de coups d'échecs. Inventer une question fixe, convertir un prédicat en texte de réussite ou reclasser ces tâches en ressources non évaluables perdrait leur comportement.

La fermeture mathématique du cercle comprend six modules, mais celle de l'application effectivement exécutée depuis `src/ui/main.js` en comprend **28**, en suivant imports et réexports à la révision historique `6f121846a91f8629616a7e64f7860d19fcc7442a`. L'[audit figé](../experiences/fermeture-cercle-s6.proposition.json) les énumère. L'annexe adoptée ne couvre que les deux modules pédagogiques : les dépendances supplémentaires ne bénéficient pas implicitement de sa dérogation.

L'[audit du parcours d'échecs](../experiences/formats-echecs-s6.audit.json) relève 16 QCM et 21 exercices `coup` : étapes `accepte`, critère `but: mat` ou réponse adverse `reponse`. Les quatre énigmes du second dispositif d'échecs restent à inventorier séparément. `ProgressionJeux.exoId(lecon, k)` construit une clé `<lecon.id>/<k>` : elle n'appartient pas à la grammaire des événements v1. Ni cette clé ni les résultats locaux ne doivent être réécrits pour entrer dans une nouvelle grammaire.

## Décisions proposées

1. **D6-P1 — Préparation typée.** Conserver les formats pédagogiques `qcm`, `number`, `action`. Ajouter un branchement explicite `task.prepared` pour quatre profils versionnés et fermés décrits dans [S6 v1.0.2](../referentiel/normes/S6-v1.0.2.md). Une expression inconnue n'est pas acceptée comme réponse attendue parce qu'elle possède une empreinte. Un profil absent/incompatible échoue ; aucun code source n'est exécuté par le lecteur.
2. **D6-P2 — Références aux règles réelles.** Les textes existants, les prédicats, les générateurs, les contrôles d'action et les corrections sont référencés dans leurs sources. Les fonctions sont représentées par des descripteurs non exécutables, avec empreinte structurelle et contexte fermé. Les ancres de déclarations nommées sont qualifiées par leurs fonctions parentes et, en HTML, par l'ID du script ; toute ambiguïté est une erreur. Ni index de tableau, ni nom de fonction anonyme fabriqué.
3. **D6-P3 — Dépendances explicites.** Adopter une extension séparée et figée des sources historiques pour les 28 modules du cercle. Conserver l'annexe v1 et sa révision ; ne pas remplacer ses empreintes. L'extension doit être validée contre Git, fermée sur les imports/réexports et utilisée par le lecteur courant ET historique. Une modification transitive de règle doit changer la signature de l'expérience concernée, même si son fichier pédagogique ne change pas. Les sources statiques du stockage ne sont pas des valeurs individuelles lues au runtime.
4. **D6-P4 — Aucune évaluation par le lecteur.** S6 expose la préparation et les rôles exacts des paramètres ; il ne matérialise pas tous les tirages possibles et n'appelle aucun callback. La parité et la sécurité des moteurs sont qualifiées séparément. S7 doit attacher le contexte exact de l'occurrence paramétrique à sa méthode versionnée avant toute décision : un descripteur S6 seul ne prouve pas une correction. Aucun barème, résultat, XP ou état de maîtrise n'est inféré par le lecteur.
5. **D6-P5 — Deux espaces historiques distincts.** `legacyEventId` reste l'ID des événements v1 ; un éventuel `legacyStorageId` conserve exactement la clé locale de carte, dans son espace page/leçon documenté. Un mapping ne tronque, ne hache et ne remplace aucune clé pour la rendre conforme à l'autre espace. Les réordonnancements utilisent les identités persistées ; collisions et ambiguïtés bloquent le build. Les agrégats antérieurs ne deviennent pas des tentatives S7 reconstituées.

## Conditions d'adoption et livraison

Cette proposition ne change aucun schéma ni aucune autorisation de publication à elle seule. Avant le pilote public : schémas fermés, registre des quatre profils, adaptateurs statiques, extension de sources vérifiée, signatures historiques, mapping complet et fixtures positives/négatives doivent être livrés. Les exemples doivent venir des sources réelles : séquence avec réponse adverse, critère de mat, leçon à prédicat, placement paramétrique et QCM généré. Tester une dépendance modifiée hors du fichier de la leçon, un import absent/dynamique, une ancre ambiguë, un profil inconnu et une collision entre clés historiques.

La revue humaine doit adopter la portée exacte et les limites. Un exercice `review` reste candidat ; les cibles manquantes et l'accessibilité restent visibles. Ni le graphe de dépendances ni un test synthétique ne certifie l'ensemble du corpus. La couverture publique complète et les preuves de déploiement restent requises pour S7.

English summary: propose typed static bindings for existing prepared tasks, explicit dependency closure and separate historical event/storage identities. No runtime source is executed or promoted into a verified result by this proposal.
