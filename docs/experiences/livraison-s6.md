# Livraison S6 — PR liées

Suivi : [#384](https://github.com/Kermic974/KermicLab/issues/384). Contrat : [S6 v1.0.0 adopté par #385](../referentiel/normes/S6-v1.0.0.md). Point de départ : [audit du réel](audit-s6.md).

Toutes les PR ciblent `main`. Chaque description contient le suivi, la dépendance précédente, le périmètre du diff, les preuves et le retour arrière. La PR 01 doit être adoptée avant l’implémentation technique ; les suivantes sont préparées après fusion de leur dépendance. Avant chaque revue : synchroniser avec `origin/main`, vérifier base et diff, puis `npm run ci`. Les fusions relèvent du propriétaire (AGENTS.md).

| PR | Dépend de | Livrable | Acceptation particulière |
| --- | --- | --- | --- |
| 01 | — | Adoption Notion/Git, ADR 0033, audit, matrice et suivi | Contrats lisibles, décisions explicites, aucune prétention d’implémentation |
| 02 | 01 | Schémas JSON Schema 2020-12 et fixtures | Contrat commun, onze types, source/composition, variantes, refus des propriétés inconnues et états S7–9 |
| 03 | 02 | `check:experiences`, historique, S5, rapports et CI | Références/cycles/versions, PASS/ERROR/WARNING, preuve de chaque règle, rapport conservé en échec |
| 04 | 03 | Cibles S4 candidates et extension fermée du périmètre | 2 473 passages en review proposés, 13 Notions des jeux, sources figées ; adoption humaine de l’ADR 0042, aucun placement inventé |
| 05 | 04 | Adaptateurs, ancres, mapping événements, manifeste, export build et pilote | Huit notions, 2048, échecs et lab ; rendu et consommateurs inchangés, build idempotent |
| 06 | 05 | Mathématiques : 111 notions restantes | Journal de lot, unités couvertes, omissions justifiées, projection et événements compatibles |
| 07 | 06 | Physique-chimie : 45 restantes | Idem, dont alternatives aux figures |
| 08 | 07 | SVT : 50 restantes | Idem |
| 09 | 08 | Histoire : 49 restantes | Idem, prérequis V0 récents examinés |
| 10 | 09 | Géographie : 40 | Idem |
| 11 | 10 | Français : 57 restantes | Idem |
| 12 | 11 | EMC : 36 | Idem |
| 13 | 12 | SES : 14 | Idem |
| 14 | 13 | Philosophie : 18 restantes | Idem |
| 15 | 14 | Sept jeux restants | Académies, tâches paramétriques, règles préparées, aucun état individuel dans S6 |
| 15a | 15 | Anglais : 14 notions | Même contrat et même journal de migration |
| 15b | 15a | Technologie : 14 notions | Idem |
| 15c | 15b | Arts plastiques : 7 notions | Idem |
| 15d | 15c | Musique : 7 notions | Idem |
| 15e | 15d | EPS : 7 notions | Idem |
| 16 | 15e | Contrôle de fermeture et qualification | Couverture 486 fiches + lab à la base actualisée, inventaire recalculé, CI Windows/Ubuntu, production, Notion et bilan |

Le pilote comprend `pythagore`, `fractions`, `trigo-cercle`, `antiquite`, `acides-et-bases`, `adn-et-division-cellulaire`, `analyse-texte`, `liberte-philosophie`, les jeux `2048`, `echecs` et le lab `systeme-solaire`. Au relevé actualisé, les lots 06–14 couvrent 420 notions, les lots 15a–15e les 49 notions des nouvelles disciplines, et le pilote les huit autres : 477 notions au total.

## Actualisation du périmètre au 24 novembre 2026

La base `7a37bb42937053581b4e038d260fbddfa48be327` contient 486 fiches (477 notions et 9 jeux), 476 contenus JSON et 8 250 objets S4. Les sources comportent 1 256 niveaux, 920 exemples et 2 896 exercices (2 059 QCM et 837 numériques). L’[inventaire initial](inventaire-s6.json) reste inchangé : il atteste ses 174 fiches à sa révision historique, sans prétendre couvrir les 312 notions arrivées depuis.

La chaîne conserve ses repères 01–16 et ajoute cinq PR complémentaires 15a–15e, soit 21 PR prévues. La PR 04 devra qualifier les nouvelles cibles S4 et préparer une extension **explicite, sourcée et soumise à adoption** du périmètre de migration. Le simple ajout au plan ou au manifeste ne donne aucune dérogation de publication aux nouvelles sources : les conditions S6.8 restent applicables, notamment l’interdiction de publier avec des cibles draft. Le manifeste et les empreintes des nouvelles sources devront être revus avant leur export. Toute arrivée ultérieure impose le même rapprochement à la clôture.

## Relevé du périmètre construit

`npm run build` produit `worker/src/generated/releve-perimetre-public.json` après l’assemblage du catalogue Worker et des pages statiques. Le relevé confronte les fiches publiques et les labos construits aux 487 entrées de l’annexe figée. Pour chaque identité `fiche` ou `lab` il garde la version, les sources et leurs empreintes SHA-256 normalisées LF, ainsi que l’empreinte de chaque page construite. Un changement de version, d’empreinte ou de liste de sources classe une entrée comme évoluée. Les identités présentes dans un seul des deux inventaires sont ajoutées ou retirées. Les fiches du dépôt privé sont hors relevé.

Le cercle autonome est une entrée `lab:cercle` à part entière dans le build actuel. Son rattachement à `fiche:trigo-cercle` conserve la trace des deux modules pédagogiques déjà attestés dans l’annexe. Son classement comme ajout concerne la nouvelle identité dans le relevé. Le lanceur `/#labs`, les modes du cercle et les anciennes routes redirigées restent associés à la navigation. Des pages HTML secondaires éventuellement présentes sous `/labs/` ou `/cercle/` sont relevées à part pour examen.

Le build du pilote synchronisé à `45574bb8` compte 486 fiches et 8 labos. Sur les entrées comparées, 366 sont inchangées, 121 ont évolué, 7 ont été ajoutées et aucune n’a été retirée. Cette mesure donne le périmètre à couvrir pour la migration et l’évaluation. La couverture des ressources par des expériences S6 et des critères S7, l’éligibilité à la dérogation historique et la vérification en production demandent leurs preuves propres. L’annexe d’origine reste la référence normative de migration.

## Vérification par livraison

Les PR techniques exécutent les tests de leurs nouveaux contrats et `npm run ci` au complet : lint, build, contrôles des pages, S4, S5, tests unitaires et Playwright 1.63.0 avec Node 22. Les preuves incluent la stabilité des identifiants après réordonnancement, le refus d’un changement source sans version, les bases périmées et conflits de variantes, les cycles et les diagnostics d’accessibilité gradués. Les rapports et la couverture sont conservés en CI. Les règles et tests évoluent ensemble, sans déclarer une règle implémentée avec une simple description.

Chaque lot compare les pages, les métadonnées V0, les événements, la recommandation et le cahier de vacances. Les modifications de sources déclenchent les règles de version existantes d’AGENTS.md §6 ter ; une modification uniquement d’ancres reste technique, mais le contrôleur de version doit pouvoir le constater explicitement. Aucun contournement global des contrôles de contenu n’est admis.

## Retour arrière et fermeture

Les lots ajoutent des définitions et références sans supprimer leurs sources. Le retour arrière consiste à revert la PR du lot, son manifeste et ses mappings dans le même changement, puis refaire build et contrôles ; si des consommateurs dépendent de ses nouvelles versions, les revert en ordre inverse ou livrer une correction cohérente. Conserver les IDs historiques et les données locales. Une régression du pilote permet de désactiver son export S6 via une PR tout en gardant les pages existantes.

La clôture exige le bilan des avertissements encore ouverts (sans promotion automatique), les exclusions relues, les familles à zéro, deux builds identiques, les tests de production des pages et de l’index S6 après déploiement, et le statut Notion lié à la révision livrée. Une PR ouverte ou fusionnée seule ne vaut pas livraison vérifiée.
