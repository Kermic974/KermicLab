-- Schéma D1 propre à la recette (tables maquette_*), généré par aligner-d1.mjs --structure. Ne pas modifier.
CREATE TABLE maquette_agendas (
  compte_id TEXT PRIMARY KEY REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL CHECK (revision >= 1),
  document TEXT NOT NULL,
  modifie_le TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE maquette_carnets_metiers (compte_id TEXT PRIMARY KEY NOT NULL, revision INTEGER NOT NULL CHECK(revision>0), document TEXT NOT NULL CHECK(json_valid(document)));

CREATE TABLE maquette_echanges_pedagogiques (
 id INTEGER PRIMARY KEY,
 parent_id TEXT NOT NULL, enfant_id TEXT NOT NULL, prof_id TEXT NOT NULL,
 auteur TEXT NOT NULL CHECK(auteur IN ('parent','professeur')),
 contenu TEXT NOT NULL CHECK(length(contenu) BETWEEN 1 AND 500),
 cree_le INTEGER NOT NULL,
 requete TEXT NOT NULL,
 UNIQUE(parent_id,enfant_id,prof_id,auteur,requete)
);

CREATE INDEX maquette_echanges_fil ON maquette_echanges_pedagogiques(parent_id,enfant_id,prof_id,id);

CREATE INDEX maquette_echanges_parent_usage ON maquette_echanges_pedagogiques(parent_id,auteur,cree_le);

CREATE INDEX maquette_echanges_prof_usage ON maquette_echanges_pedagogiques(prof_id,auteur,cree_le);

CREATE TABLE maquette_experiences (
  compte_id TEXT PRIMARY KEY NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  record_2048 INTEGER NOT NULL DEFAULT 0 CHECK(record_2048 BETWEEN 0 AND 1000000000),
  tuile_2048 INTEGER NOT NULL DEFAULT 0 CHECK(tuile_2048 BETWEEN 0 AND 131072),
  jalons_cercle INTEGER NOT NULL DEFAULT 0 CHECK(jalons_cercle BETWEEN 0 AND 3)
);

CREATE TABLE maquette_famille_controles (
 parent_id TEXT NOT NULL, enfant_id TEXT NOT NULL, revision INTEGER NOT NULL CHECK(revision>0),
 texte TEXT NOT NULL CHECK(texte IN ('standard','agrandi','tres-grand')),
 contraste INTEGER NOT NULL CHECK(contraste IN (0,1)),
 animations INTEGER NOT NULL CHECK(animations IN (0,1)),
 ia INTEGER NOT NULL CHECK(ia IN (0,1)),
 modifie INTEGER NOT NULL,
 PRIMARY KEY(parent_id,enfant_id)
);

CREATE INDEX maquette_famille_controles_enfant ON maquette_famille_controles(enfant_id,modifie DESC);

CREATE TABLE maquette_famille_preferences(parent_id TEXT NOT NULL, enfant_id TEXT NOT NULL, revision INTEGER NOT NULL CHECK(revision>=1), alias TEXT NOT NULL, rythme INTEGER NOT NULL CHECK(rythme IN (10,15,20,25,30)), mode TEXT NOT NULL CHECK(mode IN ('ensemble','autonome','alternance')), PRIMARY KEY(parent_id,enfant_id));

CREATE TABLE maquette_fils_fe_messages(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 contexte TEXT NOT NULL CHECK(contexte IN('famille','classe')),
 enfant_id TEXT NOT NULL,
 professeur_id TEXT NOT NULL DEFAULT '',
 auteur_id TEXT NOT NULL,
 role_auteur TEXT NOT NULL CHECK(role_auteur IN('parent','professeur','eleve')),
 message TEXT NOT NULL CHECK(length(message) BETWEEN 1 AND 500),
 cree_a INTEGER NOT NULL,
 cle_requete TEXT NOT NULL,
 CHECK((contexte='famille' AND professeur_id='' AND role_auteur IN('parent','eleve')) OR
       (contexte='classe' AND length(professeur_id)>0 AND role_auteur IN('professeur','eleve'))),
 UNIQUE(contexte,enfant_id,professeur_id,auteur_id,cle_requete)
);

CREATE INDEX maquette_fils_fe_messages_historique ON maquette_fils_fe_messages(contexte,enfant_id,professeur_id,id DESC);

CREATE INDEX maquette_fils_fe_messages_limite ON maquette_fils_fe_messages(auteur_id,cree_a);

CREATE TABLE maquette_fils_fe_ressources(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 contexte TEXT NOT NULL CHECK(contexte IN('famille','classe')),
 enfant_id TEXT NOT NULL,
 professeur_id TEXT NOT NULL DEFAULT '',
 auteur_id TEXT NOT NULL,
 notion_id TEXT NOT NULL CHECK(length(notion_id) BETWEEN 1 AND 100),
 cree_a INTEGER NOT NULL,
 CHECK((contexte='famille' AND professeur_id='') OR (contexte='classe' AND length(professeur_id)>0)),
 UNIQUE(contexte,enfant_id,professeur_id,notion_id)
);

CREATE INDEX maquette_fils_fe_ressources_fil ON maquette_fils_fe_ressources(contexte,enfant_id,professeur_id,id DESC);

CREATE INDEX maquette_fils_fe_ressources_limite ON maquette_fils_fe_ressources(auteur_id,cree_a);

CREATE TABLE maquette_foyers_coparents (
 enfant_id TEXT PRIMARY KEY NOT NULL,
 parent_reference TEXT NOT NULL,
 parent_id TEXT NOT NULL,
 consentement_version TEXT NOT NULL CHECK(length(consentement_version)>0),
 lie_le TEXT NOT NULL DEFAULT (date('now')),
 CHECK(parent_reference<>parent_id)
);

CREATE VIEW maquette_foyers_liens AS
 SELECT enfant_id,parent_id,prenom,tranche_age,consentement_version,lie_le,recherche_web
 FROM familles_liens
 UNION ALL
 SELECT f.enfant_id,c.parent_id,f.prenom,f.tranche_age,c.consentement_version,c.lie_le,0
 FROM maquette_foyers_coparents c JOIN familles_liens f ON f.enfant_id=c.enfant_id AND f.parent_id=c.parent_reference
 WHERE length(f.consentement_version)>0;

CREATE TABLE maquette_lia_autorisations(compte_id TEXT PRIMARY KEY,actif INTEGER NOT NULL CHECK(actif IN (0,1)));

CREATE TABLE maquette_lia_smoke(id TEXT PRIMARY KEY,statut TEXT NOT NULL,resultat TEXT,controle_le TEXT);

CREATE TABLE maquette_offres_recette (
  compte_id TEXT PRIMARY KEY NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0),
  forfait TEXT CHECK(forfait IS NULL OR json_valid(forfait)),
  attente_jeton_hash TEXT,
  attente_expire INTEGER,
  attente_devis TEXT CHECK(attente_devis IS NULL OR json_valid(attente_devis)),
  CHECK((attente_jeton_hash IS NULL AND attente_expire IS NULL AND attente_devis IS NULL)
     OR (attente_jeton_hash IS NOT NULL AND attente_expire IS NOT NULL AND attente_devis IS NOT NULL))
);

