import Phaser from 'phaser';
import { C } from './palette';
import { Pen } from './pen';

/** Extra transparent space above every furniture texture. */
export const FURNITURE_PAD = 16;

/** Logical size of each furniture texture (drawn at 2x), without the top pad. */
export const FURNITURE_SIZE: Record<string, [number, number]> = {};

type Draw = (p: Pen) => void;
const defs: Record<string, { w: number; h: number; draw: Draw }> = {};
const def = (key: string, w: number, h: number, draw: Draw) => { defs[key] = { w, h, draw }; FURNITURE_SIZE[key] = [w, h]; };

// ---------- helpers ----------
function monitor(p: Pen, x: number, y: number, screen: number = C.blue, sticky = false) {
  p.rrect(x + 10, y + 22, 8, 6, 1, C.navy2);
  p.rrect(x + 4, y + 26, 20, 4, 2, C.navy2);
  p.rrect(x, y, 28, 24, 3, C.navy2);
  p.rrect(x + 3, y + 3, 22, 17, 2, screen, false);
  p.line(x + 6, y + 8, x + 18, y + 8, C.white, 1.2, 0.8);
  p.line(x + 6, y + 12, x + 14, y + 12, C.white, 1.2, 0.6);
  if (sticky) {
    p.rect(x + 22, y - 2, 8, 8, C.yellow, true);
    p.rect(x - 3, y + 12, 7, 7, C.coral, true);
  }
}
function paperStack(p: Pen, x: number, y: number, n = 4) {
  for (let i = 0; i < n; i++) p.rect(x + (i % 2), y - i * 2.2, 18, 13, i % 3 === 0 ? C.white : 0xf7f2ea, true);
}
function mug(p: Pen, x: number, y: number, c: number = C.coral) {
  p.rrect(x, y, 8, 9, 2, c);
  p.arc(x + 9, y + 4.5, 3, -Math.PI / 2, Math.PI / 2, C.navy, 1.6);
}
function deskBase(p: Pen, w: number, h: number, top: number = C.wood, side: number = C.wood2) {
  p.rrect(2, h - 14, w - 4, 12, 3, side);
  p.rrect(0, 14, w, h - 26, 5, top);
  p.rect(6, h - 6, 6, 6, C.navy2, true);
  p.rect(w - 12, h - 6, 6, 6, C.navy2, true);
}

