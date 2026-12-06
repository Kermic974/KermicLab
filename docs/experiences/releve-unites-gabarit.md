# Unités du gabarit à rapprocher en S6 et S7

Le relevé détaille les 476 fiches publiques du gabarit construites depuis un fichier `contenu.json`. Il complète le [relevé des artefacts publics](livraison-s6.md) en décrivant les unités à l'intérieur des fiches, dans l'ordre des sources. Les jeux, les pages manuelles, les laboratoires et le catalogue privé suivent leurs inventaires propres.

```bash
npm run build
node scripts/relever-unites-gabarit.mjs
node scripts/relever-unites-gabarit.mjs --json > releve-unites-gabarit.json
```

Le script lit les sources françaises et leurs empreintes LF dans `worker/src/generated/releve-perimetre-public.json`. Il refuse un contenu différent de celui du dernier build. Le JSON détaillé conserve les chemins, les empreintes des preuves et les pointeurs des champs rendus par la version du gabarit indiquée. Ces pointeurs donnent une position dans le fichier, qui peut changer lors d'un réordonnancement. Les ancres et IDs historiques indiqués sont ceux déjà déclarés dans le contenu. Aucun identifiant S6 n'est calculé à partir du texte ou de sa position.

## Relevé sur `09327cf7`

| Unité source | Nombre |
| --- | ---: |
| Introduction de l'explication | 476 |
| Niveau d'explication | 1 256 |
| Exemple | 920 |
| Mémo | 1 |
| Bloc Application | 476 |
| Figure interactive | 9 |
| Exercice d'application | 1 760 |
| Bloc Mission | 476 |
| Étape de mission | 1 136 |
| **Total** | **6 510** |

Les niveaux comprennent 2 500 paragraphes et 924 encadrés à retenir. Leurs titres et étiquettes de niveau sont relevés dans le même bloc. Le mémo conserve les références de ses trois formules, de leurs explications et de ses points clés. Les exercices et étapes représentent 2 059 QCM et 837 exercices numériques, avec les pointeurs des consignes, réponses préparées, corrections, aides et paramètres présents.

L'[inventaire des sept fiches pilotes](inventaire-pilote-json-s6.json) rapproche 114 des unités sources de leur définition S6 versionnée. Deux compositions de quiz pilotes font l'objet d'un relevé séparé, puisqu'elles regroupent des exercices sans bloc JSON propre. Les 6 396 unités sources restantes comprennent 6 389 unités sur les 469 autres fiches et les sept introductions de l'onglet Explication du pilote. Le rapprochement technique ne dispense pas de la revue ni du contrôle de conservation.

## Cibles diagnostiques

Sur les 2 896 exercices et étapes, 2 840 restent à rapprocher en S6. Dans le pilote, cinq ont une cible manquante déjà signalée et 51 ont un critère déclaré par une définition S7 `draft`, retrouvé à la version exacte de l'unité. Le relevé expose les liens déclarés et leur statut pour faciliter la revue. Les notions contextuelles, les cibles S6 et les champs de correction ne fournissent aucune attestation diagnostique à eux seuls.

Les ressources d'explication, exemples et mémos restent des contenus pédagogiques. Le relevé ne les convertit pas en évaluations. La qualification des critères, des méthodes et des producteurs est suivie dans [S7-C](../evaluation/gabarit-pilote-s7.md).

English summary: reproduce the unit-level survey of 476 built template pages and trace exact pilot candidates and draft S7 criteria. Source positions remain distinct from stable experience identities.
