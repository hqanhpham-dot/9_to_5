import type { MinigameResult } from '../types';
import type { GameState } from '../game/core/state';
import { sfx } from '../game/systems/audio';
import { clearChildren, h } from '../ui/dom';
import { Shell } from './shell';

type Cat = 'urgent' | 'important' | 'normal' | 'spam';

interface Email {
  from: string;
  subj: string;
  prev: string;
  att?: string[];
  cat: Cat;
  /** Also acceptable, for half credit. */
  ok?: Cat;
  why: string;
  yes: string;
  special?: 'replyAll' | 'phish';
}

export const EMAILS: Email[] = [
  { from: 'Sunny (HR)', subj: 'URGENT: Lunch location changed!!', prev: 'Pizza moved from the pantry to the... pantry. Other side of the table.', cat: 'normal', why: 'It says urgent, but it\'s about which side of a table the pizza is on.', yes: 'Correct. Urgent lunch news is not urgent.' },
  { from: 'Ms. Whitlock (CEO)', subj: '(no subject)', prev: 'Call me.', cat: 'urgent', why: 'The CEO, no subject, two words. That\'s urgent in every company on Earth.', yes: 'Yes. A two-word email from the CEO is always urgent.' },
  { from: '43 people', subj: 'RE: RE: RE: RE: Thanks', prev: 'Thanks! / Thanks!! / Thank you all! / Please stop replying all / Thanks!', cat: 'normal', why: 'It\'s 43 people saying thanks. Nothing to do here.', yes: 'Right. Read it, smile, never reply.', special: 'replyAll' },
  { from: 'IT Securlty', subj: 'Your password expires in 5 minutes!!!', prev: 'Click here to keep your account: pasword-reset.biz', cat: 'spam', why: '"Securlty," a weird link, fake panic. Classic phishing.', yes: 'Good eye. "Securlty" is not a department.', special: 'phish' },
  { from: 'Mei (Finance)', subj: 'Need the March approval by 10 AM', prev: 'The auditor is literally sitting next to me. Please.', cat: 'urgent', why: 'Real deadline, real auditor, in the next hour. That\'s urgent.', yes: 'Correct. Real person, real deadline, real auditor.' },
  { from: 'Derek', subj: 'Mandatory 3-hour quick sync', prev: 'Tomorrow, 9 to 12. Agenda: TBD. Snacks: TBD.', cat: 'important', ok: 'normal', why: 'It matters (it\'s your whole morning), but it\'s tomorrow. Important, not urgent.', yes: 'Yes. It matters, it just isn\'t today. Sadly.' },
  { from: 'c0ffee-deals', subj: 'FREE coffee voucher, click here!', prev: 'You have been selected!!! Enter your bank details to claim.', cat: 'spam', why: 'Free coffee for your bank details? Spam.', yes: 'Correct. No coffee is worth your bank details. Almost no coffee.' },
  { from: 'Theo (Intern)', subj: 'Quick question', prev: 'Not urgent!! Whenever you have a sec. (See attachments.)', att: ['q1.pdf', 'q2.pdf', 'q2_v2.pdf', 'q3.docx', 'IMG_0041.jpg', '+9 more'], cat: 'important', ok: 'normal', why: 'Theo needs an answer, just not right now. Important. 14 attachments, though.', yes: 'Right. It needs a reply, after lunch. And a deep breath.' },
  { from: 'unknown-sender', subj: 'Invoice attached', prev: 'Please open urgently.', att: ['invoice_FINAL_FINAL.pdf.exe'], cat: 'spam', why: 'A ".pdf.exe" from nobody. Never open it. Suspicious.', yes: 'Yes. ".pdf.exe" is a program pretending to be a document.' },
  { from: 'Northwind (Client)', subj: 'Contract signed, countersign by noon', prev: 'Great working with you! We just need your signature before 12.', cat: 'urgent', why: 'A client and a deadline before noon. Urgent.', yes: 'Correct. Clients with deadlines go to the top.' },
  { from: 'Sunny (HR)', subj: 'Newsletter: Meet our new printer!', prev: 'Its name is Gerald. It has a lot of feelings. Please be kind.', cat: 'normal', why: 'A newsletter. Fun, but nothing to do.', yes: 'Correct. Gerald will have to wait.' },
  { from: 'Derek', subj: 'Q3 strategy deck (draft 9)', prev: 'No rush! Thoughts by Friday? Mostly about the fonts.', cat: 'important', ok: 'normal', why: 'Your manager wants input by Friday. Important, not urgent.', yes: 'Right. Friday is not today. Thank goodness.' },
];