// ---------- desks ----------
def('desk_plain', 96, 66, (p) => {
  deskBase(p, 96, 66);
  monitor(p, 34, 4);
  p.rrect(30, 38, 34, 8, 2, C.grey);
  mug(p, 74, 30);
});
def('desk_player', 96, 66, (p) => {
  deskBase(p, 96, 66);
  monitor(p, 34, 4, C.blue, true);
  p.rrect(30, 38, 34, 8, 2, C.grey);
  paperStack(p, 6, 38, 3);
  // Desk toy: a little bobble duck.
  p.ellipse(80, 40, 12, 10, C.yellow);
  p.circle(80, 32, 5, C.yellow);
  p.poly([84, 32, 89, 33, 84, 35], C.coral);
  p.circle(81, 31, 1, C.navy, false);
});
def('desk_theo', 96, 66, (p) => {
  deskBase(p, 96, 66);
  monitor(p, 30, 4, C.mint);
  p.rrect(26, 38, 34, 8, 2, C.grey);
  // Energy drink cans.
  p.rrect(66, 30, 6, 11, 2, C.mint2);
  p.rrect(74, 32, 6, 11, 2, C.coral);
  p.rect(8, 32, 14, 10, C.white, true);
  p.line(10, 36, 19, 36, C.coral, 1.2);
});
def('desk_rosa', 96, 66, (p) => {
  deskBase(p, 96, 66);
  monitor(p, 34, 4, C.coral);
  p.rrect(30, 38, 34, 8, 2, C.grey);
  // Phone and snacks.
  p.rrect(8, 32, 9, 15, 2, C.navy2);
  p.rect(9.5, 34, 6, 10, C.blue, false);
  p.ellipse(80, 36, 14, 10, C.yellow2);
  p.circle(76, 34, 1.5, C.brown2, false);
  p.circle(82, 37, 1.5, C.brown2, false);
});
def('desk_messy', 96, 66, (p) => {
  deskBase(p, 96, 66);
  monitor(p, 34, 4, C.grey2, true);
  paperStack(p, 6, 40, 5);
  paperStack(p, 70, 40, 4);
  p.rect(48, 38, 14, 10, C.white, true);
  p.rect(26, 44, 16, 6, C.cream3, true);
});
def('desk_empty', 96, 66, (p) => {
  deskBase(p, 96, 66);
  monitor(p, 34, 4, C.navy2);
  // Faded "out of office" note.
  p.rect(36, 30, 24, 14, C.yellow, true);
  p.line(39, 35, 56, 35, C.navy2, 1.2);
  p.line(39, 39, 52, 39, C.navy2, 1.2);
  p.circle(14, 38, 5, C.grey2);
});
def('desk_mei', 112, 68, (p) => {
  deskBase(p, 112, 68, C.wood, C.wood2);
  monitor(p, 26, 4, C.mint);
  monitor(p, 58, 4, C.blue);
  // Calculator with tape.
  p.rrect(88, 30, 16, 20, 2, C.grey);
  p.rect(91, 33, 10, 4, C.mint, false);
  p.rect(92, 18, 8, 14, C.white, true);
  paperStack(p, 4, 42, 5);
  mug(p, 6, 26, C.mint2);
});
def('desk_recon', 96, 66, (p) => {
  deskBase(p, 96, 66);
  monitor(p, 34, 4, C.mint);
  p.rrect(30, 38, 34, 8, 2, C.grey);
  p.rect(8, 34, 16, 12, C.white, true);
  p.line(10, 38, 22, 38, C.mint2, 1.2);
  p.line(10, 42, 22, 42, C.mint2, 1.2);
  p.rect(72, 32, 16, 12, C.cream2, true);
});
def('desk_hr', 112, 68, (p) => {
  deskBase(p, 112, 68, C.cream3, C.wood2);
  monitor(p, 42, 6, C.yellow);
  // Balloons.
  p.line(14, 14, 12, 36, C.navy2, 1);
  p.line(22, 10, 18, 36, C.navy2, 1);
  p.ellipse(12, 10, 12, 14, C.coral);
  p.ellipse(23, 6, 12, 14, C.mint);
  p.rect(78, 30, 22, 16, C.white, true);
  p.line(81, 35, 96, 35, C.coral, 1.4);
  p.line(81, 40, 92, 40, C.coral, 1.4);
});
def('desk_manager', 150, 78, (p) => {
  p.rrect(2, 60, 146, 14, 4, C.brown2);
  p.rrect(0, 16, 150, 50, 6, C.brown);
  p.rect(4, 70, 8, 8, C.navy, true);
  p.rect(138, 70, 8, 8, C.navy, true);
  monitor(p, 60, 2, C.blue);
  // Nameplate.
  p.rrect(14, 46, 40, 12, 2, C.yellow);
  p.line(19, 52, 49, 52, C.navy, 1.5);
  // Trophy: "World's Okayest Manager".
  p.rect(116, 40, 14, 6, C.navy2, true);
  p.poly([112, 22, 134, 22, 130, 36, 116, 36], C.yellow);
  p.rect(120, 36, 6, 4, C.yellow2, true);
  mug(p, 96, 40, C.blue2);
});

