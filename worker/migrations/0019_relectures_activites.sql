-- Relecture des activités (refonte S00, lot 1 ; plan du schéma, § 4) : un parent ou un professeur accuse la relecture
-- d'une activité qu'un élève de son périmètre a terminée, et l'élève voit qui l'a relue. Aucun texte n'est enregistré.
-- `activite_id` désigne familles_activites ou professeurs_activites selon `origine` : pas de clé étrangère possible,
-- la suppression d'une activité efface ses relectures dans le même lot.
CREATE TABLE IF NOT EXISTS relectures_activites (
  origine TEXT NOT NULL CHECK (origine IN ('famille', 'professeur')),
  activite_id TEXT NOT NULL,
  eleve_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  auteur_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  revu_le TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (origine, activite_id, eleve_id, auteur_id)
);
CREATE INDEX IF NOT EXISTS relectures_activites_eleve ON relectures_activites(eleve_id);
CREATE INDEX IF NOT EXISTS relectures_activites_auteur ON relectures_activites(auteur_id);
