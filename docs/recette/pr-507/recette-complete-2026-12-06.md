# Recette complète de la PR 507 sur la recette de référence, 6 décembre 2026

**Rôle : validation de la recette de référence avant la production.** Ce document donne le résultat de la campagne complète jouée sur la recette construite depuis Git. Il couvre le [cahier des 38 tests connectés](https://github.com/Kermic974/KermicLab/blob/c10d6d7cdc9b96226ce77fbc970caaacc0eeb97b/docs/recette/pr-507/cahier-tests.html), le scénario famille Pollenrive, les nouveautés depuis le lot 13 et le cloisonnement Famille / Enseignement. Il ne vaut pas validation de la production : la mise en ligne reste une décision du propriétaire.

## Conditions

- **Environnement** : recette de référence (Worker de recette Claude), construite depuis Git au commit `03441d7b`.
  - Elle importe la version de préproduction `2c095c99` (empreinte `600fbf86…`) avec le correctif de recette PC25/PC27.
  - Reconstruite pour l'hôte de la préproduction, elle est identique à l'original sur le code et sur les 280 ressources.
  - La D1 de recette a été alignée sur la préproduction et sur les migrations du dépôt (0018) avant la campagne, puis réalignée après.
- **Navigateur** : Chromium sans interface, un contexte séparé par compte, fuseau `Indian/Reunion`.
- **Comptes** : uniquement les comptes fictifs du sélecteur de recette, désignés ici par leur rôle.
- **Preuves** : réponses du serveur, lectures de la D1 de recette et captures d'écran. Les captures et les scripts de campagne restent hors du dépôt.
- **Fournisseurs** : aucune requête vers un hôte externe pendant les parcours, aucun message envoyé à Lia, IA simulée.
- **Référentiels** :
  - le cahier des 38 tests (PC01 à PC38) ;
  - le relais public de Dot sur la famille Pollenrive. Son cahier HTML de 36 contrôles n'est pas public : les contrôles FP01 à FP10 sont reconstitués à partir du relais ;
  - les annonces des versions `187822bd` à `2c095c99` (NV01 à NV07) ;
  - le rapport R3 de la grille Famille / Enseignement. Ses 24 contrôles ne sont pas détaillés publiquement : FER1 à FER7 en reprennent les contrôles de cloisonnement.

## Synthèse

| Série | Réussi | Réussi avec réserve | Partiel | Bloqué |
|---|---|---|---|---|
| Cahier des 38 tests (PC01–PC38) | 28 | 4 | 3 | 3 |
| Famille Pollenrive (FP01–FP10) | 8 | 1 | 1 | 0 |
| Nouveautés depuis le lot 13 (NV01–NV07) | 7 | 0 | 0 | 0 |
| Cloisonnement Famille / Enseignement (FER1–FER7) | 7 | 0 | 0 | 0 |
| **Total (62 contrôles)** | **50** | **5** | **4** | **3** |

**Les 21 contrôles P0 sont réussis**, comme lors de la [première campagne](tests-connectes-claude-2026-12-06.md) sur la version `30085a59`. Aucune régression n'apparaît entre les deux campagnes :
- PC25 et PC27 sont réussis grâce au correctif de recette, qui n'est pas encore reporté en préproduction.
- PC38 passe de « bloqué » à « partiel » : l'archivage fonctionne par l'API, mais l'interface n'a toujours pas de commande.

Le journal privé reste privé : ni le parent, ni le coparent, ni le professeur ne lisent celui de l'élève, et l'effacement fonctionne sur un compte témoin. Les fils, les devoirs et les fiches de classe de la cohorte Famille / Enseignement restent cloisonnés.

## Constats à traiter

1. **Texte agrandi à 200 % (FP07, partiel).** Deux écarts relèvent des critères WCAG :
   - Mon Bureau déborde de 17 px à 1 280 px de large avec le texte à 200 % (critère 1.4.4) ;
   - la carte des relectures de l'espace Famille déborde de 27 px à 320 px (critère 1.4.10).

   Sur mobile à 390 px avec le texte à 200 %, les débordements sont de 128 px pour Mon Bureau, 260 px pour Famille et 22 px pour Ma progression. Mon Agenda, corrigé au lot 12, ne déborde pas.
2. **Archivage d'un devoir (PC38, partiel).** Par l'API, le professeur archive son devoir : réponse 204, statut `archivee`, résultat conservé en base. Un professeur non rattaché est refusé (404). Deux points restent ouverts :
   - l'Espace prof n'a pas de commande d'archivage ;
   - l'élève ne voit plus ni le devoir archivé ni son résultat, alors que le cahier attend un résultat « consultable selon le contrat ». La règle est à confirmer.
3. **Correctif PC25/PC27 à reporter en préproduction.** La recette le réapplique après chaque import.
4. **Parcours absents (bloqués) :** canal élève ↔ professeur (PC28), fil enfant ↔ parent (PC29), groupes (PC32). Ces points sont déjà consignés dans les actions manuelles.
5. **Réserves inchangées :**
   - PC23 : ni destinataire ni étape de confirmation pour une séance ajoutée par le parent ;
   - PC30 : texte des messages en D1, arbitrage en cours ;
   - PC33 : consommation réelle des quotas non mesurée ;
   - PC36 : la règle de priorité des réglages entre deux parents n'est pas affichée.

   PC34 (débordement de 9 px à 700 px, zoom 200 %) et PC35 (Edge et lecteur d'écran) restent partiels.
6. **Saisie juste après un pointage du journal (FP06, réserve).** Le navigateur sans interface ne passe pas l'onglet en arrière-plan : le pointage n'a pas pu être provoqué. Le champ en cours de saisie reste stable, mais le scénario est à rejouer dans un navigateur réel.
7. **Constats mineurs :**
   - toujours présents :
     - le compteur `tentatives` vaut 0 après une remise ;
     - `/api/famille/moi` déclare `parent: true` pour le professeur ;
     - le bandeau « Mode connecté » reste affiché après l'expiration de la session ;
     - la liste des échanges est lue par `POST /maquette/famille-echanges` ;
   - corrigé : la coquille « travailaux ».

## Détail des 62 contrôles

| Réf. | Verdict | Preuve |
|---|---|---|
| PC01 | Réussi | Quatre contextes séparés ; bandeau « Compte vérifié par le Worker » pour chacun (élève de 5e : nom et niveau affichés, parent de référence, coparent, professeur). /api/famille/moi : élève rôle visiteur, 11–14 ans ; parent de référence : 1 enfant. Premier passage noté en échec à tort : l’expression du script ne laissait pas passer le « · » du niveau. |
| PC02 | Réussi | Après expiration serveur : appels refusés (401/403) ; travaux affichés après expiration : aucun ; bandeau « Mode connecté » conservé après l’expiration (constat mineur déjà relevé) ; réouverture du compte : OK |
| PC03 | Réussi | Brouillon non envoyé chez le parent de référence (intitulé et alias), puis le coparent dans le même navigateur : aucune trace chez le coparent ; retour chez le parent de référence : brouillon non conservé ; 0 clés de stockage local, préfixées par compte |
| PC04 | Réussi | Envoi 201 /api/professeur/activites, 200 /maquette/famille-echanges ; en base : 1 ligne(s), élève l’élève de 5e ; visible chez l’élève de 5e après rechargement : oui |
| PC05 | Réussi | Envoi 201 /api/professeur/activites, 200 /maquette/famille-echanges ; en base : 1 ligne(s) de classe ; vu par l’élève témoin de la 5e B (5e B) : oui ; vu par l’élève de 5e (5e B) : oui ; vu par l’élève témoin de 5e A : non |
| PC06 | Réussi | Devoir individuel d'l’élève de 5e chez l’élève témoin de la 5e B (même classe) : page non, réponses API non |
| PC07 | Réussi | Envoi 201 /api/famille/activites, 200 /maquette/famille-echanges ; en base : 1 ligne(s) ; liste API de l'élève : 1 occurrence(s) ; visible dans le Bureau : oui |
| PC08 | Réussi | Créations en base : 0 ; sans notion : notion:Please select an item in the list. ; date échue (prof) : echeance:Value must be 12/06/2026 or later. ; date échue (parent) : echeance:Value must be 12/06/2026 or later. ; POST : aucun |
| PC09 | Réussi | En base : 1 résultat(s) 3/5, 0 tentative(s), terminé=1 ; nouveau contexte : « Recette Claude PC04 individuel À rendre : 18 décembre 2026 » |
| PC10 | Réussi | En base : 1 résultat(s) familial(aux) 3/5, terminé=1 ; résultat du devoir du professeur inchangé ; nouveau contexte : « Recette Claude PC07 famille À rendre : 20 décembre 2026 » |
| PC11 | Réussi | Remise reçue par le serveur, réponse coupée (PUT /api/professeur/resultats → serveur 200, réponse coupée) ; affichage pendant la coupure : « Professeur À faire Recette Claude PC05 classe 5e B À rendre : 19 décembre 2026 Professeur À faire Recette Claude PC11 coupure À rendre : 21 » ; après rechargement : Terminé, nouvelle remise proposée : non ; en base : 1 résultat (3/5) |
| PC12 | Réussi | Onglet A : remise 1/5 ; onglet B (ouvert depuis A, réponses différentes) : POST /maquette/journal-agenda 200 {"enregistre":true} / PUT /api/professeur/resultats 200 {"enregistres":0,"refuses":[{"activite":"…"," ; message B : « · À faire 5 réponses sur 5 Relire avant de remettre Vérifie tes choix. Après la remise, tu ne pourras plus modifier cette évaluation. L’hypoténuse mesure 13 cm » ; onglet B rechargé : Terminé ; en base : 1 résultat (1/5), non écrasé |
| PC13 | Réussi | Clic « Marquer comme relu » : PUT /maquette/relectures 200, POST /maquette/famille-echanges 200 ; chez le professeur après rechargement : « Recette Claude PC04 individuel Évaluation · l’élève de 5e · avant le 2026-12-18 l’élève de 5e · Terminé · 3/5 Relu par le professeur À rev » ; chez l’élève de 5e : « · Terminé Travail remis 3 / 5 bonnes réponses Relu par le professeur À revoir 2 questions à reprendre sur les fractions. » ; en base : professeur par le professeur |
| PC14 | Réussi | Clic « Marquer comme relu » (le parent de référence) : PUT /maquette/relectures 200, POST /maquette/famille-echanges 200 ; chez l’élève de 5e : « · Terminé Travail remis 3 / 5 bonnes réponses Relu par la famille À revoir 2 questions à reprendre sur les fractions. Le » ; en base : famille par le parent de référence ; relecture du devoir du professeur inchangée |
| PC15 | Réussi | le coparent voit : Recette Claude PC04 individuel, Recette Claude PC05 classe 5e B, Recette Claude PC07 famille ; formulaire d'attribution : absent ; bouton « Marquer comme relu » : absent ; tentatives directes sur le serveur : relecture 403 {"erreur":"foyer-relecture-seule"}, attribution 403 {"erreur":"foyer-relecture-seule"} ; écritures en base : 0 |
| PC16 | Réussi | Parent non rattaché : l’élève de 5e ou ses travaux à l'écran : non ; dans les réponses du serveur : non ; lectures directes avec l'identifiant d'l’élève de 5e : /maquette/scolarite 200, /maquette/scolarite 200, /api/famille/tableau 200, /maquette/famille-controles 200 ; relecture forcée : 404 {"erreur":"travail-non-remis-ou-hors-perimetre"} ; écritures : 0 |
| PC17 | Réussi | Professeur non rattaché : travaux d'l’élève de 5e à l'écran : non (nom « prénom de l’élève » visible : non) ; dans les réponses du serveur : non ; relecture forcée sur le devoir de classe d'l’élève de 5e : 404 {"erreur":"travail-non-remis-ou-hors-perimetre"} ; écritures : 0 |
| PC18 | Réussi | Brouillon d'l’élève de 5e (2 réponses puis pause) : requêtes d'écriture envoyées : aucune ; résultat en base : 0 ; professeur : « Recette Claude PC18 brouillon Évaluation · l’élève de 5e · avant le 2026-12-23 Aucun résultat remon » ; le parent de référence : « Recette Claude PC18 brouillon · l’élève de 5e · Attribué, non terminé Recette Claude PC11 coupure · » ; le coparent : « (absent) » ; progression du brouillon visible : nulle part ; champs de réponses, de notes ou de fils dans les réponses du serveur : aucun |
| PC19 | Réussi | le parent de référence active l'accord : PUT /maquette/famille-controles 200 {"id":"…","revision":1,"texte":"standard","contraste":f / POST /maquette/famille-echanges 200 {"messages":[]} ; après rechargement : accord enregistré ; l’élève de 5e : IA toujours bloquée, champ de saisie absent, lia-mode {"autorise":false,"reel":false,"sonnet":false,"web":false,"accessible":false,"parental":false} ; en base : le parent de référence: ia=1 rev=1 |
| PC20 | Réussi | le coparent ajoute le second accord (PUT /maquette/famille-controles 200, révision 1). Élève de 5e : lia-mode accessible: true, parental: true ; champ de saisie disponible, en mode simulé. Cas négatif (offre sans IA ou quota épuisé avec deux accords) non joué. |
| PC21 | Réussi | le coparent retire son accord : PUT /maquette/famille-controles 200 {"id":"…","revision":2,"texte":"standard","contraste":f ; l’élève de 5e : IA de nouveau bloquée, champ de saisie absent, guide sans IA disponible ; retour à l'état initial (le parent de référence retire aussi) : le parent de référence: ia=0 rev=2, le coparent: ia=0 rev=2 ; réglages d'accessibilité inchangés : oui |
| PC22 | Réussi | Devoir « PC18 » (échéance 23 déc.) : Liste « : Diviseurs, multiples et nombres premiers École · mer. 23 décembre · Recette Claude PC18 brouillon Suivi pare » ; Mois « : Diviseurs, multiples et nombres premiers École · mer. 23 décembre · Recette Claude PC18 brouillon Suivi pare » ; Kanban « : Diviseurs, multiples et nombres premiers École · mer. 23 décembre · Recette Claude PC18 brouillon Suivi pare » |
| PC23 | Réussi avec réserve | Écritures pendant la saisie : aucune ; à l’ajout : PUT /maquette/agenda ; visible chez le parent de référence : oui, chez l’élève de 5e : non, chez le coparent : non ; le formulaire n’a pas de champ destinataire ni d’étape de confirmation distincte (un seul bouton « Ajouter à mon agenda ») |
| PC24 | Réussi | Fiche ouverte depuis le parcours : Les fractions ; liens de Mon suivi vers les notions : aucun ; écritures pendant la consultation et la question : aucune ; Ma progression avant/après : {"xp":0,"defis":0,"travaux":6,"fractions":"5/5","radar":"mathematiques:8/17,physique-chimie:4/4,svt:5/5,histoire:5/5,geographie:5/5,emc:4/4,technologie:2/2,anglais:1/1,arts-plastiques:1/1,musique:1/1,eps:2/2,francais:10/10"} / identique ; Mon suivi : identique ; D1 (progrès des notions, défis) : inchangée |
| PC25 | Réussi (correctif de recette) | Devoir du professeur (Fractions) et consolidation familiale (Fractions) : 0 question(s) identique(s) sur 5 (Combien valent les deux tiers de 15 ? 5 / Comment simplifier 8/12 ? 2/3 3/4 4/8 Question précédente / Combien valent 2/5 + 1/5 ? 3/10 3/5 2/25…) ; banques différentes Correction apportée par le correctif PC25/PC27 de la recette, pas encore reportée en préproduction. |
| PC26 | Réussi | Question saisie dans « Où bloques-tu ? » puis « Envoyer » : requêtes envoyées : aucune ; affichage : « » |
| PC27 | Réussi (correctif de recette) | Devoir de classe remis à 1/5 : l’élève voit « Terminé · Travail remis · 1 / 5 bonnes réponses · Pas encore de relecture signalée », puis « À revoir : 4 questions à reprendre sur le théorème de Pythagore », avec deux liens : « Revoir le théorème de Pythagore » (/maquette-parcours/parcours?notion=pythagore) et « Planifier une révision » (agenda, notion pré-remplie). Correction apportée par le correctif PC25/PC27 de la recette, pas encore reportée en préproduction. |
| PC28 | Bloqué | Pas de canal élève ↔ professeur : les fils « Profs » de l’élève affichent 0 fil(s) et restent locaux à l’onglet (aucune requête serveur) ; la messagerie serveur ne relie que parent et professeur. |
| PC29 | Bloqué | Pas de fil entre l’enfant et ses parents : les fils de l’élève se limitent à Lia et « restent dans cet onglet, séparés par compte » ; la messagerie serveur ne relie que parent et professeur. |
| PC30 | Réussi avec réserve | le parent de référence → professeur (fil « l’élève de 5e · professeur ») : POST 200, POST 200, POST 200 ; reçu par le professeur dans « l’élève de 5e · Parent » : oui ; réponse reçue par le parent de référence : oui ; visible par le parent témoin : non ; en base : 2 message(s) reliés à le parent de référence, l’élève de 5e et professeur : oui — réserve : le texte des messages est stocké en D1, contraire à AGENTS.md (arbitrage en cours) |
| PC31 | Réussi | le coparent : « Aucun interlocuteur rattaché et autorisé » affiché ; il ne voit pas le fil de le parent de référence : oui. Absence du canal coparent explicitement signalée. |
| PC32 | Bloqué | Aucun groupe de recette pour l’élève de 5e (filtre « Groupes » : 0 fil(s)) : le parcours Groupes n’est pas disponible en préproduction. |
| PC33 | Réussi avec réserve | Aucune requête vers un hôte externe pendant les parcours joués (0) ; affichages : eleve : ; Web : Pas de service commercial Recherche Web et paiement réel indisponibles en recette // parentRef : Changer de compte Choisir ma vue Agenda Lire les quotas Comprendre mes données Lire les quotas Un plafond indique le maximum prévu, pas ce qu’il te reste / Les quotas du forfait simulé s’affichent à part et ne changent p ; Web : Pas de service commercial Recherche Web et paiement réel indisponibles en recette ; consommation réelle des quotas non mesurée (aucun appel IA autorisé envoyé) |
| PC34 | Partiel (écarts) | Largeur 700 px (zoom 200 %) : défilement horizontal (709 px) ; ouverture du travail et démarrage au clavier (Entrée), réponse cochée à la barre d’espace : oui ; focus visible sur 8/8 commandes testées ; erreurs annoncées : alerte role=alert observée au refus de remise (PC12). Parcours complet de remise et de relecture au clavier non rejoué. |
| PC35 | Partiel (mobile réussi) | Chromium à 390 px : eleve bureau ok ; eleve agenda ok ; eleve suivi ok ; eleve discuter ok ; coparent famille ok ; coparent agenda ok. Edge et lecteur d'écran : non joués (outils indisponibles dans la session). |
| PC36 | Réussi avec réserve | l’élève de 5e avant : police 16px ; après réglage de le parent de référence (très grand, contraste, animations réduites) : police 20px, {"childText":"tres-grand","childContrast":"true","childMotion":"true","module":"bureau"} ; après réglage de le coparent (agrandi, sans contraste) : police 18px, {"childText":"agrandi","childContrast":"false","childMotion":"false","module":"bureau"} — le dernier enregistrement l'emporte, la règle de précédence entre parents n'est pas affichée ; accords IA inchangés : oui ; réglages remis à l'état initial |
| PC37 | Réussi | Métiers, Carnet, Atelier, Compte et Aide : réponse 200, session de l’élève conservée, navigation interne à la recette. Seuls liens externes : les sources open data citées sur la page Métiers (data.gouv.fr). |
| PC38 | Partiel (API seulement) | Toujours aucune commande d'archivage dans l'Espace prof. Par l'API, le professeur archive le devoir individuel de test : 204 ; en base : statut « archivee », 1 résultat(s) conservé(s) ; chez l'élève : travail retiré de la liste (avant : affiché) ; chez le professeur : encore affiché ; professeur non rattaché qui tente d'archiver le devoir de classe : 404 {"erreur":"introuvable"}, statut en base « active » |
| FP01 | Réussi | Journal privé actif : coparent, parent de référence, élève ; professeur : non activé |
| FP02 | Réussi | Séances déclarées par l'élève : 4, 80 min au total, pointées le 2026-12-06 (heure réelle de saisie, pas la date de la séance) |
| FP03 | Réussi | Clés du journal de l'élève (40 relevées) retrouvées dans les réponses du serveur : parent de référence 0, coparent 0, professeur 0 (Agenda, Ma progression, Famille ou Enseigner, Mon suivi) |
| FP04 | Réussi | En base : 5 travaux familiaux Démo, 2 remis à 5/5 ; parent de référence : 5/5 travaux, 2 résultat(s) 5/5 affiché(s), formulaire présent ; coparent : 5/5 travaux, 2 résultat(s) 5/5, formulaire absent, bouton « Marquer comme relu » absent |
| FP05 | Réussi | En base : 21 repères parentaux ; servis au parent de référence : 11 (le parent de référence/l’élève de 5e/le coparent), au coparent : 11 (le coparent/l’élève de 5e/le parent de référence), à l'élève : 21 ; parent hors foyer : rien (aucune réponse) ; planning annuel complémentaire : élève 675, parent 68, coparent 68 |
| FP06 | Réussi avec réserve | Saisie dans le formulaire de l'agenda, onglet passé en arrière-plan (état « visible ») puis repris : pointage(s) du journal aucun observé ; reprise de la saisie juste après : même champ, valeur « Révision fractions 2 », focus conservé Le navigateur sans interface ne passe pas l’onglet en arrière-plan : le pointage n’a pas pu être provoqué ; scénario à rejouer dans un navigateur réel. |
| FP07 | Partiel | Débordement horizontal à 390 px (normal / texte 200 %), en px : eleve/agenda 0/0 ; eleve/bureau 0/128 ; eleve/suivi 0/0 ; eleve/progression 0/22 ; eleve/compte 0/0 ; parentRef/famille 0/260 ; parentRef/agenda 0/0 ; parentRef/progression 0/22 Cas WCAG : texte 200 % à 1280 px : Mon Bureau déborde de 17 px (Ma progression et Famille : 0) ; 320 px sans agrandissement : Famille déborde de 27 px (carte des relectures), Mon Bureau et Ma progression : 0. |
| FP08 | Réussi | Focus visible au clavier (25 tabulations par page) : agenda : 25/25 ; bureau : 25/25 |
| FP09 | Réussi | Formulaire familial : notions proposées pour l'élève « Fractions » et « Théorème de Pythagore » seulement ; règle de l'intitulé affichée et reliée au champ (aria-describedby) ; intitulé invalide refusé avant envoi (aria-invalid, aucun POST). Planning mensuel du Bureau : le 15 décembre propose « Ouvrir » (/maquette-parcours/bureau?travail=…&origine=famille&bureauJour=2026-12-15#bureau-travaux) ; après le clic : ?travail=…&origine=famille&bureauJour=2026-12-15, focus sur « Revoir les fractions à deux », détail « Revoir les fractions à deux 15 décembre 2026 · À consulter Cette activité est consultable » ; filtre Terminés sur ce jour : « 1 travail masqué par les filtres Ouvrir Revoir les fractio |
| FP10 | Réussi | Compte témoin (parent hors foyer) : activation du journal enregistrée ; 2 période(s) mesurée(s) après quelques navigations ; « Effacer l'historique » : 0 période restante, journal toujours actif ; « Désactiver et effacer » : 0 période restante, journal désactivé ; journaux de la famille non touchés (71 → 71 lignes) ; écritures envoyées : POST /maquette/journal-agenda, POST /maquette/famille-echanges |
| NV01 | Réussi | Le dimanche 6 décembre, Mon Agenda ouvre « Du 7 au 13 décembre 2026 » ; carte Prochain cours : « Français · Écrire, argumenter et réécrire au collège lundi 7 décembre · 08:00 » |
| NV02 | Réussi | Lundi 7 décembre, six cours aux mêmes horaires et intitulés dans Mon Agenda (vue jour) et Mon Bureau (filtre Cours) : 08:00 Français ; 09:05 Anglais ; 10:20 SVT ; 11:25 Technologie ; 13:05 Histoire-géographie ; 14:35 Entraînement ; séance personnelle 17:20–17:55 (35 min, Devoir) dans l'agenda ; lien du Bureau vers ce jour de l'agenda : /maquette-parcours/agenda?vue=jour&date=2026-12-07 |
| NV03 | Réussi | Mon suivi : prochain cours Français, lundi 7 décembre, 6 cours ce jour-là ; 6 travaux à faire (6 non terminés dans les réponses du serveur) ; travail personnel 3 h 10. « Voir cette journée » ouvre la vue jour du lundi 7 décembre ; « Ouvrir mon premier travail » ouvre Mon Bureau avec « Revoir les fractions à deux » sélectionné (focus et état pressé), au statut « À consulter » (objectif). |
| NV04 | Réussi | Élève : rôles ["eleve","enfant"], classe 5e B · Maths, carte des offres absente ; parent de référence : rôles ["parent"], carte des offres affichée, écritures 0 ; professeur : rôles ["professeur"], carte des offres affichée |
| NV05 | Réussi | Élève : mentions de micro-compétences 4, radar de positionnement présent, jours actifs « » ; parent de référence : micro-compétences de l'élève dans la réponse du serveur absentes, radar absent |
| NV06 | Réussi | Effort de la semaine dans Mon Agenda : « 3 h 10 réalisées » ; travail personnel des 7 derniers jours dans Mon suivi : « 3 h 10 » (hors cours et journal privé) |
| NV07 | Réussi | Ma progression et Défi express (élève) : 5 questions sans bonne réponse dans la page, remise 200, score calculé par le serveur, seconde remise du jour sans nouveau score (nouveau: false), quatre remises invalides refusées (400), remise sans jeton refusée (401), mobile 390 px sans débordement ; parent et professeur : sans défi. Guide : 10 images sur 10, servies en image/jpeg, lien vers les comptes de la recette. Historique Démo relu depuis la D1 : élève 380 cours, 82 activités maison, 27 points famille, 48 notions ; parents 46 points ; professeur 42 séances de la 5e B ; parent hors foyer : rien. Mon Agenda : entrées Démo intégrées aux calques (le bloc « Afficher la démo » et son compteur ont |
| FER1 | Réussi | Fils listés : parent famille, enseignant classe:camarade+classe:enfant, enfant famille+classe, camarade classe ; lectures directes : parent → fil de classe de son enfant 404 ; enseignant → fil du foyer 404 ; camarade de classe → fil de classe de l’enfant 404 ; enfant → fil de classe de sa camarade 404 ; enfant → son fil de classe 200 |
| FER2 | Réussi | Envois : classe 201, foyer 201 ; en base : 1 devoir de classe, 1 travail du foyer ; l'enfant voit 1 devoir de classe et 1 travail du foyer ; sa camarade de classe voit 1 devoir de classe et 0 travail du foyer |
| FER3 | Réussi | Partage de « fractions » deux fois par l'enseignante : 200, 200 ; en base : 1 ligne ; l'enfant voit 1 ressource « Les fractions » → /maquette-parcours/parcours?notion=fractions ; fil du foyer : ressource absente (fils séparés) |
| FER4 | Réussi | Fiche de sa propre classe : 200 ; classe du conjoint (4e B) : 404 {"erreur":"fiche-classe-indisponible"} ; classe d’une autre famille (5e A Maths) : 404 {"erreur":"fiche-classe-indisponible"} ; détail de la classe tierce dans la réponse : aucun |
| FER5 | Réussi | Fils de l'élève : famille, classe 5e A (français) ; mention de la 4e B dans ses devoirs : aucune |
| FER6 | Réussi | Parent sans rôle enseignant : liste des classes 403 {"erreur":"role-professeur-requis"} ; création d'un devoir 403 {"erreur":"role-professeur-requis"} ; fiche de la classe de sa conjointe 404 ; écritures en base : 0 |
| FER7 | Réussi | Fils : classe 4e C (SVT) ; travaux de foyer : 200 0 |

## Limites

- Les contrôles FP et FER sont reconstitués à partir des rapports publics de Dot. Ils ne remplacent ni son cahier de 36 contrôles ni sa grille de 24 contrôles, qui restent à confronter à cette campagne.
- Le cas négatif de PC20 (offre sans IA ou quota épuisé avec deux accords) n'est pas joué.
- Les données créées pendant la campagne (devoirs, remises, relectures, messages, ressources, défi du jour) ont été effacées par le réalignement final de la D1 de recette.
