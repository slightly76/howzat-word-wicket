# Howzat: Word Wicket

A four-to-six-letter, cricket-themed word puzzle with original pixel art. Mobile first; desktop browser support from the beginning.

## Run locally

Use Node.js 22 or newer.

```powershell
npm ci
npm run dev
```

Open the address printed by Vite. Use the on-screen keyboard or your physical keyboard.

```powershell
npm test
npm run build
```

## Mobile packaging

Capacitor is configured but native projects are not generated yet. Once Android Studio or Xcode is available:

```powershell
npm run build
npx cap add android
npx cap add ios
npm run mobile:sync
```

iOS builds require macOS and Xcode; Android can be built on Windows. Only add each platform once. The word lists are bundled locally, so an installed app will not require a dictionary API. In a browser the game also opens with no signal after the first visit, and can be added to the home screen.

## Development

- `src/game/`: framework-independent rules.
- `src/data/`: separate accepted guesses and solution lists. Accepted guesses use a broad SCOWL-derived list; solutions are separately curated for familiarity.
- `src/pitch/`: the match seen from the umpire's end, and its layout.
- `src/main.ts`: accessible HTML game controls and scorecard.
- `tests/`: rules and data invariants.
- [Game design notes](docs/GAME_DESIGN.md).
- The dark Pavilion theme uses locally bundled Teko Bold for the title and cutaway calls, and Rubik for gameplay text. [Teko licence](public/teko-license.txt) and [Rubik licence](public/rubik-license.txt).

The base game is a cricket innings: each over consists of exactly six valid guesses (balls), unless dismissed. Each over randomly selects short (4 letters), good length (5 letters) or full (6 letters), then resumes an unfinished solution of that length or picks an unused one. Solving before ball six immediately starts a new word of the same length, resetting only active letter clues and keeping the ball count, score and appeals. All submitted guesses stay visible until the next over; guesses for completed words are dimmed and solved rows remain green with gold borders. Boundary scoring uses the total number of valid guesses at the current word, including earlier overs. HOWZAT recovery still uses the actual ball number of the over. New correct positions score one run each (maximum four per guess); a newly discovered misplaced letter avoids an appeal. Solving on guesses 1–3 at a word earns six runs; on guesses 4–5 it earns four. Four-letter words have the most lookalikes, so they allow one more: 1–4 for six, 5–6 for four. A later solve scores only newly correct positions (maximum four) and never adds an appeal, even if all positions were known. New words start their own guess count, so solving a new word on ball six can still earn a boundary. Solving clears up to 6, 4, 3, 2, 1 or 0 HOWZAT letters on balls 1–6 respectively, capped at the revealed count. After ball six an unsolved word is saved and resumes when that bowling length next returns, with all clues and previously scored positions intact; the new over starts on ball one. Earlier guesses can be reviewed separately. No unsolved answer is revealed. An incorrect guess with no new discoveries adds a HOWZAT letter, except the first guess at each new word, which is a free dot ball. A resumed word does not get another free guess. The sixth appeal letter ends the innings. Invalid guesses are free. The old-fashioned scoreboard and shot animations are prototype visuals. No accounts, monetisation, online services, final art or release-reviewed dictionary included.

## Daily match

Today's Match is a two-over match with the same words, bowlers and rules for everyone, once per calendar day. `src/game/daily.ts` derives it all from the date, so there is no server. It always uses full cricket rules, and the two overs have different word lengths, so no word carries over. It has its own save, so it never replaces a longer innings, and its own best score and run of consecutive days. Results can be shared as coloured balls, without any words.

Changing the answer list or the cricket word list changes upcoming daily words. Players on different versions of the game can then see different words until they refresh.

## Bowling styles

Choose a match at launch, or select the current format in the bottom utility bar to start a new match. A new match resets the innings.

| Format | Limit | Overs per bowler per spell |
|---|---|---|
| 10 Overs | 60 legal balls | 2–3 |
| Twenty20 | 120 legal balls | 3–4 |
| Test Match | Until dismissed | 5–6 |

