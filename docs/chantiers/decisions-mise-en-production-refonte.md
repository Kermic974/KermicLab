# Décisions qui bloquent les premières migrations de la refonte

Fiche pour le propriétaire, établie le 7 décembre 2026 et mise à jour le 8 décembre, à partir de la préproduction de Dot, figée sur `fa738e25`, et de la recette construite depuis Git. Chaque décision débloque une ou plusieurs migrations du [plan du schéma](preprod-claude-et-schema-production.md) (§4). Pour chacune, une option est recommandée. Le choix reste celui du propriétaire.

**Décisions du propriétaire du 8 décembre 2026 : les cinq options recommandées sont retenues.**

Mise à jour du 21 décembre 2026 : les migrations 0019 (relectures) et 0020 (réglages famille) sont livrées, portées fermées par réglage ; les migrations 0021 à 0023 restent en attente de leurs conditions d’entrée (ADR des quotas à écrire, relecture juridique du texte `coparent-v1` à faire). Le même jour, le propriétaire a fixé l'ordre de mise en production du S00 de la préproduction, du plus sûr au plus large : relectures des activités, puis famille, puis offres et quotas. Les migrations sont numérotées dans cet ordre ([plan du schéma](preprod-claude-et-schema-production.md), § 4).

| Décision | Débloque | Option recommandée | Décision du 8 décembre |
|---|---|---|---|
| 1. Grille des offres | Migration 0023 (offres) | Reprendre la grille de la préproduction, en mensuel et en annuel | Option A retenue |
| 2. Unité et période des quotas | Migration 0023 (offres) | Un message à Lia par unité, par mois civil, avec une ADR qui garde le plafond par session de l'ADR 0016 | Option A retenue ; l'ADR reste à écrire |
| 3. Consentement du second parent | Migration 0022 (foyers) | Texte de la préproduction relu, version `coparent-v1` | Option A retenue ; la relecture juridique reste à faire |
| 4. Accord parental des rattachements professeur | Migration 0021 (accords) | Accord exigé pour le contact individuel seulement | Option B retenue |
| 5. Validation des parcours Famille et Professeur | Migrations 0019 et 0020 | Valider les parcours sur la recette de `fa738e25`, hors des trois écarts suivis à part | Option A retenue |

## 1. Grille des offres (migration 0023)

**En préproduction.** Six offres, avec un paiement Stripe en sandbox :

| Offre | Prix mensuel | Quota mensuel de messages à Lia |
|---|---|---|
| Gratuit | 0 € | aucun |
| Solo sans IA (`solo-base`) | 0,99 € | aucun |
| Solo avec IA (`solo-ia`) | 4,99 € | 60 |
| Parent (`parent`), 3 enfants inclus, 0,99 € par enfant en plus | 7,99 € | 150 |
| Enseignant (`enseignant`) | 24,99 € | 500 |
| Parent et enseignant (`parent-prof`) | 29,99 € | 150 + 500 |

L'annuel coûte 10 mois. Le catalogue Stripe contient aussi des prix à la semaine, que l'application n'utilise pas : elle ne propose que le mensuel et l'annuel.

**Options.**
- A. Reprendre cette grille en mensuel et en annuel, sans les prix à la semaine. *Recommandée* : c'est la grille testée en recette, et la retirer de la semaine supprime un catalogue que rien n'utilise.
- B. La reprendre avec les prix à la semaine.
- C. Revoir les prix ou les offres avant la production.

L'usage de Stripe en production demande aussi l'ADR déjà notée au plan (« Stripe et sandbox distinctes »).

**Décision du 8 décembre : option A retenue.**

## 2. Unité et période des quotas (migration 0023)

**En préproduction.** Une unité de quota est un message envoyé à Lia (`POST /api/lia`). Le compteur est tenu par compte payeur et par compartiment (solo, parent, enseignant), avec le détail par utilisateur. La période est le mois civil à l'heure de La Réunion : le compteur repart à zéro au changement de mois. Au-delà, le message est refusé (`offre-ia-quota`) et l'interface affiche « Le plafond mensuel d’échanges IA est atteint dans ce périmètre ».

**Ce qui existe en production.** AGENTS.md et l'ADR 0016 fixent un quota de 1 000 tokens générés par session. Ce plafond technique est d'une autre nature que le quota d'offre.

