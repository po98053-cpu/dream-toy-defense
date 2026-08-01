export type Lang = 'ko' | 'en';

const ko = {
  title: '꿈지킴이',
  titleEnSub: 'Dream Toy Defense',
  tagline: '잠든 아기를 지키는 장난감들의 밤 경비',
  start: '시작하기',
  howto: '게임 방법',
  options: '옵션',
  pause: '일시정지',
  resume: '계속하기',
  retry: '다시하기',
  toTitle: '타이틀로',
  nextWave: '다음 웨이브',
  waveClear: '웨이브 클리어!',
  pickUpgrade: '별빛 축복 하나를 고르세요',
  gameOver: '아기가 깨어버렸어요…',
  stage: '스테이지',
  stageClear: '1단계 클리어!',
  stage2Title: '깊은 밤 — 2단계',
  stage2Body: '방이 바뀌었어요!\n더 빠르고 강한 악몽이 두 길로 몰려옵니다.\n길을 막는 장난감을 다시 배치해 주세요.',
  stage2Go: '2단계 시작',
  victory: '새벽이 밝았어요! 두 밤을 지켜냈어요!',
  stardust: '별가루',
  sleep: '수면 평온도',
  wave: '웨이브',
  soundOn: '사운드 ON',
  soundOff: '사운드 OFF',
  language: '언어',
  difficulty: '난이도',
  diffEasy: '쉬움',
  diffNormal: '보통',
  diffHard: '어려움',
  permanent: '영구 업그레이드',
  tutorialTitle: '잠깐 알려줄게요',
  tutorialBody:
    '1) 하단 장난감을 고른 뒤, 초록으로 빛나는 칸을 탭하세요.\n2) 적이 침대에 닿으면 수면 게이지가 깎입니다.\n3) 얼음 요정·울음 구름은 장난감을 잠시 얼려 무력화해요!\n4) 1단계 15웨이브 후 2단계로 이어집니다.\n※ 모바일은 가로 화면이 더 편해요.',
  gotIt: '알겠어요',
  placeHint: '배치할 칸을 탭하세요',
  placeHintMobile: '장난감 선택 → 초록 칸을 탭해서 설치',
  cancelPlace: '설치 취소',
  selected: '선택됨',
  sell: '회수',
  upgradeUnit: '강화',
  eventMom: '엄마가 문을 열었어요… 바람이 불어 적 속도↑',
  eventToss: '아기가 뒤척여 일부 길이 잠시 막혔어요!',
  eventMoon: '달빛 버프! 잠시 동안 장난감 공격력↑',
  blockedTile: '여기에 둘 수 없어요',
  notEnough: '별가루가 부족해요',
  howToBody:
    '장난감으로 악몽을 막으세요.\n적 처치 → 별가루 → 배치/강화.\n1단계 15웨이브 후 2단계로 이어지고,\n수면이 0이 되면 패배, 2단계까지 버티면 승리!',
  metaAttack: '영구 공격력 +{n}%',
  metaStart: '시작 별가루 +{n}',
  metaSleep: '수면 최대치 +{n}',
  buy: '구매',
  owned: '보유',
  close: '닫기',
};

const en: typeof ko = {
  title: 'Dream Toy Defense',
  titleEnSub: '꿈지킴이',
  tagline: 'Toys on night watch for a sleeping baby',
  start: 'Start',
  howto: 'How to Play',
  options: 'Options',
  pause: 'Pause',
  resume: 'Resume',
  retry: 'Retry',
  toTitle: 'Title',
  nextWave: 'Next Wave',
  waveClear: 'Wave Clear!',
  pickUpgrade: 'Pick one star blessing',
  gameOver: 'The baby woke up…',
  stage: 'Stage',
  stageClear: 'Stage 1 Clear!',
  stage2Title: 'Deep Night — Stage 2',
  stage2Body: 'The room shifts!\nStronger, faster nightmares come from two paths.\nRebuild your toy line!',
  stage2Go: 'Enter Stage 2',
  victory: 'Dawn breaks! You guarded both nights!',
  stardust: 'Stardust',
  sleep: 'Dream Calm',
  wave: 'Wave',
  soundOn: 'Sound ON',
  soundOff: 'Sound OFF',
  language: 'Language',
  difficulty: 'Difficulty',
  diffEasy: 'Easy',
  diffNormal: 'Normal',
  diffHard: 'Hard',
  permanent: 'Permanent Upgrades',
  tutorialTitle: 'Quick Tips',
  tutorialBody:
    '1) Pick a toy below, then tap a glowing green tile.\n2) Enemies reaching the crib drain Sleep Calm.\n3) After each wave, choose a star blessing.\n4) After stage-1 wave 15, stage 2 begins!\n* Landscape feels better on phones.',
  gotIt: 'Got it',
  placeHint: 'Tap a tile to place',
  placeHintMobile: 'Pick a toy → tap a green tile to place',
  cancelPlace: 'Cancel',
  selected: 'Selected',
  sell: 'Recall',
  upgradeUnit: 'Upgrade',
  eventMom: 'Mom opened the door… wind speeds enemies up!',
  eventToss: 'Baby tossed — a path tile is briefly blocked!',
  eventMoon: 'Moonlight buff! Toy damage up for a while!',
  blockedTile: "Can't place here",
  notEnough: 'Not enough stardust',
  howToBody:
    'Defend with toys.\nDefeat foes → stardust → place/upgrade.\nStage 1 has 15 waves, then Stage 2.\nSleep at 0 = lose. Clear both stages to win!',
  metaAttack: 'Permanent ATK +{n}%',
  metaStart: 'Starting stardust +{n}',
  metaSleep: 'Max sleep +{n}',
  buy: 'Buy',
  owned: 'Owned',
  close: 'Close',
};

const dict = { ko, en };

export type I18nKey = keyof typeof ko;

export function t(lang: Lang, key: I18nKey, vars?: Record<string, string | number>): string {
  let s = dict[lang][key] ?? dict.ko[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      s = s.replace(`{${k}}`, String(v));
    }
  }
  return s;
}

export { dict };
