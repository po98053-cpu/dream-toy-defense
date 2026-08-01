# Model Usage — open.hasa.re.kr

API base: `https://open.hasa.re.kr/v1`  
인증: 로컬 환경 변수/세션에서만 사용. **저장소에 API 키를 커밋하지 않음.**

## 사용 가능 모델 (조회 시점)

| Model | 역할 |
|-------|------|
| qwen2.5-coder-32b | 코드 생성/리팩터/버그픽스 우선 |
| qwen3-coder | 보조 코딩 |
| gpt-oss-20b | 시스템 설계·아키텍처 |
| gpt-oss-120b | 대형 설계 보조 (필요 시) |
| exaone-4.0-32b | 기획 문구·스토리·UI 카피 |
| Qwen-Image | 아트 프롬프트/이미지 생성 |
| Wan2.1-T2V / Wan2.2-T2V / LTX-2 | 타이틀 컨셉 영상 아이디어 |
| bge-m3 / bge-reranker-v2-m3 | 문서 검색·정리 |
| granite-guardian-3.1-8b | 안전성 점검 |
| llama-3.3-70b, kanana-2-30b-a3b, hyperclovax-seed-32b, midm-2.0-base, solar-pro, qwen2.5-vl-72b, whisper-large-v3 | 예비/멀티모달 |

## 이번 프로젝트에서의 실제 활용

| 단계 | 모델 | 용도 | 결과 |
|------|------|------|------|
| 모델 카탈로그 | `/v1/models` | 사용 가능 목록 확인 | 19개 모델 확인 |
| 아키텍처 | **gpt-oss-20b** | Scene/Manager/Config 폴더 구조 설계 | `src/game` 구조에 반영 |
| 기획/카피 | **exaone-4.0-32b** | 한/영 제목·유닛·UI·업그레이드 문구 초안 | GDD·i18n에 정제 반영 (제목은 **꿈지킴이 / Dream Toy Defense**로 확정) |
| 구현 | Cursor 에이전트 + 설계 문서 | Phaser 게임 전체 구현 | 실행 가능 MVP |
| 아트 | (자동화 제한) placeholder | Qwen-Image는 프롬프트를 `art-direction.md`에 문서화 | 런타임 SVG/도형 텍스처 |
| 영상 | Wan2.x | 타이틀 루프 아이디어만 문서화 | 향후 확장 목록 |
| 코드 리뷰 | **qwen2.5-coder-32b** | 오토어택/웨이브/수면게이지 리스크 점검 | 타이밍·타겟팅·게이지 검증 포인트 반영 |
| 안전 | **granite-guardian-3.1-8b** | 아동 테마 코믹 악몽 콘텐츠 점검 | 유해 판정 없음(No) → 파스텔/코믹 톤 유지 |

## 역할 분담 원칙

1. **코드** → qwen2.5-coder-32b / qwen3-coder 우선, 실제 파일 작성은 Cursor에서 통합
2. **설계** → gpt-oss-20b
3. **한국어 기획·카피** → exaone-4.0-32b
4. **이미지** → Qwen-Image (가능 시) / 아니면 placeholder
5. **영상 아이디어** → Wan2.1/2.2-T2V
6. **문서 검색** → bge-m3 + reranker
7. **안전** → granite-guardian-3.1-8b

Cursor 환경에서 다중 모델 자동 오케스트레이션이 제한되므로, **단계별 최적 모델을 호출하고 본 문서에 기록**하는 방식으로 진행했습니다.

## 재현용 호출 예시

```bash
curl https://open.hasa.re.kr/v1/models \
  -H "Authorization: Bearer $HASARE_API_KEY"
```

```bash
curl https://open.hasa.re.kr/v1/chat/completions \
  -H "Authorization: Bearer $HASARE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"gpt-oss-20b","messages":[{"role":"user","content":"..."}]}'
```

환경 변수 권장:

```bash
# Windows PowerShell
$env:HASARE_API_KEY = "your-key-here"
```
