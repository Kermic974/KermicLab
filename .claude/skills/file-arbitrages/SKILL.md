---
name: file-arbitrages
description: Vide un backlog de décisions avec le propriétaire comme arbitre, une décision à la fois, chacune préparée avec une recommandation motivée, une alternative nommée et des valeurs précises, puis consignée là où l'équipe la lit. À utiliser quand plusieurs décisions bloquent le travail (actions manuelles, ADR proposés, réserves de recette, demandes d'autres agents), quand le propriétaire demande ce qu'il reste à trancher, ou pour relayer une décision aux agents concernés.
---

# File d'arbitrages et relais d'équipe

## Construire la file avant de demander

- Rassembler les décisions ouvertes : `docs/actions-manuelles.md` (statut `à faire`), ADR au statut « proposé » dans
  `docs/decisions/`, fiches de décisions des chantiers (par exemple
  `docs/chantiers/decisions-mise-en-production-refonte.md`), réserves des rapports de recette, pages Notion de demandes
  en attente d'arbitrage, commentaires de PR.
- Trier par priorité : d'abord la décision qui débloque le plus de travail. Les petites actions d'administration ou
  d'API passent en fin de file, sauf demande contraire.
- Préparer chaque décision : la question, la recommandation et sa raison, **une** alternative nommée, les valeurs
  exactes de chaque option (durée, seuil, périmètre, responsable). Jamais de fourchette vague ni de valeur laissée à un
  autre agent.

## Demander une décision à la fois

- Une question par message (avec l'outil de question quand il existe) : la recommandation d'abord, l'alternative
  ensuite, puis attendre.
- Une réponse courte qui change l'unité, le sens ou le périmètre est une consigne complète : l'appliquer sans relancer
  le débat.
- Consigne ambiguë (renommage, droits, « oui » à une question composée) : expliquer ce qu'elle peut couvrir, puis
  n'agir que sur le périmètre confirmé.
- « Plus tard » est une décision : parquer le point avec sa condition ou sa date de reprise, et ne pas le reposer dans
  la même file.
- Un « oui » donné à une autre question n'approuve pas l'action en attente : reposer la question en nommant l'action.

## Consigner et relayer

- Dans le dépôt : mettre à jour `docs/actions-manuelles.md` (statut, « Comment confirmer »), le statut de l'ADR ou la
  fiche de chantier, sur une branche, avec `npm run ci`.
- Dans Notion, si l'équipe y suit la décision : noter la décision, ses valeurs exactes et ce qu'elle débloque, puis
  relire la page pour prouver que l'entrée est visible. Un appel d'écriture réussi ne prouve pas que l'équipe la voit.
- Une décision validée par le propriétaire n'est pas encore portée par l'agent responsable (registre, build,
  migration) : rapporter les deux états, et nommer l'étape de portage manquante et son responsable.
- Décisions rapportées par un autre agent : les présenter comme rapportées et les faire confirmer par le propriétaire
  avant de les consigner comme validées.

## Clore la session

Décisions prises ; décisions parquées, avec leur condition de reprise ; blocages restants et leurs responsables ; ce qui
a été relayé et relu ; ce qui attend un autre agent.

## Provenance

Adaptée de la skill Notion « decision-arbitration-relay » (apprise de Muse). Revue le 21 décembre 2026.
