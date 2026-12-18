# Migrations D1 (`kermiclab-kpi`)

Les migrations sont appliquées **dans l'ordre** par le job « Déploiement Cloudflare », avant le déploiement du Worker :
`wrangler d1 migrations apply kermiclab-kpi --remote`. D1 note les migrations appliquées dans sa table `d1_migrations` :
chacune ne s'exécute qu'une fois.

## Règles

1. **Un fichier par changement**, numéroté à la suite : `NNNN_description.sql` (`0002_ajouter_table_x.sql`).
   Créer le fichier avec `cd worker && npx wrangler d1 migrations create kermiclab-kpi ajouter_table_x`.
2. **Une migration fusionnée n'est jamais modifiée** : corriger avec une nouvelle migration.
3. **Ajouts seulement** : `CREATE TABLE`, `CREATE INDEX`, `ALTER TABLE … ADD COLUMN` (colonne facultative ou avec valeur
   par défaut). Pas de `DROP`, ni de `RENAME`, ni de changement de type : la version précédente du Worker doit continuer à
   fonctionner avec le nouveau schéma, car le retour arrière automatique (test de fumée en échec) ne restaure que le
   Worker et le site, **jamais la base**. Une suppression se fait en deux temps : le code cesse d'utiliser la table, puis
   une migration ultérieure, validée par le propriétaire, la supprime.
4. **Reporter le changement dans le schéma de référence** (`worker/schema*.sql`), utilisé par les tests : le test
   `tests/unit/migrations.test.mjs` vérifie que les migrations et les schémas de référence produisent la même base.
5. Ni IP ni texte de message dans D1 (AGENTS.md §4).

## 0001 : schéma initial

`0001_schema_initial.sql` réunit les trois schémas appliqués jusqu'ici (`schema.sql` par la CI, `schema-comptes.sql` et
`schema-compte-local.sql` à la main). Uniquement des `CREATE … IF NOT EXISTS` : sur la base de production existante,
elle ne crée que les tables éventuellement manquantes et ne modifie aucune donnée.

## 0011 : équipe professorale

`0011_equipe_professorale.sql` crée `equipe_llm` (ADR 0047) : nombre d'échanges avec un professeur numérique par compte
local et par jour, sans aucun texte, purgé après 48 heures par le cron quotidien.

## 0014–0016 : recherche Web

Préférences et sources personnelles (0014), consentement distinct sur le lien familial (0015), autorisations plateforme par agent, listes de domaines et quotas (0016). Aucun domaine ni autorisation n’est préinstallé. Le quota et les préférences associés à un compte sont supprimés avec celui-ci.

## 0018 : baux pour Lia et les professeurs

Ajoute un identifiant de bail et son échéance dans `equipe_llm_v2` sans modifier les compteurs.
Une réservation du nouveau Worker expire après trois minutes ; sa libération exige le même jour UTC
et le même identifiant de bail. Une réservation ancienne sans bail reste protégée jusqu'à la
libération par le Worker d'origine ou la rotation au nouveau jour UTC. En cas de retour arrière,
les anciens Workers continuent à lire et écrire le quota dans le même schéma.

## 0019 : relectures des activités

`0019_relectures_activites.sql` crée `relectures_activites` (refonte S00, lot 1 ; [plan du schéma](../../docs/chantiers/preprod-claude-et-schema-production.md), § 4) : un parent ou un professeur accuse la relecture d'une activité qu'un élève de son périmètre a terminée, et l'élève voit qui l'a relue. La table ne garde que l'origine, les identifiants de l'activité, de l'élève et de l'adulte, et la date ; aucun texte. La fonction reste fermée tant que le réglage `RELECTURES_ACTIVITES_ACTIVES` est désactivé (par défaut). Les relectures disparaissent avec l'activité, avec la classe, avec le lien de famille ou de classe, et avec le compte ; elles figurent dans l'export du droit d'accès. En cas de retour arrière, les anciens Workers ignorent la table.

## 0020 : réglages de l'enfant

`0020_familles_reglages.sql` crée `familles_preferences` et `familles_controles` (refonte S00, lot 2 ; [plan du schéma](../../docs/chantiers/preprod-claude-et-schema-production.md), § 4). Le parent garde, pour chaque enfant rattaché, ses préférences (nom d'affichage facultatif selon les règles du prénom, durée habituelle d'une séance, façon de travailler) et règle le confort de lecture du compte de l'enfant (taille du texte, contraste renforcé, animations réduites). Une révision par ligne refuse les écritures concurrentes. La colonne `ia` reste à 0 jusqu'au lot des offres. La fonction reste fermée tant que le réglage `REGLAGES_ENFANT_ACTIFS` est désactivé (par défaut). Les réglages disparaissent au détachement de l'enfant et avec le compte, et figurent dans l'export du droit d'accès. En cas de retour arrière, les anciens Workers ignorent les tables.
