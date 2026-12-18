-- Pré-prod et recette privées uniquement. Enrôlement explicite par le responsable
-- du jeu QA, après inscription native. Aucun rôle, rattachement ou droit de
-- suppression n'est créé par cette migration.
CREATE TABLE IF NOT EXISTS cohortes_devoirs_qa (
  compte_id TEXT PRIMARY KEY NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  cohorte TEXT NOT NULL CHECK(length(cohorte) BETWEEN 1 AND 48),
  inscrit_le INTEGER NOT NULL DEFAULT (unixepoch())
);
