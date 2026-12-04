# Lia · Attribution des avis et discussion à cinq intervenants

Suite de la recette 04 sur corpus éditorial. Le contre-test réel à 2 500 jetons a identifié un écart : « Lina, ta professeure de CM2 » dans le texte de Lia alors que le seul identifiant consulté était `prof-college-maths`. La formulation figurait mot pour mot dans le prompt système, et A1 correspondait au vrai avis de Maths. Le validateur acceptait l'identifiant mais ne pouvait pas en déduire le nom écrit dans le texte libre. Pas de preuve d'une consultation de CM2.

Le prompt ne fournit plus de personnalité-exemple ni de noms d'auteur à la synthèse. Celle-ci désigne les avis par identifiant de citation ; les noms sont assemblés côté serveur et présentés dans des blocs séparés. Une attribution nommée à un professeur connu dans le format détecté déclenche le repli, même avec une référence valide. Cette protection ciblée ne démontre pas l'absence de toute formulation trompeuse. Elle ne modifie ni les droits, ni les spécialités, ni le catalogue.

Une discussion de recette présente une affiche sur l'eau : Maths, Physique-chimie, Technologie, Français, un professeur par tour et Lia comme interlocutrice. La vraie route Lia vérifie les quatre routages et le rattachement de chaque avis ; le modèle est simulé. Pas de nouveau coût fournisseur ni de lecture Web. Un essai avec un vrai modèle et le correctif est distinct.

```sh
npm run build
node --test tests/unit/lia-worker.test.mjs
node scripts/recette-lia-cinq-agents.mjs /tmp/kermiclab-recette-lia-cinq-agents.html
```

Ouvrir le HTML en local, comparer l’anomalie observée et le rendu corrigé, puis vérifier les quatre avis et leurs auteurs. Pas de compte, clé ou réglage requis. Ne pas confondre ces traces Worker mises en page avec une capture du site en production.
