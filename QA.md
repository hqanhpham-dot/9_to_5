# QA report

## Round 2: external playtest readiness (17 December 2026)

Goal: an outside tester can open the public URL and finish the game with a normal keyboard or mouse, without developer tools.

What changed: a loading screen, mouse walking (click the floor, or click a person or object to walk up and use it), a clickable "Use" prompt, a clickable objective that walks you to the current goal, a message when you press E with nothing in range, and a hidden Playtest Mode (`?playtest=1`). Story, characters and balance are unchanged.

How it was tested: the same bot as before, but with no teleporting and the game clock at normal speed, so walking time counts against the real chapter time limits. It only sends real input: arrow keys and E in keyboard mode, mouse clicks in mouse mode. It reads the game state only to decide where to go next.

Final build, game clock at normal speed, headless Chromium:

| Input | Window | Play style | Result | Ending | Real time | Console errors |
| --- | --- | --- | --- | --- | --- | --- |
| Keyboard only (arrows, E, number keys) | 1280 x 800 | careful, leaves at five | Full day | Healthy Boundaries | 11 min | None |
| Keyboard only | 1600 x 900 | lazy | Full day | Fired on Monday | 17 min | None |
| Mouse only (clicks) | 1366 x 768 | helpful, stays late | Full day | Employee of the Month | 11 min | None |
| Mouse only | 1920 x 1080 | chaotic | Full day | Finance Jail | 17 min | None |

Earlier runs on the way to this build also finished with mouse only at 1920 x 1080 (Finance Jail) and 1366 x 768 (Healthy Boundaries).

Problems the real-time bots found, all fixed:

| Problem | Fix |
| --- | --- |
| The projector for the 3:30 presentation could not be reached on foot (a required step) | Its use area now reaches the front edge of the meeting table |
| The vending machine stood in front of the door to Derek's office, leaving a gap barely wider than the player | Moved it against the side wall of the Pantry |
| Clicking a person who was walking around could stop short and say "can't reach" | The walk re-plans to where the person is now, up to twice |
| In the meeting, the projector's prompt could hide "Take a seat" | When the current objective is in reach, its prompt wins |

Also checked: the public URL loads with no login, the main menu and loading screen show, and "Show this ending now" works on the live site. Playtest Mode is only in the page with `?playtest=1`.

Remaining notes: the keyboard bot steers in straight lines and sometimes needed a few tries to line up with an object behind furniture (a person can see and adjust). Safari, Firefox and real phones are still untested.

Blocker found and fixed: **the projector could not be reached on foot.** It sits on the meeting table and its use area was inside the table, so the 3:30 presentation (a required step) only worked with the old teleporting bot. Its use area now reaches the front edge of the table. A grid search over the whole map then confirmed that each of the 22 usable objects has a free, reachable standing spot within use range.

Playtest Mode checks: "Show this ending now" showed the summary and the chosen ending (CEO's Favorite). "Set up at Clock Out" for The Resignation Letter, played with mouse clicks only, ended on The Resignation Letter. A unit test checks that every one of the 12 ending setups leads to its ending. With no `?playtest=1` in the URL, the panel is not in the page.

## Round 1 (16 December 2026)

Date: 16 December 2026. Build: production build served with `vite preview`, headless Chromium (Playwright).

## How the game was tested

1. **Unit tests** (`npm test`): 21 tests on the game logic. All pass.
2. **Type check and build** (`npm run build`): clean.
3. **Automated playthroughs** (`tools/playthrough.cjs`): a bot plays a whole day through the real interface. It presses keys or taps buttons, answers dialogue choices according to a strategy, and plays every mini-game. Two shortcuts keep a run near 4 minutes: it teleports the player next to each target instead of walking, and it speeds up the in game clock. Each run writes a log and screenshots to `shots/<strategy>/`.
4. **Viewport screenshots**: menu and mini-games at 360 x 640, 390 x 844 (iPhone 13 emulation), 768 x 1024, 1280 x 800 and 1920 x 1080.
5. **Touch joystick**: real touch events (Chrome DevTools protocol) on the joystick in iPhone 13 emulation moved the player right and up as expected.

## Playthrough results (final build)

| Strategy | Device | Result | Ending | Console errors |
| --- | --- | --- | --- | --- |
| good (helpful, careful, leaves at five) | Desktop 1280 x 800 | Full day | Healthy Boundaries (secret) | None |
| boundaries (does good work, says no) | Desktop 1280 x 800 | Full day | Healthy Boundaries (secret) | None |
| chaos (buzzwords, gossip, fraud) | Desktop 1280 x 800 | Full day | Finance Jail | None |
| lazy (naps, skips, says yes to everything) | Desktop 1280 x 800 | Full day | Fired on Monday | None |
| overtime (helpful, says yes, stays late) | Desktop 1280 x 800 | Full day | Employee of the Month | None |
| good, with taps only | iPhone 13 emulation | Full day | Healthy Boundaries (secret) | None |

Earlier builds also reached CEO's Favorite (twice, which is why it was made harder) and The Resignation Letter (caused by a phone bug, now fixed).

Endings covered by unit tests only, not yet reached by a bot run: Corporate Machine, Professional Napper, Startup Millionaire, The Eternal Intern, Corporate Villain, Circle Back Next Quarter. Their rules are tested directly in `tests/core.test.ts`.

## Bugs found and fixed

| Bug | Found by | Fix |
| --- | --- | --- |
| The day never ended at Clock Out | Bot (good) | Clock out now checks a flag set by the final talk instead of a task that the talk replaced |
| An invisible full screen layer blocked clicks | Bot | Only real panels and buttons receive clicks |
| Derek vanished during the 2 PM emergency, so "real quick" could not be finished | Bot (phone) | A walk started at lunch could finish after the next chapter began and hide him. Walks now report whether they finished, and stale ones do nothing |
| On phones the joystick and Use button sat on top of the dialogue box, so a tap could hit the wrong choice | Bot (phone) screenshot | Touch controls hide while a dialogue is open |
| CEO's Favorite came too easily, and it hid the Healthy Boundaries secret ending | Bot runs | Needs 3 CEO moments and decent reputation; Healthy Boundaries is checked first |
| On phones a single tap to skip the last line could also pick the choice that appeared under the finger | Bot (phone) | Choices ignore taps for the first 0.35 seconds |
| On phones the hidden objective pill still blocked taps on choices | Bot (phone) | It is now fully hidden while a dialogue is open |
| Ending buttons wrapped onto a second line and the card scrolled | Screenshot | Buttons in a 4 column grid (2 on phones) |
| Menu tagline hard to read over the office | Screenshot | Darker backdrop and a panel behind the tagline |

## Open issue

- In three earlier phone emulation runs the game clock stopped once (after the finance, emergency or report scene) while no dialogue was open. It did not happen again after the two tap fixes above, in the full phone run that followed. The cause was not confirmed, so it may come back.

## Not tested

- Real phones and tablets. Only Chromium device emulation.
- Safari, Firefox, Edge.
- Sound output (WebAudio runs, but nobody listened to it in a headless browser).
- Walking routes by hand through every door. The bot teleports.
- Play time with a real person. The 12 to 18 minute estimate comes from the amount of content and the in game clock, not from timing real players.
