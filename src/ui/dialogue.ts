import type { CharacterId, Mood } from '../types';
import type { ChoiceOpt, Speaker } from '../game/core/ctx';
import { CAST } from '../data/cast';
import { sfx } from '../game/systems/audio';
import { clearChildren, fill, h, uiRoot } from './dom';
import { ICONS } from './icons';
import { portraitEl } from './portraits';
import { settings } from './settingsStore';

/**
 * The dialogue box. say() resolves when the player advances,
 * choose() resolves with the picked index.
 */
export class Dialogue {
  private wrap: HTMLDivElement;
  private box: HTMLDivElement;
  private portraitSlot: HTMLDivElement;
  private nameEl: HTMLElement;
  private roleEl: HTMLElement;
  private textEl: HTMLDivElement;
  private choicesEl: HTMLDivElement;
  private nextEl: HTMLDivElement;
  private advance: (() => void) | null = null;
  private typing: number | null = null;
  private fullText = '';
  private choiceHandler: ((e: KeyboardEvent) => void) | null = null;
  playerName = 'Alex';
  isOpen = false;

  constructor() {
    this.portraitSlot = h('div');
    this.nameEl = h('b');
    this.roleEl = h('small');
    this.textEl = h('div', { class: 'dlg-text', 'aria-live': 'polite' });
    this.choicesEl = h('div', { class: 'choices' });
    this.nextEl = h('div', { class: 'dlg-next' }, 'Continue', h('span', { class: 'kbd' }, 'E'), h('span', { class: 'arrow' }, '▸'));
    this.box = h('div', { class: 'dialogue card', role: 'dialog' }, this.portraitSlot, h('div', { class: 'dlg-body' }, h('div', { class: 'nametag' }, this.nameEl, this.roleEl), this.textEl, this.choicesEl), this.nextEl);
    this.wrap = h('div', { class: 'dialogue-wrap hidden' }, this.box);
    uiRoot().append(this.wrap);
    this.box.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('.choice')) return;
      this.onAdvance();
    });
    window.addEventListener('keydown', (e) => {
      if (!this.isOpen || e.repeat) return;
      if (['e', 'E', ' ', 'Enter'].includes(e.key) && this.advance) {
        e.preventDefault();
        this.onAdvance();
      }
    });
  }

  private onAdvance() {
    if (this.typing !== null) {
      this.finishTyping();
      return;
    }
    if (this.advance) {
      const a = this.advance;
      this.advance = null;
      sfx.play('click');
      a();
    }
  }

  private setSpeaker(speaker: Speaker, mood: Mood) {
    clearChildren(this.portraitSlot);
    if (speaker === 'narrator' || speaker === 'system') {
      this.portraitSlot.append(h('div', { class: 'portrait narrator', html: ICONS.narrator }));
      this.nameEl.textContent = speaker === 'system' ? 'Heads up' : '';
      this.roleEl.textContent = '';
      this.textEl.classList.add('narr');
    } else {
      const id = speaker as CharacterId;
      this.portraitSlot.append(portraitEl(id, mood));
      this.nameEl.textContent = id === 'player' ? this.playerName : CAST[id].name;
      this.nameEl.style.color = CAST[id].color;
      this.roleEl.textContent = id === 'player' ? 'You' : CAST[id].role;
      this.textEl.classList.remove('narr');
    }
  }

  private finishTyping() {
    if (this.typing !== null) window.clearInterval(this.typing);
    this.typing = null;
    this.textEl.textContent = this.fullText;
  }

  private type(text: string, pitch: number) {
    this.fullText = text;
    const speed = settings.get().textSpeed;
    if (speed === 'instant') {
      this.textEl.textContent = text;
      return;
    }
    const perTick = speed === 'fast' ? 3 : 1;
    let i = 0;
    this.textEl.textContent = '';
    this.typing = window.setInterval(() => {
      i += perTick;
      this.textEl.textContent = text.slice(0, i);
      if (text[i] && text[i] !== ' ') sfx.blip(pitch);
      if (i >= text.length) this.finishTyping();
    }, 22);
  }

  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.wrap.classList.remove('hidden');
    document.body.classList.add('talking');
  }

  close() {
    this.finishTyping();
    this.isOpen = false;
    this.advance = null;
    clearChildren(this.choicesEl);
    this.wrap.classList.add('hidden');
    document.body.classList.remove('talking');
  }

  say(speaker: Speaker, text: string, mood: Mood = 'neutral'): Promise<void> {
    this.open();
    clearChildren(this.choicesEl);
    this.nextEl.classList.remove('hidden');
    this.setSpeaker(speaker, mood);
    const pitch = speaker === 'narrator' || speaker === 'system' ? 0 : CAST[speaker as CharacterId].pitch;
    this.type(fill(text, this.playerName), pitch);
    return new Promise((res) => { this.advance = res; });
  }

  choose(opts: ChoiceOpt[]): Promise<number> {
    this.open();
    this.finishTyping();
    this.nextEl.classList.add('hidden');
    clearChildren(this.choicesEl);
    if (!this.textEl.textContent) {
      this.setSpeaker('player', 'neutral');
      this.textEl.textContent = 'What do you do?';
    }
    return new Promise((res) => {
      const buttons: HTMLButtonElement[] = [];
      let sel = -1;
      // Ignore taps in the first moment, so a tap meant to skip the last line cannot pick a choice by accident.
      const shownAt = performance.now();
      const done = (i: number, viaPointer = false) => {
        if (opts[i].disabled) return;
        if (viaPointer && performance.now() - shownAt < 350) return;
        if (this.choiceHandler) window.removeEventListener('keydown', this.choiceHandler);
        this.choiceHandler = null;
        sfx.play('select');
        clearChildren(this.choicesEl);
        this.textEl.textContent = '';
        res(i);
      };
      opts.forEach((o, i) => {
        const b = h('button', { class: 'choice', disabled: !!o.disabled, type: 'button' },
          h('span', { class: 'num' }, String(i + 1)),
          h('span', {}, fill(o.label, this.playerName), (o.disabled || o.hint) ? h('small', {}, o.disabled || o.hint || '') : null));
        b.addEventListener('click', () => done(i, true));
        buttons.push(b);
        this.choicesEl.append(b);
      });
      this.choiceHandler = (e: KeyboardEvent) => {
        if (e.repeat) return;
        const n = parseInt(e.key, 10);
        if (n >= 1 && n <= opts.length) { e.preventDefault(); done(n - 1); return; }
        if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
          e.preventDefault();
          const dir = e.key === 'ArrowDown' || e.key.toLowerCase() === 's' ? 1 : -1;
          sel = (sel + dir + opts.length) % opts.length;
          buttons.forEach((b, i) => b.classList.toggle('sel', i === sel));
          sfx.play('tick');
        }
        if ((e.key === 'Enter' || e.key === 'e' || e.key === 'E' || e.key === ' ') && sel >= 0) { e.preventDefault(); done(sel); }
      };
      window.addEventListener('keydown', this.choiceHandler);
    });
  }
}
