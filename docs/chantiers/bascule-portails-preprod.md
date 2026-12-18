# Préparer une bascule réversible des portails

Cette étape concerne le bundle protégé de recette/préproduction, pas le site public. Elle est indépendante du correctif d’hôte #524.

| Adresse | Par défaut (ou `PORTAIL_ACTIF=historique`) | `PORTAIL_ACTIF=refonte` |
| --- | --- | --- |
| `/` | Accueil historique | Accueil refondu |
| `/old` | Accueil historique | Accueil historique |
| `/new` | Redirection temporaire vers `/maquette-parcours` | Redirection temporaire vers `/` |
| Liens existants | Inchangés | Inchangés |

Les deux alias sont des entrées, pas des préfixes : aucun chemin interne, appel API, cookie ou compte n'est déplacé. Les alias sont servis après Access, dans les mêmes conditions d'accès que la racine. Une configuration manquante ou inconnue conserve l'ancien accueil. Aucun changement de données, de liaison ni de domaine.

## Recette et promotion

1. Sur le Worker protégé de préprod, ajouter cette version en conservant toutes ses liaisons et le paramètre de mode absent ou fixé à `historique`. Contrôler les trois entrées, le refus sans session Access et la navigation avec un compte existant.
2. En préprod uniquement, essayer `PORTAIL_ACTIF=refonte`, vérifier les liens directs, la connexion et les ressources des deux portails, puis repasser à `historique` pour valider le retour arrière.
3. La production publique n'utilise pas ce bundle de démo. Avant de reproduire la bascule en production, installer le même contrat de routage sur l'entrée publique avec une version de la refonte approuvée pour la production et sans les routes ni les comptes de recette. Vérifier la connexion et les URL déjà diffusées. Activer uniquement après validation du propriétaire.
