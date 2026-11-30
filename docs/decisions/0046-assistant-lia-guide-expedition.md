# ADR 0046 — Assistant du chat : Lia, guide d'expédition (tranche V1, sources partout)

- Date : 2026-11-30 — Statut : **accepté** (propositions validées par le propriétaire le 2026-11-30)
- Contexte : l'assistant du chat ouvre la bonne page puis s'efface ; seules les réponses du tuteur IA citent une source,
  et le graphe des prérequis comme les liens jeux ↔ notions restent invisibles dans le dialogue. Le propriétaire demande
  un agent plus immersif et plus ludique, dont **les sources sont toujours citées**. Analyse et feuille de route :
  [chantier assistant vNext](../chantiers/assistant-vnext.md). Le nom de la compagne est **Lia**.

## Décision

1. **Contrat de citation** : toute réponse de `/api/chat` porte `sources` non vide, sauf les erreurs techniques
   (type `erreur` ou statut 5xx). Deux types, toujours construits par le serveur (`worker/src/guide.js`) :
   - `maquette` : page du catalogue visible (titre, version, langue, adresse `/maquettes/<id>` de l'API) ;
   - `kermiclab` : page du site d'une liste fermée (`confidentialite.html`), citée par les refus et la progression.
   Les réponses sans modèle citent les pages qu'elles nomment ou proposent (questions d'exemple routées par
   `routerLocal`) ; le navigateur revérifie chaque source (origine de l'API ou liste fermée) avant d'afficher un lien.
2. **Cartes de repérage**, sans modèle, ajoutées aux réponses `maquette` (`cartes`) : `lieu` (durée, onglets,
   classes), `tu-es-ici` (3 prérequis au plus, 3 notions qui demandent celle-ci), `entrainement` (jeux dont
   `notionsLiees` contient la notion, ou notions travaillées par un jeu). Calculées sur l'index visible : une fiche
   masquée dans le back-office n'apparaît ni dans les cartes ni dans les sources. Un clic ouvre la notion dans la bulle
   (`ouvrirNotion`), sans appel au chat (zéro token).
3. **Aucune nouvelle donnée** : pas de table, pas de texte journalisé, pas de dépendance, pas de paramètre de
   configuration (fonctions pures et déterministes ; la progression reste sur l'appareil).

## Conséquences

- Les réponses du chat sont un peu plus longues ; au-delà de deux sources, la liste est repliée sous « Sources citées
  (n) » pour garder le fil lisible sur mobile.
- Un test d'invariant (`tests/unit/worker.test.mjs`) parcourt tous les chemins de `traiterChat` (page, formules, jeux,
  labs, progression, hors catalogue, relance sans IA, refus, réponse IA, limite de débit) et exige une source valide.
- Tranches suivantes (chantier) : expéditions et compagnon visuel (V2), métiers et données ouvertes (V3), tuteur IA à
  citations par passage (V4), énigmes et chasse aux sources (V5). Chacune fera l'objet d'une PR distincte.
