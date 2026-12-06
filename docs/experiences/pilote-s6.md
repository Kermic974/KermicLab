# Pilote S6 — migration en cours

Suite de #426 fusionnée ; suivi #384 et dépendance d'intégration S7 #427. Les unités de ce lot sont des **candidates review**, pas des contenus validés pédagogiquement. Aucun champ de relecture humaine n'est renseigné par l'agent. Le manifeste/export du pilote complet reste à préparer.

Le pilote prépare 314 définitions candidates, dont 122 exercices : 116 définitions des sept fiches JSON, 46 du lab solaire, 26 du cercle autonome, 18 du cercle catalogue, 19 de 2048 et 89 des échecs. Les inventaires liés dans les sections suivantes listent leurs unités et limites. Leurs contrôles de sources et parcours locaux ne remplacent pas la qualification globale, les revues ni la publication.

Les textes, corrections, aides et ordre sont conservés. Les annotations ajoutent `experienceId`, les anciens IDs `legacyEventId` et les clés `legacyStorageId` lorsqu'elles existent ; la preuve compare la structure initiale sans masquer un changement de question/réponse ou de règle. Les raccordements des clés dans les moteurs sont vérifiés séparément et décrits ci-dessous. Une ancre est persistée et ne doit pas être recalculée après édition/déplacement. Les sélecteurs de champs nommés (paragraphes, aRetenir, histoire, conclusion, feedback) ne sont pas des indices de tableau. L'ordre de composition reste celui des sources.

Le gabarit v1.2.1 consomme `legacyEventId` pour les cartes, les étoiles restaurées et les événements v1. Une page sans cette métadonnée utilise toujours `app-N`/`defi-N`. Le build refuse un ID mal formé ou dupliqué, y compris une collision avec le repli d'un exercice non migré : insérer une unité demande de choisir un ID distinct plutôt que de réattribuer un ancien résultat. Le test navigateur réordonne les unités et vérifie que l'étoile reste sur la même question ; il vérifie aussi le cas non migré. Ce pont conserve un agrégat V0, sans le transformer en tentative ou décision S7.

Les QCM peuvent fournir un indice local sur une MicroSkill, sans prouver l'ensemble de la performance décrite par son label. Les mappings sont des propositions à relire ; aucun succès n'est une maîtrise attribuée. Cinq exercices n'ont pas de MicroSkill suffisamment explicite dans les cibles adoptées : ils gardent leur Notion et une dette de cible S7 visible. Ils ne sont pas réputés non évaluables pour éviter cette dette.

La [proposition de cibles complémentaires](cibles-pilote-s7.proposition.json) prépare quatre objets draft S4 et leurs cinq affectations exactes, sans les appliquer. Les candidats distinguent reconnaissance/choix préparé et performance complète ; en particulier le QCM de protections ne prouve pas un geste de manipulation. L'adoption et l'extension du périmètre autorisé restent requises. Les cibles du cercle, des jeux et du lab ne sont pas réputées couvertes par cette seule proposition.

## pythagore

Sources : `catalogue/pythagore/contenu.json` et fiche à la révision figée de l'annexe. Cibles : calculer l'hypoténuse, calculer un côté de l'angle droit, utiliser la réciproque. Les items de reconnaissance de l'hypoténuse sont des sous-étapes du calcul, pas une preuve de calcul complet. Niveaux, exemples, mémo, représentation, entraînement et mission sont référencés séparément. La mission conserve ses étapes et leurs corrigés préparés.

## fractions

Sources : `catalogue/fractions/contenu.json` et fiche. Les entraînements/étapes mobilisent comprendre, simplifier, comparer, additionner ou multiplier les fractions selon la question. La figure reste une représentation du partage ; aucune attestation d'équivalence accessible n'est inventée. Le mémo dérivé par le gabarit des « à retenir » n'est pas une seconde source.

## antiquite

Sources : `catalogue/antiquite/contenu.json` et fiche. Les cibles proposées distinguent repères chronologiques, citoyenneté et passage République/Empire. La question sur le dirigeant associé à la démocratie athénienne ne reçoit pas artificiellement la cible « identifier les institutions » : un complément de cible S7 est nécessaire. Un item de citoyenneté athénienne éclaire une partie de la comparaison, sans la démontrer à lui seul.

## acides-et-bases

Sources : `catalogue/acides-et-bases/contenu.json` et fiche. Cibles proposées : classer au pH, comprendre/exploiter la relation pH–concentration et interpréter la dilution. La question de précautions face à un détartrant nécessite une cible de sécurité spécifique avant évaluation diagnostique S7. Les corrigés et concentrations ne sont pas réécrits par la migration.

