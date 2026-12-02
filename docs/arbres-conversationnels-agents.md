# Arbres conversationnels des agents

État de référence : 2026-12-02.

Ce document décrit le comportement réellement routé par le navigateur et le Worker. Il distingue :

- la voie **sans IA** : déterministe, sans token ni modèle ;
- la voie **avec IA** : gated par l'opt-in, les interrupteurs du Harness, la présence d'un compte quand elle est requise, l'offre, le quota, la modération et les sources.

Les arbres décrivent le produit public. L'assistant administrateur, le cadrage d'idées et les générateurs de cahiers/défis sont notés séparément à la fin.

## Légende

```mermaid
flowchart LR
  U[Entrée utilisateur] --> D{Décision déterministe}
  D -->|sans modèle| S[Réponse locale / page / règles]
  D -->|avec modèle| M[Modérateur] --> V{Contexte, accès, quota}
  V -->|valide| L[Appel du modèle] --> O{Sortie validée ?}
  O -->|oui| R[Réponse citée]
  O -->|non| F[Repli déterministe]
```

## 1. Point d'entrée commun

```mermaid
flowchart TD
  A[Message dans Discussions / Chat] --> B{Message vide, trop long ou modération ?}
  B -->|vide| B1[Refus : message requis]
  B -->|trop long| B2[Refus 413 : raccourcir]
  B -->|données personnelles| B3[Modérateur : rappel de confidentialité]
  B -->|détresse| B4[Modérateur : ressources d'aide]
  B -->|injection / contenu inadapté| B5[Modérateur : recentrage]

  B -->|acceptable| C{Demande de présentation d'un agent ?}
  C -->|oui : @agent + qui es-tu / présente-toi| C1[Réponse locale depuis la fiche de l'agent]
  C -->|non| D{Mention ou groupe explicite ?}

  D -->|oui + IA de Lia disponible| E[/POST api/lia]
  D -->|oui + IA indisponible| F[/POST api/chat]
  D -->|non| F

  F --> G{Intention reconnue ?}
  G -->|oui| H[Arbre déterministe]
  G -->|non + question hors catalogue + IA disponible| E
  G -->|non + IA indisponible| I[Hors catalogue / suggestions de pages]
```

La présentation locale d'un agent ne consomme ni modèle ni quota. Elle utilise le nom, le rôle, l'accroche et les limites publiés par le registre.

## 2. Arbre sans IA

Cet arbre reste disponible même lorsque `LLM_ACTIF=false`, lorsque l'utilisateur n'a pas coché « Utiliser l'IA », ou lorsque la souscription ne permet pas Lia.

```mermaid
flowchart TD
  A[Message accepté et modéré] --> B{Routage catalogue ?}
  B -->|notion ou jeu reconnu| C[Ouvrir l'aperçu / la page]
  C --> C1[Ajouter cartes Avant / Après / jeu / métier]
  C --> C2[Citer la page, sa version et ses sources]
  C --> C3[Sans IA : pas de session de tuteur créée]

  B -->|non| D{Positionnement demandé ?}
  D -->|oui| D1[Préparer le test local]
  D -->|non| E{Action de repérage sur la notion ?}

  E -->|Avant / Après| E1[Cartes de prérequis ou de suite]
  E -->|Jeu lié| E2[Jeu qui entraîne la notion]
  E -->|À quoi ça sert ?| E3[Carte métiers]
  E -->|Expédition| E4[Parcours déterministe]
  E -->|Énigme / chasse aux sources| E5[Question ou recherche sur la page]

  E -->|non| F{Conversation d'application ?}
  F -->|Bonjour / merci / au revoir| F1[Texte fixe + relances]
  F -->|Aide| F2[Présentation de ce que Lia sait faire]
  F -->|Jeux / labs / progression| F3[Réponse locale + action vers l'écran]
  F -->|Agents disponibles| F4[Liste des agents réellement actifs + spécialités + relances]
  F -->|Blocage / manque de direction| F5[Encouragement ou choix guidé]
  F -->|aucune| G[Hors catalogue]

  G --> G1[Exemples tournants de questions couvertes]
  G --> G2[Sources des pages proposées]
  G --> G3[Option : issue maquette-manquante selon le flux configuré]
```

### Ce que fait chaque agent sans IA

