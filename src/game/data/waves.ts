import type { EnemyId } from './enemies';

export interface SpawnGroup {
  enemyId: EnemyId;
  count: number;
  intervalMs: number;
  delayMs?: number;
}

export interface WaveDef {
  wave: number;
  stage: 1 | 2;
  prepSeconds?: number;
  groups: SpawnGroup[];
  isBoss?: boolean;
  eventChance?: number;
}

function pack(
  wave: number,
  stage: 1 | 2,
  groups: SpawnGroup[],
  opts?: Partial<Pick<WaveDef, 'prepSeconds' | 'isBoss' | 'eventChance'>>,
): WaveDef {
  return { wave, stage, groups, prepSeconds: stage === 1 ? 8 : 7, eventChance: 0.35, ...opts };
}

/** Stage 1 — waves 1~15 */
const STAGE1: WaveDef[] = [
  pack(1, 1, [{ enemyId: 'dust', count: 8, intervalMs: 700 }]),
  pack(2, 1, [
    { enemyId: 'dust', count: 10, intervalMs: 600 },
    { enemyId: 'slime', count: 3, intervalMs: 1200, delayMs: 2000 },
  ]),
  pack(3, 1, [
    { enemyId: 'dust', count: 8, intervalMs: 550 },
    { enemyId: 'mosquito', count: 5, intervalMs: 800, delayMs: 1500 },
  ]),
  pack(4, 1, [
    { enemyId: 'slime', count: 6, intervalMs: 900 },
    { enemyId: 'diaper', count: 2, intervalMs: 1800, delayMs: 2500 },
  ]),
  pack(
    5,
    1,
    [
      { enemyId: 'dust', count: 10, intervalMs: 500 },
      { enemyId: 'nightmare', count: 1, intervalMs: 1000, delayMs: 4000 },
    ],
    { isBoss: true, eventChance: 0.5 },
  ),
  pack(6, 1, [
    { enemyId: 'mosquito', count: 8, intervalMs: 650 },
    { enemyId: 'icesprite', count: 3, intervalMs: 1400, delayMs: 1200 },
    { enemyId: 'slime', count: 5, intervalMs: 900, delayMs: 1000 },
  ]),
  pack(7, 1, [
    { enemyId: 'crycloud', count: 4, intervalMs: 1400 },
    { enemyId: 'icesprite', count: 3, intervalMs: 1200, delayMs: 1500 },
    { enemyId: 'dust', count: 12, intervalMs: 480, delayMs: 800 },
  ]),
  pack(8, 1, [
    { enemyId: 'diaper', count: 4, intervalMs: 1500 },
    { enemyId: 'icesprite', count: 4, intervalMs: 1100, delayMs: 800 },
    { enemyId: 'mosquito', count: 8, intervalMs: 600, delayMs: 1200 },
  ]),
  pack(9, 1, [
    { enemyId: 'slime', count: 10, intervalMs: 700 },
    { enemyId: 'crycloud', count: 3, intervalMs: 1600, delayMs: 2000 },
    { enemyId: 'icesprite', count: 4, intervalMs: 1000, delayMs: 1500 },
    { enemyId: 'diaper', count: 2, intervalMs: 2000, delayMs: 4000 },
  ]),
  pack(
    10,
    1,
    [
      { enemyId: 'mosquito', count: 12, intervalMs: 450 },
      { enemyId: 'mosquitoqueen', count: 1, intervalMs: 1000, delayMs: 5000 },
    ],
    { isBoss: true },
  ),
  pack(11, 1, [
    { enemyId: 'dust', count: 16, intervalMs: 400 },
    { enemyId: 'slime', count: 8, intervalMs: 700, delayMs: 1000 },
  ]),
  pack(12, 1, [
    { enemyId: 'crycloud', count: 5, intervalMs: 1200 },
    { enemyId: 'icesprite', count: 6, intervalMs: 900, delayMs: 600 },
    { enemyId: 'diaper', count: 5, intervalMs: 1300, delayMs: 1500 },
    { enemyId: 'mosquito', count: 10, intervalMs: 500, delayMs: 2000 },
  ]),
  pack(13, 1, [
    { enemyId: 'slime', count: 12, intervalMs: 600 },
    { enemyId: 'dust', count: 14, intervalMs: 380, delayMs: 500 },
    { enemyId: 'icesprite', count: 5, intervalMs: 850, delayMs: 1000 },
    { enemyId: 'crycloud', count: 4, intervalMs: 1400, delayMs: 2500 },
  ]),
  pack(14, 1, [
    { enemyId: 'diaper', count: 6, intervalMs: 1100 },
    { enemyId: 'icesprite', count: 7, intervalMs: 750, delayMs: 500 },
    { enemyId: 'mosquito', count: 14, intervalMs: 420, delayMs: 800 },
    { enemyId: 'slime', count: 8, intervalMs: 650, delayMs: 2000 },
  ]),
  pack(
    15,
    1,
    [
      { enemyId: 'dust', count: 20, intervalMs: 350 },
      { enemyId: 'icesprite', count: 6, intervalMs: 700, delayMs: 1000 },
      { enemyId: 'crycloud', count: 4, intervalMs: 1200, delayMs: 2000 },
      { enemyId: 'blankething', count: 1, intervalMs: 1000, delayMs: 6000 },
    ],
    { isBoss: true, eventChance: 0.6 },
  ),
];

