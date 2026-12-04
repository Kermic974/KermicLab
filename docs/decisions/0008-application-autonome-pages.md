# ADR 0008 — Application autonome et chat publiés sur Cloudflare Pages

- Date : 2026-10-31 — Statut : accepté (révisé le 2026-10-31 : Cloudflare Pages au lieu de GitHub Pages).
- Contexte : offrir un outil pédagogique accessible même sans l'API conversationnelle, à côté du chat, sur `www.kermiclab.online`.
- Décision :
  - `index.html` (généré depuis `src/`) est une application autonome du cercle trigonométrique : un seul fichier, utilisable hors ligne, sans ressource externe ni appel réseau. Elle garde sa propre CSP en `<meta>` (hashes des scripts et styles en ligne).
  - `npm run build` produit `dist/` : le chat à la racine (`/`) et l'application sous `/cercle/`. Le `_headers` retire la CSP du chat sur `/cercle/*`, qui la bloquerait.
  - Le chat appelle l'API du Worker `kermiclab-api` (`https://kermiclab-api.kermic.workers.dev` par défaut, surchargeable par `KERMICLAB_API_URL`) ; le Worker autorise les origines `www.kermiclab.online`, `kermiclab.online` et `kermiclab.pages.dev`.
  - Un seul chemin de publication : le job « Déploiement Cloudflare » de `ci.yml` (`wrangler pages deploy dist`), après la réussite du job `verifier`, uniquement depuis `main`. Les déploiements de production automatiques de l'intégration Git Cloudflare Pages sont désactivés (ils publiaient le dépôt entier, sans build).
  - Plus de publication sur GitHub Pages ; `pages.yml` ne garde que la validation de l'application autonome.
- Conséquences : le domaine `kermiclab.online` (et `www`) sert le projet Pages `kermiclab` ; les prévisualisations de PR restent fournies par l'intégration Git Cloudflare.

## Addendum proposé (2026-12-04) : version cohérente au chargement du site

Une page HTML fraîche peut être chargée avec des modules JavaScript anciens, encore présents
dans le cache du navigateur. Versionner une liste manuelle d'imports directs a laissé
`continuite-lia.js` sans empreinte ; une ancienne version sans l'export attendu bloque
l'évaluation du module d'accueil, avant même l'affichage des libellés.

Le build parcourt les dépendances JavaScript locales d'`app.js` et d'`audience.js`.
Il place une empreinte commune dans les URL des fichiers d'entrée et des imports locaux,
y compris les réexports et les imports dynamiques littéraux. Cette empreinte change si
un seul fichier du graphe change. Les imports partagés gardent une seule identité, même
en cas de cycle. Les sources du Worker et le contrat réseau ne sont pas modifiés.

La dépendance de développement `es-module-lexer` est limitée au build. Un analyseur de
modules est préférable à une expression régulière : il différencie les imports des commentaires
et des chaînes, et fournit les positions exactes pour réécrire les spécifiants sans traduire
ni regrouper les modules. Le CSS conserve sa propre empreinte.

Validation : un test navigateur rejoue le chargement avec une ancienne version du module
disponible sous son URL non versionnée. Il échoue avant le correctif et exige ensuite
un accueil traduit et un chat accessible. Une vérification manuelle après publication doit
confirmer le démarrage dans un onglet Edge ayant déjà visité la version précédente,
sans vider le stockage ni forcer le rechargement.