## adn-et-division-cellulaire

Sources : `catalogue/adn-et-division-cellulaire/contenu.json` et fiche. Cibles proposées : structure/complémentarité ADN, réplication semi-conservative et nombre de cellules après mitoses. Les questions sur le nombre de chromosomes des cellules filles et leur identité génétique demandent des cibles de conservation de l'information explicites ; elles ne sont pas assimilées à « ordonner les phases ».

## analyse-texte

Sources : `catalogue/analyse-texte/contenu.json` et fiche. Les items visent narrateur/point de vue et indices justifiant une interprétation. Choisir une réponse argumentée dans un QCM ne devient pas une preuve de rédaction complète. Le feedback est la référence existante vers l'explication, sans génération de texte personnel.

## liberte-philosophie

Sources : `catalogue/liberte-philosophie/contenu.json` et fiche. Les critères candidats distinguent autonomie/déterminisme, liberté politique et limites, choix réfléchi. Ce sont des questions préparées de reconnaissance et d'analyse locale, pas un classement personnel ni un diagnostic sur les opinions de l'apprenant.

## systeme-solaire

Source : page autonome et notice du lab à la révision de l'annexe adoptée. Les 46 candidats couvrent les six explications détaillées, cinq illustrations, six synthèses locales, dix fiches célestes, six étapes du cours, les cinq exercices et leur quiz, la visualisation, la manipulation, le cours guidé, la mission observatoire, la fiche de lecture, le mémo et le lab. Les paragraphes, illustrations et synthèses HTML sont ancrés séparément ; les données du modèle et du quiz gardent leurs objets préparés. Les règles de rendu/interactions sont référencées sans exécution. Les tailles/distances non réelles et le temps accéléré restent des limites explicites de la source.

Le curseur de vitesse est un paramètre éditorial du modèle, pas une caractéristique de l'apprenant. Les badges, niveaux, XP, visites et meilleur score restent hors S6 ; aucune sauvegarde ni valeur individuelle n'est importée. L'onglet self-test inactif est distingué des cinq questions actives de la mission. La fiche de lecture est une ressource explicative, sans exercice inventé.

Les cibles adoptées ne couvrent pas encore précisément le dénombrement des planètes, la définition d'une orbite, l'identification des anneaux de Saturne et la nature stellaire du Soleil. Ces quatre questions gardent leur Notion et un `s7TargetGap` visible ; « nommer les planètes » ne leur est pas attribué artificiellement. Le modèle visuel et les commandes portent les modalités réellement utilisées, sans attestation d'équivalence accessible ni de justesse scientifique fabriquée. Les questions, réponses, règles, textes et ordre restent inchangés ; la preuve de conservation compare la page entière à la source historique, avec seulement les métadonnées techniques ajoutées et les hashes CSP recalculés.

## cercle-autonome

Les vingt définitions candidates couvrent les huit explications de `LESSONS`, leurs huit tâches de manipulation, le parcours guidé dans l'ordre réel, les définitions paramétriques de placement et de choix de valeur, et le quiz composé. L'[inventaire du cercle autonome](inventaire-pilote-cercle-autonome-s6.json) distingue la révision historique de la révision préparée avec ses ancres et sa fermeture exacte. Les objets restent en `review`, sans attestation de revue ou d'équivalence accessible.

Le parcours alterne l'explication et sa tâche pour chacune des huit étapes. Les consignes, angles initiaux, options et prédicats sont résolus dans les sources figées ; aucune réponse fixe ne remplace un prédicat ou un générateur. Le placement garde son contrôle d'écart circulaire et son barème existants ; le quiz garde son générateur de propositions et son explication. Les huit tours d'une partie ne deviennent pas huit objets clones avec des angles inventés.

Les cibles S4 candidates réutilisent les MicroSkills du pilote : placement d'un angle, relation entre cosinus/sinus et cercle unité, conversion degrés/radians, valeurs remarquables. Leur adéquation reste soumise à la revue de la version. Les validations des étapes Apprendre ne possèdent pas d'identité d'événement ou de stockage persistée dans ce moteur. Les seules clés de meilleur score `trigolab.best.place` et `trigolab.best.quiz` restent des agrégats exclus ; elles ne sont ni migrées en réponses ni converties en tentatives S7. Aucun journal individuel n'est lu.

