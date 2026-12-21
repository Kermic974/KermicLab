---
name: piloter-agent-externe
description: Prépare un brief vérifiable pour un autre agent (Gemini, Codex, Copilot, Muse, Dot, Grok…) et contre-vérifie ses livrables un par un avant de les relayer ou de les intégrer au dépôt. À utiliser pour confier une mission à un autre agent, reprendre ou relire sa branche ou sa PR, faire une contre-vérification indépendante, ou relayer l'état d'un livrable entre agents.
---

# Piloter un agent externe par livrables vérifiables

## Garde-fous

- Étiqueter chaque état par sa source : « rapporté » (dit par l'agent, non vérifié) ou « vérifié » (avec la
  vérification qui le prouve). Ne jamais présenter un travail inachevé comme terminé. Échelle commune avec le guide
  agent Notion : prouvé, rapporté, simulé ou local, vérifié physiquement, hypothèse.
- Un fichier, une archive ou un accès promis n'existe qu'une fois vérifié : présence dans le dépôt ou dans Notion, et
  empreinte (`sha256sum`) quand l'intégrité compte.
- Contre-vérification indépendante : rendre son propre verdict avant de lire celui des autres quand l'indépendance est
  demandée. Sinon, dire que les essais sont des reproductions, pas des découvertes à l'aveugle.
- Les décisions (publication, fusion, périmètre) restent au propriétaire. Un livrable entre dans le dépôt par une
  branche et `npm run ci`, jamais directement sur `main`.

## Écrire le brief

- Tout écrire dans le texte, dans le canal que l'agent lit : objectif, sources à respecter (chiffres, citations, noms,
  contraintes) recopiées, et ce qu'il ne doit ni déformer, ni inventer, ni toucher. Un agent sans accès au dépôt ne lit
  ni une pièce jointe oubliée ni un chemin de fichier.
- Découper en livrables nommés, dans l'ordre des dépendances, chacun avec des critères d'acceptation vérifiables
  (commande, résultat attendu, preuve).
- Dire le périmètre de l'agent, le responsable de l'intégration et les décisions réservées au propriétaire.
- Pour du code destiné à ce dépôt, recopier les règles d'AGENTS.md qui s'appliquent : page autonome (§5), textes dans
  `web/i18n/` (§4), aucun appel de modèle hors `worker/src/llm.js` (§9), `npm run ci` vert.

## Vérifier un livrable à la fois

- Demander le premier livrable seulement, le vérifier contre les sources et les critères, puis demander le suivant.
- Renvoyer des écarts précis (valeurs exactes, passages, fichiers et lignes), pas une demande générale de mieux faire.
  Une première version faible repart avec des exigences concrètes (source primaire datée par fait, statut par élément,
  erratum), elle n'est pas acceptée comme brouillon à polir.
- Vérifier une généralisation sur son dénominateur (part des enregistrements qui portent le champ mesuré) avant de
  l'accepter.
- Confier chaque contre-vérification à un agent dont l'environnement peut vraiment l'exécuter. Noter comme « reste à
  vérifier » ce qu'aucun ne peut prouver (appareil réel, lecteur d'écran, tactile…).
- Échec répété : vérifier d'abord que l'agent a bien reçu le brief, puis découper le livrable. Ne pas reposer la même
  demande une troisième fois.

## Intégrer dans le dépôt

- Reprendre le livrable sur une branche et tracer sa provenance : agent, source (conversation, PR), date, corrections et
  leurs auteurs, comme `experiences/lab-fournaise/PROVENANCE.md`. Puis `npm run ci`.
- Créditer l'agent qui a trouvé un vrai écart, et relancer le producteur avec les valeurs corrigées plutôt que de
  corriger en silence.

## Sortie

Pour chaque livrable : vérifié (preuve), renvoyé (écarts), bloqué (sur qui), reste à vérifier. Si l'équipe suit la
mission dans Notion, un relais court y est déposé puis relu.

## Provenance

Adaptée de la skill Notion « external-agent-piloting » (apprise de Muse). Revue le 21 décembre 2026.
