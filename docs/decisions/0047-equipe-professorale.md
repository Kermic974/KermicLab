# ADR 0047 — Équipe professorale : professeurs numériques de l'onglet Éducation

- Date : 2026-11-30 — Statut : **accepté par le propriétaire** (arbitrages du 2026-11-30), à confirmer à la fusion
- Spécification : [chantier « Équipe professorale »](../chantiers/equipe-professorale.md)

## Contexte

Le propriétaire veut une équipe de professeurs numériques dans l'onglet Éducation : un par classe du CP au CM2, un par matière
au collège et au lycée. La spécification proposait six points à arbitrer.

## Décision

1. **22 agents** décrits par des fiches JSON (`referentiel/equipe-professorale/`) et servis par un seul skill
   `equipe-professorale`. Le collège et le lycée ont des agents séparés. Les langues vivantes 2 et NSI sont reportées
   jusqu'à l'existence de leur référentiel.
2. **Modèle** : Claude Haiku directement (alias AI Gateway `custom/haiku`, paramètre `MODELE_EQUIPE`), sans passage par
   Workers AI. Cela déroge à la règle générale d'AGENTS.md §4 (Workers AI pour les relances pédagogiques, Haiku en repli),
   pour la qualité pédagogique d'un échange suivi avec un élève. Les appels restent dans `llm.js`, pseudonymisation comprise.
   Pas de repli vers un autre modèle : en cas d'échec, mode déterministe.
3. **Accès réservé à une souscription** : fonctionnalité `ia.equipe` incluse dans Solo, Parent et Professeur, exclue de
   Gratuit, avec la limite `equipeJour`. La route vérifie ce droit même tant que `CONTROLE_ACCES_ACTIF` vaut false. Sans
   souscription, le trombinoscope et le mode déterministe restent accessibles.
4. **CP et CE1** : choix guidés (boutons) et saisie libre courte, tous deux disponibles.
5. **Portraits photoréalistes** et trombinoscope public sur `/equipe`. Images générées de personnes qui n'existent pas, ou
   modèles sous cession de droit à l'image ; mention « Professeur numérique, image générée » sur chaque portrait.
   En attendant les photos validées, les avatars vectoriels dessinés (`web/equipe/<id>.svg`) sont affichés ; ils restent
   ensuite l'image de repli (décision du propriétaire du 2026-11-30).

## Conséquences

- AGENTS.md §4 mentionne l'exception de modèle de l'équipe professorale.
- Paramètres du registre (module `equipe`) : `EQUIPE_PROFESSORALE_ACTIVE` (false), `EQUIPE_AGENTS_ACTIFS` (pilote
  `prof-cm2`, `prof-college-maths`), `MODELE_EQUIPE` (`custom/haiku`), `MAX_TOKENS_EQUIPE`, `EQUIPE_ECHANGES_JOUR`,
  `EQUIPE_HISTORIQUE_MAX`, `EQUIPE_SAISIE_MAX_CP_CE1`, `INSTRUCTIONS_EQUIPE` (privé). Le skill `equipe-professorale` exige
  en plus son interrupteur dédié.
- Nouvelle table `equipe_llm` (migration 0011) : compteurs d'échanges par compte local et par jour, purgés après 48 heures.
- Les souscriptions déjà enregistrées dans le back-office n'incluent pas `ia.equipe` : à cocher, avec la limite
  `equipeJour`, avant l'ouverture (sinon tous les comptes reçoivent `abonnement-requis`).
- Coût par échange supérieur à Workers AI : à suivre dans l'écran Finance (ADR 0036) et à refléter dans le prix des offres.
- Le public mineur impose une transparence renforcée sur les portraits : vérification juridique avant publication.
- Phases 2 et 3 (livrées) : entrée depuis une notion, lecture vocale par le navigateur, lien profond
  `?professeur=<id>` copiable depuis l'espace Professeur (aucun accès aux conversations), jeux d'évaluation des 22
  professeurs. Chaque professeur n'est ouvert qu'après la réussite de son jeu (95 % des cas, 100 % des cas de sécurité).
