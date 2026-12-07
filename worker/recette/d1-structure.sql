-- Schéma D1 propre à la recette (tables maquette_*), généré par aligner-d1.mjs --structure. Ne pas modifier.
CREATE TABLE maquette_admin_agent_revision (revision INTEGER PRIMARY KEY CHECK(revision>0), dialogue INTEGER NOT NULL CHECK(dialogue BETWEEN 100 AND 2500), resume INTEGER NOT NULL CHECK(resume BETWEEN 100 AND 2500), avis INTEGER NOT NULL CHECK(avis BETWEEN 100 AND 2500), date_utc TEXT NOT NULL DEFAULT (datetime('now')));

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

CREATE TABLE maquette_recette_abonnements_cartes (compte_id TEXT PRIMARY KEY REFERENCES comptes_locaux(id), ref TEXT UNIQUE NOT NULL, plan TEXT NOT NULL, cycle TEXT NOT NULL CHECK(cycle IN ('week','month','year')), extra INTEGER NOT NULL CHECK(extra BETWEEN 0 AND 10), etat TEXT NOT NULL DEFAULT 'attente' CHECK(etat IN ('attente','confirme')),stripe_ref TEXT UNIQUE, fin INTEGER, CHECK(etat<>'confirme' OR (stripe_ref IS NOT NULL AND fin IS NOT NULL)));

CREATE TABLE maquette_recette_accords_professeurs (enfant_id TEXT NOT NULL, prof_id TEXT NOT NULL, parent_id TEXT NOT NULL, decision TEXT NOT NULL CHECK(decision IN ('accepte','refuse')), decision_le TEXT NOT NULL, origine TEXT NOT NULL CHECK(origine IN ('demo-amorcage','parent-recette')), PRIMARY KEY(enfant_id,prof_id,parent_id));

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

CREATE TABLE maquette_recette_ai_bench (id TEXT PRIMARY KEY,etat TEXT NOT NULL CHECK(etat IN ('en-cours','ok','echec')),cree INTEGER NOT NULL,rapport TEXT CHECK(rapport IS NULL OR json_valid(rapport)),media TEXT CHECK(media IS NULL OR json_valid(media)));

CREATE TABLE maquette_recette_cahiers_appels (id TEXT PRIMARY KEY, acteur TEXT NOT NULL, jour TEXT NOT NULL, encours INTEGER NOT NULL CHECK(encours IN(0,1)), cree INTEGER NOT NULL DEFAULT (unixepoch()));

CREATE INDEX maquette_recette_cahiers_acteur ON maquette_recette_cahiers_appels (acteur,jour,encours);

CREATE TABLE maquette_recette_cahiers_exemples (kind TEXT PRIMARY KEY CHECK(kind IN('brouillon','notes','vacances','exercices')), etat TEXT NOT NULL CHECK(etat IN('en-cours','ok','echec')), document TEXT CHECK(document IS NULL OR json_valid(document)), raison TEXT);

CREATE TABLE maquette_recette_cahiers_exemples_v2 (kind TEXT PRIMARY KEY CHECK(kind IN('vacances','exercices')), etat TEXT NOT NULL CHECK(etat IN('en-cours','ok','echec')), document TEXT CHECK(document IS NULL OR json_valid(document)), raison TEXT);

CREATE TABLE maquette_recette_carnet_traces (
 compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 metier_id TEXT NOT NULL,
 notion_id TEXT NOT NULL,
 scene TEXT NOT NULL CHECK(scene IN ('metier','prerequis')),
 origine TEXT NOT NULL CHECK(origine='demo-amorcage'),
 consulte_le TEXT NOT NULL,
 entraine_le TEXT,
 PRIMARY KEY(compte_id,metier_id,notion_id),
 CHECK(entraine_le IS NULL OR entraine_le>=consulte_le)
);

CREATE TABLE maquette_recette_cisse_carnet (enfant_id TEXT PRIMARY KEY REFERENCES comptes_locaux(id) ON DELETE CASCADE, document TEXT NOT NULL CHECK(json_valid(document)));

CREATE TABLE maquette_recette_claire_examens (
 id TEXT PRIMARY KEY,
 jour TEXT NOT NULL,
 document TEXT NOT NULL CHECK(json_valid(document))
);

