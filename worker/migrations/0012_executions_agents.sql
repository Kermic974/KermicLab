-- Migration 0012 : exécutions et passages des agents (ADR 0050, cible v4, lot D3). Ajout seulement.
-- Compteurs par heure ou par jour, agent, version et modèle : aucun identifiant de compte ni de session, aucun texte.
-- Purgés comme la télémétrie (CONSERVATION_TELEMETRIE_JOURS). Schéma de référence : worker/schema-backoffice.sql.
CREATE TABLE IF NOT EXISTS executions_agents (
  heure TEXT NOT NULL CHECK (length(heure) = 13),
  agent TEXT NOT NULL,
  version TEXT NOT NULL,
  modele TEXT NOT NULL,
  statut TEXT NOT NULL,
  appels INTEGER NOT NULL DEFAULT 0,
  tokens_sortie INTEGER NOT NULL DEFAULT 0,
  duree_ms INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (heure, agent, version, modele, statut)
);
CREATE TABLE IF NOT EXISTS passages_agents (
  jour TEXT NOT NULL CHECK (length(jour) = 10),
  source TEXT NOT NULL,
  cible TEXT NOT NULL,
  type TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (jour, source, cible, type)
);
