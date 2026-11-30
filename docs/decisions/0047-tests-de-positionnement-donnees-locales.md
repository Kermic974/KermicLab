# ADR 0047 — Tests de positionnement et données personnelles stockées sur l'appareil

- Date : 2026-11-30 — Statut : **proposé** (à valider par le propriétaire ; conditions d'utilisation à valider
  juridiquement avant d'activer la synchronisation de ces données en production)
- Contexte : le propriétaire demande que Lia propose des tests de positionnement sur le modèle du défi express, avec une
  base de questions bien plus large, construits en étapes selon la cible choisie (métier, discipline, matière, classe,
  ou un mélange), avec si besoin un plan en plusieurs sessions ; les données personnelles restent sur l'appareil par
  défaut et ne sont synchronisées qu'après acceptation de conditions d'utilisation. Plan : chantier
  [assistant vNext](../chantiers/assistant-vnext.md) §13 ; fiche : [positionnement](../chantiers/positionnement.md).

## Décision

1. **Banque de questions** : les 2 896 exercices corrigés du catalogue (2 059 QCM, 837 à réponse numérique), indexés au
   build dans `dist/positionnement.json` (`scripts/lib/positionnement-banque.mjs`) avec matière, rang de niveau,
   classes, prérequis, disciplines et métiers du référentiel ; le contenu est lu à la demande dans
   `dist/contenus/<id>.json`. **Complément IA** pour une notion sans exercice : le moteur du défi express
   (`/api/defi`, `usage: "positionnement"`, une seule notion, QCM ou vrai-faux), quota séparé
   `POSITIONNEMENT_GENERATIONS_JOUR` (0–5, défaut 2) sur la même table `defis_llm` (ligne distincte, aucune donnée
   de plus). Une question IA est signalée « générée par l'IA, non relue » et ne suffit jamais à classer une notion
   « acquise ».
2. **Ciblage** (`web/positionnement.js`, module pur) : union des matières, disciplines, métiers (via leurs disciplines)
   et notions choisis ; les classes filtrent le résultat ou le forment seules. Depuis le chat, « Me positionner … » est
   reconnu sans modèle (`worker/src/positionnement-cible.js`) : matières, classes, disciplines, métiers et notion
   repérés par mots entiers préremplissent le configurateur ; rien du message n'est conservé.
3. **Moteur en étapes**, déterministe à identifiant de test égal : balayage (une question par notion, du niveau
   intermédiaire vers les extrémités), ciblage (prérequis sous une notion échouée, une suite au-dessus d'une notion
   réussie), consolidation (seconde question sur les notions incertaines) ; 10, 20 ou 30 questions. Correction sur
   l'appareil par les méthodes figées `catalogue-qcm` et `catalogue-number` (S7). Classement : acquis, fragile, à
   travailler ; plan de travail (à travailler puis fragiles, par niveau), lançable comme expédition de Lia.
   **Plan en plusieurs sessions** quand la cible dépasse la durée choisie : sessions par matière, 8 au plus.
4. **Données personnelles** : clé `kermiclab:positionnement` (version 1), stockée comme la progression (session par
   défaut, appareil si « Se souvenir de moi »), bornée (20 tests, 5 plans, 40 réponses par test) et minimisée : pour
   chaque réponse, la notion, la référence de l'exercice, la source et le résultat juste/faux — **jamais la saisie**.
   Incluse dans l'export en fichier et dans « Effacer mes données ».
5. **Synchronisation sur consentement** : la clé rejoint l'instantané chiffré du compte local (ADR 0024 : AES-GCM,
   pseudonyme, serveur incapable de lire) **seulement** après acceptation des conditions d'utilisation versionnées
   `cgu-donnees-v1` et choix explicite de la synchronisation (`consentement.synchro`). Retrait : la clé sort du
   prochain envoi, qui remplace la copie en ligne. Rappel « Moins de 15 ans ? Choisis avec un parent ». Aucun
   changement serveur, aucune nouvelle table.
6. **Visibilité** : carte « Mon cap » à l'accueil (test ou plan en cours, expéditions suivies, invitation à se
   positionner, défi du jour), entrée « Me positionner » dans Éducation et dans la barre d'actions de Lia, historique
   des tests dans Progression, trophée « Boussole » (premier test terminé).

## Conséquences

- Les tests fonctionnent sans IA ni compte ; l'IA n'intervient que pour les notions sans exercice, avec un quota
  propre qui n'entame pas celui du défi express.
- Les résultats d'un élève sont des données personnelles : elles restent sur l'appareil tant qu'aucun consentement
  n'est donné ; la copie synchronisée est chiffrée de bout en bout. La validation juridique des conditions
  d'utilisation (mineurs) est une action manuelle préalable à l'ouverture en production.
- Les notions sans exercice ni IA sont notées « non évaluées » et n'apparaissent pas dans la carte.
