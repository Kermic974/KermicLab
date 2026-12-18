-- Réservé au D1 pré-prod/recette. Pas de seed automatique, pas de liaison globale.
CREATE TABLE IF NOT EXISTS maquette_qa_discussion_comptes (
  compte_id TEXT PRIMARY KEY NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  environnement TEXT NOT NULL CHECK(environnement IN ('preprod','recette')),
  role TEXT NOT NULL CHECK(role IN ('solo','parent','professeur','eleve','parent-professeur')),
  libelle TEXT NOT NULL CHECK(length(libelle) BETWEEN 1 AND 75)
);
CREATE TABLE IF NOT EXISTS maquette_qa_discussion_liens (
  a TEXT NOT NULL REFERENCES maquette_qa_discussion_comptes(compte_id) ON DELETE CASCADE,
  b TEXT NOT NULL REFERENCES maquette_qa_discussion_comptes(compte_id) ON DELETE CASCADE,
  PRIMARY KEY (a,b),
  CHECK (a<b)
);
