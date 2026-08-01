export type UpgradeId =
  | 'atkAll'
  | 'rattleStun'
  | 'robotRange'
  | 'musicRadius'
  | 'stardustGain'
  | 'enemySlow'
  | 'bedHeal'
  | 'startDust'
  | 'blockHp'
  | 'teddyHeal';

export interface RogueUpgrade {
  id: UpgradeId;
  textKo: string;
  textEn: string;
  /** Applied via UpgradeManager.runModifiers */
  apply: (m: RunModifiers) => void;
}

export interface RunModifiers {
  damageMul: number;
  rangeMul: number;
  fireRateMul: number;
  rattleStunBonus: number;
  robotRangeBonus: number;
  musicRadiusBonus: number;
  stardustMul: number;
  enemySpeedMul: number;
  blockHpMul: number;
  teddyHealMul: number;
  teddySlowBonus: number;
}

export function createBaseModifiers(): RunModifiers {
  return {
    damageMul: 1,
    rangeMul: 1,
    fireRateMul: 1,
    rattleStunBonus: 0,
    robotRangeBonus: 0,
    musicRadiusBonus: 0,
    stardustMul: 1,
    enemySpeedMul: 1,
    blockHpMul: 1,
    teddyHealMul: 1,
    teddySlowBonus: 0,
  };
}

export const ROGUE_UPGRADES: RogueUpgrade[] = [
  {
    id: 'atkAll',
    textKo: '모든 장난감 공격력 +12%',
    textEn: 'All toys damage +12%',
    apply: (m) => {
      m.damageMul *= 1.12;
    },
  },
  {
    id: 'rattleStun',
    textKo: '딸랑이 기절 확률 +12%',
    textEn: 'Rattle stun chance +12%',
    apply: (m) => {
      m.rattleStunBonus += 0.12;
    },
  },
  {
    id: 'robotRange',
    textKo: '로봇 사거리 +20%',
    textEn: 'Robot range +20%',
    apply: (m) => {
      m.robotRangeBonus += 0.2;
    },
  },
  {
    id: 'musicRadius',
    textKo: '오르골 버프 범위 +25%',
    textEn: 'Music box aura +25%',
    apply: (m) => {
      m.musicRadiusBonus += 0.25;
    },
  },
  {
    id: 'stardustGain',
    textKo: '별가루 획득량 +20%',
    textEn: 'Stardust gain +20%',
    apply: (m) => {
      m.stardustMul *= 1.2;
    },
  },
  {
    id: 'enemySlow',
    textKo: '적 이동속도 -10%',
    textEn: 'Enemy move speed -10%',
    apply: (m) => {
      m.enemySpeedMul *= 0.9;
    },
  },
  {
    id: 'bedHeal',
    textKo: '침대 수면 +20 회복',
    textEn: 'Restore +20 sleep calm',
    apply: () => {
      /* handled specially */
    },
  },
  {
    id: 'startDust',
    textKo: '즉시 별가루 +40',
    textEn: 'Gain +40 stardust now',
    apply: () => {
      /* handled specially */
    },
  },
  {
    id: 'blockHp',
    textKo: '블록 체력 +30%',
    textEn: 'Block HP +30%',
    apply: (m) => {
      m.blockHpMul *= 1.3;
    },
  },
  {
    id: 'teddyHeal',
    textKo: '곰인형 회복/감속 +20%',
    textEn: 'Teddy heal/slow +20%',
    apply: (m) => {
      m.teddyHealMul *= 1.2;
      m.teddySlowBonus += 0.05;
    },
  },
];

/** Prefer unused blessings first; once the pool is thin, allow repeats so mid/late waves never soft-lock. */
export function pickThreeUpgrades(exclude: Set<UpgradeId> = new Set()): RogueUpgrade[] {
  const fresh = ROGUE_UPGRADES.filter((u) => !exclude.has(u.id)).sort(() => Math.random() - 0.5);
  const picks: RogueUpgrade[] = fresh.slice(0, 3);
  if (picks.length >= 3) return picks;

  const refill = [...ROGUE_UPGRADES].sort(() => Math.random() - 0.5);
  for (const u of refill) {
    if (picks.length >= 3) break;
    if (!picks.some((p) => p.id === u.id)) picks.push(u);
  }
  // Still short (tiny catalog edge case): allow true duplicates
  while (picks.length < 3 && refill.length > 0) {
    picks.push(refill[picks.length % refill.length]);
  }
  return picks;
}
