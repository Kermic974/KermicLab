# ADR 0050 — Graphe typé, registre des 41 agents et cartographie des 12 sphères

- Date : 2026-12-01 — Statut : **proposé** (à valider par le propriétaire)
- Contexte : le propriétaire fournit la modélisation « KermicLab v4 » (cartographie 3D de 12 sphères et 41 agents,
  rapport « Data Architecture v2.0 » : MCD, MLD PostgreSQL, graphe pédagogique formel, agents versionnés, progression
  par événements, plan en six incréments) et demande d'atteindre cette cible. Arbitrages du 2026-12-01 : socle
  **D1 + Git** (pas de PostgreSQL), **registre + fonctions réelles**, **traces d'apprentissage sur l'appareil**.
  Plan : `docs/chantiers/assistant-vnext.md` §15.

## Décision

1. **Le référentiel versionné dans Git reste la source de vérité** ; le graphe est une projection explicable, construite
   au build et contrôlée en CI (`npm run check:graphe`). Le MCD/MLD du rapport est transposé : référentiel et
   ressources dans `referentiel/` et `catalogue/`, compteurs et quotas dans D1, données d'élèves sur l'appareil.
2. **Ontologie** (`referentiel/ontologie/relations.json`) : types de nœuds (sphère, notion, MicroSkill, page,
   exercice, lab, jeu, discipline, métier, agent, capacité…) et relations typées avec domaine, portée et règle de
   cycle : PREREQUISITE, PART_OF (acycliques), ALIGNS_WITH, TEACHES, ASSESSES, PRACTICES, REMEDIATES, APPLIED_IN,
   HAS_CAPABILITY, RECOMMENDS, HANDOFF_TO, GOVERNS, AUDITS, RELATED_TO.
3. **Contrat d'arête** (`web/graphe-type.js`) : sens (relation), **implémentation distincte** (existant / suggéré),
   statut (publié / brouillon), poids, confiance, **provenance obligatoire**, version. Sources : catalogue (pages,
   prérequis, exercices corrigés, jeux), projection du référentiel (MicroSkills), `referentiel/ressources/labs.json`
   (les labs deviennent une donnée), référentiel des métiers, équipe (`couvre()`), registre des agents.
4. **Registre des 41 agents** : 36 fiches ajoutées dans `referentiel/agents/` (sphère, nature conversationnel /
   service / arrière-plan, statut actif / préparé / suggéré, capacités avec niveau de risque, liaisons typées,
   correspondance avec les identifiants du document, `referentiel/ontologie/agents-v4.json`). Les « 7 professeurs
   disciplinaires » du document correspondent aux 22 professeurs regroupés par matière. Seul un agent conversationnel
   se mentionne ou se consulte ; un agent consulté par Lia doit avoir la capacité « avis ».
5. **Agents versionnés et observés** : version = version de fiche + empreinte de la fiche et du module de prompt
   (build) ; migration 0012 : compteurs d'exécutions (heure, agent, version, modèle, statut, tokens, durée) et passages
   de relais (Lia → agent consulté, professeur → collègue), sans identifiant ni texte, purgés avec la télémétrie ;
   écran « Agents » du back-office.
6. **Cartographie** : écran du back-office qui lit `dist/admin/graphe-type.json` (disposition par sphère calculée au
   build, format compact), filtres, inspecteur (sens, provenance, poids, confiance), plan des 6 branches
   (`referentiel/ontologie/branches-v4.json`) et revue des 12 sphères. Les chiffres sont ceux des données réelles ;
   les ponts suggérés restent visibles comme tels.
7. **Fonctions réelles des branches A–F et hub** (PR E à G) : chaque agent passe à « actif » quand sa fonction est
   livrée et testée, à « préparé » quand elle est livrée mais attend une validation pédagogique ou juridique. Toutes
   sont calculées sur l'appareil (aucun texte libre, aucune nouvelle donnée envoyée) ; le classement de classe est
   anonymisé et désactivé par défaut. L'accueil expose les 12 univers, chacun menant à un écran réel (`web/univers.js`,
   contrôlé par un test contre `spheres.json`).
8. **Activation de tous les agents** (2026-12-01, demande du propriétaire) : les 40 fiches sont « actives » ; les 6
   agents conversationnels sont actifs par défaut (mentionnables). Harness complet : une skill versionnée par agent
   consultable (`avis-<agent>`), un module « Agents » du Harness (modèle, budget d'avis, instructions complémentaires
   par agent, `AGENTS_VALIDES`), un jeu d'évaluation par agent conversationnel et pour l'équipe professorale, le lab
   ouvert transmis au Tuteur des labs. `wrangler.toml` allume Lia, l'équipe (22 professeurs) et les 5 agents
   consultables ; le coût reste borné par les souscriptions (« ia.equipe ») et les quotas. Nouvelle offre **Test**
   (statut « projet », toutes les fonctionnalités, 100 échanges par jour, gratuite) ; un agent dont la validation
   humaine est requise n'est servi qu'aux offres « projet » tant qu'il n'est pas dans `AGENTS_VALIDES`. La question à
   Lia et l'équipe disponible quittent l'accueil pour l'onglet **Discussions** (écran `#conversations`, entrée de
   navigation « Discussions »). L'équipe disponible occupe toute la largeur en haut. Sur ordinateur, le journal
   des conversations est à gauche du chat. Sur mobile, le journal s'ouvre dans une vue dédiée.
9. **Carnet modifiable et immersion** (2026-12-01, demande du propriétaire) : le carnet d'orientation devient
   modifiable (`web/carnet.js`) — objectif, goûts et matières choisis dans des listes fixes, métiers suivis (actions de
   `web/suivi.js`), notes personnelles en texte libre **gardées sur l'appareil, jamais envoyées**. Les choix guidés
   seuls rejoignent la progression partagée (`orientation`, pour Orientation et Métiers). Entretien guidé avec Clara
   sans modèle (`web/entretien-orientation.js`) : il remplit le carnet et propose trois métiers du référentiel par un
   score déterministe (familles reliées aux goûts, disciplines des matières), avec le rappel des adultes. Discussions
   gagne un **mode immersif** par agent (portrait, rôle, accroche, suggestions, « … écrit », « Quitter l'échange »),
   une **présentation sans modèle** (« qui es-tu ? ») et la **vraie raison** quand l'IA ne peut pas consulter
   l'agent (IA désactivée, connexion, offre, quota), avec l'écran qui la règle.

## Conséquences

- Critère du rapport respecté pour ce qui est affiché : aucune notion, relation, ressource ou agent de la cartographie
  n'existe seulement dans le JavaScript de présentation.
- Le statut des agents dit honnêtement l'avancement : 18 actifs sur 62 au moment de la décision ; après les PR E à G,
  30 fiches d'agents sur 40 sont actives, 8 préparées et 2 suggérées (EPI, Tuteur Labs), plus les 22 professeurs ;
  après l'activation (§8), les 40 sont actives, les validations humaines restant suivies dans `docs/actions-manuelles.md`.
- Pas de nouveau service ni de nouvelle base : coût et conformité inchangés.

## Alternatives écartées

- **PostgreSQL + pgvector** : hébergement hors Cloudflare, secrets et migration pour un gain non nécessaire à ce stade
  (le référentiel tient dans Git ; la recherche vectorielle n'est pas requise par les fonctions livrées).
- **Traces d'apprentissage côté serveur** : contraire à la minimisation pour un public mineur ; la maîtrise reste
  calculée sur l'appareil.
- **Afficher 66/66 sans distinguer les ponts suggérés** : trompeur ; la revue distingue actif et suggéré.
