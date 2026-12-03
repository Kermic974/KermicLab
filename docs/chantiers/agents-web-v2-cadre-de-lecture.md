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
