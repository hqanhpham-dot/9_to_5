import type { MinigameResult } from '../types';
import type { Ctx } from '../game/core/ctx';
import { SPOTS } from '../game/world/map';

/** Performance change from a mini-game score (0-100). */
export const perfFrom = (r: MinigameResult, scale = 5) => Math.round((r.score - 50) / scale);

async function sitAtDesk(c: Ctx) {
  await c.walkPlayer(SPOTS.playerChair.x, SPOTS.playerChair.y);
  c.placePlayer(SPOTS.playerChair.x, SPOTS.playerChair.y, 'up');
  c.pose('player', 'type', 0);
}

// ------------------------------------------------------------------ 8:30
export async function greetSunny(c: Ctx) {
  const s = c.state;
  await c.say('sunny', 'You must be {name}! Welcome, welcome! I\'m Sunny. Head of People and Vibes.', 'happy');
  await c.say('sunny', 'Here\'s your badge. It opens every door except the good printer.');
  await c.say('sunny', 'Quick culture check! How are we feeling about today?');
  const i = await c.choose([
    { label: 'Excited! Let\'s do this.' },
    { label: 'Nervous, honestly.' },
    { label: 'Is there coffee?' },
  ]);
  if (i === 0) {
    await c.say('sunny', 'Love that energy! Hold on to it with both hands.', 'happy');
    c.apply({ reputation: 3 });
  } else if (i === 1) {
    await c.say('sunny', 'Love that honesty. Honesty is one of our seven core values. Or nine. We\'re reviewing.');
    c.apply({ reputation: 2, energy: 2 });
  } else {
    await c.say('sunny', 'Pantry, west side. Don\'t drink anything with Derek\'s name on it. He counts.');
    s.set('askedCoffee');
  }
  await c.say('sunny', 'Clock in at the time clock, then find your desk in the Open Office. Theo will show you around!');
  c.emote('sunny', 'heart');
  s.set('met_sunny');
  s.completeTask('greet');
}

export async function clockIn(c: Ctx) {
  c.sfx('printer');
  await c.say('narrator', 'You punch in. The machine prints a tiny receipt that says GOOD LUCK.');
  await c.say('narrator', 'Ominous. You keep it anyway.');
  c.state.completeTask('clockin');
  c.state.set('clockedIn');
  c.apply({ minutes: 4 });
}

export async function firstDesk(c: Ctx) {
  const s = c.state;
  await sitAtDesk(c);
  await c.say('narrator', 'Your desk. Your chair. Your sticky notes. Wait, those aren\'t yours.');
  await c.walkNpc('theo', SPOTS.playerChair.x + 60, SPOTS.playerChair.y + 10);
  c.faceEachOther('theo');
  c.pose('player', 'stand', 0);
  await c.say('theo', 'Oh hey! You\'re the new junior? I\'m Theo. Intern. Week two. Basically a veteran.', 'happy');
  await c.say('theo', 'Tip one: if the printer makes a noise like a sad goose, walk away. Don\'t look back.');
  const i = await c.choose([
    { label: 'Thanks, Theo. Noted.' },
    { label: 'What noise does it make when it\'s happy?' },
  ]);
  if (i === 1) await c.say('theo', 'Nobody knows. Nobody has ever heard it.', 'shock');
  else await c.say('theo', 'No problem! I\'m right next to you. Very next to you. Like, one desk.');
  s.set('met_theo');
  c.apply({ reputation: 2 });
  await c.walkNpc('derek', SPOTS.playerChair.x - 64, SPOTS.playerChair.y + 30);
  c.faceEachOther('derek');
  await c.say('derek', 'There they are! Derek. Your manager. Great energy already. Really great.', 'happy');
  await c.say('derek', 'So, small thing. Your inbox has been filling up since we made your account.');
  await c.say('derek', 'On Friday. Can you get it under control? Quick task. Let\'s align after.');
  const j = await c.choose([
    { label: 'On it.' },
    { label: 'What does "align" mean, exactly?' },
    { label: 'Let\'s circle back on that.', hint: 'Speak his language' },
  ]);
  if (j === 0) { await c.say('derek', 'Love it. Love a doer.'); c.apply({ reputation: 2 }); }
  else if (j === 1) { await c.say('derek', 'Great question. It means we... align. You\'ll feel it.', 'shock'); c.apply({ performance: 2 }); }
  else { await c.say('derek', 'Ha! Oh, you\'re going to fit right in.', 'happy'); c.apply({ add: { corporateSpeak: 1 }, reputation: 1 }); }
  s.set('met_derek');
  void c.walkNpc('theo', 1060, 800);
  s.completeTask('desk');
}

