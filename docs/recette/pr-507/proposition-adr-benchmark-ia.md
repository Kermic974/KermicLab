# Proposition d’ADR · Isoler les benchmarks IA hors production

**Statut : proposée, non approuvée.** 7 décembre 2026 · PR #507. Cette proposition ne change ni `AGENTS.md`, ni les modèles autorisés, ni la configuration d’un Worker. Elle ne vaut pas autorisation rétroactive ou future d’appeler un fournisseur.

## Contexte

La campagne hors vidéo du 7 décembre a comparé texte, vision, illustration, transcription et voix. Certaines routes de recette appelaient des modèles directement, en dehors de `appelerWorkersAI` et `appelerClaude`, dont des modèles non inscrits dans le référentiel normatif du dépôt. Un succès technique, un coût observé ou un bon rendu ne constituent pas une approbation. La vidéo reste hors périmètre.

## Décision proposée

1. **Production et parcours utilisateurs** : conserver les appels dans les adaptateurs autorisés de `worker/src/llm.js`, avec pseudonymisation des entrées utilisateur, registre de configuration et plafonds existants. Un alias candidat ne peut ni remplacer un modèle approuvé, ni servir de repli automatique, ni recevoir de contenu de mineur. Brave relève d’une politique Web distincte ; cet ADR ne l’étend pas.
2. **Recette de benchmark** : isoler le banc hors de `worker/src`, derrière Cloudflare Access et dans un Worker de recette avec passerelle, liaisons, secrets et budgets distincts. Aucune route publique et aucun appel au chargement, en CI ordinaire, sur horaire implicite ou via un parcours utilisateur. Commencer par des doubles et des exemples déterministes.
3. **Réels éventuels** : après décision du propriétaire, exécuter sur action opérateur explicite, sur manifeste de campagne figé et versionné (modèles/alias et formats admis, nombre d’appels, plafonds de jetons, budget, délai). Un adaptateur dédié au banc, sous les mêmes contrôles de minimisation, remplace les appels directs dispersés. Toute incompatibilité d’alias est un résultat d’échec ; elle n’autorise ni relance ni changement de modèle implicite. Budget consommé réservé avant l’appel, avec arrêt sur plafond ; coupe-circuit accessible aux opérateurs.
4. **Données** : corpus exclusivement synthétique et revu (y compris les images, l’audio et les captures). Pas d’identifiants, de données de compte, de messages, de textes bruts en journaux, ni d’accès aux fils privés. Les livrables d’exemple explicitement retenus sont séparés des mesures ; les données opérationnelles se limitent à identifiant de cas non personnel, alias, compteurs, durée, verdict et coût. Différencier coût facturé, coût estimé et coût inconnu ; un résultat vide ou tronqué ne vaut pas qualité validée.
5. **Promotion** : comparaison sur corpus commun, contrôle de pertinence, sécurité, accessibilité et qualité pédagogique, revue humaine, décision distincte d’autoriser le nouveau modèle et mise à jour des références normatives. Aucun déploiement de production sur la seule foi de ce document ou d’un benchmark.

## Autres options

- Utiliser uniquement les modèles déjà autorisés : règle de repli si l’isolement ou le budget du banc ne peut pas être garanti.
- Intégrer les appels directs au Worker applicatif : écarté ; cela élargit l’accès aux données et rend les contrôles de configuration et de coûts difficiles à garantir.

## Critères d’acceptation avant reprise réelle

- Une route publique, un compte non habilité ou une ouverture de page produit **zéro** appel ; le banc reste absent de la construction de production.
- Un jeu réel ou non attesté comme synthétique, un alias hors manifeste, une deuxième tentative non prévue ou un budget épuisé produisent **zéro** appel supplémentaire.
- Le même identifiant de campagne ne peut pas être déclenché deux fois ; les erreurs et retraits d’autorisation n’exposent pas de résultat.
- Les traces permettent de rapprocher le coût sans reconstituer l’entrée envoyée. Une sortie reçue est distincte d’une sortie jugée exploitable.
- Revue du code, CI et validation du propriétaire. La décision sur une éventuelle persistance serveur de Défi express et des XP (ADR 0012/0018) est **hors périmètre** et exige son propre ADR avant migration.

En attendant la validation, les résultats déjà produits restent des témoins, aucun nouvel appel benchmark n’est lancé dans le cadre de cette passation.
