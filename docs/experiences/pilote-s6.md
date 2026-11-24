# Pilote S6 — migration en cours

Suite de #426 fusionnée ; suivi #384 et dépendance d'intégration S7 #427. Les unités de ce lot sont des **candidates review**, pas des contenus validés pédagogiquement. Aucun champ de relecture humaine n'est renseigné par l'agent. Le manifeste/export du pilote complet reste à préparer.

Les sept fiches JSON du pilote contiennent 116 définitions, dont 56 exercices. Le lab solaire ajoute 46 définitions candidates et ses cinq questions actives. Le cercle, 2048 et les échecs restent à compléter avant qualification du pilote. L'[inventaire JSON](inventaire-pilote-json-s6.json) et l'[inventaire solaire](inventaire-pilote-solaire-s6.json) listent les unités et limites préparées ; ils ne prouvent pas une couverture complète du pilote.

Les textes, corrections, aides et ordre sont conservés. Seuls `experienceId` et les anciens IDs `legacyEventId` sont ajoutés ; la preuve compare la structure initiale sans masquer un changement de question/réponse ou de règle. Une ancre est persistée et ne doit pas être recalculée après édition/déplacement. Les sélecteurs de champs nommés (paragraphes, aRetenir, histoire, conclusion, feedback) ne sont pas des indices de tableau. L'ordre de composition reste celui des sources.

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

## Sources manuelles — travail restant

Les huit leçons du cercle autonome disposent maintenant d'ancres persistantes, avec preuve de conservation de leurs textes, paramètres et prédicats. Leurs exercices ne sont pas encore des définitions publiables : le contrat de profil et la fermeture préparée exacte restent à brancher. La version technique du cercle est passée à 1.4.1 selon AGENTS.md ; le livrable et l'archive courante ont été régénérés par le script existant, sans changement de contenu pédagogique. Le snapshot historique à `6f121846` reste distinct de cette préparation annotée.

La page du catalogue du cercle et l'application autonome utilisent des dispositifs distincts. Les leçons et défis paramétriques de `src/pedagogy/` dépendent aussi de données/mathématiques importées : la fermeture de ces dépendances doit être documentée avant publication, sans exécuter les sources dans l'adaptateur. Les jeux ont actuellement des cibles de Notion, sans MicroSkills diagnostiques suffisantes ; le lab a aussi des questions hors des trois MicroSkills adoptées. Des compléments de cibles et de critères restent à préparer/faire adopter pour S7.

L'[audit statique de dépendances](dependances-pilote-s6.proposition.json) établit les six modules préparés du cercle à la révision figée, y compris les quatre imports `core/` absents de l'annexe actuelle. Quatre tests vérifient les changements transitifs, les cycles, les refus et les sources réelles. L'ADR 0044 expose l'extension proposée ; le lecteur n'est pas élargi avant adoption et cette preuve ne remplace pas la parité du moteur paramétrique.

Le lot complet doit également vérifier les IDs d'événements et clés historiques réellement utilisés, les variantes s'il y en a, les ressources inactives explicitement exclues, les avertissements d'accessibilité et les limites WebGL. Il ne doit ni inventer une réponse fixe pour un générateur, ni déclarer un agrégat de progression comme tentative S7. Le build, le manifeste, le mapping, les tests navigateur et la revue humaine restent requis avant livraison du pilote.

English summary: seven JSON pilot topics are prepared as review candidates with preserved content and explicit target gaps. Manual sources, dependency closure, publication and runtime qualification remain unfinished.
