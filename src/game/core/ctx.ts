import type { CharacterId, Effects, MinigameId, MinigameResult, Mood, NpcId } from '../../types';
import type { GameState } from './state';

export type Speaker = CharacterId | 'narrator' | 'system';
export type EmoteId = '!' | '?' | 'sweat' | 'heart' | 'zzz' | 'anger' | 'sparkle' | 'dots' | 'note';
export type PoseId = 'stand' | 'cheer' | 'panic' | 'tired' | 'read' | 'type';

export interface ChoiceOpt {
  label: string;
  fx?: Effects;
  /** Small grey line under the choice, e.g. "Costs energy". */
  hint?: string;
  /** If a string, the option is shown disabled with this reason. */
  disabled?: string | false;
}

/** Everything a story script, event or interaction is allowed to do. */
export interface Ctx {
  state: GameState;
  name: string;
  say(speaker: Speaker, text: string, mood?: Mood): Promise<void>;
  choose(options: ChoiceOpt[]): Promise<number>;
  apply(fx: Effects): void;
  toast(text: string, kind?: 'info' | 'good' | 'bad'): void;
  chat(from: string, text: string): void;
  minigame(id: MinigameId): Promise<MinigameResult>;
  emote(who: CharacterId, e: EmoteId, ms?: number): void;
  pose(who: CharacterId, p: PoseId, ms?: number): void;
  walkNpc(id: NpcId, x: number, y: number): Promise<void>;
  placeNpc(id: NpcId, x: number, y: number, face?: 'down' | 'up' | 'left' | 'right'): void;
  hideNpc(id: NpcId): void;
  walkPlayer(x: number, y: number): Promise<void>;
  placePlayer(x: number, y: number, face?: 'down' | 'up' | 'left' | 'right'): void;
  faceEachOther(id: NpcId): void;
  wait(ms: number): Promise<void>;
  shake(intensity?: number): void;
  sfx(name: string): void;
  fade(fn?: () => void | Promise<void>): Promise<void>;
  setPrinter(angry: boolean): void;
  playerPos(): { x: number; y: number };
  /** Walk an NPC up to the player and face them. */
  approach(id: NpcId): Promise<void>;
  /** Send an NPC back to where the chapter wants them (does not wait). */
  goHome(id: NpcId): void;
}
