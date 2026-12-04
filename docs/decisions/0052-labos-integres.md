# ADR 0052 — Laboratoires intégrés et import HTML

**Statut** — proposé.

Les labos publiés utilisent quatre familles d’interactions. Le cercle, le ciel et les atomes permettent d’explorer un modèle. La physique quantique, le marché et le titrage associent manipulation et vérification. Le business plan fait comparer des scénarios. « À petits pas » suit des actions et des séances sur l’appareil. Les moteurs partagent un titre et un contexte, des commandes de manipulation, un retour observable et des objectifs courts dont le résultat peut être confirmé par le moteur.

## Catalogue et navigation

`referentiel/ressources/labs.json` fournit les routes autonomes, les catégories, les titres, les notions associées et les identifiants de défi des labos versionnés. Le build en dérive le catalogue, les artefacts HTML et les données du Tuteur Labs. Le graphe typé lit le même inventaire pour les relations `PRACTICES`. Les routes V4 et V5 du titrage et l’ancien lanceur redirigent vers les nouvelles adresses.

L’écran `#labs` regroupe les cartes par catégorie. `#labs/<id>` ouvre une simulation dans la page, sous la navigation de KermicLab. Le cercle accepte `?mode=learn` et `?mode=play`. Le business plan accepte `?activite=<id>`. Les liens du catalogue, des notions et des trophées utilisent cette adresse. Les URL autonomes des simulations restent accessibles directement.

## Défis et profil

Un labo signale une réussite par `window.KermicLabLabo?.reussir("identifiant-du-defi")`. Par exemple, Atomes émet un signal quand le nombre de neutrons change à nombre de protons constant. La page hôte vérifie le cadre actif, l’origine du message et le jalon déclaré. Chaque défi donne une étoile. L’ensemble des défis valide le badge de mission.

Le profil conserve les identifiants des jalons dans `kermiclab:trophees`, sous `lab-<id>`. Le stockage suit le choix de mémoire du profil. L’export des données et la synchronisation chiffrée existante du compte incluent ces trophées. Les réponses aux défis, les saisies des simulations et les tâches personnelles d’« À petits pas » restent dans leur contexte d’origine. La page du système solaire reprend les jalons déjà acquis dans son stockage local historique.

## Intégrer un laboratoire depuis le back-office

1. Dans **Laboratoires**, renseigner le titre, l’identifiant d’adresse, le résumé et la catégorie.
2. Joindre un document HTML UTF-8 autonome de 512 Kio maximum. Embarquer les styles, scripts et ressources dans le fichier. Utiliser des ancres pour la navigation interne et prévoir une mise en page étroite ainsi que des commandes clavier.
3. Renseigner une question, trois choix et la bonne réponse. Ce défi est évalué dans KermicLab. Le document fourni peut utiliser ses propres interactions.
4. Importer en brouillon, ouvrir l’aperçu et vérifier les commandes, puis publier. Le retrait enlève la carte du catalogue. Pour remplacer un fichier, retirer sa publication, réimporter avec le même identifiant et publier le nouveau brouillon.

Le Worker analyse le document avec parse5. Il contrôle les ressources, puis prépare les métadonnées, le viewport et les empreintes des scripts intégrés. Le fichier est servi dans un cadre à origine opaque avec une politique CSP qui limite les ressources aux données intégrées et bloque les connexions réseau. Le Worker conserve le HTML, le défi et son état de publication dans D1. L’aperçu utilise un identifiant de révision aléatoire remis par le back-office. Le catalogue public expose les fiches publiées. Le journal conserve l’action et l’identifiant du labo.

## Recette

Le test navigateur couvre les catégories, la navigation et la reprise sur écran étroit, le cycle d’import et une réponse réussie. La recette compte local transfère une étoile entre deux appareils par la synchronisation chiffrée. Les tests Worker couvrent la migration, les refus d’import et le retrait. Le déploiement applique automatiquement la migration D1 avec le Worker. En cas de retour arrière, le site et le Worker précédents peuvent fonctionner avec la table déjà créée.
