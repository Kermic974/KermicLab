# Chantier : Sécurité et abus

**Niveau actuel : 0 (rate limiting simple)**

- Limitation de débit par IP en mémoire de l'isolat (`LIMITE_PAR_MINUTE`, défaut 20/min) ; l'IP n'est jamais stockée.
- Taille maximale des messages appliquée localement par harness en nombre de mots ; une borne technique de corps reste dans le transport HTTP.
- Modération des entrées et sorties (`worker/src/moderation.js`) + prompt système orienté sécurité des enfants ; refus journalisés anonymement (raison seule).
- CORS restreint aux origines autorisées ; CSP stricte sur le chat (`dist/_headers`) et les maquettes ; affichage en cadre (`frame-ancestors`) détaillé [plus bas](#affichage-en-cadre-iframe).
- Secrets uniquement dans Cloudflare et GitHub Secrets ; lint anti-secrets ; Gitleaks ; CodeQL ; revue des dépendances ; revue IA de sécurité.
- LLM : activation explicite `LLM_ACTIF=true`, cookie de session signé par `LLM_SESSION_SECRET`, expiration absolue de 24 h. Quota D1 atomique de **1 000 tokens générés** par session, tous fournisseurs et essais compris ; réservation maximale de 500 par appel et refus des appels concurrents. Pas de nouvelle tentative SDK ; usage manquant/erreur facturé prudemment à la réservation entière.
- Périmètre LLM fermé : relances pédagogiques reconnues, normalisées côté serveur, seulement sur la dernière page servie à la session. Le client ne choisit pas sa source et n'envoie plus son historique. Sources versionnées tirées de cette page, aucun lien inventé par le modèle, métadonnées modèle/harness affichées en fin de réponse.
- Les données de quota ne contiennent ni IP ni conversation. Purge quotidienne des lignes expirées ; validation juridique du cookie technique et des conditions fournisseurs requise avant activation.

Prochaines étapes :
- Abonnement obligatoire pour l'accès LLM : [backlog paiement](tva-paiement.md). L'accès gratuit actuel est provisoire. Avant authentification, supprimer le cookie ou utiliser un autre navigateur crée une autre session : ce quota n'est ni un plafond par personne ni un plafond financier global. Un identifiant anonyme seul ne prévient pas la création volontaire de sessions multiples.
- Niveau 1 : binding Cloudflare Rate Limiting (compteur global) et Turnstile en cas d'abus.
- Niveau 2 : modération par un classifieur dédié ; tests d'injection de prompt automatisés.
- Note : tant que le dépôt est privé, CodeQL tourne sans envoi à GitHub et `scripts/verifier-sarif.mjs` bloque la CI en cas d'alerte.

## Affichage en cadre (iframe)

État vérifié le 21 décembre 2026 dans le dépôt et sur les en-têtes servis par `www.kermiclab.online` et
`kermiclab-api.kermic.workers.dev`, à la demande de l'agent Life TV (R12 : ouvrir KermicLab Web sans quitter l'application TV).

| Surface | Règle servie | Source |
|---|---|---|
| KermicLab Web : chat, écrans, back-office `/admin/` | `frame-ancestors 'none'` : aucun site ni aucune application ne peut l'afficher dans un cadre | `dist/_headers`, écrit par `scripts/build.mjs` |
| Application du cercle `/cercle/` et labs autonomes `/labs/<id>/` | En-tête CSP retiré (`! Content-Security-Policy`) ; leur CSP en `<meta>` ne peut pas porter `frame-ancestors` : toute origine peut les afficher dans un cadre | `scripts/build.mjs` |
| Notions servies par le Worker (`/maquettes/:id`) | `frame-ancestors 'self'`, les origines de `ORIGINES_AUTORISEES` et, si `ORIGINES_APERCU` est réglé, les aperçus Pages | `servirPage`, `worker/src/index.js` |
| Labs servis par le Worker | `sandbox allow-scripts allow-downloads` et `frame-ancestors 'self'` plus les origines http(s) de `ORIGINES_AUTORISEES` | `cadresAutorises`, `worker/src/labos.js` |
| Vitrine | `X-Frame-Options: DENY` | `vitrine/site/_headers` |

`frame-ancestors` est contrôlé sur toute la chaîne des cadres, jusqu'au document de premier niveau : une notion affichée
par KermicLab Web, lui-même placé dans une application externe, est refusée si la notion n'autorise pas aussi cette
application. `ORIGINES_AUTORISEES` sert à la fois au CORS de l'API et à ces cadres.

Décision du propriétaire (21 décembre 2026, [actions manuelles](../actions-manuelles.md)) : KermicLab Web, back-office
`/admin/` compris, reste fermé aux cadres de l'application Life TV. `frame-ancestors 'none'`, les CSP et le CORS actuels
sont conservés, et aucune origine `file:` n'est autorisée. L'application TV passe par le jumelage par téléphone pour la
connexion Google (les pages de connexion Google refusent l'affichage en cadre) et n'affiche en cadre que ses propres
contenus locaux.

Si une intégration de KermicLab Web est souhaitée plus tard : relever sur la TV cible l'origine réelle du paquet `.wgt`
(une origine `file:` ouvrirait le cadre à tout fichier local), puis rédiger un ADR proposant une liste d'origines
d'intégration distincte de `ORIGINES_AUTORISEES` (CORS), appliquée à `/` sans `/admin/`, aux notions et aux labs du
Worker, avec des tests, et le soumettre à l'arbitrage du propriétaire.
