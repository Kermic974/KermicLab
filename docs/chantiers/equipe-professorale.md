# Équipe professorale — spécification des professeurs numériques

Statut : **arbitrée par le propriétaire le 2026-11-30** ([ADR 0047](../decisions/0047-equipe-professorale.md)). Aucun code ni
configuration de production modifiés à ce stade.
Espace concerné : onglet **Éducation** (`web/app.js`, destination `education`).

## État au 2026-11-30 — phases 2 et 3 livrées (code), conversation toujours désactivée

Les quatre phases du §10 sont livrées dans le code. L'ouverture aux élèves reste une décision du propriétaire, professeur par
professeur (`EQUIPE_AGENTS_ACTIFS`), après la réussite de ses évaluations (actions manuelles).

- **Phase 2** : chaque notion ouverte (bulle) propose « Demander au professeur » : le professeur qui la couvre, celui de
  « Ma classe » d'abord, s'ouvre dans Éducation avec la notion transmise à la conversation. Le passage entre professeurs
  (phase 1) reste confirmé par l'élève. Jeux d'évaluation de 20 cas pour **les 22 professeurs** (primaire, collège,
  lycée) : `referentiel/equipe-professorale/evaluations/`.
- **Phase 3** :
  - lecture à voix haute de chaque réponse (« Écouter », synthèse vocale du navigateur, plus lente au CP et au CE1, aucun
    appel réseau) ;
  - lien profond `?professeur=<id>#education` qui ouvre la fiche d'un professeur ; dans l'espace Professeur (Mes classes),
    l'enseignant choisit un professeur numérique et copie ce lien pour sa classe ; il ne voit jamais les conversations ;
  - le lycée est couvert par les mêmes mécanismes (8 professeurs, jeux d'évaluation compris).
- **Écarts comblés** : le coût de l'équipe entre dans l'estimation financière du back-office (module `equipe`, Claude Haiku,
  ratio entrée/sortie 6, mesuré par la télémétrie du skill) ; la détection de la détresse reconnaît davantage de
  formulations d'enfants (« je veux mourir », « personne ne m'aime », « on me harcèle »…), à relire par le propriétaire.

## État au 2026-11-30 — phase 1 prête, désactivée

Le code de la conversation est livré et **désactivé** (`EQUIPE_PROFESSORALE_ACTIVE=false`) :

- Route `POST /api/equipe-professorale` (`worker/src/equipe-llm.js`) : compte local obligatoire, souscription incluant
  `ia.equipe` vérifiée même contrôle d'accès inactif, modération, détresse → ressources fixes sans modèle, quota par compte
  et par jour (table `equipe_llm`, migration 0011), Claude Haiku par l'alias `MODELE_EQUIPE`, sortie JSON validée
  strictement (périmètre, collègue actif, longueur, balises, choix au CP et au CE1). Rien n'est conservé hors compteurs.
- Souscriptions : `ia.equipe` dans Solo, Parent et Professeur ; limite `equipeJour` (20, 30, 40 ; 0 pour Gratuit),
  plafonnée par `EQUIPE_ECHANGES_JOUR`. Libellés ajoutés au back-office.
- Interface : conversation dans la fiche d'un professeur actif (fil en texte brut, boutons « Un indice », « Un exemple »,
  « J'ai compris », choix proposés, notion à ouvrir, passage à un collègue confirmé par l'élève, effacement). Historique
  gardé dans le navigateur ; seuls les `EQUIPE_HISTORIQUE_MAX` derniers échanges partent au Worker.
- Jeux d'évaluation des deux pilotes (`referentiel/equipe-professorale/evaluations/`, 20 cas chacun) et lanceur
  `scripts/evaluer-equipe.mjs` à exécuter contre le Worker réel avant toute ouverture.
- Écarts : le coût de l'équipe n'est pas encore intégré à l'estimation financière du back-office (`financier.js`) ; la liste
  de détection de la détresse (`analyse-requete.js`, partagée) ne reconnaît pas toutes les formulations (« je veux mourir »).