CREATE TABLE maquette_recette_claire_fiche (
 compte_id TEXT PRIMARY KEY REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 document TEXT NOT NULL CHECK(json_valid(document))
);

CREATE VIEW maquette_recette_classes_etablissements AS
 SELECT c.id AS classe_id,c.prof_id,n.etablissement_id
 FROM professeurs_classes c
 JOIN maquette_recette_etablissements_niveaux n ON n.niveau=lower(trim(c.niveau));

CREATE TABLE maquette_recette_coupon_commandes(ref TEXT PRIMARY KEY REFERENCES maquette_recette_coupons(ref), compte TEXT NOT NULL, demande INTEGER NOT NULL, etat TEXT NOT NULL CHECK(etat IN ('en-cours','confirme')), facture TEXT UNIQUE, CHECK(etat<>'confirme' OR facture IS NOT NULL));

CREATE TABLE maquette_recette_coupons (ref TEXT PRIMARY KEY, code_hash TEXT NOT NULL UNIQUE, plan TEXT NOT NULL CHECK(plan IN ('solo-base','solo-ia','parent','enseignant','parent-prof')), compte TEXT NOT NULL, cree INTEGER NOT NULL, expire INTEGER NOT NULL CHECK(expire>cree), utilise INTEGER CHECK(utilise IS NULL OR (utilise>=cree AND utilise<expire)), stripe_etat TEXT NOT NULL DEFAULT 'a-connecter', stripe_id TEXT, UNIQUE(compte,plan));

CREATE TABLE maquette_recette_decisions_ia_demo (
 enfant_id TEXT PRIMARY KEY NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 jour_decision TEXT NOT NULL,
 auteur_parent_a TEXT NOT NULL,
 auteur_parent_b TEXT NOT NULL,
 formule TEXT NOT NULL,
 enregistre_le TEXT NOT NULL DEFAULT(datetime('now'))
);

CREATE TABLE maquette_recette_enfants_hors_plateforme (prof_id TEXT PRIMARY KEY REFERENCES comptes_locaux(id) ON DELETE CASCADE, age INTEGER NOT NULL CHECK(age BETWEEN 7 AND 25));

CREATE TABLE maquette_recette_essais_enseignants (
  compte_id TEXT PRIMARY KEY REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  ref TEXT NOT NULL UNIQUE,
  cycle TEXT NOT NULL CHECK(cycle IN ('annual','monthly','gratuit')),
  etat TEXT NOT NULL DEFAULT 'a-confirmer' CHECK(etat IN ('a-confirmer','en-cours','confirme')),
  operation INTEGER NOT NULL DEFAULT 0,
  stripe_ref TEXT UNIQUE,
  debut INTEGER, fin INTEGER,
  CHECK(etat<>'confirme' OR (stripe_ref IS NOT NULL AND fin-debut=604800))
);

CREATE TABLE maquette_recette_etablissements (
 id TEXT PRIMARY KEY NOT NULL,
 nom TEXT NOT NULL UNIQUE,
 type TEXT NOT NULL UNIQUE CHECK(type IN ('primaire','college','lycee')),
 statut TEXT NOT NULL CHECK(statut='prive'),
 territoire TEXT NOT NULL CHECK(territoire='La Réunion'),
 fictif INTEGER NOT NULL CHECK(fictif=1),
 agrement_simule INTEGER NOT NULL CHECK(agrement_simule=1)
);

CREATE TABLE maquette_recette_etablissements_niveaux (
 niveau TEXT PRIMARY KEY NOT NULL CHECK(niveau=lower(niveau)),
 etablissement_id TEXT NOT NULL REFERENCES maquette_recette_etablissements(id)
);

CREATE TABLE maquette_recette_execution (id TEXT PRIMARY KEY,etat TEXT NOT NULL,rapport TEXT NOT NULL,modifie_le TEXT NOT NULL DEFAULT (datetime('now')));

CREATE TABLE maquette_recette_expose_groupe_budget (compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,scenario TEXT NOT NULL CHECK(scenario='svt-pollinisateurs-reunion-3eb-groupe-v2'),jeton TEXT NOT NULL,jour TEXT NOT NULL,PRIMARY KEY(compte_id,scenario));

