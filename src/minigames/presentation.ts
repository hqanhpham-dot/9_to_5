import type { MinigameResult } from '../types';
import type { GameState } from '../game/core/state';
import { sfx } from '../game/systems/audio';
import { clearChildren, h } from '../ui/dom';
import { portraitEl } from '../ui/portraits';
import { Shell } from './shell';

type Chart = 'bar' | 'pie' | 'line' | 'big' | 'pie3d';
interface Metric { id: string; title: string; value: string; relevant: boolean; kind: 'share' | 'count' | 'joke'; num: number; of?: number }

const CHARTS: { id: Chart; label: string }[] = [
  { id: 'big', label: 'One big number' },
  { id: 'bar', label: 'Bar chart' },
  { id: 'pie', label: 'Pie chart' },
  { id: 'line', label: 'Line chart' },
  { id: 'pie3d', label: '3D exploding pie' },
];

function chartScore(m: Metric, c: Chart) {
  if (c === 'pie3d') return 0;
  if (m.kind === 'share') return c === 'pie' || c === 'big' ? 2 : c === 'bar' ? 1 : 0;
  if (m.kind === 'count') return c === 'bar' || c === 'big' ? 2 : c === 'line' ? 1 : 0;
  return 1;
}

function chartSvg(m: Metric, c: Chart) {
  const C1 = '#5a9bd4', C2 = '#ff7a6b', C3 = '#8ed9b8', N = '#23304a';
  const share = m.of ? m.num / m.of : 0.6;
  if (c === 'big') return `<svg viewBox="0 0 300 120"><text x="150" y="82" text-anchor="middle" font-family="Baloo 2, sans-serif" font-weight="800" font-size="70" fill="${C2}" stroke="${N}" stroke-width="2" paint-order="stroke">${m.value}</text></svg>`;
  if (c === 'bar') {
    const vals = m.kind === 'joke' ? [0.4, 0.9, 0.2] : [share * 0.6, share * 0.8, share];
    return `<svg viewBox="0 0 300 120">${vals.map((v, i) => `<rect x="${50 + i * 75}" y="${110 - v * 90}" width="50" height="${v * 90}" rx="6" fill="${[C1, C3, C2][i]}" stroke="${N}" stroke-width="3"/>`).join('')}<line x1="30" y1="110" x2="280" y2="110" stroke="${N}" stroke-width="3"/></svg>`;
  }
  if (c === 'line') return `<svg viewBox="0 0 300 120"><polyline points="30,90 90,70 150,80 210,40 270,30" fill="none" stroke="${C1}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><line x1="30" y1="110" x2="280" y2="110" stroke="${N}" stroke-width="3"/></svg>`;
  const a = share * Math.PI * 2;
  const x = 150 + 50 * Math.sin(a), y = 60 - 50 * Math.cos(a);
  const large = share > 0.5 ? 1 : 0;
  if (c === 'pie') return `<svg viewBox="0 0 300 120"><circle cx="150" cy="60" r="50" fill="${C3}" stroke="${N}" stroke-width="3"/><path d="M150 60 L150 10 A50 50 0 ${large} 1 ${x} ${y} Z" fill="${C2}" stroke="${N}" stroke-width="3"/></svg>`;
  return `<svg viewBox="0 0 300 120"><g transform="rotate(-8 150 60)">${[0, 1, 2, 3, 4].map((i) => `<path d="M${150 + Math.cos(i * 1.25) * 14} ${62 + Math.sin(i * 1.25) * 10} l${Math.cos(i * 1.25) * 60} ${Math.sin(i * 1.25) * 30} l${Math.cos(i * 1.25 + 1) * 40} ${Math.sin(i * 1.25 + 1) * 20} z" fill="${[C1, C2, C3, '#f5c95c', '#b06bd6'][i]}" stroke="${N}" stroke-width="3"/>`).join('')}</g><text x="150" y="116" text-anchor="middle" font-size="12" font-weight="800" fill="${N}">(it's spinning)</text></svg>`;
}

function buildMetrics(s: GameState): Metric[] {
  const inv = s.result('invoice');
  const rec = s.result('recon');
  const mail = s.result('inbox');
  const invRight = inv?.correct ?? 0;
  const matched = rec ? rec.correct : 0;
  const caught = (inv ? inv.correct : 0) + (rec ? Math.round(rec.correct / 2) : 0);
  return [
    { id: 'invoices', title: 'Invoices checked correctly', value: `${invRight}/7`, relevant: true, kind: 'share', num: invRight, of: 7 },
    { id: 'recon', title: 'Bank lines reconciled', value: `${matched}/11`, relevant: true, kind: 'share', num: matched, of: 11 },
    { id: 'errors', title: 'Errors caught before payment', value: String(caught), relevant: true, kind: 'count', num: caught },
    { id: 'emails', title: 'Emails sorted', value: `${mail?.correct ?? 0}/12`, relevant: false, kind: 'share', num: mail?.correct ?? 0, of: 12 },
    { id: 'coffee', title: 'Coffees consumed', value: String(s.num('coffee')), relevant: false, kind: 'joke', num: s.num('coffee') },
    { id: 'vibes', title: 'Team vibes', value: 'Immaculate', relevant: false, kind: 'joke', num: 1 },
  ];
}

