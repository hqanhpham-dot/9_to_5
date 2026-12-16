import type { NpcId } from '../types';
import type { Ctx } from '../game/core/ctx';
import type { GameState } from '../game/core/state';
import { formatClock } from '../game/core/state';
import * as A from './afternoon';
import * as L from './lunch';
import * as S from './story';
import { meiLunchTip, smallTalk, theoLunch } from './talk';

export interface Interaction {
  /** Prompt text, or null when this thing can't be used right now. */
  label: (s: GameState) => string | null;
  run: (c: Ctx) => Promise<void>;
}

const is = (s: GameState, ch: string) => s.chapter === ch;
const emergency = (s: GameState) => (s.chapter === 'emergency' && !s.has('emergencyResolved') ? String(s.flag('emergency')) : '');
const searching = (s: GameState) => emergency(s) === 'missing_invoice';

async function coffee(c: Ctx) {
  const s = c.state;
  const n = s.inc('coffee');
  c.sfx('coffee');
  const lines = [
    'Hot, bitter, and labeled "Premium Roast." One of those is true. A sticker on the side says BREWMASTER 13.',
    'The machine hums approvingly. You\'re a regular now.',
    'Third cup. Your hands have started typing on their own. You are not typing.',
    'The machine\'s screen flashes: ARE YOU OKAY?',
    'It\'s soup. The coffee machine served you tomato soup. You drink it. You don\'t ask questions.',
  ];
  if (n > 5) {
    await c.say('narrator', 'The machine is out of order. A note in Mei\'s handwriting says: "You know what you did."');
    return;
  }
  await c.say('narrator', lines[n - 1]);
  if (n === 5) { s.set('soup'); c.apply({ energy: 10, minutes: 5 }); return; }
  c.apply({ energy: n >= 3 ? 5 : 9, chaos: n >= 3 ? 3 : 0, minutes: 5 });
  if (n === 3) { s.set('jittery', s.minutes + 40); c.toast('You feel fast. Very fast.', 'info'); }
}

async function water(c: Ctx) {
  const n = c.state.inc('water');
  const lines = [
    'You hydrate. Your body thanks you in a language you don\'t speak.',
    'More water. You feel like a plant that\'s finally been remembered.',
    'The water cooler gurgles. It\'s the most honest conversation you\'ve had all day.',
  ];
  await c.say('narrator', lines[(n - 1) % lines.length]);
  if (n <= 4) c.apply({ energy: 3, chaos: -1, minutes: 2 });
}

async function printerIdle(c: Ctx) {
  const s = c.state;
  if (searching(s)) return A.searchSpot(c, 'printer');
  const n = s.inc('printerPokes');
  const lines = [
    'The printer is asleep. It\'s pretending to be asleep.',
    'A tiny screen reads: "TONER LOW. MORALE LOWER."',
    'It prints a page that just says "WHY." You didn\'t send anything.',
  ];
  await c.say('narrator', lines[Math.min(n - 1, lines.length - 1)]);
}

async function deskIdle(c: Ctx) {
  const s = c.state;
  await c.say('narrator', 'Your desk. The duck on your monitor nods at everything. Great management material.');
  const i = await c.choose([
    { label: 'Check email' },
    { label: 'Poke the duck' },
    { label: 'Leave it' },
  ]);
  if (i === 0) {
    const n = s.inc('emailChecks');
    if (n === 1) await c.say('narrator', 'One new email from Derek. Subject: "Per my last email." There is no last email.');
    else await c.say('narrator', 'Inbox: 3 new. All from Sunny. All titled "FUN!!!"');
    c.apply({ minutes: 5 });
  } else if (i === 1) {
    c.sfx('pop');
    await c.say('narrator', 'The duck nods. You feel heard.');
    c.apply({ energy: 1 });
  }
}

