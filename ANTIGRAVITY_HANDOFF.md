# Antigravity 작업 통합 안내 (Claude Code용 핸드오프 문서)

> **작성일**: 2026-12-22  
> **목적**: 사용자가 Claude Code에 **"안티그래비티로 오늘 만든 사이트 통합작업해줘"**라고 지시했을 때, 기존 사이트 구조와 충돌 없이 한 번에 매끄럽게 통합할 수 있도록 파일 목록과 정확한 통합 절차를 정리한 문서입니다.

---

## 1. 오늘 Antigravity가 새로 만든 파일 (기존 파일 수정 0건)

| 파일 경로 | 용도 | 통합 시 권장 최종 위치 |
|---|---|---|
| `sap-co-manual.html` | 초보자도 따라하는 **SAP CO 월마감 10단계 표준 매뉴얼** (모듈 연동 지도, 자재원장 ML 실제원가 배부 계산기, 트러블슈팅 6선, ECC↔S/4HANA 비교, T-Code 36종 사전) | `tools/sap-co-manual.html`로 이동 후 `site-map.json` 편입 |
| `sitemap.html` | **전체 사이트맵 + 배경 이미지 선택 데모 페이지** (트리/경로/URL표 3가지 보기 + 배경 4종·내 이미지 업로드·Veil/Blur/Glass·CSS 복사) | 루트(`sitemap.html`) 유지 권장 (또는 `tools/sitemap.html`로 이동 가능; 아래 3절 참고) |
| `assets/img/bg/` | 배경 데모용 에디토리얼 이미지 4종 (`ceramic-light.jpg`, `stone-gallery.jpg`, `cotton-paper.jpg`, `slate-dusk.jpg`) | 현재 위치(`assets/img/bg/`) 유지 |
| `assets/guide-widget.js` | **단답형 클릭 선택 전용 웹가이드 캐릭터 위젯** (`assets/img/avatar.webp` 기반, 입력창 없음, 2~3회 클릭으로 전 사이트 이동, 인쇄 시 자동 숨김) | 현재 위치(`assets/guide-widget.js`) 유지, `assets/theme.js`에서 전역 자동 로드 |

> **참고**: `sap-co-manual.html`과 `sitemap.html`은 작업 중 단독 파일 미리보기에서도 깨지지 않도록 핵심 CSS 토큰과 `guide-widget.js` 인라인 폴백을 임시 포함해 두었습니다. 통합 시 아래 절차에 따라 `../assets/site.css`·`../assets/theme.js`·`build-site.py` 표준 셸로 깔끔하게 정리해 주세요.

---

## 2. 통합 절차 체크리스트 (Claude Code 실행 순서)

### Step 1. `sap-co-manual.html` → `tools/sap-co-manual.html` 편입
1. 파일 이동:
   ```bash
   git mv sap-co-manual.html tools/sap-co-manual.html
   ```
2. 상대 경로 조정 (`tools/sap-co-manual.html` 내부):
   - `assets/favicon-64.png`, `assets/apple-touch-icon.png`, `assets/theme.js`, `assets/site.css` → 모두 `../assets/...`로 변경
   - 상단 브레드크럼·푸터의 `index.html` → `../index.html`, `sitemap.html` → `../sitemap.html`
   - 하단에 임시로 넣어 둔 `<!-- 웹가이드 캐릭터 위젯: ... -->` 인라인 폴백 `<script>` 블록 제거 (Step 3에서 `theme.js`가 전역으로 `guide-widget.js`를 로드하므로 중복 제거)
   - 단독 미리보기용으로 넣었던 중복 기본 CSS 토큰 블록(`/* ---------- 단독 미리보기 & 통합 호환 디자인 토큰 ---------- */`부터 `.site-foot`까지)은 `../assets/site.css`와 겹치므로 정리하고, `.co-*` / `.arch-*` / `.ml-*` / `.ts-*` / `.dict-*` 전용 스타일만 유지
3. 표준 셸 마커 및 OG 메타 추가:
   - `<head>`에 표준 `og:type`, `og:site_name`, `og:title`, `og:description`, `og:url`(`https://lgppeople-arch.github.io/portfolio/tools/sap-co-manual.html`), `og:image`(`https://lgppeople-arch.github.io/portfolio/assets/og/sap-co-manual.png`), `twitter:card`, `twitter:image` 추가
   - `<header class="site-head">` 내부 `<nav>`를 `<!-- build:nav -->...<!-- /build:nav -->`로 감싸 `scripts/build-site.py`가 메뉴를 자동 생성하게 맞춤
   - `<main>` 끝과 `<footer>` 사이에 `<!-- build:flow --><!-- /build:flow -->` 섹션 추가
   - 본문 하단의 `details.merge-note` (통합 설계 메모)는 통합 완료 후 제거
