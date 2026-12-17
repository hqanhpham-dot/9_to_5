import type { Ctx } from '../game/core/ctx';
import type { GameState } from '../game/core/state';
import { SPOTS } from '../game/world/map';
import { perfFrom } from './story';

export type EmergencyId = 'theo_email' | 'missing_invoice' | 'printer_revolt' | 'real_quick';

/** The 2 PM emergency depends on how your morning went. */
export function pickEmergency(s: GameState): EmergencyId {
  if (s.has('replyAll')) return 'theo_email';
  const inv = s.result('invoice')?.score ?? 0;
  if (inv < 60 || s.has('approvedFake')) return 'missing_invoice';
  if (s.num('printerRage') >= 1 || s.stats.chaos >= 45) return 'printer_revolt';
  return 'real_quick';
}

export const EMERGENCY_INFO: Record<EmergencyId, { title: string; task: string; target?: string }> = {
  theo_email: { title: 'Theo emailed the client', task: 'Talk to Theo. He looks pale.', target: 'npc:theo' },
  missing_invoice: { title: 'Invoice #4471 is missing', task: 'Find invoice #4471. Ask around, then search.', target: 'npc:rosa' },
  printer_revolt: { title: 'The printer has turned', task: 'Deal with the printer', target: 'printer' },
  real_quick: { title: 'A "real quick" request', task: 'Derek needs you "real quick"', target: 'npc:derek' },
};

const INVOICE_SPOTS = ['fridge', 'bookshelf', 'couch'] as const;
const SPOT_HINT: Record<string, string> = {
  fridge: 'I saw Derek put a stack of papers in the fridge. He said "to keep them fresh." I didn\'t ask.',
  bookshelf: 'Derek was "filing" in his office this morning. He doesn\'t file. He hides.',
  couch: 'Mei fell asleep on the Good Couch at 6 AM. With paperwork. Check the cushions.',
};

export async function emergencyIntro(c: Ctx) {
  const s = c.state;
  const e = pickEmergency(s);
  s.set('emergency', e);
  if (e === 'missing_invoice') s.set('invoiceSpot', INVOICE_SPOTS[Math.floor(s.random() * INVOICE_SPOTS.length)]);
  const info = EMERGENCY_INFO[e];
  s.setTasks([{ id: 'emergency', label: info.task, target: info.target }]);
  c.sfx('bad');
  if (e === 'theo_email') {
    await c.walkNpc('theo', SPOTS.playerChair.x + 50, SPOTS.playerChair.y + 30);
    c.emote('theo', 'sweat');
    c.pose('theo', 'panic', 1600);
  } else if (e === 'missing_invoice') {
    c.chat('Mei', 'Invoice 4471 is gone. The auditor wants it at 3. Has anyone seen it.');
    c.chat('Rosa', 'i might know something 👀');
  } else if (e === 'printer_revolt') {
    c.setPrinter(true);
    c.chat('Theo', 'the printer is printing the word NO on every page');
    c.chat('Mei', 'It has been doing that to me for years.');
  } else {
    c.chat('Derek', '{name} got a sec? real quick');
  }
}

