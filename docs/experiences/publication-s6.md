# Publication S6 — préparation technique

Suite du pilote `feat/s6-pilote`, suivi [#384](https://github.com/Kermic974/KermicLab/issues/384) et dépendance de [#427](https://github.com/Kermic974/KermicLab/issues/427). Les règles de publication restent celles de S6.8 ; les compléments S6 v1.0.2 / ADR 0045 sont proposés. Aucun candidat n'est publié par ce module seul.

## Sélection et projection implémentées

`scripts/lib/experiences-export.mjs` résout une liste explicite de références `{id, version}`. Une définition absente, une ancienne version, un doublon ou une référence enrichie sont refusés. Il ne complète pas la sélection depuis les composants : chaque enfant et base de variante doit être publié explicitement à sa révision exacte. Les familles absentes restent à zéro dans l'index.

Le module vérifie le schéma canonique, les statuts publiables et les cibles pédagogiques. Une définition `validated` exige les preuves éditoriales/accessibilité déjà contrôlées par le lecteur et des cibles `validated`. Une définition `review` exige une autorisation historique liant son empreinte canonique, sa signature de sources, son entrée du périmètre, sa révision et les sources/cibles autorisées. Modifier une définition ou sa source invalide cette autorisation. Une fermeture préparée doit être courante et adoptée.

Le résultat est une copie canonique triée, sérialisée sans date de génération ou état d'apprenant. Les dix tests de `tests/unit/experiences-export.test.mjs` couvrent les refus, l'absence de publication implicite, les statuts conservés, l'indépendance de la copie, les familles à zéro et les octets identiques après inversion des entrées.

## Contexte interne et limites

`experiences` est une Map d'ID vers les entrées `{objet, signature, revueValide, accessibiliteValide}` produites par le contrôle S6. `cibles` contient le corpus canonique contrôlé. `fermetures` contient les fermetures vérifiées par le contrôleur Git. `autorisations` est une Map de `id@version` vers les preuves de compatibilité déjà vérifiées. Ces Map sont un contexte privé du build : elles ne sont jamais désérialisées depuis un manifeste, un index public ou une requête cliente.

La forme interne d'une autorisation est `{kind: "legacy-review", definitionSha256, sourceSignature, sourceRevision, entry: {kind, id}, allowedTargets, sourcePaths}`. Elle associe les empreintes de la proposition archivée aux limites de l'annexe et aux preuves de compatibilité vérifiées.

## Manifeste fermé préparé

`experiences/schemas/publication.schema.json` distingue l'adoption du manifeste, les entrées `fiche`/`lab`, les unités S6 exactes et les exclusions. Chaque unité versionnée porte `definitionSha256`, calculée sur la définition canonique, et `sourceSignature`, produite par le contrôle S6 des sources. Le mode `legacy-review` exige aussi une justification documentaire. Le mode `validated` exige une définition validée. Une exclusion exige une source précise, un motif et une référence de revue avec révision.

Les tests de schéma couvrent ces formes et les refus de propriétés inconnues, état individuel, permission `allowDraft`, version `latest`, adoption sans preuve et exclusion sans source. Le contrôleur vérifie ensuite les doublons sémantiques, les contradictions et la couverture.

## Proposition et preuve d'adoption

1. Le commit de proposition contient `experiences/publication.json` en statut `proposed`, avec la sélection et les empreintes issues du contrôle S6 à cette révision. Les inventaires et les justifications sont conservés au même commit.
2. Une fois la proposition adoptée par le propriétaire, un commit ultérieur conserve le document de preuve. La section ancrée contient une seule ligne au format `Manifeste S6 adopté :` suivi du SHA complet du commit de proposition entre accents graves et d'un point. Les détails de la revue peuvent être consignés dans une section distincte.
3. Le manifeste courant passe en statut `adopted` avec le document et son commit de preuve dans `adoption.source` et `adoption.revision`. La sélection, le périmètre, les empreintes et les exclusions reprennent ceux de la proposition. Chaque référence pointe vers un commit déjà écrit.

Le lecteur Git `lirePropositionAdoptee` résout cette section, exige que le commit de proposition soit un ancêtre strict du commit de preuve et charge le manifeste proposé dans l'archive. Le contrôleur vérifie la correspondance de la sélection courante avec l'archive, puis compare les définitions et signatures de sources courantes aux empreintes archivées. Une mise à jour des empreintes dans le manifeste courant échoue si elle diverge de l'archive. Ce contrôle établit le lien Git avec la proposition exacte. L'autorité de la preuve demeure liée à la revue et à la fusion humaines.

## Contrôle sémantique et documents archivés

`experiences-publication.mjs` confronte le manifeste au corpus contrôlé et à l'annexe exacte. Il refuse les entrées et unités dupliquées, les modes incompatibles avec les statuts, une source à la fois publiée et exclue, les exclusions répétées et les preuves absentes ou non concluantes. Une entrée nouvelle ne reçoit pas la dérogation historique. Les autorisations de sélection sont produites après confirmation documentaire, conservation historique et couverture ; elles ne sont pas lues depuis le manifeste.

`experiences-publication-preuves.mjs` fournit le contrôle documentaire Git : racine exacte du dépôt, historique complet, snapshot de commit figé, preuve dans son ascendance, blob régulier et section documentaire unique. Une modification du document courant ne réécrit pas l'archive. Une preuve postérieure au snapshot, un commit étranger, un blob sans commit, une référence mobile, un blob de lien ou un contenu non UTF-8 sont refusés. Ce lecteur établit l'existence du document archivé ; il ne décide pas qu'un agent ou une personne a autorité pour adopter une norme.

Les tests du contrôle sémantique utilisent des vérificateurs synthétiques pour la conservation et la couverture. Les contrôles techniques du dépôt utilisent les sources réelles et sont décrits ci-dessous. Le manifeste ne contient aucun code à exécuter.

## Rapprochement réel des sources

`experiences-publication-conservation.mjs` vérifie les empreintes LF des archives de l'annexe, la révision et le slug de migration, puis compare les sources courantes. Les références pédagogiques et dépendances doivent rester dans les sources de l'entrée ou une fermeture adoptée. Les comparateurs existants conservent les textes, réponses, paramètres et règles ; les raccordements des identités du cercle catalogue et du module de progression restent des exceptions précises. L'incrément technique du cercle autonome est limité à `src/ui/main.js`, de 1.4.0 à 1.4.1, avec conservation du reste de la structure.

Le lecteur de preuves expose des lectures de sources archivées et courantes, uniquement sous les racines publiques prévues. `gabarit/` sert au contrôle interne du module de progression ; cela n'élargit pas les chemins des objets S6. Les sources locales doivent être régulières, sans alias et dans le dépôt ; les lectures sont mises en cache dans le contexte. La lecture Git conserve les contrôles d'ascendance et de type de blob.

Les tests rapprochent les 162 candidats JSON et solaires des vraies archives et vérifient séparément les pages cercle catalogue, échecs, 2048 et le fichier principal du cercle autonome. Une modification de règle est refusée. L'adoption de la fermeture demeure une condition de publication.

Pour la fermeture ES `circle-runtime@1`, la conservation appelle `experiences-assemblage-cercle.mjs`. Le vérificateur lit le [relevé d'assemblage](assemblage-cercle-s6.proposition.json) au commit contrôlé et compare sa copie de travail. Il confronte les 28 modules, le DOM, les styles, le constructeur Python, la boîte à idées et les traductions aux archives de préparation et aux fichiers courants. Dans chaque fichier de traduction, seules les clés `ideeAction` et `ideeAvertissement` alimentent l'empreinte courante, en conservant leur ordre. Le fichier entier reste vérifié dans l'archive de préparation. Une langue ajoutée ou retirée change les entrées de construction.

Les deux livrables `index.html` et `versions/v1.4/standalone.html` doivent correspondre à leurs archives et avoir la même empreinte LF. Les entrées sont comparées à la révision historique, avec les ajouts d'ancres des leçons et l'incrément de version 1.4.0 à 1.4.1. Le contrôle réutilise le type et les chemins transmis par le contrôleur des fermetures. La commande `python3 scripts/build-standalone.py --check` reste la preuve de reproduction locale. La qualification navigateur et l'adoption humaine restent distinctes du relevé technique.

## Couverture exacte du pilote

`creerVerificateurCouverturePilote({ lecteur })` fournit le contrôle de couverture à `controlerPublicationExperiences`. Le contrôleur lui soumet le lot entier, y compris si le manifeste est vide. En publication, les six inventaires sont lus au commit de la proposition explicitement cité par la preuve d'adoption. Le lecteur exige un blob Git régulier pour chacun et compare la copie de travail après normalisation LF. Le contrôle technique peut être exécuté sur le SHA de préparation.

Les inventaires recoupent 314 définitions canoniques sur 10 fiches et le lab solaire. Le cercle catalogue et le cercle autonome partagent l'entrée historique `fiche:trigo-cercle`, avec 18 et 26 unités respectivement. Les références restent dans les inventaires existants. Le contrôle vérifie leurs révisions, leur rattachement à la fiche ou au lab de l'annexe et leurs liens avec les fermetures préparées. Il refuse toute entrée ou définition du pilote omise, ajoutée, déplacée ou périmée.

Ce relevé n'atteste aucune exclusion unitaire. Les inventaires signalent les agrégats de jeu et de sauvegarde (records, XP, badges et progression), ainsi que les onglets self-test inactifs des pages manuelles et du lab solaire. Les deux meilleurs scores du cercle autonome relèvent aussi des agrégats. Ces éléments restent distingués des unités pédagogiques actives, dont les cinq questions de la mission solaire. Un futur retrait d'unité demandera une source exacte, un motif et une revue archivés avant d'être reconnu par le contrôle.

## Correspondances historiques du pilote

`construireCorrespondancesPilote` rapproche les trois inventaires instrumentés de leur révision Git, des sources réellement lues par les dispositifs et des définitions S6 exactes. Il produit 66 correspondances d'événements v1 (56 exercices du gabarit et 10 défis du cercle catalogue) et 37 correspondances de cartes locales de l'Académie d'échecs. Chaque ligne indique la page et sa version, la clé dans son espace, l'ancre de source et l'ID/version S6. La version d'une page manuelle est comparée à sa fiche.

Le contrôle lit les exercices JSON, le tableau statique du cercle et le parcours JSON d'échecs. Il refuse une unité runtime sans correspondance, un doublon, une version obsolète ou une clé différente de l'inventaire. La projection reste identique après réordonnancement des exercices ancrés. Les 19 autres exercices du pilote n'ont pas de clé historique unitaire, y compris les quatre énigmes d'échecs et les cinq questions solaires. Les agrégats V0 restent dans leurs moteurs.

Le branchement du build à `dist/experiences/correspondances-v1.json` exige un manifeste adopté et les mêmes références publiées que l'index. Le test `experiences-correspondances-pilote.test.mjs` exerce les données réelles et les refus sur des copies en mémoire.

## Sélection proposée du pilote

`experiences/publication.json` propose les 314 définitions `review` réparties sur les 11 entrées historiques inventoriées. Chaque référence lie sa version, l'empreinte de sa définition et la signature des sources contrôlées. La sélection représente la préparation du pilote et ses rapprochements techniques. Elle ne contient aucune exclusion unitaire ni aucune attestation d'adoption. Les six fermetures restent proposées et l'évolution des trois sources révisées requiert une justification de compatibilité avant publication.

Le contrôle `node scripts/preparer-publication-pilote-s6.mjs --check` reproduit cette sélection à partir du corpus contrôlé et des inventaires exacts de `HEAD`. L'option `--write` crée une proposition initiale à un emplacement vacant. Tout changement ultérieur après revue suit les règles d'adoption et de versionnement.

## Vérification et build

`npm run check:experiences` vérifie le manifeste facultatif avec le même corpus que son rapport S5. Le build utilise cette analyse après génération des pages sources. Un manifeste illisible, une proposition incohérente avec l'annexe ou les définitions courantes, ou une adoption sans les preuves requises produit une erreur `S6-PUBLICATION`.

Sans manifeste, le build conserve son fonctionnement et le contrôle S6 continue d'analyser le corpus. Une proposition conforme passe les contrôles de forme, de sélection et d'empreintes. Quand le corpus contient les objets du pilote, le contrôle compare la sélection du manifeste aux six inventaires exacts du commit analysé. Une fiche, un lab ou une unité oubliés font échouer le contrôle avant la revue. L'index `dist/experiences/index.json` exige le statut adopté, la proposition Git citée, les preuves documentaires, la conservation et la couverture du lot.

Un consommateur peut appeler `lireCorpusExperiencesControle(cwd, { revision: sha })` pour contrôler la publication à un commit Git exact de l'ascendance de HEAD. Le résultat indique le SHA effectivement relu. Le manifeste, l'annexe, les objets S4/S6, les registres et leurs preuves, les inventaires et les sources sont tirés de ce commit et de ses ancêtres. Le contrôle utilise les validateurs chargés dans l'outil. Un manifeste absent ou proposé rend `publication: null`. Une preuve postérieure au commit contrôlé est refusée.

### Artefacts des routes publiques

Le build relit les sorties du pilote avant d'écrire l'index et les correspondances S6. Pour `/cercle/`, il compare `index.html` à la révision Git de sa fermeture, rejoue l'intégration du pont du labo, de la CSP et des métadonnées publiques, puis compare le résultat à `dist/cercle/index.html`. Il vérifie la même chaîne de rendu pour `/labs/systeme-solaire/` à partir de sa source de catalogue. Pour les maquettes, il relit les pages embarquées par le Worker et les rapproche de leur rendu hors ligne après application de la boîte à idées, du signal d'activité et de la CSP.

Le champ `artefactsS6` du relevé du build associe le chemin source, le fichier cible, la route et les empreintes des octets observés, normalisés LF. Pour les maquettes, l'empreinte désigne le HTML embarqué avant l'injection des origines de parent selon la configuration du Worker. Une divergence dans une sortie ou dans le relevé bloque le build. La proposition exécute ce contrôle technique. L'index et les correspondances exigent les preuves d'adoption du manifeste.

## Reste à livrer

Après synchronisation avec `fe32052b`, le rapprochement avec l'annexe historique accepte 78 candidats JSON sans fermeture et refuse les 84 rattachés aux trois sources révisées (Pythagore, ADN et lab solaire). Ce refus protège la preuve figée. L'évolution approuvée des sources sur `main` doit faire l'objet d'un nouveau rapprochement documenté avant leur export.

### Évolution proposée de trois entrées de l'annexe

La [proposition](evolution-annexe-pilote-s6.proposition.json) lie les six fichiers aux archives de l'annexe, à la révision `fe32052b` et au pilote préparé. Les empreintes des définitions et les signatures de source distinguent les unités conservées des unités révisées. Pythagore et ADN intègrent les corrections de [#461](https://github.com/Kermic974/KermicLab/pull/461). Le lab solaire intègre les jalons de [#495](https://github.com/Kermic974/KermicLab/pull/495).

| Entrée | Inchangées | Révisées |
| --- | ---: | ---: |
| Pythagore | 21 | 2 |
| ADN et division cellulaire | 13 | 2 |
| Système solaire | 38 | 8 |
| **Total** | **72** | **12** |

`node scripts/preparer-evolution-annexe-pilote-s6.mjs --check` relit les fichiers Git réguliers, contrôle l'ascendance et recalcule les signatures. La comparaison conserve les sources du nouveau point de référence dans le pilote et vérifie que les sources courantes correspondent à ce relevé. La provenance de migration continue de désigner l'annexe historique.

Le manifeste peut désigner ce complément par le champ `sourceEvolutionRevision`. Le SHA doit figurer dans la proposition archivée adoptée. Le contrôle relit le complément et les sources de sa preuve dans l'ascendance Git, recalcule le rapprochement et compare les 84 révisions et signatures au corpus. Le changement de référence s'applique aux chemins de l'annexe des trois entrées choisies. Le manifeste du pilote reste proposé.

Le manifeste adopté et sa qualification restent à livrer. Le corpus adopté devra passer les contrôles structurels, sémantiques et historiques, dont les cycles, les invariants de composition ou de variante et les correspondances liées aux références publiées.

L'export public reste soumis aux adoptions et justifications applicables. La portée du contrôle de couverture s'arrête aux six inventaires du pilote sur cette révision. Deux builds identiques, les consommateurs réels, les revues et la preuve de production restent des conditions distinctes. La couverture publique complète et les arrivées ultérieures sur main restent dans le périmètre de S7-C/D.

English summary: the S6 validation and build share exact publication selection, archived proofs and a deterministic export. An adopted manifest and public qualification remain pending.
