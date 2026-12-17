# 9 to 5: Office Survival

*Your first day at the office. The printer has opinions. So does Derek.*

A small 2D top down cartoon comedy game that runs in the browser. You are a new Junior Associate at Paperclip & Partners, a company nobody fully understands. You have one day, from 8:30 AM to 5:00 PM, to survive emails, invoices, a bank reconciliation, a meeting that should have been an email, a printer with opinions, and a manager who needs something "real quick".

One run takes roughly 12 to 18 minutes. There are 12 endings, including 2 secret ones.

**Play:** https://nine-to-five-office-survival.vercel.app/

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | WASD or arrow keys, or click the floor | Left joystick |
| Interact, continue dialogue | E, Space or Enter, or click the person, object or prompt | Use button, or tap the dialogue box |
| Walk to the current goal | Click the objective at the top | Tap the objective |
| Pick a dialogue choice | 1 to 4, or arrows + Enter | Tap the choice |
| Task list | Tab | Clipboard button (top right) |
| Pause and settings | Esc | Pause button (top right) |
| Mini-game answers | Number keys shown on each button | Tap or drag |

## The day

| Time | Chapter | What happens |
| --- | --- | --- |
| 8:30 | Clock In | Meet Sunny from HR, clock in, find your desk, meet Theo the intern |
| 9:00 | Inbox Chaos | Mini-game: sort 12 emails into Urgent, Important, Normal and Spam or Suspicious |
| 10:00 | Finance Chaos | Mini-games: Invoice Chaos (approve, reject, ask, flag) and Bank Reconciliation |
| 11:30 | Meeting Madness | A "quick sync" with Derek. The CEO may walk in |
| 13:00 | Lunch Break | Free roam: fridge, couch nap, gossip, lottery, vending machine, Derek's chair, the plant |
| 14:00 | Emergency | One of four emergencies, chosen by how your morning went |
| 15:30 | Management Report | Mini-game: Presentation Disaster (build the deck, then survive presenting it) |
| 17:00 | Clock Out | One last "real quick" request. Stay late or leave at five |

Stats: **Energy**, **Performance**, **Reputation**, **Chaos**. Coffee, naps, lunch, choices and mini-game scores move them. The Chaos Engine fires random office events between scenes (16 events, some with follow ups that chain into later scenes), and the chance rises as your Chaos stat rises.

### Endings

Some endings come from how well you work, others from specific combinations of choices. Healthy Boundaries needs good work plus at least two deliberate "no"s and leaving at five; Circle Back needs buzzwords both out loud and on your slides; a player who gossips and blames coworkers cannot be Employee of the Month. The full rules are in [PLAYTEST_GUIDE.md](PLAYTEST_GUIDE.md) (spoilers).

Employee of the Month, Fired on Monday, Finance Jail, Corporate Machine, Professional Napper, CEO's Favorite, Startup Millionaire, The Eternal Intern, The Resignation Letter, Corporate Villain, plus two secret endings: Healthy Boundaries and Circle Back Next Quarter. Each ending has its own illustrated scene, a short story, a "How you got here" list based on what you actually did, a hint for one ending you have not found yet, and a replay button. Found endings are kept in the Endings collection, which can be reset in Settings.

## Playtesting

See [PLAYTEST_GUIDE.md](PLAYTEST_GUIDE.md). Add `?playtest=1` to the URL for a hidden tester panel: chapter select, restart chapter, stats, ending setups, clock speed and full reset.

## Tech

- Phaser 3 (Arcade physics) + TypeScript + Vite
- HTML and CSS overlay for HUD, dialogue, mini-games and menus
- All art is drawn in code at start up (no image files). Sound effects are synthesized with WebAudio (no audio files)
- LocalStorage for save, settings and the endings collection. No backend, no accounts, no analytics, no tracking
- Fonts: Baloo 2 and Nunito from Google Fonts (SIL Open Font License)

```
src/
  main.ts             entry
  game/app.ts         game controller: chapters, scripts, saving, endings flow
  game/core/          state, save/load, RNG, script context
  game/scenes/        OfficeScene (world, player, NPCs, interaction, camera)
  game/world/         map layout, walls, furniture placement, NPC routes
  game/art/           procedural characters, furniture, emotes
  game/systems/       chaos engine, audio
  data/               cast, chapters, story scripts, events, endings, interactions
  minigames/          inbox, invoice, recon, presentation
  ui/                 HUD, dialogue, screens, touch controls, ending art
tests/core.test.ts    unit tests for the game logic
tools/playthrough.cjs automated playthrough bot (Playwright)
tools/flows.cjs       checks title screen, save, continue, restart, ending, collection and reset
```

