import type { NpcId } from '../types';
import type { Ctx } from '../game/core/ctx';
import type { GameState } from '../game/core/state';

type Line = [string, ('neutral' | 'happy' | 'sad' | 'angry' | 'shock' | 'tired')?];

/** Lines that react to the day so far. The first matching rule wins, then the pool rotates. */
function derekLines(s: GameState): Line[] {
  if (s.has('stoleYogurt') && s.chapter !== 'lunch') return [['Has anyone seen my yogurt? It had my name on it. Three times.', 'sad']];
  if (s.stats.chaos >= 60) return [['I\'m hearing a lot of... energy about you today. Let\'s channel it. Somewhere. Anywhere.', 'shock']];
  if (s.has('gossipSpread')) return [['Weird question. Has anyone said anything about Strategy? To you? No reason.', 'shock']];
  if (s.stats.performance >= 65) return [['You\'re crushing it. I\'m going to put you on a slide. A good slide.', 'happy']];
  return [
    ['My door is always open. Physically. The hinge is broken.'],
    ['Let\'s take this offline. We\'re already offline? Great, then we\'re aligned.'],
    ['Quick reminder: everything is a priority. Prioritize accordingly.'],
    ['I don\'t micromanage. I just like to know what everyone is doing at all times.', 'happy'],
  ];
}

function meiLines(s: GameState): Line[] {
  if (s.chapter === 'lunch' && !s.has('meiTip')) return [];
  if (s.stats.energy <= 25) return [['You look like me during audit season. Drink water. Not coffee. Water.', 'tired']];
  if ((s.result('recon')?.score ?? 0) >= 80) return [['You reconciled the bank. I\'ve started telling people your name.', 'happy']];
  return [
    ['If you need me, I\'ll be here. I\'m always here. I\'ve seen the cleaners arrive and leave.', 'tired'],
    ['Month-end isn\'t a date. It\'s a feeling.', 'tired'],
    ['Never trust a file called FINAL. Trust a file called FINAL_v7. That person suffered.'],
  ];
}

function sunnyLines(s: GameState): Line[] {
  if (s.stats.reputation >= 65) return [['Everyone\'s talking about you! In a good way! Mostly! I\'ve been told to say mostly.', 'happy']];
  if (s.stats.chaos >= 55) return [['Just a gentle, positive, non-judgmental reminder that we have a code of conduct. Page 41. Gently!', 'shock']];
  return [
    ['Did you know we have a Fun Committee? It meets every Tuesday. Attendance is mandatory. For fun!', 'happy'],
    ['Remember to log your feelings in the Feelings Tracker. It\'s a spreadsheet. Very fun.', 'happy'],
    ['Hydration is self-care! Self-care is team-care! Team-care is... still being drafted.'],
  ];
}

function theoLines(s: GameState): Line[] {
  if (s.has('blamedTheo')) return [['Hey. It\'s cool. Derek said my mistake was "a learning journey." I\'ve learned I hate journeys.', 'sad']];
  if (s.num('helpedTheo') >= 1) return [['You\'re my favorite coworker. Don\'t tell Greg. Greg is my plant.', 'happy']];
  return [
    ['I\'ve been here two weeks and I still don\'t know what our company makes. Is it paperclips? It\'s not paperclips, is it.'],
    ['Okay so I put "proficient in Excel" on my CV. Define "proficient." Define "Excel."', 'shock'],
    ['Mei said "good job" to me yesterday. Or "go, Bob." I\'m choosing good job.', 'happy'],
  ];
}

function rosaLines(s: GameState): Line[] {
  if (s.stats.chaos >= 55) return [['Honestly? You\'re the most interesting thing to happen here since the Great Stapler Incident.', 'happy']];
  if (s.stats.reputation <= 25) return [['People are saying things. I\'m not saying what things. I\'m saying people are saying.']];
  return [
    ['I know everything that happens in this office. Except what Strategy does.'],
    ['Derek\'s been in the same meeting since Tuesday. Same meeting. Same chair.'],
    ['Mei hasn\'t taken a day off since 2016. She says she took one in 2019. We have no proof.'],
  ];
}

const POOLS: Record<NpcId, (s: GameState) => Line[]> = {
  derek: derekLines, mei: meiLines, sunny: sunnyLines, theo: theoLines, rosa: rosaLines,
  whitlock: () => [['Fascinating. Carry on.']],
};

export async function smallTalk(c: Ctx, id: NpcId) {
  const s = c.state;
  const pool = POOLS[id](s);
  if (!pool.length) return false;
  const n = s.inc(`talk_${id}`);
  const [text, mood] = pool[(n - 1) % pool.length];
  await c.say(id, text, mood ?? 'neutral');
  return true;
}

export async function meiLunchTip(c: Ctx) {
  const s = c.state;
  await c.say('mei', 'This salad is mostly ice. I\'m eating it anyway. Out of spite.', 'tired');
  await c.say('mei', 'Tip, since you\'re presenting later. Derek will ask for forty-seven slides. Make three. He never counts.');
  await c.say('mei', 'And if anyone asks for a number you don\'t have, say you\'ll follow up. Never invent one. Ever.');
  s.set('meiTip');
  c.apply({ performance: 2 });
}

export async function theoLunch(c: Ctx) {
  const s = c.state;
  if (s.has('theoLunchDone')) return smallTalk(c, 'theo');
  await c.say('theo', 'I\'m eating at my desk so it looks like I\'m working. I\'m not working. I\'m reading about otters.');
  await c.say('theo', 'Did you meet Greg? My plant. He reacts to the office mood. He\'s very sensitive. Like me.');
  s.set('theoLunchDone');
  return true;
}
