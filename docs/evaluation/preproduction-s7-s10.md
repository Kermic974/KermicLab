# Préproduction de la livraison S7 à S10

Évaluation du 5 décembre 2026 pour la [PR unique suivie dans #427](https://github.com/Kermic974/KermicLab/issues/427). Relevé du dépôt à `main` `fe32052b` et lecture des réglages Cloudflare.

## État vérifié

| Surface | Constat | Conséquence pour la recette |
| --- | --- | --- |
| [CI/CD](../../.github/workflows/ci.yml) | La CI de PR teste et conserve le build. Le job de déploiement cible `main` et reconstruit avec son propre checkout du catalogue privé, applique les migrations D1, déploie Worker et Pages, puis lance le test de fumée. | Il faut une exécution privée pour le SHA de la PR. Le SHA du catalogue privé et les empreintes des fichiers réellement servis doivent figurer dans la preuve. |
| Pages `kermiclab` | Branche `main` et déploiement de production identifié à `fe32052b` au relevé. Contexte `preview` sans D1 ni R2. Le build cible l'API principale par défaut. | L'aperçu couvre le rendu. La recette connectée exige une cible API de recette et des liaisons dédiées. |
| Worker Lia de recette | Application Access privée et D1 séparé. La configuration distante expose actuellement `WEB_RESEARCH_INDEX`, malgré le relevé antérieur qui décrivait son retrait. | Écarter cette configuration comme base de qualification. Les premiers scénarios S7 à S10 utilisent des données fictives et des réponses contrôlées. |
| Worker Agents de recette 03 | Application Access privée, D1 séparé et KV `ACTIFS`. Le [paquet de recette](../chantiers/agents-web-v2-recette-03.md) couvre Lia et Professeur sur Fractions et Pythagore. | Reprendre le principe de recette protégée et de compte fictif. Préparer une cible au périmètre du corpus complet. |
| Retour arrière actuel | L'instantané Worker/Pages est facultatif. Le retour de version laisse les migrations D1 appliquées. Le test de fumée actuel vérifie surtout la disponibilité du site et de l'API. | Prouver la restauration du palier antérieur avec les données déjà écrites et les clients chargés. Préparer un instantané exploitable avant les activations. |
| Refonte profils et droits | [#507](https://github.com/Kermic974/KermicLab/pull/507) est ouverte. Elle indique 63 tests locaux réussis pour sa référence et une recette connectée en attente. | Qualifier les droits de `main`. Rejouer les scénarios d'accès si la refonte est intégrée avant la qualification finale. |

Les liaisons D1 du Worker de production et des deux Workers de recette sont distinctes. Les réglages Cloudflare ont été lus sans lancer de recette connectée. Un environnement Wrangler dédié déclare ses propres bindings et variables. [Environnements Wrangler](https://developers.cloudflare.com/workers/wrangler/environments/)

Le build local explicite génère les sept pages pilotes du gabarit et le lab solaire sous `/recette-s7/`. Il conserve leur CSP autonome avec empreintes et autorise leur intégration dans une iframe de la même origine. Le test Fractions contrôle les dix exercices dans l'iframe à origine opaque sans requête depuis la page. Ces artefacts restent à servir derrière Access sur la cible de préproduction. [Règles d'en-têtes Pages](https://developers.cloudflare.com/pages/configuration/headers/#detach-a-header)

## Mises à niveau requises

1. Préparer une cible privée avec Cloudflare Access et une origine unique pour le site et l'API. Servir le catalogue construit et les ressources associées. Partir d'un D1 dédié et de comptes fictifs. Lier un R2 de recette uniquement si les parcours retenus l'exigent. Vérifier l'accès autorisé et le refus hors session aux pages, ressources et API. Un aperçu Pages ne suffit pas à qualifier les écritures. [Aperçus Pages](https://developers.cloudflare.com/pages/configuration/preview-deployments/)
2. Associer les résultats aux artefacts servis. Consigner le SHA de l'application, celui du catalogue privé s'il participe au build, la date de référence, les dépendances épinglées, les empreintes du site et du Worker et les identifiants de déploiement. Comparer deux builds à entrées égales.
3. Qualifier la montée depuis l'état de référence et le retour arrière. Rejouer les migrations additives sur des données synthétiques au format antérieur. Vérifier l'historique, l'absence de doublons et la lecture par la version précédente. Le retour de version Cloudflare conserve les ressources liées. [Retour arrière Workers](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)
4. Préparer les activations successives. Le workflow actuel déploie site et Worker ensemble. Vérifier chaque passage S7 → S8 → S9 → S10, le refus d'un saut et la restauration du dernier palier qualifié. Conserver les preuves d'activation avec le déploiement exact.

## Worker de recette S7

La configuration `worker/wrangler.recette-s7.toml` sert le site et le catalogue sur une origine dédiée. Chaque requête passe d'abord dans le Worker. Il vérifie que l'origine de la requête, la variable `RECETTE_ORIGINE` et l'origine inscrite par le build privé concordent. Les URL `workers.dev` et les URL de version sont désactivées. [Routage des assets](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/) · [URL de version](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/)

Configurer une application Access auto-hébergée pour l'hôte de recette. Renseigner `RECETTE_ACCESS_ISSUER` avec l'origine exacte de l'équipe `https://<equipe>.cloudflareaccess.com` et `RECETTE_ACCESS_AUD` avec le tag de cette application. Le Worker valide le jeton signé de l'en-tête `Cf-Access-Jwt-Assertion`, son audience, son émetteur et sa période de validité avant d'accéder aux assets ou à l'application. Les erreurs de configuration, de signature ou de récupération des clés entraînent un refus d'accès. [Validation des JWT Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/)

Le premier palier autorise les ressources statiques et les lectures du Worker existant pour la santé, le catalogue, les suggestions, le thème, le statut IA, les parcours et les maquettes. Le journal S7 reste en mémoire dans la page. La recette de ce palier se fait sans comptes applicatifs et sans liaisons D1, R2 ou IA. Les labos importés en D1 restent hors de ce périmètre. La configuration de l'application Access, le domaine dédié et la vérification avec une session autorisée et une session absente restent des étapes de qualification distante.

Le build privé inscrit les routes des sept maquettes françaises et du Système solaire dans sa configuration. Le Worker sert leurs copies S7 aux adresses d'ouverture habituelles, après validation d'Access. Elles conservent les ponts V0 utilisés par le tableau de bord. Les autres pages suivent leur desserte normale.

L'option privée `--relecture-lot-mathematiques` ajoute Équations, Périmètre et aire CM et Pourcentages et évolutions C4 à ces routes. Le [relevé du lot](../experiences/releve-unites-gabarit.md#aperçus-pour-la-relecture) détaille les 14 liaisons proposées et les six exercices à laisser sans journal S7 pendant la relecture.

Le contrôle local utilise `node --test tests/unit/worker-recette-s7.test.mjs` après le build. Les tests emploient des jetons et clés synthétiques. Le bundle et les assets ont aussi été chargés dans `workerd` avec un serveur de clés simulé. L'accueil, la CSS, le lab solaire et l'API de santé refusent l'accès sans jeton. Avec un jeton valide, le lab, la CSS et l'API de santé répondent et la route d'écriture du chat reste fermée.

## Relevé local des artefacts

Utiliser deux fois les mêmes révisions propres et le même jour. Le relevé produit le SHA du checkout, celui du catalogue privé s'il est présent, les empreintes des verrous de dépendances, l'empreinte de l'arbre statique et celle du fichier Worker indiqué. Il vérifie l'origine, la date et les métadonnées des fiches de recette observées.

```sh
export KERMICLAB_BLOG_JOUR=2026-12-06
npm run build -- --recette-s7-s10=https://recette.example.invalid
npx wrangler deploy --dry-run --config worker/wrangler.recette-s7.toml --outdir "$PWD/../worker-recette"
node scripts/relever-build-recette-s7-s10.mjs --origine=https://recette.example.invalid --jour=2026-12-06 --worker=../worker-recette/recette-s7.js
```

Le relevé décrit les octets observés et la révision du checkout local. Le champ `messageDeploiement` contient une empreinte de ce relevé. Conserver le JSON, le lot d'assets et le bundle ensemble.

## Contrôle distant du déploiement S7

Sur la cible privée dédiée, téléverser le bundle relevé avec `wrangler versions upload <bundle> --no-bundle --config worker/wrangler.recette-s7.toml` depuis le checkout contenant le `dist` relevé. Déployer l'identifiant de version obtenu à 100 % avec `wrangler versions deploy <version>@100% --message "$message" --config worker/wrangler.recette-s7.toml`, où `message` est le `messageDeploiement` du JSON. Consigner la sortie Wrangler avec le relevé pour tracer le bundle téléversé. [Commandes versions](https://developers.cloudflare.com/workers/wrangler/commands/workers/#versions)

Le contrôle suivant utilise un jeton API Cloudflare en lecture dans `CLOUDFLARE_API_TOKEN` et le JWT d'une session autorisée de l'application de recette dans `KERMICLAB_RECETTE_ACCESS_JWT`. Fournir ces valeurs par l'environnement du processus. Le vérificateur refait le relevé local et ne transmet la session qu'au domaine dédié. [Cookie de session Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/)

```sh
node scripts/verifier-recette-s7-distante.mjs --origine=https://recette.example.invalid \
  --jour=2026-12-06 --worker=../worker-recette/recette-s7.js \
  --issuer=https://equipe-exemple.cloudflareaccess.com --compte="$CLOUDFLARE_ACCOUNT_ID"
```

Le résultat associe les refus hors session et les réponses autorisées au domaine, au déploiement actif, à sa version et au relevé. Il compare l'accueil, les ressources principales et les copies S7 aux octets locaux. L'annotation Cloudflare atteste l'association déclarée au téléversement. Les scénarios pédagogiques et la relecture restent à vérifier sur la même version.

## Contrôle local de l'ordre des mises en service

Le [contrôle d'enchaînement](../../scripts/lib/paliers-livraison.mjs) compare l'état observé et la demande à partir du SHA Git complet, de la référence du déploiement effectif et du palier. Le premier passage ouvre S7. Une montée suivante exige une preuve référencée avec verdict `PASS` en production pour le palier précédent sur ce même déploiement et ce même SHA. Une demande qui répète le palier actif avec les mêmes références est sans effet. Un saut, une demande antérieure ou des références divergentes sont refusés.

L'appelant doit lire l'état et la preuve depuis les sources de confiance propres à la livraison. Le test de fumée actuel vérifie la disponibilité et ne constitue pas cette preuve de qualification. Le contrôle local ne contacte aucun service et ne change aucun état. L'adoption des décisions, la revue applicable, l'authentification des preuves et des opérateurs, l'écriture conditionnelle si l'état observé est toujours courant et la qualification de la restauration restent à raccorder et à vérifier. Les tests utilisent uniquement des références fictives.

## Scénarios de recette

Le build local `npm run build -- --recette-s7-s10=https://recette.example.invalid` prépare le site pour appeler son API à la même origine. Fournir l'origine HTTPS exacte de recette pour les liens absolus des maquettes. Le build retire le script de mesure Cloudflare du HTML construit, désactive Google Analytics et masque le sélecteur temporaire de rôles. Utiliser un checkout dédié pour séparer son `dist/` de celui du déploiement ordinaire. Le Worker, les bindings et la protection Access font partie de la qualification distante.

| Palier | Cas minimaux sur la cible privée | Preuve attendue avant le palier suivant |
| --- | --- | --- |
| S7 | Réponses correctes, erronées, absentes et indéterminées, feedback issu de la source, aide, tâche paramétrique, revue humaine, identités V0, clavier et mobile. | Couverture du corpus public, références et versions exactes, parité avec les pages, journal sans réponse brute. |
| S8 | Données V0 et journal S7 synthétique, maîtrise microcompétence et compétence, contradictions, répétition, recommandation, import/export/effacement et accès selon le rôle adopté. | Recalcul reproductible, migration vérifiée, historique, rétention et règles d'accès conformes aux décisions adoptées. |
| S9 | Client de la version précédente, résolution et rendu, doublons, réponse retardée, panne, reprise, cache vidé, refus d'accès et rétablissement du palier S8. | Contrats éprouvés entre navigateur, Worker et stockage, trace des versions et du retour arrière. |
| S10 | Publication admise et refusée, revue au SHA, historique de version, promotion et retrait, contrôle des droits et vérification distribuée. | Matrice S1 à S10 avec preuves au SHA final, décision humaine, résultat des mises en service et vérification après déploiement. |

La [chaîne de livraison](livraison-s7-s10.md) rattache les décisions humaines, tests locaux, recettes distantes et vérifications en production aux lots de la PR unique.