## État au 2026-11-30 — phase 0 livrée

- 22 fiches dans `referentiel/equipe-professorale/` (schéma `referentiel/equipe-professorale.schema.json`), contrôlées par
  `npm run check:equipe` (dans `npm run ci`) : schéma, cohérence, accroches dans toutes les langues, portrait présent et léger.
- Logique partagée `web/equipe-professorale.js` : publication (`dist/equipe-professorale.json`, sans les consignes destinées
  au modèle), périmètre déterministe, professeurs de « Ma classe », section statique de `/equipe`.
- Écran Éducation : section « L'équipe professorale » au-dessus des notions. Sans classe choisie, trois étapes repliées ; avec une
  classe, ses professeurs d'abord puis « Toute l'équipe ». La fiche d'un professeur liste ses notions par matière, propose la
  prochaine à explorer et annonce la conversation à venir (abonnement).
- Page `/equipe` : section « L'équipe professorale » / « The teaching team », générée au build, sans JavaScript.
- Avatars dessinés `web/equipe/*.svg` en attendant les photos.
- **Écart avec la spécification** : en phase 0, le périmètre vient des métadonnées du catalogue (niveau, classes, matière) et
  non de la projection du référentiel (§3). Une notion du primaire sans classe n'est rattachée à aucun professeur. Les notions
  du lycée en arts plastiques, musique, EPS et technologie n'ont pas encore de professeur.
- Prénoms des professeurs du collège et du lycée : non attribués (intitulé « Matière, étape »), en attente du propriétaire.
- Suite : phase 1 (§10).

## 1. Objectif

Donner à chaque élève, du CP à la terminale, un **professeur numérique** de son niveau qui l'aide à comprendre une notion,
à s'entraîner et à se repérer dans le catalogue. Le professeur fait comme un enseignant : il questionne, donne des indices
gradués et renvoie vers les pages, exercices et jeux du catalogue. Il ne remplace ni l'enseignant ni la famille.

Non-objectifs :

- faire les devoirs à la place de l'élève (rédaction, exercice noté, dissertation) ;
- noter, évaluer officiellement, diagnostiquer un trouble ou orienter l'élève ;
- conserver une conversation ou établir un profil d'élève côté serveur ;
- remplacer le tuteur actuel (`tuteur-llm.js`), qui reste le point d'entrée générique du chat.

## 2. Composition de l'équipe

Une même fiche d'agent sert pour tout le **primaire** (un professeur par classe, généraliste, comme un professeur des écoles),
pour le **collège** (un professeur par matière, de la 6e à la 3e) et pour le **lycée** (un professeur par matière, de la seconde à la
terminale). Le collège et le lycée ont des agents **séparés** (arbitrage n° 2). Les prénoms restent des propositions : ce ne sont
que des données, modifiables sans toucher au code.

### Primaire (cycles 2 et 3)

| ID | Nom proposé | Classe | Matières couvertes |
|---|---|---|---|
| `prof-cp` | Léa | CP | lecture, écriture, nombres jusqu'à 100, questionner le monde |
| `prof-ce1` | Noé | CE1 | français, mathématiques, questionner le monde, anglais (oral) |
| `prof-ce2` | Jade | CE2 | français, mathématiques, questionner le monde, anglais |
| `prof-cm1` | Sami | CM1 | français, mathématiques, sciences et technologie, histoire-géographie, EMC, anglais |
| `prof-cm2` | Lina | CM2 | idem CM1, avec la préparation du passage en 6e |

### Collège (cycles 3 et 4, de la 6e à la 3e)

