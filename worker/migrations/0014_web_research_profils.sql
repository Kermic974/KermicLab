-- Préférences web explicites des comptes locaux. Aucun accès réseau activé par cette migration.
CREATE TABLE IF NOT EXISTS web_research_profils (
  compte_id TEXT PRIMARY KEY REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  internet INTEGER NOT NULL DEFAULT 0 CHECK (internet IN (0, 1)),
  agents TEXT NOT NULL DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS web_research_sources (
  compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  domaine TEXT NOT NULL,
  statut TEXT NOT NULL DEFAULT 'attente' CHECK (statut IN ('attente', 'validee', 'refusee')),
  PRIMARY KEY (compte_id, domaine)
);