const npc = (id: NpcId): Interaction => ({
  label: (s) => {
    if (id === 'whitlock') return 'Talk to Ms. Whitlock';
    if (is(s, 'clockin') && id === 'sunny' && !s.taskDone('greet')) return 'Say hi to Sunny';
    return `Talk to ${id === 'derek' ? 'Derek' : id[0].toUpperCase() + id.slice(1)}`;
  },
  run: async (c) => {
    const s = c.state;
    if (id === 'sunny' && is(s, 'clockin') && !s.taskDone('greet')) return S.greetSunny(c);
    if (id === 'mei' && is(s, 'finance') && !s.taskDone('invoices')) return S.meiInvoices(c);
    if (id === 'mei' && is(s, 'finance') && !s.taskDone('recon')) { await c.say('mei', 'The bank reconciliation. Computer at the next desk. Go on. It doesn\'t bite. It just disappoints.'); return; }
    if (id === 'theo' && emergency(s) === 'theo_email') return A.theoEmail(c);
    if (id === 'derek' && emergency(s) === 'real_quick') return A.realQuick(c);
    if (searching(s) && (id === 'rosa' || id === 'mei' || id === 'theo')) return A.invoiceHint(c, id);
    if (id === 'derek' && is(s, 'clockout') && !s.has('finalTalkDone')) return A.finalTalk(c);
    if (is(s, 'lunch')) {
      if (id === 'rosa') return L.rosaGossip(c);
      if (id === 'mei' && !s.has('meiTip')) return meiLunchTip(c);
      if (id === 'theo') { await theoLunch(c); return; }
      if (id === 'sunny') return L.trustFall(c);
    }
    if (is(s, 'meeting') && id !== 'whitlock') { await c.say(id, id === 'rosa' ? 'Sit down, it\'s starting. It\'s been starting for ten minutes.' : 'Grab a seat. Any seat. Not that one. That one\'s Derek\'s.'); return; }
    await smallTalk(c, id);
  },
});

