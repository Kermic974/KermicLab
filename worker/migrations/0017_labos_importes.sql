-- HTML éditorial, fiche et défi. La progression du profil ne transite pas par cette table.
CREATE TABLE IF NOT EXISTS labos_importes (
  id TEXT PRIMARY KEY NOT NULL,
  fiche TEXT NOT NULL,
  html TEXT NOT NULL,
  csp TEXT NOT NULL,
  revision TEXT NOT NULL UNIQUE,
  publie INTEGER NOT NULL DEFAULT 0 CHECK (publie IN (0, 1))
);
