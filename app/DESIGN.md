# DESIGN.md — 이기표 재무기획 포트폴리오 (Minimal Consulting & Research System)

> **참고 철학**: `oh-my-design.kr`의 토큰 기반 설계 원칙과 McKinsey 리포트 / Linear 인터페이스의 절제된 정보 위계를 한국어 재무·전략기획 포트폴리오에 맞게 정의한 공식 디자인 명세서입니다. 모든 화면과 차트는 이 문서의 토큰과 규칙을 따릅니다.

---

## 1. 핵심 디자인 원칙 (Design Principles)

1. **내용이 주인공, 장식은 최소한으로**: 하드웨어·기술 장식 그래픽을 배제하고 숫자, 표, 차트, 핵심 결론(Action Title)에 시선이 머물도록 합니다.
2. **3D는 분석에 꼭 필요할 때만**: 장식용 3D 오브젝트는 사용하지 않습니다. 2개 변수의 동시 민감도(`가동률 × 할인율 → NPV`)처럼 3차원 구조가 의사결정을 도울 때만 2D 히트맵과 함께 선택적으로 제공합니다.
3. **헤어라인 보더 우선(Border-first Elevation)**: 무거운 그림자나 화려한 그라데이션 대신 `1px solid` 얇은 경계선과 미세한 배경 명도 차이(`#FFFFFF` vs `#F7F8F9`)로 계층을 나눕니다.
4. **절제된 무채색 + 단일 기능 포인트**: 무채색(옵시디언·슬레이트·화이트)을 기본으로 쓰고, 코발트 블루(`#1B4FD8`)는 현재 선택·입력값·핵심 상호작용에만 제한적으로 사용합니다.
5. **한국어 리포트 문체 규율**: 간결한 격식체(`합쇼체`/명사형 요약)를 쓰고, 장식용 이모지·과장된 느낌표·마케팅성 미사여구를 쓰지 않습니다.

---

## 2. 색상 토큰 (Color Palette)

### Light Mode (Default — Editorial Research Paper)
| Token | Hex | 용도 |
|---|---|---|
| `--canvas` | `#FFFFFF` | 메인 페이지 배경 (순백 리서치 페이퍼) |
| `--surface` | `#FFFFFF` | 카드·패널 표면 |
| `--surface-subtle` | `#F7F8F9` | 보조 영역, 브리프 박스, 테이블 헤더 |
| `--surface-hover` | `#F1F3F5` | 호버 상태, 장부 줄무늬 |
| `--ink` | `#111315` | 제목, 핵심 수치, 주요 버튼 배경 |
| `--ink-body` | `#3F4750` | 본문, 설명 문구 |
| `--ink-muted` | `#6B7480` | 단위, 축 라벨, 메타데이터, 보조 캡션 |
| `--border` | `#E4E7EC` | 기본 카드·구분선 (`1px solid`) |
| `--border-strong` | `#111315` | 섹션 상단 구조선 (`1.5px solid`), 표 합계선 |
| `--accent` | `#1B4FD8` | 인터랙티브 입력값, 활성 탭 표시, 링크 |
| `--accent-soft` | `rgba(27, 79, 216, 0.08)` | 활성 배지·하이라이트 배경 |
| `--data-pos` | `#0F766E` | 양(+)의 NPV, 흑자, 검산 통과 (슬레이트 틸) |
| `--data-neg` | `#B91C1C` | 음(−)의 NPV, 적자, 손실 구간 (에디토리얼 크림슨) |
| `--data-neutral` | `#64748B` | 비교 기준선, 보조 시리즈 |

### Dark Mode (Linear-Inspired Precision Obsidian)
| Token | Hex | 용도 |
|---|---|---|
| `--canvas` | `#0B0D10` | 다크 메인 배경 |
| `--surface` | `#111419` | 카드·패널 표면 |
| `--surface-subtle` | `#161B22` | 보조 영역, 테이블 헤더 |
| `--surface-hover` | `#1C222B` | 호버 상태 |
| `--ink` | `#F3F5F7` | 제목, 핵심 수치 |
| `--ink-body` | `#A8B1BC` | 본문 |
| `--ink-muted` | `#717B87` | 보조 라벨 |
| `--border` | `#21262E` | 헤어라인 보더 |
| `--border-strong` | `#3A4352` | 구조선 |
| `--accent` | `#6B9BFF` | 다크 모드 코발트 포인트 (보라·네온 금지) |
| `--data-pos` | `#2DD4BF` | 긍정 데이터 |
| `--data-neg` | `#F87171` | 부정 데이터 |

---

## 3. 타이포그래피 (Typography Scale)

- **Korean Sans (UI·본문·제목)**: `"Pretendard", "IBM Plex Sans KR", "Apple SD Gothic Neo", sans-serif`
- **Tabular Mono (숫자·지표·마이크로 라벨)**: `"IBM Plex Mono", ui-monospace, monospace` (`font-variant-numeric: tabular-nums`)

| Role | Size / Line-Height | Weight | Tracking |
|---|---|---|---|
| Display H1 | `clamp(30px, 3.8vw, 46px)` / `1.16` | `700` | `-0.035em` |
| Section H2 | `clamp(21px, 2.4vw, 26px)` / `1.25` | `700` | `-0.025em` |
| Card / Exhibit H3 | `16px–17px` / `1.35` | `700` | `-0.015em` |
| Body | `14.5px–15px` / `1.68` | `400` | `-0.005em` |
| KPI Value | `24px–28px` / `1.15` | `700` | `-0.02em` (Mono) |
| Micro Label (`EXHIBIT 01`) | `11px` / `1.2` | `600` | `+0.08em` (Uppercase Mono) |

---

## 4. 여백 · 라운드 · 컴포넌트 규격

- **컨테이너 최대 폭**: `1200px` (좌우 패딩 `24px`)
- **카드 라운드**: `10px–12px` / **버튼 라운드**: `8px` / **배지 라운드**: `6px` 또는 `999px`
- **버튼 계약**:
  - Primary: 배경 `--ink`, 글자 `--canvas`, 높이 `40px`, 호버 시 투명도/명도 미세 변화 (`scale(0.98)` 클릭 피드백)
  - Secondary: 배경 `--surface`, `1px solid --border`, 글자 `--ink`, 호버 시 `--ink` 보더
- **차트 규격 (McKinsey Exhibit Standard)**:
  - 모든 차트 상단에 **결론형 제목(Action Title)**과 단위·기준 안내(Subtitle)를 배치합니다.
  - 격자선은 최소한의 수평선(`1px solid --border`)만 남기고, 불필요한 외곽 박스·3D 막대·무지개 색상을 금지합니다.
  - 데이터 시리즈는 최대 3색(주요 `--ink`/`--accent`, 긍정 `--data-pos`, 부정 `--data-neg`, 기준 `--data-neutral`)으로 제한합니다.
