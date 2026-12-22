# 포트폴리오 프론트엔드 엔진 업그레이드 검토서 (Claude 검토용)

> **작성일**: 2026-12-22  
> **검토 목적**: 현재 순수 HTML/CSS/Vanilla JS로 구축된 `lgppeople-arch/portfolio`를 **React + Vite + TypeScript + Apache ECharts + Three.js + Framer Motion** 스택(`app/` 파일럿)으로 업그레이드·이관할지, 현행 HTML 구조를 유지하면서 디자인·차트만 부분 업그레이드할지를 Claude Code 세션에서 객관적으로 판단하기 위한 실측 분석 문서입니다.

---

## 1. 한눈에 보는 핵심 결론 (Executive Summary)

1. **기술적 가능성 검증 완료**: 격리 파일럿(`app/`)을 통해 기존 저장소의 UMD 계산 엔진(`assets/engines/capexmc.js`, `assets/fin.js`, `assets/stats.js`)을 **수식 중복 없이 Vite CommonJS 설정으로 100% 직접 import해 재사용**할 수 있음을 확인했습니다.
2. **디자인 퀄리티와 프레임워크 전환은 분리해서 봐야 함**: 이번 파일럿에서 크게 개선된 미니멀 컨설팅·리서치 톤(`app/DESIGN.md` — 순백 캔버스, `1px` 헤어라인 보더, Pretendard + IBM Plex Mono, McKinsey Action Title, 2×2 임원 브리프 카드)은 **React로 옮기지 않고 기존 `assets/site.css`만 개편해도 약 85~90% 동일하게 달성**할 수 있습니다.
3. **진짜 승부처는 '고난도 차트·3D·상태 연동' vs '운영 파이프라인(오프라인 미러·PDF·AI 편집 속도)'의 트레이드오프**입니다. 아래 실측 데이터와 3가지 선택지(A·B·C)를 비교해 결정하는 것을 권장합니다.

---

## 2. 현행 구조 vs 파일럿(`app/`) 실측 비교

| 비교 항목 | 현행 (순수 HTML + Vanilla JS + 자체 SVG) | 파일럿 `app/` (React 19 + Vite 6 + ECharts + Three.js) |
|---|---|---|
| **페이지·엔진 자산** | 활성 41쪽 + UMD 엔진 34개 + 검산 294개 | 3개 뷰 파일럿 (`Home`, `Capex`, `SAP CO`), 기존 UMD 직접 import |
| **빌드 시간** | `0초` (Python `build-site.py` 1초 미만) | 프로덕션 `npm run build` 약 `11.7초` / 단일 파일 약 `12.2초` |
| **번들 용량 (실측)** | 페이지당 HTML+JS 약 `50~150 KB` | 분리 빌드: `echarts` `1,036 KB`(gzip `343 KB`), `three` `473 KB`(gzip `119 KB`), `motion` `138 KB`, `index` `305 KB` / 단일 `preview.html`: `1,940 KB` *(※ `echarts/core` 트리셰이킹 적용 시 ECharts는 약 `250~350 KB`로 감축 가능)* |
| **차트·시각화 퀄리티** | 자체 SVG로 가볍고 정교하지만, 복잡한 인터랙션(Sankey, 2D 히트맵 줌/호버, 복합 툴팁) 제작에 수작업 코드 비용 큼 | **Apache ECharts**로 Sankey, 히트맵, 복합 바+라인, 반응형 리사이즈, 풍부한 호버 툴팁을 짧은 코드로 고품질 구현 |
| **3D 분석 표현력** | `assets/surface3d.js` (2D 캔버스 정사영 — 가볍지만 조명·레이캐스트 호버 한계) | **Three.js WebGL** — PBR 조명, 부드러운 OrbitControls, 반투명 `NPV=0` 경계면, 마우스 호버 실시간 레이캐스트 수치 판독 가능 |
| **디자인 시스템 일관성** | 페이지별 `<style>` 인라인 CSS가 41개 파일에 흩어져 있어 전체 톤 일괄 개편 시 손이 많이 감 | 컴포넌트·토큰(`app/DESIGN.md` + `app.css`) 한 곳만 고치면 전 화면에 즉시 일괄 반영 |
| **`scripts/build-site.py` · `check-site.js` (28개)** | **100% 작동** (단일 진실 공급원 `site-map.json`) | 전면 SPA 전환 시 기존 HTML 기반 정적 링크/앵커/메타 검사 스크립트 전면 재작성 필요 |
| **`scripts/export-pdf.js` (A4 쪽 나눔 합본)** | **100% 작동** (정적 DOM 기반 자동 쪽 나눔) | SPA 라우팅 전환 + WebGL/Canvas 렌더링 완료 대기 처리 추가 필요 |
| **`scripts/make-mirror.py` (사내 오프라인 ZIP + `fp-toolkit`)** | **100% 작동** (`file://`로 인터넷 없이 바로 열림, 경력 문구 치환 간단) | **핵심 제약**: 일반 Vite ESM 빌드는 `file://`에서 CORS 차단됨. 사내 오프라인 ZIP을 유지하려면 IIFE 단일 번들 빌드(`vite.single.config.ts`) 또는 별도 미러 빌드 파이프라인 필요 |
| **접근성 (`scripts/qa.js --axe`)** | 35쪽 밝은/어두운 화면 위반 0건 유지 중 | Canvas/WebGL 영역은 스크린리더 대응용 대체 표·텍스트를 별도로 챙겨야 함 |
| **Claude Code 협업·유지보수 속도** | HTML 1개 파일만 수정하면 즉시 반영·검산 가능 (초고속) | TypeScript 타입 체크·컴포넌트 분리로 대형 리팩터링에 강하나, 소소한 문구 수정에도 빌드 단계 수반 |

