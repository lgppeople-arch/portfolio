/* 메모리 사이클 시나리오 엔진 v2: 삼성전자·SK하이닉스의 2027~2029년 손익과 적정주가.

   구조(위에서 아래로 계산한다)
   1) 업계 수급: 제품 3개(범용 D램, HBM, 낸드)마다 비트 수요 증가율과 공급 증가율을 따로 둔다.
      - 수요: AI 투자(HBM·서버 D램·기업용 SSD)와 범용 수요(PC·모바일)를 나눠 합친다.
      - 공급: 업계 D램 웨이퍼 기준 비트 증설률 × HBM 웨이퍼 비중의 변화. HBM은 같은 비트에 웨이퍼를 약 3배 쓰므로
        HBM 비중이 오르면 범용 D램 공급이 그만큼 준다(범용 공급 = (1 − w_t)/(1 − w_{t−1}) × (1 + 증설률) − 1).
      - 수급 갭 = 누적 (1 + 공급)/(1 + 수요) − 1. 2026년 말은 부족(음수)에서 출발한다.
   2) 가격: 범용 D램·낸드는 갭 변화로 가격 지수 = exp(−k × (갭 − 2026 갭)), k는 Micron 10-K 가격과 업계 갭으로 보정.
      HBM은 연 단위 계약이라 2027년 세대 교체(HBM4) 인상분 + 이후 갭 변화와 같은 세대 연 8% 인하.
      장기공급계약(LTA)은 범용 D램·낸드의 계약 물량에 가격 하한과 연간 인하 폭 제한을 건다.
   3) 회사: 4분기 연환산 제품별 매출 × 가격 × 물량(업계 공급 증가 × HBM 점유율 변화) × 환율.
      원가는 제품별 원가율에서 비트당 원가 절감을 반영하고, 증설 감가상각을 더한다. 성과급, 메모리 외 사업(삼성), 법인세.
   4) 가치: 잔여이익모델(2026년 말 BPS + 2027~29 잔여이익 현재가치 + 감쇠하는 잔존가치).
   5) 불확실성: 변수 9개의 단계 확률과 변수 사이 상관(가우스 코퓰러)으로 몬테카를로, 현재 주가가 전제하는 가격 수준 역산.

   단위: 금액 조원, 주당 금액 원, 가격·물량 지수는 2026년 4분기(연환산) = 1.00. 교육용 모형이며 투자 권유가 아니다. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MemScen = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const YEARS = [2027, 2028, 2029];
  const ASOF = "2026-12-17";
  const PRODUCTS = ["conv", "hbm", "nand"];
  const PNAME = { conv: "범용 D램", hbm: "HBM", nand: "낸드" };

  /* 가격 민감도: v1과 같은 Micron 10-K 보정(과잉 7.39, 부족 8.54). 낸드는 재고 조정이 빨라 조금 낮게, HBM은 연 계약이라 더 낮게 둔다(가정) */
  const K = { over: 7.392870403684871, short: 8.539558969747095, nand: 6.0, hbm: 3.0 };
  const kOf = (p, dg) => (p === "nand" ? K.nand : p === "hbm" ? K.hbm : dg > 0 ? K.over : K.short);
  /* 가격 반응의 상·하한: 갭이 커져도 수요 파괴(위)와 감산(아래) 때문에 가격이 끝없이 가지 않는다.
     log 가격을 A·tanh(log 가격 / A)로 눌러 4Q26 대비 상한·하한에 부드럽게 붙인다. 하한은 과거 고점 대비 최대 하락(약 −70%) */
  const BOUND = { conv: [1.8, 0.3], nand: [1.6, 0.3], hbm: [3.0, 0.35] };   /* v2.5: HBM 상한 2.2 → 3.0(2027 중심이 1.70이라 2.2면 가속 단계가 눌림) */
  function bounded(p, lp) {   /* 한도의 절반까지는 그대로, 그 위는 tanh로 한도에 붙인다(중심 닻 근처의 가격을 바꾸지 않음) */
    const A = lp > 0 ? Math.log(BOUND[p][0]) : -Math.log(BOUND[p][1]), h = A / 2, x = Math.abs(lp);
    return Math.exp(Math.sign(lp) * (x <= h ? x : h + h * Math.tanh((x - h) / h)));
  }
  const priceOfGap = (g) => Math.exp(-(g > 0 ? K.over : K.short) * g);
  const gapOfPrice = (p) => -Math.log(p) / (p < 1 ? K.over : K.short);

  /* 2026년 말 업계 상태 */
  const START = {
    gap: { conv: -0.08, hbm: -0.07, nand: -0.04 },   /* 공급/수요 − 1. HBM −7%는 골드만삭스 추정 공급 부족, 범용은 그보다 깊다고 가정 */
    w: 0.23,                                         /* HBM의 D램 웨이퍼 비중(TrendForce, 2026) */
    bits: { hbm: 0.09, srv: 0.38, non: 0.53 },       /* 2026 D램 비트 구성(가정): iM 서버 비트 47%를 HBM 9%·서버 범용 38%로 나눔 */
    trade: 3,                                        /* HBM은 같은 비트에 웨이퍼 약 3배 */
    runRate: { conv: 1.08, nand: 1.05, hbm: 1.20 }   /* 4분기 출하가 2026년 평균보다 높은 정도(HBM4 4분기 급증): 2027년 물량 지수 = (1 + 공급 증가)/이 값 */
  };

  /* 회사별 출발점: 2026년 4분기 연환산 제품별 매출(추정), 원가율, 재무 가정 */
  const CO = {
    skh: {
      name: "SK하이닉스", short: "하이닉스",
      exit: { hbm: 120, conv: 270, nand: 120 },        /* 4Q26E 분기 약 128조 × 4. 3Q26 D램 78.2·낸드 26.0 + 가이던스(D램 출하 +20%대 중반) */
      costR: { hbm: 0.148, conv: 0.074, nand: 0.158 },   /* 제품별 원가율(4Q26E, 성과급 전). v2.5: 성과급(이익의 10%)을 뺀 4Q26 영업이익률이 컨센서스 80%(102조/128조)가 되게 v2.4 값(0.30·0.15·0.32)을 같은 비율(×0.493)로 낮춤. v2.4는 성과급 뒤 70%라 3Q26 실제 79.7%보다 낮았음 */
      hbmShare0: 0.50,      /* 3Q26 HBM 비트 점유율(추정): 서울경제 2026.10.29 "하이닉스 약 50%" */
      hbmW0: 0.35,          /* 자사 D램 웨이퍼 중 HBM 비중(추정) = 업계 23% × HBM 점유율 50% ÷ D램 점유율 약 33% */
      nv: 0.65,             /* HBM 중 엔비디아 몫: 2026 HBM 출하 약 200억 Gb의 3분의 2(ZDNet 2026.3) */
      dda: [[3, 6, 8], [5, 9, 12], [7, 12, 16], [9, 16, 22], [11, 20, 28]],   /* 업계 증설 단계별 감가상각 추가분 */
      nonmem: (pConv) => 0,
      fin: 3, tax: 0.24, bonus: 0.10,
      shares: 0.665,        /* 십억 주: 상장 7.07억 주에서 2026년 40조 원 자사주 매입분 소각 후 추정 */
      bps0: 488978,         /* 2026E BPS, 메리츠증권(2026.11.6) */
      coe: 0.114, payout: 0.5,   /* 4.2%(국고채 10년, 2026 하반기 4.1~4.4%) + 베타 1.47 × 한국 ERP 4.87%(Damodaran). 베타는 3년 일별 수익률을 국내 상장 428곳 시가총액 가중 수익률에 회귀 */
      price: 1224000,       /* 2026.12.17 한국거래소 종가(KIS 시세, v2.4는 11.25 종가 1,030,000원) */
      q3: { rev: 104.6, op: 83.3, dram: 78.2, nand: 26.0 },
      lta: { cov: [0.55, 0.55, 0.50], floor: 0.65, phi: 0.7, cap: 1.10 }   /* v2.5: 상승기 상한 1.10(삼성과 같게). LTA가 2027 매출의 약 50%이고 가격 인상을 합의 범위 안에서 나눔(한국투자증권 2026.11.3, 하나증권 2026.12.14) */
    },
    sec: {
      name: "삼성전자", short: "삼성",
      exit: { hbm: 87, conv: 401, nand: 184 },         /* 메모리 4Q26E 분기 약 155조 × 4. 3Q26 DS 147.1(메모리 약 135) */
      costR: { hbm: 0.197, conv: 0.085, nand: 0.169 },   /* v2.5: 4Q26 DS 영업이익 컨센서스 133조(CEO스코어 2026.12.7)를 메모리 이익률 79%(3Q26 수준)로 나눈 매출 168조에 맞춰 exit ×1.085, 원가율 ×0.470 */
      hbmShare0: 0.38,      /* 3Q26 추정: 회사 "D램 점유율(2Q 38%)과 같은 HBM 점유율 달성", 서울경제 "30% 후반" */
      hbmW0: 0.23,          /* HBM 점유율 ≈ D램 점유율이라 업계 평균과 같다고 봄 */
      nv: 0.35,             /* HBM 출하의 약 65%가 엔비디아 밖(구글 TPU·브로드컴·AMD, KB증권 추정) */
      dda: [[4, 7, 10], [6, 11, 15], [8, 15, 20], [11, 20, 27], [13, 24, 34]],
      /* 메모리 외(모바일·가전, 파운드리·시스템LSI, 디스플레이, 하만): 3Q26 DX −0.8·디스플레이 1.1·하만 0.6.
         메모리 값이 내리면 완제품 원가가 줄어 이익이 는다 */
      nonmem: (pConv, t) => [4, 6, 8][t] + 14 * (1 - Math.min(pConv, 1.2)),
      fin: 8, tax: 0.23, bonus: 0.10,
      shares: 6.649,        /* 보통주 58.46억 + 우선주 8.02억 주(2026.11.24 상장주식수). 우선주도 같은 값으로 셈 */
      bps0: 106052,
      coe: 0.101, payout: 0.45,  /* 4.2% + 베타 1.22 × 4.87% */
      price: 179000,        /* 2026.12.17 종가(v2.4는 11.25 종가 170,700원) */
      q3: { rev: 147.1, op: 106.5, dram: null, nand: null },
      lta: { cov: [0.60, 0.65, 0.65], floor: 0.80, phi: 0.5, cap: 1.10 }
    }
  };

  /* v2.5 점검 기준: 4Q26 컨센서스(출발점 보정)와 2027 영업이익 추정(조원). 중심을 여기에 맞추지는 않고 차이를 보여 준다 */
  const CONS = {
    asof: "2026-12-17",
    q4: { skh: { op: 102.6, rev: [126.2, 136.3], src: "컨센서스 102.6조(CEO스코어 2026.12.7), 매출 교보 126.2·한국투자 136.3조" },
          sec: { op: 132.9, rev: null, src: "DS 컨센서스 132.9조(CEO스코어 2026.12.7), 키움은 전사 124조로 하향" } },
    y27: { skh: [["컨센서스", 461], ["하나", 465], ["메리츠", 481], ["한국투자", 508]],
           sec: [["DS 컨센서스", 629], ["하나(전사)", 624], ["메리츠(전사)", 654]] },
    /* 업계 전체 메모리 매출(십억 달러). q3 = 3Q26 실적(TrendForce 2026.12.1·12.2, 낸드 합계는 삼성 280 ÷ 27.9%),
       y27 = 2027 전망: WSTS 가을 전망(2026.12.1), TrendForce D램 1,150 + 낸드 419.3(2026.11.25) */
    mkt: { q3: { dram: 192.6, nand: 28 / 0.279, skh: 55.34 + 17.7, sec: 72.8 + 28 }, y27: [["WSTS 가을 전망", 1534.8], ["TrendForce", 1569.3]] }
  };
  /* 4Q26 출발점: 연환산 제품 매출 ÷ 4, 성과급 뒤 영업이익 ÷ 4(삼성은 메모리만) */
  function q4(coKey) {
    const c = CO[coKey]; let rev = 0, pre = 0;
    PRODUCTS.forEach((p) => { rev += c.exit[p]; pre += c.exit[p] * (1 - c.costR[p]); });
    return { rev: rev / 4, op: pre * (1 - c.bonus) / 4, margin: pre * (1 - c.bonus) / rev };
  }

  const PARAMS = {
    costDown: { conv: 0.88, nand: 0.88, hbm: 0.92 },   /* 비트당 원가 연간 변화 */
    hbmLike: 0.92,         /* 같은 세대 HBM 가격 연 −8% */
    omega: 0.6,            /* 초과이익 지속계수 */
    stair: 0.66,           /* 계약가격 연간 최대 하락 */
    fxBase: 1335,
    nandContent: 0.05,     /* 낸드는 기기당 용량 증가가 수요에 더해진다 */
    realloc: 0.5,          /* HBM 점유율을 잃어 남는 웨이퍼 중 범용 D램으로 돌리는 몫(얻을 때는 범용에서 가져옴). TSV·적층 후공정은 놀고, 전환에 2~3분기 */
    nvMu: 0.80,            /* 마이크론 HBM 중 엔비디아 몫(가정) */
    ncW: 0.15,             /* 엔비디아 수요 중 네오클라우드 몫: 네오클라우드 = AI 인프라의 약 8%(삼성 김용관 사장, 2026.11.18) ÷ 엔비디아 HBM 비중 약 55% */
    ncK: 3,                /* 충격 때 네오클라우드 수요 변화가 빅테크의 몇 배인가(가정): 빚으로 산 GPU, 코어위브 차입 470~500억 달러 */
    rCash: 0.03            /* 환원하지 않고 쌓아 둔 이익이 버는 세전 이자율. 환원율을 바꿔도 기존 주주 가치가 거의 같도록(남긴 현금의 이자를 이익에 더함) */
  };

  /* 변수 9개. 1단계가 대체로 유리하고 5단계가 불리하다(HBM 구도만 회사마다 방향이 반대) */
  const VARS = [
    { id: "ai", name: "AI 투자", what: "하이퍼스케일러 설비투자 → HBM·서버 D램·기업용 SSD 비트 수요",
      /* 중심(3단계) 근거: 서버 D램 비트 2027 +61%·2028 +45%(iM증권 2026.11.24: 서버당 탑재량 1,295→1,757→2,275GB × 출하 17.6→20.8→23.4백만 대),
         HBM 수요는 TrendForce 공급 +50~60%가 수요에 못 미친다는 전망에 맞춤 */
      hbm: [[0.80, 0.60, 0.40], [0.65, 0.50, 0.33], [0.55, 0.42, 0.28], [0.35, 0.20, 0.15], [0.12, -0.05, 0.05]],
      srv: [[0.70, 0.52, 0.32], [0.65, 0.48, 0.28], [0.60, 0.45, 0.25], [0.40, 0.25, 0.15], [0.20, 0.05, 0.08]],
      ssd: [[0.45, 0.30, 0.25], [0.36, 0.25, 0.20], [0.28, 0.20, 0.16], [0.15, 0.08, 0.10], [0.03, -0.03, 0.06]],
      w: [[0.30, 0.35, 0.39], [0.29, 0.33, 0.36], [0.285, 0.31, 0.33], [0.27, 0.28, 0.29], [0.25, 0.24, 0.24]],
      uplift: [1.11, 0.90, 0.70, 0.47, 0.22],   /* 2027년 HBM 평균 가격(HBM4 비중 확대 포함, 4Q26 대비). TrendForce: HBM4 Gb당 $2.05 → $3~5.5 */
      /* v2.5: TrendForce(2026.9.29) 2027 HBM 혼합 평균가 전년 대비 +121%. 4Q26 HBM 가격이 2026 평균의 약 1.3배(한국투자증권: HBM4 비중으로 3Q26 HBM ASP +29%)라 보면 4Q26 대비 약 1.70배 = 중심. v2.4 중심 +25%는 HBM4 단가만 보고 혼합 평균 상향을 놓쳤음. 2027 물량·가격은 계약으로 확정(마이크론 12.17)이라 AI 급랭에서도 +22% */
      levels: [
        { tag: "가속", note: "서버 D램 +70%, HBM +80%. 2027 하이퍼스케일러 설비투자 1.6조 달러(모건스탠리) 이상" },
        { tag: "강세", note: "서버 D램 +65%, HBM +65%" },
        { tag: "중심", note: "서버 D램 2027 +60%·2028 +45%(iM증권 표), HBM +55%, HBM 웨이퍼 비중 29%(TrendForce)" },
        { tag: "둔화", note: "중국 우회 수요 소멸 + 데이터센터 12GW 이연(iM 최악 가정)과 비슷: 서버 +40%·+25%" },
        { tag: "급랭", note: "AI 투자 삭감·네오클라우드 신용 사건. 2028 HBM 수요 감소" }
      ] },
    { id: "cons", name: "범용 수요", what: "서버 밖(PC·스마트폰·기타) D램 비트 수요, 가격 급등에 따른 사양 축소 포함",
      g: [[0.12, 0.12, 0.09], [0.08, 0.10, 0.08], [0.044, 0.071, 0.06], [0.0, 0.04, 0.05], [-0.06, 0.0, 0.04]],
      levels: [
        { tag: "회복", note: "교체 수요 + AI PC: +12%" },
        { tag: "양호", note: "+8%" },
        { tag: "중심", note: "2027 +4.4%·2028 +7.1%(iM증권 표의 서버 밖 비트). PC 제조사 재고로 2027 구매 조정(TrendForce 2026.11), 중화권 안드로이드 부진(유진)" },
        { tag: "수요 파괴", note: "0%: 메모리 값 급등으로 사양 축소" },
        { tag: "침체", note: "−6%: 소비 경기 하강" }
      ] },
    { id: "capex", name: "업계 증설", what: "업계 D램 비트 공급 증가율(HBM 포함 전체). 웨이퍼 증설과 공정 전환을 합친 값",
      dram: [[0.17, 0.20, 0.16], [0.20, 0.24, 0.19], [0.23, 0.29, 0.22], [0.26, 0.34, 0.27], [0.29, 0.39, 0.32]],
      nand: [[0.10, 0.12, 0.12], [0.13, 0.15, 0.14], [0.16, 0.18, 0.16], [0.19, 0.23, 0.20], [0.22, 0.28, 0.24]],
      levels: [
        { tag: "규율", note: "D램 비트 공급 2027 +17%·2028 +20%: 클린룸·장비 병목 지속" },
        { tag: "절제", note: "+20%·+24%. 2027 KB증권 +18%" },
        { tag: "중심", note: "+23%·+29%: 2027 골드만삭스 +23%·iM +24%, 2028 iM +29%" },
        { tag: "확대", note: "+26%·+34%: 삼성 P5·하이닉스 Y1·마이크론 아이다호 동시 가동(SK증권 웨이퍼 증설 연 13~20만 장/사)" },
        { tag: "과잉", note: "+29%·+39%: 테라팹 등 신규 수요자까지 증설 쏠림(모건스탠리 2028 우려)" }
      ] },
    { id: "cxmt", name: "중국 증설", what: "CXMT·YMTC 등 예상 밖 중국 공급(범용 D램 갭 가산)",
      gap: [-0.005, 0, 0.012, 0.025, 0.045],
      levels: [
        { tag: "제재·지연", note: "범용 D램 공급 −0.5%p/년" },
        { tag: "예상 범위", note: "업계 전망에 이미 반영" },
        { tag: "일부 초과", note: "+1.2%p/년(2027은 40%만)" },
        { tag: "공격적", note: "+2.5%p/년. HBM 진입 가속" },
        { tag: "물량 공세", note: "+4.5%p/년. 범용 D램 저가 공급" }
      ] },
    { id: "hbm", name: "HBM 경쟁 구도", what: "HBM 비트 점유율(2027~29)과 점유율 다툼에 따른 업계 HBM 가격(2028부터). 출발점은 3Q26 하이닉스 약 50%·삼성 30% 후반. 하이닉스에 유리하면 삼성에 불리하다",
      /* 중심 근거: UBS(2026.5) 2027 비트 삼성 230억 Gb·하이닉스 231억 Gb → 약 40%:40%:20%(마이크론).
         번스타인(2026.6) 2027 삼성 46%·하이닉스 37%·마이크론 18%. 삼성 3Q26 실적발표 "D램 점유율(2Q 38%)과 같은 HBM 점유율을 3분기에 달성".
         UBS: 하이닉스가 고객 요청으로 DDR5·LPDDR5X에 생산능력을 더 배정, 엔비디아 수요 비중 60% → 41%, 구글 18% → 30%, AMD 7% → 13% */
      skh: [[0.52, 0.52, 0.51], [0.47, 0.46, 0.45], [0.42, 0.41, 0.40], [0.37, 0.36, 0.35], [0.33, 0.31, 0.30]],
      /* v2.5 가격 경쟁(Paul 12.18 선택): 점유율 다툼이 업계 HBM 단가를 깎는 배수(중심 = 1). 2027은 계약 확정(마이크론 12.17 '가격·물량 확정')이라 1,
         2028부터. 근거: 삼성 HBM3E 12단 최대 30% 인하로 진입(Digitimes 2025.10.27), HBM4 첫 견적 하이닉스·마이크론보다 6~8% 낮음(같은 보도),
         경쟁이 세지면 하이닉스 HBM4 인상 폭 60~70% → 약 20%. 하이닉스 우위는 단가 규율(+). 폭은 가정 */
      px: [[1, 1.05, 1.05], [1, 1.02, 1.02], [1, 1, 1], [1, 0.92, 0.92], [1, 0.82, 0.80]],
      sec: [[0.33, 0.33, 0.33], [0.36, 0.37, 0.37], [0.40, 0.41, 0.41], [0.45, 0.46, 0.46], [0.48, 0.49, 0.50]],
      levels: [
        { tag: "하이닉스 우위 유지", note: "하이닉스 52%, 삼성 33%: 2026 HBM4 엔비디아 물량 하이닉스 55%(대신·카운터포인트)가 그대로 이어짐. 단가 규율로 2028부터 HBM 가격 ×1.05" },
        { tag: "하이닉스 근소 우위", note: "하이닉스 47%, 삼성 36%. 2028부터 HBM 가격 ×1.02" },
        { tag: "중심: 대등", note: "2027 하이닉스 42%, 삼성 40%(UBS 비트 기준 약 40:40). 엔비디아 비중 축소·구글 TPU 확대, 하이닉스 범용 배정. HBM 가격 경쟁 없음(×1.00)" },
        { tag: "삼성 1위", note: "하이닉스 37%, 삼성 45%(번스타인 2027 46:37). 2028부터 HBM 가격 ×0.92(삼성 HBM4 첫 견적 6~8% 낮음)" },
        { tag: "삼성 독주", note: "하이닉스 33%, 삼성 48%. HBM4E에서도 삼성 1c 공정·4나노 로직 다이 우위. 점유율 다툼으로 2028 HBM 가격 ×0.82·2029 ×0.80(삼성 HBM3E 최대 30% 인하 진입의 절반 남짓)" }
      ] },
    { id: "lta", name: "장기공급계약", what: "계약 물량·가격 하한이 하락기에 실제로 지켜지는 정도(범용 D램·낸드)",
      on: [true, true, true, true, false], covAdd: [0.10, 0, 0, 0, 0],
      floor: { skh: [0.80, 0.65, 0.65, 0.50, 0], sec: [0.85, 0.80, 0.80, 0.50, 0] },
      phi: { skh: [0.9, 0.7, 0.7, 0.7, 0], sec: [0.7, 0.5, 0.5, 0.5, 0] },
      enf: [[1, 1, 1, 1, 1], [1, 1, 1, 0.85, 0.6], [1, 1, 0.95, 0.7, 0.4], [1, 1, 0.9, 0.5, 0.2], [0, 0, 0, 0, 0]],
      levels: [
        { tag: "강함", note: "계약 물량 +10%p, 하락기에도 100% 이행" },
        { tag: "계약대로", note: "가격 30% 하락 시 85%, 50% 하락 시 60% 이행" },
        { tag: "중심", note: "70%·40% 이행. 하이닉스 2029년까지 D램·HBM 사실상 완판(2026.10 실적발표)" },
        { tag: "약함", note: "하한 50%, 이행 50%·20%" },
        { tag: "무력화", note: "과거 사이클처럼 계약이 가격을 지키지 못함" }
      ] },
    { id: "fx", name: "원/달러", what: "달러 매출의 원화 환산",
      rate: [1450, 1400, 1335, 1290, 1250],
      levels: [{ tag: "1,450원", note: "매출 +8.6%" }, { tag: "1,400원", note: "+4.9%" }, { tag: "1,335원", note: "기준(2026.11 1,330~1,360원)" }, { tag: "1,290원", note: "−3.4%" }, { tag: "1,250원", note: "−6.4%" }] },
    { id: "trade", name: "무역·관세", what: "232조 관세, 중국 공장 장비 허가, 미중 휴전",
      revf: [1, 1, 0.98, 0.98, 0.98],
      qmul: [[1, 1.02, 1.02], [1, 1, 1], [1, 1, 1], [1, 0.94, 0.94], [0.95, 0.893, 0.94]],
      gap: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, -0.004, -0.004], [-0.007, -0.011, -0.004]],
      dAdd: [0, 0, 0, 0, 0.02],
      levels: [
        { tag: "완화", note: "관세 면제 확대, 중국 공장 허가 확대" },
        { tag: "현행", note: "고성능 반도체만 25% 관세" },
        { tag: "메모리 관세", note: "232조 25%를 메모리로 확대: 매출 −2%" },
        { tag: "+중국 공장 불허", note: "2028~29 자사 출하 −6%, 업계 공급 감소로 가격 소폭 상승" },
        { tag: "+휴전 붕괴", note: "희토류·장비 차질: 출하 −5%, AI 투자 지연(수요 −2%)" }
      ] },
    { id: "disc", name: "할인율", what: "금리 경로와 밸류업·외국인 수급 → 자기자본비용",
      dr: [-0.015, -0.0075, 0, 0.0075, 0.015],
      levels: [
        { tag: "재평가", note: "금리 인하 + MSCI 선진지수 편입: −1.5%p" },
        { tag: "완화", note: "−0.75%p" },
        { tag: "현행", note: "하이닉스 11.4%, 삼성 10.1%(CAPM: 베타 1.47·1.22)" },
        { tag: "긴축", note: "+0.75%p" },
        { tag: "디스카운트 확대", note: "+1.5%p: 미국 중간선거 뒤 위험 회피(2026.11) 장기화" }
      ] }
  ];
  const NV = VARS.length, NL = 5, TOTAL = Math.pow(NL, NV);
  const IDX = {}; VARS.forEach((v, i) => { IDX[v.id] = i; });
  const CENTRAL = [2, 2, 2, 1, 2, 2, 2, 1, 2];

  /* 함께 움직이는 변수를 묶은 대표 시나리오 */
  const PRESETS = [
    { id: "bull", name: "AI 슈퍼사이클 연장", lv: [0, 1, 1, 1, 2, 1, 1, 1, 1], note: "AI 투자 가속, 증설 절제, 금리 완화" },
    { id: "central", name: "중심", lv: CENTRAL.slice(), note: "각 변수 중심 단계" },
    { id: "glut", name: "2028 공급 과잉", lv: [2, 2, 4, 2, 2, 2, 2, 1, 3], note: "모건스탠리형: 2027년 말 증설이 2028년에 몰림" },
    { id: "bust", name: "AI 투자 급랭", lv: [4, 3, 3, 2, 2, 3, 0, 2, 4], note: "AI 삭감 + 위험 회피(원화 약세가 일부 상쇄)" },
    { id: "china", name: "중국 물량 + 관세", lv: [2, 3, 2, 4, 2, 3, 2, 4, 3], note: "CXMT 물량 공세와 휴전 붕괴가 겹침" },
    { id: "nvda", name: "엔비디아·네오클라우드 충격", lv: [3, 2, 2, 1, 3, 2, 2, 1, 3], note: "네오클라우드 자금난·루빈 사양 축소로 AI 투자 둔화, 엔비디아 물량이 구글·AMD로 분산(삼성 1위), 할인율 상승" },
    { id: "hbmrun", name: "HBM 독주", lv: [0, 4, 3, 1, 2, 2, 2, 1, 2], note: "AI 투자 가속, PC·스마트폰 수요 침체, 증설 확대: HBM 값은 오르고 범용 D램·낸드는 내린다" }
  ];

  /* 몬테카를로용 단계 확률(변수마다 1~5단계)과 잠재 변수 상관(양수 = 같이 불리해짐) */
  const PROB = [
    [0.10, 0.25, 0.35, 0.20, 0.10],   /* AI 투자 */
    [0.08, 0.20, 0.40, 0.22, 0.10],
    [0.05, 0.15, 0.35, 0.30, 0.15],   /* 증설: 2028 하락을 보는 증권사(골드만삭스·모건스탠리·BNK·키움)와 상승을 보는 곳(iM·유안타·KB·DS)이 반반 → 확대·과잉 45% */
    [0.05, 0.40, 0.30, 0.17, 0.08],
    [0.08, 0.22, 0.40, 0.22, 0.08],   /* HBM 구도: 중심(대등) 40%, 하이닉스 우위·삼성 1위 쪽이 대칭 */
    [0.10, 0.25, 0.35, 0.20, 0.10],
    [0.15, 0.25, 0.30, 0.20, 0.10],
    [0.10, 0.45, 0.25, 0.12, 0.08],
    [0.10, 0.20, 0.40, 0.20, 0.10]
  ];
  /* 상관(가정): AI 급랭은 범용 수요 약세·할인율 상승과 같이 오고, 증설은 줄이며, 원화는 약세(유리)가 된다 */
  const CORR = (function () {
    const C = []; for (let i = 0; i < NV; i++) { C.push([]); for (let j = 0; j < NV; j++) C[i].push(i === j ? 1 : 0); }
    const set = (a, b, r) => { C[IDX[a]][IDX[b]] = r; C[IDX[b]][IDX[a]] = r; };
    set("ai", "cons", 0.4); set("ai", "disc", 0.4); set("ai", "capex", -0.4); set("ai", "fx", -0.3);
    set("cons", "disc", 0.2); set("trade", "ai", 0.2); set("trade", "cxmt", -0.2); set("cons", "fx", -0.2);
    return C;
  })();

  /* ---------- 1) 업계 수급과 시장 가격 ---------- */
  /* 2027년 중심 가격 닻(4Q26 = 1): TrendForce 분기 전망을 이어 붙인 연평균.
     범용 D램 1Q27 +5~10%·2Q +3~8%·3Q·4Q +0~5%(2026.11.18) → 중간값 누적 평균 1.14.
     낸드 1Q27 0~−5%, 이후 약보합(TrendForce, 유안타 2026.11.24) → 0.96 */
  const ANCHOR = { conv: 1.14, nand: 0.96 };

  function gaps(lv) {
    const vA = VARS[IDX.ai], vC = VARS[IDX.cons], vK = VARS[IDX.capex], vX = VARS[IDX.cxmt], vT = VARS[IDX.trade];
    const a = lv[IDX.ai], cs = lv[IDX.cons], k = lv[IDX.capex], x = lv[IDX.cxmt], tr = lv[IDX.trade];
    const gap = Object.assign({}, START.gap), out = [], R = START.trade;
    const mix = (w) => (1 - w) + w / R;                       /* 웨이퍼 1장이 내는 비트(범용 기준) */
    let w0 = START.w, Bs = START.bits.srv, Bn = START.bits.non, Bh = START.bits.hbm;
    for (let t = 0; t < 3; t++) {
      const dAdd = vT.dAdd[tr];
      /* 수요: 서버 범용·서버 밖·HBM을 따로 키운 뒤 범용 D램 = 서버 범용 + 서버 밖 */
      const ds = vA.srv[a][t] - dAdd, dn = vC.g[cs][t], dh = vA.hbm[a][t] - dAdd;
      const conv0 = Bs + Bn, tot0 = conv0 + Bh;
      Bs *= 1 + ds; Bn *= 1 + dn; Bh *= 1 + dh;
      const d = { hbm: dh, conv: (Bs + Bn) / conv0 - 1, nand: 0.45 * (vA.ssd[a][t] - dAdd) + 0.55 * (dn + PARAMS.nandContent) };
      d.dram = (Bs + Bn + Bh) / tot0 - 1;
      /* 공급: 전체 D램 비트 증가율 S에서 웨이퍼 증가율을 거꾸로 구하고, HBM 비중 변화로 범용과 HBM에 나눈다 */
      const w1 = vA.w[a][t], S = vK.dram[k][t], gW = (1 + S) * mix(w0) / mix(w1) - 1;
      const s = {
        hbm: (1 + gW) * (w1 / w0) - 1,
        conv: (1 + gW) * (1 - w1) / (1 - w0) - 1 + vX.gap[x] * (t === 0 ? 0.4 : 1) + vT.gap[tr][t],
        nand: vK.nand[k][t], dram: S, wafer: gW
      };
      PRODUCTS.forEach((p) => { gap[p] = (1 + gap[p]) * (1 + s[p]) / (1 + d[p]) - 1; });
      out.push({ year: YEARS[t], d: d, s: s, w: w1, gap: Object.assign({}, gap), suff: (1 + S) / (1 + d.dram) - 1 });
      w0 = w1;
    }
    return out;
  }
  let GC = null;
  /* 가격: log 가격 = log(2027 중심 닻) − k × (그해 갭 − 중심 2027 갭). 중심 2027은 닻과 같고,
     다른 조합은 중심과의 갭 차이만큼, 2028년 이후는 중심 2027 대비 갭 변화만큼 움직인다 */
  function industry(lv) {
    const out = gaps(lv), vA = VARS[IDX.ai], a = lv[IDX.ai];
    if (!GC) GC = gaps(CENTRAL);
    const g27 = GC[0].gap;
    let ph = 1;
    out.forEach((y, t) => {
      const price = {};
      ["conv", "nand"].forEach((p) => { const dg = y.gap[p] - g27[p]; price[p] = bounded(p, Math.log(ANCHOR[p]) - kOf(p, dg) * dg); });
      ph = t === 0 ? (1 + vA.uplift[a]) * Math.exp(-K.hbm * (y.gap.hbm - g27.hbm)) : ph * PARAMS.hbmLike * Math.exp(-K.hbm * (y.gap.hbm - out[t - 1].gap.hbm));
      price.hbm = bounded("hbm", Math.log(ph * VARS[IDX.hbm].px[lv[IDX.hbm]][t]));   /* 가격 경쟁 배수는 그해에만 곱함(ph에 누적하지 않음) */
      y.price = price;
    });
    return out;
  }

  /* ---------- 2) 회사 손익과 가치 ---------- */
  /* 고객 구성: AI 투자 단계가 중심과 다르면 HBM 수요 변화 D를 엔비디아(네오클라우드 포함)와 나머지(구글 TPU·AMD 등)로 나눈다.
     엔비디아 수요 변화 = (1 − ncW + ncW·ncK)·Dh, 나머지 = Dh, 둘의 가중합 = D. 회사 점유율은 엔비디아 몫(nv)만큼 이 차이를 받는다 */
  function custMix(lv) {
    const vA = VARS[IDX.ai], vH = VARS[IDX.hbm], a = lv[IDX.ai], h = lv[IDX.hbm], P = PARAMS, amp = 1 - P.ncW + P.ncW * P.ncK, out = [];
    let cl = 1, cc = 1;
    for (let t = 0; t < 3; t++) {
      cl *= 1 + vA.hbm[a][t]; cc *= 1 + vA.hbm[2][t];
      const D = cl / cc - 1, sh = { skh: vH.skh[h][t], sec: vH.sec[h][t] }; sh.mu = Math.max(0, 1 - sh.skh - sh.sec);
      const n = { skh: CO.skh.nv, sec: CO.sec.nv, mu: P.nvMu }, Nm = sh.skh * n.skh + sh.sec * n.sec + sh.mu * n.mu;
      const Dh = D / (Nm * amp + 1 - Nm), DN = amp * Dh, f = (x) => x * (1 + DN) + (1 - x) * (1 + Dh);
      const avg = sh.skh * f(n.skh) + sh.sec * f(n.sec) + sh.mu * f(n.mu);
      out.push({ D: D, DN: DN, DO: Dh, nvMkt: Nm, skh: f(n.skh) / avg, sec: f(n.sec) / avg });
    }
    return out;
  }

  function ltaStage(pm) { return pm >= 0.9 ? 1 : pm >= 0.7 ? 2 : pm >= 0.5 ? 3 : 4; }

  function evaluate(coKey, lv, opt) {
    opt = opt || {};
    const c = CO[coKey], P = PARAMS, mult = opt.priceMult || 1;
    const vL = VARS[IDX.lta], vT = VARS[IDX.trade], vF = VARS[IDX.fx], vH = VARS[IDX.hbm];
    const T = lv[IDX.lta], tr = lv[IDX.trade];
    /* v2.4 덧씌우기(opt): dCoe 자기자본비용 가감(수급·정책), dTax 법인세율 가감, pxPath = {conv:[3], nand:[3]} 연도별 시장가격 배수(가격 설명 방법) */
    /* qPath = {hbm|conv|nand: [3]} 연도별 회사 출하 물량 배수(가격과 따로 움직여 보기) */
    const coe = c.coe + VARS[IDX.disc].dr[lv[IDX.disc]] + (opt.dCoe || 0), tax = c.tax + (opt.dTax || 0);
    const fxf = vF.rate[lv[IDX.fx]] / P.fxBase * vT.revf[tr];
    const ind = opt.ind || industry(lv);
    const share = vH[coKey][lv[IDX.hbm]], mix = custMix(lv);
    const years = [];
    const pcPrev = { conv: 1, nand: 1 }, vol = { conv: 1 / START.runRate.conv, nand: 1 / START.runRate.nand, hbm: 1 / START.runRate.hbm };
    let kept = 0;   /* 2027년부터 쌓인 미환원 이익(조원) */
    for (let t = 0; t < 3; t++) {
      const I = ind[t], qm = vT.qmul[tr][t], row = { year: YEARS[t], prod: {} };
      let rev = 0, cost = 0;
      /* HBM 물량 = 업계 공급 × (점유율 × 고객 구성 보정 ÷ 출발 점유율). 점유율을 잃어 남는 웨이퍼의 일부는 범용 D램으로 */
      const shEff = share[t] * mix[t][coKey], rH = shEff / c.hbmShare0, wc = Math.min(0.6, c.hbmW0 * I.w / START.w);
      const convAdd = P.realloc * wc * (1 - rH) / (1 - wc);
      Object.assign(row, { hbmShare: shEff, mix: mix[t][coKey], convAdd: convAdd, nvDev: mix[t].DN, otDev: mix[t].DO });
      PRODUCTS.forEach((p) => {
        vol[p] *= 1 + I.s[p];
        let q = vol[p] * qm, pm = I.price[p] * mult * (opt.pxPath && opt.pxPath[p] ? opt.pxPath[p][t] : 1), pr = pm, Lk = 0, pc = null;
        if (p === "conv") q *= 1 + convAdd;
        if (opt.qPath && opt.qPath[p]) q *= opt.qPath[p][t];   /* 물량 덧씌우기(마이크론 점검): 가격은 그대로, 매출·원가가 함께 움직임 */
        if (p === "hbm") q *= rH;
        else if (vL.on[T]) {
          /* 계약 물량은 계약가, 나머지는 시장가. 하락기 계약가 = φ·max(계단가, 하한) + (1 − φ)·계단가 */
          const cov = Math.min(0.95, c.lta.cov[t] + vL.covAdd[T]), enf = vL.enf[T][ltaStage(pm)];
          Lk = cov * enf;
          if (pm >= 1) pc = c.lta.cap ? Math.min(pm, c.lta.cap) : pm;
          else { const step = Math.max(pm, pcPrev[p] * P.stair), fl = vL.floor[coKey][T], phi = vL.phi[coKey][T]; pc = phi * Math.max(step, fl) + (1 - phi) * step; }
          pcPrev[p] = pc;
          pr = Lk * pc + (1 - Lk) * pm;
        }
        const r = c.exit[p] * pr * q * fxf;
        const k = c.exit[p] * c.costR[p] * q * Math.pow(P.costDown[p], t + 1);
        row.prod[p] = { pm: pm, pc: pc, pr: pr, q: q, lta: Lk, rev: r, cost: k };
        rev += r; cost += k;
      });
      cost += c.dda[lv[IDX.capex]][t];
      const pre = rev - cost;
      const nm = c.nonmem(row.prod.conv.pm, t);
      const op = pre - Math.max(pre, 0) * c.bonus + nm;
      const fin = c.fin + P.rCash * kept, ni = (op + fin) * (1 - tax);
      kept += ni * (1 - (opt.payout == null ? c.payout : opt.payout));
      Object.assign(row, { rev: rev, cost: cost, nonmem: nm, op: op, fin: fin, ni: ni, eps: ni / c.shares * 1e3, ind: I });
      years.push(row);
    }
    let B = c.bps0, V0 = B, ri = 0;
    years.forEach((y, t) => {
      y.bpsBeg = B; y.roe = y.eps / B;
      ri = y.eps - coe * B; y.ri = ri;
      V0 += ri / Math.pow(1 + coe, t + 1);
      B += y.eps * (1 - (opt.payout == null ? c.payout : opt.payout)); y.bps = B;
    });
    const tv = ri * P.omega / (1 + coe - P.omega) / Math.pow(1 + coe, 3);
    const value = V0 + tv, price = opt.price || c.price;
    return { co: coKey, coe: coe, years: years, tv: tv, value: value, price: price, upside: value / price - 1,
      per29: years[2].eps > 0 ? value / years[2].eps : null, pbr29: value / years[2].bps };
  }

  /* 토네이도: 지금 선택에서 변수 하나만 1~5단계로 바꿨을 때 */
  function tornado(coKey, lv) {
    const base = evaluate(coKey, lv).value;
    return VARS.map((v, i) => {
      const vals = [0, 1, 2, 3, 4].map((k) => { const l = lv.slice(); l[i] = k; return evaluate(coKey, l).value; });
      return { id: v.id, name: v.name, vals: vals, lo: Math.min.apply(null, vals), hi: Math.max.apply(null, vals), span: Math.max.apply(null, vals) - Math.min.apply(null, vals), base: base };
    }).sort((a, b) => b.span - a.span);
  }

  /* 역산: 지금 조합에서 범용 D램·낸드·HBM 가격을 모두 m배 했을 때 적정가 = 주가가 되는 m */
  function implied(coKey, lv) {
    const ind = industry(lv), f = (m) => evaluate(coKey, lv, { priceMult: m, ind: ind }).value - CO[coKey].price;
    let lo = 0.05, hi = 3;
    if (f(lo) > 0) return lo; if (f(hi) < 0) return hi;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; }
    return (lo + hi) / 2;
  }

  /* ---------- 3) 몬테카를로(가우스 코퓰러) ---------- */
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return (s + 0.5) / 4294967296; }; }
  function chol(A) {
    const n = A.length, L = A.map(() => new Array(n).fill(0));
    for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
      let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j][j];
    }
    return L;
  }
  function ncdf(x) { /* 표준정규 누적분포(Abramowitz–Stegun 7.1.26) */
    const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x / 2);
    return x >= 0 ? (1 + y) / 2 : (1 - y) / 2;
  }
  function levelOf(u, p) { let c = 0; for (let k = 0; k < p.length; k++) { c += p[k]; if (u < c) return k; } return p.length - 1; }
  function draws(n, seed, useCorr) {
    const L = chol(useCorr === false ? CORR.map((r, i) => r.map((_, j) => (i === j ? 1 : 0))) : CORR), r = rng(seed || 7), out = [];
    const gauss = () => { const u = r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    for (let k = 0; k < n; k++) {
      const z = []; for (let i = 0; i < NV; i++) z.push(gauss());
      const lv = [];
      for (let i = 0; i < NV; i++) { let s = 0; for (let j = 0; j <= i; j++) s += L[i][j] * z[j]; lv.push(levelOf(ncdf(s), PROB[i])); }
      out.push(lv);
    }
    return out;
  }
  function simulate(n, seed, useCorr) {
    const D = draws(n, seed, useCorr), res = { skh: [], sec: [] }, cache = {};
    D.forEach((lv) => {
      const key = lv.join(""); let hit = cache[key];
      if (!hit) { const ind = industry(lv); hit = cache[key] = { skh: evaluate("skh", lv, { ind: ind }).value, sec: evaluate("sec", lv, { ind: ind }).value }; }
      res.skh.push(hit.skh); res.sec.push(hit.sec);
    });
    const stat = (a, co) => { const s = a.slice().sort((x, y) => x - y), q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))], pr = CO[co].price;
      return { mean: s.reduce((x, y) => x + y, 0) / s.length, p10: q(0.1), p25: q(0.25), p50: q(0.5), p75: q(0.75), p90: q(0.9), above: s.filter((v) => v >= pr).length / s.length, sorted: s }; };
    return { n: n, draws: D, skh: stat(res.skh, "skh"), sec: stat(res.sec, "sec"), raw: res };
  }

  /* v2.6 제품별 가격 따로 움직이기: m = {hbm, conv, nand} 2028~29년 시장가격 배수(중심 경로 대비). 2027년은 계약 반영이 덜 돼 제곱근만 */
  const pxPathOf = (m) => [Math.sqrt(m), m, m];
  function productPx(coKey, lv, m) {
    const base = evaluate(coKey, lv), o = {};
    PRODUCTS.forEach((p) => { o[p] = pxPathOf(m[p] == null ? 1 : m[p]); });
    const e = evaluate(coKey, lv, { pxPath: o });
    return { value: e.value, upside: e.upside, dv: e.value / base.value - 1, op28: e.years[1].op, years: e.years };
  }
  /* 제품별 매출·이익 몫(연도 t) */
  function productMix(coKey, lv, t) {
    const y = evaluate(coKey, lv).years[t], rev = {}, gp = {};
    let R = 0, G = 0;
    PRODUCTS.forEach((p) => { rev[p] = y.prod[p].rev; gp[p] = y.prod[p].rev - y.prod[p].cost; R += rev[p]; G += gp[p]; });
    const out = {};
    PRODUCTS.forEach((p) => { out[p] = { rev: rev[p], gp: gp[p], revShare: rev[p] / R, gpShare: gp[p] / G }; });
    return out;
  }
  /* 범용 D램·낸드가 d배일 때 적정가를 중심과 같게 만드는 HBM 배수(이분법, 없으면 null) */
  /* 2027 시장 규모 대조: 중심의 두 회사 매출 합 ÷ 업계 전망 = 전제한 점유율. 3Q26 점유율을 유지하려면 가격을 몇 배로 낮춰야 하나(m, 2027~29 모든 제품 같은 배수) */
  function marketCheck(lv, tamUsd) {
    const Q = CONS.mkt.q3, share0 = (Q.skh + Q.sec) / (Q.dram + Q.nand);
    const run = (m) => ({ skh: evaluate("skh", lv, { priceMult: m }), sec: evaluate("sec", lv, { priceMult: m }) });
    const usd = (r) => (r.skh.years[0].rev + r.sec.years[0].rev) / VARS[IDX.fx].rate[lv[IDX.fx]] * 1000;   /* 조원 → 십억 달러 */
    const base = run(1); let a = 0.1, b = 1.5;
    for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (usd(run(m)) > share0 * tamUsd) b = m; else a = m; }
    const mult = (a + b) / 2;
    return { share0: share0, usd: usd(base), share: usd(base) / tamUsd, mult: mult, base: base, fit: run(mult) };
  }

  function hbmBreakEven(coKey, lv, d) {
    const f = (h) => productPx(coKey, lv, { hbm: h, conv: d, nand: d }).dv;
    let lo = 0.3, hi = 4;
    if (f(lo) > 0 || f(hi) < 0) return null;
    for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (f(mid) < 0) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }

  function decode(n) { const lv = new Array(NV); for (let i = NV - 1; i >= 0; i--) { lv[i] = n % NL; n = Math.floor(n / NL); } return lv; }
  function encode(lv) { return lv.reduce((n, k) => n * NL + k, 0); }
  const code = (lv) => lv.map((k) => k + 1).join("");

  return { CONS, q4, YEARS, ASOF, PRODUCTS, PNAME, K, BOUND, bounded, ANCHOR, gaps, START, CO, PARAMS, VARS, NV, NL, TOTAL, IDX, CENTRAL, PRESETS, PROB, CORR,
    priceOfGap, gapOfPrice, industry, custMix, evaluate, tornado, implied, chol, ncdf, draws, simulate, decode, encode, code, pxPathOf, productPx, productMix, hbmBreakEven, marketCheck };
});
