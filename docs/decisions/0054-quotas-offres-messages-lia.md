# ADR 0054 — Quotas d'offres : messages à Lia par mois, garde-fous techniques inchangés

- Date : 2026-12-12 — Statut : **proposé** (à valider par le propriétaire)
- Origine : décision 2 du 8 décembre 2026, option A, de la [fiche de décisions](../chantiers/decisions-mise-en-production-refonte.md).
- Cette ADR est une condition d'entrée de la migration 0023 (offres des comptes). Voir le [plan du schéma](../chantiers/preprod-claude-et-schema-production.md), § 4.

## Contexte

En production, deux mécanismes limitent l'IA :

- L'ADR 0016 plafonne une session du tuteur en tokens générés (`LIMITE_TOKENS_SESSION`, 1 000 par défaut). Elle plafonne aussi chaque appel (`MAX_TOKENS_APPEL`).
- Lia et l'équipe professorale comptent des échanges par compte et par jour UTC (table `equipe_llm_v2`). La limite vient de l'offre (`limites.equipeJour`). Le registre la plafonne (`LIA_ECHANGES_JOUR`, `EQUIPE_ECHANGES_JOUR`).

Ces limites protègent le budget. Elles ne disent pas à une famille ce que comprend son offre. Elles ignorent aussi les enfants et les élèves rattachés.

La préproduction a testé un autre modèle :

- une unité est un message envoyé à Lia ;
- le compteur est tenu par compte payeur, par périmètre (`solo`, `parent`, `enseignant`) et par mois civil à l'heure de La Réunion ;
- un parent ou un enseignant délègue une part de son quota à chaque enfant ou élève, avec un détail par compte.

Le 8 décembre, le propriétaire a retenu ce modèle (décision 2). Il a aussi retenu la grille des offres de la préproduction, en mensuel et en annuel (décision 1). Il a demandé une ADR qui décrive les deux niveaux de quota.

## Décision

### 1. Deux niveaux de quota

| | Quota d'offre | Garde-fous techniques |
|---|---|---|
| But | Dire ce que comprend l'offre | Protéger le budget et empêcher les abus |
| Unité | Un message à Lia | Tokens, appels ou échanges, selon le module |
| Période | Mois civil, heure de La Réunion | Session, appel ou jour |
| Montré à l'utilisateur | Oui : plafond, consommé, restant, date de renouvellement | Seulement quand il refuse |
| Réglé par | L'offre (back-office, Souscriptions), dans les bornes du registre | Le registre (ADR 0019) et les réglages à chaud |

Le quota d'offre ne remplace aucun garde-fou. Ceux-ci restent en vigueur, inchangés :

- le plafond par session de l'ADR 0016 (`LIMITE_TOKENS_SESSION`) et le budget par appel du tuteur (`MAX_TOKENS_APPEL`) ;
- le budget par réponse de Lia (`MAX_TOKENS_LIA`) et le plafond quotidien `LIA_ECHANGES_JOUR` ;
- le bail d'un échange en cours : un seul message est traité à la fois par compte ;
- le quota quotidien de la recherche Web (`WEB_RESEARCH_APPELS_JOUR`) ;
- les limites des autres modules : défi, cahiers, conversation directe avec un professeur.

Un garde-fou peut refuser un message alors que le quota d'offre n'est pas épuisé. Ce refus garde son propre code (§ 6) : l'utilisateur ne doit pas croire qu'il a épuisé son offre.

Le quota d'offre s'applique même quand `CONTROLE_ACCES_ACTIF` vaut `false`, comme la limite quotidienne actuelle (ADR 0047).

### 2. Ce qui compte pour une unité

Une unité est une requête `POST /api/lia` qui atteint l'appel au modèle. Une demande de résumé du fil passe par cette route et compte donc aussi.

Ne comptent pas :

- une requête refusée avant l'appel : message invalide ou trop long, modération, données personnelles ;
- une réponse donnée sans modèle : ressources d'aide, réponse « sans source » ;
- une requête refusée par un garde-fou ou par le quota d'offre.

