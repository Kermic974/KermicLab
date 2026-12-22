---
name: idee-vers-spec
description: Transforme une idée, une discussion ou un retour du propriétaire en cadrage testable pour KermicLab (fiche de chantier, ADR, critères d'acceptation, tests, tâches) sans dénaturer l'intention. À utiliser quand une conversation, une note vocale ou un retour d'usage doit devenir une fonctionnalité, un chantier, une décision produit ou une correction cadrée avant de coder.
---

# De l'idée à la spécification testable

## Garde-fous

- Une proposition n'est pas une décision : ne rien présenter comme validé, et ne créer ni issue, ni tâche externe, ni
  PR sans mandat du propriétaire.
- Claude Code ne modifie pas silencieusement une règle fonctionnelle pour faciliter l'implémentation. Un écart
  substantiel avec la spécification remonte au propriétaire (contrat des rôles IA V0.9, `docs/governance/`, §7).
- Ne pas inventer de statut, de responsable, de métrique ni de budget.

## Méthode

1. Écouter l'intention entière. Séparer décision, exploration, correction, proposition, besoin utilisateur, idée future
   et contrainte. Garder le verbatim utile, vérifier le sens d'une correction et ne pas reprendre une interprétation
   annulée. Reformuler en résultat observable.
2. Rattacher à l'existant : chantier (`docs/chantiers/`), ADR (`docs/decisions/`), écran, notion ou jeu, profil
   concerné (élève, parent, enseignant, Lia…), paramètres du registre (`worker/src/configuration.js`), projet GitHub
   (`docs/projets.md`). Dire ce que le propriétaire veut garder et ce qu'il veut changer. Préférer une petite itération
   qui prouve quelque chose à un doublon.
3. Rédiger : objectif, non-objectifs, parcours et états, données et rôles (rien sur les mineurs qui ne soit nécessaire,
   AGENTS.md §4 et §9), interactions, exemple, cas limites et refus, critères d'acceptation et tests, visibilité et
   permissions, réglages et quotas, migration et retour arrière.
4. Un critère = action + résultat attendu + preuve. Écrire « Entrée valide la réponse, une seconde pression passe à
   l'exercice suivant et l'événement `reponse` est émis » plutôt que « améliorer la saisie ».
5. Choisir la plus petite démonstration utile : test unitaire ou de bout en bout, prototype, capture réelle, échantillon.
   Séparer conception et implémentation, recette et déploiement, et dire ce qu'un humain doit vérifier.
6. Ranger chaque élément à sa place : fiche de chantier (niveau, prochaines étapes) ; ADR court pour une décision
   structurante ou une dépendance nouvelle (AGENTS.md §4) ; action humaine dans `docs/actions-manuelles.md` ; tâches
   liées dans Notion ou GitHub seulement avec mandat.
7. À chaque nouveau retour, remplacer seulement la partie contredite et garder le reste de l'accord. Tenir un
   historique bref des décisions et un test de non-régression.

## Vérification

Éprouver la spécification sur le cas normal, l'absence de source ou de droit, la fermeture puis la reprise, et l'erreur.

## Sortie

Une fiche de décision ou d'acceptation claire et testable, quelques priorités, la prochaine action concrète et son
responsable. Pas un document par petite correction.

## Provenance

Adaptée de « Skill · Transformer une idée en spécification testable » (Notion). Revue le 21 décembre 2026.
