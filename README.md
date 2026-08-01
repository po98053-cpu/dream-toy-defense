# 꿈지킴이 · Dream Toy Defense

잠든 아기를 지키기 위해 장난감들이 악몽 몬스터를 막는 **2D 캐주얼 타워 디펜스** 게임입니다.

| | |
|---|---|
| 한국어 제목 | **꿈지킴이** |
| English | **Dream Toy Defense** |
| 장르 | Tower Defense + Wave Survival + Roguelike picks |
| 스택 | Phaser 3 · Vite · TypeScript |

## 실행 방법

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:5173` 이 열립니다.

## 빌드

```bash
npm run build
npm run preview
```

## 조작

1. 하단에서 장난감 선택
2. 초록으로 표시되는 칸에 클릭해 배치 (블록은 길 위에도 배치 가능)
3. 유닛 클릭 → 강화 / 회수
4. 웨이브 종료 후 별빛 축복 1개 선택
5. 15웨이브 생존 시 승리, 수면 평온도 0이면 패배

## 폴더 구조

```
src/
  main.ts                 # Phaser 부트스트랩
  game/
    data/                 # 유닛/적/웨이브/업그레이드/i18n 수치
    entities/             # Enemy, ToyUnit, Projectile
    managers/             # Wave, Audio, Save
    scenes/               # Boot, Title, Game
    systems/              # MapSystem
    utils/                # placeholder 텍스처 생성
public/assets/            # 교체용 아트 슬롯 (현재는 런타임 생성)
docs/                     # 기획·아트·모델 사용 기록
```

## 주요 시스템

- 유닛 5종: 딸랑이, 로봇, 오르골, 블록, 곰인형
- 적 5종 + 보스 3종 (5/10/15웨이브)
- 웨이브 사이 로그라이크 선택
- 난이도(쉬움/보통/어려움), KO/EN, 사운드 ON/OFF
- localStorage 영구 업그레이드
- 랜덤 이벤트 (바람 / 뒤척임 / 달빛 버프)

## 문서

- [게임 디자인 문서](docs/game-design-document.md)
- [아트 디렉션](docs/art-direction.md)
- [모델 사용 기록](docs/model-usage.md)

## 라이선스

개인/학습용 프로젝트. Phaser는 해당 라이선스를 따릅니다.
