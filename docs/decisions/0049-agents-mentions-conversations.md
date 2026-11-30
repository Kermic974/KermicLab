# ADR 0049 — Agents, @mentions, Modérateur et conversations auditables

- Date : 2026-11-30 — Statut : **proposé** (à valider par le propriétaire ; conditions `cgu-donnees-v2` à valider
  juridiquement avant d'activer la synchronisation des conversations en production)
- Contexte : le propriétaire demande une présentation plus immersive des échanges avec les agents ; **Lia** devient
  l'interlocutrice privilégiée, avec plus d'accès aux données de KermicLab, et consulte les autres agents pour affiner
  ses réponses **sans prendre leur rôle** ; le chat permet de mentionner des agents (`@`) et des groupes (par défaut,
  tous) ; un agent **Métiers**, un agent **Conseiller d'orientation** relié aux autres, et un **Modérateur** en
  arrière-plan qui n'intervient que si nécessaire ; un onglet **Conversations** qui regroupe tous les échanges,
  conforme et auditable. Plan : sprint « Lia et l'équipe » (lots 0 à 9) ; s'appuie sur l'ADR 0046 (Lia), l'ADR 0047
  (équipe professorale) et l'ADR 0048 (données sur l'appareil).

## Décision

1. **Registre unifié des agents** (lot 1) : les fiches de Lia (orchestratrice), Métiers (« Mehdi »), Orientation
   (« Clara ») et du Modérateur sont dans `referentiel/agents/` (schéma `referentiel/agents.schema.json`, contrôlées par
   `npm run check:equipe`) ; les 22 professeurs restent dans `referentiel/equipe-professorale/`. `web/agents.js` (pur,
   partagé par le build, le site et le Worker) construit le registre publié `dist/agents.json` et
   `worker/src/generated/agents.js` (les missions restent côté serveur). Mentions courtes : `@lia`, `@metiers`,
   `@orientation`, `@cm2` (alias `@lina`), `@college-maths`… **Groupes** : `@tous` (défaut, agents consultables),
   `@primaire`, `@college`, `@lycee`, une mention par matière (`@maths`, `@svt`…), `@avenir` (Métiers + Orientation).
   Le Modérateur n'est ni mentionnable ni consultable ; Lia ne se consulte pas elle-même. Avatars dessinés dans le
   style de l'équipe (`scripts/generer-avatars-agents.mjs`).
2. **@mentions** (lot 2) : la saisie du chat et de l'accueil ouvre, à « @ », une liste accessible (combobox ARIA,
   flèches, Entrée ou Tab, Échap) ; les destinataires reconnus s'affichent au-dessus du champ. Le serveur reçoit le
   texte **sans** les mentions et `destinataires: [ids]`, validés contre le registre (`validerDestinataires` : inconnus
   ignorés, 4 au plus, `@tous` par défaut) et renvoyés pour l'affichage. Tant que la consultation n'est pas ouverte
   (lot 3), `consultes` est vide et Lia dit qu'elle répond seule.
3. **Modérateur en arrière-plan** (lot 5, `worker/src/moderateur.js`, sans modèle) : il relit chaque message avant Lia
   ou un agent, et chaque sortie d'agent. Priorité : **détresse** (ressources d'aide 3114, 119, 3018, 112 en liens
   d'appel, jamais un refus), **données personnelles** (rappel, rien n'est transmis), **détournement** (recentrage),
   **contenu inadapté** (refus et recentrage) ; en sortie, une réponse d'agent qui contient une donnée personnelle, un
   contenu inadapté ou une consigne dissimulée est retenue. Il parle dans sa propre bulle (`type: "moderation"`,
   `agent: "moderateur"`) ; seules les catégories sont journalisées (`moderateur-<code>`), les signaux de sécurité
   restent comptés par l'analyse existante. Détection de détresse complétée (« je veux mourir », « plus envie de
   vivre »…).
4. **Conversations sur l'appareil, auditables** (lot 6, `web/conversations.js`) : un journal `kermiclab:conversations`
   (v1), un fil par agent, 30 fils et 100 messages par fil au plus, 2 000 caractères par message. Chaque réponse porte
   une **trace d'audit** : agent, type, sources citées, mentions, agents consultés, intervention du Modérateur, modèle et
   harness s'il y a eu IA, remplacements de pseudonymisation, quota restant — jamais d'extrait de la question.
   L'écran « Mes conversations » (`#conversations`) liste les fils, montre chaque message avec son avatar et le détail
   « D'où vient cette réponse ? », exporte le journal en JSON, efface un fil ou tout. Le journal suit « Se souvenir de
   moi » (stockage de session sinon), le fichier de progression et « Effacer mes données ». L'historique de l'équipe
   (`kermiclab:equipe:<id>`) est repris une fois comme fil.
5. **Consentement `cgu-donnees-v2`** : il couvre les tests de positionnement et les conversations. La synchronisation
   chiffrée du journal (ADR 0024) n'a lieu qu'après acceptation explicite dans l'écran ; un consentement v1 ne vaut pas
   pour les conversations. Le serveur ne garde jamais le texte des conversations.
6. **Configuration** (module `lia`, ADR 0019) : `LIA_IA_ACTIVE` (false), `AGENTS_ACTIFS` (vide ; `metiers`,
   `orientation`), `MODELE_LIA` (`custom/haiku`), `MAX_TOKENS_LIA` (200–1 500), `MAX_CONSULTATIONS` (0–2),
   `LIA_ECHANGES_JOUR` (0–100). Lia converse via Haiku pour les souscriptions qui incluent `ia.equipe` ; sans elle, ses
   réponses sans IA restent.
7. **Suite (PR B)** : Lia orchestratrice (lot 3 : au plus 3 appels au modèle par message, avis numérotés A1, A2 cités
   et attribués), agents Métiers et Orientation (lot 4 : orientation sans décision ni pronostic, renvoi vers la famille,
   le professeur principal, le Psy-EN et le CIO ; validation préalable), campagne de charge × 50 (lot 8) et progression
   partagée en lecture et écriture confirmée (lot 9).

## Conséquences

- Plus de « Impossible de joindre le service » silencieux sur les aperçus : option `ORIGINES_APERCU` (lot 0),
  désactivée par défaut (décision du propriétaire).
- Un élève en détresse reçoit des numéros d'aide au lieu d'un refus « sujet inapproprié ».
- Le site garde plus de texte sur l'appareil (journal des conversations) : bornes strictes, effacement simple, export,
  et rien en ligne sans consentement.
- Le registre des agents devient la source unique des mentions ; un nouvel agent = une fiche, un avatar, une accroche.

## Alternatives écartées

- **Conversations conservées sur le serveur** : contraire à la minimisation (public mineur) ; le serveur ne garde que
  des compteurs.
- **Modérateur par modèle** : coût, latence et dépendance pour un filtre qui doit toujours répondre ; les règles
  déterministes suffisent et restent auditables.
- **Mention remplacée par une pastille dans le champ** : un champ éditable riche est fragile au clavier et aux lecteurs
  d'écran ; la rangée « À : » au-dessus du champ garde un `textarea` simple.
