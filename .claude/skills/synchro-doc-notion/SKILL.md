---
name: synchro-doc-notion
description: Met à jour la documentation Notion de KermicLab à partir de l'état réel du dépôt (PR fusionnées, CI, chantiers, catalogue, ADR), sans créer de doublon. À utiliser pour synchroniser, reprendre ou mettre à jour la doc Notion depuis GitHub, noter une livraison dans le journal Notion, signaler un écart entre la doc et le dépôt, ou déposer une contribution de Claude au rétroplanning.
---

# Synchroniser la documentation Notion depuis le dépôt

Le dépôt fait foi pour l'état technique. Notion en est le reflet et l'espace de connaissance (contrat des rôles IA V0.9,
`docs/governance/`, §9). Cette skill relit le dépôt, compare avec Notion et met à jour les pages existantes.

## Garde-fous

- Lire avant d'écrire, faire la plus petite modification sûre, puis relire la page pour prouver que l'écriture est
  visible. Une écriture non relue n'est pas annoncée comme faite ; une écriture qui échoue est montrée telle quelle
  dans la réponse.
- Mettre à jour la page existante plutôt que d'en créer une voisine : chercher d'abord (titre, mots-clés, base).
- Ne jamais écraser un texte écrit à la main par le propriétaire : compléter à côté, ou proposer en commentaire.
- Demander avant de créer une base ou un schéma, de partager, déplacer, réorganiser, archiver ou supprimer une page, de
  planifier, ou d'écrire pour la première fois dans un espace partagé.
- Aucun secret, aucune donnée personnelle, aucun journal brut, aucun code recopié : lier le fichier, le commit ou la PR.
- Ne pas inventer un état de CI. Si GitHub est illisible, le dire et donner la marche manuelle.
- Proposé, PR ouverte, fusionné, CI verte, déployé et validé sont six états différents. Qualifier aussi la preuve :
  prouvé (observé), rapporté par un autre agent, simulé ou local, vérifié physiquement, hypothèse.
- Lire une fois par session le guide agent de l'espace Notion (page « KermicLab - agent Notion ») avant d'y écrire.

## Méthode

1. Situer la dernière synchronisation : encadré « À mettre à jour » du hub « KermicLab - Documentation » et dernière
   entrée du « Journal des mises à jour ».
2. Relire le dépôt depuis cette date :
   - `git fetch origin main` puis `git log --first-parent origin/main` ;
   - PR fusionnées : `gh api "repos/Kermic974/KermicLab/pulls?state=closed&per_page=100&page=1"` (paginer avec
     `page=N`, ne garder que celles qui ont `merged_at`) ;
   - checks du dernier commit de `main` : `gh api repos/Kermic974/KermicLab/commits/<sha>/check-runs` ;
   - `CHANGELOG.md` (section `[Non publié]`), `docs/chantiers/` (niveaux, prochaines étapes), `docs/decisions/`
     (nouveaux ADR, statuts), `docs/actions-manuelles.md`, structure du catalogue et des labos.
3. Comparer avec les pages Notion concernées (Vue d'ensemble, Roadmap, Fichiers & architecture, Référentiel &
   Catalogue, Hub Specs, ADR et recette…). Lister les écarts avant d'écrire.
4. Mettre à jour les pages, avec un lien GitHub (PR, commit SHA, fichier au commit) à côté de chaque fait.
5. Pour un lot significatif fusionné : une entrée datée dans le « Journal des mises à jour » et la date de dernière
   synchronisation du hub. Le Journal ne reçoit que des commits de `main` ; une PR ouverte ou en brouillon se déclare
   dans « Contributions à vérifier » (étape 7).
6. Écart entre la doc du dépôt et le code (par exemple un `fiche.md` en retard sur `contenu.json`) : créer ou compléter
   une fiche dans la base « Suivi des anomalies », après avoir cherché un doublon.
7. Contribution de Claude au rétroplanning : suivre la page « Contributions au rétroplanning ». Une fiche par événement
   dans « Contributions à vérifier », avec « Proposé par », la source principale et « Relecture : À vérifier ». Ce dépôt
   de proposition est la seule écriture permise à cet endroit.

## Sortie

Rapport court : pages modifiées ou créées (liens), écarts relevés mais non traités, ce qui reste à vérifier. Cette skill
n'écrit rien sur GitHub.

## Provenance

Adaptée des skills Notion « Maintain KermicLab documentation » et « Sync GitHub repo to Notion docs » (base Skills,
novembre 2026). Revue le 21 décembre 2026 : voir `.claude/skills/README.md`.