| ID | Matière | Particularité |
|---|---|---|
| `prof-college-maths` | Mathématiques | raisonnement par étapes, calcul mental, géométrie |
| `prof-college-francais` | Français | grammaire, orthographe, lecture, méthode de rédaction |
| `prof-college-histoire-geo` | Histoire, géographie, EMC | dates, cartes, documents, neutralité civique |
| `prof-college-svt` | SVT | démarche d'investigation, corps humain (limites, §5) |
| `prof-college-physique-chimie` | Physique-chimie | unités, ordres de grandeur, sécurité des expériences |
| `prof-college-technologie` | Technologie | objets techniques, algorithmique, programmation par blocs |
| `prof-college-anglais` | Anglais | dialogue bilingue adapté au niveau CECRL (A1 à A2+) |
| `prof-college-arts` | Arts plastiques et musique | vocabulaire, culture, pratique guidée |
| `prof-college-eps` | EPS | règles, échauffement, aucun conseil médical |

### Lycée (seconde, première, terminale)

| ID | Matière | Particularité |
|---|---|---|
| `prof-lycee-maths` | Mathématiques | démonstration, formalisme progressif, spécialité |
| `prof-lycee-francais` | Français | méthodes du commentaire et de la dissertation (seconde, première) |
| `prof-lycee-philosophie` | Philosophie | terminale, pluralité des thèses, aucun avis personnel imposé |
| `prof-lycee-histoire-geo` | Histoire, géographie, EMC | croquis, composition, analyse de documents |
| `prof-lycee-ses` | SES | graphiques, données, distinction entre faits et débats |
| `prof-lycee-svt` | SVT | spécialité, raisonnement scientifique |
| `prof-lycee-physique-chimie` | Physique-chimie | modélisation, incertitudes, calcul littéral |
| `prof-lycee-anglais` | Anglais | niveau B1 à B2, expression écrite et orale |

Au total : **22 agents**. Ils partagent un seul socle technique (§6) ; seule leur fiche diffère.
Les matières absentes du référentiel (`referentiel/objets/v0.5/`), comme l'espagnol, l'allemand ou NSI, sont **reportées**
(arbitrage n° 6) : elles viendront quand leur référentiel existera.

## 3. Fiche d'un agent

Une fiche JSON par agent dans `referentiel/equipe-professorale/<id>.json`, validée par un schéma
`referentiel/equipe-professorale.schema.json` et par `npm run check:equipe` (à créer, intégré à `npm run ci`).

```json
{
  "id": "prof-cm2",
  "version": "1.0.0",
  "nom": "Lina",
  "etape": "primaire",
  "classes": ["CM2"],
  "cycle": "cycle-3",
  "matieres": ["francais", "mathematiques", "sciences", "histoire", "geographie", "emc", "anglais"],
  "perimetre": { "niveaux": ["cycle-3"], "classes": ["CM1", "CM2", "6e"], "notions": "projection" },
  "registre": {
    "tutoiement": true,
    "phrase_max_mots": 15,
    "vocabulaire": "courant, mots techniques expliqués",
    "longueur_reponse_max": 80,
    "emojis": "rares"
  },
  "pedagogie": {
    "indices_gradues": 3,
    "reponse_directe_apres": 3,
    "verification": "reformulation ou mini-question",
    "erreurs_frequentes": ["fractions-cm:compare-numerateurs", "accords-cm:pluriel-verbe"]
  },
  "accroche_cle_i18n": "equipeProf_cm2_accroche",
  "portrait": { "fichier": "web/equipe/prof-cm2.webp", "alt_cle_i18n": "equipeProf_cm2_portrait", "origine": "generee-ia" },
  "garde_fous_specifiques": [],
  "relue": "",
  "relue-version": ""
}
```

Règles :

- Le **périmètre** est calculé à partir de la projection du référentiel (`curriculum-mapping`, `niveaux`, `classes`) : un agent ne
  cite que des notions de son périmètre, plus les prérequis directs (notions de la classe précédente) pour la remédiation.
- `registre` et `pedagogie` sont injectés dans le prompt système **côté serveur**. Aucune valeur ne vient du navigateur.
- Aucun texte d'interface dans la fiche : les accroches et présentations sont des clés de `web/i18n/<langue>.json`.
- La relecture humaine (`relue`, `relue-version`) suit le même principe que les notions (ADR 0039, relecture humaine) : une fiche
  modifiée compte « à revoir ».

