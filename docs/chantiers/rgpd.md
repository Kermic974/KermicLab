# Chantier : RGPD

**Niveau actuel : 0 (page statique)**

- Aucune donnée personnelle collectée ; le chat rappelle de ne jamais partager nom, adresse, école, photo.
- KPI anonymes uniquement (type d'événement, maquette, sujet, langue, raison de refus) — ni IP, ni texte.
- Page `web/confidentialite.html` décrivant les traitements ; Cloudflare Web Analytics sans cookie.
- Google Analytics 4 (ADR 0027) : **seulement après accord** dans un bandeau (refus par défaut), sur le tableau de bord
  et la page Confidentialité ; signaux publicitaires désactivés ; jamais dans les pages du catalogue. Exception
  explicite au principe « aucune donnée personnelle collectée », limitée aux visiteurs qui acceptent.
- Stockage local uniquement dans le navigateur (scores, langue, onglet).
- Tests de positionnement (ADR 0048) : résultats stockés sur l'appareil par défaut, minimisés (jamais la saisie),
  synchronisés chiffrés avec le compte local **seulement** après acceptation des conditions d'utilisation
  `cgu-donnees-v1` ; validation juridique de ces conditions (mineurs) : **point de contrôle humain / juridique**.
- Conversations avec les agents (ADR 0049) : journal `kermiclab:conversations` sur l'appareil (borné, trace d'audit
  sans extrait de la question), export JSON et effacement ; synchronisation chiffrée **seulement** après acceptation de
  `cgu-donnees-v2` (positionnement et conversations) ; serveur limité à des compteurs. Modérateur déterministe :
  catégories seules. Validation juridique de `cgu-donnees-v2` : **point de contrôle humain / juridique**.
- Progression partagée avec les agents (ADR 0049, lot 9) : identifiants publics seulement, filtrés par rôle, jamais
  conservés ; désactivable ; actions de suivi ajoutées sur l'appareil après clic (`kermiclab:suivi`, synchronisée avec
  les conversations sous `cgu-donnees-v2`). Campagne de charge : compteurs par tranche, aucun identifiant.

Prochaines étapes (phase 3) :
- Validation juridique de Google Analytics (base légale, mineurs de moins de 15 ans, transfert hors UE) —
  **point de contrôle humain / juridique** (`docs/actions-manuelles.md`).
- Registre des traitements, analyse d'impact (public mineur), sous-traitants (Cloudflare, Anthropic, GitHub).
- Consentement parental pour les moins de 15 ans avant « Mon compte » — **point de contrôle humain / juridique**.
