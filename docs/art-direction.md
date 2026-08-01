# Art Direction — 꿈지킴이

## 비주얼 키워드

따뜻함 · 파스텔 · 동화책 · SD 캐릭터 · 밤의 아기방 · 무섭지 않은 코믹 악몽

## 컬러 팔레트

| 역할 | Hex | 용도 |
|------|-----|------|
| Soft Pink | `#FFB7D5` | CTA, 딸랑이, 러그 |
| Sky Blue | `#A8D8FF` | 로봇, 수면 UI |
| Mint | `#B8F0D8` | 배치 가능 |
| Lavender | `#D7C6FF` | 오르골, 패널 보더 |
| Butter | `#FFE6A7` | 별가루, 강조 |
| Peach | `#FFD0B5` | 블록 |
| Ink | `#4A3B5C` | 텍스트 |
| Night | `#2A2438` | 배경 |

**피하기**: 과한 보라 네온 글로우, 다크호러, 날카로운 직선 UI.

## 공간

아기방 러그, 창문+달, 옷장, 장난감 상자, 별 스티커, 문(스폰), 침대(목표).

## 캐릭터

- 장난감: 둥근 실루엣, 큰 눈, 작은 몸
- 적: 귀여운 실루엣 + 살짝 그늘진 색 (공포 자극 최소화)
- 보스: 크기만 키우고 표정은 코믹하게

## UI

- 라운드 패널, 부드러운 버튼
- 폰트: `Jua` (타이틀) + `Nunito` (본문)
- HUD는 상단 얇은 바 + 하단 유닛

## 현재 아트 파이프라인

- 유닛/적/침대: soft-3D 리얼 토이 PNG (`public/assets/*.png`)
- 타일·UI·이펙트: Canvas 프로시저럴
- BootScene에서 스튜디오 배경 flood-fill 제거 후 적용
- PNG 로드 실패 시 Canvas 폴백 캐릭터 사용

## Qwen-Image용 프롬프트 초안

```
cute pastel baby nursery top-down game background, crib, moon window, soft rug,
toy chest, star stickers, warm night light, children's book illustration,
no horror, soft shadows, 2D game art --ar 16:9
```

```
chibi toy rattle turret, pastel pink yellow, round SD character, game sprite,
transparent background, soft shading
```

## 모션

1. 타이틀 로고 숨쉬기 스케일
2. 유닛 살짝 흔들림
3. 적 바운스 이동
4. 배치/처치 스파크
5. 보스 패턴 틴트/쉐이크
