# Recette 04 · Corpus éditorial interne V2

Suite de la recette 03 (#491 fusionnée). Cette étape ne modifie ni Discussions, ni le Worker déployé, ni les permissions V1. La préproduction hébergée de la recette 03 reste inchangée. À ce stade, le corpus est qualifié localement et pas activé chez les élèves.

- Deux passages du catalogue **public KermicLab**, copiés en texte simple, pour Fractions (6e) et Pythagore (4e), en français. Le registre épingle la révision, le titre, l’éditeur, la notion, le niveau, la date de consultation, l’échéance et la preuve de réutilisation interne (voir le fichier LICENSE de cette même révision). Retour à l’humain pour acceptation éditoriale avant d’élargir ce corpus. Aucun contenu tiers et aucune reprise de Brave. L’hôte de référence est autorisé uniquement dans le double de base de la recette.
- Le serveur rapproche le lot reçu du registre, vérifie le contexte et la politique Web existante avant traitement puis avant restitution. Modifier un passage sans modifier le registre l’invalide ; un identifiant retiré pendant le traitement rend le complément inutilisable, même déjà chargé. Aucun endpoint d’administration de corpus n’est ajouté : en recette, le retrait est injecté côté serveur ; pour supprimer une entrée durablement, retirer la ligne du registre puis relancer la recette.
- Pour cette étape, le complément restitue le passage retenu sans IA ; la réponse de base vient toujours du double de modèle sur les vraies routes Worker. Les prompts habituels et la réponse catalogue restent identiques avec ou sans complément. Cette étape ne qualifie ni la conversation générative, ni un modèle de synthèse, ni la récupération de pages.

## Exécuter et relire

À la racine du dépôt, avec Node 22 ou supérieur :

```sh
npm ci
npm run build
node --test tests/unit/web-extraits-{recette,worker-recette,corpus-editorial}.test.mjs
node scripts/recette-corpus-editorial.mjs /tmp/kermiclab-recette-04-comparatif-04-vs-03.html
```

Ouvrir le HTML en local. Comparer les quatre résultats et les cas de refus. Vérifier la concordance du passage et de la version de la fiche de la source, le niveau cible et la preuve de droit. Accepter ou refuser explicitement ces deux passages pour la recette ; aucun compte, secret, réglage Cloudflare ni appel fournisseur n’est requis. Les fiches sont réexaminées avant le 4 janvier 2027 pour tout usage ultérieur. Ne pas lancer l’étape 05 avant la validation humaine ; une éventuelle recherche automatisée relève d’une décision distincte.
