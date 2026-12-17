import type { StatKey } from '../types';
import type { GameState, StatChange } from '../game/core/state';
import { formatClock } from '../game/core/state';
import { h, uiRoot } from './dom';
import { ICONS } from './icons';

const STAT_LABEL: Record<StatKey, string> = { energy: 'Energy', performance: 'Performance', reputation: 'Reputation', chaos: 'Chaos' };

export const CHAPTER_LABEL: Record<string, string> = {
  clockin: 'Clock In', inbox: 'Inbox Chaos', finance: 'Finance Chaos', meeting: 'Meeting Madness',
  lunch: 'Lunch Break', emergency: 'Emergency', report: 'Management Report', clockout: 'Clock Out',
};

export class Hud {
  el: HTMLDivElement;
  private timeEl: HTMLElement;
  private chapEl: HTMLElement;
  private clockCard: HTMLElement;
  private vals: Partial<Record<StatKey, HTMLElement>> = {};
  private objective: HTMLElement;
  private objText: HTMLElement;
  private bars = {} as Record<StatKey, HTMLElement>;
  private roomEl: HTMLElement;
  private roomTimer = 0;
  private toastsEl: HTMLElement;
  private chatEl: HTMLElement;
  private unsub: (() => void)[] = [];
  private slowClock = false;
  onTasks: () => void = () => undefined;
  onObjective: () => void = () => this.onTasks();
  onPause: () => void = () => undefined;

