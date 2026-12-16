import Phaser from 'phaser';
import { C } from './palette';
import { Pen } from './pen';
import type { CharacterId, Dir, Mood } from '../../types';

export type HairStyle = 'short' | 'sidepart' | 'bun' | 'curly' | 'spiky' | 'ponytail' | 'silver';
export type Accessory = 'tie' | 'lanyard' | 'cardigan' | 'glasses' | 'earrings' | 'headband' | 'suit' | 'hoodie' | 'shades';

export interface CharacterSpec {
  skin: number;
  hair: number;
  hairStyle: HairStyle;
  shirt: number;
  pants: number;
  shoes: number;
  accent: number;
  acc: Accessory[];
  /** Tall characters get a slightly longer torso. */
  tall?: boolean;
  tiredEyes?: boolean;
}

export const CHARACTERS: Record<CharacterId, CharacterSpec> = {
  player: { skin: 0xf2c7a5, hair: 0x5b3a29, hairStyle: 'short', shirt: C.blue, pants: C.navy2, shoes: C.brown2, accent: C.coral, acc: ['lanyard'] },
  derek: { skin: 0xe8b48f, hair: 0x3b2a20, hairStyle: 'sidepart', shirt: C.white, pants: C.navy, shoes: 0x1c2233, accent: C.coral, acc: ['tie'], tall: true },
  mei: { skin: 0xf5d0b0, hair: 0x1f1a1a, hairStyle: 'bun', shirt: C.white, pants: C.brown, shoes: C.brown2, accent: C.mint2, acc: ['cardigan', 'glasses'], tiredEyes: true },
  sunny: { skin: 0x8d5a3b, hair: 0x2a1b14, hairStyle: 'curly', shirt: C.yellow, pants: C.blue3, shoes: C.coral2, accent: C.coral, acc: ['headband', 'earrings'] },
  theo: { skin: 0xffd9b8, hair: 0xe07b39, hairStyle: 'spiky', shirt: C.mint, pants: C.navy2, shoes: C.white, accent: C.yellow, acc: ['hoodie', 'lanyard'] },
  rosa: { skin: 0xc98b63, hair: 0x6b2a1f, hairStyle: 'ponytail', shirt: C.coral, pants: C.navy, shoes: C.navy, accent: C.yellow, acc: ['earrings'] },
  whitlock: { skin: 0xefc09d, hair: 0xd9dde6, hairStyle: 'silver', shirt: C.navy2, pants: C.navy, shoes: 0x111111, accent: C.yellow, acc: ['suit', 'shades'], tall: true },
};

export const FRAME_W = 48;
export const FRAME_H = 64;

type Pose = 'stand' | 'stepA' | 'stepB' | 'typeA' | 'typeB' | 'cheer' | 'panic' | 'tired' | 'read';

function drawHairBack(p: Pen, s: CharacterSpec, dir: Dir, hy: number) {
  // Parts of the hair that sit behind the head (ponytail, bun from the back).
  if (s.hairStyle === 'ponytail' && dir !== 'down') {
    const ox = dir === 'left' ? 14 : dir === 'right' ? -14 : 0;
    p.ellipse(24 + ox, hy + 10, 10, 18, s.hair);
  }
}

