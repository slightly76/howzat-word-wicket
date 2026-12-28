# Howzat: Word Wicket — living design notes

## Agreed foundations
- Six-letter English word puzzle.
- Cricket/sport-themed original pixel art.
- Mobile-first iPhone and Android; desktop later.
- TypeScript, Phaser, Vite, Capacitor.
- Offline accepted-guess and curated solution dictionaries, separate.
- British English friendly; final dictionary policy and licensing to be decided.

## Playable prototype (not final mechanics)
One over consists of six legal word deliveries. Enter a valid six-letter word to earn positional clues, presented as a ball-by-ball scorecard. Invalid words and duplicate guesses do not use a ball. Solve the word before the over ends. Correct positions are resolved first, then remaining letter occurrences. Markers use shape and colour.

## Design question: how does cricket change the strategy?
Our game should feel like cricket, not just a generic word game with a stadium background. Explore:
- One word per over; solve quickly to score more runs.
- Innings: several overs, a limited number of wickets, cumulative run targets.
- Risk/reward: defensive shots earn reliable clues; boundary attempts could reward strong guesses but must never make clue interpretation inconsistent.
- Daily match: everyone faces the same sequence of words and conditions.
- Nets: unlimited practice with no streak or penalty.

These are alternatives for discussion, not committed gameplay. Decide what a wicket represents, how runs are earned, whether six balls is enough for six letters, and whether a match spans multiple words.

## Dictionary pipeline
Before release, choose a redistributable English word source, record attribution/licences, filter exactly six alphabetic letters, deduplicate and normalise. Curate familiar solutions (not necessarily sports terms) separately. Accept reasonable inflections and UK/US variants according to an explicit policy. Verify every solution is accepted. No network lookup during play.

## Milestones
1. Prototype: rules, sample words, touch and keyboard controls, visual scorecard.
2. Choose cricket-specific scoring and match loop; test balance with real players.
3. Select licensed offline dictionary and curate difficulty.
4. Original art/audio, animations, settings, accessibility and local progress.
5. Android and iOS builds, device testing and release preparation.
6. Optional desktop distribution.
