# ADR 0053 — Rendu autonome du gabarit pour la recette S7

- Statut proposé dans le lot S7-C.
- Contrat [S7 v1.0.0](../referentiel/normes/S7-v1.0.0.md).

Le tableau de bord sert les maquettes dans une iframe à origine opaque. Le gabarit doit rester lisible hors ligne. Une recette qui charge ses modules à part aurait besoin d'un accès réseau depuis l'iframe et testerait des règles différentes de celles du gabarit servi.

Le build de recette assemble le correcteur V1, le journal et les validateurs Ajv dans un script embarqué. Il ajoute un hash pour ce script dans la CSP existante. Il utilise en dépendance de développement la version d'esbuild déjà installée par Wrangler, épinglée à la même version. Le build normal du gabarit et les fichiers sources pédagogiques gardent leur production habituelle. Les réponses et le journal de recette restent en mémoire de l'iframe.

La recette utilise uniquement le build explicite destiné à la cible privée. L'accès à cette cible, l'activation publique et la revue des définitions relèvent des contrôles de publication existants. Pour retirer le lot de recette, retirer la génération privée et le branchement associé.

English summary. The private S7 rehearsal bundles the pinned corrector and generated validators into a CSP-hashed script for an offline sandboxed frame.
