# Howzat: Word Wicket — living design notes

## Agreed foundations
- Four-to-six-letter English word puzzle.
- Cricket/sport-themed original pixel art.
- Mobile-first iPhone and Android; desktop later.
- TypeScript, Vite, Capacitor. No game engine: the pictures are drawn by the code in `src/pitch/`.
- Offline accepted-guess and curated solution dictionaries, separate.
- British English friendly; accept multiple English dialects. The development dictionary is SCOWL-derived, with UK-friendly curated answers.

## Core game — revised 30 December 2026

The player chooses 10 Overs (60 valid guesses), Twenty20 (120), or Test Match (unlimited valid guesses). All three end early on dismissal; reaching the limited-over cap without dismissal ends the innings as not out. Each over lasts exactly six balls unless the player is dismissed; each valid guess of the current target length is one ball. An early solve immediately starts a different word of the same length, with all previous deliveries retained in the over scorecard. An over finishes only after its sixth ball (or dismissal). Unless the innings has finished, the player then advances to the next over with runs and HOWZAT letters intact. Unfinished words are stored independently by bowling length and resume on the next over of that length, keeping their scored positions, known letter occurrences and previous guesses. A fresh word is drawn only if there is no saved word for that length. A solved word is never saved and dismissal discards all saved words. The new over always starts on ball one; its six-ball scorecard contains only its own deliveries. Boundary scoring uses total valid guesses at the current word, including guesses carried from earlier overs. Recovery alone uses the actual over ball number. Unsolved answers are never revealed. The innings ends when all six letters of HOWZAT have been revealed or the selected limited-over cap is reached.

| Guess outcome | Runs | HOWZAT |
| --- | ---: | --- |
| Incorrect guess with no new letter discoveries or newly correct positions | 0 | Add one letter |
| First guess at a new word with no discoveries (any bowler) | 0 | No change; does not count towards spin pressure. A resumed word gets no second free guess |
| New letter occurrence in the wrong position, with no new correct position | 0 | No change |
| New correct position(s), short of solving | 1 per newly correct position, capped at 4 | No change |
| Full word solved on guesses 4–5 at that word (5–6 for four letters) | 4 (replaces position runs for that guess) | Recover according to current over ball |
| Full word solved on guesses 1–3 at that word (1–4 for four letters) | 6 (replaces position runs for that guess) | Recover according to current over ball |
| Full word solved on guess 6 or later at that word | 1 per newly correct position, capped at 4 (ordinary runs, not a boundary) | Recover according to current over ball; no appeal |

Previously misplaced letters earn a run when moved into a newly correct position. Correct positions only score once per word; already discovered positions or letter occurrences do not protect against an appeal by themselves. Repeated letters are counted by occurrence, not just by distinct letter, and exact matches consume answer occurrences first. From the second guess at a word, a valid duplicate guess is a failed guess (one appeal), while invalid words or incomplete guesses cost nothing. The full-word boundary reward overrides incremental scoring only on attempts 1–5 at that word, even on ball six of an over. A solve on attempt six or later uses ordinary scoring and never adds an appeal, even with zero newly correct positions. The attempt count resets only when starting a different word, not when resuming it. The heading above the grid labels the word and next guess separately from the current over ball count. The recovery allowance for a solve on balls 1–6 is 6, 4, 3, 2, 1, 0 respectively (revised baseline, 30 December 2026). Actual letters removed are capped at the number currently revealed. HOWZAT cannot go below zero. New words reset active discoveries and keyboard clues, but never the over’s ball count, scorecard, score or appeals. All submitted guesses remain visible until the next over; a resumed word has a RESUMED WORD label, an Earlier guesses overlay, and a compact strip aligned to the numbered columns showing deduplicated green exact and yellow misplaced discoveries from prior overs (five chips per column; excess counts point to the full history). Within the current over, earlier attempts for solved words are dimmed, solved rows stay green with gold borders, and a divider separates each new word without changing row heights. Guesses are typed directly into the next ball's row, which scrolls into view if needed; the keyboard occupies a fixed bottom dock; very short screens scroll only the history region, and over/innings transitions keep the dock height unchanged. At game over, after the final delivery animation, show the innings summary (without revealing any unsolved word): runs, overs/balls faced, strike rate, solved-word fours and sixes, words solved, and out/not out. Show personal best for the selected format and a new-record announcement if exceeded. Only finished, non-preview innings are eligible; local storage keeps separate records for each format, ties retain the original. Play again, change format, view records or close to inspect the scorecard. The summary and records are modal panels, leaving the game layout unchanged.