Six candidats supplémentaires portent la couverture préparée à vingt-six : modèle visuel (`compute`, `render`, construction du cercle), manipulation (commandes `bind`, contraintes `resolveAngle`, options préparées), trois méthodes géométrique/algébrique/tabulaire et composition en lab. Les fonctions de méthode restent des définitions préparées, sans calculer de résultat pour un angle inventé ; leur mode non applicable reste celui de la source. Le paramètre de lab référence l'initialisation préparée du store, sans accès à une instance ou à ses valeurs apprenant. Les limites numériques et de saisie référencent `resolveAngle` ; elles ne constituent pas une attestation de toutes les limites du rendu.

Les chemins de provenance des modules ne sont accessibles que dans la fermeture déclarée ; un chemin `src/` supplémentaire n'est pas autorisé par sa seule présence dans le JSON. Le [relevé d'assemblage](assemblage-cercle-s6.proposition.json) fige les 35 entrées de construction et les deux livrables exacts (racine et archive 1.4.1), à la même révision préparée que les modules. Les tests comparent leurs empreintes historiques/courantes, l'égalité de l'archive et la conservation depuis le relevé legacy : seules les huit ancres, la version technique et les traductions non consommées par le constructeur sont distinguées. Le DOM, les styles et les règles pédagogiques restent conservés ; `python3 scripts/build-standalone.py --check` passe.

Le test `tests/e2e/cercle-pilote-s6.test.mjs` passe localement à 1 280 et 360 px : options d'affichage, glissement réel du pointeur, saisie invalide sans mutation de l'angle, trois méthodes et cas tabulaire non applicable, huit leçons, huit tours de chacun des deux jeux avec tirage synthétique déterministe, réponses erronées, meilleurs scores V0 conservés, absence de journal apprenant créé et de requête externe. Le point de glissement est rendu visible avant interaction, sans clic forcé. Ces preuves locales ne remplacent ni une revue pédagogique/accessibilité ni la qualification globale sur le SHA livré ou sa vérification en production. La page distincte du catalogue, les revues, le manifeste de publication et les producteurs S7 restent à livrer.

## cercle-catalogue

Les dix-huit définitions candidates couvrent la page distincte `catalogue/trigo-cercle/page.html` : quatre niveaux d'explication, visualisation, manipulation, dix exercices de placement, mission de la grande roue et lab. L'[inventaire](inventaire-pilote-cercle-catalogue-s6.json) lie chaque exercice à son ancre et à son ID historique `defi-N`. La fermeture HTML à la révision préparée conserve aussi les styles, scripts inline et hashes CSP ; la comparaison à l'annexe historique n'autorise que les métadonnées techniques ajoutées.

Le profil proposé `catalogue-circle-placement` référence les consignes, les angles préparés et le contrôleur de cette page. Son barème utilise l'écart arrondi en degrés, les seuils 5°/15°, les points 10/5/0 et le bonus de série existants. Il n'est pas assimilé au barème de l'application autonome. Le profil n'évalue pas les expressions `Math.PI` et ne produit aucun résultat apprenant. Les cibles S4 candidates réutilisent le placement d'un angle sur le cercle, sous réserve de revue.

Le moteur 1.1.1 utilise maintenant `legacyEventId`, avec le repli historique pour une unité non migrée. Les dix identités existantes sont conservées, sans changer les cibles, seuils ou retours. La fermeture préparée v1 reste archivée ; les dix-huit définitions candidates passent en version 2 et référencent la fermeture v2 au commit `09b40833`. La preuve de conservation borne explicitement le raccordement d'identité et le changement technique de version ; elle refuse une altération des consignes, du barème ou d'une autre règle. Le record `kermiclab:trigo-cercle:record` reste un agrégat exclu, et le self-test vide/inactif reste exclu.

Le test `tests/e2e/cercle-catalogue-pilote-s6.test.mjs` passe à 1 280 et 360 px, puis avec les dix défis inversés dans une fixture : manipulation clavier, dix cibles au pointeur, erreur et indice, essais, bonus, fin de mission, événements v1 de version 1.1.1, IDs conservés après inversion, record V0 et absence de requête externe. Le parent local autorisé effectue la poignée de main réelle. Les défis ne proposent actuellement que le pointeur pour placer la nacelle : une équivalence clavier n'est pas attestée ; le curseur de l'onglet application reste distinct. Les objets restent en `review`, sans attestation humaine. Mapping public S7, qualification globale CI, adoption, revues et publication restent requis.

## jeu-2048

Les dix-neuf candidats couvrent les règles, le plateau, la manipulation, les cinq guides/objectifs préparés (16, 32, 64, 128 et 2048), les cinq conseils de stratégie et leur lab. L'[inventaire 2048](inventaire-pilote-2048-s6.json) lie chaque objectif au grade réel et à son rang dans `NIVEAUX`. Le modèle et le contrôleur restent dans la fermeture HTML exacte, à la révision préparée `828ca7b6` ; seuls des identifiants techniques et hashes CSP ont été ajoutés depuis le relevé historique. Aucun exercice de questionnaire ni résultat de partie n'est inventé.