function drawHair(p: Pen, s: CharacterSpec, dir: Dir, hx: number, hy: number) {
  const h = s.hair;
  switch (s.hairStyle) {
    case 'short':
      if (dir === 'up') p.ellipse(hx, hy, 30, 28, h);
      else {
        p.poly([hx - 15, hy + 2, hx - 14, hy - 9, hx - 6, hy - 15, hx + 7, hy - 15, hx + 14, hy - 9, hx + 15, hy + 2, hx + 9, hy - 6, hx - 2, hy - 4, hx - 9, hy - 6], h);
      }
      break;
    case 'sidepart':
      if (dir === 'up') p.ellipse(hx, hy - 1, 30, 27, h);
      else {
        p.poly([hx - 15, hy + 1, hx - 13, hy - 11, hx - 2, hy - 16, hx + 11, hy - 13, hx + 15, hy - 3, hx + 15, hy + 2, hx + 6, hy - 7, hx - 6, hy - 8, hx - 10, hy - 3], h);
        p.line(hx - 4, hy - 15, hx - 7, hy - 8, 0x5a4535, 1.5);
      }
      break;
    case 'bun':
      p.circle(hx + (dir === 'left' ? 6 : dir === 'right' ? -6 : 0), hy - 15, 7, h);
      if (dir === 'up') p.ellipse(hx, hy, 30, 28, h);
      else p.poly([hx - 15, hy + 4, hx - 13, hy - 9, hx, hy - 15, hx + 13, hy - 9, hx + 15, hy + 4, hx + 10, hy - 5, hx, hy - 8, hx - 10, hy - 5], h);
      break;
    case 'curly': {
      const pts = dir === 'up' ? [[-12, 2], [-14, -6], [-8, -13], [0, -15], [8, -13], [14, -6], [12, 2], [6, 8], [-6, 8], [0, 4]] : [[-15, 2], [-15, -7], [-9, -14], [0, -16], [9, -14], [15, -7], [15, 2]];
      for (const [x, y] of pts) p.circle(hx + x, hy + y, 7, h, true);
      // Clean the inner outlines with a fill pass.
      p.ellipse(hx, hy - 6, 26, 16, h, false);
      break;
    }
    case 'spiky': {
      const top = [hx - 15, hy + 1, hx - 16, hy - 10, hx - 9, hy - 9, hx - 8, hy - 19, hx - 2, hy - 11, hx + 3, hy - 20, hx + 6, hy - 11, hx + 13, hy - 17, hx + 12, hy - 8, hx + 17, hy - 6, hx + 15, hy + 2, hx + 8, hy - 5, hx - 8, hy - 5];
      if (dir === 'up') p.ellipse(hx, hy + 1, 30, 26, h);
      p.poly(top, h);
      break;
    }
    case 'ponytail':
      if (dir === 'up') p.ellipse(hx, hy, 30, 28, h);
      else p.poly([hx - 15, hy + 5, hx - 14, hy - 8, hx - 4, hy - 15, hx + 9, hy - 14, hx + 15, hy - 6, hx + 15, hy + 5, hx + 11, hy - 4, hx + 1, hy - 9, hx - 9, hy - 5], h);
      p.circle(hx + (dir === 'left' ? 11 : dir === 'right' ? -11 : 0), hy - 12, 3.5, s.accent);
      break;
    case 'silver':
      if (dir === 'up') p.ellipse(hx, hy - 1, 30, 26, h);
      else p.poly([hx - 15, hy + 2, hx - 14, hy - 8, hx - 5, hy - 15, hx + 6, hy - 16, hx + 15, hy - 9, hx + 15, hy + 2, hx + 11, hy - 7, hx - 1, hy - 10, hx - 11, hy - 6], h);
      break;
  }
}