CREATE TABLE maquette_recette_expose_groupe_recu (
 compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 scenario TEXT NOT NULL,jour TEXT NOT NULL,statut TEXT NOT NULL,appels INTEGER NOT NULL CHECK(appels BETWEEN 0 AND 1),
 resultats INTEGER NOT NULL CHECK(resultats BETWEEN 0 AND 4),PRIMARY KEY(compte_id,scenario)
);

CREATE TABLE maquette_recette_expose_sources(matiere TEXT NOT NULL,domaine TEXT NOT NULL,active INTEGER NOT NULL CHECK(active IN (0,1)),modifie_le TEXT NOT NULL DEFAULT (datetime('now')),PRIMARY KEY(matiere,domaine));

CREATE TABLE maquette_recette_expose_web(compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,scenario TEXT NOT NULL CHECK(scenario='svt-pollinisateurs-reunion-3eb'),jeton TEXT NOT NULL,jour TEXT NOT NULL,PRIMARY KEY(compte_id,scenario));

CREATE TABLE maquette_recette_finance_attribution (
  id INTEGER PRIMARY KEY CHECK(id=1),
  rapport TEXT NOT NULL CHECK(json_valid(rapport))
);

CREATE TABLE maquette_recette_finance_benchmark (snapshot_id TEXT PRIMARY KEY, version INTEGER NOT NULL CHECK(version >= 1), rapport TEXT NOT NULL CHECK(json_valid(rapport) AND json_extract(rapport,'$.environment')='preprod' AND json_extract(rapport,'$.currency')='USD'));

CREATE TABLE maquette_recette_finance_cf (id INTEGER PRIMARY KEY CHECK(id=1),rapport TEXT NOT NULL CHECK(json_valid(rapport)));

CREATE TABLE maquette_recette_foyer_parent_essai(parent_a TEXT PRIMARY KEY REFERENCES comptes_locaux(id) ON DELETE CASCADE,parent_b TEXT NOT NULL REFERENCES comptes_locaux(id),debut TEXT NOT NULL,fin TEXT NOT NULL,stripe_ref TEXT,statut TEXT NOT NULL CHECK(statut IN ('simulation','trialing')), CHECK(parent_a<>parent_b));

CREATE TABLE maquette_recette_foyer_parent_fiches(compte_id TEXT PRIMARY KEY NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE, document TEXT NOT NULL CHECK(json_valid(document)));

CREATE TABLE maquette_recette_foyer_parent_notions(compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE, notion_id TEXT NOT NULL, niveau TEXT NOT NULL CHECK(niveau IN ('3e','4e','5e','6e')), score INTEGER CHECK(score BETWEEN 0 AND 100), ouvert_le TEXT NOT NULL, valide_le TEXT, PRIMARY KEY(compte_id,notion_id));

CREATE TABLE maquette_recette_foyers_demographiques (parent_id TEXT PRIMARY KEY REFERENCES comptes_locaux(id) ON DELETE CASCADE, foyer_ref TEXT NOT NULL, composition TEXT NOT NULL);

CREATE TABLE maquette_recette_histoires_foyers (id TEXT PRIMARY KEY,document TEXT NOT NULL CHECK(json_valid(document)));

CREATE TABLE maquette_recette_histoires_membres (foyer_id TEXT NOT NULL REFERENCES maquette_recette_histoires_foyers(id) ON DELETE CASCADE,compte_id TEXT NOT NULL UNIQUE REFERENCES comptes_locaux(id) ON DELETE CASCADE,role TEXT NOT NULL CHECK(role IN ('parent','enfant','solo')),PRIMARY KEY(foyer_id,compte_id));

CREATE TABLE maquette_recette_hum_appareils_v1 (acteur TEXT PRIMARY KEY NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE, pub TEXT NOT NULL CHECK(length(pub)=87));

CREATE TABLE maquette_recette_hum_appareils_v2 (
 device TEXT PRIMARY KEY NOT NULL, acteur TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 pub TEXT NOT NULL CHECK(length(pub)=87), label TEXT NOT NULL CHECK(length(label) BETWEEN 1 AND 48),
 empreinte TEXT NOT NULL CHECK(length(empreinte)=43), etat TEXT NOT NULL CHECK(etat IN ('attente','fiable','refuse')),
 origine INTEGER NOT NULL CHECK(origine IN (0,1)), CHECK(origine=0 OR etat='fiable'),
 UNIQUE(acteur,pub), UNIQUE(acteur,empreinte)
);

