import type { NpcId, RoomId } from '../../types';

export const WORLD_W = 1920;
export const WORLD_H = 1280;
export const CAP = 16;

export interface Rect { x: number; y: number; w: number; h: number }

export interface Room extends Rect { id: RoomId; name: string; floor: 'checker' | 'carpet' | 'wood' | 'tiles' | 'dots'; base: number; alt: number }

/** Floor areas. Rooms touch each other; walls sit on top of the borders. */
export const ROOMS: Room[] = [
  { id: 'manager', name: "Manager's Office", x: 0, y: 0, w: 560, h: 446, floor: 'carpet', base: 0xb9c7e3, alt: 0xa9b9da },
  { id: 'meeting', name: 'Meeting Room', x: 560, y: 0, w: 740, h: 446, floor: 'wood', base: 0xe8c49a, alt: 0xd6ab7c },
  { id: 'hr', name: 'HR Corner', x: 1300, y: 0, w: 620, h: 446, floor: 'dots', base: 0xfbe7b0, alt: 0xf2d38a },
  { id: 'pantry', name: 'Pantry', x: 0, y: 446, w: 560, h: 460, floor: 'tiles', base: 0xfff4e2, alt: 0xffd9cf },
  { id: 'open', name: 'Open Office', x: 560, y: 446, w: 820, h: 460, floor: 'carpet', base: 0xcfe3f0, alt: 0xbcd6ea },
  { id: 'finance', name: 'Finance Corner', x: 1380, y: 446, w: 540, h: 460, floor: 'carpet', base: 0xcdeedd, alt: 0xb6e1ca },
  { id: 'reception', name: 'Reception', x: 0, y: 906, w: 1920, h: 374, floor: 'checker', base: 0xf3dfc0, alt: 0xeccfa6 },
];

/** Horizontal walls: a cap plus a visible front face below it. Gaps are doors. */
export interface HWall { x1: number; x2: number; y: number; face: number; windows?: boolean }
export const HWALLS: HWall[] = [
  { x1: 0, x2: 1920, y: 0, face: 56, windows: true },
  // Between the top rooms and the middle rooms. Doors: manager, meeting, HR.
  { x1: 0, x2: 400, y: 430, face: 30 },
  { x1: 500, x2: 860, y: 430, face: 30 },
  { x1: 960, x2: 1560, y: 430, face: 30 },
  { x1: 1700, x2: 1920, y: 430, face: 30 },
  // Between the middle rooms and reception. Doors: pantry, open office, finance.
  { x1: 0, x2: 220, y: 890, face: 30 },
  { x1: 320, x2: 880, y: 890, face: 30 },
  { x1: 1060, x2: 1600, y: 890, face: 30 },
  { x1: 1700, x2: 1920, y: 890, face: 30 },
  { x1: 0, x2: 1920, y: 1262, face: 0 },
];

/** Vertical walls are drawn as caps only. */
export interface VWall { x: number; y1: number; y2: number }
export const VWALLS: VWall[] = [
  { x: 0, y1: 0, y2: 1280 },
  { x: 1904, y1: 0, y2: 1280 },
  { x: 552, y1: 16, y2: 430 },
  { x: 1292, y1: 16, y2: 430 },
  { x: 552, y1: 446, y2: 620 },
  { x: 552, y1: 720, y2: 890 },
  { x: 1372, y1: 446, y2: 600 },
  { x: 1372, y1: 720, y2: 890 },
];

export interface Placement {
  key: string;
  x: number;
  y: number;
  /** Collision footprint: [inset x, height from bottom]. Omit for no collision. */
  foot?: [number, number];
  /** Decor sits flat on the floor or wall and never covers characters. */
  flat?: boolean;
  id?: string;
}

const desk = (key: string, x: number, y: number, id?: string): Placement[] => [
  { key, x, y, foot: [2, 44], id },
  { key: 'chair', x: x + 31, y: y + 44 },
];