function drawFace(p: Pen, s: CharacterSpec, dir: Dir, hx: number, hy: number, mood: Mood) {
  if (dir === 'up') return;
  const eyeY = hy + 2;
  const side = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
  const eyes = side === 0 ? [hx - 6, hx + 6] : [hx + side * 8];
  const shades = s.acc.includes('shades');
  for (const ex of eyes) {
    if (shades) continue;
    if (mood === 'tired') {
      p.line(ex - 3, eyeY + 1, ex + 3, eyeY + 1, C.navy, 2);
    } else if (mood === 'happy') {
      p.arc(ex, eyeY + 2, 3, Math.PI * 1.1, Math.PI * 1.9, C.navy, 2);
    } else if (mood === 'shock') {
      p.circle(ex, eyeY, 3.6, C.white, true);
      p.circle(ex, eyeY, 1.6, C.navy, false);
    } else {
      p.ellipse(ex, eyeY, 4.6, 6, C.navy, false);
      p.circle(ex + 1, eyeY - 1.5, 1.1, C.white, false);
      if (s.tiredEyes) p.line(ex - 3, eyeY - 2.5, ex + 3, eyeY - 2.5, s.skin, 2.2);
    }
    if (mood === 'angry') p.line(ex - 3, eyeY - 6 + (ex < hx ? 0 : 2), ex + 3, eyeY - 6 + (ex < hx ? 2 : 0), C.navy, 2);
    if (mood === 'sad') p.line(ex - 3, eyeY - 5 + (ex < hx ? 2 : 0), ex + 3, eyeY - 5 + (ex < hx ? 0 : 2), C.navy, 1.6);
  }
  if (shades) {
    if (side === 0) {
      p.rrect(hx - 11, eyeY - 4, 9, 6, 2, 0x111111);
      p.rrect(hx + 2, eyeY - 4, 9, 6, 2, 0x111111);
      p.line(hx - 2, eyeY - 2, hx + 2, eyeY - 2, 0x111111, 1.5);
    } else p.rrect(hx + side * 8 - 5, eyeY - 4, 10, 6, 2, 0x111111);
  }
  if (s.acc.includes('glasses')) {
    if (side === 0) {
      p.circle(hx - 6, eyeY, 5, null, true);
      p.circle(hx + 6, eyeY, 5, null, true);
      p.line(hx - 1, eyeY, hx + 1, eyeY, C.navy, 1.5);
    } else p.circle(hx + side * 8, eyeY, 5, null, true);
  }
  // Cheeks.
  if (side === 0) {
    p.ellipse(hx - 10, hy + 7, 5, 3, C.coral, false, 0.45);
    p.ellipse(hx + 10, hy + 7, 5, 3, C.coral, false, 0.45);
  } else p.ellipse(hx + side * 4, hy + 7, 5, 3, C.coral, false, 0.45);
  // Mouth.
  const mx = hx + side * 6;
  const my = hy + 9;
  if (mood === 'happy') {
    p.poly([mx - 4, my - 1, mx + 4, my - 1, mx, my + 4], C.coral2, true);
  } else if (mood === 'shock') {
    p.ellipse(mx, my + 1, 5, 6, C.navy, false);
  } else if (mood === 'sad' || mood === 'angry') {
    p.arc(mx, my + 4, 3.5, Math.PI * 1.15, Math.PI * 1.85, C.navy, 1.8);
  } else if (mood === 'tired') {
    p.line(mx - 2.5, my + 1, mx + 2.5, my + 1, C.navy, 1.6);
  } else {
    p.arc(mx, my - 1, 3.2, Math.PI * 0.15, Math.PI * 0.85, C.navy, 1.8);
  }
  if (s.acc.includes('earrings') && side === 0) {
    p.circle(hx - 15, hy + 8, 2.2, s.accent);
    p.circle(hx + 15, hy + 8, 2.2, s.accent);
  }
}

