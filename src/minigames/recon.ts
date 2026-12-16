import type { MinigameResult } from '../types';
import type { GameState } from '../game/core/state';
import { sfx } from '../game/systems/audio';
import { clearChildren, h } from '../ui/dom';
import { Shell } from './shell';

interface Row { id: string; side: 'bank' | 'book'; date: string; desc: string; amt: number; group?: string }

/** Rows that share a group can be matched to each other. Rows without a partner should be flagged. */
export const BANK: Row[] = [
  { id: 'b1', side: 'bank', date: '03 Oct', desc: 'COMFY SEATS CO', amt: -480, group: 'chairs' },
  { id: 'b2', side: 'bank', date: '04 Oct', desc: 'CAFE ROYALE', amt: -36.5, group: 'coffee' },
  { id: 'b3', side: 'bank', date: '05 Oct', desc: 'BAGEL BROS', amt: -96, group: 'bagels' },
  { id: 'b4', side: 'bank', date: '05 Oct', desc: 'BAGEL BROS', amt: -96, group: 'bagels' },
  { id: 'b5', side: 'bank', date: '06 Oct', desc: 'NORTHWIND LTD', amt: 2400 },
  { id: 'b6', side: 'bank', date: '07 Oct', desc: 'HELP', amt: -0.01 },
];
export const BOOK: Row[] = [
  { id: 'k1', side: 'book', date: '03 Oct', desc: 'Office chairs (INV-301)', amt: -480, group: 'chairs' },
  { id: 'k2', side: 'book', date: '04 Oct', desc: 'Office equipment: "ergonomic coffee"', amt: -36.5, group: 'coffee' },
  { id: 'k3', side: 'book', date: '05 Oct', desc: 'Team breakfast (INV-288)', amt: -96, group: 'bagels' },
  { id: 'k4', side: 'book', date: '06 Oct', desc: 'Northwind payment received', amt: 2400.01 },
  { id: 'k5', side: 'book', date: '07 Oct', desc: 'Toner (PO-2050)', amt: -140 },
];

const FLAG_REASON: Record<string, string> = {
  b4: 'Bagel Bros took the money twice. Only one breakfast was booked. Flag the second one.',
  b5: 'The bank got $2,400.00. Our books say $2,400.01. A mysterious one cent. Flag it.',
  k4: 'Our books say $2,400.01, the bank says $2,400.00. Someone typed a cent too many. Flag it.',
  b6: 'A one-cent payment called HELP. Nobody booked it. Flag it, then maybe call someone.',
  k5: 'We booked the toner, but the money hasn\'t left the bank yet. It doesn\'t match anything today. Flag it.',
};

