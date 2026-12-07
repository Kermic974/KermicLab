# Lancement B2C KermicLab · Brevo préproduction

Lot éditorial v1, public cible : parents adultes. Ne contient aucune donnée d’un compte réel. Les histoires sont des exemples de démonstration ; les illustrations ne représentent pas de vraies personnes. Ne pas connecter le Worker de recette pour ce lot.

| Étape | Déclencheur envisagé | Histoire / valeur | CTA à publier et mesure |
|---|---|---|---|
| TOFU · découverte | J0 après inscription et confirmation du consentement | Foyer de Parent : la rentrée en 6e, un rituel de devoirs en 20 min | Voir la démo ; mesurer inscriptions confirmées et clics vers la démo |
| MOFU · considération | J+3 si toujours abonné ; possibilité de passer cette étape si l’essai démarre | Éloi part d’une question sur une averse ; l’agenda l’aide à trouver quand approfondir, et ses parents l’accompagnent sans faire à sa place | Explorer l’exemple guidé ; mesurer démos commencées |
| BOFU · décision | J+7 après clic vers la démo, si aucun essai démarré ; une seule invitation | Claire prépare son exposé de SVT ; un point court avec ses parents, puis essai Parent de 7 jours | Ouvrir la page Parent validée ; mesurer démarrages, annulations pendant l’essai et premiers paiements positifs confirmés, hors sandbox |

## Préparation et séparation

- Trois campagnes Brevo restent en brouillon. Aucune audience n’est affectée, aucun message ni automatisme n’est envoyé, activé ou programmé.
- Liste future « Parents adultes · Opt-in uniquement » séparée des contacts techniques. Ne verser ni comptes élèves, ni historiques scolaires, ni contacts de démo sans consentement. Double confirmation proposée ; garder séparés marketing et messages de service.
- Avant diffusion : valider une adresse de marque et son domaine d’envoi, vérifier les réglages de délivrabilité et l’état du compte Brevo, valider le formulaire Wix, ses mentions et le retrait du consentement ; remplacer les liens temporaires qui ouvrent tous Mon Bureau de préproduction par des destinations dédiées, dont l’inscription Parent pour BOFU.
- Vérifier le rendu mobile et desktop, les images bloquées, le lien de désinscription, le parcours d’essai, l’exclusion des personnes déjà en essai et la sortie immédiate sur désinscription. Ne jamais mettre une adresse, un nom de personne ou un identifiant de compte dans les UTM ou Google Analytics.
- UTM de préprod : utm_source=brevo, utm_medium=email, utm_campaign=kl_lancement_preprod, utm_content={tofu,mofu,bofu}_v1. Les clics de préprod ne sont pas des conversions commerciales. Événements suggérés pour le futur : demo_start, trial_start, trial_cancel, first_paid. Ne pas considérer le plan de mesure comme configuré dans Google Analytics.
- Une fois prêt : tester d’abord en interne, faire valider les brouillons, puis activer une cohorte limitée. Aucun changement de DNS, d’expéditeur global ou de production dans ce lot.

## Visuels réutilisables

| Fichier | Provenance, variante | Alt text | SHA-256 |
|---|---|---|---|
| `kl-lancement-tofu-bibliotheque.jpg` | Benchmark illustration, `bench-art-rejeu-bibliotheque-1`, réemploi ; 480 × 360 | Livres et espace de lecture dans une bibliothèque illustrée | `d39fdf81eb5d118e51a682c1b292463165a6e0d9e6e930205a2016626cde2ca0` |
| `kl-lancement-mofu-relief.jpg` | Benchmark illustration, `bench-art-rejeu-eau-1`, réemploi ; 480 × 360 | Averse au-dessus d’un relief littoral illustré de La Réunion | `7b33cb84c4ae4a68d90a5ead0c7fab3ae72817d620789af26ca6bb20ecc177f2` |
| `kl-lancement-bofu-table-famille.jpg` | Illustration IA originale pour le lancement, gouache éditoriale ; v1 ; 960 × 540 | Un parent et une adolescente regardent ensemble un carnet et un calendrier | `6db837bf3bbe6a724e8ce238a18947010e8fea3ba4178ed310b8193f997abba3` |

Brief du visuel BOFU : scène réunionnaise fictive au coucher du soleil, adulte et jeune côte à côte autour d’un cahier, un calendrier sans inscription, cadrage horizontal sur les mains, sans visage reconnaissable ni logo. Prévu pour des emails ou une landing page. Identifiants A/B proposés : `tof-biblio-v1`, `mof-relief-v1`, `bof-table-v1`. Une nouvelle déclinaison doit recevoir un nouvel ID ; aucune performance A/B n’a été mesurée.
