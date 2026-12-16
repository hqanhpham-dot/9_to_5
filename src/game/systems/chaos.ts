import type { ChapterId } from '../../types';
import type { Ctx } from '../core/ctx';
import type { GameState } from '../core/state';

export type EventCategory = 'corporate' | 'finance' | 'personal' | 'positive' | 'quiet';

export interface EventDef {
  id: string;
  category: EventCategory;
  /** Chapters where it may happen. Defaults to all free-roam chapters. */
  chapters?: ChapterId[];
  when?: (s: GameState) => boolean;
  /** Relative weight for random picks. 0 means it only fires when scheduled. */
  weight?: number;
  /** Game minutes before it can fire again. */
  cooldown?: number;
  once?: boolean;
  run: (c: Ctx, engine: ChaosEngine) => Promise<void>;
}

export const FREE_ROAM: ChapterId[] = ['inbox', 'finance', 'lunch', 'emergency', 'report'];
/** Minimum game minutes between two random (unscheduled) events. */
export const RANDOM_GAP = 30;

/**
 * The Office Chaos Engine. Decides which event (if any) should happen now.
 * It is deterministic for a given save because randomness comes from the saved seed.
 */
export class ChaosEngine {
  private byId: Map<string, EventDef>;

  constructor(private state: GameState, defs: EventDef[]) {
    this.byId = new Map(defs.map((d) => [d.id, d]));
  }

  get defs() { return [...this.byId.values()]; }

  /** Queue a follow-up event N game minutes from now. */
  schedule(id: string, inMinutes: number) {
    if (!this.byId.has(id)) throw new Error(`Unknown event ${id}`);
    const s = this.state.data;
    if (s.pending.some((p) => p.id === id)) return;
    s.pending.push({ id, at: this.state.minutes + inMinutes });
  }

  private allowedNow(d: EventDef) {
    const s = this.state;
    const chapters = d.chapters ?? FREE_ROAM;
    if (!chapters.includes(s.chapter)) return false;
    if (d.once && s.data.eventsDone.includes(d.id)) return false;
    const last = s.data.eventsFired[d.id];
    if (last !== undefined && d.cooldown !== undefined && s.minutes - last < d.cooldown) return false;
    if (last !== undefined && d.cooldown === undefined) return false;
    if (d.when && !d.when(s)) return false;
    return true;
  }

  /** A scheduled follow-up whose time has come. */
  due(): EventDef | null {
    const s = this.state.data;
    for (const p of [...s.pending].sort((a, b) => a.at - b.at)) {
      if (p.at > this.state.minutes) continue;
      const d = this.byId.get(p.id);
      if (!d) { s.pending = s.pending.filter((x) => x !== p); continue; }
      const chapters = d.chapters ?? FREE_ROAM;
      if (!chapters.includes(this.state.chapter)) continue;
      s.pending = s.pending.filter((x) => x !== p);
      if (d.when && !d.when(this.state)) continue;
      return d;
    }
    return null;
  }

  /** Maybe pick a random event. Chaos makes the office livelier. */
  roll(): EventDef | null {
    const s = this.state;
    const lastRandom = s.num('lastRandomEventAt');
    if (lastRandom && s.minutes - lastRandom < RANDOM_GAP) return null;
    const p = 0.28 + s.stats.chaos / 260;
    if (!s.chance(p)) return null;
    const pool = this.defs.filter((d) => (d.weight ?? 1) > 0 && this.allowedNow(d));
    if (!pool.length) return null;
    const total = pool.reduce((a, d) => a + (d.weight ?? 1), 0);
    let r = s.random() * total;
    for (const d of pool) {
      r -= d.weight ?? 1;
      if (r <= 0) return d;
    }
    return pool[pool.length - 1];
  }

  markFired(d: EventDef, random: boolean) {
    const s = this.state;
    s.data.eventsFired[d.id] = s.minutes;
    if (!s.data.eventsDone.includes(d.id)) s.data.eventsDone.push(d.id);
    if (random) s.set('lastRandomEventAt', s.minutes);
  }
}
