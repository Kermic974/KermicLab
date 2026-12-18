-- Uniquement pour les bases isolées de pré-production et recette.
-- Ne pas appliquer automatiquement lors d’une publication en production.
CREATE TABLE IF NOT EXISTS comptes_contacts (
 compte_local_id TEXT PRIMARY KEY NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 courriel TEXT NOT NULL COLLATE NOCASE UNIQUE,
 source TEXT NOT NULL CHECK (source IN ('synthetique','utilisateur')),
 verifie_le TEXT,
 CHECK (source <> 'synthetique' OR verifie_le IS NULL)
);
