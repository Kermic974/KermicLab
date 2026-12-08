# Référentiel des visuels IA · KermicLab

Soixante-deux images issues de quatre campagnes, conservées sans transformation par KermicLab. Les profils évoqués sont des personnages fictifs de recette : ni portrait d’un compte, ni photographie, ni donnée d’élève réelle.

**Tri humain** : 12 écartés, 7 retenus, 43 à revoir. Les ratés sont conservés comme témoins, mais sont exclus du recrutement de variantes A/B.

Les scènes prennent notamment appui sur la lecture en 6e A du Foyer de Parent, l’observation des phénomènes par Éloi, et le projet vétérinaire de Claire Pollenrive. Les noms ne figurent pas dans les prompts fournisseur.

## Rejouer ou préparer un A/B

1. Lire [manifest.json](manifest.json) et choisir une paire dont `pretPourPilotage` vaut `true`. Il ne s’agit pas d’un résultat utilisateur.
2. Contrôler le besoin du produit et réexaminer l’image en contexte (alt, lisibilité, exactitude). Les chiffres et mécanismes exacts utilisent un SVG déterministe.
3. Utiliser [briefs.json](briefs.json) pour rejouer la même entrée. Garder la variable testée isolée ; journaliser séparément route, prompt, version et coût.
4. Avant un test utilisateur, approuver la population et les métriques et randomiser l’ordre. Ne rien lancer depuis ce dépôt.

## Collection 01 · Vitrine Parents

Les deux WebP Gemini de la couverture et les douze fichiers P02–P07 sont archivés. Seule la couverture a une recommandation éditoriale ; les douze autres restent à trier. Le [protocole A/B et la grille de la collection](ab-vitrine-parents.md) précisent les placements, la préparation et les critères de décision. Douze originaux complémentaires P02–P07 sont archivés à part (`-r2-`), avec une [proposition de personnages](personnages-vitrine-serie-2.md) ; ils n’ouvrent aucun nouveau placement. Les douze fichiers P08–P12 et P14 complètent six emplacements. P13 et P15 complètent la série. Au total : 42 fichiers Gemini, dont 12 variantes complémentaires, pour 15 emplacements couverts sur 15. Aucun résultat de trafic ni démarrage du test.

## Visuels retenus

| Visuel | Scène fictive | Alternative / motif |
| --- | --- | --- |
| [Hero A · père en ocre](originaux/gemini-vitrine-parents-a-pere-ocre.webp) | Une collégienne lance son exposé | Couverture préférée en revue ; recadrage à vérifier. |
| [Hero B · mère en terracotta](originaux/gemini-vitrine-parents-b-mere-terracotta.webp) | Une collégienne écrit, sa mère écoute | Contrepoint plus calme ; recadrage à vérifier. |
| [bench-example-bibliotheque-9b](originaux/bibliotheque-9b.jpg) | Foyer de Parent : plaisir de lire en 6e A | Deux silhouettes visibles ; scène bien lisible, aucun texte discernable. |
| [bench-example-ombres-4b](originaux/ombres-4b.jpg) | Éloi : observer une ombre avant de mesurer | Ombre nette, attachée au poteau et orientée vers la gauche. |
| [bench-example-robinet-9b](originaux/robinet-9b.jpg) | Technologie : fonction d’usage d’un objet quotidien | Le robinet, le jet continu et l’arrosoir sont reconnaissables. |
| [bench-example-veterinaire-4b](originaux/veterinaire-4b.jpg) | Claire Pollenrive : découverte du métier de vétérinaire | Orientation : stéthoscope et carnet, scène calme et non invasive. |
| [bench-example-veterinaire-9b](originaux/veterinaire-9b.jpg) | Claire Pollenrive : découverte du métier de vétérinaire | Orientation : métier visuellement identifiable, deux adultes et poney détendu. |

## À revoir avant usage

| Fichier | Motif |
| --- | --- |
| [bench-example-eau-4b](originaux/eau-4b.jpg) | La pluie est lisible, mais le plan d’eau ressemble à un lac encaissé ; ne pas le présenter comme une vue précise de La Réunion. |
| [bench-example-eau-9b](originaux/eau-9b.jpg) | Une averse est nettement localisée ; le littoral réunionnais n’est pas identifiable. |
| [bench-example-ombres-9b](originaux/ombres-9b.jpg) | Direction correcte mais un reflet du poteau peut être confondu avec une deuxième trace ; insuffisant pour une lecture unique. |

## Écartés de la diffusion et des A/B

| Fichier | Motif |
| --- | --- |
| [bench-example-bibliotheque-4b](originaux/bibliotheque-4b.jpg) | Trois silhouettes sont visibles au lieu de deux. Le visuel ne passe pas le brief. |
| [bench-full-klein](originaux/complet-klein.jpg) | Piles bien séparées, mais quatre livres violets visibles au lieu de cinq. |
| [bench-full-schnell](originaux/complet-schnell.jpg) | Format carré et piles centrales ou latérales non conformes au décompte. |
| [bench-illustration-flux-klein-r4](originaux/initial-klein.jpg) | Les deux livres bleus sont dressés et le décompte violet n’est pas conforme. |
| [bench-illustration-flux-schnell-r4](originaux/initial-schnell.jpg) | Les couleurs, dispositions et quantités des piles se mélangent. |
| [bench-plus-klein-4b](originaux/plus-klein-4b.jpg) | La pile centrale et la quantité verte ne sont pas exactes. |
| [bench-plus-klein-9b](originaux/plus-klein-9b.jpg) | La colonne violette dépasse le nombre demandé. |
| [bench-example-quantites-4b](originaux/quantites-4b.jpg) | Les livres violets et verts ne correspondent pas aux quantités demandées. |
| [bench-example-quantites-9b](originaux/quantites-9b.jpg) | Le décompte des volumes, notamment violets, ne correspond pas à 2/5/3. |
| [bench-example-robinet-4b](originaux/robinet-4b.jpg) | Le robinet remplit un seau, pas l’arrosoir demandé. |
| [bench-ed-style-paint](originaux/style-paint.jpg) | La gouache est convaincante, mais un seau remplace l’arrosoir : témoin de style seulement. |
| [bench-ed-style-photo](originaux/style-photo.jpg) | Le style photo est net, mais le contenant est un seau et le cadrage coupe le bas : témoin de style seulement. |

## Contrôles de conservation

Les 34 SHA-256, tailles, formats et dimensions sont vérifiables avec `python3 verify.py`. Le catalogue n’inclut aucun secret ni espace de stockage privé. Les planches d’inspiration hors benchmark sont exclues de ce lot.

## Collection complémentaire · Familles

[20 nouveaux originaux Paul-Henrive et Boyer, dont des scènes d’apprentissage sur téléphone et ordinateur](familles/README.md). Inventaire indépendant de la grille A/B de la vitrine.

## Casting de démo

[Huit castings et récits, avec propositions A/B par personnage](casting/README.md). Deux foyers rapprochés de comptes de préproduction vérifiés ; les autres restent non rattachés.