// ------------------------------------------------------------------ 9:00
export async function theoQuickQuestion(c: Ctx) {
  const s = c.state;
  await c.walkNpc('theo', SPOTS.playerChair.x + 56, SPOTS.playerChair.y + 8);
  c.faceEachOther('theo');
  await c.say('theo', 'Quick question! How do you unsend an email? Asking for a friend.');
  await c.say('theo', 'The friend is me. I sent "love you, bye" to the whole Finance team.', 'shock');
  const i = await c.choose([
    { label: 'Help Theo write a quick "wrong chat, sorry!" note', hint: 'Takes a few minutes' },
    { label: '"Not now, Theo. Inbox emergency."' },
    { label: '"Per my last email..."' },
  ]);
  if (i === 0) {
    c.apply({ energy: -4, reputation: 5, minutes: 10, add: { helpedTheo: 1 } });
    await c.say('theo', 'Mei replied "ok." with a full stop. Is that good? I think that\'s good. Thank you!', 'happy');
  } else if (i === 1) {
    c.apply({ reputation: -2 });
    await c.say('theo', 'Totally. Yeah. I\'ll just... live with it.', 'sad');
  } else {
    c.apply({ chaos: 5, add: { perMyLastEmail: 1 } });
    await c.say('theo', 'We\'ve never emailed.', 'shock');
    await c.say('player', 'Exactly.');
    await c.say('theo', 'I don\'t understand, but I respect it.');
  }
  s.set('theoAsked');
  void c.walkNpc('theo', 1060, 800);
}

export async function inboxAtDesk(c: Ctx) {
  const s = c.state;
  await sitAtDesk(c);
  if (!s.has('theoAsked')) await theoQuickQuestion(c);
  c.pose('player', 'type', 0);
  const r = await c.minigame('inbox');
  c.pose('player', 'stand', 0);
  c.apply({ performance: perfFrom(r), energy: -6 });
  if (r.flags?.replyAll) {
    s.set('replyAll');
    c.apply({ chaos: 8 });
    c.chat('Accounts', 'Thanks!');
    c.chat('Legal', 'Please remove me from this thread');
    c.chat('Unknown', 'Who is everyone? Why am I here?');
    c.sfx('chat');
  }
  if (r.flags?.clickedPhish) {
    s.set('clickedPhish');
    c.apply({ chaos: 6 });
  }
  await c.walkNpc('derek', SPOTS.playerChair.x - 64, SPOTS.playerChair.y + 30);
  c.faceEachOther('derek');
  if (s.has('replyAll')) {
    await c.say('derek', 'So. Did someone reply-all to the "Thanks" thread? I got forty notifications in the elevator.', 'shock');
    await c.say('derek', 'Bold move. Let\'s not make it a habit. Or a brand.');
  }
  if (r.score >= 80) {
    await c.say('derek', 'Inbox zero on day one? Okay! I\'m telling people about you.', 'happy');
    c.apply({ reputation: 4 });
  } else if (r.score >= 50) {
    await c.say('derek', 'Inbox is looking... like an inbox. Solid. Progress over perfection.');
  } else {
    await c.say('derek', 'I see the inbox has a few... surprises still in it. That\'s fine. We\'re a family.', 'sad');
    c.apply({ reputation: -2 });
  }
  s.completeTask('inbox');
}

// ------------------------------------------------------------------ 10:00
export async function meiInvoices(c: Ctx) {
  const s = c.state;
  if (!s.has('met_mei')) {
    await c.say('mei', 'You\'re the new one. Good. I\'m Mei. I\'ve done thirty-one month-end closes.', 'tired');
    await c.say('mei', 'I\'m fine.', 'tired');
    s.set('met_mei');
  }
  await c.say('mei', 'Invoices. Match each one to its purchase order. If something\'s off, reject it and say why.');
  await c.say('mei', 'If it looks like a lunch menu, that\'s because it is one. Reject it.');
  const r = await c.minigame('invoice');
  c.apply({ performance: perfFrom(r), energy: -6 });
  if (r.flags?.approvedFake) { s.inc('fraud'); s.set('approvedFake'); }
  if (r.flags?.approvedMenu) { s.inc('fraud'); s.set('approvedMenu'); }
  if (r.score >= 80) {
    await c.say('mei', 'Huh. You actually read them. Nobody reads them.', 'happy');
    c.apply({ reputation: 4 });
  } else if (r.score >= 50) {
    await c.say('mei', 'Mostly right. I\'ll fix the rest. I always fix the rest.', 'tired');
  } else {
    await c.say('mei', 'Okay. I\'ll redo these. You can help with the bank instead. It can\'t get worse.', 'tired');
    c.apply({ reputation: -2 });
  }
  await c.say('mei', 'Next: the bank reconciliation. Use the computer at the next desk. Make the bank and our books agree.');
  s.completeTask('invoices');
}

