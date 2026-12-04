# 🎬 Cinema Atlas — 촬영기법 · 방향 · 영화 필터 아틀라스

**Live:** https://dentfixa.github.io/cinema-atlas/

- **촬영기법 197개**: 24frames.art 수록 166개 기법 + 보강 기법 31개 (Video 129 · Image 50 · Directing & Editing 18, 15개 차원)
  - 각 기법: 한/영 이름, 정의, 언제 쓰나, 팁/흔한 실수, **방향(Direction)과 방향별 심리 차이**, 영문 AI 프롬프트, 16:9 애니메이션 뷰파인더 프리뷰(방향 화살표 포함, 반대 방향 토글)
- **영화 필터 34종**: 디퓨전·미스트 / 플레어·스트릭 / 노출·편광·적외선 / 색온도·컬러 / 특수 광학 / 필름·시네마 룩
  - 실사 베이스 3장(네온 밤거리 · 호숫가 낮 · 창가 카페) 또는 내 사진에 픽셀 단위로 적용 → [정상 사진] [필터 1] [필터 2] … 비교, 비포/애프터 슬라이더, 강도 0–150%
- **프롬프트 조합기**: 무빙+방향, 샷, 렌즈, 조명 방향, 룩, 구도, 편집, 필터 → Grok Imagine / Veo / Sora / Kling / Midjourney 프롬프트
- **연출 7단계 가이드**

정적 사이트(빌드 없음, 바닐라 JS + Canvas). 데이터 원본: `src/tech_*.txt`, `src/directions.py` → `python3 src/build_data.py`.
