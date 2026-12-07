# Landing pages KermicLab

Mini-site statique indépendant de l’application. Les scénarios de Claire Pollenrive sont **fictifs** : ils ne reprennent aucune capture de compte, conversation privée, coordonnée ni donnée élève. Les illustrations proviennent de la série éditoriale de préproduction ; leur rôle est d’illustrer, pas de montrer un écran réel.

| Fichier | Rôle |
| --- | --- |
| `index.html` | Accueil, liens vers les repères et présentation du livre blanc |
| `repere-agenda.html`, `repere-discuter.html`, `repere-parcours.html`, `repere-atelier.html` | Parcours de Claire : l’exposé de SVT sur les pollinisateurs |
| `offres.html` | Catalogue indicatif, rythmes de facturation, accès à Mon Compte en production |
| `confirmation.html` | Écran « Il reste un clic », réservé au futur opt-in du livre blanc |
| `style.css`, `reperes.css`, `offres.css`, `assets/` | Charte, mise en page et illustrations locales |

## Modifier et vérifier

1. Modifier les HTML et feuilles de style ici. Garder les liens relatifs au dossier pour supporter le préfixe `/LandingPages/`. Maintenir le clavier, les libellés, les textes alternatifs et le rendu sur téléphone. Pour un nouvel asset, ajouter son chemin à l’autorisation explicite dans `scripts/lib/landing-pages.mjs`.
2. Pour les offres, rapprocher tarifs et quotas de la configuration du catalogue avant publication ; vérifier les cinq formules payantes, le gratuit, l’option établissement et le supplément enfant. La démo n’active ni l’IA, ni un essai, ni un paiement.
3. Vérifier `node --test tests/unit/landing-pages.test.mjs` puis `npm run ci`. Pour une prévisualisation locale : à la racine du dépôt, `python3 -m http.server 4173`, puis ouvrir `http://localhost:4173/LandingPages/`. Tester les liens des quatre repères, le mini-défi, l’annuel Parent et le bouton Mon Compte sans valider le formulaire public.
4. Si une capture est ajoutée, n’utiliser qu’un compte de démonstration ; recadrer les coordonnées, messages, identifiants et autres données, vérifier l’image et ses métadonnées avant l’ajout au dépôt public.

## Publier ou retirer

- **Préprod d’abord** : lancer `KERMICLAB_PUBLISH_LANDING_PAGES=1 npm run build` et déployer `dist/` sur une prévisualisation Cloudflare Pages protégée. Seuls les HTML/CSS/assets autorisés sont copiés dans `dist/LandingPages/`.
- **Production après validation** : activer la même variable sur le build de l’environnement retenu et publier `dist/`, jamais la racine du dépôt Git. Vérifier `/LandingPages/`, `/LandingPages/offres.html` (Cloudflare peut normaliser l’extension), navigation et CTA. La copie se fait après la génération du sitemap ; les pages restent en `noindex,nofollow`. Le `noindex` n’est pas une protection d’accès. Retirer cette directive et prévoir le référencement seulement lors d’une décision de lancement.
- **Retour arrière** : retirer la variable, puis reconstruire et redéployer. Le build normal ne publie aucune de ces pages.
- **Brevo** : ce dossier exclut volontairement le formulaire et le lien de test. Avant d’ouvrir les inscriptions, valider un formulaire de lancement distinct pour adultes avec consentement explicite et double opt-in, une liste dédiée et l’URL absolue `/LandingPages/confirmation.html` comme page **après soumission**, pas comme confirmation finale. Préférer un lien vers le formulaire externe validé : la CSP du site n’autorise pas l’iframe d’un prestataire par défaut. Recetter l’inscription et la confirmation avec une adresse de test. Ne pas ajouter de secret, de suivi marketing ou d’envoi automatique dans cette PR.

### Navigation commune

Après un changement du menu ou de l’ordre des repères, mettre à jour `LandingPages/relier-pages.py` et exécuter `python3 LandingPages/relier-pages.py LandingPages`. Chaque page principale propose la navigation commune et le plan des pages. La fiche de confirmation n’est accessible que par son URL de retour, jamais depuis le menu : l’utilisateur ne doit pas voir une confirmation fictive sans avoir soumis le formulaire. Cette fiche offre trois liens de sortie lorsqu’elle est ouverte seule.

### CTA et tarifs

- Le bouton « Aller sur l’application » mène à Mon Compte. Le choix du forfait, la commande et la configuration du profil appartiennent à KermicLab, pas à la landing. Ne pas ajouter de lien de paiement ni faire croire que la carte ou la période choisie est transmise au compte.
- Les cartes et tarifs de secours sont en HTML. `offres-cycle.js` utilise les centimes mensuels des cartes : semaine = tiers du mensuel arrondi, minimum 50 centimes ; année = dix mensualités ; l’économie est évaluée sur douze mensualités. Garder les détails HTML et les valeurs des cartes cohérents avec le catalogue.
- Après régénération, passer la navigation puis `python3 LandingPages/cta-parcours.py LandingPages`. Si le formulaire de lancement a été approuvé, définir `KERMICLAB_LIVRE_BLANC_FORM_URL` au build avec son URL publique Brevo HTTPS. Vérifier la redirection de double opt-in. Sans cette variable, aucune adresse n’est collectée ni demandée.