// ---------- seating ----------
def('chair', 34, 38, (p) => {
  p.ellipse(17, 34, 20, 6, C.navy, false, 0.18);
  p.line(17, 26, 17, 33, C.navy, 3);
  p.rrect(4, 18, 26, 10, 4, C.navy2);
  p.rrect(6, 0, 22, 20, 6, C.navy2);
});
def('chair_boss', 48, 54, (p) => {
  p.ellipse(24, 50, 28, 8, C.navy, false, 0.18);
  p.line(24, 40, 24, 48, C.navy, 3);
  p.rrect(4, 28, 40, 14, 5, C.coral2);
  p.rrect(6, 0, 36, 32, 9, C.coral2);
  p.rrect(12, 4, 24, 20, 6, C.coral, false);
});
def('sofa', 132, 62, (p) => {
  p.ellipse(66, 58, 128, 10, C.navy, false, 0.16);
  p.rrect(0, 8, 132, 30, 10, C.blue2);
  p.rrect(0, 28, 132, 28, 8, C.blue3);
  p.rrect(8, 30, 56, 18, 6, C.blue2);
  p.rrect(68, 30, 56, 18, 6, C.blue2);
  p.rrect(-0, 20, 14, 34, 6, C.blue3);
  p.rrect(118, 20, 14, 34, 6, C.blue3);
  p.rrect(20, 18, 20, 14, 5, C.yellow);
});
def('couch_good', 132, 62, (p) => {
  p.ellipse(66, 58, 128, 10, C.navy, false, 0.16);
  p.rrect(0, 8, 132, 30, 10, C.mint2);
  p.rrect(0, 28, 132, 28, 8, 0x3f9475);
  p.rrect(8, 30, 56, 18, 6, C.mint2);
  p.rrect(68, 30, 56, 18, 6, C.mint2);
  p.rrect(0, 20, 14, 34, 6, 0x3f9475);
  p.rrect(118, 20, 14, 34, 6, 0x3f9475);
  p.rrect(90, 16, 22, 16, 6, C.cream);
  p.rrect(14, 22, 30, 10, 4, C.coral);
});
def('beanbag', 50, 44, (p) => {
  p.ellipse(25, 40, 46, 8, C.navy, false, 0.18);
  p.ellipse(25, 26, 46, 30, C.coral);
  p.ellipse(25, 20, 30, 14, C.coral2, false, 0.5);
});
def('stool', 26, 30, (p) => {
  p.line(13, 14, 13, 28, C.navy, 3);
  p.ellipse(13, 12, 24, 12, C.yellow);
});

// ---------- tables ----------
def('meeting_table', 280, 140, (p) => {
  // Chairs around the table.
  for (const x of [36, 92, 148, 204]) {
    p.rrect(x, 0, 30, 24, 7, C.navy2);
    p.rrect(x, 116, 30, 24, 7, C.navy2);
  }
  p.rrect(0, 50, 24, 36, 7, C.navy2);
  p.rrect(256, 50, 24, 36, 7, C.navy2);
  p.ellipse(140, 74, 250, 92, C.wood2);
  p.ellipse(140, 68, 250, 92, C.wood);
  // Stuff on the table.
  p.rrect(118, 56, 36, 20, 4, C.navy2);
  p.circle(136, 66, 5, C.glass);
  paperStack(p, 60, 72, 2);
  paperStack(p, 196, 64, 3);
  mug(p, 90, 52, C.yellow);
  mug(p, 176, 82, C.mint);
});
def('pantry_table', 96, 70, (p) => {
  p.ellipse(48, 64, 70, 10, C.navy, false, 0.16);
  p.line(48, 40, 48, 62, C.navy, 4);
  p.ellipse(48, 32, 90, 50, C.cream);
  p.ellipse(32, 30, 18, 10, C.white);
  p.ellipse(32, 29, 12, 6, C.coral2, false);
  mug(p, 58, 22, C.blue2);
});
def('coffee_table', 70, 40, (p) => {
  p.rrect(0, 10, 70, 24, 6, C.wood2);
  p.rrect(0, 6, 70, 22, 6, C.wood);
  p.rect(8, 10, 18, 12, C.coral, true);
  p.rect(30, 12, 18, 12, C.blue, true);
});

