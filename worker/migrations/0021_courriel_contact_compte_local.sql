-- Contact non vérifié des nouveaux comptes en ligne. Aucun remplissage des comptes existants.
-- Aucun index unique : plusieurs membres d'une famille peuvent utiliser la même boîte.
ALTER TABLE comptes_locaux ADD COLUMN courriel_contact TEXT;
-- Sessions existantes maintenues ; obligation à la prochaine connexion.
ALTER TABLE sessions_locales ADD COLUMN contact_requis INTEGER NOT NULL DEFAULT 0 CHECK (contact_requis IN (0, 1));