// ---------- Theo emailed the client ----------
export async function theoEmail(c: Ctx) {
  const s = c.state;
  await c.say('theo', 'So. Um. Remember the "Thanks" thread? Turns out the client was on it.', 'shock');
  await c.say('theo', 'And I replied with our internal price list. The one with the column called "what we\'d really accept."', 'shock');
  const i = await c.choose([
    { label: 'Okay. Breathe. Let\'s write a calm follow-up together.', hint: 'Costs energy' },
    { label: 'Tell Derek it was Theo.' },
    { label: 'Reply-all: "Please ignore the last email."' },
  ]);
  if (i === 0) {
    await c.say('theo', 'Okay. Okay. What do we say?');
    const j = await c.choose([
      { label: 'Short and honest: "Sent in error, please delete. Sorry!"' },
      { label: 'A four-paragraph apology with a quote from a philosopher' },
      { label: '"That was a test. You passed."' },
    ]);
    if (j === 0) {
      await c.say('narrator', 'The client replies: "No worries, deleted. Happens to us weekly." Theo almost faints with relief.');
      c.apply({ reputation: 7, performance: 5, energy: -8, minutes: 25, add: { helpedTheo: 1 } });
    } else if (j === 1) {
      await c.say('narrator', 'The client replies: "Are you okay?" Then: "Also, deleted." It worked. Sort of.');
      c.apply({ reputation: 5, energy: -10, minutes: 40, add: { helpedTheo: 1 } });
    } else {
      await c.say('narrator', 'The client replies: "Passed what?" Derek is now cc\'d. Nobody knows how.');
      c.apply({ reputation: 2, chaos: 8, minutes: 20, add: { helpedTheo: 1 } });
    }
    await c.say('theo', 'You\'re a legend. I\'m going to name my next plant after you.', 'happy');
  } else if (i === 1) {
    await c.walkNpc('derek', SPOTS.playerChair.x - 60, SPOTS.playerChair.y + 30);
    c.faceEachOther('derek');
    await c.say('derek', 'Thanks for flagging. Theo, my office. Bring your... feelings.');
    c.pose('theo', 'tired', 2000);
    c.apply({ reputation: -6, chaos: 4, performance: 2, set: { blamedTheo: true }, add: { villain: 1 } });
    await c.say('narrator', 'Theo walks to Derek\'s office very slowly. Greg the plant droops a little.');
    void c.walkNpc('derek', 300, 340);
    void c.walkNpc('theo', 330, 380);
  } else {
    s.inc('replyAllCount');
    c.sfx('chat');
    c.chat('Client', 'Ignore what?');
    c.chat('Client CEO', 'Wait, what did I miss? Forwarding to my team.');
    c.chat('Theo', 'oh no');
    if (s.chance(0.5)) {
      await c.walkNpc('whitlock', SPOTS.playerChair.x - 40, SPOTS.playerChair.y + 50);
      c.faceEachOther('whitlock');
      await c.say('whitlock', 'The client says this is the most fun they\'ve had all year. They want to renew. For three years.');
      await c.say('whitlock', 'I don\'t understand what you did, and I don\'t need to.', 'happy');
      c.apply({ chaos: 10, add: { ceoPoints: 1 }, set: { ceoMet: true } });
      void c.walkNpc('whitlock', 960, 1180).then(() => c.hideNpc('whitlock'));
    } else {
      await c.say('narrator', 'The thread grows to 212 replies. Legal opens a ticket. The ticket is titled "WHY."');
      c.apply({ chaos: 12, performance: -6 });
    }
  }
  s.set('emergencyResolved');
}

// ---------- Missing invoice ----------
export async function invoiceHint(c: Ctx, who: 'rosa' | 'mei' | 'theo') {
  const s = c.state;
  const spot = String(s.flag('invoiceSpot'));
  if (who === 'rosa') {
    await c.say('rosa', 'Okay. You didn\'t hear this from me.');
    await c.say('rosa', SPOT_HINT[spot]);
    s.set('invoiceHint');
  } else if (who === 'mei') {
    await c.say('mei', 'Invoice 4471. Check the obvious places. Then check the stupid places. It\'s always the stupid places.', 'tired');
  } else {
    await c.say('theo', 'Was it yellow? I may have used a yellow thing as a coaster. No wait, that was a coaster.');
  }
}

export async function searchSpot(c: Ctx, spot: string) {
  const s = c.state;
  const real = String(s.flag('invoiceSpot'));
  if (spot === real) {
    c.sfx('chime');
    const where: Record<string, string> = {
      fridge: 'Behind the yogurt, in a sandwich bag: invoice #4471. It\'s cold. Why is it cold.',
      bookshelf: 'Inside "Synergy for Beginners" you find invoice #4471, used as a bookmark on page 2.',
      couch: 'Between two cushions: invoice #4471, a pen, and four coins. You keep the coins. Finders fee.',
    };
    await c.say('narrator', where[spot]);
    await c.say('mei', 'You found it. Before three. I\'m writing your name on my whiteboard of people who are useful.', 'happy');
    c.apply({ performance: 8, reputation: 4, minutes: 5 });
    s.set('emergencyResolved');
    return;
  }
  const misses: Record<string, string> = {
    fridge: 'The fridge has yogurt, regret, and Derek\'s tub. No invoice.',
    bookshelf: 'Books. "Synergy for Beginners," "Synergy for Experts," and a binder called "Q3 Vibes." No invoice.',
    couch: 'Cushions, crumbs, a single sock. No invoice. Whose sock?',
    filing: 'Folders: 2017, 2017 (2), 2017 FINAL, 2017 FINAL USE THIS ONE. No 4471.',
    printer: 'The printer tray holds one page: a printed photo of a cat. Who prints a cat? No invoice.',
  };
  await c.say('narrator', misses[spot] ?? 'Nothing here.');
  c.apply({ minutes: 10, energy: -2 });
  s.inc('searches');
}

