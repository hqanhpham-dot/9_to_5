import type { EndingId, SaveData, Settings } from '../../types';
import { SAVE_VERSION, STAT_KEYS } from './state';

const KEY_SAVE = 'os95.save';
const KEY_SETTINGS = 'os95.settings';
const KEY_ENDINGS = 'os95.endings';

const CHAPTERS = ['clockin', 'inbox', 'finance', 'meeting', 'lunch', 'emergency', 'report', 'clockout'];

/** Storage that never throws (private mode, quota, disabled storage). */
export const storage = {
  get(key: string): string | null {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key: string, v: string) {
    try { localStorage.setItem(key, v); return true; } catch { return false; }
  },
  del(key: string) {
    try { localStorage.removeItem(key); } catch { /* ignore */ }
  },
};

/** Returns a save only if it has the shape we expect. Anything odd is discarded. */
export function validateSave(raw: unknown): SaveData | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<SaveData>;
  if (s.version !== SAVE_VERSION) return null;
  if (typeof s.playerName !== 'string' || s.playerName.length > 24) return null;
  if (typeof s.chapter !== 'string' || !CHAPTERS.includes(s.chapter)) return null;
  if (typeof s.minutes !== 'number' || !Number.isFinite(s.minutes) || s.minutes < 0 || s.minutes > 24 * 60) return null;
  if (!s.stats || typeof s.stats !== 'object') return null;
  for (const k of STAT_KEYS) {
    const v = (s.stats as Record<string, unknown>)[k];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 100) return null;
  }
  if (!s.flags || typeof s.flags !== 'object' || Array.isArray(s.flags)) return null;
  if (!Array.isArray(s.tasks) || !Array.isArray(s.eventsDone) || !Array.isArray(s.pending) || !Array.isArray(s.log)) return null;
  if (!s.results || typeof s.results !== 'object' || !s.eventsFired || typeof s.eventsFired !== 'object') return null;
  if (typeof s.seed !== 'number' || typeof s.chapterStarted !== 'boolean') return null;
  return s as SaveData;
}

export function loadSave(): SaveData | null {
  const txt = storage.get(KEY_SAVE);
  if (!txt) return null;
  try {
    const save = validateSave(JSON.parse(txt));
    if (!save) storage.del(KEY_SAVE);
    return save;
  } catch {
    storage.del(KEY_SAVE);
    return null;
  }
}

export function writeSave(s: SaveData) { return storage.set(KEY_SAVE, JSON.stringify(s)); }
export function clearSave() { storage.del(KEY_SAVE); }

/** Until the player picks a value, follow the device's own reduced motion setting. */
const prefersReducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export const DEFAULT_SETTINGS: Settings = { sound: true, reduceMotion: prefersReducedMotion(), textSpeed: 'normal' };

export function loadSettings(): Settings {
  try {
    const raw = JSON.parse(storage.get(KEY_SETTINGS) || '{}');
    return {
      sound: typeof raw.sound === 'boolean' ? raw.sound : DEFAULT_SETTINGS.sound,
      reduceMotion: typeof raw.reduceMotion === 'boolean' ? raw.reduceMotion : DEFAULT_SETTINGS.reduceMotion,
      textSpeed: ['normal', 'fast', 'instant'].includes(raw.textSpeed) ? raw.textSpeed : DEFAULT_SETTINGS.textSpeed,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}
export function saveSettings(s: Settings) { storage.set(KEY_SETTINGS, JSON.stringify(s)); }

export function loadEndings(): Partial<Record<EndingId, number>> {
  try {
    const raw = JSON.parse(storage.get(KEY_ENDINGS) || '{}');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out: Partial<Record<EndingId, number>> = {};
    for (const [k, v] of Object.entries(raw)) if (typeof v === 'number') out[k as EndingId] = v;
    return out;
  } catch {
    return {};
  }
}
export function recordEnding(id: EndingId) {
  const all = loadEndings();
  all[id] = (all[id] || 0) + 1;
  storage.set(KEY_ENDINGS, JSON.stringify(all));
  return all;
}

/** Forget every ending found so far (Settings > Reset endings). */
export function clearEndings() { storage.del(KEY_ENDINGS); }
