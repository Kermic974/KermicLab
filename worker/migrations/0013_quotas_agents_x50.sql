-- Quotas v2 ×50. Tables distinctes pour conserver la contrainte des tables historiques sans migration destructive.
CREATE TABLE IF NOT EXISTS sessions_llm_v2 (
  id TEXT PRIMARY KEY,
  expire_a INTEGER NOT NULL,
  maquette_id TEXT NOT NULL,
  tokens_factures INTEGER NOT NULL DEFAULT 0 CHECK (tokens_factures BETWEEN 0 AND 200000),
  en_cours INTEGER NOT NULL DEFAULT 0 CHECK (en_cours IN (0, 1)),
  reservation INTEGER NOT NULL DEFAULT 0 CHECK (reservation BETWEEN 0 AND 50000)
);
CREATE INDEX IF NOT EXISTS idx_sessions_llm_v2_expiration ON sessions_llm_v2 (expire_a);

CREATE TABLE IF NOT EXISTS defis_llm_v2 (
  session_id TEXT PRIMARY KEY,
  expire_a INTEGER NOT NULL,
  generations INTEGER NOT NULL DEFAULT 0 CHECK (generations BETWEEN 0 AND 500),
  en_cours INTEGER NOT NULL DEFAULT 0 CHECK (en_cours IN (0, 1))
);
CREATE INDEX IF NOT EXISTS idx_defis_llm_v2_expiration ON defis_llm_v2 (expire_a);

CREATE TABLE IF NOT EXISTS equipe_llm_v2 (
  compte_id TEXT NOT NULL,
  jour TEXT NOT NULL CHECK (length(jour) = 10),
  echanges INTEGER NOT NULL DEFAULT 0 CHECK (echanges BETWEEN 0 AND 5000),
  en_cours INTEGER NOT NULL DEFAULT 0 CHECK (en_cours IN (0, 1)),
  expire_a INTEGER NOT NULL,
  PRIMARY KEY (compte_id, jour)
);
CREATE INDEX IF NOT EXISTS idx_equipe_llm_v2_expiration ON equipe_llm_v2 (expire_a);

CREATE TABLE IF NOT EXISTS cahiers_llm_v2 (
  session_id TEXT PRIMARY KEY,
  expire_a INTEGER NOT NULL,
  generations INTEGER NOT NULL DEFAULT 0 CHECK (generations BETWEEN 0 AND 250),
  en_cours INTEGER NOT NULL DEFAULT 0 CHECK (en_cours IN (0, 1))
);
CREATE INDEX IF NOT EXISTS idx_cahiers_llm_v2_expiration ON cahiers_llm_v2 (expire_a);
