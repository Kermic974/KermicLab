# Navigation et prise en main de la préproduction applicative

Module de recette à tester en revue ; il n’est pas copié dans les sites statiques ni chargé par le build de production. Il doit envelopper uniquement le Worker préprod existant, avec son export applicatif, ses liaisons et ses contrôles d’accès inchangés. Conserver l’ancienne version active comme retour arrière. Ne pas importer de module de déploiement ou de données dans ce dossier.

- L’origine préprod affiche le sélecteur. `/classique` et `/new` ouvrent les deux expériences avec les routes de session existantes. `/admin/` reste délégué tel quel au Worker.
- Dans Parcours, le panneau en deux étapes s’affiche seulement après validation du compte de recette par l’API existante, au plus une fois par profil et navigateur après fermeture ou fin. Le réglage et « Revoir l’aide » sont accessibles dans `/new/compte#experience-kermiclab`. Pas d’analytics, pas de jeton copié, pas de changement de droits, pas d’appel vers la prod.
- Les chemins marketing `/showcase/` et `/landing/` restent au build de la vitrine. L’écran de première connexion n’y apparaît pas.

Pour la recette locale : `node --test vitrine/recette/navigation.test.mjs`. Avant une activation future, vérifier le panneau ouvert/replié sur mobile, recharger après avoir passé l’aide, tester un second compte et essayer la bascule avec Nadia dans les deux sens. Aucun déploiement de ce nouveau panneau ne fait partie de la PR.