Un message compte pour une seule unité. Le nombre d'agents consultés, le modèle (Haiku ou Sonnet) et une éventuelle recherche Web n'y changent rien.

L'unité est débitée juste avant le premier appel au modèle. Elle n'est pas rendue si l'appel échoue ou expire, ni si la validation rejette la réponse. C'est la règle de prudence de l'ADR 0016 (§ 5) et celle du compteur quotidien actuel. Un compteur rendu en cas d'échec pourrait être contourné en provoquant des expirations.

### 3. Période

- La période est le mois civil à l'heure de La Réunion (`Indian/Reunion`, UTC+4, sans heure d'été), notée `AAAA-MM`.
- Le compteur repart à zéro le 1er du mois à 0 h, heure de La Réunion, soit à 20 h UTC le dernier jour du mois précédent.
- Les messages non utilisés ne sont pas reportés au mois suivant.
- Le quota reste mensuel pour une offre payée à l'année. L'annuel change le prix (dix mois), pas le quota.
- Une offre prise en cours de mois donne tout le quota du mois, sans prorata (ADR 0034, § 5).
- Un changement d'offre en cours de mois garde le compteur du mois. Le nouveau plafond s'applique tout de suite : le restant vaut le nouveau plafond moins le consommé, et jamais moins de zéro.
- Les garde-fous quotidiens gardent leur jour UTC. Les aligner sur l'heure de La Réunion relève d'une autre décision.

### 4. Plafonds des offres

Chaque offre déclare un plafond mensuel par périmètre ; 0 signifie que le périmètre n'est pas inclus. Les valeurs par défaut reprennent la grille retenue le 8 décembre :

| Offre | Prix mensuel | `solo` | `parent` | `enseignant` |
|---|---|---|---|---|
| Gratuit (`gratuit`) | 0 € | 0 | 0 | 0 |
| Solo sans IA (`solo-base`) | 0,99 € | 0 | 0 | 0 |
| Solo avec IA (`solo-ia`) | 4,99 € | 60 | 0 | 0 |
| Parent (`parent`) | 7,99 € | 0 | 150 | 0 |
| Enseignant (`enseignant`) | 24,99 € | 0 | 0 | 500 |
| Parent et enseignant (`parent-prof`) | 29,99 € | 0 | 150 | 500 |

- Le quota Parent couvre tout le foyer. Il ne grandit pas avec les enfants supplémentaires, facturés 0,99 € chacun au-delà de trois.
- Une offre donne accès à Lia dans un périmètre dès que son plafond y est supérieur à 0.
- Les plafonds vivent dans les offres (réglage `souscriptions`). Ils se modifient dans le back-office, bornés par un paramètre du registre. La borne haute proposée est 5 000, celle de la préproduction.
- Ni la migration ni une contrainte `CHECK` ne figent ces plafonds (plan du schéma, § 4, règle 3).
- L'offre Test garde des plafonds hauts dans les trois périmètres. Elle n'est jamais facturée.

### 5. Qui consomme quoi

**Un adulte** consomme le périmètre de sa propre offre.

- Avec deux périmètres (`parent-prof`), le client indique celui de l'écran : `parent` pour l'Espace famille, `enseignant` pour Mes classes.
- Sans indication, le Worker prend le premier périmètre disponible dans l'ordre `solo`, `parent`, `enseignant`, comme en préproduction.
- Le Worker refuse un périmètre que l'offre n'inclut pas.

**Un enfant ou un élève rattaché** n'a pas d'offre propre. Il consomme le quota que lui délègue un parent (périmètre `parent`) ou un enseignant (périmètre `enseignant`).

- Le payeur fixe un plafond mensuel par enfant, d'au moins 1 et d'au plus le plafond de son offre (table `offres_relais`).
- La délégation est explicite. Sans elle, l'enfant n'a pas accès à l'IA par ce payeur.
- Un message de l'enfant est compté deux fois dans la même opération : sur le total du payeur (`offres_usage`) et sur son propre détail (`offres_usage_acteurs`). Il est refusé dès que l'un des deux plafonds est atteint.
- Un enfant qui reçoit les deux délégations consomme d'abord celle de la famille, puis celle de la classe.
- Toute délégation exige, comme en préproduction, au moins un lien familial consenti. Chaque parent lié doit aussi avoir autorisé l'IA (`familles_controles.ia`, migration 0020).
- La délégation d'un enseignant exige en plus le rattachement accepté à sa classe.
- Supprimer le compte d'un enfant ne rend pas de quota au payeur (plan du schéma, migration 0023).