## Visual direction
- The match is seen from behind the umpire, in original 16-bit style pixel art drawn in code (`src/pitch/painter.ts`, driven by `src/pitch/UmpireView.ts`). The picture is always 270 pixels tall and simply shows more grass on a wider screen. Each bowling style has its own run-up, speed and movement, and the balanced, attacking and defensive fields change who stands where. Every result has several versions; see Plays below.
- The words lie on the pitch in portrait. During a shot they dim (the default), hide or stay, as chosen in Settings. On a wide screen they can also sit beside the pitch, which is the default there. Only the letters are centred; the round ball for each guess hangs to the right of its row: green for runs, grey with a dot for a dot ball, red with ! for an appeal or W for a wicket, gold for a boundary, and a gold ring for the next ball.
- Nothing gives a result away. A guess's tiles stay face down until its shot is over, then light up one at a time. The scoreboard on the far boundary, the balls and the commentator wait for the umpire's signal; the keyboard colours and the heading wait for the tiles. Typing, or tapping the pitch, skips to the end. A word that returns shows its known letters faintly in the next row, with its earlier guesses a tap away.
- Invalid or incomplete guesses shake the row being typed briefly and mark them with a warm red border until edited; the typed letters remain in place. Reduced-motion users get the colour and text feedback without shaking.
- Animated bowling, batting, running, fielding and umpire's signals. Every valid guess plays its own delivery and result.
- Bowling lengths: short (4-letter words), good length (5-letter words), full (6-letter words); each over has six balls (unless dismissed), and replacement words keep that length. Each over selects a length with equal probability, independent of word pool size or which lengths have unfinished words. Bowling styles are independent of length. The opening attack starts with medium pace and a random different style. A and B alternate until each has bowled the same randomly selected spell length: 2–3 overs in 10 Overs, 3–4 in Twenty20, or 5–6 in Test Match. At a change of attack the other two styles form a new pair in random order. This simplified game does not reproduce real-world bowling quotas. The next bowler is determined in advance, and previewed in the existing heading. Style persists through mid-over word replacements, but a resumed word can face a different bowler.
  - Fast: +1 run for every new correct position (two instead of one, capped at four); an incorrect valid guess without a discovery adds up to two HOWZAT letters. At four or five revealed letters the danger warning activates.
  - Swing: +1 run per previously known misplaced occurrence moved to a new correct position, counting available unmatched occurrences only, capped at four total runs.
  - Spin: two consecutive safe dots (new discoveries, zero runs and unsolved) cause an appeal on the second dot. Clues still count. The streak resets on the penalty, any other appeal, runs, a solve or the next over. Invalid guesses do not affect pressure.
  - All styles retain the usual solve boundaries and recovery rules; solves from the sixth word attempt use style-modified position scoring and are never appeals.
  - Each over, including the opening, presents a skippable 3.6-second cutaway over the pitch, with a procedural pixel-art bowler and their rule. Fast polishes the ball, swing examines the seam, spin tosses the ball. The persistent 40 × 35 px smooth vector icon (rather than pixel art for clarity) uses a stitched cricket ball with light-blue straight trails, orange curved arrows or a purple loop. Tap for the full rule. Spin's badge warns at one dot. The bowler name and length are stacked beside the icon; the word and guess number, recovery and next bowler stack opposite (the ball strip and numbered rows already show the ball count). The history area absorbs the taller heading so the keyboard stays fixed. Reduced motion keeps the intro still.

