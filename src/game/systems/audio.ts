/**
 * All sounds are synthesised with WebAudio, so there are no audio files to load or license.
 * The context is created on the first user gesture (browsers block autoplay).
 */
class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  enabled = true;
  private lastBlip = 0;

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => undefined);
      return;
    }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  private tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.5, delay = 0, slideTo?: number) {
    if (!this.enabled || !this.ctx || !this.master) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol = 0.3, delay = 0, freq = 1200) {
    if (!this.enabled || !this.ctx || !this.master) return;
    const t = this.ctx.currentTime + delay;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
  }

  play(name: string) {
    switch (name) {
      case 'click': this.tone(660, 0.06, 'triangle', 0.35); break;
      case 'select': this.tone(520, 0.05, 'square', 0.12); this.tone(780, 0.07, 'square', 0.1, 0.05); break;
      case 'good': this.tone(660, 0.1, 'triangle', 0.4); this.tone(880, 0.1, 'triangle', 0.4, 0.08); this.tone(1320, 0.16, 'triangle', 0.3, 0.16); break;
      case 'bad': this.tone(220, 0.18, 'sawtooth', 0.18, 0, 150); break;
      case 'stamp': this.noise(0.12, 0.6, 0, 400); this.tone(110, 0.12, 'sine', 0.5); break;
      case 'drop': this.tone(440, 0.07, 'triangle', 0.3, 0, 300); break;
      case 'pop': this.tone(500, 0.06, 'sine', 0.4, 0, 900); break;
      case 'chime': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.3, i * 0.09)); break;
      case 'fanfare': [392, 523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.3, 'square', 0.12, i * 0.11)); break;
      case 'printer': for (let i = 0; i < 5; i++) this.noise(0.08, 0.35, i * 0.1, 700 + (i % 2) * 400); break;
      case 'printer_angry': this.tone(90, 0.5, 'sawtooth', 0.25, 0, 60); this.noise(0.4, 0.4, 0.05, 300); break;
      case 'coffee': this.noise(0.6, 0.25, 0, 2200); this.tone(300, 0.2, 'sine', 0.2, 0.5, 600); break;
      case 'ding': this.tone(1318, 0.4, 'sine', 0.35); break;
      case 'chat': this.tone(988, 0.05, 'sine', 0.25); this.tone(1318, 0.08, 'sine', 0.25, 0.06); break;
      case 'whoosh': this.noise(0.35, 0.25, 0, 900); break;
      case 'snore': this.tone(110, 0.6, 'sine', 0.2, 0, 90); break;
      case 'tick': this.tone(1800, 0.02, 'square', 0.08); break;
      case 'step': this.noise(0.03, 0.06, 0, 300); break;
      default: break;
    }
  }

  /** Short voice blip for dialogue, pitched per character. */
  blip(pitch: number) {
    if (!this.ctx) return;
    const now = performance.now();
    if (now - this.lastBlip < 55) return;
    this.lastBlip = now;
    this.tone(260 * pitch + Math.random() * 40, 0.045, 'triangle', 0.16);
  }
}

export const sfx = new Sfx();