CREATE TABLE maquette_offres_relais (
 compte_id TEXT NOT NULL, enfant_id TEXT NOT NULL, perimetre TEXT NOT NULL CHECK(perimetre IN ('parent','enseignant')),
 quota INTEGER NOT NULL CHECK(typeof(quota)='integer' AND quota BETWEEN 1 AND 5000),
 CHECK(compte_id<>enfant_id), PRIMARY KEY(compte_id,enfant_id,perimetre)
);

CREATE INDEX maquette_offres_relais_enfant ON maquette_offres_relais(enfant_id,perimetre);

CREATE TABLE maquette_offres_usage (
 compte_id TEXT NOT NULL, perimetre TEXT NOT NULL CHECK(perimetre IN ('solo','parent','enseignant')),
 periode TEXT NOT NULL, acteur_id TEXT NOT NULL,
 utilise INTEGER NOT NULL CHECK(typeof(utilise)='integer' AND utilise>0),
 PRIMARY KEY(compte_id,perimetre,periode,acteur_id)
);

CREATE TABLE maquette_programme_accords (
 compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE, activite TEXT NOT NULL,
 persona TEXT NOT NULL CHECK(persona IN ('parent','professeur')), accord INTEGER NOT NULL CHECK(accord IN (0,1)),
 PRIMARY KEY(compte_id,activite,persona)
);

CREATE TABLE maquette_programme_activites (
 id TEXT PRIMARY KEY, compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 origine TEXT NOT NULL CHECK(origine IN ('parent','professeur')), notion TEXT NOT NULL,
 jour TEXT NOT NULL, heure TEXT NOT NULL, minutes INTEGER NOT NULL CHECK(minutes BETWEEN 5 AND 45),
 ia INTEGER NOT NULL CHECK(ia IN (0,1))
);

CREATE TABLE maquette_programme_ia_usage (
 compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE, jour TEXT NOT NULL,
 nb INTEGER NOT NULL CHECK(nb BETWEEN 1 AND 3), PRIMARY KEY(compte_id,jour)
);