/** Draw one full-body frame into the pen. */
export function drawCharacter(p: Pen, id: CharacterId, dir: Dir, pose: Pose, mood: Mood = 'neutral') {
  const s = CHARACTERS[id];
  p.clear();
  const tall = s.tall ? 2 : 0;
  const slump = pose === 'tired' ? 3 : 0;
  const bob = pose === 'stepA' || pose === 'stepB' ? -1 : 0;
  const hx = 24;
  const hy = 18 + bob + slump - tall;
  const torsoTop = 33 + bob - tall;
  const torsoH = 17 + tall;

  // Shadow.
  p.ellipse(24, 60, 28, 8, C.navy, false, 0.18);

  // Legs.
  const legY = torsoTop + torsoH - 2;
  let lOff = 0;
  let rOff = 0;
  if (pose === 'stepA') { lOff = -2; rOff = 2; }
  if (pose === 'stepB') { lOff = 2; rOff = -2; }
  if (dir === 'left' || dir === 'right') {
    const sx = dir === 'left' ? -1 : 1;
    p.rrect(20 + lOff * sx * 1.5, legY, 7, 11 - Math.abs(lOff) * 0.5, 2, s.pants);
    p.rrect(22 + rOff * sx * 1.5, legY, 7, 11 - Math.abs(rOff) * 0.5, 2, s.pants);
    p.ellipse(23.5 + lOff * sx * 1.5 + sx * 2, legY + 11, 9, 4, s.shoes);
    p.ellipse(25.5 + rOff * sx * 1.5 + sx * 2, legY + 11, 9, 4, s.shoes);
  } else {
    p.rrect(16, legY + Math.min(0, lOff), 7, 11 + Math.max(0, lOff) - Math.min(0, lOff) * 0.2, 2, s.pants);
    p.rrect(25, legY + Math.min(0, rOff), 7, 11 + Math.max(0, rOff) - Math.min(0, rOff) * 0.2, 2, s.pants);
    p.ellipse(19.5, legY + 11 + lOff * 0.5, 8, 4, s.shoes);
    p.ellipse(28.5, legY + 11 + rOff * 0.5, 8, 4, s.shoes);
  }

  // Arms (behind torso for side views).
  const armUp = pose === 'cheer' || pose === 'panic';
  const swing = pose === 'stepA' ? 3 : pose === 'stepB' ? -3 : 0;
  const armColor = s.acc.includes('suit') ? s.shirt : s.acc.includes('cardigan') ? s.accent : s.acc.includes('hoodie') ? s.shirt : s.shirt;
  const drawArm = (x: number, up: boolean, off: number) => {
    if (up) {
      p.rrect(x - 3, torsoTop - 12, 6, 15, 3, armColor);
      p.circle(x, torsoTop - 13, 3.4, s.skin);
    } else {
      p.rrect(x - 3, torsoTop + 1 + off, 6, 14, 3, armColor);
      p.circle(x, torsoTop + 15 + off, 3.4, s.skin);
    }
  };
  if (dir === 'down' || dir === 'up') {
    if (pose === 'typeA' || pose === 'typeB') {
      const a = pose === 'typeA' ? 1 : -1;
      p.rrect(9, torsoTop + 3 - a, 6, 11, 3, armColor);
      p.rrect(33, torsoTop + 3 + a, 6, 11, 3, armColor);
    } else if (pose === 'read') {
      drawArm(11, false, 0);
      drawArm(37, false, 0);
    } else {
      drawArm(11, armUp, swing);
      drawArm(37, armUp, -swing);
    }
  }

  // Torso.
  p.rrect(13, torsoTop, 22, torsoH, 7, s.shirt);
  if (s.acc.includes('suit')) {
    p.poly([24, torsoTop + 1, 19, torsoTop + 1, 24, torsoTop + 10], C.white, false);
    p.poly([24, torsoTop + 1, 29, torsoTop + 1, 24, torsoTop + 10], C.white, false);
    if (dir === 'down') p.poly([23, torsoTop + 2, 25, torsoTop + 2, 26, torsoTop + 10, 24, torsoTop + 13, 22, torsoTop + 10], s.accent, false);
  }
  if (s.acc.includes('cardigan') && dir !== 'up') {
    p.rrect(13, torsoTop, 7, torsoH, 4, s.accent);
    p.rrect(28, torsoTop, 7, torsoH, 4, s.accent);
  }
  if (s.acc.includes('hoodie')) {
    if (dir === 'down') {
      p.rrect(18, torsoTop + 9, 12, 6, 3, null, true);
      p.line(22, torsoTop + 1, 22, torsoTop + 6, C.white, 1.4);
      p.line(26, torsoTop + 1, 26, torsoTop + 6, C.white, 1.4);
    }
    if (dir === 'up') p.ellipse(24, torsoTop + 3, 16, 8, s.shirt);
  }
  if (s.acc.includes('tie') && dir === 'down') {
    p.poly([22, torsoTop + 1, 26, torsoTop + 1, 27, torsoTop + 12, 24, torsoTop + 15, 21, torsoTop + 12], s.accent);
  }
  if (s.acc.includes('lanyard') && dir === 'down') {
    p.line(18, torsoTop + 1, 23, torsoTop + 9, s.accent, 1.6);
    p.line(30, torsoTop + 1, 25, torsoTop + 9, s.accent, 1.6);
    p.rrect(21, torsoTop + 9, 6, 7, 1, C.white);
  }
  if (pose === 'read' && dir === 'down') {
    p.rrect(15, torsoTop + 4, 18, 12, 1, C.white);
    p.line(18, torsoTop + 8, 30, torsoTop + 8, C.grey2, 1.2);
    p.line(18, torsoTop + 11, 27, torsoTop + 11, C.grey2, 1.2);
    p.circle(15, torsoTop + 12, 3.2, s.skin);
    p.circle(33, torsoTop + 12, 3.2, s.skin);
  }

  // Side-view arm in front.
  if (dir === 'left' || dir === 'right') {
    const ax = dir === 'left' ? 22 : 26;
    if (armUp) drawArm(ax, true, 0);
    else drawArm(ax + (dir === 'left' ? -swing : swing) * 0.6, false, 0);
  }

  // Head.
  drawHairBack(p, s, dir, hy);
  p.circle(hx, hy, 15, s.skin);
  if (dir === 'left' || dir === 'right') {
    // Ear.
    const ex = dir === 'left' ? hx + 6 : hx - 6;
    p.ellipse(ex, hy + 3, 5, 7, s.skin);
  }
  drawHair(p, s, dir, hx, hy);
  if (s.acc.includes('headband') && dir !== 'up') p.arc(hx, hy + 4, 15, Math.PI * 1.15, Math.PI * 1.85, s.accent, 3);
  drawFace(p, s, dir, hx, hy, mood);

  if (pose === 'panic' && dir === 'down') {
    p.ellipse(hx + 16, hy - 6, 5, 8, C.blue, true);
  }
}

