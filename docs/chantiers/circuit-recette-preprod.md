# Circuit de livraison recette → pré-prod

## Premier lot : preuve du même candidat, sans mutation Cloudflare

Le workflow **Candidat recette et pré-prod** s'exécute depuis `main` après une CI de PR interne réussie. Il ne consulte que les métadonnées GitHub : PR encore ouverte, tête exacte, job du workflow `ci.yml` vert et artefact `build` unique, non expiré, avec son empreinte. Il n'exécute pas la branche de PR, n'extrait aucun zip non fiable et ne reçoit aucun secret Cloudflare. Les forks, les PR sans association vérifiable et les artefacts expirés sont refusés.

La commande **Run workflow** avec numéro de PR, run CI et empreinte retenue en recette refait les mêmes contrôles pour la pré-prod. C'est pour l'instant un contrôle de promotion **à blanc**, pas un bouton de déploiement. Le reçu JSON permet de retrouver le build qui a été validé ; si la tête évolue après ce contrôle, il faut repartir sur son nouveau run. L'artefact de CI tient sept jours.

**Pilote initial : #536**, run 48476225530, commit `1d683b64f290a4f3882cbfd3f60a3c849dbaa4c0`, artefact 16368648184, `sha256:89a09d67f8ae09f999bc3017915b820c1f276fcfabd5cf8689b3d91388202232`. Les contrôles GitHub sont verts ; ceci ne vaut pas validation de la bascule réelle. Revérifier la tête du pilote et l'empreinte avant toute publication.

## Lot d'activation, à valider séparément

1. Définir un hôte d'aperçu recette privé avec Cloudflare Access et stockage exclusivement de test. Ne pas modifier le Worker recette partagé ni réutiliser le déclencheur spécifique à #531.
2. Préparer en job sans secret un module complet : même artefact applicatif et enveloppe de test versionnée. Le générateur actuel embarque le domaine dans `config.json` : externaliser cette valeur pour ne pas reconstruire l'application à la promotion. Comparer les empreintes des fichiers réellement servis, pas seulement la version du labo.
3. Déployer l'aperçu avec un environnement GitHub réservé à ce seul Worker, un compte ou jeton isolé de la production et un lanceur de publication de confiance. Ne pas transmettre de secrets Cloudflare à un script de PR. Autoriser des cibles nommées, vérifier contrat Access, liaisons D1, services et sandbox de paiement avant l'envoi. Aucune migration implicite.
4. Promouvoir sur un environnement GitHub distinct, après approbation et succès des tests connectés de l'aperçu. Vérifier de nouveau tête, empreinte et cible ; téléverser une version inactive, contrôler la version reçue, conserver l'ID actif pour retour arrière, puis basculer le trafic de pré-prod uniquement. Ne pas rebâtir les fichiers validés. Jouer un aller-retour Classique–Nouvelle avec le même compte QA, puis vérifier un petit pas après rechargement.
5. Le workflow `CI/CD` de production, la recette partagée, les bases et les déclencheurs Cloudflare existants ne sont pas modifiés dans cette PR.

Le premier lot ne certifie pas l'accès en pré-prod et ne rend pas les téléchargements automatiques avant fusion. Les critères de fin du chantier sont : aperçu privé effectivement publié, promotion sur clic du même artefact, batteries connectées vertes, retour arrière testé, aucun impact prod.