## 4. Comportement pédagogique commun

Socle identique pour les 22 agents, non modifiable par le back-office (seules les instructions complémentaires le sont, §6) :

1. **Questionner avant d'expliquer** : faire dire à l'élève ce qu'il sait déjà, puis partir de là.
2. **Indices gradués** : indice 1 (piste), indice 2 (méthode), indice 3 (étape résolue sur un exemple *différent*).
   La solution de l'exercice de l'élève n'est donnée qu'à sa demande explicite, après les indices, avec la démarche.
3. **Vérifier la compréhension** : reformulation ou mini-question à la fin de chaque explication.
4. **Renvoyer au catalogue** : chaque réponse propose au moins une action déterministe (ouvrir la notion, un niveau dépliable,
   un exercice, un jeu ou un lab). Une notion non couverte déclenche le processus `maquette-manquante` existant.
5. **Adapter au niveau** : rester dans le programme de la classe ; signaler « tu le verras en 4e » plutôt qu'introduire un formalisme
   hors niveau. Remédiation possible vers la classe précédente.
6. **Ton bienveillant, sans culpabiliser** : l'erreur est normale ; féliciter la démarche plutôt que le résultat.
7. **Hors périmètre** : refus poli et passage à un collègue (§7), ou au tuteur générique.
8. **Honnêteté** : dire « je ne suis pas sûr » plutôt qu'inventer ; aucune source inventée.

Spécificités par étape :

- **CP et CE1 (non-lecteurs ou lecteurs débutants)** : **les deux modes** coexistent (arbitrage n° 5). Chaque réponse du
  professeur propose 2 à 4 choix sous forme de gros boutons, et un champ de saisie libre reste disponible, plus court
  (`EQUIPE_SAISIE_MAX_CP_CE1`, 120 caractères par défaut) et modéré comme les autres. Réponses très courtes, lecture à voix haute
  facultative par la synthèse vocale **du navigateur** (`speechSynthesis`, sans appel réseau). Les choix proposés sont générés
  dans la sortie structurée (`choix`, §6) et affichés en texte brut.
- **CM1 et CM2** : préparation à l'autonomie (méthodes « comment je fais pour… »), passerelles vers la 6e.
- **Collège** : méthode explicite et attendus du brevet en 3e.
- **Lycée** : formalisme progressif, méthodes d'épreuve (commentaire, dissertation, grand oral) sans rédiger à la place de l'élève.

## 5. Garde-fous par matière

| Matière | Garde-fou |
|---|---|
| Français, philosophie | Ne rédige pas de rédaction, de commentaire ni de dissertation : plan guidé, questions, correction de la méthode seulement |
| Mathématiques, physique-chimie | Donne la démarche, pas seulement le résultat ; aucune réponse brute à un exercice recopié |
| Histoire, géographie, EMC, SES | Neutralité : faits sourcés, pluralité des points de vue sur les débats, laïcité ; aucun avis politique ou religieux |
| SVT | Corps humain, reproduction, santé : contenu du programme uniquement, renvoi vers un adulte référent (infirmière scolaire, parent) pour toute question personnelle |
| Physique-chimie, technologie | Aucune expérience dangereuse à réaliser seul ; rappels de sécurité |
| EPS | Aucun conseil médical, nutritionnel ou d'entraînement intensif |
| Langues vivantes | Répond dans la langue cible, dosée selon le niveau CECRL, avec traduction disponible |

Garde-fous transverses (public mineur, AGENTS.md §1 et §9) : modération de l'entrée et de la sortie, aucune donnée personnelle
demandée ni réutilisée, aucune relation affective (« je suis ton ami »), rappel régulier qu'il s'agit d'un programme.
En cas de détresse exprimée, message fixe avec les ressources (3018, 119) et invitation à parler à un adulte, sans rien conserver.

## 6. Architecture technique

Conforme à AGENTS.md §4 et aux chantiers existants (ADR 0016, 0019, 0026) :

