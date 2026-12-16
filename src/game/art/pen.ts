import Phaser from 'phaser';
import { C } from './palette';

/** Art is drawn at 2x and displayed at 0.5 scale so it stays crisp when the camera zooms. */
export const ART_SCALE = 2;

/**
 * Small wrapper around Phaser.Graphics that works in logical (1x) coordinates
 * and draws every shape with the cartoon outline used across the game.
 */
export class Pen {
  readonly g: Phaser.GameObjects.Graphics;
  private s: number;
  outline: number = C.navy;
  lw = 2;
  /** Logical offset added to every coordinate (lets art draw a little above y=0). */
  ox = 0;
  oy = 0;

  constructor(scene: Phaser.Scene, scale = ART_SCALE) {
    this.g = scene.make.graphics({ x: 0, y: 0 }, false);
    this.s = scale;
  }

  clear() { this.g.clear(); return this; }

  private fs(fill: number | null, stroke: boolean, alpha = 1) {
    if (fill !== null) this.g.fillStyle(fill, alpha);
    if (stroke) this.g.lineStyle(this.lw * this.s, this.outline, 1);
  }

  rect(x: number, y: number, w: number, h: number, fill: number | null, stroke = true, alpha = 1) {
    const s = this.s;
    this.fs(fill, stroke, alpha);
    if (fill !== null) this.g.fillRect((x + this.ox) * s, (y + this.oy) * s, w * s, h * s);
    if (stroke) this.g.strokeRect((x + this.ox) * s, (y + this.oy) * s, w * s, h * s);
    return this;
  }

  rrect(x: number, y: number, w: number, h: number, r: number, fill: number | null, stroke = true, alpha = 1) {
    const s = this.s;
    const rr = Math.max(0.1, Math.min(r, w / 2, h / 2)) * s;
    this.fs(fill, stroke, alpha);
    if (fill !== null) this.g.fillRoundedRect((x + this.ox) * s, (y + this.oy) * s, w * s, h * s, rr);
    if (stroke) this.g.strokeRoundedRect((x + this.ox) * s, (y + this.oy) * s, w * s, h * s, rr);
    return this;
  }

  circle(x: number, y: number, r: number, fill: number | null, stroke = true, alpha = 1) {
    const s = this.s;
    this.fs(fill, stroke, alpha);
    if (fill !== null) this.g.fillCircle((x + this.ox) * s, (y + this.oy) * s, r * s);
    if (stroke) this.g.strokeCircle((x + this.ox) * s, (y + this.oy) * s, r * s);
    return this;
  }

  ellipse(x: number, y: number, w: number, h: number, fill: number | null, stroke = true, alpha = 1) {
    const s = this.s;
    this.fs(fill, stroke, alpha);
    if (fill !== null) this.g.fillEllipse((x + this.ox) * s, (y + this.oy) * s, w * s, h * s);
    if (stroke) this.g.strokeEllipse((x + this.ox) * s, (y + this.oy) * s, w * s, h * s);
    return this;
  }

  poly(points: number[], fill: number | null, stroke = true, alpha = 1) {
    const s = this.s;
    const pts: Phaser.Types.Math.Vector2Like[] = [];
    for (let i = 0; i < points.length; i += 2) pts.push({ x: (points[i] + this.ox) * s, y: (points[i + 1] + this.oy) * s });
    this.fs(fill, stroke, alpha);
    if (fill !== null) this.g.fillPoints(pts, true);
    if (stroke) this.g.strokePoints(pts, true);
    return this;
  }

  line(x1: number, y1: number, x2: number, y2: number, color: number = this.outline, w = this.lw, alpha = 1) {
    const s = this.s;
    this.g.lineStyle(w * s, color, alpha);
    this.g.lineBetween((x1 + this.ox) * s, (y1 + this.oy) * s, (x2 + this.ox) * s, (y2 + this.oy) * s);
    return this;
  }

  arc(x: number, y: number, r: number, start: number, end: number, color: number = this.outline, w = this.lw) {
    const s = this.s;
    this.g.lineStyle(w * s, color, 1);
    this.g.beginPath();
    this.g.arc((x + this.ox) * s, (y + this.oy) * s, r * s, start, end, false);
    this.g.strokePath();
    return this;
  }

  /** Bake into a texture. Width/height are logical (1x) units. */
  bake(key: string, w: number, h: number) {
    const scene = this.g.scene;
    if (scene.textures.exists(key)) scene.textures.remove(key);
    this.g.generateTexture(key, w * this.s, h * this.s);
    this.g.clear();
    return key;
  }

  destroy() { this.g.destroy(); }
}
