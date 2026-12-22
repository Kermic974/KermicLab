---
name: campagne-pr
description: Inventorie les pull requests ouvertes de KermicLab, les classe par dépendance, vérifie la CI sur leur dernier commit et prépare des lots prêts à fusionner, sans jamais fusionner sans le Go du propriétaire. À utiliser pour faire le point sur les PR ouvertes, préparer une campagne de fusion, débloquer une file de PR en conflit, rendre compte de l'état d'un lot, ou auditer une séparation entre dépôt public et dépôt privé.
---

# Campagne de pull requests sous garde-fou CI

## Garde-fous (non négociables)

- Aucune fusion sans validation humaine du propriétaire (AGENTS.md §1 et §9). Un Go vaut pour une PR nommée, sur son
  dernier commit ; il ne vaut plus après un nouveau push. Sans Go explicite dans la conversation, s'arrêter à
  « préparée et testée ».
- Une PR n'est prête que si tous les checks requis sont verts sur son **dernier** commit. Un check manquant, en attente,
  ignoré ou rouge veut dire « pas prête ». Un état illisible (erreur d'accès à l'API) est un blocage, jamais un vert.
- Un lint, un build ou des tests ciblés en local ne remplacent pas la CI complète : lancer `npm run ci` et lire les
  checks GitHub.
- Jamais de force-push, de réécriture d'historique sur la branche d'un autre, de commit vide ni de fermeture puis
  réouverture pour relancer la CI. Jamais de check désactivé ni de test ignoré pour obtenir du vert.
- Pas de nouvelle PR sans demande du propriétaire. Regarder d'abord les PR ouvertes des autres agents pour ne pas
  doublonner leur travail.

## 1. Inventorier et classer

- Lister toutes les PR ouvertes : `gh api "repos/Kermic974/KermicLab/pulls?state=open&per_page=100&page=1"` (paginer
  avec `page=N`). Pour chacune : auteur ou agent, branche de base, conflits, checks du dernier commit
  (`gh api repos/Kermic974/KermicLab/commits/<sha>/check-runs`), cases de la grille (`.github/pull_request_template.md`,
  vérifiée par `scripts/verifier-grille-pr.mjs`).
- Ordonner les PR empilées, base d'abord. Repérer celles qui touchent des fichiers générés (pages `page.html` du gabarit,
  hashes CSP, `index.html` de l'application du cercle, `versions/`), des workflows (`.github/workflows/`) ou des sources
  partagées (`AGENTS.md`, `package.json`, `CHANGELOG.md`, migrations D1) : prévoir leur ordre et leur régénération avant
  la séquence.
- Classer chaque PR : prête (CI verte, sans conflit, grille cochée) ; à préparer (conflit, CI rouge, régénération) ; à
  arbitrer (décision produit, suppression, changement de spécification, PR d'un autre agent hors mandat).

## 2. Préparer les lots

- Conflit : intégrer `main` dans la branche par un merge, sans rebase forcé, en conservant les deux côtés. Régénérer les
  fichiers dérivés avec leur outil officiel (`npm run build`,
  `python3 scripts/build-standalone.py --out versions/vX.Y/standalone.html`), puis relancer `npm run ci`.
- Dérive d'un fichier généré : corriger la source et régénérer. Ne jamais retoucher un fichier généré à la main.
- Quand les checks eux-mêmes sont cassés, réparer d'abord la chaîne CI, pour que les PR suivantes soient jugées sur un
  signal fiable.
- Une PR d'intégration par projet porte la décision de fusion. Les petites fonctionnalités y sont rattachées et chacune
  est validée sur ses propres preuves, pas en bloc.

## 3. Fusionner, uniquement sur Go explicite

- Une PR à la fois, dans l'ordre prévu. Après chaque fusion : revérifier checks et conflits des PR restantes (la base a
  bougé), vérifier que `main` est vert et, s'il y a déploiement, que le site montre le changement.
- Une fusion qui casse `main` arrête la séquence : proposer le revert, nommer l'étape de déblocage, son responsable et
  les PR qui en dépendent.

## 4. Auditer une séparation public / privé

- Compter et classer chaque fichier : public, privé, à arbitrer. Donner les effectifs et nommer d'abord le plus gros
  groupe à arbitrer.
- Chercher les secrets dans l'arbre **et dans tout l'historique** avant tout changement de visibilité
  (`scripts/verifier-secrets.sh`, configuration `.gitleaks.toml`). Un arbre propre ne blanchit pas l'historique, et un
  contenu déjà publié sous licence MIT reste réutilisable.
- Suivre ce que le build importe réellement avant de classer un module partagé (le catalogue privé
  `maquettes-catalogue` est récupéré par la CI dans `catalogue-prive/`).
- Ne jamais changer la visibilité d'un dépôt (AGENTS.md §9) : préparer l'ordre des étapes (arbitrage, scan de
  l'historique, extraction, build privé vert, bascule) et le soumettre au propriétaire.

## Sortie

Rapport par PR : fusionnée (commit), préparée et testée (preuves), revertée (raison) ou bloquée (prochaine étape exacte
et responsable). Liste des PR restantes et pourquoi. Synthèse déposée dans Notion si le propriétaire le demande (skill
`synchro-doc-notion`).

## Provenance

Adaptée des skills Notion « github-pr-merge-campaign » (apprise de Muse) et « Skill · Gouvernance ingénierie et CI/CD ».
Revue le 21 décembre 2026. Écart assumé avec la version Notion : Claude Code ne fusionne jamais de sa propre initiative.
