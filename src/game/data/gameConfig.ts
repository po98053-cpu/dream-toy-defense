export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const TILE = 64;
export const GRID_COLS = 16;
export const GRID_ROWS = 9;

/** Playfield origin inside the canvas (leaves room for HUD). */
export const MAP_OFFSET_X = 64;
export const MAP_OFFSET_Y = 72;

export const BED_TILE = { col: 14, row: 4 };

export type DifficultyId = 'easy' | 'normal' | 'hard';

export const DIFFICULTY: Record<
  DifficultyId,
  { labelKey: string; hpMul: number; speedMul: number; rewardMul: number; startStardust: number }
> = {
  easy: { labelKey: 'diffEasy', hpMul: 0.85, speedMul: 0.9, rewardMul: 1.15, startStardust: 140 },
  normal: { labelKey: 'diffNormal', hpMul: 1, speedMul: 1, rewardMul: 1, startStardust: 100 },
  hard: { labelKey: 'diffHard', hpMul: 1.35, speedMul: 1.18, rewardMul: 0.95, startStardust: 90 },
};

export const SLEEP_MAX = 100;
export const PREP_SECONDS = 8;
/** @deprecated use TOTAL_WAVES from waves.ts — kept for HUD compatibility */
export const WAVES_PER_STAGE = 15;
export const TOTAL_STAGES = 2;
export const TOTAL_WAVES = 30;

export const COLORS = {
  pastelPink: 0xffb7d5,
  pastelBlue: 0xa8d8ff,
  pastelMint: 0xb8f0d8,
  pastelLavender: 0xd7c6ff,
  pastelYellow: 0xffe6a7,
  pastelPeach: 0xffd0b5,
  ink: 0x4a3b5c,
  softWhite: 0xfff8fc,
  danger: 0xff6b8a,
  good: 0x6bcB8a,
  gold: 0xffd76a,
  night: 0x2a2438,
  path: 0xe8d9f5,
  placeable: 0xc8f5d8,
  blocked: 0xf5c8d4,
};

export const STORAGE_KEYS = {
  meta: 'dream-toy-defense-meta-v1',
  settings: 'dream-toy-defense-settings-v1',
};
