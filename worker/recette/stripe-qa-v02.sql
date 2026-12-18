-- Installer sur la base de pré-prod uniquement après comptes-qa-v02.sql.
CREATE TABLE IF NOT EXISTS stripe_qa_v02 (
  ref TEXT PRIMARY KEY NOT NULL,
  compte_id TEXT UNIQUE REFERENCES comptes_locaux(id) ON DELETE SET NULL,
  plan TEXT NOT NULL CHECK(plan IN ('solo-base','solo-ia','parent','enseignant','parent-prof')),
  cycle TEXT NOT NULL CHECK(cycle IN ('week','month','year')),
  etat TEXT NOT NULL DEFAULT 'demande' CHECK(etat IN ('demande','essai','annule')),
  stripe_ref TEXT,
  fin INTEGER,
  annule_le INTEGER,
  cree_le INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE TRIGGER IF NOT EXISTS stripe_qa_v02_plafond BEFORE INSERT ON stripe_qa_v02
WHEN (SELECT count(*) FROM stripe_qa_v02 WHERE cree_le >= unixepoch()-86400)>=6
  OR (SELECT count(*) FROM stripe_qa_v02 WHERE etat!='annule')>=6
BEGIN SELECT RAISE(ABORT, 'qa-stripe-plafond'); END;
CREATE TRIGGER IF NOT EXISTS stripe_qa_v02_fin_avant_suppression BEFORE DELETE ON comptes_locaux
WHEN EXISTS(SELECT 1 FROM stripe_qa_v02 WHERE compte_id=OLD.id AND etat!='annule')
BEGIN SELECT RAISE(ABORT, 'qa-stripe-annulation-requise'); END;