export const FURNITURE: Placement[] = [
  // Manager's office
  { key: 'rug', x: 166, y: 178, flat: true },
  { key: 'poster_align', x: 56, y: 2, flat: true },
  { key: 'bookshelf', x: 330, y: 40, foot: [0, 30], id: 'bookshelf' },
  { key: 'trophy_case', x: 450, y: 52, foot: [0, 26] },
  { key: 'chair_boss', x: 242, y: 150, id: 'boss_chair' },
  { key: 'desk_manager', x: 190, y: 196, foot: [0, 52] },
  { key: 'chair', x: 210, y: 290 },
  { key: 'chair', x: 300, y: 290 },
  { key: 'plant_big', x: 16, y: 330, foot: [8, 16] },
  { key: 'plant', x: 500, y: 360, foot: [4, 14] },

  // Meeting room
  { key: 'whiteboard', x: 606, y: 10, flat: true, id: 'whiteboard' },
  { key: 'screen', x: 845, y: 4, flat: true },
  { key: 'wall_clock', x: 1180, y: 26, flat: true, id: 'meeting_clock' },
  { key: 'meeting_table', x: 790, y: 170, foot: [26, 96], id: 'meeting_table' },
  { key: 'projector', x: 912, y: 220, id: 'projector' },
  { key: 'plant', x: 590, y: 350, foot: [4, 14] },
  { key: 'plant_big', x: 1230, y: 330, foot: [8, 16] },

  // HR corner
  { key: 'poster_fun', x: 1340, y: 12, flat: true },
  { key: 'sticky_wall', x: 1700, y: 24, flat: true },
  { key: 'chair', x: 1599, y: 130 },
  ...[{ key: 'desk_hr', x: 1560, y: 170, foot: [2, 44] as [number, number] }],
  { key: 'filing', x: 1770, y: 90, foot: [0, 30] },
  { key: 'plant_big', x: 1840, y: 80, foot: [8, 16] },
  { key: 'beanbag', x: 1370, y: 300, foot: [6, 18] },
  { key: 'beanbag', x: 1440, y: 340, foot: [6, 18] },
  { key: 'suggestion_box', x: 1820, y: 330, foot: [4, 10], id: 'suggestion_box' },

  // Pantry
  { key: 'counter', x: 20, y: 472, foot: [0, 40], id: 'counter' },
  { key: 'fridge', x: 334, y: 462, foot: [0, 40], id: 'fridge' },
  { key: 'vending', x: 404, y: 452, foot: [0, 40], id: 'vending' },
  { key: 'stool', x: 120, y: 680 },
  { key: 'stool', x: 252, y: 680 },
  { key: 'pantry_table', x: 150, y: 650, foot: [16, 24] },
  { key: 'couch_good', x: 386, y: 780, foot: [0, 34], id: 'couch' },
  { key: 'plant', x: 20, y: 820, foot: [4, 14] },

  // Open office
  { key: 'sticky_wall', x: 618, y: 440, flat: true },
  { key: 'wall_clock', x: 760, y: 444, flat: true, id: 'office_clock' },
  { key: 'noticeboard', x: 1150, y: 424, flat: true, id: 'noticeboard' },
  ...desk('desk_rosa', 620, 540),
  ...desk('desk_empty', 716, 540),
  ...desk('desk_messy', 900, 540),
  ...desk('desk_plain', 996, 540),
  ...desk('desk_plain', 620, 700),
  ...desk('desk_messy', 716, 700),
  ...desk('desk_player', 900, 700, 'player_desk'),
  ...desk('desk_theo', 996, 700),
  { key: 'plant_theo_0', x: 1056, y: 704, id: 'theo_plant' },
  { key: 'printer', x: 1196, y: 520, foot: [0, 34], id: 'printer' },
  { key: 'water', x: 1330, y: 770, foot: [2, 18], id: 'water' },
  { key: 'plant_big', x: 1300, y: 470, foot: [8, 16] },
  { key: 'plant', x: 584, y: 836, foot: [4, 14] },
  { key: 'filing_messy', x: 1180, y: 790, foot: [0, 28] },

  // Finance corner
  { key: 'sticky_wall', x: 1420, y: 440, flat: true },
  { key: 'chair', x: 1500, y: 612 },
  { key: 'desk_mei', x: 1460, y: 560, foot: [2, 44] },
  ...desk('desk_recon', 1660, 560, 'recon_desk'),
  { key: 'filing', x: 1852, y: 490, foot: [0, 30], id: 'filing' },
  { key: 'filing', x: 1852, y: 570, foot: [0, 30] },
  { key: 'filing_messy', x: 1852, y: 650, foot: [0, 30] },
  { key: 'desk_messy', x: 1560, y: 760, foot: [2, 44] },
  { key: 'safe_box', x: 1420, y: 820, foot: [0, 20], id: 'safe' },
  { key: 'plant', x: 1860, y: 820, foot: [4, 14] },

  // Reception
  { key: 'elevator', x: 440, y: 872, flat: true },
  { key: 'logo_sign', x: 1210, y: 888, flat: true, id: 'logo' },
  { key: 'mat', x: 890, y: 1196, flat: true },
  { key: 'reception_desk', x: 1180, y: 990, foot: [0, 54] },
  { key: 'clock_machine', x: 1470, y: 950, foot: [6, 20], id: 'clock_machine' },
  { key: 'coffee_table', x: 330, y: 1090, foot: [0, 26] },
  { key: 'sofa', x: 300, y: 1150, foot: [0, 40] },
  { key: 'plant_big', x: 30, y: 946, foot: [8, 16] },
  { key: 'plant_big', x: 1840, y: 946, foot: [8, 16] },
  { key: 'plant', x: 700, y: 1180, foot: [4, 14] },
  { key: 'plant', x: 1240, y: 1180, foot: [4, 14] },
];

/** Where the player spawns and where things happen. */
export const SPOTS = {
  spawn: { x: 960, y: 1160 },
  playerChair: { x: 948, y: 772 },
  reconChair: { x: 1708, y: 632 },
  meetingSeat: { x: 830, y: 326 },
  projectorFront: { x: 930, y: 330 },
  clockMachine: { x: 1492, y: 1046 },
  couch: { x: 452, y: 870 },
};

export interface NpcPlan { x: number; y: number; wander?: { x: number; y: number }[]; hidden?: boolean; face?: 'down' | 'up' | 'left' | 'right' }

/** Default spots for each NPC. Chapters override some of them. */
export const NPC_HOMES: Record<NpcId, NpcPlan> = {
  derek: { x: 300, y: 340, wander: [{ x: 300, y: 340 }, { x: 140, y: 350 }, { x: 430, y: 320 }] },
  mei: { x: 1520, y: 680, wander: [{ x: 1520, y: 680 }, { x: 1620, y: 700 }] },
  sunny: { x: 1620, y: 290, wander: [{ x: 1620, y: 290 }, { x: 1480, y: 260 }, { x: 1720, y: 330 }] },
  theo: { x: 1060, y: 800, wander: [{ x: 1060, y: 800 }, { x: 1150, y: 660 }, { x: 1040, y: 650 }] },
  rosa: { x: 668, y: 650, wander: [{ x: 668, y: 650 }, { x: 820, y: 660 }, { x: 760, y: 840 }] },
  whitlock: { x: 960, y: 1180, hidden: true },
};

export function roomAt(x: number, y: number): Room | undefined {
  // Later rooms win at shared borders.
  for (let i = ROOMS.length - 1; i >= 0; i--) {
    const r = ROOMS[i];
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return r;
  }
  return undefined;
}
