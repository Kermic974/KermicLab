# Refonte profils, offres, droits et réglages IA

**Statut : cadrage en revue.** Aucun sprint d’implémentation ni déploiement n’est déclaré terminé. Une seule PR brouillon, une branche, des jalons testables indépendamment. Cible : préproduction isolée. Aucun changement de production ni fusion automatique.

## 1. Contrat produit

| Espace | Qui décide | Ce qu’on y gère |
| --- | --- | --- |
| Mon profil | Titulaire du profil | Thème clair/sombre/système, accent dans une palette accessible, préférences de lecture, aperçu et réinitialisation. Si aucun changement personnel : charte et thème par défaut du site. |
| Compte et offre | Titulaire ou gestionnaire de l’abonnement | Offre, fonctionnalités incluses, compteurs, source des limites, date et heure de remise à zéro, action proposée. Pas d’attribution de rôle privilégié. |
| Famille | Parent rattaché à l’enfant | Droits IA/Web par enfant, retrait et progression autorisée. Enfant : voir ses droits, demander un accord, désactiver son propre usage. Aucun accès aux données de famille depuis l’espace prof. |
| Classes | Professeur habilité | Classes, invitations, travail et progression de ses élèves, sans contrôle des réglages de famille ni des plafonds globaux. |
| Back-office | Administrateur nommé et habilité | Accès et rôles, offres, quotas, modèles, politiques Web, pilotes, charte et palettes. Vue « Voir comme ce profil » en lecture seule : pas d’usurpation de session. |

### Règles à préserver

- Un rôle qualifie la personne ; une offre accorde des fonctionnalités ; un rattachement détermine sur quelles données on peut agir. Séparer ces décisions côté serveur. Les choix d’offres ne confèrent jamais de rôle privilégié.
- Séparer l’état d’une offre (par ex. « En projet ») de sa visibilité (public, sur attribution, interne). Conserver Test pour la recette, sans rôle Administrateur et sans réduire ses plafonds. Le retrait des choix publics est une décision distincte ; pas de changement de catalogue en production dans ce chantier.
- Haiku pour le dialogue par défaut et Sonnet pour les résumés ; montrer le modèle résolu, et indiquer si la valeur est héritée ou dérogatoire. Pas de modification fournisseur ni de remplacement silencieux d’un modèle indisponible.
- Recherche Web seulement sur demande explicite et sous réserve des autorisations, du rattachement, de la disponibilité de la liaison et des domaines et limites applicables. Une révocation avant restitution interdit l’affichage des liens. Le cours reste utilisable sans recherche.
- Quotas : séparer les échanges Lia, les échanges directs avec les professeurs IA, les appels fournisseurs, les jetons et les productions. Pour chaque compteur, publier unité, périmètre, période, plafond, consommation, solde, prochaine remise à zéro et motif de refus. Modéliser distinctement non inclus, illimité et valeur numérique ; ne pas utiliser un zéro ambigu.
- Aucun secret, contenu de conversation ou donnée enfant identifiable dans les journaux, captures, pages de recette ou messages de sprint. Le diagnostic d’un compte ne doit exposer que ce que le lecteur est autorisé à voir.

## 2. Séquence de livraison (même PR)

| Jalon | Dépendances | Contenu et résultat vérifiable | Statut |
| --- | --- | --- | --- |
| S00 · État initial | Aucune | Rejouer les parcours Parent, Enfant, Prof, Solo et Admin sur comptes fictifs isolés. Épingler le SHA et les données de départ. Inventorier écran → source de réglage → règle appliquée. Enregistrer captures et valeurs de référence. | À lancer |
| S01 · Droits et migration | S00 | Distinguer identité, rôles, offres et rattachements ; retirer la dépendance des rôles privilégiés au libre choix. Préparer migration idempotente et rapport avant/après sans données personnelles. Recette : droits légitimes conservés, cas ambigus à arbitrer, offre Test non privilégiée, multirôle et changements d’offre sans transfert de périmètre. | Planifié |
| S02 · Décisions et quotas | S01 | Faire consommer à l’interface les décisions prises côté serveur. Restituer sources et compteurs réels, dont Lia vs professeurs IA, limiter les réservations concurrentes selon la règle choisie et ne pas introduire d’appels cachés. Recette : dernier échange autorisé, suivant refusé, remise à zéro (04 h à La Réunion pour un compteur à minuit UTC), consentement retiré en cours d’appel, fournisseur simulé indisponible, compte Test vs compte standard. | Planifié |
| S03 · Profil, Famille et Classes | S02 | Livrer la navigation par espace, préférences personnelles et accessibilité ; déplacer progressivement les écrans sans casser leurs liens. Recette : cinq parcours, mobile et bureau, clavier, focus, contraste, rechargement, navigateur partagé et bascule Parent/Prof. | Planifié |
| S04 · Administration et recette finale | S03 | Livrer le diagnostic en lecture seule, l’origine des limites et modèles, un aperçu des changements et leur attribution nominative. Protéger les écritures concurrentes. Rejouer les cinq parcours de S00, comparer, vérifier restauration et retour de l’interface sans perte des préférences. | Planifié |
| S05+ · Extensions | Selon le lot | Réserver les prochains identifiants. Ajouter la fiche et ses cas de recette ; ne pas réécrire les verdicts déjà validés. Revalider tout jalon impacté. | Hors périmètre tant que non accepté |