## Run locally

Requires Node 20 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (Vitest)
npm run build      # type check + production build into dist/
npm run preview    # serve dist/ at http://localhost:4173
```

Automated playthrough (needs Playwright and a Chromium browser):

```bash
npm i -D playwright && npx playwright install chromium
npm run build && npm run preview &
node tools/playthrough.cjs good http://127.0.0.1:4173/
# strategies: good, boundaries, overtime, lazy, chaos, napper, villain, circleback, startup, resign, ceo, intern, mobile
# env: MOVE=keys|mouse (walk for real instead of teleporting), TIME=<clock speed>, ROTATE=1 (flip phone orientation), DPR=2
node tools/flows.cjs http://127.0.0.1:4173/
```

The bot plays through the real UI (key presses, clicks and taps) and writes screenshots and a log to `shots/<strategy>/`. By default it teleports the player next to each target instead of walking and speeds up the in game clock; with `MOVE=keys` or `MOVE=mouse` it walks with real input at normal clock speed. Each strategy is a player type aimed at one ending. The log ends with any clock watchdog reports.

## Deployment

The game is a static site. `npm run build` writes everything to `dist/`, which any static host can serve. `vite.config.ts` uses relative paths (`base: './'`), so it also works from a sub folder.

- **Vercel (used for the live site):** import the repository, framework preset "Vite", build command `npm run build`, output `dist`.
- **Cloudflare Pages:** connect the repository, build command `npm run build`, output directory `dist`.

## Feature checklist

| Feature | Status |
| --- | --- |
| 7 office areas with walls, doors and collisions | Done |
| Player movement, interaction prompts, objective marker | Done |
| 6 NPCs with portraits, moods, idle wandering and scripted walks | Done |
| 8 time based chapters with tasks and time limits | Done |
| 4 mini-games with grades | Done |
| 4 stats with HUD bars and floating feedback | Done |
| Chaos Engine: 16 events, conditions, chapter rules, follow up chains | Done |
| 12 endings with art, story, reasons and replay | Done |
| Endings collection with hints | Done |
| Title screen (pitch, 12 endings, about 15 minutes, cast, Play or Continue with where you left off, sound toggle) | Done |
| Name screen, how to play, settings, pause, task list, summary | Done |
| Clock watchdog: logs stalls to `window.__clockDiag` and repairs a stopped game loop or a stuck overlay | Done |
| Autosave after each scene, continue from menu, corrupted save handling, reset endings | Done |
| Settings: sound on or off, text speed (normal, fast, instant), reduce motion | Done |
| Touch controls (joystick and Use button) | Done, tested in phone emulation only |
| Copy result to clipboard | Done |

## QA report

Full results, including what was not tested, are in [QA.md](QA.md). Summary of the latest round (17 December 2026):

- 26 unit tests pass, including one that checks each of the 12 Playtest ending setups leads to its ending.
- Each of the 12 endings was reached by a full UI playthrough: the bot uses the real dialogue, choices and mini-games. Most of those runs teleport between targets; several also ran with real walking (keyboard or mouse) at normal clock speed.
- Title screen, save, continue, restart, ending, collection and reset flows checked by `tools/flows.cjs`.
- Phone results are from Chromium device emulation (iPhone 13, iPhone SE, 360 px Android size), not real phones.

## Known limitations

- Not tested on a real phone or tablet, only in Chromium device emulation. Safari and Firefox have not been tested. Orientation changes were tested by resizing the emulated viewport, not by rotating a device.
- Balance is tuned from a handful of bot runs, not from real players.
- No music, only short synthesized sound effects.
- English only.
- One save slot. Saving happens between scenes, not in the middle of a dialogue or mini-game.
- The game JavaScript bundle is about 1.4 MB (380 KB gzipped), mostly Phaser.

## Deferred features (ideas, not built)

- Multiple days or a week mode with carried over reputation
- More emergencies and more chained events
- Music and ambient office sound
- Accessibility: full screen reader support for the world view, remappable keys
- Vietnamese translation

## Credits and originality

All characters, dialogue, art and jokes were written for this game. The art is drawn with code from simple shapes. No third party game assets are used. Fonts are from Google Fonts under the SIL Open Font License. Phaser is MIT licensed.

## License

MIT
