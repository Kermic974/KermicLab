CREATE TABLE IF NOT EXISTS web_research_agents (
  agent TEXT PRIMARY KEY,
  internet INTEGER NOT NULL CHECK (internet IN (0, 1))
);
CREATE TABLE IF NOT EXISTS web_research_listes (
  portee TEXT NOT NULL,
  domaine TEXT NOT NULL,
  decision TEXT NOT NULL CHECK (decision IN ('validee', 'interdite')),
  PRIMARY KEY (portee, domaine)
);
CREATE TABLE IF NOT EXISTS web_research_quotas (
  compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  jour TEXT NOT NULL,
  appels INTEGER NOT NULL CHECK (appels > 0),
  PRIMARY KEY (compte_id, jour)
);