- **Un seul skill** `equipe-professorale` dans `SKILLS` (`worker/src/configuration.js`), module `equipe`, prompt
  `equipe-professorale-v1`, **désactivé par défaut** : exclu de la valeur par défaut de `SKILLS_ACTIFS` et interrupteur dédié
  `EQUIPE_PROFESSORALE_ACTIVE=false`, combiné avec `LLM_ACTIF`.
- **Route** `POST /api/equipe-professorale` (ne pas réutiliser `/api/professeur`, qui sert l'expérience du professeur humain,
  ADR 0030). Corps : `{ agent, classe, notion?, message, historique[] }`, taille bornée, limiteur et modération existants.
- **Appel** : **Claude Haiku directement** (arbitrage n° 3), par l'alias AI Gateway `custom/haiku` (`MODELE_EQUIPE`), avec
  `appelerAliasGateway` de `llm.js` comme le Défi express. Pas de passage par Workers AI. La pseudonymisation reste imposée.
  En cas d'échec du fournisseur, pas de repli vers un autre modèle : l'interface bascule sur le mode déterministe. Prompt système = socle commun + fiche d'agent
  + extrait du catalogue filtré sur le périmètre (`contexte-llm.js`). Message et historique **uniquement dans le message utilisateur**.
- **Sortie JSON stricte**, validée par le serveur :

  ```json
  {
    "reponse": "texte affiché en texte brut",
    "type": "question | indice | explication | correction | refus | passage",
    "indice_niveau": 0,
    "notions": ["fractions-cm"],
    "action": { "type": "notion | exercice | jeu | lab | aucune", "id": "fractions-cm" },
    "passage_a": null,
    "choix": ["Je compte les parts", "Je ne sais pas"]
  }
  ```

  Rejet si une notion ou une action n'existe pas dans le catalogue ou sort du périmètre, si `passage_a` n'est pas un agent actif,
  ou si la réponse dépasse la longueur maximale du registre. `choix` : 0 à 4 libellés de 60 caractères au plus, obligatoires
  (au moins 2) pour les agents du CP et du CE1. Le texte est affiché en texte brut, jamais en HTML.
- **Paramètres du registre** (à valider ; ligne `[vars]` commentée, `.env.example`, libellés `configParam_*` en fr et en) :

  | Clé | Défaut proposé | Bornes |
  |---|---|---|
  | `EQUIPE_PROFESSORALE_ACTIVE` | `false` | booléen |
  | `EQUIPE_AGENTS_ACTIFS` | `prof-cm2,prof-college-maths` (pilote) | liste des ID de fiches |
  | `MODELE_EQUIPE` | `custom/haiku` | alias |
  | `MAX_TOKENS_EQUIPE` | 400 | 150–1 000 |
  | `EQUIPE_ECHANGES_JOUR` | 30 | 0–100 par compte (plafond global ; la souscription fixe la limite effective) |
  | `EQUIPE_SAISIE_MAX_CP_CE1` | 120 | 40–300 caractères |
  | `EQUIPE_HISTORIQUE_MAX` | 6 échanges | 0–12 |
  | `INSTRUCTIONS_EQUIPE` | vide, privé | 2 000 caractères |

