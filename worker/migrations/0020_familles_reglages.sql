-- Réglages de l'enfant par son parent (refonte S00, lot 2 ; plan du schéma, § 4). `familles_preferences` garde les
-- préférences du parent pour ce profil : nom d'affichage facultatif (règles du prénom), durée habituelle d'une séance
-- et façon de travailler. `familles_controles` garde le confort de lecture appliqué au compte de l'enfant : taille du
-- texte, contraste renforcé, animations réduites (`animations` = 1), et l'autorisation des fonctionnalités IA (`ia`),
-- qui reste à 0 jusqu'au lot des offres. Une révision par ligne refuse les écritures concurrentes ; `modifie`
-- (millisecondes) désigne le réglage le plus récent quand l'enfant a plusieurs parents.
CREATE TABLE IF NOT EXISTS familles_preferences (
  parent_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  enfant_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL CHECK (revision >= 1),
  alias TEXT CHECK (alias IS NULL OR length(alias) BETWEEN 1 AND 30),
  rythme INTEGER NOT NULL CHECK (rythme > 0),
  mode TEXT NOT NULL CHECK (mode IN ('ensemble', 'autonome', 'alternance')),
  PRIMARY KEY (parent_id, enfant_id)
);
CREATE INDEX IF NOT EXISTS familles_preferences_enfant ON familles_preferences(enfant_id);

CREATE TABLE IF NOT EXISTS familles_controles (
  parent_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  enfant_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL CHECK (revision >= 1),
  texte TEXT NOT NULL CHECK (texte IN ('standard', 'agrandi', 'tres-grand')),
  contraste INTEGER NOT NULL CHECK (contraste IN (0, 1)),
  animations INTEGER NOT NULL CHECK (animations IN (0, 1)),
  ia INTEGER NOT NULL DEFAULT 0 CHECK (ia IN (0, 1)),
  modifie INTEGER NOT NULL,
  PRIMARY KEY (parent_id, enfant_id)
);
CREATE INDEX IF NOT EXISTS familles_controles_enfant ON familles_controles(enfant_id, modifie DESC);