## Daily match
Today's Match is a two-over match with the same words, bowlers and rules for everyone, once per calendar day. `src/game/daily.ts` derives it all from the date, so there is no server. It always uses full cricket rules, and the two overs have different word lengths, so no word carries over. It has its own save, so it never replaces a longer innings, and its own best score and run of consecutive days. Results can be shared as coloured balls, without any words.

Changing the answer list or the cricket word list changes upcoming daily words. Players on different versions of the game can then see different words until they refresh.

## Future options (not committed)
Nets, named bowlers and further rule modifiers. Keep core clue feedback consistent unless a bowler's clearly explained rule deliberately changes it.

## Dictionary pipeline
Accepted guesses now use SCOWL tiers 10–70 (English, British, American, Australian and Canadian variants), pinned via wordlist-english 1.2.1. Filter to four to six ASCII letters, deduplicate and normalise. The curated solution pool favours familiar terms and UK spellings. Every solution is accepted. No network lookup during play. Before release, review the candidate solutions for difficulty, ambiguous meanings and sensitive terms; decide whether any valid guesses should be excluded. Full attribution and licence notices ship in public/dictionary-notices.txt.

## Milestones
1. Prototype: agreed innings scoring, touch and keyboard controls, old-fashioned scoreboard and provisional stadium animation.
2. Playtest cricket-specific scoring and match loop; tune balance if needed.
3. Licensed offline dictionary integrated; review and playtest answer difficulty before release.
4. Original art/audio, animations, settings, accessibility and local progress.
5. Android and iOS builds, device testing and release preparation.
6. Optional desktop distribution.

## Future accessibility and classic rules options

- Independent pre-match switches for bowling styles and field settings. Disabling styles means medium bowling and baseline scoring throughout, while word lengths and overs continue to work normally. Disabling field settings pins the field to balanced and disables any future field-specific rule effects. Both disabled provide a classic word-game ruleset; either can remain enabled independently.
- Keep settings fixed for an innings, persist the preferences locally, and separate personal bests by ruleset if these switches affect scoring. Do not mix scores produced under different rules. No settings UI or rules changes have been introduced by the initial visual formations.

## Pavilion commentator
The fixed-height caption below the guesses pairs the original pixel-art commentator with two pieces of text: one short spoken line in Teko Bold, and the facts beneath it in small Rubik. The spoken line is typed out letter by letter in time with his mouth. While a shot plays he says something neutral and the facts show only the guess; his verdict is typed once the umpire signals or the batters finish running, or straight away if the player starts typing. Both must fit without scrolling on a 320px-wide phone. Screen readers hear the facts first, then the line.

His tone is dry and understated, like village cricket on the radio. `src/ui/commentary.ts` holds several lines for each situation, and the same line is never used twice running for a situation. Spoken lines carry no facts, and never name the shot, fielder or dismissal, because the animation varies. They avoid assuming the batter's gender.

A coloured edge marks the situation: gold for a solved boundary, green for runs, rust for an appeal, clue cost or rejected guess, red for a dismissal, and the bowler's own colour for a new over. His expression reflects the delivery result, and his mouth moves briefly when a new line is spoken (he has no voice). Reduced-motion preferences, or animation turned off, disable the typing and the mouth animation and show his verdict at once.

Each new over gives the bowler, current formation and new or returning word length. The bowler cutaway still explains the bowling rules. The caption stays until the next ball replaces it.

## Plays
`src/pitch/plays.ts` lists every way a ball can look. The innings decides the result; a play only decides which version of it to show, and no version comes up twice running while there is another:
- six: straight back over the umpire, pulled over midwicket, ramped over the keeper into the crowd, or rarely out of the ground and through a windscreen in the car park;
- four: driven, cut behind point or pulled;
- dot ball: blocked or left alone;
- appeal: beaten outside off stump or hit on the pad;
- out: bowled (rarely with the middle stump cartwheeling), leg before, caught in the field, behind, at slip or by the bowler, or run out. There is no slip catch when the field has no slip.