export async function recon(c: Ctx) {
  const s = c.state;
  await c.walkPlayer(SPOTS.reconChair.x, SPOTS.reconChair.y);
  c.placePlayer(SPOTS.reconChair.x, SPOTS.reconChair.y, 'up');
  c.pose('player', 'type', 0);
  const r = await c.minigame('recon');
  c.pose('player', 'stand', 0);
  c.apply({ performance: perfFrom(r), energy: -6 });
  if (r.flags?.missedDuplicate) s.set('missedDuplicate');
  if (r.flags?.matchedHelp) { s.inc('fraud'); }
  if (r.score >= 80) await c.say('mei', 'The bank and the books agree. First time this year. I might cry. Later. Not at work.', 'happy');
  else if (r.score >= 50) await c.say('mei', 'Close enough that the auditors will only sigh. Good.');
  else await c.say('mei', 'The numbers disagree more than before. That\'s almost impressive.', 'tired');
  await c.say('mei', 'Print the summary for Derek. Printer\'s by the window. Be gentle with it. It remembers.');
  s.completeTask('recon');
}

export async function printSummary(c: Ctx) {
  const s = c.state;
  const rage = s.num('printerRage');
  const jams = s.chance(s.stats.chaos >= 30 ? 0.85 : 0.6) || rage > 0;
  if (!jams) {
    c.sfx('printer');
    await c.say('narrator', 'The printer whirs, thinks about it, and prints your summary. Warm. Perfect. Suspicious.');
    c.apply({ performance: 2, minutes: 5 });
    s.completeTask('print');
    return;
  }
  c.setPrinter(true);
  c.sfx('printer_angry');
  c.shake(0.004);
  await c.say('narrator', 'PAPER JAM IN TRAY 4.');
  await c.say('narrator', 'The printer has three trays.');
  const i = await c.choose([
    { label: 'Open every panel and look for the paper', hint: 'Slow but safe' },
    { label: 'Hit it. Firmly, but politely.', hint: 'Fast. Risky.' },
    { label: 'Ask Theo. He\'s been here two weeks.' },
  ]);
  if (i === 0) {
    c.apply({ minutes: 20, energy: -4, performance: 2 });
    await c.say('narrator', 'Behind panel C you find the paper, a pen, and a photo of a printer that looks happier than this one.');
    c.setPrinter(false);
    c.sfx('printer');
    await c.say('narrator', 'Your summary prints. A little late, but it\'s out.');
  } else if (i === 1) {
    s.inc('printerRage');
    c.shake(0.01);
    if (s.chance(0.5)) {
      c.apply({ chaos: 4, minutes: 5 });
      c.setPrinter(false);
      c.sfx('printer');
      await c.say('narrator', 'Thunk. The printer coughs out your summary. It will not forget this.');
    } else {
      c.apply({ chaos: 6, minutes: 25, energy: -4, set: { reportDelayed: true } });
      await c.say('narrator', 'Thunk. The printer goes silent. Then it prints the word NO. Then it turns off.');
      await c.say('narrator', 'You walk the summary over on your laptop instead. It takes ages.');
      s.inc('printerStage');
    }
  } else {
    await c.walkNpc('theo', 1230, 610);
    c.faceEachOther('theo');
    await c.say('theo', 'Oh, I know this one. You turn it off and on. Then off. Then you apologize to it.');
    c.apply({ reputation: 3, chaos: 3, minutes: 15 });
    c.setPrinter(false);
    c.sfx('printer');
    await c.say('narrator', 'It works. You\'re not sure which part did it. Neither is Theo.');
    void c.walkNpc('theo', 1060, 800);
  }
  s.completeTask('print');
}

