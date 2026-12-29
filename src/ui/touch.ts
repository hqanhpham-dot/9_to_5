import { h, uiRoot } from './dom';

/** On-screen joystick and action button for touch devices. */
export class TouchControls {
  el: HTMLDivElement;
  vx = 0;
  vy = 0;
  private knob: HTMLDivElement;
  private act: HTMLButtonElement;
  private pointerId: number | null = null;
  onAction: () => void = () => undefined;

  constructor() {
    this.knob = h('div', { class: 'knob' });
    const stick = h('div', { class: 'stick', role: 'group', 'aria-label': 'Move' }, this.knob);
    this.act = h('button', { class: 'act-btn idle', type: 'button', 'aria-label': 'Interact' }, 'Use');
    this.el = h('div', { class: 'touch hidden' }, stick, this.act);
    uiRoot().append(this.el);

    const R = 46;
    const move = (e: PointerEvent) => {
      const r = stick.getBoundingClientRect();
      let dx = e.clientX - (r.left + r.width / 2);
      let dy = e.clientY - (r.top + r.height / 2);
      const len = Math.hypot(dx, dy);
      if (len > R) { dx = (dx / len) * R; dy = (dy / len) * R; }
      this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
      const n = Math.min(1, len / R);
      this.vx = len > 8 ? (dx / Math.max(len, 1)) * n : 0;
      this.vy = len > 8 ? (dy / Math.max(len, 1)) * n : 0;
    };
    const end = () => {
      this.pointerId = null;
      this.vx = 0;
      this.vy = 0;
      this.knob.style.transform = '';
    };
    stick.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.pointerId = e.pointerId;
      stick.setPointerCapture(e.pointerId);
      move(e);
    });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === this.pointerId) move(e); });
    stick.addEventListener('pointerup', end);
    stick.addEventListener('pointercancel', end);
    this.act.addEventListener('pointerdown', (e) => { e.preventDefault(); this.onAction(); });
  }

  setLabel(label: string | null) {
    this.act.textContent = label ? 'Use' : '…';
    this.act.classList.toggle('idle', !label);
  }

  show(v: boolean) {
    this.el.classList.toggle('hidden', !v);
    if (!v) { this.vx = 0; this.vy = 0; this.knob.style.transform = ''; }
  }
}