interface Slide { kind: 'title' | 'metric' | 'end'; metric?: Metric; chart?: Chart }

export async function playPresentation(s: GameState): Promise<MinigameResult> {
  const shell = new Shell('Presentation Disaster: Slides');
  await shell.intro({
    kicker: 'Mini-game 4 of 4', title: 'Presentation Disaster', speaker: 'derek', mood: 'happy',
    line: '"Three slides. Or forty-seven. Strategic but simple. You\'ll know it when you see it. I won\'t."',
    rules: ['Pick the three numbers that matter for today\'s work.', 'Give each one a chart that fits. Share of a total: pie or one big number. A count: bars or one big number.', 'Put the slides in order, then survive the live presentation.'],
    controls: 'Click or tap everything. Number keys work for live questions.',
  });

  const metrics = buildMetrics(s);
  let points = 0;
  const maxPoints = 22;
  const notes: string[] = [];
  const flags: Record<string, boolean | number> = {};
  let corporate = 0;

  const step = <T,>(fn: (done: (v: T) => void) => void) => new Promise<T>((res) => fn(res));

  // ---------- Step 1: pick metrics ----------
  const picked = await step<Metric[]>((done) => {
    const sel = new Set<string>();
    const render = () => {
      clearChildren(shell.body);
      shell.meta.textContent = 'Step 1 of 4';
      const brief = s.has('clarifiedBrief')
        ? 'Your notes from the meeting: "Invoices cleared, cash matched, errors caught."'
        : s.has('vagueBrief') ? 'Your notes from the meeting: "Strategic. Simple. Detailed. Short." That\'s it. That\'s the note.'
          : 'Derek\'s brief: "Show what we got done today." Helpful.';
      const go = h('button', { class: 'btn primary', type: 'button', disabled: sel.size !== 3 }, 'Next: charts');
      go.addEventListener('click', () => done(metrics.filter((m) => sel.has(m.id))));
      shell.body.append(h('div', { class: 'mg-intro', style: 'max-width:760px' },
        h('div', { class: 'step-label' }, 'Pick exactly 3 numbers for your slides'),
        h('div', { class: 'speech' }, h('div', {}, brief)),
        h('div', { class: 'picker' }, metrics.map((m) => {
          const b = h('button', { class: `pick ${sel.has(m.id) ? 'on' : ''}`, type: 'button', 'aria-pressed': sel.has(m.id) }, m.title, h('small', {}, m.value));
          b.addEventListener('click', () => { if (sel.has(m.id)) sel.delete(m.id); else if (sel.size < 3) sel.add(m.id); sfx.play('tick'); render(); });
          return b;
        })),
        h('div', {}, go)));
    };
    render();
  });
  for (const m of picked) {
    if (m.relevant) points += 2;
    else notes.push(`"${m.title}" doesn't say anything about today's work.${m.id === 'vibes' ? ' Even if the vibes were immaculate.' : ''}`);
  }

  // ---------- Step 2: charts ----------
  const slides: Slide[] = await step<Slide[]>((done) => {
    const charts = new Map<string, Chart>();
    let cur = 0;
    const render = () => {
      clearChildren(shell.body);
      shell.meta.textContent = 'Step 2 of 4';
      const m = picked[cur];
      const ch = charts.get(m.id);
      const allSet = picked.every((p) => charts.has(p.id));
      const go = h('button', { class: 'btn primary', type: 'button', disabled: !allSet }, 'Next: order');
      go.addEventListener('click', () => done(picked.map((p) => ({ kind: 'metric' as const, metric: p, chart: charts.get(p.id)! }))));
      const slide = h('div', { class: 'slide' }, h('div', { class: 'stitle' }, m.title), h('div', { class: 'chart', html: ch ? chartSvg(m, ch) : '<svg viewBox="0 0 300 120"><text x="150" y="66" text-anchor="middle" font-size="16" font-weight="800" fill="#9aa3b5">Pick a chart</text></svg>' }));
      shell.body.append(h('div', { class: 'deck' },
        h('div', { class: 'side' }, picked.map((p, i) => {
          const t = h('button', { class: `thumb ${i === cur ? 'active' : ''}`, type: 'button' }, `Slide ${i + 1}`, h('small', {}, p.title), h('small', {}, charts.has(p.id) ? CHARTS.find((c) => c.id === charts.get(p.id))!.label : 'No chart yet'));
          t.addEventListener('click', () => { cur = i; render(); });
          return t;
        })),
        h('div', { class: 'deck-main' },
          h('div', { class: 'step-label' }, `Choose a chart for "${m.title}" (${m.value})`),
          h('div', { class: 'picker' }, CHARTS.map((c) => {
            const b = h('button', { class: `pick ${ch === c.id ? 'on' : ''}`, type: 'button' }, c.label);
            b.addEventListener('click', () => {
              charts.set(m.id, c.id);
              sfx.play('tick');
              const nextOpen = picked.findIndex((p) => !charts.has(p.id));
              if (nextOpen >= 0 && nextOpen !== cur) window.setTimeout(() => { cur = nextOpen; render(); }, 350);
              render();
            });
            return b;
          })),
          slide, h('div', {}, go))));
    };
    render();
  });
  for (const sl of slides) {
    const sc = chartScore(sl.metric!, sl.chart!);
    points += sc;
    if (sc === 0) notes.push(sl.chart === 'pie3d' ? 'The 3D exploding pie made someone in the front row dizzy.' : `A ${sl.chart} chart doesn't fit "${sl.metric!.title}".`);
  }

  // ---------- Step 3: order ----------
  const full: Slide[] = [{ kind: 'end' }, ...slides, { kind: 'title' }];
  const ordered = await step<Slide[]>((done) => {
    const arr = [...full];
    let sel = 0;
    const name = (sl: Slide) => (sl.kind === 'title' ? 'Title: "Today in Finance"' : sl.kind === 'end' ? '"Questions?"' : sl.metric!.title);
    const render = () => {
      clearChildren(shell.body);
      shell.meta.textContent = 'Step 3 of 4';
      const move = (d: number) => {
        const j = sel + d;
        if (j < 0 || j >= arr.length) return;
        [arr[sel], arr[j]] = [arr[j], arr[sel]];
        sel = j;
        sfx.play('tick');
        render();
      };
      const up = h('button', { class: 'btn small', type: 'button' }, '▲ Move up');
      const down = h('button', { class: 'btn small', type: 'button' }, '▼ Move down');
      up.addEventListener('click', () => move(-1));
      down.addEventListener('click', () => move(1));
      const go = h('button', { class: 'btn primary', type: 'button' }, 'Present it');
      go.addEventListener('click', () => done(arr));
      shell.body.append(h('div', { class: 'mg-intro', style: 'max-width:640px' },
        h('div', { class: 'step-label' }, 'Put the slides in order. Select one, then move it.'),
        h('div', { class: 'stack' }, arr.map((sl, i) => {
          const t = h('button', { class: `thumb ${i === sel ? 'active' : ''}`, type: 'button' }, `${i + 1}. ${name(sl)}`);
          t.addEventListener('click', () => { sel = i; render(); });
          return t;
        })),
        h('div', { class: 'row' }, up, down), h('div', {}, go)));
    };
    render();
  });
  if (ordered[0].kind === 'title' && ordered[ordered.length - 1].kind === 'end') points += 2;
  else if (ordered[0].kind === 'end') notes.push('You opened with "Questions?" Derek had several.');
  else notes.push('The title slide and "Questions?" ended up somewhere in the middle.');

  // ---------- Step 4: live ----------
  const audience = h('div', { class: 'audience' }, portraitEl('derek'), portraitEl('mei'), portraitEl('theo'), s.has('ceoMet') ? portraitEl('whitlock') : portraitEl('rosa'));
  const firstMetric = ordered.find((x) => x.kind === 'metric')!;
  const slideEl = h('div', { class: 'slide' }, h('div', { class: 'stitle' }, firstMetric.metric!.title), h('div', { class: 'chart', html: chartSvg(firstMetric.metric!, firstMetric.chart!) }));

  const ask = (who: string, text: string, opts: string[]) => step<number>((done) => {
    clearChildren(shell.body);
    shell.meta.textContent = 'Step 4 of 4: live';
    const q = h('div', { class: 'q' }, h('div', { class: 'who' }, who), text);
    const choices = h('div', { class: 'choices', style: 'width:min(640px,100%)' }, opts.map((o, i) => {
      const b = h('button', { class: 'choice', type: 'button' }, h('span', { class: 'num' }, String(i + 1)), h('span', {}, o));
      b.addEventListener('click', () => { window.removeEventListener('keydown', key); sfx.play('select'); done(i); });
      return b;
    }));
    const key = (e: KeyboardEvent) => { const n = parseInt(e.key, 10); if (n >= 1 && n <= opts.length) { window.removeEventListener('keydown', key); done(n - 1); } };
    window.addEventListener('keydown', key);
    shell.onCleanup(() => window.removeEventListener('keydown', key));
    shell.body.append(h('div', { class: 'live' }, h('div', { class: 'stage' }, slideEl), audience, q, choices));
  });

  // Slide count.
  const c1 = await ask('Derek', '"Love it. Can we get it to forty-seven slides? Forty-seven feels thorough."', [
    'Keep it short. Clear beats long.',
    'Add 44 slides of the same chart.',
    'Add one slide that just says "47."',
  ]);
  if (c1 === 0) { points += 2; if (s.has('meiTip')) shell.feedback('Mei was right. He never counts. He just nods.', 'good'); }
  else if (c1 === 1) { corporate++; notes.push('44 extra slides. Theo fell asleep around slide 30.'); }
  else { points += 1; shell.feedback('Derek counts it as 47. Technically correct.', 'info'); }

  // Projector disaster: mash to fix.
  await step<void>((done) => {
    clearChildren(shell.body);
    slideEl.classList.add('off');
    sfx.play('bad');
    let taps = 0;
    const need = 5;
    const start = performance.now();
    const btn = h('button', { class: 'btn yellow', type: 'button' }, `Wiggle the cable (${need})`);
    const alt = h('button', { class: 'btn small', type: 'button' }, 'Just talk without slides');
    const finish = (fixed: boolean) => {
      window.removeEventListener('keydown', key);
      slideEl.classList.remove('off');
      if (fixed) { const t = (performance.now() - start) / 1000; if (t < 6) points += 2; else points += 1; shell.feedback('The projector flickers back. Theo applauds. Alone.', 'good'); }
      else { points += 1; shell.feedback('You keep going without slides. It\'s honestly kind of clear.', 'info'); }
      window.setTimeout(done, 900);
    };
    const tap = () => { taps++; sfx.play('tick'); btn.textContent = `Wiggle the cable (${Math.max(0, need - taps)})`; btn.animate([{ transform: 'rotate(-4deg)' }, { transform: 'rotate(4deg)' }, { transform: 'none' }], { duration: 120 }); if (taps >= need) finish(true); };
    const key = (e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter' || e.key === 'e') { e.preventDefault(); tap(); } };
    btn.addEventListener('click', tap);
    alt.addEventListener('click', () => finish(false));
    window.addEventListener('keydown', key);
    shell.onCleanup(() => window.removeEventListener('keydown', key));
    shell.body.append(h('div', { class: 'live' }, h('div', { class: 'stage' }, slideEl), h('div', { class: 'q' }, h('div', { class: 'who' }, 'Disaster'), 'The projector goes black. Everyone looks at you. Then at the projector. Then at you.'), h('div', { class: 'row' }, btn, alt)));
    btn.focus();
  });

  // Strategic.
  const c3 = await ask('Derek', '"Great. Can you make it more... strategic?"', [
    'Ask: "Which decision should this help us make?"',
    'Add the word "Strategic" to every title.',
    'Add a big arrow pointing up.',
  ]);
  if (c3 === 0) { points += 2; shell.feedback('Derek: "Ooh. The budget decision." He looks genuinely moved.', 'good'); }
  else if (c3 === 1) { points += 1; corporate++; shell.feedback('Every title now starts with "Strategic." Derek nods slowly.', 'info'); }
  else { points += 1; shell.feedback('The arrow goes up. So does Derek\'s mood. Nobody knows why.', 'info'); }

  // Number that doesn't exist.
  const c4 = await ask(s.has('ceoMet') ? 'Ms. Whitlock' : 'Rosa', '"What will next quarter\'s number be?"', [
    '"I don\'t have that yet. I\'ll follow up by Friday."',
    '"Forty-two percent." (You made that up.)',
    '"Per my last email."',
  ]);
  if (c4 === 0) { points += 2; if (s.has('meiTip')) shell.feedback('Mei gives you a tiny thumbs up from the back.', 'good'); }
  else if (c4 === 1) { flags.madeUpNumber = true; notes.push('You invented "42 percent." It\'s in the board minutes now. Forever.'); }
  else { flags.perMyLastEmail = true; corporate++; notes.push('"Per my last email." There was no last email. The room felt it.'); }
  if (corporate) flags.corporate = corporate;

  const score = Math.min(100, Math.round((points / maxPoints) * 100));
  const correctish = Math.round((points / maxPoints) * 10);
  const r: MinigameResult = { score, correct: correctish, total: 10, notes, flags };
  const comment = score >= 80 ? 'Clear, short, and nobody fell asleep. A miracle in this building.' : score >= 50 ? 'The deck survived. So did you. Mostly.' : 'Somewhere, a 3D pie is still spinning.';
  await shell.result(r, comment);
  shell.close();
  return r;
}
