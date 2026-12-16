import type { ChapterId, NpcId, Task } from '../types';
import type { Ctx } from '../game/core/ctx';
import type { GameState } from '../game/core/state';
import type { NpcPlan } from '../game/world/map';
import { SPOTS } from '../game/world/map';

export interface ChapterDef {
  id: ChapterId;
  start: number;
  /** The clock will not pass this time during the chapter. */
  cap: number;
  time: string;
  title: string;
  sub: string;
  plans: (s: GameState) => Partial<Record<NpcId, NpcPlan>>;
  tasks: (s: GameState) => Omit<Task, 'done'>[];
  intro?: (c: Ctx) => Promise<void>;
  done: (s: GameState) => boolean;
  /** Runs when the clock reaches the cap (lunch uses this). */
  onCap?: (c: Ctx) => Promise<void>;
}

const T = (h: number, m: number) => h * 60 + m;

const MEETING_PLANS: Partial<Record<NpcId, NpcPlan>> = {
  derek: { x: 766, y: 262, face: 'right' },
  mei: { x: 860, y: 344, face: 'up' },
  theo: { x: 1000, y: 344, face: 'up' },
  rosa: { x: 1092, y: 262, face: 'left' },
};

export const CHAPTERS: ChapterDef[] = [
  {
    id: 'clockin', start: T(8, 30), cap: T(8, 58), time: '8:30 AM', title: 'Clock In', sub: 'Day one. Be cool.',
    plans: () => ({ sunny: { x: 1120, y: 1130, face: 'down' } }),
    tasks: () => [
      { id: 'greet', label: 'Say hi to Sunny at reception', target: 'npc:sunny' },
      { id: 'clockin', label: 'Clock in at the time clock', target: 'clock_machine' },
      { id: 'desk', label: 'Find your desk in the Open Office', target: 'player_desk' },
    ],
    intro: async (c) => {
      await c.say('narrator', 'Your first day at Paperclip & Partners. You are fifteen minutes early.');
      await c.say('narrator', 'You will never be this early again.');
      await c.say('system', 'Move with WASD or the arrow keys. Walk up to people and things, then press E to interact.');
      await c.say('system', 'Your current task is at the top of the screen. The red arrow points the way.');
    },
    done: (s) => s.taskDone('desk'),
  },
  {
    id: 'inbox', start: T(9, 0), cap: T(9, 55), time: '9:00 AM', title: 'Inbox Chaos', sub: 'You have 1 new email. Correction: 41.',
    plans: () => ({ theo: { x: 1060, y: 800, wander: [{ x: 1060, y: 800 }, { x: 1150, y: 660 }] } }),
    tasks: () => [{ id: 'inbox', label: 'Sort your inbox at your computer', target: 'player_desk' }],
    done: (s) => s.taskDone('inbox'),
  },
  {
    id: 'finance', start: T(10, 0), cap: T(11, 25), time: '10:00 AM', title: 'Finance Chaos', sub: 'Month-end. Nobody make any sudden movements.',
    plans: () => ({}),
    tasks: () => [
      { id: 'invoices', label: 'Help Mei with the invoices in the Finance Corner', target: 'npc:mei' },
      { id: 'recon', label: 'Reconcile the bank at the finance computer', target: 'recon_desk' },
      { id: 'print', label: 'Print the summary for Derek', target: 'printer' },
    ],
    intro: async (c) => {
      await c.say('derek', 'Quick one, {name}. Mei in Finance is drowning a little. Month-end. Can you throw her a rope?');
      await c.say('derek', 'Metaphorical rope. HR says no real rope since the team-building thing.', 'happy');
    },
    done: (s) => s.taskDone('print'),
  },
  {
    id: 'meeting', start: T(11, 30), cap: T(12, 55), time: '11:30 AM', title: 'Meeting Madness', sub: 'A quick sync. Famous last words.',
    plans: () => ({ ...MEETING_PLANS }),
    tasks: () => [{ id: 'meeting', label: 'Join the meeting in the Meeting Room', target: 'meeting_table' }],
    intro: async (c) => {
      c.chat('Derek', 'Quick sync in the Meeting Room! 5 mins max!!');
      c.chat('Rosa', 'it will not be 5 mins');
    },
    done: (s) => s.taskDone('meeting'),
  },
  {
    id: 'lunch', start: T(13, 0), cap: T(14, 0), time: '1:00 PM', title: 'Lunch Break', sub: 'One hour. Spend it wisely. Or don\'t.',
    plans: () => ({
      derek: { x: 300, y: 340, hidden: true },
      rosa: { x: 330, y: 760, wander: [{ x: 330, y: 760 }, { x: 250, y: 610 }] },
      theo: { x: 1060, y: 800 },
      mei: { x: 130, y: 760, face: 'right' },
      sunny: { x: 1620, y: 290, wander: [{ x: 1620, y: 290 }, { x: 1480, y: 300 }] },
    }),
    tasks: () => [
      { id: 'eat', label: 'Eat something. The fridge is in the Pantry.', target: 'fridge' },
      { id: 'lunch_back', label: 'Enjoy lunch. Be back at your desk by 2:00 PM.', target: 'player_desk' },
    ],
    intro: async (c) => {
      c.chat('Sunny', 'LUNCH! Remember: a rested team is a productive team! (Please rest productively.)');
      if (c.state.has('reportDelayed')) {
        c.chat('Derek', 'Still waiting on that summary btw');
      }
    },
    done: (s) => s.taskDone('lunch_back'),
    onCap: async (c) => {
      await c.say('narrator', 'It\'s 2:00. Lunch is over. Somewhere, a keyboard starts typing angrily.');
      if (!c.state.has('ateLunch')) {
        await c.say('narrator', 'You didn\'t eat. Your stomach files a formal complaint.');
        c.apply({ energy: -8, set: { skippedLunch: true } });
      }
      c.state.completeTask('eat');
      c.state.completeTask('lunch_back');
    },
  },
  {
    id: 'emergency', start: T(14, 0), cap: T(15, 25), time: '2:00 PM', title: 'Emergency Request', sub: 'Something is on fire. Hopefully not literally.',
    plans: () => ({}),
    tasks: () => [],
    done: (s) => s.has('emergencyResolved'),
  },
  {
    id: 'report', start: T(15, 30), cap: T(16, 50), time: '3:30 PM', title: 'Management Report', sub: 'Derek wants slides. Derek always wants slides.',
    plans: (s) => ({
      ...MEETING_PLANS,
      whitlock: s.has('ceoMet') ? { x: 1180, y: 330, face: 'left' } : { x: 960, y: 1180, hidden: true },
    }),
    tasks: () => [{ id: 'present', label: 'Present your report in the Meeting Room', target: 'projector' }],
    done: (s) => s.taskDone('present'),
  },
  {
    id: 'clockout', start: T(16, 55), cap: T(17, 0), time: '4:55 PM', title: 'Clock Out', sub: 'So close. So very close.',
    plans: () => ({
      derek: { x: SPOTS.playerChair.x - 70, y: SPOTS.playerChair.y + 40, face: 'right' },
      theo: { x: 1060, y: 800 },
      rosa: { x: 1040, y: 1110 },
      sunny: { x: 1300, y: 1120 },
      mei: { x: 1560, y: 1050, face: 'left' },
    }),
    tasks: () => [{ id: 'final_talk', label: 'Talk to Derek before you go', target: 'npc:derek' }],
    done: (s) => s.has('dayOver'),
  },
];

export const chapterById = (id: ChapterId) => CHAPTERS.find((c) => c.id === id)!;
export const nextChapter = (id: ChapterId): ChapterDef | null => {
  const i = CHAPTERS.findIndex((c) => c.id === id);
  return CHAPTERS[i + 1] ?? null;
};
