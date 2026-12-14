# KermicLab · Vitrine V0.2

Brouillon de la future vitrine. Public prioritaire : les parents. Les autres profils, offres, repères et le premier extrait du guide restent disponibles depuis la collection des landing pages. L’accueil montre le même devoir côté élève et côté parent à l’aide de deux cartes éditoriales et d’une illustration déjà versionnée. Ces cartes ne sont ni des captures ni des témoignages. Remplacer ou compléter les cartes par deux captures de démo autorisées du même devoir avant publication si cette preuve est retenue.

## Architecture et maintenance

- Cette branche est empilée sur la PR **#517**. Fusionner #517 d’abord, puis retargeter cette PR vers `main`. Les fichiers de la collection ne sont pas dupliqués ni modifiés par la vitrine. La copie de prévisualisation réutilise la liste explicite de la #517 et raccorde son logo à la vitrine.
- La vitrine est statique, sans base, authentification, envoi de formulaire, Stripe, Brevo ou analytics. « Créer mon compte » ouvre la page d’explication du parcours de la collection. Sa sortie mène à l’application; on ne crée ni compte ni commande dans la vitrine. L’extrait du guide est lisible sans formulaire; les PDF et les sources éditoriales ne sont pas exposés.
- Le Worker `kermiclab-vitrine-preprod` est indépendant de l’application et de sa recette. Ni `.com`, ni `.online`, ni les autres Workers ne sont changés par ce build. Wix peut continuer à servir la vitrine existante pendant la relecture.

## Blog (`/blog/`)

- La vitrine publie la série **Village volcanique** (5 articles, du 16 au 20 décembre 2026) sous `/blog/` : une liste, une page par article, la page des auteurs et `/blog/images/`. La liste des articles repris est `SERIE_VITRINE`, définie dans `scripts/lib/blog.mjs` et réexportée par `vitrine/blog.mjs`. La série est réservée à la vitrine : le blog de kermiclab.online l'exclut (`horsSerieVitrine`).
- Le moteur est celui du blog du dépôt (`scripts/lib/blog.mjs`), sans copie : seuls les articles `statut: validé` sont générés, chacun à sa date (heure de La Réunion), images contrôlées (texte alternatif obligatoire, fichiers locaux de `blog/images/`, 300 Ko au plus). Les pages gardent la mention « Auteur IA » et le pied du moteur ; seuls l’en-tête et les couleurs viennent de la vitrine (`vitrine/blog-vitrine.css`, ajoutée à `blog/blog.css`).
- **Accueil illustré** (`/blog/`) : bandeau de la série (photo du village), une carte par épisode (couverture, titre, date, temps de lecture, accroche, « Lire l'article »), bande « Dans le village » et encadré de fin. Textes et images du bandeau, de la bande et de l'encadré : `ACCUEIL_VITRINE` dans `vitrine/blog.mjs` ; accroche et couverture de chaque carte : champs `accroche:` et `couverture:` (nom de fichier de `blog/images/`) de l'en-tête de l'article, à défaut le chapô `resume:` et la première image. **Avant la date d'un épisode**, sa carte reste visible avec le badge « Paraît le JJ/MM », sans lien ni page ; le bouton du bandeau et les vignettes ne mènent à un épisode qu'une fois paru. Moteur : option `accueil` du gabarit (la liste de kermiclab.online est inchangée).
- Pas de script, de style en ligne ni de ressource externe : les images sont servies par la vitrine elle-même.
- Un build fait avant le 16 décembre affiche « Aucun article publié pour le moment ». Pour relire la série complète, imposer le jour de publication :

```sh
KERMICLAB_BLOG_JOUR=2026-12-20 node vitrine/build.mjs
```

## Construire et vérifier

Depuis la racine du dépôt :

```sh
node vitrine/build.mjs
node --test vitrine/test.mjs
python3 -m http.server 4173 --bind 127.0.0.1 --directory vitrine/dist
```

Ouvrir http://127.0.0.1:4173/ ; vérifier les parcours Parents, les quatre repères, Offres, « Créer mon compte » et le lien « Blog » (http://127.0.0.1:4173/blog/).

## Ouvrir la préproduction, séparément

1. Déployer l’artefact avec la version de Wrangler du dépôt : `wrangler deploy --config vitrine/wrangler.toml`. Il n’a pas d’URL publique avec cette configuration. Ne pas ajouter de domaines de production.
2. Sur ce Worker seulement, configurer Cloudflare Access pour tous les accès et pour l’audience autorisée, puis activer une adresse de revue. Reporter les réglages effectifs dans la configuration de déploiement pour qu’un prochain build ne ferme pas la route. Vérifier depuis une session sans authentification que le contenu n’est pas livré, puis que le parcours fonctionne pour un relecteur.
3. Avant mise en ligne publique : valider texte, confidentialité, droits des images et tarifs; vérifier l’inscription sur l’application livrée et ne pas activer de collecte sans un parcours approuvé. Décider ensuite où servir la vitrine et prévoir les redirections des anciennes pages.