// ---------- pantry ----------
def('counter', 300, 74, (p) => {
  p.rect(0, 30, 300, 44, C.cream3, true);
  for (let x = 0; x < 300; x += 60) p.rect(x + 4, 36, 52, 34, C.cream2, true);
  p.rect(-2, 24, 304, 10, C.white, true);
  // Coffee machine.
  p.rrect(30, -4, 46, 34, 5, C.navy2);
  p.rrect(36, 2, 34, 10, 2, C.blue3, false);
  p.circle(44, 7, 2.2, C.coral, false);
  p.circle(52, 7, 2.2, C.mint, false);
  p.rrect(44, 16, 18, 10, 2, C.navy);
  mug(p, 48, 18, C.white);
  // Microwave.
  p.rrect(120, 0, 48, 26, 3, C.grey);
  p.rrect(124, 4, 30, 18, 2, C.navy2, false);
  p.rect(158, 6, 6, 3, C.coral, false);
  // Kettle and fruit bowl.
  p.ellipse(208, 16, 20, 20, C.coral);
  p.rect(204, 2, 8, 6, C.navy2, true);
  p.ellipse(258, 22, 30, 10, C.blue2);
  p.circle(250, 16, 5, C.coral);
  p.circle(260, 15, 5, C.yellow);
  p.circle(268, 17, 4, C.green);
});
def('fridge', 50, 84, (p) => {
  p.rrect(0, 0, 50, 84, 6, C.white);
  p.line(2, 30, 48, 30, C.navy, 2);
  p.rect(40, 8, 3, 16, C.grey2, true);
  p.rect(40, 36, 3, 24, C.grey2, true);
  p.rect(8, 40, 12, 12, C.yellow, true);
  p.rect(22, 46, 10, 10, C.mint, true);
  p.circle(12, 14, 4, C.coral);
});
def('vending', 60, 96, (p) => {
  p.rrect(0, 0, 60, 96, 6, C.coral2);
  p.rrect(6, 8, 36, 64, 3, C.glass);
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 3; c++) p.rrect(9 + c * 11, 12 + r * 15, 9, 10, 2, [C.yellow, C.mint, C.blue2, C.coral][(r + c) % 4], true);
  p.rect(46, 14, 8, 22, C.navy2, true);
  p.rect(8, 78, 32, 10, C.navy, true);
});
def('water', 30, 66, (p) => {
  p.rrect(3, 26, 24, 40, 4, C.white);
  p.rect(7, 36, 6, 4, C.blue2, true);
  p.rect(17, 36, 6, 4, C.coral, true);
  p.rrect(5, 0, 20, 28, 8, C.glass);
  p.ellipse(15, 6, 14, 5, C.white, false, 0.7);
});