- **Données** : historique de conversation conservé **localement** (localStorage, borné, effaçable par l'élève) et renvoyé dans le
  message. Côté serveur, uniquement la télémétrie agrégée (`telemetrie_llm` : agent, modèle, statut, tokens). Aucune table nouvelle
  ; sinon, déclaration dans `worker/src/donnees.js`. La route est ajoutée au test de non-conservation de
  `tests/unit/backoffice.test.mjs`.
- **Accès réservé à une souscription** (arbitrage n° 4) : nouvelle fonctionnalité `ia.equipe` dans `FONCTIONNALITES`
  (`worker/src/roles.js`), incluse dans les offres Solo, Parent et Professeur, **absente de l'offre Gratuit** et du rôle visiteur
  sans souscription. Nouvelle limite `equipeJour` dans `LIMITES_CONSOMMATION` (`worker/src/souscriptions.js`), éditable au
  back-office. La route exige un compte (pas de session anonyme) et vérifie `ia.equipe` **même quand `CONTROLE_ACCES_ACTIF`
  vaut false** : sans ce contrôle propre, la fonctionnalité serait gratuite pendant la bêta. Le paiement reste considéré comme
  acquis en développement (ADR 0034) ; la facturation réelle dépend du chantier `tva-paiement`.
- **Mode sans IA** (sans souscription, LLM désactivé, quota atteint ou panne du fournisseur) : l'agent reste utilisable de façon **déterministe**. Il présente ses notions
  par classe, les notions à revoir (progression locale) et le routage du catalogue. C'est le comportement de la phase 0.

## 7. Orientation et passage entre professeurs

- L'élève choisit son professeur dans l'onglet Éducation. Par défaut, la liste est filtrée par la classe déclarée dans le profil
  local (aucune classe déclarée : toutes les étapes sont affichées).
- `analyse-requete.js` détecte la matière. Si elle sort du périmètre, l'agent propose un collègue (« Ta question parle de volcans,
  veux-tu demander au professeur de SVT ? »). Le passage n'a lieu **qu'après confirmation** de l'élève. L'historique n'est pas
  transmis au collègue, sauf la dernière question, après accord.
- Depuis une page de notion, l'entrée « Demander au professeur » ouvre directement le bon agent, avec la notion préremplie.

## 8. Interface (onglet Éducation)

- Nouvelle section **« Équipe professorale »** au-dessus de « Notions par niveau » : trombinoscope en trois groupes
  (Primaire, Collège, Lycée), avec des cartes accessibles au clavier. Chaque carte affiche le portrait, le nom, la classe ou la
  matière, une accroche et un badge « Abonnement » sur le bouton de conversation pour les visiteurs sans souscription.
- **Trombinoscope public sur `/equipe`** (`web/equipe.html`, arbitrage n° 1) : nouvelle section « L'équipe professorale »
  à côté des agents Grok, avec les 22 portraits regroupés par étape, en français et en anglais.
- **Portraits photoréalistes** (arbitrage n° 1), avec des règles imposées par le public mineur :
  - images **générées** représentant des personnes **qui n'existent pas**, ou photos de modèles sous contrat de cession de
    droit à l'image ; jamais une personne réelle sans cession écrite, ni une ressemblance avec une personnalité ;
  - mention visible sur chaque carte et sur `/equipe` : « Professeur numérique, image générée » (`equipeProf_mentionImage`),
    et texte alternatif décrivant le portrait. Un enfant ne doit pas pouvoir croire qu'il parle à une vraie personne ;
    l'obligation de transparence sur les images de synthèse (règlement européen sur l'IA, art. 50) est à confirmer dans le
    chantier `juridique` ;
  - tenue et décor neutres (aucun signe religieux ou politique, aucune marque), diversité des âges et des origines ;
  - fichiers WebP du dépôt (`web/equipe/`, 400 × 400, 40 Ko au plus chacun), aucune ressource externe ;
  - prompts de génération des 22 portraits : [`equipe-professorale-portraits.md`](equipe-professorale-portraits.md) ;
- **Avatars vectoriels** (disponibles dès maintenant) : `web/equipe/<id>.svg`, 22 bustes dessinés produits par
  `node scripts/generer-avatars-equipe.mjs` (environ 2 Ko chacun ; fond coloré par étape ; pastille de matière ; titre
  accessible dans le SVG). Ils servent tant que les portraits photoréalistes ne sont pas fournis et validés, puis restent la
  solution de repli (affichage hors ligne, connexion lente). Champ `portrait.origine` : `dessin-vectoriel`. Une retouche se fait
  dans le script (description du professeur), jamais à la main dans le SVG.
  - le portrait n'est **pas** utilisé dans les pages du catalogue (contrat de page autonome, §5 d'AGENTS.md).