CREATE INDEX maquette_recette_hum_v2_acteur_idx ON maquette_recette_hum_appareils_v2(acteur,etat);

CREATE TABLE maquette_recette_hum_camarades(a TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,b TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,actif INTEGER NOT NULL CHECK(actif IN (0,1)),origine TEXT NOT NULL CHECK(origine='autorisation-fictive-recette'),PRIMARY KEY(a,b),CHECK(a<>b));

CREATE TABLE maquette_recette_hum_conseillers(fil TEXT NOT NULL,epoch INTEGER NOT NULL,conseiller TEXT NOT NULL CHECK(conseiller IN('clara','mehdi')),auteur TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,cree_a INTEGER NOT NULL,PRIMARY KEY(fil,epoch,conseiller),FOREIGN KEY(fil) REFERENCES maquette_recette_hum_fils(id) ON DELETE CASCADE);

CREATE TABLE maquette_recette_hum_conseillers_v2(fil TEXT NOT NULL,epoch INTEGER NOT NULL,conseiller TEXT NOT NULL CHECK(conseiller IN('clara','mehdi','lia')),auteur TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,cree_a INTEGER NOT NULL,PRIMARY KEY(fil,epoch,conseiller),FOREIGN KEY(fil) REFERENCES maquette_recette_hum_fils(id) ON DELETE CASCADE);

CREATE TABLE maquette_recette_hum_conseillers_votes(fil TEXT NOT NULL,epoch INTEGER NOT NULL,conseiller TEXT NOT NULL,acteur TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,accord INTEGER NOT NULL CHECK(accord IN(0,1)),maj INTEGER NOT NULL,PRIMARY KEY(fil,epoch,conseiller,acteur),FOREIGN KEY(fil,epoch,conseiller) REFERENCES maquette_recette_hum_conseillers(fil,epoch,conseiller) ON DELETE CASCADE);

CREATE TABLE maquette_recette_hum_conseillers_votes_v2(fil TEXT NOT NULL,epoch INTEGER NOT NULL,conseiller TEXT NOT NULL,acteur TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,accord INTEGER NOT NULL CHECK(accord IN(0,1)),maj INTEGER NOT NULL,PRIMARY KEY(fil,epoch,conseiller,acteur),FOREIGN KEY(fil,epoch,conseiller) REFERENCES maquette_recette_hum_conseillers_v2(fil,epoch,conseiller) ON DELETE CASCADE);

CREATE TABLE maquette_recette_hum_defis_v2 (
 id TEXT PRIMARY KEY NOT NULL, acteur TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 device TEXT NOT NULL, pub TEXT NOT NULL CHECK(length(pub)=87), preuve TEXT NOT NULL CHECK(length(preuve)=43),
 expire INTEGER NOT NULL
);

CREATE INDEX maquette_recette_hum_v2_defis_acteur_idx ON maquette_recette_hum_defis_v2(acteur,expire);

CREATE TABLE maquette_recette_hum_enveloppes_v1 (fil TEXT NOT NULL, epoch INTEGER NOT NULL, destinataire TEXT NOT NULL REFERENCES maquette_recette_hum_appareils_v1(acteur) ON DELETE CASCADE, emetteur TEXT NOT NULL REFERENCES maquette_recette_hum_appareils_v1(acteur) ON DELETE CASCADE, iv TEXT NOT NULL CHECK(length(iv)=16), chiffre TEXT NOT NULL CHECK(length(chiffre)=64), PRIMARY KEY(fil,epoch,destinataire), FOREIGN KEY(fil,epoch) REFERENCES maquette_recette_hum_epoch_v1(fil,epoch) ON DELETE CASCADE);

