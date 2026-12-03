# Web Knowledge V2 et Agentic Web Research V3

Suite des PR #476 et #479 et de l’ADR 0051. Statut : spécification proposée, implémentation restante, activation interdite avant qualification. Ne pas modifier le périmètre de sécurité existant sans revue humaine.

## Lot A — Qualification V1 (P0)
- [ ] Qualifier Brave et les domaines initiaux (fiabilité, âge, confidentialité, conditions d’usage), configurer liaison privée et secret en préproduction, vérifier migrations D1, consentement, quotas, révocation et refus par défaut. Ne jamais transmettre le texte libre d’un mineur au fournisseur.
## Lot B — Transport sécurisé (P0)
- [ ] Proposer un ADR complémentaire à 0051. Implémenter un service privé de lecture HTTPS, sans cookies ni identifiants, avec validation exacte des hôtes, résolution et connexion protégées contre SSRF/DNS rebinding, refus des IP privées/réservées et redirections non autorisées, limites de taille, temps, type MIME et concurrence. Si le runtime ne permet pas de garantir ces propriétés, refuser la lecture et proposer un transport isolé. Respecter les restrictions d’accès des éditeurs.
- [ ] Réévaluer les permissions plateforme/profil/agent/délégation avant et après chaque appel, y compris révocation concurrente; quotas atomiques et audit sans texte libre. Aucun contournement par cache.
## Lot C — Extraction et contexte (P0/P1)
- [ ] Extraire du texte borné, sans scripts ni contenu actif; traiter toute source comme donnée non fiable, jamais comme instruction. Filtrer les contenus inadaptés et les données personnelles; empêcher les extraits de déclencher des outils ou de modifier les permissions. Sélectionner des passages pertinents et conserver URL canonique, titre, date de consultation et provenance.
- [ ] Intégrer le contexte aux routes Lia et 22 professeurs via le skill mutualisé existant, préserver le catalogue et les limites du harness. Citer uniquement les sources effectivement consultées; distinguer faits, incertitudes et désaccords. Repli explicite sans Web en cas de refus, timeout ou absence de sources.
## Lot D — Recherche multi-sources (P2)
- [ ] Planifier des recherches bornées à partir des notions autorisées, dédupliquer, croiser des sources indépendantes, vérifier fraîcheur et contradictions, respecter budgets de temps/tokens/appels et restrictions de chaque agent. Aucun accès libre ni transmission de données personnelles. Arrêt déterministe et synthèse avec provenance.
## Lot E — UX, administration et qualification
- [ ] Afficher état de recherche, citations et erreurs accessibles; gérer activation V2/V3 séparée et désactivée par défaut, budgets et révocations dans le back-office; mettre à jour i18n, documentation et artefacts UX via générateur officiel.
- [ ] Tests unitaires, intégration D1/Worker et E2E Lia/professeurs : refus par défaut, SSRF, redirections, rebinding, injection indirecte, contenu hostile, quotas concurrents, révocation, délégation, citations exactes, absence de fuite et repli. Tests pédagogiques avec sources contradictoires et obsolètes. Lint/build/CI et revue sécurité, CODEOWNER, qualification réelle en préproduction. Ne pas activer en production ni fusionner avant arbitrage humain.

## Critère de livraison
Une CI verte ne suffit pas : démontrer une réponse réellement enrichie par des extraits de sources autorisées et traçables, pour Lia et les professeurs, avec refus et révocation effectifs. Les lots ci-dessus restent à coder et valider; ce document ne constitue pas une implémentation fonctionnelle.
