import type { Ctx } from '../game/core/ctx';
import { SPOTS } from '../game/world/map';

export async function fridge(c: Ctx) {
  const s = c.state;
  if (s.chapter !== 'lunch') {
    await c.say('narrator', 'Yogurts. Leftovers. A tub labeled DEREK. DO NOT. in three colors of marker.');
    return;
  }
  if (s.has('ateLunch')) {
    await c.say('narrator', 'You already ate. The fridge hums like it knows something.');
    return;
  }
  await c.say('narrator', 'Lunch options: your own sad sandwich, or a yogurt labeled DEREK. DO NOT.');
  const i = await c.choose([
    { label: 'Eat your own sandwich', hint: 'Restores energy' },
    { label: 'Eat Derek\'s yogurt', hint: 'Restores energy. Questionable.' },
    { label: 'Skip lunch and keep exploring' },
  ]);
  if (i === 2) return;
  c.sfx('pop');
  if (i === 0) {
    await c.say('narrator', 'It\'s a perfectly fine sandwich. You feel like a person again.');
    c.apply({ energy: 22, minutes: 15, set: { ateLunch: true } });
  } else {
    await c.say('narrator', 'It\'s the best yogurt you\'ve ever had. That\'s the problem with forbidden yogurt.');
    c.apply({ energy: 18, chaos: 8, minutes: 10, set: { ateLunch: true, stoleYogurt: true } });
  }
  s.completeTask('eat');
}

export async function couch(c: Ctx) {
  const s = c.state;
  const tired = s.stats.energy < 35;
  if (s.chapter !== 'lunch' && !tired) {
    await c.say('narrator', 'The Good Couch. Everyone knows it\'s the good one. Not now. It\'s not time.');
    return;
  }
  await c.say('narrator', 'The Good Couch looks at you. You look at the Good Couch.');
  const i = await c.choose([
    { label: 'Power nap. Twenty minutes.', hint: 'Lots of energy, costs time' },
    { label: 'Just sit for a second' },
    { label: 'Walk away. Be strong.' },
  ]);
  if (i === 2) return;
  await c.walkPlayer(SPOTS.couch.x, SPOTS.couch.y);
  if (i === 0) {
    c.pose('player', 'tired', 0);
    c.emote('player', 'zzz', 2600);
    c.sfx('snore');
    await c.fade(() => c.apply({ energy: 28, minutes: s.chapter === 'lunch' ? 25 : 30, add: { naps: 1 } }));
    c.pose('player', 'stand', 0);
    if (s.num('naps') >= 2) await c.say('narrator', 'You wake up refreshed. The couch whispers, "See you next time." You believe it.');
    else await c.say('narrator', 'You wake up with a cushion pattern on your face. Worth it.');
  } else {
    c.apply({ energy: 6, minutes: 5 });
    await c.say('narrator', 'You sit for one second. It turns into five minutes. Nobody notices.');
  }
}

export async function rosaGossip(c: Ctx) {
  const s = c.state;
  if (s.has('rumorHeard')) {
    if (!s.has('gossipSpread') && !s.has('rumorKept')) return rosaSpreadChoice(c);
    await c.say('rosa', 'I have nothing new. Give me twenty minutes. Something will happen. It always does.');
    return;
  }
  await c.say('rosa', 'Okay. Don\'t tell anyone. But.');
  await c.say('rosa', 'Derek\'s getting a new boss. Someone from "Strategy." Nobody knows what Strategy does. Not even Strategy.');
  await c.say('rosa', 'Also, Sunny wins the office lottery every single year. She always picks the number on the coffee machine. Always.');
  s.set('rumorHeard');
  await rosaSpreadChoice(c);
}

async function rosaSpreadChoice(c: Ctx) {
  await c.say('rosa', 'So. Are you going to tell anyone?', 'happy');
  const i = await c.choose([
    { label: 'My lips are sealed.' },
    { label: 'I\'m telling Theo immediately.' },
  ]);
  if (i === 0) {
    await c.say('rosa', 'Ugh. Respectable. I hate it.', 'sad');
    c.apply({ reputation: 3, set: { rumorKept: true } });
  } else {
    await c.say('rosa', 'YES. Finally, a colleague.', 'happy');
    c.apply({ chaos: 8, set: { gossipSpread: true }, add: { villain: 1 } });
    c.chat('Theo', 'WAIT derek has a BOSS??');
    c.chat('Theo', 'who is strategy');
  }
}

