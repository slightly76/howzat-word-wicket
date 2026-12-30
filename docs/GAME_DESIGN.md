# Howzat: Word Wicket — living design notes

## Agreed foundations
- Four-to-six-letter English word puzzle.
- Cricket/sport-themed original pixel art.
- Mobile-first iPhone and Android; desktop later.
- TypeScript, Phaser, Vite, Capacitor.
- Offline accepted-guess and curated solution dictionaries, separate.
- British English friendly; accept multiple English dialects. The development dictionary is SCOWL-derived, with UK-friendly curated answers.

## Core game — revised 30 December 2026

The player bats an endless innings. Each over lasts exactly six balls unless the player is dismissed; each valid guess of the current target length is one ball. An early solve immediately starts a different word of the same length, with all previous deliveries retained in the over scorecard. An over finishes only after its sixth ball (or dismissal). The player then advances to the next over with runs and HOWZAT letters intact. Unfinished words are stored independently by bowling length and resume on the next over of that length, keeping their scored positions, known letter occurrences and previous guesses. A fresh word is drawn only if there is no saved word for that length. A solved word is never saved and dismissal discards all saved words. The new over always starts on ball one; its six-ball scorecard contains only its own deliveries. All scoring and recovery use actual over ball numbers, not guesses at the current word. Unsolved answers are never revealed. The innings ends only when all six letters of HOWZAT have been revealed.

| Guess outcome | Runs | HOWZAT |
| --- | ---: | --- |
| Incorrect guess with no new letter discoveries or newly correct positions | 0 | Add one letter |
| New letter occurrence in the wrong position, with no new correct position | 0 | No change |
| New correct position(s), short of solving | 1 per newly correct position, capped at 4 | No change |
| Full word solved on balls 4–5 | 4 (replaces position runs for that guess) | Clear up to 2 or 1 letter respectively |
| Full word solved on balls 1–3 | 6 (replaces position runs for that guess) | Clear up to 6, 4, or 3 letters respectively |
| Full word solved on ball 6 | 1 per newly correct position, capped at 4 (ordinary runs, not a boundary) | No change, even with zero new positions |

Previously misplaced letters earn a run when moved into a newly correct position. Correct positions only score once per word; already discovered positions or letter occurrences do not protect against an appeal by themselves. Repeated letters are counted by occurrence, not just by distinct letter, and exact matches consume answer occurrences first. A valid duplicate guess is a failed guess (one appeal), while invalid words or incomplete guesses cost nothing. The full-word boundary reward overrides incremental scoring only on balls 1–5. A sixth-ball solve uses ordinary scoring and never adds an appeal. The recovery allowance for a solve on balls 1–6 is 6, 4, 3, 2, 1, 0 respectively (revised baseline, 30 December 2026). Actual letters removed are capped at the number currently revealed. HOWZAT cannot go below zero. New words reset active discoveries and keyboard clues, but never the over’s ball count, scorecard, score or appeals. All submitted guesses remain visible until the next over; a resumed word has a compact Earlier clues disclosure and previously established exact letters in the column-label strip. Within the current over, earlier attempts for solved words are dimmed, solved rows stay green with gold borders, and a divider separates each new word without changing row heights. The entry and keyboard occupy a fixed bottom dock; very short screens scroll only the history region, and over/innings transitions keep the dock height unchanged. At game over show final runs (without revealing the unsolved word), with the option to start a new innings.

