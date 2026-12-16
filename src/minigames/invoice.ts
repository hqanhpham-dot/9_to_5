import type { MinigameResult } from '../types';
import type { GameState } from '../game/core/state';
import { sfx } from '../game/systems/audio';
import { clearChildren, h } from '../ui/dom';
import { Shell } from './shell';

type Verdict = 'approve' | 'duplicate' | 'amount' | 'missing' | 'fake';

interface Doc { title: string; tag: string; file?: string; lines: [string, string, boolean?][]; style?: 'blurry' | 'menu' }
interface Case { po: Doc | null; inv: Doc; answer: Verdict; why: string; yes: string; flag?: 'approvedFake' | 'approvedMenu' }

const PAID = ['INV-271', 'INV-288', 'INV-290'];

export const CASES: Case[] = [
  {
    po: { title: 'PO-2041', tag: 'Purchase order', lines: [['Supplier', 'Comfy Seats Co'], ['Item', 'Office chair x4'], ['Total', '$480.00']] },
    inv: { title: 'INV-301', tag: 'Invoice', file: 'comfy_seats_inv301.pdf', lines: [['From', 'Comfy Seats Co'], ['PO number', 'PO-2041'], ['Item', 'Office chair x4'], ['Total', '$480.00'], ['Bank', 'Northbank 22-0198']] },
    answer: 'approve', why: 'Same supplier, same PO, same items, same total. That one was clean.', yes: 'Clean. Same PO, same items, same total. Approved.',
  },
  {
    po: { title: 'PO-2033', tag: 'Purchase order', lines: [['Supplier', 'Bagel Bros'], ['Item', 'Team breakfast'], ['Total', '$96.00']] },
    inv: { title: 'INV-288', tag: 'Invoice', file: 'bagels.pdf', lines: [['From', 'Bagel Bros'], ['PO number', 'PO-2033'], ['Item', 'Team breakfast'], ['Total', '$96.00'], ['Bank', 'Citybank 10-4471']] },
    answer: 'duplicate', why: 'INV-288 is already on the "Already paid" list. Paying it again pays twice.', yes: 'Yes. INV-288 was already paid. Bagel Bros tried their luck.',
  },
  {
    po: { title: 'PO-2050', tag: 'Purchase order', lines: [['Supplier', 'InkWell Supplies'], ['Item', 'Printer toner x2'], ['Total', '$140.00']] },
    inv: { title: 'INV-305', tag: 'Invoice', file: 'inkwell_305.pdf', lines: [['From', 'InkWell Supplies'], ['PO number', 'PO-2050'], ['Item', 'Printer toner x2'], ['Total', '$1,400.00', true], ['Bank', 'Northbank 31-0077']] },
    answer: 'amount', why: 'The PO says $140. The invoice says $1,400. Someone added a zero. Toner is expensive, but not that expensive.', yes: 'Good catch. $140 became $1,400. That\'s a very confident zero.',
  },
  {
    po: { title: 'PO-2052', tag: 'Purchase order', lines: [['Supplier', 'Greenleaf Plants'], ['Item', 'Office plants x6'], ['Total', '$210.00']] },
    inv: { title: 'INV-???', tag: 'Invoice', file: 'plants.pdf', lines: [['From', 'Greenleaf Plants'], ['PO number', '(blank)', true], ['Item', 'Office plants x6'], ['Total', '$210.00'], ['Bank', '(blank)', true]] },
    answer: 'missing', why: 'No PO number and no bank details. You can\'t pay it until they send those.', yes: 'Right. No PO, no bank details, no payment.',
  },
  {
    po: null,
    inv: { title: 'Luigi\'s Lunch', tag: '???', file: 'menu_scan.jpg', style: 'menu', lines: [['Pasta of the day', '$14'], ['Garlic bread', '$5'], ['Tiramisu', '$7'], ['Note', '"pls pay - Derek"']] },
    answer: 'fake', why: 'That\'s a lunch menu. Derek wrote "pls pay" on it. It is not an invoice.', yes: 'Correct. It\'s a menu. The tiramisu does look good, though.', flag: 'approvedMenu',
  },
  {
    po: { title: 'PO-2058', tag: 'Purchase order', lines: [['Supplier', 'Sparkle Cleaning'], ['Item', 'Monthly cleaning'], ['Total', '$300.00']] },
    inv: { title: 'INV-312', tag: 'Invoice', file: 'FINAL_FINAL_REALLY_FINAL.pdf', lines: [['From', 'Sparkle Cleaning'], ['PO number', 'PO-2058'], ['Item', 'Monthly cleaning'], ['Total', '$300.00'], ['Bank', 'Northbank 40-1123']] },
    answer: 'approve', why: 'Silly file name, but everything matches. Approve it.', yes: 'Yes. The file name is a cry for help, but the invoice is fine.',
  },
  {
    po: null,
    inv: { title: 'INV-9999', tag: 'Invoice', file: 'Screenshot (2) of Screenshot.png', style: 'blurry', lines: [['From', 'Totally Real Supplies Ltd'], ['PO number', 'PO-9999', true], ['Item', '"Consulting"'], ['Total', '$9,999.99'], ['Bank', 'Ask Kevin', true]] },
    answer: 'fake', why: 'No matching PO, "consulting," a blurry screenshot, and the bank is "Ask Kevin." Suspicious. Reject.', yes: 'Correct. Nobody should ever pay "Ask Kevin."', flag: 'approvedFake',
  },
];

