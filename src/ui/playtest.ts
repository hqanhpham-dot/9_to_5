/**
 * Developer-only Playtest Mode. Only exists when the page is opened with ?playtest=1.
 * Every jump stores the wanted day in sessionStorage and reloads the page,
 * so no script from the old day can leak into the new one.
 */
import type { ChapterId, SaveData, Stats } from '../types';
import type { GameState } from '../game/core/state';
import { newSave, START_STATS } from '../game/core/state';
import { clearSave, DEFAULT_SETTINGS, saveSettings } from '../game/core/save';
import { CHAPTERS } from '../data/chapters';
import { ENDINGS } from '../data/endings';
import { BASE_STATS, CLOCKOUT_FLAGS, ENDING_PRESETS } from '../data/playtestPresets';
import { h, uiRoot } from './dom';

const JUMP_KEY = 'os95.playtest.jump';
const STATS: (keyof Stats)[] = ['energy', 'performance', 'reputation', 'chaos'];

export interface PendingJump { data: SaveData; showEnding?: boolean; note?: string }

export function playtestEnabled(): boolean {
  try { return new URLSearchParams(location.search).has('playtest'); } catch { return false; }
}

/** A jump requested before the last reload, if any. Read once. */
export function takePendingJump(): PendingJump | null {
  if (!playtestEnabled()) return null;
  try {
    const raw = sessionStorage.getItem(JUMP_KEY);
    sessionStorage.removeItem(JUMP_KEY);
    return raw ? (JSON.parse(raw) as PendingJump) : null;
  } catch { return null; }
}

function jump(j: PendingJump) {
  sessionStorage.setItem(JUMP_KEY, JSON.stringify(j));
  location.reload();
}

export interface PlaytestHooks {
  state(): GameState | null;
  chapterStart(): SaveData | null;
  toast(text: string): void;
}

export class PlaytestPanel {
  private el: HTMLElement;
  private body: HTMLElement;
  private info: HTMLElement;
  private open = false;

  constructor(private hooks: PlaytestHooks) {
    const toggle = h('button', { class: 'pt-toggle', type: 'button', title: 'Playtest Mode (F8)' }, 'Playtest');
    toggle.addEventListener('click', () => this.setOpen(!this.open));
    this.info = h('div', { class: 'pt-info' });
    this.body = h('div', { class: 'pt-body hidden' });
    this.el = h('div', { class: 'pt' }, toggle, this.body);
    uiRoot().append(this.el);
    window.addEventListener('keydown', (e) => { if (e.key === 'F8') { e.preventDefault(); this.setOpen(!this.open); } });
    // Typing in the panel must not move the player or pick dialogue choices.
    this.body.addEventListener('keydown', (e) => e.stopPropagation());
    window.setInterval(() => { if (this.open) this.renderInfo(); }, 1000);
  }

  private setOpen(v: boolean) {
    this.open = v;
    if (v) this.render();
    this.body.classList.toggle('hidden', !v);
  }

  private renderInfo() {
    const s = this.hooks.state();
    if (!s) { this.info.textContent = 'No day in progress (main menu or ending).'; return; }
    const st = s.stats;
    const m = s.minutes;
    const clock = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
    this.info.textContent = `Chapter: ${s.chapter}  Time: ${clock}  Energy ${Math.round(st.energy)}  Performance ${Math.round(st.performance)}  Reputation ${Math.round(st.reputation)}  Chaos ${Math.round(st.chaos)}`;
  }

  private btn(label: string, fn: () => void, cls = '') {
    const b = h('button', { class: `btn small ${cls}`, type: 'button' }, label);
    b.addEventListener('click', fn);
    return b;
  }