| Agent | Sans IA |
|---|---|
| **Lia** | Présentation, routage vers le catalogue, réponses courtes, expéditions, métiers, énigmes, chasses aux sources, présentation de l'équipe, redirection de spécialité. |
| **Modérateur** | Analyse chaque entrée et certaines sorties ; propose ressources d'aide, rappel vie privée, recentrage ou retenue. Aucun modèle. |
| **Métiers / Mehdi** | Présentation locale ; aucune consultation ni avis généré. Les pages métiers et leurs données ouvertes restent accessibles. |
| **Orientation / Clara** | Présentation locale ; renvoi vers les écrans, le carnet et les adultes de confiance. Aucun pronostic. |
| **Conseiller accessibilité** | Présentation et suggestions locales ; aucun diagnostic ni avis IA. |
| **Projets interdisciplinaires** | Présentation et suggestions de projets locales ; pas d'avis généré. |
| **Tuteur des labs** | Présentation ; les missions guidées du lab restent accessibles sans modèle. |
| **Professeurs numériques** | Fiches et spécialités publiées ; la conversation professorale est indisponible sans IA. |

## 3. Arbre avec IA : tuteur sur une notion

L'IA du tuteur n'est ouverte qu'après qu'une notion publique a réellement été servie par le chat.

```mermaid
flowchart TD
  A[Message après ouverture d'une notion] --> B{Opt-in IA + LLM_ACTIF + skill tuteur ?}
  B -->|non| N[Voie sans IA]
  B -->|oui| C{Relance fermée ou suivi conversationnel autorisé ?}

  C -->|relance fermée| D[Créer / relire la session LLM signée]
  C -->|suivi libre court et pédagogique| D
  C -->|commande méta, injection, URL, balise, demande d'ignorer les sources| X[Hors périmètre ; aucun appel]

  D --> E{Session valide + page connue ?}
  E -->|non| E1[428 : ouvrir une notion]
  E -->|oui| F[Charger page puis prérequis publiés]
  F --> G[Découper en passages P1…Pn]
  G --> H[Réserver le budget de tokens]
  H --> I{Workers AI disponible ?}
  I -->|oui| J[Appel Workers AI]
  I -->|non / échec| K[Claude via AI Gateway]

  J --> L{JSON, citations, liens, modération valides ?}
  K --> L
  L -->|oui| M[Réponse segmentée avec notes 1…n]
  M --> M1[Sources reconstruites par le serveur]
  M --> M2[Relances IA suivantes]
  L -->|non| O[Repli sur la page + cartes]
  H -->|quota / appel en cours| Q[429 : quota atteint]
```

Le modèle ne choisit jamais les sources affichées. Le serveur valide chaque citation contre les passages fournis puis reconstruit les URLs, titres, versions et ancres.

## 4. Arbre avec IA : Lia orchestratrice

```mermaid
flowchart TD
  A[Message explicite @agent / @groupe ou hors catalogue] --> B{LIA_IA_ACTIVE + LLM_ACTIF + skill + DB + binding IA ?}
  B -->|non| B1[Retour au chat déterministe / explication de disponibilité]
  B -->|oui| C{Compte local connecté ?}
  C -->|non| C1[401 + invitation à se connecter]
  C -->|oui| D{Offre inclut ia.equipe + quota disponible ?}
  D -->|non| D1[403 abonnement ou 429 quota]
  D -->|oui| E[Modérateur sur la question]
  E --> F{Destinataires et contexte}

  F --> F1[Notion routée / notion ouverte]
  F --> F2[Métiers repérés]
  F --> F3[Lab ouvert]
  F --> F4[Progression partagée si consentie]
  F --> F5{Agent explicitement mentionné pertinent ?}
  F5 -->|non| F6[horsPerimetre + redirection vers l'agent adapté]
  F5 -->|oui| F7[Conserver l'agent]

  F1 --> G{Sources KermicLab disponibles ?}
  F2 --> G
  F3 --> G
  G -->|non| G1[Clarification / redirection sans faux avis ni appel]
  G -->|oui| H[Sélection de 0 à MAX_CONSULTATIONS agents]

  H --> I{Pour chaque agent consulté}
  I --> J[Avis court, pseudonymisé, sourcé]
  J --> K{Avis valide ?}
  K -->|non| K1[Écarter l'avis]
  K -->|oui| K2[Associer A1…An]

  K1 --> L[Synthèse de Lia]
  K2 --> L
  L --> M{Sortie valide et citée ?}
  M -->|oui| N[Réponse de Lia + avis attribués + actions optionnelles]
  M -->|hors périmètre / invalide| O[Repli avec page et avis valides]
  M -->|refus modèle / modération| P[Modérateur]
```

