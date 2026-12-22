/* 포트폴리오 단답형 클릭 선택 웹가이드 캐릭터 위젯 (외부 의존성 없음 · 입력창 없음)
   통합 방법: assets/theme.js에서 art.js와 나란히 불러오거나 페이지 하단에 <script src="assets/guide-widget.js" defer></script> 한 줄 추가.
   인쇄/PDF(@media print)에서는 자동으로 숨겨집니다. */
(function () {
  "use strict";
  if (window.__LGP_GUIDE_LOADED) return;
  window.__LGP_GUIDE_LOADED = true;

  var AVATAR_INLINE = "data:image/webp;base64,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";
  var SELF = document.currentScript ? document.currentScript.src : "";

  /* 현재 페이지 위치에서 사이트 루트까지의 상대 경로 자동 계산 */
  function detectBase() {
    if (typeof window.LGP_GUIDE_BASE === "string") return window.LGP_GUIDE_BASE;
    if (SELF) {
      var m = SELF.match(/^(.*\/)assets\/guide-widget\.js/);
      if (m) return m[1];
    }
    var p = (window.location && window.location.pathname) || "";
    if (/\/tools\/[^/]*$/.test(p)) return "../";
    return "";
  }
  var BASE = detectBase();

  /* 추후 sap-co-manual.html을 tools/로 옮길 때 이 경로만 "tools/sap-co-manual.html"로 바꾸면 됩니다 */
  var CFG = window.LGP_GUIDE_CONFIG || {};
  var SAP_CO = CFG.sapCoPath || "sap-co-manual.html";
  var SITEMAP = CFG.sitemapPath || "sitemap.html";

  /* ---------- 단답형 의사결정 트리 (클릭만으로 2~3단계 안에 원하는 기능 이동) ---------- */
  var TREE = {
    root: {
      crumb: "처음",
      say: "안녕하세요! 무엇을 찾으시는지 아래 버튼만 눌러 골라 주세요.",
      choices: [
        { label: "3분 요약 · 이력 빠르게 보기", hint: "경력, 대표 성과, 경력 요약 PDF", next: "recruiter" },
        { label: "실무 계산 도구 바로 쓰기", hint: "투자(NPV)·손익·원가·M&A·자금", next: "tools" },
        { label: "기업·반도체 분석 리포트 읽기", hint: "삼성전자, 7개사 공시, 메모리 시나리오", next: "reports" },
        { label: "SAP CO 월마감 매뉴얼·공부", hint: "10단계 절차, ML 계산기, 트러블슈팅", next: "sapco" },
        { label: "전체 지도 · 쉬운 가이드 · 검산", hint: "사이트맵, 배경 데모, 계산 검산", next: "more" },
      ],
    },

    recruiter: {
      crumb: "3분 요약",
      say: "가장 먼저 보실 요약 자료를 골라 주세요.",
      choices: [
        { label: "홈 3분 요약으로 이동", hint: "해 온 일 · 대표 성과 · 먼저 볼 3선", href: "index.html#brief", tag: "요약" },
        { label: "경력 상세 & 대표 업무 사례 3건", hint: "구미 1,500억 인수 · 1조 사업 구조전환 · 리서치", href: "index.html#cases", tag: "사례" },
        { label: "경력 요약 PDF 다운로드", hint: "A4 2쪽 압축 정리본", href: "assets/docs/lee-gipyo-profile.pdf", download: "이기표_경력요약.pdf", tag: "PDF" },
        { label: "대표작 먼저 보기 (모음 허브)", hint: "먼저 볼 것 6선과 읽는 경로 6가지", href: "tools/index.html#paths", tag: "추천" },
        { label: "English Summary (영문 요약)", hint: "해외·영문 채용담당자용 요약 페이지", href: "en.html", tag: "EN" },
      ],
    },

    tools: {
      crumb: "실무 도구",
      say: "어느 업무 영역의 계산 도구가 필요하신가요?",
      choices: [
        { label: "경영관리 (계획·손익·원가·평가)", hint: "사업계획, 월 손익, KPI 트리, 관리회계", next: "tools_mgmt" },
        { label: "설비투자 · 자금 · 적정 부채", hint: "NPV/IRR, 13주 자금수지, 파산위험, 환헤지", next: "tools_invest" },
        { label: "M&A · 지주사 가치평가", hint: "DCF·배수, 13단계 절차, ㈜LG NAV, 스크리닝", next: "tools_ma" },
      ],
    },

    tools_mgmt: {
      crumb: "경영관리 도구",
      say: "원하는 경영관리 도구를 선택하면 바로 열립니다.",
      choices: [
        { label: "사업계획 달성 확률", hint: "몬테카를로 · 목표 달성 확률과 변동 기여도", href: "tools/plan-risk.html", tag: "추천" },
        { label: "월 손익 보고 (SAP 조회 형식)", hint: "당월·누계 손익, 차이 분해, 연간 전망", href: "tools/pl-report.html", tag: "손익" },
        { label: "KPI 트리 (ROIC 가치동인)", hint: "ROIC 13개 동인 샤플리 분해 · BSC", href: "tools/kpi-tree.html", tag: "추천" },
        { label: "관리회계 키트 (5개 탭)", hint: "표준원가 차이·상호배부·재고·의사결정·PVM", href: "tools/mgmt-kit.html", tag: "원가" },
        { label: "예산 · 원가회귀 · MBO · 위임전결", hint: "비용증액 우선순위, 불량관리도, 성과평가, 규정", next: "tools_mgmt2" },
      ],
    },

    tools_mgmt2: {
      crumb: "예산·원가·평가",
      say: "세부 경영관리·통제 도구를 골라 주세요.",
      choices: [
        { label: "비용예산 증액 우선순위", hint: "0-1 배낭 최적화 · 일률 삭감과 비교", href: "tools/budget-opt.html", tag: "예산" },
        { label: "원가 행태·불량 관리도", hint: "고정·변동비 회귀, 구조변화, p관리도", href: "tools/cost-stats.html", tag: "통계" },
        { label: "성과평가 MBO·KPI", hint: "구간 점수, 평가자 편향 보정, 인센티브 배분", href: "tools/mbo-kpi.html", tag: "평가" },
        { label: "위임전결 기준 점검", hint: "결재 한도 정합성 · 상법 이사회 결의 점검", href: "tools/doa.html", tag: "규정" },
      ],
    },

    tools_invest: {
      crumb: "투자·자금·부채",
      say: "투자 타당성이나 자금·리스크 도구를 선택해 주세요.",
      choices: [
        { label: "설비투자 분석 키트", hint: "NPV·IRR·민감도·단계투자 옵션·사후관리", href: "tools/capex-kit.html", tag: "추천" },
        { label: "13주 자금수지·재무약정", hint: "주간 현금흐름 · 한도소진·지급불능 확률", href: "tools/cash-13w.html", tag: "자금" },
        { label: "적정 부채와 파산 위험", hint: "부도거리, 절세 대 부실비용, 차입 한도", href: "tools/capital.html", tag: "부채" },
        { label: "자산 손상·운전자본", hint: "영업권 손상검사 · 현금전환주기(CCC)", href: "tools/asset-kit.html", tag: "자산" },
        { label: "환리스크 헤지", hint: "인수대금 딜 컨틴전트 · 수출 순노출 헤지", href: "tools/fx-hedge.html", tag: "외환" },
      ],
    },

    tools_ma: {
      crumb: "M&A·지주사",
      say: "M&A 절차나 가치평가 도구를 골라 주세요.",
      choices: [
        { label: "M&A 가치평가", hint: "DCF, 유사기업·거래배수, 실사조정, 인수 후 재무", href: "tools/ma-valuation.html", tag: "평가" },
        { label: "M&A 절차 지도 (13단계)", hint: "거래 방식·위험 배분·단계별 재무 체크", href: "tools/ma-process.html", tag: "절차" },
        { label: "지주사 포트폴리오 가치 (㈜LG)", hint: "공시값 기준 NAV·지주사 할인·매각 시나리오", href: "tools/holdco-nav.html?preset=lg", tag: "지주사" },
        { label: "경영권 거래 후보 스크리닝", hint: "상장사 1,000여 곳 가치·현금·지분 점수", href: "tools/mna-screen.html", tag: "연구" },
      ],
    },

    reports: {
      crumb: "리포트",
      say: "어떤 주제의 분석 리포트를 보시겠어요?",
      choices: [
        { label: "대표 기업·업종 공시 분석", hint: "삼성전자, 6개 업종 7개사, HD현대 합병 사례", next: "rep_company" },
        { label: "반도체 사이클·메모리·장비사", hint: "메모리 시나리오, 반도체 195사, 장비사 14곳", next: "rep_semi" },
        { label: "데이터 통계 검증 연구", hint: "장비 수출입 선행성, 코스피 제조업 투자 패널", next: "rep_data" },
      ],
    },

    rep_company: {
      crumb: "기업·업종 분석",
      say: "공시 원문 쪽수와 함께 검산한 대표 리포트입니다.",
      choices: [
        { label: "삼성전자, 메모리 호황의 재무", hint: "2025 사업·2026 반기보고서 원문 검산", href: "tools/samsung.html", tag: "추천" },
        { label: "업종별 재무제표 읽기 (7개사)", hint: "반도체·2차전지·자동차·조선·지주·플랫폼", href: "tools/sectors.html", tag: "추천" },
        { label: "M&A 사례: HD현대중공업·미포 합병", hint: "합병비율·동일지배 회계·수주잔고 효과", href: "tools/ma-case.html", tag: "사례" },
        { label: "재무제표 분석 프레임워크", hint: "3표 연결 모형·주석 읽는 법·ROE 분해", href: "tools/fsa.html", tag: "입문" },
      ],
    },

    rep_semi: {
      crumb: "반도체 산업",
      say: "반도체 업황과 기업 구조를 깊이 보는 페이지입니다.",
      choices: [
        { label: "메모리 사이클 시나리오 가치평가", hint: "변수 9개 × 5단계 · 하이닉스·삼성 적정주가", href: "tools/mem-scenario.html", tag: "추천" },
        { label: "반도체 사이클과 재무", hint: "국면별 재무제표 신호·재고손실·저조업 비용", href: "tools/semi-cycle.html", tag: "사이클" },
        { label: "반도체 기업 지도 (약 195곳)", hint: "가치사슬·기술 유사성 지도·국내 23사 산점도", href: "tools/semi-cos.html", tag: "지도" },
        { label: "장비사 심층 분석 (해외 5 · 국내 9)", hint: "SEC·DART 6개년 비교 · 출처 대조표", href: "tools/equip-cos.html", tag: "장비" },
        { label: "반도체 장비·부품 세그먼트 지도", hint: "공정·부품·소결·플레이어 연결 탐색기", href: "tools/equip-map.html", tag: "연구" },
      ],
    },

    rep_data: {
      crumb: "데이터 검증",
      say: "실제 통계·공시 패널로 통념을 검증한 연구입니다.",
      choices: [
        { label: "장비 수출입으로 읽는 반도체 사이클", hint: "UN Comtrade 월별 교역 시차 상관·예측 검증", href: "tools/trade-lead.html", tag: "무역" },
        { label: "투자를 늘린 제조업체는 3년 뒤 더 벌까", hint: "코스피 제조업 446곳 공시 패널 회귀 분석", href: "tools/capex-panel.html", tag: "패널" },
        { label: "AI 인프라 읽기 노트 · 경영 아이디어", hint: "해외 리포트 8편 요약 · AI 경영 아이디어 24선", next: "rep_ai" },
      ],
    },

    rep_ai: {
      crumb: "AI · 아이디어",
      say: "AI 인프라 동향과 실무 적용 아이디어를 보실 수 있습니다.",
      choices: [
        { label: "AI 인프라 읽기 노트", hint: "SemiAnalysis·Sequoia·IEA 전력 전망 비교", href: "tools/reading.html", tag: "노트" },
        { label: "AI로 비용이 낮아진 경영 아이디어 24선", hint: "사내 도구·통계·전략 효과×용이성 지도", href: "tools/ideas.html", tag: "아이디어" },
      ],
    },

    sapco: {
      crumb: "SAP CO 매뉴얼",
      say: "초보자도 따라하는 SAP CO 월마감 매뉴얼의 원하는 구역으로 바로 가세요.",
      choices: [
        { label: "기초 5대 개념 & 모듈 연동 지도", hint: "FI·MM·PP·SD → CO 분개와 테이블 흐름", href: SAP_CO + "#s-arch", tag: "기초" },
        { label: "월마감 10단계 따라하기 매뉴얼", hint: "표준 T-Code · Z화면 매핑 · 진행 체크리스트", href: SAP_CO + "#s-manual", tag: "핵심" },
        { label: "자재원장(ML) 실제원가 배부 계산기", hint: "재고가 남을 때 매출원가·기말재고 안분 체험", href: SAP_CO + "#s-ml", tag: "실습" },
        { label: "월마감 트러블슈팅 진단 6선", hint: "잔액 미제거·FI-CO 불일치·CO88 오류 해결", href: SAP_CO + "#s-trouble", tag: "진단" },
        { label: "ECC ↔ S/4HANA 비교 · T-Code 사전", hint: "ACDOCA 변화 8가지 · 36개 용어 즉시 검색", href: SAP_CO + "#s-s4", tag: "사전" },
      ],
    },

    more: {
      crumb: "안내·지도",
      say: "사이트 전체를 훑거나 처음 보는 용어를 확인할 때 유용합니다.",
      choices: [
        { label: "전체 사이트맵 & 배경 이미지 데모", hint: "41개 페이지 트리·표 탐색 + 배경 테스트", href: SITEMAP, tag: "지도" },
        { label: "쉬운 가이드 (처음 방문하신 분)", hint: "화면 읽는 법 · 붕어빵 비유 용어 사전", href: "tools/guide.html", tag: "가이드" },
        { label: "계산 검산 결과 (294개 테스트)", hint: "모든 계산 엔진의 항등식·대조 통과 현황", href: "tools/checks.html", tag: "검산" },
        { label: "방법론 노트 (통계·추정·차트·제도)", hint: "통계 14기법, 역DCF, 보고서 원칙, 세액공제", next: "more_notes" },
      ],
    },

    more_notes: {
      crumb: "방법론 노트",
      say: "실무 분석과 보고에 쓰는 기준을 정리한 노트입니다.",
      choices: [
        { label: "통계 기법과 활용 (14가지)", hint: "몬테카를로, 회귀, 시계열, 베이지안, 관리도", href: "tools/stats-notes.html", tag: "통계" },
        { label: "추정과 가치의 기법", hint: "가치동인 공식, 역DCF, 기준율 보정, 바스 확산", href: "tools/pro-methods.html", tag: "추정" },
        { label: "보고·시각화 원칙", hint: "피라미드·IBCS 보고서 작성 · 차트 17+8종", href: "tools/charts.html", tag: "보고" },
        { label: "세액공제·내부회계·ESG 공시", hint: "조특법 24조 공제율·이월 현재가치 계산", href: "tools/rules-note.html", tag: "제도" },
        { label: "정보 출처와 참고 자료", hint: "공시·거시·산업 출처 36곳 · 서적 12권", href: "tools/sources.html", tag: "출처" },
      ],
    },
  };

  /* ---------- 스타일 주입 (라이트/다크 자동 대응 · 인쇄 시 자동 숨김) ---------- */
  var CSS = [
    ".lgp-gw-root{position:fixed;right:max(18px,env(safe-area-inset-right,0px));bottom:max(18px,env(safe-area-inset-bottom,0px));z-index:60;font-family:var(--f-body,'IBM Plex Sans KR',system-ui,sans-serif);color:var(--ink,#111A22);}",
    ".lgp-gw-launch-wrap{display:flex;align-items:center;gap:10px;justify-content:flex-end;}",
    ".lgp-gw-tip{background:var(--surface,#FBFBF9);color:var(--ink,#111A22);border:1px solid var(--rule,#CFD4D2);border-radius:999px;padding:7px 12px;font-size:12.5px;font-weight:600;box-shadow:0 6px 20px rgba(0,0,0,0.12);white-space:nowrap;cursor:pointer;display:inline-flex;align-items:center;gap:6px;transition:transform .15s,border-color .15s;}",
    ".lgp-gw-tip:hover{border-color:var(--accent,#A6491B);transform:translateY(-1px);}",
    ".lgp-gw-tip-close{all:unset;font-size:13px;line-height:1;color:var(--muted,#58626C);padding:0 2px;cursor:pointer;}",
    ".lgp-gw-tip-close:hover{color:var(--ink,#111A22);}",
    ".lgp-gw-fab{position:relative;width:58px;height:58px;padding:0;border-radius:50%;border:2px solid var(--ink,#111A22);background:var(--surface,#FBFBF9);cursor:pointer;overflow:hidden;box-shadow:0 10px 26px rgba(0,0,0,0.2);transition:transform .18s ease,border-color .18s ease,box-shadow .18s ease;flex:none;}",
    ".lgp-gw-fab:hover,.lgp-gw-fab[aria-expanded='true']{transform:translateY(-2px) scale(1.03);border-color:var(--accent,#A6491B);box-shadow:0 12px 30px rgba(0,0,0,0.26);}",
    ".lgp-gw-fab img{width:100%;height:100%;object-fit:cover;display:block;}",
    ".lgp-gw-panel{position:absolute;right:0;bottom:70px;width:min(368px,calc(100vw - 24px));max-height:min(560px,calc(100vh - 108px));background:var(--surface,#FBFBF9);border:1px solid var(--rule,#CFD4D2);border-top:3px solid var(--ink,#111A22);border-radius:12px;box-shadow:0 18px 46px rgba(0,0,0,0.22);display:flex;flex-direction:column;overflow:hidden;transform-origin:bottom right;animation:lgpGwIn .16s ease-out;}",
    ".lgp-gw-panel[hidden]{display:none!important;}",
    "@keyframes lgpGwIn{from{opacity:0;transform:translateY(8px) scale(0.97);}to{opacity:1;transform:none;}}",
    ".lgp-gw-head{display:flex;align-items:center;gap:10px;padding:12px 14px;background:var(--paper,#F1F2EE);border-bottom:1px solid var(--rule-soft,#E2E5E2);}",
    ".lgp-gw-av{width:38px;height:38px;border-radius:50%;overflow:hidden;border:1px solid var(--rule,#CFD4D2);flex:none;background:var(--surface,#FBFBF9);}",
    ".lgp-gw-av img{width:100%;height:100%;object-fit:cover;display:block;}",
    ".lgp-gw-title{min-width:0;flex:1;}",
    ".lgp-gw-title b{display:block;font-size:14px;font-weight:800;line-height:1.25;color:var(--ink,#111A22);}",
    ".lgp-gw-title span{display:block;font-size:11.5px;color:var(--muted,#58626C);margin-top:1px;}",
    ".lgp-gw-x{width:30px;height:30px;border-radius:6px;border:1px solid transparent;background:transparent;color:var(--muted,#58626C);font-size:18px;line-height:1;cursor:pointer;display:grid;place-items:center;}",
    ".lgp-gw-x:hover{background:var(--rule-soft,#E2E5E2);color:var(--ink,#111A22);}",
    ".lgp-gw-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 14px;border-bottom:1px solid var(--rule-soft,#E2E5E2);background:var(--surface,#FBFBF9);font-size:11.5px;}",
    ".lgp-gw-crumbs{color:var(--muted,#58626C);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
    ".lgp-gw-crumbs b{color:var(--accent,#A6491B);font-weight:700;}",
    ".lgp-gw-nav-btns{display:flex;gap:5px;flex:none;}",
    ".lgp-gw-mini{font:inherit;font-size:11.5px;font-weight:600;padding:3px 8px;border-radius:4px;border:1px solid var(--rule,#CFD4D2);background:var(--paper,#F1F2EE);color:var(--ink-2,#36414B);cursor:pointer;}",
    ".lgp-gw-mini:hover{border-color:var(--accent,#A6491B);color:var(--ink,#111A22);}",
    ".lgp-gw-body{padding:13px 14px 14px;overflow-y:auto;display:grid;gap:10px;}",
    ".lgp-gw-say{padding:10px 12px;border-radius:8px;background:var(--ledger,#EBEDE8);font-size:13px;line-height:1.55;color:var(--ink,#111A22);font-weight:500;}",
    ".lgp-gw-list{display:grid;gap:7px;}",
    ".lgp-gw-opt{width:100%;text-align:left;font:inherit;padding:10px 12px;border-radius:8px;border:1px solid var(--rule,#CFD4D2);background:var(--surface,#FBFBF9);color:var(--ink,#111A22);cursor:pointer;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;align-items:center;text-decoration:none;transition:border-color .14s,background-color .14s,transform .14s;}",
    ".lgp-gw-opt:hover,.lgp-gw-opt:focus-visible{border-color:var(--accent,#A6491B);background:color-mix(in srgb,var(--accent,#A6491B) 6%,var(--surface,#FBFBF9));transform:translateX(2px);}",
    ".lgp-gw-opt b{font-size:13.5px;font-weight:700;color:var(--ink,#111A22);line-height:1.35;display:flex;align-items:center;gap:6px;flex-wrap:wrap;}",
    ".lgp-gw-opt small{grid-column:1;font-size:11.5px;color:var(--muted,#58626C);line-height:1.4;}",
    ".lgp-gw-opt .arr{grid-column:2;grid-row:1 / span 2;font-family:var(--f-num,monospace);font-size:14px;color:var(--accent,#A6491B);font-weight:700;}",
    ".lgp-gw-tag{font-family:var(--f-num,monospace);font-size:10px;font-weight:700;padding:1px 5px;border-radius:3px;background:var(--ledger,#EBEDE8);color:var(--accent,#A6491B);border:1px solid var(--rule-soft,#E2E5E2);}",
    ".lgp-gw-foot{padding:8px 14px;border-top:1px solid var(--rule-soft,#E2E5E2);background:var(--paper,#F1F2EE);font-size:11px;color:var(--muted,#58626C);text-align:center;}",
    "@media (max-width:520px){.lgp-gw-tip{display:none!important;}.lgp-gw-fab{width:52px;height:52px;}}",
    "@media print{.lgp-gw-root{display:none!important;}}",
  ].join("\n");

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function mount() {
    if (document.getElementById("lgp-guide-widget")) return;
    var st = document.createElement("style");
    st.id = "lgp-guide-widget-css";
    st.textContent = CSS;
    document.head.appendChild(st);

    var root = document.createElement("div");
    root.id = "lgp-guide-widget";
    root.className = "lgp-gw-root";
    root.setAttribute("role", "region");
    root.setAttribute("aria-label", "포트폴리오 클릭 선택 가이드");

    var tipDismissed = false;
    try { tipDismissed = sessionStorage.getItem("lgp.gw.tipOff") === "1"; } catch (e) {}

    root.innerHTML =
      '<div class="lgp-gw-panel" id="lgp-gw-panel" hidden>' +
        '<div class="lgp-gw-head">' +
          '<div class="lgp-gw-av"><img src="' + AVATAR_INLINE + '" alt="이기표 가이드 캐릭터"></div>' +
          '<div class="lgp-gw-title"><b>이기표 포트폴리오 길잡이</b><span>클릭 선택 안내 · 입력 없음</span></div>' +
          '<button type="button" class="lgp-gw-x" id="lgp-gw-close" aria-label="가이드 닫기">×</button>' +
        '</div>' +
        '<div class="lgp-gw-nav" id="lgp-gw-nav" hidden>' +
          '<span class="lgp-gw-crumbs" id="lgp-gw-crumbs"></span>' +
          '<div class="lgp-gw-nav-btns">' +
            '<button type="button" class="lgp-gw-mini" id="lgp-gw-back">← 뒤로</button>' +
            '<button type="button" class="lgp-gw-mini" id="lgp-gw-home">↺ 처음</button>' +
          '</div>' +
        '</div>' +
        '<div class="lgp-gw-body">' +
          '<div class="lgp-gw-say" id="lgp-gw-say"></div>' +
          '<div class="lgp-gw-list" id="lgp-gw-list"></div>' +
        '</div>' +
        '<div class="lgp-gw-foot">원하는 항목을 클릭해 바로 이동하세요 (대화·입력 기능 없음)</div>' +
      '</div>' +
      '<div class="lgp-gw-launch-wrap">' +
        (tipDismissed ? "" : '<div class="lgp-gw-tip" id="lgp-gw-tip" role="button" tabindex="0"><span>무엇을 찾으세요?</span><button type="button" class="lgp-gw-tip-close" id="lgp-gw-tip-x" aria-label="안내 말풍선 닫기">×</button></div>') +
        '<button type="button" class="lgp-gw-fab" id="lgp-gw-fab" aria-expanded="false" aria-controls="lgp-gw-panel" aria-label="포트폴리오 선택 가이드 열기">' +
          '<img src="' + AVATAR_INLINE + '" alt="">' +
        '</button>' +
      '</div>';

    document.body.appendChild(root);

    var panel = document.getElementById("lgp-gw-panel");
    var fab = document.getElementById("lgp-gw-fab");
    var nav = document.getElementById("lgp-gw-nav");
    var crumbs = document.getElementById("lgp-gw-crumbs");
    var say = document.getElementById("lgp-gw-say");
    var list = document.getElementById("lgp-gw-list");
    var tip = document.getElementById("lgp-gw-tip");
    var stack = ["root"];

    function hideTip() {
      if (tip) { tip.remove(); tip = null; }
      try { sessionStorage.setItem("lgp.gw.tipOff", "1"); } catch (e) {}
    }

    function resolveHref(rel) {
      if (/^(https?:|mailto:|#)/.test(rel)) return rel;
      return BASE + rel;
    }

    function isSamePageHash(rel) {
      var parts = rel.split("#");
      if (parts.length < 2 || !parts[1]) return null;
      var targetFile = parts[0].split("/").pop();
      var curFile = ((window.location && window.location.pathname) || "").split("/").pop() || "index.html";
      return targetFile === curFile ? parts[1] : null;
    }

    function renderNode() {
      var key = stack[stack.length - 1];
      var node = TREE[key] || TREE.root;
      var isRoot = stack.length === 1;
      nav.hidden = isRoot;
      if (!isRoot) {
        crumbs.innerHTML = stack.map(function (k, idx) {
          var label = esc((TREE[k] && TREE[k].crumb) || k);
          return idx === stack.length - 1 ? "<b>" + label + "</b>" : label;
        }).join(" › ");
      }
      say.textContent = node.say;
      list.innerHTML = node.choices.map(function (c, i) {
        var tag = c.tag ? '<span class="lgp-gw-tag">' + esc(c.tag) + '</span>' : "";
        if (c.next) {
          return '<button type="button" class="lgp-gw-opt" data-next="' + esc(c.next) + '">' +
            '<b>' + esc(c.label) + tag + '</b>' +
            '<small>' + esc(c.hint) + '</small>' +
            '<span class="arr" aria-hidden="true">›</span></button>';
        }
        var href = resolveHref(c.href);
        var dl = c.download ? ' download="' + esc(c.download) + '"' : "";
        return '<a class="lgp-gw-opt" href="' + esc(href) + '"' + dl + ' data-rel="' + esc(c.href) + '">' +
          '<b>' + esc(c.label) + tag + '</b>' +
          '<small>' + esc(c.hint) + '</small>' +
          '<span class="arr" aria-hidden="true">→</span></a>';
      }).join("");

      list.querySelectorAll("button[data-next]").forEach(function (b) {
        b.addEventListener("click", function () {
          stack.push(b.getAttribute("data-next"));
          renderNode();
        });
      });
      list.querySelectorAll("a[data-rel]").forEach(function (a) {
        a.addEventListener("click", function (ev) {
          var hashId = isSamePageHash(a.getAttribute("data-rel"));
          if (hashId) {
            var targetEl = document.getElementById(hashId);
            if (targetEl) {
              ev.preventDefault();
              setOpen(false);
              targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
              try { history.replaceState(null, "", "#" + hashId); } catch (e) {}
            }
          }
        });
      });
    }

    function setOpen(open) {
      panel.hidden = !open;
      fab.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) {
        hideTip();
        renderNode();
      }
    }

    fab.addEventListener("click", function () { setOpen(panel.hidden); });
    document.getElementById("lgp-gw-close").addEventListener("click", function () { setOpen(false); });
    document.getElementById("lgp-gw-back").addEventListener("click", function () {
      if (stack.length > 1) { stack.pop(); renderNode(); }
    });
    document.getElementById("lgp-gw-home").addEventListener("click", function () {
      stack = ["root"]; renderNode();
    });
    if (tip) {
      tip.addEventListener("click", function (e) {
        if (e.target && e.target.id === "lgp-gw-tip-x") { hideTip(); return; }
        setOpen(true);
      });
      tip.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(true); }
      });
    }
    root.addEventListener("click", function (e) {
      e.stopPropagation();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panel.hidden) setOpen(false);
    });
    document.addEventListener("click", function (e) {
      var path = e.composedPath ? e.composedPath() : [];
      if (!panel.hidden && !root.contains(e.target) && path.indexOf(root) < 0) setOpen(false);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
