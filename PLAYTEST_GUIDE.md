# 9 to 5: Office Survival: Playtest Guide

## Where to play

- **Game:** https://nine-to-five-office-survival.vercel.app/
- **Same game with Playtest Mode:** https://nine-to-five-office-survival.vercel.app/?playtest=1

No login, install or setup. Works in a current desktop browser (tested in Chromium). One full day takes about 12 to 18 minutes.

## Controls

| Action | Keyboard | Mouse |
| --- | --- | --- |
| Walk | WASD or arrow keys | Click the floor |
| Walk to your current goal | | Click the objective pill at the top of the screen |
| Talk to someone, use something | E, Space or Enter when the dark prompt appears | Click the person or thing (you walk there and use it), or click the prompt |
| Continue dialogue | E, Space or Enter | Click the dialogue box |
| Pick a dialogue choice | 1 to 4, or arrow keys and Enter | Click the choice |
| Task list | Tab | Clipboard button, top right |
| Pause, settings, restart, main menu | Esc | Pause button, top right |

When you are close enough to use something, a ring appears under it and a dark prompt shows its name, for example "E Clock in". If two things are in reach, the one for your current goal wins. If you press E with nothing in range, a message says so. If a click-walk cannot get there, a message says so too.

## What you are doing

You are a new Junior Associate at Paperclip & Partners. Survive one day from 8:30 AM to 5:00 PM. The current goal is always shown in the objective pill at the top, and a bouncing marker points at where to go (at the screen edge when it is off screen).

| Time | Chapter | Goal |
| --- | --- | --- |
| 8:30 | Clock In | Say hi to Sunny at reception, clock in, find your desk |
| 9:00 | Inbox | Sort your inbox at your desk (mini-game 1) |
| 10:00 | Finance | Talk to Mei, check invoices (mini-game 2), reconcile the bank (mini-game 3), print the summary |
| 11:30 | Meeting | Take a seat in the Meeting Room |
| 13:00 | Lunch | Free time. Eat, explore, talk to people. Be back at your desk by 2:00 PM |
| 14:00 | Emergency | One of four emergencies, chosen by how your morning went |
| 15:30 | Report | Present at the projector (mini-game 4) |
| 16:55 | Clock Out | Talk to Derek, then clock out at the time clock in Reception |

Four stats sit at the top right: Energy (yellow), Performance (blue), Reputation (red), Chaos (purple), each with its number. Every change shows as a short pop up message and the number pulses. The day ends on one of 12 endings, decided by your stats and choices.

## People and objects

- **People:** Sunny (HR, reception), Theo (intern, open office), Derek (manager), Mei (finance), Rosa (office gossip), Ms. Whitlock (CEO, appears sometimes). Walk up to them or click them to talk.
- **Objects with a prompt** include your desk, the time clock, the printer, the finance computer, the projector, the coffee counter, the fridge, the couch, the vending machine, the noticeboard, Derek's chair, the suggestion box and Theo's plant. What you can do changes by chapter.
- Random office events can interrupt free time. They open as dialogue; just answer.

## Mini-games

Each one opens with a short instruction card. Press Start (or Enter).

1. **Outlook Breakfast (inbox):** put each email in Urgent, Important, Normal or Spam / Suspicious. Click a bin, drag the email, or press 1 to 4. Some emails have a special button. 100 second timer; unsorted emails just count as missed.
2. **Invoice Chaos:** compare each invoice with the purchase order and the "Already paid" list, then stamp it. Click a stamp or press 1 to 5.
3. **Bank Reconciliation:** click a bank line, then the matching line in "Our books". Select a line with no partner and press Flag (or F).
4. **Presentation Disaster:** pick 3 metrics, put the slides in order, then present. During the talk, answer questions with 1 to 3 or a click, and when the projector dies, press the "Wiggle the cable" button 5 times (or Space) or talk without slides.

## The 12 endings (spoilers)

Endings are checked in this order and the first match wins.

| Ending | What gets you there |
| --- | --- |
| Startup Millionaire | Pick lottery number 13 at lunch, then tell Derek you are starting a company |
| Finance Jail | 3 money mistakes: fake or wrong invoices approved, petty cash, a made-up number, signing the audit form unread |
| The Resignation Letter | Tell Derek you quit at 5:00 |
| Healthy Boundaries (secret) | Leave at five, never take on the extra "real quick" work, performance 60+, energy 45+, and at least 2 of: push back on Derek's request, keep your lunch break ("Not yet. It's still lunch." at your desk), decline the "Sync about the sync" invite, skip the surprise team-building to finish work |
| CEO's Favorite | Impress Ms. Whitlock 3 times (for example "Paperclips?" in the meeting, sitting in Derek's chair at lunch after meeting her, a clear presentation) and reputation 50+ |
| Corporate Villain | 3 mean moves (spread Rosa's rumor, blame Theo, blame Rosa, "Full thunderstorm", blame Theo for the yogurt) and chaos 35+ |
| Circle Back Next Quarter (secret) | 4+ buzzwords in total, with at least 2 said out loud and at least 1 put into the presentation |
| Professional Napper | 2 naps (couch or falling asleep) |
| Corporate Machine | Stay late, after taking on the extra work or with low energy |
| Employee of the Month | Performance 68+, reputation 58+, and no more than 1 mean move |
| Fired on Monday | Performance under 35, reputation under 25, or chaos 85+ |
| The Eternal Intern | None of the above |

## Restart and reset

- **Restart the day:** Esc (or the Pause button), then "Restart the day", then confirm.
- **Main menu:** Esc, then "Save and quit to menu". Your day is saved and the title screen shows "Continue" with your name, the time and the chapter.
- **Play again after an ending:** Play the day again, on the ending screen.
- **Reset the endings collection:** title screen, Settings, "Endings collection", press Reset and then confirm.
- **Full reset:** clear this site's data in the browser, or use Playtest Mode below.

## Playtest Mode (for testers only)

Open the game with `?playtest=1`. A purple **Playtest** button appears at the bottom left (F8 also opens it). It is not shown in normal play. The panel can:

- Start any chapter with start stats, or keep the current stats and flags.
- Restart the current chapter from its beginning.
- Set the four stats to any value, or reset them.
- **Endings:** pick one of the 12 endings and either "Set up at Clock Out (play it)", which starts the last chapter with the right stats and flags and tells you what to answer Derek, or "Show this ending now", which goes straight to the summary and ending screen.
- Speed up the game clock (x1, x4, x10).
- Reset everything (save, endings found, settings), or leave Playtest Mode.

Every Playtest action reloads the page to start cleanly, so expect a one second reload.

## Known limitations

- Tested in Chromium only (desktop sizes, plus phone emulation). Not tested in Safari or Firefox, or on real phones.
- No music; short sound effects only. Sound starts after your first click or key press.
- One save slot. Saving happens between scenes, not in the middle of a dialogue or mini-game.
- Most chapters wait for you: when the clock reaches the chapter's limit it stops, and the clock card says "Waiting on you" until you finish the task. Lunch ends by itself at 2:00 PM, and an unsolved emergency ends by itself with a small penalty. The clock does not move during story scenes, dialogue, mini-games or the pause menu.
- Click-to-walk follows a simple path and can bump into furniture; if you stop short, click again or use the keys.
- English only.