export async function noticeboard(c: Ctx) {
  const s = c.state;
  await c.say('narrator', 'Notices: "Who keeps taking the stapler?" "Yoga is cancelled (lack of flexibility)." And a bright yellow one:');
  if (s.flag('lotteryTicket') !== undefined) {
    await c.say('narrator', `OFFICE LOTTERY. Your ticket says ${s.flag('lotteryTicket')}. The draw is at 4:30.`);
    return;
  }
  if (s.chapter === 'report' || s.chapter === 'clockout') {
    await c.say('narrator', 'OFFICE LOTTERY. Tickets closed at 3:30. Of course they did.');
    return;
  }
  await c.say('narrator', 'OFFICE LOTTERY! Pick a number. Draw at 4:30. Prize: the office savings jar. Nobody knows how much is in it.');
  const i = await c.choose([
    { label: 'Pick 7. Lucky number.' },
    { label: 'Pick 13. Feels right.' },
    { label: 'Pick 42. Obviously.' },
    { label: 'Gambling at work? Not today.' },
  ]);
  if (i === 3) {
    await c.say('narrator', 'Very responsible. The yellow notice looks disappointed.');
    return;
  }
  const n = [7, 13, 42][i];
  s.set('lotteryTicket', n);
  c.sfx('ding');
  await c.say('narrator', `You write your name next to ${n}. Sunny\'s name is already next to 13. Hm.`);
}

export async function bossChair(c: Ctx) {
  const s = c.state;
  if (s.chapter !== 'lunch') {
    await c.say('narrator', 'Derek\'s chair. It\'s bigger than yours. It reclines. Yours squeaks.');
    return;
  }
  if (s.has('satInBossChair')) {
    await c.say('narrator', 'The chair still has your shape in it. Better leave before Derek notices.');
    return;
  }
  await c.say('narrator', 'Derek is out at lunch with "the board." His chair is right there. Unguarded.');
  const i = await c.choose([
    { label: 'Sit in it. Just for a second.' },
    { label: 'Respect the chair. Walk away.' },
  ]);
  if (i === 1) return;
  s.set('satInBossChair');
  c.placePlayer(266, 196, 'down');
  await c.say('narrator', 'You sink in. It smells like leather spray and ambition.');
  const j = await c.choose([
    { label: 'Spin around. Twice.' },
    { label: 'Say "Let\'s align" to nobody.' },
    { label: 'Put your feet on the desk.' },
  ]);
  if (j === 0) c.apply({ energy: 5, chaos: 3 });
  else if (j === 1) { c.apply({ add: { corporateSpeak: 1 } }); await c.say('narrator', 'It felt good. Too good. You need to be careful.'); }
  else c.apply({ chaos: 5 });
  if (s.has('ceoMet')) {
    c.placeNpc('whitlock', 430, 380, 'left');
    await c.walkNpc('whitlock', 340, 330);
    c.faceEachOther('whitlock');
    await c.say('whitlock', 'Comfortable? Good. I sat in that chair in 1991. Different chair. Same energy.');
    await c.say('whitlock', 'Don\'t tell Derek. He thinks it\'s his.', 'happy');
    c.apply({ add: { ceoPoints: 1 } });
    await c.walkNpc('whitlock', 450, 470);
    c.hideNpc('whitlock');
  } else if (s.stats.chaos >= 35) {
    c.chat('Rosa', 'someone is in derek\'s chair. i have photos.');
    c.apply({ chaos: 3 });
  }
  c.placePlayer(300, 330, 'down');
}

