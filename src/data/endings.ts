import type { EndingId } from '../types';
import type { GameState } from '../game/core/state';

export interface EndingDef {
  id: EndingId;
  title: string;
  kicker: string;
  secret?: boolean;
  /** Short hint shown in the collection while locked. */
  hint: string;
  text: (s: GameState) => string;
  /** Rule. Endings are checked in list order, first match wins. */
  test: (s: GameState) => boolean;
  /** Plain reasons, built from what the player actually did. */
  why: (s: GameState) => string[];
}

const st = (s: GameState) => s.stats;

/** Deliberate "no" moments that count toward Healthy Boundaries (leaving at five is checked on its own). */
export function boundaryMoments(s: GameState): string[] {
  const r: string[] = [];
  if (s.num('declinedRealQuick') >= 1) r.push('You pushed back on Derek\'s "real quick" request instead of taking on both.');
  if (s.has('protectedLunch')) r.push('You kept your lunch break when your inbox called.');
  if (s.has('declinedInvite')) r.push('You declined "Sync about the sync."');
  if (s.has('declinedTeamBuilding')) r.push('You finished your work before the surprise team-building.');
  return r;
}

/** Buzzwords said out loud in conversation (not on slides). */
const spokenBuzz = (s: GameState) => s.num('corporateSpeak') - s.num('deckBuzzwords');

