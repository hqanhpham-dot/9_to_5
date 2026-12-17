# 9 to 5: Office Survival

*A chaotic little office. One very long day. A questionable career.*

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
| 9:00 | Inbox Apocalypse | Mini-game: sort 12 emails into Urgent, Delegate, Ignore, Suspicious |
| 10:00 | Finance Chaos | Mini-games: Invoice Chaos (approve, reject, ask, flag) and Bank Reconciliation |
| 11:30 | Meeting Madness | A "quick sync" with Derek. The CEO may walk in |
| 13:00 | Lunch Break | Free roam: fridge, couch nap, gossip, lottery, vending machine, Derek's chair, the plant |
| 14:00 | Emergency | One of four emergencies, chosen by how your morning went |
| 15:30 | Management Report | Mini-game: Presentation Disaster (build the deck, then survive presenting it) |
| 17:00 | Clock Out | One last "real quick" request. Stay late or leave at five |

Stats: **Energy**, **Performance**, **Reputation**, **Chaos**. Coffee, naps, lunch, choices and mini-game scores move them. The Chaos Engine fires random office events between scenes (16 events, some with follow ups that chain into later scenes), and the chance rises as your Chaos stat rises.

### Endings

Employee of the Month, Fired on Monday, Finance Jail, Corporate Machine, Professional Napper, CEO's Favorite, Startup Millionaire, The Eternal Intern, The Resignation Letter, Corporate Villain, plus two secret endings: Healthy Boundaries and Circle Back Next Quarter. Each ending has its own illustrated scene, a short story, a "How you got here" list based on what you actually did, and a replay button. Found endings are kept in the Endings collection.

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
node tools/playthrough.cjs good http://127.0.0.1:4173/     # strategies: good, chaos, lazy, boundaries, mobile
```

The bot plays through the real UI (key presses, clicks and taps) and writes screenshots and a log to `shots/<strategy>/`. To keep runs short it teleports the player next to each target instead of walking, and it speeds up the in game clock.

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
| Main menu, name screen, how to play, settings, pause, task list, summary | Done |
| Autosave after each scene, continue from menu, corrupted save handling | Done |
| Settings: sound on or off, text speed (normal, fast, instant), reduce motion | Done |
| Touch controls (joystick and Use button) | Done, tested in phone emulation only |
| Copy result to clipboard | Done |

## QA report

What was actually run:

- **Unit tests:** 21 Vitest tests covering stat clamping, flags and time, chapter time caps, save validation and corrupted saves, the Chaos Engine (scheduling, cooldowns, chapter rules, conditions), all 12 ending rules and their priority, emergency selection and NPC routing. All pass.
- **Type check and build:** `tsc --noEmit` clean, production build passes.
- **Automated full day playthroughs** in headless Chromium at 1280 x 800, through the real UI: see the table below. Each run went from the main menu to the ending screen with no console errors or page errors.
- **Phone emulation:** the same bot in iPhone 13 emulation (390 x 844, touch events), using taps on the Use button, dialogue, choices and mini-game buttons.
- **Visual checks:** screenshots of menu, HUD, dialogue, all four mini-games, summary and ending screens were reviewed at desktop size and in phone emulation.

Playthrough results are listed in `QA.md`.

Bugs found by the bot and fixed: the day could not finish at Clock Out (task check after the final talk), click blocking by an invisible overlay, Derek disappearing during the 2 PM emergency (a walk from lunch finished after the new chapter started and hid him), CEO's Favorite being too easy to reach, and Healthy Boundaries being shadowed by CEO's Favorite.

## Known limitations

- Not tested on a real phone or tablet, only in Chromium device emulation. Safari and Firefox have not been tested.
- The playthrough bot teleports between targets, so it does not prove that every spot can be reached on foot. Doors and routes were checked by hand in screenshots, not exhaustively.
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
