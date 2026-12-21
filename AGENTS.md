# AGENTS.md — instructions communes à tous les agents

Ce fichier est le **cœur d'instructions unique** du projet Kermiclab (dépôt `trigoLab`).
Il s'applique à Claude Code, GitHub Copilot, Codex et tout autre agent. `CLAUDE.md` et
`.github/copilot-instructions.md` ne font que renvoyer ici.

## 1. Vision

Un agent web répond aux questions d'utilisateurs de 7 à 77 ans (« c'est quoi le sinus ? ») et
leur sert une **page HTML autonome**, identifiée et versionnée, navigable par onglets :
explication, application ludique, mise en situation.

Principes non négociables :

- **Déterminisme** : une demande couverte par le catalogue produit toujours la même page (fichier servi tel quel, zéro token).
- **Apprentissage par backlog** : une demande non couverte crée (ou commente) une issue `maquette-manquante` ; après validation humaine et ajout au catalogue, la même demande produit la page.
- **Agnostique de l'agent** : tout le pilotage est en Markdown dans ce dépôt.
- **Maintenance par IA, contrôle humain** : les agents préparent ; le propriétaire valide aux points de contrôle.
- **CI/CD obligatoire** : rien n'est fusionné sans CI verte.
- **Public mineur** : aucune donnée personnelle collectée, modération des entrées et des sorties. Seule exception : Google Analytics, chargé uniquement après accord explicite du visiteur (`web/audience.js`, ADR 0027), jamais dans les pages du catalogue.

## 2. Carte du dépôt