const money = (n: number) => `${n < 0 ? '-' : '+'}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export async function playRecon(_s: GameState): Promise<MinigameResult> {
  const shell = new Shell('Bank Reconciliation');
  await shell.intro({
    kicker: 'Mini-game 3 of 4', title: 'Bank Reconciliation', speaker: 'mei',
    line: '"The bank says one thing. Our books say another. Pair up the lines that are the same payment."',
    rules: ['Click a bank line, then the matching line in our books. Same payment, same exact amount.', 'If a line has no partner, select it and press Flag.', 'Close is not equal. $0.01 off is not a match.'],
    controls: 'Click or tap two lines to match. Select one line and press F (or the button) to flag.',
  });

  const state = new Map<string, 'open' | 'matched' | 'flagged'>();
  [...BANK, ...BOOK].forEach((r) => state.set(r.id, 'open'));
  const pairs: [string, string][] = [];
  let selected: Row | null = null;
  let mistakes = 0;
  const notes: string[] = [];
  const all = [...BANK, ...BOOK];

  return new Promise((resolve) => {
    let finished = false;

    const render = () => {
      clearChildren(shell.body);
      const open = all.filter((r) => state.get(r.id) === 'open').length;
      shell.meta.textContent = `${open} lines left`;
      const col = (title: string, rows: Row[]) => h('div', {}, h('h4', {}, title), h('div', { class: 'rows' }, rows.map((r) => {
        const st = state.get(r.id)!;
        const pairNo = pairs.findIndex((p) => p.includes(r.id));
        const b = h('button', { class: `txrow ${st} ${selected?.id === r.id ? 'sel' : ''}`, type: 'button', disabled: st !== 'open', 'aria-pressed': selected?.id === r.id },
          h('span', { class: 'd' }, r.date),
          h('span', {}, r.desc, st === 'flagged' ? h('span', { class: 'pair', style: 'margin-left:6px;background:#b06bd6' }, 'flagged') : pairNo >= 0 ? h('span', { class: 'pair', style: 'margin-left:6px' }, `pair ${pairNo + 1}`) : null),
          h('span', { class: 'amt' }, money(r.amt)));
        b.addEventListener('click', () => pick(r));
        return b;
      })));
      const flagBtn = h('button', { class: 'btn small', type: 'button', disabled: !selected }, 'Flag selected line', h('span', { class: 'kbd' }, 'F'));
      flagBtn.addEventListener('click', () => flag());
      const doneBtn = h('button', { class: 'btn small primary', type: 'button' }, open ? 'I\'m done' : 'Finish');
      doneBtn.addEventListener('click', () => void finish());
      shell.body.append(h('div', { class: 'recon' }, col('🏦 Bank statement', BANK), col('📒 Our books', BOOK)), h('div', { class: 'recon-actions' }, flagBtn, doneBtn));
      if (!open) void finish();
    };

    const pick = (r: Row) => {
      if (state.get(r.id) !== 'open' || finished) return;
      sfx.play('tick');
      if (!selected || selected.id === r.id) { selected = selected?.id === r.id ? null : r; render(); return; }
      if (selected.side === r.side) { selected = r; render(); return; }
      const a = selected;
      const b = r;
      selected = null;
      if (a.group && a.group === b.group) {
        state.set(a.id, 'matched');
        state.set(b.id, 'matched');
        pairs.push([a.id, b.id]);
        shell.feedback(a.group === 'coffee' ? 'It matches. It\'s still coffee, not "office equipment." Mei will fix the label. Again.' : 'Match! Same payment, same amount.', 'good', 2200);
      } else {
        mistakes++;
        const diff = Math.abs(a.amt - b.amt);
        const why = diff > 0 && diff < 0.05 ? `So close: ${money(a.amt)} vs ${money(b.amt)}. Close isn't equal. That one should be flagged.` : diff === 0 ? 'Same amount, different payment. Check what it was for.' : `Those don't match: ${money(a.amt)} vs ${money(b.amt)}.`;
        shell.feedback(why, 'bad', 2800);
        if (notes.length < 4) notes.push(why);
      }
      render();
    };

    const flag = () => {
      if (!selected || finished) return;
      const r = selected;
      selected = null;
      // One of the two identical Bagel Bros bank lines is the duplicate. Flagging either is right, once.
      const other = r.id === 'b3' ? 'b4' : r.id === 'b4' ? 'b3' : '';
      const shouldFlag = !r.group || (other !== '' && state.get(other) !== 'flagged');
      state.set(r.id, 'flagged');
      if (shouldFlag) shell.feedback(FLAG_REASON[r.id] ?? FLAG_REASON.b4, 'good', 2600);
      else {
        mistakes++;
        const why = `"${r.desc}" had a partner on the other side. It should have been matched, not flagged.`;
        shell.feedback(why, 'bad', 2800);
        notes.push(why);
      }
      sfx.play('pop');
      render();
    };

    const finish = async () => {
      if (finished) return;
      finished = true;
      // Score every line: matched lines that belong to a pair, flagged lines with no partner.
      let good = 0;
      const flags: Record<string, boolean> = {};
      for (const r of all) {
        if (r.id === 'b3' || r.id === 'b4') continue;
        const st = state.get(r.id);
        const needsFlag = !r.group;
        if (st === 'matched' && !needsFlag) good++;
        else if (st === 'flagged' && needsFlag) good++;
        else if (st === 'open') notes.push(needsFlag ? `${r.desc}: ${FLAG_REASON[r.id] ?? 'No partner. Should be flagged.'}` : `${r.desc}: had a match you didn't pair.`);
      }
      // The Bagel Bros pair: one line matches our breakfast, the other is the duplicate.
      const bagel = [state.get('b3'), state.get('b4')];
      if (bagel.includes('matched')) good++;
      if (bagel.includes('flagged')) good++;
      if (!bagel.includes('flagged')) { flags.missedDuplicate = true; notes.push(FLAG_REASON.b4); }
      const total = all.length;
      const raw = Math.max(0, good - mistakes * 0.5);
      const score = Math.round((raw / total) * 100);
      const r: MinigameResult = { score, correct: good, total, notes: notes.slice(0, 5), flags };
      const comment = score >= 85 ? 'The bank and the books agree. Mei would like a moment alone.' : score >= 55 ? 'Mostly reconciled. A few lines are still arguing.' : 'The bank and the books are now in couples therapy.';
      await shell.result(r, comment);
      shell.close();
      resolve(r);
    };

    shell.listen('keydown', (e) => {
      if (e.repeat || finished) return;
      if (e.key === 'f' || e.key === 'F') { e.preventDefault(); flag(); }
    });
    render();
  });
}