### 6. Débit atomique et codes de refus

`POST /api/lia` traite un message dans cet ordre :

1. validation, modération et réponses sans modèle ;
2. garde-fous techniques : bail et plafond quotidien ;
3. débit du quota d'offre ;
4. appel au modèle.

Le débit du quota d'offre est une seule opération D1, en lot :

- elle vérifie le total du payeur, le détail de l'acteur, la délégation et les accords ;
- elle incrémente ensemble `offres_usage` et `offres_usage_acteurs`.

Deux requêtes simultanées ne peuvent donc pas dépasser un plafond. Si le débit est refusé, la réservation technique est rendue : le bail est libéré et l'échange du jour n'est pas compté.

| Code | Statut HTTP | Cas |
|---|---|---|
| `offre-ia-quota` | 429 | Quota mensuel du périmètre, ou délégation de l'enfant, épuisé. La réponse donne `limite`, `utilisees`, `restantes` et `renouvellement` (le 1er du mois suivant) |
| `offre-ia-indisponible` | 403 | L'offre n'inclut pas le périmètre, ou l'enfant n'a aucune délégation |
| `famille-ia-non-autorisee` | 403 | Lien familial sans consentement, ou un parent lié n'a pas autorisé l'IA |
| `quota` (existant) | 429 | Plafond quotidien technique atteint. L'interface dit « limite du jour atteinte », pas « offre épuisée » |
| `echange-en-cours` (existant) | 409 | Un message est déjà en cours pour ce compte |

Les trois premiers codes reprennent ceux de la préproduction. Leurs textes sont ajoutés dans toutes les langues de `web/i18n/`.

### 7. Ce que voit chacun

- **Le payeur** voit, par périmètre, le plafond, le consommé, le restant et la date de renouvellement. Il voit aussi le détail par enfant ou par élève : des nombres seulement, jamais de texte ni de sujet.
- **Un enfant** ne voit que ce qui lui reste : le plus petit des deux restes, le sien et celui du payeur. Il ne voit jamais la consommation des autres enfants ou élèves.
- « Mon abonnement » (ADR 0034) affiche ces nombres, jamais un coût de revient.

### 8. Données

Les quatre tables de la migration 0023 suivent le plan du schéma : `offres_comptes`, `offres_relais`, `offres_usage` et `offres_usage_acteurs`.

- Elles sont pseudonymes, sans texte ni IP, et décrites dans le registre de `worker/src/donnees.js`.
- Les compteurs ne gardent que le mois en cours et le précédent. Le cron quotidien purge le reste.
- L'effacement d'un compte passe par le module `instructionsEffacementOffres`.

### 9. Mise en service et retour arrière

- **Réglage.** Un nouveau paramètre du registre, `QUOTA_MENSUEL_LIA_ACTIF` (booléen, `false` par défaut), choisit le mécanisme.
- **Tant qu'il vaut `false`.** Lia garde sa limite quotidienne actuelle : `equipeJour` de l'offre, plafonnée par `LIA_ECHANGES_JOUR`.
- **À `true`.** Le quota d'offre décide de l'accès à Lia. `LIA_ECHANGES_JOUR` devient un simple garde-fou, le même pour tous les comptes. `equipeJour` continue de régir la conversation directe avec un professeur (ADR 0047).
- **Avant l'activation.** Un import idempotent copie les souscriptions actuelles dans `offres_comptes`. Il est comparé sur fixtures en recette (plan du schéma, § 4, règle 5). Correspondance proposée : `gratuit` → `gratuit`, `solo` → `solo-ia`, `parent` → `parent`, `professeur` → `enseignant`.
- **Retour arrière.** Repasser le réglage à `false`. Les tables restent, et la version précédente du Worker les ignore.
- **Déclaration du paramètre.** Comme pour tout paramètre (ADR 0019) : entrée du registre, ligne commentée dans `worker/wrangler.toml`, `.env.example` et libellés `configParam_QUOTA_MENSUEL_LIA_ACTIF` dans toutes les langues.