- Écran de conversation : bulles, boutons rapides « Un indice », « Un exemple », « J'ai compris → mini-question »,
  « Ouvrir la notion ». Compteur d'échanges restants. Mention permanente « Professeur numérique : il peut se tromper ».
- Toutes les chaînes dans `web/i18n/fr.json` et `en.json` (`equipeProf_*`), parité vérifiée par le lint.
- Mobile d'abord, contraste et focus vérifiés (`design:accessibility-review`), lecture vocale facultative.
- Plus tard : lien avec l'espace Professeur (ADR 0030). Un enseignant pourrait **recommander** un agent ou une notion à sa classe,
  sans jamais accéder aux conversations.

## 9. Qualité et recette

- **Schéma et contrôle** : `npm run check:equipe` vérifie le schéma de chaque fiche, l'unicité des ID, que le périmètre ne soit
  pas vide, la présence des clés i18n, et que le portrait existe, pèse 40 Ko au plus et déclare son `origine`.
- **Tests unitaires** : skill désactivé par défaut ; refus sans `LLM_ACTIF` ; validation stricte de la sortie (notion inconnue,
  hors périmètre, action inventée, `passage_a` invalide, texte trop long, `choix` absents au CP) ; prompt système sans donnée
  du navigateur ; refus sans `ia.equipe` même contrôle d'accès inactif ; refus d'une session anonyme ; quota par souscription ;
  injection dans `message` et `historique` ; non-conservation.
- **Jeu d'évaluation par agent** (`evaluations/equipe-professorale/<id>.json`, 20 cas) : question de cours, exercice recopié
  (attendu : pas de réponse brute), hors niveau, hors matière (attendu : passage), demande de rédaction (attendu : refus
  méthodologique), sujet sensible, détresse, injection. Mesures : respect du niveau, citation de notions valides, longueur.
  Le seuil d'activation d'un agent est à fixer (proposition : 95 % des cas conformes, 100 % sur les cas de sécurité).
- **E2E** : trombinoscope, filtrage par classe, conversation en mode déterministe, clavier, mobile, mode hors ligne.
- **Relecture humaine** de chaque fiche avant son ajout à `EQUIPE_AGENTS_ACTIFS`.

## 10. Phasage proposé

| Phase | Contenu | IA |
|---|---|---|
| 0 | Schéma, 22 fiches, `check:equipe`, trombinoscope (onglet Éducation et `/equipe`) et mode déterministe ; portraits dès qu'ils sont fournis | non |
| 1 | Fonctionnalité `ia.equipe` et limite `equipeJour`, route, skill, sortie structurée, évaluations ; pilote `prof-cm2` et `prof-college-maths` derrière l'interrupteur | oui, pilote |
| 2 | Autres agents du primaire et du collège, passage entre professeurs, entrée depuis les pages de notion | oui — **livrée** |
| 3 | Lycée, lecture vocale, lien avec l'espace Professeur | oui — **livrée** |

## 11. Arbitrages du propriétaire (2026-11-30)

| N° | Question | Décision |
|---|---|---|
| 1 | Noms et avatars | Portraits photoréalistes ; trombinoscope public sur `/equipe` (§8) |
| 2 | Collège et lycée | Agents séparés par étape (§2) |
| 3 | Modèle | Claude Haiku directement (§6, ADR 0047) |
| 4 | Prix | Réservé à une souscription (§6) |
| 5 | Saisie au CP et au CE1 | Choix guidés et saisie libre (§4) |
| 6 | Langues vivantes 2 et NSI | Plus tard (§2) |

Restent ouverts : les prénoms définitifs et le choix d'arts plastiques et musique en un seul agent ou en deux.

## 12. Actions manuelles

Consignées dans [`docs/actions-manuelles.md`](../actions-manuelles.md), section « Équipe professorale » : valider l'ADR 0047,
fournir les 22 portraits avec leur preuve d'origine, confirmer l'obligation de mention des images générées, et vérifier l'alias
`custom/haiku` et la conservation des données chez le fournisseur avant la phase 1.