4. `scripts/site-map.json` 등록:
   - **`pages` 배열에 추가**:
     ```json
     {
       "file": "sap-co-manual.html",
       "title": "SAP CO 월마감 실무 매뉴얼",
       "nav": "SAP CO 실무 매뉴얼",
       "kind": "노트",
       "fields": ["경영관리", "관리회계"],
       "career": "SAP CO로 사업부 관리손익 월 마감, 공장·제품별 원가 산출, 그룹 ERP 교체 TFT 예산 담당",
       "more": [
         ["co-close.html", "SAP CO 월마감 재현(수치·SQL 계산)"],
         ["mgmt-kit.html", "관리회계 키트(표준원가·상호배부)"],
         ["pl-report.html", "월 손익 보고(SAP 조회 형식)"]
       ]
     }
     ```
     *(주의: 현재 브랜치의 `site-map.json`에 `co-close.html`이 아직 없다면 `more`에서 `co-close.html` 줄을 빼거나 `mgmt/co-close` 머지 후 함께 연결하고, `fields`도 현재 브랜치에서 쓰는 분야명 목록에 맞춰 주세요.)*
   - **메뉴 배치**:
     - 5직무 메뉴 구조(`mgmt/co-close` 이후: `전략·재무·경영관리·관리회계·플러스알파`)라면 → **`관리회계` 메뉴**에 `co-close.html` 바로 앞(또는 옆)에 배치
     - 기존 3메뉴 구조(`main`: `리포트·실무 도구·연구과제`)라면 → **`리포트 > 방법론 노트`** 또는 **`실무 도구 > 경영관리`**에 배치
   - **읽는 경로(`paths`) 편입**:
     - `경영관리 한 해` 경로(`path-year`)의 `pl-report.html` 뒤(또는 `co-close.html` 앞)에 `["sap-co-manual.html", "CO 월마감 매뉴얼"]` 단계 추가
5. `tools/co-close.html`과 상호 연결 (`co-close.html`이 있는 브랜치인 경우):
   - 두 페이지는 **동일한 가상 세라믹 공장 세계관**(CC `9000·4200·4100·2100·2200·2300·6100`, 제품 `H·E·C`, 고객 `K1~K3`)을 공유합니다.
   - `co-close.html` = 수치·SQL 계산 재현 + Expert 수학 / `sap-co-manual.html` = 초보자 10단계 표준 매뉴얼 + 모듈 연동 + 자재원장(ML) 재고 변동 배부 + 트러블슈팅 + ECC↔S/4HANA 비교.
   - `co-close.html`의 `more`에도 `["sap-co-manual.html", "SAP CO 월마감 실무 매뉴얼(초보자·트러블슈팅·ML)"]`를 추가해 상호 연결합니다.
6. **(선택) ML 계산기 엔진 분리**:
   - 원한다면 `sap-co-manual.html`의 `calcML()` 함수를 `assets/engines/mlcalc.js` (UMD)로 분리하고 `assets/checks.js`에 항등 검산(`매출원가 + 기말재고 = 누적 실제원가`)을 추가할 수 있습니다.

---

### Step 2. `sitemap.html` (사이트맵 + 배경 이미지 데모) 통합
`sitemap.html`은 두 가지 방식 중 프로젝트 정책에 맞는 쪽을 선택해 통합합니다.
- **방안 A (권장 — 루트 `sitemap.html` 유지)**:
  - 루트에 그대로 두면 주소가 `/portfolio/sitemap.html`로 깔끔하며 `check-site.js`의 `sitemap.xml` 금지 규칙과도 무관합니다.
  - `index.html` 푸터나 `tools/index.html` 상단 보조 링크에 `사이트맵 · 배경 데모` 링크를 1곳 추가합니다.
  - `sitemap.html` 하단의 인라인 `guide-widget.js` 폴백 `<script>`는 Step 3 완료 후 제거합니다.
  - 또한 `sitemap.html` 내 `DATA` 객체가 `scripts/site-map.json` 최신 상태(예: `co-close.html`, `roles.html`, `sap-co-manual.html` 등)를 반영하도록 동기화하거나 `build-site.py`에서 자동 갱신하도록 연결하면 더욱 좋습니다.
- **방안 B (`tools/sitemap.html`로 이동)**:
  - `tools/sitemap.html`로 옮겨 `site-map.json`의 `참고` 항목(`guide.html`, `checks.html`과 나란히)으로 관리하고 `build-site.py`로 상단 메뉴·하단 연결을 자동화합니다. 이때 `assets/img/bg/*.jpg` 경로를 `../assets/img/bg/*.jpg`로 변경합니다.
- **배경 이미지 데모 결과 반영 참고**:
  - 사용자가 배경 데모를 써 보고 마음에 드는 조합을 선택하면, `sitemap.html`의 `적용 CSS 복사` 기능으로 뽑은 변수값을 `assets/site.css`에 반영할 수 있습니다.

---

### Step 3. 웹가이드 캐릭터 위젯(`assets/guide-widget.js`) 전 사이트 활성화
`assets/guide-widget.js`는 **입력창이 없는 순수 단답형 클릭 선택 위젯**이며, `@media print`에서 자동 숨김 처리되어 PDF 내보내기(`export-pdf.js`)를 방해하지 않습니다.

