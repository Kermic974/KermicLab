CREATE TABLE etapes (
 id TEXT PRIMARY KEY, titre TEXT NOT NULL, domaine TEXT NOT NULL CHECK(domaine IN ('web','life','com','back-office')),
 acteur TEXT NOT NULL CHECK(acteur IN ('dot','codex','arbitrage')),
 statut TEXT NOT NULL DEFAULT 'a_faire', revision INTEGER NOT NULL DEFAULT 0, preuve TEXT
);
CREATE TABLE evenements (
 id TEXT PRIMARY KEY, etape TEXT NOT NULL REFERENCES etapes(id), acteur TEXT NOT NULL,
 statut TEXT NOT NULL, revision INTEGER NOT NULL, preuve TEXT, date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER progression AFTER INSERT ON evenements
BEGIN
 UPDATE etapes SET statut = NEW.statut, revision = NEW.revision, preuve = NEW.preuve WHERE id = NEW.etape;
END;
