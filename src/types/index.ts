export type StatKey = 'energy' | 'performance' | 'reputation' | 'chaos';
export type Stats = Record<StatKey, number>;

export type NpcId = 'derek' | 'mei' | 'sunny' | 'theo' | 'rosa' | 'whitlock';
export type CharacterId = NpcId | 'player';
export type Dir = 'down' | 'up' | 'left' | 'right';
export type Mood = 'neutral' | 'happy' | 'sad' | 'angry' | 'shock' | 'tired';

export type ChapterId = 'clockin' | 'inbox' | 'finance' | 'meeting' | 'lunch' | 'emergency' | 'report' | 'clockout';
export type MinigameId = 'inbox' | 'invoice' | 'recon' | 'presentation';
export type RoomId = 'reception' | 'open' | 'finance' | 'meeting' | 'pantry' | 'manager' | 'hr';

export type FlagValue = boolean | number | string;

export interface Effects {
  energy?: number;
  performance?: number;
  reputation?: number;
  chaos?: number;
  /** Game minutes this action takes. */
  minutes?: number;
  set?: Record<string, FlagValue>;
  add?: Record<string, number>;
}

export interface MinigameResult {
  /** 0 to 100. */
  score: number;
  correct: number;
  total: number;
  /** Short lines that explain what went right or wrong. */
  notes: string[];
  flags?: Record<string, FlagValue>;
}

export interface Task {
  id: string;
  label: string;
  done: boolean;
  optional?: boolean;
  /** Interactable id the objective marker points at. */
  target?: string;
}

export interface SaveData {
  version: number;
  playerName: string;
  chapter: ChapterId;
  /** Whether the chapter's opening script has run. */
  chapterStarted: boolean;
  minutes: number;
  stats: Stats;
  flags: Record<string, FlagValue>;
  tasks: Task[];
  results: Partial<Record<MinigameId, MinigameResult>>;
  eventsFired: Record<string, number>;
  eventsDone: string[];
  pending: { id: string; at: number }[];
  log: string[];
  seed: number;
}

export interface Settings {
  sound: boolean;
  reduceMotion: boolean;
  textSpeed: 'normal' | 'fast' | 'instant';
}

export type EndingId =
  | 'employee_of_month'
  | 'finance_jail'
  | 'fired_monday'
  | 'corporate_slave'
  | 'professional_napper'
  | 'ceo_favorite'
  | 'startup_millionaire'
  | 'eternal_intern'
  | 'resignation'
  | 'corporate_villain'
  | 'healthy_boundaries'
  | 'circle_back';