CREATE TABLE maquette_recette_hum_enveloppes_v2 (
 fil TEXT NOT NULL, epoch INTEGER NOT NULL,
 destinataire TEXT NOT NULL REFERENCES maquette_recette_hum_appareils_v2(device) ON DELETE CASCADE,
 emetteur TEXT NOT NULL REFERENCES maquette_recette_hum_appareils_v2(device) ON DELETE CASCADE,
 iv TEXT NOT NULL CHECK(length(iv)=16), chiffre TEXT NOT NULL CHECK(length(chiffre)=64),
 PRIMARY KEY(fil,epoch,destinataire),
 FOREIGN KEY(fil,epoch) REFERENCES maquette_recette_hum_epoch_v2(fil,epoch) ON DELETE CASCADE
);

CREATE TABLE maquette_recette_hum_epoch_v1 (fil TEXT NOT NULL REFERENCES maquette_recette_hum_fils(id) ON DELETE CASCADE, epoch INTEGER NOT NULL CHECK(epoch>=1), nonce TEXT NOT NULL CHECK(length(nonce)=36), PRIMARY KEY(fil,epoch));

CREATE TABLE maquette_recette_hum_epoch_v2 (
 fil TEXT NOT NULL REFERENCES maquette_recette_hum_fils(id) ON DELETE CASCADE,
 epoch INTEGER NOT NULL CHECK(epoch>=1), nonce TEXT NOT NULL, PRIMARY KEY(fil,epoch)
);

CREATE TABLE maquette_recette_hum_favoris (
 fil TEXT NOT NULL REFERENCES maquette_recette_hum_fils(id) ON DELETE CASCADE,
 acteur TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 PRIMARY KEY (acteur,fil)
);

CREATE TABLE maquette_recette_hum_fils (
 id TEXT PRIMARY KEY NOT NULL CHECK(length(id)=32), type TEXT NOT NULL CHECK(type IN ('direct','groupe')),
 owner TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 epoch INTEGER NOT NULL DEFAULT 1 CHECK(epoch>=1), created INTEGER NOT NULL
);

CREATE TABLE maquette_recette_hum_membres (
 fil TEXT NOT NULL REFERENCES maquette_recette_hum_fils(id) ON DELETE CASCADE,
 acteur TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 etat TEXT NOT NULL CHECK(etat IN ('actif','invite')), created INTEGER NOT NULL, PRIMARY KEY(fil,acteur)
);

CREATE INDEX maquette_recette_hum_membre_lookup ON maquette_recette_hum_membres(acteur,etat,fil);

CREATE TABLE maquette_recette_hum_messages (
 fil TEXT NOT NULL REFERENCES maquette_recette_hum_fils(id) ON DELETE CASCADE,
 id TEXT NOT NULL CHECK(length(id)=36), acteur TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 epoch INTEGER NOT NULL CHECK(epoch>=1), iv TEXT NOT NULL CHECK(length(iv)=16),
 chiffre TEXT NOT NULL CHECK(length(chiffre) BETWEEN 24 AND 2800), created INTEGER NOT NULL,
 PRIMARY KEY(fil,id), UNIQUE(fil,epoch,iv)
);

CREATE INDEX maquette_recette_hum_message_acteur ON maquette_recette_hum_messages(acteur,created);

CREATE INDEX maquette_recette_hum_message_fil ON maquette_recette_hum_messages(fil,epoch,created,id);

CREATE INDEX maquette_recette_hum_message_retenue ON maquette_recette_hum_messages(created);

CREATE TABLE maquette_recette_hum_page_blocs (
 fil TEXT NOT NULL, epoch INTEGER NOT NULL, page TEXT NOT NULL,
 bloc TEXT NOT NULL CHECK(bloc IN ('titre','plan','sources','illustrations','oral','suivi')),
 revision INTEGER NOT NULL CHECK(revision BETWEEN 1 AND 1000000),
 auteur TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 iv TEXT NOT NULL CHECK(length(iv)=16),
 chiffre TEXT NOT NULL CHECK(length(chiffre) BETWEEN 22 AND 2800),
 maj INTEGER NOT NULL,
 PRIMARY KEY(fil,epoch,page,bloc),
 UNIQUE(fil,epoch,iv),
 FOREIGN KEY(fil,epoch,page) REFERENCES maquette_recette_hum_pages(fil,epoch,id) ON DELETE CASCADE
);