## Écarts volontaires avec la préproduction

- La préproduction débite aussi le chat (`POST /api/chat`) et les cahiers IA sur le même compteur. Cette ADR ne compte que les messages à Lia, comme le prévoit la décision 2. Les autres modules gardent leurs limites actuelles. Les faire entrer dans le quota d'offre demandera un addendum.
- La préproduction débite dès l'entrée de la route, même quand Lia répond sans modèle. Ici, seuls les messages qui appellent un modèle comptent (§ 2).
- La borne de maquette (de 1 à 5 000) cède la place au plafond de l'offre (plan du schéma, migration 0023).

## Conséquences

- La migration 0023 peut être écrite. Elle s'accompagne du module de quota et de ses tests : concurrence, changement de mois à l'heure de La Réunion, délégation, accords, effacement et non-conservation.
- L'écran Souscriptions du back-office gagne les trois plafonds mensuels de chaque offre.
- L'estimation financière (ADR 0034 et 0036) calcule le coût de Lia à partir de ces plafonds et du taux d'utilisation, au lieu de `equipeJour`.
- Un écran de délégation reste à concevoir, dans l'Espace famille et dans Mes classes. La préproduction n'en a pas : ses délégations sont des données de recette.
- L'ADR 0016 (§ 9) prévoyait un contrôle par abonnement côté serveur avant toute réservation. Cette ADR le met en place pour Lia.
- Le paiement reste hors de cette ADR. Le quota s'applique à l'offre enregistrée du compte, qu'elle soit payée par Stripe ou acquise pendant la phase de libre choix (`SOUSCRIPTIONS_LIBRE_CHOIX`). L'ADR « Stripe et sandbox distinctes » reste à écrire.

## Limites

- Le coût d'un message varie selon le modèle, le nombre d'avis et la longueur. Le quota en messages est lisible pour une famille, mais il n'est pas proportionnel au coût : c'est l'option B de la décision 2, écartée. Le plafond quotidien et les budgets par appel bornent l'écart.
- Une unité perdue sur une erreur du fournisseur n'est pas rendue (§ 2).
- Le plafond quotidien (30 par défaut) peut gêner un enseignant un jour de forte activité, avec 500 messages par mois. Il reste réglable, et il ne doit pas devenir la limite d'un usage normal.

## Points à confirmer par le propriétaire

1. Un élève sans parent sur la plateforme ne peut pas utiliser le quota de son enseignant. C'est la règle de la préproduction, qui protège les mineurs. La décision 4 ne tranche que le contact individuel et les devoirs de classe.
2. Une unité n'est pas rendue en cas d'échec du fournisseur.
3. La correspondance des offres actuelles avec la nouvelle grille (§ 9).
4. La valeur de `LIA_ECHANGES_JOUR` une fois le quota d'offre actif.

## English summary

Offer quotas and technical safeguards are two distinct levels. The offer quota is a number of messages to Lia per calendar month, in Réunion time (`Indian/Reunion`, UTC+4). It is counted per paying account and per scope (`solo`, `parent`, `enseignant`), using the grid adopted on 8 December 2026: 60, 150 and 500 messages, and 150 + 500 for the combined offer. One unit is one `POST /api/lia` request that reaches the model, whatever the number of agents consulted. It is debited atomically just before the first model call and is not refunded if the call fails. Unused messages do not carry over, and the quota stays monthly for annual billing. Children and students consume a monthly share delegated by a parent or a teacher. That requires a consented family link and AI allowed by every linked parent, and each message counts against both the payer's total and the child's share. All existing technical safeguards stay unchanged: the ADR 0016 per-session token cap, per-call budgets, the daily Lia cap, the in-flight lease and the web search quota. Their refusals keep their own codes. The setting `QUOTA_MENSUEL_LIA_ACTIF` (default `false`) switches from the current daily limit to the monthly quota and is the rollback path.