const POSES_BY_DIR: Record<Dir, Pose[]> = {
  down: ['stand', 'stepA', 'stepB', 'cheer', 'panic', 'tired', 'read'],
  up: ['stand', 'stepA', 'stepB', 'typeA', 'typeB'],
  left: ['stand', 'stepA', 'stepB'],
  right: ['stand', 'stepA', 'stepB'],
};

export const charKey = (id: CharacterId, dir: Dir, pose: string) => `ch_${id}_${dir}_${pose}`;
export const portraitKey = (id: CharacterId, mood: Mood) => `pt_${id}_${mood}`;

const MOODS: Mood[] = ['neutral', 'happy', 'sad', 'angry', 'shock', 'tired'];

export function generateCharacterTextures(scene: Phaser.Scene) {
  const p = new Pen(scene);
  for (const id of Object.keys(CHARACTERS) as CharacterId[]) {
    for (const dir of Object.keys(POSES_BY_DIR) as Dir[]) {
      for (const pose of POSES_BY_DIR[dir]) {
        const mood: Mood = pose === 'cheer' ? 'happy' : pose === 'panic' ? 'shock' : pose === 'tired' ? 'tired' : 'neutral';
        drawCharacter(p, id, dir, pose, mood);
        p.bake(charKey(id, dir, pose), FRAME_W, FRAME_H);
      }
    }
    // Portraits: the down-facing upper body at each mood.
    for (const mood of MOODS) {
      drawCharacter(p, id, 'down', mood === 'shock' ? 'panic' : mood === 'happy' ? 'cheer' : 'stand', mood);
      p.bake(portraitKey(id, mood), FRAME_W, FRAME_H);
    }
    for (const dir of ['down', 'up', 'left', 'right'] as Dir[]) {
      const frames = [{ key: charKey(id, dir, 'stepA') }, { key: charKey(id, dir, 'stand') }, { key: charKey(id, dir, 'stepB') }, { key: charKey(id, dir, 'stand') }];
      const key = `walk_${id}_${dir}`;
      if (!scene.anims.exists(key)) scene.anims.create({ key, frames, frameRate: 9, repeat: -1 });
    }
    const typeKey = `type_${id}`;
    if (!scene.anims.exists(typeKey)) scene.anims.create({ key: typeKey, frames: [{ key: charKey(id, 'up', 'typeA') }, { key: charKey(id, 'up', 'typeB') }], frameRate: 7, repeat: -1 });
  }
  p.destroy();
}