| Chemin | Rôle |
|---|---|
| `worker/` | Cloudflare Worker : API `/api/chat`, `/api/support`, `/api/contributions` (ADR 0023), `/api/compte-local` (compte local et synchronisation pseudonymisée, ADR 0024), `/api/famille` (Espace famille des comptes locaux, ADR 0029), `/api/professeur` (expérience Professeur : classes, liens d'invitation, suivi des élèves, ADR 0030), `/api/equipe-professorale` (conversation avec un professeur numérique, réservée à une souscription, ADR 0047), `/maquettes/:id`, routage, sources citées et cartes de repérage du chat (Lia, `guide.js`, données métiers et repères générées par `scripts/lib/guide-donnees.mjs`, énigmes et chasses aux sources `enigmes.js`, ADR 0046), modération, issues GitHub, KPI D1, stockage R2 (`env.DONNEES`) |
| `worker/src/backoffice.js`, `web/admin/` | Back-office (ADR 0026, `docs/chantiers/back-office.md`) : API `/api/admin/` protégée par la clé `BACKOFFICE_JETON` et interface `/admin/`. Rôles et stratégies (`roles.js`, préparés, non appliqués tant que `CONTROLE_ACCES_ACTIF` vaut false), rôles cumulatifs et souscription d'un compte (`attributions.js`, `souscription-compte.js`, ADR 0034), assistant IA de l'écran Utilisateurs (`assistant-utilisateurs.js`, ADR 0035), tarifs du catalogue Cloudflare (`tarifs-cloudflare.js`), réglages à chaud (`reglages.js`), analyse des requêtes (`analyse-requete.js`), comportement des profils et garde-fous (`comportement.js`), télémétrie (`telemetrie.js`), registre et contrôle de non-conservation (`donnees.js`), contenus (`contenus.js`), charte (`web/theme.js`), graphe du référentiel (`web/graphe-referentiel.js`, `graphe-vue.js`, ADR 0040) |
| `worker/migrations/` | Migrations D1 versionnées, ajout seulement, appliquées au déploiement (règles : `worker/migrations/README.md`). Les `worker/schema*.sql` restent le schéma de référence des tests |
| `worker/src/generated/` | Généré par `npm run build` (index + pages du catalogue). Ne pas modifier, non versionné |
| `web/` | Interface de chat (Cloudflare Pages). Textes uniquement dans `web/i18n/<langue>.json`. Lia, guide d'expédition du chat : expéditions suivies et trophées d'explorateur sur l'appareil (`web/lia.js`, ADR 0046). Tests de positionnement : modèle de données local et moteur en étapes (`web/positionnement.js`, banque `scripts/lib/positionnement-banque.mjs`, ADR 0048). Espace Métiers (`web/metiers.js`, données `referentiel/metiers-v0.json` au format décrit par `referentiel/metiers.schema.json`, ADR 0041, 0042 et 0045 (extraits ONISEP et France Travail dans `referentiel/sources/`), chantier `docs/chantiers/metiers.md`) ; graphe du référentiel partagé avec le back-office (`web/graphe-referentiel.js`, `web/graphe-vue.js`, ADR 0040) |
| `catalogue/` | Maquettes publiques : `trigo-cercle` (écrite à la main) et les notions pilotes du gabarit (`pythagore`, `fractions`, `proportionnalite`). Les jeux (`demineur`, `echecs`, `belote`, matière `jeux`) sont écrits à la main avec un moteur testable (ADR 0013, guide `docs/jeux.md`). Les vraies maquettes vivent dans le dépôt privé `maquettes-catalogue`, récupéré par la CI dans `catalogue-prive/` |
| `gabarit/` | Gabarit commun des notions (page, style, moteur) : une notion décrite par `contenu.json` est générée en `page.html` par `npm run build` (ADR 0011, guide `docs/gabarit.md`) |
| `gabarit/jeux/` | Modules partagés des pages (progression, Académie, pont des trophées, **contrat d'événements pédagogiques** `evenements.js`, ADR 0025) recopiés dans chaque page par `npm run build` (ADR 0015, `docs/gamification.md`) |
| `blog/` | Articles du blog `/blog` en Markdown (en-tête `titre`, `auteur`, `date`, `statut`), générés dans `dist/blog/` par `npm run build` ; seuls les articles `validé` sont publiés. Un article = une PR, fusionnée par Mickael (`blog/README.md`) |
| `scripts/` | Build, lint, contrôle de sécurité des pages, configuration GitHub |
| `tests/unit/` | Routage, modération, Worker (doubles de test pour D1, GitHub, Claude) |
| `tests/e2e/` | Playwright : contrat navigateur de toutes les pages servies (`contrat-pages.test.mjs`, catalogue public et privé), onglets, rendu mobile, chat |
| `docs/chantiers/` | Une fiche par chantier transverse (niveau de maturité, prochaines étapes) |
| `referentiel/equipe-professorale/`, `web/equipe-professorale.js` | Équipe professorale (ADR 0047, chantier `docs/chantiers/equipe-professorale.md`) : une fiche JSON par professeur numérique (schéma `referentiel/equipe-professorale.schema.json`, contrôle `npm run check:equipe`), logique partagée par le build, l'écran Éducation et la page `/equipe` ; avatars `web/equipe/*.svg` générés par `scripts/generer-avatars-equipe.mjs` |
| `referentiel/agents/`, `web/agents.js`, `web/mentions-ui.js`, `web/conversations.js`, `worker/src/moderateur.js` | Agents et conversations (ADR 0049) : fiches de Lia, Métiers, Orientation et du Modérateur (schéma `referentiel/agents.schema.json`, contrôle `npm run check:equipe`), registre unifié et groupes des @mentions (`dist/agents.json`), saisie à @mentions, journal local auditable de l'écran « Mes conversations », Modérateur déterministe en arrière-plan ; Lia orchestratrice `worker/src/lia-llm.js` (`POST /api/lia`, avis des agents cités, évaluations `referentiel/agents/evaluations/`, `scripts/evaluer-lia.mjs`) ; progression partagée et Mon suivi (`web/progression-agents.js`, `web/suivi.js`) ; campagne de charge (`web/admin/charge.js`) ; graphe typé et cartographie des 12 sphères (`referentiel/ontologie/`, `referentiel/ressources/`, `web/graphe-type.js`, `scripts/check-graphe.mjs`, ADR 0050) ; agents observés (`worker/src/agents-observes.js`) ; avatars `web/agents/*.svg` générés par `scripts/generer-avatars-agents.mjs` |
| `docs/rh/agents/` | Fiches de poste des agents Grok au service de KermicLab (index : `docs/rh/agents/README.md`) |
| `.claude/skills/` | Skills d'agent au format SKILL.md, chargées par Claude Code et lisibles par tout agent : méthodes adaptées de la base Notion Skills (synchro de la doc Notion, campagne de PR, pilotage d'agents externes, arbitrages, recette navigateur, cadrage de spécification, ingénierie pédagogique). Revue et provenance : `.claude/skills/README.md`. Elles n'accordent aucun droit nouveau |
| `docs/projets.md` | Projets GitHub de la feuille de route : épiques, sous-issues, labels `projet:*` / `horizon:*`, priorités. Source du lien : `.github/projets.json` (vérifié par `tests/unit/projets.test.mjs`) |
| `docs/decisions/` | Journal des décisions (ADR courts) |
| `docs/actions-manuelles.md` | Actions humaines requises et leur statut |

## 3. Commandes

```bash
npm ci                # dépendances
npm run lint          # syntaxe JS, JSON, parité i18n, secrets évidents
npm run build         # index du catalogue + hashes CSP des pages + site statique dist/
npm run check:pages   # contrôle de sécurité des pages HTML du catalogue
npm run check:referentiel # contrôle S4 des objets canoniques, WARNING non bloquants
npm run check:experiences # contrôle S6 des expériences, WARNING non bloquants, migration encore à livrer
npm run check:evaluations # contrôle S7 des définitions et méthodes ; aucun journal apprenant lu
npm run check:equipe  # fiches de l'équipe professorale : schéma, cohérence, textes, portraits (ADR 0047)
npm test              # tests unitaires (node:test) ; en CI (pages.yml), Playwright est installé et les tests de page (tests/dom/) sont exécutés, leur absence échoue
npm run test:e2e      # tests navigateur (Playwright + Chromium)
npm run test:captures # mêmes tests + captures d'écran des parcours clés dans captures/ (documentation ; artefact « captures » en CI)
npm run ci            # tout ce qui précède
cd worker && npx wrangler dev   # Worker en local (http://localhost:8787)
npx wrangler pages dev dist     # chat en local
```

## 4. Conventions

- Code et identifiants en **français** (le projet est francophone) ; documentation publique en anglais avec version française.
- JavaScript ES modules, sans framework ni étape de compilation. Dépendances minimales : chaque ajout doit être justifié dans un ADR.
- Aucun texte d'interface en dur : clé dans `web/i18n/fr.json` **et** dans toutes les autres langues (le lint vérifie la parité). Ajouter une langue = ajouter un fichier.
- Modèles : Workers AI `@cf/meta/llama-3.3-70b-instruct-fp8-fast` pour les relances pédagogiques ; `claude-haiku-5-5` uniquement en repli (sortie JSON structurée) ; `claude-sonnet-5-5` pour préparer des maquettes candidates. Équipe professorale : Haiku directement, alias AI Gateway `custom/haiku` (variable `MODELE_EQUIPE`), réservée à une souscription (ADR 0047). Défi express : alias AI Gateway `custom/haiku` (variable `MODELE_DEFI`), quota séparé de `DEFI_GENERATIONS_JOUR` générations par session (ADR 0018). Mes cahiers : constructeur enrichi par l'alias AI Gateway `custom/sonnet-5-5` (variable `MODELE_CAHIERS`), 100 000 tokens max par génération (`MAX_TOKENS_CAHIERS`, 1 000–128 000), `CAHIERS_GENERATIONS_JOUR` générations par session (ADR 0022). Quota de 1 000 tokens générés par session (par défaut), sources du catalogue et métadonnées en fin de réponse (ADR 0016). Abonnement au backlog ; accès gratuit provisoire.
- **Paramètres configurables** : tout paramètre réglable d'un module (alias de modèle, budget de tokens min–max, quota, skill) est déclaré dans le registre `worker/src/configuration.js` (défaut, bornes, module) et lu via `lireConfiguration(env)` ; jamais de `env.X || défaut` ni de constante en dur ailleurs. Ajouter un paramètre = une entrée du registre, une ligne `[vars]` commentée dans `worker/wrangler.toml`, `.env.example` et les libellés `configParam_<CLÉ>` dans toutes les langues (ADR 0019).
- **Réglages à chaud** (ADR 0026) : le back-office surcharge les paramètres du registre par la table `reglages`. Le Worker dérive un `env` par requête (`envAvecReglages`) : toujours lire la configuration et le catalogue à partir de l'`env` reçu par le traitement (`lireConfiguration(env)`, `catalogueDe(env)`), jamais à partir d'une valeur gardée au chargement du module. Un paramètre `prive` ne sort jamais par une route publique.
- **Signaux et télémétrie** (ADR 0026) : seules des catégories et des compteurs sont enregistrés (`signaux_securite`, `telemetrie_llm`), jamais un texte ni une IP. Toute nouvelle table doit être décrite dans le registre de `worker/src/donnees.js` (un test le vérifie) ; toute nouvelle route qui reçoit du texte doit être ajoutée au test de non-conservation de `tests/unit/backoffice.test.mjs`.
- Zéro secret dans le code : variables d'environnement, Cloudflare Secrets, GitHub Secrets ; documenter toute variable dans `.env.example`.
- **Pseudonymisation imposée vers les LLM** : tout texte d'origine utilisateur envoyé à un modèle passe par `pseudonymiser()` (`worker/src/pseudonymisation.js`), appliqué à l'intérieur de `appelerWorkersAI` et `appelerClaude` (`worker/src/llm.js`), seules fonctions autorisées à appeler un fournisseur. Ne jamais appeler un modèle autrement ; le prompt système ne contient que du texte du serveur (jamais de donnée du navigateur). Aucune table de correspondance n'est conservée.
- Ne jamais stocker d'IP ni de texte de message dans D1 ni dans R2. Seule exception : les contributions au contenu (ADR 0023), textes pédagogiques destinés à publication, sans donnée personnelle (filtrée par le Worker). Les buckets R2 restent privés (pas d'URL publique `r2.dev`) ; organisation par préfixes, voir ADR 0007.

