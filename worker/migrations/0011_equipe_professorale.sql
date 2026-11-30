-- Migration 0011 : quota de l'équipe professorale (ADR 0047). Ajout seulement.
-- Échanges par compte local et par jour, sans aucun texte ; purgés après 48 heures.
-- Schéma de référence : worker/schema.sql.
CREATE TABLE IF NOT EXISTS equipe_llm (
  compte_id TEXT NOT NULL,
  jour TEXT NOT NULL CHECK (length(jour) = 10),
  echanges INTEGER NOT NULL DEFAULT 0 CHECK (echanges BETWEEN 0 AND 100),
  en_cours INTEGER NOT NULL DEFAULT 0 CHECK (en_cours IN (0, 1)),
  expire_a INTEGER NOT NULL,
  PRIMARY KEY (compte_id, jour)
);
CREATE INDEX IF NOT EXISTS idx_equipe_llm_expiration ON equipe_llm (expire_a);