All formats end early if HOWZAT is filled. Reaching the limited-over cap without dismissal finishes the innings as not out. The first bowler is medium pace; the second is drawn from the other three styles. They alternate until both have bowled their chosen spell length. The replacement pair uses the other two styles in random order. These are deliberately simplified game formats, not a full simulation of cricket tournament rules. Word length is selected independently each over; each bowler's style stays fixed across all words in that over. The next bowler is announced in the heading, and the cutaway identifies a change of attack.

- **Fast:** two runs per newly correct position (cap four); no discovery adds two HOWZAT letters, limited by remaining letters. The first guess at a word is still free.
- **Swing:** one extra run per previously known misplaced occurrence newly placed correctly (cap four).
- **Spin:** a second consecutive safe dot ball (new misplaced discovery with no runs) adds one HOWZAT letter; the discovery still counts. Runs, appeals, solves and over changes reset pressure.
- **Medium:** baseline rules.

Quick-solve four/six rewards and HOWZAT recovery remain unchanged. Late solves use modified position scoring, never an appeal. Invalid guesses are still free. New overs briefly replace the pitch with an animated bowler introduction; tap or begin typing to skip. A larger, smooth vector stitched-ball icon to the left of the bowler name and length opens a rule reminder. Fast is light blue, swing orange and spin purple. The scorecard shows !! when an appeal adds two letters. A fast bowler can dismiss you from HOWZ, so the danger warning also activates there. For local development, add `?preview=fast`, `?preview=swing` `?preview=spin` or `?preview=medium` to preview an intro and play against that bowler. The wicket animation reflects the current bowler: medium uses a steady delivery, fast has a longer, quicker run-up and rapid flight, swing curves sideways before pitching, and spin has a short approach, high flight and turn after pitching. Use `?preview=delivery-medium`, `?preview=delivery-fast`, `?preview=delivery-swing` or `?preview=delivery-spin` to preview a delivery without scoring; add `&bowler=spin` (or another style) to an existing shot preview to test its cutaway timing.

## Innings summary and personal bests

The final shot finishes before the results panel appears (View result can skip to it). It shows total runs, out/not out, completed overs plus extra balls, balls faced, strike rate (runs per 100 balls), solved-word fours and sixes, and words solved. A new personal best is saved only for a finished, non-preview innings, separately for each format. Tied scores retain the previous record. Abandoned matches and rejected guesses do not count. Records are stored locally in the current browser/app, with an in-memory fallback if storage fails. No account, network request, or solution word is stored in the records. Access records from the utility bar or match format selector.

## Saved innings

The innings in progress is saved on the device after every ball, partner clue and new over. On the next launch, **Resume innings** appears at the top of the match screen, with the same score, clues, bowlers, rules and unfinished words. Starting a new match replaces the save, and finishing an innings clears it. Letters typed but not played are not kept. The save includes the current answer, so it can be read with browser developer tools. A damaged or incompatible save is ignored. Development previews never save.

## Offline dictionary

The accepted list includes English, British, American, Australian and Canadian spellings from SCOWL tiers 10–70 via the pinned build-time `wordlist-english` package. Entries are four to six lowercase ASCII letters before normalisation; the app bundles uppercase, sorted, deduplicated strings. The answer pool is curated separately and every answer is accepted as a guess. About one word in eight is drawn from `src/data/cricket-words.json`, a themed subset of the answers. The dictionary does not require an internet connection during play.

To regenerate guesses after editing solutions or accepted extras, run `npm run dictionary:generate`. The generated data is committed; no dictionary package is loaded at runtime. Full source credits and redistribution notices are included in [public/dictionary-notices.txt](public/dictionary-notices.txt) and shipped with the app. The accepted list may contain archaic, offensive, or uncommon words; the solution pool still needs pre-release review and playtesting.

### Field settings

Balanced, attacking and defensive formations cycle at over boundaries and are visual only. A catch at slip can only play after dismissal when a slip is present. Any play can be previewed by its name in `src/pitch/plays.ts`, such as `?preview=run-out` or `?preview=six-car`. Dev previews: `?preview=field-balanced`, `?preview=field-attacking`, `?preview=field-defensive`, `?preview=caught-slip`. Independent classic rules switches are planned.