  private render() {
    const s = this.hooks.state();
    this.renderInfo();

    // Chapters
    const chSel = h('select', { 'aria-label': 'Chapter' }, CHAPTERS.map((c) => h('option', { value: c.id }, `${c.time} ${c.title}`))) as HTMLSelectElement;
    if (s) chSel.value = s.chapter;
    const startChapter = (keep: boolean) => {
      const id = chSel.value as ChapterId;
      const d = keep && s ? (JSON.parse(JSON.stringify(s.data)) as SaveData) : newSave(s?.data.playerName ?? 'Tester');
      d.chapter = id;
      d.chapterStarted = false;
      d.tasks = [];
      if (id === 'clockout') Object.assign(d.flags, { ...CLOCKOUT_FLAGS, ...d.flags });
      jump({ data: d });
    };
    const restart = () => {
      const snap = this.hooks.chapterStart();
      if (!snap) { this.hooks.toast('No chapter to restart yet. Start a day first.'); return; }
      jump({ data: snap });
    };

    // Stats
    const inputs = STATS.map((k) => h('input', { type: 'number', min: 0, max: 100, step: 1, value: String(Math.round(s?.stats[k] ?? START_STATS[k])), 'aria-label': k }) as HTMLInputElement);
    const applyStats = () => {
      if (!s) { this.hooks.toast('Start a day first.'); return; }
      const fx: Record<string, number> = {};
      STATS.forEach((k, i) => { const v = Math.max(0, Math.min(100, Number(inputs[i].value) || 0)); fx[k] = v - s.stats[k]; });
      s.apply(fx);
      this.render();
    };
    const resetStats = () => {
      if (!s) return;
      const fx: Record<string, number> = {};
      STATS.forEach((k) => { fx[k] = START_STATS[k] - s.stats[k]; });
      s.apply(fx);
      this.render();
    };

    // Endings
    const enSel = h('select', { 'aria-label': 'Ending' }, ENDINGS.map((e) => h('option', { value: e.id }, e.title))) as HTMLSelectElement;
    const hint = h('div', { class: 'pt-hint' });
    const preset = () => ENDING_PRESETS.find((p) => p.id === enSel.value)!;
    const showHint = () => { hint.textContent = `At Clock Out, talk to Derek. ${preset().answer} Then clock out at the time clock in Reception.`; };
    enSel.addEventListener('change', showHint);
    showHint();
    const setupEnding = () => {
      const p = preset();
      const d = newSave(s?.data.playerName ?? 'Tester');
      d.chapter = 'clockout';
      d.stats = { ...BASE_STATS, ...p.stats };
      Object.assign(d.flags, CLOCKOUT_FLAGS, p.flags);
      jump({ data: d, note: `Set up for "${ENDINGS.find((e) => e.id === p.id)!.title}". ${p.answer}` });
    };
    const showEnding = () => {
      const p = preset();
      const d = newSave(s?.data.playerName ?? 'Tester');
      d.chapter = 'clockout';
      d.stats = { ...BASE_STATS, ...p.stats, ...(p.outcomeStats ?? {}) };
      Object.assign(d.flags, CLOCKOUT_FLAGS, p.flags, p.outcome, { finalTalkDone: true, dayOver: true });
      jump({ data: d, showEnding: true });
    };

    // Clock speed
    const w = window as unknown as { __timeScale?: number };
    const speeds = [1, 4, 10].map((x) => this.btn(`x${x}`, () => { w.__timeScale = x; this.render(); }, (w.__timeScale ?? 1) === x ? 'primary' : ''));

    const resetAll = () => {
      clearSave();
      try { localStorage.removeItem('os95.endings'); } catch { /* ignore */ }
      saveSettings(DEFAULT_SETTINGS);
      sessionStorage.removeItem(JUMP_KEY);
      location.reload();
    };
    const exit = () => { const u = new URL(location.href); u.searchParams.delete('playtest'); location.href = u.toString(); };

    this.body.replaceChildren(
      h('div', { class: 'pt-head' }, h('b', {}, 'Playtest Mode'), h('small', {}, 'F8 to hide. Not shown to normal players.')),
      this.info,
      h('div', { class: 'pt-sec' }, h('b', {}, 'Chapters'), chSel,
        h('div', { class: 'pt-row' }, this.btn('Start chapter, start stats', () => startChapter(false)), this.btn('Start chapter, keep stats and flags', () => startChapter(true))),
        h('div', { class: 'pt-row' }, this.btn('Restart this chapter', restart))),
      h('div', { class: 'pt-sec' }, h('b', {}, 'Stats (0 to 100)'),
        h('div', { class: 'pt-stats' }, STATS.map((k, i) => h('label', {}, k, inputs[i]))),
        h('div', { class: 'pt-row' }, this.btn('Apply stats', applyStats), this.btn('Reset stats to start values', resetStats))),
      h('div', { class: 'pt-sec' }, h('b', {}, 'Endings'), enSel, hint,
        h('div', { class: 'pt-row' }, this.btn('Set up at Clock Out (play it)', setupEnding), this.btn('Show this ending now', showEnding))),
      h('div', { class: 'pt-sec' }, h('b', {}, 'Clock speed'), h('div', { class: 'pt-row' }, speeds)),
      h('div', { class: 'pt-sec' }, h('div', { class: 'pt-row' }, this.btn('Reset everything (save, endings, settings)', resetAll), this.btn('Exit Playtest Mode', exit))),
    );
  }
}
