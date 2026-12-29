import type { EndingId, StatKey } from '../types';
import type { GameState } from '../game/core/state';
import { ENDINGS, type EndingDef } from '../data/endings';
import { clearEndings, loadEndings } from '../game/core/save';
import { sfx } from '../game/systems/audio';
import { gradeOf } from '../minigames/shell';
import { clearChildren, h, isTouch, uiRoot } from './dom';
import { endingSvg } from './endingArt';
import { ICONS } from './icons';
import { settings } from './settingsStore';
import { portraitEl } from './portraits';
import { CAST, COMPANY } from '../data/cast';

function screen(cls: string, ...children: (Node | null)[]) {
  const el = h('div', { class: `screen ${cls}` }, ...children);
  uiRoot().append(el);
  return el;
}

/** Enter key presses the primary button of the top screen. */
function enterTo(btn: HTMLButtonElement, el: HTMLElement) {
  const key = (e: KeyboardEvent) => {
    if (!document.body.contains(el)) { window.removeEventListener('keydown', key); return; }
    if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); btn.click(); }
  };
  window.addEventListener('keydown', key);
}

export type MenuChoice = 'continue' | 'new' | 'endings' | 'settings' | 'howto';

export interface MenuSave { chapter: string; minutes: number; playerName: string }

const CHAPTER_NAME: Record<string, string> = {
  clockin: 'Clock In', inbox: 'Inbox Chaos', finance: 'Finance Chaos', meeting: 'Meeting Madness',
  lunch: 'Lunch Break', emergency: 'Emergency Request', report: 'Management Report', clockout: 'Clock Out',
};

/** The title screen: what the game is, how long it takes, and a way in. */
export function mainMenu(save: MenuSave | null): Promise<MenuChoice> {
  return new Promise((res) => {
    const found = Object.keys(loadEndings()).length;
    const pick = (c: MenuChoice) => { sfx.unlock(); sfx.play('click'); el.remove(); res(c); };
    const btn = (label: string | Node, c: MenuChoice, cls = '') => {
      const b = h('button', { class: `btn ${cls}`, type: 'button' }, label);
      b.addEventListener('click', () => pick(c));
      return b;
    };
    const first = save
      ? btn(h('span', {}, 'Continue', h('small', {}, `${save.playerName}, ${formatClockShort(save.minutes)}, ${CHAPTER_NAME[save.chapter] ?? ''}`)), 'continue', 'primary big')
      : btn('Play', 'new', 'primary big');
    const sound = h('button', { class: 'btn small sound-toggle', type: 'button', 'aria-pressed': String(settings.get().sound) }, '');
    const paintSound = () => { const on = settings.get().sound; sound.textContent = on ? 'Sound: on' : 'Sound: off'; sound.setAttribute('aria-pressed', String(on)); };
    paintSound();
    sound.addEventListener('click', () => { settings.set({ sound: !settings.get().sound }); sfx.unlock(); paintSound(); sfx.play('click'); });
    const cast = h('div', { class: 'cast-row', 'aria-label': 'Your coworkers' },
      (['sunny', 'derek', 'mei', 'theo', 'rosa', 'whitlock'] as const).map((id) => h('div', { class: 'cast-chip', title: `${CAST[id].name}, ${CAST[id].role}` }, portraitEl(id), h('span', {}, id === 'whitlock' ? 'Whitlock' : CAST[id].name))));
    const el = screen('menu',
      h('div', { class: 'title-card card' },
        h('div', { class: 'clip', 'aria-hidden': 'true' }),
        h('div', { class: 'title-top' }, h('span', { class: 'badge-co' }, COMPANY), sound),
        h('div', { class: 'logo' }, h('div', { class: 't1' }, '9 to 5'), h('div', { class: 't2' }, 'Office Survival')),
        h('p', { class: 'pitch' }, 'Your first day at the office. The printer has opinions. So does Derek.'),
        h('div', { class: 'chips' }, h('span', { class: 'chip' }, '12 endings'), h('span', { class: 'chip' }, 'About 15 minutes'), h('span', { class: 'chip' }, 'Keyboard, mouse or touch')),
        cast,
        h('div', { class: 'buttons' },
          first,
          save ? btn('New day (start over)', 'new') : null,
          h('div', { class: 'btn-row' }, btn('How to play', 'howto'), btn(`Endings ${found} of ${ENDINGS.length}`, 'endings')),
          btn('Settings', 'settings', 'small ghost'))));
    first.focus();
  });
}

