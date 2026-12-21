---
name: ingenierie-pedagogique
description: Conçoit ou revoit une activité jouable de KermicLab (notion du gabarit, exercice, défi, jeu, labo) qui fait apprendre en manipulant et produit des preuves de progrès observables, sans note inventée ni profilage d'enfant. À utiliser pour créer ou enrichir une notion du catalogue, un exercice, un défi, un jeu ou un labo, relire la pertinence pédagogique d'une maquette, ou relier une activité aux compétences du référentiel.
---

# Ingénierie pédagogique jouable

But : apprendre en jouant et observer des progrès vérifiables, sans transformer le jeu en contrôle. Le public va de 7 à
77 ans, mineurs compris (AGENTS.md §1).

## Garde-fous

- Aucun diagnostic (médical, QI, trouble), aucun profilage, aucun classement global inventé. Ne jamais déduire une
  compétence non exercée, ni un transfert, à partir d'une seule partie.
- Aucune donnée personnelle. La progression reste dans le stockage abstrait de la page (AGENTS.md §5) sauf parcours déjà
  décidé. Aucun texte d'apprenant n'est envoyé à un modèle hors de `worker/src/llm.js` (pseudonymisation imposée).
- Ne pas inventer de faits : sources primaires pour les contenus factuels (dates, chiffres, définitions), et distinction
  entre fiction, culture et fait démontré. L'exactitude de chaque calcul est relue par un humain (`docs/gabarit.md` §3) ;
  seul un humain renseigne `relue`.
- Pas de conseil dangereux : manipulations fictives pour ce qui serait risqué en vrai.

## Cadrer

- Public et niveau (`niveaux` et `classes` de la fiche), appareil (mobile d'abord, clavier), langue ; tâche authentique
  et compétences mobilisées (`competences` de la fiche, compétences et microcompétences de `referentiel/objets/`).
- Un résultat concret que l'apprenant produit ou explique, et deux ou trois compétences observables. Une fiche métier
  (`referentiel/metiers-v0.json`) sert de source à un scénario, pas de liste à réciter.

## Concevoir

1. Une situation cohérente, réelle ou fictive : problème, lieu, ressources, contraintes, choix qui ont des conséquences.
   L'onglet « mise en situation » et les défis s'y prêtent.
2. Des actions à manipuler : mesurer, assembler, comparer, planifier, interpréter. Ressources : figures du gabarit
   (`gabarit/figures/`, `docs/gabarit.md` §4), labos qui signalent un défi réussi par
   `window.KermicLabLabo?.reussir(...)` (ADR 0052).
3. Du plus intuitif au plus formel, en niveaux dépliables (AGENTS.md §5). Tutoriel passable, niveaux de difficulté
   explicites, aides graduées : pas de réponse avant un essai, un cran d'aide de plus après chaque erreur. Retour
   immédiat, jamais de sanction opaque. Peu de texte, cibles assez grandes, et un bouton avec la touche Entrée plutôt que
   l'événement `submit`.
4. Des preuves contextualisées : réponse juste, choix, nombre d'essais, aide utilisée, réussite ultérieure sur une tâche
   comparable. Elles passent par le contrat d'événements v1 (`demarre`, `reponse`, `indice`, `termine` ; ADR 0025,
   `gabarit/jeux/evenements.js`). Suivre la même compétence sur des tâches comparables plutôt qu'une note globale.
5. Gamification existante seulement (XP, étoiles, grades, badges, révisions espacées ; `docs/gamification.md`) : pas de
   nouvelle mécanique sans ADR.

## Valider

- Jouer en débutant puis en habitué : erreur, choix erroné, abandon, reprise, réussite. Vérifier que la tâche et les
  critères correspondent à la compétence annoncée et que les preuves ne doublonnent pas.
- Distinguer la validité de l'activité, l'engagement perçu et la preuve d'apprentissage (qui demande observation ou
  étude) : une réussite ne prouve pas une causalité générale.
- `npm run build`, puis `npm run ci`. Ouvrir la page et faire tous les exercices ; recette dans un navigateur avec la
  skill `recette-navigateur`. Grille de relecture pédagogique de la PR (`.github/pull_request_template.md`).
- Version de la fiche selon AGENTS.md §6 ter : correctif → Z, ajout → Y, refonte → X.

## Sortie

Fiche compacte : compétence, mission, action, aide, preuve, limites. Un seul prototype testable si on le demande. Les
dépendances et la prochaine étape (relecture humaine, PR).

## Provenance

Adaptée de « Skill · Ingénierie pédagogique jouable » (Notion, écrite pour KermicLab Life et complétée par une revue de
Codex le 21 décembre 2026), transposée au catalogue web. Revue le 21 décembre 2026.
