# Lia + quatre professeurs · enrichissement Brave V1 en recette

Suite de la discussion à cinq. Le Worker Lia et le Worker d’index V1 existants sont rejoués localement. Seul l’appel réseau au fournisseur est simulé ; aucun compte, secret réel, achat, appel modèle ou déploiement. L’index du banc ne transmet à Brave qu’un sujet de catalogue public et `www.lumni.fr` si la politique l’autorise. Ce périmètre pilote n’autorise pas la lecture des pages Lumni et n’élargit pas les droits de production.

Sur Lia, le Web n’est plus sollicité pendant un tour ordinaire. Le client reconnaît une demande explicite (« Enrichis le sujet des fractions avec Brave »), et seul le tour ainsi marqué active V1. Le skill autonome ne génère ni réponse ni avis et ne débite pas le quota IA. La réponse, les avis et les liens de découverte V1 sont séparés du complément éditorial V2. Dans le fil, seul Maths est habilité au Web (sur les fractions) ; aucun domaine supplémentaire n’est recherché pour les autres professeurs. Le banc couvre l’accord, le refus, la suppression d’accord pendant la requête et la panne de Brave. En cas de panne, l’extrait éditorial autorisé reste disponible. La réponse et les avis sont inchangés dans tous les cas. Ni URL ni contenu du fournisseur n’entrent dans les prompts ni ne sont conservés en base.

```sh
npm run build
node --test tests/unit/lia-cinq-brave.test.mjs
node scripts/recette-lia-cinq-brave.mjs /tmp/kermiclab-recette-lia-cinq-brave.html
```

Ouvrir le fichier HTML hors ligne. Relire les quatre matières, le passage à Pythagore puis « Et pourquoi prends-tu la racine carrée ? », la demande Web, et enfin « Fais-moi un résumé complet de notre discussion » : un seul appel au modèle pour le résumé, pas de recherche. Le client fournit au plus huit tours du fil Lia actif, relus et bornés côté serveur. Les archives, liens et extraits Brave n’y entrent pas. Une nouvelle conversation ou la désactivation de l’IA efface ce contexte éphémère. Relire ensuite le tableau de refus. Adresses fictives non cliquables. Attendre la validation humaine avant le lot suivant. Ceci ne qualifie ni les liens Brave du jour ni l’extraction automatique, qui reste hors périmètre.


## Scénario de qualification Haiku

Le scénario `tests/helpers/lia-suite-finale.mjs` accepte un transport de modèle injecté côté serveur. Le banc automatique utilise un double. Pour un essai réel isolé, raccorder ce même scénario au relais Haiku préalablement approuvé (modèle épinglé, 2 500 jetons de sortie par appel, sans relance automatique et sans journaux de contenu). Utiliser un compte fictif ; ne pas raccorder la production. Vérifier successivement une sortie JSON complète, le rappel de BC² = 100 puis BC = 10 cm, un seul tour éligible à l’enrichissement, et un résumé fidèle des cinq notions du fil. Interrompre en cas de sortie tronquée ou de refus de connexion. Un essai réel n’est pas déclenché par la CI.

Après validation du périmètre et uniquement avec le relais temporaire de recette configuré pour ce budget, injecter `HAIKU_PILOTE_URL` et `HAIKU_PILOTE_CLE` par l’environnement, puis lancer `node scripts/recette-lia-haiku.mjs --reel`. Le script n'accepte que Haiku 5.5, 13 appels maximum, 2 500 jetons de sortie par appel et s’arrête au premier résultat inexploitable. Aucun appel Brave réel n’est inclus dans cet essai Haiku. La sortie est un relevé de réponses synthétiques à relire, pas une preuve automatique de justesse pédagogique.
