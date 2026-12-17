import { describe, expect, it, beforeEach } from 'vitest';
import { GameState, newSave, START_STATS, formatClock } from '../src/game/core/state';
import { validateSave } from '../src/game/core/save';
import { ChaosEngine, RANDOM_GAP, type EventDef } from '../src/game/systems/chaos';
import { ENDINGS, evaluateEnding } from '../src/data/endings';
import { EVENTS } from '../src/data/events';
import { CHAPTERS } from '../src/data/chapters';
import { INTERACTIONS } from '../src/data/interactions';
import { pickEmergency } from '../src/data/afternoon';
import { FURNITURE } from '../src/game/world/map';
import { route } from '../src/game/world/route';

const fresh = () => new GameState(newSave('Test', 42));

describe('stats', () => {
  it('starts at the documented values', () => {
    expect(fresh().stats).toEqual(START_STATS);
  });
  it('clamps between 0 and 100 and reports real changes only', () => {
    const s = fresh();
    const changes = s.apply({ energy: 500, chaos: -500 });
    expect(s.stats.energy).toBe(100);
    expect(s.stats.chaos).toBe(0);
    expect(changes).toEqual([{ key: 'energy', delta: 20 }, { key: 'chaos', delta: -10 }]);
    expect(s.apply({ energy: 5 })).toEqual([]);
  });
  it('applies flags, counters and time', () => {
    const s = fresh();
    s.apply({ set: { a: true }, add: { coffee: 2 }, minutes: 15 });
    expect(s.has('a')).toBe(true);
    expect(s.num('coffee')).toBe(2);
    expect(s.minutes).toBe(8 * 60 + 45);
  });
  it('never moves the clock past the chapter cap', () => {
    const s = fresh();
    s.timeCap = 9 * 60;
    s.addMinutes(500);
    expect(s.minutes).toBe(9 * 60);
  });
  it('formats the clock', () => {
    expect(formatClock(8 * 60 + 30)).toBe('8:30 AM');
    expect(formatClock(13 * 60 + 5)).toBe('1:05 PM');
    expect(formatClock(12 * 60)).toBe('12:00 PM');
  });
});

