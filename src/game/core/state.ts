import type { ChapterId, Effects, FlagValue, MinigameId, MinigameResult, SaveData, StatKey, Stats, Task } from '../../types';
import { Emitter } from './emitter';
import { nextRandom } from './rng';

export const SAVE_VERSION = 1;
export const STAT_KEYS: StatKey[] = ['energy', 'performance', 'reputation', 'chaos'];
export const START_STATS: Stats = { energy: 80, performance: 30, reputation: 40, chaos: 10 };
export const DAY_START = 8 * 60 + 30;
export const DAY_END = 17 * 60;

export const clamp = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));

export function newSave(playerName = 'Alex', seed = Date.now() % 2147483647): SaveData {
  return {
    version: SAVE_VERSION,
    playerName,
    chapter: 'clockin',
    chapterStarted: false,
    minutes: DAY_START,
    stats: { ...START_STATS },
    flags: {},
    tasks: [],
    results: {},
    eventsFired: {},
    eventsDone: [],
    pending: [],
    log: [],
    seed,
  };
}

export interface StatChange { key: StatKey; delta: number }

export function formatClock(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  const h12 = ((h + 11) % 12) + 1;
  return `${h12}:${m.toString().padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/**
 * The single source of truth for one playthrough. Scenes and UI read from it
 * and listen to its events; they never keep their own copy of stats or flags.
 */
export class GameState {
  data: SaveData;
  readonly events = new Emitter();
  /** Upper bound for the clock in the current chapter (set by the director). */
  timeCap = DAY_END;

  constructor(data: SaveData) { this.data = data; }

  get stats() { return this.data.stats; }
  get minutes() { return this.data.minutes; }
  get chapter(): ChapterId { return this.data.chapter; }

  // ----- flags -----
  flag<T extends FlagValue = FlagValue>(key: string): T | undefined { return this.data.flags[key] as T | undefined; }
  num(key: string) { const v = this.data.flags[key]; return typeof v === 'number' ? v : v ? 1 : 0; }
  has(key: string) { return !!this.data.flags[key]; }
  set(key: string, v: FlagValue = true) { this.data.flags[key] = v; this.events.emit('flags', key); }
  inc(key: string, by = 1) { this.set(key, this.num(key) + by); return this.num(key); }

  // ----- random -----
  random() {
    const [r, s] = nextRandom(this.data.seed);
    this.data.seed = s;
    return r;
  }
  chance(p: number) { return this.random() < p; }
  pick<T>(arr: T[]): T { return arr[Math.floor(this.random() * arr.length)]; }

  // ----- stats -----
  apply(fx: Effects | undefined, opts: { silent?: boolean } = {}): StatChange[] {
    if (!fx) return [];
    const changes: StatChange[] = [];
    for (const k of STAT_KEYS) {
      const d = fx[k];
      if (!d) continue;
      const before = this.data.stats[k];
      const after = clamp(before + d);
      this.data.stats[k] = after;
      if (after !== before) changes.push({ key: k, delta: after - before });
    }
    if (fx.set) for (const [k, v] of Object.entries(fx.set)) this.set(k, v);
    if (fx.add) for (const [k, v] of Object.entries(fx.add)) this.inc(k, v);
    if (fx.minutes) this.addMinutes(fx.minutes);
    if (changes.length) this.events.emit('stats', changes, !!opts.silent);
    return changes;
  }

  addMinutes(m: number) {
    const before = this.data.minutes;
    this.data.minutes = Math.min(this.timeCap, this.data.minutes + m);
    if (this.data.minutes !== before) this.events.emit('time', this.data.minutes);
  }

  setTime(minutes: number) {
    this.data.minutes = minutes;
    this.events.emit('time', minutes);
  }

  // ----- tasks -----
  setTasks(tasks: Omit<Task, 'done'>[]) {
    this.data.tasks = tasks.map((t) => ({ ...t, done: false }));
    this.events.emit('tasks');
  }
  addTask(t: Omit<Task, 'done'>) {
    if (this.data.tasks.some((x) => x.id === t.id)) return;
    this.data.tasks.push({ ...t, done: false });
    this.events.emit('tasks');
  }
  completeTask(id: string) {
    const t = this.data.tasks.find((x) => x.id === id);
    if (t && !t.done) {
      t.done = true;
      this.events.emit('tasks');
      this.events.emit('taskDone', t);
    }
  }
  taskDone(id: string) { return !!this.data.tasks.find((t) => t.id === id && t.done); }
  get currentTask() { return this.data.tasks.find((t) => !t.done && !t.optional); }

  // ----- results -----
  setResult(id: MinigameId, r: MinigameResult) { this.data.results[id] = r; }
  result(id: MinigameId) { return this.data.results[id]; }

  log(line: string) {
    this.data.log.push(line);
    if (this.data.log.length > 60) this.data.log.shift();
  }
}