Les missions reprennent la condition `max(grille) >= cible` du rang sélectionné dans le contrôleur existant, avec la même manipulation de grille. Le moteur conserve les quatre directions, une fusion au plus par tuile et par coup, l'apparition d'une tuile après un déplacement effectif et la fin de partie quand aucun mouvement n'est possible. Le lecteur ne joue pas de partie et ne matérialise pas les tirages. Les ressources visent la fusion de tuiles ou la planification sur grille ; le lien éditorial avec les puissances n'est pas transformé automatiquement en preuve de compétence mathématique.

Les noms de grades, le déblocage, le record et la meilleure tuile restent des éléments du jeu, sans équivalence scolaire. La sauvegarde `kermiclab:2048` reste un agrégat V0 exclu ; aucun historique d'essais, événement ou maîtrise n'en est reconstruit. Les cinq missions signalent l'absence de MicroSkill diagnostique adopté ; elles ne sont pas des évaluations S7 prêtes à décider. Le self-test inactif reste exclu. Les objets restent en `review`, sans revue pédagogique/accessibilité attestée.

Le test `tests/e2e/2048-pilote-s6.test.mjs` passe localement à 1 280 et 360 px : cinq objectifs sélectionnables à partir d'une sauvegarde V0 synthétique, objectif 16 atteint par boutons, clavier et glissement réel, nouvelle partie, sauvegarde `debloque`/`record`/`meilleureTuile` conservée, absence de journal créé, de débordement et de requête externe. Le modèle est exécuté uniquement dans ce contexte de qualification pour choisir une commande ; seul le contrôle UI fait évoluer la partie affichée. Cet essai ne prétend pas avoir gagné les cinq objectifs ni prouver un déploiement. Les tests du moteur vérifient séparément les créations reproductibles, les directions, les fusions uniques, les coups nuls et les fins de partie. Qualification globale CI, méthodes/cibles S7, adoption, revue et publication restent à livrer.

## echecs-preparation

La page possède des ancres techniques sur les six grades, vingt leçons, trente-sept exercices et quatre énigmes distinctes. Les trente-sept clés originales `<lecon.id>/<index>` sont conservées en `legacyStorageId` ; elles ne sont ni tronquées ni converties en `legacyEventId`. Leur raccordement à la progression et sa preuve de conservation sont décrits dans le parcours ci-dessous.

Le profil préparé `chess-sequence` v1 vérifie les vingt-et-un exercices de coups et leurs références exactes dans une fermeture HTML proposée. Les contrôles statiques portent sur la forme FEN, les UCI, les listes acceptées, `but: mat`, les réponses adverses préparées (chaîne ou correspondance), les pièges, consignes, indices et explications. Les contrôleurs et méthodes de légalité/mat du moteur sont référencés ; aucun coup ni callback n'est exécuté par le lecteur. La présence de `but: mat` conserve la priorité du prédicat réel sur une éventuelle liste `accepte`, sans transformer un coup accepté en liste de tous les coups légaux.

Les tests ciblés du profil, du registre et du moteur de l'Académie passent (27 cas lors de sa préparation). Le moteur s'exécute seulement dans son contexte de qualification contrôlé ; cette preuve est séparée de la lecture S6 et ne vaut pas revue humaine. Les candidats canoniques du parcours, les quatre énigmes et la qualification navigateur sont décrits ci-dessous. Aucun résultat, essai ou état de maîtrise n'est créé à partir des sauvegardes.

## echecs-parcours

Les 85 candidats couvrent l'introduction, quatre sections de règles, l'échiquier, la partie libre, les vingt explications de leçon, les trente-sept exercices et leurs vingt activités guidées, ainsi que le lab composé. L'[inventaire](inventaire-pilote-echecs-s6.json) conserve le lien leçon/grade, les seize QCM et les vingt-et-une séquences de coups. Chaque activité guidée garde l'explication puis ses exercices dans l'ordre original ; aucune activité guidée n'est imbriquée dans une autre.

Le moteur commun utilise désormais `legacyStorageId`, avec repli sur l'ancienne clé pour les unités non migrées et refus des collisions. Les 37 clés et l'état V0 normalisé sont identiques avant/après, et les cartes restent attachées à leur exercice après inversion. Les six pages qui embarquent le module ont été reconstruites ; la preuve borne le changement à la résolution d'identité, à la garde de collision et à la version technique 1.1.2 des échecs. Les règles, récompenses, contenus et critères de coups/mat restent conservés. La préparation v1 des échecs reste archivée ; les candidats utilisent la fermeture v2 à `12446a6a`.

