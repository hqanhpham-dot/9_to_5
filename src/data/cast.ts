import type { CharacterId } from '../types';

export interface CastInfo { name: string; role: string; color: string; pitch: number }

export const CAST: Record<CharacterId, CastInfo> = {
  player: { name: 'You', role: 'Junior Associate, day one', color: '#5a9bd4', pitch: 1 },
  derek: { name: 'Derek', role: 'Manager', color: '#e05a4c', pitch: 0.8 },
  mei: { name: 'Mei', role: 'Finance Senior', color: '#4fb48c', pitch: 1.05 },
  sunny: { name: 'Sunny', role: 'Head of People & Vibes', color: '#e0a93a', pitch: 1.3 },
  theo: { name: 'Theo', role: 'Intern, week two', color: '#3f9a4f', pitch: 1.2 },
  rosa: { name: 'Rosa', role: 'Office Coordinator, knows everything', color: '#ff7a6b', pitch: 1.15 },
  whitlock: { name: 'Ms. Whitlock', role: 'CEO', color: '#23304a', pitch: 0.7 },
};

export const COMPANY = 'Paperclip & Partners';