---

## 3. 3가지 전략 옵션별 장단점

### Option A. 현행 HTML 유지 + `DESIGN.md` 스타일 전면 개편 + 필요한 곳만 ECharts/Three.js 부분 도입
- **구성**: 41개 기존 HTML 아키텍처·`build-site.py`·`check-site.js`·`make-mirror.py`·`export-pdf.js`를 **100% 유지**하면서, `app/DESIGN.md`의 디자인 토큰을 `assets/site.css`에 이식하고, 고난도 시각화가 필요한 핵심 페이지 3~5곳(`capex-kit`, `mem-scenario`, `co-close`, `semi-cos` 등)에만 경량 UMD ECharts/Three.js를 선택적으로 도입.
- **장점**:
  - 기존 자동화 자산(검산 294개, 사이트 검사 28개, PDF 합본, 사내 오프라인 ZIP, `fp-toolkit` 암호화 배포)이 **단 하나도 깨지지 않음**
  - 현재 진행 중인 Claude 작업(`mgmt/co-close`, 5직무 메뉴 재편 등)과 충돌 없이 즉시 적용 가능
  - 디자인 퀄리티 체감 상승의 **85% 이상을 가장 적은 공수로 달성**
- **단점**:
  - 페이지별 인라인 `<style>` 정리 작업이 한 번 필요
  - 복잡한 다중 상태 연동 대시보드를 만들 때는 React보다 DOM 코드가 길어짐

### Option B. React + Vite + TypeScript + ECharts + Three.js (`app/`)로 점진적 전면 이관
- **구성**: `app/`을 정식 메인 앱으로 승격하고, 41개 페이지를 리포트(MDX/컴포넌트)·도구(React 뷰)로 순차 이관한 뒤 GitHub Actions로 `dist/`를 GitHub Pages에 자동 배포.
- **장점**:
  - 컴포넌트 재사용성·타입 안정성·화면 전환(`Framer Motion`)·차트(ECharts)·3D(Three.js) 면에서 **가장 높은 완성도와 확장성**
  - 향후 복잡한 시뮬레이터(예: M&A 멀티 시나리오 대시보드, 다차원 필터 탐색기)를 추가할 때 생산성 압도적
  - "프론트엔드 현대 스택 + AI 코딩으로 사내 분석 앱을 설계할 수 있다"는 강력한 플러스알파 어필
- **단점**:
  - **41개 기존 페이지 이관 공수가 매우 큼** (이미 정교하게 완성된 29쪽 Expert 수학·SVG·Python 코드 블록 포함)
  - `build-site.py`, `check-site.js`, `export-pdf.js`, `make-mirror.py`(사내 오프라인 ZIP) 4대 운영 스크립트를 전부 재설계해야 함
  - 이관 과도기 동안 "구 HTML 사이트"와 "신 React 앱"이 이중 관리되는 리스크

