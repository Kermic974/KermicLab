# Skills de développement (Claude Code)

Ce dossier contient des **skills d'agent** au format SKILL.md : un dossier par skill, avec un en-tête `name` et
`description`. Claude Code charge une skill quand une demande correspond à sa description. Ce sont des procédures en
Markdown, que tout autre agent peut lire.

À ne pas confondre avec les compétences du référentiel pédagogique (`referentiel/objets/…/skill.*.json` et
microcompétences), ni avec les « skills » configurables des agents de Lia (registre `worker/src/configuration.js`).

AGENTS.md reste la référence. Une skill précise une méthode ; elle n'accorde aucun droit nouveau : aucune fusion,
publication, dépense ou écriture hors du mandat du propriétaire.

## Skills du dépôt

| Skill | Quand l'utiliser | Adaptée de (Notion) |
|---|---|---|
| [`synchro-doc-notion`](synchro-doc-notion/SKILL.md) | Mettre à jour la doc Notion depuis l'état réel du dépôt | Maintain KermicLab documentation ; Sync GitHub repo to Notion docs |
| [`campagne-pr`](campagne-pr/SKILL.md) | Inventorier, ordonner et préparer des PR sous garde-fou CI ; audit public / privé | github-pr-merge-campaign ; Skill · Gouvernance ingénierie et CI/CD |
| [`piloter-agent-externe`](piloter-agent-externe/SKILL.md) | Briefer un autre agent et contre-vérifier ses livrables | external-agent-piloting |
| [`file-arbitrages`](file-arbitrages/SKILL.md) | Faire trancher le propriétaire, une décision à la fois, et relayer | decision-arbitration-relay |
| [`recette-navigateur`](recette-navigateur/SKILL.md) | Jouer un parcours dans un navigateur et rapporter des preuves | web-game-playtest ; Skill · Revue de qualité KermicLab Life (§3) ; Skill · Identité sauvegardes et confidentialité |
| [`idee-vers-spec`](idee-vers-spec/SKILL.md) | Cadrer une idée en spécification testable | Skill · Transformer une idée en spécification testable |
| [`ingenierie-pedagogique`](ingenierie-pedagogique/SKILL.md) | Concevoir ou relire une activité jouable du catalogue | Skill · Ingénierie pédagogique jouable |

## Installation et preuve

Claude Code charge les skills de `.claude/skills/` présentes dans sa copie de travail : une session les voit quand sa
branche les contient, donc sur `main` une fois fusionnées. L'installation se prouve dans la session, en deux niveaux :
la skill figure dans la liste des skills disponibles (détectée), puis l'outil Skill charge son texte (invoquée). Les
autres agents lisent ces fichiers comme de la documentation (AGENTS.md y renvoie) ; rien ne les installe ailleurs
(plugin d'un autre agent, application Claude, Notion).

## Revue des skills Notion (21 décembre 2026)

Deux sources ont été relues : la base Notion « Skills » (68 skills) et les 21 skills KermicLab « Skill · … » activées
pour les clients MCP. Une skill est reprise ici quand elle sert souvent au travail sur ce dépôt. Elle est alors adaptée
aux outils de Claude Code et aux règles d'AGENTS.md. Les autres restent dans Notion : un agent relié à Notion peut les
lister et les télécharger quand une tâche s'y prête.

Recoupement le même jour avec le guide agent Notion (v0.0.7) : 89 skills documentées (68 + 21), aucune source reprise
modifiée depuis la revue, aucune skill du dépôt en double dans la base.

**Base « Skills » (68)**

- 2 skills KermicLab de documentation : reprises dans `synchro-doc-notion`.
- 66 skills importées de Muse le 21 décembre 2026 :
  - 4 reprises : github-pr-merge-campaign, external-agent-piloting, decision-arbitration-relay, web-game-playtest ;
  - méthodes de recherche et de documents (documented-technical-research, wide-research, documents, translation,
    transcribe-recordings, image-search…) : déjà couvertes par les capacités génériques de Claude, à charger depuis
    Notion si une méthode précise est voulue ;
  - production d'images en série (bulk-image-production) : à charger depuis Notion au besoin ;
  - les autres relèvent de l'assistant personnel ou de l'environnement propre à Muse (connecteurs, mémoire, abonnement,
    vie quotidienne) : hors du périmètre de ce dépôt.

**Skills « Skill · … » (21)**

- 3 reprises : Gouvernance ingénierie et CI/CD, Transformer une idée en spécification testable, Ingénierie
  pédagogique jouable.
- 2 reprises en partie dans `recette-navigateur` : Revue de qualité KermicLab Life (§3, recette par les entrées du
  joueur) et Identité sauvegardes et confidentialité (profils de test jetables, import et fusion sans doublon).
- 1 déjà portée par le dépôt : Recherche web et données vérifiées (ADR 0051, chantiers `docs/chantiers/agents-web-*`).
- 3 à charger depuis Notion au besoin, hors ingénierie du dépôt : Pilotage stratégique et financier KermicLab,
  Direction éditoriale et artistique (pour le blog, `blog/README.md` fait référence), Réalisation audiovisuelle.
- 12 propres à KermicLab Life, qui ne vit pas dans ce dépôt : Génération procédurale 3D, Pipeline Meshy et assets 3D,
  Animation et cinématiques 3D, Cartographie et mondes 3D, Simulation et gameplay, UX multi-écrans et commandes,
  Optimisation GPU et compatibilité, Catalogues dynamiques et bureau, IA vocale et interactions Lia, Télémétrie et
  reproductibilité des bugs, Narration interactive Life, Livraison reproductible Life PC et Tizen.

## Maintenir

- Notion reste la base de skills partagée entre agents. Quand une skill Notion reprise ici change, reporter l'évolution
  utile par une PR, avec `npm run ci`, en gardant les garde-fous du dépôt.
- D'autres agents empaquettent aussi des skills KermicLab depuis Notion, hors de ce dépôt (par exemple dans un plugin
  local). Mêmes sources, adaptations différentes : une évolution d'une skill partagée part de Notion, puis se reporte
  ici par une PR, sans recopier le paquet d'un autre agent.
- Ajouter une skill seulement pour une tâche du dépôt qui revient souvent. Un défaut constaté donne d'abord un test de
  non-régression, pas une skill de plus.
- Rien de privé dans ce dossier : le dépôt est public. Pas de lien vers une page Notion privée, pas de donnée
  personnelle, pas de secret.
