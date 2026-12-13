-- Additif, recette isolée seulement. Appliquer après stripe-achat-qa.sql.
CREATE TABLE IF NOT EXISTS stripe_droits_qa (
  ref TEXT PRIMARY KEY NOT NULL REFERENCES stripe_achat_qa(ref) ON DELETE CASCADE,
  offre TEXT NOT NULL CHECK(offre IN ('solo-base','solo-ia')),
  stripe_ref TEXT UNIQUE,
  facture_ref TEXT UNIQUE,
  debut_a INTEGER,
  fin_a INTEGER,
  annulation_programmee INTEGER NOT NULL DEFAULT 0 CHECK(annulation_programmee IN (0,1)),
  CHECK (
    (stripe_ref IS NULL AND facture_ref IS NULL AND debut_a IS NULL AND fin_a IS NULL AND annulation_programmee=0)
    OR (stripe_ref IS NOT NULL AND facture_ref IS NOT NULL AND debut_a IS NOT NULL AND fin_a IS NOT NULL AND fin_a>debut_a)
  )
);