const STAMPS: { id: Verdict; label: string; key: string }[] = [
  { id: 'approve', label: 'Approve', key: '1' },
  { id: 'duplicate', label: 'Reject: already paid', key: '2' },
  { id: 'amount', label: 'Reject: wrong amount', key: '3' },
  { id: 'missing', label: 'Reject: missing info', key: '4' },
  { id: 'fake', label: 'Reject: not real / not an invoice', key: '5' },
];

function docEl(d: Doc | null, kind: 'po' | 'inv') {
  if (!d) return h('div', { class: 'doc' }, h('h4', {}, 'Purchase order', h('span', { class: 'tag' }, 'none')), h('div', { style: 'font-weight:700;color:var(--mute)' }, 'No matching purchase order found in the system.'));
  return h('div', { class: `doc ${d.style === 'blurry' ? 'blurry' : ''} ${d.style === 'menu' ? 'menu-doc' : ''}`, 'data-kind': kind },
    h('h4', {}, d.title, h('span', { class: 'tag' }, d.tag)),
    d.file ? h('div', { class: 'file' }, d.file) : null,
    h('div', { class: 'content' }, d.lines.map(([k, v, odd]) => h('div', { class: `line ${v.startsWith('(blank') ? 'missing' : ''}` }, h('span', {}, k), h('span', { class: odd && kind === 'inv' ? 'odd' : '' }, v)))));
}

export async function playInvoice(_s: GameState): Promise<MinigameResult> {
  const shell = new Shell('Invoice Chaos: Accounts Payable');
  await shell.intro({
    kicker: 'Mini-game 2 of 4', title: 'Invoice Chaos', speaker: 'mei', mood: 'tired',
    line: '"Compare each invoice with its purchase order. If they match, approve. If not, reject and say why."',
    rules: ['Left: what we ordered. Middle: what they billed us.', 'Check the "Already paid" list. We don\'t pay twice.', 'Wrong total, missing details, or obviously fake? Reject with the right reason.'],
    controls: 'Click a stamp, or press 1 to 5.',
  });

  let i = 0;
  let correct = 0;
  const notes: string[] = [];
  const flags: Record<string, boolean> = {};

  return new Promise((resolve) => {
    let locked = false;
    const render = () => {
      clearChildren(shell.body);
      shell.meta.textContent = `Invoice ${i + 1} of ${CASES.length}`;
      const c = CASES[i];
      const invDoc = docEl(c.inv, 'inv');
      const stamps = h('div', { class: 'stamps' },
        h('div', { class: 'paidlist' }, h('b', {}, 'Already paid'), PAID.join(', ')),
        STAMPS.map((st) => {
          const b = h('button', { class: `stamp ${st.id === 'approve' ? 'approve' : ''}`, type: 'button' }, h('span', { class: 'num' }, st.key), st.label);
          b.addEventListener('click', () => decide(st.id, invDoc));
          return b;
        }));
      shell.body.append(h('div', { class: 'invoice-game' }, docEl(c.po, 'po'), invDoc, stamps));
    };

    const decide = (v: Verdict, invDoc: HTMLElement) => {
      if (locked) return;
      locked = true;
      const c = CASES[i];
      const ok = v === c.answer;
      sfx.play('stamp');
      invDoc.append(h('div', { class: `stamp-mark ${v === 'approve' ? 'ok' : 'no'}` }, v === 'approve' ? 'APPROVED' : 'REJECTED'));
      if (ok) { correct++; shell.feedback(c.yes, 'good', 2000); }
      else {
        shell.feedback(c.why, 'bad', 3200);
        notes.push(`${c.inv.title}: ${c.why}`);
        if (v === 'approve' && c.flag) flags[c.flag] = true;
      }
      window.setTimeout(async () => {
        i++;
        locked = false;
        if (i < CASES.length) render();
        else {
          const score = Math.round((correct / CASES.length) * 100);
          const r: MinigameResult = { score, correct, total: CASES.length, notes, flags };
          const comment = flags.approvedFake ? 'You paid "Ask Kevin." Somewhere, Kevin is very happy. Mei is not.' : score >= 85 ? 'Every invoice handled. Mei almost smiled. Almost.' : score >= 55 ? 'Most of the pile is sorted. The rest is Mei\'s problem now.' : 'The pile is now a different pile. Progress?';
          await shell.result(r, comment);
          shell.close();
          resolve(r);
        }
      }, ok ? 1100 : 2000);
    };

    shell.listen('keydown', (e) => {
      if (e.repeat || i >= CASES.length) return;
      const st = STAMPS.find((x) => x.key === e.key);
      if (st) { e.preventDefault(); decide(st.id, shell.body.querySelector('.doc[data-kind="inv"]') as HTMLElement); }
    });
    render();
  });
}
