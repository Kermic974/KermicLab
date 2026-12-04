# Skill Recherche Web V1 · KermicLab

Le pilote réel Haiku/Brave a montré que la demande explicite n’atteignait pas l’index quand la réponse générée de Lia passait en repli. La tentative indépendante via l’index a aussi rendu HTTP 502 ; ce problème de liaison est distinct et le présent correctif ne prétend pas le résoudre.

## Contrat réutilisable

`executerRechercheWeb` (Worker, `src/skills/recherche-web.js`) est un skill déterministe, déclaré dans `SKILLS_ACTIFS` et soumis à `WEB_RESEARCH_ACTIF`, désactivé par défaut au niveau plateforme. Il prend uniquement une demande explicite, un identifiant public de notion résolu côté serveur, une session vérifiable, un identifiant d’agent, les agents qui encadrent la politique d’accès et la langue. Il ne reçoit pas le texte de la discussion, un domaine choisi par le modèle, un extrait fournisseur ou une clé.

Le skill réutilise la politique Web existante (plateforme, profil, accord parental, agents, listes, quota, hôtes exacts) et relit l’identité et les droits autour de l’appel. Il renvoie uniquement des liens validés, sans ouvrir de page. Son code ne dépend pas de Haiku.

Lia appelle ce skill sur une commande Web explicite, par exemple « Enrichis le sujet des fractions avec Brave », avant tout appel de génération et sans quota IA. Les professeurs qui encadrent l’accès ne sont pas annoncés comme des agents consultés. La réponse de recherche est affichée dans sa bulle, sans persistance des liens. Le résumé du fil n’appelle pas le skill. Les autres intégrations Web V1 ne changent pas.

## Vérification

```sh
npm run build
node --test tests/unit/{skill-recherche-web,lia-cinq-brave,lia-worker}.test.mjs
node scripts/recette-lia-cinq-brave.mjs /tmp/kermiclab-recette-skill-brave.html
```

Ouvrir le HTML en local, déplier « Demande Web » et vérifier que le tour n’a effectué aucun appel Haiku. Comparer les cas d’accord, de refus, de révocation et de panne. Vérifier ensuite que « Résumé final » ne déclenche pas Brave. Pour une intégration avec un autre agent, appeler l’entrée serveur avec son propre identifiant et la session vérifiée ; aucun réglage ou élargissement des droits n’est effectué depuis le navigateur.

Les vérifications sont simulées côté fournisseur. Le 502 rencontré précédemment nécessite un diagnostic de la liaison avant un nouveau test réel, avec plafond d’appels approuvé. Aucun déploiement ni activation en production.