function formatClockShort(m: number) {
  const hh = Math.floor(m / 60), mm = m % 60;
  return `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${hh >= 12 ? 'PM' : 'AM'}`;
}

export function nameScreen(): Promise<string> {
  return new Promise((res) => {
    const input = h('input', { id: 'pname', maxlength: 16, value: 'Alex', autocomplete: 'off', spellcheck: 'false' }) as HTMLInputElement;
    const go = h('button', { class: 'btn primary', type: 'button' }, 'Clock in');
    const el = screen('dim', h('div', { class: 'panel card' },
      h('h2', {}, 'You got the job!'),
      h('p', {}, 'Junior Associate at Paperclip & Partners. Nobody is sure what the company does anymore, but the coffee is free and the printer is legendary.'),
      h('p', {}, 'Survive one day, from 8:30 to 5:00. How you survive is up to you.'),
      h('div', { class: 'namefield' }, h('label', { for: 'pname' }, 'Your name'), input),
      h('div', { class: 'row' }, go)));
    const submit = () => {
      const name = input.value.replace(/[^\p{L}\p{N} '\-.]/gu, '').trim().slice(0, 16) || 'Alex';
      sfx.play('click');
      el.remove();
      res(name);
    };
    go.addEventListener('click', submit);
    input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') submit(); });
    input.addEventListener('keyup', (e) => e.stopPropagation());
    window.setTimeout(() => { input.focus(); input.select(); }, 50);
  });
}

export function howToPlay(): Promise<void> {
  return new Promise((res) => {
    // Main input is a finger: show touch controls instead of keys nobody can press.
    const touchOnly = !!window.matchMedia?.('(pointer: coarse)').matches;
    const ok = h('button', { class: 'btn primary', type: 'button' }, 'Got it');
    const row = (k: string, v: string) => [h('div', {}, h('span', { class: 'kbd' }, k)), h('div', {}, v)];
    const el = screen('dim', h('div', { class: 'panel card' },
      h('h2', {}, 'How to play'),
      h('div', { class: 'controls-grid' },
        ...(touchOnly ? [
          ...row('Stick', 'Drag to walk around'),
          ...row('Use', 'Talk to someone or use something nearby'),
          ...row('Tap', 'Continue dialogue, pick a choice, or walk to a spot, person or thing'),
          ...row('Objective', 'Tap the current objective to walk to it'),
        ] : [
          ...row('WASD / Arrows', 'Walk around'),
          ...row('E / Space', 'Talk, use things, continue dialogue'),
          ...row('1 to 4', 'Pick a dialogue choice'),
          ...row('Tab', 'Task list'),
          ...row('Esc', 'Pause and settings'),
          ...row('Mouse', 'Click the floor to walk, click a person or thing to walk up and use it'),
          ...row('Objective', 'Click the objective at the top to walk to it'),
        ])),
      !touchOnly && isTouch() ? h('p', {}, 'On touch screens: drag the stick to walk, tap Use to interact, tap choices to answer.') : null,
      h('p', {}, 'Your four stats. Chaos is not always bad.'),
      h('div', { class: 'stat-legend' }, (['energy', 'performance', 'reputation', 'chaos'] as StatKey[]).map((k) =>
        h('div', {}, h('span', { html: ICONS[k], 'aria-hidden': 'true' }), k[0].toUpperCase() + k.slice(1)))),
      h('p', {}, 'There are 12 endings. Your choices, your work and the people you help (or annoy) decide which one you get.'),
      h('div', { class: 'row' }, ok)));
    ok.addEventListener('click', () => { sfx.play('click'); el.remove(); res(); });
    enterTo(ok, el);
    ok.focus();
  });
}

export function settingsScreen(): Promise<void> {
  return new Promise((res) => {
    const body = h('div');
    const render = () => {
      clearChildren(body);
      const s = settings.get();
      const toggle = (label: string, on: boolean, fn: () => void) => {
        const b = h('button', { class: 'btn small toggle', type: 'button', 'aria-pressed': on ? 'true' : 'false' }, on ? 'On' : 'Off');
        b.addEventListener('click', () => { fn(); sfx.play('click'); render(); });
        return h('div', { class: 'setting' }, h('span', {}, label), b);
      };
      const speeds: ('normal' | 'fast' | 'instant')[] = ['normal', 'fast', 'instant'];
      const sp = h('button', { class: 'btn small toggle', type: 'button' }, s.textSpeed[0].toUpperCase() + s.textSpeed.slice(1));
      sp.addEventListener('click', () => { settings.set({ textSpeed: speeds[(speeds.indexOf(s.textSpeed) + 1) % 3] }); sfx.play('click'); render(); });
      body.append(
        toggle('Sound', s.sound, () => settings.set({ sound: !s.sound })),
        toggle('Reduce motion', s.reduceMotion, () => settings.set({ reduceMotion: !s.reduceMotion })),
        h('div', { class: 'setting' }, h('span', {}, 'Text speed'), sp),
        resetRow());
    };
    let armed = false;
    const resetRow = () => {
      const n = Object.keys(loadEndings()).length;
      const b = h('button', { class: `btn small toggle${armed ? ' danger' : ''}`, type: 'button', disabled: n === 0 }, n === 0 ? 'Nothing to reset' : armed ? 'Tap again to confirm' : `Reset (${n} found)`);
      b.addEventListener('click', () => {
        if (!armed) { armed = true; render(); return; }
        clearEndings(); armed = false; sfx.play('click'); render();
      });
      return h('div', { class: 'setting' }, h('span', {}, 'Endings collection'), b);
    };
    render();
    const ok = h('button', { class: 'btn primary', type: 'button' }, 'Done');
    const el = screen('dim', h('div', { class: 'panel card' }, h('h2', {}, 'Settings'), body, h('div', { class: 'row', style: 'margin-top:14px' }, ok)));
    ok.addEventListener('click', () => { el.remove(); res(); });
    ok.focus();
  });
}

export function taskList(state: GameState): Promise<void> {
  return new Promise((res) => {
    const close = h('button', { class: 'btn primary', type: 'button' }, 'Close');
    const tasks = state.data.tasks;
    const el = screen('dim', h('div', { class: 'panel card tasks' },
      h('h3', {}, 'Today\'s tasks'),
      tasks.length ? tasks.map((t) => h('div', { class: `task ${t.done ? 'done' : ''}` }, h('span', { class: 'box' }, t.done ? '✓' : ''), t.label, t.optional ? h('span', { class: 'opt' }, 'optional') : null))
        : h('p', {}, 'Nothing on your list right now. Suspicious.'),
      h('p', { style: 'color:var(--mute);font-weight:700;font-size:14px' }, 'Tip: the red arrow always points at your current task.'),
      h('div', { class: 'row' }, close)));
    const done = () => { window.removeEventListener('keydown', key); el.remove(); res(); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Tab' || e.key === 'Escape') { e.preventDefault(); done(); } };
    window.setTimeout(() => window.addEventListener('keydown', key), 0);
    close.addEventListener('click', done);
    close.focus();
  });
}

export type PauseChoice = 'resume' | 'restart' | 'menu';
export function pauseScreen(): Promise<PauseChoice> {
  return new Promise((res) => {
    const body = h('div', { class: 'stack' });
    const el = screen('dim', h('div', { class: 'panel card' }, h('h2', {}, 'Paused'), h('p', {}, 'The office waits. It\'s good at waiting. It has meetings.'), body));
    const finish = (c: PauseChoice) => { window.removeEventListener('keydown', key); el.remove(); res(c); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); finish('resume'); } };
    window.setTimeout(() => window.addEventListener('keydown', key), 0);
    const main = () => {
      clearChildren(body);
      const b = (label: string, fn: () => void, cls = '') => { const x = h('button', { class: `btn ${cls}`, type: 'button' }, label); x.addEventListener('click', () => { sfx.play('click'); fn(); }); return x; };
      const resume = b('Resume', () => finish('resume'), 'primary');
      body.append(resume,
        b('Settings', async () => { el.classList.add('hidden'); await settingsScreen(); el.classList.remove('hidden'); }),
        b('How to play', async () => { el.classList.add('hidden'); await howToPlay(); el.classList.remove('hidden'); }),
        b('Restart the day', () => confirm('Restart the day? Today\'s progress will be lost.', 'restart')),
        b('Save and quit to menu', () => finish('menu')));
      resume.focus();
    };
    const confirm = (q: string, c: PauseChoice) => {
      clearChildren(body);
      const yes = h('button', { class: 'btn primary', type: 'button' }, 'Yes, restart');
      const no = h('button', { class: 'btn', type: 'button' }, 'Never mind');
      yes.addEventListener('click', () => finish(c));
      no.addEventListener('click', main);
      body.append(h('p', {}, q), h('div', { class: 'row' }, yes, no));
      no.focus();
    };
    main();
  });
}

const STAT_NAMES: Record<StatKey, string> = { energy: 'Energy', performance: 'Performance', reputation: 'Reputation', chaos: 'Chaos' };

export function summaryScreen(state: GameState): Promise<void> {
  return new Promise((res) => {
    const s = state;
    const go = h('button', { class: 'btn primary', type: 'button' }, 'See your ending');
    const grades = (['inbox', 'invoice', 'recon', 'presentation'] as const).map((id) => {
      const r = s.result(id);
      const name = { inbox: 'Inbox', invoice: 'Invoices', recon: 'Bank recon', presentation: 'Presentation' }[id];
      return h('div', {}, name, h('b', {}, r ? gradeOf(r.score) : '-'));
    });
    const hl: string[] = [];
    if (s.num('coffee')) hl.push(`Coffees: ${s.num('coffee')}${s.has('soup') ? ' (one was soup)' : ''}`);
    if (s.num('naps')) hl.push(`Naps: ${s.num('naps')}`);
    if (s.has('replyAll')) hl.push('You replied all to the "Thanks" thread.');
    if (s.num('helpedTheo')) hl.push(`You helped Theo ${s.num('helpedTheo')} time${s.num('helpedTheo') > 1 ? 's' : ''}.`);
    if (s.has('gossipSpread')) hl.push('You spread a rumor about Strategy.');
    if (s.has('stoleYogurt')) hl.push('You ate Derek\'s yogurt.');
    if (s.has('ceoMet')) hl.push('You met the CEO.');
    if (s.num('perMyLastEmail')) hl.push(`You said "Per my last email" ${s.num('perMyLastEmail')} time${s.num('perMyLastEmail') > 1 ? 's' : ''}.`);
    if (s.has('satInBossChair')) hl.push('You sat in Derek\'s chair.');
    if (s.has('lotteryWon')) hl.push('You won the office lottery.');
    if (s.num('printerRage')) hl.push('You hit the printer. It remembers.');
    if (!hl.length) hl.push('A quiet day. Suspiciously quiet.');
    const el = screen('solid', h('div', { class: 'summary card' },
      h('div', { class: 'kicker', style: 'font-weight:800;color:var(--coral2);text-transform:uppercase;letter-spacing:1px;font-size:13px' }, 'End of day'),
      h('h2', {}, `${s.data.playerName}\'s first day`),
      h('div', { class: 'sum-grid' }, (['energy', 'performance', 'reputation', 'chaos'] as StatKey[]).map((k) =>
        h('div', { class: 'sum-stat' }, h('div', { html: ICONS[k], style: 'width:26px;height:26px;margin:0 auto 4px' }), h('div', { class: 'v' }, String(Math.round(s.stats[k]))), h('div', { class: 'k' }, STAT_NAMES[k])))),
      h('div', { class: 'grades' }, grades),
      h('ul', { class: 'highlights' }, hl.slice(0, 7).map((x) => h('li', {}, x))),
      h('div', { class: 'row' }, go)));
    sfx.play('chime');
    go.addEventListener('click', () => { sfx.play('click'); el.remove(); res(); });
    go.focus();
  });
}

export type EndChoice = 'replay' | 'menu';
export function endingScreen(state: GameState, e: EndingDef, isNew: boolean): Promise<EndChoice> {
  return new Promise((res) => {
    const replay = h('button', { class: 'btn primary', type: 'button' }, 'Play the day again');
    const menu = h('button', { class: 'btn', type: 'button' }, 'Main menu');
    const coll = h('button', { class: 'btn', type: 'button' }, 'Endings collection');
    const share = h('button', { class: 'btn yellow', type: 'button' }, 'Copy my result');
    const s = state.stats;
    const shareText = `I got "${e.title}" in 9 to 5: Office Survival. Performance ${Math.round(s.performance)}, Reputation ${Math.round(s.reputation)}, Chaos ${Math.round(s.chaos)}. ${location.href.split('#')[0]}`;
    share.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(shareText); share.textContent = 'Copied!'; }
      catch { share.textContent = 'Copy failed. Select the text below.'; el.querySelector('.share-text')?.classList.remove('hidden'); }
    });
    const el = screen('solid', h('div', { class: 'ending card' },
      h('div', { class: 'kicker' }, `${isNew ? (e.secret ? 'New secret ending!' : 'New ending!') : (e.secret ? 'Secret ending' : 'Ending')} You have found ${Object.keys(loadEndings()).length} of ${ENDINGS.length}`),
      h('h2', {}, e.title),
      h('div', { class: 'scene', html: endingSvg(e.id) }),
      h('p', { style: 'font-size:17px;line-height:1.5;font-weight:700' }, e.text(state)),
      h('div', { class: 'why' }, h('b', {}, 'How you got here'), h('ul', {}, e.why(state).map((w) => h('li', {}, w)))),
      nextTry(e.id),
      h('p', { class: 'share-text hidden', style: 'user-select:text;-webkit-user-select:text;font-size:14px' }, shareText),
      h('div', { class: 'endbtns' }, replay, coll, share, menu)));
    sfx.play(e.id === 'fired_monday' || e.id === 'finance_jail' ? 'bad' : 'fanfare');
    replay.addEventListener('click', () => { el.remove(); res('replay'); });
    menu.addEventListener('click', () => { el.remove(); res('menu'); });
    coll.addEventListener('click', async () => { el.classList.add('hidden'); await collectionScreen(e.id); el.classList.remove('hidden'); });
    replay.focus();
  });
}