Les Notions de contexte sont choisies par leçon parmi les cibles adoptées : déplacement/contrôle des pièces, échec/mat/pat et tactiques. Les contextes de stratégie restent à relire ; aucune Notion n'est une cible diagnostique S7. Les 37 exercices signalent une dette de MicroSkill ou de Skill diagnostique justifié. Les statistiques, étoiles, cartes et XP historiques restent V0, sans reconstruction de tentatives.

Les quatre énigmes séparées complètent ce lot sous le profil distinct décrit ci-dessous. Les objets restent en `review`, sans attestation humaine. Qualification globale CI, cibles/méthodes S7, manifeste, adoption et publication restent à livrer.

## echecs-enigmes

Les quatre énigmes sont des exercices d'action `chess-mate-puzzle` v1, liés à leur FEN, au template réel de consigne, à l'indice, à l'explication et au contrôleur de mise en situation. Le contenu des templates est désormais décrit par le lecteur statique ; il ne se limite pas à un conteneur vide et aucun script inerte n'est exécuté. Le contrôle reste celui du moteur : coup légal puis mat, sans inventer une liste de coups gagnants ni des étapes de séquence.

La qualification distincte du moteur trouve un mat légal en un coup dans chacune des quatre positions préparées. Le lecteur ne fait pas ce calcul et ne produit pas de résultat apprenant. Ces quatre exercices portent toujours une dette de cible diagnostique S7 ; la Notion reste un contexte. Le lab passe en version 2 pour les inclure. L'inventaire des échecs contient désormais 89 définitions, dont 41 exercices (16 QCM, 21 séquences et quatre énigmes). Le profil ajouté par D6-P9 reste proposé, avec adoption et qualification publique requises.

Les 19 tests navigateur des fichiers `echecs.test.mjs` et `echecs-pilote-s6.test.mjs` passent localement : partie libre, clavier/toucher, promotion, quatre mats, leçons, réponses adverses différées, révisions et sauvegardes. Les deux nouveaux cas à 1 280 et 360 px inversent les exercices de la première leçon : la carte `valeurs/1` suit son exercice de coups, sa boîte évolue de 2 à 3, le QCM conserve `valeurs/0`, puis l'état V0 reste identique après rechargement. Aucun journal S7 n'est créé ni aucune requête externe émise. Cette preuve de compatibilité ne transforme pas les statistiques V0 en traces S7 et ne vaut pas déploiement public.

## Sources actualisées sur main

La synchronisation avec `fe32052b` reprend la révision du défi Pythagore, la correction grammaticale de la question sur la multiplication cellulaire et les jalons du lab solaire. Les ancres et les identités historiques restent stables. Douze définitions passent à la version 2 à la suite d'un changement de source ou de la révision d'un composant. Les inventaires pointent vers ces versions.

Le contrôle de conservation compare les annotations aux sources actualisées de `main`. Les trois sources ont aussi évolué depuis l'annexe historique figée. L'export historique de leurs unités exige un rapprochement et une justification explicites qui restent à traiter dans la PR de livraison groupée.

## Reste avant livraison du pilote

La qualification globale doit être complétée. Les cibles diagnostiques manquantes restent explicites pour les jeux, certaines questions JSON et le lab solaire. Les Notions sont des contextes, pas des preuves de maîtrise. Les anciennes sauvegardes restent V0 et les variantes éventuelles doivent être inventoriées sans fabriquer de contenu.

L'[audit initial des dépendances](dependances-pilote-s6.proposition.json), la [fermeture des 28 modules](fermeture-cercle-s6.proposition.json) et l'ADR 0044 restent conservés. Les lecteurs et profils proposés sont implémentés pour les candidats, sans autorisation de publication avant adoption. Les limites visuelles, l'accessibilité et WebGL restent à relire ; un test de source ne remplace pas ces attestations.

Le manifeste/export, le mapping public, l'idempotence, la qualification globale CI, les revues humaines, l'adoption des compléments et les preuves de production restent requis. La migration du pilote ne suffit pas à couvrir le corpus public complet demandé pour S7-C/D.

English summary: 314 review candidates cover seven JSON topics, the solar lab, both circle applications, 2048 and the chess Academy/game/puzzle resources. Exact archives, frozen adapters and legacy identities are preserved. Diagnostic targets, public integration, human reviews and production qualification remain unfinished.