export const INTERACTIONS: Record<string, Interaction> = {
  'npc:derek': npc('derek'),
  'npc:mei': npc('mei'),
  'npc:sunny': npc('sunny'),
  'npc:theo': npc('theo'),
  'npc:rosa': npc('rosa'),
  'npc:whitlock': npc('whitlock'),

  player_desk: {
    label: (s) => (is(s, 'inbox') ? 'Sort your inbox' : is(s, 'clockin') ? 'Sit at your desk' : 'Use your desk'),
    run: async (c) => {
      const s = c.state;
      if (is(s, 'clockin')) {
        if (!s.has('clockedIn')) {
          await c.say('narrator', 'You can\'t start working yet. You haven\'t clocked in. Those are the rules. Sunny made them.');
          return;
        }
        return S.firstDesk(c);
      }
      if (is(s, 'inbox')) return S.inboxAtDesk(c);
      if (is(s, 'lunch')) return L.lunchDesk(c);
      return deskIdle(c);
    },
  },
  clock_machine: {
    label: (s) => (is(s, 'clockout') && s.has('finalTalkDone') ? 'Clock out' : is(s, 'clockin') && !s.has('clockedIn') ? 'Clock in' : 'Time clock'),
    run: async (c) => {
      const s = c.state;
      if (is(s, 'clockin') && !s.has('clockedIn')) return S.clockIn(c);
      if (is(s, 'clockout') && s.has('finalTalkDone')) {
        await A.farewell(c);
        c.sfx('ding');
        await c.say('narrator', s.has('stayedLate') ? 'You clock out at 8:40 PM. The machine prints a receipt: "WHY ARE YOU STILL HERE."' : 'You clock out. The machine prints a receipt: "SEE YOU TOMORROW. PROBABLY."');
        s.completeTask('clockout');
        s.set('dayOver');
        return;
      }
      if (is(s, 'clockout')) { await c.say('narrator', 'Not yet. Derek is hovering near your desk. He has That Look.'); return; }
      await c.say('narrator', 'You\'re clocked in. The machine remembers. The machine always remembers.');
    },
  },
  printer: {
    label: (s) => (is(s, 'finance') && s.taskDone('recon') && !s.taskDone('print') ? 'Print the summary' : emergency(s) === 'printer_revolt' ? 'Deal with the printer' : searching(s) ? 'Search the printer tray' : 'Printer'),
    run: async (c) => {
      const s = c.state;
      if (is(s, 'finance') && s.taskDone('recon') && !s.taskDone('print')) return S.printSummary(c);
      if (is(s, 'finance') && !s.taskDone('recon')) { await c.say('narrator', 'Nothing to print yet. The printer seems relieved.'); return; }
      if (emergency(s) === 'printer_revolt') return A.printerRevolt(c);
      return printerIdle(c);
    },
  },
  recon_desk: {
    label: (s) => (is(s, 'finance') && s.taskDone('invoices') && !s.taskDone('recon') ? 'Reconcile the bank' : 'Finance computer'),
    run: async (c) => {
      const s = c.state;
      if (is(s, 'finance') && s.taskDone('invoices') && !s.taskDone('recon')) return S.recon(c);
      if (is(s, 'finance') && !s.taskDone('invoices')) { await c.say('narrator', 'A sticky note on the screen says: "Talk to Mei first. Signed, Mei."'); return; }
      await c.say('narrator', 'Mei\'s spare computer. The wallpaper is a spreadsheet. It\'s a nice spreadsheet.');
    },
  },
  meeting_table: {
    label: (s) => (is(s, 'meeting') ? 'Take a seat' : null),
    run: async (c) => S.meeting(c),
  },
  projector: {
    label: (s) => (is(s, 'report') && !s.taskDone('present') ? 'Start your presentation' : 'Projector'),
    run: async (c) => {
      const s = c.state;
      if (is(s, 'report') && !s.taskDone('present')) return A.presentReport(c);
      await c.say('narrator', 'The projector is warm. It\'s always warm. Nobody has ever turned it off.');
    },
  },
  counter: { label: () => 'Make coffee', run: coffee },
  water: { label: () => 'Drink water', run: water },
  fridge: { label: (s) => (searching(s) ? 'Search the fridge' : is(s, 'lunch') ? 'Get lunch' : 'Open the fridge'), run: async (c) => (searching(c.state) ? A.searchSpot(c, 'fridge') : L.fridge(c)) },
  couch: { label: (s) => (searching(s) ? 'Search the couch' : 'The Good Couch'), run: async (c) => (searching(c.state) ? A.searchSpot(c, 'couch') : L.couch(c)) },
  vending: { label: () => 'Vending machine', run: L.vending },
  noticeboard: { label: () => 'Read the noticeboard', run: L.noticeboard },
  boss_chair: { label: (s) => (is(s, 'lunch') ? "Derek's chair" : null), run: L.bossChair },
  suggestion_box: { label: () => 'Suggestion box', run: L.suggestionBox },
  theo_plant: { label: () => "Theo's plant", run: L.plantTheo },
  bookshelf: {
    label: (s) => (searching(s) ? 'Search the bookshelf' : 'Bookshelf'),
    run: async (c) => {
      if (searching(c.state)) return A.searchSpot(c, 'bookshelf');
      await c.say('narrator', 'Books: "Synergy for Beginners," "Synergy for Experts," and a binder labeled "Q3 Vibes."');
    },
  },
  filing: {
    label: (s) => (searching(s) ? 'Search the filing cabinet' : 'Filing cabinet'),
    run: async (c) => {
      if (searching(c.state)) return A.searchSpot(c, 'filing');
      await c.say('narrator', 'Folders: 2017, 2017 (2), 2017 FINAL, 2017 FINAL USE THIS ONE. Nobody has opened 2018.');
    },
  },
  whiteboard: {
    label: () => 'Whiteboard',
    run: async (c) => { await c.say('narrator', 'Someone wrote DO NOT ERASE in 2021. Nobody has erased it. Nobody knows what it\'s protecting.'); },
  },
  office_clock: {
    label: () => 'Office clock',
    run: async (c) => {
      const n = c.state.inc('clockStares');
      await c.say('narrator', n === 1 ? `It's ${formatClock(c.state.minutes)}. The second hand is trying its best.` : n === 2 ? 'Watching the clock does not make it move faster. You checked.' : 'The clock stares back. You blink first.');
    },
  },
  meeting_clock: {
    label: () => 'Meeting room clock',
    run: async (c) => { await c.say('narrator', 'This clock runs on meeting time. Each minute lasts about four.'); },
  },
  safe: {
    label: () => 'Petty cash box',
    run: async (c) => {
      const s = c.state;
      if (s.has('pettyCash')) { await c.say('narrator', 'The petty cash box is one twenty lighter. It knows. Everyone will know.'); return; }
      await c.say('narrator', 'PETTY CASH. The lid is open. There\'s a twenty on top, just sitting there.');
      const i = await c.choose([{ label: 'Take it "for snacks"' }, { label: 'Close the lid' }]);
      if (i === 0) {
        s.set('pettyCash');
        s.inc('fraud');
        c.apply({ chaos: 6, energy: 3 });
        await c.say('narrator', 'You take the twenty. A small voice in your head whispers "audit."');
      } else {
        c.apply({ reputation: 1 });
        await c.say('narrator', 'You close the lid. Mei, across the room, nods once without looking up.');
      }
    },
  },
  logo: {
    label: () => 'Company sign',
    run: async (c) => { await c.say('narrator', 'PAPERCLIP & PARTNERS. "Holding it all together since 1987." Barely, but still.'); },
  },
};
