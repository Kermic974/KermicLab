ALTER TABLE familles_liens ADD COLUMN recherche_web INTEGER NOT NULL DEFAULT 0 CHECK (recherche_web IN (0, 1));
