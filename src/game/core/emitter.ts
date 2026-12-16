type Handler = (...args: any[]) => void;

/** Tiny event emitter so core logic stays independent of Phaser (and easy to test). */
export class Emitter {
  private map = new Map<string, Set<Handler>>();
  on(evt: string, fn: Handler) {
    if (!this.map.has(evt)) this.map.set(evt, new Set());
    this.map.get(evt)!.add(fn);
    return () => this.off(evt, fn);
  }
  off(evt: string, fn: Handler) { this.map.get(evt)?.delete(fn); }
  emit(evt: string, ...args: any[]) { this.map.get(evt)?.forEach((fn) => fn(...args)); }
  clear() { this.map.clear(); }
}