/** Stage 2 — waves 16~30 (faster, denser, tougher). Local wave 1~15. */
const STAGE2: WaveDef[] = [
  pack(16, 2, [
    { enemyId: 'dust', count: 16, intervalMs: 380 },
    { enemyId: 'icesprite', count: 6, intervalMs: 900, delayMs: 500 },
    { enemyId: 'mosquito', count: 10, intervalMs: 420, delayMs: 800 },
  ]),
  pack(17, 2, [
    { enemyId: 'slime', count: 12, intervalMs: 520 },
    { enemyId: 'icesprite', count: 7, intervalMs: 800, delayMs: 400 },
    { enemyId: 'dust', count: 14, intervalMs: 360, delayMs: 600 },
  ]),
  pack(18, 2, [
    { enemyId: 'mosquito', count: 16, intervalMs: 340 },
    { enemyId: 'icesprite', count: 8, intervalMs: 700, delayMs: 600 },
    { enemyId: 'crycloud', count: 5, intervalMs: 1000, delayMs: 1200 },
  ]),
  pack(19, 2, [
    { enemyId: 'diaper', count: 8, intervalMs: 900 },
    { enemyId: 'icesprite', count: 8, intervalMs: 650, delayMs: 500 },
    { enemyId: 'slime', count: 10, intervalMs: 500, delayMs: 1000 },
    { enemyId: 'mosquito', count: 10, intervalMs: 400, delayMs: 2000 },
  ]),
  pack(
    20,
    2,
    [
      { enemyId: 'dust', count: 18, intervalMs: 320 },
      { enemyId: 'icesprite', count: 8, intervalMs: 600, delayMs: 1500 },
      { enemyId: 'nightmare', count: 1, intervalMs: 800, delayMs: 3500 },
      { enemyId: 'slime', count: 8, intervalMs: 500, delayMs: 5000 },
    ],
    { isBoss: true, eventChance: 0.55 },
  ),
  pack(21, 2, [
    { enemyId: 'crycloud', count: 6, intervalMs: 900 },
    { enemyId: 'icesprite', count: 10, intervalMs: 550, delayMs: 400 },
    { enemyId: 'mosquito', count: 18, intervalMs: 300, delayMs: 700 },
  ]),
  pack(22, 2, [
    { enemyId: 'diaper', count: 10, intervalMs: 750 },
    { enemyId: 'icesprite', count: 9, intervalMs: 580, delayMs: 300 },
    { enemyId: 'dust', count: 20, intervalMs: 300, delayMs: 500 },
  ]),
  pack(23, 2, [
    { enemyId: 'slime', count: 14, intervalMs: 420 },
    { enemyId: 'crycloud', count: 6, intervalMs: 850, delayMs: 1000 },
    { enemyId: 'icesprite', count: 10, intervalMs: 520, delayMs: 800 },
    { enemyId: 'mosquito', count: 14, intervalMs: 320, delayMs: 1800 },
  ]),
  pack(24, 2, [
    { enemyId: 'diaper', count: 8, intervalMs: 700 },
    { enemyId: 'icesprite', count: 12, intervalMs: 480, delayMs: 400 },
    { enemyId: 'slime', count: 12, intervalMs: 400, delayMs: 800 },
    { enemyId: 'dust', count: 18, intervalMs: 280, delayMs: 1500 },
  ]),
  pack(
    25,
    2,
    [
      { enemyId: 'mosquito', count: 20, intervalMs: 280 },
      { enemyId: 'icesprite', count: 10, intervalMs: 500, delayMs: 2000 },
      { enemyId: 'mosquitoqueen', count: 1, intervalMs: 800, delayMs: 4000 },
      { enemyId: 'crycloud', count: 4, intervalMs: 900, delayMs: 5500 },
    ],
    { isBoss: true },
  ),
  pack(26, 2, [
    { enemyId: 'dust', count: 24, intervalMs: 260 },
    { enemyId: 'icesprite', count: 12, intervalMs: 450, delayMs: 400 },
    { enemyId: 'diaper', count: 8, intervalMs: 650, delayMs: 900 },
  ]),
  pack(27, 2, [
    { enemyId: 'slime', count: 16, intervalMs: 380 },
    { enemyId: 'mosquito', count: 18, intervalMs: 280, delayMs: 600 },
    { enemyId: 'icesprite', count: 12, intervalMs: 420, delayMs: 900 },
    { enemyId: 'crycloud', count: 6, intervalMs: 800, delayMs: 2000 },
  ]),
  pack(28, 2, [
    { enemyId: 'diaper', count: 12, intervalMs: 600 },
    { enemyId: 'icesprite', count: 14, intervalMs: 400, delayMs: 300 },
    { enemyId: 'slime', count: 14, intervalMs: 360, delayMs: 700 },
    { enemyId: 'mosquito', count: 16, intervalMs: 260, delayMs: 1600 },
  ]),
  pack(29, 2, [
    { enemyId: 'dust', count: 22, intervalMs: 240 },
    { enemyId: 'crycloud', count: 8, intervalMs: 700, delayMs: 500 },
    { enemyId: 'icesprite', count: 14, intervalMs: 380, delayMs: 700 },
    { enemyId: 'diaper', count: 10, intervalMs: 550, delayMs: 2000 },
  ]),
  pack(
    30,
    2,
    [
      { enemyId: 'mosquito', count: 16, intervalMs: 260 },
      { enemyId: 'icesprite', count: 12, intervalMs: 360, delayMs: 800 },
      { enemyId: 'slime', count: 12, intervalMs: 360, delayMs: 1000 },
      { enemyId: 'blankething', count: 1, intervalMs: 800, delayMs: 4500 },
      { enemyId: 'nightmare', count: 1, intervalMs: 800, delayMs: 8000 },
    ],
    { isBoss: true, eventChance: 0.7, prepSeconds: 10 },
  ),
];

export const WAVES: WaveDef[] = [...STAGE1, ...STAGE2];
export const WAVES_PER_STAGE = 15;
export const TOTAL_WAVES = WAVES.length; // 30

/** Scaling — stage 2 gets a clear power spike. */
export function waveScale(globalWave: number): { hp: number; speed: number; reward: number } {
  const t = Math.max(0, globalWave - 1);
  const stage2 = globalWave > 15;
  return {
    hp: 1 + t * 0.095 + (stage2 ? 0.7 : 0),
    speed: 1 + t * 0.034 + (stage2 ? 0.28 : 0),
    reward: 1 + t * 0.04 + (stage2 ? 0.2 : 0),
  };
}
