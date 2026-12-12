-- Pré-prod / recette privées uniquement. Appliquer après d1-qa-discussions.sql.
-- Pas de seed automatique : seuls les comptes jetables dédiés à l'effacement
-- reçoivent une ligne explicite. Ne jamais y inscrire la cohorte persistante.
CREATE TABLE IF NOT EXISTS maquette_qa_effacement_jetables (
  compte_id TEXT PRIMARY KEY NOT NULL REFERENCES maquette_qa_discussion_comptes(compte_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS maquette_qa_signalements_test (
  id TEXT PRIMARY KEY NOT NULL CHECK(length(id)=36),
  auteur_id TEXT NOT NULL REFERENCES maquette_qa_discussion_comptes(compte_id) ON DELETE CASCADE,
  fil_id TEXT NOT NULL,
  message_id TEXT NOT NULL,
  cree_a INTEGER NOT NULL,
  UNIQUE(auteur_id,fil_id,message_id),
  FOREIGN KEY(fil_id,message_id) REFERENCES maquette_recette_hum_messages(fil,id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS maquette_qa_demandes_effacement (
  id TEXT PRIMARY KEY NOT NULL CHECK(length(id)=36),
  compte_id TEXT NOT NULL UNIQUE REFERENCES maquette_qa_effacement_jetables(compte_id) ON DELETE CASCADE,
  cree_a INTEGER NOT NULL
);
