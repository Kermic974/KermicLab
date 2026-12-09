-- Compte local et synchronisation pseudonymisée (ADR 0024). À appliquer sur la base D1 `kermiclab-kpi` :
--   cd worker && npx wrangler d1 execute kermiclab-kpi --remote --file=schema-compte-local.sql
-- Aucune IP, aucun identifiant en clair, aucun horodatage précis. Le nouveau compte en ligne a un contact non vérifié.

-- Identifiants de connexion : empreinte HMAC de l'identifiant (secret COMPTES_LOCAUX_SECRET) et mot de passe haché
-- (PBKDF2-SHA256 salé, après un HMAC du même secret). Date de création au jour près.
CREATE TABLE IF NOT EXISTS comptes_locaux (
  id                TEXT PRIMARY KEY,
  identifiant_hmac  TEXT NOT NULL UNIQUE,
  mdp_sel           TEXT NOT NULL,
  mdp_hash          TEXT NOT NULL,
  mdp_iterations    INTEGER NOT NULL,
  echecs            INTEGER NOT NULL DEFAULT 0,
  bloque_jusqua     INTEGER NOT NULL DEFAULT 0,
  cree_le           TEXT NOT NULL DEFAULT (date('now')),
  -- Mot de passe provisoire donné par le back-office (migration 0008) : à changer avant tout autre usage du compte.
  mdp_provisoire    INTEGER NOT NULL DEFAULT 0,
  courriel_contact  TEXT
);

-- Sessions de synchronisation (jeton porteur, 12 h). Seule l'empreinte SHA-256 du jeton est gardée.
CREATE TABLE IF NOT EXISTS sessions_locales (
  jeton_hash  TEXT PRIMARY KEY,
  compte_id   TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  expire_a    INTEGER NOT NULL,
  contact_requis INTEGER NOT NULL DEFAULT 0 CHECK (contact_requis IN (0, 1))
);
CREATE INDEX IF NOT EXISTS idx_sessions_locales_compte ON sessions_locales (compte_id);
CREATE INDEX IF NOT EXISTS idx_sessions_locales_expiration ON sessions_locales (expire_a);

-- Données synchronisées, pseudonymisées : AUCUNE colonne ne relie une ligne à un compte. Le pseudonyme et le jeton
-- d'écriture sont dérivés, dans le navigateur, d'une phrase secrète jamais transmise ; le contenu est chiffré
-- (AES-GCM) avec une clé qui ne quitte pas l'appareil. Dates au jour près (pas de corrélation fine avec les sessions).
-- Conservation (ADR 0024) : une ligne ni lue ni écrite depuis 365 jours (`vu_le`) est effacée par le cron quotidien.
CREATE TABLE IF NOT EXISTS donnees_pseudonymes (
  pseudonyme  TEXT PRIMARY KEY,
  jeton_hash  TEXT NOT NULL,
  version     INTEGER NOT NULL CHECK (version >= 1),
  iv          TEXT NOT NULL,
  chiffre     TEXT NOT NULL,
  maj_le      TEXT NOT NULL DEFAULT (date('now')),
  vu_le       TEXT NOT NULL DEFAULT (date('now'))
);
CREATE INDEX IF NOT EXISTS idx_donnees_pseudonymes_vu ON donnees_pseudonymes (vu_le);

-- Boîtes d'appairage (ADR 0024 §2 bis, migration 0008) : la clé de synchronisation, chiffrée de bout en bout par un code
-- à usage unique que le serveur ne voit jamais, en transit d'un appareil à un autre du même compte. 10 minutes au plus,
-- effacée à la première lecture ; une seule boîte par compte.
CREATE TABLE IF NOT EXISTS appairages (
  boite       TEXT PRIMARY KEY,
  compte_id   TEXT NOT NULL UNIQUE,
  jeton_hash  TEXT NOT NULL,
  iv          TEXT NOT NULL,
  chiffre     TEXT NOT NULL,
  expire_a    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_appairages_expiration ON appairages (expire_a);

-- Contributions au contenu des comptes locaux (ADR 0023 §6 ter, migration 0006).
CREATE TABLE IF NOT EXISTS contributions_locales (
  id              TEXT PRIMARY KEY,
  auteur_id       TEXT NOT NULL,             -- compte local auteur
  notion_id       TEXT NOT NULL,
  notion_version  TEXT NOT NULL,
  chemin          TEXT NOT NULL,             -- champ du contenu.json, ex. niveaux.1.paragraphes.0
  nature          TEXT NOT NULL CHECK (nature IN ('modification', 'ajout')),
  type            TEXT NOT NULL,             -- correction | clarification | exemple | orthographe | autre
  texte_actuel    TEXT NOT NULL,             -- texte du champ au moment de la proposition
  texte_propose   TEXT NOT NULL,
  motif           TEXT NOT NULL,
  charte_version  TEXT NOT NULL,             -- charte du contributeur acceptée
  statut          TEXT NOT NULL DEFAULT 'proposee'
                  CHECK (statut IN ('proposee', 'a_reviser', 'validee', 'refusee', 'retiree', 'integree')),
  relecteur_id    TEXT,                      -- compte local relecteur (NULL après sa suppression)
  commentaire     TEXT,                      -- commentaire du relecteur
  issue_numero    INTEGER,                   -- issue GitHub « contribution-validee »
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  decided_at      TEXT
);
CREATE INDEX IF NOT EXISTS idx_contributions_locales_statut ON contributions_locales (statut, created_at);
CREATE INDEX IF NOT EXISTS idx_contributions_locales_auteur ON contributions_locales (auteur_id, statut);
