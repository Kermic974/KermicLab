# Outillage de lancement : paiement, comptabilité, CRM, infrastructure

**Niveau : analyse, aucune configuration.** Rédigée le 2026-12-07. Aucun compte n'a été créé et aucune donnée réelle n'a été utilisée.
Complète le chantier [TVA et paiement](tva-paiement.md) ainsi que les ADR [0031](../decisions/0031-souscriptions-financier.md) et [0036](../decisions/0036-finance-simplifiee.md).

> **Méthode et limites.** Le réseau de la session de rédaction bloquait `stripe.com`, `pennylane.com`, `brevo.com`,
> `impots.gouv.fr` et `developers.cloudflare.com`. Les chiffres « vérifiés » ci-dessous viennent d'extraits des
> **pages officielles** (URL citées), lus le **2026-12-07** dans les résultats d'un moteur de recherche, sans chargement
> de la page complète. Chaque montant doit être relu sur la page en direct avant signature.
> Légende : **[F]** fait sourcé · **[E]** estimation de l'analyste · **[NV]** non vérifié ou non documenté.

## 1. Verdict en 5 lignes

1. **Garder Stripe Billing.** La brique est déjà intégrée et coûte environ 0,41 € par paiement (≈ 5,6 % d'un panier de 7,26 € TTC) **[F/E]**. C'est la seule des trois options qui prépare Connect.
2. **Garder Pennylane, sans s'engager sur Basique.** Pennylane est plateforme agréée et la réception électronique est obligatoire depuis le 1er septembre 2026 **[F]** ; son connecteur Stripe est natif **[F]**. En revanche, le plafond de 1 200 factures par an est atteint vers **85 abonnés actifs** si chaque facture Stripe, essais à 0 € compris, y est comptée. Ce point n'est pas documenté **[NV]**.
3. **Brevo Gratuit suffit au lancement**, tant qu'aucun envoi ne dépasse 300 e-mails dans la journée **[F]**. Il ne doit contenir que les contacts adultes qui paient, jamais de données d'enfants ni de données pédagogiques.
4. **Cloudflare convient**, mais sa facture ne ventile pas prod, préprod et benchmarks. Il faut des comptes séparés ou une clé de répartition calculée par l'API **[E]**.
5. **Le premier poste de coût est le cabinet, pas les logiciels.** L'alternative Paddle (« marchand officiel ») ne revient moins cher que si le cabinet baisse ses honoraires. Elle double les frais par paiement et ferme la porte à Connect **[E]**.

## 2. Options comparées

| | **A. Hypothèse** | **B. Sans logiciel comptable** | **C. Marchand officiel** |
|---|---|---|---|
| Paiement | Stripe Billing | Stripe Billing | Paddle (vendeur en titre auprès du client) |
| Comptabilité | Pennylane (connecteur Stripe) + cabinet | Exports CSV Stripe → outil et plateforme agréée du cabinet | Relevés Paddle → Pennylane Basique + cabinet |
| CRM / e-mails | Brevo Gratuit | Brevo Gratuit | Brevo Gratuit |
| Infra / IA | Cloudflare | Cloudflare | Cloudflare |
| Coût de changement | nul | faible (on retire Pennylane) | **élevé** : réécrire paiement, webhooks, droits et parcours d'essai |
| Connect plus tard | oui | oui | **non** (pas d'équivalent pour reverser aux prestataires) **[NV]** |

Dans ce dépôt, Stripe n'apparaît que dans le chantier TVA et dans une exception gitleaks qui cite `worker/recette/stripe/service.mjs`, fichier absent de `main`. Le coût de changement repose donc sur le constat du propriétaire : la brique est intégrée ailleurs.

## 3. Tarifs, quotas et frais (relevés le 2026-12-07)

| Brique | Élément | Valeur | Statut / source |
|---|---|---|---|
| Stripe | Carte standard de l'EEE | 1,5 % + 0,25 € | [F] [stripe.com/en-fr/pricing](https://stripe.com/en-fr/pricing) |
| Stripe | Carte premium de l'EEE | 2,8 % + 0,25 € ou 1,9 % + 0,25 € selon la page | [NV] les deux pages divergent ([moyens de paiement locaux](https://stripe.com/en-fr/pricing/local-payment-methods)) |
| Stripe | Carte du Royaume-Uni / internationale / conversion de devise | 2,5 % + 0,25 € / 3,15 % à 3,25 % + 0,25 € / +2 % | [F] mêmes pages, date de mise à jour incertaine |
| Stripe Billing | Paiement à l'usage | 0,7 % du volume Billing ; formule annuelle à paliers : 0,67 % au-delà | [F] [stripe.com/billing/pricing](https://stripe.com/billing/pricing) |
| Stripe Tax | Sans code | 0,5 % du volume, seulement là où l'entreprise est immatriculée ; API : 0,45 € par transaction (page européenne) | [F] [aide Stripe Tax](https://support.stripe.com/questions/understanding-stripe-tax-pricing), [stripe.com/tax/pricing](https://stripe.com/tax/pricing) |
| Stripe | Litige | 15 $ reçus, plus 15 $ si l'on conteste (montant en euros non trouvé) | [F en USD] [stripe.com/pricing](https://stripe.com/pricing) ; frais non rendus si le litige est perdu ([aide](https://support.stripe.com/questions/disputes-on-a-refunded-transaction-faq?locale=fr-FR)) |
| Stripe | Remboursement : frais initiaux rendus ? | supposés non rendus | [NV] non confirmé pendant cette session |
| Stripe Connect | Tarification gérée par la plateforme | 2 € par compte actif dans le mois + 0,25 % + 0,10 € par versement ; « Stripe gère la tarification » : 0 € de frais de plateforme | [F] [page Connect en euros](https://stripe.com/en-es/connect/pricing) ; page française non lue |
| Pennylane | Starter / Basique / Essentiel / Premium | 7 / 14 / 24 / 79 € HT par mois, 1 utilisateur | [F] extrait de [pennylane.com/fr/tarifs](https://www.pennylane.com/fr/tarifs?size=medium) ; une autre grille (5 utilisateurs) affiche 49 / 99 / 298 € ([tarifs « large »](https://www.pennylane.com/fr/tarifs/large)) **[NV] à réconcilier** |
| Pennylane | Plafond de factures | 1 200 par an (1 utilisateur), 2 400 (5), 3 600 (10) ; « toutes les factures sont comptabilisées : factures de vente, factures d'achat, notes de frais » ; en cas de dépassement, invitation à changer d'offre | [F] [FAQ nouvelle tarification](https://help.pennylane.com/fr/articles/562226-questions-frequentes-des-entreprises-sur-la-nouvelle-tarification) |
| Pennylane | **Les factures Stripe Billing importées comptent-elles dans le plafond ?** | **Non documenté.** Le connecteur importe les factures finalisées « Ouverte » ou « Payée » dans les Ventes, donc a priori comptées | **[NV]** question 1 (§9) |
| Pennylane | Plateforme agréée (PA) | immatriculée à titre définitif depuis décembre 2025, selon Pennylane | [F, source éditeur] [aide Pennylane](https://help.pennylane.com/fr/articles/825848-tout-savoir-sur-la-conformite-de-la-plateforme-agreee-pennylane) ; à recouper avec la liste publiée sur impots.gouv.fr |
| Brevo | Gratuit | 300 e-mails par jour (9 000 par mois), sans limite de durée ; CRM : 1 pipeline, 50 affaires ouvertes | [F] [aide Brevo](https://help.brevo.com/hc/en-us/articles/208589409-About-Brevo-s-pricing-plans), [brevo.com/pricing.md](https://www.brevo.com/pricing.md) |
| Brevo | Starter | à partir de 9 $ par mois pour 5 000 e-mails ; ≈ 7 € en euros | [F en USD] ; [NV en EUR] |
| Cloudflare | Workers Paid | 5 $ par mois et par compte ; 10 M de requêtes et 30 M de ms CPU incluses ; au-delà, 0,30 $ par million de requêtes et 0,02 $ par million de ms CPU | [F] [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) |
| Cloudflare | Workers AI | 0,011 $ pour 1 000 neurons ; 10 000 neurons par jour inclus | [F] [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/index.md) |
| Cloudflare | Facture | facture par compte, en USD (paiement en stablecoin documenté) ; usage facturé à terme échu, forfaits d'avance ; lignes par produit | [F] [politique de facturation](https://developers.cloudflare.com/billing/understand/billing-policy/), [paiements en stablecoin](https://developers.cloudflare.com/billing/payment-methods/stablecoin-payments/) ; facture en EUR [NV] |
| Paddle | Paiement à l'usage | 5 % + 0,50 $ par transaction, avec un tarif sur mesure en dessous de 10 $ | [F, source éditeur] [paddle.com/pricing](https://www.paddle.com/pricing) |

## 4. Intégrations : connecteur natif, import de fichiers ou API

| Flux | Type | Détail |
|---|---|---|
| Stripe → Pennylane | **Connecteur natif** [F] | Inclus dans tous les abonnements, dans le sens Stripe → Pennylane seulement. Il importe les transactions et les factures Billing finalisées. Les frais Stripe sont identifiés en frais bancaires, et les factures Billing sont rapprochées automatiquement des transactions Stripe ([aide](https://help.pennylane.com/fr/articles/18784-connecter-stripe-a-pennylane)). La reprise des avoirs (*credit notes*) n'est pas documentée **[NV]**. |
| Stripe → back-office KermicLab | **API à développer** | Webhooks signés et idempotents, déjà prévus ([issue #121](https://github.com/Kermic974/KermicLab/issues/121)). Ils alimentent la conversion et la marge par offre. |
| Stripe → Brevo | **API à développer** (recommandé) | Le Worker pousse un contact adulte avec son offre et son statut. Aucun connecteur natif n'a été vérifié : ne pas brancher une application qui recopierait les métadonnées Stripe. |
| Cloudflare → Pennylane | **Import du PDF** | Aucun connecteur Cloudflare trouvé **[NV]** : facture PDF déposée ou reçue par e-mail, rapprochée du débit carte. |
| Cloudflare → ventilation par environnement | **API à développer** ou comptes séparés | La facture ne distingue pas les environnements. |
| Brevo → Pennylane | Import du PDF | Seulement à partir d'une offre payante. |
| Stripe → cabinet (option B) | Import CSV | Rapports de rapprochement des versements Stripe, traités par le cabinet. |
| Paddle → Pennylane (option C) | Import PDF/CSV **[NV]** | Relevés de versements Paddle. |

## 5. Cinq cas concrets

| Cas | A. Stripe + Pennylane | B. Stripe + CSV au cabinet | C. Paddle |
|---|---|---|---|
| **1. Essai annulé sans débit** | Stripe crée une facture à 0 € « Free trial » au début de l'essai **[F]** ([docs](https://docs.stripe.com/billing/subscriptions/trials)). Avec « annuler si aucun moyen de paiement », aucune facture n'est émise à la fin **[F]**. La facture à 0 € « Payée » est probablement importée par Pennylane et pourrait compter dans le plafond **[NV]**. Le back-office l'exclut du chiffre d'affaires (statut d'essai, `amount_paid = 0`). | Rien à comptabiliser ; il faut filtrer les lignes à 0 € des exports. | Aucune transaction. |
| **2. Abonnement encaissé puis remboursé** | Paiement, puis avoir Stripe. Frais de la transaction initiale probablement perdus **[NV]**. Reprise de l'avoir dans Pennylane : **[NV]**. Il faut régulariser la TVA, corriger les données de transaction et déclarer un paiement négatif (prestation de services). Back-office : CA = payé − remboursé. | Le cabinet saisit l'avoir à la main depuis l'export. | Paddle rembourse et régularise la taxe ; KermicLab voit seulement un versement net plus faible. |
| **3. Virement Stripe groupé avec frais** | Natif : on rapproche chaque facture de sa transaction Stripe, pas du virement bancaire global. Le versement devient un virement interne, les frais une charge bancaire **[F]**. | Rapport de rapprochement des versements en CSV, puis saisie ou import du cabinet : 1 à 2 h par mois **[E]**. | Un relevé mensuel, net des frais. |
| **4. Facture Cloudflare** | PDF en USD ; débit carte en EUR avec frais de change éventuels. Rapprochement manuel dans Pennylane, avec un écart de change. La TVA d'un prestataire étranger (autoliquidation ?) est à confirmer par le cabinet **[NV]**. Ventilation : (a) un compte Cloudflare par usage (prod, préprod, benchmarks), soit 5 $ de minimum chacun et une facture propre ; ou (b) une clé de répartition mensuelle tirée de l'API d'analyse de Cloudflare (requêtes et neurons par Worker, nommage `-prod`, `-preprod`, `-bench`) et saisie en analytique dans Pennylane. | Identique, ventilation dans un tableur. | Identique. |
| **5. Première vente à un établissement** | Devis, bon de commande, facture B2B. Depuis le 1er septembre 2026, l'établissement assujetti reçoit par plateforme agréée ; KermicLab (PME) doit émettre en électronique au plus tard le 1er septembre 2027 **[F]**. Stripe n'est pas une plateforme agréée : émettre la facture B2B depuis Pennylane, payée par virement ou par un lien de paiement Stripe. Un établissement public reçoit par Chorus Pro : la prise en charge par Pennylane est **[NV]**. | Le cabinet ou son outil émet la facture ; délai à prévoir. | Paddle facture en son propre nom : un acheteur public ou privé peut refuser un vendeur étranger **[E]**. Mieux vaut sortir le B2B de Paddle, ce qui fait **deux circuits**. |

### Connect : à valider avant toute activation

Ce sujet est distinct du lancement. Il faut faire valider par le cabinet, et au besoin par un juriste :

1. le modèle de flux : facturation pour compte de tiers ou autofacturation, et qui émet la facture au client final ;
2. la TVA sur la commission de KermicLab et la facturation électronique de cette commission ;
3. les obligations déclaratives des opérateurs de plateforme (DAC7 et déclaration des revenus des vendeurs) **[NV]** ;
4. la vérification d'identité des prestataires par Stripe ;
5. le coût, si KermicLab fixe la tarification de ses prestataires : 2 € par compte actif et par mois, plus 0,25 % + 0,10 € par versement **[F]**.

Paddle (option C) ne couvre pas ce besoin.

## 6. Coûts mensuels et annuels

### Hypothèses [E]

- **Abonnés mensuels actifs** : 50, 200 et 1 000, dont **85 % réellement payants**. Les 15 % restants sont en essai ou sous coupon à 100 %.
- **Panier moyen HT** : 6,69 €. Répartition des offres de l'ADR 0036 : Solo 4,99 € (50 %), Parent 7,99 € (40 %), Professeur supposé à 9,99 € (10 %).
- **TVA** : 8,5 % (clientèle supposée réunionnaise), soit un panier de **7,26 € TTC**. Les ventes vers la métropole sont à confirmer au §7.
- **Chiffre d'affaires** : uniquement les paiements encaissés et non remboursés, hors essais, coupons gratuits et sandbox.
- **Cycle de vie** : résiliation 6 % par mois, conversion des essais 40 %, remboursements 2 % des paiements, litiges 0,2 %.
- **Factures Pennylane** : factures payées + factures à 0 € d'essai + avoirs + 180 factures fournisseurs par an.
- **Paliers Pennylane supposés** : 14 € (1 200 factures), 49 € (2 400), 99 € (3 600), 298 € au-delà (devis) **[NV]**. L'option **A′** importe seulement les transactions, sans les factures Stripe, et reste sur Basique ; elle est à valider avec Pennylane et le cabinet.
- **E-mails Brevo** : environ 20 par abonné et par mois (accueil, relances d'essai, lettre mensuelle) ; les reçus de paiement sont envoyés par Stripe. Gratuit jusqu'à 200 abonnés en étalant les envois ; Starter ≈ 25 € HT à 1 000 (≈ 17 000 e-mails par mois) **[E]**.
- **Cloudflare** : 5 $ par compte ; le coût des tokens IA est déjà modélisé dans le back-office (ADR 0031), donc exclu ici. 1 $ = 0,86 €.
- **Cabinet** : 150 / 200 / 350 € HT par mois en A, plus en B (davantage de saisie), moins en C (une seule contrepartie) **[E, à remplacer par un devis]**.
- **Travail manuel** valorisé à 35 € de l'heure : A 2 / 3 / 5 h ; B 4 / 7 / 15 h ; C 1,5 / 2 / 3 h par mois.
- Stripe Tax non activé au lancement (+1,6 / 6 / 31 € par mois s'il l'est).

### Résultats en € HT par mois (annuel = × 12)

| Actifs (payants) | CA encaissé | Option | Fixe (logiciels) | Frais de paiement | Cabinet | Travail manuel | **Total / mois** | **Total / an** | % du CA |
|---|---|---|---|---|---|---|---|---|---|
| 50 (43) | 288 | A | 18 | 19 | 150 | 70 | **257** | 3 084 | 89 % |
| | | B | 4 | 19 | 200 | 140 | **363** | 4 356 | 126 % |
| | | C | 18 | 34 | 120 | 53 | **225** | 2 700 | 78 % |
| 200 (170) | 1 137 | A (2 567 factures par an → palier 3 600) | 103 | 74 | 200 | 105 | **482** | 5 784 | 42 % |
| | | A′ (transactions seules) | 18 | 74 | 200 | 105 | **397** | 4 764 | 35 % |
| | | B | 4 | 74 | 280 | 245 | **603** | 7 236 | 53 % |
| | | C | 18 | 135 | 150 | 70 | **373** | 4 476 | 33 % |
| 1 000 (850) | 5 687 | A (12 114 factures par an → devis) | 327 | 370 | 350 | 175 | **1 222** | 14 664 | 21 % |
| | | A′ | 43 | 370 | 350 | 175 | **938** | 11 256 | 17 % |
| | | B | 29 | 370 | 450 | 525 | **1 374** | 16 488 | 24 % |
| | | C | 43 | 674 | 200 | 105 | **1 022** | 12 264 | 18 % |

Lecture : les frais de paiement de C (5 % + 0,50 $ sur un panier de 7,26 €, soit ≈ 11,6 %) sont **le double** de ceux de Stripe (≈ 5,6 %). L'avantage de C repose entièrement sur une baisse supposée des honoraires du cabinet. Sur 3 ans, le coût de migration (paiement, webhooks, droits, essais, recette) doit être ajouté **[E]**. La formule annuelle (−17 %) divise par douze les frais fixes par paiement : 0,25 € une fois par an au lieu de douze fois.

## 7. Obligations à La Réunion

### Établi (sources DGFiP / BOFiP, lues en extraits le 2026-12-07)

- **Champ** : un opérateur établi en Martinique, en Guadeloupe ou à La Réunion est concerné par la facturation électronique **et** par l'e-reporting, car la TVA s'y applique. Guyane et Mayotte en sont exclues ([fiche DOM-COM](https://www.impots.gouv.fr/sites/default/files/media/1_metier/2_professionnel/EV/2_gestion/290_facturation_electronique/fiches_reforme/fiche-domcom.pdf), [FAQ outre-mer](https://www.impots.gouv.fr/foire-aux-questions-outre-mer)). Les ventes aux particuliers relèvent de l'e-reporting (art. 290-I du CGI).
- **Calendrier** : réception électronique obligatoire pour toutes les entreprises depuis le **1er septembre 2026**. Émission et e-reporting (transactions et paiements) au **1er septembre 2027** pour les PME et micro-entreprises ; une entrée anticipée est possible ([economie.gouv.fr](https://www.economie.gouv.fr/tout-savoir-sur-la-facturation-electronique-pour-les-entreprises), [impots.gouv.fr](https://www.impots.gouv.fr/professionnel/questions/partir-de-quand-suis-je-concerne-par-la-reforme-de-la-facturation)).
- **Plateforme agréée** : l'entreprise transmet ses factures et ses données par une plateforme agréée par l'État, qu'elle doit désigner ([guide pratique DGFiP](https://www.impots.gouv.fr/sites/default/files/media/1_metier/2_professionnel/EV/2_gestion/290_facturation_electronique/guide_pratique_facturation_electronique.pdf)).
- **E-reporting B2C** : la fréquence dépend du régime de TVA : tous les 2 mois en franchise en base, tous les mois au RSI, 3 fois par mois au réel normal mensuel. Les **données de paiement** visent les prestations de services, sauf option pour les débits ([fiche transactions](https://www.impots.gouv.fr/sites/default/files/media/1_metier/2_professionnel/EV/2_gestion/290_facturation_electronique/fiches_reforme/fiche-e-reporting_transactions.pdf), [fiche paiements](https://www.impots.gouv.fr/sites/default/files/media/1_metier/2_professionnel/EV/2_gestion/290_facturation_electronique/fiches_reforme/fiche-e-reporting_paiements.pdf), [BOI-TVA-DECLA-20-30-60](https://bofip.impots.gouv.fr/bofip/13901-PGP.html/identifiant=BOI-TVA-DECLA-20-30-60-20260930)). Un abonnement KermicLab est une prestation de services : **les données de paiement sont dues**, sauf option pour les débits.
- **Taux à La Réunion** : 8,5 % (normal) et 2,1 % (réduit) ([BOI-TVA-GEO-20-10](https://bofip.impots.gouv.fr/bofip/343-PGP.html/identifiant%3DBOI-TVA-GEO-20-10-20190605)).

### À confirmer par le cabinet

- Légifrance indique que l'**article 296 du CGI a été abrogé** par l'ordonnance n° 2025-1247 du 17 décembre 2025, et que les taux seraient repris à l'article L. 213-151 du CIBS ([Légifrance](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000028419532)). Il faut vérifier le texte en vigueur.
- **Taux appliqué à un particulier en métropole** abonné depuis La Réunion (8,5 % ou 20 %), et traitement des clients de l'UE et hors UE. Les échanges entre la métropole et les DOM suivent des règles propres ([BOI-TVA-GEO-20-40](https://bofip.impots.gouv.fr/bofip/792-PGP.html/identifiant=BOI-TVA-GEO-20-40-20240724), [FAQ DOM → métropole](https://www.impots.gouv.fr/portail/professionnel/questions/depuis-un-dom-je-realise-une-prestation-de-service-pour-un-client-en)). Cela décide de l'activation de Stripe Tax.
- **Exonération d'enseignement** (art. 261-4-4° du CGI) : vraisemblablement inapplicable à un abonnement en ligne **[NV]**.
- Une fiche DGFiP annonce la **suppression du régime simplifié d'imposition au 1er janvier 2027**, ce qui changerait la fréquence d'e-reporting **[NV]**.
- Faut-il déclarer en e-reporting les factures à 0 € d'essai ? Quel traitement pour un établissement public (Chorus Pro) ?
- La plateforme agréée de KermicLab est-elle **déjà désignée** pour la réception obligatoire depuis le 1er septembre 2026 ?

### Données personnelles

Le CRM ne reçoit que l'adresse e-mail de l'**adulte payeur** (parent, professeur, contact de l'établissement), son offre, son statut d'essai ou d'abonnement et son consentement marketing. Il ne reçoit **jamais** de données pédagogiques, de conversations, ni d'identité ou de coordonnées d'enfants, conformément aux principes d'AGENTS.md §1 et §4. Une offre Solo souscrite pour un mineur est rattachée à l'adulte payeur.

## 8. Choix pour le lancement et seuils de changement

**Choix : A′.** Stripe Billing (sans Stripe Tax tant que le cabinet n'en a pas confirmé le besoin), Pennylane Basique comme plateforme agréée et outil du cabinet, Brevo Gratuit alimenté par le Worker, Cloudflare. Les factures Stripe ne sont synchronisées dans Pennylane que si la question 1 confirme qu'elles ne font pas dépasser le plafond.

| Seuil mesurable | Action |
|---|---|
| Plus de 1 000 factures sur 12 mois glissants dans le compteur Pennylane (≈ 75 à 85 actifs en A) | Passer en A′ ou à l'offre supérieure ; demander un devis |
| Coût de l'outillage (logiciels + cabinet + manuel) > 30 % du CA encaissé pendant 3 mois après 200 actifs | Renégocier le cabinet ; réévaluer C |
| Rapprochement manuel > 6 h par mois | Automatiser (API Pennylane, règles de rapprochement) |
| Envois Brevo > 300 dans la journée, ou > 250 contacts marketing | Brevo Starter |
| Ventes hors de La Réunion > 20 % du CA, ou immatriculation TVA dans plus de 2 juridictions | Activer Stripe Tax ; réévaluer un marchand officiel |
| Litiges > 0,5 % des paiements, ou frais Stripe > 7 % du CA (paniers trop faibles) | Pousser la formule annuelle ; revoir les moyens de paiement |
| Benchmarks > 20 % de la facture Cloudflare, ou facture > 100 $ par mois | Compte Cloudflare séparé pour les benchmarks |
| Premier prestataire prêt à être payé par KermicLab | Lancer la validation Connect (§5) ; pas d'activation avant |

## 9. Les trois questions à poser

1. **À Pennylane** : les factures Stripe Billing synchronisées, y compris les factures d'essai à 0 € et les avoirs, comptent-elles dans le plafond annuel (1 200 / 2 400 / 3 600) ? Peut-on synchroniser seulement les transactions Stripe tout en restant conforme pour l'e-reporting B2C ? Quel est le tarif au-delà de 3 600 factures ?
2. **Au cabinet** : quel taux de TVA appliquer à un particulier de métropole (et de l'UE) abonné depuis La Réunion, après l'abrogation de l'article 296 du CGI ? Quel régime de TVA et quelle option (débits ou encaissements) retenir pour l'e-reporting des paiements ? Quels honoraires mensuels à 50, 200 et 1 000 abonnés si le cabinet travaille dans Pennylane ?
3. **À Stripe** : quels sont les tarifs français en vigueur (carte premium, frais rendus ou non sur un remboursement, litige en euros) ? Peut-on démarrer un essai sans facture à 0 € ? Et, pour Connect, quelle est la définition d'un « compte actif » et quelles obligations déclaratives de plateforme Stripe prend en charge pour un opérateur établi à La Réunion ?
