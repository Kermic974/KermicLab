-- Additif, à préparer seulement dans la base pré-prod / recette concernée.
-- Un profil de test est cloisonné au compte par sa session, sans données personnelles.
CREATE TABLE IF NOT EXISTS comptes_qa_v02 (
  compte_id TEXT PRIMARY KEY REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  jetable INTEGER NOT NULL DEFAULT 0 CHECK(jetable IN (0,1)),
  pseudo TEXT NOT NULL DEFAULT '' CHECK(length(pseudo)<=40),
  vue_agenda TEXT NOT NULL DEFAULT 'kanban' CHECK(vue_agenda IN ('kanban','jour','semaine','mois','liste'))
);
