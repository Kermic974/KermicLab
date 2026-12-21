# Chantier : catalogue de physique-chimie (programme complet)

**Niveau actuel : programme complet rédigé (23 notions, collège → terminale), en PR**

Objectif : couvrir le programme de physique-chimie du collège (cycle 4) à la terminale (spécialité), une notion par page, du plus
intuitif au plus formel. Même méthode que les mathématiques (`docs/chantiers/catalogue-maths.md`) : gabarit commun (ADR 0011),
une PR par vague, relecture humaine de l'exactitude, contrôles automatiques (contenu validé, questions routées, pages sûres,
chaque exercice résolu par un test navigateur). La matière d'une notion se lit dans son `sujet` (`physique-chimie/…`) : la barre
de navigation du chat affiche un onglet par matière. Statuts : `en ligne` / `PR ouverte` / `à faire`.

## Vague 1 — collège

| Notion (`id`) | Niveaux couverts | Figure | Statut |
|---|---|---|---|
| `etats-de-la-matiere` | 5e → seconde (modèle particulaire) | — | en ligne |
| `masse-volumique-et-melanges` | 5e → seconde (concentration en masse) | — | en ligne |
| `atomes-et-molecules` (et transformations chimiques) | 4e → seconde (ions) | — | en ligne |
| `acides-et-bases` | 3e → terminale (pKa) | — | en ligne |
| `mouvements` | 5e → seconde (principe d'inertie) | — | en ligne |
| `forces-et-poids` (et gravitation) | 4e → première | P = m × g réglable | en ligne |
| `electricite` (circuits, loi d'Ohm, puissance) | 5e → 3e | U = R × I réglable | en ligne |
| `energie` (conversions, énergie cinétique) | 5e → seconde | — | en ligne |
| `son-et-lumiere` (signaux) | 4e → seconde | — | en ligne |

## Vague 2 — seconde et première

| Notion | Statut |
|---|---|
| `quantite-de-matiere` (mole, concentration, dilution) | en ligne |
| `tableau-periodique` (structure électronique, ions, liaisons) | en ligne |
| `refraction-et-lentilles` | en ligne |
| `oxydoreduction` | en ligne |
| `energie-mecanique` (travail, énergies potentielle et mécanique) | en ligne |
| `ondes` (ondes mécaniques, célérité, longueur d'onde) | en ligne |
| `absorbance-et-dosages` (loi de Beer-Lambert, titrages) | en ligne |

## Vague 3 — terminale (spécialité)

| Notion | Statut |
|---|---|
| `lois-de-newton` (deuxième loi, chute libre, mouvement dans un champ) | en ligne |
| `gravitation-et-satellites` (lois de Kepler) | en ligne |
| `cinetique-chimique` | en ligne |
| `radioactivite` | en ligne |
| `thermodynamique` (premier principe, transferts thermiques) | en ligne |
| `condensateur-et-circuit-rc` | en ligne |
| `diffraction-et-interferences` | en ligne |

## Points d'attention

- **Mots-clés** : la physique-chimie partage du vocabulaire avec les maths (« vitesse », « puissance », « transformations »…).
  Préférer des mots-clés de plusieurs mots (« puissance électrique », « transformations chimiques ») et éviter les mots courants
  (« son », « base », « solution » seuls).
- **Données** : valeurs usuelles du programme (g = 9,8 N/kg, son ≈ 340 m/s dans l'air, c = 3,0 × 10⁸ m/s).
- **Sécurité** : rappeler les consignes (acides et bases corrosifs, court-circuit, niveaux sonores) ; aucune expérience dangereuse proposée.

## Labs interactifs

L'inventaire des figures dédiées et le plan priorisé (circuit simulé, chronophotographie, puis
modèles des autres matières) figurent dans [le plan des labs des autres matières](labs-autres-matieres.md).
Les deux figures de proportionnalité déjà présentes dans `electricite` et `forces-et-poids` restent
les références actuelles ; elles ne remplacent pas un schéma de circuit ni un modèle de mouvement.