## 5. Contrat d'une page HTML autonome

- Un seul fichier, sans dépendance externe, lisible hors ligne, pensé mobile, accessible au clavier.
- En tête : `<script type="application/json" id="kermiclab-meta">` avec `id`, `titre`, `sujet`, `version`, `date`, `langue`, `onglets`.
- CSP en `<meta>` : `default-src 'none'`, `connect-src 'none'`, `script-src` avec **hashes** (recalculés par `npm run build`, à committer).
- Onglets déclarés dans un **registre** (`enregistrerOnglet({ id, type, titre, rendu, actif })`) ; onglets de base `explication`, `application`, `mise-en-situation` ; `self-test` prévu (inactif). Ajouter un onglet ne modifie pas le socle.
- Stockage abstrait : `local` (localStorage, actif) et `distant` (stub, phase 4).
- Bouton « Se connecter » présent mais masqué (`CONFIG.connexionActive = false`).
- Une notion = une page couvrant collège → lycée, en niveaux dépliables, du plus intuitif au plus formel. Approche par le jeu dans chaque onglet. Contenus adaptés à tous les âges.

## 6. Ajouter une maquette (processus)

1. Partir d'une issue `maquette-manquante`.
2. Créer une branche `maquette/<id>`.
3. Dans le dépôt privé `maquettes-catalogue` (ou `catalogue/` pour un exemple public) : dossier `<id>/` avec `fiche.md` (front matter : `id`, `titre`, `sujet`, `version`, `date`, `langues`, `onglets`, `mots-cles`, `questions` ; jeux : `categorie` (`calcul`, `strategie`, `mots`, ADR 0039) ; référentiel facultatif : `niveaux`, `classes` (6e à 3e, collège), `prerequis`, `competences`, `duree`, voir `docs/gabarit.md` ; relecture humaine : `relue`, `relue-version`, `relue-grille`, que seul un humain renseigne) et soit **`contenu.json`** (gabarit commun, recommandé : `page.html` est généré par `npm run build`, voir `docs/gabarit.md`), soit `page.html` écrit à la main (+ `page.<langue>.html` pour les traductions).
4. `npm run ci` : les questions d'exemple doivent être routées vers l'ID (non-régression), la page doit passer `check:pages`.
5. Pull request → revue IA de sécurité → **validation humaine du CODEOWNER** → fusion → déploiement automatique.

