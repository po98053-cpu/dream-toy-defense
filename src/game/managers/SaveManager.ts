import type { DifficultyId } from '../data/gameConfig';
import { STORAGE_KEYS } from '../data/gameConfig';
import type { Lang } from '../data/i18n';

export interface SettingsState {
  lang: Lang;
  sound: boolean;
  difficulty: DifficultyId;
  seenTutorial: boolean;
}

export interface MetaState {
  attackLevel: number;
  startDustLevel: number;
  sleepLevel: number;
  stardustBank: number;
  bestWave: number;
  wins: number;
}

const defaultSettings: SettingsState = {
  lang: 'ko',
  sound: true,
  difficulty: 'normal',
  seenTutorial: false,
};

const defaultMeta: MetaState = {
  attackLevel: 0,
  startDustLevel: 0,
  sleepLevel: 0,
  stardustBank: 0,
  bestWave: 0,
  wins: 0,
};

export function loadSettings(): SettingsState {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    if (!raw) return { ...defaultSettings };
    return { ...defaultSettings, ...JSON.parse(raw) };
  } catch {
    return { ...defaultSettings };
  }
}

export function saveSettings(s: SettingsState): void {
  localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(s));
}

export function loadMeta(): MetaState {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.meta);
    if (!raw) return { ...defaultMeta };
    return { ...defaultMeta, ...JSON.parse(raw) };
  } catch {
    return { ...defaultMeta };
  }
}

export function saveMeta(m: MetaState): void {
  localStorage.setItem(STORAGE_KEYS.meta, JSON.stringify(m));
}

export function metaBonuses(m: MetaState) {
  return {
    damageMul: 1 + m.attackLevel * 0.05,
    startDust: m.startDustLevel * 15,
    sleepBonus: m.sleepLevel * 10,
  };
}

export const META_COSTS = {
  attack: [40, 70, 110, 160, 220],
  startDust: [30, 55, 90, 130, 180],
  sleep: [50, 80, 120, 170, 230],
};
