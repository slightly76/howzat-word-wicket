# Howzat: Word Wicket — living design notes

## Agreed foundations
- Six-letter English word puzzle.
- Cricket/sport-themed original pixel art.
- Mobile-first iPhone and Android; desktop later.
- TypeScript, Phaser, Vite, Capacitor.
- Offline accepted-guess and curated solution dictionaries, separate.
- British English friendly; accept multiple English dialects. The development dictionary is SCOWL-derived, with UK-friendly curated answers.

## Core game — agreed 28 December 2026

The player bats an endless innings. Each six-letter target is one over; each letter position represents one ball. Each valid six-letter guess supplies one set of clues. There is no hard limit on guesses per over. Solve the current word, then continue to the next over with the same total runs and HOWZAT progress. The innings ends only when all six letters of HOWZAT have been revealed.

| Guess outcome | Runs | HOWZAT |
| --- | ---: | --- |
| No new letter discoveries or newly correct positions | 0 | Add one letter |
| New letter occurrence in the wrong position, with no new correct position | 0 | No change |
| New correct position(s), short of solving | 1 per newly correct position, capped at 4 | No change |
| Full word solved after more than 3 valid guesses | 4 (replaces position runs for that guess) | No change |
| Full word solved within 3 valid guesses | 6 (replaces position runs for that guess) | Remove one letter if present |

Previously misplaced letters earn a run when moved into a newly correct position. Correct positions only score once per word; already discovered positions or letter occurrences do not protect against an appeal by themselves. Repeated letters are counted by occurrence, not just by distinct letter, and exact matches consume answer occurrences first. A valid duplicate guess is a failed guess (one appeal), while invalid words or incomplete guesses cost nothing. The full-word reward overrides incremental scoring. HOWZAT cannot go below zero. New word(s) reset per-word discovery history and guess count; score and appeals persist. The completed word remains visible until the player advances. At game over show final runs and the unsolved word, with the option to start a new innings.

## Visual direction
- Original UK village/county cricket pixel-art wicket and players.
- Old-fashioned manually operated scoreboard: run total, over number, last runs and six HOWZAT flaps. Rubik is the current trial UI typeface; score digits retain tabular numerals. Changed number plates and HOWZAT letters flip; earned runs fly from the latest result toward the scoreboard (with reduced-motion support). The font is bundled locally for offline play.
- Six ball columns with positional clues, guess history and runs per guess. Newly correct positions have a persistent gold outline on that guess row; previously known correct positions stay plain green. Unmatched letters show a cricket dot-ball mark. Keyboard letters ruled out of the current word are darkened (but remain usable), excluding excess duplicates of a known letter; this resets on each new over.
- Animated bowling, batting and umpire calls; possible picture-in-picture fielding and umpire vignettes. The prototype shows a representative shot per submitted word, not six individual delivery animations.
- Planned bowlers: fast, swing and spin. Each will change rules in a later iteration; currently all deliveries use the same base rules.

## Future options (not committed)
Daily matches, nets, and different bowlers with rule modifiers. Keep core clue feedback consistent unless a bowler's clearly explained rule deliberately changes it.

## Dictionary pipeline
Accepted guesses now use SCOWL tiers 10–70 (English, British, American, Australian and Canadian variants), pinned via wordlist-english 1.2.1. Filter to six ASCII letters, deduplicate and normalise. The curated solution pool favours familiar terms and UK spellings. Every solution is accepted. No network lookup during play. Before release, review the candidate solutions for difficulty, ambiguous meanings and sensitive terms; decide whether any valid guesses should be excluded. Full attribution and licence notices ship in public/dictionary-notices.txt.

## Milestones
1. Prototype: agreed innings scoring, touch and keyboard controls, old-fashioned scoreboard and provisional stadium animation.
2. Playtest cricket-specific scoring and match loop; tune balance if needed.
3. Licensed offline dictionary integrated; review and playtest answer difficulty before release.
4. Original art/audio, animations, settings, accessibility and local progress.
5. Android and iOS builds, device testing and release preparation.
6. Optional desktop distribution.
