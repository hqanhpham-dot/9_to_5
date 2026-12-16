import type { RoomId } from '../../types';
import { roomAt } from './map';

interface Node { id: string; x: number; y: number; room: RoomId }

/** Hand-placed walking graph for scripted NPC walks (doors and corridors). */
const NODES: Node[] = [
  { id: 'M', x: 430, y: 360, room: 'manager' },
  { id: 'Md', x: 450, y: 486, room: 'pantry' },
  { id: 'P', x: 300, y: 610, room: 'pantry' },
  { id: 'Pr', x: 270, y: 950, room: 'reception' },
  { id: 'PO', x: 600, y: 670, room: 'open' },
  { id: 'Pp', x: 500, y: 670, room: 'pantry' },
  { id: 'O', x: 856, y: 655, room: 'open' },
  { id: 'Ol', x: 856, y: 850, room: 'open' },
  { id: 'Rd', x: 970, y: 955, room: 'reception' },
  { id: 'R', x: 970, y: 1080, room: 'reception' },
  { id: 'Om', x: 910, y: 488, room: 'open' },
  { id: 'Mt', x: 910, y: 380, room: 'meeting' },
  { id: 'O2', x: 1130, y: 655, room: 'open' },
  { id: 'OF', x: 1340, y: 660, room: 'open' },
  { id: 'Fo', x: 1420, y: 690, room: 'finance' },
  { id: 'F', x: 1620, y: 710, room: 'finance' },
  { id: 'Fh', x: 1630, y: 488, room: 'finance' },
  { id: 'H', x: 1630, y: 360, room: 'hr' },
  { id: 'Fl', x: 1720, y: 850, room: 'finance' },
  { id: 'Fr', x: 1690, y: 955, room: 'reception' },
];

const EDGES: [string, string][] = [
  ['M', 'Md'], ['Md', 'P'], ['P', 'Pp'], ['Pp', 'PO'], ['P', 'Pr'], ['Pr', 'R'], ['PO', 'O'],
  ['O', 'Om'], ['Om', 'Mt'], ['O', 'O2'], ['O', 'Ol'], ['Ol', 'Rd'], ['Rd', 'R'],
  ['O2', 'OF'], ['OF', 'Fo'], ['Fo', 'F'], ['F', 'Fh'], ['Fh', 'H'], ['F', 'Fl'], ['Fl', 'Fr'], ['Fr', 'R'],
];

const adj = new Map<string, string[]>();
for (const [a, b] of EDGES) {
  if (!adj.has(a)) adj.set(a, []);
  if (!adj.has(b)) adj.set(b, []);
  adj.get(a)!.push(b);
  adj.get(b)!.push(a);
}
const byId = new Map(NODES.map((n) => [n.id, n]));

function nearestNode(x: number, y: number) {
  const room = roomAt(x, y)?.id;
  let best: Node | null = null;
  let bd = Infinity;
  for (const n of NODES) {
    const d = Math.hypot(n.x - x, n.y - y) + (n.room === room ? 0 : 5000);
    if (d < bd) { bd = d; best = n; }
  }
  return best!;
}

/** Waypoints from (x1,y1) to (x2,y2). Same room means a straight line. */
export function route(x1: number, y1: number, x2: number, y2: number): { x: number; y: number }[] {
  const r1 = roomAt(x1, y1)?.id;
  const r2 = roomAt(x2, y2)?.id;
  if (r1 && r1 === r2) return [{ x: x2, y: y2 }];
  const a = nearestNode(x1, y1);
  const b = nearestNode(x2, y2);
  const prev = new Map<string, string | null>([[a.id, null]]);
  const queue = [a.id];
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur === b.id) break;
    for (const nx of adj.get(cur) || []) if (!prev.has(nx)) { prev.set(nx, cur); queue.push(nx); }
  }
  const path: { x: number; y: number }[] = [];
  let cur: string | null | undefined = b.id;
  while (cur) { const n = byId.get(cur)!; path.unshift({ x: n.x, y: n.y }); cur = prev.get(cur); }
  path.push({ x: x2, y: y2 });
  return path;
}