CREATE TABLE maquette_recette_hum_pages (
 fil TEXT NOT NULL REFERENCES maquette_recette_hum_fils(id) ON DELETE CASCADE,
 epoch INTEGER NOT NULL CHECK(epoch>=1), id TEXT NOT NULL CHECK(length(id)=36),
 created INTEGER NOT NULL,
 PRIMARY KEY(fil,epoch,id)
);

CREATE TABLE maquette_recette_hum_ressources (
 fil TEXT NOT NULL REFERENCES maquette_recette_hum_fils(id) ON DELETE CASCADE,
 epoch INTEGER NOT NULL CHECK(epoch>=1), notion TEXT NOT NULL CHECK(length(notion) BETWEEN 1 AND 100),
 created INTEGER NOT NULL, PRIMARY KEY(fil,epoch,notion)
);

CREATE TABLE maquette_recette_hum_rotation (
 fil TEXT NOT NULL REFERENCES maquette_recette_hum_fils(id) ON DELETE CASCADE,
 epoch INTEGER NOT NULL, demande TEXT NOT NULL UNIQUE,
 PRIMARY KEY(fil,epoch)
);

CREATE TABLE maquette_recette_hum_titres (fil TEXT PRIMARY KEY NOT NULL REFERENCES maquette_recette_hum_fils(id) ON DELETE CASCADE,titre TEXT NOT NULL CHECK(length(titre) BETWEEN 1 AND 64));

CREATE TABLE maquette_recette_identites_familles (compte_id TEXT PRIMARY KEY REFERENCES comptes_locaux(id) ON DELETE CASCADE, nom_famille TEXT NOT NULL, nom_affiche TEXT NOT NULL, type TEXT NOT NULL CHECK(type IN ('eleve','parent')));

CREATE TABLE maquette_recette_lia_dictee_quota (
 compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 jour TEXT NOT NULL, appels INTEGER NOT NULL CHECK(appels BETWEEN 1 AND 6),PRIMARY KEY(compte_id,jour)
);

CREATE TABLE maquette_recette_lia_voix (nonce TEXT PRIMARY KEY NOT NULL, expire_a INTEGER NOT NULL);

CREATE INDEX maquette_recette_lia_voix_expire ON maquette_recette_lia_voix (expire_a);

CREATE TABLE maquette_recette_lia_voix_quota (
 compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 jour TEXT NOT NULL, appels INTEGER NOT NULL CHECK(appels BETWEEN 1 AND 12),PRIMARY KEY(compte_id,jour)
);

CREATE TABLE maquette_recette_moderateurs (
 identite_sha256 TEXT PRIMARY KEY NOT NULL CHECK(length(identite_sha256)=64 AND identite_sha256 NOT GLOB '*[^0-9a-f]*'),
 designation TEXT NOT NULL CHECK(designation IN ('recette-synthetique','moderateur-habilite')),
 expire_a INTEGER NOT NULL,
 revoque INTEGER NOT NULL DEFAULT 0 CHECK(revoque IN (0,1))
);

CREATE TABLE maquette_recette_orientation_personnelle (compte_id TEXT PRIMARY KEY NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE, document TEXT NOT NULL CHECK(json_valid(document)), origine TEXT NOT NULL CHECK(origine='demo-amorcage'));

CREATE TABLE maquette_recette_positionnements_metiers (
 compte_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 metier_id TEXT NOT NULL,
 origine TEXT NOT NULL CHECK(origine='demo-amorcage'),
 document TEXT NOT NULL CHECK(json_valid(document) AND json_array_length(document,'$.axes')=6),
 PRIMARY KEY(compte_id,metier_id)
);

CREATE TABLE maquette_recette_preferences_lia (
 compte_id TEXT PRIMARY KEY NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 voix TEXT NOT NULL CHECK(voix IN('Kore','Sulafat','Vindemiatrix')),
 palette TEXT NOT NULL CHECK(palette IN('classique','lagon','prune')),
 images TEXT NOT NULL CHECK(images IN('illustrations','gravure','minimal')),
 maj INTEGER NOT NULL
);

CREATE TABLE maquette_recette_privacy_events (
 id TEXT PRIMARY KEY NOT NULL, kind TEXT NOT NULL, created_at INTEGER NOT NULL
);

CREATE INDEX maquette_recette_privacy_events_time ON maquette_recette_privacy_events(created_at,kind);

