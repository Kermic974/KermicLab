# Occurrences paramétriques S7

**Proposition à examiner dans la PR unique.** Relevé du code à `d22f50fe914bff1b330a1c2abed7e92e26435da1`. Cette note complète le plan S7-C/D et l'extension S6 v1.0.2 proposée. L'adoption de la norme S7 v1.0.0 et le comportement de ses méthodes figées restent les références de départ. [Chaîne de livraison](livraison-s7-s10.md) · [S7 v1.0.0](../referentiel/normes/S7-v1.0.0.md) · [Proposition S6 v1.0.2](../referentiel/normes/S6-v1.0.2.md)

## Énoncés réellement produits

| Dispositif | Valeurs préparées et valeurs de l'occurrence | Conséquence pour S7 |
| --- | --- | --- |
| Cercle autonome, quiz | `quizQuestion` tire l'angle et la fonction, puis mélange quatre valeurs. Le tour fixe la notation en degrés ou en radians. `nextQuestion` transmet l'ordre exact à `#gOptions`. `answerQuiz` compare la valeur du choix à `game.q.correct`. | L'angle, la fonction et l'ordre des options appartiennent à l'occurrence. Un index de choix se lit dans cet ordre. |
| Cercle autonome, placement | `placeQuestion` tire la cible et, selon le tour, la forme de l'énoncé. `nextQuestion` génère ensuite la position initiale. `validatePlace` compare le point validé avec la cible par la distance circulaire. | La cible et la variante fixent l'énoncé. Le point de départ généré fait partie de la présentation. Le point validé est la saisie éphémère. |
| Cercle autonome, leçons | Les huit entrées de `LESSONS` possèdent une consigne, un départ et un prédicat préparés. | L'unité S6 versionnée fixe la consigne. Il faut une méthode S7 qualifiée pour son action. |
| Cercle catalogue | Chaque `defi-N` possède une cible fixe. Le contrôle utilise l'écart arrondi au degré et un barème propre. | Les ancres persistantes sélectionnent les dix unités. Une autre méthode qualifie ce dispositif et ses seuils. |
| Échecs, Académie | Les 21 exercices d'action utilisent une FEN fixe, une consigne et des étapes préparées. Trois réponses adverses scriptées séparent des étapes. La position intermédiaire dépend aussi des coups de l'élève. | L'ancre de l'exercice et sa version suffisent pour le contexte initial. Le moteur qualifie la suite de coups en mémoire. |
| Échecs, quatre énigmes | `charger` boucle sur quatre FEN ancrées. Le contrôle vérifie si le coup légal met mat. | L'ancre de l'énigme et sa version déterminent la consigne. La méthode doit reconnaître tout mat légal conforme au critère. |
| Échecs, partie libre | L'ordinateur peut choisir des coups avec `Math.random`. Le jeu part de la position initiale et évolue avec les joueurs. | Le déroulement d'une partie libre relève du jeu. Lui attribuer une évaluation exigerait un objectif, une unité et des critères dédiés. |

