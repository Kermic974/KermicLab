# Recette privée des leçons Unité et Radians du cercle autonome

La copie est construite après vérification de l’assemblage S6 et de la fermeture `circle-runtime@1` à la révision `91513bd0969e912a4d62a2e6a3c644d9e5870161`. Elle reprend le rendu publié du cercle autonome. Le profil `circle-lesson@1` rattache les deux réussites aux ancres exactes du parcours.

| Ancre | Expérience S6 | MicroSkill S4 référencée |
|---|---|---|
| `cercle-lecon-unite` | `experience.mathematiques.cercle-autonome-lecon-unite-exercice@1` | `microskill.mathematiques.placer-un-angle-sur-le-cercle@2` |
| `cercle-lecon-radians` | `experience.mathematiques.cercle-autonome-lecon-radians-exercice@1` | `microskill.mathematiques.convertir-degres-et-radians@2` |

Le contrôleur signale une réussite une fois que son prédicat est satisfait. La copie rend ce signal consultable une fois en mémoire, avec l’ancre et les deux références versionnées. L’observateur est installé après les autotests synchrones de la page. Une saisie hors seuil, une saisie invalide, une navigation ou un nouveau rendu de la leçon déjà réussie ne produisent aucune observation. La trace ne contient ni angle, ni tentative, ni soumission, ni score.

Le test `node --test tests/e2e/cercle-autonome-recette-s7.test.mjs` passe par les commandes du navigateur. Il vérifie le placement à 90° et à 3π/4, l’absence de trace pour une autre leçon et l’absence de stockage ou de transmission. La méthode d’action S7, le rôle de ce signal dans une évaluation et la revue des deux cibles restent à adopter.