// ------------------------------------------------------------------ 11:30
export async function meeting(c: Ctx) {
  const s = c.state;
  await c.walkPlayer(SPOTS.meetingSeat.x + 100, SPOTS.meetingSeat.y + 18);
  c.placePlayer(SPOTS.meetingSeat.x + 100, SPOTS.meetingSeat.y + 18, 'up');
  s.set('slowClock');
  await c.say('derek', 'Okay team! Quick sync. Five minutes, tops.', 'happy');
  await c.say('narrator', 'The clock on the wall says 11:31. You\'ll check again in a while. It will still say 11:31.');
  await c.say('derek', 'This quarter is about doing more with less. And also doing more with more.');
  await c.say('derek', '{name}, fresh eyes. What\'s our strategy for the invoice backlog?');
  const i = await c.choose([
    { label: 'Clear the duplicates first, then the oldest ones.' },
    { label: 'Let\'s leverage our synergies to unlock backlog velocity.' },
    { label: '"Per my last email..."' },
    { label: 'Honestly? I\'ve been here three hours.' },
  ]);
  const inv = s.result('invoice')?.score ?? 0;
  if (i === 0) {
    if (inv >= 60) {
      c.emote('mei', 'sparkle');
      await c.say('mei', 'That\'s... correct. Mei nods. That\'s the highest honor in Finance.', 'happy');
      c.apply({ performance: 5, reputation: 4 });
    } else {
      await c.say('derek', 'Love it. Let\'s not do that yet. But love it.');
      c.apply({ performance: 2 });
    }
  } else if (i === 1) {
    c.emote('mei', 'dots');
    await c.say('derek', 'YES. Write that down. Somebody write that down.', 'happy');
    c.apply({ reputation: 3, add: { corporateSpeak: 1 } });
  } else if (i === 2) {
    c.emote('rosa', '!');
    await c.say('narrator', 'You have sent zero emails today. The room goes very, very quiet.');
    c.apply({ chaos: 6, add: { perMyLastEmail: 1 } });
    await c.say('derek', '...Right. Yes. As per their email. Moving on.', 'shock');
  } else {
    c.emote('theo', 'note');
    await c.say('derek', 'Ha! Fresh eyes. Love fresh eyes. Keep them fresh.', 'happy');
    c.apply({ reputation: 2, energy: 2 });
  }
  await c.say('theo', 'Can I add something? What if we put the invoices in alphabetical order?');
  await c.say('mei', 'They\'re numbers, Theo.', 'tired');
  await c.say('theo', 'Numerical order, then. Same energy.');
  await c.say('derek', 'Next item. I need a management report by four. Charts. Numbers. Energy.');
  await c.say('derek', 'Make it strategic. But simple. But detailed. Short, but it covers everything.');
  const j = await c.choose([
    { label: 'Which three numbers matter most to you?' },
    { label: 'Absolutely. Strategic, simple, detailed, short.' },
    { label: 'Could this meeting have been an email?' },
  ]);
  if (j === 0) {
    await c.say('derek', 'Ooh. Okay. Invoices we cleared, cash we matched, and... whatever makes us look good.');
    await c.say('mei', 'Errors caught. He means errors caught.');
    s.set('clarifiedBrief');
    c.apply({ performance: 4 });
  } else if (j === 1) {
    await c.say('derek', 'See? Aligned. I can feel it.', 'happy');
    s.set('vagueBrief');
    c.apply({ reputation: 2, add: { corporateSpeak: 1 } });
  } else {
    c.emote('rosa', 'heart');
    await c.say('rosa', 'Oh, I like them.', 'happy');
    await c.say('derek', 'Great idea. Let\'s set up a meeting to discuss it.');
    c.apply({ chaos: 4, reputation: -1, set: { meetingShouldBeEmail: true } });
  }

  // The CEO sometimes walks through meetings.
  if (s.stats.chaos >= 30 || s.chance(0.45)) {
    await c.walkNpc('whitlock', 940, 400);
    c.faceEachOther('whitlock');
    await c.say('whitlock', 'Don\'t mind me. I\'m walking through every meeting today. It\'s called leadership.');
    await c.say('whitlock', 'You. New person. In one word, what does this company do?');
    const k = await c.choose([
      { label: '"Paperclips?"' },
      { label: '"Synergy."' },
      { label: '"I was hoping you\'d tell me."' },
    ]);
    if (k === 0) {
      await c.say('whitlock', 'Ha! Nobody has ever said that. We stopped making paperclips in 1994.', 'happy');
      c.apply({ add: { ceoPoints: 1 }, reputation: 3 });
    } else if (k === 1) {
      await c.say('whitlock', 'Hm. That\'s what Derek said. Derek, they\'re one of yours, aren\'t they.');
      c.apply({ add: { corporateSpeak: 1 } });
    } else {
      await c.say('whitlock', 'Bold. I like bold. Bold is underrated in this building.', 'happy');
      c.apply({ add: { ceoPoints: 1 }, chaos: 3 });
    }
    s.set('ceoMet');
    await c.say('whitlock', 'Carry on. Or don\'t. I\'m not your manager.');
    await c.walkNpc('whitlock', 960, 1180);
    c.hideNpc('whitlock');
  }

  await c.say('derek', 'Great meeting, everyone. Let\'s circle back after lunch.', 'happy');
  await c.say('rosa', '(whispering) He said that yesterday. We never circled back. We never do.');
  await c.say('narrator', 'You check the clock. It says 12:58. Somehow you lost an hour and gained nothing.');
  s.set('slowClock', false);
  c.apply({ energy: -5, minutes: 80 });
  s.completeTask('meeting');
}