// ---------- Printer revolt ----------
export async function printerRevolt(c: Ctx) {
  const s = c.state;
  c.sfx('printer_angry');
  c.shake(0.006);
  await c.say('narrator', 'The printer is printing NO on every page. There are 300 pages. It has used the good paper.');
  const i = await c.choose([
    { label: 'Read the manual', hint: 'Slow, reliable' },
    { label: 'Unplug it' },
    { label: 'Give it a pep talk' },
  ]);
  if (i === 0) {
    await c.say('narrator', 'Page one of the manual says: "Have you tried being nicer to it?" Page two is just a drawing of a sad goose.');
    await c.say('narrator', 'You follow the reset steps. The printer purrs. It prints a single page: "FINE."');
    c.apply({ performance: 5, minutes: 25, energy: -4 });
  } else if (i === 1) {
    await c.say('narrator', 'Silence. Then, from somewhere in the building, a fax machine starts up. You don\'t own a fax machine.');
    c.apply({ chaos: 5, performance: 2, minutes: 5 });
  } else {
    await c.say('player', 'Hey. Buddy. I know it\'s been a long day. For both of us.');
    if (s.stats.chaos >= 45 || s.has('printerSuggestion')) {
      await c.say('narrator', 'The printer stops. It prints one page: THANK YOU. Theo starts a slow clap.');
      c.apply({ reputation: 6, performance: 3, minutes: 10 });
    } else {
      await c.say('narrator', 'The printer prints MAYBE. Then it works. Progress.');
      c.apply({ reputation: 3, minutes: 15 });
    }
  }
  s.set('printerRage', 0);
  c.setPrinter(false);
  c.chat('Mei', 'The printer is working. Nobody touch it. Nobody breathe near it.');
  s.set('emergencyResolved');
}

// ---------- Real quick ----------
export async function realQuick(c: Ctx) {
  const s = c.state;
  await c.say('derek', 'Hey! So. The client wants last quarter\'s numbers. Real quick. Ten minutes. Maybe ninety.');
  await c.say('derek', 'And I still need the four o\'clock report. Obviously.');
  const i = await c.choose([
    { label: 'Sure, I\'ll do both.', hint: 'Big energy cost' },
    { label: 'I can, if the report moves to tomorrow morning.' },
    { label: 'Is this actually urgent, or Derek-urgent?' },
  ]);
  if (i === 0) {
    await c.fade(() => c.apply({ energy: -14, performance: 7, minutes: 60, add: { acceptedRealQuick: 1 } }));
    await c.say('derek', 'Legend. Absolute legend. I\'ll mention this in your review. Which is in eleven months.', 'happy');
  } else if (i === 1) {
    await c.say('derek', 'Oh. Trade-offs. Okay. That\'s... actually fair. Do the client thing. Report can be short.');
    c.apply({ performance: 4, reputation: 2, minutes: 40, energy: -6, add: { declinedRealQuick: 1 } });
  } else {
    await c.say('derek', 'Ha. Derek-urgent. It can wait until Thursday.', 'happy');
    await c.say('derek', 'Don\'t tell anyone I said that.');
    c.apply({ chaos: 3, reputation: 1, add: { declinedRealQuick: 1 } });
  }
  s.set('emergencyResolved');
}

export async function emergencyTimeout(c: Ctx) {
  const s = c.state;
  const e = s.flag('emergency');
  if (e === 'missing_invoice') {
    await c.say('mei', 'Found it myself. In the last place anyone would look. I\'ll be invoicing you for my time.', 'tired');
    c.apply({ performance: -5, reputation: -2 });
  } else if (e === 'theo_email') {
    await c.say('narrator', 'Theo handles the client email alone. It ends with "Kind regards, Theo (Intern) (Sorry)."');
    c.apply({ reputation: -3 });
  } else if (e === 'printer_revolt') {
    await c.say('narrator', 'The printer runs out of paper and goes quiet. Nobody fixed it. It simply won.');
    c.apply({ chaos: 4 });
  } else {
    await c.say('derek', 'Don\'t worry about the client thing. I did it. It took me ninety minutes. Real quick.');
    c.apply({ reputation: -3 });
  }
  s.set('emergencyResolved');
}