Only a single stays in the main picture. Twos, threes, fours and sixes leave it, and `src/pitch/outfield.ts` shows the pick-up, the chase to the rope, the boundary or the catch in the crowd. It is a small picture over the match, so the batters can still be seen running. Half the time the camera looks out to the rope; otherwise it pans left or right with the ball while a fielder sprints across, sometimes diving. The scoreboard sits up in the stand, behind the boundary: it is never on the grass and nothing touches it.

A shout for leg before or a catch behind looks the same whether or not the batter is out, until the umpire gives the answer. The scoreboard uses plain painted numbers: no split line across them, which reads as a flip clock.

## Artwork
Everything on the ground is drawn by code in `src/pitch/painter.ts`, 270 pixels tall, with four shades of each material and a dark outline round every figure. The only image files are the two home-screen icons in `public/`, made with the same drawing code. The batting side wears blue helmets and trim, the bowling side green caps and trim, and nobody wears a number. The batter at the bowler's end wears a cable-knit jumper in the club colours; one fielder and the spinner wear sleeveless ones. The outfield is mown in squares that recede with the pitch, which is worn where bowlers land and batters stand. The stand is full of individual spectators, who get up for a boundary or a wicket once the result is certain. The words on the boundary boards are only shapes: no real companies.

Positions follow a real pitch, seen from the bowler's end. Stumps stand at 90 and 226 on the picture's 270 lines, with each popping crease and the end of the pitch four feet either side. Off side is to the left for the right-handed striker. The keeper crouches behind the stumps for medium and spin, and stands back for fast and swing; slips stand beside him on the off side. Nobody fields on the pitch: the ring spreads as wide as the screen allows, and a wide screen shows more fielders. The small field map has all eleven. The bowler follows through off the pitch, and the batters run one either side of it. The opening picture uses the same geometry.

The bowlers' introductions and the commentator (`src/pitch/portraits.ts`) are close-ups in the same style. Each bowler has the same face and hair as in the match.

The opening screen (`src/pitch/title.ts`) uses the same players behind the logo. It fills the left of a wide screen and the top of a narrow one. The logo is lettered like the calls in a match, and its exclamation mark is three stumps losing two bails with the ball at their foot.

## Offline and home screen
`src/offline/worker.ts` writes the service worker at the end of each build, listing that build's files. With a signal, the newest page is always fetched first, so updates show at once; with none, or after three seconds of a poor one, the saved copy opens. A new release only replaces the saved copy once every open game is closed. Development builds and the Capacitor apps do not use it.

The opening screen offers **Add to home screen** only where it can work: Chrome, Edge and Samsung Internet install directly, and iPhones and iPads show how to use the Share menu. iOS keeps a home-screen game's records apart from Safari's, and the hint says so. If a file in `public/` changes, give it a new name so that saved copies pick it up.

## Sound
`src/ui/sound.ts` makes every sound from arithmetic when the game starts, so there are no audio files to download or license. Each one is tied to a moment in the shot animation, so a skipped shot is silent:
- contact: a hollow "clock" off the middle of the bat, deeper for a six, a soft block, a thin edge or a thud on the pad. Leaves and misses make no bat sound;
- the ball reaching the keeper's gloves, the stumps breaking, and the windscreen in the car park;
- the crowd: a cheer as a boundary lands, light applause once runs are complete, a rising murmur for an appeal, then a sigh for not out or a groan and some applause for a wicket.

Sound is on by default, with a switch in Settings that plays a sample. Browsers only allow it after the first tap or key press. With animation off or reduced motion, one crowd sound gives the result. A new ball fades out the last one.

## Quick-start instructions
Before the first match selection on each launch, show a compact pavilion-styled How to Play dialog: bowling lengths, the six-ball over, solving early and continuing, resumed words, clue colours, scoring and HOWZAT. The exact wording is "Unfinished words return in later overs bowled at the same length." The optional full rules expand within the same dialog, in short sections (`src/ui/fullRules.ts`) whose numbers come from the rules code. A saved "Don't show this again" preference skips the welcome on future launches; How to play remains available during the game and can re-enable it. The guide does not modify the innings or consume an over. Development animation previews bypass the startup guide.