// ---------- equipment ----------
def('printer', 70, 60, (p) => {
  p.rrect(0, 26, 70, 34, 5, C.grey);
  p.rrect(4, 14, 62, 20, 4, C.white);
  p.rect(14, 4, 42, 12, C.white, true);
  p.rect(18, 36, 34, 6, C.navy2, true);
  p.circle(60, 22, 3, C.mint, false);
  p.rrect(44, 48, 18, 6, 2, C.navy2);
});
def('printer_angry', 70, 60, (p) => {
  p.rrect(0, 26, 70, 34, 5, C.grey);
  p.rrect(4, 14, 62, 20, 4, C.white);
  // Crumpled jammed paper.
  p.poly([16, 2, 30, -2, 44, 6, 56, 0, 54, 16, 18, 16], C.white);
  p.line(26, 4, 34, 12, C.grey2, 1.2);
  p.rect(18, 36, 34, 6, C.navy2, true);
  p.circle(60, 22, 3.4, C.coral, false);
  // Grumpy face on the panel.
  p.line(14, 46, 22, 49, C.navy, 2);
  p.line(48, 49, 56, 46, C.navy, 2);
  p.arc(35, 58, 6, Math.PI * 1.15, Math.PI * 1.85, C.navy, 2);
});
def('filing', 40, 66, (p) => {
  p.rrect(0, 0, 40, 66, 3, C.grey2);
  for (let i = 0; i < 3; i++) {
    p.rect(4, 4 + i * 20, 32, 17, C.grey, true);
    p.rect(14, 10 + i * 20, 12, 3, C.navy2, true);
  }
});
def('filing_messy', 40, 66, (p) => {
  p.rrect(0, 0, 40, 66, 3, C.grey2);
  for (let i = 0; i < 3; i++) {
    p.rect(4, 4 + i * 20, 32, 17, C.grey, true);
    p.rect(14, 10 + i * 20, 12, 3, C.navy2, true);
  }
  p.poly([6, 24, 36, 22, 34, 30, 8, 30], C.white);
  p.rect(10, -8, 22, 10, C.white, true);
});
def('bookshelf', 110, 72, (p) => {
  p.rect(0, 0, 110, 72, C.brown2, true);
  for (let r = 0; r < 3; r++) {
    p.rect(4, 4 + r * 22, 102, 18, C.brown, false);
    let x = 7;
    let i = 0;
    while (x < 100) {
      const w = 6 + ((r * 7 + i * 5) % 5);
      p.rect(x, 7 + r * 22 + ((i * 3) % 4), w, 15 - ((i * 3) % 4), [C.coral, C.blue2, C.yellow, C.mint2, C.cream][(r + i) % 5], true);
      x += w + 1.5;
      i++;
    }
  }
});
def('projector', 40, 30, (p) => {
  p.rrect(0, 8, 40, 20, 5, C.navy2);
  p.circle(30, 18, 6, C.glass);
  p.circle(10, 15, 2, C.coral, false);
});
def('safe_box', 34, 42, (p) => {
  p.rrect(0, 8, 34, 34, 4, C.coral);
  p.rect(6, 0, 22, 10, C.white, true);
  p.rect(10, 18, 14, 3, C.navy, true);
  p.line(9, 32, 25, 32, C.white, 1.6);
});
def('clock_machine', 44, 70, (p) => {
  p.rect(18, 40, 8, 30, C.navy2, true);
  p.rrect(0, 0, 44, 44, 6, C.navy2);
  p.rrect(5, 5, 34, 18, 3, C.mint, false);
  p.line(10, 14, 34, 14, C.navy, 1.6);
  p.rect(10, 28, 24, 10, C.navy, true);
  p.rect(14, 24, 16, 6, C.cream, true);
});
def('reception_desk', 240, 84, (p) => {
  p.rrect(0, 30, 240, 54, 8, C.coral2);
  p.rrect(0, 22, 240, 20, 6, C.white);
  p.rrect(10, 42, 220, 34, 6, C.coral, false);
  // Logo blob on front.
  p.circle(120, 60, 11, C.cream);
  p.arc(120, 60, 7, Math.PI * 0.3, Math.PI * 1.7, C.coral2, 2.4);
  monitor(p, 30, -6, C.blue);
  p.circle(190, 18, 6, C.yellow);
  p.rect(186, 22, 8, 6, C.navy2, true);
});

