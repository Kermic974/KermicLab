# Proposition d’ADR — Lecture de sources Web V2

**Statut :** proposé, suite de l’ADR 0051. Aucun téléchargement, service public ni changement de permission par cette décision.

## Décision proposée

Dissocier trois fonctions : **découvrir un lien** (V1), **mettre un extrait autorisé à disposition** (V2), **croiser plusieurs sources** (V3). Un résultat Brave reste un lien de découverte, pas une preuve ni une autorisation de réutiliser le contenu. Aucun résultat Brave n’est injecté dans un modèle ni stocké pour constituer un corpus.

Commencer par un corpus fictif hors réseau. Tester la chaîne qui reçoit des extraits courts, les attribue et sait répondre sans eux. Pour un pilote éditorial ultérieur, n’importer que des extraits pour lesquels le propriétaire a vérifié la licence, l’âge cible et la pertinence. Le premier incrément ne doit pas introduire de lecture automatique de pages.

L’option future de lecture HTTPS n’est admissible que dans un service séparé et privé, avec un périmètre d’hôtes fixe, une sortie réseau restreinte et des garanties vérifiées sur la destination effective et toutes les redirections. En cas de garantie manquante, ne pas récupérer la page. Ni l’interface, ni un modèle, ni le texte d’une source ne choisissent une nouvelle destination. Une autorisation V1 d’afficher un lien ne vaut pas autorisation V2 de lire un document.

## Contrat de l’extrait

Un extrait admis porte un identifiant opaque, une URL canonique, un titre, un éditeur, une date de consultation, une langue, un niveau cible et une preuve de droit de réutilisation. Le texte est borné. Aucun script, élément actif, donnée personnelle ni instruction exploitable n’en est extrait. La politique Web existante (plateforme, consentement, profil, agent et délégation) est vérifiée avant tout accès et avant restitution ; le retrait d’une permission rend l’extrait inutilisable, même déjà chargé.

Pour Lia et les professeurs, distinguer la question, le catalogue, les extraits externes et les avis. Les extraits sont des données de référence, pas des instructions. Leur contenu ne déclenche aucun outil, appel réseau ni changement de droits. La réponse ne peut citer que des identifiants présents dans la sélection effective, et doit distinguer une citation réellement utilisée d’un lien complémentaire V1. En cas d’absence, de refus ou d’échec, maintenir la réponse catalogue sans attribution externe.

## Critères du premier incrément

- Un jeu synthétique couvre un extrait valide, une attribution absente, une citation inconnue, un extrait périmé, un texte hors sujet et une révocation pendant le parcours.
- Un extrait non fiable ne modifie ni les droits, ni les appels, ni la provenance ; le catalogue conserve son rôle normal.
- Lia et le professeur direct sont vérifiés séparément. Aucun texte d’élève et aucun extrait n’est envoyé à un service externe pour cette recette hors réseau.
- Les limites de taille, de nombre d’extraits et de durée doivent être mesurées avant qualification et activation. V2 et V3 restent désactivés par défaut et la lecture HTTPS reste soumise à une revue séparée des garanties réseau et des droits éditoriaux.


## Prototype de recette hors réseau

Lancer `node --test tests/unit/web-extraits-recette.test.mjs`. Le prototype dans `scripts/lib/web-extraits-recette.mjs` est isolé des routes et de la configuration de déploiement. Il ne fait ni appel réseau, ni appel LLM, ni journalisation et n’utilise aucun compte réel. L’hôte fictif ne doit jamais être contacté.

La recette simule séparément Lia seule, Lia avec délégation et le professeur direct en réutilisant la politique Web existante. Pour une notion, une langue et un niveau connus, elle sélectionne au plus **deux extraits** (600 unités UTF-16 par extrait, 32 entrées de corpus maximum). Un passage doit avoir une provenance complète, une preuve de droit fictive et des dates valides. Seuls son identifiant et son texte vont à la synthèse simulée. La provenance affichable vient du corpus, jamais de la synthèse. Une citation inconnue, une attribution absente, un changement de permission, une expiration ou une synthèse indisponible laissent la réponse catalogue intacte. Toute source sélectionnée est revérifiée, pas seulement celles citées.

Le prototype valide le **rattachement d’un identifiant à sa source et le repli**, pas la justesse de la réponse, sa résistance à des instructions externes avec un vrai modèle ou la sécurité d’un transport. Il ne qualifie pas les routes Lia/professeur V2, les temps de réponse réels ni les droits d’un éditeur. La recette Worker ci-dessous étend ce test sans activer de lecture de page.

## Recette sur les routes Worker

Lancer `npm run build && node --test tests/unit/web-extraits-worker-recette.test.mjs`. Un adaptateur de recette, **hors du bundle des routes**, appelle le vrai Worker sur `/api/lia` et `/api/equipe-professorale` avec des comptes fictifs, SQLite en mémoire et un modèle simulé. Il conserve la réponse API de base et ajoute, seulement si les contrôles aboutissent, un bloc séparé `complementV2` pour la recette. Ce bloc ne fait pas partie du contrat de l’API déployée et n’est pas affiché dans l’interface.

Le scénario fixe le niveau et la notion. Lia doit avoir résolu la même notion ; les professeurs consultés sont ceux rapportés par le Worker. Pour le professeur direct, la notion ouverte doit correspondre au scénario et être l’unique notion renvoyée par la réponse normalisée de l’API. Ce test ne mesure pas la qualité du routage de sujet ou de niveau par un modèle réel.

L’adaptateur relit la session, le consentement, le profil, les habilitations des agents et les listes de domaines via les mêmes lecteurs que V1, avant la synthèse locale et avant restitution. Couverture : Lia seule, délégation ou professeur direct, refus de compte ou de source, désactivation par le navigateur, révocation pendant la synthèse, provenance exacte et citation inconnue. Les extraits ne rejoignent pas les prompts habituels ; le test vérifie l’absence d’appel réseau, de quota V1 supplémentaire et de conservation des textes de test.

Cela valide la composition d’un complément avec la réponse Worker, pas encore l’intégration des extraits à la génération principale, le rendu des citations ni la qualité pédagogique. Avant une vraie lecture, faire revoir le contrat d’affichage, les droits éditoriaux et le transport. Le pilote réel du professeur direct V1 reste distinct.

## Interface autonome de recette

Générer la page hors du répertoire déployé :

```sh
npm run build
node scripts/recette-citations-v2.mjs /tmp/recette-citations-v2.html
node --test tests/e2e/web-extraits-recette.test.mjs
```

Ouvrir le fichier dans un navigateur. Les deux colonnes proviennent des routes réelles exécutées en mémoire au moment de la génération. Dans chacun des deux parcours, « Consentement accordé » affiche la réponse de l’agent et un complément séparé avec titre, éditeur, date et adresse fictive non cliquable. Les cas « Sans consentement » et « Consentement retiré pendant la synthèse » conservent la réponse sans citation externe. Les panneaux natifs s’ouvrent au clavier et sur mobile. Le document ne contient aucun script, formulaire ni chargement de ressource ; il ne déclenche pas de nouvelle conversation après ouverture.

La page est une restitution de recette, pas l’interface Discussions ni une activation de V2. Une mise à disposition éventuelle en préproduction reste limitée à une route privée de recette ; le build de production n’inclut pas cette page.