describe('tasks', () => {
  it('tracks the current task and completion', () => {
    const s = fresh();
    s.setTasks([{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]);
    expect(s.currentTask?.id).toBe('a');
    s.completeTask('a');
    expect(s.currentTask?.id).toBe('b');
    expect(s.taskDone('a')).toBe(true);
  });
});

describe('save validation', () => {
  it('accepts a fresh save', () => {
    expect(validateSave(JSON.parse(JSON.stringify(newSave('Ana', 3))))).not.toBeNull();
  });
  it('rejects corrupted or foreign data', () => {
    const good = newSave('Ana', 3);
    expect(validateSave(null)).toBeNull();
    expect(validateSave('hello')).toBeNull();
    expect(validateSave({ ...good, version: 99 })).toBeNull();
    expect(validateSave({ ...good, chapter: 'party' })).toBeNull();
    expect(validateSave({ ...good, stats: { ...good.stats, energy: 'lots' } })).toBeNull();
    expect(validateSave({ ...good, stats: { ...good.stats, chaos: 900 } })).toBeNull();
    expect(validateSave({ ...good, tasks: 'none' })).toBeNull();
    expect(validateSave({ ...good, playerName: 'x'.repeat(200) })).toBeNull();
  });
});

describe('chaos engine', () => {
  let s: GameState;
  beforeEach(() => { s = fresh(); s.data.chapter = 'finance'; });

  it('fires scheduled follow-ups when due, in order', () => {
    const e = new ChaosEngine(s, EVENTS);
    e.schedule('rumor_reaches_derek', 20);
    expect(e.due()).toBeNull();
    s.addMinutes(20);
    expect(e.due()?.id).toBe('rumor_reaches_derek');
    expect(e.due()).toBeNull();
  });
  it('holds follow-ups until a chapter allows them', () => {
    const e = new ChaosEngine(s, EVENTS);
    s.data.chapter = 'meeting';
    e.schedule('hr_chat', 0);
    expect(e.due()).toBeNull();
    s.data.chapter = 'lunch';
    expect(e.due()?.id).toBe('hr_chat');
  });
  it('respects cooldowns, once-only events and the global gap', () => {
    const defs: EventDef[] = [{ id: 'x', category: 'quiet', weight: 1, run: async () => undefined }];
    const e = new ChaosEngine(s, defs);
    let fired: EventDef | null = null;
    for (let i = 0; i < 50 && !fired; i++) fired = e.roll();
    expect(fired?.id).toBe('x');
    e.markFired(fired!, true);
    s.addMinutes(RANDOM_GAP + 5);
    for (let i = 0; i < 50; i++) expect(e.roll()).toBeNull();
  });
  it('never rolls during story-paced chapters', () => {
    const e = new ChaosEngine(s, EVENTS);
    s.data.chapter = 'meeting';
    for (let i = 0; i < 200; i++) expect(e.roll()).toBeNull();
  });
  it('only uses events whose conditions hold', () => {
    const e = new ChaosEngine(s, EVENTS);
    s.stats.energy = 90;
    for (let i = 0; i < 300; i++) {
      const ev = e.roll();
      expect(ev?.id).not.toBe('fall_asleep');
      expect(ev?.id).not.toBe('jitters');
      if (ev) s.data.flags.lastRandomEventAt = 0;
    }
  });
  it('has no scheduled-only event that is unreachable', () => {
    const scheduled = ['reply_all_storm', 'rumor_reaches_derek', 'hr_chat', 'yogurt_hunt', 'duplicate_payment'];
    for (const id of scheduled) expect(EVENTS.find((x) => x.id === id)).toBeTruthy();
  });
});

describe('endings', () => {
  const at = (stats: Partial<GameState['stats']>, flags: Record<string, number | boolean> = {}) => {
    const s = fresh();
    Object.assign(s.data.stats, stats);
    Object.assign(s.data.flags, flags);
    return evaluateEnding(s).id;
  };
  it('has 12 unique endings', () => {
    expect(new Set(ENDINGS.map((e) => e.id)).size).toBe(12);
  });
  it('picks endings from stats and decisions', () => {
    expect(at({ performance: 75, reputation: 65, chaos: 20 })).toBe('employee_of_month');
    expect(at({ performance: 20 })).toBe('fired_monday');
    expect(at({ performance: 50, reputation: 45, chaos: 30 })).toBe('eternal_intern');
    expect(at({}, { fraud: 3 })).toBe('finance_jail');
    expect(at({}, { resigned: true })).toBe('resignation');
    expect(at({}, { startup: true, fraud: 5 })).toBe('startup_millionaire');
    expect(at({ performance: 60, energy: 50 }, { leftOnTime: true, declinedRealQuick: 1, protectedLunch: true })).toBe('healthy_boundaries');
    expect(at({ performance: 60, energy: 40 }, { leftOnTime: true, declinedRealQuick: 1, protectedLunch: true })).not.toBe('healthy_boundaries');
    expect(at({}, { naps: 2 })).toBe('professional_napper');
    expect(at({ reputation: 55 }, { ceoPoints: 3 })).toBe('ceo_favorite');
    expect(at({ reputation: 55 }, { ceoPoints: 2 })).not.toBe('ceo_favorite');
    expect(at({ performance: 80, reputation: 70, energy: 50 }, { ceoPoints: 3, leftOnTime: true, declinedRealQuick: 1, declinedInvite: true })).toBe('healthy_boundaries');
    expect(at({ chaos: 60 }, { villain: 3 })).toBe('corporate_villain');
    expect(at({}, { corporateSpeak: 4, deckBuzzwords: 1 })).toBe('circle_back');
    expect(at({ energy: 20 }, { stayedLate: true })).toBe('corporate_slave');
  });
  it('keeps Healthy Boundaries for deliberate choices and leaves Employee of the Month to dedicated players', () => {
    const star = { performance: 88, reputation: 80, energy: 70 };
    // One reasonable pushback and leaving at five is just good work, not a statement.
    expect(at(star, { leftOnTime: true, declinedRealQuick: 1 })).toBe('employee_of_month');
    // Taking on the extra task and still leaving at five: dedicated.
    expect(at(star, { leftOnTime: true, acceptedRealQuick: 1, protectedLunch: true, declinedInvite: true })).toBe('employee_of_month');
    // Two deliberate boundaries plus leaving at five.
    expect(at(star, { leftOnTime: true, declinedRealQuick: 1, protectedLunch: true })).toBe('healthy_boundaries');
    expect(at(star, { leftOnTime: true, declinedInvite: true, declinedTeamBuilding: true })).toBe('healthy_boundaries');
    // Boundaries without leaving at five do not count.
    expect(at(star, { stayedLate: true, declinedRealQuick: 1, protectedLunch: true })).not.toBe('healthy_boundaries');
  });
  it('keeps Employee of the Month for people who were good to others', () => {
    expect(at({ performance: 86, reputation: 60, chaos: 42 }, { villain: 4, leftOnTime: true })).toBe('corporate_villain');
    expect(at({ performance: 86, reputation: 60, chaos: 20 }, { villain: 2, leftOnTime: true })).not.toBe('employee_of_month');
    expect(at({ performance: 86, reputation: 60, chaos: 20 }, { villain: 1, leftOnTime: true })).toBe('employee_of_month');
  });
  it('needs buzzwords both out loud and on slides for Circle Back', () => {
    expect(at({}, { corporateSpeak: 4 })).not.toBe('circle_back');
    expect(at({}, { corporateSpeak: 4, deckBuzzwords: 3 })).not.toBe('circle_back');
    expect(at({}, { corporateSpeak: 5, deckBuzzwords: 3 })).toBe('circle_back');
    expect(at({}, { corporateSpeak: 4, deckBuzzwords: 2 })).toBe('circle_back');
  });
  it('explains every ending with at least one reason', () => {
    const s = fresh();
    for (const e of ENDINGS) expect(e.why(s).length).toBeGreaterThan(0);
  });
});

describe('content wiring', () => {
  it('every task target and furniture id has an interaction', () => {
    const s = fresh();
    for (const ch of CHAPTERS) for (const t of ch.tasks(s)) if (t.target) expect(INTERACTIONS[t.target], t.target).toBeTruthy();
    for (const f of FURNITURE) if (f.id && !['player_desk'].includes(f.id)) {
      const ok = INTERACTIONS[f.id] || ['meeting_table', 'logo'].includes(f.id);
      expect(ok, f.id).toBeTruthy();
    }
  });
  it('chapters run in time order', () => {
    for (let i = 1; i < CHAPTERS.length; i++) expect(CHAPTERS[i].start).toBeGreaterThan(CHAPTERS[i - 1].cap - 1);
  });
  it('emergency depends on the morning', () => {
    const s = fresh();
    s.set('replyAll');
    expect(pickEmergency(s)).toBe('theo_email');
    const t = fresh();
    t.setResult('invoice', { score: 30, correct: 2, total: 7, notes: [] });
    expect(pickEmergency(t)).toBe('missing_invoice');
    const u = fresh();
    u.setResult('invoice', { score: 90, correct: 6, total: 7, notes: [] });
    expect(pickEmergency(u)).toBe('real_quick');
    u.set('printerRage', 1);
    expect(pickEmergency(u)).toBe('printer_revolt');
  });
  it('routes between rooms through doors', () => {
    const r = route(300, 340, 948, 772);
    expect(r.length).toBeGreaterThan(2);
    expect(r[r.length - 1]).toEqual({ x: 948, y: 772 });
  });
});

import { BASE_STATS, CLOCKOUT_FLAGS, ENDING_PRESETS } from '../src/data/playtestPresets';
describe('playtest ending presets', () => {
  it('cover all 12 endings', () => {
    expect(new Set(ENDING_PRESETS.map((p) => p.id))).toEqual(new Set(ENDINGS.map((e) => e.id)));
  });
  it('each preset plus its final answer gives that ending', () => {
    for (const p of ENDING_PRESETS) {
      const s = fresh();
      Object.assign(s.data.stats, BASE_STATS, p.stats, p.outcomeStats ?? {});
      Object.assign(s.data.flags, CLOCKOUT_FLAGS, p.flags, p.outcome);
      // Leaving at five with low performance costs 2 reputation; include it.
      if (p.outcome.leftOnTime && s.data.stats.performance < 55) s.data.stats.reputation -= 2;
      expect(evaluateEnding(s).id, p.id).toBe(p.id);
    }
  });
});