// ---------- plants ----------
function leaves(p: Pen, cx: number, cy: number, scale: number, col: number, col2: number, droop = 0) {
  const L = (x: number, y: number, w: number, h: number) => p.ellipse(cx + x * scale, cy + (y + droop * Math.abs(x) * 0.25) * scale, w * scale, h * scale, col);
  L(-10, -6, 16, 26);
  L(10, -6, 16, 26);
  L(0, -14, 16, 30);
  p.ellipse(cx - 4 * scale, cy - 2 * scale, 12 * scale, 20 * scale, col2, true);
  p.ellipse(cx + 5 * scale, cy - 4 * scale, 12 * scale, 20 * scale, col2, true);
}
def('plant', 36, 56, (p) => {
  p.ellipse(18, 53, 28, 6, C.navy, false, 0.18);
  leaves(p, 18, 24, 1, C.green, C.green2);
  p.poly([6, 34, 30, 34, 27, 54, 9, 54], C.coral);
  p.rect(5, 32, 26, 6, C.coral2, true);
});
def('plant_big', 52, 88, (p) => {
  p.ellipse(26, 85, 40, 8, C.navy, false, 0.18);
  leaves(p, 26, 40, 1.6, C.green, C.green2);
  p.poly([10, 58, 42, 58, 38, 86, 14, 86], C.blue2);
  p.rect(8, 56, 36, 6, C.blue3, true);
});
def('plant_theo_0', 30, 40, (p) => {
  leaves(p, 15, 16, 0.65, C.green, C.green2);
  p.poly([6, 24, 24, 24, 22, 38, 8, 38], C.yellow);
  p.circle(12, 30, 1.2, C.navy, false);
  p.circle(18, 30, 1.2, C.navy, false);
  p.arc(15, 31, 2.4, Math.PI * 0.15, Math.PI * 0.85, C.navy, 1.2);
});
def('plant_theo_1', 30, 40, (p) => {
  leaves(p, 15, 18, 0.65, 0x9fbf55, 0x7a9a3c, 6);
  p.poly([6, 24, 24, 24, 22, 38, 8, 38], C.yellow);
  p.line(10, 30, 14, 30, C.navy, 1.2);
  p.line(16, 30, 20, 30, C.navy, 1.2);
  p.arc(15, 35, 2.4, Math.PI * 1.15, Math.PI * 1.85, C.navy, 1.2);
});
def('plant_theo_2', 30, 40, (p) => {
  // The plant has developed opinions: sunglasses and tiny flames.
  leaves(p, 15, 16, 0.65, 0x5fa85a, 0x3f7f3a);
  p.ellipse(9, 4, 6, 10, C.coral);
  p.ellipse(21, 2, 6, 10, C.yellow);
  p.poly([6, 24, 24, 24, 22, 38, 8, 38], C.yellow);
  p.rrect(8, 27, 6, 4, 1, 0x111111);
  p.rrect(16, 27, 6, 4, 1, 0x111111);
  p.line(10, 35, 20, 34, C.navy, 1.2);
});

