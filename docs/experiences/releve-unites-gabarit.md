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

## Proposition pour trois fiches de mathématiques

La [proposition de rapprochement](rapprochement-lot-mathematiques.proposition.json) documente les 20 exercices et étapes d'Équations, Périmètre et aire CM, et Pourcentages et évolutions C4. Pour chaque exercice, elle conserve le pointeur JSON, la clé V0 calculée par le gabarit, la consigne et la correction, puis la cible S4 exacte si le rapprochement est défendable. L'annexe S6 autorise les cibles au niveau de la fiche. Leur affectation par exercice reste proposée.

| Fiche | Directs proposés | À arbitrer | Sans cible |
| --- | ---: | ---: | ---: |
| Équations | 6 | 2 | 2 |
| Périmètre et aire CM | 4 | 1 | 0 |
| Pourcentages et évolutions C4 | 4 | 0 | 1 |
| Total | 14 | 3 | 3 |

Les arbitrages portent sur la formulation du triangle rectangle et sur le niveau de preuve exigé pour les deux réponses numériques contextualisées du défi Équations. Les exercices sans cible évaluent le choix d'une expression affine, la comparaison de prix en un point et la soustraction d'une remise fixe. Les QCM donnent un indice de reconnaissance, et les exercices numériques indiquent la justesse du résultat demandé.

```bash
npm run build
node scripts/verifier-rapprochement-lot-mathematiques.mjs
```

Le contrôle confronte les trois fiches au build, à l'annexe et à l'archive Git. Il vérifie la couverture de chaque exercice, les preuves reproduites et la version des MicroSkills. La proposition conserve le statut `proposed` et les cibles sont en `review`. La revue humaine du lot précède l'ajout d'identités S6 et la préparation de définitions S7.

### Préparation à blanc du lot mathématiques

```bash
npm run build
node scripts/planifier-rapprochement-lot-mathematiques.mjs > plan-lot-mathematiques.json
```

Le plan JSON reprend les preuves de la proposition et de l'annexe. Il contient les opérations JSON Patch attendues (`test` sur l'exercice exact, puis ajout des deux métadonnées), les 20 exercices S6 en `draft` et les 14 brouillons S7 correspondant aux cibles directes proposées. Les trois arbitrages et les trois exercices sans cible comportent leur motif et la Notion de contexte. Une définition S7 demande une cible directe.

Les identifiants S6 proposés reposent sur la fiche, l'onglet et une empreinte de l'exercice. Les ajouts conservent les clés V0 `app-N` et `defi-N` observées. Une collision entre deux exercices identiques d'un même onglet demande un arbitrage sur leur identité. Les preuves lient le plan au contenu et à l'ordre exacts, et le script refuse une modification ou un réordonnancement de la source. Il imprime le plan sur la sortie standard. La revue s'appuie sur ces identifiants et empreintes avant tout ajout au catalogue ou aux objets canoniques.

### Aperçus pour la relecture

```bash
npm run build -- --recette-s7-s10=https://recette.example.invalid --relecture-lot-mathematiques
node --test tests/e2e/gabarit-recette-s7.test.mjs
```

L'option ajoute les trois copies françaises sous `/recette-s7/`. Le Worker de recette protégé les sert aux adresses habituelles des maquettes. Les copies reprennent le relevé du build courant et les ancres préparées en mémoire. Les 14 liaisons directes restent en `draft` dans ces copies et les six exercices ouverts suivent leur correction V0. La revue pédagogique et les trois arbitrages précèdent l'enregistrement des objets canoniques.

Le test Chromium compare chaque copie au rendu des sources V0 d'origine. Il vérifie les 20 identifiants, les étoiles, les événements transmis, les 14 journaux à révision exacte et le texte des feedbacks référencés. Il parcourt les onglets et soumet les réponses au clavier dans l'iframe à 360 px, sans débordement horizontal ni requête émise depuis la fiche.

English summary: reproduce the unit-level survey of 476 built template pages and trace exact pilot candidates and draft S7 criteria. Source positions remain distinct from stable experience identities.
