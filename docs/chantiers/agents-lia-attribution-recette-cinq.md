# Lia · Attribution des avis et discussion à cinq intervenants

Suite de la recette 04 sur corpus éditorial. Le contre-test réel à 2 500 jetons a identifié un écart : « Lina, ta professeure de CM2 » dans le texte de Lia alors que le seul identifiant consulté était `prof-college-maths`. La formulation figurait mot pour mot dans le prompt système, et A1 correspondait au vrai avis de Maths. Le validateur acceptait l'identifiant mais ne pouvait pas en déduire le nom écrit dans le texte libre. Pas de preuve d'une consultation de CM2.

Le prompt ne fournit plus de personnalité-exemple ni de noms d'auteur à la synthèse. Celle-ci désigne les avis par identifiant de citation ; les noms sont assemblés côté serveur et présentés dans des blocs séparés. Une attribution nommée à un professeur connu dans le format détecté déclenche le repli, même avec une référence valide. Cette protection ciblée ne démontre pas l'absence de toute formulation trompeuse. Elle ne modifie ni les droits, ni les spécialités, ni le catalogue.

Une discussion de recette présente une affiche sur l'eau : Maths, Physique-chimie, Technologie, Français, un professeur par tour et Lia comme interlocutrice. La vraie route Lia vérifie les quatre routages et le rattachement de chaque avis ; le modèle est simulé. Pas de nouveau coût fournisseur ni de lecture Web. Un essai avec un vrai modèle et le correctif est distinct.

```sh
npm run build
node --test tests/unit/lia-worker.test.mjs
node scripts/recette-lia-cinq-agents.mjs /tmp/kermiclab-recette-lia-cinq-agents.html
```

Ouvrir le HTML en local, comparer l’anomalie observée et le rendu corrigé, puis vérifier les quatre avis et leurs auteurs. Pas de compte, clé ou réglage requis. Ne pas confondre ces traces Worker mises en page avec une capture du site en production.

### Repli après un avis valide (5 décembre 2026)

Le rejeu Fractions après déverrouillage du compte de recette affichait « service momentanément indisponible » et la fiche catalogue. Sur le même créneau, D1 comptait un avis Maths collège valide, 1 464 jetons de sortie et 18,2 s pour l’avis. AI Gateway rapportait une génération Sonnet HTTP 200 avec les mêmes volumes de jetons ; aucune exécution de synthèse n’était enregistrée dans D1. Ces compteurs ne désignent pas la cause du second appel : absence de résultat enregistrée ne signifie pas absence de requête envoyée.

L’avis interne d’un professeur est désormais concis et plafonné à 2 500 jetons, indépendamment du plafond d'une discussion directe. Le modèle et le plafond de la synthèse restent configurés comme avant. Si le budget de 34 s après réservation est atteint, le Worker renvoie le repli existant avec tout avis déjà validé, libère le bail et ne relance pas le modèle. La durée borne l’attente de Lia, pas une éventuelle exécution ou facturation distante. Le compteur horaire de repli distingue délai, erreur d’appel et sortie invalide, sans contenu ni identifiant.

Recette : simuler une synthèse qui ne répond plus, vérifier le repli avec avis attribué, puis l'admission du prochain échange ; vérifier en préproduction un vrai scénario Fractions, sans Brave. Mesurer séparément avis et synthèse. Ne considérer la production corrigée qu’après avoir obtenu l’avis **et** une vraie synthèse au premier envoi sur le compte de recette.

### Routage des modèles confirmé : Haiku par défaut, Sonnet pour le résumé du fil

- Dialogue standard et avis des professeurs sollicités par Lia : `MODELE_LIA` (par défaut `custom/haiku`). Les modèles explicitement définis par offre restent prioritaires pour le dialogue ; les agents spécialisés gardent leur réglage propre.
- Résumé complet **de la discussion** : `MODELE_LIA_RESUME` (par défaut `custom/sonnet-5-5`). Une seule synthèse, sans consultation ni Brave. Demander un résumé d'une notion n'est pas demander le résumé de l'historique. Il n'y a pas d'escalade automatique de Haiku vers Sonnet sur une panne ordinaire.
- Plafond de synthèse par défaut : 2 500 jetons pour les deux parcours. Le modèle affiché et les compteurs d'exécution ou de qualité reflètent l'alias effectivement sélectionné.

**Après déploiement, vérifier les surcharges existantes.** Dans le back-office → Harness → Lia, définir « Modèle de dialogue de Lia » sur `custom/haiku` ou retirer sa surcharge Sonnet pour hériter du défaut. Confirmer « Modèle de résumé du fil Lia » = `custom/sonnet-5-5` et « Tokens par réponse de Lia » = `2500`. Si une offre doit également utiliser Haiku et surcharge le dialogue, retirer cette surcharge ou la régler sur Haiku dans Souscriptions ; ne pas modifier les offres où cette exception reste voulue. Rejouer Fractions, puis le résumé complet dans un fil de test et vérifier les modèles affichés et l'absence de recherche Web. Cette PR ne réécrit pas les réglages enregistrés et n'active aucun appel réel en CI.
