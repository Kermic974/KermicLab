# Évaluations candidates du gabarit — pilote S7-C

## Sources des critères candidats

Le [relevé JSON du pilote S6](../experiences/inventaire-pilote-json-s6.json) désigne les exercices d'entraînement et les étapes de défi retenus. Chaque critère référence l'expérience S6 à sa version exacte, la MicroSkill explicitement associée à cette unité, la Notion de contexte et, lorsqu'il existe, le feedback préparé. Les références S4 portent leur version exacte. La méthode retenue est celle du format préparé, `catalogue-qcm` ou `catalogue-number`, en version 1.

L'association pédagogique candidate et ses limites sont documentées par fiche dans le [pilote S6](../experiences/pilote-s6.md). Chaque résultat est un indice sur la réponse à cette consigne. Les items de reconnaissance ne suffisent pas à établir une performance complète de calcul, de rédaction ou de comparaison. Les activités sur la liberté traitent de la réponse préparée à l'exercice et ne qualifient pas les opinions d'une personne.

## Couverture du lot

| Fiche | QCM préparés | Nombres préparés | Exercices sans cible diagnostique |
| --- | ---: | ---: | ---: |
| Pythagore | 5 | 5 | 0 |
| Fractions | 2 | 8 | 0 |
| Antiquité | 7 | 0 | 1 |
| Acides et bases | 4 | 4 | 1 |
| ADN et division cellulaire | 2 | 3 | 3 |
| Analyse de texte | 5 | 0 | 0 |
| Liberté | 6 | 0 | 0 |
| Total | 31 | 20 | 5 |

Les cinq exercices ouverts portent sur Périclès, les protections pour manipuler un détartrant, le nombre de chromosomes dans deux situations de mitose et l'identité génétique des cellules filles. Leurs identités S6 et les quatre cibles envisagées restent dans la [proposition](../experiences/cibles-pilote-s7.proposition.json). Aucun critère ne prend une Notion de contexte pour cible diagnostique.

## Cycle et politique de soumission

Les 51 premières versions sont `draft` selon S7-01. Leurs expériences et cibles conservent leurs statuts S6 et S4. Une évaluation compte un critère et exige une réponse complète par soumission. Le modèle autorise des soumissions successives jusqu'à la borne technique de 99 déjà prévue par S7. Une aide préparée autorise l'observation `help`. Le feedback reste une référence S6 et aucun barème n'est déclaré.

La réussite ou l'atteinte de la borne de soumissions clôt la tentative. Dans un exercice numérique, l'action « Voir la solution » ferme le formulaire V0 et clôt la tentative ouverte comme `abandoned`. Les décisions précédentes restent consultables. La consultation de la solution n'ajoute aucune soumission, décision ou étoile.

La recette locale charge les dix exercices de Fractions depuis leur contenu et leurs révisions S6/S7 exactes. Le test Chromium vérifie dans une iframe à origine opaque les réessais, les aides, le déblocage des quatre étapes de défi et l'attribution des dix étoiles V0. Les scripts restent autonomes sous la CSP à empreintes. Le test vérifie l'absence de requêtes depuis l'iframe ainsi que l'absence de saisie brute dans le journal, les messages et le stockage.

Le build explicite de recette produit les sept fiches sous `dist/recette-s7/`. Le build public conserve ses pages habituelles. Le déploiement de ces pages de recette exige la cible privée du [plan de préproduction](preproduction-s7-s10.md). La qualification du corpus, ce déploiement et la revue humaine restent à faire. Les cas du cercle, des jeux et des labs suivent leurs propres parcours de recette.

La suite navigateur rejoue également les 46 activités des six autres fiches dans leurs iframes à origine opaque. Les 41 activités liées produisent des journaux avec leurs révisions exactes et les cinq cibles ouvertes restent sans journal. Le scénario passe les onglets et soumet les réponses au clavier à 360 px. Il contrôle les étoiles, l'absence de débordement horizontal et le texte du feedback à partir de la référence S6 déclarée.

## Vérification

```sh
node scripts/preparer-evaluations-pilote-s7.mjs --check
npm run check:evaluations
node --test tests/e2e/gabarit-recette-s7.test.mjs
npm run build -- --recette-s7-s10=https://recette.example.invalid
```

Le script de préparation lit les révisions S4 du commit courant et les unités du relevé JSON. Il vérifie les ancres, les méthodes, les références et les cinq affectations ouvertes. `--write` peut créer les fichiers initiaux manquants et refuse tout écrasement. Une évolution d'une définition ou de sa source suit ensuite le cycle et le versionnement S7.

English summary: 51 initial draft evaluations reference exact S6 exercises, S4 targets and deterministic v1 methods. Five diagnostic target gaps stay open. Runtime integration, reviews and publication remain pending.