export async function suggestionBox(c: Ctx) {
  const s = c.state;
  if (s.has('suggested')) {
    await c.say('narrator', 'You already left a suggestion. Sunny says they\'ll review it "next quarter." Every quarter is next quarter.');
    return;
  }
  await c.say('narrator', 'SUGGESTION BOX. "Every voice matters!" The box is held shut with tape.');
  const i = await c.choose([
    { label: '"Fix the printer. Please."' },
    { label: '"Fewer meetings."' },
    { label: '"A nap pod."' },
    { label: 'Leave it. Nobody reads these.' },
  ]);
  if (i === 3) return;
  s.set('suggested');
  if (i === 0) { s.set('printerSuggestion'); s.set('printerRage', Math.max(0, s.num('printerRage') - 1)); c.apply({ reputation: 2 }); }
  if (i === 1) { s.set('fewerMeetings'); c.apply({ chaos: 2 }); }
  if (i === 2) { s.set('napPod'); c.apply({ energy: 2 }); }
  await c.say('narrator', 'You drop it in. Somewhere in the building, a filing cabinet sighs.');
}

export async function vending(c: Ctx) {
  const s = c.state;
  const n = s.inc('snacks');
  const lines = [
    'B4, Mystery Snack. It\'s a granola bar from 2019. Vintage.',
    'B4 again. This time it\'s a single, very confident pretzel.',
    'The machine gives you two snacks and keeps your coin. Balance has been restored.',
    'The machine is empty. A note inside says "Restock Thursday." It doesn\'t say which Thursday.',
  ];
  await c.say('narrator', lines[Math.min(n - 1, lines.length - 1)]);
  if (n <= 3) { c.sfx('pop'); c.apply({ energy: 6, minutes: 3 }); }
}

export async function trustFall(c: Ctx) {
  const s = c.state;
  if (s.has('teamBuilding')) {
    await c.say('sunny', 'You were AMAZING at trust falls. I trusted you. Theo did not catch you, but I trusted you.', 'happy');
    return;
  }
  await c.say('sunny', 'Lunch-and-learn time! Today\'s topic: Trust Falls. Ten minutes! It\'s optional. Very optional. Mandatory-optional.', 'happy');
  const i = await c.choose([
    { label: 'I\'m in.', hint: 'Costs energy and time. Coworkers will love it.' },
    { label: 'I\'ll catch the next one.' },
  ]);
  if (i === 0) {
    await c.fade(() => c.apply({ reputation: 7, energy: -6, minutes: 20, set: { teamBuilding: true } }));
    await c.say('sunny', 'That was beautiful. Theo caught you on the second try. Growth!', 'happy');
  } else {
    await c.say('sunny', 'Totally fine! Your participation has been noted. Neutrally. Very neutrally.');
  }
}

export async function lunchDesk(c: Ctx) {
  const s = c.state;
  await c.say('narrator', 'Your desk. Your inbox has refilled itself out of spite.');
  const i = await c.choose([
    { label: 'Start working again early', hint: 'Ends lunch now' },
    { label: 'Not yet. It\'s still lunch.' },
  ]);
  if (i === 1) {
    s.set('protectedLunch');
    await c.say('narrator', 'You close the laptop. The inbox can wait. Lunch is lunch.');
    return;
  }
  if (!s.has('ateLunch')) {
    c.apply({ energy: -6, set: { skippedLunch: true } });
    await c.say('narrator', 'You skip lunch. Your stomach files a formal complaint.');
  }
  c.apply({ performance: 3 });
  s.completeTask('eat');
  s.completeTask('lunch_back');
}

export async function plantTheo(c: Ctx) {
  const s = c.state;
  const ch = s.stats.chaos;
  if (ch >= 65) await c.say('narrator', 'Theo\'s plant is wearing tiny sunglasses. It has seen what you\'ve done today. It approves.');
  else if (ch >= 35) await c.say('narrator', 'Theo\'s plant is drooping. It\'s picking up on the office energy. Plants know.');
  else await c.say('narrator', 'Theo\'s plant is thriving. It has a little smile drawn on the pot. Its name is Greg.');
  if (!s.has('plantWatered')) {
    const i = await c.choose([{ label: 'Water Greg' }, { label: 'Leave Greg alone' }]);
    if (i === 0) {
      s.set('plantWatered');
      c.apply({ chaos: -4, reputation: 1 });
      await c.say('narrator', 'Greg perks up. Somewhere, Theo feels a disturbance in the force and smiles.');
    }
  }
}
