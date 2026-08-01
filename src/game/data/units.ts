export type UnitId = 'rattle' | 'robot' | 'musicbox' | 'block' | 'teddy';

export type UnitRole = 'dps' | 'support' | 'tank';

export interface UnitDef {
  id: UnitId;
  nameKey: string;
  nameKo: string;
  nameEn: string;
  descKo: string;
  descEn: string;
  role: UnitRole;
  cost: number;
  range: number;
  damage: number;
  fireRate: number; // attacks per second
  projectileSpeed: number;
  color: number;
  accent: number;
  /** Optional specials */
  stunChance?: number;
  stunMs?: number;
  buffRadius?: number;
  buffAtkSpeed?: number;
  /** Music box: periodic aura damage to enemies */
  pulseDamage?: number;
  maxHp?: number;
  /** Block: thorns % of contact + slam damage */
  thorns?: number;
  slamDamage?: number;
  healPerSec?: number;
  slowAmount?: number;
  slowRadius?: number;
  /** Teddy: heart shot damage */
  heartDamage?: number;
  upgradeCost: number;
  upgradeMul: number;
}

export const UNITS: Record<UnitId, UnitDef> = {
  rattle: {
    id: 'rattle',
    nameKey: 'rattle',
    nameKo: '딸랑이',
    nameEn: 'Rattle',
    descKo: '음파 공격! 주변 적에게 파동 피해 + 기절 확률.',
    descEn: 'Sonic pulses! Splash damage + stun chance.',
    role: 'dps',
    cost: 50,
    range: 120,
    damage: 7,
    fireRate: 1.9,
    projectileSpeed: 380,
    color: 0xff9ec4,
    accent: 0xffe6a7,
    stunChance: 0.22,
    stunMs: 700,
    upgradeCost: 40,
    upgradeMul: 1.25,
  },
  robot: {
    id: 'robot',
    nameKey: 'robot',
    nameKo: '장난감 로봇',
    nameEn: 'Toy Robot',
    descKo: '레이저 발사! 직선 관통으로 뒤 적까지 맞혀요.',
    descEn: 'Laser bolts that pierce through one foe.',
    role: 'dps',
    cost: 70,
    range: 190,
    damage: 13,
    fireRate: 1.05,
    projectileSpeed: 620,
    color: 0x8ec8ff,
    accent: 0xffffff,
    upgradeCost: 55,
    upgradeMul: 1.3,
  },
  musicbox: {
    id: 'musicbox',
    nameKey: 'musicbox',
    nameKo: '오르골',
    nameEn: 'Music Box',
    descKo: '아군 공속 버프 + 음표로 주변 적에게 피해.',
    descEn: 'Buffs allies and hurts foes with music notes.',
    role: 'support',
    cost: 90,
    range: 0,
    damage: 0,
    fireRate: 0.85,
    projectileSpeed: 0,
    color: 0xd7c6ff,
    accent: 0xffd76a,
    buffRadius: 140,
    buffAtkSpeed: 0.35,
    pulseDamage: 6,
    upgradeCost: 70,
    upgradeMul: 1.2,
  },
  block: {
    id: 'block',
    nameKey: 'block',
    nameKo: '블록',
    nameEn: 'Block',
    descKo: '길막 + 가시 반사 + 가끔 지면 강타.',
    descEn: 'Blocks path, thorns reflect, occasional slam.',
    role: 'tank',
    cost: 60,
    range: 90,
    damage: 0,
    fireRate: 0.55,
    projectileSpeed: 0,
    color: 0xffd0b5,
    accent: 0xff8f6b,
    maxHp: 180,
    thorns: 0.35,
    slamDamage: 18,
    upgradeCost: 50,
    upgradeMul: 1.4,
  },
  teddy: {
    id: 'teddy',
    nameKey: 'teddy',
    nameKo: '곰인형',
    nameEn: 'Teddy',
    descKo: '하트 발사로 감속 + 회복 파동.',
    descEn: 'Heart shots slow foes; aura heals blocks.',
    role: 'support',
    cost: 80,
    range: 140,
    damage: 0,
    fireRate: 1.0,
    projectileSpeed: 340,
    color: 0xf0c8a0,
    accent: 0xffb7d5,
    healPerSec: 8,
    slowAmount: 0.28,
    slowRadius: 120,
    heartDamage: 9,
    upgradeCost: 60,
    upgradeMul: 1.25,
  },
};

export const UNIT_ORDER: UnitId[] = ['rattle', 'robot', 'musicbox', 'block', 'teddy'];
