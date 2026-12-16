import type { CharacterId, Mood } from '../types';
import { h } from './dom';

let source: (id: CharacterId, mood: Mood) => string = () => '';
const cache = new Map<string, string>();

export function setPortraitSource(fn: (id: CharacterId, mood: Mood) => string) { source = fn; cache.clear(); }

export function portraitUrl(id: CharacterId, mood: Mood = 'neutral') {
  const k = id + mood;
  if (!cache.has(k)) cache.set(k, source(id, mood));
  return cache.get(k)!;
}

const BG: Record<CharacterId, string> = {
  player: '#8ec5e8', derek: '#ffd0c9', mei: '#cdeedd', sunny: '#fbe7b0', theo: '#d8f0c6', rosa: '#ffe1dc', whitlock: '#c9ced8',
};

export function portraitEl(id: CharacterId, mood: Mood = 'neutral') {
  const wrap = h('div', { class: 'portrait', style: `background:${BG[id]}` });
  const url = portraitUrl(id, mood);
  if (url) wrap.append(h('img', { src: url, alt: '' }));
  return wrap;
}
