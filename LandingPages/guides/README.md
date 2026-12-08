# Collection de livres blancs KermicLab · Édition 4

Chaque PDF a une couverture distincte, un sommaire cliquable, une méthode en trois gestes, un cas fictif illustré, une page « Le cas à l’écran » et une fiche à imprimer.

| Point de départ | Guide à envoyer après confirmation |
| --- | --- |
| Aucun profil connu / autre | [Apprendre, s’organiser et progresser](KermicLab-livre-blanc-general-V4.pdf), 12 pages |
| Parent | [Des devoirs plus sereins](KermicLab-livre-blanc-parent-V4.pdf) |
| Élève | [De l’idée à l’oral](KermicLab-livre-blanc-eleve-V4.pdf), à partager via un adulte, sans collecter l’email du mineur |
| Enseignant | [Faire avancer une classe sans tout ressaisir](KermicLab-livre-blanc-enseignant-V4.pdf) |
| Parent et enseignant | [Deux rôles, deux espaces](KermicLab-livre-blanc-parent-enseignant-V4.pdf) |
| Solo | [Apprendre pour changer de cap](KermicLab-livre-blanc-solo-V4.pdf) |
| Établissement | [Un pilote qui aide à décider](KermicLab-livre-blanc-etablissement-V4.pdf), avec prise de rendez-vous en dernière page |

Le guide général couvre huit chapitres ; les six guides ciblés font huit pages chacun. Les illustrations proviennent de `../assets/` et ne représentent pas de données de comptes. La page « Le cas à l’écran » est une capture du produit ouvert en préproduction le 8 décembre 2026 avec des profils de démonstration. Les captures sont recadrées et ne contiennent ni données nominatives privées ni texte de conversation. Chaque légende indique le chemin, ce qui a été observé et ce qui n’a pas été vérifié. Elles ne démontrent ni les résultats des cas fictifs ni une disponibilité en production.

Ces PDF sont versionnés pour la revue et la maintenance ; ils ne sont pas copiés par le build et aucun envoi automatique n’est activé.

## Modifier

Le texte et l’ordre des titres vivent dans `sources/collection.txt` ; les couleurs, illustrations, légendes et schémas sont dans `sources/generer.py`. Les légendes et captures correspondantes sont dans `sources/captures.json` et `sources/captures/`. Avec Python, Pillow, ReportLab et les polices DejaVu Sans et Serif installés, exécuter `python3 LandingPages/guides/sources/generer.py` depuis la racine du dépôt. Le script écrit directement dans ce dossier.

Après édition, contrôler les pages rendues, les 7 sommaires et liens finaux, le texte des fiches imprimables, et l’absence de données personnelles. Signaler toute nouvelle version au responsable de campagne avant de remplacer les fichiers distribués.
