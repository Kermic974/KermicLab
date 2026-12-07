# Recette S7 du quiz du système solaire

## Jour et nuit

La définition `evaluation.svt.systeme-solaire-quiz-jour-nuit@1` est un brouillon. Son unique critère relie `experience.svt.systeme-solaire-quiz-jour-nuit@1` à la MicroSkill `microskill.svt.expliquer-l-alternance-du-jour-et-de-la-nuit@2`. Les quatre autres questions gardent leur `s7TargetGap` dans l’inventaire S6. La revue humaine du brouillon et l’autorisation de publication S6 restent requises.

La recette lit `Sample/lab/systeme-solaire.html#solaire-quiz-jour-nuit` par l’adaptateur S6. Elle vérifie au clic la consigne, l’ordre des choix, le corrigé et le retour de la question affichée avant d’évaluer le choix en mémoire avec `catalogue-qcm@1`. La première soumission de chaque parcours clôt la tentative, quel que soit le verdict. **Recommencer** conserve les tentatives précédentes et attend une nouvelle réponse à la question Jour/nuit pour ouvrir la suivante. Les journaux gardent les verdicts et les références d’occurrence en mémoire jusqu’au départ de la page. Aucun envoi ni aucune persistance des réponses ou des journaux S7.

Le test Chromium sert à la fois la page autonome V0 et la copie instrumentée. Il ouvre la mission au clavier à 360 px et compare, sans débordement horizontal, le feedback référencé, les scores `4 / 5` puis `5 / 5` et le stockage historique. Il vérifie la visibilité des deux tentatives distinctes, les verdicts S7, l’absence de trace des quatre autres questions et le refus d’une permutation des choix.

```bash
node --test tests/e2e/solaire-recette-s7.test.mjs
```
