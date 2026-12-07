# Préproduction de la livraison S7 à S10

Relevé après synchronisation avec `main` `c6e957dc`, qui introduit la [procédure de promotion existante](../chantiers/promotion-preprod-recette-production.md). La [PR unique #512](https://github.com/Kermic974/KermicLab/pull/512) utilise les environnements de cette chaîne.

## État vérifié

| Surface | Constat | Conséquence pour la recette |
| --- | --- | --- |
| [CI/CD](../../.github/workflows/ci.yml) | La CI de PR teste et conserve le build. Le job de déploiement cible `main` et reconstruit avec son propre checkout du catalogue privé, applique les migrations D1, déploie Worker et Pages, puis lance le test de fumée. | Il faut une exécution privée pour le SHA de la PR. Le SHA du catalogue privé et les empreintes des fichiers réellement servis doivent figurer dans la preuve. |
| Préproduction Dot | `kermiclab-lia-recette`, point de départ des campagnes. La référence #507 `fa738e25` était servie à 100 % au relevé du 7 décembre. | Consigner le SHA ou l'empreinte annoncés et les résultats de préproduction avant le rejeu en recette. |
| Recette Claude et mode application | `kermiclab-lia-recette-claude` avec Access. La recette de référence et le mode `worker/preprod/` partagent le Worker. | Utiliser le mode application pour le rejeu lié au SHA de #512. Identifier la version servie avant et après le test. Réserver la bascule au créneau de QA. |
| Production Pages et Worker | `main` publie `kermiclab` et `kermiclab-api`. Le retour de version laisse les migrations D1 appliquées. | Après qualification et revue, vérifier la version publiée et la restauration du palier antérieur avec les données déjà écrites. |
| Refonte profils et droits | [#507](https://github.com/Kermic974/KermicLab/pull/507) suit sa propre campagne Famille/Enseignement. | Rejouer les scénarios de droits sur le candidat commun si la refonte accompagne la livraison. |

Les liaisons D1 du Worker de production et des deux Workers de recette sont distinctes. Les réglages Cloudflare ont été lus sans lancer de recette connectée. Un environnement Wrangler dédié déclare ses propres bindings et variables. [Environnements Wrangler](https://developers.cloudflare.com/workers/wrangler/environments/)

Le build local explicite génère les sept pages pilotes du gabarit et le lab solaire sous `/recette-s7/`. Il conserve leur CSP autonome avec empreintes et autorise leur intégration dans une iframe de la même origine. Le test Fractions contrôle les dix exercices dans l'iframe à origine opaque sans requête depuis la page. Ces artefacts restent à servir derrière Access sur la cible de préproduction. [Règles d'en-têtes Pages](https://developers.cloudflare.com/pages/configuration/headers/#detach-a-header)

## Mises à niveau requises

1. Utiliser l'Access existant et l'origine du Worker Claude pour les copies S7. Vérifier l'accès autorisé et le refus hors session aux pages, ressources et API. Pour les paliers qui écrivent, qualifier les liaisons de recette existantes avec des comptes fictifs et des réponses contrôlées.
2. Associer les résultats aux artefacts servis. Consigner le SHA de l'application, celui du catalogue privé s'il participe au build, la date de référence, les dépendances épinglées, les empreintes du site et du Worker et les identifiants de déploiement. Comparer deux builds à entrées égales.
3. Qualifier la montée depuis l'état de référence et le retour arrière. Rejouer les migrations additives sur des données synthétiques au format antérieur. Vérifier l'historique, l'absence de doublons et la lecture par la version précédente. Le retour de version Cloudflare conserve les ressources liées. [Retour arrière Workers](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)
4. Préparer les activations successives. Le workflow actuel déploie site et Worker ensemble. Vérifier chaque passage S7 → S8 → S9 → S10, le refus d'un saut et la restauration du dernier palier qualifié. Conserver les preuves d'activation avec le déploiement exact.

## Recette S7 sur le Worker Claude

Le [mode application Claude](../../worker/wrangler.preprod-claude.toml) embarque dans le Worker le `dist` produit par le build. Avec l'option S7, le préparateur préserve `config.json` et fixe les routes de recette. Le routeur vérifie l'identité avec l'application Cloudflare Access existante et vérifie que la requête vise l'origine du build. [Cloudflare Access dans Workers](https://developers.cloudflare.com/workers/configuration/cloudflare-access/)

Le premier palier autorise les ressources statiques et les lectures pour la santé, le catalogue, les suggestions, le thème, le statut IA, les parcours et les maquettes. La desserte S7 transmet seulement un environnement de lecture à ces routes. Le journal reste en mémoire dans la page. Les labos importés en D1 restent hors de ce périmètre. La qualification distante doit vérifier une session autorisée et une session absente.

Le build privé inscrit les routes des sept maquettes françaises et du Système solaire dans sa configuration. Le Worker sert leurs copies S7 aux adresses d'ouverture habituelles, après validation d'Access. Elles conservent les ponts V0 utilisés par le tableau de bord. Les autres pages suivent leur desserte normale.

L'option privée `--relecture-lot-mathematiques` ajoute Équations, Périmètre et aire CM et Pourcentages et évolutions C4 à ces routes. Le [relevé du lot](../experiences/releve-unites-gabarit.md#aperçus-pour-la-relecture) détaille les 14 liaisons proposées et les six exercices à laisser sans journal S7 pendant la relecture.

Les tests locaux de `worker-preprod-claude` simulent l'identité Access et vérifient les copies, le refus, la lecture seule et la desserte classique. Le harnais autonome `worker/wrangler.recette-s7.toml` reste disponible pour les exercices techniques locaux avec jetons synthétiques. La qualification du mode retenu se fait sur le Worker Claude, sur son déploiement exact.

## Relevé local des artefacts

Utiliser deux fois les mêmes révisions propres et le même jour. Le relevé produit le SHA du checkout, celui du catalogue privé s'il est présent, les empreintes des verrous de dépendances, l'empreinte de l'arbre statique et celle du fichier Worker indiqué. Il vérifie l'origine, la date et les métadonnées des fiches de recette observées.

```sh
export KERMICLAB_BLOG_JOUR=2026-12-07
npm run build -- --recette-s7-s10="$ORIGINE_RECETTE"
node worker/preprod/preparer-site-preprod-claude.mjs "$ORIGINE_RECETTE"
npx --no-install wrangler deploy --dry-run --config worker/wrangler.preprod-claude.toml --outdir "$PWD/../worker-recette"
node scripts/relever-build-recette-s7-s10.mjs --origine="$ORIGINE_RECETTE" --jour="$KERMICLAB_BLOG_JOUR" --worker=../worker-recette/entree-preprod-claude.js
```

Le relevé décrit les octets observés et la révision du checkout local. Le champ `messageDeploiement` contient une empreinte de ce relevé. Conserver le JSON, le lot d'assets et le bundle ensemble.

## Contrôle distant du déploiement S7

Pendant le créneau de QA, relever d'abord la version active du Worker Claude. Téléverser le bundle relevé avec `wrangler versions upload <bundle> --no-bundle --config worker/wrangler.preprod-claude.toml`. Déployer l'identifiant de version obtenu à 100 % avec `wrangler versions deploy <version>@100% --message "$message" --config worker/wrangler.preprod-claude.toml`, où `message` est le `messageDeploiement` du JSON. Consigner les identifiants avant et après pour retrouver la version de référence à la fin de la campagne. [Commandes versions](https://developers.cloudflare.com/workers/wrangler/commands/workers/#versions)

Le contrôle suivant utilise un jeton API Cloudflare en lecture dans `CLOUDFLARE_API_TOKEN` et le JWT d'une session autorisée de l'application de recette dans `KERMICLAB_RECETTE_ACCESS_JWT`. Fournir ces valeurs par l'environnement du processus. Le vérificateur refait le relevé local et vérifie que le sous-domaine désigne le Worker Claude avant de lui transmettre la session. [Cookie de session Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/)

```sh
node scripts/verifier-recette-s7-distante.mjs --origine="$ORIGINE_RECETTE" \
  --jour="$KERMICLAB_BLOG_JOUR" --worker=../worker-recette/entree-preprod-claude.js \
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
