-- Uniquement pour la base isolée de recette, après les schémas de référence.
CREATE TABLE IF NOT EXISTS recette03_contextes (
  compte_id TEXT PRIMARY KEY REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  parent_id TEXT NOT NULL,
  cas TEXT NOT NULL,
  expire_a INTEGER NOT NULL
);
INSERT INTO reglages (cle, valeur) VALUES ('param:WEB_RESEARCH_ACTIF','true') ON CONFLICT(cle) DO NOTHING;
INSERT INTO web_research_agents VALUES ('lia',1),('prof-college-maths',1) ON CONFLICT(agent) DO NOTHING;
INSERT INTO web_research_listes VALUES ('global','sources-recette.example.org','validee') ON CONFLICT(portee,domaine) DO NOTHING;