## Visual direction
- Original UK village/county cricket pixel-art wicket and players. The HOWZAT! / WORD WICKET title sits in the scoreboard header. The wicket scene temporarily overlays the fixed scoreboard body during a valid shot; the title and match status remain visible, and the scoreboard returns automatically or when the player begins typing. Shots crossfade with the scoreboard (220 ms) and linger for roughly 2.0–3.6 seconds depending on the shot; dot balls alternate between a dead defensive block with the ball stopping on the pitch, and a leave taken by the wicketkeeper; singles and doubles show the batters crossing the pitch, three runs cut to a fielder collecting and throwing back a ground ball, four rolls across the boundary rope, six flies over the rope into the spectators. One in thirty sixes instead cuts to the car park: the cricket ball cracks a hatchback windscreen, then a nearby spectator turns to the camera with an exaggerated shocked expression. This rare scene lingers for 4.6 seconds, retains the usual six-run signal and never changes game rules. In the Vite dev build, use ?preview=carpark-six to preview it without playing a ball. A lower-left umpire inset appears after the boundary with a sweeping arm for four or both arms overhead for six. A surviving appeal displays HOWZAT? followed by the umpire inset saying NOT OUT. Delivery motion is 1.35× the previous duration. The timing constants are separate from rules for later off/fast/normal/slow settings. The animation never blocks input and reduced-motion mode skips it. The clue legend and larger shot-result/status text are centred beneath the six-row history; the message area reserves three lines to prevent keyboard movement.
- Old-fashioned manually operated scoreboard: run total, over number, last runs and six HOWZAT flaps. Rubik is the current trial UI typeface; score digits retain tabular numerals. Changed number plates and HOWZAT letters flip; at five appeals the revealed HOWZA plates jiggle in staggered bursts and the scoreboard warns ONE APPEAL LEFT, with a static warm border instead of motion for reduced-motion users; earned runs fly from the latest result toward the scoreboard (with reduced-motion support). The font is bundled locally for offline play.
- Four to six letter columns with positional clues, six permanently reserved ball rows, remaining recovery allowance and runs per guess. The mechanical board includes a separate six-plate current-over scorecard: runs, • dot, ! appeal, W dismissal, – unbowled (gold outline for the next ball), and gold plates for word-solving four/six boundaries. It resets for the next over; balls are independent of word length. Newly correct positions have a persistent gold outline on that guess row; previously known correct positions stay plain green. Unmatched letters show a cricket dot-ball mark. Keyboard letters ruled out of the current word are darkened (but remain usable), excluding excess duplicates of a known letter; this resets on each new word.
- Invalid or incomplete guesses shake the input tiles briefly and mark them with a warm red border until edited; the typed letters remain in place. Reduced-motion users get the colour and text feedback without shaking.
- Animated bowling, batting and umpire calls; picture-in-picture umpire vignettes and fielding cutaways. Every valid guess triggers its corresponding delivery and result; the running and cutaway scenes use original procedural pixel-art placeholders.
- Bowling lengths: short (4-letter words), good length (5-letter words), full (6-letter words); each over has six balls (unless dismissed), and replacement words keep that length. Each over selects a length with equal probability, independent of word pool size or which lengths have unfinished words. Planned bowlers: fast, swing and spin. Each will change rules in a later iteration; currently all deliveries use the same base rules.

## Future options (not committed)
Daily matches, nets, and different bowlers with rule modifiers. Keep core clue feedback consistent unless a bowler's clearly explained rule deliberately changes it.

## Dictionary pipeline
Accepted guesses now use SCOWL tiers 10–70 (English, British, American, Australian and Canadian variants), pinned via wordlist-english 1.2.1. Filter to four to six ASCII letters, deduplicate and normalise. The curated solution pool favours familiar terms and UK spellings. Every solution is accepted. No network lookup during play. Before release, review the candidate solutions for difficulty, ambiguous meanings and sensitive terms; decide whether any valid guesses should be excluded. Full attribution and licence notices ship in public/dictionary-notices.txt.

## Milestones
1. Prototype: agreed innings scoring, touch and keyboard controls, old-fashioned scoreboard and provisional stadium animation.
2. Playtest cricket-specific scoring and match loop; tune balance if needed.
3. Licensed offline dictionary integrated; review and playtest answer difficulty before release.
4. Original art/audio, animations, settings, accessibility and local progress.
5. Android and iOS builds, device testing and release preparation.
6. Optional desktop distribution.
