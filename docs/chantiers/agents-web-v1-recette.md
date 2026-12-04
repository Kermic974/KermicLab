# Qualification Web V1 en préproduction

**État au 3 décembre 2026 :** pilote réel Brave réussi pour Lia et sa délégation Maths en préproduction. Qualification partielle, aucun accès Web activé en production. La préproduction Lia privée dispose d’une base isolée et ne dispose pas de la liaison `WEB_RESEARCH_INDEX`. Ne pas activer en production. L’index V1 renvoie des liens repérés, pas des citations de pages lues, ni des extraits exploitables par le modèle.

## Décisions avant tout essai réel

- Vérifier le contrat et le plafond du plan Brave choisi. Les documents publics ne prouvent pas que la conservation nulle est incluse dans le compte KermicLab. Vérifier le traitement des requêtes, les droits d’affichage des liens et la notice destinée aux familles. Ne pas conserver les résultats Brave ni les intégrer dans un corpus d’évaluation. Voir les [conditions de l’API](https://api-dashboard.search.brave.com/documentation/resources/terms-of-service) et sa [politique de confidentialité](https://api-dashboard.search.brave.com/app/documentation/general/privacy-policy).
- Proposer pour le pilote `www.lumni.fr` (parcours de maths collège) et `eduscol.education.fr` (ressources institutionnelles pour enseignants). Il s’agit de candidats, pas de domaines activés. Les hôtes sont exacts : `lumni.fr` n’autorise pas `www.lumni.fr`. Vérifier liens publics et pertinence par niveau sur les sujets pilotes, ainsi que l’accès depuis La Réunion. Examiner les [conditions de Lumni](https://www.lumni.fr/cgu) et le [site éduscol](https://eduscol.education.fr/). La vérification d’un lien V1 ne valide aucun droit d’extraction V2.
- Avec `safesearch=strict`, une réponse n’est pas réputée adaptée par défaut : vérifier chaque lien du corpus de recette. Une recherche de l’application peut produire jusqu’à quatre requêtes au fournisseur selon le nombre d’hôtes ; le quota de l’application compte les appels logiques, pas les requêtes fournisseur. Voir la [référence Web Search](https://api-dashboard.search.brave.com/api-reference/web/search/get).

## Recette hors ligne reproductible

Après `npm ci` et `npm run build` :

```sh
node --test tests/unit/web-research*.test.mjs tests/unit/lia-worker.test.mjs tests/unit/equipe-worker.test.mjs
```

D1 est représentée par SQLite. Lia et le professeur passent par l’adaptateur réel ; le modèle et la réponse du fournisseur sont simulés. Les tests vérifient que le fournisseur ne reçoit que la notion publique, la langue et le domaine autorisé, que le modèle ne reçoit aucun extrait Web, que les échanges et résultats ne sont pas enregistrés, et que la réponse pédagogique reste disponible si la recherche est bloquée, révoquée ou indisponible.

## Recette réelle après décision du propriétaire

1. Vérifier le commit et les migrations D1 `0014` à `0016` de la base **de recette**. Garder `WEB_RESEARCH_ACTIF` désactivé. Préparer un parent rattaché et deux comptes enfants entièrement fictifs, sans recopier de données de production.
2. Préparer un index dédié à la recette. Utiliser uniquement une clé de recette avec plafond approuvé, déposée dans les secrets Cloudflare de l’index privé sous `WEB_RESEARCH_BRAVE_TOKEN`. Ni URL publique, ni prévisualisation publique, ni secret dans le dépôt ou le chat. Vérifier la liaison `WEB_RESEARCH_INDEX` uniquement sur le Worker de recette ; ne pas activer la liaison commentée dans la configuration de production.
3. Vérifier le refus par défaut. Activer ensuite la plateforme, Lia et le professeur pilote, avec un domaine exact approuvé. Vérifier qu’aucune requête ne part sans autorisation du parent, du profil ou de l’agent. Vérifier que le blocage d’un professeur consulté bloque aussi le Web dans la réponse de Lia, sans empêcher la réponse catalogue.
4. Sur une question fictive de fractions ou de Pythagore, vérifier que les deux parcours affichent uniquement les liens approuvés, séparés des sources de la réponse. Vérifier qu’un second profil ne reçoit pas les sources personnelles du premier. Ne noter que verdicts, hôtes, compteurs et durées ; ne conserver ni échanges ni résultats fournisseur.
5. Avec un quota de recette bas, vérifier le refus de l’appel suivant, puis la révocation par le parent. Vérifier aussi le repli lorsque la liaison est indisponible. Repasser l’interrupteur à l’arrêt à la fin, confirmer le retour au catalogue et retirer la liaison ou révoquer la clé si la recette est terminée.

La CI ne constitue pas un feu vert pour l’activation. Les résultats d’un essai réel et l’accord du propriétaire sont nécessaires avant toute recette impliquant un public réel.

## Résultat du pilote Lia du 3 décembre 2026

Compte parent et profil enfant fictifs, catalogue de recette et modèle simulé. Adaptateur Brave réel, hôte exact unique `www.lumni.fr`. Les huit cas renvoyés par le Worker ont conservé la réponse pédagogique ; trois appels ont atteint l’index privé, chacun limité à une requête fournisseur.

| Cas | Appels à l’index | Liens Web renvoyés par Lia |
| --- | ---: | ---: |
| Plateforme désactivée | 0 | 0 |
| Consentement absent | 0 | 0 |
| Professeur délégué bloqué | 0 | 0 |
| Fractions | 1 | 4 |
| Pythagore | 1 | 4 |
| Quota atteint | 0 | 0 |
| Révocation pendant l’appel | 1 | 0 (quatre liens renvoyés par l’index, puis écartés) |
| Après révocation | 0 | 0 |

Les deux recherches autorisées comportaient au moins un résultat dont le chemin correspondait au sujet, sans validation du contenu ni de sa lecture depuis La Réunion. Sur les trois appels, le temps observé côté liaison d’index allait de 219 à 940 ms ; les deux parcours avec liens ont duré 5,47 à 5,86 s, modèle simulé compris. Cet échantillon ne constitue pas un objectif de performance.

Après le test, le Worker de préproduction est revenu à sa version antérieure, sans liaison Web. La base de recette a été vérifiée : aucun compte, réglage, domaine pilote, autorisation d’agent ni verrou créé par la recette ne reste. Le secret reste sur l’index privé. Aucun changement de production. Restent à qualifier : le parcours professeur direct avec fournisseur réel, l’ouverture des liens côté élève et les conditions du pilote avant un public réel.

## Recette 02 : professeur direct, qualification locale

Cette étape compare la recette 02 (liens V1 via le professeur direct) à la recette 01 (#489, rendu des compléments V2). Elle ne change ni les paramètres de production, ni les routes, ni l'interface.

```sh
npm ci
npm run build
node --test tests/unit/web-v1-professeur-recette.test.mjs
node scripts/recette-web-v1-professeur.mjs /tmp/kermiclab-recette-02.html
```

Le test et le HTML rejouent les mêmes onze cas avec `/api/equipe-professorale`, l'index V1 du dépôt, une base SQLite en mémoire et des doubles du modèle et du fournisseur. Le HTML ne s'écrit pas si une assertion échoue. Il ne contient pas de données élève, de fournisseur ni de lien externe actif.

La partie locale ne statue ni sur l'ouverture d'un lien depuis le navigateur élève ni sur la disponibilité réelle de Brave. Avant le pilote professeur direct, demander une décision distincte sur l'hôte exact et le plafond proposé de trois appels, vérifier le plan fournisseur et préparer le parcours professeur sur la préproduction privée. Aucun test réel n'est lancé par le générateur. Le HTML sépare la validation hors ligne de la décision sur ce pilote.