// ---------- 3:30 Report ----------
export async function presentReport(c: Ctx) {
  const s = c.state;
  await c.walkPlayer(SPOTS.projectorFront.x, SPOTS.projectorFront.y);
  c.placePlayer(SPOTS.projectorFront.x, SPOTS.projectorFront.y, 'up');
  await c.say('derek', 'The stage is yours! Ms. Whitlock might pop in. No pressure. Some pressure.', 'happy');
  if (s.has('reportDelayed')) await c.say('derek', 'Also, I never got that printed summary. We\'ll... circle back.', 'sad');
  const r = await c.minigame('presentation');
  c.apply({ performance: perfFrom(r, 4), reputation: Math.round((r.score - 50) / 6), energy: -8 });
  if (r.flags?.madeUpNumber) s.inc('fraud');
  if (r.flags?.corporate) { s.inc('corporateSpeak', Number(r.flags.corporate)); s.inc('deckBuzzwords', Number(r.flags.corporate)); }
  if (r.flags?.perMyLastEmail) s.inc('perMyLastEmail');
  if (r.score >= 75) {
    c.pose('derek', 'cheer', 1500);
    await c.say('derek', 'That was... clear? I understood all of it. Is that allowed?', 'happy');
  } else if (r.score >= 45) {
    await c.say('derek', 'Good stuff. Let\'s get a v2. And a v3. You know how it is.');
  } else {
    await c.say('derek', 'Okay! So! Bold choices. We\'ll workshop it. For a few weeks.', 'sad');
  }
  if (s.has('ceoMet')) {
    if (r.score >= 70) {
      await c.say('whitlock', 'I understood every slide. That has never happened in this room.', 'happy');
      c.apply({ add: { ceoPoints: 1 } });
    } else {
      await c.say('whitlock', 'Interesting. I\'m going to think about that chart for the rest of my life.');
    }
  }
  s.completeTask('present');
}

export async function lotteryDraw(c: Ctx) {
  const s = c.state;
  const t = s.flag('lotteryTicket');
  if (t === undefined || s.has('lotteryDone')) return;
  s.set('lotteryDone');
  c.chat('Sunny', 'LOTTERY TIME! The winning number is... 13!');
  if (t === 13) {
    s.set('lotteryWon');
    c.sfx('fanfare');
    c.pose('player', 'cheer', 1600);
    await c.say('sunny', 'Wait. There are two names next to 13. Mine and... {name}?!', 'shock');
    await c.say('sunny', 'The savings jar has been growing since 1987. Your half is... forty thousand dollars?!', 'shock');
    await c.say('narrator', 'Rosa\'s rumor was right. The coffee machine knew. The coffee machine always knows.');
  } else {
    c.chat('Sunny', 'Congrats to me, again!! Better luck next year everyone 💛');
  }
}

// ---------- 4:55 Clock out ----------
export async function finalTalk(c: Ctx) {
  const s = c.state;
  await c.say('derek', 'Hey, before you head out. Could you stay and redo slide three? Real quick.');
  await c.say('derek', 'Just make the blue more... corporate. You know the blue.');
  const opts = [
    { label: 'I\'m heading out at five. I\'ll do it first thing tomorrow.' },
    { label: 'Sure. I\'ll stay.', hint: 'Late night' },
    { label: 'Actually, Derek... I quit.' },
  ];
  if (s.has('lotteryWon')) opts.push({ label: 'I just won the office lottery. I\'m starting a company.' });
  const i = await c.choose(opts);
  if (i === 0) {
    s.set('leftOnTime');
    if (s.stats.performance >= 55) await c.say('derek', 'You know what? Fair. You earned it. Go. Before I think of something.', 'happy');
    else { await c.say('derek', 'Oh. Okay. Sure. Tomorrow. Tomorrow is also a day.', 'sad'); c.apply({ reputation: -2 }); }
  } else if (i === 1) {
    s.set('stayedLate');
    await c.say('derek', 'Legend. I\'ll be here too. Spiritually. I\'m going home.', 'happy');
    await c.fade(() => c.apply({ energy: -25, performance: 4 }));
  } else if (i === 2) {
    s.set('resigned');
    c.pose('derek', 'panic', 1500);
    await c.say('derek', 'You... what? On day one? Is it the blue? We can change the blue.', 'shock');
    await c.say('player', 'It\'s not the blue, Derek.');
  } else {
    s.set('startup');
    await c.say('derek', 'A company? Doing what?', 'shock');
    await c.say('player', 'An app that tells you if a meeting could have been an email.');
    await c.say('derek', '...Can I invest?');
  }
  s.completeTask('final_talk');
  s.set('finalTalkDone');
  s.setTasks([{ id: 'clockout', label: s.has('resigned') ? 'Hand in your badge at the time clock' : 'Clock out at reception', target: 'clock_machine' }]);
}

export async function farewell(c: Ctx) {
  const s = c.state;
  if (s.num('helpedTheo') >= 2) await c.say('theo', 'Bye! Thanks for today. Greg says bye too. He\'s a plant, so he says it quietly.', 'happy');
  else if (s.has('teamBuilding')) await c.say('sunny', 'Bye, superstar! Same time tomorrow! Unless you\'re sick. Then rest! But also come in!', 'happy');
  else if ((s.result('recon')?.score ?? 0) >= 70) await c.say('mei', 'Good work today. Don\'t tell anyone I said that. I have a reputation.', 'happy');
  else if (s.has('gossipSpread')) await c.say('rosa', 'Bye! Text me everything. I mean everything.', 'happy');
  else await c.say('rosa', 'First day done! Most people cry by now. You only look like you might.');
}
