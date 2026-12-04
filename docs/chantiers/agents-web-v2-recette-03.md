# Recette 03 : Lia et professeur dans l'interface KermicLab

La recette 02 a vérifié des liens V1 sur une page de diagnostic, avec Brave et un modèle simulé. La recette 03 relie les véritables modules de l'interface aux routes du Worker et à l'adaptateur V2 de recette. Les extraits et la synthèse sont fictifs. Aucun résultat Brave n'est repris, aucun modèle ou fournisseur distant n'est configuré et aucune page d'une source externe n'est lue. Ce n'est pas une activation de V2 en production.

## Ce qui est testé

- Lia avec délégation Maths et le professeur Maths, collège. Un complément autorisé s'affiche séparément avec un nom d'éditeur, une date et des références en texte, sans lien actif.
- Accord parental absent, professeur interdit, révocation pendant la synthèse, référence inconnue et synthèse indisponible : la réponse de base demeure, sans complément.
- Ordinateur et écran mobile ; aucune citation dans le stockage du navigateur et aucun complément restauré après actualisation.
- Le serveur local n'intercepte pas les réponses du Worker : c'est le navigateur qui demande réellement la réponse à la même origine. Le garde Access est représenté par une identité fictive dans ce test. L'absence d'identité refuse aussi les ressources statiques.
- Les deux appels de discussion conservent le jeton du compte local. Ils joignent les cookies de la page uniquement si l'API est à la même origine, ce qui permet l'accès à la recette derrière Cloudflare Access sans les joindre à une API distincte.

## Reproduire sans Cloudflare

```sh
npm ci
npm run build
# Préparer Playwright et Chromium avec les versions utilisées par la CI.
node --test tests/e2e/web-extraits-preproduction.test.mjs tests/unit/web-extraits-worker-recette.test.mjs
node scripts/preparer-web-extraits-preproduction.mjs /tmp/recette-03
KERMICLAB_RECETTE03_PAQUET=/tmp/recette-03 node --test tests/e2e/web-extraits-preproduction.test.mjs
```

Le paquet privé contient l'interface construite ainsi que les deux fiches du catalogue public nécessaires à la recette, fractions et Pythagore. Les rubriques hors scénario ne sont pas qualifiées. Le paquet n'est ni écrit dans `dist` ni utilisé par les workflows de production.

## Préproduction privée et revue manuelle

1. Préparer un Worker isolé et un D1 dédié avec les schémas de référence et `scripts/lib/web-extraits-preproduction.sql`. N'ajouter aucune liaison vers un modèle, un index, un stockage de production ou un secret réel.
2. Mettre les ressources statiques dans un stockage dédié et configurer `ORIGINE_RECETTE`, `PROPRIETAIRE_RECETTE` et une date d'expiration. Garder les URL de prévisualisation désactivées. Appliquer Cloudflare Access au Worker et limiter l'accès au seul propriétaire ; ne rendre la route joignable qu'après vérification de la politique. Le Worker revérifie l'identité Access et vérifie l'origine sur les POST.
3. Depuis la page `/recette`, choisir **Complément autorisé**, puis **Ouvrir l’interface de recette**. Pour Lia, saisir `@maths explique-moi les fractions`. Ouvrir un autre scénario depuis `/recette` pour repartir avec un profil fictif distinct. Pour le professeur, dans Discussions, demander **Les fractions** pour sélectionner la notion, puis ouvrir **Éducation → Collège → Maths**, et saisir **Comment comprendre les fractions ?**.
4. Comparer un cas autorisé et un refus. Dans le premier, reconnaître la réponse et la provenance fictive distinctes ; dans le second, vérifier que le panneau de provenance est absent et la réponse conservée. Le cas Révocation simule le retrait du droit durant la synthèse et nécessite une nouvelle session fictive pour refaire la comparaison. Ne saisir aucune donnée personnelle.
5. Pour arrêter : désactiver le sous-domaine et les prévisualisations du Worker de recette avant de retirer la politique Access. Vérifier le retour HTTP en dehors d'une session. Supprimer ensuite la base et le stockage dédiés après la revue, ou vider les comptes fictifs, leurs sessions et leurs compteurs en conservant uniquement les paramètres de la recette. Ne pas toucher aux Workers Lia et API existants. La date d'expiration coupe l'accès même si la fermeture opérationnelle n'a pas encore eu lieu.

La validation de la recette 03 doit être explicite avant tout démarrage du lot corpus. Le dépôt ne fournit aucune autorisation de lecture Web réelle.