Le profil du cercle autonome prépare les rôles depuis `circle-runtime@1`, archivé à `91513bd0969e912a4d62a2e6a3c644d9e5870161`. Les profils `chess-sequence@1` et `chess-mate-puzzle@1` lisent `chess-runtime@2`, archivé à `12446a6a13c501467fe7151b7055434289a0a6fa`. Ces profils vérifient les sources statiquement. Les méthodes S7 doivent encore qualifier l'exécution et le rattachement au tour rendu. Le pont du labo cercle transmet le jalon `jeu` quand le retour devient positif. Ce signal alimente la progression V0. [Générateurs du cercle](../../src/pedagogy/challenges.js#L35) · [Commandes du jeu](../../src/ui/play.js#L59) · [Pont des labos](../../scripts/lib/labs-publication.mjs#L7) · [Page d'échecs](../../catalogue/echecs/page.html#L2768) · [Profils](../../experiences/profils.json) · [Archives](../../experiences/fermetures-sources.json)

Le `journal` S7 v1 et `attempt` sont fermés. Une tentative identifie la définition et l'expérience exactes. La définition identifie le critère, l'unité et la méthode. `evaluerCritereSoumis` résout `prepareDe(c.unit)` indépendamment du tirage et contrôle l'état d'une réponse effectivement observée et soumise. Les deux méthodes déterministes du noyau v1 corrigent des QCM et nombres préparés. Les actions et la liaison du tirage à l'entrée demandent une évolution explicite de la forme et des méthodes. [Tentative](../../evaluations/schemas/attempt.schema.json) · [Journal](../../evaluations/schemas/journal.schema.json) · [Évaluation en mémoire](../../web/evaluation-journal.js#L145) · [Méthodes v1](../../web/evaluation-correction-v1.js#L3)

## Cas reproductibles à partir des sources

Exécuter le bloc suivant depuis la racine du dépôt comme entrée de `node --input-type=module`. Les fonctions `rng` injectées sont des fixtures. Le jeu réel conserve ses tirages actuels.

```js
import assert from "node:assert/strict";
import { placeQuestion, quizQuestion, scorePlacement } from "./src/pedagogy/challenges.js";
const tirage = (zeros, suite) => () => zeros-- > 0 ? 0 : suite;
const a = quizQuestion(0, [], () => 0);
const b = quizQuestion(0, [], tirage(2, 0.9999));
assert.equal(a.prompt, "cos 0° = ?");
assert.equal(a.prompt, b.prompt);
assert.deepEqual(a.options, ["−1", "0", "1/2", "1"]);
assert.deepEqual(b.options, ["1", "−1", "0", "1/2"]);
assert.equal(a.options[0] === a.correct, false);
assert.equal(b.options[0] === b.correct, true);
const p = placeQuestion(3, [], () => 0);
const q = placeQuestion(3, [], tirage(1, 0.75));
assert.deepEqual(p, { target: 30, prompt: "cos θ = √3/2 et sin θ > 0" });
assert.deepEqual(q, { target: 30, prompt: "sin θ = 1/2 et cos θ > 0" });
assert.deepEqual(scorePlacement(5), { points: 70, good: true });
assert.deepEqual(scorePlacement(5.001), { points: 30, good: false });
```

Le test navigateur du cercle compare déjà les textes et choix réellement rendus aux tirages injectés aux largeurs 1 280 et 360 px. Il couvre les deux jeux, la progression des tours et la préservation des records V0. [Test cercle](../../tests/e2e/cercle-pilote-s6.test.mjs)

Aux échecs, le scénario `echecs-exercice-mat-escalier-2` part de `6k1/8/8/8/8/8/R7/1R4K1 w - - 0 1`. Le moteur de la page autorise `a2a7` et `b1b7` en première étape, puis l'adversaire joue `g8h8`. Le seul mat obtenu par le moteur sur la première branche est `Tb8#`. Sur la deuxième branche, c'est `Ta8#`. Une FEN intermédiaire, ou son empreinte sur ces deux états possibles, révèle le premier coup. Le cas `echecs-enigme-1` vérifie séparément le mat pour `a1a8` et le retour sans mat pour `a1a7`. [Contrôleur de séquence](../../catalogue/echecs/page.html#L2768) · [Test des énigmes](../../tests/e2e/echecs.test.mjs#L177) · [Qualification du moteur](../../tests/unit/experiences-profils-echecs-mat.test.mjs#L58)

```js
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
const html = await readFile("catalogue/echecs/page.html", "utf8");
const script = html.match(/<script id="moteur-echecs"[^>]*>([\s\S]*?)<\/script>/)[1];
const M = vm.runInNewContext(script + "\nMoteurEchecs");
const lireBloc = id => JSON.parse(html.split(`id="${id}">`)[1].split("</script>")[0]);
const exercice = lireBloc("parcours-echecs").grades.flatMap(g => g.lecons).flatMap(l => l.exercices)
  .find(x => x.experienceId === "echecs-exercice-mat-escalier-2");
const jouer = (position, uci) => {
  const [de, vers] = [M.indexCase(uci.slice(0, 2)), M.indexCase(uci.slice(2, 4))];
  const coup = M.coupsLegaux(position).find(c => c.de === de && c.vers === vers);
  assert.ok(coup, uci);
  return M.jouer(position, coup);
};
assert.deepEqual(exercice.etapes[0].accepte, ["a2a7", "b1b7"]);
assert.equal(exercice.etapes[0].reponse, "g8h8");
for (const [premier, mat] of [["a2a7", "Tb8#"], ["b1b7", "Ta8#"]]) {
  const position = jouer(jouer(M.depuisFEN(exercice.fen), premier), exercice.etapes[0].reponse);
  const mats = M.coupsLegaux(position).filter(c => M.statut(M.jouer(position, c)).etat === "mat");
  assert.equal(mats.length, 1);
  assert.equal(M.notation(position, mats[0]), mat);
}
const enigme = lireBloc("enigmes-echecs").find(x => x.experienceId === "echecs-enigme-1");
assert.equal(M.statut(jouer(M.depuisFEN(enigme.fen), "a1a8")).etat, "mat");
assert.notEqual(M.statut(jouer(M.depuisFEN(enigme.fen), "a1a7")).etat, "mat");
```

## Forme candidate du contexte d'occurrence

Proposer un format de journal distinct de v1 avec un `attempt` qui contient `occurrence` pour une méthode générée. Dans ce premier périmètre, un tour visible ouvre une tentative pour un critère. La méthode versionnée de ce critère et le profil S6 déclarent la forme attendue. Une tentative v1 conserve sa forme et ses règles de résolution.

```json
{
  "version": 1,
  "criterionId": "valeur-exacte",
  "params": {
    "round": 0,
    "angle": 0,
    "fn": "cos",
    "choices": ["−1", "0", "1/2", "1"]
  },
  "sha256": "<empreinte du tuple canonique>"
}
```

Les champs `params` constituent une union fermée. Les valeurs mathématiques de `choices` représentent les codes stables de la table exacte préparée, avec l'ordre effectivement rendu. L'exemple emploie la représentation textuelle actuelle de ces valeurs. Tout changement entre ces codes et des libellés localisés demande une règle de rendu versionnée.

| Profil préparé | Paramètres proposés | Règles à vérifier |
| --- | --- | --- |
| `circle-value-quiz@1` | `round`, `angle`, `fn`, `choices` | Tour entier de 0 à 7. Angle entier parmi `NOTABLE`. Fonction `cos`, `sin` ou `tan`. Exactement quatre codes de valeur distincts du domaine de la fonction en ordre rendu, dont la valeur correcte dérivée de `EXACT`. Le tour détermine la notation. |
| `circle-placement@1` | `round`, `angle`, `variant`, `startAngle` | Tour entier de 0 à 7. Pour 0–2, angle de `NOTABLE` et variante `rad`. Pour 3–5, angle de `OFF_AXIS` et variante `cos-signe-sin` ou `sin-signe-cos`. Pour 6–7, angle de `OFF_AXIS` et variante `tan-signe-cos`. Le point de départ entier entre 0 et 359 est celui que le générateur a choisi, avec un décalage modulo 360 entre 60 et 299 degrés par rapport à la cible. |

Le sceau candidat est le SHA-256 en minuscules des octets UTF-8 d'un tuple JSON ordonné. Son premier élément est `kermiclab:s7:occurrence:v1`. Les éléments suivants sont l'identifiant opaque de la tentative, les références `[id, version]` de la définition et de l'expérience, `criterionId`, la référence de l'unité, le tuple `[id, version, mode, empreinte]` de la méthode, `[id, version]` du profil, `[id, version, signature]` de la fermeture et les valeurs de `params` dans l'ordre de la table. Le tableau des choix conserve son ordre. Le format versionné fixe la sérialisation des chaînes et entiers dans ce tuple. Le lecteur ancien résout version et signature dans les archives correspondantes. Les références dérivables restent dans les définitions et archives.

Le texte ou la solution préparés sont reconstruits à partir de ces entrées et de la fermeture épinglée. L'angle cible appartient au tirage pédagogique. Le point placé, l'index choisi et les coups joués restent des entrées en mémoire. Le tirage peut être qualifié à partir de ses valeurs finales sans enregistrer son RNG, la liste `used`, une identité, un horaire précis ou le contenu saisi. Le modèle permet de relire l'énoncé d'une occurrence. Le rejeu d'une correction demande toujours l'entrée et les règles exactes. Les traces réelles gardent `input-not-retained` et les tests peuvent fournir explicitement une réponse fictive.

## Liaison au rendu et à la soumission

1. Construire et figer le contexte avant d'afficher l'énoncé et d'activer ses contrôles. Le rendu et la correction consomment ce même contexte. Une nouvelle question ou un recommencement reçoit une nouvelle tentative, y compris si le tirage se répète.
2. À la réception d'une action, comparer la tentative opaque, son sceau et le critère capturés par le contrôle à ceux du contexte actif. Rattacher l'observation et la soumission existantes à cette tentative. L'entrée brute est une donnée temporaire de l'appel local. Une ancienne commande d'un contrôle retiré, un sceau divergent ou une unité hors de la fermeture sont refusés avant de produire un résultat. Le même événement déjà normalisé reste un rejeu sans effet. Une nouvelle saisie ne constitue pas un rejeu de cet événement.
3. La fin de tour ferme la tentative selon la politique adoptée. Quitter, relancer ou remplacer l'exercice invalide ses contrôles et les réponses asynchrones en attente. L'absence d'une saisie ou d'un contexte correspond à l'état effectivement observé. Elle ne contribue pas artificiellement au score, au diagnostic ou à la maîtrise.
4. Pour une séquence d'échecs, vérifier la position et le rang d'étape en mémoire contre la FEN initiale et les règles préparées. Pour le mat, appliquer un coup légal et vérifier l'état `mat`. La trace ne reçoit ni les coups UCI, ni la FEN dérivée, ni leurs empreintes. L'origine déclarée de la décision garde les garanties et limites de S7 v1. Un sceau d'énoncé n'atteste pas l'origine d'une décision transportée depuis un client.

## Arbitrages à faire adopter

| Sujet | Proposition et décision attendue |
| --- | --- |
| Version et cardinalité | Adopter la forme d'occurrence versionnée et le passage explicite vers un nouveau format de journal. Confirmer une tentative à un critère par tour généré pour ces profils, une soumission de correction par tour et les cas de clôture. Les anciens journaux V0/v1 gardent leur provenance. |
| Rétention et reprise | En recette, conserver contexte et entrée en mémoire jusqu'à correction, abandon ou fermeture de la vue. La durée maximale d'un contexte actif et la reprise après rechargement demandent une politique explicite. S8 doit décider si des paramètres pédagogiques ou une référence de sceau peuvent être retenus, dans quel support, pour quelle durée et avec quel effacement et quel accès. Une projection réduite exigerait une forme déclarée et une limite de reconstruction de l'énoncé. |
| Barème du cercle autonome | Conserver localement les points V0 de placement `100/70/30/0`, les séries et les records. Le seuil qualitatif actuel est `distance <= 5°`, alors qu'une erreur entre 5° et 10° reçoit 30 points. S7 v1 `outcome-values` ne sait pas représenter les deux niveaux au sein d'une même issue. Soumettre l'usage des résultats qualitatifs sans score S7 pour le premier raccordement. Un barème S7 quantifié demande des seuils, un calcul et des preuves par méthode. |
| Critères et méthodes | Adopter les compléments des profils S6, les nouvelles méthodes S7 versionnées et les cibles S4 exactes. Faire relire la correspondance entre action, critère et MicroSkill ou Skill justifiée. Le classement du cercle catalogue, des leçons, des séquences et des mats exige une preuve propre à chaque dispositif. |
| Résultat des exercices d'échecs | Choisir le niveau d'observation et de diagnostic utile entre le résultat de toute la séquence et des preuves d'étape bornées. La qualification de l'ancienne Académie conserve ses indices, sa progression et ses réponses scriptées. Les décisions préparées ne copient aucune position dépendante d'un coup de l'élève. |

## Acceptation proposée

- Deux quiz de même texte avec les options permutées donnent deux sceaux distincts. L'index zéro produit l'issue attendue sur chacun. Les deux variantes de placement vers 30° sont distinctes et un départ généré modifié change le sceau.
- Refuser l'option hors bornes, le tour et la variante incompatibles, les valeurs étrangères, l'archive absente, les références de version incompatibles et le sceau divergent. Refuser toute propriété individuelle inconnue. Les journaux v1 existants restent lisibles avec leurs méthodes v1.
- Vérifier le DOM sur le cercle réel au clavier et au pointeur à 1 280 et 360 px. Rejouer un clic issu de l'ancien tour, une relance identique et un retry d'événement normalisé. Vérifier la parité des retours et des records V0 ainsi que les seuils de placement à 1,5°, 5° et 10° de part et d'autre et autour de 0°/360°.
- Qualifier les deux branches du mat en escalier, les quatre mats fixes et les coups non conformes. Refuser qu'une ancienne réponse adverse retardée modifie l'exercice remplacé. Vérifier qu'aucun résultat de partie libre ne se transforme en évaluation.
- Vérifier les événements locaux, les messages d'iframe, les requêtes, les journaux et le stockage. L'angle soumis, l'index choisi, les coups, les positions intermédiaires, les données personnelles et leurs empreintes récupérables restent hors des traces. Les preuves synthétiques distinguent le contexte seul de la correction effectivement rejouée avec une entrée externe fictive.

English summary. The proposal binds each generated circle turn to a versioned statement and exact preparation sources. Fixed chess tasks resolve from their anchored starting positions and evaluate transient move sequences. Adoption of the proposed format, evaluation rules and retention policy remains open.
