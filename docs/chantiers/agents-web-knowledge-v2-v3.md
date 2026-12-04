# Web Knowledge V2 et Agentic Web Research V3

Suite des PR #476, #479 et #482 (fusionnées) et de l’ADR 0051. Statut : spécification proposée, implémentation restante, activation interdite avant qualification. Ne pas modifier le périmètre de sécurité existant sans revue humaine.

## Lot A — Qualification V1 (P0)
- [x] Tester hors ligne l’API Lia et l’API professeur avec le vrai Worker et le vrai adaptateur V1 ; seule la réponse du fournisseur est simulée. Vérifier la délégation, la révocation en cours d’appel, le repli sans lien et l’absence de transfert ou de stockage des échanges.
- [ ] Valider le plan Brave applicable, la conservation et le coût ; choisir les hôtes pilotes avec le propriétaire.
- [x] Qualifier Lia en préproduction avec la liaison privée, un compte fictif et un fournisseur réel sur Lumni, puis retirer la liaison temporaire. Voir la [recette V1](agents-web-v1-recette.md).
- [ ] Qualifier le professeur direct avec un fournisseur réel et l’ouverture des liens côté élève. Ne pas activer en production.
## Lot B — Transport sécurisé (P0)
- [ ] Proposer un ADR complémentaire à 0051. Implémenter un service privé de lecture HTTPS, sans cookies ni identifiants, avec validation exacte des hôtes, résolution et connexion protégées contre SSRF/DNS rebinding, refus des IP privées/réservées et redirections non autorisées, limites de taille, temps, type MIME et concurrence. Si le runtime ne permet pas de garantir ces propriétés, refuser la lecture et proposer un transport isolé. Respecter les restrictions d’accès des éditeurs.
- [ ] Réévaluer les permissions plateforme/profil/agent/délégation avant et après chaque appel, y compris révocation concurrente; quotas atomiques et audit sans texte libre. Aucun contournement par cache.
## Lot C — Extraction et contexte (P0/P1)
- [x] Prototyper hors réseau la sélection, la provenance, la validation des citations et le repli sur extraits fictifs. [Contrat et recette](agents-web-v2-cadre-de-lecture.md#prototype-de-recette-hors-réseau).
- [x] Qualifier la composition d’un complément fictif avec les réponses des vraies routes Lia et professeur, sans réseau ni modification du contrat des routes. [Recette Worker](agents-web-v2-cadre-de-lecture.md#recette-sur-les-routes-worker).
- [ ] Extraire du texte borné, sans scripts ni contenu actif; traiter toute source comme donnée non fiable, jamais comme instruction. Filtrer les contenus inadaptés et les données personnelles; empêcher les extraits de déclencher des outils ou de modifier les permissions. Sélectionner des passages pertinents et conserver URL canonique, titre, date de consultation et provenance.
- [ ] Intégrer le contexte aux routes Lia et 22 professeurs via le skill mutualisé existant, préserver le catalogue et les limites du harness. Citer uniquement les sources effectivement consultées; distinguer faits, incertitudes et désaccords. Repli explicite sans Web en cas de refus, timeout ou absence de sources.
## Lot D — Recherche multi-sources (P2)
- [ ] Planifier des recherches bornées à partir des notions autorisées, dédupliquer, croiser des sources indépendantes, vérifier fraîcheur et contradictions, respecter budgets de temps/tokens/appels et restrictions de chaque agent. Aucun accès libre ni transmission de données personnelles. Arrêt déterministe et synthèse avec provenance.
## Lot E — UX, administration et qualification
- [x] Vérifier sur ordinateur et mobile l’[interface autonome de recette](agents-web-v2-cadre-de-lecture.md#interface-autonome-de-recette), pour les réponses fictives Lia et professeur.
- [ ] Afficher état de recherche, citations et erreurs accessibles; gérer activation V2/V3 séparée et désactivée par défaut, budgets et révocations dans le back-office; mettre à jour i18n, documentation et artefacts UX via générateur officiel.
- [ ] Tests unitaires, intégration D1/Worker et E2E Lia/professeurs : refus par défaut, SSRF, redirections, rebinding, injection indirecte, contenu hostile, quotas concurrents, révocation, délégation, citations exactes, absence de fuite et repli. Tests pédagogiques avec sources contradictoires et obsolètes. Lint/build/CI et revue sécurité, CODEOWNER, qualification réelle en préproduction. Ne pas activer en production ni fusionner avant arbitrage humain.

## Critère de livraison
Une CI verte ne suffit pas : démontrer une réponse réellement enrichie par des extraits de sources autorisées et traçables, pour Lia et les professeurs, avec refus et révocation effectifs. Les lots ci-dessus restent à coder et valider; ce document ne constitue pas une implémentation fonctionnelle.

## Conclusions de l’audit conversationnel du 3 décembre

Le chat catalogue, Lia et le professeur direct sont trois parcours différents. Le catalogue privilégie une fiche connue ; Lia synthétise des avis mais ne reprenait pas le fil ; le professeur a un historique borné et ne transmet que la dernière question lors d’un changement d’interlocuteur. Augmenter le modèle, le budget ou le nombre d’avis ne corrige pas ces ruptures. L’index V1 renvoie des liens après la génération : il n’apporte pas de documents à Lia avant sa réponse. Ces problèmes doivent être traités et mesurés indépendamment du Web V2/V3.

### Lot conversationnel P0 : reprise du fil et repli
- [x] Pour une relance reconnue après une réponse de Lia, reprendre jusqu’à six allers-retours du fil actif et la dernière notion pertinente. Le contexte reste éphémère dans le navigateur, couvert par la session courante, filtré côté Worker et pseudonymisé avant le modèle. Il n’est partagé ni avec les agents d’avis ni avec le service Web ; il ne devient pas une source et n’est pas journalisé côté serveur. Un nouveau fil oublie ce contexte.
- [x] N’essayer Lia qu’une fois par message avant le repli catalogue quand elle n’est pas exploitable.
- [x] Sans source, demander un détail ciblé (notion, orientation, métier, accessibilité, projet ou lab) ; afficher qu’aucun agent n’a été consulté et garder la même clarification dans le journal. Pas d’appel au modèle, ni de débit du quota, ni d’avis inventé.
- [x] Exécuter un parcours intégré sur ordinateur et mobile : vrai frontend et vrai Worker, compte fictif, SQLite en mémoire et modèle simulé. Couvrir l’orientation sans source, la reprise d’une notion, la réinitialisation du fil et le repli après synthèse invalide.
- [x] Distinguer une génération déjà en cours d’un budget de session épuisé sur le tuteur et le cadrage d’idée, sans augmenter les budgets, réessayer ni changer les permissions.

### Lot conversationnel P1 : pertinence, consignes et performance
- [x] Reconnaître une adresse initiale non ambiguë (« Clara, … ») ou un nom public en @mention. Ne pas interpréter un nom simplement cité comme un destinataire. Appliquer les limites de spécialité aux agents nommés et aux groupes ; contrôler la matière et le niveau d’un professeur quand la notion est connue.
- [ ] Vérifier en préproduction que l’élève distingue « discuter avec Lia », « demander un avis » et « ouvrir une fiche », et comprend pourquoi un avis manque.
- [ ] Distinguer une demande d’explication d’une demande de faire le devoir. Aligner la longueur affichée sur celle réellement utile par classe. Réserver les citations aux affirmations vérifiables, sans les inventer pour les questions de clarification.
- [ ] Évaluer 0, 1 puis 2 avis à modèle constant et mesurer la latence et les replis. Tester séparément la continuité avec le Web désactivé et la pertinence des citations avec le Web activé. Aucun changement de modèle, d’autorisation ou de quota n’est inclus dans le premier incrément.

Les correctifs conversationnels ont été fusionnés dans la PR #485. La #482, également fusionnée, a livré les tests V1 et le cadrage V2/V3, sans changer l’activation du Web. La suite est suivie dans une PR distincte.

### Recette conversationnelle locale et validation réelle

Après `npm run build`, lancer `node --test tests/e2e/lia-integration.test.mjs` avec Chromium Playwright installé. Le test transporte les requêtes vers le Worker de cette branche en mémoire, avec un compte fictif ; aucune requête de test n’est adressée à KermicLab.online ni à un fournisseur de modèle. Il valide les interactions UI/API, pas la qualité d’un modèle ni les liaisons Cloudflare déployées.

La préproduction privée existe avec un modèle simulé, sans liaison Web. Ces étapes restent à jouer pour qualifier un modèle réel ; la qualification Web est décrite séparément dans la recette V1 :

Avec un compte de test autorisé, le Web désactivé et des messages fictifs uniquement :

1. Dans Discussions, saisir « Clara, j’hésite après la troisième ». Vérifier le routage, la demande d’un détail concret en l’absence de source et l’absence de consommation du quota.
2. Essayer « Conseiller accessibilité : j’ai du mal à lire les consignes », puis préciser avec une notion publiée. Vérifier la différence entre une clarification sans consultation et un avis réellement affiché.
3. Démarrer un fil sur les fractions, demander « Un autre exemple ? », puis choisir « Nouvelle conversation » et renvoyer la même relance. Vérifier que l’ancien sujet n’est repris qu’avant la réinitialisation.
4. Adresser une notion à un professeur d’une autre matière. Vérifier que l’avis non fourni n’est pas attribué au professeur. Répéter sur mobile et ordinateur.
5. Avec une indisponibilité du fournisseur simulée en environnement isolé, vérifier le repli catalogue sans seconde tentative Lia.

Noter le commit, le contexte de test et le résultat de chaque étape. Les tests locaux avec modèle ou API simulés ne remplacent pas cette recette. Le workflow de la PR ne déploie pas de préproduction.


## Recette conversationnelle : relais à un professeur

Après une notion du catalogue ou une réponse de Lia ancrée dans une notion, une mention seule (par exemple `@maths`) reprend cette notion si un professeur demandé est actif et couvre sa matière et son niveau. Seul l’identifiant public de la notion est repris : pas de texte des échanges, ni de recherche Web pour ce relais. Sans notion compatible ou après « Nouvelle conversation », Lia demande une précision sans appel au modèle. Une nouvelle question explicite reste prioritaire.

Le navigateur envoie les cookies pour `/api/lia` uniquement lorsque l’API est sur la même origine, comme en préproduction derrière Cloudflare Access. Une API sur une autre origine continue de ne recevoir que le jeton de compte, sans cookie du navigateur.

### Suite Web V2

Le [cadre de lecture V2](agents-web-v2-cadre-de-lecture.md) propose un premier incrément hors réseau, avec des extraits de test approuvés et traçables. Il ne valide ni le transport HTTPS de pages, ni l’intégration des résultats Brave au modèle. Le [pilote V1](agents-web-v1-recette.md#résultat-du-pilote-lia-du-3-décembre-2026) n’a qualifié que Lia et sa délégation Maths.
