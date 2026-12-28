// Regras de progresso, sem Phaser e sem DOM.
import { LEVELS } from '../constants.js';
/** @typedef {{version:1, introSeen:boolean, stars:{beach:number,abyss:number,river:number,stairs:number}, done:string[], lastLevel:string, settings:{music:boolean,sfx:boolean}}} Save */

export function defaultSave() {
  return {
    version: 1,
    introSeen: false,
    stars: { beach: 0, abyss: 0, river: 0, stairs: 0 },
    done: [],
    lastLevel: 'beach',
    settings: { music: true, sfx: true }
  };
}

const bool = (v, d) => (typeof v === 'boolean' ? v : d);

export function parseSave(text) {
  const save = defaultSave();
  let raw = null;
  try {
    raw = JSON.parse(text);
  } catch {
    return save;
  }
  if (!raw || typeof raw !== 'object') return save;
  save.introSeen = bool(raw.introSeen, false);
  for (const id of LEVELS) {
    const n = raw.stars?.[id];
    if (Number.isInteger(n) && n >= 0 && n <= 3) save.stars[id] = n;
  }
  if (Array.isArray(raw.done)) save.done = LEVELS.filter((id) => raw.done.includes(id));
  if (LEVELS.includes(raw.lastLevel)) save.lastLevel = raw.lastLevel;
  save.settings.music = bool(raw.settings?.music, true);
  save.settings.sfx = bool(raw.settings?.sfx, true);
  return save;
}

export function starsFor(errors) {
  if (errors <= 1) return 3;
  return errors <= 4 ? 2 : 1;
}

export function recordResult(save, levelId, errors) {
  return {
    ...save,
    stars: { ...save.stars, [levelId]: Math.max(save.stars[levelId] ?? 0, starsFor(errors)) },
    done: save.done.includes(levelId) ? [...save.done] : [...save.done, levelId],
    lastLevel: levelId,
    settings: { ...save.settings }
  };
}

export function isUnlocked(save, levelId) {
  const i = LEVELS.indexOf(levelId);
  return i === 0 || (i > 0 && save.done.includes(LEVELS[i - 1]));
}

export function totalStars(save) {
  return LEVELS.reduce((sum, id) => sum + (save.stars[id] ?? 0), 0);
}
