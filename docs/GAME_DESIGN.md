# Howzat: Word Wicket — living design notes

## Agreed foundations
- Six-letter English word puzzle.
- Cricket/sport-themed original pixel art.
- Mobile-first iPhone and Android; desktop later.
- TypeScript, Phaser, Vite, Capacitor.
- Offline accepted-guess and curated solution dictionaries, separate.
- British English friendly; accept multiple English dialects. The development dictionary is SCOWL-derived, with UK-friendly curated answers.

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
Accepted guesses now use SCOWL tiers 10–70 (English, British, American, Australian and Canadian variants), pinned via wordlist-english 1.2.1. Filter to six ASCII letters, deduplicate and normalise. The curated solution pool favours familiar terms and UK spellings. Every solution is accepted. No network lookup during play. Before release, review the candidate solutions for difficulty, ambiguous meanings and sensitive terms; decide whether any valid guesses should be excluded. Full attribution and licence notices ship in public/dictionary-notices.txt.

## Milestones
1. Prototype: rules, sample words, touch and keyboard controls, visual scorecard.
2. Choose cricket-specific scoring and match loop; test balance with real players.
3. Licensed offline dictionary integrated; review and playtest answer difficulty before release.
4. Original art/audio, animations, settings, accessibility and local progress.
5. Android and iOS builds, device testing and release preparation.
6. Optional desktop distribution.