1. **`assets/guide-widget.js` 내 경로 1줄 업데이트**:
   - Step 1에서 `sap-co-manual.html`을 `tools/sap-co-manual.html`로 옮겼다면 `assets/guide-widget.js` 상단의 기본 경로를 수정합니다:
     ```js
     var SAP_CO = CFG.sapCoPath || "tools/sap-co-manual.html";
     ```
   - `co-close.html`, `roles.html` 등 다른 브랜치에서 추가된 핵심 페이지도 `TREE`의 `sapco`·`recruiter` 분기에 1~2개 선택지로 추가하면 완성도가 높아집니다.
2. **`assets/theme.js`에서 전역 자동 로드** (기존 `art.js` 로드 방식과 동일!):
   - `assets/theme.js`의 `loadArt()` 옆에 아래 4줄만 추가하면 `index.html`, `tools/*.html` 전체에 위젯이 자동 적용됩니다 (`en.html`이나 `404.html`에서 제외하려면 `if (document.documentElement.lang === "en") return;` 조건 추가):
     ```js
     function loadGuide() {
       if (!SELF || document.documentElement.lang === "en") return;
       var sc = document.createElement("script");
       sc.src = SELF.replace(/theme\.js(\?.*)?$/, "guide-widget.js");
       sc.async = true;
       document.body.appendChild(sc);
     }
     ```
     그리고 `ready()`에서 `loadGuide();` 호출.
3. **사내 공유용 미러(`scripts/make-mirror.py`) 확인**:
   - `guide-widget.js` 안에 경력·PDF·구직 링크(`recruiter` 분기)가 포함되어 있으므로, 사내 공유용 미러(`dist/mirror/`) 빌드 시에는 `make-mirror.py`에서 `guide-widget.js` 로드를 빼거나 경력 분기를 제외 처리해 주세요.

---

### Step 4. OG 이미지 · PDF · 문서 숫자 · 전체 검증
통합 편집을 마친 뒤 아래 순서대로 실행해 모두 통과시킵니다:

1. `scripts/make-og.js` 및 `scripts/export-pdf.js` 목록에 `tools/sap-co-manual.html`(및 필요 시 `sitemap.html`) 추가
2. `README.md` 표와 `scripts/profile.html`의 도구·리포트·노트 개수 문구 동기화
3. 필수 빌드 & 검증 실행:
   ```bash
   python3 scripts/build-site.py
   node scripts/make-og.js
   node assets/checks.js
   node scripts/check-site.js
   python3 scripts/make-mirror.py
   python3 scripts/stamp-dates.py
   ```
4. 모든 검사가 통과하면 이 핸드오프 문서(`ANTIGRAVITY_HANDOFF.md`)는 삭제하거나 `docs/`로 정리해 커밋합니다.

---

## 3. 추가 파일럿 앱 (`app/` — React 19 + Vite 6 + TypeScript + Apache ECharts + Three.js + Framer Motion)

- **위치**: `app/` (자체 `app/.gitignore`로 `node_modules/`·`dist/`·`*.tsbuildinfo` 제외)
- **엔진 업그레이드 검토서**: `ENGINE_UPGRADE_REVIEW.md` (현행 HTML 유지 vs 전면 이관 vs 하이브리드 Option A/B/C 장단점 및 실측 수치 정리)
- **디자인 명세서**: `app/DESIGN.md` (미니멀 컨설팅·리서치 톤 — 순백 `#FFFFFF` 캔버스, `1px` 헤어라인 보더, `#1B4FD8` 코발트 포인트, Pretendard + IBM Plex Mono, McKinsey Action Title)
- **구성**:
  - 기존 계산 엔진(`assets/engines/capexmc.js`, `assets/fin.js`, `assets/stats.js`)을 Vite CommonJS 설정으로 **직접 import 재사용** (`app/src/engines/portfolioEngines.ts`)
  - **홈 히어로** (`app/src/views/HomeView.tsx`): 장식용 3D를 제거하고 `EXECUTIVE BRIEF · FY 2026` 2×2 핵심 지표 카드 + 3개 시그니처 분석실 링크로 구성
  - **설비투자 NPV & 실물옵션** (`app/src/views/CapexLabView.tsx`): **2D ECharts 히트맵 기본 제공 + 필요 시 WebGL 3D NPV 곡면(`NpvSurface3D.tsx`) 선택 전환** + FCF·몬테카를로 차트
  - **SAP CO 원가 흐름 Sankey & 자재원장** (`app/src/views/SapCoLabView.tsx`): Apache ECharts Sankey + ABC/매출배부 전환 + ML 실제원가 계산기
  - **React 캐릭터 가이드 위젯** (`app/src/components/GuideWidgetReact.tsx`) 및 단독 미리보기 번들 (`app/preview.html`)
- **실행·빌드**:
  ```bash
  cd app && npm install && npm run build
  ```
- **통합 판단**: `ENGINE_UPGRADE_REVIEW.md`의 **Option A(현행 HTML 유지 + DESIGN.md 스타일·ECharts 부분 도입) / Option B(전면 이관) / Option C(하이브리드 공존)** 중 방향을 먼저 결정한 뒤 통합을 진행해 주세요.

