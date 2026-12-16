import type { CharacterId, MinigameResult, Mood } from '../types';
import { sfx } from '../game/systems/audio';
import { clearChildren, h, uiRoot } from '../ui/dom';
import { portraitEl } from '../ui/portraits';

export interface IntroSpec {
  kicker: string;
  title: string;
  speaker: CharacterId;
  mood?: Mood;
  line: string;
  rules: string[];
  controls: string;
}

export const gradeOf = (score: number) => (score >= 85 ? 'A' : score >= 65 ? 'B' : score >= 45 ? 'C' : 'D');

/**
 * Shared window chrome for every mini-game: intro, play area and result screen.
 * Cleans up its own listeners when it closes.
 */
export class Shell {
  root: HTMLDivElement;
  body: HTMLDivElement;
  meta: HTMLDivElement;
  private cleanups: (() => void)[] = [];
  private feedbackEl: HTMLDivElement | null = null;
  private fbTimer = 0;

  constructor(title: string) {
    this.meta = h('div', { class: 'meta' });
    this.body = h('div', { class: 'mg-body' });
    const win = h('div', { class: 'mg-win card', role: 'dialog', 'aria-label': title },
      h('div', { class: 'mg-bar' }, h('div', { class: 'dots' }, h('i'), h('i'), h('i')), h('div', { class: 'title' }, title), this.meta),
      this.body);
    this.root = h('div', { class: 'mg' }, win);
    uiRoot().append(this.root);
  }

  /** Register a window listener that is removed automatically. */
  listen<K extends keyof WindowEventMap>(type: K, fn: (e: WindowEventMap[K]) => void) {
    window.addEventListener(type, fn);
    this.cleanups.push(() => window.removeEventListener(type, fn));
  }
  onCleanup(fn: () => void) { this.cleanups.push(fn); }

  intro(spec: IntroSpec): Promise<void> {
    clearChildren(this.body);
    return new Promise((res) => {
      const go = h('button', { class: 'btn primary', type: 'button' }, 'Start', h('span', { class: 'kbd' }, 'Enter'));
      const start = () => { window.removeEventListener('keydown', key); sfx.play('click'); res(); };
      const key = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); start(); } };
      go.addEventListener('click', start);
      window.addEventListener('keydown', key);
      this.body.append(h('div', { class: 'mg-intro' },
        h('div', { class: 'kicker' }, spec.kicker),
        h('h2', {}, spec.title),
        h('div', { class: 'speech' }, portraitEl(spec.speaker, spec.mood), h('div', {}, spec.line)),
        h('ul', {}, spec.rules.map((r) => h('li', {}, r))),
        h('div', { style: 'font-weight:700;color:var(--mute);font-size:14px' }, spec.controls),
        h('div', {}, go)));
      go.focus();
    });
  }

  feedback(text: string, kind: 'good' | 'bad' | 'info' = 'info', ms = 2200) {
    this.feedbackEl?.remove();
    window.clearTimeout(this.fbTimer);
    const el = h('div', { class: `feedback ${kind === 'info' ? '' : kind}`, role: 'status' }, text);
    this.feedbackEl = el;
    this.body.append(el);
    this.fbTimer = window.setTimeout(() => el.remove(), ms);
    if (kind === 'good') sfx.play('good');
    if (kind === 'bad') sfx.play('bad');
  }

  result(r: MinigameResult, comment: string): Promise<void> {
    clearChildren(this.body);
    this.feedbackEl = null;
    const g = gradeOf(r.score);
    sfx.play(g === 'D' ? 'bad' : 'chime');
    return new Promise((res) => {
      const done = h('button', { class: 'btn primary', type: 'button' }, 'Back to the office', h('span', { class: 'kbd' }, 'Enter'));
      const close = () => { window.removeEventListener('keydown', key); sfx.play('click'); res(); };
      const key = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); close(); } };
      done.addEventListener('click', close);
      window.setTimeout(() => window.addEventListener('keydown', key), 250);
      this.body.append(h('div', { class: 'mg-result' },
        h('div', { class: `grade ${g}` }, g),
        h('h2', { style: 'font-family:var(--font-head);margin:0;font-size:30px' }, `${r.correct} of ${r.total} right (${r.score}%)`),
        h('p', { style: 'font-weight:700;margin:0' }, comment),
        r.notes.length ? h('ul', { class: 'notes' }, r.notes.slice(0, 5).map((n) => h('li', {}, n))) : null,
        done));
      done.focus();
    });
  }

  close() {
    this.cleanups.forEach((f) => f());
    this.cleanups = [];
    window.clearTimeout(this.fbTimer);
    this.root.remove();
  }
}
