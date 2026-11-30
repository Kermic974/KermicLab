-- KPI anonymes Kermiclab (Cloudflare D1). Aucune IP ni texte de message.
CREATE TABLE IF NOT EXISTS evenements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  horodatage TEXT NOT NULL DEFAULT (datetime('now')),
  type TEXT NOT NULL,
  maquette_id TEXT,
  sujet TEXT,
  langue TEXT,
  routage TEXT,
  detail TEXT
);
CREATE INDEX IF NOT EXISTS idx_evenements_type ON evenements (type, horodatage);

-- Quota technique anonyme : identifiant aléatoire, contexte publié, aucun message ni IP.
CREATE TABLE IF NOT EXISTS sessions_llm (
  id TEXT PRIMARY KEY,
  expire_a INTEGER NOT NULL,
  maquette_id TEXT NOT NULL,
  tokens_factures INTEGER NOT NULL DEFAULT 0 CHECK (tokens_factures BETWEEN 0 AND 1000),
  en_cours INTEGER NOT NULL DEFAULT 0 CHECK (en_cours IN (0, 1)),
  reservation INTEGER NOT NULL DEFAULT 0 CHECK (reservation BETWEEN 0 AND 500)
);
CREATE INDEX IF NOT EXISTS idx_sessions_llm_expiration ON sessions_llm (expire_a);

-- Quota du défi express généré par l'IA (ADR 0018) : générations par session de 24 h, sans aucun texte.
CREATE TABLE IF NOT EXISTS defis_llm (
  session_id TEXT PRIMARY KEY,
  expire_a INTEGER NOT NULL,
  generations INTEGER NOT NULL DEFAULT 0 CHECK (generations BETWEEN 0 AND 10),
  en_cours INTEGER NOT NULL DEFAULT 0 CHECK (en_cours IN (0, 1))
);
CREATE INDEX IF NOT EXISTS idx_defis_llm_expiration ON defis_llm (expire_a);

-- Quota de l'équipe professorale (ADR 0046, migration 0011) : échanges par compte local et par jour, sans aucun texte.
CREATE TABLE IF NOT EXISTS equipe_llm (
  compte_id TEXT NOT NULL,
  jour TEXT NOT NULL CHECK (length(jour) = 10),
  echanges INTEGER NOT NULL DEFAULT 0 CHECK (echanges BETWEEN 0 AND 100),
  en_cours INTEGER NOT NULL DEFAULT 0 CHECK (en_cours IN (0, 1)),
  expire_a INTEGER NOT NULL,
  PRIMARY KEY (compte_id, jour)
);
CREATE INDEX IF NOT EXISTS idx_equipe_llm_expiration ON equipe_llm (expire_a);

-- Quota du constructeur de cahiers enrichi par l'IA : générations par session de 24 h, sans aucun texte.
CREATE TABLE IF NOT EXISTS cahiers_llm (
  session_id TEXT PRIMARY KEY,
  expire_a INTEGER NOT NULL,
  generations INTEGER NOT NULL DEFAULT 0 CHECK (generations BETWEEN 0 AND 5),
  en_cours INTEGER NOT NULL DEFAULT 0 CHECK (en_cours IN (0, 1))
);
CREATE INDEX IF NOT EXISTS idx_cahiers_llm_expiration ON cahiers_llm (expire_a);
