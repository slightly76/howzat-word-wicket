# Howzat: Word Wicket

A six-letter, cricket-themed word puzzle with original pixel art. Mobile first; desktop browser support from the beginning.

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

iOS builds require macOS and Xcode; Android can be built on Windows. Only add each platform once. The word lists are bundled locally, so an installed app will not require a dictionary API. Offline browser loading will need a separate service-worker strategy.

## Development

- `src/game/`: framework-independent rules.
- `src/data/`: separate accepted guesses and solution lists. Both are tiny, hand-authored practice fixtures, not final dictionaries.
- `src/scenes/`: Phaser pixel-art stadium/animation.
- `src/main.ts`: accessible HTML game controls and scorecard.
- `tests/`: rules and data invariants.
- [Game design notes](docs/GAME_DESIGN.md).

The practice mode is a deliberately provisional six-delivery over. No accounts, monetisation, online services, final art or production dictionary included.
