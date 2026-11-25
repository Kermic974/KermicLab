# Publication S6 — préparation technique

Suite du pilote `feat/s6-pilote`, suivi [#384](https://github.com/Kermic974/KermicLab/issues/384) et dépendance de [#427](https://github.com/Kermic974/KermicLab/issues/427). Les règles de publication restent celles de S6.8 ; les compléments S6 v1.0.2 / ADR 0045 sont proposés. Aucun candidat n'est publié par ce module seul.

## Sélection et projection implémentées

`scripts/lib/experiences-export.mjs` résout une liste explicite de références `{id, version}`. Une définition absente, une ancienne version, un doublon ou une référence enrichie sont refusés. Il ne complète pas la sélection depuis les composants : chaque enfant et base de variante doit être publié explicitement à sa révision exacte. Les familles absentes restent à zéro dans l'index.

Le module vérifie le schéma canonique, les statuts publiables et les cibles pédagogiques. Une définition `validated` exige les preuves éditoriales/accessibilité déjà contrôlées par le lecteur et des cibles `validated`. Une définition `review` exige une autorisation historique liant son empreinte canonique, sa signature de sources, son entrée du périmètre, sa révision et les sources/cibles autorisées. Modifier une définition ou sa source invalide cette autorisation. Une fermeture préparée doit être courante et adoptée.

Le résultat est une copie canonique triée, sérialisée sans date de génération ou état d'apprenant. Les dix tests de `tests/unit/experiences-export.test.mjs` couvrent les refus, l'absence de publication implicite, les statuts conservés, l'indépendance de la copie, les familles à zéro et les octets identiques après inversion des entrées.

## Contexte interne et limites

`experiences` est une Map d'ID vers les entrées `{objet, signature, revueValide, accessibiliteValide}` produites par le contrôle S6. `cibles` contient le corpus canonique contrôlé. `fermetures` contient les fermetures vérifiées par le contrôleur Git. `autorisations` est une Map de `id@version` vers les preuves de compatibilité déjà vérifiées. Ces Map sont un contexte privé du build : elles ne sont jamais désérialisées depuis un manifeste, un index public ou une requête cliente.

La forme interne d'une autorisation est `{kind: "legacy-review", definitionSha256, sourceSignature, sourceRevision, entry: {kind, id}, allowedTargets, sourcePaths}`. Ce n'est pas une attestation humaine sérialisable ou un nouveau droit déclaratif. Le contrôleur devra construire ces valeurs après rapprochement avec l'annexe adoptée, les sources Git, les preuves documentaires et les exceptions exactes. Un hash seul n'établit pas la compatibilité.

## Manifeste fermé préparé

`experiences/schemas/publication.schema.json` distingue l'adoption du manifeste, les entrées `fiche`/`lab`, les unités S6 exactes et les exclusions. Une unité historique `legacy-review` exige une justification documentaire ; `validated` n'est pas une permission pour publier une définition d'un autre statut. Une adoption déclarée exige une référence à un commit de preuve ; le contrôle du document et de son autorité reste du ressort du contrôleur Git. Une exclusion exige une source précise, un motif et une référence de revue avec révision. Une entrée vide ne simule pas une couverture ; un manifeste vide est représentable pour un index sans publication.

Les deux tests de schéma couvrent ces formes et les refus de propriétés inconnues, état individuel, permission `allowDraft`, version `latest`, adoption sans preuve et exclusion sans source. La conformité de forme ne prouve ni l'adoption ni la couverture. Les doublons sémantiques d'entrée/unité et les contradictions entre publication et exclusion doivent encore être traités par le contrôleur.

## Contrôle sémantique et documents archivés

`experiences-publication.mjs` confronte le manifeste au corpus contrôlé et à l'annexe exacte. Il refuse les entrées et unités dupliquées, les modes incompatibles avec les statuts, une source à la fois publiée et exclue, les exclusions répétées et les preuves absentes ou non concluantes. Une entrée nouvelle ne reçoit pas la dérogation historique. Les autorisations de sélection sont produites après confirmation documentaire, conservation historique et couverture ; elles ne sont pas lues depuis le manifeste.

`experiences-publication-preuves.mjs` fournit le contrôle documentaire Git : racine exacte du dépôt, historique complet, snapshot de commit figé, preuve dans son ascendance, blob régulier et section documentaire unique. Une modification du document courant ne réécrit pas l'archive. Une preuve postérieure au snapshot, un commit étranger, un blob sans commit, une référence mobile, un blob de lien ou un contenu non UTF-8 sont refusés. Ce lecteur établit l'existence du document archivé ; il ne décide pas qu'un agent ou une personne a autorité pour adopter une norme.

Les 25 tests ciblés des quatre fichiers `experiences-export`, `experiences-publication-schema`, `experiences-publication` et `experiences-publication-preuves` passent localement. Les tests de contrôle sémantique utilisent des vérificateurs synthétiques pour la conservation et la couverture. Leurs implémentations sur les vraies sources restent nécessaires : aucun callback ne vient d'un contenu JSON ni n'est exécuté depuis une page.

## Raccordement restant à livrer

L'inventaire réel des unités et exclusions motivées, le raccordement des preuves de conservation/couverture et des correspondances historiques, les diagnostics S5, le branchement au build et les scénarios réels du pilote restent requis. Le contrôleur doit d'abord refuser toute erreur structurelle, sémantique ou historique du corpus ; cette fonction de sélection ne remplace pas ce contrôle global, notamment les cycles et invariants de composition/variante. Le rapport et les Map doivent provenir du même snapshot contrôlé du dépôt.

L'export public ne sera activé qu'avec les adoptions et justifications applicables. Les tests synthétiques du module ne certifient ni les 314 candidats ni leur éligibilité publique. Deux builds identiques, les consommateurs réels, les revues et la preuve de production restent des conditions distinctes. La couverture publique complète et les arrivées ultérieures sur main restent dans le périmètre de S7-C/D.

English summary: implement exact publication selection and deterministic projection, with explicit historical authorization context. Manifest/proof loading, build integration and public qualification remain pending.
