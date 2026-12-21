---
name: recette-navigateur
description: Recette de bout en bout dans un navigateur (Playwright et Chromium) d'une page, d'un jeu, d'un labo ou d'un parcours KermicLab, avec des critères qui prouvent l'état et un rapport qui sépare le joué, le simulé et le reste à vérifier. À utiliser pour jouer ou rejouer un parcours, contre-tester un correctif, vérifier une version déployée, tester l'import, l'export ou la fusion d'une progression, ou rédiger un rapport de recette.
---

# Recette navigateur et rapport de preuves

## Garde-fous

- Jamais de compte réel ni de sauvegarde personnelle. Utiliser uniquement des comptes et profils fictifs : sélecteur de
  recette, contexte de navigateur neuf, `localStorage` vide ou export de test désigné. Public mineur : aucune donnée
  personnelle, même inventée de façon réaliste.
- Vérifier la provenance de l'état de départ. Relever les marqueurs visibles (niveau, XP, étoiles, badges, trophées
  `kermiclab:trophees`…) et les comparer à l'état attendu. S'ils ne correspondent ni à cet état ni à un profil de test
  connu, ne rien jouer qui crédite et demander la marche à suivre.
- Ne jamais recharger une partie en cours pour prendre une nouvelle version sans qu'on le demande : un changement de
  version pendant la session est un constat.
- Niveaux de preuve à ne pas mélanger : préparé (protocole écrit), simulé (API simulée, par exemple
  `simulerApiKermiclab`), joué (parcours réel dans le navigateur), vérifié physiquement (appareil réel). Une hypothèse
  est signalée comme telle.
- Captures et exports de session restent hors du dépôt public, sauf demande. `npm run test:captures` écrit dans
  `captures/`, ignoré par git.

## Préparer

- Version exacte : commit (`git rev-parse HEAD`), version de la fiche (`catalogue/<id>/fiche.md`) ou du site (pied de
  page), adresse de l'environnement (local avec `npx wrangler pages dev dist`, aperçu de PR, préproduction, production).
- Parcours de référence, dans l'ordre où un nouvel utilisateur le rencontre. Liste des constats connus à revérifier,
  avec leur libellé exact.
- Des critères d'acceptation qui prouvent l'état, pas seulement l'écran : contenu de `localStorage`, export avant et
  après avec son empreinte, réponse directe du Worker, aucune erreur console ni violation CSP, aucun débordement à
  360 px. Refuser un critère à échappatoire (« réussite ou message d'erreur détaillé ») qui laisserait passer un
  blocage connu.
- Ordonner les tests pour lever d'abord le blocage qui empêche de produire les preuves.

## Jouer

- Outils : Playwright est préinstallé dans les sessions cloud (ne pas lancer `playwright install`). Réutiliser
  `tests/e2e/outils.mjs` (`servir`, `navigateur`, `ouvrir`, `capturer`, `simulerApiKermiclab`). Tester sur ordinateur
  et sur mobile (`isMobile`, `hasTouch`), et au clavier seul.
- Jouer d'abord le chemin prévu, puis explorer. Avant de conclure qu'une fonction manque, vérifier qu'on la trouve
  depuis l'interface (menus, navigation, recherche, aide) et noter le chemin qui a fonctionné.
- Confronter aides et difficulté aux règles pédagogiques : l'aide ne donne pas la réponse avant un essai et monte d'un
  cran après une erreur. Signaler le sur-guidage ou une difficulté plate avec le moment exact.
- Import et fusion de progression : partir du format réellement exporté par l'application, faire varier un seul champ
  à la fois et comparer octet par octet l'export obtenu après import. Vérifier l'union sans doublon, l'idempotence au
  rejeu, l'isolation des autres profils et le cas du bloc absent.
- Raccourcis de recette (déblocage de test) : les utiliser pour atteindre un contenu verrouillé, en disant ce qu'ils
  contournent, et tester la progression normale à part.

## Rapporter

- En-tête des conditions : environnement, navigateur, comptes fictifs désignés par leur rôle, version, nature des
  preuves. Modèle : `docs/recette/pr-507/tests-connectes-claude-2026-12-06.md`.
- Verdict par cas : Réussi, Réussi avec réserve, Partiel, Échec, Bloqué ou Non joué, avec la raison (appareil réel,
  lecteur d'écran, Edge, son…).
- Un constat non reproduit reste ouvert pour les surfaces non jouées : les lister avant toute conclusion.
- Une fonction annoncée « en cours » est classée en cours, pas en bug, avec où elle est présente et où elle manque.
- Terminer par les blocages qui gênent le plus un nouvel utilisateur, les tests de non-régression à rejouer et, pour
  une nouvelle version, deux ou trois tests ciblés sur ses changements. Proposer un test automatisé (`tests/e2e/`) pour
  chaque défaut confirmé.
- Ce qui ne s'automatise pas dans une session cloud (Edge, lecteur d'écran, appareil réel) va dans
  `docs/actions-manuelles.md`, selon AGENTS.md §8.

## Provenance

Adaptée de la skill Notion « web-game-playtest » (apprise de Muse pour les recettes de KermicLab Life), complétée par
les règles de recette de « Skill · Revue de qualité KermicLab Life » (§3) et de « Skill · Identité sauvegardes et
confidentialité ». Revue le 21 décembre 2026. Les parties propres à Life (télévision, manette, Tizen, adresse de la
bêta) ne sont pas reprises.
