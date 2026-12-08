# Landing pages KermicLab

Mini-site statique indépendant de l’application. Les personnes, histoires et chiffres pédagogiques sont fictifs. Les visuels sont des illustrations éditoriales et non des captures de comptes.

## Carte et maintenance

| Fichiers | Rôle |
| --- | --- |
| `index.html` | Accueil, choix du profil, quatre repères et présentation des guides |
| `profil-*.html` | Six parcours dédiés : Parent, Élève, Enseignant, Parent et enseignant, Solo et Établissement |
| `repere-*.html`, `repere-profil.js` | Quatre repères ; scénario générique sans profil et histoires adaptées au profil choisi |
| `histoires.html`, `histoires.css` | Planches BD, destination provisoire des cartes vidéo de la vitrine et des profils Élève/Solo |
| `offres.html`, `offres-cycle.js`, `offres-profils.js` | Comparatif court et détails repliés, trois périodes et un CTA selon le profil |
| `bien-demarrer.html`, `bien-demarrer.js` | Récapitulatif du choix et lien vers Mon Compte ; aucun choix n’est transmis au site, aucun achat n’est lancé |
| `confirmation.html` | Aperçu non relié au tunnel ; aucun envoi d’email |
| [`guides/`](guides/README.md) | Sept livres blancs illustrés, sources et correspondance de campagne. Non copiés dans le site déployable |

- Préserver les liens relatifs au dossier, la navigation clavier, le rendu mobile et les fragments utilisés. Le profil passe par une liste fermée dans l’URL, sans stockage ni suivi. Le contexte personnalisé reste une aide à la lecture, pas une décision de souscription.
- Pour chaque nouveau fichier du mini-site à déployer, compléter la liste explicite dans `scripts/lib/landing-pages.mjs`. Ne pas ajouter les documents de travail, captures, PDF de campagne ou paramètres propres à un environnement à cette liste.
- Avant publication, valider les tarifs, le plan de lecture des quotas et le lien Mon Compte. L’offre Établissement renvoie à une prise de rendez-vous en clair, sans formulaire tiers embarqué.
- Les champs de qualification sont une maquette désactivée sans balise `form`, sans endpoint ni JS d’envoi. Ne pas réintroduire l’ancien lien configurable vers un formulaire externe. Ouvrir les inscriptions dans un lot distinct : endpoint KermicLab vérifié, validation serveur, accès adulte, consentement distinct du marketing, confirmation avant envoi du guide, pas de données nominatives d’élèves.

## Vérifier et déployer ultérieurement

1. Lancer `node --test tests/unit/landing-pages.test.mjs`. Pour prévisualiser le dépôt de travail, lancer `python3 -m http.server 4173` à sa racine et ouvrir `http://localhost:4173/LandingPages/`. Ne pas exposer ce serveur : il sert aussi les fichiers du dépôt.
2. Contrôler les entrées par profil et par repère, le prix annuel Parent et le rappel sur « Bien démarrer ». Vérifier l’URL Mon Compte sans valider le formulaire public.
3. Le build normal ignore `LandingPages/`. Pour une prévisualisation protégée et autorisée, lancer `KERMICLAB_PUBLISH_LANDING_PAGES=1 npm run build` et déployer uniquement `dist/`. Les pages restent en `noindex,nofollow` et hors sitemap ; ces directives ne protègent pas l’accès.
4. Retour arrière : retirer la variable, reconstruire et redéployer. Pas de déploiement, d’inscription ou de campagne activée par la PR.