### Fiche à dupliquer pour un nouveau lot

- **Identifiant / titre :** Sxx · …
- **Objectif et parcours concernés :** …
- **Inclus / hors périmètre :** …
- **Dépendances et décision(s) à prendre :** …
- **Critères d’acceptation :** scénarios, résultat attendu, invariants de non-régression.
- **Preuves :** SHA, aperçu préprod, HTML autonome, état CI, points manuels et résultat.
- **Pilote / relecteur / statut :** …
- **Retour arrière / impact sur les lots validés :** …
- **Fil Slack :** référence seulement si l’audience du canal et celle de la PR le permettent.

## 3. Recette et portes de validation

- Préprod : bases, sessions, URL et identifiants dédiés ; comptes fictifs uniquement. Les fournisseurs sont simulés par défaut. Un essai réel a un périmètre et un budget approuvés séparément. Échec de l’isolation : arrêter avant toute écriture.
- Un commit de jalon clairement identifié par sprint ; si des correctifs s’ajoutent avant validation, la recension désigne le SHA exact relu. HTML autonome par jalon : scénario, N−1, N, écart, verdict, captures intégrées, limites et procédure manuelle. Pour S00, conserver uniquement la référence et expliquer l’absence de N−1. Après S00, utiliser les mêmes profils, entrées et conditions.
- Procédure manuelle standard : ouvrir l’aperçu au SHA annoncé ; choisir le compte de recette indiqué ; remettre les données de scénario à l’état initial si demandé ; effectuer les actions numérotées ; comparer au N−1 ; transmettre le verdict et les écarts, sans données personnelles. Une recette bloquée ou non exécutée n’est jamais verte.
- Pour chaque jalon : tests ciblés et contrôles d’isolation, puis HTML et validation humaine explicite avant le jalon suivant. Une réaction ou un message ambigu ne clôt pas un contrôle bloquant. À la fin : CI, validation des cinq parcours, validation du retour arrière, aucun écart bloquant ouvert. La mise en production est une décision séparée.
- Migration progressive : ajouter les nouvelles structures sans supprimer les anciennes, importer et comparer sur fixtures, basculer par un réglage de préprod, conserver l’ancien chemin tant que la cohérence n’est pas validée. Restaurer l’accès à l’ancien chemin sans effacer les nouveaux réglages ; tester le retour et le rejeu de la migration. Toute opération destructive est exclue de cette PR.

## 4. Slack : suivi des sprints, GitHub : preuves et version

Le canal de suivi reste à désigner. Aucun historique de sprints n’a été retrouvé dans les canaux consultés. Utiliser un fil par sprint, avec un message d’ouverture (objectif, dépendances, responsable), une mise à jour uniquement sur changement significatif, et un message de revue (SHA, état CI, recette, écarts, décision requise). Pas de rappel périodique ni de publication générale par défaut.

**Format de suivi :** `Sxx · statut · changement depuis le dernier point · blocage / décision · prochain jalon · liens PR et recette`. Statuts : Planifié → En cours → À relire → Validé ; utiliser Bloqué si action requise et préciser laquelle. Reporter le verdict validé dans la PR sans recopier les discussions privées. Ajouter les nouveaux lots au registre de la PR plutôt que d’ouvrir une autre PR.