### Spécialités utilisées pour le routage

| Demande | Agent prioritaire |
|---|---|
| Métiers, gestes, débouchés, fiche métier | **Mehdi** |
| Orientation, études, devenir, spécialités | **Clara** |
| Lecture, concentration, dyslexie/dyscalculie, réglages | **Conseiller accessibilité** |
| EPI, Grand oral, croisement de matières | **Projets interdisciplinaires** |
| Lab ouvert, expérience à manipuler | **Tuteur des labs** |
| Programme précis d'une classe/matière | Professeur numérique pertinent |
| Questions transverses ou synthèse | **Lia**, avec 0, 1 ou 2 consultations |

Une mention explicite ne force plus une consultation hors spécialité. Exemple : demander « être ingénieur » au Conseiller accessibilité produit une clarification d'orientation et propose Clara / Mehdi.

## 5. Arbre avec IA : professeur numérique

```mermaid
flowchart TD
  A[Conversation avec prof-…] --> B{Professeur actif ?}
  B -->|non| B1[404 : professeur inactif]
  B -->|oui| C{Compte + offre ia.equipe + quota ?}
  C -->|non| C1[401 / 403 / 429]
  C -->|oui| D[Modération de la question]
  D --> E{Détresse ?}
  E -->|oui| E1[Ressources d'aide, aucun modèle]
  E -->|non| F[Contexte : notion, historique local, progression partagée]
  F --> G[Prompts de la discipline, de la classe et du garde-fou spécifique]
  G --> H[Appel du modèle du professeur]
  H --> I{JSON valide ?}
  I -->|oui| J[Réponse : question / indice / explication / correction / passage]
  J --> J1[Notion ou collègue proposé seulement si connu]
  I -->|non| K[502 : réponse invalide]
  I -->|refus modèle| L[Refus pédagogique]
```

## 6. Scripts conversationnels communs

| Entrée | Voie sans IA | Voie avec IA |
|---|---|---|
| « Quels agents sont disponibles ? » | Lia liste l'équipe active, ses rôles et les suites utiles. | Même réponse déterministe ; aucun appel inutile. |
| « Qui es-tu ? » adressé à un agent | Fiche locale de présentation. | Même réponse locale. |
| Question de notion exacte | Page, aperçu, cartes et sources. | Même page ; session de tuteur ouverte pour les relances. |
| « Explique plus simplement » | Message de périmètre sans modèle. | Tuteur sur la notion ouverte. |
| Message libre pédagogique sur la notion | Sans modèle : refus / catalogue. | Accepté seulement s'il est court, sourçable et sans consigne méta. |
| « J'ai besoin d'aide » vague | Encouragement et choix de deux pistes. | Peut être enrichi par Lia si des agents / sources sont disponibles. |
| « Devenir ingénieur » envoyé à l'accessibilité | Le Conseiller n'est pas consulté ; orientation proposée. | Même routage ; Clara ou Mehdi peut être consulté si des sources existent. |
| Détresse ou données personnelles | Modérateur local, aucune IA. | Modérateur local, aucune IA. |

## 7. Autres agents/générateurs

- **Défi express** : sans IA, banque fixe ; avec IA, génération par alias puis repli Workers AI, validation stricte de chaque défi.
- **Cahiers** : sans IA, construction depuis le catalogue ; avec IA, génération structurée, quota journalier et repli catalogue.
- **Boîte à idées** : sans IA, texte brut transmis comme idée ; avec opt-in, cadrage IA validé puis confirmation humaine.
- **Assistant Utilisateurs du back-office** : réserve à l'administration ; propose des actions mais ne les exécute jamais seul.
- **À petits pas** : configuration préparatoire, désactivée par défaut ; ses appels dépendent d'un interrupteur dédié.

## 8. Invariants de conception

1. Le Modérateur précède tout appel génératif.
2. Les destinations, sources, avis et rôles sont validés par le serveur.
3. Une mention n'implique pas une consultation : le contexte de spécialité prévaut.
4. Aucun agent ne se fait passer pour un autre et Lia attribue chaque avis.
5. Les erreurs de modèle reviennent vers une réponse déterministe ou une clarification.
6. Le journal local garde les métadonnées ; le Worker ne conserve pas le texte des conversations.
7. La voie sans IA reste utilisable pour le catalogue, les cartes, les énigmes, l'orientation locale et la présentation de l'équipe.
