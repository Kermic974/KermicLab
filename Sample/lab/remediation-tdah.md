# À petits pas — Organisation et attention

Version 2.4.7, 9 décembre 2026. Labo destiné aux adultes, préparé pour /labs/remediation-tdah/.

Application HTML autonome adaptée du plan de remédiation cognitive TDAH adulte fourni par le propriétaire. La source PDF personnelle n’est pas publiée. Aucun diagnostic, score clinique ni promesse de traitement. Les points et badges reconnaissent l’utilisation de l’outil.

## Tableau de bord et navigation

L’accueil propose une action immédiate : reprendre la dernière tâche, choisir une tâche ou en créer une. Le chemin Le plan → Aujourd’hui → Agir → Bilan est visible sur téléphone et PC. L’accueil allégé affiche deux jauges : priorités terminées et mini-étapes cochées sur les priorités du jour. Les jauges sans données restent masquées. La barre conserve les cinq entrées sur une seule rangée ; les espaces secondaires sont accessibles par le menu ⋯ (« Autres espaces »). Aucun parcours n’est imposé. En pré-prod, le lien `?demo=1` ouvre un exemple prérempli : huit tâches, trois priorités du jour, des tâches terminées sur plusieurs jours, un point de reprise et cinq bilans. Ce lien utilise un stockage de démonstration distinct ; il ne charge rien en production.

## Le Plan

La méthode est présentée en quatre gestes, accessibles directement : déposer, choisir, agir et faire le point. Un repère personnalisé propose le prochain pas enregistré ou l’ouverture d’Aujourd’hui. Les sept repères, la progression et les informations de confidentialité restent disponibles dans la même page. Le lien `#le-plan` ouvre directement cette vue.

## Parcours

Le plan, dépôt des tâches, classement par énergie, trois priorités maximum, mini-étapes, initiation de cinq minutes, cycles 25/5 avec pause longue après trois cycles, aide au blocage, bilan du soir, choix de demain, mises en situation fictives et progression sur quatorze jours. Profil facultatif et objectif adaptable à l’énergie déclarée. La pause longue de quinze minutes est un réglage proposé, sa durée n’est pas fixée dans le plan.

## Temps par tâche

La version figure dans l’en-tête du labo. La date et l’heure de la dernière écriture locale réussie s’affichent sous le message de sauvegarde et restent inchangées en cas de rechargement sans modification. Le champ « Temps consacré à cette tâche (minutes) » permet de saisir ou corriger un cumul. Le minuteur local crédite la tâche ouverte au démarrage lors d’une pause, d’un changement de tâche ou à la fin du cycle ; les modes de pause n’ajoutent rien. Le total est stocké avec la tâche et les anciennes tâches sans durée restent utilisables.

## Export PDF anonymisé

L’export résume les dix vues en deux pages. Seuls des agrégats par tranches sont générés ; aucun nom, texte libre, titre, catégorie personnelle, identifiant ni date précise ne figure dans le PDF ou ses métadonnées. Le fichier est créé localement, sans IA et sans envoi réseau. L’export de sauvegarde JSON est distinct et contient les données saisies.

## Données et progression

Depuis Aujourd’hui, Vider la tête ou Classer, l’assistant local propose des tâches selon l’énergie déclarée. Chaque suggestion affiche la prochaine mini-étape enregistrée, quand il y en a une. On peut choisir ou retirer une priorité, modifier le titre et l’énergie, ouvrir les mini-étapes ou démarrer cinq minutes. Les suggestions se calculent dans le navigateur. Seules les actions validées modifient les tâches.

Stockage local uniquement (clé petits-pas-v1), sans compte ni réseau. Les tâches, ressentis et bilans peuvent contenir des informations privées : ne pas en saisir sur un appareil partagé. Export JSON et import de sauvegardes de la version autonome ; effacement local disponible. Le passage du fichier local au site nécessite un export/import volontaire. Aucun profil réel ni sauvegarde utilisateur n’est versionné.