### Option C. 하이브리드 공존 (기존 HTML 포트폴리오 유지 + 핵심 시그니처 분석실만 `app/`으로 제공)
- **구성**: 전체 41개 리포트·노트·사내 미러는 안정적인 현행 HTML(`site.css`에 `DESIGN.md` 톤만 반영)로 운영하고, 외부 어필용 **시그니처 인터랙티브 분석실 2~4개**(예: 설비투자 3D NPV·실물옵션, SAP CO 원가 Sankey, 메모리 시나리오)만 `app/` 정적 빌드로 연결(예: `/portfolio/lab/`).
- **장점**:
  - 41개 기존 페이지·PDF·오프라인 미러의 안정성을 해치지 않으면서, 고난도 ECharts·WebGL 3D 퀄리티까지 동시에 어필 가능
  - 초기 투자 비용이 작고, 추후 전면 이관(Option B)으로 갈지 말지 실제 운영해 보고 결정 가능
- **단점**:
  - 두 가지 프론트엔드 코드베이스(HTML + `app/`)의 디자인 토큰(`DESIGN.md`)과 내비게이션 링크를 맞춰 유지해야 함

---

## 4. 이번 파일럿(`app/`)에서 확인된 개선·주의 사항 (이관 선택 시)

1. **번들 경량화 필수**: 현재 `import * as echarts from "echarts"`로 전체를 불러와 `echarts` 청크가 `1,036 KB`(gzip `343 KB`)입니다. 실서비스 적용 시 `echarts/core` + 필요한 차트(`BarChart`, `LineChart`, `HeatmapChart`, `SankeyChart`)만 개별 import하면 번들을 약 **65~75% 감축**할 수 있습니다.
2. **3D 사용 원칙 유지**: 이번 검토 과정에서 확인했듯, 장식용 3D(세라믹 척 등)는 재무·전략기획 본질을 흐립니다. `Exhibit 01`처럼 **2D 히트맵을 기본으로 두고 필요할 때만 3D 곡면으로 전환**하는 방식이 분석 신뢰도와 로딩 속도 모두에서 유리합니다. (`NpvSurface3D`를 `React.lazy()`로 지연 로드하면 초기 번들에서 `three` `473 KB`도 완전히 제외 가능!)
3. **사내 오프라인 미러(`file://`) 전략**: React 앱을 사내 ZIP에 포함해야 한다면 `vite.single.config.ts`의 IIFE 단일 파일 빌드 방식이 `file://`에서 정상 동작함을 확인했습니다(단, 용량 ~1.9MB → ECharts 트리셰이킹 + Three.js 분리 시 ~600KB 이하로 축소 가능).

---

## 5. Claude 검토 시 함께 판단할 핵심 질문 6가지

1. **주요 열람자(채용담당자·임원·현업)의 체감 가치**에서 가장 큰 레버는 'React SPA 전환'인가, 아니면 '현행 HTML에 `DESIGN.md` 타이포·여백·1px 헤어라인 + ECharts 핵심 차트 적용'인가?
2. **사내 공유용 오프라인 ZIP(`make-mirror.py`)과 `fp-toolkit` 암호화 배포**, 그리고 **A4 가로 PDF 합본(`export-pdf.js`)**의 유지 우선순위는 얼마나 높은가?
3. 현재 진행 중인 브랜치 작업(`mgmt/co-close`, 5직무 메뉴 `roles.html` 등)을 감안했을 때, **Option A / B / C** 중 어느 쪽이 향후 1~2개월 내 완성도 대비 공수 효율이 가장 높은가?
4. Option A 또는 C를 택한다면, `app/DESIGN.md`의 어떤 토큰(순백 `#FFFFFF` vs 기존 웜스톤 `#F1F2EE`, 코발트 `#1B4FD8` vs 기존 코퍼 `#A6491B`, Pretendard 서체, 2×2 브리프 카드)을 기존 `assets/site.css`에 어떻게 흡수하는 것이 가장 자연스러운가?
5. 기존 37개 도구 중 **ECharts(Sankey·히트맵·복합차트)**나 **선택적 3D 곡면** 도입 효과가 가장 큰 상위 3~5개 페이지는 어디인가? (후보: `capex-kit`, `mem-scenario`, `co-close`, `semi-cos`, `plan-risk`)
6. `app/` 파일럿을 남길 경우, `tools/`와의 내비게이션 연결과 `check-site.js` 검사 범위를 어떻게 정리할 것인가?

---

## 6. 참고: 파일럿 관련 파일 위치
- 디자인 명세서: `app/DESIGN.md`
- 파일럿 소스: `app/src/` (`HomeView.tsx`, `CapexLabView.tsx`, `SapCoLabView.tsx`, `NpvSurface3D.tsx`, `EChartBox.tsx`, `GuideWidgetReact.tsx`, `engines/portfolioEngines.ts`)
- 단독 미리보기 번들: `app/preview.html`
- 오늘 작업 전체 통합 핸드오프: `ANTIGRAVITY_HANDOFF.md`