**Options.**
- A. Adopter le modèle de la préproduction (un message par unité, mois civil à l'heure de La Réunion) et garder le plafond par session de l'ADR 0016 comme garde-fou technique. Une ADR décrit les deux niveaux. *Recommandée* : c'est le modèle testé, et il ne retire rien aux protections existantes.
- B. Compter en tokens plutôt qu'en messages : plus juste pour les coûts, mais moins lisible pour une famille.
- C. Compter sur 30 jours glissants plutôt que par mois civil.

**Décision du 8 décembre : option A retenue.** L'ADR qui décrit les deux niveaux de quota est à écrire avant la migration 0023.

## 3. Consentement du second parent (migration 0022)

**En préproduction.** Le second parent donne un consentement versionné, mais les versions enregistrées sont des libellés de démonstration (`cohorte-fictive-v1`, `consentement-v1`, `foyer-parent-recette-v1`…). Aucun texte n'est validé pour la production.

**Options.**
- A. Partir du texte affiché en préproduction, le faire relire (données de mineurs, RGPD), puis le figer sous la version `coparent-v1` enregistrée dans `consentement_version`. Un changement de texte demanderait un nouveau consentement. *Recommandée* : le parcours est déjà testé, seule la version juridique manque.
- B. Faire rédiger un nouveau texte juridique avant toute migration.
- C. Lancer sans second parent et reporter la migration 0022.

**Décision du 8 décembre : option A retenue.** Le texte doit être relu juridiquement avant d'être figé en `coparent-v1` ; la migration 0022 attend cette relecture.

## 4. Accord parental des rattachements professeur (migration 0021)

**En préproduction** (depuis `dee5d7dd`). Un rattachement à un professeur humain n'est actif que si tous les parents liés ont donné leur accord, et il faut au moins un parent. Sans accord, l'élève perd aussi les devoirs donnés à toute sa classe. Un élève sans parent sur la plateforme ne peut jamais être rattaché. C'est pourquoi PC05 échoue en recette.

**Options.**
- A. Garder la règle telle quelle.
- B. Exiger l'accord parental pour le contact individuel (messages, travaux donnés à un seul élève) et laisser les devoirs de classe arriver à tous les élèves de la classe. *Recommandée* : la protection des mineurs porte sur les échanges en tête à tête, et les devoirs de classe relèvent de la vie scolaire. PC05 passerait.
- C. Option A, plus une exception pour les comptes gérés par un établissement (à rattacher au lot F, établissements).

Cette décision rejoint la question encore ouverte de l'ADR 0030 : un élève de moins de 15 ans doit-il avoir l'accord d'un parent pour rejoindre un professeur ?

**Décision du 8 décembre : option B retenue.** L'accord parental conditionne le contact individuel ; les devoirs de classe arrivent à tous les élèves de la classe.

## 5. Validation des parcours Famille et Professeur (migrations 0019 et 0020)

**En recette.** Le cahier complet a été rejoué sur `fa738e25` le 7 décembre, avec la D1 alignée sur la préproduction : 30 contrôles réussis, dont PC02, PC19 à PC21, PC25 et PC27. Trois écarts restent, chacun avec sa propre suite :
- PC15 : le coparent ne voit pas les devoirs du professeur. La correction de `05de68d2` ne suffit pas ; elle revient à Dot ;
- PC05 : un élève sans accord parental ne reçoit pas le devoir de sa classe. La décision 4 le règle ;
- FER1 : la cohorte Famille / Enseignement n'a aucun fil de classe, faute de votes d'accord. Les fils relèvent du lot C, bloqué par son ADR. FER3 et FER7 restent à vérifier.

**Options.**
- A. Valider les parcours Famille et Professeur sur ce résultat, hors de ces trois écarts : les migrations 0019 et 0020 peuvent alors être écrites, et PC15 sera rejoué en recette avant la mise en production. *Recommandée* : les écarts ne touchent ni les réglages de l'enfant ni les relectures.
- B. Attendre la correction de PC15 par Dot et un nouveau passage complet du cahier avant de valider.

**Décision du 8 décembre : option A retenue.** PC15 sera corrigé pendant le portage, puis rejoué sur le code porté.
