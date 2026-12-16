import type { Settings } from '../types';
import { loadSettings, saveSettings } from '../game/core/save';
import { sfx } from '../game/systems/audio';

let current: Settings = loadSettings();

export const settings = {
  get: () => current,
  set(patch: Partial<Settings>) {
    current = { ...current, ...patch };
    saveSettings(current);
    this.applyNow();
  },
  applyNow() {
    sfx.enabled = current.sound;
    document.documentElement.classList.toggle('reduce-motion', current.reduceMotion);
  },
};
