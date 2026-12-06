# Recette connectée de la PR 507 : cahier des 38 tests joué le 6 décembre 2026

**Rôle : contrôle de la recette livrée par Dot.** Ce document donne le verdict des 38 tests du [cahier des tests connectés](https://github.com/Kermic974/KermicLab/blob/c10d6d7cdc9b96226ce77fbc970caaacc0eeb97b/docs/recette/pr-507/cahier-tests.html). Il ne valide pas S00 à lui seul : la source du Worker de recette et l'alignement de sa D1 restent demandés sur la PR.

## Conditions

- **Environnement** : préproduction de comparaison de Claude, distincte de la recette de Dot. Le Worker est une recopie de la version de recette `30085a59` (seul l'hôte attendu par le contrôle d'accès change). La D1 est dédiée, alignée sur la migration 0018, et contient les données fictives de la recette. L'accès passe par Cloudflare Access, réservé au propriétaire.
- **Navigateur** : Chromium sans interface, un contexte séparé par compte, fuseau `Indian/Reunion`.
- **Comptes** : uniquement les comptes fictifs du sélecteur de recette, désignés ici par leur rôle (élève de 5e, parent de référence, coparent, professeur, comptes témoins).
- **Preuves** : réponses du serveur, lectures de la D1 de préproduction et captures d'écran. Les captures restent hors du dépôt (aucune capture de session publiée).
- **Fournisseurs** : aucune requête vers un hôte externe pendant les parcours, et aucun message envoyé à Lia. Le vrai modèle n'est pas ouvert à l'élève de 5e.

## Synthèse

| Priorité | Réussi | Réussi avec réserve | Partiel | Échec | Bloqué |
|---|---|---|---|---|---|
| P0 (PC01–PC21) | 21 | 0 | 0 | 0 | 0 |
| P1 (PC22–PC36) | 4 | 4 | 2 | 2 | 3 |
| P2 (PC37–PC38) | 1 | 0 | 0 | 0 | 1 |

Après le correctif proposé (voir « Correctifs »), PC25 et PC27 sont réussis sur la préproduction de comparaison. Ils restent en échec sur la version `30085a59` tant que le correctif n’est pas reporté dans la source de la maquette.

**Les 21 contrôles P0 sont réussis** : identité vérifiée par le Worker, attribution individuelle et de classe, remise persistée, coupure réseau et double onglet sans doublon, relectures, droits du coparent et des comptes témoins, accords IA. Les tentatives d'accès indu envoyées directement au serveur sont refusées, sans aucune écriture.

## Constats à traiter

1. **PC27 · retour après erreur absent (échec, corrigé en préproduction Claude).** Après une remise à 1/5, l'élève ne voit que « 1 / 5 bonnes réponses » et l'état de relecture. Rien n'indique quoi revoir ni où.
2. **PC25 · même banque de questions (échec, corrigé en préproduction Claude).** Le devoir du professeur et la consolidation familiale sur les fractions posent les cinq mêmes questions, dans le même ordre. Le second résultat mesure surtout la mémorisation.
3. **PC30 · texte des messages en D1 (réserve).** La messagerie parent–professeur enregistre le texte des messages dans `maquette_echanges_pedagogiques`, ce qu'AGENTS.md interdit. L'arbitrage est déjà demandé avant toute migration (plan 0019–0023).
4. **Parcours absents (bloqué).** Il n'y a ni canal élève ↔ professeur (PC28), ni fil enfant ↔ parent (PC29), ni groupes (PC32), ni archivage d'un devoir (PC38). Les fils de l'élève se limitent à Lia et restent dans l'onglet.
5. **PC23 · séance de 15 minutes (réserve).** Rien n'est écrit pendant la saisie et la séance n'apparaît que chez le parent qui l'ajoute. En revanche, le formulaire n'a ni destinataire ni étape de confirmation distincte.
6. **PC36 · réglages de lecture entre deux parents (réserve).** Les réglages s'appliquent bien à l'enfant (police de 16 à 20 px, contraste, animations) sans toucher aux accords IA. Mais le dernier enregistrement l'emporte, et cette règle n'est affichée nulle part.
7. **PC34 · zoom 200 % (partiel).** Le Bureau de l'élève déborde de 9 px à 700 px de large. L'ouverture d'un travail, son démarrage et le choix d'une réponse fonctionnent au clavier. Le focus est visible sur les huit commandes testées.
8. **Mineurs.**
   - Le compteur `tentatives` vaut 0 après une remise réussie.
   - Coquille « travailaux » dans le résumé de l'agenda de l'élève.
   - `/api/famille/moi` déclare `parent: true` pour le professeur, qui n'a pas d'enfant.
   - Après l'expiration de la session, le bandeau garde « Mode connecté » (avec la mention « Session de recette expirée ou fermée »).
   - La liste des échanges est lue par `POST /maquette/famille-echanges`. Ces requêtes n'écrivent rien en base.

## Détail des 38 tests

| Réf. · priorité | Verdict | Preuve |
|---|---|---|
| PC01 · P0 | Réussi | Quatre contextes séparés. Le bandeau « Compte vérifié par le Worker » s'affiche pour chacun. Le serveur renvoie : élève de 5e (rôle visiteur, 11–14 ans), deux parents d'un enfant, professeur de mathématiques de la 6e à la 3e. |
| PC02 · P0 | Réussi | Session expirée côté serveur : appels refusés (401), aucun travail affiché, message « Session de recette expirée ou fermée » et bouton « Rouvrir un compte de recette ». La réouverture du compte fonctionne. |
| PC03 · P0 | Réussi | Brouillon non envoyé chez le parent de référence (intitulé et nom d'affichage), puis coparent dans le même navigateur : aucune trace. Le brouillon n'est pas conservé au retour. |
| PC04 · P0 | Réussi | `POST /api/professeur/activites` 201 ; une seule ligne en base, rattachée à l'élève de 5e ; visible chez l'élève après rechargement. |
| PC05 · P0 | Réussi | Devoir de classe : une ligne en base, liée à la classe. Vu par l'élève témoin de la même classe et par l'élève de 5e, pas par un élève d'une autre classe. |
| PC06 · P0 | Réussi | Le devoir individuel est absent chez le camarade, à l'écran comme dans les réponses du serveur. |
| PC07 · P0 | Réussi | `POST /api/famille/activites` 201 ; une ligne en base ; une seule occurrence dans la liste de l'élève et dans son Bureau. |
| PC08 · P0 | Réussi | Aucune création. Le navigateur signale la notion obligatoire et l'échéance minimale. Le serveur refuse une échéance passée envoyée directement (400 `echeance-invalide`). |
| PC09 · P0 | Réussi | `PUT /api/professeur/resultats` ; un résultat 3/5 terminé en base ; nouvelle session de l'élève : « Terminé · Travail remis · 3 / 5 ». |
| PC10 · P0 | Réussi | Un résultat familial 3/5 terminé en base. Le résultat du devoir du professeur reste inchangé (mêmes valeurs, même date). |
| PC11 · P0 | Réussi | La remise atteint le serveur (200) mais sa réponse est coupée. Après rechargement : « Terminé », aucune nouvelle remise proposée, un seul résultat en base. |
| PC12 · P0 | Réussi | Second onglet ouvert depuis le premier, avec d'autres réponses : le serveur refuse (`enregistres: 0`) et l'alerte « Cette évaluation est déjà terminée sur le Worker » s'affiche. Un seul résultat, non écrasé. Revérifié sur un second devoir. |
| PC13 · P0 | Réussi | `PUT /maquette/relectures` ; « Relu par le professeur » chez le professeur et chez l'élève ; une relecture d'origine professeur en base. |
| PC14 · P0 | Réussi | « Relu par la famille » chez l'élève ; une relecture d'origine famille en base. La relecture du devoir de classe reste inchangée. |
| PC15 · P0 | Réussi | Le coparent voit les travaux des deux origines, sans formulaire d'attribution ni bouton de relecture. Relecture et attribution envoyées directement : 403 `foyer-relecture-seule`, aucune écriture. |
| PC16 · P0 | Réussi | Parent non rattaché : rien de l'élève de 5e à l'écran ni dans les réponses. Les lectures avec l'identifiant de l'élève ne renvoient que ses propres données. Relecture forcée : 404 `hors-perimetre`. |
| PC17 · P0 | Réussi | Professeur non rattaché : aucun travail de l'élève à l'écran ni dans les réponses. Relecture forcée sur le devoir de classe : 404, aucune écriture. |
| PC18 · P0 | Réussi | Brouillon (deux réponses puis pause) : aucune requête d'écriture, aucun résultat en base. « Aucun résultat remonté » chez le professeur, « À faire » chez les parents. Aucun champ de réponses, de notes ou de fil dans les réponses du serveur. |
| PC19 · P0 | Réussi | Un seul accord enregistré : l'IA reste bloquée pour l'élève, sans champ de saisie, et le parent voit « Autre accord parental requis ». |
| PC20 · P0 | Réussi | Deux accords : `lia-mode` passe à `accessible: true, parental: true` et le champ de saisie apparaît, en mode simulé. Cas d'une offre sans IA ou d'un quota épuisé : non joué. |
| PC21 · P0 | Réussi | Révocation par le coparent : l'IA se referme et le guide sans IA reste disponible. Les accords ont été remis à l'état initial et les réglages d'accessibilité n'ont pas changé. |
| PC22 · P1 | Réussi | Vues Mois, Semaine, Liste et Kanban : les devoirs apparaissent aux bonnes dates de La Réunion (22 et 23 décembre), avec leur origine. |
| PC23 · P1 | Réussi avec réserve | Aucune écriture pendant la saisie ; `PUT /maquette/agenda` à l'ajout ; séance visible chez le parent seulement. Pas de destinataire ni d'étape de confirmation distincte. |
| PC24 · P1 | Réussi | La fiche Fractions s'ouvre sur la bonne notion. Le suivi reste identique avant et après consultation (« Progression simulée »). |
| PC25 · P1 | Échec (`30085a59`) · réussi après correctif | Avant : cinq questions identiques sur cinq, dans le même ordre, entre le devoir du professeur et la consolidation familiale sur les fractions. Après correctif : aucune question commune. |
| PC26 · P1 | Réussi | Une question saisie dans « Où bloques-tu ? » puis « Envoyer » depuis la fiche : aucune requête envoyée. |
| PC27 · P1 | Échec (`30085a59`) · réussi après correctif | Avant : « Travail remis · 1 / 5 bonnes réponses », sans piste ni lien. Après correctif, remise à 2/5 : « À revoir · 3 questions à reprendre sur les fractions », correction de chaque erreur dans l’onglet de remise, liens « Revoir les fractions » et « Planifier une révision » (aussi dans une nouvelle session). Le serveur reçoit toujours seulement le résultat et les compteurs. |
| PC28 · P1 | Bloqué | Pas de canal élève ↔ professeur : les fils de l'élève restent dans l'onglet, sans requête au serveur. |
| PC29 · P1 | Bloqué | Pas de fil enfant ↔ parent : la messagerie serveur ne relie que parent et professeur. |
| PC30 · P1 | Réussi avec réserve | Question du parent de référence reçue par le professeur, réponse reçue par le parent, rien chez le parent témoin. Deux messages en base reliés au bon élève. Le texte est stocké en D1 (voir constat 3). |
| PC31 · P1 | Réussi | Le coparent voit « Aucun interlocuteur rattaché et autorisé » et ne voit pas le fil du parent de référence : l'absence est signalée explicitement. |
| PC32 · P1 | Bloqué | Aucun groupe de recette pour l'élève (filtre « Groupes » vide). |
| PC33 · P1 | Réussi avec réserve | Plafonds distincts affichés (classe 15, foyer 25) ; Web et paiement indisponibles en recette ; aucune requête externe. Consommation réelle non mesurée, faute d'appel IA autorisé. |
| PC34 · P1 | Partiel | Le clavier fonctionne et le focus est visible sur l'échantillon, mais le Bureau déborde de 9 px à 700 px de large. Remise et relecture complètes au clavier non rejouées. |
| PC35 · P1 | Partiel | Aucun défilement horizontal à 390 px (Bureau, Agenda, Suivi, Discuter, Famille). Edge et lecteur d'écran non joués. |
| PC36 · P1 | Réussi avec réserve | Les réglages s'appliquent à l'enfant et les accords IA restent inchangés. Le dernier parent qui enregistre l'emporte, sans règle affichée. Réglages remis à l'état initial. |
| PC37 · P2 | Réussi | Métiers, Carnet, Atelier, Compte et Aide : réponse 200, session conservée. Seuls liens externes : les sources open data de la page Métiers. |
| PC38 · P2 | Bloqué | Aucune commande d'archivage dans l'Espace prof. |

## Correctifs

Le correctif des évaluations est `worker/preprod/corriger-maquette-evaluations.mjs`, testé par `tests/unit/preprod-correctif-maquette.test.mjs`. La source de la maquette n'étant pas dans le dépôt, il modifie les quatre copies du script des travaux embarquées dans le bundle.

- **PC25** : chaque notion a une banque pour les devoirs du professeur et une autre, de cinq nouvelles questions, pour les consolidations familiales. L'ordre des questions est mélangé de façon stable pour chaque travail.
- **PC27** : après la remise, un bloc « À revoir » indique le nombre de questions à reprendre et propose « Revoir la notion » et « Planifier une révision ». Dans l'onglet de remise, il montre aussi la réponse donnée et la bonne réponse. Ce détail reste dans l'onglet, comme les brouillons.

À reporter par Dot dans la source de la maquette. Limite : deux consolidations familiales sur la même notion reprennent les mêmes questions (dans un autre ordre).

## Données créées dans la préproduction Claude

Uniquement dans la D1 de la préproduction de comparaison, avec des comptes fictifs :
- huit travaux intitulés « Recette Claude PC… » et leurs résultats ;
- deux relectures ;
- une séance d'agenda ;
- deux messages fictifs entre le parent de référence et le professeur.

Les accords IA et les réglages de lecture ont été remis à leur état initial. La recette de Dot et la production n'ont pas été modifiées.
