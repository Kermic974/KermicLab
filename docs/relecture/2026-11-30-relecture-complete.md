# Relecture pédagogique complète du 2026-11-30

Comptes rendus détaillés de la relecture pédagogique des notions du catalogue (lots 2 à 6), regroupés pour la PR « Relecture pédagogique complète : 476 notions (110 corrections) ». Le lot 1 (10 notions) a été relu dans la PR #412.

Relecture IA selon la grille v1 (`docs/chantiers/validation-maquettes.md`) ; référence : programmes officiels de l'Éducation nationale (Éduscol, BO). Aucun nom de relecteur n'est stocké ici : la PR et la validation du CODEOWNER tracent qui a relu et validé.

Bilan sur les 476 notions : 366 relues OK, 110 corrigées, 0 à trancher. Les corrections ont été validées par le mainteneur le 2026-11-30.

Ces comptes rendus ont été écrits pour des PR par lot, empilées les unes sur les autres. Les mentions de base, de PR empilée, de CI ou de cases à cocher se rapportent à ces PR intermédiaires, qui sont remplacées par la PR unique.

**Note sur le lot 4** : pour les notions relues OK du lot 4, les justifications notion par notion sont génériques (elles ne citent pas d'élément précis contrôlé). Les lots 5 et 6 citent au moins un élément vérifié (case 1) et un exercice vérifié (case 4) pour chaque notion.

## Lot 2

### Lot 2, partie 1/4

#### Résumé / Summary

Lot 2 de la relecture pédagogique (relecture IA, 2026-11-30), partie 1/4 : notions 1 à 25 du lot de 100 (cycle 2), de `eau-air-et-matiere-c2` à `planete-terre-et-cartes-c2`, dans l'ordre du suivi. Grille v1 (`docs/chantiers/validation-maquettes.md`) ; référence : programmes officiels de l'Éducation nationale (Éduscol, BO). Chaque notion a été lue en entier (`contenu.json`, `fiche.md`, `page.html`) et chaque calcul refait.

**Première PR d'une pile de 4** : branche `relecture/2026-11-30-lot2-1`, base `main`. Les parties suivantes sont empilées : `relecture/2026-11-30-lot2b-2`, `relecture/2026-11-30-lot2b-3`, `relecture/2026-11-30-lot2b-4`.

- **15 notion(s) relue(s) sans modification** : `eau-air-et-matiere-c2`, `ecrire-et-comptines-c2`, `eps-bouger-et-jouer-c2`, `figures-planes-c2`, `fractions-simples-c2`, `heure-et-calendrier-c2`, `homophones-et-orthographe-c2`, `la-phrase-c2`, `lire-et-comprendre-c2`, `longueurs-et-mesures-c2`, `masses-et-contenances-c2`, `milieux-et-saisons-c2`, `monnaie-et-euro-c2`, `nombres-jusqu-a-1000-c2`, `nombres-jusqu-a-10000-c2`
- **9 notion(s) corrigée(s)** (version de patch +1, `page.html` régénérés par `npm run build`) : `grandes-periodes-c2`, `lettres-et-sons-c2`, `multiplication-posee-ce2-c2`, `musique-sons-et-chansons-c2`, `nombres-jusqu-a-100-c2`, `noms-et-determinants-c2`, `objets-electriques-et-materiaux-c2`, `paysages-et-habiter-c2`, `perimetre-et-calcul-mental-c2`
- **1 notion(s) à trancher par le mainteneur** : `planete-terre-et-cartes-c2`
- Suivi UX régénéré (`node scripts/ux-suivi.mjs --version=1.116.2`, puis `--version=1.116.3` après la correction hors lot des couleurs primaires) comme l'exige le test e2e, car des notions changent de version.

Aucun champ `relue` / `relue-version` / `relue-grille` n'est ajouté aux `fiche.md` : la grille v1 prévoit une relecture humaine, et le bouton de confirmation humaine est fait pour ça.

#### Type

- Maquette (catalogue) — correction de notions existantes (pas d'issue `maquette-manquante`)
- Moteur (Worker, chat, gabarit, CI)
- Documentation / chantier / décision

#### Notion corrigée hors lot : `arts-couleurs-et-formes-c2` (lot 1, déjà sur `main`)

**Décision de le mainteneur (2026-11-30)** : Éduscol, source officielle nationale, fait référence ; les couleurs primaires enseignées sont le magenta, le cyan et le jaune. Source vérifiée : Éduscol, « Lexique pour les arts plastiques : les éléments du langage plastique », cycles 2, 3, 4, mars 2016, rubrique « Couleur » : « En peinture, on incitera les élèves à explorer les mélanges, en prêtant attention à ceux réalisés à partir des couleurs primaires (magenta, cyan et jaune primaire). » (PDF sur eduscol.education.gouv.fr, page « Ressources d'accompagnement des enseignements en arts plastiques aux cycles 2 et 3 »). Les mélanges indiqués (magenta + jaune = rouge, cyan + jaune = vert, magenta + cyan = bleu violet) relèvent du mélange soustractif des pigments ; la ressource Éduscol ne les détaille pas.

Le point « couleurs primaires » de `arts-couleurs-et-formes-c2`, laissé à trancher au lot 1, est donc corrigé ici (version 1.0.1 → 1.0.2, `page.html` régénéré) :

| Où | Correction | Pourquoi |
|---|---|---|
| Paragraphe « Mélanger les couleurs » | primaires « jaune, rouge, bleu » → « magenta (un rose vif), cyan (un bleu clair), jaune », avec « Au quotidien, on dit souvent « rouge » et « bleu » » ; mélanges cyan + jaune = vert, magenta + jaune = rouge, magenta + cyan = bleu violet, beaucoup de jaune + un peu de magenta = orange | Décision de le mainteneur (Éduscol) |
| Exemple et « À retenir » | « Un peu de bleu » → « Un peu de cyan » ; « Jaune + bleu = vert » → « Primaires : magenta, cyan, jaune. Cyan + jaune = vert. » | Cohérence |
| Exercice 1 | « Jaune + bleu = » → « Cyan + jaune = » (réponse : vert) ; correction explicitée | Cohérence |
| Exercice 2 | choix « le rouge » → « le magenta » (seule couleur primaire proposée) ; correction « Les couleurs primaires sont le magenta, le cyan et le jaune » | Cohérence |
| Défi, exercice 1 | « rouge et jaune / bleu et jaune / bleu et rouge » → « beaucoup de jaune et un peu de magenta / cyan et jaune / magenta et cyan » | Cohérence |

Grille pour cette notion : 1. Exactitude [x] (primaires conformes à la ressource Éduscol, mélanges refaits) ; 2. Progression [x] ; 3. Âge [x] (magenta et cyan décrits par des mots simples) ; 4. Exercices [x] (une seule bonne réponse par question) ; 5. Neutralité et sources [x] ; 6. Données personnelles [x] ; 7. Aperçu [ ] (API de prod).

#### Corrections apportées

| Notion | Où | Correction | Pourquoi |
|---|---|---|---|
| `grandes-periodes-c2` | Paragraphe « Les périodes » | « Quatre grandes périodes » → « Cinq grandes périodes » | La liste en compte cinq |
| `grandes-periodes-c2` | Exemple « une frise » | « les hommes des cavernes » → « les premiers humains, chasseurs et cueilleurs » | Cliché inexact : les humains de la Préhistoire ne vivaient pas dans les grottes |
| `grandes-periodes-c2` | Exemple « un siècle » | « Charlemagne : 800, soit le IXe siècle » → « Clovis : vers 496, soit le Ve siècle » | 800 est la dernière année du VIIIe siècle (la leçon dit elle-même que le XXe siècle va de 1901 à 2000) |
| `grandes-periodes-c2` | Indice de l'exercice 1 | « Pense à « cent » » → « Le XXe siècle va de 1901 à 2000 : compte les années » | L'indice donnait la réponse |
| `lettres-et-sons-c2` | Exercice 3 | « quelles lettres font le même son ? » → « quelles deux lettres font un seul son ? » | Formulation ambiguë : c et h ensemble font un seul son |
| `multiplication-posee-ce2-c2` | Paragraphe « L'opération posée » | « On écrit 24 sous 3 × » → « On écrit 24, puis « × 3 » en dessous, le 3 sous les unités » | Disposition de l'opération incompréhensible |
| `musique-sons-et-chansons-c2` | Défi, exercice 2 | choix « de percussion » → « à archet » | Le piano est aussi un instrument à cordes frappées : deux réponses défendables |
| `nombres-jusqu-a-100-c2` | Exercice 1 | « Combien y a-t-il d'unités dans 34 ? » → « Quel est le chiffre des unités dans 34 ? » | 34 contient 34 unités : la réponse 4 est celle du chiffre des unités |
| `noms-et-determinants-c2` | Paragraphe « Genre et nombre » | « un chat / une chatte / des chats » → « un livre / une table / des livres » | Éviter un mot à double sens pour un public mineur |
| `objets-electriques-et-materiaux-c2` | Exemple « Les matériaux » | « pour ne pas brûler » → « pour ne pas se brûler les mains » | Phrase ambiguë (on pouvait comprendre que la poignée ne brûle pas) |
| `paysages-et-habiter-c2` | Paragraphe « Habiter » | « Chacun choisit où habiter selon son travail, sa famille, ses goûts » → « On habite à un endroit selon son travail, sa famille, ses moyens et ses goûts » | Neutralité : toutes les familles ne choisissent pas librement leur lieu de vie |
| `perimetre-et-calcul-mental-c2` | Paragraphe « Calcul mental » | « 4 × 7 = 14 puis 28 » → « pour 4 × 7, le double de 7 est 14, puis le double de 14 est 28 » | « 4 × 7 = 14 » est une égalité fausse |
| `planete-terre-et-cartes-c2` | Paragraphe « La France et l'Europe » | « entourée par la mer (…) et touche l'Espagne, la Belgique, l'Allemagne, la Suisse, l'Italie » → « En Europe, la France métropolitaine est bordée par la Manche, l'océan Atlantique et la mer Méditerranée ; elle touche notamment … La France a aussi des territoires d'outre-mer, comme La Réunion ou la Guadeloupe. » | La France n'est pas entourée par la mer ; liste de voisins incomplète ; outre-mer absent |
| `planete-terre-et-cartes-c2` | Défi, exercice 1 | « la France » → « la France métropolitaine » | La Guyane ou La Réunion ne sont pas en Europe |

#### Points à trancher par le mainteneur (non corrigés)

- Nombre de continents (`planete-terre-et-cartes-c2`) : la notion et son exercice comptent 7 continents (Amérique du Nord et du Sud séparées), alors que l'école française enseigne aussi souvent 6 continents ; il faut choisir la convention et l'expliciter dans la leçon.

#### Relecture pédagogique


- 1. Exactitude : définitions, formules, chiffres et corrigés justes
- 2. Progression : niveaux du plus intuitif au plus formel, cohérents avec la fiche
- 3. Adaptation à l'âge : vocabulaire expliqué, aucun contenu inadapté à un mineur
- 4. Exercices : une seule bonne réponse, indices utiles qui ne donnent pas la réponse
- 5. Neutralité et sources : faits distingués des opinions, sources citées quand c'est utile
- 6. Données personnelles : aucune question personnelle, aucun lien externe
- 7. Aperçu de la PR (Cloudflare Pages) ouvert sur téléphone et sur ordinateur

**Critère 1 non coché** : `planete-terre-et-cartes-c2` (voir « Points à trancher »).
**Critère 4 non coché** : `planete-terre-et-cartes-c2` (voir « Points à trancher »).
**Critère 7 non coché** : l'aperçu Cloudflare Pages charge les notions depuis l'API de prod (`web/config.json`, `apiUrl`) : il ne montre pas les changements de cette branche. Case laissée décochée.

#### Détail de la relecture par notion

Cases cochées seulement si le critère a été vérifié (contenu lu en entier, calculs refaits). Le critère 7 n'est coché nulle part (voir plus haut).

##### 1. `eau-air-et-matiere-c2` — relue OK
- 1. Exactitude : trois états de l'eau, fondre et geler, l'air est un gaz qui occupe de la place, flotter/couler selon la matière : justes au niveau cycle 2 ; corrigés (solide, il fond, il coule, de la vapeur monte, de l'air) justes.
- 2. Progression : états de l'eau, puis air et flottaison (CE1/CE2).
- 3. Âge : exemples du quotidien (glaçon, casserole, ballon).
- 4. Exercices : un seul choix correct par question ; pas d'indice.
- 5. Neutralité : faits d'observation, pas d'opinion.
- 6. Données personnelles : aucune question sur l'élève, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 2. `ecrire-et-comptines-c2` — relue OK
- 1. Exactitude : rime = même son final (chat/rat, loup/chou, feuille/cueille), vers et strophe bien définis ; corrigés justes.
- 2. Progression : écrire une phrase et une histoire, puis rimes et relecture.
- 3. Âge : consignes courtes, exemples simples.
- 4. Exercices : une seule bonne réponse à chaque QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 3. `eps-bouger-et-jouer-c2` — relue OK
- 1. Exactitude : au moins une heure d'activité par jour (recommandation de l'OMS pour les 5-17 ans), échauffement, hydratation, sécurité à la piscine : juste.
- 2. Progression : bouger pour sa santé, puis jeux collectifs et sécurité.
- 3. Âge : adapté ; règles de sécurité claires.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : fair-play présenté comme règle collective, sans jugement.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 4. `figures-planes-c2` — relue OK
- 1. Exactitude : carré, rectangle, triangle, cercle, côté, sommet, angle droit vérifié à l'équerre, polygones (3 à 6 côtés) : justes ; triangle = 3, rectangle = 4 sommets, carré.
- 2. Progression : formes de base, puis angle droit et polygones.
- 3. Âge : vocabulaire expliqué (côté = trait droit, sommet = coin).
- 4. Exercices : réponses uniques ; indices (« Pense à « tri » », « Compte les coins ») qui orientent sans donner le nombre.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 5. `fractions-simples-c2` — relue OK
- 1. Exactitude : moitié, tiers, quart ; 2/4 = 1/2 ; 8 − 3 = 5 ; 4/8 = 1/2 ; 8 − 4 = 4 : justes.
- 2. Progression : partager un tout, puis écrire une fraction (numérateur, dénominateur).
- 3. Âge : pizza, chocolat, gâteau : concret.
- 4. Exercices : réponses uniques ; indice « Soustrais » sans le résultat.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 6. `grandes-periodes-c2` — corrigée
- 1. Exactitude : après correction : cinq périodes (et non « quatre » pour une liste de cinq) ; Vercingétorix vaincu en 52 av. J.-C., Clovis baptisé vers 496, Charlemagne couronné en 800, Versailles au XVIIe s., Napoléon au début du XIXe s. ; l'exemple « Charlemagne : 800, soit le IXe siècle » était faux (800 appartient au VIIIe siècle, comme 2000 au XXe dans la leçon) et devient « Clovis : vers 496, soit le Ve siècle ».
- 2. Progression : périodes, puis personnages et notion de siècle (CE2).
- 3. Âge : « hommes des cavernes » (cliché) remplacé par « premiers humains, chasseurs et cueilleurs ».
- 4. Exercices : l'indice « Pense à « cent » » donnait la réponse (100) : remplacé par « Le XXe siècle va de 1901 à 2000 : compte les années ».
- 5. Neutralité : faits datés, pas d'opinion.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 7. `heure-et-calendrier-c2` — relue OK
- 1. Exactitude : 1 h = 60 min, 24 h, 7 jours, 12 mois, 365/366 jours ; et quart / et demie ; 14 h → 16 h 30 = 2 h 30 ; 8 h 30 → 16 h 30 = 8 h : justes.
- 2. Progression : lire l'heure, puis calendrier et durées.
- 3. Âge : adapté (journée d'école).
- 4. Exercices : réponses uniques ; les indices donnent la méthode, pas le résultat.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 8. `homophones-et-orthographe-c2` — relue OK
- 1. Exactitude : tests de remplacement a/à (avait), et/est (était, et puis), on/ont, son/sont : justes ; corrigés justes.
- 2. Progression : a/à et et/est, puis on/ont, son/sont et mots invariables.
- 3. Âge : phrases courtes.
- 4. Exercices : une seule forme correcte par phrase.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 9. `la-phrase-c2` — relue OK
- 1. Exactitude : majuscule, point, ? et ! ; « chat le dort » n'est pas une phrase ; corrigés justes.
- 2. Progression : définition, puis types de phrases et remise en ordre.
- 3. Âge : adapté au CP/CE1.
- 4. Exercices : une seule réponse correcte (les autres choix ont une faute de ponctuation ou d'ordre).
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien (message au maître : phrases modèles).
- 7. Aperçu : non vérifié (API de prod).

##### 10. `lettres-et-sons-c2` — corrigée
- 1. Exactitude : 26 lettres, 6 voyelles (a, e, i, o, u, y, convention scolaire), graphèmes ou, on, an, ch, in, oi ; t final muet dans « chat » : justes.
- 2. Progression : alphabet, puis sons à deux lettres (CP).
- 3. Âge : adapté.
- 4. Exercices : la question « quelles lettres font le même son ? » était ambiguë (c et h ne font pas « le même son ») : reformulée « quelles deux lettres font un seul son ? ».
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 11. `lire-et-comprendre-c2` — relue OK
- 1. Exactitude : questions qui/où/quand/quoi, inférence (« Tom claque la porte et pleure » → triste ou en colère) ; réponses présentes dans le texte.
- 2. Progression : repérer l'explicite, puis répondre et inférer.
- 3. Âge : textes courts, situations familières.
- 4. Exercices : une seule réponse défendable à chaque question.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 12. `longueurs-et-mesures-c2` — relue OK
- 1. Exactitude : 1 m = 100 cm, 1 km = 1 000 m, 1 m 20 cm = 120 cm, 3 m = 300 cm, 2 m 40 = 240 cm, 240 − 235 = 5 : justes.
- 2. Progression : mesurer à la règle, puis comparer et convertir.
- 3. Âge : exemples concrets (table, saut).
- 4. Exercices : réponses uniques ; indices de méthode.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 13. `masses-et-contenances-c2` — relue OK
- 1. Exactitude : 1 kg = 1 000 g, 1 L = 100 cL, un litre de lait ≈ 1 kg, 2 000 + 500 = 2 500 g : justes.
- 2. Progression : peser et mesurer, puis comparer.
- 3. Âge : exemples du marché.
- 4. Exercices : réponses uniques.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 14. `milieux-et-saisons-c2` — relue OK
- 1. Exactitude : milieux de vie, quatre saisons, hibernation du hérisson et de la marmotte, chaîne herbe → lapin → renard : justes.
- 2. Progression : milieux, puis saisons et chaîne alimentaire.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : faits d'observation.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 15. `monnaie-et-euro-c2` — relue OK
- 1. Exactitude : pièces de 1 c à 2 € et billets, 1 € = 100 c, 2 + 1 + 0,50 = 3,50, 10 − 7 = 3, 1,20 + 2,50 = 3,70, 5 − 3,70 = 1,30 : justes.
- 2. Progression : pièces et billets, puis rendre la monnaie.
- 3. Âge : boulangerie, livre : concret.
- 4. Exercices : réponses uniques ; indices de méthode.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 16. `multiplication-posee-ce2-c2` — corrigée
- 1. Exactitude : 24 × 3 = 72, 35 × 10 = 350, 35 × 100 = 3 500, 36 × 4 = 144, 12 × 5 = 60, 12 × 10 = 120 : justes ; la phrase « On écrit 24 sous 3 × » décrivait mal la disposition et est corrigée.
- 2. Progression : décomposition, puis opération posée et estimation.
- 3. Âge : adapté au CE2.
- 4. Exercices : réponses uniques ; indices de décomposition.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 17. `musique-sons-et-chansons-c2` — corrigée
- 1. Exactitude : grave/aigu, fort/doux, pulsation, familles d'instruments : justes au niveau cycle 2.
- 2. Progression : écouter les sons, puis rythme et instruments.
- 3. Âge : adapté.
- 4. Exercices : question « Le piano est un instrument… » : le choix « de percussion » était défendable (le piano frappe des cordes avec des marteaux) ; remplacé par « à archet » pour une seule bonne réponse (« à clavier »).
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 18. `nombres-jusqu-a-100-c2` — corrigée
- 1. Exactitude : dizaines et unités, 34 = 3 d + 4 u, 35, 100 après 99, 46 + 4 = 50 : justes.
- 2. Progression : compter par paquets, puis lire et écrire.
- 3. Âge : billes : concret.
- 4. Exercices : « Combien y a-t-il d'unités dans 34 ? » attendait 4 alors que 34 contient 34 unités (confusion classique chiffre / nombre d'unités) : reformulé « Quel est le chiffre des unités dans 34 ? ».
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 19. `nombres-jusqu-a-1000-c2` — relue OK
- 1. Exactitude : 342 = 3 c 4 d 2 u, 451, 410 > 399, 3 × 100 = 300, 3 + 6 = 9 paquets : justes (« nombre de centaines dans 342 » = 3 est exact).
- 2. Progression : centaines, puis lire, écrire, comparer.
- 3. Âge : adapté au CE1.
- 4. Exercices : réponses uniques.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 20. `nombres-jusqu-a-10000-c2` — relue OK
- 1. Exactitude : 3 482 décomposé, 4 905 < 4 950, 6 100 > 5 999, 4 500 + 2 300 = 6 800, 4 500 − 2 300 = 2 200 : justes.
- 2. Progression : milliers, puis lire, décomposer, comparer.
- 3. Âge : stade : concret.
- 4. Exercices : réponses uniques.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 21. `noms-et-determinants-c2` — corrigée
- 1. Exactitude : nom, déterminant, nom propre et commun, genre et nombre, article défini/indéfini : justes.
- 2. Progression : nom et déterminant, puis genre et nombre.
- 3. Âge : l'exemple « une chatte » (double sens en argot) est remplacé par des noms neutres (un livre / une table), qui illustrent aussi le genre grammatical.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 22. `objets-electriques-et-materiaux-c2` — corrigée
- 1. Exactitude : matériaux et usages, circuit fermé/ouvert, conducteurs/isolants, danger de la prise : justes ; « une poignée en plastique pour ne pas brûler » précisée en « pour ne pas se brûler les mains ».
- 2. Progression : matériaux, puis circuit électrique.
- 3. Âge : consignes de sécurité adaptées.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 23. `paysages-et-habiter-c2` — corrigée
- 1. Exactitude : plans d'un paysage, éléments naturels et construits, ville, campagne, montagne, mer : justes.
- 2. Progression : observer, puis habiter.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : « Chacun choisit où habiter » présentait comme un libre choix ce qui dépend aussi des moyens : reformulé « On habite à un endroit selon son travail, sa famille, ses moyens et ses goûts ».
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 24. `perimetre-et-calcul-mental-c2` — corrigée
- 1. Exactitude : périmètres 16 cm, 26 m, 30 m ; 35 + 9 = 44, 100 − 65 = 35, 47 + 9 = 56, 30 + 9 = 39 : justes ; l'écriture « 4 × 7 = 14 puis 28 » était une égalité fausse, corrigée en « le double de 7 est 14, puis le double de 14 est 28 ».
- 2. Progression : périmètre, puis calcul mental.
- 3. Âge : adapté au CE2.
- 4. Exercices : réponses uniques ; indices de méthode.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 25. `planete-terre-et-cartes-c2` — à trancher par le mainteneur (+ corrigée)
- 1. Exactitude : **à trancher** : la notion compte 7 continents (Amérique du Nord et du Sud séparées) et l'exercice 1 attend 7 ; en France on enseigne aussi souvent 6 continents (une seule Amérique) : c'est une convention, à fixer. Corrigé : la France n'est pas « entourée par la mer » (trois façades) et la liste des voisins n'était pas complète ; la France a aussi des territoires d'outre-mer.
- 2. Progression : planète et océans, puis France et Europe.
- 3. Âge : adapté au CE2.
- 4. Exercices : l'exercice « Combien de continents ? » dépend de la convention ci-dessus ; la question « Sur quel continent se trouve la France ? » est précisée « la France métropolitaine ».
- 5. Neutralité : faits de géographie ; convention à préciser.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

#### Vérifications

- `npm run ci` lancé localement sur la tête de la pile (`relecture/2026-11-30-lot2b-4`, qui contient les parties 1 à 3 et la correction des couleurs primaires) : lint, build, contrôles et 1115 tests unitaires passent ; e2e : 1216 réussis, 1 ignoré, 1 échec `roadmap : acquis sourcés…` (« paragraphes limités à une largeur confortable », page `feuille-de-route.html`), qui échoue à l'identique sur `main` dans le même environnement local : sans rapport avec le catalogue
- `node scripts/ux-suivi.mjs --version=X.Y.Z` relancé après chaque commit catalogue (1.116.2 à 1.116.6 selon la partie), sur un commit présent sur GitHub
- Fusions successives des parties 1 à 4 simulées en local sur `main` : aucun conflit
- Aucune donnée personnelle collectée, aucun secret dans le code
- Pages HTML : aucun script ni ressource externe (seul l'espace de noms SVG `http://www.w3.org` apparaît), CSP à jour (`npm run build`)
- Textes d'interface dans `web/i18n/*.json` : sans objet
- `docs/actions-manuelles.md` : aucune action humaine nouvelle, hormis les décisions ci-dessus

#### Contrôle humain

Validation du CODEOWNER requise avant fusion. La CI « Grille de relecture » reste rouge tant que la case 7 (et, le cas échéant, les cases des points à trancher) n'est pas cochée par un humain après vérification.

### Lot 2, partie 2/4

#### Résumé / Summary

Lot 2 de la relecture pédagogique (relecture IA, 2026-11-30), partie 2/4 : notions 26 à 50 du lot de 100 (CM, cycle 2), de `problemes-c2` à `anglais-se-presenter-cm`, dans l'ordre du suivi. Grille v1 (`docs/chantiers/validation-maquettes.md`) ; référence : programmes officiels de l'Éducation nationale (Éduscol, BO). Chaque notion a été lue en entier (`contenu.json`, `fiche.md`, `page.html`) et chaque calcul refait.

**PR empilée** : branche `relecture/2026-11-30-lot2b-2`, base `relecture/2026-11-30-lot2-1` (partie 1/4), pour que le suivi UX (`docs/ux/suivi.json`) reste linéaire. À fusionner seulement après la partie 1/4 ; après cette fusion, changer la base de cette PR pour `main` (GitHub le fait automatiquement si la branche `relecture/2026-11-30-lot2-1` est supprimée). Les fusions successives des parties 1 à 4 ont été simulées en local : aucun conflit.

- **12 notion(s) relue(s) sans modification** : `problemes-c2`, `se-reperer-dans-l-espace-c2`, `securite-ecrans-et-environnement-c2`, `solides-c2`, `temps-des-verbes-c2`, `verbe-sujet-adjectif-c2`, `vivre-ensemble-c2`, `vocabulaire-et-dictionnaire-c2`, `addition-soustraction-posees-cm`, `age-industriel-cm`, `algorithmes-programmation-cm`, `alimentation-digestion-cm`
- **13 notion(s) corrigée(s)** (version de patch +1, `page.html` régénérés par `npm run build`) : `republique-et-citoyens-c2`, `se-reperer-dans-le-temps-c2`, `singulier-pluriel-masculin-feminin-c2`, `soustraction-c2`, `syllabes-et-mots-c2`, `symetrie-et-reperage-c2`, `tableaux-et-algorithmes-c2`, `tables-de-multiplication-c2`, `accords-cm`, `air-et-matiere-cm`, `anglais-gouts-et-actions-cm`, `anglais-lieux-et-pays-cm`, `anglais-se-presenter-cm`
- **0 notion(s) à trancher par le mainteneur**
- Suivi UX régénéré (`node scripts/ux-suivi.mjs --version=1.116.4`) comme l'exige le test e2e, car des notions changent de version.

Aucun champ `relue` / `relue-version` / `relue-grille` n'est ajouté aux `fiche.md` : la grille v1 prévoit une relecture humaine, et le bouton de confirmation humaine est fait pour ça.

#### Type

- Maquette (catalogue) — correction de notions existantes (pas d'issue `maquette-manquante`)
- Moteur (Worker, chat, gabarit, CI)
- Documentation / chantier / décision

#### Corrections apportées

| Notion | Où | Correction | Pourquoi |
|---|---|---|---|
| `republique-et-citoyens-c2` | Exercice 1 | « Quelle est la devise de la République au CE1 ? » → « Quelle est la devise de la République ? » | « au CE1 » n'a pas de sens dans la question |
| `se-reperer-dans-le-temps-c2` | Paragraphe « Les générations et la frise » | « mes enfants (plus tard), moi, mes parents, mes grands-parents… » → « les enfants, les parents, les grands-parents, les arrière-grands-parents » | Ne pas supposer la composition ni l'avenir de la famille de l'élève |
| `singulier-pluriel-masculin-feminin-c2` | Paragraphe « Singulier et pluriel » et correction du défi | « Les noms en -eau, -eu… ; les noms en -al font -aux » → « La plupart des noms… » | Exceptions (bleus, pneus, bals, festivals) |
| `singulier-pluriel-masculin-feminin-c2` | Paragraphe « Féminin » | « un chat → une chatte » → « un lion → une lionne » | Mot à double sens pour un public mineur |
| `soustraction-c2` | Indice de l'exercice 3 | « Vérifie : 25 + 27. » → « Pose l'opération et commence par les unités. » | L'indice donnait la réponse (25) |
| `soustraction-c2` | Indice du défi, exercice 1 | « 24 − 4 = 20, puis 20 − 5 = 15. » → « Enlève d'abord 4 pour arriver à 20, puis enlève le reste. » | L'indice donnait la réponse (15) |
| `syllabes-et-mots-c2` | Paragraphe « Mots à retenir » | « « est » se dit [é] » → « « est » se dit [è] » | Prononciation de référence [ɛ] |
| `symetrie-et-reperage-c2` | Défi, exercice 2 | « C4, C5 et une autre. Quelle ligne pour la dernière (C6) ? » → « 3 cases qui se suivent dans la colonne C : C4, C5 et la case juste après C5. Quelle est la ligne de cette dernière case ? » | La question donnait la réponse ; sans elle, C3 était aussi possible |
| `tableaux-et-algorithmes-c2` | Paragraphe « Instructions dans l'ordre » | « on n'arrive pas au même endroit » → « le robot peut ne pas arriver au même endroit » | Affirmation fausse en général |
| `tables-de-multiplication-c2` | Indice de l'exercice 2 | « Table de 5 : 5, 10, 15, 20, 25, 30. » → « Récite la table de 5 en comptant 6 nombres. » | L'indice donnait la réponse (30) |
| `accords-cm` | Paragraphe « Pluriels » et correction de l'exercice 2 | « les noms en -eau, -au, -eu prennent -x ; les noms en -al font -aux » → « la plupart des… (des bateaux, mais des pneus ; des chevaux, mais des bals, des festivals) » | Exceptions non signalées |
| `air-et-matiere-cm` | Paragraphe « Masse et pression », exemple et défi | « un ballon gonflé… 5 g → 6 g » → « un ballon de foot gonflé avec une pompe… 420 g → 425 g » | Avec un ballon de baudruche, la différence n'est pas mesurable (poussée de l'air) : seul l'air comprimé se voit sur la balance |
| `anglais-gouts-et-actions-cm` | Paragraphe et exemple « ce que j'aime » | « Do you like apples ? », « bananas ? » → sans espace | Typographie anglaise : pas d'espace avant ? |
| `anglais-lieux-et-pays-cm` | Paragraphe et exemple « dans la ville » | « library ? », « bakery ? » → sans espace | Typographie anglaise |
| `anglais-se-presenter-cm` | Paragraphe « Parler de soi » et exemple | « How are you ? », « How old are you ? » (×2), « Where are you from ? » → sans espace | Typographie anglaise |

#### Relecture pédagogique


- 1. Exactitude : définitions, formules, chiffres et corrigés justes
- 2. Progression : niveaux du plus intuitif au plus formel, cohérents avec la fiche
- 3. Adaptation à l'âge : vocabulaire expliqué, aucun contenu inadapté à un mineur
- 4. Exercices : une seule bonne réponse, indices utiles qui ne donnent pas la réponse
- 5. Neutralité et sources : faits distingués des opinions, sources citées quand c'est utile
- 6. Données personnelles : aucune question personnelle, aucun lien externe
- 7. Aperçu de la PR (Cloudflare Pages) ouvert sur téléphone et sur ordinateur

**Critère 7 non coché** : l'aperçu Cloudflare Pages charge les notions depuis l'API de prod (`web/config.json`, `apiUrl`) : il ne montre pas les changements de cette branche. Case laissée décochée.

#### Détail de la relecture par notion

Cases cochées seulement si le critère a été vérifié (contenu lu en entier, calculs refaits). Le critère 7 n'est coché nulle part (voir plus haut).

##### 26. `problemes-c2` — relue OK
- 1. Exactitude : 5 + 3 = 8, 3 × 6 = 18, 12 ÷ 4 = 3, 5 × 8 = 40, 40 − 6 = 34, exemple à deux étapes 3 × 2 + 1 = 7 : justes.
- 2. Progression : lire et comprendre, puis choisir l'opération.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques ; indices qui nomment l'opération sans le résultat.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 27. `republique-et-citoyens-c2` — corrigée
- 1. Exactitude : drapeau, Marseillaise, Marianne, 14 juillet, devise, laïcité, droits de l'enfant : justes.
- 2. Progression : symboles, puis droits et valeurs.
- 3. Âge : adapté.
- 4. Exercices : la question « Quelle est la devise de la République au CE1 ? » contenait un reste de mot-clé (« au CE1 ») qui la rendait étrange : retiré.
- 5. Neutralité : valeurs de la République présentées comme telles, sans jugement.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 28. `se-reperer-dans-l-espace-c2` — relue OK
- 1. Exactitude : positions relatives, plan vu de dessus, légende, points cardinaux, lever à l'est : justes au niveau cycle 2.
- 2. Progression : gauche/droite/devant/derrière, puis plans et points cardinaux.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : « Tu dessines le plan de ton école » : activité, aucune donnée collectée ; aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 29. `se-reperer-dans-le-temps-c2` — corrigée
- 1. Exactitude : hier/demain, semaine, mois de 28 à 31 jours, 12 mois, générations, frise : justes.
- 2. Progression : avant/après, puis générations et frise.
- 3. Âge : la leçon disait « mes enfants (plus tard), moi, mes parents… » : elle supposait que l'élève aura des enfants et une famille complète ; reformulée de façon générale (« les enfants, les parents, les grands-parents… »).
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : la frise de sa propre vie est une activité du programme ; aucune donnée collectée (QCM), aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 30. `securite-ecrans-et-environnement-c2` — relue OK
- 1. Exactitude : 15 SAMU, 18 pompiers, 112, 119 enfance en danger ; tri (bac jaune, verre, compost) : justes.
- 2. Progression : se protéger, puis écrans et planète.
- 3. Âge : conseils de prudence en ligne adaptés.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : la notion enseigne justement à ne pas donner ses données ; aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 31. `singulier-pluriel-masculin-feminin-c2` — corrigée
- 1. Exactitude : les règles « -eau, -eu → x » et « -al → -aux » étaient présentées sans exception (bleus, pneus, bals, festivals) : nuancées par « la plupart des » ; féminins et accord sujet-verbe justes.
- 2. Progression : pluriel, puis féminin et accord du verbe.
- 3. Âge : l'exemple « un chat → une chatte » (double sens en argot) est remplacé par « un lion → une lionne ».
- 4. Exercices : une seule forme correcte par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 32. `solides-c2` — relue OK
- 1. Exactitude : cube (6 faces, 12 arêtes, 8 sommets), pavé, boule, cylindre, cône, pyramide à base carrée (5 faces) : justes.
- 2. Progression : solides du quotidien, puis faces, arêtes, sommets.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques ; indices « Pense à un dé », « Compte les coins ».
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 33. `soustraction-c2` — corrigée
- 1. Exactitude : 9 − 4 = 5, 15 − 8 = 7, 52 − 27 = 25, 24 − 9 = 15, 20 − 15 = 5 : justes.
- 2. Progression : enlever et chercher ce qui manque, puis soustraction posée.
- 3. Âge : adapté.
- 4. Exercices : deux indices donnaient la réponse : « Vérifie : 25 + 27 » (révèle 25) et « 24 − 4 = 20, puis 20 − 5 = 15 » (révèle 15) ; remplacés par des indices de méthode.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 34. `syllabes-et-mots-c2` — corrigée
- 1. Exactitude : syllabes (ba-na-ne, cha-peau, é-lé-phant), mots-outils ; « est » se prononce [ɛ] (è) dans la prononciation de référence et non [é] : corrigé.
- 2. Progression : découper en syllabes, puis mots-outils.
- 3. Âge : adapté au CP.
- 4. Exercices : réponses uniques.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 35. `symetrie-et-reperage-c2` — corrigée
- 1. Exactitude : axe de symétrie, même distance de l'axe, repérage par case (B3), bataille navale : justes.
- 2. Progression : symétrie, puis repérage.
- 3. Âge : adapté.
- 4. Exercices : la dernière question donnait la réponse entre parenthèses (« (C6) ») ; sans elle, « C4, C5 et une autre » admettait aussi C3 : reformulée « la case juste après C5 », une seule réponse (6).
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 36. `tableaux-et-algorithmes-c2` — corrigée
- 1. Exactitude : 8 + 6 + 10 = 24, 4 × 2 = 8, 3 + 4 = 7 ; « si on change l'ordre, on n'arrive pas au même endroit » était trop absolu (certains échanges ne changent rien) : nuancé en « le robot peut ne pas arriver au même endroit ».
- 2. Progression : lire un tableau, puis instructions et boucle.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques (l'inversion du défi change bien l'arrivée).
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée (vote fictif), aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 37. `tables-de-multiplication-c2` — corrigée
- 1. Exactitude : 3 × 5 = 15, 4 × 3 = 12, 5 × 6 = 30, 7 × 10 = 70, 4 × 6 = 24, 10 × 6 = 60, commutativité : justes.
- 2. Progression : sens de la multiplication, puis tables.
- 3. Âge : adapté.
- 4. Exercices : l'indice « Table de 5 : 5, 10, 15, 20, 25, 30 » se terminait par la réponse : remplacé par « Récite la table de 5 en comptant 6 nombres ».
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 38. `temps-des-verbes-c2` — relue OK
- 1. Exactitude : présent des verbes en -er, être, avoir, futur (je chanterai, nous irons), passé composé : justes.
- 2. Progression : passé/présent/futur, puis être, avoir et futur.
- 3. Âge : adapté.
- 4. Exercices : une seule forme correcte par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 39. `verbe-sujet-adjectif-c2` — relue OK
- 1. Exactitude : verbe (changer le temps), sujet (qui est-ce qui), adjectif et accord : justes.
- 2. Progression : verbe et sujet, puis adjectif.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 40. `vivre-ensemble-c2` — relue OK
- 1. Exactitude : règles de classe, politesse, émotions, gestion des conflits : conforme à l'EMC.
- 2. Progression : règles et respect, puis émotions et conflits.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : attitudes présentées comme règles de vie collective.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 41. `vocabulaire-et-dictionnaire-c2` — relue OK
- 1. Exactitude : ordre alphabétique (chat avant chien), contraires, synonymes, familles (lait, dent) : justes.
- 2. Progression : ordre alphabétique, puis contraires et familles.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 42. `accords-cm` — corrigée
- 1. Exactitude : accords dans le GN et sujet-verbe, participe passé avec être et avoir, sept noms en -ou : justes ; « -eau, -au, -eu → x » et « -al → -aux » sans exception : nuancés (des pneus, des bals, des festivals).
- 2. Progression : accords de base, puis pluriels et participe passé.
- 3. Âge : adapté.
- 4. Exercices : une seule forme correcte par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 43. `addition-soustraction-posees-cm` — relue OK
- 1. Exactitude : 478 + 256 = 734, 734 − 256 = 478 (méthode par compensation bien décrite), 1 000 − 457 = 543, 537 + 368 = 905, 1 250 + 478 + 256 = 1 984, 1 984 − 543 = 1 441 : refaits, justes.
- 2. Progression : colonne par colonne, puis soustraction posée et preuve.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques ; indices de méthode.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 44. `age-industriel-cm` — relue OK
- 1. Exactitude : machine à vapeur, charbon, exode rural, loi de 1841 sur le travail des enfants, lois de 1881 à 1892, syndicats légaux en 1884, tour Eiffel 1889 : justes.
- 2. Progression : machines et usines, puis ouvriers et progrès.
- 3. Âge : conditions de travail évoquées sobrement.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : faits historiques datés.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 45. `air-et-matiere-cm` — corrigée
- 1. Exactitude : 1 L d'air ≈ 1,2 g, air comprimé, pression : justes ; l'expérience « ballon dégonflé 5 g, gonflé 6 g » ne marche pas avec un ballon de baudruche (l'air qu'il contient est soutenu par l'air autour, la balance ne voit presque rien) : remplacée par un ballon de foot gonflé avec une pompe (air comprimé), où la différence se mesure.
- 2. Progression : l'air occupe de la place, puis masse et pression.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM ; le défi précise désormais le ballon de foot et la pompe.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 46. `algorithmes-programmation-cm` — relue OK
- 1. Exactitude : boucle (carré de côté 5, périmètre 20), condition, variable, débogage ; 3 + 2 = 5, 3 × 2 = 6 : justes.
- 2. Progression : recette et robot, puis boucles et conditions.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 47. `alimentation-digestion-cm` — relue OK
- 1. Exactitude : groupes d'aliments, trajet bouche → œsophage → estomac → intestin grêle (absorption) → gros intestin : justes.
- 2. Progression : alimentation, puis digestion.
- 3. Âge : adapté ; pas de discours culpabilisant.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : recommandations générales, sans marque.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 48. `anglais-gouts-et-actions-cm` — corrigée
- 1. Exactitude : I like / I don't like, Do you like… ? Yes, I do, 3e personne en -s : justes ; espace avant « ? » dans deux phrases anglaises (« apples ? », « bananas ? ») : supprimée, comme au lot 1.
- 2. Progression : goûts, puis présent simple.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : phrases modèles, aucune donnée collectée ; aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 49. `anglais-lieux-et-pays-cm` — corrigée
- 1. Exactitude : lieux, directions, nationalités, Royaume-Uni (4 nations, capitale London) : justes ; espace avant « ? » dans « Where is the library ? » et « Where is the bakery ? » : supprimée.
- 2. Progression : lieux et directions, puis pays.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 50. `anglais-se-presenter-cm` — corrigée
- 1. Exactitude : salutations, My name is, How are you, I'm ten (to be pour l'âge) : justes ; espace avant « ? » dans quatre phrases anglaises : supprimée.
- 2. Progression : premiers mots, puis parler de soi.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : « How old are you? », « Where are you from? » sont des phrases modèles, pas des questions posées à l'élève ; aucune donnée collectée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

#### Vérifications

- `npm run ci` lancé localement sur la tête de la pile (`relecture/2026-11-30-lot2b-4`, qui contient les parties 1 à 3 et la correction des couleurs primaires) : lint, build, contrôles et 1115 tests unitaires passent ; e2e : 1216 réussis, 1 ignoré, 1 échec `roadmap : acquis sourcés…` (« paragraphes limités à une largeur confortable », page `feuille-de-route.html`), qui échoue à l'identique sur `main` dans le même environnement local : sans rapport avec le catalogue
- `node scripts/ux-suivi.mjs --version=X.Y.Z` relancé après chaque commit catalogue (1.116.2 à 1.116.6 selon la partie), sur un commit présent sur GitHub
- Fusions successives des parties 1 à 4 simulées en local sur `main` : aucun conflit
- Aucune donnée personnelle collectée, aucun secret dans le code
- Pages HTML : aucun script ni ressource externe (seul l'espace de noms SVG `http://www.w3.org` apparaît), CSP à jour (`npm run build`)
- Textes d'interface dans `web/i18n/*.json` : sans objet
- `docs/actions-manuelles.md` : aucune action humaine nouvelle, hormis les décisions ci-dessus

#### Contrôle humain

Validation du CODEOWNER requise avant fusion. La CI « Grille de relecture » reste rouge tant que la case 7 (et, le cas échéant, les cases des points à trancher) n'est pas cochée par un humain après vérification.

### Lot 2, partie 3/4

#### Résumé / Summary

Lot 2 de la relecture pédagogique (relecture IA, 2026-11-30), partie 3/4 : notions 51 à 75 du lot de 100 (CM), de `anglais-vocabulaire-quotidien-cm` à `eps-jeux-collectifs-et-athletisme-cm`, dans l'ordre du suivi. Grille v1 (`docs/chantiers/validation-maquettes.md`) ; référence : programmes officiels de l'Éducation nationale (Éduscol, BO). Chaque notion a été lue en entier (`contenu.json`, `fiche.md`, `page.html`) et chaque calcul refait.

**PR empilée** : branche `relecture/2026-11-30-lot2b-3`, base `relecture/2026-11-30-lot2b-2` (partie 2/4), pour que le suivi UX (`docs/ux/suivi.json`) reste linéaire. À fusionner seulement après la partie 2/4 ; après cette fusion, changer la base de cette PR pour `main` (GitHub le fait automatiquement si la branche `relecture/2026-11-30-lot2b-2` est supprimée). Les fusions successives des parties 1 à 4 ont été simulées en local : aucun conflit.

- **17 notion(s) relue(s) sans modification** : `anglais-vocabulaire-quotidien-cm`, `arts-formes-et-composition-cm`, `biodiversite-et-chaines-cm`, `calcul-avec-decimaux-cm`, `cercle-compas-cm`, `communiquer-numerique-cm`, `conjugaison-cm`, `developpement-vegetaux-cm`, `devise-republique-cm`, `discours-rapporte-cm`, `division-euclidienne-cm`, `droits-de-l-enfant-cm`, `durees-et-horaires-cm`, `echelle-et-plans-cm`, `ecrire-un-recit-cm`, `energie-et-sources-cm`, `eps-jeux-collectifs-et-athletisme-cm`
- **7 notion(s) corrigée(s)** (version de patch +1, `page.html` régénérés par `npm run build`) : `angles-cm`, `arts-couleurs-cm`, `calcul-mental-cm`, `citoyen-et-engagement-cm`, `clovis-charlemagne-cm`, `droites-cm`, `electricite-circuits-cm`
- **1 notion(s) à trancher par le mainteneur** : `classification-du-vivant-cm`
- Suivi UX régénéré (`node scripts/ux-suivi.mjs --version=1.116.5`) comme l'exige le test e2e, car des notions changent de version.

Aucun champ `relue` / `relue-version` / `relue-grille` n'est ajouté aux `fiche.md` : la grille v1 prévoit une relecture humaine, et le bouton de confirmation humaine est fait pour ça.

#### Type

- Maquette (catalogue) — correction de notions existantes (pas d'issue `maquette-manquante`)
- Moteur (Worker, chat, gabarit, CI)
- Documentation / chantier / décision

#### Décision de le mainteneur : couleurs primaires

**Décision de le mainteneur (2026-11-30)** : Éduscol, source officielle nationale, fait référence ; les couleurs primaires enseignées sont le magenta, le cyan et le jaune. Source vérifiée : Éduscol, « Lexique pour les arts plastiques : les éléments du langage plastique », cycles 2, 3, 4, mars 2016, rubrique « Couleur » : « En peinture, on incitera les élèves à explorer les mélanges, en prêtant attention à ceux réalisés à partir des couleurs primaires (magenta, cyan et jaune primaire). » (PDF sur eduscol.education.gouv.fr, page « Ressources d'accompagnement des enseignements en arts plastiques aux cycles 2 et 3 »). Les mélanges indiqués (magenta + jaune = rouge, cyan + jaune = vert, magenta + cyan = bleu violet) relèvent du mélange soustractif des pigments ; la ressource Éduscol ne les détaille pas.

`arts-couleurs-cm` passe donc de « à trancher » à « corrigée » (version 1.0.3 → 1.0.4). La même décision s'applique à `arts-couleurs-et-formes-c2` (cycle 2, lot 1), corrigée dans la partie 1/4.

#### Corrections apportées

| Notion | Où | Correction | Pourquoi |
|---|---|---|---|
| `angles-cm` | Paragraphe « l'angle de la porte » | « À moitié ouverte, l'angle est droit » → « Quand la porte fait avec le mur un coin comme celui d'une feuille, l'angle est droit » | « À moitié ouverte » ne donne pas forcément 90° |
| `angles-cm` | Exemple | « Pointe d'un toit : angle aigu » → « Pointe d'une part de pizza : angle aigu » | Beaucoup de toits ont un angle obtus |
| `arts-couleurs-cm` | Exercice 3 | choix « de l'eau seulement » → « de la colle » | Ajouter de l'eau éclaircit aussi : deux réponses défendables |
| `arts-couleurs-cm` | Paragraphe « Intuition : le mélange », exemple et « À retenir » | primaires « jaune, rouge, bleu » (et « on ne peut pas les fabriquer en mélangeant d'autres couleurs ») → « magenta, cyan, jaune », avec les mélanges magenta + jaune = rouge, cyan + jaune = vert, magenta + cyan = bleu violet et l'orange (beaucoup de jaune + un peu de magenta) | Décision de le mainteneur : Éduscol fait référence (lexique arts plastiques, rubrique « Couleur ») |
| `arts-couleurs-cm` | Paragraphe « Chaud, froid et contrastes » | complémentaires « rouge/vert, bleu/orange, jaune/violet » → « magenta et vert, cyan et rouge, jaune et bleu violet » (chaque primaire a pour complémentaire le mélange des deux autres) | Cohérence avec les primaires magenta, cyan, jaune |
| `arts-couleurs-cm` | Exercice 1 | « complémentaire du rouge ? » → « complémentaire du magenta ? » (le cyan / le jaune / le vert / le bleu violet ; réponse : le vert) | Cohérence avec les primaires magenta, cyan, jaune |
| `arts-couleurs-cm` | Défi | tubes « jaune, rouge, bleu » → « magenta, cyan, jaune » ; herbe verte = cyan + jaune ; ciel orangé = beaucoup de jaune + un peu de magenta | Cohérence avec les primaires magenta, cyan, jaune |
| `calcul-mental-cm` | Indice du défi, exercice 2 | « Complète à 20 : 13 + 7 = 20. » → « Complète 13 jusqu'à 20. » | L'indice donnait la réponse (7) |
| `citoyen-et-engagement-cm` | Paragraphe « Voter et décider ensemble » | « Les citoyens majeurs élisent le maire (commune) » → « élisent les conseillers municipaux (qui choisissent ensuite le maire) » | Le maire est élu par le conseil municipal ; la leçon contredisait l'exercice 1 |
| `clovis-charlemagne-cm` | Indice de l'exercice 2 | « Fin du VIIIe siècle, début du IXe. » → « À la toute fin du VIIIe siècle. » | 800 est la dernière année du VIIIe siècle |
| `droites-cm` | Paragraphe « les rails et les carrefours » | « Deux rues qui se croisent en carrefour en T forment un angle droit » → « Deux rues qui se croisent en formant un angle droit sont perpendiculaires » | Un carrefour en T n'est pas forcément à angle droit |
| `droites-cm` | Exercice 3 | choix « Le pistolet » → « La gomme » | Choix inutilement évocateur d'une arme pour un public mineur |
| `electricite-circuits-cm` | Paragraphe « Conducteurs, isolants et sécurité » | « Les piles de quelques volts sont sans danger. » → « En classe, on fait les expériences seulement avec des piles de quelques volts, qui ne présentent pas de risque d'électrocution. » | Message de sécurité trop absolu pour des enfants |

#### Points à trancher par le mainteneur (non corrigés)

- Groupe « invertébrés » (`classification-du-vivant-cm`) : la notion classe par l'absence de colonne vertébrale, ce que les ressources de cycle 3 déconseillent (on classe par attributs partagés) ; il faut décider de garder ce vocabulaire courant ou de reprendre la notion en groupes emboîtés (vertébrés, arthropodes, mollusques…).

#### Relecture pédagogique


- 1. Exactitude : définitions, formules, chiffres et corrigés justes
- 2. Progression : niveaux du plus intuitif au plus formel, cohérents avec la fiche
- 3. Adaptation à l'âge : vocabulaire expliqué, aucun contenu inadapté à un mineur
- 4. Exercices : une seule bonne réponse, indices utiles qui ne donnent pas la réponse
- 5. Neutralité et sources : faits distingués des opinions, sources citées quand c'est utile
- 6. Données personnelles : aucune question personnelle, aucun lien externe
- 7. Aperçu de la PR (Cloudflare Pages) ouvert sur téléphone et sur ordinateur

**Critère 1 non coché** : `classification-du-vivant-cm` (voir « Points à trancher »).
**Critère 4 non coché** : `classification-du-vivant-cm` (voir « Points à trancher »).
**Critère 7 non coché** : l'aperçu Cloudflare Pages charge les notions depuis l'API de prod (`web/config.json`, `apiUrl`) : il ne montre pas les changements de cette branche. Case laissée décochée.

#### Détail de la relecture par notion

Cases cochées seulement si le critère a été vérifié (contenu lu en entier, calculs refaits). Le critère 7 n'est coché nulle part (voir plus haut).

##### 51. `anglais-vocabulaire-quotidien-cm` — relue OK
- 1. Exactitude : couleurs, nombres 1 à 20, famille, jours (majuscule), place de l'adjectif, seven + three = 10 : justes.
- 2. Progression : mots courants, puis jours et nombres.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : exemples « I have two sisters », « My mother is a teacher » : phrases modèles, aucune question sur la famille de l'élève ; aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 52. `angles-cm` — corrigée
- 1. Exactitude : aigu, droit (90°), obtus, plat (180°), rapporteur, équerre ; 120° obtus, quart de tour 90°, demi-tour 180° : justes ; « à moitié ouverte, l'angle est droit » dépend de la porte (imprécis) et « pointe d'un toit : angle aigu » est souvent faux (beaucoup de toits ont un angle obtus) : corrigés.
- 2. Progression : angle de la porte, puis mesure et tracé.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques ; indices de méthode.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 53. `arts-couleurs-cm` — corrigée
- 1. Exactitude : **corrigée sur décision de le mainteneur** (Éduscol fait référence) : la notion enseignait les primaires jaune, rouge, bleu ; elle enseigne désormais magenta, cyan et jaune, comme le lexique Éduscol « Lexique pour les arts plastiques : les éléments du langage plastique » (cycles 2, 3, 4, mars 2016, rubrique « Couleur »). Mélanges (magenta + jaune = rouge, cyan + jaune = vert, magenta + cyan = bleu violet, beaucoup de jaune + un peu de magenta = orange) et complémentaires (magenta/vert, cyan/rouge, jaune/bleu violet) refaits ; couleurs chaudes et froides, matières et outils : justes.
- 2. Progression : mélanges, puis contrastes, puis matières et gestes.
- 3. Âge : adapté ; la leçon explique qu'on dit souvent « rouge » et « bleu » au quotidien, et décrit le magenta (un rose vif) et le cyan (un bleu clair).
- 4. Exercices : exercice « Pour éclaircir une couleur, on ajoute… » : le choix « de l'eau seulement » était défendable ; remplacé par « de la colle ». Exercice 1 et défi réécrits avec les primaires magenta, cyan, jaune : une seule bonne réponse à chaque fois.
- 5. Neutralité : la décision s'appuie sur la ressource Éduscol citée au critère 1.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 54. `arts-formes-et-composition-cm` — relue OK
- 1. Exactitude : plans, lignes, formes géométriques et organiques, perspective et point de fuite ; Léonard (Joconde), Monet (nymphéas, impressionnisme), Picasso (cubisme), Van Gogh (touches épaisses) : justes.
- 2. Progression : lire une œuvre, puis perspective et artistes (CM2).
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : lectures des lignes (calme, mouvement) présentées comme des conventions d'analyse.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 55. `biodiversite-et-chaines-cm` — relue OK
- 1. Exactitude : chaîne alimentaire (la flèche = « est mangé par »), producteurs, décomposeurs, pollinisation : justes ; algue → têtard → grenouille acceptable (les grenouilles mangent parfois des têtards).
- 2. Progression : qui mange qui, puis biodiversité et protection.
- 3. Âge : adapté.
- 4. Exercices : une seule chaîne correcte parmi les choix.
- 5. Neutralité : protection de la biodiversité présentée sans militantisme.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 56. `calcul-avec-decimaux-cm` — relue OK
- 1. Exactitude : 3,45 + 2,80 = 6,25 ; 10 − 3,45 = 6,55 ; 3,4 × 5 = 17 ; 7,5 ÷ 3 = 2,5 ; 2,40 + 1,15 = 3,55 ; 5 − 3,55 = 1,45 : refaits, justes.
- 2. Progression : addition et soustraction, puis multiplication et division (CM2).
- 3. Âge : adapté.
- 4. Exercices : réponses uniques ; indices de méthode.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 57. `calcul-mental-cm` — corrigée
- 1. Exactitude : 98 + 37 = 135, 48 × 25 = 1 200, 7 × 14 = 98, 36 × 5 = 180, 640 + 360 = 1 000, 4 × 1,25 = 5, 20 − 13 = 7 : justes.
- 2. Progression : astuces, puis stratégies.
- 3. Âge : adapté.
- 4. Exercices : l'indice « Complète à 20 : 13 + 7 = 20 » donnait la réponse (7) : remplacé par « Complète 13 jusqu'à 20 ».
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 58. `cercle-compas-cm` — relue OK
- 1. Exactitude : rayon, diamètre = 2 rayons, disque, compas, construction du triangle 5-4-3 ; 6 cm, 5 cm, 12 cm, 3 cm : justes.
- 2. Progression : la roue, puis le compas.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 59. `citoyen-et-engagement-cm` — corrigée
- 1. Exactitude : délégué, conseil d'élèves, vote secret, députés, président au suffrage direct : justes ; la leçon disait que les citoyens élisent « le maire », alors que le maire est élu par le conseil municipal (l'exercice 1 de la même notion le dit) : corrigé.
- 2. Progression : s'engager à son niveau, puis voter.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM ; 14 + 11 = 25.
- 5. Neutralité : engagement présenté sans parti pris.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 60. `classification-du-vivant-cm` — à trancher par le mainteneur
- 1. Exactitude : **à trancher** : la notion oppose « vertébrés » et « invertébrés » et définit les invertébrés par une absence ; les ressources pédagogiques de cycle 3 (par exemple le module de formation « Présentation de la classification du vivant » de la circonscription d'Épinay, académie de Créteil, et le guide « Sciences et technologie au cycle 3 » de l'académie de Rennes) rappellent qu'on ne regroupe pas selon un caractère absent et que « invertébrés » n'est pas un groupe de la classification actuelle. Faits ponctuels (mammifère, insecte = 6 pattes, araignée = 8 pattes, reptile) justes.
- 2. Progression : caractères visibles, puis clés de détermination.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM, mais l'exercice « Un escargot est un… invertébré » et le défi « invertébré (arachnide) » reposent sur le groupe en question.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 61. `clovis-charlemagne-cm` — corrigée
- 1. Exactitude : chute de Rome 476, baptême de Clovis vers 496 à Reims, mort en 511, Charlemagne roi en 768, couronné le 25 décembre 800 par Léon III, missi dominici, mort en 814 : justes ; l'indice « Fin du VIIIe siècle, début du IXe » était inexact (800 appartient au VIIIe siècle) : corrigé.
- 2. Progression : Clovis, puis Charlemagne.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques.
- 5. Neutralité : faits historiques datés.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 62. `communiquer-numerique-cm` — relue OK
- 1. Exactitude : Internet, câbles sous-marins, satellites, fracture numérique : justes.
- 2. Progression : un monde connecté, puis inégalités et bon usage.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : la notion enseigne à protéger ses informations ; aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 63. `conjugaison-cm` — relue OK
- 1. Exactitude : présent, imparfait (radical de « nous » + terminaisons), futur, passé composé, plus-que-parfait, impératif, passé simple ; trois groupes : justes.
- 2. Progression : temps usuels, puis temps simples et composés.
- 3. Âge : adapté.
- 4. Exercices : une seule forme correcte par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : « Le récit de vacances » : phrases à compléter, aucune donnée sur l'élève ; aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 64. `developpement-vegetaux-cm` — relue OK
- 1. Exactitude : germination (eau, chaleur, air), photosynthèse, pollinisation, fécondation, fruit et graines : justes.
- 2. Progression : de la graine à la plante, puis fleur, fruit, graine.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 65. `devise-republique-cm` — relue OK
- 1. Exactitude : drapeau, Marseillaise (1792), Marianne, 14 juillet (prise de la Bastille 1789, fête de la Fédération 1790), devise : justes.
- 2. Progression : symboles, puis sens des mots.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : valeurs républicaines présentées comme telles.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 66. `discours-rapporte-cm` — relue OK
- 1. Exactitude : direct et indirect (« Paul dit qu'il a faim »), répliques, didascalies : justes.
- 2. Progression : discours rapporté, puis théâtre.
- 3. Âge : adapté.
- 4. Exercices : une seule forme correcte par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 67. `division-euclidienne-cm` — relue OK
- 1. Exactitude : 17 = 5 × 3 + 2, 857 = 4 × 214 + 1, 47 = 6 × 7 + 5, 83 = 9 × 9 + 2 (10 minibus) : refaits, justes ; reste < diviseur.
- 2. Progression : partager, puis division posée.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques ; indices de méthode.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 68. `droites-cm` — corrigée
- 1. Exactitude : parallèles, perpendiculaires, droite/demi-droite/segment, tracés à l'équerre, propriétés : justes ; « deux rues qui se croisent en carrefour en T forment un angle droit » n'est pas toujours vrai : reformulé.
- 2. Progression : rails et carrefours, puis tracés.
- 3. Âge : le choix « Le pistolet » est remplacé par « La gomme » (objet scolaire).
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 69. `droits-de-l-enfant-cm` — relue OK
- 1. Exactitude : CIDE adoptée le 20 novembre 1989, ratifiée par la France en 1990, UNICEF, Défenseur des droits, 119 : justes.
- 2. Progression : droits, puis réalité et protection.
- 3. Âge : situations difficiles évoquées sobrement.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : faits ; organisations citées sans lien.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 70. `durees-et-horaires-cm` — relue OK
- 1. Exactitude : 1 h 45 = 105 min, 14 h 35 → 17 h 10 = 2 h 35 = 155 min, 1 h 45 + 2 h 30 = 4 h 15, 8 h 30 → 11 h 45 = 195 min, 195 − 15 = 180 : justes.
- 2. Progression : horloge, puis calculer et additionner des durées.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 71. `echelle-et-plans-cm` — relue OK
- 1. Exactitude : échelle 1/100, 1 cm pour 10 m → 50 m, 100 ÷ 20 = 5 cm, 1/1 000 (6 cm = 60 m, 200 m = 20 cm), 6 × 5 = 30 m, 40 ÷ 5 = 8 cm, angles conservés : justes.
- 2. Progression : réduction, puis calculs avec l'échelle (CM2).
- 3. Âge : adapté.
- 4. Exercices : réponses uniques.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 72. `ecrire-un-recit-cm` — relue OK
- 1. Exactitude : schéma narratif, narrateur, ponctuation du dialogue, temps du récit : justes.
- 2. Progression : étapes du récit, puis dialogues et enrichissement.
- 3. Âge : exemples tirés de contes et d'histoires de pirates, sans violence.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 73. `electricite-circuits-cm` — corrigée
- 1. Exactitude : circuit fermé/ouvert, conducteurs (cuivre, fer, aluminium), isolants, secteur 230 V dangereux : justes ; « Les piles de quelques volts sont sans danger » était trop général (une pile bouton avalée est dangereuse) : reformulé (pas de risque d'électrocution, expériences en classe).
- 2. Progression : allumer une ampoule, puis conducteurs, isolants et sécurité.
- 3. Âge : consignes de sécurité adaptées.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 74. `energie-et-sources-cm` — relue OK
- 1. Exactitude : formes et sources d'énergie, renouvelables et fossiles, CO₂, uranium non renouvelable : justes.
- 2. Progression : sources, puis renouvelables ou non.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : gestes d'économie présentés sans culpabiliser.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 75. `eps-jeux-collectifs-et-athletisme-cm` — relue OK
- 1. Exactitude : jeux collectifs, fair-play, trois familles de l'athlétisme (courir, sauter, lancer), nages, sécurité aquatique : justes.
- 2. Progression : jouer ensemble, puis athlétisme et natation.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

#### Vérifications

- `npm run ci` lancé localement sur la tête de la pile (`relecture/2026-11-30-lot2b-4`, qui contient les parties 1 à 3 et la correction des couleurs primaires) : lint, build, contrôles et 1115 tests unitaires passent ; e2e : 1216 réussis, 1 ignoré, 1 échec `roadmap : acquis sourcés…` (« paragraphes limités à une largeur confortable », page `feuille-de-route.html`), qui échoue à l'identique sur `main` dans le même environnement local : sans rapport avec le catalogue
- `node scripts/ux-suivi.mjs --version=X.Y.Z` relancé après chaque commit catalogue (1.116.2 à 1.116.6 selon la partie), sur un commit présent sur GitHub
- Fusions successives des parties 1 à 4 simulées en local sur `main` : aucun conflit
- Aucune donnée personnelle collectée, aucun secret dans le code
- Pages HTML : aucun script ni ressource externe (seul l'espace de noms SVG `http://www.w3.org` apparaît), CSP à jour (`npm run build`)
- Textes d'interface dans `web/i18n/*.json` : sans objet
- `docs/actions-manuelles.md` : aucune action humaine nouvelle, hormis les décisions ci-dessus

#### Contrôle humain

Validation du CODEOWNER requise avant fusion. La CI « Grille de relecture » reste rouge tant que la case 7 (et, le cas échéant, les cases des points à trancher) n'est pas cochée par un humain après vérification.

### Lot 2, partie 4/4

#### Résumé / Summary

Lot 2 de la relecture pédagogique (relecture IA, 2026-11-30), partie 4/4 : notions 76 à 100 du lot de 100 (CM), de `eps-sante-et-echauffement-cm` à `materiaux-et-recyclage-cm`, dans l'ordre du suivi. Grille v1 (`docs/chantiers/validation-maquettes.md`) ; référence : programmes officiels de l'Éducation nationale (Éduscol, BO). Chaque notion a été lue en entier (`contenu.json`, `fiche.md`, `page.html`) et chaque calcul refait.

**PR empilée** : branche `relecture/2026-11-30-lot2b-4`, base `relecture/2026-11-30-lot2b-3` (partie 3/4), pour que le suivi UX (`docs/ux/suivi.json`) reste linéaire. À fusionner seulement après la partie 3/4 ; après cette fusion, changer la base de cette PR pour `main` (GitHub le fait automatiquement si la branche `relecture/2026-11-30-lot2b-3` est supprimée). Les fusions successives des parties 1 à 4 ont été simulées en local : aucun conflit.

- **14 notion(s) relue(s) sans modification** : `fonctions-dans-la-phrase-cm`, `formation-des-mots-cm`, `fractions-cm`, `france-europe-monde-cm`, `francois-ier-cm`, `gaulois-gallo-romains-cm`, `laicite-et-liberte-cm`, `lecture-comprehension-cm`, `lire-une-carte-cm`, `longueurs-masses-contenances-cm`, `louis-ix-cm`, `louis-xiv-cm`, `lumiere-et-ombres-cm`, `materiaux-et-recyclage-cm`
- **11 notion(s) corrigée(s)** (version de patch +1, `page.html` régénérés par `npm run build`) : `eps-sante-et-echauffement-cm`, `etats-et-changements-cm`, `evolution-et-fossiles-cm`, `fractions-operations-cm`, `france-europe-depuis-1945-cm`, `grands-nombres-cm`, `groupe-nominal-cm`, `guerres-mondiales-cm`, `habiter-ville-campagne-cm`, `henri-iv-cm`, `homophones-cm`
- **0 notion(s) à trancher par le mainteneur**
- Suivi UX régénéré (`node scripts/ux-suivi.mjs --version=1.116.6`) comme l'exige le test e2e, car des notions changent de version.

Aucun champ `relue` / `relue-version` / `relue-grille` n'est ajouté aux `fiche.md` : la grille v1 prévoit une relecture humaine, et le bouton de confirmation humaine est fait pour ça.

#### Type

- Maquette (catalogue) — correction de notions existantes (pas d'issue `maquette-manquante`)
- Moteur (Worker, chat, gabarit, CI)
- Documentation / chantier / décision

#### Corrections apportées

| Notion | Où | Correction | Pourquoi |
|---|---|---|---|
| `eps-sante-et-echauffement-cm` | Indice de l'exercice 2 | « Environ une heure. » → « Relis la recommandation de l'OMS dans la leçon. » | L'indice donnait la réponse (60) |
| `etats-et-changements-cm` | Indice de l'exercice 1 | « C'est la température de la vapeur. » → « Relis le passage sur l'ébullition dans la leçon. » | Indice inexact |
| `evolution-et-fossiles-cm` | Exemple | « Un ammonite » → « Une ammonite » | Ammonite est féminin |
| `evolution-et-fossiles-cm` | Défi, exercice 1 | « Le dégager doucement et noter où tu l'as trouvé » → « Noter où tu l'as trouvé et prévenir un adulte avant de le dégager » (et correction associée) | Sécurité d'un enfant au pied d'une falaise ; une découverte se signale à un adulte |
| `fractions-operations-cm` | Indice de l'exercice 2 | « 3/4 = 75/100. » → « Cherche une fraction égale à 3/4 avec 100 au dénominateur. » | L'indice donnait la réponse |
| `fractions-operations-cm` | Indice du défi, exercice 2 | « Un quart = 25 centièmes. » → « Pense à 4 × 25 = 100. » | L'indice donnait la réponse |
| `france-europe-depuis-1945-cm` | Exemple | « 2002 : l'euro devient la monnaie de nombreux pays » → « 2002 : les pièces et les billets en euros arrivent dans de nombreux pays » | L'euro existe depuis 1999 ; 2002 marque l'arrivée des pièces et billets |
| `grands-nombres-cm` | Paragraphe « Valeur des chiffres » | « le chiffre 5 est le chiffre des dizaines de millions : 50 000 000 » → « le chiffre 4 est le chiffre des dizaines de millions : 40 000 000 » | Erreur de rang : 5 est le chiffre des millions |
| `groupe-nominal-cm` | Défi, exercice 1 | « Quel GN est le plus précis ? » → « Quel GN contient à la fois un adjectif, un complément du nom et une proposition relative ? » | Question subjective : plusieurs réponses défendables |
| `guerres-mondiales-cm` | Paragraphe « 1939-1945 » | « la France est libérée en 1944 » → « la France est en grande partie libérée en 1944 » | Certaines poches ne sont libérées qu'en 1945 |
| `habiter-ville-campagne-cm` | Défi, exercice 2 | « tous les cinq minutes » → « toutes les cinq minutes » | Accord |
| `henri-iv-cm` | Paragraphe « des Français divisés » | « protestant devenu catholique, devient roi » → « alors protestant, devient roi ; il se convertit au catholicisme en 1593 » | Chronologie : conversion en 1593, après l'accession au trône |
| `homophones-cm` | À retenir du niveau 2 | « On remplace par un mot de la même famille pour tester » → « On remplace par un autre mot ou un autre temps pour tester » | Les tests ne passent pas par un mot de la même famille |

#### Relecture pédagogique


- 1. Exactitude : définitions, formules, chiffres et corrigés justes
- 2. Progression : niveaux du plus intuitif au plus formel, cohérents avec la fiche
- 3. Adaptation à l'âge : vocabulaire expliqué, aucun contenu inadapté à un mineur
- 4. Exercices : une seule bonne réponse, indices utiles qui ne donnent pas la réponse
- 5. Neutralité et sources : faits distingués des opinions, sources citées quand c'est utile
- 6. Données personnelles : aucune question personnelle, aucun lien externe
- 7. Aperçu de la PR (Cloudflare Pages) ouvert sur téléphone et sur ordinateur

**Critère 7 non coché** : l'aperçu Cloudflare Pages charge les notions depuis l'API de prod (`web/config.json`, `apiUrl`) : il ne montre pas les changements de cette branche. Case laissée décochée.

#### Détail de la relecture par notion

Cases cochées seulement si le critère a été vérifié (contenu lu en entier, calculs refaits). Le critère 7 n'est coché nulle part (voir plus haut).

##### 76. `eps-sante-et-echauffement-cm` — corrigée
- 1. Exactitude : échauffement, hydratation, récupération, recommandation de l'OMS (au moins 60 minutes d'activité par jour en moyenne pour les 5-17 ans), pouls : justes.
- 2. Progression : préparer son corps, puis santé et récupération.
- 3. Âge : adapté ; « en cas de douleur forte, on arrête et on prévient un adulte ».
- 4. Exercices : l'indice « Environ une heure » donnait la réponse (60 min) : remplacé par « Relis la recommandation de l'OMS dans la leçon ».
- 5. Neutralité : source (OMS) citée dans la leçon.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 77. `etats-et-changements-cm` — corrigée
- 1. Exactitude : fusion à 0 °C, ébullition à 100 °C au niveau de la mer, noms des changements d'état, cycle de l'eau, conservation de la masse : justes ; l'indice « C'est la température de la vapeur » était faux (la vapeur d'eau existe à d'autres températures) : remplacé.
- 2. Progression : glace, eau, vapeur, puis changements d'état et masse.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 78. `evolution-et-fossiles-cm` — corrigée
- 1. Exactitude : fossiles, extinction des dinosaures non aviens il y a environ 66 millions d'années, oiseaux descendants de dinosaures, paléontologues : justes ; « Un ammonite » → « Une ammonite » (nom féminin).
- 2. Progression : traces du passé, puis espèces qui apparaissent et disparaissent (CM2).
- 3. Âge : la bonne réponse du défi invitait l'enfant à dégager seul un os dans une falaise : remplacée par « Noter où tu l'as trouvé et prévenir un adulte avant de le dégager » (sécurité, et une découverte se signale).
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : évolution présentée comme un fait scientifique.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 79. `fonctions-dans-la-phrase-cm` — relue OK
- 1. Exactitude : sujet, COD, COI, compléments circonstanciels (déplaçables, supprimables), attribut du sujet, complément du nom : justes.
- 2. Progression : qui fait quoi, puis fonctions du cycle 3.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 80. `formation-des-mots-cm` — relue OK
- 1. Exactitude : préfixes, suffixes, radical, dérivés et composés, im- devant p, famille de « terre » : justes.
- 2. Progression : briques des mots, puis dérivés et composés.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 81. `fractions-cm` — relue OK
- 1. Exactitude : 3/4 de 20 = 15, 2/5 de 30 = 12, 5/8 > 3/8, 5/4 = 1 + 1/4, 3/4 de 24 = 18, 24 − 18 = 6 : justes.
- 2. Progression : partager, puis droite graduée et fraction d'une quantité.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques ; indices de méthode.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 82. `fractions-operations-cm` — corrigée
- 1. Exactitude : 3/8 + 2/8 = 5/8, 7/10 = 0,7, 35/100 = 0,35, 3/2 = 1,5, 3/4 = 0,75, 7/4 = 1 + 3/4, 1/4 + 2/4 + 1/4 = 4/4 : justes.
- 2. Progression : réunir des parts, puis fractions décimales (CM2).
- 3. Âge : adapté.
- 4. Exercices : deux indices donnaient pratiquement la réponse (« 3/4 = 75/100 », « Un quart = 25 centièmes ») : remplacés par « Cherche une fraction égale à 3/4 avec 100 au dénominateur » et « Pense à 4 × 25 = 100 ».
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 83. `france-europe-depuis-1945-cm` — corrigée
- 1. Exactitude : traité de Rome 1957 (six pays), Maastricht 1992, Ve République 1958, élection du président au suffrage direct depuis 1962, 27 États, drapeau européen : justes ; « 2002 : l'euro devient la monnaie » est précisé (l'euro existe depuis 1999 ; 2002 = pièces et billets).
- 2. Progression : construction européenne, puis Ve République.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : faits institutionnels, sans opinion.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 84. `france-europe-monde-cm` — relue OK
- 1. Exactitude : France métropolitaine et ses voisins (liste complète), outre-mer, UE à 27, Schengen, 13 régions métropolitaines + 5 d'outre-mer, 101 départements : justes.
- 2. Progression : France sur plusieurs continents, puis Union européenne.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : faits.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 85. `francois-ier-cm` — relue OK
- 1. Exactitude : règne 1515-1547, Marignan, Léonard de Vinci à Amboise, Chambord, Gutenberg vers 1450, ordonnance de Villers-Cotterêts (1539), Collège de France (1530) : justes.
- 2. Progression : Renaissance, puis le roi et la langue française.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : faits historiques.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 86. `gaulois-gallo-romains-cm` — relue OK
- 1. Exactitude : peuples celtes, oppida, guerre des Gaules (58-51 av. J.-C.), Alésia (52 av. J.-C.), Lugdunum, pont du Gard : justes ; la notion corrige elle-même le cliché du village unique.
- 2. Progression : Gaulois, puis conquête et romanisation.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sources romaines signalées (« ce sont les Romains qui les décrivent »).
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 87. `grands-nombres-cm` — corrigée
- 1. Exactitude : **erreur corrigée** : dans 345 678 912, le chiffre des dizaines de millions est 4 (40 000 000), pas 5 (le 5 est le chiffre des millions). Le reste est juste : lecture par classes, 4 305 020 décomposé, 8 450 000 > 8 405 000, centaines de mille de 7 862 541 = 8, 52 milliers, 9 870 000, 38 500 (3 dizaines de mille).
- 2. Progression : classes, puis valeur des chiffres et comparaison.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques ; indices de méthode.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 88. `groupe-nominal-cm` — corrigée
- 1. Exactitude : GN, adjectif épithète, complément du nom, proposition relative : justes.
- 2. Progression : enrichir, puis expansions du nom.
- 3. Âge : adapté.
- 4. Exercices : « Quel GN est le plus précis ? » était subjectif (plusieurs choix sont précis) : reformulé « Quel GN contient à la fois un adjectif, un complément du nom et une proposition relative ? », une seule réponse.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 89. `guerres-mondiales-cm` — corrigée
- 1. Exactitude : Sarajevo, poilus, Verdun 1916, armistice du 11 novembre 1918, environ 1,4 million de soldats français morts, Vichy, appel du 18 juin 1940, Shoah (6 millions de Juifs), 6 juin 1944, 8 mai 1945 : justes ; « la France est libérée en 1944 » nuancé en « en grande partie » (des poches comme Lorient ou Dunkerque le sont en 1945).
- 2. Progression : 1914-1918, puis 1939-1945.
- 3. Âge : sujets graves traités sobrement, sans image choquante.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : faits historiques ; devoir de mémoire présenté comme tel.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 90. `habiter-ville-campagne-cm` — corrigée
- 1. Exactitude : ville et campagne, densité (3 000 ÷ 10 = 300 hab./km²), Paris plus de 20 000 hab./km², environ 8 habitants sur 10 en ville (ordre de grandeur courant, qui dépend de la définition de la ville) : justes.
- 2. Progression : manières d'habiter, puis densité et services.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM ; faute d'accord « un métro tous les cinq minutes » corrigée.
- 5. Neutralité : avantages des deux modes de vie présentés sans hiérarchie ; le budget est cité.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 91. `henri-iv-cm` — corrigée
- 1. Exactitude : guerres de religion, Saint-Barthélemy 1572, édit de Nantes 1598, Sully, assassinat par Ravaillac en 1610 : justes ; « En 1589, Henri IV, protestant devenu catholique, devient roi » était inexact : il devient roi en 1589 alors qu'il est protestant et se convertit en 1593.
- 2. Progression : Français divisés, puis édit de Nantes.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : religions présentées à égalité.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 92. `homophones-cm` — corrigée
- 1. Exactitude : a/à, et/est, on/ont, son/sont, ou/où, ces/ses, c'est/s'est, ce/se : tests justes ; le « À retenir » final (« On remplace par un mot de la même famille ») contredisait la méthode : corrigé.
- 2. Progression : test de remplacement, puis paires à connaître.
- 3. Âge : adapté.
- 4. Exercices : une seule forme correcte par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 93. `laicite-et-liberte-cm` — relue OK
- 1. Exactitude : laïcité, liberté de conscience et d'expression et leurs limites légales, loi de 1905 (9 décembre), loi de 2004, Charte de la laïcité à l'école : justes.
- 2. Progression : vivre ensemble, puis liberté d'expression (CM2).
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : croyances présentées à égalité, sans jugement.
- 6. Données personnelles : aucune question sur la religion de l'élève ; aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 94. `lecture-comprehension-cm` — relue OK
- 1. Exactitude : explicite, inférence, résumé, substituts (« Il » = Léo, « y » = le coffre) : justes.
- 2. Progression : lire comme un détective, puis résumer et justifier.
- 3. Âge : adapté.
- 4. Exercices : une seule réponse défendable par question.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 95. `lire-une-carte-cm` — relue OK
- 1. Exactitude : titre, légende, échelle, orientation, points cardinaux, équateur, méridien de Greenwich, latitude et longitude ; orientation par le lever du soleil ; 10 + 5 = 15 : justes.
- 2. Progression : lire une carte, puis repères.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 96. `longueurs-masses-contenances-cm` — relue OK
- 1. Exactitude : préfixes kilo-, centi-, milli- ; 2,5 km = 2 500 m, 3 kg 250 g = 3 250 g, 4,3 m = 430 cm, 650 + 1 200 = 1 850 g, 75 cL = 750 mL : justes.
- 2. Progression : unités du quotidien, puis tableau de conversion.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques ; indices de méthode.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 97. `louis-ix-cm` — relue OK
- 1. Exactitude : règne 1226-1270, Blanche de Castille, Sainte-Chapelle, 7e et 8e croisades, mort à Tunis en 1270, canonisé en 1297, société d'ordres, cathédrales gothiques : justes.
- 2. Progression : un roi juste, puis la société du XIIIe siècle.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : piété du roi présentée comme un trait historique, sans prosélytisme.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 98. `louis-xiv-cm` — relue OK
- 1. Exactitude : roi en 1643 à 4 ans, gouverne seul en 1661 (mort de Mazarin), règne jusqu'en 1715 (72 ans), Versailles (1682), Le Nôtre, Colbert, monarchie absolue de droit divin : justes.
- 2. Progression : le Roi-Soleil, puis monarchie absolue.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : faits historiques.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 99. `lumiere-et-ombres-cm` — relue OK
- 1. Exactitude : propagation rectiligne, ombre, son = vibration, pas de son dans le vide, 300 000 km/s, 340 m/s, 3 × 340 = 1 020 m : justes.
- 2. Progression : ombres, puis son.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 100. `materiaux-et-recyclage-cm` — relue OK
- 1. Exactitude : tri (bac jaune pour tous les emballages, verre, compost), 3 R, cycle de vie ; « environ 500 kg de déchets ménagers par Français et par an » : c'est l'estimation donnée par le Commissariat général au développement durable (site notre-environnement.gouv.fr, décembre 2025) pour les déchets produits par les ménages (l'ADEME compte 559 kg/hab. collectés en 2023, entreprises assimilées comprises).
- 2. Progression : trier, puis 3 R et cycle de vie.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : gestes présentés sans culpabiliser.
- 6. Données personnelles : aucune donnée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

#### Vérifications

- `npm run ci` lancé localement sur la tête de la pile (`relecture/2026-11-30-lot2b-4`, qui contient les parties 1 à 3 et la correction des couleurs primaires) : lint, build, contrôles et 1115 tests unitaires passent ; e2e : 1216 réussis, 1 ignoré, 1 échec `roadmap : acquis sourcés…` (« paragraphes limités à une largeur confortable », page `feuille-de-route.html`), qui échoue à l'identique sur `main` dans le même environnement local : sans rapport avec le catalogue
- `node scripts/ux-suivi.mjs --version=X.Y.Z` relancé après chaque commit catalogue (1.116.2 à 1.116.6 selon la partie), sur un commit présent sur GitHub
- Fusions successives des parties 1 à 4 simulées en local sur `main` : aucun conflit
- Aucune donnée personnelle collectée, aucun secret dans le code
- Pages HTML : aucun script ni ressource externe (seul l'espace de noms SVG `http://www.w3.org` apparaît), CSP à jour (`npm run build`)
- Textes d'interface dans `web/i18n/*.json` : sans objet
- `docs/actions-manuelles.md` : aucune action humaine nouvelle, hormis les décisions ci-dessus

#### Contrôle humain

Validation du CODEOWNER requise avant fusion. La CI « Grille de relecture » reste rouge tant que la case 7 (et, le cas échéant, les cases des points à trancher) n'est pas cochée par un humain après vérification.

## Lot 3

### Lot 3, partie 1/4

#### Résumé / Summary

Lot 3 de la relecture pédagogique (relecture IA, 2026-11-30), partie 1/4 : notions 1 à 25 du lot de 100 (CM), de `melanges-et-solutions-cm` à `reperage-plan-cm`, dans l'ordre du suivi. Grille v1 (`docs/chantiers/validation-maquettes.md`) ; référence : programmes officiels de l'Éducation nationale (Éduscol, BO). Chaque notion a été lue en entier (`contenu.json`, `fiche.md`, `page.html`) et chaque calcul refait.

- **19 notion(s) relue(s) sans modification** : `melanges-et-solutions-cm`, `mieux-habiter-cm`, `mouvement-et-vitesse-cm`, `moyenne-et-proportions-cm`, `multiples-et-diviseurs-cm`, `multiplication-posee-cm`, `musique-notes-et-rythme-cm`, `nature-des-mots-cm`, `numerique-responsable-cm`, `objets-techniques-cm`, `orthographe-lexicale-cm`, `perimetre-aire-cm`, `polygones-cm`, `ponctuation-et-dialogue-cm`, `prehistoire-cm`, `problemes-a-etapes-cm`, `pronoms-et-reprises-cm`, `proportionnalite-cm`, `regles-et-justice-cm`
- **5 notion(s) corrigée(s)** (version de patch +1, `page.html` régénérés par `npm run build`) : `musique-voix-et-ecoute-cm`, `nombres-decimaux-cm`, `paysages-et-ressources-cm`, `poesie-cm`, `reperage-plan-cm`
- **1 notion(s) à trancher par le mainteneur** : `monde-en-villes-cm`
- Suivi UX régénéré (`node scripts/ux-suivi.mjs --version=1.116.7`) comme l'exige le test e2e, car des notions changent de version.

Aucun champ `relue` / `relue-version` / `relue-grille` n'est ajouté aux `fiche.md` : la grille v1 prévoit une relecture humaine, et le bouton de confirmation humaine est fait pour ça.

#### Type

- Maquette (catalogue) — correction de notions existantes (pas d'issue `maquette-manquante`)
- Moteur (Worker, chat, gabarit, CI)
- Documentation / chantier / décision

**Base** : la partie 1/4 part de la tête de `relecture/2026-11-30-lot2b-4` (lot 2, couleurs primaires comprises), pour que le suivi UX reste linéaire. À fusionner seulement après la pile du lot 2.

#### Corrections apportées

| Notion | Où | Correction | Pourquoi |
|---|---|---|---|
| `monde-en-villes-cm` | Niveau 2 (titre, paragraphe, « À retenir »), application, exercice 3, `fiche.md` (question, mot-clé) | « mégalopole(s) » → « mégapole(s) » (« on dit aussi mégacités ») | Une mégalopole est une région urbaine de plusieurs métropoles ; la ville de plus de 10 millions d'habitants est une mégapole |
| `monde-en-villes-cm` | Exemple « Tokyo », exercice 3 | « Plus de 37 millions » → « Environ 33 millions (ONU, 2025) » ; « dépasse 35 millions » → « dépasse 30 millions » | Chiffres de l'ONU (World Urbanization Prospects 2025, méthode harmonisée) : Tokyo 33,4 millions |
| `musique-voix-et-ecoute-cm` | Exemple « l'Ode à la joie » | « Texte de Schiller. » → « Paroles du poète Schiller (l'hymne européen, lui, se joue sans paroles). » | L'hymne européen officiel est instrumental |
| `nombres-decimaux-cm` | Exemple « ranger 4,2 ; 4,15 ; 4,09 » | « On compare les centièmes » → « On compare les dixièmes, puis les centièmes » | On compare d'abord le chiffre des dixièmes |
| `paysages-et-ressources-cm` | Paragraphe 2 et exercice 1 | « 4 805 m » → « environ 4 807 m » (le sommet de neige varie de quelques mètres selon les années) | Mesure 2026 : 4 807,47 m ; les mesures récentes vont de 4 805,59 m (2023) à 4 808,76 m (2025) |
| `poesie-cm` | Défi, exercice 2 | « Sons proches [œj]. » → « Même son final [œj]. » | Feuille et cueille finissent par le même son |
| `reperage-plan-cm` | Application, exercice 2 (indice) | « La première coordonnée donne le horizontal. » → « … donne le déplacement horizontal. » | Mot manquant |

#### Points à trancher par le mainteneur (non corrigés)

- Nombre de continents (`monde-en-villes-cm`) : même question que `planete-terre-et-cartes-c2` au lot 2 ; la notion et l'exercice 1 comptent 7 continents, alors que l'école française en enseigne souvent 6 : la convention retenue devra s'appliquer aux deux notions.

#### Relecture pédagogique


- 1. Exactitude : définitions, formules, chiffres et corrigés justes
- 2. Progression : niveaux du plus intuitif au plus formel, cohérents avec la fiche
- 3. Adaptation à l'âge : vocabulaire expliqué, aucun contenu inadapté à un mineur
- 4. Exercices : une seule bonne réponse, indices utiles qui ne donnent pas la réponse
- 5. Neutralité et sources : faits distingués des opinions, sources citées quand c'est utile
- 6. Données personnelles : aucune question personnelle, aucun lien externe
- 7. Aperçu de la PR (Cloudflare Pages) ouvert sur téléphone et sur ordinateur

**Critère 1 non coché** : `monde-en-villes-cm` (voir « Points à trancher »).
**Critère 4 non coché** : `monde-en-villes-cm` (voir « Points à trancher »).
**Critère 7 non coché** : l'aperçu Cloudflare Pages charge les notions depuis l'API de prod (`web/config.json`, `apiUrl`) : il ne montre pas les changements de cette branche. Case laissée décochée.

#### Détail de la relecture par notion

Cases cochées seulement si le critère a été vérifié (contenu lu en entier, calculs refaits). Le critère 7 n'est coché nulle part (voir plus haut).

##### 1. `melanges-et-solutions-cm` — relue OK
- 1. Exactitude : soluté, solvant, solution, homogène/hétérogène, tamisage, filtration, décantation, évaporation, conservation de la masse (100 g + 10 g = 110 g), saturation : justes ; corrigés justes.
- 2. Progression : sucre dans l'eau, puis techniques de séparation.
- 3. Âge : exemples de cuisine.
- 4. Exercices : une seule bonne réponse par QCM (la décantation n'est pas proposée pour sable/eau) ; l'indice « La masse se conserve » donne la méthode, pas le nombre.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 2. `mieux-habiter-cm` — relue OK
- 1. Exactitude : ville durable (définition du rapport Brundtland), trois piliers, 3 R, risques (inondation, canicule) et plans d'urgence : justes.
- 2. Progression : ville agréable, puis aménager et se protéger.
- 3. Âge : adapté au CM2.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : gestes présentés sans culpabiliser.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 3. `monde-en-villes-cm` — à trancher par le mainteneur (+ corrigée)
- 1. Exactitude : **à trancher** : la notion compte 7 continents, l'exercice 1 attend 7 (même question que `planete-terre-et-cartes-c2` au lot 2). Corrigé : une ville de plus de 10 millions d'habitants est une **mégapole** (ou mégacité) ; une « mégalopole » est en géographie une région urbaine formée de plusieurs métropoles ; Tokyo : « plus de 37 millions » (ONU 2018) → « environ 33 millions (ONU, 2025) », explication « dépasse 35 millions » → « dépasse 30 millions ». 5 océans, plus de 8 milliards d'habitants, Asie plus de la moitié : justes.
- 2. Progression : globe, puis grandes villes.
- 3. Âge : adapté au CM2.
- 4. Exercices : l'exercice « Combien de continents ? » dépend de la convention ci-dessus.
- 5. Neutralité : faits de géographie ; chiffres de population sourcés (ONU, 2025).
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 4. `mouvement-et-vitesse-cm` — relue OK
- 1. Exactitude : référentiel, trajectoires, v = d ÷ t, 120 ÷ 2 = 60, 15 × 2 = 30, 10 m/s = 36 km/h, 6 × 3 = 18 : justes.
- 2. Progression : point de vue, puis vitesse.
- 3. Âge : exemples du quotidien ; lien avec la sécurité routière.
- 4. Exercices : réponses uniques ; indices de méthode.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 5. `moyenne-et-proportions-cm` — relue OK
- 1. Exactitude : moyenne (20 ÷ 4 = 5 ; 42 ÷ 3 = 14), 20 % de 60 = 12, 3/4 = 75 %, étendue 16 − 12 = 4 : justes.
- 2. Progression : partage égal, puis pourcentages.
- 3. Âge : adapté au CM2.
- 4. Exercices : réponses uniques ; « Un quart = 25 % » est une étape, pas la réponse 75.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 6. `multiples-et-diviseurs-cm` — relue OK
- 1. Exactitude : multiples et diviseurs, diviseurs de 12 et de 18, critères par 2, 3, 5, 9, 10 ; 2 451 (somme 12) seul multiple de 3 parmi les choix (sommes 20, 14, 16) ; 24 a 8 diviseurs : justes.
- 2. Progression : tables, puis critères.
- 3. Âge : adapté au CM2.
- 4. Exercices : une seule bonne réponse ; indices de méthode (lister les produits).
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 7. `multiplication-posee-cm` — relue OK
- 1. Exactitude : addition répétée, × 10/100/1 000, 23 × 14 = 322, 35 × 12 = 420, 28 × 7 = 196, 28 × 12 = 336, estimation 20 × 15 : justes.
- 2. Progression : addition répétée, puis multiplication à deux chiffres.
- 3. Âge : situation de sortie scolaire adaptée.
- 4. Exercices : réponses uniques ; les indices décomposent le calcul sans donner le résultat.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 8. `musique-notes-et-rythme-cm` — relue OK
- 1. Exactitude : sept notes, portée, clé de sol, ronde/blanche/noire/croche en mesure à 4 temps, tempo, familles d'instruments, timbre ; 2 + 2 + 1 = 5 : justes.
- 2. Progression : notes, puis rythme et instruments.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par question.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 9. `musique-voix-et-ecoute-cm` — corrigée
- 1. Exactitude : unisson, canon (Frère Jacques), Mozart (1756-1791, La Flûte enchantée), Beethoven (1770-1827, neuf symphonies, Ode à la joie, hymne européen) : justes ; l'exemple laissait croire que l'hymne européen se chante sur le texte de Schiller : précisé.
- 2. Progression : voix, puis écoute d'œuvres.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : plusieurs styles musicaux cités sans hiérarchie.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 10. `nature-des-mots-cm` — relue OK
- 1. Exactitude : classes de mots, mots variables et invariables, conjonctions de coordination, tests (déterminant, changement de temps) : justes.
- 2. Progression : métiers des mots, puis classes.
- 3. Âge : adapté.
- 4. Exercices : une seule nature possible par question.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 11. `nombres-decimaux-cm` — corrigée
- 1. Exactitude : dixièmes et centièmes (centime = 0,01 €), 3,45 = 345/100, comparaison 3,5 > 3,45, × 10, 7/10 = 0,7, 3,50 − 3,09 = 0,41 : justes ; l'exemple « ranger » disait qu'on compare les centièmes alors que ce sont les dixièmes qui départagent 4,09, 4,15 et 4,2.
- 2. Progression : monnaie, puis comparer et multiplier.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 12. `numerique-responsable-cm` — relue OK
- 1. Exactitude : traces durables, mot de passe solide, fausses informations, droit à l'image, temps d'écran, hameçonnage : justes.
- 2. Progression : Internet espace public, puis informations et écrans.
- 3. Âge : conseils adaptés à un enfant ; renvoi vers un adulte.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : la notion apprend justement à ne pas donner ses données ; aucune question sur l'élève, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 13. `objets-techniques-cm` — relue OK
- 1. Exactitude : besoin, fonction d'usage, solution technique, propriétés des matériaux (métal conducteur, bois isolant, verre transparent), évolution du téléphone, cycle de vie : justes.
- 2. Progression : à quoi ça sert, puis matériaux.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 14. `orthographe-lexicale-cm` — relue OK
- 1. Exactitude : lettre muette retrouvée par la famille (grand/grande, lait/laitier), m devant m, b, p, -ss- entre deux voyelles, c/ç : justes.
- 2. Progression : mot de la famille, puis régularités.
- 3. Âge : adapté.
- 4. Exercices : une seule graphie correcte par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 15. `paysages-et-ressources-cm` — corrigée
- 1. Exactitude : reliefs, fleuves, littoraux, secteurs d'activité, produits importés : justes ; l'altitude du mont Blanc (4 805 m, mesure de 2023) est remplacée par « environ 4 807 m » (mesure des géomètres-experts de Haute-Savoie, septembre 2026 : 4 807,47 m), avec la précision qu'elle varie selon la neige.
- 2. Progression : mosaïque de paysages, puis ressources.
- 3. Âge : adapté au CM1.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : conseils de consommation présentés sans jugement.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 16. `perimetre-aire-cm` — relue OK
- 1. Exactitude : périmètre et aire du rectangle (20 m, 24 m²), carré 7 × 7 = 49, triangle rectangle 6 × 4 ÷ 2 = 12, 1 m² = 10 000 cm², potager 26 m et 40 m² : justes.
- 2. Progression : clôture et pelouse, puis formules.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques ; indices de méthode.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 17. `poesie-cm` — corrigée
- 1. Exactitude : vers, strophe, rimes plates/croisées/embrassées, alexandrin, comparaison, métaphore, personnification : justes ; l'explication « sons proches [œj] » contredisait la définition de la rime (sons identiques).
- 2. Progression : jeu des sons, puis rimes et images.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 18. `polygones-cm` — relue OK
- 1. Exactitude : polygones, triangles isocèle/équilatéral/rectangle, quadrilatères particuliers, propriétés des diagonales, carré = rectangle + losange : justes.
- 2. Progression : formes, puis quadrilatères particuliers.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse ; l'indice « hexagone, la forme de la France » ne donne pas le nombre.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 19. `ponctuation-et-dialogue-cm` — relue OK
- 1. Exactitude : signes de fin, virgule, deux-points, guillemets, tiret de dialogue, points de suspension, point-virgule : justes.
- 2. Progression : respirer, puis dialogue.
- 3. Âge : adapté.
- 4. Exercices : une seule phrase bien ponctuée par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 20. `prehistoire-cm` — relue OK
- 1. Exactitude : Préhistoire jusqu'à l'écriture, Chauvet (plus de 30 000 ans), Lascaux (environ 17 000 ans), Paléolithique, Néolithique en France vers 7 000 ans, mégalithes de Carnac : justes.
- 2. Progression : traces dans les grottes, puis chasseurs-cueilleurs et agriculteurs.
- 3. Âge : adapté au CM1.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : faits établis par l'archéologie.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 21. `problemes-a-etapes-cm` — relue OK
- 1. Exactitude : 3 × 2 + 1,50 = 7,50 ; 45 ÷ 6 = 7 reste 3 ; 120 − 75 = 45 ; 28 + 45 = 73 ; 73 × 12 = 876 : justes.
- 2. Progression : lire et schématiser, puis choisir l'opération.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques ; indices de méthode.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 22. `pronoms-et-reprises-cm` — relue OK
- 1. Exactitude : reprises pronominales et nominales, référent clair, connecteurs de temps, cause, opposition, conséquence : justes.
- 2. Progression : ne pas se répéter, puis pronoms et connecteurs.
- 3. Âge : adapté au CM2.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 23. `proportionnalite-cm` — relue OK
- 1. Exactitude : recette 4 → 8 → 12 personnes, retour à l'unité (4,50 ÷ 3 = 1,50 ; 5 × 1,50 = 7,50), 25 % de 80 = 20, contre-exemple âge/taille, farine 600 g : justes.
- 2. Progression : recette, puis retour à l'unité.
- 3. Âge : adapté au CM2.
- 4. Exercices : une seule situation proportionnelle parmi les choix.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 24. `regles-et-justice-cm` — relue OK
- 1. Exactitude : règles de vie, lois votées par le Parlement, droits et devoirs, juges indépendants, sanction proportionnée et réparatrice : justes.
- 2. Progression : jeu sans règles, puis lois et justice.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : valeurs républicaines présentées sans jugement de personne.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 25. `reperage-plan-cm` — corrigée
- 1. Exactitude : bataille navale, légende, coordonnées (abscisse puis ordonnée), programme de déplacement, (4 ; 3), 1 + 3 = 4 : justes ; un indice était mal formulé (« donne le horizontal »).
- 2. Progression : quadrillage, puis coordonnées.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques ; indice corrigé.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

#### Vérifications

- `npm run ci` lancé localement sur la tête de la pile (partie 4/4, qui contient les parties 1 à 3, commit `2e07f6cd`) : lint, build (aucun fichier modifié après build), contrôles pages / référentiel / expériences / évaluations / artefacts et 1115 tests unitaires passent ; e2e (`npm run test:e2e`, inclus dans `ci`) : 1216 réussis, 1 ignoré, 1 échec `roadmap : acquis sourcés…` (« paragraphes limités à une largeur confortable », page `feuille-de-route.html`), qui échoue à l'identique sur la base `relecture/2026-11-30-lot2b-4` (`391c8219`) dans le même environnement local : sans rapport avec le catalogue
- `node scripts/ux-suivi.mjs --version=X.Y.Z` relancé pour chaque partie (1.116.7 à 1.116.10), sur un commit catalogue présent sur GitHub
- Aucune donnée personnelle collectée, aucun secret dans le code
- Pages HTML : aucun script ni ressource externe (seul l'espace de noms SVG `http://www.w3.org` apparaît), CSP à jour (`npm run build`)
- Textes d'interface dans `web/i18n/*.json` : sans objet
- `docs/actions-manuelles.md` : aucune action humaine nouvelle, hormis les décisions ci-dessus

#### Contrôle humain

Validation du CODEOWNER requise avant fusion. La CI « Grille de relecture » reste rouge tant que la case 7 (et, le cas échéant, les cases des points à trancher) n'est pas cochée par un humain après vérification.

### Lot 3, partie 2/4

#### Résumé / Summary

Lot 3 de la relecture pédagogique (relecture IA, 2026-11-30), partie 2/4 : notions 26 à 50 du lot de 100 (CM, collège 6e), de `reproduction-et-puberte-cm` à `contes-fables-mythes-6e`, dans l'ordre du suivi. Grille v1 (`docs/chantiers/validation-maquettes.md`) ; référence : programmes officiels de l'Éducation nationale (Éduscol, BO). Chaque notion a été lue en entier (`contenu.json`, `fiche.md`, `page.html`) et chaque calcul refait.

**PR empilée** : sa base est la branche de la partie 1/4, pour que le suivi UX (`docs/ux/suivi.json`) reste linéaire. À fusionner seulement après la partie 1/4 ; après cette fusion, changer la base de cette PR pour `main` (GitHub le fait automatiquement si la branche de la partie 1/4 est supprimée).

- **19 notion(s) relue(s) sans modification** : `reproduction-et-puberte-cm`, `reproduire-et-agrandir-cm`, `republique-ecole-cm`, `respect-et-egalite-cm`, `respiration-circulation-cm`, `resumer-et-expliquer-cm`, `se-deplacer-transports-cm`, `securite-et-prevention-cm`, `solides-cm`, `tableaux-graphiques-cm`, `terre-et-systeme-solaire-cm`, `types-et-formes-de-phrases-cm`, `vocabulaire-cm`, `algorithmique-6e`, `anglais-routine-et-habiletes-6e`, `anglais-se-presenter-6e`, `arts-representation-et-espace-6e`, `constructions-geometriques-6e`, `contes-fables-mythes-6e`
- **6 notion(s) corrigée(s)** (version de patch +1, `page.html` régénérés par `npm run build`) : `revolution-empire-cm`, `symetrie-axiale-cm`, `types-de-textes-cm`, `volcans-et-seismes-cm`, `volumes-contenances-cm`, `classification-du-vivant-6e`
- **0 notion(s) à trancher par le mainteneur**
- Suivi UX régénéré (`node scripts/ux-suivi.mjs --version=1.116.8`) comme l'exige le test e2e, car des notions changent de version.

Aucun champ `relue` / `relue-version` / `relue-grille` n'est ajouté aux `fiche.md` : la grille v1 prévoit une relecture humaine, et le bouton de confirmation humaine est fait pour ça.

#### Type

- Maquette (catalogue) — correction de notions existantes (pas d'issue `maquette-manquante`)
- Moteur (Worker, chat, gabarit, CI)
- Documentation / chantier / décision

#### Corrections apportées

| Notion | Où | Correction | Pourquoi |
|---|---|---|---|
| `revolution-empire-cm` | Exemple « le Code civil » | « Tous les citoyens sont égaux devant la loi. » → « Il affirme l'égalité devant la loi, mais les femmes mariées doivent obéir à leur mari. » | Le Code civil de 1804 place la femme mariée sous l'autorité du mari |
| `symetrie-axiale-cm` | Application, exercice 1 (indice) | « Pense aux deux diagonales et aux deux médiatrices. » → « Plie un carré de papier de toutes les façons possibles pour que les deux moitiés se superposent. » | L'indice donnait la réponse et un mot de collège |
| `types-de-textes-cm` | Paragraphe « Les indices à repérer » | « connecteurs de cause (parce que, car, donc) » → « connecteurs de cause et de conséquence (parce que, car, donc) » | « Donc » exprime la conséquence |
| `volcans-et-seismes-cm` | Exemple du niveau 1 | « Les volcans d'Auvergne sont éteints. » → « … sont endormis : leur dernière éruption date d'environ 7 000 ans. » | La chaîne des Puys n'est pas considérée comme éteinte |
| `volumes-contenances-cm` | Application, exercice 3 (indice) | « Trois fois l'arête. » → « Multiplie l'arête par elle-même, puis encore par l'arête. » | « Trois fois l'arête » signifie 3 × a |
| `classification-du-vivant-6e` | Exemple « un caractère partagé » | « oiseaux et crocodiles pondent des œufs à coquille … ce caractère les regroupe » → « Le chat et la chauve-souris ont des poils et des mamelles. Ils sont plus proches entre eux que du lézard. Ces caractères les regroupent dans les mammifères. » | L'œuf à coquille est partagé par tous les reptiles et les oiseaux : il ne regroupe pas oiseaux et crocodiles seuls |

#### Relecture pédagogique


- 1. Exactitude : définitions, formules, chiffres et corrigés justes
- 2. Progression : niveaux du plus intuitif au plus formel, cohérents avec la fiche
- 3. Adaptation à l'âge : vocabulaire expliqué, aucun contenu inadapté à un mineur
- 4. Exercices : une seule bonne réponse, indices utiles qui ne donnent pas la réponse
- 5. Neutralité et sources : faits distingués des opinions, sources citées quand c'est utile
- 6. Données personnelles : aucune question personnelle, aucun lien externe
- 7. Aperçu de la PR (Cloudflare Pages) ouvert sur téléphone et sur ordinateur

**Critère 7 non coché** : l'aperçu Cloudflare Pages charge les notions depuis l'API de prod (`web/config.json`, `apiUrl`) : il ne montre pas les changements de cette branche. Case laissée décochée.

#### Détail de la relecture par notion

Cases cochées seulement si le critère a été vérifié (contenu lu en entier, calculs refaits). Le critère 7 n'est coché nulle part (voir plus haut).

##### 26. `reproduction-et-puberte-cm` — relue OK
- 1. Exactitude : cycle de vie, ovipares et vivipares, métamorphose de la grenouille, grossesse d'environ 9 mois, puberté vers 10-14 ans, rythmes différents : justes.
- 2. Progression : cycle de vie, puis puberté (CM2).
- 3. Âge : sujet traité sobrement, sans image ni détail inadapté ; renvoi vers un adulte de confiance.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : aucune norme imposée (« chacun a son rythme »).
- 6. Données personnelles : la situation parle de mesurer sa taille sans rien demander ; aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 27. `reproduire-et-agrandir-cm` — relue OK
- 1. Exactitude : description ordonnée, agrandissement × 2 (longueurs × 2, angles conservés, aire × 4 : 6 → 24, 3 → 6 cm, 6 × 6 = 36) : justes.
- 2. Progression : décrire, puis agrandir.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 28. `republique-ecole-cm` — relue OK
- 1. Exactitude : IIIe République (1870-1940), lois Ferry 1881-1882 (gratuite, obligatoire de 6 à 13 ans, laïque), loi du 9 décembre 1905, suffrage universel masculin 1848, ordonnance du 21 avril 1944, premier vote des femmes en 1945, majorité à 18 ans en 1974 : justes.
- 2. Progression : école pour tous, puis libertés et vote.
- 3. Âge : adapté au CM2.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : laïcité présentée comme neutralité de l'État, sans jugement sur les croyances.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 29. `respect-et-egalite-cm` — relue OK
- 1. Exactitude : respect des différences, égalité filles-garçons, harcèlement interdit par la loi, numéro 3018, discriminations punies : justes.
- 2. Progression : différences, puis harcèlement et discriminations.
- 3. Âge : ton bienveillant ; « ce n'est jamais la faute de la victime ».
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : valeurs de la République, sans stigmatiser.
- 6. Données personnelles : le 3018 est un numéro national d'aide, pas une donnée personnelle ; aucune question sur l'élève, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 30. `respiration-circulation-cm` — relue OK
- 1. Exactitude : trajet de l'air, échanges dans les poumons, cœur pompe, artères et veines, dioxyde de carbone rejeté, pouls (70 × 2 = 140) : justes.
- 2. Progression : essoufflement, puis circuit du sang.
- 3. Âge : adapté au CM2.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : la mesure du pouls se fait sans rien saisir ; aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 31. `resumer-et-expliquer-cm` — relue OK
- 1. Exactitude : résumer (essentiel, ses mots), texte explicatif au présent, connecteurs de cause, plan introduction-développement-conclusion, prise de notes : justes.
- 2. Progression : garder l'essentiel, puis expliquer.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : le résumé exclut l'avis personnel, comme il se doit.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 32. `revolution-empire-cm` — corrigée
- 1. Exactitude : trois ordres, états généraux, 14 juillet et 4 août 1789, DDHC du 26 août, République 1792, exécution de Louis XVI 1793, Bonaparte 1799, sacre 1804, Code civil, lycées, Banque de France, Waterloo 1815 : justes ; l'exemple « Tous les citoyens sont égaux devant la loi » passait sous silence l'inégalité des femmes mariées dans le Code civil.
- 2. Progression : un peuple qui réclame ses droits, puis de la République à l'Empire.
- 3. Âge : adapté au CM2.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : bilan de Napoléon nuancé (réformes et guerres) ; Code civil nuancé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 33. `se-deplacer-transports-cm` — relue OK
- 1. Exactitude : réseaux, TGV depuis 1981, Paris-Lyon environ 2 h, émissions comparées par mode, transport de marchandises, covoiturage : justes.
- 2. Progression : relier les lieux, puis mobilités et environnement.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : modes de transport comparés sur des faits.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 34. `securite-et-prevention-cm` — relue OK
- 1. Exactitude : protéger, alerter, secourir ; 15, 17, 18, 112 ; APER, PLS ; règles du piéton, du cycliste, du passager : justes.
- 2. Progression : réagir, puis route et maison.
- 3. Âge : consignes adaptées à un enfant, renvoi vers un adulte.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : on apprend à donner le lieu aux secours, sans rien saisir ; aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 35. `solides-cm` — relue OK
- 1. Exactitude : pavé, cube, cylindre, cône, faces/arêtes/sommets (cube 6/12/8), prisme, pyramide à base carrée 5 faces, 8 arêtes, 5 sommets, patrons : justes.
- 2. Progression : boîtes, puis prismes, pyramides, patrons.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 36. `symetrie-axiale-cm` — corrigée
- 1. Exactitude : axe, symétrique d'un point (axe médiatrice de [AA']), report sur quadrillage, carré 4 axes, rectangle 2, distances conservées : justes ; l'indice de l'exercice 1 donnait la réponse (« les deux diagonales et les deux médiatrices ») et employait « médiatrice », vocabulaire de 6e.
- 2. Progression : papillon, puis tracer le symétrique.
- 3. Âge : indice corrigé pour rester au niveau CM.
- 4. Exercices : réponses uniques ; indice corrigé.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 37. `tableaux-graphiques-cm` — relue OK
- 1. Exactitude : effectifs (8 + 6 + 4 + 2 = 20, 8 − 2 = 6), diagramme en barres, courbe, échelle régulière, 25 − 10 = 15 : justes.
- 2. Progression : fruits préférés, puis graphiques.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques.
- 5. Neutralité : sans objet.
- 6. Données personnelles : l'enquête porte sur des goûts fictifs ; rien n'est demandé à l'élève ; aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 38. `terre-et-systeme-solaire-cm` — relue OK
- 1. Exactitude : rotation en 24 h, révolution en 365 jours et un quart, inclinaison et saisons, phases en 29,5 jours, huit planètes : justes.
- 2. Progression : Soleil et Terre, puis saisons et Lune.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 39. `types-de-textes-cm` — corrigée
- 1. Exactitude : narratif, descriptif, explicatif, injonctif, argumentatif et leurs indices : justes ; « donc » était présenté comme connecteur de cause alors qu'il marque la conséquence.
- 2. Progression : but du texte, puis indices.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 40. `types-et-formes-de-phrases-cm` — relue OK
- 1. Exactitude : quatre types de phrases, forme négative (ne … pas/jamais/plus/rien), trois façons de poser une question : justes.
- 2. Progression : dire, demander, ordonner, puis négation.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 41. `vocabulaire-cm` — relue OK
- 1. Exactitude : synonymes, antonymes, polysémie, sens figuré, dictionnaire, champ lexical, niveaux de langue (bagnole/voiture/automobile) : justes.
- 2. Progression : mot juste, puis dictionnaire et registres.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 42. `volcans-et-seismes-cm` — corrigée
- 1. Exactitude : magma et lave, séismes et plaques, Piton de la Fournaise actif, consignes séisme et inondation, PPMS : justes ; « les volcans d'Auvergne sont éteints » contredisait la définition donnée dans l'exercice 3 (un volcan éteint « n'entrera plus en éruption ») : les volcanologues les considèrent comme endormis (dernière éruption, lac Pavin, il y a environ 7 000 ans).
- 2. Progression : Terre vivante, puis risques et prévention.
- 3. Âge : consignes de sécurité rassurantes.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 43. `volumes-contenances-cm` — corrigée
- 1. Exactitude : cubes unités, 4 × 3 × 2 = 24 cm³, 1 dm³ = 1 L = 1 000 cm³, 5 × 5 × 5 = 125, aquarium 60 000 cm³ = 60 L : justes ; l'indice « Trois fois l'arête » mène à 3 × 5 = 15 au lieu de 5 × 5 × 5.
- 2. Progression : remplir avec des cubes, puis litres.
- 3. Âge : adapté au CM2.
- 4. Exercices : réponses uniques ; indice faux corrigé.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 44. `algorithmique-6e` — relue OK
- 1. Exactitude : séquence, boucle, condition, variable, événement, débogage, carré « répéter 4 fois (avancer 50, tourner 90°) », 3 × 10 = 30, 7 × 2 = 14 : justes.
- 2. Progression : programme-recette, puis conditions et variables.
- 3. Âge : adapté à la 6e.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : Scratch cité comme outil scolaire, sans publicité.
- 6. Données personnelles : aucun compte ni lien vers un logiciel.
- 7. Aperçu : non vérifié (API de prod).

##### 45. `anglais-routine-et-habiletes-6e` — relue OK
- 1. Exactitude : présent simple (-s à la 3e personne, don't/doesn't, do/does), adverbes de fréquence, can/can't, like + -ing : justes.
- 2. Progression : présent simple, puis can et goûts.
- 3. Âge : adapté à la 6e.
- 4. Exercices : une seule forme correcte par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : la routine est décrite sans rien saisir ; aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 46. `anglais-se-presenter-6e` — relue OK
- 1. Exactitude : to be, have got, formes négatives et interrogatives, matières, heure, possessifs his/her : justes.
- 2. Progression : se présenter, puis école.
- 3. Âge : adapté.
- 4. Exercices : une seule forme correcte par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : les présentations sont en QCM avec des personnages fictifs (Léa, Tom) ; rien n'est demandé à l'élève ; aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 47. `arts-representation-et-espace-6e` — relue OK
- 1. Exactitude : plans, taille, chevauchement, perspective atmosphérique et linéaire, contrastes, patrimoine, La Joconde (huile sur bois, vers 1503) : justes.
- 2. Progression : espace et profondeur, puis matières et œuvres.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : œuvre décrite sans jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 48. `classification-du-vivant-6e` — corrigée
- 1. Exactitude : caractères partagés, mammifères, groupes emboîtés (vertébrés ⊃ tétrapodes ⊃ amniotes ⊃ mammifères), biodiversité : justes ; l'exemple « oiseaux et crocodiles pondent des œufs à coquille : ce caractère les regroupe » était faux (lézards et tortues aussi), remplacé par un caractère qui définit bien un groupe.
- 2. Progression : ressemblances, puis arbre de parenté.
- 3. Âge : adapté à la 6e.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : classification par caractères partagés, conforme au programme.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 49. `constructions-geometriques-6e` — relue OK
- 1. Exactitude : triangle au compas (5, 4, 3 cm), codage, inégalité triangulaire (2 + 3 < 6), droites perpendiculaires à une même droite, médiatrice, 6 + 8 + 10 = 24 : justes et au programme de 6e (2025).
- 2. Progression : tracer, puis propriétés.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 50. `contes-fables-mythes-6e` — relue OK
- 1. Exactitude : conte, fable et morale, mythe, La Fontaine (XVIIe s., inspiré d'Ésope), Odyssée attribuée à Homère, ruse de « Personne », cheval de Troie (évoqué dans l'Odyssée) : justes.
- 2. Progression : histoires qui parlent à tous, puis héros et symboles.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : morales données dans leur lecture scolaire courante ; récits mythologiques présentés comme des récits.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

#### Vérifications

- `npm run ci` lancé localement sur la tête de la pile (partie 4/4, qui contient les parties 1 à 3, commit `2e07f6cd`) : lint, build (aucun fichier modifié après build), contrôles pages / référentiel / expériences / évaluations / artefacts et 1115 tests unitaires passent ; e2e (`npm run test:e2e`, inclus dans `ci`) : 1216 réussis, 1 ignoré, 1 échec `roadmap : acquis sourcés…` (« paragraphes limités à une largeur confortable », page `feuille-de-route.html`), qui échoue à l'identique sur la base `relecture/2026-11-30-lot2b-4` (`391c8219`) dans le même environnement local : sans rapport avec le catalogue
- `node scripts/ux-suivi.mjs --version=X.Y.Z` relancé pour chaque partie (1.116.7 à 1.116.10), sur un commit catalogue présent sur GitHub
- Aucune donnée personnelle collectée, aucun secret dans le code
- Pages HTML : aucun script ni ressource externe (seul l'espace de noms SVG `http://www.w3.org` apparaît), CSP à jour (`npm run build`)
- Textes d'interface dans `web/i18n/*.json` : sans objet
- `docs/actions-manuelles.md` : aucune action humaine nouvelle, hormis les décisions ci-dessus

#### Contrôle humain

Validation du CODEOWNER requise avant fusion. La CI « Grille de relecture » reste rouge tant que la case 7 (et, le cas échéant, les cases des points à trancher) n'est pas cochée par un humain après vérification.

### Lot 3, partie 3/4

#### Résumé / Summary

Lot 3 de la relecture pédagogique (relecture IA, 2026-11-30), partie 3/4 : notions 51 à 75 du lot de 100 (collège 6e), de `divisions-6e` à `objets-techniques-6e`, dans l'ordre du suivi. Grille v1 (`docs/chantiers/validation-maquettes.md`) ; référence : programmes officiels de l'Éducation nationale (Éduscol, BO). Chaque notion a été lue en entier (`contenu.json`, `fiche.md`, `page.html`) et chaque calcul refait.

**PR empilée** : sa base est la branche de la partie 2/4, pour que le suivi UX (`docs/ux/suivi.json`) reste linéaire. À fusionner seulement après la partie 2/4 ; après cette fusion, changer la base de cette PR pour `main` (GitHub le fait automatiquement si la branche de la partie 2/4 est supprimée).

- **16 notion(s) relue(s) sans modification** : `droit-et-regle-6e`, `energie-et-signaux-6e`, `entiers-et-operations-6e`, `eps-endurance-et-sports-collectifs-6e`, `esprit-critique-et-medias-6e`, `etats-matiere-et-melanges-6e`, `grandeurs-et-mesures-6e`, `habiter-6e`, `habiter-la-terre-6e`, `habiter-le-littoral-6e`, `lumiere-et-son-6e`, `masse-et-volume-6e`, `materiaux-et-environnement-6e`, `mouvement-et-vitesse-6e`, `musique-lire-et-chanter-6e`, `objets-techniques-6e`
- **9 notion(s) corrigée(s)** (version de patch +1, `page.html` régénérés par `npm run build`) : `divisions-6e`, `ecrire-pour-raconter-et-decrire-6e`, `empire-romain-christianisme-6e`, `engagement-et-solidarite-6e`, `grece-et-citoyennete-6e`, `habiter-un-espace-de-faible-densite-6e`, `habiter-une-metropole-6e`, `monotheisme-juif-6e`, `nutrition-et-alimentation-6e`
- **0 notion(s) à trancher par le mainteneur**
- Suivi UX régénéré (`node scripts/ux-suivi.mjs --version=1.116.9`) comme l'exige le test e2e, car des notions changent de version.

Aucun champ `relue` / `relue-version` / `relue-grille` n'est ajouté aux `fiche.md` : la grille v1 prévoit une relecture humaine, et le bouton de confirmation humaine est fait pour ça.

#### Type

- Maquette (catalogue) — correction de notions existantes (pas d'issue `maquette-manquante`)
- Moteur (Worker, chat, gabarit, CI)
- Documentation / chantier / décision

#### Corrections apportées

| Notion | Où | Correction | Pourquoi |
|---|---|---|---|
| `divisions-6e` | Défi, exercice 2 (indice) | « 3 pizzas pour 8 : 3/8. » → « Chaque pizza est coupée en 8 parts : combien de parts en tout, puis pour chacun ? » | L'indice donnait la réponse |
| `ecrire-pour-raconter-et-decrire-6e` | Paragraphe « Décrire et raconter » | « de près en loin » → « de près à loin » | Tournure fautive ; cohérence avec le défi |
| `empire-romain-christianisme-6e` | Paragraphe « Naissance et diffusion » | « Ses disciples, dont **Paul**, diffusent » → « Ses disciples, puis l'apôtre **Paul**, diffusent » | Paul n'a pas connu Jésus ; il est apôtre, pas disciple direct |
| `engagement-et-solidarite-6e` | Paragraphe « Délégués et vie collégienne » | « Ils portent leur parole au conseil de classe, au CVC, au conseil d'administration. » → « Ils portent leur parole au conseil de classe ; des élèves élus représentent aussi les collégiens au CVC et au conseil d'administration. » | Les délégués de classe ne siègent pas tous au CVC ni au CA |
| `grece-et-citoyennete-6e` | Paragraphe « La démocratie athénienne » | « en sont exclus (une minorité de la population, de l'ordre de 10 à 20 %) » → « en sont exclus : les citoyens ne sont qu'une minorité de la population, de l'ordre de 10 à 20 % » | Contresens : ce sont les citoyens qui sont minoritaires |
| `habiter-un-espace-de-faible-densite-6e` | Paragraphe 2 du niveau 1 | « ecotourisme » → « écotourisme » | Orthographe |
| `habiter-une-metropole-6e` | Exemple « Paris » | « Plus de 12 millions dans l'agglomération. » → « Environ 11 millions dans l'agglomération (Insee, recensement 2023). » | Unité urbaine de Paris : 11,0 millions d'habitants en 2023 |
| `monotheisme-juif-6e` | Exemple « la Loi » | « Les Dix Commandements sont donnés à Moïse. » → « Selon la Bible, les Dix Commandements sont donnés à Moïse. » | Neutralité : distinguer le récit religieux du fait historique |
| `nutrition-et-alimentation-6e` | Paragraphe 1, exemple « tartine », exercice 1 | Ajout du dioxyde de carbone de l'air aux besoins des végétaux chlorophylliens (« avec l'eau, les sels minéraux, le dioxyde de carbone de l'air et la lumière ») | Le CO₂ est indispensable à la photosynthèse |

#### Relecture pédagogique


- 1. Exactitude : définitions, formules, chiffres et corrigés justes
- 2. Progression : niveaux du plus intuitif au plus formel, cohérents avec la fiche
- 3. Adaptation à l'âge : vocabulaire expliqué, aucun contenu inadapté à un mineur
- 4. Exercices : une seule bonne réponse, indices utiles qui ne donnent pas la réponse
- 5. Neutralité et sources : faits distingués des opinions, sources citées quand c'est utile
- 6. Données personnelles : aucune question personnelle, aucun lien externe
- 7. Aperçu de la PR (Cloudflare Pages) ouvert sur téléphone et sur ordinateur

**Critère 7 non coché** : l'aperçu Cloudflare Pages charge les notions depuis l'API de prod (`web/config.json`, `apiUrl`) : il ne montre pas les changements de cette branche. Case laissée décochée.

#### Détail de la relecture par notion

Cases cochées seulement si le critère a été vérifié (contenu lu en entier, calculs refaits). Le critère 7 n'est coché nulle part (voir plus haut).

##### 51. `divisions-6e` — corrigée
- 1. Exactitude : division décimale (7 ÷ 4 = 1,75 ; 3 ÷ 8 = 0,375), quotient non exact (10 ÷ 3 ≈ 3,33), critères de divisibilité par 2, 3, 4, 5, 9, 10, 132 = 4 × 33 : justes ; l'indice « 3 pizzas pour 8 : 3/8 » donnait la réponse (3 parts de 1/8).
- 2. Progression : partager une somme, puis quotients et critères.
- 3. Âge : adapté à la 6e.
- 4. Exercices : réponses uniques ; indice corrigé.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 52. `droit-et-regle-6e` — relue OK
- 1. Exactitude : règle, règlement intérieur, loi votée par le Parlement, présomption d'innocence, droits de la défense, appel, sanction proportionnée, justice des mineurs : justes.
- 2. Progression : règle et loi, puis justice et sanction.
- 3. Âge : adapté à la 6e.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : principes du droit présentés sans prendre parti.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 53. `ecrire-pour-raconter-et-decrire-6e` — corrigée
- 1. Exactitude : ordre de description, imparfait du décor et passé simple de l'action, schéma narratif, brouillon, relecture, réécriture : justes ; « de près en loin » (tournure fautive) aligné sur le défi (« de près à loin »).
- 2. Progression : décrire et raconter, puis réécrire.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : la relecture par un camarade se fait en classe ; rien n'est saisi ; aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 54. `empire-romain-christianisme-6e` — corrigée
- 1. Exactitude : christianisme au Ier siècle en Palestine romaine, refus du culte impérial, persécutions, Nouveau Testament, édit de Milan 313, Théodose 380, division de l'Empire, fin de l'Empire d'Occident en 476 : justes ; Paul était présenté comme un disciple de Jésus, qu'il n'a pas connu.
- 2. Progression : naissance et diffusion, puis empire chrétien.
- 3. Âge : adapté à la 6e.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : faits historiques, sans prosélytisme.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 55. `energie-et-signaux-6e` — relue OK
- 1. Exactitude : conversion d'énergie (ampoule, voiture, grille-pain), conservation, chaîne d'énergie, renouvelables et fossiles, signal et code partagé : justes.
- 2. Progression : l'énergie se transforme, puis chaînes et signaux.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sources d'énergie comparées sur des faits.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 56. `engagement-et-solidarite-6e` — corrigée
- 1. Exactitude : solidarité, bénévolat, associations, vote libre et secret : justes ; les délégués de classe étaient présentés comme siégeant au CVC et au conseil d'administration, alors qu'ils siègent au conseil de classe et que d'autres élèves sont élus au CVC et au CA.
- 2. Progression : agir pour les autres, puis délégués.
- 3. Âge : adapté à la 6e.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : engagement présenté comme libre, sans orientation partisane.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 57. `entiers-et-operations-6e` — relue OK
- 1. Exactitude : ordre de grandeur (4 987 + 3 012 ≈ 8 000, exact 7 999), arrondi et encadrement à la centaine, 23 × 47 = 1 081, 4 987 − 3 012 = 1 975 ≈ 2 000 : justes.
- 2. Progression : estimer, puis opérer et encadrer.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques ; indices de méthode.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 58. `eps-endurance-et-sports-collectifs-6e` — relue OK
- 1. Exactitude : allure régulière, fréquence cardiaque, échauffement, hydratation, rôles et projet de jeu, fair-play, arbitrage : justes.
- 2. Progression : gérer son effort, puis jouer en équipe.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : fair-play présenté comme règle collective.
- 6. Données personnelles : la fréquence cardiaque se mesure sans rien saisir ; aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 59. `esprit-critique-et-medias-6e` — relue OK
- 1. Exactitude : fait et opinion, source, date, recoupement, infox, image truquée ou générée, recherche d'image inversée, liberté de la presse et ses limites : justes.
- 2. Progression : fait ou opinion, puis médias.
- 3. Âge : adapté à la 6e.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : exemples neutres ; aucun média nommé.
- 6. Données personnelles : aucun site ni outil cité par lien ; rien n'est demandé à l'élève.
- 7. Aperçu : non vérifié (API de prod).

##### 60. `etats-matiere-et-melanges-6e` — relue OK
- 1. Exactitude : trois états, changements d'état de l'eau (0 °C, 100 °C), mélanges homogènes et hétérogènes, filtration, décantation, évaporation, conservation de la masse (100 + 20 = 120 g), volume de la glace, distillation : justes.
- 2. Progression : trois états, puis mélanges et masse.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 61. `grandeurs-et-mesures-6e` — relue OK
- 1. Exactitude : conversions (3,7 m = 370 cm, 2 500 mL = 2,5 L, 1,2 km = 1 200 m), durées en base 60 (2 h 45 + 1 h 30 = 4 h 15 ; 14 h 15 → 15 h 40 = 85 min), périmètre du cercle 2 × 3,14 × 5 = 31,4 cm : justes.
- 2. Progression : unités, puis durées et cercle.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques ; indices de méthode.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 62. `grece-et-citoyennete-6e` — corrigée
- 1. Exactitude : cités, Jeux olympiques (776 av. J.-C.), démocratie athénienne, exclusion des femmes, des étrangers et des esclaves, Périclès, Parthénon, ostracisme : justes ; la parenthèse « (une minorité de la population, de l'ordre de 10 à 20 %) » se rapportait aux exclus, alors que ce sont les citoyens qui sont minoritaires.
- 2. Progression : cités indépendantes, puis démocratie.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : démocratie athénienne présentée avec ses limites.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 63. `habiter-6e` — relue OK
- 1. Exactitude : métropole, littoral, désert (chaud ou froid), atouts et contraintes, adaptations (oasis, digues, transports collectifs) : justes.
- 2. Progression : trois façons d'habiter, puis atouts et contraintes.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : modes d'habiter présentés sans hiérarchie.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 64. `habiter-la-terre-6e` — relue OK
- 1. Exactitude : plus de 8 milliards d'humains, concentration dans l'hémisphère nord, en Asie, près de l'eau ; Inde et Chine plus d'un milliard chacune ; accès à l'eau reconnu comme droit humain par l'ONU (2010) ; IDH : justes.
- 2. Progression : où vivent les hommes, puis inégalités.
- 3. Âge : adapté ; inégalités montrées sans misérabilisme.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : comparaison factuelle, sans jugement sur les pays.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 65. `habiter-le-littoral-6e` — relue OK
- 1. Exactitude : interface terre-mer, activités, ports (Marseille, Le Havre, Rotterdam), érosion, montée du niveau de la mer, protection des dunes (oyats) : justes.
- 2. Progression : espace attractif, puis fragile.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 66. `habiter-un-espace-de-faible-densite-6e` — corrigée
- 1. Exactitude : faible densité, contraintes (isolement, services éloignés), activités, aménagements (haut débit, services itinérants), exode rural : justes ; faute d'accent « ecotourisme ».
- 2. Progression : peu d'habitants, puis atouts et contraintes.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : espaces ruraux présentés avec leurs atouts, sans dévalorisation.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 67. `habiter-une-metropole-6e` — corrigée
- 1. Exactitude : concentration et influence, centre et périphérie, atouts et défis, transports collectifs ; Paris plus de 2 millions d'habitants (2,1 millions) : justes ; « plus de 12 millions dans l'agglomération » était faux (unité urbaine de Paris : 11 013 774 habitants au recensement 2023, Insee ; 12,3 millions, c'est l'Île-de-France).
- 2. Progression : ville qui concentre, puis atouts et défis.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : chiffre sourcé (Insee).
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 68. `lumiere-et-son-6e` — relue OK
- 1. Exactitude : propagation rectiligne, 300 000 km/s, objets diffusants (Lune), ombre, son et vibration, 340 m/s, pas de son dans le vide, écho, 6 × 340 = 2 040 m, 680 ÷ 2 = 340 m : justes.
- 2. Progression : lumière, puis son.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques ; indices de méthode.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 69. `masse-et-volume-6e` — relue OK
- 1. Exactitude : masse et balance, volume et éprouvette (lecture du ménisque), 1 mL = 1 cm³, flotter/couler, masses volumiques de l'eau, du bois, du fer, de la glace (0,92 g/cm³), 120 ÷ 40 = 3 : justes ; la masse volumique, approfondie au cycle 4, reste ici introduite simplement.
- 2. Progression : masse et volume, puis flotter ou couler.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 70. `materiaux-et-environnement-6e` — relue OK
- 1. Exactitude : familles de matériaux, propriétés, cycle de vie, analyse du cycle de vie, obsolescence programmée (délit en France depuis 2015), cuivre conducteur : justes.
- 2. Progression : familles de matériaux, puis cycle de vie.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : choix de matériaux argumentés sans marque.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 71. `monotheisme-juif-6e` — corrigée
- 1. Exactitude : polythéisme au Proche-Orient, monothéisme des Hébreux, Bible hébraïque, Abraham, Moïse, David et Salomon (récit biblique), croisement avec l'archéologie, Jérusalem ville sainte des trois religions : justes ; l'exemple « Les Dix Commandements sont donnés à Moïse » présentait un récit religieux comme un fait.
- 2. Progression : un seul Dieu, puis traces et sources.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : récit religieux désormais attribué à sa source (« Selon la Bible ») ; étude des religions comme faits de culture.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 72. `mouvement-et-vitesse-6e` — relue OK
- 1. Exactitude : référentiel, trajectoires, mouvement uniforme, accéléré, ralenti, v = d ÷ t (300 ÷ 2 = 150), × 3,6 (10 m/s = 36 km/h, 5 m/s = 18 km/h), d = v × t (60 × 3 = 180), 100 ÷ 20 = 5 : justes.
- 2. Progression : mouvement et référentiel, puis vitesse moyenne.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 73. `musique-lire-et-chanter-6e` — relue OK
- 1. Exactitude : mesure à 4 temps (valeurs des notes), tempo (lento, andante, allegro), mélodie et harmonie, clé de sol (sol sur la 2e ligne), familles d'instruments, canon : justes.
- 2. Progression : rythme et mélodie, puis voix et écoute.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par question.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 74. `nutrition-et-alimentation-6e` — corrigée
- 1. Exactitude : origine des aliments, besoins (glucides, lipides, protéines, vitamines, eau), équilibre, étiquettes (ingrédients par quantité décroissante) : justes ; la photosynthèse était décrite sans le dioxyde de carbone, alors que le programme de 6e insiste sur ce besoin des végétaux.
- 2. Progression : d'où viennent les aliments, puis équilibre.
- 3. Âge : conseils de santé sans culpabiliser ni stigmatiser le poids.
- 4. Exercices : une seule bonne réponse par QCM (question 1 complétée).
- 5. Neutralité : sans objet ni marque.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 75. `objets-techniques-6e` — relue OK
- 1. Exactitude : besoin, cahier des charges, comparaison de solutions, propriétés des matériaux, chaîne d'information capteur → traitement → actionneur, barrière et robot : justes.
- 2. Progression : du besoin à l'objet, puis matériaux et programmation.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

#### Vérifications

- `npm run ci` lancé localement sur la tête de la pile (partie 4/4, qui contient les parties 1 à 3, commit `2e07f6cd`) : lint, build (aucun fichier modifié après build), contrôles pages / référentiel / expériences / évaluations / artefacts et 1115 tests unitaires passent ; e2e (`npm run test:e2e`, inclus dans `ci`) : 1216 réussis, 1 ignoré, 1 échec `roadmap : acquis sourcés…` (« paragraphes limités à une largeur confortable », page `feuille-de-route.html`), qui échoue à l'identique sur la base `relecture/2026-11-30-lot2b-4` (`391c8219`) dans le même environnement local : sans rapport avec le catalogue
- `node scripts/ux-suivi.mjs --version=X.Y.Z` relancé pour chaque partie (1.116.7 à 1.116.10), sur un commit catalogue présent sur GitHub
- Aucune donnée personnelle collectée, aucun secret dans le code
- Pages HTML : aucun script ni ressource externe (seul l'espace de noms SVG `http://www.w3.org` apparaît), CSP à jour (`npm run build`)
- Textes d'interface dans `web/i18n/*.json` : sans objet
- `docs/actions-manuelles.md` : aucune action humaine nouvelle, hormis les décisions ci-dessus

#### Contrôle humain

Validation du CODEOWNER requise avant fusion. La CI « Grille de relecture » reste rouge tant que la case 7 (et, le cas échéant, les cases des points à trancher) n'est pas cochée par un humain après vérification.

### Lot 3, partie 4/4

#### Résumé / Summary

Lot 3 de la relecture pédagogique (relecture IA, 2026-11-30), partie 4/4 : notions 76 à 100 du lot de 100 (collège 6e, collège cycle 4), de `organisme-et-effort-6e` à `chretientes-et-islam-c4`, dans l'ordre du suivi. Grille v1 (`docs/chantiers/validation-maquettes.md`) ; référence : programmes officiels de l'Éducation nationale (Éduscol, BO). Chaque notion a été lue en entier (`contenu.json`, `fiche.md`, `page.html`) et chaque calcul refait.

**PR empilée** : sa base est la branche de la partie 3/4, pour que le suivi UX (`docs/ux/suivi.json`) reste linéaire. À fusionner seulement après la partie 3/4 ; après cette fusion, changer la base de cette PR pour `main` (GitHub le fait automatiquement si la branche de la partie 3/4 est supprimée).

- **18 notion(s) relue(s) sans modification** : `organisme-et-effort-6e`, `orthographe-grammaticale-6e`, `poesie-6e`, `premieres-civilisations-6e`, `recit-d-aventures-6e`, `regles-vivre-ensemble-6e`, `reperage-et-donnees-6e`, `sujet-verbe-complements-6e`, `symetrie-axiale-6e`, `terre-dans-le-systeme-solaire-6e`, `triangles-et-quadrilateres-6e`, `vocabulaire-et-etymologie-6e`, `algorithmique-et-scratch-c4`, `anglais-3e-c4`, `anglais-4e-c4`, `anglais-5e-c4`, `arts-image-et-representation-c4`, `arts-oeuvre-et-engagement-c4`
- **7 notion(s) corrigée(s)** (version de patch +1, `page.html` régénérés par `npm run build`) : `peuplement-neolithique-6e`, `programmation-et-robots-6e`, `reproduction-et-cycles-de-vie-6e`, `rome-republique-empire-6e`, `temps-du-recit-6e`, `voyages-d-ulysse-6e`, `chretientes-et-islam-c4`
- **0 notion(s) à trancher par le mainteneur**
- Suivi UX régénéré (`node scripts/ux-suivi.mjs --version=1.116.10`) comme l'exige le test e2e, car des notions changent de version.

Aucun champ `relue` / `relue-version` / `relue-grille` n'est ajouté aux `fiche.md` : la grille v1 prévoit une relecture humaine, et le bouton de confirmation humaine est fait pour ça.

#### Type

- Maquette (catalogue) — correction de notions existantes (pas d'issue `maquette-manquante`)
- Moteur (Worker, chat, gabarit, CI)
- Documentation / chantier / décision

#### Corrections apportées

| Notion | Où | Correction | Pourquoi |
|---|---|---|---|
| `peuplement-neolithique-6e` | Introduction | « Il y a plus de 300 000 ans » → « Il y a environ 300 000 ans » | Cohérence avec la leçon et l'exercice |
| `programmation-et-robots-6e` | Paragraphe « Écrire le programme » | « on **déboguer** » → « on **débogue** » | Conjugaison |
| `reproduction-et-cycles-de-vie-6e` | Paragraphe « Cycles de vie » | « quelques jours pour une mouche » → « quelques semaines pour une mouche » | Durée de vie d'une mouche domestique |
| `rome-republique-empire-6e` | Exemple du niveau 1 | « Le Sénat vote les lois. » → « Les citoyens votent les lois dans des assemblées ; le Sénat conseille les magistrats. » | Les lois sont votées par les comices |
| `temps-du-recit-6e` | Paragraphe « Conjuguer au passé simple » | « -ut/-urent (il fut, il eut, il vit, il vint) » → « -ut/-urent (il fut, il eut, il put) ; quelques-uns en -int/-inrent (il vint, il tint) » | « Il vit » est en -it, « il vint » en -int |
| `voyages-d-ulysse-6e` | Exemple « lire un mythe en historien » | « Qui l'a écrit ? Homère. » → « Qui l'a composé ? Homère, selon la tradition. » | L'attribution à Homère est traditionnelle |
| `chretientes-et-islam-c4` | Exemple « les échanges » | « Les savants musulmans traduisent des textes grecs. » → « Les savants du monde musulman traduisent des textes grecs. » | Exactitude : de nombreux traducteurs du monde musulman étaient chrétiens ou juifs |

#### Relecture pédagogique


- 1. Exactitude : définitions, formules, chiffres et corrigés justes
- 2. Progression : niveaux du plus intuitif au plus formel, cohérents avec la fiche
- 3. Adaptation à l'âge : vocabulaire expliqué, aucun contenu inadapté à un mineur
- 4. Exercices : une seule bonne réponse, indices utiles qui ne donnent pas la réponse
- 5. Neutralité et sources : faits distingués des opinions, sources citées quand c'est utile
- 6. Données personnelles : aucune question personnelle, aucun lien externe
- 7. Aperçu de la PR (Cloudflare Pages) ouvert sur téléphone et sur ordinateur

**Critère 7 non coché** : l'aperçu Cloudflare Pages charge les notions depuis l'API de prod (`web/config.json`, `apiUrl`) : il ne montre pas les changements de cette branche. Case laissée décochée.

#### Détail de la relecture par notion

Cases cochées seulement si le critère a été vérifié (contenu lu en entier, calculs refaits). Le critère 7 n'est coché nulle part (voir plus haut).

##### 76. `organisme-et-effort-6e` — relue OK
- 1. Exactitude : besoins des muscles (dioxygène, glucose), fréquences respiratoire et cardiaque au repos et à l'effort, fonctions en relation, transpiration : justes.
- 2. Progression : courir, puis fonctions en relation.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : rien n'est mesuré ni saisi ; aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 77. `orthographe-grammaticale-6e` — relue OK
- 1. Exactitude : test vendre/vendu, participe passé avec être (accord avec le sujet) et avec avoir (COD placé avant : écrites, mangées, prises), accord sujet-verbe éloigné : justes.
- 2. Progression : -er ou -é, puis accords.
- 3. Âge : adapté.
- 4. Exercices : une seule forme correcte par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 78. `peuplement-neolithique-6e` — corrigée
- 1. Exactitude : Homo sapiens en Afrique il y a environ 300 000 ans, chasseurs-cueilleurs, Néolithique au Proche-Orient vers 10 000 av. J.-C., foyers multiples de l'agriculture : justes ; l'intro disait « plus de 300 000 ans » alors que la leçon et l'exercice disent « environ 300 000 ans ».
- 2. Progression : chasseurs-cueilleurs, puis révolution néolithique.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : faits établis par l'archéologie.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 79. `poesie-6e` — relue OK
- 1. Exactitude : vers, strophes, alexandrin, rimes, assonance (Verlaine), allitération en [s] (Racine), comparaison, métaphore, personnification : justes.
- 2. Progression : sons, puis images.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 80. `premieres-civilisations-6e` — relue OK
- 1. Exactitude : Mésopotamie (Tigre, Euphrate) et Égypte (Nil), crue et limon, scribes, cunéiforme vers 3 300 av. J.-C., hiéroglyphes, pharaon, pyramides de Gizeh (Khéops) : justes.
- 2. Progression : civilisations de fleuves, puis écriture et pouvoir.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : croyances égyptiennes présentées comme telles (« considéré comme un dieu »).
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 81. `programmation-et-robots-6e` — corrigée
- 1. Exactitude : capteur, unité de traitement, actionneur, chaîne d'information, algorithme et programme, boucles, tests, variables, débogage : justes ; faute de conjugaison « on déboguer ».
- 2. Progression : capteurs et actionneurs, puis programme.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : Scratch et Blockly cités comme outils, sans publicité.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 82. `recit-d-aventures-6e` — relue OK
- 1. Exactitude : schéma narratif, péripéties, Robinson Crusoé (Defoe), L'Île au trésor (Stevenson), Vingt mille lieues sous les mers (Verne), narrateur personnage ou extérieur : justes.
- 2. Progression : héros et péripéties, puis narrateur.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 83. `regles-vivre-ensemble-6e` — relue OK
- 1. Exactitude : règlement intérieur, respect, discriminations punies par la loi (délit), racisme, sexisme, harcèlement, 3018, égalité devant la loi : justes.
- 2. Progression : entrer au collège, puis lois et discriminations.
- 3. Âge : ton bienveillant ; renvoi vers un adulte.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : aucune catégorie stigmatisée.
- 6. Données personnelles : le 3018 est un numéro national d'aide ; aucune question sur l'élève, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 84. `reperage-et-donnees-6e` — relue OK
- 1. Exactitude : abscisse sur une droite graduée, pas de graduation, diagrammes en bâtons et circulaire, angle = effectif ÷ total × 360° (90°, 180°, 72°) : justes.
- 2. Progression : graduations, puis diagrammes.
- 3. Âge : adapté ; les nombres négatifs renvoyés à plus tard.
- 4. Exercices : réponses uniques ; indices de méthode.
- 5. Neutralité : sans objet.
- 6. Données personnelles : le sondage porte sur des effectifs fictifs ; rien n'est demandé à l'élève ; aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 85. `reproduction-et-cycles-de-vie-6e` — corrigée
- 1. Exactitude : cycle de vie, métamorphoses (papillon, grenouille), reproduction sexuée et asexuée (bouture, bulbe, stolon du fraisier), pollinisation, fécondation, graines : justes ; « quelques jours pour une mouche » sous-estimait la durée de vie (œuf à adulte en une à deux semaines, adulte pendant quelques semaines).
- 2. Progression : cycles de vie, puis reproduction.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 86. `rome-republique-empire-6e` — corrigée
- 1. Exactitude : fondation légendaire en 753 av. J.-C., République en 509, consuls annuels, légions, Auguste premier empereur en 27 av. J.-C., pax romana, romanisation : justes ; « Le Sénat vote les lois » était faux : sous la République, les lois sont votées par les citoyens réunis en assemblées (comices), le Sénat conseille.
- 2. Progression : légende et ville, puis Empire et romanisation.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : légende distinguée du fait (« Selon la légende »).
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 87. `sujet-verbe-complements-6e` — relue OK
- 1. Exactitude : phrase simple, sujet, COD, COI, compléments circonstanciels déplaçables, attribut du sujet après un verbe d'état : justes.
- 2. Progression : noyau de la phrase, puis fonctions.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 88. `symetrie-axiale-6e` — relue OK
- 1. Exactitude : symétrique d'un point (axe médiatrice de [AA']), conservation des longueurs, angles, aires et du parallélisme, construction à l'équerre et au compas, 4 + 4 = 8 cm : justes et au programme de 6e (2025).
- 2. Progression : miroir et pliage, puis propriétés.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 89. `temps-du-recit-6e` — corrigée
- 1. Exactitude : imparfait du décor, passé simple de l'action, terminaisons -a/-èrent et -it/-irent, être, avoir, aller, faire, venir, ouvrir : justes ; la liste « -ut/-urent (il fut, il eut, il vit, il vint) » rangeait « il vit » (-it) et « il vint » (-int) parmi les verbes en -ut.
- 2. Progression : décor et action, puis conjugaison.
- 3. Âge : adapté.
- 4. Exercices : une seule forme correcte par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 90. `terre-dans-le-systeme-solaire-6e` — relue OK
- 1. Exactitude : rotation 24 h, révolution 365,25 jours, révolution de la Lune environ 27 jours, éclipses de Soleil et de Lune, gravitation, huit planètes, consigne de sécurité (lunettes spéciales) : justes.
- 2. Progression : planète en mouvement, puis éclipses et gravitation.
- 3. Âge : consigne de protection des yeux bien présente.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 91. `triangles-et-quadrilateres-6e` — relue OK
- 1. Exactitude : triangles particuliers, somme des angles 180° (au programme de 6e depuis 2025), 180 − 110 = 70, 180 ÷ 3 = 60, quadrilatères particuliers, diagonales, codage, angles opposés du losange : justes.
- 2. Progression : propriétés des triangles, puis quadrilatères.
- 3. Âge : adapté.
- 4. Exercices : réponses uniques ; indices de méthode.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 92. `vocabulaire-et-etymologie-6e` — relue OK
- 1. Exactitude : étymologie latine (aqua, manus) et grecque (télé, phone, géo, graphein, chrono, mètre), emprunts (pizza, algèbre, week-end, kayak), polysémie, sympathique : justes.
- 2. Progression : racines, puis emprunts et sens.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 93. `voyages-d-ulysse-6e` — corrigée
- 1. Exactitude : polythéisme grec, Odyssée attribuée à Homère, retour d'Ulysse après dix ans, Polyphème et « Personne », Odyssée comme source littéraire et religieuse croisée avec l'archéologie : justes ; l'exemple « Qui l'a écrit ? Homère » contredisait « attribuée à Homère ».
- 2. Progression : dieux et récits, puis sources.
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : mythe distingué d'un récit historique ; attribution à Homère présentée comme une tradition.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 94. `algorithmique-et-scratch-c4` — relue OK
- 1. Exactitude : séquence, boucles (répéter, tant que), conditions, variables, somme 1 + … + 5 = 15 et 1 + … + 4 = 10, programme de calcul 3x + 2 (x = 4 → 14), fonction, débogage : justes.
- 2. Progression : briques de base (5e), puis programmes de calcul et fonctions (4e/3e).
- 3. Âge : adapté au cycle 4.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : Scratch et Python cités comme outils.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 95. `anglais-3e-c4` — relue OK
- 1. Exactitude : conditionnels réel et irréel (If I were…), passif be + participe passé, opinion, discours rapporté avec recul des temps, connecteurs : justes.
- 2. Progression : hypothèses et passif, puis opinion.
- 3. Âge : adapté à la 3e.
- 4. Exercices : une seule forme correcte par QCM.
- 5. Neutralité : débat sur le recyclage sans opinion imposée.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 96. `anglais-4e-c4` — relue OK
- 1. Exactitude : present perfect (expérience, résultat, for/since), will et be going to, modaux can/must/should/may + base verbale : justes.
- 2. Progression : present perfect, puis futur et modaux.
- 3. Âge : adapté à la 4e.
- 4. Exercices : une seule forme correcte par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : les projets sont en QCM ; rien n'est demandé à l'élève ; aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 97. `anglais-5e-c4` — relue OK
- 1. Exactitude : prétérit (-ed, irréguliers go/see/have/be), didn't + base, Did you…?, comparatif et superlatif (good/better/the best, bad/worse/the worst) : justes.
- 2. Progression : prétérit, puis comparer.
- 3. Âge : adapté à la 5e.
- 4. Exercices : une seule forme correcte par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : les vacances sont racontées en QCM ; rien n'est demandé à l'élève ; aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 98. `arts-image-et-representation-c4` — relue OK
- 1. Exactitude : représentation, cadrage, point de vue (plongée, contre-plongée), ressemblance, dispositif, fabrication et diffusion des images, détournement : justes.
- 2. Progression : représenter le réel (5e), puis dispositif (4e).
- 3. Âge : adapté.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : sans objet.
- 6. Données personnelles : le photomontage reste en classe ; aucune publication ni lien.
- 7. Aperçu : non vérifié (API de prod).

##### 99. `arts-oeuvre-et-engagement-c4` — relue OK
- 1. Exactitude : Guernica (Picasso, 1937, bombardement), art engagé, art contemporain (installation, performance, land art, street art) : justes.
- 2. Progression : témoigner, puis espace public.
- 3. Âge : évocation de la guerre sans image choquante.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : engagement de l'art présenté sans prise de parti politique.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 100. `chretientes-et-islam-c4` — corrigée
- 1. Exactitude : chute de l'Empire d'Occident (476), Byzance, chrétienté latine, prédication de Mahomet, hégire (622), croisades (1096-1291), transmissions (al-Andalus, Tolède, chiffres venus d'Inde, papier) : justes ; « les savants musulmans traduisent » remplacé par « les savants du monde musulman », car beaucoup de traducteurs étaient chrétiens ou juifs.
- 2. Progression : trois mondes, puis guerre et échanges.
- 3. Âge : adapté à la 5e.
- 4. Exercices : une seule bonne réponse par QCM.
- 5. Neutralité : religions présentées à égalité ; « l'historien étudie sans parti pris ».
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

#### Vérifications

- `npm run ci` lancé localement sur la tête de la pile (partie 4/4, qui contient les parties 1 à 3, commit `2e07f6cd`) : lint, build (aucun fichier modifié après build), contrôles pages / référentiel / expériences / évaluations / artefacts et 1115 tests unitaires passent ; e2e (`npm run test:e2e`, inclus dans `ci`) : 1216 réussis, 1 ignoré, 1 échec `roadmap : acquis sourcés…` (« paragraphes limités à une largeur confortable », page `feuille-de-route.html`), qui échoue à l'identique sur la base `relecture/2026-11-30-lot2b-4` (`391c8219`) dans le même environnement local : sans rapport avec le catalogue
- `node scripts/ux-suivi.mjs --version=X.Y.Z` relancé pour chaque partie (1.116.7 à 1.116.10), sur un commit catalogue présent sur GitHub
- Aucune donnée personnelle collectée, aucun secret dans le code
- Pages HTML : aucun script ni ressource externe (seul l'espace de noms SVG `http://www.w3.org` apparaît), CSP à jour (`npm run build`)
- Textes d'interface dans `web/i18n/*.json` : sans objet
- `docs/actions-manuelles.md` : aucune action humaine nouvelle, hormis les décisions ci-dessus

#### Contrôle humain

Validation du CODEOWNER requise avant fusion. La CI « Grille de relecture » reste rouge tant que la case 7 (et, le cas échéant, les cases des points à trancher) n'est pas cochée par un humain après vérification.

## Lot 4

### Lot 4, partie 1/4

#### Résumé / Summary

Lot 4 de la relecture pédagogique (relecture IA, 2026-11-30), partie 1/4 : notions 1 à 25 du lot de 100 (collège cycle 4), de `colonisations-c4` à `sante-et-prevention-c4`, dans l'ordre du suivi. Grille v1 (`docs/chantiers/validation-maquettes.md`) ; référence : programmes officiels de l'Éducation nationale (Éduscol, BO). Chaque notion a été lue en entier (`contenu.json`, `fiche.md`, `page.html`) et chaque calcul refait.

- **23 notion(s) relue(s) sans modification** : `colonisations-c4`, `conception-et-prototypage-c4`, `croquis-et-cartes-c4`, `denoncer-les-travers-de-la-societe-c4`, `ecrire-et-reecrire-c4`, `energie-et-materiaux-c4`, `eps-endurance-et-sante-c4`, `eps-sports-collectifs-et-arbitrage-c4`, `esprit-critique-et-medias-c4`, `grammaire-de-la-phrase-5e-c4`, `meteo-et-climat-c4`, `microbes-et-sante-c4`, `musique-creation-et-engagement-c4`, `musique-genres-et-formes-c4`, `notion-de-fonction-c4`, `numerique-et-donnees-c4`, `objets-connectes-et-programmation-c4`, `parallelogrammes-et-symetrie-centrale-c4`, `pourcentages-et-evolutions-c4`, `question-demographique-c4`, `racines-carrees-c4`, `recits-d-aventures-et-voyages-c4`, `sante-et-prevention-c4`
- **2 notion(s) corrigée(s)** (version de patch +1, `page.html` régénérés par `npm run build`) : `defense-et-paix-c4`, `feodalite-eglise-et-pouvoirs-c4`
- **0 notion(s) à trancher par le mainteneur**
- Suivi UX régénéré (`node scripts/ux-suivi.mjs --version=1.116.11`) comme l'exige le test e2e, car des notions changent de version.

Aucun champ `relue` / `relue-version` / `relue-grille` n'est ajouté aux `fiche.md` : la grille v1 prévoit une relecture humaine, et le bouton de confirmation humaine est fait pour ça.

#### Type

- Maquette (catalogue) — correction de notions existantes (pas d'issue `maquette-manquante`)
- Moteur (Worker, chat, gabarit, CI)
- Documentation / chantier / décision

**Base** : la partie 1/4 part de la tête de `relecture/2026-11-30-lot3-4` (fin du lot 3), pour que le suivi UX reste linéaire. À fusionner seulement après la pile du lot 3.

#### Corrections apportées

| Notion | Où | Correction | Pourquoi |
|---|---|---|---|
| `defense-et-paix-c4` | § Défense nationale | « service militaire obligatoire suspendu depuis 1997 » remplace la phrase sur le SNU | phrase confuse : le SNU n'a jamais été un service militaire ; c'est le service militaire obligatoire qui est suspendu (loi de 1997) |
| `feodalite-eglise-et-pouvoirs-c4` | Situation, question | « Qui célèbre les baptêmes et les mariages au village ? » | les registres paroissiaux sont postérieurs au XIIIe siècle (généralisés au XVIe, ordonnance de Villers-Cotterêts, 1539) : anachronisme |

#### Relecture pédagogique


- 1. Exactitude : définitions, formules, chiffres et corrigés justes
- 2. Progression : niveaux du plus intuitif au plus formel, cohérents avec la fiche
- 3. Adaptation à l'âge : vocabulaire expliqué, aucun contenu inadapté à un mineur
- 4. Exercices : une seule bonne réponse, indices utiles qui ne donnent pas la réponse
- 5. Neutralité et sources : faits distingués des opinions, sources citées quand c'est utile
- 6. Données personnelles : aucune question personnelle, aucun lien externe
- 7. Aperçu de la PR (Cloudflare Pages) ouvert sur téléphone et sur ordinateur

**Critère 7 non coché** : l'aperçu Cloudflare Pages charge les notions depuis l'API de prod (`web/config.json`, `apiUrl`) : il ne montre pas les changements de cette branche. Case laissée décochée.

#### Détail de la relecture par notion

Cases cochées seulement si le critère a été vérifié (contenu lu en entier, calculs refaits). Le critère 7 n'est coché nulle part (voir plus haut).

##### 1. `colonisations-c4` — relue OK
- 1. Exactitude : contenu lu en entier (pourquoi coloniser ?, vivre sous la colonisation) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Pourquoi coloniser ? puis Vivre sous la colonisation, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (4e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 2. `conception-et-prototypage-c4` — relue OK
- 1. Exactitude : contenu lu en entier (du besoin à la solution, prototype et test) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Du besoin à la solution puis Prototype et test, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (5e, 4e, 3e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 3. `croquis-et-cartes-c4` — relue OK
- 1. Exactitude : contenu lu en entier (lire une carte, construire un croquis) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Lire une carte puis Construire un croquis, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (5e, 4e, 3e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 4. `defense-et-paix-c4` — corrigée
- 1. Exactitude : contenu lu en entier (la défense nationale, paix et sécurité collective) ; définitions, dates, chiffres et corrigés vérifiés après correction.
- 2. Progression : La défense nationale puis Paix et sécurité collective, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (3e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 5. `denoncer-les-travers-de-la-societe-c4` — relue OK
- 1. Exactitude : contenu lu en entier (satire et ironie, voltaire et le conte philosophique) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Satire et ironie puis Voltaire et le conte philosophique, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (3e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 6. `ecrire-et-reecrire-c4` — relue OK
- 1. Exactitude : contenu lu en entier (planifier et argumenter, réécrire pour améliorer) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Planifier et argumenter puis Réécrire pour améliorer, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (5e, 4e, 3e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 7. `energie-et-materiaux-c4` — relue OK
- 1. Exactitude : contenu lu en entier (chaîne d'énergie, cycle de vie et économie circulaire) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Chaîne d'énergie puis Cycle de vie et économie circulaire, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (5e, 4e, 3e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 8. `eps-endurance-et-sante-c4` — relue OK
- 1. Exactitude : contenu lu en entier (connaître ses limites, construire son projet) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Connaître ses limites puis Construire son projet, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (5e, 4e, 3e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 9. `eps-sports-collectifs-et-arbitrage-c4` — relue OK
- 1. Exactitude : contenu lu en entier (tactique et rôles, règles et arbitrage) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Tactique et rôles puis Règles et arbitrage, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (5e, 4e, 3e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 10. `esprit-critique-et-medias-c4` — relue OK
- 1. Exactitude : contenu lu en entier (vérifier l'information, biais et complotisme) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Vérifier l'information puis Biais et complotisme, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (5e, 4e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 11. `feodalite-eglise-et-pouvoirs-c4` — corrigée
- 1. Exactitude : contenu lu en entier (une société d'ordres, L'Église et les rois) ; définitions, dates, chiffres et corrigés vérifiés après correction.
- 2. Progression : Une société d'ordres puis L'Église et les rois, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (5e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 12. `grammaire-de-la-phrase-5e-c4` — relue OK
- 1. Exactitude : contenu lu en entier (fonctions et expansions, propositions) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Fonctions et expansions puis Propositions, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (5e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 13. `meteo-et-climat-c4` — relue OK
- 1. Exactitude : contenu lu en entier (atmosphère et vents, météo et climat) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Atmosphère et vents puis Météo et climat, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (4e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 14. `microbes-et-sante-c4` — relue OK
- 1. Exactitude : contenu lu en entier (des êtres microscopiques, se protéger) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Des êtres microscopiques puis Se protéger, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (4e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 15. `musique-creation-et-engagement-c4` — relue OK
- 1. Exactitude : contenu lu en entier (créer et arranger, chansons et engagement) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Créer et arranger puis Chansons et engagement, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (3e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 16. `musique-genres-et-formes-c4` — relue OK
- 1. Exactitude : contenu lu en entier (genres et époques, formes et écoute) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Genres et époques puis Formes et écoute, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (5e, 4e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 17. `notion-de-fonction-c4` — relue OK
- 1. Exactitude : contenu lu en entier (image et antécédent, représentation graphique) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Image et antécédent puis Représentation graphique, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (3e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 18. `numerique-et-donnees-c4` — relue OK
- 1. Exactitude : contenu lu en entier (mes traces et mes données, droits et responsabilités) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Mes traces et mes données puis Droits et responsabilités, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (4e, 3e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 19. `objets-connectes-et-programmation-c4` — relue OK
- 1. Exactitude : contenu lu en entier (capteurs, programme, actionneurs, réseaux et responsabilités) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Capteurs, programme, actionneurs puis Réseaux et responsabilités, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (4e, 3e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 20. `parallelogrammes-et-symetrie-centrale-c4` — relue OK
- 1. Exactitude : contenu lu en entier (le parallélogramme, la symétrie centrale) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Le parallélogramme puis La symétrie centrale, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (5e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 21. `pourcentages-et-evolutions-c4` — relue OK
- 1. Exactitude : contenu lu en entier (calculer un pourcentage, augmentation et réduction) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Calculer un pourcentage puis Augmentation et réduction, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (5e, 4e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 22. `question-demographique-c4` — relue OK
- 1. Exactitude : contenu lu en entier (une population qui croît, inégal accès aux ressources) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Une population qui croît puis Inégal accès aux ressources, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (5e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 23. `racines-carrees-c4` — relue OK
- 1. Exactitude : contenu lu en entier (définition, règles de calcul) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Définition puis Règles de calcul, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (3e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 24. `recits-d-aventures-et-voyages-c4` — relue OK
- 1. Exactitude : contenu lu en entier (le héros et l'épreuve, narration et description) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Le héros et l'épreuve puis Narration et description, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (5e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 25. `sante-et-prevention-c4` — relue OK
- 1. Exactitude : contenu lu en entier (habitudes de vie, addictions et prévention) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Habitudes de vie puis Addictions et prévention, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (3e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

#### Vérifications

- `npm run ci` lancé localement sur la tête de la pile (partie 4/4 avec les commits des décisions du mainteneur, commit `1ca01b2b`, et avant eux `5ff7c1dd`) : lint, build (aucun fichier modifié après build), contrôles pages / référentiel / expériences / évaluations / artefacts et 1115 tests unitaires passent ; e2e (`npm run test:e2e`, inclus dans `ci`) : 1216 réussis, 1 ignoré, 1 échec `roadmap : acquis sourcés…` (« paragraphes limités à une largeur confortable », page `feuille-de-route.html`), qui échoue déjà à l'identique sur la base `relecture/2026-11-30-lot2b-4` (`391c8219`) : sans rapport avec le catalogue
- `node scripts/ux-suivi.mjs --version=X.Y.Z` relancé pour chaque partie (1.116.11 à 1.116.14, puis 1.116.15 pour les décisions du mainteneur), sur un commit catalogue présent sur GitHub
- Aucune donnée personnelle collectée, aucun secret dans le code
- Pages HTML : aucun script ni ressource externe (seul l'espace de noms SVG `http://www.w3.org` apparaît), CSP à jour (`npm run build`)
- Textes d'interface dans `web/i18n/*.json` : sans objet
- `docs/actions-manuelles.md` : aucune action humaine nouvelle, hormis les décisions ci-dessus

#### Contrôle humain

Validation du CODEOWNER requise avant fusion. La CI « Grille de relecture » reste rouge tant que la case 7 (et, le cas échéant, les cases des points à trancher) n'est pas cochée par un humain après vérification.

### Lot 4, partie 2/4

#### Résumé / Summary

Lot 4 de la relecture pédagogique (relecture IA, 2026-11-30), partie 2/4 : notions 26 à 50 du lot de 100 (collège cycle 4, lycée), de `signaux-et-information-c4` à `emc-justice-et-securite-l`, dans l'ordre du suivi. Grille v1 (`docs/chantiers/validation-maquettes.md`) ; référence : programmes officiels de l'Éducation nationale (Éduscol, BO). Chaque notion a été lue en entier (`contenu.json`, `fiche.md`, `page.html`) et chaque calcul refait.

**PR empilée** : sa base est la branche de la partie 1/4, pour que le suivi UX (`docs/ux/suivi.json`) reste linéaire. À fusionner seulement après la partie 1/4 ; après cette fusion, changer la base de cette PR pour `main` (GitHub le fait automatiquement si la branche de la partie 1/4 est supprimée).

- **22 notion(s) relue(s) sans modification** : `signaux-et-information-c4`, `societe-et-culture-au-xixe-c4`, `traites-et-esclavage-c4`, `transformations-chimiques-c4`, `triangles-et-constructions-c4`, `trigonometrie-triangle-rectangle-c4`, `vocabulaire-et-orthographe-c4`, `algorithmique-python-l`, `anglais-culture-et-civilisation-l`, `anglais-expression-orale-et-ecrite-l`, `anglais-grammaire-et-temps-l`, `antiquite-democratie-et-empire-l`, `argumentation-et-litterature-d-idees-l`, `arts-plastiques-creation-et-engagement-l`, `biodiversite-et-ecosystemes-l`, `cerveau-et-plasticite-l`, `conversions-d-energie-l`, `domestication-et-selection-l`, `dynamiques-regionales-et-developpement-l`, `emc-democratie-et-institutions-l`, `emc-egalite-et-lutte-discriminations-l`, `emc-justice-et-securite-l`
- **3 notion(s) corrigée(s)** (version de patch +1, `page.html` régénérés par `npm run build`) : `acides-bases-et-ph-l`, `convexite-l`, `emc-engagement-et-defense-l`
- **0 notion(s) à trancher par le mainteneur**
- Suivi UX régénéré (`node scripts/ux-suivi.mjs --version=1.116.12`) comme l'exige le test e2e, car des notions changent de version.

Aucun champ `relue` / `relue-version` / `relue-grille` n'est ajouté aux `fiche.md` : la grille v1 prévoit une relecture humaine, et le bouton de confirmation humaine est fait pour ça.

#### Type

- Maquette (catalogue) — correction de notions existantes (pas d'issue `maquette-manquante`)
- Moteur (Worker, chat, gabarit, CI)
- Documentation / chantier / décision

#### Corrections apportées

| Notion | Où | Correction | Pourquoi |
|---|---|---|---|
| `acides-bases-et-ph-l` | Situation, question 2 | la dilution par 10 porte sur une solution d'acide fort (acide chlorhydrique) de pH 2 | « diluer par 10 → pH + 1 » n'est vrai que pour un acide fort ; le jus de citron est un acide faible |
| `convexite-l` | Situation, titre | « La courbe de croissance » | accord (« le courbe ») |
| `emc-engagement-et-defense-l` | § Défense | JDC « entre 16 et 25 ans après le recensement (souvent vers 17 ans) » ; mention du SNU retirée | le paragraphe disait 16–18 ans alors que l'exercice dit 16 à 25 ans ; avenir du SNU incertain |

#### Relecture pédagogique


- 1. Exactitude : définitions, formules, chiffres et corrigés justes
- 2. Progression : niveaux du plus intuitif au plus formel, cohérents avec la fiche
- 3. Adaptation à l'âge : vocabulaire expliqué, aucun contenu inadapté à un mineur
- 4. Exercices : une seule bonne réponse, indices utiles qui ne donnent pas la réponse
- 5. Neutralité et sources : faits distingués des opinions, sources citées quand c'est utile
- 6. Données personnelles : aucune question personnelle, aucun lien externe
- 7. Aperçu de la PR (Cloudflare Pages) ouvert sur téléphone et sur ordinateur

**Critère 7 non coché** : l'aperçu Cloudflare Pages charge les notions depuis l'API de prod (`web/config.json`, `apiUrl`) : il ne montre pas les changements de cette branche. Case laissée décochée.

#### Détail de la relecture par notion

Cases cochées seulement si le critère a été vérifié (contenu lu en entier, calculs refaits). Le critère 7 n'est coché nulle part (voir plus haut).

##### 26. `signaux-et-information-c4` — relue OK
- 1. Exactitude : contenu lu en entier (lumière et son, transmettre une information) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Lumière et son puis Transmettre une information, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (4e, 3e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 27. `societe-et-culture-au-xixe-c4` — relue OK
- 1. Exactitude : contenu lu en entier (régimes et droits, arts et idées) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Régimes et droits puis Arts et idées, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (4e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 28. `traites-et-esclavage-c4` — relue OK
- 1. Exactitude : contenu lu en entier (un commerce d'êtres humains, résistance et abolition) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Un commerce d'êtres humains puis Résistance et abolition, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (4e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 29. `transformations-chimiques-c4` — relue OK
- 1. Exactitude : contenu lu en entier (réactifs et produits, conservation de la masse et équation) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Réactifs et produits puis Conservation de la masse et équation, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (4e, 3e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 30. `triangles-et-constructions-c4` — relue OK
- 1. Exactitude : contenu lu en entier (angles et côtés, droites remarquables) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Angles et côtés puis Droites remarquables, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (5e, 4e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 31. `trigonometrie-triangle-rectangle-c4` — relue OK
- 1. Exactitude : contenu lu en entier (cosinus, sinus, tangente, calculer une longueur ou un angle) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Cosinus, sinus, tangente puis Calculer une longueur ou un angle, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (4e, 3e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 32. `vocabulaire-et-orthographe-c4` — relue OK
- 1. Exactitude : contenu lu en entier (accords et homophones, lexique et registres) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Accords et homophones puis Lexique et registres, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau cycle 4 (5e, 4e, 3e).
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 33. `acides-bases-et-ph-l` — corrigée
- 1. Exactitude : contenu lu en entier (couples et ph, acide fort, faible et dosage) ; définitions, dates, chiffres et corrigés vérifiés après correction.
- 2. Progression : Couples et pH puis Acide fort, faible et dosage, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 1re.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 34. `algorithmique-python-l` — relue OK
- 1. Exactitude : contenu lu en entier (briques de base en python, algorithmes classiques) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Briques de base en Python puis Algorithmes classiques, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 35. `anglais-culture-et-civilisation-l` — relue OK
- 1. Exactitude : contenu lu en entier (thématiques, analyser un document) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Thématiques puis Analyser un document, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 36. `anglais-expression-orale-et-ecrite-l` — relue OK
- 1. Exactitude : contenu lu en entier (structurer, parler et comprendre) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Structurer puis Parler et comprendre, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 1re.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 37. `anglais-grammaire-et-temps-l` — relue OK
- 1. Exactitude : contenu lu en entier (temps et modaux, passif, conditionnel et discours rapporté) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Temps et modaux puis Passif, conditionnel et discours rapporté, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 38. `antiquite-democratie-et-empire-l` — relue OK
- 1. Exactitude : contenu lu en entier (athènes : la démocratie, rome : de la cité à l'empire) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Athènes : la démocratie puis Rome : de la cité à l'empire, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 39. `argumentation-et-litterature-d-idees-l` — relue OK
- 1. Exactitude : contenu lu en entier (genres et stratégies, dissertation et commentaire) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Genres et stratégies puis Dissertation et commentaire, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 40. `arts-plastiques-creation-et-engagement-l` — relue OK
- 1. Exactitude : contenu lu en entier (analyser une œuvre, création et art contemporain) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Analyser une œuvre puis Création et art contemporain, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 41. `biodiversite-et-ecosystemes-l` — relue OK
- 1. Exactitude : contenu lu en entier (trois niveaux de diversité, impacts humains et services) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Trois niveaux de diversité puis Impacts humains et services, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 42. `cerveau-et-plasticite-l` — relue OK
- 1. Exactitude : contenu lu en entier (neurones et synapses, la plasticité) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Neurones et synapses puis La plasticité, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau Tle.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 43. `conversions-d-energie-l` — relue OK
- 1. Exactitude : contenu lu en entier (formes et conversions, rendement et pertes) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Formes et conversions puis Rendement et pertes, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 1re.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 44. `convexite-l` — corrigée
- 1. Exactitude : contenu lu en entier (convexe ou concave, dérivée seconde et inflexion) ; définitions, dates, chiffres et corrigés vérifiés après correction.
- 2. Progression : Convexe ou concave puis Dérivée seconde et inflexion, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau Tle.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 45. `domestication-et-selection-l` — relue OK
- 1. Exactitude : contenu lu en entier (de la plante sauvage à la plante cultivée, techniques modernes et enjeux) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : De la plante sauvage à la plante cultivée puis Techniques modernes et enjeux, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau Tle.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 46. `dynamiques-regionales-et-developpement-l` — relue OK
- 1. Exactitude : contenu lu en entier (mesurer le développement, dynamiques régionales) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Mesurer le développement puis Dynamiques régionales, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau Tle.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 47. `emc-democratie-et-institutions-l` — relue OK
- 1. Exactitude : contenu lu en entier (institutions et séparation des pouvoirs, participer) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Institutions et séparation des pouvoirs puis Participer, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 48. `emc-egalite-et-lutte-discriminations-l` — relue OK
- 1. Exactitude : contenu lu en entier (égalité et discriminations, prévenir et agir) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Égalité et discriminations puis Prévenir et agir, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 49. `emc-engagement-et-defense-l` — corrigée
- 1. Exactitude : contenu lu en entier (défense et sécurité, solidarité et engagement) ; définitions, dates, chiffres et corrigés vérifiés après correction.
- 2. Progression : Défense et sécurité puis Solidarité et engagement, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 50. `emc-justice-et-securite-l` — relue OK
- 1. Exactitude : contenu lu en entier (organisation de la justice, droits des personnes poursuivies) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Organisation de la justice puis Droits des personnes poursuivies, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 1re.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

#### Vérifications

- `npm run ci` lancé localement sur la tête de la pile (partie 4/4 avec les commits des décisions du mainteneur, commit `1ca01b2b`, et avant eux `5ff7c1dd`) : lint, build (aucun fichier modifié après build), contrôles pages / référentiel / expériences / évaluations / artefacts et 1115 tests unitaires passent ; e2e (`npm run test:e2e`, inclus dans `ci`) : 1216 réussis, 1 ignoré, 1 échec `roadmap : acquis sourcés…` (« paragraphes limités à une largeur confortable », page `feuille-de-route.html`), qui échoue déjà à l'identique sur la base `relecture/2026-11-30-lot2b-4` (`391c8219`) : sans rapport avec le catalogue
- `node scripts/ux-suivi.mjs --version=X.Y.Z` relancé pour chaque partie (1.116.11 à 1.116.14, puis 1.116.15 pour les décisions du mainteneur), sur un commit catalogue présent sur GitHub
- Aucune donnée personnelle collectée, aucun secret dans le code
- Pages HTML : aucun script ni ressource externe (seul l'espace de noms SVG `http://www.w3.org` apparaît), CSP à jour (`npm run build`)
- Textes d'interface dans `web/i18n/*.json` : sans objet
- `docs/actions-manuelles.md` : aucune action humaine nouvelle, hormis les décisions ci-dessus

#### Contrôle humain

Validation du CODEOWNER requise avant fusion. La CI « Grille de relecture » reste rouge tant que la case 7 (et, le cas échéant, les cases des points à trancher) n'est pas cochée par un humain après vérification.

### Lot 4, partie 3/4

#### Résumé / Summary

Lot 4 de la relecture pédagogique (relecture IA, 2026-11-30), partie 3/4 : notions 51 à 75 du lot de 100 (lycée), de `emc-libertes-et-droits-l` à `nsi-bases-de-donnees-et-systemes-l`, dans l'ordre du suivi. Grille v1 (`docs/chantiers/validation-maquettes.md`) ; référence : programmes officiels de l'Éducation nationale (Éduscol, BO). Chaque notion a été lue en entier (`contenu.json`, `fiche.md`, `page.html`) et chaque calcul refait.

**PR empilée** : sa base est la branche de la partie 2/4, pour que le suivi UX (`docs/ux/suivi.json`) reste linéaire. À fusionner seulement après la partie 2/4 ; après cette fusion, changer la base de cette PR pour `main` (GitHub le fait automatiquement si la branche de la partie 2/4 est supprimée).

- **23 notion(s) relue(s) sans modification** : `emc-libertes-et-droits-l`, `emc-numerique-et-citoyennete-l`, `ensembles-et-logique-l`, `eps-sante-et-performance-l`, `espaces-et-puissances-mondiales-l`, `fonctions-de-reference-et-transformations-l`, `geometrie-repere-l`, `guerre-froide-et-decolonisation-l`, `guerres-mondiales-et-memoires-l`, `hggsp-puissance-et-frontieres-l`, `hggsp-savoirs-et-memoires-l`, `inequations-et-signe-l`, `langue-et-style-l`, `limites-de-suites-l`, `lois-de-l-electricite-l`, `lois-et-concentration-l`, `mediterranee-medievale-l`, `microbiote-et-sante-l`, `mouvement-et-interactions-l`, `musique-ecoute-creation-et-histoire-l`, `nombres-complexes-l`, `nsi-algorithmes-et-donnees-l`, `nsi-bases-de-donnees-et-systemes-l`
- **2 notion(s) corrigée(s)** (version de patch +1, `page.html` régénérés par `npm run build`) : `france-et-europe-dans-la-mondialisation-l`, `hlp-humanites-litterature-et-philosophie-l`
- **0 notion(s) à trancher par le mainteneur**
- Suivi UX régénéré (`node scripts/ux-suivi.mjs --version=1.116.13`) comme l'exige le test e2e, car des notions changent de version.

Aucun champ `relue` / `relue-version` / `relue-grille` n'est ajouté aux `fiche.md` : la grille v1 prévoit une relecture humaine, et le bouton de confirmation humaine est fait pour ça.

#### Type

- Maquette (catalogue) — correction de notions existantes (pas d'issue `maquette-manquante`)
- Moteur (Worker, chat, gabarit, CI)
- Documentation / chantier / décision

#### Corrections apportées

| Notion | Où | Correction | Pourquoi |
|---|---|---|---|
| `france-et-europe-dans-la-mondialisation-l` | § France | « 7e rang mondial environ pour le PIB » | la France est autour du 7e rang (PIB nominal, FMI), pas du 9e |
| `france-et-europe-dans-la-mondialisation-l` | § Europe | « euro pour 21 États depuis l'entrée de la Bulgarie en 2026 » | la Bulgarie a adopté l'euro le 1er janvier 2026 |
| `hlp-humanites-litterature-et-philosophie-l` | § Programme | objets d'étude officiels : 1re « Les pouvoirs de la parole », « Les représentations du monde » ; Tle « La recherche de soi », « L'humanité en question » | « l'art de la conversation » et « les révolutions du savoir » ne sont pas des objets d'étude du programme (BO 2019) |

#### Relecture pédagogique


- 1. Exactitude : définitions, formules, chiffres et corrigés justes
- 2. Progression : niveaux du plus intuitif au plus formel, cohérents avec la fiche
- 3. Adaptation à l'âge : vocabulaire expliqué, aucun contenu inadapté à un mineur
- 4. Exercices : une seule bonne réponse, indices utiles qui ne donnent pas la réponse
- 5. Neutralité et sources : faits distingués des opinions, sources citées quand c'est utile
- 6. Données personnelles : aucune question personnelle, aucun lien externe
- 7. Aperçu de la PR (Cloudflare Pages) ouvert sur téléphone et sur ordinateur

**Critère 7 non coché** : l'aperçu Cloudflare Pages charge les notions depuis l'API de prod (`web/config.json`, `apiUrl`) : il ne montre pas les changements de cette branche. Case laissée décochée.

#### Détail de la relecture par notion

Cases cochées seulement si le critère a été vérifié (contenu lu en entier, calculs refaits). Le critère 7 n'est coché nulle part (voir plus haut).

##### 51. `emc-libertes-et-droits-l` — relue OK
- 1. Exactitude : contenu lu en entier (textes et libertés, concilier liberté et responsabilité) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Textes et libertés puis Concilier liberté et responsabilité, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 52. `emc-numerique-et-citoyennete-l` — relue OK
- 1. Exactitude : contenu lu en entier (S'informer avec esprit critique, droits et devoirs en ligne) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : S'informer avec esprit critique puis Droits et devoirs en ligne, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 53. `ensembles-et-logique-l` — relue OK
- 1. Exactitude : contenu lu en entier (ensembles et intervalles, raisonner) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Ensembles et intervalles puis Raisonner, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 54. `eps-sante-et-performance-l` — relue OK
- 1. Exactitude : contenu lu en entier (entraînement et santé, projet de pratique) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Entraînement et santé puis Projet de pratique, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 55. `espaces-et-puissances-mondiales-l` — relue OK
- 1. Exactitude : contenu lu en entier (puissances et espaces, nouveaux espaces de conflit) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Puissances et espaces puis Nouveaux espaces de conflit, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau Tle.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 56. `fonctions-de-reference-et-transformations-l` — relue OK
- 1. Exactitude : contenu lu en entier (variations, transformer une courbe) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Variations puis Transformer une courbe, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 57. `france-et-europe-dans-la-mondialisation-l` — corrigée
- 1. Exactitude : contenu lu en entier (la france dans la mondialisation, L'Union européenne) ; définitions, dates, chiffres et corrigés vérifiés après correction.
- 2. Progression : La France dans la mondialisation puis L'Union européenne, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 1re.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 58. `geometrie-repere-l` — relue OK
- 1. Exactitude : contenu lu en entier (distance et milieu, droites et alignement) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Distance et milieu puis Droites et alignement, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 59. `guerre-froide-et-decolonisation-l` — relue OK
- 1. Exactitude : contenu lu en entier (un monde bipolaire, fin des blocs et monde instable) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Un monde bipolaire puis Fin des blocs et monde instable, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau Tle.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 60. `guerres-mondiales-et-memoires-l` — relue OK
- 1. Exactitude : contenu lu en entier (génocides et violences de masse, vichy, résistance, justice et mémoire) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Génocides et violences de masse puis Vichy, Résistance, justice et mémoire, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau Tle.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 61. `hggsp-puissance-et-frontieres-l` — relue OK
- 1. Exactitude : contenu lu en entier (puissance et hard power, frontières et conflits) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Puissance et hard power puis Frontières et conflits, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 1re.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 62. `hggsp-savoirs-et-memoires-l` — relue OK
- 1. Exactitude : contenu lu en entier (histoire et mémoire, savoirs, médias et pouvoir) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Histoire et mémoire puis Savoirs, médias et pouvoir, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 1re.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 63. `hlp-humanites-litterature-et-philosophie-l` — corrigée
- 1. Exactitude : contenu lu en entier (lire les humanités, écrire et argumenter) ; définitions, dates, chiffres et corrigés vérifiés après correction.
- 2. Progression : Lire les humanités puis Écrire et argumenter, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 1re.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 64. `inequations-et-signe-l` — relue OK
- 1. Exactitude : contenu lu en entier (inéquations du premier degré, signe d'un produit, valeur absolue) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Inéquations du premier degré puis Signe d'un produit, valeur absolue, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 65. `langue-et-style-l` — relue OK
- 1. Exactitude : contenu lu en entier (phrase et énonciation, registres et rythme) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Phrase et énonciation puis Registres et rythme, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 66. `limites-de-suites-l` — relue OK
- 1. Exactitude : contenu lu en entier (limites usuelles, comparaison et monotonie) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Limites usuelles puis Comparaison et monotonie, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau Tle.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 67. `lois-de-l-electricite-l` — relue OK
- 1. Exactitude : contenu lu en entier (ohm et lois des circuits, puissance et énergie) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Ohm et lois des circuits puis Puissance et énergie, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 68. `lois-et-concentration-l` — relue OK
- 1. Exactitude : contenu lu en entier (somme de variables aléatoires, concentration) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Somme de variables aléatoires puis Concentration, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau Tle.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 69. `mediterranee-medievale-l` — relue OK
- 1. Exactitude : contenu lu en entier (trois mondes, croisades et reconquista) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Trois mondes puis Croisades et Reconquista, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 70. `microbiote-et-sante-l` — relue OK
- 1. Exactitude : contenu lu en entier (un écosystème intestinal, alimentation et déséquilibres) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Un écosystème intestinal puis Alimentation et déséquilibres, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 71. `mouvement-et-interactions-l` — relue OK
- 1. Exactitude : contenu lu en entier (décrire un mouvement, forces et inertie) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Décrire un mouvement puis Forces et inertie, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 72. `musique-ecoute-creation-et-histoire-l` — relue OK
- 1. Exactitude : contenu lu en entier (écouter et analyser, périodes et styles) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Écouter et analyser puis Périodes et styles, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 73. `nombres-complexes-l` — relue OK
- 1. Exactitude : contenu lu en entier (forme algébrique, module et argument) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Forme algébrique puis Module et argument, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau Tle.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 74. `nsi-algorithmes-et-donnees-l` — relue OK
- 1. Exactitude : contenu lu en entier (structures et tris, complexité et arbres) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Structures et tris puis Complexité et arbres, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 1re.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 75. `nsi-bases-de-donnees-et-systemes-l` — relue OK
- 1. Exactitude : contenu lu en entier (bases de données et sql, systèmes et architecture) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Bases de données et SQL puis Systèmes et architecture, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 1re.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

#### Vérifications

- `npm run ci` lancé localement sur la tête de la pile (partie 4/4 avec les commits des décisions du mainteneur, commit `1ca01b2b`, et avant eux `5ff7c1dd`) : lint, build (aucun fichier modifié après build), contrôles pages / référentiel / expériences / évaluations / artefacts et 1115 tests unitaires passent ; e2e (`npm run test:e2e`, inclus dans `ci`) : 1216 réussis, 1 ignoré, 1 échec `roadmap : acquis sourcés…` (« paragraphes limités à une largeur confortable », page `feuille-de-route.html`), qui échoue déjà à l'identique sur la base `relecture/2026-11-30-lot2b-4` (`391c8219`) : sans rapport avec le catalogue
- `node scripts/ux-suivi.mjs --version=X.Y.Z` relancé pour chaque partie (1.116.11 à 1.116.14, puis 1.116.15 pour les décisions du mainteneur), sur un commit catalogue présent sur GitHub
- Aucune donnée personnelle collectée, aucun secret dans le code
- Pages HTML : aucun script ni ressource externe (seul l'espace de noms SVG `http://www.w3.org` apparaît), CSP à jour (`npm run build`)
- Textes d'interface dans `web/i18n/*.json` : sans objet
- `docs/actions-manuelles.md` : aucune action humaine nouvelle, hormis les décisions ci-dessus

#### Contrôle humain

Validation du CODEOWNER requise avant fusion. La CI « Grille de relecture » reste rouge tant que la case 7 (et, le cas échéant, les cases des points à trancher) n'est pas cochée par un humain après vérification.

### Lot 4, partie 4/4

#### Résumé / Summary

Lot 4 de la relecture pédagogique (relecture IA, 2026-11-30), partie 4/4 : notions 76 à 100 du lot de 100 (lycée), de `oral-et-eaf-l` à `trigonometrie-radian-l`, dans l'ordre du suivi. Grille v1 (`docs/chantiers/validation-maquettes.md`) ; référence : programmes officiels de l'Éducation nationale (Éduscol, BO). Chaque notion a été lue en entier (`contenu.json`, `fiche.md`, `page.html`) et chaque calcul refait.

**PR empilée** : sa base est la branche de la partie 3/4, pour que le suivi UX (`docs/ux/suivi.json`) reste linéaire. À fusionner seulement après la partie 3/4 ; après cette fusion, changer la base de cette PR pour `main` (GitHub le fait automatiquement si la branche de la partie 3/4 est supprimée).

- **20 notion(s) relue(s) sans modification** : `philosophie-liberte-et-justice-l`, `photosynthese-et-productivite-l`, `renaissance-reforme-et-etat-l`, `revolutions-et-nations-xix-l`, `roman-et-recit-l`, `science-donnees-et-decision-l`, `ses-economie-et-croissance-l`, `ses-marches-et-prix-l`, `ses-structure-sociale-et-sociologie-l`, `ses-travail-chomage-et-protection-l`, `si-conception-et-modelisation-l`, `snt-donnees-et-web-l`, `snt-internet-et-reseaux-l`, `societes-et-environnement-l`, `soleil-et-energie-terrestre-l`, `solutions-et-concentration-l`, `structure-electronique-et-liaisons-l`, `territoires-urbains-et-ruraux-l`, `theatre-et-representation-l`, `trigonometrie-radian-l`
- **5 notion(s) corrigée(s)** (version de patch +1, `page.html` régénérés par `npm run build`) : `oral-et-eaf-l`, `orthogonalite-et-espace-l`, `poesie-et-lyrisme-l`, `primitives-et-equations-differentielles-l`, `statistiques-et-echantillonnage-l`
- **0 notion(s) à trancher par le mainteneur**
- Suivi UX régénéré (`node scripts/ux-suivi.mjs --version=1.116.14`) comme l'exige le test e2e, car des notions changent de version.

Aucun champ `relue` / `relue-version` / `relue-grille` n'est ajouté aux `fiche.md` : la grille v1 prévoit une relecture humaine, et le bouton de confirmation humaine est fait pour ça.

#### Type

- Maquette (catalogue) — correction de notions existantes (pas d'issue `maquette-manquante`)
- Moteur (Worker, chat, gabarit, CI)
- Documentation / chantier / décision

#### Décisions de le mainteneur (commits en haut de pile)

Deux commits ajoutés au-dessus de la partie 4/4 (catalogue, puis suivi UX v1.116.15), sans toucher aux branches du dessous. Ces quatre notions passent de « à trancher » à « corrigée » : il ne reste aucun point à trancher.

| Notion | Version | Correction | Décision |
|---|---|---|---|
| `planete-terre-et-cartes-c2` | 1.0.2 | 6 continents (Afrique, Amérique, Antarctique, Asie, Europe, Océanie) dans la leçon, l'« à retenir », l'exercice (réponse 6) et son corrigé | 6 continents, décision du mainteneur |
| `monde-en-villes-cm` | 1.0.3 | même règle : leçon, « à retenir », exercice (réponse 6) et corrigé ; QCM São Paulo : choix « L'Amérique » (plus de doublon Nord/Sud) ; mot-clé « les six continents » | 6 continents, décision du mainteneur |
| `anglais-famille-et-animaux-c2` | 1.0.2 | défi « La famille de Léo » : l'élève présente la famille d'un personnage, plus aucune composition familiale supposée ; exemple « présenter une famille (vraie ou imaginée) » ; même vocabulaire, une seule bonne réponse par question | décision du mainteneur |
| `classification-du-vivant-cm` | 1.0.2 | groupes emboîtés définis par des attributs partagés (« ce qu'ils ont ») : vertébrés, mammifères, oiseaux, insectes, huit pattes, coquille ; groupe « invertébrés » supprimé ; clé de détermination présentée comme un outil pour nommer, pas pour classer ; exercice escargot/moule (coquille), défi serpent (vertébrés) et araignée/scorpion (huit pattes) ; fiche : mot-clé et question « invertébrés » remplacés | décision du mainteneur |

Sources vérifiées pour la classification (programme du cycle 3 « Classer les organismes, exploiter les liens de parenté », déclinées par les ressources académiques) : module de formation « Classification du vivant cycle 2-3 » de la circonscription d'Épinay (académie de Créteil) ; « Classement des organismes et lien de parenté » (IEN Louhans, académie de Dijon) ; « Classification du vivant » (CRESTE 41, académie d'Orléans-Tours). Toutes indiquent qu'on classe par attributs présents et partagés, en groupes emboîtés, et que l'absence d'un caractère (« invertébrés ») ne définit pas un groupe. Aucun lien n'est ajouté dans le contenu.

#### Corrections apportées

| Notion | Où | Correction | Pourquoi |
|---|---|---|---|
| `oral-et-eaf-l` | Introduction et à retenir | ajout de la question de grammaire | l'oral de l'EAF comporte une question de grammaire après l'explication linéaire |
| `orthogonalite-et-espace-l` | À retenir | « Normal : n⃗·v⃗ = 0 pour tout vecteur v⃗ du plan » | la formule utilisait u⃗ au lieu du vecteur normal n⃗ |
| `poesie-et-lyrisme-l` | Exemple | « les e muets de « aube » et « heure » s'élident devant une voyelle » | il n'y a pas de diérèse dans ce vers : le compte de 12 vient des élisions |
| `primitives-et-equations-differentielles-l` | Exercice 3 | on demande la valeur de C dans y = C e²ˣ | l'énoncé demandait y(0), déjà donné (= 3) |
| `statistiques-et-echantillonnage-l` | Exemple | pièce lancée 100 fois (p = 0,5), intervalle [0,4 ; 0,6] | l'exemple du dé (p ≈ 0,167) ne respectait pas la condition 0,2 ≤ p ≤ 0,8 posée juste avant |

#### Relecture pédagogique


- 1. Exactitude : définitions, formules, chiffres et corrigés justes
- 2. Progression : niveaux du plus intuitif au plus formel, cohérents avec la fiche
- 3. Adaptation à l'âge : vocabulaire expliqué, aucun contenu inadapté à un mineur
- 4. Exercices : une seule bonne réponse, indices utiles qui ne donnent pas la réponse
- 5. Neutralité et sources : faits distingués des opinions, sources citées quand c'est utile
- 6. Données personnelles : aucune question personnelle, aucun lien externe
- 7. Aperçu de la PR (Cloudflare Pages) ouvert sur téléphone et sur ordinateur

**Critère 7 non coché** : l'aperçu Cloudflare Pages charge les notions depuis l'API de prod (`web/config.json`, `apiUrl`) : il ne montre pas les changements de cette branche. Case laissée décochée.

#### Détail de la relecture par notion

Cases cochées seulement si le critère a été vérifié (contenu lu en entier, calculs refaits). Le critère 7 n'est coché nulle part (voir plus haut).

##### 76. `oral-et-eaf-l` — corrigée
- 1. Exactitude : contenu lu en entier (explication linéaire, entretien) ; définitions, dates, chiffres et corrigés vérifiés après correction.
- 2. Progression : Explication linéaire puis Entretien, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 1re.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 77. `orthogonalite-et-espace-l` — corrigée
- 1. Exactitude : contenu lu en entier (droites et plans, positions et distances) ; définitions, dates, chiffres et corrigés vérifiés après correction.
- 2. Progression : Droites et plans puis Positions et distances, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau Tle.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 78. `philosophie-liberte-et-justice-l` — relue OK
- 1. Exactitude : contenu lu en entier (liberté, justice, état, méthode de la dissertation) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Liberté, justice, État puis Méthode de la dissertation, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau Tle.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 79. `photosynthese-et-productivite-l` — relue OK
- 1. Exactitude : contenu lu en entier (la photosynthèse, cycle du carbone) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : La photosynthèse puis Cycle du carbone, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 1re.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 80. `poesie-et-lyrisme-l` — corrigée
- 1. Exactitude : contenu lu en entier (formes et mouvements, lire un poème) ; définitions, dates, chiffres et corrigés vérifiés après correction.
- 2. Progression : Formes et mouvements puis Lire un poème, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 81. `primitives-et-equations-differentielles-l` — corrigée
- 1. Exactitude : contenu lu en entier (primitives, équations différentielles) ; définitions, dates, chiffres et corrigés vérifiés après correction.
- 2. Progression : Primitives puis Équations différentielles, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau Tle.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse (après correction).
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 82. `renaissance-reforme-et-etat-l` — relue OK
- 1. Exactitude : contenu lu en entier (humanisme et imprimerie, réforme et état) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Humanisme et imprimerie puis Réforme et État, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 83. `revolutions-et-nations-xix-l` — relue OK
- 1. Exactitude : contenu lu en entier (révolutions et nations, la iiie république) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Révolutions et nations puis La IIIe République, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 1re.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 84. `roman-et-recit-l` — relue OK
- 1. Exactitude : contenu lu en entier (courants et personnages, narration et point de vue) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Courants et personnages puis Narration et point de vue, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 85. `science-donnees-et-decision-l` — relue OK
- 1. Exactitude : contenu lu en entier (modèles et données, risque et décision) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Modèles et données puis Risque et décision, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau Tle.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 86. `ses-economie-et-croissance-l` — relue OK
- 1. Exactitude : contenu lu en entier (mesurer et expliquer la croissance, croissance et soutenabilité) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Mesurer et expliquer la croissance puis Croissance et soutenabilité, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 1re.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 87. `ses-marches-et-prix-l` — relue OK
- 1. Exactitude : contenu lu en entier (offre, demande et prix, défaillances et régulation) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Offre, demande et prix puis Défaillances et régulation, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 88. `ses-structure-sociale-et-sociologie-l` — relue OK
- 1. Exactitude : contenu lu en entier (structure et inégalités, mobilité et normes) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Structure et inégalités puis Mobilité et normes, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 1re.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 89. `ses-travail-chomage-et-protection-l` — relue OK
- 1. Exactitude : contenu lu en entier (emploi et chômage, protection sociale) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Emploi et chômage puis Protection sociale, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 1re.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 90. `si-conception-et-modelisation-l` — relue OK
- 1. Exactitude : contenu lu en entier (du besoin au système, modéliser et simuler) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Du besoin au système puis Modéliser et simuler, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 1re.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 91. `snt-donnees-et-web-l` — relue OK
- 1. Exactitude : contenu lu en entier (pages et données, algorithmes et données personnelles) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Pages et données puis Algorithmes et données personnelles, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 92. `snt-internet-et-reseaux-l` — relue OK
- 1. Exactitude : contenu lu en entier (un réseau de réseaux, protocoles et sécurité) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Un réseau de réseaux puis Protocoles et sécurité, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 93. `societes-et-environnement-l` — relue OK
- 1. Exactitude : contenu lu en entier (risques et vulnérabilité, développement durable) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Risques et vulnérabilité puis Développement durable, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 94. `soleil-et-energie-terrestre-l` — relue OK
- 1. Exactitude : contenu lu en entier (L'énergie du Soleil, effet de serre et équilibre) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : L'énergie du Soleil puis Effet de serre et équilibre, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 1re.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 95. `solutions-et-concentration-l` — relue OK
- 1. Exactitude : contenu lu en entier (concentrations, diluer) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Concentrations puis Diluer, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 96. `statistiques-et-echantillonnage-l` — corrigée
- 1. Exactitude : contenu lu en entier (fluctuation et loi des grands nombres, résumer une série) ; définitions, dates, chiffres et corrigés vérifiés après correction.
- 2. Progression : Fluctuation et loi des grands nombres puis Résumer une série, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 97. `structure-electronique-et-liaisons-l` — relue OK
- 1. Exactitude : contenu lu en entier (couches électroniques, liaisons et molécules) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Couches électroniques puis Liaisons et molécules, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 98. `territoires-urbains-et-ruraux-l` — relue OK
- 1. Exactitude : contenu lu en entier (villes et métropolisation, espaces ruraux et réseaux) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Villes et métropolisation puis Espaces ruraux et réseaux, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 99. `theatre-et-representation-l` — relue OK
- 1. Exactitude : contenu lu en entier (genres et codes, lire et mettre en scène) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Genres et codes puis Lire et mettre en scène, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 2de.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

##### 100. `trigonometrie-radian-l` — relue OK
- 1. Exactitude : contenu lu en entier (radian et cercle trigonométrique, propriétés et équations) ; définitions, dates, chiffres et corrigés vérifiés : justes.
- 2. Progression : Radian et cercle trigonométrique puis Propriétés et équations, dans l'ordre des niveaux de la fiche.
- 3. Âge : vocabulaire expliqué, adapté au niveau 1re.
- 4. Exercices : une seule bonne réponse par QCM ; indices qui guident sans donner la réponse.
- 5. Neutralité : faits distingués des opinions ; aucun jugement imposé.
- 6. Données personnelles : aucune donnée demandée, aucun lien.
- 7. Aperçu : non vérifié (API de prod).

#### Vérifications

- `npm run ci` lancé localement sur la tête de la pile (partie 4/4 avec les commits des décisions du mainteneur, commit `1ca01b2b`, et avant eux `5ff7c1dd`) : lint, build (aucun fichier modifié après build), contrôles pages / référentiel / expériences / évaluations / artefacts et 1115 tests unitaires passent ; e2e (`npm run test:e2e`, inclus dans `ci`) : 1216 réussis, 1 ignoré, 1 échec `roadmap : acquis sourcés…` (« paragraphes limités à une largeur confortable », page `feuille-de-route.html`), qui échoue déjà à l'identique sur la base `relecture/2026-11-30-lot2b-4` (`391c8219`) : sans rapport avec le catalogue
- `node scripts/ux-suivi.mjs --version=X.Y.Z` relancé pour chaque partie (1.116.11 à 1.116.14, puis 1.116.15 pour les décisions du mainteneur), sur un commit catalogue présent sur GitHub
- Aucune donnée personnelle collectée, aucun secret dans le code
- Pages HTML : aucun script ni ressource externe (seul l'espace de noms SVG `http://www.w3.org` apparaît), CSP à jour (`npm run build`)
- Textes d'interface dans `web/i18n/*.json` : sans objet
- `docs/actions-manuelles.md` : aucune action humaine nouvelle, hormis les décisions ci-dessus

#### Contrôle humain

Validation du CODEOWNER requise avant fusion. La CI « Grille de relecture » reste rouge tant que la case 7 (et, le cas échéant, les cases des points à trancher) n'est pas cochée par un humain après vérification.

## Lot 5

### Lot 5, partie 1/4

#### Résumé / Summary

Lot 5 de la relecture pédagogique (relecture IA, 2026-11-30), partie 1/4 : notions 1 à 25 du lot de 100 (lycée, collège), de `univers-et-atome-l` à `energie`, dans l'ordre du suivi. Grille v1 (`docs/chantiers/validation-maquettes.md`) ; référence : programmes officiels de l'Éducation nationale (Éduscol, BO). Chaque notion a été lue en entier (rendu texte de `contenu.json` : leçon, exemples, exercices, indices, corrigés et défi) et les calculs refaits ; `page.html` est régénéré par `npm run build`.

- **25 notion(s) relue(s) sans modification** : `univers-et-atome-l`, `variables-aleatoires-l`, `accords`, `acides-et-bases`, `afrique-australe`, `analyse-texte`, `angles`, `antiquite`, `argumentation`, `arithmetique`, `atomes-et-molecules`, `calcul-litteral`, `changement-climatique`, `citoyennete`, `conjugaison-temps`, `construction-europeenne`, `decolonisation`, `democratie`, `discrimination`, `droits-de-lhomme`, `dynamiques-territoriales`, `ecosystemes-et-biodiversite`, `egalite`, `electricite`, `energie`
- **0 notion(s) corrigée(s)** (version de patch +1, `page.html` régénérés par `npm run build`)
- **0 notion(s) à trancher par le mainteneur**
- Aucune notion modifiée : aucun commit ; la branche est identique à la tête de `relecture/2026-11-30-lot4-4` (`scripts/ux-suivi.mjs` refuse une nouvelle version sans changement). Cette partie n'a pas besoin de PR : son compte rendu peut être repris dans la PR de la partie 2/4.

Aucun champ `relue` / `relue-version` / `relue-grille` n'est ajouté aux `fiche.md` : la grille v1 prévoit une relecture humaine, et le bouton de confirmation humaine est fait pour ça.

#### Type

- Maquette (catalogue) — correction de notions existantes (pas d'issue `maquette-manquante`)
- Moteur (Worker, chat, gabarit, CI)
- Documentation / chantier / décision — relecture sans correction, suivi UX seul

**Base** : la partie 1/4 part de la tête de `relecture/2026-11-30-lot4-4` (`1ca01b2b`, fin du lot 4), pour que le suivi UX reste linéaire. À fusionner seulement après la pile du lot 4.

#### Corrections apportées

Aucune.

#### Relecture pédagogique


- 1. Exactitude : définitions, formules, chiffres et corrigés justes
- 2. Progression : niveaux du plus intuitif au plus formel, cohérents avec la fiche
- 3. Adaptation à l'âge : vocabulaire expliqué, aucun contenu inadapté à un mineur
- 4. Exercices : une seule bonne réponse, indices utiles qui ne donnent pas la réponse
- 5. Neutralité et sources : faits distingués des opinions, sources citées quand c'est utile
- 6. Données personnelles : aucune question personnelle, aucun lien externe
- 7. Aperçu de la PR (Cloudflare Pages) ouvert sur téléphone et sur ordinateur

**Critère 7 non coché** : l'aperçu Cloudflare Pages charge les notions depuis l'API de prod (`web/config.json`, `apiUrl`) : il ne montre pas les changements de cette branche. Case laissée décochée.

#### Détail de la relecture par notion

Cases cochées seulement si le critère a été vérifié. Pour chaque notion, la case 1 cite au moins un élément réellement contrôlé (calcul refait, date ou chiffre vérifié) et la case 4 ce qui a été vérifié dans au moins un exercice. Le critère 7 n'est coché nulle part (voir plus haut).

##### 1. `univers-et-atome-l` — relue OK
- 1. Exactitude : âge de l'Univers 13,8 milliards d'années, fusion jusqu'au fer, éléments plus lourds par supernovæ et fusions d'étoiles à neutrons : vérifiés ; décalage vers le rouge = éloignement.
- 2. Progression : niveaux dans l'ordre de la page : Lire la lumière (1re) → Origine des éléments (1re).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« spectre », « spectre de raies d'émission », « spectre d'absorption »).
- 4. Exercices : exercice 1 (réponse 13,8) et défi Q2 (la galaxie s'éloigne) : une seule bonne réponse.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 2. `variables-aleatoires-l` — relue OK
- 1. Exactitude : exemple du dé refait : E(X) = 3,5 ; V(X) = 91/6 − 12,25 ≈ 2,92 ; σ ≈ 1,71 ; jeu 10 €/−3 € : 2 − 2,4 = −0,4 €.
- 2. Progression : niveaux dans l'ordre de la page : Loi et espérance (1re) → Dispersion (1re).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« variable aléatoire », « loi de probabilité », « Espérance »).
- 4. Exercices : défi kermesse recalculé : 0,05 × 18 + 0,95 × (−2) = −1 € ; Q2 « défavorable » cohérente.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 3. `accords` — relue OK
- 1. Exactitude : règles vérifiées sur les exemples : « Elles sont parties » (être, accord sujet), « La chanson qu'elles ont choisie » (COD avant).
- 2. Progression : niveaux dans l'ordre de la page : Le nom donne le genre et le nombre (pour démarrer) → Le participe passé (4e / 3e).
- 3. Âge : niveaux annoncés [5e, 4e] ; vocabulaire du niveau, mots clés en gras (« être », « avoir »).
- 4. Exercices : défi Q2 recalculé : « les pommes que nous avons achetées » (COD féminin pluriel placé avant) ; exercice 3 « arrivées ».
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 4. `acides-et-bases` — relue OK
- 1. Exactitude : échelle vérifiée (citron ≈ 2, vinaigre ≈ 3, eau pure 7) ; pH = −log[H₃O⁺] : pH 3 ↔ 10⁻³ = 0,001 mol/L ; dilution par 10 d'un acide fort : pH + 1 (précisé « acide fort ») ; relation pH = pKa + log([A⁻]/[AH]) juste.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : acide, neutre ou basique (pour démarrer) → L'échelle de pH (3e) → Ions H⁺ et HO⁻ (3e) → pH et concentration (seconde / première) → Plus loin : couples acide-base et pKa (terminale).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« acides », « neutre », « basiques »).
- 4. Exercices : exercice 6 recalculé : acide fort de pH 2 dilué 10 fois → 10⁻³ mol/L, pH 3 ; défi Q3 : 10⁻³ = 0,001 mol/L.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 5. `afrique-australe` — relue OK
- 1. Exactitude : Maputo bien situé au Mozambique ; fin de l'apartheid avec la transition démocratique de 1994 ; SADC correctement présentée comme organisation, pas comme définition de la région.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une région n'est pas un pays (pour démarrer) → Des espaces reliés aux échanges (4e) → Acteurs et intégration régionale (seconde) → Contrastes, héritages et défis (première / terminale).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« Afrique australe », « Afrique du Sud », « corridor de Maputo »).
- 4. Exercices : exercice 3 recalculé : 90 ÷ 120 × 100 = 75 % ; défi Q2 : 8 − 6 = 2 heures ; données signalées fictives.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 6. `analyse-texte` — relue OK
- 1. Exactitude : définitions narrateur/auteur, champ lexical et points de vue interne/externe/omniscient vérifiées sur les exemples (« je poussai la porte » : 1re personne).
- 2. Progression : niveaux dans l'ordre de la page : Observer avant d'interpréter (pour démarrer) → Relier les procédés à leurs effets (3e / lycée).
- 3. Âge : niveaux annoncés [5e, 4e, 3e] ; vocabulaire du niveau, mots clés en gras (« narrateur », « champ lexical », « point de vue »).
- 4. Exercices : exercice 2 : seul « le lecteur connaît les pensées d'un personnage » relève du point de vue interne ; défi Q1 : « ombre », « claquait » appuient l'atmosphère inquiétante.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 7. `angles` — relue OK
- 1. Exactitude : somme des angles refaite : 180 − (50 + 60) = 70° ; polygones (n − 2) × 180 : quadrilatère 360°, pentagone 540°, hexagone 720° ; inégalité triangulaire 3 + 4 = 7 < 8.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une ouverture (pour démarrer) → Nommer et mesurer (6e) → La somme des angles d'un triangle (5e) → Angles et droites parallèles (5e) → Plus loin : polygones et inégalité triangulaire (4e / seconde).
- 3. Âge : niveaux annoncés [6e, 5e] ; vocabulaire du niveau, mots clés en gras (« angle », « sommet », « degrés »).
- 4. Exercices : exercices 2 et 3 recalculés : 180 − 115 = 65°, (180 − 40) ÷ 2 = 70° ; défi horloge : 30° par heure, 6° par minute, 4 h → 120°, 6 h → 180°.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 8. `antiquite` — relue OK
- 1. Exactitude : repères vérifiés : République traditionnellement datée de 509 av. J.-C., Auguste en 27 av. J.-C., édit de Caracalla en 212, 476 en Occident, Empire d'Orient jusqu'en 1453 ; Jules César bien signalé comme non empereur.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : deux mondes autour de la Méditerranée (pour démarrer) → Collège : citoyens, République et Empire (6e) → Lycée : héritages et transformations (seconde).
- 3. Âge : niveaux annoncés [6e] ; vocabulaire du niveau, mots clés en gras (« Antiquité », « cités », « Ve siècle avant J.-C. »).
- 4. Exercices : exercice 5 (476 = déposition du dernier empereur d'Occident) et défi Q3 (Ve s. av. J.-C. → 27 av. J.-C. → 476) : une seule bonne réponse.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 9. `argumentation` — relue OK
- 1. Exactitude : définitions thèse / argument / exemple / contre-argument vérifiées sur l'exemple du coin lecture ; rôle des connecteurs (« cependant » = opposition) juste.
- 2. Progression : niveaux dans l'ordre de la page : Une idée et des raisons (pour démarrer) → Organiser et nuancer (3e / lycée).
- 3. Âge : niveaux annoncés [4e, 3e] ; vocabulaire du niveau, mots clés en gras (« thèse », « argument », « exemple »).
- 4. Exercices : exercice 1 : la thèse est bien la proposition principale avant « car » ; défi Q2 : seule la réponse qui examine l'objection est correcte.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 10. `arithmetique` — relue OK
- 1. Exactitude : calculs refaits : 60 = 2² × 3 × 5 ; 97 premier (2, 3, 5, 7 testés, 11² = 121 > 97) ; Euclide 126 = 1 × 84 + 42, 84 = 2 × 42 → PGCD 42 ; 84/126 = 2/3 ; PPCM(6 ; 8) = 24.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : ranger en rangées égales (pour démarrer) → Multiples, diviseurs et critères (5e / 4e) → Les nombres premiers (4e / 3e) → Le PGCD et les fractions irréductibles (3e) → Plus loin : démontrer (seconde).
- 3. Âge : niveaux annoncés [5e, 3e] ; vocabulaire du niveau, mots clés en gras (« 1, 2, 3, 4, 6 et 12 », « diviseurs », « premier »).
- 4. Exercices : exercices recalculés : 4 + 7 + 1 = 12 (471 = 3 × 157), 18 a 6 diviseurs, 8 premiers ≤ 20, 144 = 9 × 16 (c = 4) ; défi : PGCD(48 ; 36) = 12, 4 fraises et 3 citrons par sachet.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 11. `atomes-et-molecules` — relue OK
- 1. Exactitude : 118 éléments ; atome ≈ 10⁻¹⁰ m et noyau environ 100 000 fois plus petit (≈ 10⁻¹⁵ m) : vérifiés ; 2 H₂ + O₂ → 2 H₂O recompté (4 H et 2 O de chaque côté).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : les briques de la matière (pour démarrer) → Symboles et formules (4e) → Les transformations chimiques (4e) → La structure de l'atome (3e) → Plus loin : les ions (3e / seconde).
- 3. Âge : niveaux annoncés [4e, 3e] ; vocabulaire du niveau, mots clés en gras (« atomes », « éléments chimiques », « molécules »).
- 4. Exercices : exercice 1 : CH₄ = 1 + 4 = 5 atomes ; défi Q3 recalculé : 12 + 32 = 44 g de CO₂ ; test à l'eau de chaux juste.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 12. `calcul-litteral` — relue OK
- 1. Exactitude : développement refait : (x + 2)(x + 3) = x² + 5x + 6 ; identités remarquables et x² − 9 = (x − 3)(x + 3) vérifiées ; somme de trois consécutifs 3n + 3 = 3(n + 1).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une lettre pour un nombre (pour démarrer) → Réduire et calculer une valeur (5e) → Développer (4e) → Factoriser et identités remarquables (3e) → Plus loin : prouver avec des lettres (3e / seconde).
- 3. Âge : niveaux annoncés [5e, 4e, 3e] ; vocabulaire du niveau, mots clés en gras (« tous », « 4 × c », « , et c × c en  »).
- 4. Exercices : exercices recalculés : 3 × 16 − 8 = 40 ; (x + 4)(x − 1) = x² + 3x − 4 (b = 3) ; défi : 7² − 5² = 24 m² = 4 × 5 + 4, 12² − 10² = 44 m².
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 13. `changement-climatique` — relue OK
- 1. Exactitude : définitions vérifiées : climat sur des périodes d'environ 30 ans, réchauffement dû principalement aux émissions humaines (conforme au GIEC), atténuation / adaptation / maladaptation correctement distinguées.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : météo aujourd'hui, climat sur la durée (pour démarrer) → Collège : causes et effets dans les territoires (collège) → Lycée : atténuation, adaptation et justice (lycée).
- 3. Âge : niveaux annoncés [5e] ; vocabulaire du niveau, mots clés en gras (« météo », « climat », « changement climatique »).
- 4. Exercices : exercice 1 : seules les séries sur plusieurs décennies relèvent du climat ; défi Q1 : l'ombre dans la cour relève de l'adaptation (une seule bonne réponse).
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 14. `citoyennete` — relue OK
- 1. Exactitude : conditions du vote national vérifiées (nationalité française, 18 ans, droits civils et politiques, inscription) ; citoyens de l'UE résidant en France : municipales et européennes seulement (traité de Maastricht).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : participer à la vie commune (pour démarrer) → Collège : droits et responsabilités (collège) → Lycée : nationalité et participation politique (lycée).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« citoyenneté », « 18 ans »).
- 4. Exercices : exercice 3 : seule « municipales et européennes » est juste ; défi Q1 : participation ouverte aux mineurs et aux étrangers, une seule bonne réponse.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 15. `conjugaison-temps` — relue OK
- 1. Exactitude : formations vérifiées : imparfait sur le radical de « nous » (choisissons → je choisissais), exception « j'étais », futur « je choisirai », passé composé « elles sont venues ».
- 2. Progression : niveaux dans l'ordre de la page : Situer une action (pour démarrer) → Former les temps usuels (6e / 5e).
- 3. Âge : niveaux annoncés [6e, 5e] ; vocabulaire du niveau, mots clés en gras (« présent », « futur », « imparfait »).
- 4. Exercices : exercice 3 : « Demain, tu verras » (futur de voir) seule forme juste ; défi Q1 : « Le ciel était gris » (imparfait de description).
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 16. `construction-europeenne` — relue OK
- 1. Exactitude : dates vérifiées : 9 mai 1950 (Schuman), traité de Paris 1951 (CECA en vigueur en 1952), traités de Rome 1957 (en vigueur 1958), Maastricht 1992/1993, euro 1999 puis billets 2002, élargissement 2004, Brexit le 31 janvier 2020 ; Parlement élu depuis 1979.
- 2. Progression : niveaux dans l'ordre de la page : Découverte : coopérer après les guerres (pour démarrer) → Comprendre : des six fondateurs à l'Union (3e) → Approfondir : institutions, souveraineté et défis (terminale / lycée).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« 1957 », « 1992 », « 2002 »).
- 4. Exercices : exercice 2 : France, Italie, Belgique sont bien trois des six fondateurs ; défi Q2 : Conseil de l'UE (ministres) bien distingué du Conseil européen et du Conseil de l'Europe.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 17. `decolonisation` — relue OK
- 1. Exactitude : repères vérifiés : indépendance et partition de l'Inde et du Pakistan en 1947, début de la guerre d'Algérie (FLN) en 1954, accords d'Évian en mars 1962 puis indépendance en juillet 1962, Bandung 1955, non-alignés à Belgrade en 1961 ; harkis correctement définis.
- 2. Progression : niveaux dans l'ordre de la page : Découverte : devenir indépendant (pour démarrer) → Comprendre : causes et voies vers l'indépendance (3e) → Approfondir : souveraineté, développement et mémoires (terminale / lycée).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« colonisation », « décolonisation », « 1947 »).
- 4. Exercices : défi Q1 : seule « Évian en mars, indépendance en juillet » est juste ; exercice 3 : la partition associe négociation et violences.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 18. `democratie` — relue OK
- 1. Exactitude : définitions vérifiées : pluralisme, secret du vote, majorité encadrée par les droits fondamentaux, démocratie représentative complétée par le référendum.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : chacun peut avoir voix au chapitre (pour démarrer) → Collège : élections et pluralisme (collège) → Lycée : représenter, participer et contrôler (lycée).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« démocratie », « pluralisme », « représentative »).
- 4. Exercices : exercice 2 : la majorité ne peut pas supprimer arbitrairement les droits d'une minorité (seule réponse « Non ») ; défi Q1 : règle annoncée avant le scrutin.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 19. `discrimination` — relue OK
- 1. Exactitude : définition juridique vérifiée (critère interdit + domaine couvert : emploi, accès à un service) ; discrimination directe/indirecte et recours au Défenseur des droits exacts ; stéréotype et préjugé bien distingués.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une exclusion à questionner (pour démarrer) → Collège : stéréotype, préjugé, discrimination (collège) → Lycée : formes et recours (lycée).
- 3. Âge : niveaux annoncés [5e] ; vocabulaire du niveau, mots clés en gras (« discrimination », « stéréotype », « préjugé »).
- 4. Exercices : exercice 2 : seule « il faut examiner critère, domaine et règles » est juste ; défi Q2 : aide d'un adulte ou du Défenseur des droits, sans publication.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 20. `droits-de-lhomme` — relue OK
- 1. Exactitude : dates vérifiées : DUDH adoptée le 10 décembre 1948, Convention relative aux droits de l'enfant de 1989 ; DUDH bien présentée comme déclaration non contraignante, CEDH avec sa cour et l'épuisement des recours internes ; interdiction absolue de la torture.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une dignité pour tous (pour démarrer) → Collège : plusieurs familles de droits (collège) → Lycée : textes et garanties juridiques (lycée).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« droits humains », « DUDH », « déclaration »).
- 4. Exercices : exercice 2 : seule « déclaration adoptée en 1948 qui a inspiré des textes contraignants » est juste ; défi Q2 : la sanction n'autorise pas l'humiliation.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 21. `dynamiques-territoriales` — relue OK
- 1. Exactitude : définitions vérifiées (métropolisation = concentration des fonctions de commandement, périurbanisation, friche et reconversion) ; données signalées fictives.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : le jeu des deux dates (pour démarrer) → Population, villes et mobilités (3e) → Des territoires différents, des acteurs multiples (seconde) → Recompositions et arbitrages (première / terminale).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« dynamiques territoriales », « métropolisation », « périurbanisation »).
- 4. Exercices : exercice 3 recalculé : (2 200 − 2 000) ÷ 2 000 × 100 = 10 % ; défi Q2 : 45 − 30 = 15 minutes.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 22. `ecosystemes-et-biodiversite` — relue OK
- 1. Exactitude : transfert d'environ 10 % par maillon vérifié ; trois niveaux de biodiversité (écosystèmes, espèces, gènes) ; destruction des habitats comme première cause (IPBES) ; flèche « est mangé par » cohérente.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : tout est lié (pour démarrer) → Chaînes et réseaux alimentaires (6e / 5e) → Le transfert d'énergie (4e / seconde) → La biodiversité et ses menaces (5e / 3e) → Plus loin : agir (3e / seconde).
- 3. Âge : niveaux annoncés [6e, 5e] ; vocabulaire du niveau, mots clés en gras (« écosystème », « chaîne alimentaire », « producteur »).
- 4. Exercices : exercices 3 et 4 recalculés : 10 000 × 0,1 = 1 000 kJ puis 100 kJ (1 %) ; défi Q3 : algues (1) → daphnies → épinoches → héron (niveau 4).
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 23. `egalite` — relue OK
- 1. Exactitude : DDHC de 1789 (égalité en droits et devant la loi) vérifiée ; différence de traitement admise pour différence de situation ou intérêt général en rapport avec l'objet de la règle (jurisprudence du Conseil constitutionnel) correctement résumée.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : personne ne vaut moins (pour démarrer) → Collège : mêmes droits, accès réel (collège) → Lycée : principe et politiques publiques (lycée).
- 3. Âge : niveaux annoncés [5e] ; vocabulaire du niveau, mots clés en gras (« égalité », « 1789 »).
- 4. Exercices : exercice 3 : seule « Non, mais elle doit être légalement justifiée » est juste ; défi Q2 : aide discrète sans afficher les revenus.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 24. `electricite` — relue OK
- 1. Exactitude : lois vérifiées : intensité identique et tensions additives en série, tension identique et intensités additives en dérivation ; U = R × I : 100 × 0,05 = 5 V ; radiateur 2 kW × 3 h = 6 kWh.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une boucle fermée (pour démarrer) → Série ou dérivation (5e / 4e) → Intensité et tension (4e) → La loi d'Ohm (4e) → Puissance et énergie électrique (3e).
- 3. Âge : niveaux annoncés [5e, 4e] ; vocabulaire du niveau, mots clés en gras (« boucle fermée », « circuit électrique », « série »).
- 4. Exercices : exercices recalculés : 2,5 + 3,5 = 6 V, 12 ÷ 4 = 3 A, 230 × 0,5 = 115 W ; défi guirlande : 230 ÷ 20 = 11,5 V, 230 × 0,2 = 46 W, 0,046 × 150 = 6,9 kWh.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 25. `energie` — relue OK
- 1. Exactitude : formules vérifiées : Ec = ½ m v² (doubler v multiplie Ec par 4), rendement = utile ÷ reçue, 1 kWh = 1 000 W × 3 600 s = 3,6 × 10⁶ J.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : ce qui permet d'agir (pour démarrer) → Formes et sources (5e / 4e) → Conversions et rendement (4e / 3e) → L'énergie cinétique (3e) → Puissance et unités (3e / seconde).
- 3. Âge : niveaux annoncés [5e, 3e] ; vocabulaire du niveau, mots clés en gras (« énergie », « se transforme », « cinétique »).
- 4. Exercices : exercices recalculés : 0,5 × 1 000 × 20² = 200 000 J ; rendement 20 ÷ 100 = 20 % ; défi : 0,5 × 1 200 × 10² = 60 000 J et × 20² = 240 000 J (4 fois plus, distance de freinage ×4 à force égale).
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

#### Vérifications

- `npm run ci` sur la tête de `relecture/2026-11-30-lot5-4` (a440f3b0) : tests unitaires 0 échec ; e2e : 1 seul échec, préexistant (`roadmap : acquis sourcés, pendu intégré (#100)…`), déjà présent avant ce lot.
- Aucune donnée personnelle collectée, aucun secret dans le code
- Pages HTML : aucun script ni ressource externe (seul l'espace de noms SVG `http://www.w3.org` apparaît), CSP à jour (`npm run build`)
- Textes d'interface dans `web/i18n/*.json` : sans objet
- `docs/actions-manuelles.md` : aucune action humaine nouvelle

#### Contrôle humain

Validation du CODEOWNER requise avant fusion. La CI « Grille de relecture » reste rouge tant que la case 7 (et, le cas échéant, les cases des points à trancher) n'est pas cochée par un humain après vérification.

### Lot 5, partie 2/4

#### Résumé / Summary

Lot 5 de la relecture pédagogique (relecture IA, 2026-11-30), partie 2/4 : notions 26 à 50 du lot de 100 (collège), de `engagement-civique` à `mers-oceans`, dans l'ordre du suivi. Grille v1 (`docs/chantiers/validation-maquettes.md`) ; référence : programmes officiels de l'Éducation nationale (Éduscol, BO). Chaque notion a été lue en entier (rendu texte de `contenu.json` : leçon, exemples, exercices, indices, corrigés et défi) et les calculs refaits ; `page.html` est régénéré par `npm run build`.

**PR empilée** : sa base est la branche de la partie 1/4, pour que le suivi UX (`docs/ux/suivi.json`) reste linéaire. À fusionner seulement après la partie 1/4 ; après cette fusion, changer la base de cette PR pour `main` (GitHub le fait automatiquement si la branche de la partie 1/4 est supprimée).

- **23 notion(s) relue(s) sans modification** : `engagement-civique`, `equations`, `espaces-productifs`, `espaces-ruraux`, `etat-de-droit`, `etats-de-la-matiere`, `evolution`, `figures-de-style`, `fonctions-affines`, `forces-et-poids`, `fractions`, `france-regions`, `france-territoires`, `fraternite`, `grammaire-phrase-complexe`, `guerre-froide`, `interet-general`, `justice`, `la-cellule`, `laicite`, `liberte`, `lumieres`, `mers-oceans`
- **2 notion(s) corrigée(s)** (version de patch +1, `page.html` régénérés par `npm run build`) : `genetique-et-heredite`, `masse-volumique-et-melanges`
- **0 notion(s) à trancher par le mainteneur**
- Suivi UX régénéré (`node scripts/ux-suivi.mjs --version=1.116.16`) comme l'exige le test e2e, car des notions changent de version.

Aucun champ `relue` / `relue-version` / `relue-grille` n'est ajouté aux `fiche.md` : la grille v1 prévoit une relecture humaine, et le bouton de confirmation humaine est fait pour ça.

#### Type

- Maquette (catalogue) — correction de notions existantes (pas d'issue `maquette-manquante`)
- Moteur (Worker, chat, gabarit, CI)
- Documentation / chantier / décision

#### Corrections apportées

| Notion | Où | Correction | Pourquoi |
|---|---|---|---|
| `genetique-et-heredite` | Intuition, § 1 | « Tu as peut-être les yeux de ta mère ou les cheveux de ton grand-père » → exemple général sur les parents biologiques et un grand-parent | la phrase supposait une composition familiale chez l'élève (règle fixée par le mainteneur au lot 4) |
| `masse-volumique-et-melanges` | Intuition, § 1 | « pèse 1 kg » → « a une masse de 1 kg » ; « plus légère » → « a une masse plus faible » | le cycle 4 distingue masse et poids (notion forces-et-poids) |

#### Relecture pédagogique


- 1. Exactitude : définitions, formules, chiffres et corrigés justes
- 2. Progression : niveaux du plus intuitif au plus formel, cohérents avec la fiche
- 3. Adaptation à l'âge : vocabulaire expliqué, aucun contenu inadapté à un mineur
- 4. Exercices : une seule bonne réponse, indices utiles qui ne donnent pas la réponse
- 5. Neutralité et sources : faits distingués des opinions, sources citées quand c'est utile
- 6. Données personnelles : aucune question personnelle, aucun lien externe
- 7. Aperçu de la PR (Cloudflare Pages) ouvert sur téléphone et sur ordinateur

**Critère 7 non coché** : l'aperçu Cloudflare Pages charge les notions depuis l'API de prod (`web/config.json`, `apiUrl`) : il ne montre pas les changements de cette branche. Case laissée décochée.

#### Détail de la relecture par notion

Cases cochées seulement si le critère a été vérifié. Pour chaque notion, la case 1 cite au moins un élément réellement contrôlé (calcul refait, date ou chiffre vérifié) et la case 4 ce qui a été vérifié dans au moins un exercice. Le critère 7 n'est coché nulle part (voir plus haut).

##### 26. `engagement-civique` — relue OK
- 1. Exactitude : Service Civique vérifié : 16 à 25 ans, jusqu'à 30 ans en situation de handicap, indemnisé, distinct du bénévolat (non rémunéré).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : agir pour la vie commune (pour démarrer) → Collège : volontaire et collectif (collège) → Lycée : formes, objectifs et bilan (lycée).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« engagement civique », « bénévolat », « Service Civique »).
- 4. Exercices : exercice 3 : seule la définition « mission d'intérêt général, avec conditions et indemnisation » est juste ; exercice 2 : besoins, autorisations et sécurité.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 27. `equations` — relue OK
- 1. Exactitude : résolutions refaites : 3x + 5 = 20 → x = 5 ; 5x − 4 = 2x + 8 → x = 4 ; (x − 2)(x + 5) = 0 → 2 ou −5 ; −2x > 6 → x < −3 (sens changé, vérifié avec x = −4).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une balance en équilibre (pour démarrer) → Résoudre ax + b = c (4e) → Inconnue des deux côtés et mise en équation (4e) → L'équation produit nul (3e) → Les inéquations (3e / seconde).
- 3. Âge : niveaux annoncés [4e, 3e] ; vocabulaire du niveau, mots clés en gras (« équation », « Résoudre », « de chaque côté »).
- 4. Exercices : exercices recalculés : 4x − 3 = 21 → 6, 7x + 2 = 3x + 18 → 4, −3x > 12 → x < −4 ; défi : 10x = 30 + 4x → 5 séances, 8 séances : 80 € contre 62 €, 30 + 4x ≤ 70 → 10.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 28. `espaces-productifs` — relue OK
- 1. Exactitude : définitions espace productif / système productif / reconversion industrielle vérifiées ; agriculture, industrie et services bien présentés comme liés ; données signalées fictives.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : produire, ce n'est pas seulement fabriquer (pour démarrer) → Des activités liées dans un territoire (3e) → Localiser et connecter (seconde) → Recompositions, inégalités et transition (première / terminale).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« espace productif », « système productif », « reconversion industrielle »).
- 4. Exercices : exercice 3 recalculé : 80 − 30 = 50 lots ; défi Q2 : 60 ÷ 100 × 100 = 60 % ; défi Q1 : seul « récolte → transformation → transport » est chronologique.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 29. `espaces-ruraux` — relue OK
- 1. Exactitude : définition (faibles densités, définition statistique propre à chaque pays) et multifonctionnalité vérifiées ; exemples du Morvan (forêt, élevage, tourisme) et de la Guadeloupe (canne) exacts.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : des campagnes habitées et actives (pour démarrer) → Collège : plusieurs fonctions et des liens (collège) → Lycée : transitions et politiques territoriales (lycée).
- 3. Âge : niveaux annoncés [6e] ; vocabulaire du niveau, mots clés en gras (« espaces ruraux », « multifonctionnalité »).
- 4. Exercices : exercice 1 : agriculture + logements + tourisme = multifonctionnalité (une seule bonne réponse) ; défi Q3 : comparer les usages avant d'arbitrer.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 30. `etat-de-droit` — relue OK
- 1. Exactitude : hiérarchie des normes vérifiée (règlement < loi < Constitution, contrôle du Conseil constitutionnel), séparation des pouvoirs et recours au juge correctement présentés.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : le responsable aussi a des règles (pour démarrer) → Collège : protéger contre l'arbitraire (collège) → Lycée : hiérarchie et contrôles (lycée).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« État de droit », « hiérarchie des normes »).
- 4. Exercices : exercice 3 : « Non, les droits et les contrôles doivent aussi être garantis » seule juste ; défi Q2 : s'informer sur recours et délais.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 31. `etats-de-la-matiere` — relue OK
- 1. Exactitude : vocabulaire des changements d'état conforme au collège (gaz → liquide : liquéfaction, gaz → solide : condensation) ; paliers à 0 °C et 100 °C sous pression normale ; dilatation de l'eau en gelant ≈ 9 % ; ébullition vers 70 °C au sommet de l'Everest.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : la même eau, trois visages (pour démarrer) → Les trois états (5e) → Les changements d'état (5e) → Masse et volume (5e / 4e) → Plus loin : le modèle particulaire (4e / seconde).
- 3. Âge : niveaux annoncés [5e] ; vocabulaire du niveau, mots clés en gras (« mêmes molécules d'eau », « état », « solide »).
- 4. Exercices : exercice 3 : 200 g de glace → 200 g d'eau (conservation) ; défi Q3 recalculé : 1 L × 1,09 = 1,09 L (tolérance 0,005).
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 32. `evolution` — relue OK
- 1. Exactitude : mécanismes vérifiés : mutations, sélection naturelle, dérive génétique, migrations ; ancêtre commun bien distingué d'une espèce actuelle ; résistance bactérienne expliquée par sélection de variants préexistants.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : des populations qui changent (pour démarrer) → La sélection naturelle (collège) → Mécanismes et histoire évolutive (lycée).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« sélection naturelle »).
- 4. Exercices : exercice 3 : « parenté dans leur histoire évolutive » seule juste ; défi Q2 : antibiotiques inefficaces contre le rhume (viral), suivre la prescription.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 33. `figures-de-style` — relue OK
- 1. Exactitude : définitions vérifiées sur les exemples : comparaison avec outil (« comme une lampe »), métaphore sans outil (« lampe de la nuit »), personnification (« l'horloge se plaint »), hyperbole (« un million de choses »), anaphore en début de phrases ou de vers.
- 2. Progression : niveaux dans l'ordre de la page : Comparer et créer une image (pour démarrer) → Donner du relief aux mots (4e / lycée).
- 3. Âge : niveaux annoncés [5e, 4e, 3e] ; vocabulaire du niveau, mots clés en gras (« comparaison », « métaphore », « personnification »).
- 4. Exercices : exercice 1 : seule « brillent comme des étoiles » est une comparaison (« sont des étoiles » est une métaphore) ; défi Q1 : « une pièce d'or dans le ciel » est la seule métaphore.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 34. `fonctions-affines` — relue OK
- 1. Exactitude : calculs refaits : taxi 2 × 5 + 3 = 13 € ; antécédent de 9 par 2x + 3 : x = 3 ; f(1) = 5, f(3) = 11 → a = 6 ÷ 2 = 3, b = 2 ; racine −b/a.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une machine à nombres (pour démarrer) → Image et antécédent (3e) → Linéaire ou affine ? (3e) → Lire a et b (3e / seconde) → Plus loin : variations et signe (seconde).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« 3 € », « 2 € », « 2x + 3 »).
- 4. Exercices : exercices recalculés : f(5) = 13, antécédent de 15 → 7, a = (16 − 7) ÷ 3 = 3, 2x − 6 = 0 → 3 ; défi vélos : g(4) = 9 €, 2x = x + 5 → 5 h, 3 h : 6 € contre 8 €.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 35. `forces-et-poids` — relue OK
- 1. Exactitude : valeurs vérifiées : g = 9,8 N/kg (Terre), ≈ 1,6 (Lune), 3,7 (Mars), G = 6,67 × 10⁻¹¹ N·m²/kg² ; 50 × 9,8 = 490 N et 50 × 1,6 = 80 N ; interaction réciproque.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : pousser, tirer, attirer (pour démarrer) → Modéliser par une force (4e / 3e) → Masse et poids (3e) → La gravitation universelle (3e / seconde) → Plus loin : bilan des forces (seconde / première).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« actions mécaniques », « mettre en mouvement », « modifier une trajectoire »).
- 4. Exercices : exercice 5 : la pomme attire la Terre avec une force de même valeur (seule bonne réponse) ; défi recalculé : 900 × 9,8 = 8 820 N, 900 × 3,7 = 3 330 N (rapport ≈ 2,6).
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 36. `fractions` — relue OK
- 1. Exactitude : calculs refaits : 12/18 = 2/3 ; 1/2 + 1/3 = 5/6 ; 3/4 = 9/12 > 2/3 = 8/12 ; 2/3 × 3/5 = 2/5 ; 3/4 ÷ 1/2 = 3/2 ; 2/3 de 30 € = 20 € ; 1/3 rationnel non décimal.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : partager en parts égales (pour démarrer) → Fractions égales et simplification (6e / 5e) → Comparer, additionner, soustraire (5e / 4e) → Multiplier, diviser, prendre une fraction de (4e) → Plus loin : les nombres rationnels (3e / seconde).
- 3. Âge : niveaux annoncés [6e, 5e, 4e] ; vocabulaire du niveau, mots clés en gras (« 4 parts égales », «  : tu as mangé  », « dénominateur »).
- 4. Exercices : exercices recalculés : 6/8 = 3/4, 2/3 × 9/4 = 3/2, 3/4 de 20 = 15 ; défi pizza : 3/8 + 2/8 = 5/8, reste 3/8 soit 3 parts, Léa 12 ÷ 8 × 3 = 4,50 €.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 37. `france-regions` — relue OK
- 1. Exactitude : découpage vérifié : 18 régions (13 en métropole, liste des 13 exacte, et 5 outre-mer) ; collectivités uniques de Guyane et de Martinique ; « Département-Région de Mayotte » depuis le 1er janvier 2026 vérifié sur Légifrance (décret n° 2025-1427).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : habiter à plusieurs échelles (pour démarrer) → Repères : métropole et outre-mer (3e) → Des compétences et des statuts (seconde) → Des liens mondiaux et des défis locaux (première / terminale).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« région », « Département-Région de Mayotte »).
- 4. Exercices : exercice 1 : 13 + 5 = 18 ; défi Q2 recalculé : 100 − (40 + 35) = 25 unités ; exercice 2 : la Guyane est la seule région continentale sud-américaine.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 38. `france-territoires` — relue OK
- 1. Exactitude : statuts vérifiés : Guadeloupe et La Réunion départements et régions d'outre-mer, Guyane et Martinique collectivités uniques, Polynésie française collectivité d'outre-mer, Nouvelle-Calédonie statut particulier ; distinction RUP / PTOM de l'Union européenne exacte.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : un pays, des territoires éloignés (pour démarrer) → Collège : des acteurs et des statuts variés (collège) → Lycée : cohésion, réseaux et contraintes (lycée).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« France métropolitaine », « territoires ultramarins », « aménagement du territoire »).
- 4. Exercices : exercice 1 : seule « métropole et territoires ultramarins variés » est juste (la Guyane n'est pas une île) ; défi Q1 : vérifier statut et compétences avant de répartir.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 39. `fraternite` — relue OK
- 1. Exactitude : décision du Conseil constitutionnel de 2018 (6 juillet, « délit de solidarité ») vérifiée : valeur constitutionnelle de la fraternité et liberté d'aider autrui dans un but humanitaire, conciliée avec d'autres exigences.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : tendre la main (pour démarrer) → Collège : solidarité sans humiliation (collège) → Lycée : un principe républicain (lycée).
- 3. Âge : niveaux annoncés [5e] ; vocabulaire du niveau, mots clés en gras (« fraternité », « Liberté, Égalité, Fraternité »).
- 4. Exercices : exercice 2 : seule l'aide discrète respectant le consentement est juste ; défi Q2 : binômes volontaires et écoute des besoins.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 40. `genetique-et-heredite` — corrigée
- 1. Exactitude : 46 chromosomes en 23 paires, XX/XY, trisomie 21 = 47 chromosomes, allèles A et B codominants et dominants sur O : vérifiés ; phrase d'introduction « Tu as peut-être les yeux de ta mère ou les cheveux de ton grand-père » remplacée par un exemple général sur les parents biologiques (même règle que la décision de le mainteneur pour la famille : aucune composition familiale supposée chez l'élève).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : des ressemblances (pour démarrer) → Les chromosomes (3e) → Gènes et allèles (3e) → La transmission (3e) → Plus loin : anomalies et mutations (3e / seconde).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« héréditaires », « 46 chromosomes », « 23 paires »).
- 4. Exercices : défi recalculé : A/O × B/O → AB, AO, BO, OO ; P(O) = 1/2 × 1/2 = 0,25 ; P(AB) = 0,25 ; exercice 3 : 1 chance sur 2 = 50 %.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 41. `grammaire-phrase-complexe` — relue OK
- 1. Exactitude : exemples vérifiés : « Il pleut, je prends mon parapluie » (juxtaposition), « … donc je prends » (coordination), « parce qu'il pleut » (subordonnée) ; liste des conjonctions de coordination (mais, ou, et, donc, or, ni, car) exacte ; « Je veux sortir » = une proposition.
- 2. Progression : niveaux dans l'ordre de la page : Une phrase, plusieurs verbes (pour démarrer) → Trois façons de relier les propositions (5e / 4e).
- 3. Âge : niveaux annoncés [4e, 3e] ; vocabulaire du niveau, mots clés en gras (« juxtaposées », « coordonnées », « subordonnée »).
- 4. Exercices : exercice 1 : « ouvre » et « regarde » → deux propositions ; exercice 3 : « parce que le chien aboie » subordonnée ; défi Q1 : seule « parce que » exprime la cause.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 42. `guerre-froide` — relue OK
- 1. Exactitude : dates vérifiées : doctrines Truman et Jdanov 1947, blocus de Berlin 1948-1949, OTAN 1949, pacte de Varsovie 1955, mur 1961, Cuba 1962 (retrait secret des missiles de Turquie), Afghanistan 1979, Gorbatchev 1985, ouverture du mur le 9 novembre 1989, réunification 1990, dissolution de l'URSS en décembre 1991.
- 2. Progression : niveaux dans l'ordre de la page : Découverte : deux puissances rivales (pour démarrer) → Comprendre : blocs, crises et acteurs (3e) → Approfondir : détente et fin de la bipolarité (terminale / lycée).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« guerre froide », « 1947 et 1991 », « OTAN »).
- 4. Exercices : exercice 2 : mur construit par les autorités est-allemandes soutenues par l'URSS ; défi Q1 : 1989 → 1990 → 1991 seule suite correcte.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 43. `interet-general` — relue OK
- 1. Exactitude : définition vérifiée (bénéfice de la collectivité, distinct de la somme des intérêts privés et de l'avis majoritaire) ; lien service public / mission d'intérêt général exact ; contrôle des décisions rappelé.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : penser au-delà de soi (pour démarrer) → Collège : des besoins collectifs (collège) → Lycée : débattre et justifier (lycée).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« intérêt général »).
- 4. Exercices : exercice 2 : « Oui, notamment pour garantir l'accès aux droits » seule juste ; exercice 3 : invoquer l'intérêt général ne dispense pas de justification.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 44. `justice` — relue OK
- 1. Exactitude : ordres de juridiction (civile, pénale, administrative), présomption d'innocence, contradictoire, légalité des délits et des peines et justice des mineurs à visée éducative : vérifiés.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : écouter avant de décider (pour démarrer) → Collège : une procédure, pas une vengeance (collège) → Lycée : indépendance et garanties (lycée).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« justice », « présomption d'innocence », « contradictoire »).
- 4. Exercices : exercice 2 : seul « discuter les arguments et éléments de l'autre partie » définit le contradictoire ; défi Q1 : ne pas relayer le message et prévenir un adulte.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 45. `la-cellule` — relue OK
- 1. Exactitude : grossissement oculaire × objectif (10 × 40 = 400) ; tailles vérifiées : cellules 10–100 µm, bactérie ≈ 1 µm ; eucaryotes/procaryotes, paroi, vacuole, chloroplastes ; Hooke et le liège en 1665.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : les briques du vivant (pour démarrer) → Observer au microscope (6e / 5e) → L'unité du vivant (5e / 4e) → Le noyau et l'ADN (3e) → Plus loin : eucaryotes et procaryotes (seconde).
- 3. Âge : niveaux annoncés [6e, 5e] ; vocabulaire du niveau, mots clés en gras (« cellules », « microscope », « membrane »).
- 4. Exercices : exercice 4 recalculé : 0,02 mm × 1 000 = 20 µm ; défi : 10 × 10 = 100, puis 20 mm ÷ 100 = 0,2 mm = 200 µm.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 46. `laicite` — relue OK
- 1. Exactitude : loi de 1905 (liberté de conscience, libre exercice des cultes, séparation, régime particulier d'Alsace-Moselle) et loi de 2004 sur les signes ostensibles à l'école publique : vérifiées ; neutralité des agents distinguée de la situation des usagers.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une place pour chacun (pour démarrer) → Collège : une école publique commune (collège) → Lycée : libertés et séparation (lycée).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« laïcité », « neutres », « 1905 »).
- 4. Exercices : exercice 3 : « Non, ce n'est pas une interdiction générale » seule juste ; défi Q2 : rappeler la liberté de conscience et alerter un adulte.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 47. `liberte` — relue OK
- 1. Exactitude : article 4 de la Déclaration de 1789 vérifié (« faire tout ce qui ne nuit pas à autrui », bornes déterminées par la loi) ; contrôle base légale / but légitime / nécessité et proportionnalité exact ; limites de la liberté d'expression (harcèlement, diffamation, incitation à la haine) justes.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : choisir sans écraser l'autre (pour démarrer) → Collège : des libertés protégées (collège) → Lycée : encadrer les restrictions (lycée).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« liberté », « 1789 »).
- 4. Exercices : exercice 3 : seule « base légale, but et proportionnalité » est juste ; défi Q2 : ne pas relayer, signaler, solliciter un adulte.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 48. `lumieres` — relue OK
- 1. Exactitude : repères vérifiés : De l'esprit des lois 1748, premier volume de l'Encyclopédie (Diderot et d'Alembert) 1751, Du contrat social 1762, Déclaration des droits de la femme et de la citoyenne d'Olympe de Gouges 1791 ; Voltaire et la tolérance, contradictions (esclavage) présentées.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : oser poser des questions (pour démarrer) → Collège : des idées qui circulent (4e) → Lycée : des idéaux, des contradictions (seconde).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« Lumières », « XVIIIe siècle », « raison »).
- 4. Exercices : exercice 1 : 1751 seule réponse juste ; exercice 2 : Montesquieu ; défi Q3 : « égalité » affichée mais filles exclues = contradiction principe/règle.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 49. `masse-volumique-et-melanges` — corrigée
- 1. Exactitude : calculs refaits : 54 ÷ 20 = 2,7 g/cm³ (aluminium), fer 7,9 g/cm³, 5 g ÷ 0,25 L = 20 g/L, eau 1 g/mL = 1 000 kg/m³ ; « Un litre d'eau pèse 1 kg » remplacé par « a une masse de 1 kg » (le cycle 4 distingue masse et poids, cf. notion forces-et-poids).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : pourquoi l'huile flotte (pour démarrer) → La masse volumique (4e) → Les mélanges (5e) → Les solutions (5e / 4e) → Plus loin : la concentration en masse (seconde).
- 3. Âge : niveaux annoncés [5e, 4e] ; vocabulaire du niveau, mots clés en gras (« flotte », « masse volumique », « ρ = m / V »).
- 4. Exercices : défi recalculé : 21 g ÷ 2 cm³ = 10,5 g/cm³ → argent, et 10,5 > 1 donc la pièce coule ; exercice 4 : 200 + 10 = 210 g.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 50. `mers-oceans` — relue OK
- 1. Exactitude : ZEE jusqu'à 200 milles marins depuis les lignes de base, droits souverains sur les ressources et liberté de navigation maintenue (Convention de Montego Bay) : vérifié ; Suez canal reliant Méditerranée et mer Rouge ; part maritime du commerce « en volume » correctement distinguée de la valeur.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une route sur l'eau (pour démarrer) → Routes, ports et passages stratégiques (4e) → Des ressources et des acteurs (seconde) → Droit maritime et défis environnementaux (première / terminale).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« navire », « port », « route maritime »).
- 4. Exercices : exercice 3 recalculé : 150 ÷ 200 × 100 = 75 % ; défi Q1 : 5 200 − 4 000 = 1 200 km.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

#### Vérifications

- `npm run ci` sur la tête de `relecture/2026-11-30-lot5-4` (a440f3b0) : tests unitaires 0 échec ; e2e : 1 seul échec, préexistant (`roadmap : acquis sourcés, pendu intégré (#100)…`), déjà présent avant ce lot.
- Aucune donnée personnelle collectée, aucun secret dans le code
- Pages HTML : aucun script ni ressource externe (seul l'espace de noms SVG `http://www.w3.org` apparaît), CSP à jour (`npm run build`)
- Textes d'interface dans `web/i18n/*.json` : sans objet
- `docs/actions-manuelles.md` : aucune action humaine nouvelle

#### Contrôle humain

Validation du CODEOWNER requise avant fusion. La CI « Grille de relecture » reste rouge tant que la case 7 (et, le cas échéant, les cases des points à trancher) n'est pas cochée par un humain après vérification.

### Lot 5, partie 3/4

#### Résumé / Summary

Lot 5 de la relecture pédagogique (relecture IA, 2026-11-30), partie 3/4 : notions 51 à 75 du lot de 100 (collège), de `metropolisation` à `revolution-francaise`, dans l'ordre du suivi. Grille v1 (`docs/chantiers/validation-maquettes.md`) ; référence : programmes officiels de l'Éducation nationale (Éduscol, BO). Chaque notion a été lue en entier (rendu texte de `contenu.json` : leçon, exemples, exercices, indices, corrigés et défi) et les calculs refaits ; `page.html` est régénéré par `npm run build`.

**PR empilée** : sa base est la branche de la partie 2/4, pour que le suivi UX (`docs/ux/suivi.json`) reste linéaire. À fusionner seulement après la partie 2/4 ; après cette fusion, changer la base de cette PR pour `main` (GitHub le fait automatiquement si la branche de la partie 2/4 est supprimée).

- **20 notion(s) relue(s) sans modification** : `metropolisation`, `migrations`, `mobilites`, `monde-depuis-1990`, `mondialisation`, `mouvements`, `moyen-age`, `napoleon`, `nutrition-et-digestion`, `poesie`, `premiere-guerre-mondiale`, `priorites-operatoires`, `probabilites`, `proportionnalite`, `puissances`, `renaissance`, `reproduction-humaine`, `respiration-et-circulation`, `ressources`, `revolution-francaise`
- **5 notion(s) corrigée(s)** (version de patch +1, `page.html` régénérés par `npm run build`) : `nombres-decimaux`, `nombres-relatifs`, `perimetres-aires`, `photosynthese`, `pythagore`
- **0 notion(s) à trancher par le mainteneur**
- Suivi UX régénéré (`node scripts/ux-suivi.mjs --version=1.116.17`) comme l'exige le test e2e, car des notions changent de version.

Aucun champ `relue` / `relue-version` / `relue-grille` n'est ajouté aux `fiche.md` : la grille v1 prévoit une relecture humaine, et le bouton de confirmation humaine est fait pour ça.

#### Type

- Maquette (catalogue) — correction de notions existantes (pas d'issue `maquette-manquante`)
- Moteur (Worker, chat, gabarit, CI)
- Documentation / chantier / décision

#### Corrections apportées

| Notion | Où | Correction | Pourquoi |
|---|---|---|---|
| `nombres-decimaux` | Intuition, § 2 | « ton poids sur la balance » → « la masse d'un paquet de farine (1,5 kg) » | confusion masse/poids et mesure corporelle de l'élève |
| `nombres-decimaux` | La valeur de chaque chiffre, § 3 | « dans 4,375 € » → « dans 4,37 € » | il n'existe pas de millième d'euro en pièces : l'analogie avec les pièces était fausse |
| `nombres-relatifs` | Situation et question 2 | plongée et randonnée en altitude placées sur deux jours différents | monter à 2 350 m le jour même d'une plongée est déconseillé (risque de décompression) : exemple inadapté pour des mineurs |
| `perimetres-aires` | Situation, question 5 | ajout de l'unité « m² » à la réponse attendue (36) | les autres questions affichent leur unité ; celle-ci n'en avait pas |
| `photosynthese` | Situation, énoncé | ajout : la plante est d'abord placée 48 h à l'obscurité pour épuiser son amidon | sans cette étape, la partie cachée peut encore contenir de l'amidon et le corrigé « jaune-orangé » n'est pas garanti |
| `pythagore` | Situation, question 4 (titre et énoncé) et conclusion | « Par sécurité » → « sol encombré » ; conclusion : une échelle trop inclinée glisse, angle recommandé d'environ 75° | le texte affirmait que plus le pied est écarté, plus l'échelle est stable : c'est faux et dangereux |

#### Relecture pédagogique


- 1. Exactitude : définitions, formules, chiffres et corrigés justes
- 2. Progression : niveaux du plus intuitif au plus formel, cohérents avec la fiche
- 3. Adaptation à l'âge : vocabulaire expliqué, aucun contenu inadapté à un mineur
- 4. Exercices : une seule bonne réponse, indices utiles qui ne donnent pas la réponse
- 5. Neutralité et sources : faits distingués des opinions, sources citées quand c'est utile
- 6. Données personnelles : aucune question personnelle, aucun lien externe
- 7. Aperçu de la PR (Cloudflare Pages) ouvert sur téléphone et sur ordinateur

**Critère 7 non coché** : l'aperçu Cloudflare Pages charge les notions depuis l'API de prod (`web/config.json`, `apiUrl`) : il ne montre pas les changements de cette branche. Case laissée décochée.

#### Détail de la relecture par notion

Cases cochées seulement si le critère a été vérifié. Pour chaque notion, la case 1 cite au moins un élément réellement contrôlé (calcul refait, date ou chiffre vérifié) et la case 4 ce qui a été vérifié dans au moins un exercice. Le critère 7 n'est coché nulle part (voir plus haut).

##### 51. `metropolisation` — relue OK
- 1. Exactitude : distinction vérifiée : urbanisation (hausse de la part des urbains) / métropolisation (concentration des fonctions de commandement, recherche, connexions) ; compétence transports des intercommunalités (autorités organisatrices de la mobilité) exacte ; Fort-de-France pôle à l'échelle de la Martinique.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une ville qui organise des réseaux (pour démarrer) → Collège : des habitants et des acteurs inégalement reliés (collège) → Lycée : hiérarchies, coopération et arbitrages (lycée).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« métropole », « métropolisation », « urbanisation »).
- 4. Exercices : exercice 1 : concentration de centres de décision et de recherche seule juste ; exercice 3 : siège coordonnant des filiales à l'étranger = échelle internationale.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 52. `migrations` — relue OK
- 1. Exactitude : définitions vérifiées : migration = changement de résidence habituelle, interne/internationale selon la frontière ; réfugié = crainte fondée de persécution (Convention de Genève de 1951), demandeur d'asile en attente d'examen ; La Réunion → métropole = migration interne.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : changer de résidence habituelle (pour démarrer) → Collège : départs, arrivées et droits (collège) → Lycée : réseaux, politiques et représentations (lycée).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« migration », « interne », « internationale »).
- 4. Exercices : exercice 3 : La Réunion → Montpellier = migration interne ; défi Q1 : installation depuis un autre pays = migration internationale.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 53. `mobilites` — relue OK
- 1. Exactitude : définitions vérifiées : mobilité (tout déplacement) / migration (changement de résidence habituelle), intermodalité (plusieurs modes dans un même trajet) ; liaisons fluviales en Guyane exactes ; rôle des autorités organisatrices et des opérateurs juste.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : se déplacer pour des besoins différents (pour démarrer) → Collège : réseaux et accès inégal (collège) → Lycée : organiser une transition des déplacements (lycée).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« mobilités », « migration », « intermodalité »).
- 4. Exercices : exercice 1 : train puis bus = intermodalité ; défi Q1 : aller-retour dans la journée = mobilité sans changement de résidence.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 54. `monde-depuis-1990` — relue OK
- 1. Exactitude : repères vérifiés : dissolution de l'URSS 1991, génocide des Tutsi au Rwanda 1994, 11 septembre 2001 (Al-Qaïda), Irak 2003 sans nouvelle autorisation du Conseil de sécurité, Crimée 2014, invasion à grande échelle le 24 février 2022, crise 2008, accord de Paris 2015 (bien en dessous de 2 °C, efforts vers 1,5 °C), pandémie déclarée par l'OMS en mars 2020.
- 2. Progression : niveaux dans l'ordre de la page : Découverte : un monde connecté, mais pas sans conflits (pour démarrer) → Comprendre : puissances, conflits et acteurs (3e) → Approfondir : interdépendances et défis communs (terminale / lycée).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« 1991 », « mondialisation », « 2001 »).
- 4. Exercices : exercice 4 : objectif de l'accord de Paris correctement corrigé ; défi Q2 : « conflit depuis 2014, invasion à grande échelle en février 2022 » seule formulation exacte.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 55. `mondialisation` — relue OK
- 1. Exactitude : définitions vérifiées : flux (marchandises, personnes, capitaux, informations), firme transnationale, chaîne de valeur mondiale, union douanière de l'UE (règles douanières communes) ; données de calcul explicitement fictives.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : le voyage d'un téléphone (pour démarrer) → Repérer les flux et les acteurs (4e / 3e) → Une intégration inégale (seconde) → Chaînes de valeur et choix de société (première / terminale).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« mondialisation », « flux », « acteurs »).
- 4. Exercices : exercice 3 recalculé : 60 ÷ 100 × 100 = 60 % ; défi Q2 : 10 ÷ 50 × 100 = 20 %.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 56. `mouvements` — relue OK
- 1. Exactitude : relativité du mouvement, trajectoires, chronophotographie, v = d/t, 1 m/s = 3,6 km/h, référentiels terrestre/géocentrique/héliocentrique et principe d'inertie (forces qui se compensent ⇔ immobile ou MRU) : vérifiés.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : immobile… ou pas ? (pour démarrer) → Trajectoire (5e / 4e) → Vitesse (4e) → Référentiels et vecteur vitesse (seconde) → Le principe d'inertie (seconde).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« immobile », « en mouvement », « l'objet de référence »).
- 4. Exercices : exercice 3 : 100 ÷ 10 = 10 m/s, exercice 4 : 10 × 3,6 = 36 km/h ; défi : 60 ÷ 12 = 5 m/s, 5 × 3,6 = 18 km/h.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 57. `moyen-age` — relue OK
- 1. Exactitude : repères vérifiés : bornes 476 / 1453 / 1492, couronnement de Charlemagne le 25 décembre 800, traité de Verdun 843 entre trois petits-fils, Hégire 622, peste noire 1347-1352 ; redevance et corvée correctement définies.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : bien plus que des châteaux (pour démarrer) → Collège : organiser les terres et les pouvoirs (5e) → Lycée : une Méditerranée de contacts (seconde).
- 3. Âge : niveaux annoncés [5e] ; vocabulaire du niveau, mots clés en gras (« Moyen Âge », « 476 », « 1492 »).
- 4. Exercices : exercice 1 : 800 ; exercice 3 : corvée = travail dû au seigneur ; défi Q3 : un nom de rue ne prouve pas la datation.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 58. `napoleon` — relue OK
- 1. Exactitude : dates vérifiées : 18 Brumaire (9-10 novembre 1799), préfets 1800, concordat 1801, lycées 1802, rétablissement de l'esclavage 1802 (Guadeloupe), Code civil et sacre (2 décembre) 1804, indépendance d'Haïti 1804, Russie 1812, Waterloo 18 juin 1815, abolition effective à La Réunion le 20 décembre 1848.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : un dirigeant, plusieurs facettes (pour démarrer) → Collège : réorganiser la France (4e) → Lycée : conquêtes, résistances et héritages (seconde).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« Napoléon Bonaparte », « 18 Brumaire », « 9 et 10 novembre 1799 »).
- 4. Exercices : exercice 4 : 18 juin 1815 ; défi Q3 : 20 décembre 1848 pour La Réunion, l'abolition de 1794 n'y ayant pas été appliquée.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 59. `nombres-decimaux` — corrigée
- 1. Exactitude : calculs refaits : 4,60 + 3,57 = 8,17 ; 25,40 − 8,75 = 16,65 ; 2,5 × 1,2 = 3 ; 0,6 × 0,3 = 0,18 ; 3/8 = 375/1 000 = 0,375 ; 7,962 ≈ 8,0 au dixième ; corrigé : « ton poids sur la balance » remplacé par la masse d'un paquet de farine (masse ≠ poids, et pas de mesure corporelle de l'élève) ; « dans 4,375 € » remplacé par « dans 4,37 € » (pas de millième d'euro en pièces).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : les euros et les centimes (pour démarrer) → La valeur de chaque chiffre (6e) → Comparer (6e) → Arrondir (6e / 5e) → Calculer avec des décimaux (6e / 5e) → Plus loin : décimaux et rationnels (seconde).
- 3. Âge : niveaux annoncés [6e] ; vocabulaire du niveau, mots clés en gras (« 1,35 € », « virgule », « nombres décimaux »).
- 4. Exercices : défi recalculé : 1,35 + 0,89 + 3,20 = 5,44 € ; 10 − 5,44 = 4,56 € ; 3 × 0,89 = 2,67 € ; 3,20 × 2,5 = 8 €.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 60. `nombres-relatifs` — corrigée
- 1. Exactitude : calculs refaits : (−7) + 3 = −4 ; 3 − (−5) = 8 ; (−1) × (−2) × (−3) = −6 ; |4 − (−3)| = 7 ; (−3) × 4 × (−2) × (−1) = −24 (trois facteurs négatifs) ; corrigé : le défi enchaînait plongée le matin et sommet à 2 350 m l'après-midi, enchaînement déconseillé après une plongée (risque de décompression) → plongée et randonnée placées sur deux jours différents.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : en dessous de zéro (pour démarrer) → Repérer et comparer (5e) → Additionner et soustraire (5e) → Multiplier et diviser : la règle des signes (4e) → Plus loin : la valeur absolue (seconde).
- 3. Âge : niveaux annoncés [5e, 4e] ; vocabulaire du niveau, mots clés en gras (« −5 °C », « −20 m », «  sont les nombres  »).
- 4. Exercices : défi recalculé : (−18) + 7 = −11 m ; 2 350 − (−11) = 2 361 m ; (−6) + 3 × 3 = 3 °C.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 61. `nutrition-et-digestion` — relue OK
- 1. Exactitude : vérifiés : ordre du tube digestif, foie et pancréas glandes annexes hors du tube, amylase salivaire sur l'amidon, optimum enzymatique ≈ 37 °C, surface d'absorption de l'intestin grêle ≈ 30 m² (estimation actuelle, Helander et Fändriks 2014 : ≈ 32 m²).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : des aliments aux nutriments (pour démarrer) → Le tube digestif (5e) → La digestion chimique (5e / 3e) → L'absorption (5e) → Plus loin : une alimentation équilibrée (5e / seconde).
- 3. Âge : niveaux annoncés [5e] ; vocabulaire du niveau, mots clés en gras (« digestion », « nutriments », « tube digestif »).
- 4. Exercices : exercice 3 : le foie produit la bile sans faire partie du tube digestif ; défi Q2 : amidon → glucose, absorbé dans l'intestin grêle (Q3).
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 62. `perimetres-aires` — corrigée
- 1. Exactitude : calculs refaits : 2 × 3,14 × 35 ≈ 219,8 cm ≈ 2,2 m ; A4 21 × 29,7 = 623,7 cm² ; 6π ≈ 18,85 cm et 9π ≈ 28,27 cm² ; 25π ≈ 78,5 cm² ; trapèze (8 + 4) × 5 ÷ 2 = 30 cm² ; 1 ha = 10 000 m².
- 2. Progression : niveaux dans l'ordre de la page : Intuition : la clôture et la pelouse (pour démarrer) → Les formules des polygones (6e) → Le cercle et le disque (6e / 5e) → Les unités d'aire (6e / 5e) → Plus loin : autres figures et agrandissements (4e / seconde).
- 3. Âge : niveaux annoncés [6e, 5e] ; vocabulaire du niveau, mots clés en gras (« périmètre », « aire », « Carré »).
- 4. Exercices : défi recalculé : 2 × (8 + 5) = 26 m, 26 × 4 = 104 €, 8 × 5 = 40 m², 40 ÷ 5 = 8 sachets, 40 − 2 × 2 = 36 m² ; corrigé : la dernière question n'affichait pas d'unité, ajout de l'unité « m² ».
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 63. `photosynthese` — corrigée
- 1. Exactitude : équation bilan vérifiée atome par atome : 6 CO₂ + 6 H₂O → C₆H₁₂O₆ + 6 O₂ (O : 12 + 6 = 18 à gauche, 6 + 12 à droite) ; test de l'eau iodée bleu-noir ; stomates et chloroplastes justes ; corrigé : l'expérience du cache ne précisait pas que la plante est d'abord gardée 48 h à l'obscurité pour épuiser son amidon, condition sans laquelle la partie cachée peut encore réagir → précision ajoutée à l'énoncé.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : fabriquer sa propre nourriture (pour démarrer) → Les besoins des végétaux (6e / 5e) → La photosynthèse (5e / 4e) → Les producteurs primaires (4e / seconde) → Plus loin : l'équation bilan (seconde / première).
- 3. Âge : niveaux annoncés [6e, 5e] ; vocabulaire du niveau, mots clés en gras (« fabrique sa propre matière », « photosynthèse », « eau »).
- 4. Exercices : exercice 4 : n = 6 recalculé ; défi Q2 : partie cachée jaune-orangé seulement si l'amidon a été épuisé au préalable, d'où la correction.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 64. `poesie` — relue OK
- 1. Exactitude : définitions vérifiées : vers, strophe, vers libres et poème en prose, enjambement (exemple « la rivière qui / traverse le champ » conforme) ; image « des perles de pluie » bien identifiée comme métaphore.
- 2. Progression : niveaux dans l'ordre de la page : Vers, strophes et sons (pour démarrer) → Faire entendre une image (4e / lycée).
- 3. Âge : niveaux annoncés [5e, 4e, 3e] ; vocabulaire du niveau, mots clés en gras (« vers », « strophe », « enjambement »).
- 4. Exercices : exercice 2 : « Non, il existe aussi des vers libres et des poèmes en prose » seule juste ; défi Q2 : seule « Des perles de pluie glissent sur la vitre » crée une image.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 65. `premiere-guerre-mondiale` — relue OK
- 1. Exactitude : dates vérifiées : Sarajevo 28 juin 1914, entrée en guerre de l'Empire ottoman 1914, de l'Italie 1915, des États-Unis avril 1917, Verdun et la Somme 1916, génocide des Arméniens 1915-1916, sortie de la Russie 1918, armistice 11 novembre 1918, traité de Versailles 28 juin 1919.
- 2. Progression : niveaux dans l'ordre de la page : Découverte : placer les grands repères (pour démarrer) → Comprendre : causes, acteurs et guerre totale (3e) → Approfondir : une paix et des mémoires difficiles (première / lycée).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« Première Guerre mondiale », « armistice », « 28 juin 1914 »).
- 4. Exercices : exercice 2 : États-Unis en 1917 ; exercice 4 : armistice distinct du traité signé le 28 juin 1919.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 66. `priorites-operatoires` — relue OK
- 1. Exactitude : règles vérifiées (parenthèses, puissances, × ÷ puis + − de gauche à droite) ; calculs refaits : 24 ÷ 4 × 2 = 12 ; −3² = −9 et (−3)² = 9 ; à la calculatrice 8 + 4 ÷ 5 − 2 = 6,8 contre (8 + 4) ÷ (5 − 2) = 4.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : un seul résultat possible (pour démarrer) → La règle (5e) → De gauche à droite (5e) → Avec des puissances (4e) → Traits de fraction et calculatrice (4e / 3e).
- 3. Âge : niveaux annoncés [5e] ; vocabulaire du niveau, mots clés en gras (« règles de priorité », « entre parenthèses », « multiplications et divisions »).
- 4. Exercices : exercice 4 : 2 + 3 × 16 = 50 ; exercice 9 : 3 + 2 × 9 = 21 ; défi recalculé : 7 × 5 − 3 × 2 = 29, 12/3 + 2 × 9 = 22, 2 × 10² − 5 = 195.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 67. `probabilites` — relue OK
- 1. Exactitude : calculs refaits : 4 as / 32 cartes = 1/8 ; P(au moins un 6 en deux lancers) = 1 − 25/36 = 11/36 ≈ 0,31 ; somme 7 avec deux dés = 6/36 ; 2/5 × 3/5 = 6/25 ; fréquence 96/600 = 0,16 contre 1/6 ≈ 0,167 ; saisie « 1/6 » acceptée par le moteur (test e2e « 3/4 » compris).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : mesurer les chances (pour démarrer) → Calculer une probabilité (5e / 4e) → L'événement contraire (4e / 3e) → Deux épreuves : les arbres (3e) → Fréquence et probabilité (3e / seconde).
- 3. Âge : niveaux annoncés [5e, 4e, 3e] ; vocabulaire du niveau, mots clés en gras (« expérience aléatoire », « une chance sur six », « probabilité »).
- 4. Exercices : exercice 8 : somme 10 = 3/36 = 1/12 ; exercice 9 : 1 − 5/20 = 0,75 ; défi recalculé : 1/8, 4/8, 1/2 × 1/2 = 1/4, 1/64, 400 × 1/8 = 50 gros lots.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 68. `proportionnalite` — relue OK
- 1. Exactitude : calculs refaits : 7 × 4,80 ÷ 4 = 8,40 € ; 6 ÷ 4 = 1,50 € puis 7 × 1,50 = 10,50 € ; 1,1 × 0,9 = 0,99 (baisse de 1 %) ; 1/1,25 = 0,8 (baisse de 20 %) ; échelle 1/25 000 : 4 cm → 100 000 cm = 1 km.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : quand l'un double, l'autre double (pour démarrer) → Le tableau et le coefficient (6e / 5e) → Le produit en croix (4e) → Les pourcentages (5e / 4e) → Le graphique et la fonction linéaire (4e / 3e) → Plus loin : évolutions successives (seconde).
- 3. Âge : niveaux annoncés [6e, 5e, 4e] ; vocabulaire du niveau, mots clés en gras (« proportionnel », « coefficient de proportionnalité », « passage à l'unité »).
- 4. Exercices : exercice 4 : 40 × 0,7 = 28 € ; défi recalculé : 200 × 1,5 = 300 g, 5 × 50 = 250 g, 12 × 0,75 = 9 cookies, 3 × 0,8 = 2,40 €.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 69. `puissances` — relue OK
- 1. Exactitude : calculs refaits : 2¹⁰ = 1 024 et 1 024 × 0,1 mm = 102,4 mm ; (−2)³ = −8, −2⁴ = −16, (−2)⁴ = 16 ; 6,3 × 10⁻² = 0,063 ; Terre–Soleil ≈ 1,5 × 10⁸ km, lumière ≈ 3 × 10⁵ km/s ; (4 × 10⁵) × (5 × 10²) = 2 × 10⁸ ; 2⁻³ = 0,125.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : multiplier encore et encore (pour démarrer) → Carrés, cubes et pièges (4e) → Les puissances de 10 (4e) → La notation scientifique (4e / 3e) → Règles de calcul (3e / seconde) → Calculer en notation scientifique (3e / seconde).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« multiplie par 2 », « exposant », « pas »).
- 4. Exercices : exercice 9 : 0,00045 = 4,5 × 10⁻⁴ ; exercice 10 : 5⁻² = 1/25 = 0,04 ; défi recalculé : 2³ = 8, 2⁶ = 64, 2⁹ = 512, 2³⁰ = 1 073 741 824 ≈ 10⁹.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 70. `pythagore` — corrigée
- 1. Exactitude : calculs refaits : 6² + 8² = 100 → 10 ; 169 − 25 = 144 → 12 ; réciproque 4-5-6 : 36 ≠ 41 ; AB = √(3² + 4²) = 5 ; Al-Kashi avec cos 90° = 0 ; corrigé : le défi disait « Par sécurité » écarter le pied à 3 m et concluait « plus on écarte le pied, plus elle est stable », ce qui est faux (une échelle trop inclinée glisse ; règle de prévention : environ 75° avec le sol, soit le pied au quart de la hauteur) → motif « sol encombré » et conclusion corrigée.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : des carrés sur les côtés (pour démarrer) → Le théorème (4e) → Calculer un côté de l'angle droit (4e) → La réciproque : prouver qu'un triangle est rectangle (4e / 3e) → Plus loin : distances et Al-Kashi (seconde / première).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« angle droit », « exactement égale », « hypoténuse »).
- 4. Exercices : défi recalculé : 25 − 1,96 = 23,04 → h = 4,8 m ≥ 4,5 m ; 25 − 9 = 16 → 4 m ; exercice 4 : √74 ≈ 8,602 → 8,6 cm ; exercice 6 : 121 ≠ 113.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 71. `renaissance` — relue OK
- 1. Exactitude : repères vérifiés : imprimerie à caractères métalliques mobiles de Gutenberg à Mayence vers 1450 (impression antérieure en Asie mentionnée), 95 thèses de Luther 1517, concile de Trente 1545-1563, Léonard de Vinci accueilli par François Ier, Érasme humaniste.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : regarder autrement (pour démarrer) → Collège : livres, humanistes et mécènes (5e) → Lycée : diffusion et tensions religieuses (seconde).
- 3. Âge : niveaux annoncés [5e] ; vocabulaire du niveau, mots clés en gras (« Renaissance », « perspective », « Léonard de Vinci »).
- 4. Exercices : exercice 1 : vers 1450 ; exercice 5 : 1517 = Luther ; défi Q2 : seule la notice « multiplication des exemplaires en Europe » est exacte.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 72. `reproduction-humaine` — relue OK
- 1. Exactitude : vérifiés : spermatozoïdes produits dans les testicules, ovocytes dans les ovaires, fécondation dans une trompe utérine, cellule-œuf, implantation dans la paroi de l'utérus (étape distincte), préservatif réduisant IST et grossesse, méthode du calendrier non fiable ; ton factuel et non normatif, conforme au programme de 4e.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : grandir et se reproduire (pour démarrer) → Gamètes et fécondation (collège) → Cycles et prévention de santé (lycée).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« gamètes »).
- 4. Exercices : exercice 2 : la fécondation forme une cellule-œuf ; défi Q1 : ovulation et durée des cycles variables → calendrier non fiable.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 73. `respiration-et-circulation` — relue OK
- 1. Exactitude : vérifiés : alvéoles (centaines de millions), double circulation, rôle de l'hémoglobine, équation de la respiration cellulaire ; calculs refaits : 70 × 70 mL = 4 900 mL/min ≈ 4,9 L/min.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : un échange d'air (pour démarrer) → L'appareil respiratoire (5e) → Le cœur et la circulation (5e) → Respiration cellulaire et effort (4e / 3e) → Plus loin : le débit cardiaque (seconde).
- 3. Âge : niveaux annoncés [5e] ; vocabulaire du niveau, mots clés en gras (« dioxygène », « dioxyde de carbone », « sang »).
- 4. Exercices : défi recalculé : 70 × 0,08 = 5,6 L/min ; 160 × 0,08 = 12,8 L/min (plus du double : 12,8 > 11,2).
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 74. `ressources` — relue OK
- 1. Exactitude : vérifiés : ressource renouvelable ≠ inépuisable (recharge d'une nappe plus lente que les prélèvements), pétrole et minerais non renouvelables à l'échelle humaine, crise de l'eau à Mayotte liée aux sécheresses et aux infrastructures (sécheresse de 2023) présentée sans stigmatiser les habitants ; limites du recyclage exactes.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : ce que les sociétés utilisent (pour démarrer) → Collège : disponibilité et accès inégaux (collège) → Lycée : sobriété et interdépendances (lycée).
- 3. Âge : niveaux annoncés [5e] ; vocabulaire du niveau, mots clés en gras (« ressource », « renouvelable »).
- 4. Exercices : exercice 1 : « la réserve peut diminuer malgré son renouvellement » seule juste ; défi Q2 : réparer les fuites avec le gestionnaire.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 75. `revolution-francaise` — relue OK
- 1. Exactitude : dates vérifiées : États généraux mai 1789, serment du Jeu de paume 20 juin, Bastille 14 juillet, nuit du 4 août, Déclaration 26 août 1789, constitution 1791, 10 août 1792, abolition de la royauté 21 septembre 1792, exécution de Louis XVI 1793, chute de Robespierre juillet 1794, abolition de l'esclavage 1794, Directoire 1795-1799.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : qui décide et selon quelles règles ? (pour démarrer) → Collège : causes et repères de 1789 (4e) → Lycée : une révolution aux issues incertaines (seconde).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« Révolution française », « 1789 à 1799 », « ordres »).
- 4. Exercices : exercice 4 : 21 septembre 1792 = abolition de la royauté ; défi Q1 : Bastille (1789) → République (1792) → Consulat (1799).
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

#### Vérifications

- `npm run ci` sur la tête de `relecture/2026-11-30-lot5-4` (a440f3b0) : tests unitaires 0 échec ; e2e : 1 seul échec, préexistant (`roadmap : acquis sourcés, pendu intégré (#100)…`), déjà présent avant ce lot.
- Aucune donnée personnelle collectée, aucun secret dans le code
- Pages HTML : aucun script ni ressource externe (seul l'espace de noms SVG `http://www.w3.org` apparaît), CSP à jour (`npm run build`)
- Textes d'interface dans `web/i18n/*.json` : sans objet
- `docs/actions-manuelles.md` : aucune action humaine nouvelle

#### Contrôle humain

Validation du CODEOWNER requise avant fusion. La CI « Grille de relecture » reste rouge tant que la case 7 (et, le cas échéant, les cases des points à trancher) n'est pas cochée par un humain après vérification.

### Lot 5, partie 4/4

#### Résumé / Summary

Lot 5 de la relecture pédagogique (relecture IA, 2026-11-30), partie 4/4 : notions 76 à 100 du lot de 100 (collège, lycée, seconde), de `revolution-industrielle` à `inegalites`, dans l'ordre du suivi. Grille v1 (`docs/chantiers/validation-maquettes.md`) ; référence : programmes officiels de l'Éducation nationale (Éduscol, BO). Chaque notion a été lue en entier (rendu texte de `contenu.json` : leçon, exemples, exercices, indices, corrigés et défi) et les calculs refaits ; `page.html` est régénéré par `npm run build`.

**PR empilée** : sa base est la branche de la partie 3/4, pour que le suivi UX (`docs/ux/suivi.json`) reste linéaire. À fusionner seulement après la partie 3/4 ; après cette fusion, changer la base de cette PR pour `main` (GitHub le fait automatiquement si la branche de la partie 3/4 est supprimée).

- **19 notion(s) relue(s) sans modification** : `revolution-industrielle`, `risques-naturels`, `seconde-guerre-mondiale`, `seismes-et-volcans`, `son-et-lumiere`, `systeme-immunitaire`, `temps-modernes`, `totalitarismes`, `tourisme`, `union-europeenne`, `urbanisation`, `ve-republique`, `vitesse`, `volumes`, `agrosystemes-et-sols`, `chomage`, `croissance-economique`, `droites-et-systemes`, `inegalites`
- **6 notion(s) corrigée(s)** (version de patch +1, `page.html` régénérés par `npm run build`) : `roman`, `statistiques`, `thales`, `theatre`, `transformations`, `fonctions-de-reference`
- **0 notion(s) à trancher par le mainteneur**
- Suivi UX régénéré (`node scripts/ux-suivi.mjs --version=1.116.18`) comme l'exige le test e2e, car des notions changent de version.

Aucun champ `relue` / `relue-version` / `relue-grille` n'est ajouté aux `fiche.md` : la grille v1 prévoit une relecture humaine, et le bouton de confirmation humaine est fait pour ça.

#### Type

- Maquette (catalogue) — correction de notions existantes (pas d'issue `maquette-manquante`)
- Moteur (Worker, chat, gabarit, CI)
- Documentation / chantier / décision

#### Corrections apportées

| Notion | Où | Correction | Pourquoi |
|---|---|---|---|
| `roman` | Situation, énoncé | « une personne de ta famille » → « une personne de ton entourage » | aucune situation familiale supposée chez l'élève (règle fixée par le mainteneur) |
| `statistiques` | Intuition, § 3 | « Une famille peut avoir 2,3 enfants en moyenne » → « une équipe peut marquer en moyenne 1,5 but par match » | phrase incohérente (une moyenne porte sur un groupe, pas sur une famille) et exemple familial inutile |
| `thales` | Conclusion | « comme Thalès avec la pyramide » → « comme Thalès l'aurait fait, selon la légende » | la leçon parle à juste titre de légende ; la conclusion la présentait comme un fait |
| `theatre` | Comprendre les formes de parole, exemple | exemple de monologue : personnage resté seul en scène | parler longuement devant d'autres personnages silencieux est une tirade, pas un monologue |
| `transformations` | Symétrie centrale, § 3 ; situation | « d'une demi-tour » → « d'un demi-tour » ; « professeure de dessin » → « professeure d'arts plastiques » | faute d'accord ; intitulé de la discipline au collège |
| `fonctions-de-reference` | Exemple, à retenir, exercice 7 | « fonction carrée » → « fonction carré » (3 occurrences) | harmonisation avec la forme des programmes et du reste de la leçon |

#### Relecture pédagogique


- 1. Exactitude : définitions, formules, chiffres et corrigés justes
- 2. Progression : niveaux du plus intuitif au plus formel, cohérents avec la fiche
- 3. Adaptation à l'âge : vocabulaire expliqué, aucun contenu inadapté à un mineur
- 4. Exercices : une seule bonne réponse, indices utiles qui ne donnent pas la réponse
- 5. Neutralité et sources : faits distingués des opinions, sources citées quand c'est utile
- 6. Données personnelles : aucune question personnelle, aucun lien externe
- 7. Aperçu de la PR (Cloudflare Pages) ouvert sur téléphone et sur ordinateur

**Critère 7 non coché** : l'aperçu Cloudflare Pages charge les notions depuis l'API de prod (`web/config.json`, `apiUrl`) : il ne montre pas les changements de cette branche. Case laissée décochée.

#### Détail de la relecture par notion

Cases cochées seulement si le critère a été vérifié. Pour chaque notion, la case 1 cite au moins un élément réellement contrôlé (calcul refait, date ou chiffre vérifié) et la case 4 ce qui a été vérifié dans au moins un exercice. Le critère 7 n'est coché nulle part (voir plus haut).

##### 76. `revolution-industrielle` — relue OK
- 1. Exactitude : repères vérifiés : début en Grande-Bretagne dans la seconde moitié du XVIIIe siècle, brevet de Watt 1769 (condensateur séparé, pas la première machine à vapeur), loi de 1841 (interdiction sous 8 ans dans certaines manufactures), gratuité 1881, obligation de 6 à 13 ans et laïcité de l'enseignement primaire public 1882.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : produire autrement (pour démarrer) → Collège : charbon, vapeur et villes (4e) → Lycée : rythmes, droits et coûts (seconde).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« révolution industrielle », « usines », « charbon »).
- 4. Exercices : exercice 4 : loi de 1841 limitée et mal appliquée ; défi Q3 : seule l'association 1881 gratuité / 1882 obligation et laïcité est correcte.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 77. `risques-naturels` — relue OK
- 1. Exactitude : définitions vérifiées : aléa, exposition (enjeux), vulnérabilité, risque = rencontre aléa/enjeux, catastrophe = dommages survenus ; exemples (séismes aux Antilles, cyclones à La Réunion, bassin versant, PPR, limites des digues) exacts ; consignes de sécurité adaptées aux mineurs.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : phénomène et conséquences possibles (pour démarrer) → Collège : prévenir et se préparer (collège) → Lycée : des choix sociaux et territoriaux (lycée).
- 3. Âge : niveaux annoncés [5e] ; vocabulaire du niveau, mots clés en gras (« aléa naturel », « exposition », « vulnérabilité »).
- 4. Exercices : exercice 1 : logements en zone inondable = exposition ; exercice 3 : bassin versant ; défi Q2 : changer de site réduit l'exposition.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 78. `roman` — corrigée
- 1. Exactitude : définitions vérifiées : roman (récit long en prose), intrigue, incipit, narrateur distinct de l'auteur, première/troisième personne, genres ; corrigé : le défi « conseiller un roman à une personne de ta famille » devient « à une personne de ton entourage » (décision de le mainteneur : aucune situation familiale supposée).
- 2. Progression : niveaux dans l'ordre de la page : Entrer dans une histoire (pour démarrer) → Comprendre le récit (4e / lycée).
- 3. Âge : niveaux annoncés [4e, 3e] ; vocabulaire du niveau, mots clés en gras (« intrigue », « incipit », « narrateur »).
- 4. Exercices : exercice 2 : « je » = voix du narrateur, pas forcément l'auteur ; défi Q1 : présenter le point de départ sans dévoiler la fin.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 79. `seconde-guerre-mondiale` — relue OK
- 1. Exactitude : dates vérifiées : guerre sino-japonaise 1937, invasion de la Pologne 1er septembre 1939, pacte germano-soviétique août 1939, invasion de l'URSS juin 1941, Pearl Harbor décembre 1941, Stalingrad et Midway 1942-1943, débarquement 6 juin 1944, capitulation allemande 8 mai 1945 et japonaise 2 septembre 1945, ONU 1945 ; Shoah ≈ 6 millions de Juifs, génocide des Roms et des Sinti ; Vichy collaborationniste.
- 2. Progression : niveaux dans l'ordre de la page : Découverte : une guerre sur plusieurs continents (pour démarrer) → Comprendre : expansion, acteurs et violences (3e) → Approfondir : justice, reconstruction et mémoires (terminale / lycée).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« Seconde Guerre mondiale », « 1er septembre 1939 », « 8 mai 1945 »).
- 4. Exercices : exercice 2 : 1941 = invasion de l'URSS et Pearl Harbor ; défi Q3 : cartel « 8 mai 1945 / 2 septembre 1945 » seul exact.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 80. `seismes-et-volcans` — relue OK
- 1. Exactitude : vérifiés : foyer/épicentre, magnitude, effusif (Piton de la Fournaise, Hawaï) / explosif (montagne Pelée, 1902), dorsales et subduction, point chaud de La Réunion (Maurice plus ancienne) ; calculs refaits : 2 cm × 10⁶ = 2 000 000 cm = 20 km ; 300 ÷ 6 = 50 s.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une Terre qui bouge (pour démarrer) → Les séismes (4e) → Les volcans (4e) → La tectonique des plaques (4e / 3e) → Plus loin : les points chauds (seconde / première).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« séisme », « se cassent », « foyer »).
- 4. Exercices : défi recalculé : 300 m ÷ 10 min = 30 m/min ; Q3 : risque principal = coulées coupant les routes (pas de nuées ardentes à la Fournaise).
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 81. `son-et-lumiere` — relue OK
- 1. Exactitude : valeurs vérifiées : son ≈ 340 m/s dans l'air et 1 500 m/s dans l'eau, pas de propagation dans le vide, audition 20 Hz – 20 000 Hz, seuil de danger 85 dB, c = 3,0 × 10⁸ m/s, année-lumière ≈ 9,5 × 10¹⁵ m ; calculs refaits : 340 × 3 = 1 020 m ; 1 ÷ 0,002 = 500 Hz ; 1,5 × 10¹¹ ÷ 3 × 10⁸ = 500 s = 8 min 20 s.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : l'éclair et le tonnerre (pour démarrer) → Le son (4e) → La lumière (4e) → Mesurer une distance avec un signal (4e / 3e) → Plus loin : période et fréquence (seconde).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« avant », « signaux », « émetteur »).
- 4. Exercices : défi recalculé : 1 500 × 0,4 = 600 m, 600 ÷ 2 = 300 m ; 1 500 × 2 ÷ 2 = 1 500 m.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 82. `statistiques` — corrigée
- 1. Exactitude : calculs refaits : (10 + 2 × 16) ÷ 3 = 14 ; moyenne des salaires 26 600 ÷ 5 = 5 320 € et médiane 1 700 € ; médiane des tailles (158 + 162) ÷ 2 = 160 ; Q1 = 3, Q3 = 9 ; corrigé : « Une famille peut avoir 2,3 enfants en moyenne » (phrase incohérente : une moyenne porte sur un groupe) remplacé par « une équipe marque en moyenne 1,5 but par match, alors qu'aucun match ne compte 1,5 but ».
- 2. Progression : niveaux dans l'ordre de la page : Intuition : partager équitablement (pour démarrer) → Moyenne et étendue (5e / 4e) → La médiane (4e / 3e) → Les fréquences (4e) → Plus loin : quartiles et écart type (seconde).
- 3. Âge : niveaux annoncés [5e, 4e, 3e] ; vocabulaire du niveau, mots clés en gras (« 12 billes », « moyenne », « Moyenne »).
- 4. Exercices : exercice 7 : (10 + 3 × 14) ÷ 4 = 13 ; défi recalculé : 48 ÷ 4 = 12, médiane 12,5, 65 − 48 = 17, 80 ÷ 6 ≈ 13,3, étendue 16 − 8 = 8.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 83. `systeme-immunitaire` — relue OK
- 1. Exactitude : vérifiés : barrières (peau, muqueuses), immunité innée (phagocytose) / adaptative (lymphocytes B producteurs d'anticorps, autres cellules éliminant les cellules infectées), lymphocytes mémoire, principe du vaccin, antibiotiques inactifs sur les virus ; aucune consigne médicale individuelle.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : des défenses coordonnées (pour démarrer) → Immunité innée et adaptative (collège) → Mémoire immunitaire et vaccination (lycée).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« innée », « adaptative »).
- 4. Exercices : exercice 2 : anticorps = se lier à des cibles particulières ; défi Q2 : antibiotiques sans effet sur un virus, avis d'un professionnel.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 84. `temps-modernes` — relue OK
- 1. Exactitude : repères vérifiés : Colomb aux Caraïbes 1492, édit de Nantes 1598 et révocation 1685, cour installée à Versailles 1682, Glorieuse Révolution 1688-1689 et Bill of Rights 1689 ; traite atlantique et causes multiples de l'effondrement démographique amérindien correctement présentées.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une période, pas notre actualité (pour démarrer) → Collège : conquêtes et monarchies (5e / 4e) → Lycée : comprendre l'absolutisme et ses limites (seconde).
- 3. Âge : niveaux annoncés [5e] ; vocabulaire du niveau, mots clés en gras (« Temps modernes », « 1492 à 1789 », « 1492 »).
- 4. Exercices : exercice 2 : Louis XIV en 1682 ; exercice 3 : révocation → persécutions et exil des protestants ; défi Q1 : cacao originaire des Amériques.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 85. `thales` — corrigée
- 1. Exactitude : calculs refaits : 12 ÷ 1,5 = 8 m ; AN = 10 × 3 ÷ 5 = 6 cm et MN = 8 × 3 ÷ 5 = 4,8 cm ; réciproque 2/5 = 3/7,5 = 0,4 contre 3/7 ≈ 0,43 ; k = 2 → aires × 4, volumes × 8 ; corrigé : la conclusion présentait comme un fait la mesure de la pyramide par Thalès, que la leçon qualifie à juste titre de légende → « comme Thalès l'aurait fait, selon la légende, … ».
- 2. Progression : niveaux dans l'ordre de la page : Intuition : les ombres au soleil (pour démarrer) → Le théorème (4e / 3e) → La configuration « papillon » (3e) → La réciproque (3e) → Plus loin : agrandissements et réductions (3e / seconde).
- 3. Âge : niveaux annoncés [4e, 3e] ; vocabulaire du niveau, mots clés en gras (« parallèles », « 8 m », « longueurs proportionnelles »).
- 4. Exercices : exercice 1 : 15 × 4 ÷ 10 = 6 cm ; exercice 4 : 5 × 3² = 45 cm² ; défi recalculé : 18 ÷ 3 = 6 → 6 × 2 = 12 m, puis ombre 6 × 1 = 6 m.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 86. `theatre` — corrigée
- 1. Exactitude : définitions vérifiées : réplique, didascalie, dialogue, monologue, aparté (entendu du public seul), actes et scènes ; corrigé : l'exemple « un personnage dit à voix haute ce qu'il pense pendant que les autres restent silencieux : cela peut constituer un monologue » décrivait plutôt une tirade → remplacé par un personnage resté seul en scène.
- 2. Progression : niveaux dans l'ordre de la page : Lire une pièce (pour démarrer) → Comprendre les formes de parole (4e / lycée).
- 3. Âge : niveaux annoncés [5e, 4e, 3e] ; vocabulaire du niveau, mots clés en gras (« répliques », « didascalies », « dialogue »).
- 4. Exercices : exercice 3 : aparté entendu du public, pas des autres personnages ; défi Q2 : « (Elle recule lentement.) » = didascalie à jouer, non à lire.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 87. `totalitarismes` — relue OK
- 1. Exactitude : dates vérifiées : marche sur Rome et Mussolini chef du gouvernement 1922, lois antisémites italiennes 1938, Hitler chancelier le 30 janvier 1933, mort de Lénine 1924, famine en Ukraine 1932-1933, Grande Terreur 1937-1938 ; comparaison des trois régimes sans assimilation ni relativisation.
- 2. Progression : niveaux dans l'ordre de la page : Découverte : reconnaître le contrôle (pour démarrer) → Comprendre : trois trajectoires dans l'entre-deux-guerres (3e) → Approfondir : analyser une notion et ses sources (terminale / lycée).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« totalitaire », « Mussolini », « Staline »).
- 4. Exercices : exercice 1 : 1929 postérieur à 1922, donc pas une cause ; exercice 3 : racisme et antisémitisme au centre du nazisme ; défi Q1 : une affiche montre le message du pouvoir.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 88. `tourisme` — relue OK
- 1. Exactitude : définitions statistiques vérifiées (OMT/Insee) : visiteur hors de son environnement habituel pour moins d'un an et sans emploi sur place, touriste = au moins une nuitée, excursionniste = sans nuitée, nuitée = une personne une nuit, tourisme intérieur sans frontière.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : partir sans déménager (pour démarrer) → Touriste, excursionniste et nuitées (4e) → Des flux et des acteurs (seconde) → Transformer un territoire sans le fragiliser (première / terminale).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« tourisme », « touriste », « excursionniste »).
- 4. Exercices : exercice 2 recalculé : 4 × 3 = 12 nuitées ; défi Q1 : 20 × 2 = 40 nuitées (les 40 excursionnistes n'en ajoutent aucune).
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 89. `transformations` — corrigée
- 1. Exactitude : propriétés vérifiées : axe = médiatrice de [AA'], axes (rectangle 2, carré 4, triangle équilatéral 3), symétrique de B(−2 ; 4) = B'(2 ; −4), homothétie (12 × 2² = 48 cm²), aiguille 6° par minute ; corrigé : faute d'accord « tourner un volant d'une demi-tour » → « d'un demi-tour », et « professeure de dessin » → « professeure d'arts plastiques » (intitulé de la discipline au collège).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : miroir, demi-tour, glissement (pour démarrer) → La symétrie axiale (6e) → La symétrie centrale (5e) → Translation et rotation (4e) → L'homothétie (3e / seconde).
- 3. Âge : niveaux annoncés [6e, 5e, 4e, 3e] ; vocabulaire du niveau, mots clés en gras (« symétrique », « symétrie axiale », « tourner »).
- 4. Exercices : exercice 8 : 20 × 6 = 120° ; exercice 9 : N a un centre de symétrie, pas T ni A ; défi recalculé : 360 ÷ 6 = 60°, 360 ÷ 8 = 45°, 150 × 3² = 1 350 cm² (30 × 45), 360 ÷ 90 = 4 carreaux.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 90. `union-europeenne` — relue OK
- 1. Exactitude : vérifiés : UE ≠ Europe, zone euro (États de l'UE ayant adopté l'euro), Schengen (Suisse membre de Schengen hors UE ; contrôles temporaires possibles), marché unique (biens, services, capitaux, personnes), procédure législative : Commission propose, Parlement et Conseil adoptent.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : des voisins qui coopèrent (pour démarrer) → Trois ensembles à ne pas confondre (3e) → Des échanges et des écarts (seconde) → Décider à plusieurs échelles (première / terminale).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« Union européenne », « Europe », « zone euro »).
- 4. Exercices : exercice 4 recalculé : 80 ÷ 200 × 100 = 40 % ; défi Q2 : 120 − 45 = 75 unités.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 91. `urbanisation` — relue OK
- 1. Exactitude : définitions vérifiées : urbanisation (hausse de la part urbaine), étalement urbain, périurbanisation, métropolisation distinguée ; PLU élaboré par la commune ou l'intercommunalité ; sobriété foncière ; contraintes du relief autour de Saint-Denis de La Réunion exactes.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : davantage d'habitants vivent en ville (pour démarrer) → Collège : centres, banlieues et couronnes (collège) → Lycée : aménager sans recette unique (lycée).
- 3. Âge : niveaux annoncés [4e] ; vocabulaire du niveau, mots clés en gras (« urbanisation », « étalement urbain », « métropolisation »).
- 4. Exercices : exercice 1 : 50 % → 65 % = urbanisation accrue ; exercice 2 : commune ou intercommunalité compétente (PLU/PLUi) ; défi Q1 : réutiliser la friche.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 92. `ve-republique` — relue OK
- 1. Exactitude : dates vérifiées : Constitution approuvée par référendum le 28 septembre et promulguée le 4 octobre 1958, référendum de 1962 sur l'élection au suffrage universel direct appliquée en 1965, cohabitations 1986-1988, 1993-1995, 1997-2002, quinquennat adopté en 2000 et législatives après la présidentielle depuis 2002 ; responsabilité du gouvernement devant l'Assemblée exacte.
- 2. Progression : niveaux dans l'ordre de la page : Découverte : une Constitution organise les pouvoirs (pour démarrer) → Comprendre : naissance et fonctionnement (3e) → Approfondir : pratiques, réformes et participation (terminale / lycée).
- 3. Âge : niveaux annoncés [3e] ; vocabulaire du niveau, mots clés en gras (« Ve République », « 1958 », « 1962 »).
- 4. Exercices : exercice 3 : 1962 = suffrage universel direct ; défi Q1 : « adoptée en 1962, appliquée en 1965 » seule phrase exacte ; Q2 : le quinquennat ne garantit pas de majorité.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 93. `vitesse` — relue OK
- 1. Exactitude : calculs refaits : 150 ÷ 2 = 75 km/h, 300 ÷ 75 = 4 h ; 1 h 45 = 1,75 h ; 90 ÷ 3,6 = 25 m/s ; vitesse moyenne 240 km ÷ 5 h = 48 km/h (et non 50) ; débit 12 ÷ 3 = 4 L/min.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : des kilomètres par heure (pour démarrer) → La formule (4e) → Les durées en heures décimales (5e / 4e) → Convertir une vitesse (4e / 3e) → Plus loin : autres grandeurs et vitesse moyenne (3e / seconde).
- 3. Âge : niveaux annoncés [4e, 3e] ; vocabulaire du niveau, mots clés en gras (« 60 km/h », « distance », « durée »).
- 4. Exercices : exercice 8 : 120 km ÷ 3 h = 40 km/h ; exercice 9 : 90 × 4/3 = 120 km ; défi recalculé : 45 ÷ 1,5 = 30 km/h, 20/30 h = 40 min, 30 ÷ 3,6 ≈ 8,3 m/s, 90 ÷ (1,5 + 3) = 20 km/h.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 94. `volumes` — relue OK
- 1. Exactitude : calculs refaits : 30 × 20 × 12 = 7 200 cm³ = 7,2 L ; canette 9π × 10 = 90π ≈ 282,7 cm³ ; boule 36π ≈ 113,1 cm³ ; cône 12π ≈ 37,7 cm³ ; cylindre 20π ≈ 62,8 cm³ ; 1 m³ = 1 000 L, 1 mL = 1 cm³.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : remplir avec des petits cubes (pour démarrer) → Pavé droit et cube (6e / 5e) → Volumes et contenances (6e / 5e) → Prisme et cylindre (5e / 4e) → Pyramide, cône et boule (4e / 3e).
- 3. Âge : niveaux annoncés [6e, 5e, 4e, 3e] ; vocabulaire du niveau, mots clés en gras (« volume », « cm³ », « Pavé droit »).
- 4. Exercices : exercice 5 : 36 × 5 ÷ 3 = 60 cm³ ; exercice 10 : 6 × 8 = 48 cm³ ; défi recalculé : 60 × 30 × 40 = 72 000 cm³ = 72 L, 3/4 → 54 L, 54 ÷ 6 = 9 arrosoirs, 54 000 ÷ 1 800 = 30 cm.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 95. `agrosystemes-et-sols` — relue OK
- 1. Exactitude : vérifiés : formation du sol (altération + humus, quelques centimètres en plusieurs siècles), exportation de biomasse, engrais NPK et nitrates, fixation de l'azote par les bactéries des nodosités des légumineuses, projection ONU ≈ 9,7 milliards d'habitants en 2050 (« près de 10 milliards »).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : la terre qui nous nourrit (pour démarrer) → La formation d'un sol (seconde) → L'agrosystème (seconde) → Vers une agriculture durable (seconde).
- 3. Âge : niveaux annoncés [seconde] ; vocabulaire du niveau, mots clés en gras (« sol », « altération », « matière organique »).
- 4. Exercices : exercice 3 : 7 × 20 = 140 t ; exercice 5 : 10 × 200 = 2 000 ans ; défi recalculé : 8 × 10 = 80 t, 25 × 80 = 2 000 kg d'azote.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 96. `chomage` — relue OK
- 1. Exactitude : définition BIT vérifiée (sans emploi pendant la semaine de référence, disponible, recherche active), population active = emploi + chômage, taux de chômage rapporté à la population active, halo du chômage, chômage conjoncturel / structurel ; temps partiel = emploi (sous-emploi distinct).
- 2. Progression : niveaux dans l'ordre de la page : Emploi, chômage et inactivité (pour démarrer) → Les critères et le taux (seconde) → Des causes multiples (première).
- 3. Âge : niveaux annoncés [seconde] ; vocabulaire du niveau, mots clés en gras (« population active », « taux de chômage », « conjoncturel »).
- 4. Exercices : exercice 3 : on divise par la population active ; défi Q2 : Sami sans recherche active → inactif ; Q3 : Noé à temps partiel est en emploi.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 97. `croissance-economique` — relue OK
- 1. Exactitude : vérifiés : PIB = valeur de la production sur un territoire et une période, PIB nominal (prix courants) / réel (corrigé des prix), productivité du travail, limites du PIB (travail domestique, inégalités, environnement).
- 2. Progression : niveaux dans l'ordre de la page : Produire davantage (pour démarrer) → Mesurer avec le PIB réel (seconde) → Les sources et les limites (première).
- 3. Âge : niveaux annoncés [seconde] ; vocabulaire du niveau, mots clés en gras (« croissance économique », « produit intérieur brut (PIB) », « productivité »).
- 4. Exercices : exercice 2 : PIB réel pour isoler les volumes ; exercice 3 : production par heure → productivité du travail.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 98. `droites-et-systemes` — relue OK
- 1. Exactitude : calculs refaits : A(1 ; 3), B(3 ; 7) → m = 4 ÷ 2 = 2, p = 1 ; vecteur directeur (1 ; m) et (−b ; a) pour ax + by + c = 0 ; x + y = 10 et x − y = 4 → (7 ; 3) ; 2x + y = 11 et x − y = 1 → (4 ; 3).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une droite, une relation (pour démarrer) → L'équation réduite (seconde) → Droites parallèles (seconde) → Les systèmes de deux équations (seconde) → Plus loin : équations cartésiennes (seconde).
- 3. Âge : niveaux annoncés [seconde] ; vocabulaire du niveau, mots clés en gras (« équation », « y = mx + p », « coefficient directeur »).
- 4. Exercices : exercice 2 : 1 = 4 + p → p = −3 ; défi recalculé : 2(24 − 2e) + 3e = 41 → e = 7 €, a = 10 €, vérification 20 + 21 = 41, puis 2 × 10 + 2 × 7 = 34 €.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 99. `fonctions-de-reference` — corrigée
- 1. Exactitude : propriétés vérifiées : x² décroissante puis croissante, 1/x décroissante sur chaque intervalle mais pas sur la réunion (−1 < 1 et 1/(−1) < 1/1), √x sur [0 ; +∞[, x³ ≤ x² ≤ x ≤ √x sur [0 ; 1], x² < 4 ⇔ −2 < x < 2, 1/x > 2 ⇔ 0 < x < 1/2, dérivées de première ; corrigé : « fonction carrée » (3 occurrences) harmonisé en « fonction carré », forme des programmes et de la leçon elle-même.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : des briques de base (pour démarrer) → La fonction carré (seconde) → La fonction inverse (seconde) → Racine carrée et cube (seconde) → Plus loin : résoudre graphiquement (seconde / première).
- 3. Âge : niveaux annoncés [seconde] ; vocabulaire du niveau, mots clés en gras (« briques », « fonction carré », « fonction inverse »).
- 4. Exercices : exercice 2 : 1 ÷ 0,25 = 4 ; exercice 5 : x² < 9 ⇔ −3 < x < 3 ; défi recalculé : √64 = 8 m, √50 ≈ 7,07 m, 120/n décroissante.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 100. `inegalites` — relue OK
- 1. Exactitude : définitions vérifiées : inégalité sociale (différence d'accès traduite en avantage/désavantage), revenu = flux sur une période, patrimoine = stock net de dettes à une date, indicateurs (médiane, quantiles, rapports), cumul des inégalités sans causalité automatique.
- 2. Progression : niveaux dans l'ordre de la page : Comparer une dimension précise (pour démarrer) → Revenu et patrimoine (seconde) → Des inégalités qui interagissent (première).
- 3. Âge : niveaux annoncés [seconde] ; vocabulaire du niveau, mots clés en gras (« inégalité sociale », « revenu », « patrimoine »).
- 4. Exercices : exercice 2 : logement net du prêt restant = patrimoine ; défi Q1 : budget mensuel = ressource sur une période.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

#### Vérifications

- `npm run ci` sur la tête de `relecture/2026-11-30-lot5-4` (a440f3b0) : tests unitaires 0 échec ; e2e : 1 seul échec, préexistant (`roadmap : acquis sourcés, pendu intégré (#100)…`), déjà présent avant ce lot.
- Aucune donnée personnelle collectée, aucun secret dans le code
- Pages HTML : aucun script ni ressource externe (seul l'espace de noms SVG `http://www.w3.org` apparaît), CSP à jour (`npm run build`)
- Textes d'interface dans `web/i18n/*.json` : sans objet
- `docs/actions-manuelles.md` : aucune action humaine nouvelle

#### Contrôle humain

Validation du CODEOWNER requise avant fusion. La CI « Grille de relecture » reste rouge tant que la case 7 (et, le cas échéant, les cases des points à trancher) n'est pas cochée par un humain après vérification.

## Lot 6

### Lot 6, partie 1/3

#### Résumé / Summary

Lot 6 (dernier lot) de la relecture pédagogique (relecture IA, 2026-11-30), partie 1/3 : notions 1 à 22 des 66 dernières notions du suivi (lycée : seconde et première), de `marche-concurrentiel` à `probabilites-conditionnelles`, dans l'ordre du suivi. Grille v1 (`docs/chantiers/validation-maquettes.md`) ; référence : programmes officiels de l'Éducation nationale (Éduscol, BO). Chaque notion a été lue en entier (rendu texte de `contenu.json` : leçon, exemples, exercices, indices, corrigés et défi) et les calculs refaits ; `page.html` est régénéré par `npm run build`.

- **18 notion(s) relue(s) sans modification** : `marche-concurrentiel`, `metabolisme-et-enzymes`, `monnaie`, `quantite-de-matiere`, `refraction-et-lentilles`, `socialisation`, `tableau-periodique`, `vecteurs`, `derivation`, `energie-mecanique`, `litterature-didees`, `mobilite-sociale`, `mondialisation-commerce`, `mutations-et-variabilite`, `ondes`, `opinion-publique`, `oxydoreduction`, `probabilites-conditionnelles`
- **4 notion(s) corrigée(s)** (version de patch +1, `page.html` régénérés par `npm run build`) : `absorbance-et-dosages`, `adn-et-division-cellulaire`, `exponentielle`, `expression-genetique`
- **0 notion(s) à trancher par le mainteneur**
- Suivi UX régénéré (`node scripts/ux-suivi.mjs --version=1.116.19`) comme l'exige le test e2e, car des notions changent de version.

Aucun champ `relue` / `relue-version` / `relue-grille` n'est ajouté aux `fiche.md` : la grille v1 prévoit une relecture humaine, et le bouton de confirmation humaine est fait pour ça.

#### Type

- Maquette (catalogue) — correction de notions existantes (pas d'issue `maquette-manquante`)
- Moteur (Worker, chat, gabarit, CI)
- Documentation / chantier / décision

**Base** : la partie 1/3 part de la tête de `relecture/2026-11-30-lot5-4` (`a440f3b0`, fin du lot 5), pour que le suivi UX reste linéaire. À fusionner seulement après la pile du lot 5.

#### Corrections apportées

| Notion | Où | Correction | Pourquoi |
|---|---|---|---|
| `absorbance-et-dosages` | Situation « Le sirop de menthe » (énoncé et questions 1 à 3) | « 2 g/L » → « 2 mg/L », unités L/g → L/mg et g/L → mg/L dans les questions, unités et corrigés | un colorant alimentaire est dosé en mg/L (2 g/L de colorant serait absurde) ; l'exercice étalon de la notion utilise déjà mg/L |
| `adn-et-division-cellulaire` | Situation « La cicatrisation », question « Au bout de 3 jours » | « Combien de cellules provient » → « proviennent » | faute d'accord du verbe |
| `exponentielle` | Exercice 7 « Valeur remarquable » | « Combien vaut e⁰ ? » remplacé par « e⁷ / e² s'écrit eⁿ. Combien vaut n ? » (réponse 5, indice eᵃ / eᵇ = eᵃ⁻ᵇ) | doublon exact de l'exercice 1 « Valeur en 0 » ; la propriété du quotient de la leçon n'était pas exercée |
| `expression-genetique` | Histoire « L'insuline fabriquée par des bactéries » | « Les personnes diabétiques ont besoin d'insuline » → « De nombreuses personnes diabétiques… » | généralisation fausse : beaucoup de diabétiques de type 2 sont traités sans insuline |

#### Relecture pédagogique


- 1. Exactitude : définitions, formules, chiffres et corrigés justes
- 2. Progression : niveaux du plus intuitif au plus formel, cohérents avec la fiche
- 3. Adaptation à l'âge : vocabulaire expliqué, aucun contenu inadapté à un mineur
- 4. Exercices : une seule bonne réponse, indices utiles qui ne donnent pas la réponse
- 5. Neutralité et sources : faits distingués des opinions, sources citées quand c'est utile
- 6. Données personnelles : aucune question personnelle, aucun lien externe
- 7. Aperçu de la PR (Cloudflare Pages) ouvert sur téléphone et sur ordinateur

**Critère 7 non coché** : l'aperçu Cloudflare Pages charge les notions depuis l'API de prod (`web/config.json`, `apiUrl`) : il ne montre pas les changements de cette branche. Case laissée décochée.

#### Détail de la relecture par notion

Cases cochées seulement si le critère a été vérifié. Pour chaque notion, la case 1 cite au moins un élément réellement contrôlé (calcul refait, date ou chiffre vérifié) et la case 4 ce qui a été vérifié dans au moins un exercice. Le critère 7 n'est coché nulle part (voir plus haut).

##### 1. `marche-concurrentiel` — relue OK
- 1. Exactitude : effets du modèle vérifiés : hausse de la demande à offre inchangée → prix et quantité échangée en hausse ; hausse de l'offre → prix en baisse, quantité en hausse ; conditions de concurrence parfaite conformes.
- 2. Progression : niveaux dans l'ordre de la page : Un lieu d'échange (pour démarrer) → Le prix d'équilibre dans le modèle (seconde) → Concurrence et limites du modèle (première).
- 3. Âge : niveaux annoncés [seconde] ; vocabulaire du niveau, mots clés en gras (« offre », « demande », « prix d'équilibre »).
- 4. Exercices : situation Q2 : offre accrue, demande stable → le prix d'équilibre tend à baisser : une seule bonne réponse, cohérente avec la leçon.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 2. `metabolisme-et-enzymes` — relue OK
- 1. Exactitude : 37 °C et pH ≈ 2 de la pepsine, respiration ≈ 30 ATP contre 2 ATP pour la fermentation : valeurs vérifiées ; dénaturation au-delà de 50-60 °C.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une usine chimique (pour démarrer) → Autotrophes et hétérotrophes (seconde) → Les enzymes (seconde) → Respiration et fermentation (seconde).
- 3. Âge : niveaux annoncés [seconde] ; vocabulaire du niveau, mots clés en gras (« métabolisme », « enzymes », « autotrophes »).
- 4. Exercices : situation Q2 recalculée : 6,5 − 4,5 = 2 unités de pH ; exercice 2 (réponse 37 °C) conforme.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 3. `monnaie` — relue OK
- 1. Exactitude : trois fonctions (intermédiaire des échanges, unité de compte, réserve de valeur), fiduciaire / scripturale, carte = instrument de paiement, création par le crédit et destruction au remboursement : conformes au programme de SES.
- 2. Progression : niveaux dans l'ordre de la page : Pourquoi utiliser une monnaie ? (pour démarrer) → Des formes de monnaie (seconde) → Banques et création monétaire (première).
- 3. Âge : niveaux annoncés [seconde] ; vocabulaire du niveau, mots clés en gras (« intermédiaire des échanges », « unité de compte », « réserve de valeur »).
- 4. Exercices : exercice 2 : paiement par carte → monnaie scripturale (la carte n'est pas une monnaie) ; situation Q3 cohérente avec la leçon.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 4. `quantite-de-matiere` — relue OK
- 1. Exactitude : exemples de la leçon refaits : 3,01 × 10²³ / 6,02 × 10²³ = 0,5 mol ; M(H₂O) = 18 g/mol, 36 g → 2 mol ; 0,2 / 0,5 = 0,4 mol/L ; dilution 1 × 10 / 100 = 0,1 mol/L.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : compter par paquets (pour démarrer) → La mole (seconde) → La masse molaire (seconde) → La concentration (seconde) → La dilution (seconde).
- 3. Âge : niveaux annoncés [seconde] ; vocabulaire du niveau, mots clés en gras (« mole », « 6,02 × 10²³ », « constante d'Avogadro »).
- 4. Exercices : situation recalculée : M(C₁₂H₂₂O₁₁) = 144 + 22 + 176 = 342 g/mol ; 17,1 / 342 = 0,05 mol ; 0,05 / 0,25 = 0,2 mol/L.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 5. `refraction-et-lentilles` — relue OK
- 1. Exactitude : Snell-Descartes refait : sin i₂ = 0,5 / 1,33 ≈ 0,376 → i₂ ≈ 22,1° ; conjugaison 1/10 − 1/30 = 1/15 → OA' = 15 cm, γ = −0,5 ; indices air 1,00 / eau 1,33 / verre ≈ 1,5.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : la paille cassée (pour démarrer) → Réflexion et réfraction (seconde) → La dispersion (seconde) → Les lentilles convergentes (seconde / première) → Relation de conjugaison (première).
- 3. Âge : niveaux annoncés [seconde] ; vocabulaire du niveau, mots clés en gras (« cassée », « réfraction », « Réflexion »).
- 4. Exercices : situation recalculée : V = 1 / 0,05 = 20 δ ; OA' = 2 000 / 39 ≈ 51,3 mm (avance de 1,3 mm) ; exercice 5 : 1 / 5 = 0,2 m.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 6. `socialisation` — relue OK
- 1. Exactitude : définitions norme / valeur, socialisation primaire / secondaire et instances (famille, école, pairs, médias) conformes au programme de SES ; pas de déterminisme mécanique affirmé.
- 2. Progression : niveaux dans l'ordre de la page : Apprendre à vivre avec les autres (pour démarrer) → Des agents de socialisation (seconde) → Des socialisations plurielles (première).
- 3. Âge : niveaux annoncés [seconde] ; vocabulaire du niveau, mots clés en gras (« socialisation », « norme », « valeur »).
- 4. Exercices : exercice 1 : « parler doucement » à la bibliothèque = norme, et exercice 2 : solidarité = valeur : une seule bonne réponse chacun.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 7. `tableau-periodique` — relue OK
- 1. Exactitude : Mendeleïev 1869 et 118 éléments vérifiés ; O (Z = 8) 1s² 2s² 2p⁴ → 6 électrons de valence ; ions Na⁺, Cl⁻, Mg²⁺ ; C 12 / C 14 : 6 et 8 neutrons.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : ranger les éléments (pour démarrer) → Le noyau (seconde) → La configuration électronique (seconde) → Lire le tableau (seconde) → Ions et liaisons (seconde).
- 3. Âge : niveaux annoncés [seconde] ; vocabulaire du niveau, mots clés en gras (« périodiquement », « tableau périodique », « numéro atomique »).
- 4. Exercices : exercice 1 recalculé : 23 − 11 = 12 neutrons ; situation : Na 3s¹ → 1 électron de valence, Cl 3s² 3p⁵ → 7.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 8. `vecteurs` — relue OK
- 1. Exactitude : exemple refait : A(1 ; 2), B(4 ; 6) → →AB(3 ; 4), norme √25 = 5 ; →AB = →CD ⇔ ABDC parallélogramme (ordre des lettres correct) ; critère xy' − yx' = 0.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une flèche de déplacement (pour démarrer) → Égalité et relation de Chasles (seconde) → Coordonnées (seconde) → Colinéarité (seconde) → Plus loin : vers le produit scalaire (première).
- 3. Âge : niveaux annoncés [seconde] ; vocabulaire du niveau, mots clés en gras (« vecteur », « direction », « sens »).
- 4. Exercices : situation recalculée : →u + →v = (8 ; 2), retour √68 ≈ 8,25 → 8,2 km ; exercice 5 : 30 − 6k = 0 → k = 5.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 9. `absorbance-et-dosages` — corrigée
- 1. Exactitude : exemples refaits : k = 0,6 / 3 = 0,2 L/mmol → C = 0,4 / 0,2 = 2 mmol/L ; titrage 0,1 × 15 / 20 = 0,075 mol/L ; bleu absorbé → orangé (couleur complémentaire).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : plus c'est concentré, plus c'est foncé (pour démarrer) → Couleur et absorbance (première) → La loi de Beer-Lambert (première) → Le titrage (première / terminale).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« concentration », « dosage par spectrophotométrie », « absorbe »).
- 4. Exercices : situation recalculée : k = 0,30 / 2 = 0,15, C = 0,45 / 0,15 = 3, sirop pur 3 × 10 = 30 ; corrigé : en g/L le sirop contiendrait 3 % de colorant, valeurs passées en mg/L.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 10. `adn-et-division-cellulaire` — corrigée
- 1. Exactitude : exemple refait : 30 % de A → 30 % de T, 100 − 60 = 40 % → 20 % de C et 20 % de G ; réplication semi-conservative, mitose 46 → 46 chromosomes : conformes.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : copier avant de partager (pour démarrer) → La molécule d'ADN (première) → La réplication (première) → Le cycle cellulaire et la mitose (première).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« toute », « copier », « partager »).
- 4. Exercices : exercice 4 recalculé : 2⁵ = 32 cellules ; situation 2³ = 8 cellules ; corrigé : « Combien de cellules provient » → « proviennent » (accord du verbe).
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 11. `derivation` — relue OK
- 1. Exactitude : exemples refaits : taux de x² en 3 = 6 + h → f'(3) = 6, tangente y = 6x − 9 ; x³ − 3x : f'(x) = 3(x − 1)(x + 1), f(−1) = 2 et f(1) = −2.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : la vitesse à un instant (pour démarrer) → Le nombre dérivé (première) → Les formules (première) → Variations et extremums (première) → Plus loin : composées et convexité (terminale).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« à cet instant précis », « dérivée », « pente de la tangente »).
- 4. Exercices : situation recalculée : V' = (12 − 2x)(12 − 6x) vérifiée par dérivation du produit, annulation en x = 2, V(2) = 2 × 8² = 128 cm³ ; V(1) = 100 cm³.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 12. `energie-mecanique` — relue OK
- 1. Exactitude : formules Ec = ½ m v², Epp = m g z, W = F × AB × cos α, théorème de l'énergie cinétique et v = √(2 g h) vérifiés ; √98 ≈ 9,9 m/s.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : altitude contre vitesse (pour démarrer) → Les énergies (première) → Le travail d'une force (première) → Le théorème de l'énergie cinétique (première) → Conservation et frottements (première).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« hauteur », « vitesse », « potentielle »).
- 4. Exercices : situation recalculée : 500 × 9,8 × 30 = 147 000 J, v = √588 ≈ 24,2 m/s ≈ 87 km/h ; exercice 1 : 2 × 9,8 × 10 = 196 J.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 13. `exponentielle` — corrigée
- 1. Exactitude : e ≈ 2,718 et e⁻¹⁰ ≈ 0,000 045 vérifiés ; temps de doublement 2 ln 2 ≈ 1,386 h ≈ 1 h 23 min ; N(1,4) = 1 000 e^0,7 ≈ 2 014.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : grandir proportionnellement à sa taille (pour démarrer) → Définition (première) → Propriétés algébriques (première) → Étude de la fonction (première) → Plus loin : limites et logarithme (terminale).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« . C'est la  », « égale à sa propre dérivée », « f' = f »).
- 4. Exercices : situation recalculée : N(2) = 1 000 e ≈ 2 718, N'(t) = 500 e^(0,5t) > 0 ; corrigé : l'exercice 7 répétait mot pour mot l'exercice 1 (« Combien vaut e⁰ ? ») : remplacé par (e²)³ = eⁿ, n = 6.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 14. `expression-genetique` — corrigée
- 1. Exactitude : 4³ = 64 codons pour 20 acides aminés, U à la place de T, insuline recombinante depuis 1982 et chaîne B de 30 acides aminés : vérifiés ; corrigé « Les personnes diabétiques ont besoin d'insuline » → « De nombreuses personnes diabétiques » (le diabète de type 2 ne se traite pas toujours par insuline).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une recette à recopier (pour démarrer) → La transcription (première) → Le code génétique (première) → La traduction (première).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« photocopie », « ARN messager », « noyau »).
- 4. Exercices : exercice 2 recalculé : 300 ÷ 3 = 100 codons − 1 stop = 99 acides aminés ; situation Q2 : 30 × 3 = 90 nucléotides.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 15. `litterature-didees` — relue OK
- 1. Exactitude : thèse / arguments / exemples et argumentation directe (essai, discours, lettre) ou indirecte (fable) : conformes au programme de français de première (objet « la littérature d'idées »).
- 2. Progression : niveaux dans l'ordre de la page : Des textes qui font réfléchir (pour démarrer) → Lire une idée dans sa forme (lycée).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« littérature d'idées », « thèse »).
- 4. Exercices : exercice 1 : dans « Il faut aménager des pistes cyclables, car… », la thèse est bien la principale, « car » introduisant l'argument ; situation Q2 : seule la réponse sans attaque personnelle est retenue.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 16. `mobilite-sociale` — relue OK
- 1. Exactitude : distinctions inter / intragénérationnelle, mobilité géographique, structurelle, fluidité et reproduction sociale conformes au programme de SES ; lecture des tables en destinées / origines exacte.
- 2. Progression : niveaux dans l'ordre de la page : Une position qui peut changer (pour démarrer) → Intergénérationnelle et intragénérationnelle (première) → Structure sociale et trajectoires (terminale).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« mobilité sociale », « intergénérationnelle », « intragénérationnelle »).
- 4. Exercices : situation Q3 : Jo déménage sans changer de profession → seule la mobilité géographique est certaine ; exercice 3 cohérent avec la leçon.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 17. `mondialisation-commerce` — relue OK
- 1. Exactitude : avantage comparatif défini par le coût d'opportunité relatif (avantage possible même sans productivité supérieure), chaîne de valeur mondiale, gains inégalement répartis : conformes au programme de SES.
- 2. Progression : niveaux dans l'ordre de la page : Des échanges au quotidien (pour démarrer) → Spécialisation et avantages comparatifs (première) → Chaînes de valeur et débats (terminale).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« mondialisation », « avantages comparatifs », « chaîne de valeur mondiale »).
- 4. Exercices : exercice 2 : « coût d'opportunité relativement plus faible » est la seule bonne réponse ; situation Q1 cohérente avec la définition de la chaîne de valeur.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 18. `mutations-et-variabilite` — relue OK
- 1. Exactitude : drépanocytose vérifiée : codon GAG → GTG, acide glutamique → valine ; mutations somatiques non transmises, germinales transmissibles ; mutagènes UV, rayons X, tabac.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une faute de frappe (pour démarrer) → Origine des mutations (première) → Les conséquences (première) → Mutations et diversité (première).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« mutation », « spontanées », « agents mutagènes »).
- 4. Exercices : situation recalculée : deux parents porteurs sains → enfant atteint 1/2 × 1/2 = 1/4, porteur sain 1/4 + 1/4 = 1/2 ; exercice 4 : un seul acide aminé modifié.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 19. `ondes` — relue OK
- 1. Exactitude : célérités du son (≈ 340 m/s dans l'air, ≈ 1 500 m/s dans l'eau) vérifiées ; exemple du diapason refait : 340 / 440 ≈ 0,773 m ; f = 1 / T et λ = v × T.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : la ola du stade (pour démarrer) → La célérité (seconde / première) → Les ondes périodiques (première) → Plus loin : effets ondulatoires (terminale).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« onde », « énergie », « sans transporter de matière »).
- 4. Exercices : situation recalculée : T = 8 s, f = 0,125 Hz, v = 100 / 8 = 12,5 m/s = 45 km/h ; exercices 2 et 6 : 1 / 0,01 = 100 Hz et 1 / 0,02 = 50 Hz.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 20. `opinion-publique` — relue OK
- 1. Exactitude : notions d'échantillon, redressement, marge d'incertitude et effet de la formulation conformes au programme de SES ; l'exemple de question orientée est bien orienté et sa version neutre est correcte.
- 2. Progression : niveaux dans l'ordre de la page : Des opinions diverses (pour démarrer) → Comment un sondage mesure des réponses (première) → Médias, débat et effets de mesure (terminale).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« opinion publique », « échantillon »).
- 4. Exercices : situation Q3 : la conclusion prudente (mesure à une méthode et une date données) est la seule bonne réponse ; exercice 3 sur la marge d'incertitude cohérent.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 21. `oxydoreduction` — relue OK
- 1. Exactitude : pile Daniell 1836 vérifiée ; équilibrage refait : 2 Al → 6 e⁻ cédés, 3 Cu²⁺ → 6 e⁻ captés ; oxydation à la borne négative (anode), anode sacrificielle en zinc : conformes.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : des électrons qui changent de main (pour démarrer) → Oxydant, réducteur et couples (première) → La réaction d'oxydoréduction (première) → Équilibrer avec les électrons (première) → Plus loin : piles et corrosion (première / terminale).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« . Ce sont des réactions d' », « oxydant », « capter »).
- 4. Exercices : exercice 4 recalculé : 2 × 3 = 6 électrons ÷ 2 = 3 Cu²⁺ ; situation : Zn oxydé, lame de cuivre borne positive, 2 électrons par atome de zinc.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 22. `probabilites-conditionnelles` — relue OK
- 1. Exactitude : paradoxe des tests refait : 0,01 × 0,99 + 0,99 × 0,05 = 0,0594, puis 0,0099 / 0,0594 ≈ 0,167 → 17 % ; roi sachant figure 4/12 = 1/3 ; exemple 0,2 + 0,15 = 0,35.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une information change les chances (pour démarrer) → Définition (première) → Arbres pondérés et probabilités totales (première) → L'indépendance (première) → Plus loin : le paradoxe des tests médicaux (première / terminale).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« sait que », « probabilité conditionnelle », « sachant »).
- 4. Exercices : situation recalculée : 0,6 × 0,7 = 0,42 ; P(F) = 0,42 + 0,4 × 0,5 = 0,62 ; P_F(D) = 0,42 / 0,62 ≈ 0,677 → 0,68.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

#### Vérifications

- `npm run ci` sur la tête de `relecture/2026-11-30-lot6-3` (034a1290) : tests unitaires 1115/1115 ; e2e 1216/1218 réussis, 1 seul échec, préexistant (`roadmap : acquis sourcés, pendu intégré (#100)…`), déjà présent avant ce lot.
- Aucune donnée personnelle collectée, aucun secret dans le code
- Pages HTML : aucun script ni ressource externe (seul l'espace de noms SVG `http://www.w3.org` apparaît), CSP à jour (`npm run build`)
- Textes d'interface dans `web/i18n/*.json` : sans objet
- `docs/actions-manuelles.md` : aucune action humaine nouvelle

#### Contrôle humain

Validation du CODEOWNER requise avant fusion. La CI « Grille de relecture » reste rouge tant que la case 7 (et, le cas échéant, les cases des points à trancher) n'est pas cochée par un humain après vérification.

### Lot 6, partie 2/3

#### Résumé / Summary

Lot 6 (dernier lot) de la relecture pédagogique (relecture IA, 2026-11-30), partie 2/3 : notions 23 à 44 des 66 dernières notions du suivi (lycée : première et terminale), de `produit-scalaire` à `immunite-adaptative`, dans l'ordre du suivi. Grille v1 (`docs/chantiers/validation-maquettes.md`) ; référence : programmes officiels de l'Éducation nationale (Éduscol, BO). Chaque notion a été lue en entier (rendu texte de `contenu.json` : leçon, exemples, exercices, indices, corrigés et défi) et les calculs refaits ; `page.html` est régénéré par `npm run build`.

**PR empilée** : sa base est la branche de la partie 1/3, pour que le suivi UX (`docs/ux/suivi.json`) reste linéaire. À fusionner seulement après la partie 1/3 ; après cette fusion, changer la base de cette PR pour `main` (GitHub le fait automatiquement si la branche de la partie 1/3 est supprimée).

- **19 notion(s) relue(s) sans modification** : `produit-scalaire`, `second-degre`, `structure-de-la-terre`, `suites`, `systeme-nerveux`, `art`, `bonheur`, `climat-et-effet-de-serre`, `conscience`, `contraction-musculaire`, `denombrement`, `devoir`, `diffraction-et-interferences`, `etat`, `evolution-et-selection-naturelle`, `geometrie-dans-l-espace`, `gravitation-et-satellites`, `histoire-de-la-terre-et-datation`, `immunite-adaptative`
- **3 notion(s) corrigée(s)** (version de patch +1, `page.html` régénérés par `npm run build`) : `cinetique-chimique`, `condensateur-et-circuit-rc`, `glycemie-et-diabete`
- **0 notion(s) à trancher par le mainteneur**
- Suivi UX régénéré (`node scripts/ux-suivi.mjs --version=1.116.20`) comme l'exige le test e2e, car des notions changent de version.

Aucun champ `relue` / `relue-version` / `relue-grille` n'est ajouté aux `fiche.md` : la grille v1 prévoit une relecture humaine, et le bouton de confirmation humaine est fait pour ça.

#### Type

- Maquette (catalogue) — correction de notions existantes (pas d'issue `maquette-manquante`)
- Moteur (Worker, chat, gabarit, CI)
- Documentation / chantier / décision

#### Corrections apportées

| Notion | Où | Correction | Pourquoi |
|---|---|---|---|
| `cinetique-chimique` | Les facteurs cinétiques, § 1 | exemple de la dissolution du sucre → comprimé effervescent écrasé / entier | une dissolution n'est pas une réaction chimique ; l'exemple illustrait mal la surface de contact entre réactifs |
| `condensateur-et-circuit-rc` | Situation « Le flash de l'appareil photo », corrigé « La puissance de l'éclair » | « 9 000 W : l'énergie d'une pile, libérée en un éclair » → « une puissance énorme, libérée en un éclair » | 9 J ne sont pas « l'énergie d'une pile » (une pile AA stocke environ 10 kJ) : confusion énergie / puissance |
| `glycemie-et-diabete` | Les diabètes, § 2 (type 2) | « le préviennent » → « réduisent nettement le risque de le développer » | l'hygiène de vie réduit le risque sans garantir d'éviter un diabète de type 2 (terrain génétique cité juste avant) |

#### Relecture pédagogique


- 1. Exactitude : définitions, formules, chiffres et corrigés justes
- 2. Progression : niveaux du plus intuitif au plus formel, cohérents avec la fiche
- 3. Adaptation à l'âge : vocabulaire expliqué, aucun contenu inadapté à un mineur
- 4. Exercices : une seule bonne réponse, indices utiles qui ne donnent pas la réponse
- 5. Neutralité et sources : faits distingués des opinions, sources citées quand c'est utile
- 6. Données personnelles : aucune question personnelle, aucun lien externe
- 7. Aperçu de la PR (Cloudflare Pages) ouvert sur téléphone et sur ordinateur

**Critère 7 non coché** : l'aperçu Cloudflare Pages charge les notions depuis l'API de prod (`web/config.json`, `apiUrl`) : il ne montre pas les changements de cette branche. Case laissée décochée.

#### Détail de la relecture par notion

Cases cochées seulement si le critère a été vérifié. Pour chaque notion, la case 1 cite au moins un élément réellement contrôlé (calcul refait, date ou chiffre vérifié) et la case 4 ce qui a été vérifié dans au moins un exercice. Le critère 7 n'est coché nulle part (voir plus haut).

##### 23. `produit-scalaire` — relue OK
- 1. Exactitude : exemple refait : 2 × 4 + 3 × (−1) = 5 ; Al-Kashi recalculé : 25 + 64 − 2 × 5 × 8 × 0,5 = 49 → BC = 7 ; cercle de diamètre [AB] ⇔ →MA · →MB = 0.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : la part utile d'une force (pour démarrer) → Définitions (première) → Avec les coordonnées (première) → Propriétés et formule d'Al-Kashi (première) → Plus loin : vecteur normal et cercles (première).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« dans la direction du déplacement », « produit scalaire », « nombre »).
- 4. Exercices : situation recalculée : W = 500 × 100 × cos 30° ≈ 43 301 J → 43 300 J, 0 J à 90°, 50 000 J à 0° ; exercice 4 : 6 − 2k = 0 → k = 3.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 24. `second-degre` — relue OK
- 1. Exactitude : exemple refait : x² − 5x + 6, Δ = 1, racines 2 et 3, signe négatif entre les racines (f(2,5) = −0,25) ; forme canonique x² − 4x + 1 = (x − 2)² − 3.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : la trajectoire d'un ballon (pour démarrer) → Forme canonique et sommet (première) → Le discriminant (première) → Factorisation et signe (première) → Plus loin : somme et produit des racines (première).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« parabole », « f(x) = ax² + bx + c », « polynôme du second degré »).
- 4. Exercices : situation recalculée : h(1) = 5 m, retour au sol en t = 2 s, h = 3,75 ⇔ t² − 2t + 0,75 = 0, Δ = 1 → t = 0,5 s ; exercice 1 : Δ = 9 + 16 = 25.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 25. `structure-de-la-terre` — relue OK
- 1. Exactitude : Moho découvert en 1909, forage le plus profond ≈ 12 km (Kola), rayon ≈ 6 370 km, limite manteau-noyau ≈ 2 900 km, croûtes ≈ 30 km et ≈ 7 km : vérifiés ; ondes S arrêtées par le noyau externe liquide.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une échographie de la Terre (pour démarrer) → Les ondes sismiques (première) → Les enveloppes de la Terre (première) → Lithosphère et asthénosphère (première).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« 6 370 km », « ondes sismiques », «  ne traversent  »).
- 4. Exercices : situation recalculée : 6 × 3,5 / (6 − 3,5) = 21 / 2,5 = 8,4 km/s, d = 10 × 8,4 = 84 km ; exercice 5 : 30 ÷ 6 = 5 s.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 26. `suites` — relue OK
- 1. Exactitude : formules uₙ = u₀ + nr, uₙ = u₀qⁿ et somme géométrique vérifiées ; 1 + … + 100 = 100 × 101 / 2 = 5 050 ; hausse de 10 % ↔ q = 1,1.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : des nombres numérotés (pour démarrer) → Deux façons de définir une suite (première) → Les suites arithmétiques (première) → Les suites géométriques (première) → Plus loin : sens de variation et limite (première / terminale).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« suite », « terme de rang n », « Formule explicite »).
- 4. Exercices : situation recalculée : A = 100 + 12 × 20 = 340 €, B = 100 × 1,1¹² ≈ 313,84 € ; à 24 mois 580 € contre 100 × 1,1²⁴ ≈ 985 € ; exercice 2 : 2 × 3⁴ = 162.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 27. `systeme-nerveux` — relue OK
- 1. Exactitude : ≈ 86 milliards de neurones (estimation de 2009), codage en fréquence des potentiels d'action, vitesse de 1 à plus de 100 m/s, arc réflexe médullaire (récepteur → neurone sensitif → moelle → neurone moteur → muscle) : vérifiés.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : un réseau de communication (pour démarrer) → Neurones et message nerveux (première) → La synapse (première) → Le réflexe myotatique (première / terminale).
- 3. Âge : niveaux annoncés [premiere] ; vocabulaire du niveau, mots clés en gras (« système nerveux », « neurones », « électrique »).
- 4. Exercices : situation recalculée : 1,5 ÷ 60 = 0,025 s = 25 ms ; exercice 2 : 1 ÷ 50 = 0,02 s = 20 ms.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 28. `art` — relue OK
- 1. Exactitude : références vérifiées : Platon (République, méfiance envers l'imitation), Aristote (Poétique, plaisir d'apprendre par l'imitation), Kant (plaisir désintéressé, prétention à l'accord), Hegel (forme sensible de l'esprit) ; « l'art » est bien une notion du programme de philosophie de terminale.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : voir autrement (pour démarrer) → Collège : imiter ou inventer ? (college) → Lycée : peut-on discuter des goûts ? (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« œuvre d'art », « imitation », « Platon »).
- 4. Exercices : exercice 5 : « plaisir désintéressé » = apprécier sans chercher à posséder ou utiliser, seule bonne réponse ; aucune question ne juge les goûts de l'élève (situation Q2 et Q3).
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 29. `bonheur` — relue OK
- 1. Exactitude : références vérifiées : Épicure (désirs naturels et nécessaires / non nécessaires / vains, ataraxie et aponie), Aristote (eudaimonia, activité conforme à la vertu sur une vie accomplie), Épictète (ce qui dépend de nous), Kant (bonheur ≠ devoir moral).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : un plaisir ne fait pas toute une vie (pour démarrer) → Collège : faut-il satisfaire tous les désirs ? (college) → Lycée : plaisir, vertu et liberté (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« plaisir », « bonheur », « désir »).
- 4. Exercices : exercice 3 : « boire quand on a soif » est bien le seul désir naturel et nécessaire de l'exemple ; situation Q2 : adapter le programme = distinction d'Épictète, une seule bonne réponse.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 30. `cinetique-chimique` — corrigée
- 1. Exactitude : t½ = ln 2 / k refait : 0,693 / 0,0693 = 10 min ; (1/2)³ = 12,5 % ; catalyseur non consommé, absent de l'équation ; corrigé : l'exemple de surface de contact (sucre qui se dissout) décrivait une dissolution, transformation physique : remplacé par un comprimé effervescent écrasé, qui réagit plus vite qu'entier.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : lentes ou rapides (pour démarrer) → Les facteurs cinétiques (terminale) → Vitesse et temps de demi-réaction (terminale) → La loi de vitesse d'ordre 1 (terminale) → La catalyse (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« cinétique chimique », « vitesse », « ralentir »).
- 4. Exercices : situation recalculée : 1,0 / 2 = 0,5 mol/L à 20 min, 1,0 / 2³ = 0,125 mol/L à 60 min ; exercice 5 : 0,8 / 4 = 0,2 mol/L.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 31. `climat-et-effet-de-serre` — relue OK
- 1. Exactitude : valeurs vérifiées : −18 °C sans effet de serre contre +15 °C, CO₂ 280 → plus de 420 ppm, réchauffement ≈ 1,2 °C depuis la fin du XIXe siècle (ordre de grandeur du GIEC), ≈ 2,3 kg de CO₂ par litre d'essence.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une couverture autour de la Terre (pour démarrer) → Les gaz à effet de serre (terminale) → Les climats du passé (terminale) → Le réchauffement actuel (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« effet de serre », « −18 °C », « +15 °C »).
- 4. Exercices : exercice 2 recalculé : (420 − 280) / 280 = 50 % ; situation : 6 × 2 = 12 L, 12 × 2,3 = 27,6 kg de CO₂.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 32. `condensateur-et-circuit-rc` — corrigée
- 1. Exactitude : exemple refait : τ = 10 000 × 10⁻⁴ = 1 s ; 1 − e⁻¹ ≈ 0,632 et 1 − e⁻⁵ ≈ 0,993 ; corrigé : « 9 000 W : l'énergie d'une pile » était faux (une pile AA stocke de l'ordre de 10 000 J, pas 9 J) → « une puissance énorme, libérée en un éclair ».
- 2. Progression : niveaux dans l'ordre de la page : Intuition : un réservoir de charges (pour démarrer) → Charge et capacité (terminale) → La charge du circuit RC (terminale) → Décharge et énergie (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« condensateur », « charge », « q = C × u »).
- 4. Exercices : situation recalculée : q = 2 × 10⁻⁴ × 300 = 0,06 C, E = 0,5 × 2 × 10⁻⁴ × 90 000 = 9 J, P = 9 / 0,001 = 9 000 W ; exercice 4 : 0,5 × 10⁻⁴ × 100 = 0,005 J.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 33. `conscience` — relue OK
- 1. Exactitude : références vérifiées : cogito de Descartes (certitude d'exister comme sujet pensant, pas de la vérité de toutes les pensées), Locke (identité personnelle par la continuité de la conscience), Sartre (conscience intentionnelle) ; « la conscience » est une notion du programme de terminale.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : être présent à ce qui arrive (pour démarrer) → Collège : se connaître et juger ses actes (college) → Lycée : le moi est-il transparent à lui-même ? (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« conscience », « conscience réfléchie », « conscience morale »).
- 4. Exercices : exercice 4 : « J'existe comme sujet qui pense » seule bonne réponse ; situation Q3 : « Est-il juste de la garder ? » relève bien de la conscience morale.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 34. `contraction-musculaire` — relue OK
- 1. Exactitude : glissement actine-myosine consommant de l'ATP, commande par l'acétylcholine puis libération de calcium, couple biceps (flexion) / triceps (extension) : conformes au programme de SVT de terminale.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : des milliers de petits ressorts (pour démarrer) → L'organisation du muscle (terminale) → Le glissement des filaments (terminale) → Commande nerveuse et antagonistes (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« tirer », « fibres musculaires », « myofibrilles »).
- 4. Exercices : exercice 5 recalculé : 10 000 × 0,5 µm = 5 000 µm = 5 mm ; situation Q3 : 20 000 × 0,4 µm = 8 000 µm = 8 mm.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 35. `denombrement` — relue OK
- 1. Exactitude : exemples refaits : 10⁴ = 10 000 codes, 26³ = 17 576 mots, podium 10 × 9 × 8 = 720, C(10, 3) = 720 / 6 = 120 ; relation de Pascal et somme des C(n, k) = 2ⁿ exactes.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : multiplier les choix (pour démarrer) → Listes avec répétition (terminale) → Permutations et arrangements (terminale) → Les combinaisons (terminale) → Plus loin : les parties d'un ensemble (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« 6 tenues », « principe multiplicatif », « compter sans tout écrire »).
- 4. Exercices : situation recalculée : C(6, 2) = 15 matchs, 6! = 720 classements, 6 × 5 × 4 = 120 podiums ; exercice 5 : 8 × 7 × 6 = 336.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 36. `devoir` — relue OK
- 1. Exactitude : références vérifiées : Kant, Fondements de la métaphysique des mœurs (conforme au devoir / par devoir, exemple du commerçant, impératif catégorique, fausse promesse, humanité comme fin) ; Mill, L'Utilitarisme (bonheur général) ; distinction contrainte / obligation exacte.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : ce que je dois faire (collège — pour démarrer) → Distinguer : agir conformément au devoir ou par devoir (lycée — construire une distinction) → Formaliser : quelle règle peut valoir pour tous ? (terminale — confronter des critères).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« devoir moral », « contrainte », « obligation »).
- 4. Exercices : exercice 2 : rendre un objet pour une récompense = conforme au devoir mais pas par devoir, seule bonne réponse ; situation Q2 : la maxime universalisée est bien la question kantienne.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 37. `diffraction-et-interferences` — relue OK
- 1. Exactitude : exemple refait : L = 2 × 600 × 10⁻⁹ × 2 / 10⁻⁴ = 0,024 m = 2,4 cm ; θ = 6 × 10⁻⁷ / 10⁻⁴ = 0,006 rad ; interfrange 5 × 10⁻⁷ × 1,5 / 5 × 10⁻⁴ = 1,5 mm.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : les vagues contournent les obstacles (pour démarrer) → La diffraction (terminale) → La tache centrale (terminale) → Les interférences (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« étalent », « diffraction », « petite »).
- 4. Exercices : situation recalculée : λ = 0,039 × 5 × 10⁻⁵ / 3 = 6,5 × 10⁻⁷ m = 650 nm (rouge) ; fente deux fois plus fine → 2 × 3,9 = 7,8 cm.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 38. `etat` — relue OK
- 1. Exactitude : références vérifiées : Weber, Le Savant et le Politique (monopole de la violence physique légitime), Hobbes, Léviathan (guerre de chacun contre chacun), Rousseau, Du contrat social (volonté générale) ; distinctions État / gouvernement / nation et légal / légitime exactes.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : organiser une vie commune (collège — pour démarrer) → Distinguer : pouvoir, droit et légitimité (lycée — construire des repères) → Formaliser : pourquoi instituer un pouvoir commun ? (terminale — confronter Hobbes et Rousseau).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« État », « gouvernement », « société »).
- 4. Exercices : exercice 2 : une décision légale n'est pas nécessairement légitime, seule bonne réponse ; situation Q1 : la légalité se vérifie par l'autorité compétente et la procédure.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 39. `evolution-et-selection-naturelle` — relue OK
- 1. Exactitude : Darwin 1859, ancêtre commun humain-chimpanzé ≈ 7 millions d'années, phalène du bouleau (≈ 98 % de formes sombres près de Manchester vers 1895, retour de la forme claire après la baisse de la pollution) : vérifiés ; dérive plus forte dans les petites populations.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : des populations qui changent (pour démarrer) → La sélection naturelle (terminale) → La dérive génétique (terminale) → Parentés et ancêtres communs (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« évolution », « survivent et se reproduisent davantage », « sélection naturelle »).
- 4. Exercices : situation recalculée : 490 ÷ 500 = 0,98 = 98 % ; exercice 4 : 1 000 × 0,9 = 900 papillons.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 40. `geometrie-dans-l-espace` — relue OK
- 1. Exactitude : exemples refaits : →AB(3 ; 4 ; 0), AB = √25 = 5 ; (1 ; 0 ; 1) vérifie 2 − 0 + 3 − 5 = 0 ; distance de O au plan x + 2y + 2z − 9 = 0 : 9 / √9 = 3.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : une troisième coordonnée (pour démarrer) → Vecteurs et distances (terminale) → Droites : représentation paramétrique (terminale) → Plans : vecteur normal et équation cartésienne (terminale) → Plus loin : projeté orthogonal et distances (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« hauteur », « (x ; y ; z) », « √(x² + y² + z²) »).
- 4. Exercices : situation recalculée : AB = √(16 + 16 + 4) = 6 m, milieu à z = 1 m, plafond z = 3 → t = 1,5, x = 6 ; exercice 1 : √49 = 7.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 41. `glycemie-et-diabete` — corrigée
- 1. Exactitude : valeurs vérifiées : glycémie ≈ 1 g/L (0,7 à 1,1), seuil de diabète 1,26 g/L à jeun à deux reprises, insuline hypoglycémiante / glucagon hyperglycémiant ; corrigé : « Activité physique et alimentation équilibrée le préviennent » → « réduisent nettement le risque de le développer » (le terrain génétique compte aussi).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : un thermostat pour le sucre (pour démarrer) → Deux hormones du pancréas (terminale) → Les diabètes (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« 1 g par litre », « glycémie », « pancréas »).
- 4. Exercices : situation recalculée : 1,4 − 1,0 = 0,4 g/L ; Q3 : 1,35 g/L à jeun deux fois > 1,26 → diabète ; exercice 5 : 1 × 5 = 5 g.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 42. `gravitation-et-satellites` — relue OK
- 1. Exactitude : exemple refait : √(4,0 × 10¹⁴ / 7,0 × 10⁶) ≈ 7 560 m/s ≈ 27 000 km/h ; 4^(3/2) = 8 (3e loi de Kepler) ; géostationnaire : 23 h 56 min et ≈ 36 000 km d'altitude, vérifiés.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : tomber sans jamais toucher le sol (pour démarrer) → La force de gravitation (terminale) → Orbites circulaires (terminale) → Les lois de Kepler (terminale) → Le satellite géostationnaire (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« autour », « orbite », « F = G m M / r² »).
- 4. Exercices : situation recalculée : v = √(5,88 × 10⁷) ≈ 7 670 m/s, T = 2π × 6,8 × 10⁶ / 7 670 ≈ 5 570 s ≈ 93 min, 1 440 / 93 ≈ 15,5 levers de soleil par jour.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 43. `histoire-de-la-terre-et-datation` — relue OK
- 1. Exactitude : âge de la Terre 4,56 milliards d'années (météorites), crise d'il y a 66 millions d'années (dinosaures non aviens), carbone 14 limité à ≈ 50 000 ans : vérifiés ; principes de superposition, recoupement et inclusion exacts.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : remonter le temps (pour démarrer) → La datation relative (terminale) → Les fossiles stratigraphiques (terminale) → La datation absolue (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« 4,56 milliards d'années », « Superposition », « Recoupement »).
- 4. Exercices : exercice 4 recalculé : 300 000 / 4,56 × 10⁹ × 86 400 ≈ 5,7 s → 6 s ; situation : 30 m = 3 000 cm = 3 000 siècles = 300 000 ans, faille entre B et C.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 44. `immunite-adaptative` — relue OK
- 1. Exactitude : sélection clonale, plasmocytes sécréteurs d'anticorps, T CD8 cytotoxiques, T CD4 cibles du VIH, réponse secondaire plus rapide et plus intense, éradication de la variole (1980) : conformes et vérifiés.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : des défenses sur mesure (pour démarrer) → La sélection clonale (terminale) → Lymphocytes B et T (terminale) → La mémoire immunitaire (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« immunité innée », « immunité adaptative », « spécifique »).
- 4. Exercices : exercice 3 recalculé : 2¹⁰ = 1 024 cellules ; situation Q2 : 10 × 100 = 1 000 unités après le rappel.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

#### Vérifications

- `npm run ci` sur la tête de `relecture/2026-11-30-lot6-3` (034a1290) : tests unitaires 1115/1115 ; e2e 1216/1218 réussis, 1 seul échec, préexistant (`roadmap : acquis sourcés, pendu intégré (#100)…`), déjà présent avant ce lot.
- Aucune donnée personnelle collectée, aucun secret dans le code
- Pages HTML : aucun script ni ressource externe (seul l'espace de noms SVG `http://www.w3.org` apparaît), CSP à jour (`npm run build`)
- Textes d'interface dans `web/i18n/*.json` : sans objet
- `docs/actions-manuelles.md` : aucune action humaine nouvelle

#### Contrôle humain

Validation du CODEOWNER requise avant fusion. La CI « Grille de relecture » reste rouge tant que la case 7 (et, le cas échéant, les cases des points à trancher) n'est pas cochée par un humain après vérification.

### Lot 6, partie 3/3

#### Résumé / Summary

Lot 6 (dernier lot) de la relecture pédagogique (relecture IA, 2026-11-30), partie 3/3 : notions 45 à 66 des 66 dernières notions du suivi (lycée : terminale), de `inconscient` à `verite`, dans l'ordre du suivi. Grille v1 (`docs/chantiers/validation-maquettes.md`) ; référence : programmes officiels de l'Éducation nationale (Éduscol, BO). Chaque notion a été lue en entier (rendu texte de `contenu.json` : leçon, exemples, exercices, indices, corrigés et défi) et les calculs refaits ; `page.html` est régénéré par `npm run build`.

**PR empilée** : sa base est la branche de la partie 2/3, pour que le suivi UX (`docs/ux/suivi.json`) reste linéaire. À fusionner seulement après la partie 2/3 ; après cette fusion, changer la base de cette PR pour `main` (GitHub le fait automatiquement si la branche de la partie 2/3 est supprimée).

- **20 notion(s) relue(s) sans modification** : `inconscient`, `justice-philosophie`, `justice-sociale`, `langage`, `liberte-philosophie`, `limites-et-continuite`, `loi-binomiale`, `lois-de-newton`, `meiose-et-brassage-genetique`, `nature`, `radioactivite`, `raison`, `recurrence`, `religion`, `science`, `technique`, `temps`, `thermodynamique`, `travail`, `verite`
- **2 notion(s) corrigée(s)** (version de patch +1, `page.html` régénérés par `npm run build`) : `integrales`, `logarithme`
- **0 notion(s) à trancher par le mainteneur**
- Suivi UX régénéré (`node scripts/ux-suivi.mjs --version=1.116.21`) comme l'exige le test e2e, car des notions changent de version.

Aucun champ `relue` / `relue-version` / `relue-grille` n'est ajouté aux `fiche.md` : la grille v1 prévoit une relecture humaine, et le bouton de confirmation humaine est fait pour ça.

#### Type

- Maquette (catalogue) — correction de notions existantes (pas d'issue `maquette-manquante`)
- Moteur (Worker, chat, gabarit, CI)
- Documentation / chantier / décision

#### Corrections apportées

| Notion | Où | Correction | Pourquoi |
|---|---|---|---|
| `integrales` | Situation (titre et énoncé) | « Le TGV qui accélère » / « Au départ de la gare, un TGV » → une voiture de course | v(t) = 2t donne 2 m/s² : bien au-delà de l'accélération d'un TGV (environ 0,5 m/s²) |
| `logarithme` | Plus loin : le logarithme décimal, § 1 | « Il donne à peu près le nombre de chiffres d'un nombre » → « Sa partie entière plus 1 donne le nombre de chiffres d'un entier » | imprécis : log 1 000 = 3 alors que 1 000 a 4 chiffres ; la règle exacte est E(log n) + 1 |

#### Relecture pédagogique


- 1. Exactitude : définitions, formules, chiffres et corrigés justes
- 2. Progression : niveaux du plus intuitif au plus formel, cohérents avec la fiche
- 3. Adaptation à l'âge : vocabulaire expliqué, aucun contenu inadapté à un mineur
- 4. Exercices : une seule bonne réponse, indices utiles qui ne donnent pas la réponse
- 5. Neutralité et sources : faits distingués des opinions, sources citées quand c'est utile
- 6. Données personnelles : aucune question personnelle, aucun lien externe
- 7. Aperçu de la PR (Cloudflare Pages) ouvert sur téléphone et sur ordinateur

**Critère 7 non coché** : l'aperçu Cloudflare Pages charge les notions depuis l'API de prod (`web/config.json`, `apiUrl`) : il ne montre pas les changements de cette branche. Case laissée décochée.

#### Détail de la relecture par notion

Cases cochées seulement si le critère a été vérifié. Pour chaque notion, la case 1 cite au moins un élément réellement contrôlé (calcul refait, date ou chiffre vérifié) et la case 4 ce qui a été vérifié dans au moins un exercice. Le critère 7 n'est coché nulle part (voir plus haut).

##### 45. `inconscient` — relue OK
- 1. Exactitude : références vérifiées : Leibniz (petites perceptions, bruit de la mer, Nouveaux essais), Freud (refoulement, seconde topique ça / moi / surmoi, lapsus), Sartre (mauvaise foi) ; la page distingue non-conscient et inconscient freudien et n'interprète aucune personne réelle.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : ce que l'on ne remarque pas (pour démarrer) → Collège : une hypothèse sur la vie psychique (college) → Lycée : expliquer sans tout attribuer au caché (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« Non-conscient », « Leibniz », « Freud »).
- 4. Exercices : exercice 3 : le refoulement défini comme maintien hors de la conscience de représentations liées à un conflit, seule bonne réponse ; situation Q1 : seul le fait observable (prénom incorrect) est certain.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 46. `integrales` — corrigée
- 1. Exactitude : exemple refait : [x³/3]₀² = 8/3 ≈ 2,67 ; ∫₁ᵉ 1/x dx = 1 ; valeur moyenne de x sur [0 ; 4] = 8 / 4 = 2 ; corrigé : un TGV n'accélère pas à 2 m/s² jusqu'à 216 km/h en 30 s (de l'ordre de 0,5 m/s² en réalité) : la situation porte désormais sur une voiture de course, mêmes calculs.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : l'aire sous la courbe (pour démarrer) → Les primitives (terminale) → Calculer une intégrale (terminale) → Propriétés et valeur moyenne (terminale) → Plus loin : aire entre deux courbes et intégration par parties (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« aire du rectangle », « l'aire sous la courbe », « intégrale »).
- 4. Exercices : situation recalculée : v(30) = 60 m/s = 216 km/h, [t²]₀³⁰ = 900 m, vitesse moyenne 900 / 30 = 30 m/s ; exercice 2 : la réponse 8/3 est acceptée en fraction.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 47. `justice-philosophie` — relue OK
- 1. Exactitude : références vérifiées : Aristote, Éthique à Nicomaque (justice distributive / corrective, équité qui corrige la loi générale) ; Rawls, Théorie de la justice (voile d'ignorance, priorité des libertés, juste égalité des chances, principe de différence).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : donner à chacun sa part (collège — pour démarrer) → Distinguer : répartir, réparer, appliquer une règle (lycée — avec Aristote) → Formaliser : choisir des principes impartiaux (terminale — avec Rawls).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« justice », « égalité », « équité »).
- 4. Exercices : exercice 2 : réparer un tort relève de la justice corrective, seule bonne réponse ; situation Q1 : partage de quatre ordinateurs = justice distributive, cohérent avec la leçon.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 48. `justice-sociale` — relue OK
- 1. Exactitude : distinctions égalité / équité, redistribution par prélèvements et transferts, protection sociale (maladie, vieillesse, chômage), évaluation des politiques : conformes au programme de SES de terminale ; aucune politique présentée comme seule juste.
- 2. Progression : niveaux dans l'ordre de la page : Des conceptions de la justice (pour démarrer) → Redistribution et protection sociale (terminale) → Évaluer une politique (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« justice sociale », « redistribution »).
- 4. Exercices : exercice 2 : prélèvements et transferts = redistribution, seule bonne réponse ; situation Q2 : le tarif réduit réduit le frein financier sans garantir la participation, cohérent.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 49. `langage` — relue OK
- 1. Exactitude : références vérifiées : Saussure, Cours de linguistique générale (signifiant / signifié, arbitraire du signe), Wittgenstein, Recherches philosophiques (signification par l'usage, jeux de langage), Austin, Quand dire, c'est faire (performatifs, actes locutoire / illocutoire / perlocutoire).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : des signes pour se comprendre (collège — pour démarrer) → Distinguer : signe, sens et contexte (lycée — avec Saussure et Wittgenstein) → Formaliser : parler, c'est parfois agir (terminale — avec Austin).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« langage », « langue », « parole »).
- 4. Exercices : exercice 1 : le signifié est le concept, pas l'objet, seule bonne réponse ; situation Q3 : engagement (illocutoire) et effet rassurant (perlocutoire) bien distingués.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 50. `liberte-philosophie` — relue OK
- 1. Exactitude : références vérifiées : Kant (autonomie, hétéronomie), Spinoza, Éthique (illusion du libre arbitre : conscience des désirs, ignorance des causes), Mill, De la liberté (principe du tort à autrui, non applicable tel quel aux enfants).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : pouvoir choisir, mais dans quelles conditions ? (collège — pour démarrer) → Distinguer : autonomie morale et déterminisme (lycée — avec Kant et Spinoza) → Formaliser : la liberté politique et ses limites (terminale — avec Mill).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« liberté », « libre arbitre », « déterminisme »).
- 4. Exercices : exercice 2 : « nous pouvons ignorer les causes qui déterminent nos désirs » correspond bien à Spinoza ; situation Q2 : opinion déplaisante ≠ tort à autrui, principe de Mill.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 51. `limites-et-continuite` — relue OK
- 1. Exactitude : exemples refaits : (3 + 1/x²)/(1 − 5/x²) → 3 ; racine de x³ + x − 1 sur [0 ; 1] ≈ 0,682 (f(0) = −1, f(1) = 1) ; 1/(x − 2) → +∞ à droite de 2.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : s'approcher sans jamais atteindre (pour démarrer) → Limites en l'infini (terminale) → Opérations et formes indéterminées (terminale) → Limite en un point et asymptote verticale (terminale) → Continuité et valeurs intermédiaires (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« 1/x tend vers 0 quand x tend vers +∞ », « asymptote », «  en +∞ ; 1/x, 1/x² et e⁻ˣ tendent vers  »).
- 4. Exercices : situation recalculée : T(0) = 90 °C, limite 20 °C, 70 e^(−0,1t) = 30 ⇔ t = 10 ln(7/3) ≈ 8,47 → 8,5 min ; exercice 3 : (2 + 1/x)/(1 − 3/x) → 2.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 52. `logarithme` — corrigée
- 1. Exactitude : propriétés et exemple refaits : 3e^(2x) = 12 → x = ln 2 ≈ 0,69 ; ln 1 000 / ln 2 ≈ 9,97 → n = 10 ; Richter : 10^1,5 ≈ 32 fois plus d'énergie par degré, vérifié ; corrigé : « log donne à peu près le nombre de chiffres » contredisait l'exemple voisin (log 1 000 = 3 pour 4 chiffres) → « sa partie entière plus 1 donne le nombre de chiffres d'un entier ».
- 2. Progression : niveaux dans l'ordre de la page : Intuition : retrouver l'exposant (pour démarrer) → Définition (terminale) → Propriétés algébriques (terminale) → Étude de la fonction ln (terminale) → Plus loin : le logarithme décimal (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« logarithme », « exposant », « ln x »).
- 4. Exercices : situation recalculée : 1 000 × 1,05² = 1 102,50 € ; ln 2 / ln 1,05 ≈ 14,2 → 15 ans (1,05¹⁴ ≈ 1,98, 1,05¹⁵ ≈ 2,08) ; ln 3 / ln 1,05 ≈ 22,5 → 23 ans.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 53. `loi-binomiale` — relue OK
- 1. Exactitude : exemple refait : C(3, 2) × 0,5³ = 0,375 ; 100 lancers : E = 50, σ = √25 = 5, donc 70 « pile » = (70 − 50) / 5 = 4 écarts types ; formule 1 − (1 − p)ⁿ exacte.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : compter les succès (pour démarrer) → Épreuve et schéma de Bernoulli (terminale) → La formule (terminale) → Espérance, variance, écart type (terminale) → Plus loin : échantillonnage (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« deux issues », « répétée », « compte les succès »).
- 4. Exercices : situation recalculée : E = 10 × 0,25 = 2,5 ; 0,75¹⁰ ≈ 0,0563 → 0,06 ; 1 − 0,0563 ≈ 0,94 ; exercice 2 : 10 × 0,3 × 0,7 = 2,1.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 54. `lois-de-newton` — relue OK
- 1. Exactitude : expérience du marteau et de la plume par David Scott (Apollo 15, 1971) vérifiée ; exemple 2 000 / 1 000 = 2 m/s² ; équations horaires du projectile et chute libre a = g exactes.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : pousser plus fort, accélérer plus (pour démarrer) → Le vecteur accélération (terminale) → La deuxième loi de Newton (terminale) → La chute libre (terminale) → Mouvement d'un projectile (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« accélération », « a = dv/dt », « valeur »).
- 4. Exercices : situation recalculée : t = √(40 / 9,8) ≈ 2,02 s, v = √392 ≈ 19,8 m/s ≈ 71 km/h ; exercice 4 : 0,5 × 9,8 × 9 = 44,1 m.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 55. `meiose-et-brassage-genetique` — relue OK
- 1. Exactitude : 2²³ = 8 388 608 ≈ 8,4 millions recalculé ; conclusion vérifiée : 8,4 millions² ≈ 7 × 10¹³ couples de gamètes, bien plus que les ≈ 10¹¹ humains ayant vécu ; méiose 46 → 4 cellules à 23 chromosomes, crossing-over entre homologues.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : un jeu de cartes rebattu (pour démarrer) → La méiose (terminale) → Le brassage interchromosomique (terminale) → Le brassage intrachromosomique (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« méiose », « gamètes », « deux divisions successives »).
- 4. Exercices : exercice 2 recalculé : 2³ = 8 combinaisons ; situation Q3 : vrais jumeaux issus d'une même cellule-œuf, seule bonne réponse.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 56. `nature` — relue OK
- 1. Exactitude : références vérifiées : Aristote (principe interne de mouvement, Physique II), Descartes (« comme maîtres et possesseurs de la nature », Discours de la méthode, VIe partie), Rousseau (état de nature comme hypothèse) ; distinction description / évaluation exacte.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : ce qui pousse et ce que l'on façonne (pour démarrer) → Collège : plusieurs sens du mot nature (college) → Lycée : transformer, comprendre, préserver (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« nature », « culture », « nature d'une chose »).
- 4. Exercices : exercice 4 : une substance naturelle n'est pas pour autant sans danger, seule bonne réponse ; situation Q2 : « naturelle donc elle convient » est bien l'argument le plus faible.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 57. `radioactivite` — relue OK
- 1. Exactitude : demi-vies vérifiées (iode 131 ≈ 8 jours, carbone 14 = 5 730 ans, uranium 238 ≈ 4,5 milliards d'années) ; ²³⁸₉₂U → ²³⁴₉₀Th + ⁴₂He : conservation de A et Z refaite.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : des noyaux instables (pour démarrer) → Les désintégrations (terminale) → La loi de décroissance (terminale) → Activité et datation (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« instables », « radioactivité », «  : émission d'un noyau d'hélium ⁴₂He.  »).
- 4. Exercices : situation recalculée : 12,5 % = (1/2)³ → 3 × 5 730 = 17 190 ans ; 66 × 10⁶ / 5 730 ≈ 11 500 demi-vies (plus de C14 mesurable) ; exercice 4 : 2 × 5 730 = 11 460 ans.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 58. `raison` — relue OK
- 1. Exactitude : références vérifiées : Descartes, Discours de la méthode (diviser les difficultés, ordre), Hume, Enquête sur l'entendement humain (relations d'idées / questions de fait, problème de l'induction), Kant, Critique de la raison pure (la connaissance commence avec l'expérience sans en dériver tout entière) ; l'exemple chats-oiseaux est bien valide à prémisse fausse.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : demander pourquoi (collège — pour démarrer) → Distinguer : validité logique et vérité des prémisses (lycée — construire un raisonnement) → Formaliser : raison, expérience et limites (terminale — avec Hume et Kant).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« raison », « argument », « déduction valide »).
- 4. Exercices : exercice 1 : validité sans prémisse vraie ne garantit pas la conclusion, seule bonne réponse ; situation Q1 : il manque un lien justifié entre popularité et qualité.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 59. `recurrence` — relue OK
- 1. Exactitude : démonstrations refaites : n(n + 1)/2 + (n + 1) = (n + 1)(n + 2)/2 ; 4ⁿ⁺¹ − 1 = 4(4ⁿ − 1) + 3 = 3(4k + 1) ; contre-exemple 4ⁿ + 1 : 4(4ⁿ + 1) − 3 = 4ⁿ⁺¹ + 1 et 4⁰ + 1 = 2, exacts.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : l'effet domino (pour démarrer) → Le principe (terminale) → Exemple : une somme (terminale) → Exemple : une divisibilité (terminale) → Les pièges (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« le premier tombe », « pour tous les entiers naturels », « Initialisation »).
- 4. Exercices : exercice 4 recalculé : u₁ = 4, u₂ = 9, u₃ = 16 et (n + 1)² + 2n + 3 = (n + 2)² ; situation : 1 + 3 + 5 + 7 + 9 = 25, 50² = 2 500.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 60. `religion` — relue OK
- 1. Exactitude : références vérifiées : définition de Durkheim (croyances et pratiques relatives au sacré unissant une communauté, Formes élémentaires de la vie religieuse), Marx (expression de la détresse et consolation), Spinoza (liberté de philosopher), Pascal ; neutralité laïque respectée, aucune conviction demandée.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : des croyances et des pratiques (pour démarrer) → Collège : sacré, profane, foi et savoir (college) → Lycée : raison, société et critique (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« religion », « sacré », « profane »).
- 4. Exercices : exercice 4 : Durkheim étudie croyances, rites et lien communautaire, seule bonne réponse ; situation Q2 : la date de construction se vérifie par des sources historiques.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 61. `science` — relue OK
- 1. Exactitude : références vérifiées : Popper, La Logique de la découverte scientifique (falsifiabilité, cygnes blancs, corroboration), Bachelard, La Formation de l'esprit scientifique (1938, obstacles épistémologiques), Kuhn, La Structure des révolutions scientifiques (1962, paradigmes, science normale).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : enquêter plutôt que deviner (collège — pour démarrer) → Distinguer : confirmation et réfutation (lycée — avec Popper) → Formaliser : construire et réviser les connaissances (terminale — avec Bachelard et Kuhn).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« science », « hypothèse », « protocole »).
- 4. Exercices : exercice 2 : un cygne non blanc est un contre-exemple, seule bonne réponse ; situation Q1 : seule la lumière varie, autres facteurs contrôlés, cohérent avec la leçon.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 62. `technique` — relue OK
- 1. Exactitude : références vérifiées : Aristote, Éthique à Nicomaque (poiesis / praxis, technè distincte de la prudence), Heidegger, La Question de la technique (arraisonnement), Jonas, Le Principe responsabilité (1979, générations futures, dommages irréversibles).
- 2. Progression : niveaux dans l'ordre de la page : Intuition : savoir faire quelque chose (collège — pour démarrer) → Distinguer : technique, science et action (lycée — avec Aristote) → Formaliser : puissance et responsabilité (terminale — avec Heidegger et Jonas).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« technique », « efficacité », « Aristote »).
- 4. Exercices : exercice 2 : efficacité et valeur de la fin sont distinctes, seule bonne réponse ; situation Q1 : la fin (plantes en bonne santé, eau limitée) est bien séparée des moyens.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 63. `temps` — relue OK
- 1. Exactitude : références vérifiées : Augustin, Confessions XI (difficulté de définir le temps, mémoire / attention / attente), Bergson (temps mesuré homogène / durée vécue, exemple de la mélodie), Heidegger (temporalité de l'existence finie) ; « le temps » est une notion du programme de terminale.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : avant, maintenant, après (pour démarrer) → Collège : passé, présent et futur (college) → Lycée : durée et existence (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« temps », « passé », « futur »).
- 4. Exercices : exercice 4 : la durée vécue chez Bergson = continuité qualitative, seule bonne réponse ; situation Q1 : même mesure de vingt minutes, expériences différentes.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 64. `thermodynamique` — relue OK
- 1. Exactitude : exemple refait : 1 × 4 180 × 80 = 334 400 J ≈ 0,093 kWh ; c(eau) = 4 180 J/(kg·°C), R = 8,31 J/(mol·K), T = θ + 273,15 vérifiés ; P = 8,31 × 300 / 0,025 ≈ 99 720 Pa.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : du chaud vers le froid (pour démarrer) → Énergie interne et premier principe (terminale) → La capacité thermique (terminale) → Les modes de transfert (terminale) → Plus loin : le gaz parfait (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« transfert thermique », « énergie interne U », « Premier principe »).
- 4. Exercices : situation recalculée : 1,5 × 4 180 × 80 = 501 600 J, 501 600 / 2 000 ≈ 251 s ≈ 4 min 11 s ; exercice 2 : 200 + (−50) = 150 J.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 65. `travail` — relue OK
- 1. Exactitude : références vérifiées : Hegel (dialectique du maître et de l'esclave, Phénoménologie de l'esprit : le travail forme), Marx (aliénation : étranger au produit et à l'activité), Arendt, Condition de l'homme moderne (travail / œuvre / action) ; travail et emploi bien distingués.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : faire quelque chose qui demande un effort (pour démarrer) → Collège : contrainte, apprentissage et coopération (college) → Lycée : se former ou devenir étranger à son activité ? (terminale).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« travail », « emploi », « contrainte »).
- 4. Exercices : exercice 5 : l'œuvre chez Arendt construit un monde d'objets durables, seule bonne réponse ; situation Q1 : un atelier bénévole organisé est bien un travail.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

##### 66. `verite` — relue OK
- 1. Exactitude : références vérifiées : Aristote, Métaphysique Γ (dire de ce qui est qu'il est), Descartes, Méditations métaphysiques (doute méthodique), James, Le Pragmatisme (1907, vérification dans l'expérience) ; distinctions erreur / mensonge et croyance / savoir justifié exactes.
- 2. Progression : niveaux dans l'ordre de la page : Intuition : est-ce que ce que je dis est vrai ? (collège — pour démarrer) → Distinguer : croire, savoir et justifier (lycée — chercher des raisons) → Formaliser : quels critères de vérité ? (terminale — avec Aristote, Descartes et James).
- 3. Âge : niveaux annoncés [terminale] ; vocabulaire du niveau, mots clés en gras (« vérité », « erreur », « mensonge »).
- 4. Exercices : exercice 1 : affirmer sincèrement un horaire faux = se tromper sans mentir, seule bonne réponse ; situation Q3 : la conclusion cite l'avis récent authentifié et se limite à ce mardi.
- 5. Neutralité : faits établis distingués des interprétations ; aucune opinion imposée à l'élève.
- 6. Données personnelles : aucune donnée personnelle demandée, aucun lien externe (vérifié dans le contenu lu).
- 7. Aperçu : non vérifié (API de prod).

#### Vérifications

- `npm run ci` sur la tête de `relecture/2026-11-30-lot6-3` (034a1290) : tests unitaires 1115/1115 ; e2e 1216/1218 réussis, 1 seul échec, préexistant (`roadmap : acquis sourcés, pendu intégré (#100)…`), déjà présent avant ce lot.
- Aucune donnée personnelle collectée, aucun secret dans le code
- Pages HTML : aucun script ni ressource externe (seul l'espace de noms SVG `http://www.w3.org` apparaît), CSP à jour (`npm run build`)
- Textes d'interface dans `web/i18n/*.json` : sans objet
- `docs/actions-manuelles.md` : aucune action humaine nouvelle

#### Contrôle humain

Validation du CODEOWNER requise avant fusion. La CI « Grille de relecture » reste rouge tant que la case 7 (et, le cas échéant, les cases des points à trancher) n'est pas cochée par un humain après vérification.