/** One locked ending's hint, so the player has a reason to try a different day. */
function nextTry(current: EndingId): HTMLElement | string {
  const got = loadEndings();
  const locked = ENDINGS.filter((x) => !got[x.id] && x.id !== current);
  if (!locked.length) return h('p', { class: 'next-try' }, h('b', {}, 'All 12 endings found. '), 'Derek would like to schedule a meeting about it.');
  const pick = locked[Math.floor(Math.random() * locked.length)];
  return h('p', { class: 'next-try' }, h('b', {}, `${locked.length} still locked. Next time, try: `), pick.hint);
}

export function collectionScreen(highlight?: EndingId): Promise<void> {
  return new Promise((res) => {
    const got = loadEndings();
    const ok = h('button', { class: 'btn primary', type: 'button' }, 'Back');
    const el = screen('dim', h('div', { class: 'panel card', style: 'width:min(760px,100%)' },
      h('h2', {}, `Endings: ${Object.keys(got).length} of ${ENDINGS.length}`),
      h('p', {}, 'Locked endings show a hint. Secret endings are rarer.'),
      h('div', { class: 'collection' }, ENDINGS.map((e) => {
        const n = got[e.id];
        return h('div', { class: `coll ${n ? '' : 'locked'}`, style: highlight === e.id ? 'background:#fff1c9' : '' },
          n ? e.title : e.secret ? 'Secret ending' : '???',
          h('small', {}, n ? `Seen ${n} time${n > 1 ? 's' : ''}` : e.hint));
      })),
      h('div', { class: 'row', style: 'margin-top:14px' }, ok)));
    ok.addEventListener('click', () => { el.remove(); res(); });
    ok.focus();
  });
}
