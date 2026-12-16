import type { MinigameId, MinigameResult } from '../types';
import type { GameState } from '../game/core/state';
import { playInbox } from './inbox';
import { playInvoice } from './invoice';
import { playPresentation } from './presentation';
import { playRecon } from './recon';

export const MINIGAMES: Record<MinigameId, (s: GameState) => Promise<MinigameResult>> = {
  inbox: playInbox,
  invoice: playInvoice,
  recon: playRecon,
  presentation: playPresentation,
};
