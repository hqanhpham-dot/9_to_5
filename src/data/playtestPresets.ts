import type { EndingId, Stats } from '../types';

type Flags = Record<string, boolean | number | string>;

export interface EndingPreset {
  id: EndingId;
  /** Stats and flags to start the Clock Out chapter with. */
  stats: Partial<Stats>;
  flags: Flags;
  /** What to answer when Derek asks you to stay. */
  answer: string;
  /** Extra flags that the final answer would set, used by "Show this ending now". */
  outcome: Flags;
  /** Stat changes the final answer would cause, used by "Show this ending now". */
  outcomeStats?: Partial<Stats>;
}

/** A plain day: nothing stands out. */
export const BASE_STATS: Stats = { energy: 60, performance: 50, reputation: 45, chaos: 30 };

const LEAVE = 'Pick "I\'m heading out at five."';
const STAY = 'Pick "Sure. I\'ll stay."';

export const ENDING_PRESETS: EndingPreset[] = [
  { id: 'employee_of_month', stats: { performance: 75, reputation: 65, energy: 80 }, flags: {}, answer: LEAVE, outcome: { leftOnTime: true } },
  { id: 'fired_monday', stats: { performance: 25 }, flags: {}, answer: LEAVE, outcome: { leftOnTime: true } },
  { id: 'finance_jail', stats: {}, flags: { fraud: 3 }, answer: 'Any answer except the lottery one.', outcome: { leftOnTime: true } },
  { id: 'corporate_slave', stats: { energy: 50 }, flags: {}, answer: STAY, outcome: { stayedLate: true }, outcomeStats: { energy: 25 } },
  { id: 'professional_napper', stats: {}, flags: { naps: 2 }, answer: LEAVE, outcome: { leftOnTime: true } },
  { id: 'ceo_favorite', stats: { reputation: 60 }, flags: { ceoPoints: 3, ceoMet: true }, answer: LEAVE, outcome: { leftOnTime: true } },
  { id: 'startup_millionaire', stats: {}, flags: { lotteryTicket: 13, lotteryDone: true, lotteryWon: true }, answer: 'Pick "I just won the office lottery. I\'m starting a company."', outcome: { startup: true } },
  { id: 'eternal_intern', stats: {}, flags: {}, answer: LEAVE, outcome: { leftOnTime: true } },
  { id: 'resignation', stats: {}, flags: {}, answer: 'Pick "Actually, Derek... I quit."', outcome: { resigned: true } },
  { id: 'corporate_villain', stats: { chaos: 60 }, flags: { villain: 3 }, answer: LEAVE, outcome: { leftOnTime: true } },
  { id: 'healthy_boundaries', stats: { performance: 70, energy: 60, reputation: 60 }, flags: { declinedRealQuick: 1, protectedLunch: true }, answer: LEAVE, outcome: { leftOnTime: true } },
  { id: 'circle_back', stats: {}, flags: { corporateSpeak: 4, deckBuzzwords: 1 }, answer: LEAVE, outcome: { leftOnTime: true } },
];

/** Flags every Clock Out start needs, as if the earlier chapters happened. */
export const CLOCKOUT_FLAGS: Flags = { clockedIn: true, met_sunny: true, met_theo: true, met_derek: true, met_mei: true, ateLunch: true, emergency: 'real_quick', emergencyResolved: true };