export const ENDINGS: EndingDef[] = [
  {
    id: 'startup_millionaire', title: 'Startup Millionaire', kicker: 'Ending 7 of 12', hint: 'Listen to gossip. Trust the coffee machine.',
    test: (s) => s.has('startup'),
    text: () => 'You took your lottery winnings and built an app that tells people if a meeting could have been an email. It could always have been an email. You are now worth a frankly upsetting amount of money. Derek is your first customer.',
    why: () => ['You heard the rumor about Sunny\'s lucky number.', 'You picked 13. The coffee machine was BrewMaster 13.', 'You quit on the spot to start a company.'],
  },
  {
    id: 'finance_jail', title: 'Finance Jail', kicker: 'Ending 2 of 12', hint: 'Approve things you shouldn\'t. Invent numbers. Help yourself.',
    test: (s) => s.num('fraud') >= 3,
    text: () => 'Nobody gets arrested for one bad invoice. You found a way to do several things wrong at once. The auditors were so impressed they built a small cardboard jail in the meeting room. You live there now. Mei visits on Fridays and brings soup.',
    why: (s) => {
      const r: string[] = [];
      if (s.has('approvedFake')) r.push('You approved an invoice from a company that doesn\'t exist.');
      if (s.has('approvedMenu')) r.push('You approved a lunch menu as an invoice.');
      if (s.has('pettyCash')) r.push('You took twenty dollars from petty cash "for snacks."');
      if (s.result('presentation')?.flags?.madeUpNumber) r.push('You made up a number in front of management.');
      if (s.num('fraud') > r.length) r.push('You signed an audit form without reading it.');
      if (!r.length) r.push('Too many things went wrong with the money.');
      return r;
    },
  },
  {
    id: 'resignation', title: 'The Resignation Letter', kicker: 'Ending 9 of 12', hint: 'Sometimes the best move is the door.',
    test: (s) => s.has('resigned'),
    text: (s) => st(s).performance >= 55
      ? 'You quit on your first day, and you were good at the job. Derek still talks about you. He calls you "the one that got away." He has a slide about it.'
      : 'You quit on your first day. You walk out into the evening air, badge in hand, and feel lighter than you have in years. The printer, somewhere behind you, prints the word FREE.',
    why: (s) => ['You told Derek you quit when he asked for "one more thing."', `You left with ${Math.round(st(s).energy)} energy and ${Math.round(st(s).performance)} performance.`],
  },
  {
    id: 'healthy_boundaries', title: 'Healthy Boundaries', kicker: 'Secret ending', secret: true, hint: 'Do good work. Say no to the right things, more than once. Leave at five.',
    test: (s) => s.has('leftOnTime') && s.num('acceptedRealQuick') === 0 && boundaryMoments(s).length >= 2 && st(s).performance >= 60 && st(s).energy >= 45,
    text: () => 'You did solid work, said no to the right things, and left at 5:00 with energy to spare. Derek doesn\'t understand it. Sunny wants to make a poster about it. You go home, cook dinner, and do not check your email once. This is the rarest ending in the game.',
    why: (s) => [...boundaryMoments(s), 'You left at 5:00 sharp.', `You kept performance at ${Math.round(st(s).performance)} and still had ${Math.round(st(s).energy)} energy.`],
  },
  {
    id: 'ceo_favorite', title: 'CEO\'s Favorite', kicker: 'Ending 6 of 12', hint: 'Impress the person who rarely shows up. Be strange about it.',
    test: (s) => s.num('ceoPoints') >= 3 && st(s).reputation >= 50,
    text: () => 'Ms. Whitlock invites you to her office, which nobody knew existed. It has a putting green and a fax machine. "You remind me of me," she says, "before I got boring." You are now Head of Special Projects. Nobody knows what that means. Including you.',
    why: (s) => ['Ms. Whitlock noticed you more than once.', s.has('soup') ? 'You found the coffee machine\'s secret soup.' : 'You gave her answers nobody else would.', `You ended the day with ${Math.round(st(s).chaos)} chaos. She likes a little chaos.`],
  },
  {
    id: 'corporate_villain', title: 'Corporate Villain', kicker: 'Ending 10 of 12', hint: 'Gossip, blame, and a stolen yogurt. Commit to the bit.',
    test: (s) => s.num('villain') >= 3 && st(s).chaos >= 35,
    text: () => 'Rumors, blame, missing yogurt. You played the office like a chess board. By 5 PM people lower their voices when you walk by. Derek promotes you out of fear. Theo\'s plant refuses to look at you.',
    why: (s) => {
      const r: string[] = [];
      if (s.has('gossipSpread')) r.push('You spread Rosa\'s rumor.');
      if (s.has('blamedTheo')) r.push('You told Derek the client email was Theo\'s fault.');
      if (s.has('stoleYogurt')) r.push('You ate Derek\'s yogurt.');
      r.push(`Your chaos reached ${Math.round(st(s).chaos)}.`);
      return r;
    },
  },
  {
    id: 'circle_back', title: 'Circle Back Next Quarter', kicker: 'Secret ending', secret: true, hint: 'Speak fluent buzzword. Out loud and on your slides.',
    test: (s) => s.num('corporateSpeak') >= 4 && s.num('deckBuzzwords') >= 1 && spokenBuzz(s) >= 2,
    text: () => 'You spoke so much corporate today that you became it. You are promoted to Manager of Alignment. Your first act is to schedule a meeting about future meetings. Derek weeps with pride. You circle back. You never land.',
    why: (s) => [`You used corporate buzzwords ${spokenBuzz(s)} times out loud.`, `You put ${s.num('deckBuzzwords')} more into the presentation, in front of management.`, 'At some point it stopped being a joke.'],
  },
  {
    id: 'professional_napper', title: 'Professional Napper', kicker: 'Ending 5 of 12', hint: 'Rest is productive. Very productive. Twice.',
    test: (s) => s.num('naps') >= 2,
    text: () => 'You napped twice on your first day. The Good Couch has accepted you as one of its own. Sunny launches a "Rest Is Productive" campaign with your face on it. You are the most well-rested person in the building, and possibly the city.',
    why: (s) => [`You fell asleep ${s.num('naps')} times.`, `You still ended with ${Math.round(st(s).energy)} energy. Impressive, honestly.`],
  },
  {
    id: 'corporate_slave', title: 'Corporate Machine', kicker: 'Ending 4 of 12', hint: 'Say yes to everything. Then stay late.',
    test: (s) => s.has('stayedLate') && (st(s).energy <= 35 || s.num('acceptedRealQuick') >= 1),
    text: () => 'You said yes to everything, then stayed until 8:40 PM to make the blue "more corporate." Derek calls you his "rock." The cleaners know your name. You go home, lie on the floor, and dream about slide three.',
    why: (s) => ['You stayed late when Derek asked.', `You ended with ${Math.round(st(s).energy)} energy.`, s.num('acceptedRealQuick') ? 'You took on a "real quick" task on top of everything else.' : 'You never said no.'],
  },
  {
    id: 'employee_of_month', title: 'Employee of the Month', kicker: 'Ending 1 of 12', hint: 'Do great work and be good to people.',
    test: (s) => st(s).performance >= 68 && st(s).reputation >= 58 && s.num('villain') < 2,
    text: () => 'On your first day! Your photo goes up by the elevator. Derek takes credit for "spotting your talent." Mei tells someone you\'re "fine," which from Mei is a standing ovation. You did the work, you helped people, and somehow you survived.',
    why: (s) => [`Performance: ${Math.round(st(s).performance)}. Your work was genuinely good.`, `Reputation: ${Math.round(st(s).reputation)}. People liked working with you.`],
  },
  {
    id: 'fired_monday', title: 'Fired on Monday', kicker: 'Ending 3 of 12', hint: 'Make a mess and don\'t clean it up.',
    test: (s) => st(s).performance < 35 || st(s).reputation < 25 || st(s).chaos >= 85,
    text: () => 'Nobody fires anyone on a Friday. That\'s what Mondays are for. On Monday morning Sunny calls you in with a cupcake and a very gentle voice. The cupcake is nice. The meeting is short. At least it could have been an email.',
    why: (s) => {
      const r: string[] = [];
      if (st(s).performance < 35) r.push(`Performance ended at ${Math.round(st(s).performance)}. The work didn\'t get done well.`);
      if (st(s).reputation < 25) r.push(`Reputation ended at ${Math.round(st(s).reputation)}. People noticed.`);
      if (st(s).chaos >= 85) r.push(`Chaos hit ${Math.round(st(s).chaos)}. The building is still recovering.`);
      if (!r.length) r.push('The day did not go your way.');
      return r;
    },
  },
  {
    id: 'eternal_intern', title: 'The Eternal Intern', kicker: 'Ending 8 of 12', hint: 'Be fine. Just fine. Perfectly okay.',
    test: () => true,
    text: () => 'You were fine. Not great, not terrible. Fine. HR accidentally files you as an intern, and nobody corrects it. Theo now calls you "senior intern." You get a lanyard with two stripes. It\'s a start.',
    why: (s) => [`Performance ${Math.round(st(s).performance)}, reputation ${Math.round(st(s).reputation)}, chaos ${Math.round(st(s).chaos)}. Middle of the road on everything.`, 'Try being bolder. Or better. Or worse. Anything but fine.'],
  },
];

export function evaluateEnding(s: GameState): EndingDef {
  return ENDINGS.find((e) => e.test(s)) ?? ENDINGS[ENDINGS.length - 1];
}