Points attribués une fois par identifiant de tâche ou d’étape, même après réouverture. Les points acquis restent conservés après suppression. Les quêtes quotidiennes et séances terminées apportent des points supplémentaires ; chaque niveau représente 100 points. Les étoiles dépensées n’abaissent pas le niveau. Pas de série punitive. Les trophées restent dans le labo.

## Publication et contrôle

La liste LABS_PUBLIES de scripts/build.mjs copie la page dans dist/labs/remediation-tdah/index.html. La carte Labs est traduite en français et en anglais ; le labo est en français. Métadonnées KermicLab et CSP à hashes, aucune ressource externe. La page est ajoutée à check:pages.

Avant fusion : CI verte et validation du propriétaire conformément à AGENTS.md, avec relecture du contenu destiné aux adultes.

## Ergonomie V1.0.1

Navigation en grille adaptative, étapes principales pleine largeur sur mobile, cibles tactiles de 48 px de hauteur, champs pleine largeur, focus contrasté et respect du mouvement réduit. Stockage et moteur inchangés. La recette Playwright couvre 320, 375, 390, 430, 768 et 1280 px ; VoiceOver et validation humaine restent à effectuer.

## Assistance contextuelle V2.2

Le petit pas utilise les tâches et priorités enregistrées, l’énergie déclarée et le temps disponible. L’ouverture d’une suggestion prépare le minuteur sans le lancer. La décharge mentale propose un tri à corriger ou annuler avant sauvegarde. Les tâches retenues rejoignent la pochette existante. Les autres entrées restent dans la même sauvegarde locale. On peut mémoriser puis oublier un point de reprise.

Le build embarque deux repères publics, issus des notions « Résoudre des problèmes à plusieurs étapes » et « Algorithmes et programmation ». Les profils Haiku et Opus sont des réglages préparatoires de la #449. Les suggestions V2.2 suivent des règles locales.

## Références partagées et rebonds

Huit micro-skills transversaux sont déclarés dans `referentiel/objets/remediation-tdah/`, au statut éditorial `draft` (proposés à la relecture, pas des acquis d’un utilisateur). Ils sont enseignés dans le sens d’une pratique guidée par `notion.transversal.organisation-et-attention` et contribuent à `skill.transversal.organiser-et-ajuster-son-action`. Les relations `relatedTo` indiquent une proximité ou un transfert de méthode, jamais une équivalence ni une validation automatique des compétences disciplinaires.

<a id="externaliser"></a>

### externaliser — Externaliser les tâches et les pensées

Référence : `microskill.transversal.externaliser-les-taches-et-les-pensees`.

Noter les tâches et les idées dans un support unique.

À retenir : Dépose ce qui occupe ton esprit dans la pochette. Une pensée qui arrive pendant le travail peut être notée, puis laissée de côté pour revenir à l’action.

<a id="prioriser"></a>

### prioriser — Choisir des priorités selon son énergie

Référence : `microskill.transversal.prioriser-selon-son-energie`.

Observer son énergie et limiter les priorités de la journée.

À retenir : Classe les tâches de la plus énergivore à la moins énergivore. Choisis trois priorités au maximum ; avec peu d’énergie, une mini-étape peut suffire.

<a id="decomposer"></a>

### decomposer — Découper une tâche en actions simples

Référence : `microskill.transversal.decomposer-une-tache-en-actions-simples`.

Transformer une tâche large en mini-étapes ordonnées et cochables.

À retenir : Une case correspond à une action simple : ouvrir le document, écrire le titre, sortir le dossier. Si la tâche reste trop grosse, redécoupe la prochaine étape.

<a id="commencer"></a>

### commencer — Initier une première petite action

Référence : `microskill.transversal.initier-une-premiere-petite-action`.

Commencer par un geste limité, avec le droit de s’arrêter.

À retenir : Dis-toi : « Je fais seulement la première petite étape. » Lance cinq minutes si cela t’aide. Après ces cinq minutes, tu as le droit d’arrêter.

<a id="recentrer"></a>

### recentrer — Revenir à la tâche après une distraction

Référence : `microskill.transversal.revenir-a-la-tache-apres-une-distraction`.

Préparer un espace monotâche et retrouver le fil de l’action.

