import Phaser from 'phaser';
import { C } from '../art/palette';
import { FURNITURE_SIZE } from '../art/furniture';
import { ART_SCALE } from '../art/pen';
import { CAP, FURNITURE, HWALLS, ROOMS, VWALLS, WORLD_H, WORLD_W, type Rect } from './map';

export interface BuiltWorld {
  walls: Phaser.Physics.Arcade.StaticGroup;
  objects: Map<string, { sprite: Phaser.GameObjects.Image; rect: Rect }>;
}

function drawFloors(g: Phaser.GameObjects.Graphics) {
  g.fillStyle(C.navy, 1).fillRect(0, 0, WORLD_W, WORLD_H);
  for (const r of ROOMS) {
    g.fillStyle(r.base, 1).fillRect(r.x, r.y, r.w, r.h);
    g.fillStyle(r.alt, 1);
    if (r.floor === 'checker' || r.floor === 'tiles') {
      const s = r.floor === 'checker' ? 64 : 40;
      for (let y = r.y; y < r.y + r.h; y += s)
        for (let x = r.x; x < r.x + r.w; x += s)
          if (((x - r.x) / s + (y - r.y) / s) % 2 === 0) g.fillRect(x, y, Math.min(s, r.x + r.w - x), Math.min(s, r.y + r.h - y));
    } else if (r.floor === 'carpet') {
      for (let x = r.x; x < r.x + r.w; x += 48) g.fillRect(x, r.y, 2, r.h);
      for (let y = r.y; y < r.y + r.h; y += 48) g.fillRect(r.x, y, r.w, 2);
    } else if (r.floor === 'wood') {
      for (let y = r.y; y < r.y + r.h; y += 26) {
        g.fillRect(r.x, y, r.w, 2);
        const off = ((y - r.y) / 26) % 2 === 0 ? 0 : 60;
        for (let x = r.x + off; x < r.x + r.w; x += 120) g.fillRect(x, y, 2, 26);
      }
    } else if (r.floor === 'dots') {
      for (let y = r.y + 12; y < r.y + r.h; y += 32)
        for (let x = r.x + 12 + (((y - r.y) / 32) % 2) * 16; x < r.x + r.w; x += 32) g.fillCircle(x, y, 3);
    }
  }
}

function drawWalls(g: Phaser.GameObjects.Graphics) {
  // Horizontal walls: cap + front face.
  for (const w of HWALLS) {
    const width = w.x2 - w.x1;
    if (w.face > 0) {
      g.fillStyle(w.windows ? 0xf3e2c6 : C.cream2, 1).fillRect(w.x1, w.y + CAP, width, w.face);
      g.fillStyle(C.cream3, 1).fillRect(w.x1, w.y + CAP + w.face - 6, width, 6);
      g.fillStyle(C.brown, 1).fillRect(w.x1, w.y + CAP + w.face - 2, width, 2);
      if (w.windows) {
        for (let x = w.x1 + 40; x < w.x2 - 100; x += 180) {
          g.fillStyle(C.white, 1).fillRoundedRect(x - 4, w.y + CAP + 2, 108, 40, 6);
          g.fillStyle(0xbfe3f5, 1).fillRect(x, w.y + CAP + 6, 100, 32);
          g.fillStyle(0xe2f4fc, 1).fillTriangle(x + 10, w.y + CAP + 38, x + 40, w.y + CAP + 6, x + 56, w.y + CAP + 6);
          g.fillStyle(C.white, 1).fillRect(x + 48, w.y + CAP + 6, 4, 32);
        }
      }
    }
    g.fillStyle(C.navy2, 1).fillRect(w.x1, w.y, width, CAP);
    g.fillStyle(0x4d5e82, 1).fillRect(w.x1, w.y, width, 4);
  }
  for (const v of VWALLS) {
    g.fillStyle(C.navy2, 1).fillRect(v.x, v.y1, CAP, v.y2 - v.y1);
    g.fillStyle(0x4d5e82, 1).fillRect(v.x, v.y1, 4, v.y2 - v.y1);
  }
  // Glass entrance doors at the bottom.
  g.fillStyle(C.glass, 1).fillRect(900, WORLD_H - 18, 120, 18);
  g.fillStyle(C.white, 1).fillRect(958, WORLD_H - 18, 4, 18);
}

export function buildWorld(scene: Phaser.Scene): BuiltWorld {
  const floor = scene.add.graphics().setDepth(-1000);
  drawFloors(floor);
  const walls = scene.add.graphics().setDepth(-900);
  drawWalls(walls);

  const group = scene.physics.add.staticGroup();
  const solid = (x: number, y: number, w: number, h: number) => {
    const z = scene.add.zone(x + w / 2, y + h / 2, w, h);
    scene.physics.add.existing(z, true);
    group.add(z);
  };
  for (const w of HWALLS) solid(w.x1, w.y, w.x2 - w.x1, CAP + w.face);
  for (const v of VWALLS) solid(v.x, v.y1, CAP, v.y2 - v.y1);

  const objects = new Map<string, { sprite: Phaser.GameObjects.Image; rect: Rect }>();
  for (const f of FURNITURE) {
    const [w, h] = FURNITURE_SIZE[f.key] ?? [32, 32];
    const img = scene.add.image(f.x, f.y + h, 'f_' + f.key).setOrigin(0, 1).setScale(1 / ART_SCALE);
    img.setDepth(f.flat ? -850 : f.y + h);
    if (f.foot) solid(f.x + f.foot[0], f.y + h - f.foot[1], w - f.foot[0] * 2, f.foot[1]);
    if (f.id) objects.set(f.id, { sprite: img, rect: { x: f.x, y: f.y, w, h } });
  }
  return { walls: group, objects };
}
