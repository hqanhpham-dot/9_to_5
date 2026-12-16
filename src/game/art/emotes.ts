import Phaser from 'phaser';
import { C } from './palette';
import { Pen } from './pen';
import type { EmoteId } from '../core/ctx';

const EMOTES: EmoteId[] = ['!', '?', 'sweat', 'heart', 'zzz', 'anger', 'sparkle', 'dots', 'note'];

export function generateEmoteTextures(scene: Phaser.Scene) {
  const p = new Pen(scene);
  for (const e of EMOTES) {
    p.clear();
    p.circle(16, 15, 13, C.white);
    p.poly([10, 25, 16, 32, 18, 25], C.white, false);
    p.line(10, 25, 16, 32, C.navy, 2);
    p.line(16, 32, 19, 26, C.navy, 2);
    switch (e) {
      case '!': p.rrect(14, 6, 4, 12, 2, C.coral2, false); p.circle(16, 22, 2.4, C.coral2, false); break;
      case '?': p.arc(16, 11, 5, Math.PI, Math.PI * 2.4, C.blue3, 3); p.line(17, 15, 16, 18, C.blue3, 3); p.circle(16, 22, 2, C.blue3, false); break;
      case 'sweat': p.poly([16, 5, 22, 16, 16, 22, 10, 16], C.blue, true); break;
      case 'heart': p.circle(12, 12, 5, C.coral, false); p.circle(20, 12, 5, C.coral, false); p.poly([7.5, 13.5, 16, 23, 24.5, 13.5], C.coral, false); break;
      case 'zzz': p.line(9, 9, 15, 9, C.navy2, 2.2); p.line(15, 9, 9, 15, C.navy2, 2.2); p.line(9, 15, 15, 15, C.navy2, 2.2); p.line(17, 15, 23, 15, C.navy2, 2); p.line(23, 15, 17, 21, C.navy2, 2); p.line(17, 21, 23, 21, C.navy2, 2); break;
      case 'anger': for (const a of [0, 1, 2, 3]) { const ang = a * Math.PI / 2 + Math.PI / 4; p.line(16 + Math.cos(ang) * 3, 15 + Math.sin(ang) * 3, 16 + Math.cos(ang) * 8, 15 + Math.sin(ang) * 8, C.coral2, 3); } break;
      case 'sparkle': p.poly([16, 4, 18.5, 12.5, 27, 15, 18.5, 17.5, 16, 26, 13.5, 17.5, 5, 15, 13.5, 12.5], C.yellow, true); break;
      case 'dots': p.circle(10, 15, 2.2, C.navy, false); p.circle(16, 15, 2.2, C.navy, false); p.circle(22, 15, 2.2, C.navy, false); break;
      case 'note': p.line(19, 6, 19, 19, C.navy, 2.4); p.line(19, 6, 24, 9, C.navy, 2.4); p.ellipse(15, 20, 8, 6, C.navy, false); break;
    }
    p.bake('emote_' + e, 32, 34);
  }
  // Interaction ring and marker arrow.
  p.clear();
  p.ellipse(30, 12, 56, 20, null, false);
  p.g.lineStyle(3 * 2, C.yellow, 1);
  p.g.strokeEllipse(60, 24, 104, 36);
  p.bake('ring', 60, 24);
  p.clear();
  p.poly([4, 2, 24, 2, 14, 16], C.coral);
  p.bake('marker', 28, 20);
  p.destroy();
}
