-- Strictement pré-prod ; données et droits de test uniquement.
CREATE TABLE IF NOT EXISTS stripe_achat_qa (
  ref TEXT PRIMARY KEY NOT NULL,
  compte_id TEXT UNIQUE REFERENCES comptes_locaux(id) ON DELETE SET NULL,
  etat TEXT NOT NULL DEFAULT 'demande' CHECK(etat IN ('demande','mensuel','changement','annuel','annule')),
  stripe_ref TEXT,
  facture_centimes INTEGER,
  cree_le INTEGER NOT NULL DEFAULT (unixepoch()),
  change_le INTEGER,
  annule_le INTEGER
);
CREATE TRIGGER IF NOT EXISTS stripe_achat_qa_plafond BEFORE INSERT ON stripe_achat_qa
WHEN (SELECT count(*) FROM stripe_achat_qa WHERE cree_le >= unixepoch()-86400)>=3
  OR (SELECT count(*) FROM stripe_achat_qa WHERE etat!='annule')>=3
BEGIN SELECT RAISE(ABORT, 'qa-achats-plafond'); END;
CREATE TRIGGER IF NOT EXISTS stripe_achat_qa_exclusif BEFORE INSERT ON stripe_achat_qa
WHEN EXISTS(SELECT 1 FROM stripe_qa_v02 WHERE compte_id=NEW.compte_id)
BEGIN SELECT RAISE(ABORT, 'qa-stripe-cycle-exclusif'); END;
CREATE TRIGGER IF NOT EXISTS stripe_essai_qa_exclusif BEFORE INSERT ON stripe_qa_v02
WHEN EXISTS(SELECT 1 FROM stripe_achat_qa WHERE compte_id=NEW.compte_id)
BEGIN SELECT RAISE(ABORT, 'qa-stripe-cycle-exclusif'); END;
CREATE TRIGGER IF NOT EXISTS stripe_achat_qa_annuler_avant_suppression BEFORE DELETE ON comptes_locaux
WHEN EXISTS(SELECT 1 FROM stripe_achat_qa WHERE compte_id=OLD.id AND etat!='annule')
BEGIN SELECT RAISE(ABORT, 'qa-stripe-annulation-requise'); END;