CREATE TABLE maquette_recette_privacy_fixtures (
 actor TEXT PRIMARY KEY NOT NULL,
 fixture_payload TEXT NOT NULL,
 CHECK(actor='00000000-0000-4000-a000-00000000d017')
);

CREATE TABLE maquette_recette_privacy_guard (
 id INTEGER PRIMARY KEY CHECK(id=1),
 locked INTEGER NOT NULL CHECK(locked IN (0,1)),
 checked_at INTEGER NOT NULL,
 accounts INTEGER NOT NULL,
 roles INTEGER NOT NULL,
 family INTEGER NOT NULL,
 progress INTEGER NOT NULL
);

CREATE TABLE maquette_recette_privacy_requests (
 actor TEXT PRIMARY KEY NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('pending','priority','cancelled','prechecked','completed','blocked')),
 mode TEXT NOT NULL CHECK(mode IN ('standard','priority')),
 created_at INTEGER NOT NULL,
 due_at INTEGER NOT NULL,
 changed_at INTEGER NOT NULL,
 reason TEXT,
 run_id TEXT,
 CHECK(due_at>=created_at)
);

CREATE TABLE maquette_recette_professeurs_ia (
 enfant_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 agent TEXT NOT NULL,
 ajoute_par TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 origine TEXT NOT NULL CHECK(origine IN ('parent','enfant')),
 motif TEXT NOT NULL CHECK(motif IN ('soutien','interet','choix')),
 date_ajout TEXT NOT NULL DEFAULT (datetime('now')),
 simulation INTEGER NOT NULL DEFAULT 0 CHECK(simulation IN (0,1)),
 PRIMARY KEY(enfant_id,agent)
);

CREATE TABLE maquette_recette_programmes_parents (parent_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,enfant_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,revision INTEGER NOT NULL CHECK(revision>0),regles TEXT NOT NULL CHECK(json_valid(regles) AND json_type(regles)='array'),PRIMARY KEY(parent_id,enfant_id));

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

CREATE TABLE maquette_recette_prospects (requete TEXT PRIMARY KEY,reference TEXT NOT NULL UNIQUE,choix TEXT NOT NULL CHECK(json_valid(choix)),cree_le TEXT NOT NULL);

CREATE TABLE maquette_recette_rapprochement_stripe(compte_id TEXT PRIMARY KEY REFERENCES comptes_locaux(id),stripe_ref TEXT NOT NULL UNIQUE,fin INTEGER NOT NULL);

CREATE TABLE maquette_recette_signalements (
 id TEXT PRIMARY KEY NOT NULL CHECK(length(id)=36),
 auteur_id TEXT NOT NULL,
 fil_id TEXT NOT NULL CHECK(length(fil_id)=32),
 message_id TEXT NOT NULL CHECK(length(message_id)=36),
 motif TEXT NOT NULL CHECK(motif IN ('harcelement','menace','discrimination','donnees','autre')),
 etat TEXT NOT NULL DEFAULT 'a-lire' CHECK(etat IN ('a-lire','en-revue','traite','classe')),
 revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0),
 cree_a INTEGER NOT NULL,
 texte_expire_a INTEGER NOT NULL,
 accord_version TEXT CHECK(accord_version IS NULL OR accord_version='partage-explicite-v1'),
 accord_a INTEGER,
 iv TEXT,
 chiffre TEXT,
 derniere_action TEXT,
 CHECK((accord_version IS NULL AND accord_a IS NULL) OR (accord_version IS NOT NULL AND accord_a IS NOT NULL)),
 CHECK((iv IS NULL AND chiffre IS NULL) OR (iv IS NOT NULL AND chiffre IS NOT NULL AND accord_a IS NOT NULL)),
 UNIQUE(auteur_id,fil_id,message_id)
);

CREATE INDEX maquette_recette_signalements_publication ON maquette_recette_signalements(auteur_id,cree_a);

CREATE TABLE maquette_recette_signalements_audit (
 id TEXT PRIMARY KEY NOT NULL CHECK(length(id)=36),
 dossier_id TEXT NOT NULL,
 operateur_sha256 TEXT CHECK(operateur_sha256 IS NULL OR length(operateur_sha256)=64),
 action TEXT NOT NULL CHECK(action IN ('recu','ouvrir','pris-en-charge','traite','classe')),
 fait_a INTEGER NOT NULL
);

