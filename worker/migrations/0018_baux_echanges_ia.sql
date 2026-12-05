-- Bail d'une réservation Lia ou professeur, distinct de la conservation du compteur.
-- Compatibilité retour arrière : les anciens Workers n'utilisent pas ces colonnes.
ALTER TABLE equipe_llm_v2 ADD COLUMN bail_id TEXT;
ALTER TABLE equipe_llm_v2 ADD COLUMN bail_expire_a INTEGER;
