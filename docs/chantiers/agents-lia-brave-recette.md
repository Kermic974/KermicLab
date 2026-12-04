# Lia + quatre professeurs · enrichissement Brave V1 en recette

Suite de la discussion à cinq. Le Worker Lia et le Worker d’index V1 existants sont rejoués localement. Seul l’appel réseau au fournisseur est simulé ; aucun compte, secret réel, achat, appel modèle ou déploiement. L’index du banc ne transmet à Brave qu’un sujet de catalogue public et `www.lumni.fr` si la politique l’autorise. Ce périmètre pilote n’autorise pas la lecture des pages Lumni et n’élargit pas les droits de production.

La réponse, les avis et les liens de découverte V1 sont séparés du complément éditorial V2. Dans le fil, seul Maths est habilité au Web (sur les fractions) ; aucun domaine supplémentaire n’est recherché pour les autres professeurs. Le banc couvre l’accord, le refus, la suppression d’accord pendant la requête et la panne de Brave. En cas de panne, l’extrait éditorial autorisé reste disponible. La réponse et les avis sont inchangés dans tous les cas. Ni URL ni contenu du fournisseur n’entrent dans les prompts ni ne sont conservés en base.

```sh
npm run build
node --test tests/unit/lia-cinq-brave.test.mjs
node scripts/recette-lia-cinq-brave.mjs /tmp/kermiclab-recette-lia-cinq-brave.html
```

Ouvrir le fichier HTML hors ligne. Relire le premier tour et ses deux blocs, puis le tableau de refus. Adresses fictives non cliquables. Attendre la validation humaine avant le lot suivant. Ceci ne qualifie ni les liens Brave du jour ni l’extraction automatique, qui reste hors périmètre.