CREATE TABLE maquette_programme_resultats (
 compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE, notion TEXT NOT NULL,
 prepare INTEGER NOT NULL DEFAULT 0 CHECK(prepare IN (0,1)), essais INTEGER NOT NULL DEFAULT 0 CHECK(essais BETWEEN 0 AND 20),
 meilleur INTEGER CHECK(meilleur BETWEEN 0 AND 3), PRIMARY KEY(compte_id,notion)
);

CREATE TABLE maquette_progres_notions (
 compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 notion_id TEXT NOT NULL,
 niveau TEXT NOT NULL CHECK(niveau = '3e'),
 score INTEGER NOT NULL CHECK(score BETWEEN 0 AND 100),
 ouvert_le TEXT NOT NULL DEFAULT (datetime('now')),
 valide_le TEXT NOT NULL DEFAULT (datetime('now')),
 PRIMARY KEY (compte_id, notion_id)
);

CREATE TABLE maquette_recette_agenda_complements (
 compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 id TEXT NOT NULL,
 origine TEXT NOT NULL CHECK(origine='demo-amorcage'),
 categorie TEXT NOT NULL CHECK(categorie IN ('ecole','personnel','famille')),
 jour TEXT NOT NULL,
 heure TEXT NOT NULL,
 minutes INTEGER NOT NULL CHECK(minutes BETWEEN 1 AND 120),
 document TEXT NOT NULL CHECK(json_valid(document)),
 PRIMARY KEY (compte_id,id)
);

CREATE INDEX maquette_recette_agenda_complements_index ON maquette_recette_agenda_complements(compte_id,jour,heure);

CREATE TABLE maquette_recette_agenda_journal (
 compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 cle TEXT NOT NULL, generation TEXT NOT NULL, categorie TEXT NOT NULL,
 debut INTEGER NOT NULL, fin INTEGER NOT NULL, evenement TEXT NOT NULL CHECK(evenement IN ('temps','seance-faite')),
 duree_s INTEGER NOT NULL CHECK(duree_s>0), PRIMARY KEY(compte_id,cle)
);

CREATE INDEX maquette_recette_agenda_journal_fin ON maquette_recette_agenda_journal(compte_id,fin);

CREATE TABLE maquette_recette_agenda_previsions (
 compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 id TEXT NOT NULL,
 origine TEXT NOT NULL CHECK(origine='demo-amorcage'),
 categorie TEXT NOT NULL CHECK(categorie IN ('ecole','famille')),
 classe_id TEXT,
 jour TEXT NOT NULL,
 heure TEXT NOT NULL,
 minutes INTEGER NOT NULL CHECK(minutes BETWEEN 1 AND 120),
 document TEXT NOT NULL CHECK(json_valid(document)),
 PRIMARY KEY (compte_id,id),
 CHECK((categorie='ecole' AND classe_id IS NOT NULL) OR (categorie='famille' AND classe_id IS NULL))
);

CREATE INDEX maquette_recette_agenda_previsions_index ON maquette_recette_agenda_previsions(compte_id,categorie,classe_id,jour,heure);

CREATE TABLE maquette_recette_agenda_prive (
 compte_id TEXT PRIMARY KEY REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 generation TEXT NOT NULL, depuis INTEGER
);

CREATE TABLE maquette_recette_execution (id TEXT PRIMARY KEY,etat TEXT NOT NULL,rapport TEXT NOT NULL,modifie_le TEXT NOT NULL DEFAULT (datetime('now')));

CREATE TABLE maquette_recette_progression_defis (
 compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 jour TEXT NOT NULL, theme TEXT NOT NULL, notion TEXT NOT NULL,
 score INTEGER NOT NULL CHECK(score BETWEEN 0 AND 5),
 total INTEGER NOT NULL CHECK(total=5), xp INTEGER NOT NULL CHECK(xp=score*5),
 PRIMARY KEY(compte_id,jour)
);

CREATE TABLE maquette_recette_progression_evenements (
 compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 id TEXT NOT NULL,
 origine TEXT NOT NULL CHECK(origine='demo-amorcage'),
 jour TEXT NOT NULL,
 debut_ms INTEGER NOT NULL,
 fin_ms INTEGER NOT NULL CHECK(fin_ms>debut_ms),
 categorie TEXT NOT NULL CHECK(categorie IN ('ecole','personnel','famille')),
 classe_id TEXT,
 document TEXT NOT NULL CHECK(json_valid(document)),
 PRIMARY KEY (compte_id,id)
);

CREATE INDEX maquette_recette_progression_evenements_index ON maquette_recette_progression_evenements(compte_id,jour,debut_ms);

CREATE TABLE maquette_relectures (
  origine TEXT NOT NULL CHECK (origine IN ('famille','professeur')),
  activite_id TEXT NOT NULL,
  eleve_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  auteur_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  revu_le TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (origine,activite_id,eleve_id,auteur_id)
);