Une traduction manquante crée une issue `traduction-manquante` ; la version française est servie en attendant.

## 6 bis. Publier une version

1. Dans la PR : passer `version` de `package.json` à la nouvelle valeur (SemVer) et renommer la section
   `## [Non publié]` de `CHANGELOG.md` en `## [X.Y.Z] — AAAA-MM-JJ`.
2. Après la fusion sur `main`, le workflow `Publication` crée automatiquement le tag `vX.Y.Z` (sur le premier
   commit de `main` portant cette version) et la release GitHub, avec les notes du changelog. Les versions `0.x`
   sont publiées en pré-version. Aucun tag n'est créé à la main.

## 6 ter. Trois versions, trois règles

Trois numéros SemVer coexistent ; ils ne se confondent pas (issue #177). `npm run lint` vérifie ce qui peut l'être
(`scripts/verifier-versions.mjs`), en comparant la branche à `origin/main` (ou `VERSIONS_BASE`).

| Version | Où | Quand elle change | Vérifié par le lint |
|---|---|---|---|
| Plateforme | `version` de `package.json`, section du `CHANGELOG.md`, tag `vX.Y.Z` | à une publication (§6 bis), décidée par le propriétaire ; pas à chaque PR | SemVer ; section `## [X.Y.Z] — AAAA-MM-JJ` présente ; `## [Non publié]` présente |
| Notion ou jeu | `version` de `catalogue/<id>/fiche.md`, reprise dans les métadonnées de la page | à chaque changement de contenu vu par l'élève : correctif (texte, erreur) → Z ; ajout (exercice, niveau, onglet) → Y ; refonte → X. Pas pour les seules métadonnées (référentiel, relecture, mots-clés) ni pour une page régénérée par le build | ne recule jamais ; `contenu.json` modifié → version supérieure ; page et métadonnées identiques (build) |
| Application du cercle | `VERSION` de `src/ui/main.js`, archive `versions/vX.Y/standalone.html` | à chaque modification de `src/` ; archive régénérée par `python3 scripts/build-standalone.py --out versions/vX.Y/standalone.html` | `src/` modifié → VERSION supérieure ; archive de la version courante présente et à jour |

Une notion dont la version change compte « à revoir » jusqu'à sa nouvelle relecture (`relue-version`). Les sections
`[1.3.0]` et `[1.4.0]` du `CHANGELOG.md` sont historiques : elles décrivent l'application du cercle, pas la plateforme.
Les pages écrites à la main (`page.html`) ne sont pas contrôlées automatiquement, car le build les régénère : leur
auteur augmente lui-même la version de la fiche quand il change leur contenu.

## 6 quater. Environnement Cursor

`.cursor/environment.json` reproduit la CI pour les agents Cursor : image Node 22 (`.cursor/Dockerfile`), `npm ci`,
`npm ci --prefix worker`, Playwright 1.63.0 avec Chromium. Avant toute PR, lancer `npm run ci` (même contrôle que le
job « Lint, build, tests ») ; ne pas réinstaller une autre version de Playwright. Si la version de Node ou de
Playwright change dans `.github/workflows/ci.yml`, la reporter dans `.cursor/` (un test le vérifie).

## 7. Définition du « terminé »

Une tâche est terminée quand : `npm run ci` passe, la documentation concernée (chantier, ADR, README) est à jour,
`docs/actions-manuelles.md` liste toute action humaine restante, et la PR est prête pour la revue du CODEOWNER.

## 8. Protocole des actions manuelles

Quand une étape nécessite une action humaine (compte, credentials, paiement, validation légale) :

1. S'arrêter sur cette étape **sans bloquer** le reste du travail possible.
2. Afficher dans le chat un bloc :
   ```
   ACTION MANUELLE REQUISE
   Quoi : …
   Où : <lien>
   Pourquoi : …
   Comment confirmer : …
   ```
3. Consigner l'action dans `docs/actions-manuelles.md` (statut `à faire` / `fait`).
4. Reprendre automatiquement après confirmation du propriétaire.

## 9. Sécurité (à vérifier sur chaque contribution)

- Aucun secret, aucune donnée personnelle, aucun journal contenant un message utilisateur.
- Appels LLM : uniquement via `llm.js` (pseudonymisation imposée), message utilisateur hors du prompt système.
- Pages HTML : pas de script externe, pas de ressource externe, pas d'appel réseau, pas d'`eval`.
- Entrées utilisateur : taille bornée, modération, limitation de débit.
- Dépendances : pas de vulnérabilité élevée ou critique.
- Workflows : `pull_request` uniquement (jamais `pull_request_target` avec du code de fork).
- Ne jamais modifier la visibilité du dépôt ; ne jamais fusionner sans validation humaine.
