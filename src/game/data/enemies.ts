export type EnemyId =
  | 'dust'
  | 'slime'
  | 'mosquito'
  | 'crycloud'
  | 'diaper'
  | 'icesprite'
  | 'nightmare'
  | 'mosquitoqueen'
  | 'blankething';

export interface EnemyDef {
  id: EnemyId;
  nameKo: string;
  nameEn: string;
  hp: number;
  speed: number;
  reward: number;
  sleepDamage: number;
  color: number;
  radius: number;
  isBoss?: boolean;
  evadeChance?: number;
  auraSlowAllies?: number;
  auraRadius?: number;
  /** Freeze player toys for a few seconds */
  freezeRange?: number;
  freezeDurationMs?: number;
  freezeCooldownMs?: number;
  freezeTargets?: number;
  bossPattern?: 'summon' | 'dash' | 'cryburst' | 'iceburst';
}

export const ENEMIES: Record<EnemyId, EnemyDef> = {
  dust: {
    id: 'dust',
    nameKo: '악몽 먼지',
    nameEn: 'Nightmare Dust',
    hp: 28,
    speed: 70,
    reward: 6,
    sleepDamage: 4,
    color: 0xb0a8c0,
    radius: 12,
  },
  slime: {
    id: 'slime',
    nameKo: '그림자 슬라임',
    nameEn: 'Shadow Slime',
    hp: 70,
    speed: 48,
    reward: 10,
    sleepDamage: 7,
    color: 0x6a5a8a,
    radius: 16,
  },
  mosquito: {
    id: 'mosquito',
    nameKo: '모기 유령',
    nameEn: 'Ghost Mosquito',
    hp: 36,
    speed: 95,
    reward: 9,
    sleepDamage: 5,
    color: 0x7ad0c0,
    radius: 11,
    evadeChance: 0.22,
  },
  crycloud: {
    id: 'crycloud',
    nameKo: '울음 구름',
    nameEn: 'Cry Cloud',
    hp: 95,
    speed: 42,
    reward: 14,
    sleepDamage: 8,
    color: 0x9ec4ff,
    radius: 20,
    auraRadius: 110,
    auraSlowAllies: 0.25,
    freezeRange: 100,
    freezeDurationMs: 2000,
    freezeCooldownMs: 5200,
    freezeTargets: 1,
  },
  diaper: {
    id: 'diaper',
    nameKo: '기저귀 몬스터',
    nameEn: 'Diaper Monster',
    hp: 190,
    speed: 33,
    reward: 18,
    sleepDamage: 12,
    color: 0xffe6a7,
    radius: 22,
  },
  icesprite: {
    id: 'icesprite',
    nameKo: '얼음 요정',
    nameEn: 'Ice Sprite',
    hp: 75,
    speed: 58,
    reward: 16,
    sleepDamage: 7,
    color: 0xa8e8ff,
    radius: 15,
    freezeRange: 150,
    freezeDurationMs: 3200,
    freezeCooldownMs: 3800,
    freezeTargets: 2,
  },
  nightmare: {
    id: 'nightmare',
    nameKo: '악몽 괴물',
    nameEn: 'Nightmare Beast',
    hp: 980,
    speed: 37,
    reward: 80,
    sleepDamage: 25,
    color: 0x5a3d7a,
    radius: 34,
    isBoss: true,
    bossPattern: 'summon',
  },
  mosquitoqueen: {
    id: 'mosquitoqueen',
    nameKo: '거대 모기 여왕',
    nameEn: 'Mosquito Queen',
    hp: 1200,
    speed: 44,
    reward: 100,
    sleepDamage: 28,
    color: 0x3d8f7a,
    radius: 32,
    isBoss: true,
    evadeChance: 0.15,
    bossPattern: 'dash',
  },
  blankething: {
    id: 'blankething',
    nameKo: '이불 속 그림자 왕',
    nameEn: 'Blanket Shadow King',
    hp: 1550,
    speed: 31,
    reward: 140,
    sleepDamage: 35,
    color: 0x3a3550,
    radius: 38,
    isBoss: true,
    bossPattern: 'iceburst',
    freezeRange: 220,
    freezeDurationMs: 4000,
    freezeCooldownMs: 7000,
    freezeTargets: 4,
  },
};