// ---------- wall decorations (drawn on wall faces) ----------
def('whiteboard', 130, 64, (p) => {
  p.rrect(0, 0, 130, 56, 3, C.white);
  p.rect(0, 56, 130, 6, C.grey2, true);
  p.line(10, 14, 70, 14, C.blue2, 2);
  p.line(10, 24, 50, 24, C.coral, 2);
  p.poly([80, 44, 95, 20, 108, 32, 120, 10], null, true);
  p.line(80, 44, 95, 20, C.mint2, 2.4);
  p.line(95, 20, 108, 32, C.mint2, 2.4);
  p.line(108, 32, 120, 10, C.mint2, 2.4);
  p.circle(30, 40, 8, null, true);
  p.line(24, 46, 36, 34, C.coral, 2);
});
def('noticeboard', 96, 58, (p) => {
  p.rect(0, 0, 96, 58, C.brown, true);
  p.rect(4, 4, 88, 50, C.wood, false);
  p.rect(10, 10, 22, 18, C.white, true);
  p.rect(38, 8, 20, 24, C.yellow, true);
  p.rect(64, 12, 24, 16, C.mint, true);
  p.rect(20, 32, 26, 18, C.coral, true);
  p.rect(54, 34, 30, 16, C.white, true);
  for (const [x, y] of [[21, 10], [48, 8], [76, 12], [33, 32], [69, 34]]) p.circle(x, y, 2, C.coral2, false);
});
def('wall_clock', 34, 34, (p) => {
  p.circle(17, 17, 15, C.white);
  p.circle(17, 17, 12, null, true);
  p.line(17, 17, 17, 9, C.navy, 2);
  p.line(17, 17, 23, 19, C.navy, 2);
  p.circle(17, 17, 2, C.coral, false);
});
def('screen', 170, 70, (p) => {
  p.rect(0, 0, 170, 6, C.navy2, true);
  p.rect(6, 6, 158, 60, C.white, true);
  p.rect(20, 16, 50, 6, C.blue2, false);
  p.rect(20, 30, 70, 4, C.grey, false);
  p.rect(110, 18, 10, 36, C.coral, false);
  p.rect(126, 30, 10, 24, C.mint2, false);
  p.rect(142, 24, 10, 30, C.yellow, false);
});
def('poster_align', 60, 72, (p) => {
  p.rect(0, 0, 60, 72, C.navy, true);
  p.rect(4, 4, 52, 46, C.blue2, false);
  p.poly([8, 50, 22, 24, 30, 36, 40, 16, 52, 50], C.white, false);
  p.rect(12, 56, 36, 6, C.yellow, false);
});
def('poster_fun', 70, 60, (p) => {
  p.rect(0, 0, 70, 60, C.yellow, true);
  p.circle(35, 24, 14, C.coral);
  p.arc(35, 24, 8, Math.PI * 0.15, Math.PI * 0.85, C.white, 2.4);
  p.circle(30, 20, 2, C.white, false);
  p.circle(40, 20, 2, C.white, false);
  p.rect(10, 44, 50, 6, C.navy2, false);
});
def('logo_sign', 220, 52, (p) => {
  p.rrect(0, 0, 220, 52, 10, C.navy);
  p.circle(30, 26, 15, C.coral);
  p.arc(30, 26, 9, Math.PI * 0.3, Math.PI * 1.7, C.cream, 3);
  p.rect(56, 16, 140, 8, C.cream, false);
  p.rect(56, 30, 90, 6, C.coral, false);
});
def('suggestion_box', 36, 50, (p) => {
  p.line(18, 30, 18, 50, C.navy2, 3);
  p.rrect(0, 4, 36, 30, 4, C.mint2);
  p.rect(8, 10, 20, 3, C.navy, true);
  p.rect(6, 18, 24, 10, C.white, true);
});
def('rug', 200, 120, (p) => {
  p.rrect(0, 0, 200, 120, 18, C.coral, false, 0.9);
  p.rrect(10, 10, 180, 100, 12, null, true);
  p.outline = C.cream;
  p.rrect(16, 16, 168, 88, 10, null, true);
  p.outline = C.navy;
});
def('mat', 140, 60, (p) => {
  p.rrect(0, 0, 140, 60, 10, C.navy2, false, 0.9);
  p.outline = C.cream;
  p.rrect(8, 8, 124, 44, 8, null, true);
  p.outline = C.navy;
});
def('elevator', 100, 64, (p) => {
  p.rect(0, 0, 100, 64, C.grey2, true);
  p.rect(6, 6, 42, 58, C.grey, true);
  p.rect(52, 6, 42, 58, C.grey, true);
  p.rrect(40, -14, 20, 10, 3, C.navy);
  p.circle(50, -9, 2, C.coral, false);
});
def('trophy_case', 90, 60, (p) => {
  p.rect(0, 0, 90, 60, C.brown2, true);
  p.rect(4, 4, 82, 52, C.glass, false, 0.6);
  p.poly([14, 20, 30, 20, 27, 34, 17, 34], C.yellow);
  p.rect(18, 34, 8, 8, C.yellow2, true);
  p.circle(52, 30, 8, C.grey);
  p.rect(68, 22, 12, 20, C.coral, true);
});
def('sticky_wall', 60, 40, (p) => {
  const cols = [C.yellow, C.coral, C.mint, C.blue, C.yellow];
  for (let i = 0; i < 8; i++) p.rect((i % 4) * 15, Math.floor(i / 4) * 18 + (i % 2) * 3, 12, 12, cols[i % 5], true);
});

/** Bake every furniture texture once. */
export function generateFurnitureTextures(scene: Phaser.Scene) {
  const p = new Pen(scene);
  for (const [key, d] of Object.entries(defs)) {
    p.clear();
    // Some shapes draw slightly above y=0 (paper, buttons), so every texture has a top margin.
    // Sprites are placed with a bottom-left origin, so the margin simply extends upward.
    p.oy = FURNITURE_PAD;
    d.draw(p);
    p.bake('f_' + key, d.w, d.h + FURNITURE_PAD);
  }
  p.destroy();
}
