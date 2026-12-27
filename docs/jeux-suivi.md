# Games, engagement and achievement

[Version française](jeux-suivi.fr.md) · [Adding a game](jeux.md) · [Proposed ADR 0053](decisions/0053-suivi-jeux.md)

## Nine existing games

Each [catalogue category](decisions/0039-refonte-ux.md) groups games on the Games screen. Families refine that selection. For example, the calculation category includes both numbers and logic. The table describes what each game observes.

| Game | Category · family | Intent | Interaction and outcome | Success criteria and limits |
|---|---|---|---|---|
| [2048](../catalogue/2048/fiche.md) | Calculation · Numbers | Apply | Tile merging, target | Reach the target tile for the grade. Getting stuck before the target counts as a loss. |
| [Minesweeper](../catalogue/demineur/fiche.md) | Calculation · Logic | Practise | Grid, game | Clear all safe cells. Triggering a mine ends the game in a loss. |
| [Sudoku](../catalogue/sudoku/fiche.md) | Calculation · Logic | Practise | Entry, grid | Solve the grid. Conflicts and errors detected during checks affect autonomy. |
| [Chess](../catalogue/echecs/fiche.md) | Strategy · Strategy | Practise | Moves, game | Beat the computer. Draws and two-player games have neutral outcomes. |
| [Belote](../catalogue/belote/fiche.md) | Strategy · Cards | Practise | Choices, game | Win the game. Advice counts as help. |
| [Texas Hold’em](../catalogue/poker-texas-holdem/fiche.md) | Strategy · Cards | Practise | Choices, hand | Win the hand. Ties are neutral. Chips and bets stay out of reports. |
| [Arrowwords](../catalogue/mots-fleches/fiche.md) | Words · Language | Consolidate | Entry, grid | Complete the grid. The game records errors found during checks and counts hints. |
| [Crosswords](../catalogue/mots-croises/fiche.md) | Words · Language | Consolidate | Entry, grid | Complete the stage grid. Knowing mathematical vocabulary alone cannot establish mastery of the concept. |
| [Hangman](../catalogue/pendu/fiche.md) | Words · Language | Consolidate | Entry, word | Find the word before running out of guesses. Incorrect letters and hints are counted. |

Checking a partially filled grid with no mistakes keeps it in progress. Blank cells do not count as errors. Chess, Minesweeper, Belote, Arrowwords, Hangman and Poker have Academies with distinct lessons, reviews and challenges. Free play and exercises use independent attempts.

In Hangman’s “My words”, one spelling session is one attempt. Each correction sends a boolean. The session succeeds if all words are correct. A subsequent review starts a new attempt. The only activity identifier is `mes-mots`. Personal lists, definitions, words and answers stay in the game.

## Classification and learning scope

The [registry](../web/contrat-jeux.js) uses the [S6 contract](../experiences/README.md) codes. Free play maps to `manipulation`, guided lessons to `guided-activity`, and reviews, challenges and spelling tasks to `exercise`. Grades express each game’s own difficulty. This application classification has `review` status. It neither publishes S6 experiences nor changes curriculum levels.

The [thirteen candidate editorial concepts](experiences/cibles-et-extension-s6.md#cibles-des-jeux) appear in `ciblesEditoriales` according to each game’s scope in the [S6 annex](../experiences/perimetre-migration-v1.json). For example, the three word games share a lexical constraints concept. Each exercise will need its own justified targets. The report describes device-reported outcomes. It certifies no [S7](../evaluations/README.md) assessment and awards no academic XP or mastery.

## Reading progress

Local details group attempts by mode and activity. Reports cover the latest played version within the **last 64 attempts per game**. The seven-day activity metric uses that same window. Existing trophies stay intact without inferring past attempts.

| Metric | Calculation or scope |
|---|---|
| Engagement | Started, ongoing and abandoned attempts, plus distinct active days in the last seven days. The existing timer accumulates active time across versions. |
| Completion | Completed attempts including neutral outcomes divided by started attempts. |
| Success | Wins divided by wins and losses combined. Draws, pending attempts and abandoned attempts are excluded. |
| Autonomy | Successful attempts without observed errors or help among successes with observable errors. This covers Academies, spelling activities, Sudoku and word grids, and Hangman. |
| Consolidation | Reviews completed successfully without errors or help divided by completed reviews. |
| Progress | Lessons or grades earned out of the game’s actual total. In 2048 each tile threshold reached counts as a grade. Sudoku and Crosswords count solved grade grids. |

For example, one win, one loss, one draw and one abandoned game give 3/4 completion and 1/2 success. Missing denominators display as “Not measured”. Opening or restoring a game alone starts no attempt. Interrupting an active attempt counts as abandonment.

## Sharing and retention

- **Family**. Linked parents see the report date and counters for games their child has played.
- **Teacher**. The server checks the subjects taught and the explicit sharing target against the published catalogue. Only 2048 can appear for mathematics when Powers is available. The other eight games stay visible to parents pending subject qualification. Candidate targets and navigation links grant no access.
- **Data**. Tutors receive game totals only. Responses and attempt histories are excluded. Existing permissions and deletion rules for linked accounts still apply. No new recipients or external notifications are added.
- **Device**. Attempts follow existing settings for remembering, erasing, exporting, importing and encrypted account sync. An oversized snapshot may omit the optional event envelope during compaction. Standalone games work offline and send no dashboard events.

## Delivery and verification

1. Document all nine games and check their classification in the [registry tests](../tests/unit/contrat-jeux.test.mjs).
2. Check the v2 bridge, duplicate handling and bounded retention in `tests/unit/suivi-jeux.test.mjs`.
3. Instrument the six Academies, their games and the private “My words” counters.
4. Track play in 2048, Sudoku and Crosswords.
5. Integrate the family filter, progress details and Family and Teacher reports. Verify server permissions and dashboard journeys in `tests/e2e/suivi-jeux.test.mjs`.

Keep each game’s engine and browser tests and run `npm run ci` before review. Phone and desktop review, subject qualification and the ADR decision are recorded in the [manual actions register](actions-manuelles.md).