À retenir : Garde un seul dossier ouvert, ferme les mails et écarte le téléphone. Si une autre pensée arrive, note-la puis reviens à la tâche.

<a id="recuperer"></a>

### recuperer — Alterner effort et récupération

Référence : `microskill.transversal.alterner-effort-et-recuperation`.

Utiliser les pauses comme repères pour reprendre l’action.

À retenir : Le plan propose vingt-cinq minutes de travail puis cinq minutes de pause. Après trois cycles, prends une pause plus longue. Se lever, boire, bouger ou regarder au loin peut marquer cette coupure.

<a id="ajuster"></a>

### ajuster — Identifier un blocage et ajuster son prochain pas

Référence : `microskill.transversal.identifier-un-blocage-et-ajuster-son-action`.

Nommer un ressenti ou un obstacle pour choisir une réponse concrète.

À retenir : Fatigue : une pause courte. Tâche floue : faire juste le plan. Perfectionnisme : une version imparfaite. Tâche trop grosse : des étapes plus petites. Parle-toi avec bienveillance.

<a id="preparer"></a>

### preparer — Reconnaître ses avancées et préparer la reprise

Référence : `microskill.transversal.faire-un-bilan-et-preparer-la-reprise`.

Faire un bilan simple puis choisir une première tâche pour demain.

À retenir : Coche ce qui est fait et félicite-toi, même pour une petite avancée. Choisis une seule tâche en premier demain. Les jours moyens comptent ; la régularité prime sur la perfection.

### Notions connexes du catalogue

| Notion | Référence partagée | Source du mémo |
|---|---|---|
| problemes-a-etapes-cm | `notion.mathematiques.problemes-a-etapes-cm` | `catalogue/problemes-a-etapes-cm/contenu.json` |
| ecrire-et-reecrire-c4 | `notion.francais.ecrire-et-reecrire-c4` | `catalogue/ecrire-et-reecrire-c4/contenu.json` |
| eps-endurance-et-sante-c4 | `notion.eps.eps-endurance-et-sante-c4` | `catalogue/eps-endurance-et-sante-c4/contenu.json` |
| algorithmes-programmation-cm | `notion.mathematiques.algorithmes-programmation-cm` | `catalogue/algorithmes-programmation-cm/contenu.json` |
| temps | `notion.philosophie.temps` | `catalogue/temps/contenu.json` |
| conception-et-prototypage-c4 | `notion.technologie.conception-et-prototypage-c4` | `catalogue/conception-et-prototypage-c4/contenu.json` |

La table de correspondance est `Sample/lab/remediation-tdah-microskills.json`. Le build résout les identifiants des objets partagés et extrait les vrais champs `niveaux[].aRetenir` du catalogue ; il les embarque dans la page HTML pour une lecture hors ligne. Aucun intitulé ni extrait du catalogue n’est recopié manuellement dans le code de l’interface. Les liens vers la lecture complète ouvrent la route publiée du Worker, uniquement sur clic.

Les gestes observés sont enregistrés localement sous forme de date et de catégorie, sans texte de tâche ni de ressenti supplémentaire. « Pratiqué aujourd’hui » signifie qu’un geste a été observé dans le labo depuis l’ajout de ce suivi ; cela ne mesure ni la maîtrise, ni une évolution clinique. Lire un mémo n’ajoute pas de points. Les anciens exports restent importables.

## Navigation directe V2.4

Aujourd’hui affiche une action principale : reprendre la tâche en cours ou en choisir une, sans priorité imposée. La création ouvre la fiche immédiatement. La fiche conserve le module Mon espace monotâche et son minuteur facultatif, un geste pour réduire la prochaine action, la pause avec point de reprise et un bilan facultatif rattaché à la tâche. Reprendre ne démarre pas le minuteur.

Sur les aperçus du projet Cloudflare Pages, le jeu de démonstration est explicite et séparé du stockage normal. Les exports et imports de données y sont désactivés ; pas de compte, d’IA ni de synchronisation ajoutés. Vérifier créer → mini-étape → pause → reprise → fin → bilan et la réouverture d’une ancienne sauvegarde sur la version normale.