  constructor(private state: GameState) {
    this.timeEl = h('div', { class: 'time' });
    this.chapEl = h('div', { class: 'chap' });
    this.clockCard = h('div', { class: 'hud-clock card', 'aria-label': 'Time' }, h('div', { class: 'face', html: ICONS.clock }), h('div', {}, this.timeEl, this.chapEl));
    this.objText = h('span', { class: 'txt' });
    this.objective = h('button', { class: 'hud-objective card', type: 'button', title: 'Walk to your current objective' }, h('span', { class: 'dot' }), this.objText);
    this.objective.addEventListener('click', () => { this.objective.blur(); this.onObjective(); });
    const stats = h('div', { class: 'hud-stats card', role: 'group', 'aria-label': 'Stats' });
    for (const k of ['energy', 'performance', 'reputation', 'chaos'] as StatKey[]) {
      const bar = h('div', { class: `bar ${k}`, role: 'meter', 'aria-label': STAT_LABEL[k], 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i'));
      this.bars[k] = bar;
      const val = h('span', { class: 'stat-val', 'aria-hidden': 'true' }, '');
      this.vals[k] = val;
      stats.append(h('div', { class: 'stat-ico', title: STAT_LABEL[k], html: ICONS[k] }), bar, val);
    }
    const tasksBtn = h('button', { class: 'icon-btn', type: 'button', title: 'Tasks (Tab)', 'aria-label': 'Tasks', html: ICONS.tasks });
    tasksBtn.addEventListener('click', () => this.onTasks());
    const pauseBtn = h('button', { class: 'icon-btn', type: 'button', title: 'Pause (Esc)', 'aria-label': 'Pause', html: ICONS.pause });
    pauseBtn.addEventListener('click', () => this.onPause());
    this.roomEl = h('div', { class: 'hud-room' });
    this.toastsEl = h('div', { class: 'toasts', 'aria-live': 'polite' });
    this.chatEl = h('div', { class: 'chatfeed', 'aria-live': 'polite' });
    this.el = h('div', { class: 'hud' }, this.clockCard, this.objective, h('div', { class: 'hud-right' }, stats, h('div', { class: 'hud-buttons' }, tasksBtn, pauseBtn)), this.roomEl, this.toastsEl, this.chatEl);
    uiRoot().append(this.el);

    this.unsub.push(state.events.on('stats', (changes: StatChange[], silent: boolean) => {
      this.renderStats();
      if (silent) return;
      for (const c of changes) {
        const good = c.key === 'chaos' ? c.delta < 0 : c.delta > 0;
        this.toast(`${c.delta > 0 ? '+' : ''}${c.delta} ${STAT_LABEL[c.key]}`, c.key === 'chaos' ? 'info' : good ? 'good' : 'bad');
      }
    }));
    this.unsub.push(state.events.on('time', () => this.renderTime()));
    this.unsub.push(state.events.on('tasks', () => this.renderObjective()));
    this.renderAll();
  }

  renderAll() { this.renderStats(); this.renderTime(); this.renderObjective(); }

  renderStats() {
    for (const k of Object.keys(this.bars) as StatKey[]) {
      const v = Math.round(this.state.stats[k]);
      const bar = this.bars[k];
      (bar.firstChild as HTMLElement).style.width = `${v}%`;
      bar.setAttribute('aria-valuenow', String(v));
      bar.title = `${STAT_LABEL[k]}: ${v}`;
      bar.classList.toggle('low', k === 'energy' && v <= 20);
      const val = this.vals[k];
      if (val && val.textContent !== String(v)) {
        if (val.textContent) { val.classList.remove('bump'); void val.offsetWidth; val.classList.add('bump'); }
        val.textContent = String(v);
      }
    }
  }

  renderTime() {
    const m = this.state.minutes;
    this.timeEl.textContent = this.slowClock ? formatClock(m).replace(/:(\d\d)/, ':$1…') : formatClock(m);
    const ch = this.state.chapter;
    const waiting = m >= this.state.timeCap && ch !== 'clockin' && ch !== 'meeting' && ch !== 'clockout' && ch !== 'lunch';
    this.chapEl.textContent = waiting ? 'Waiting on you' : CHAPTER_LABEL[ch] || '';
    this.clockCard.classList.toggle('waiting', waiting);
    const hh = this.clockCard.querySelector('#hand-h');
    const mm = this.clockCard.querySelector('#hand-m');
    const ha = ((m / 60) % 12) * 30;
    const ma = (m % 60) * 6;
    hh?.setAttribute('transform', `rotate(${ha} 20 20)`);
    mm?.setAttribute('transform', `rotate(${ma - 120} 20 20)`);
  }

  setSlowClock(on: boolean) {
    this.slowClock = on;
    this.clockCard.classList.toggle('slow', on);
    this.renderTime();
  }

  renderObjective() {
    const t = this.state.currentTask;
    const text = t ? t.label : 'Explore. Or don\'t. Nobody\'s watching. (Derek is watching.)';
    if (this.objText.textContent !== text) {
      this.objText.textContent = text;
      this.objective.classList.remove('flash');
      void this.objective.offsetWidth;
      this.objective.classList.add('flash');
    }
  }

  showRoom(name: string) {
    this.roomEl.textContent = name;
    this.roomEl.classList.add('show');
    window.clearTimeout(this.roomTimer);
    this.roomTimer = window.setTimeout(() => this.roomEl.classList.remove('show'), 1800);
  }

  toast(text: string, kind: 'info' | 'good' | 'bad' = 'info') {
    const t = h('div', { class: `toast ${kind}` }, text);
    this.toastsEl.append(t);
    while (this.toastsEl.children.length > 5) this.toastsEl.firstChild?.remove();
    window.setTimeout(() => { t.classList.add('out'); window.setTimeout(() => t.remove(), 400); }, 2600);
  }

  chat(from: string, text: string) {
    const m = h('div', { class: 'chatmsg' }, h('b', {}, `#office-chat · ${from}`), text);
    this.chatEl.append(m);
    while (this.chatEl.children.length > 3) this.chatEl.firstChild?.remove();
    window.setTimeout(() => { m.classList.add('out'); window.setTimeout(() => m.remove(), 400); }, 5200);
  }

  setVisible(v: boolean) { this.el.classList.toggle('hidden', !v); }

  destroy() {
    this.unsub.forEach((u) => u());
    this.el.remove();
  }
}

export function banner(time: string, title: string, sub: string, ms = 1900): Promise<void> {
  const el = h('div', { class: 'banner' }, h('div', { class: 'inner card' }, h('div', { class: 'time' }, time), h('div', { class: 'title' }, title), h('div', { class: 'sub' }, sub)));
  uiRoot().append(el);
  return new Promise((res) => {
    window.setTimeout(() => {
      el.classList.add('out');
      window.setTimeout(() => { el.remove(); res(); }, 380);
    }, ms);
  });
}

let fadeEl: HTMLDivElement | null = null;
export async function fadeThrough(mid?: () => void | Promise<void>) {
  if (!fadeEl) { fadeEl = h('div', { class: 'fade' }); uiRoot().append(fadeEl); }
  const f = fadeEl;
  f.classList.add('on');
  await new Promise((r) => window.setTimeout(r, 380));
  if (mid) await mid();
  f.classList.remove('on');
  await new Promise((r) => window.setTimeout(r, 300));
}