const BINS: { id: Cat; title: string; desc: string; key: string }[] = [
  { id: 'urgent', title: 'Urgent', desc: 'Real work due in the next hour', key: '1' },
  { id: 'important', title: 'Important', desc: 'Matters, but can wait until later', key: '2' },
  { id: 'normal', title: 'Normal', desc: 'FYI, chit-chat, nothing to do', key: '3' },
  { id: 'spam', title: 'Spam / Suspicious', desc: 'Scams, fake links, weird files', key: '4' },
];

const TIME = 100;

export async function playInbox(_s: GameState): Promise<MinigameResult> {
  const shell = new Shell('Outlook Breakfast: Mail');
  await shell.intro({
    kicker: 'Mini-game 1 of 4', title: 'Outlook Breakfast', speaker: 'derek', mood: 'happy',
    line: '"Just sort it into folders. Easy. I\'d do it myself, but I have a meeting about my inbox."',
    rules: ['Drag each email into a folder, or click the folder.', 'Urgent means a real deadline soon. Shouting doesn\'t count.', 'Anything asking for passwords or bank details is suspicious.', 'You have about a minute and a half. Coffee helps. You have none.'],
    controls: 'Mouse: drag or click a folder. Keyboard: press 1 to 4. Touch: tap a folder.',
  });

  const queue = [...EMAILS];
  let points = 0;
  let correct = 0;
  const notes: string[] = [];
  const flags: Record<string, boolean> = {};
  let timeLeft = TIME;
  const counts: Record<Cat, number> = { urgent: 0, important: 0, normal: 0, spam: 0 };

  return new Promise((resolve) => {
    clearChildren(shell.body);
    const timer = h('div', { class: 'timerbar' }, h('i', { style: 'width:100%' }));
    const left = h('div', { class: 'stackcol' });
    const binsEl = h('div', { class: 'bins' });
    shell.body.append(timer, h('div', { class: 'inbox' }, left, binsEl));
    const binEls = new Map<Cat, HTMLElement>();
    for (const b of BINS) {
      const el = h('button', { class: `bin ${b.id}`, type: 'button', 'data-bin': b.id },
        h('div', { class: 'bt' }, h('span', { class: 'kbd' }, b.key), b.title),
        h('div', { class: 'bd' }, b.desc),
        h('div', { class: 'count' }, '0 emails'));
      el.addEventListener('click', () => sort(b.id));
      binEls.set(b.id, el);
      binsEl.append(el);
    }

    let finished = false;
    const finish = async () => {
      if (finished) return;
      finished = true;
      window.clearInterval(tick);
      if (queue.length) notes.push(`${queue.length} email${queue.length > 1 ? 's' : ''} never got sorted. They\'ll be back. They always come back.`);
      const score = Math.round((points / EMAILS.length) * 100);
      const r: MinigameResult = { score, correct, total: EMAILS.length, notes, flags };
      const comment = score >= 85 ? 'Inbox zero on day one. People will write songs about this.' : score >= 60 ? 'Pretty organised. A few emails are in the wrong place, like emails always are.' : 'Your inbox is now sorted into "somewhere." It\'s a start.';
      await shell.result(r, comment);
      shell.close();
      resolve(r);
    };

    const tick = window.setInterval(() => {
      timeLeft -= 1;
      (timer.firstChild as HTMLElement).style.width = `${(timeLeft / TIME) * 100}%`;
      shell.meta.textContent = `${queue.length} left, ${timeLeft}s`;
      if (timeLeft <= 0) void finish();
    }, 1000);
    shell.onCleanup(() => window.clearInterval(tick));

    function render() {
      clearChildren(left);
      shell.meta.textContent = `${queue.length} left, ${timeLeft}s`;
      const e = queue[0];
      if (!e) { void finish(); return; }
      const card = h('div', { class: 'email', role: 'article', 'aria-label': `Email: ${e.subj}` },
        h('div', { class: 'from' }, h('span', {}, e.from), h('span', {}, `9:${String(2 + (EMAILS.length - queue.length) * 4).padStart(2, '0')} AM`)),
        h('div', { class: 'subj' }, e.subj),
        h('div', { class: 'prev' }, e.prev),
        e.att ? h('div', { class: 'att' }, e.att.map((a) => h('span', {}, '📎 ' + a))) : null);
      if (e.special === 'replyAll' && !flags.replyAll) {
        const btn = h('button', { class: 'btn small yellow extra', type: 'button' }, 'Reply All: "You\'re welcome!"');
        btn.addEventListener('pointerdown', (ev) => ev.stopPropagation());
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          flags.replyAll = true;
          btn.remove();
          sfx.play('chat');
          shell.feedback('You replied all. 43 inboxes just lit up. Somewhere, Legal sighs.', 'bad', 2600);
        });
        card.append(h('div', { class: 'extra' }, btn));
      }
      if (e.special === 'phish' && !flags.clickedPhish) {
        const btn = h('button', { class: 'btn small extra', type: 'button' }, 'Keep my account');
        btn.addEventListener('pointerdown', (ev) => ev.stopPropagation());
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          flags.clickedPhish = true;
          btn.remove();
          shell.feedback('You clicked it. Your cursor is now a tiny pirate ship. IT has been told.', 'bad', 2600);
        });
        card.append(h('div', { class: 'extra' }, btn));
      }
      left.append(h('div', { class: 'queue-label' }, h('span', {}, 'Now'), h('span', {}, `${EMAILS.length - queue.length + 1} of ${EMAILS.length}`)), card);
      const next = queue.slice(1, 4);
      if (next.length) left.append(h('div', { class: 'queue-label' }, h('span', {}, 'Up next')), h('div', { class: 'queue' }, next.map((n) => h('div', { class: 'mini' }, `${n.from}: ${n.subj}`))));
      enableDrag(card);
    }

    function sort(cat: Cat) {
      const e = queue.shift();
      if (!e) return;
      counts[cat]++;
      const el = binEls.get(cat)!;
      (el.querySelector('.count') as HTMLElement).textContent = `${counts[cat]} email${counts[cat] === 1 ? '' : 's'}`;
      el.animate([{ transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 220 });
      if (cat === e.cat) { points += 1; correct += 1; shell.feedback(e.yes, 'good', 1800); }
      else if (e.ok && cat === e.ok) { points += 0.5; shell.feedback(`Close. ${e.why}`, 'info', 2600); notes.push(`"${e.subj}": ${e.why}`); }
      else { shell.feedback(e.why, 'bad', 2800); notes.push(`"${e.subj}": ${e.why}`); }
      sfx.play('drop');
      render();
    }

    function enableDrag(card: HTMLElement) {
      let sx = 0, sy = 0, dragging = false, pid = -1;
      card.addEventListener('pointerdown', (ev) => {
        pid = ev.pointerId; sx = ev.clientX; sy = ev.clientY; dragging = false;
        card.setPointerCapture(pid);
      });
      card.addEventListener('pointermove', (ev) => {
        if (ev.pointerId !== pid) return;
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!dragging && Math.hypot(dx, dy) > 6) { dragging = true; card.classList.add('dragging'); }
        if (dragging) {
          card.style.transform = `translate(${dx}px, ${dy}px) rotate(-2deg)`;
          binEls.forEach((b) => b.classList.remove('hot'));
          const over = hit(ev.clientX, ev.clientY);
          if (over) binEls.get(over)!.classList.add('hot');
        }
      });
      const up = (ev: PointerEvent) => {
        if (ev.pointerId !== pid) return;
        pid = -1;
        binEls.forEach((b) => b.classList.remove('hot'));
        if (!dragging) return;
        const over = hit(ev.clientX, ev.clientY);
        card.classList.remove('dragging');
        card.style.transform = '';
        if (over) sort(over);
      };
      card.addEventListener('pointerup', up);
      card.addEventListener('pointercancel', up);
    }

    function hit(x: number, y: number): Cat | null {
      for (const [id, el] of binEls) {
        const r = el.getBoundingClientRect();
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return id;
      }
      return null;
    }

    shell.listen('keydown', (e) => {
      if (e.repeat || finished) return;
      const b = BINS.find((x) => x.key === e.key);
      if (b) { e.preventDefault(); sort(b.id); }
    });

    render();
  });
}