CREATE INDEX maquette_recette_signalements_evenements ON maquette_recette_signalements_audit(dossier_id,fait_a);

CREATE TABLE maquette_recette_solo_etablissements (compte_id TEXT PRIMARY KEY REFERENCES comptes_locaux(id) ON DELETE CASCADE,etablissement_id TEXT NOT NULL REFERENCES maquette_recette_etablissements(id),type_lien TEXT NOT NULL,etat TEXT NOT NULL CHECK(etat IN ('proposé','à confirmer')));

CREATE TABLE maquette_recette_souscriptions_foyer (enfant_id TEXT PRIMARY KEY, parent_a TEXT NOT NULL, parent_b TEXT NOT NULL, jour_souscription TEXT NOT NULL, jour_fin_essai TEXT NOT NULL, formule TEXT NOT NULL, source TEXT NOT NULL CHECK(source='stripe-sandbox'), CHECK(parent_a<>parent_b));

CREATE TABLE maquette_recette_svt_parent_demandes (
 fil TEXT NOT NULL REFERENCES maquette_recette_hum_fils(id) ON DELETE CASCADE,
 epoch INTEGER NOT NULL,enfant TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,cree INTEGER NOT NULL,PRIMARY KEY(fil,epoch,enfant)
);

CREATE TABLE maquette_recette_svt_parent_votes (
 fil TEXT NOT NULL,epoch INTEGER NOT NULL,enfant TEXT NOT NULL,parent TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
 accord INTEGER NOT NULL CHECK(accord IN(0,1)),maj INTEGER NOT NULL,PRIMARY KEY(fil,epoch,enfant,parent),
 FOREIGN KEY(fil,epoch,enfant) REFERENCES maquette_recette_svt_parent_demandes(fil,epoch,enfant) ON DELETE CASCADE
);

CREATE TABLE maquette_recette_svt_prof_option (
 fil TEXT NOT NULL REFERENCES maquette_recette_hum_fils(id) ON DELETE CASCADE,
 epoch INTEGER NOT NULL,prof TEXT NOT NULL REFERENCES comptes_locaux(id),actif INTEGER NOT NULL CHECK(actif IN(0,1)),maj INTEGER NOT NULL,PRIMARY KEY(fil,epoch)
);

CREATE TABLE maquette_recette_transitions_stripe (compte_id TEXT PRIMARY KEY REFERENCES comptes_locaux(id), ref TEXT UNIQUE NOT NULL,etat TEXT NOT NULL CHECK(etat IN ('en-cours','essai','annule')),avant TEXT CHECK(avant IS NULL OR json_valid(avant)),revision INTEGER NOT NULL,stripe_ref TEXT UNIQUE,fin INTEGER,annule INTEGER,CHECK(etat='en-cours' OR (stripe_ref IS NOT NULL AND fin IS NOT NULL)),CHECK(etat<>'annule' OR annule IS NOT NULL));

CREATE TABLE maquette_recette_video_benchmark (id TEXT PRIMARY KEY, etat TEXT NOT NULL, config TEXT NOT NULL CHECK(json_valid(config)));

CREATE TABLE maquette_recette_video_runs(lot TEXT NOT NULL,model TEXT NOT NULL,etat TEXT NOT NULL,cree INTEGER NOT NULL,rapport TEXT CHECK(rapport IS NULL OR json_valid(rapport)),url TEXT,PRIMARY KEY(lot,model));

CREATE TABLE maquette_recette_video_temoins(id TEXT PRIMARY KEY,etat TEXT NOT NULL,cree INTEGER NOT NULL,audio TEXT,rapport TEXT CHECK(rapport IS NULL OR json_valid(rapport)));

CREATE TABLE maquette_relectures (
  origine TEXT NOT NULL CHECK (origine IN ('famille','professeur')),
  activite_id TEXT NOT NULL,
  eleve_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  auteur_id TEXT NOT NULL REFERENCES comptes_locaux(id) ON DELETE CASCADE,
  revu_le TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (origine,activite_id,eleve_id,auteur_id)
);
