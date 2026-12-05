# Web V2 : rendu du complément dans Discussions et Équipe professorale

Suite de la recette Worker et de l’interface autonome. Ce lot prépare l’affichage du champ facultatif `complementV2: { reponse, citations }` dans les deux écrans de KermicLab. Le Worker déployable ne produit pas ce champ. Aucun réglage, fournisseur, transport ou raccordement Web V2 n’est activé.

- Conserver la réponse principale, ses sources catalogue et les liens de découverte V1. Le complément cité est un bloc distinct et n’est affiché que pour une réponse normale.
- Exiger une réponse et une à deux références complètes et distinctes. Si la provenance est invalide, omettre tout le bloc, sans altérer la réponse principale. Le titre, l’éditeur, la date et l’adresse sont rendus en texte. Aucune adresse de citation V2 n’est cliquable.
- Retirer le complément au prochain échange du parcours. Ne pas l’inclure dans l’historique envoyé au modèle, le journal de conversation ou le stockage local. Après rechargement, il n’est pas reconstitué.
- Le navigateur ne décide pas du consentement : il affiche uniquement le bloc autorisé que l’API lui remet. L’absence de complément n’est pas présentée comme une preuve de refus. Un retrait distant après une réponse déjà affichée ne déclenche pas d’actualisation en temps réel.

## Recette automatisée

Après `npm run build` et installation de Chromium Playwright :

```sh
node --test --test-concurrency=1 tests/e2e/lia-integration.test.mjs tests/e2e/equipe.test.mjs
```

Les tests ouvrent les vraies vues de l’application avec des données fictives. Dans Lia, le Worker local est exécuté avec un modèle simulé, et le test ajoute le champ de recette à sa réponse. Dans Équipe professorale, le test simule la réponse API. Ils vérifient la présentation de l’attribution, le repli sans bloc et l’absence de persistance ou de renvoi au modèle. Ce ne sont ni un déploiement privé ni un test de lecture Web réelle.

Avant tout raccordement réel : valider les droits des extraits et l’isolation du transport, intégrer la vérification d’autorisation avant l’enrichissement et la restitution, puis recetter les deux parcours derrière un accès privé sans modifier la production.
