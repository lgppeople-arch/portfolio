/* 과학적 경영관리의 기법 노트 엔진: 경영학·관리회계·운영과학의 고전과 실증 논문 7편의 핵심 모형을 계산한다. 예시 수치는 모두 가상(실증 비교 표는 원 논문·이 사이트 공시 분석 기준).
   1. 원가 비대칭성(Anderson·Banker·Janakiraman 2003, JAR): ln(C_t/C_{t-1}) = β₁ ln(S_t/S_{t-1}) + β₂ D_t ln(S_t/S_{t-1})
   2. 꺾인 보상선과 예산 게임(Jensen 2001/2003, EFM; Holmstrom·Milgrom 1991): 하한·상한 꺾인 보너스 vs 선형 보상선
   3. 채찍효과(Lee·Padmanabhan·Whang 1997; Chen·Drezner·Ryan·Simchi-Levi 2000, MS): Var(q)/Var(D) ≥ 1 + 2L/p + 2L²/p²
   4. 공장 물리학·리틀의 법칙(Little 1961, OR; Hopp·Spearman; Goldratt TOC): WIP = TH × CT, 킹맨 VUT 대기시간
   5. 체계적 경영관리의 실증(Bloom·Van Reenen 2007; Bloom et al. 2013, QJE): 인도 공장 RCT 실증 기준과 공장 손익 민감도
   6. 판단의 잡음과 의사결정 위생(Kahneman·Sibony·Sunstein 2021): MSE = Bias² + Noise², k명 평균 분산 σ²(1+(k-1)ρ)/k
   7. 전략 성과의 분산분해(Rumelt 1991; McGahan·Porter 1997; Vanneste 2017): 업종 효과 vs 기업 고유 역량 */
(function (root, factory) {
  const node = typeof module === "object" && module.exports;
  const api = factory(node ? require("../stats.js") : root.Stats);
  if (node) module.exports = api; else root.MgmtLab = api;
})(typeof self !== "undefined" ? self : this, function (S) {
  "use strict";

  /* 1. 원가 비대칭성(Sticky Costs). s0=기준 매출(100), c0=기준 판관비(30), grossM=매출총이익률(0.45) */
  function stickyCost(dS, b1, b2Abs, s0, c0, grossM) {
    s0 = s0 === undefined ? 100 : s0;
    c0 = c0 === undefined ? 30 : c0;
    grossM = grossM === undefined ? 0.45 : grossM;
    const b2 = -Math.abs(b2Abs);
    const s1 = s0 * (1 + dS);
    const lns = Math.log(s1 / s0);
    const isDown = dS < 0 ? 1 : 0;
    const eDown = Math.max(0, b1 + b2);
    const cSym = c0 * Math.exp(b1 * lns);
    const cSticky = c0 * Math.exp((isDown ? eDown : b1) * lns);
    const op0 = s0 * grossM - c0;
    const opSym = s1 * grossM - cSym;
    const opSticky = s1 * grossM - cSticky;
    /* 왕복 효과(히스테리시스): 매출이 -|dS| 줄었다가 원래 100으로 되돌아올 때 남는 비용 초과 */
    const d = Math.abs(dS);
    const cTrough = c0 * Math.pow(1 - d, eDown);
    const cBack = d > 0 ? cTrough * Math.pow(1 / (1 - d), b1) : c0;
    return {
      dS: dS, s0: s0, s1: s1, c0: c0, b1: b1, b2: b2, eDown: eDown,
      cSym: cSym, cSticky: cSticky,
      dCSym: cSym / c0 - 1, dCSticky: cSticky / c0 - 1,
      op0: op0, opSym: opSym, opSticky: opSticky,
      opm0: op0 / s0, opmSym: opSym / s1, opmSticky: opSticky / s1,
      costGap: cSticky - cSym,
      roundTripOverhang: cBack - c0
    };
  }

  /* 2. 꺾인 보상선(Jensen 2001/2003) vs 선형 보상선. x는 목표 대비 달성률(예: 100 = 목표) */
  function kinkBonus(x, floor, cap) {
    floor = floor === undefined ? 80 : floor;
    cap = cap === undefined ? 120 : cap;
    if (x < floor) return 0;
    if (x >= cap) return 150;
    /* floor에서 50점(문턱 계단), target(100)에서 100점, cap에서 150점으로 직선 연결 */
    if (x <= 100) return 50 + 50 * (x - floor) / Math.max(1e-9, 100 - floor);
    return 100 + 50 * (x - 100) / Math.max(1e-9, cap - 100);
  }
  /* 젠센 선형 보상선: 목표(100)에서 100점, 기울기는 (cap - floor) 구간 평균 기울기(상한·하한 계단 없음) */
  function linearBonus(x, floor, cap) {
    floor = floor === undefined ? 80 : floor;
    cap = cap === undefined ? 120 : cap;
    const slope = 100 / Math.max(1e-9, cap - floor);
    return 100 + slope * (x - 100);
  }
  /* 2년 합계 실적이 x1 + x2로 같을 때, 1년차 실적을 [-maxShift, +maxShift]만큼 당기거나 미루면 얻는 보너스 차익 */
  function budgetGaming(x1, x2, floor, cap, maxShift) {
    maxShift = maxShift === undefined ? 20 : maxShift;
    const baseKink = kinkBonus(x1, floor, cap) + kinkBonus(x2, floor, cap);
    const baseLin = linearBonus(x1, floor, cap) + linearBonus(x2, floor, cap);
    let bestKink = baseKink, bestShift = 0;
    let bestLin = baseLin;
    for (let s = -maxShift; s <= maxShift; s += 1) {
      const k = kinkBonus(x1 + s, floor, cap) + kinkBonus(x2 - s, floor, cap);
      if (k > bestKink + 1e-9) { bestKink = k; bestShift = s; }
      const l = linearBonus(x1 + s, floor, cap) + linearBonus(x2 - s, floor, cap);
      if (l > bestLin + 1e-9) bestLin = l;
    }
    /* 모래주머니(Sandbagging): 실제 실력이 x1인데 목표를 10% 낮춰 잡으면(상대 달성률 x1/0.9) 늘어나는 보너스.
       보상을 달성률로 계산하면 선형 보상선에서도 늘어난다(목표와 보상을 떼어야 사라진다) */
    const sandbagKink = kinkBonus(x1 / 0.9, floor, cap) - kinkBonus(x1, floor, cap);
    const sandbagLin = linearBonus(x1 / 0.9, floor, cap) - linearBonus(x1, floor, cap);
    return {
      x1: x1, x2: x2, floor: floor, cap: cap,
      baseKink: baseKink, bestKink: bestKink, bestShift: bestShift,
      kinkGain: bestKink - baseKink,
      baseLin: baseLin, linGain: bestLin - baseLin,
      sandbagKink: sandbagKink, sandbagLin: sandbagLin,
      zone: x1 < floor - 10 ? "포기·이연(빅배스)" : x1 < floor ? "문턱 직전(무리한 밀어내기)" : x1 > cap ? "상한 초과(내년으로 숨기기)" : "정상 구간"
    };
  }

  /* 3. 채찍효과(Chen et al. 2000 하한 공식 + 시드 고정 다단계 시뮬레이션) */
  function bullwhipBound(L, p, tiers) {
    tiers = tiers === undefined ? 3 : tiers;
    const single = 1 + (2 * L) / p + (2 * L * L) / (p * p);
    const stages = [];
    for (let k = 0; k <= tiers; k++) {
      const decVar = Math.pow(single, k);
      const cenVar = k === 0 ? 1 : 1 + (2 * k * L) / p + (2 * (k * L) * (k * L)) / (p * p);
      stages.push({
        tier: k,
        decVar: decVar, decSd: Math.sqrt(decVar),
        cenVar: cenVar, cenSd: Math.sqrt(cenVar)
      });
    }
    return { L: L, p: p, tiers: tiers, single: single, stages: stages };
  }
  /* 이동평균 Order-Up-To 정책 시뮬레이션(실제 파동 시각화용, 시드 고정) */
  function bullwhipSim(L, p, tiers, n, seed) {
    tiers = tiers === undefined ? 3 : tiers;
    n = n === undefined ? 36 : n;
    const r = S.rng(seed || 7103);
    const warm = Math.max(p + 10, 24), tot = warm + n;
    /* 최종 수요: 평균 100, 표준편차 5 (5% 흔들림) */
    const d0 = [];
    for (let t = 0; t < tot; t++) d0.push(100 + 5 * r.normal());
    const series = [d0];
    for (let k = 1; k <= tiers; k++) {
      const prev = series[k - 1], q = [];
      for (let t = 0; t < tot; t++) {
        if (t < p) { q.push(prev[t]); continue; }
        let m1 = 0, m0 = 0;
        for (let i = 1; i <= p; i++) { m1 += prev[t - i + 1]; m0 += prev[t - i]; }
        m1 /= p; m0 /= p;
        /* Order-Up-To(L기간 리드타임): q_t = D_t + L * (Dhat_t - Dhat_{t-1}) */
        q.push(prev[t] + L * (m1 - m0));
      }
      series.push(q);
    }
    const trim = series.map((a) => a.slice(warm));
    const sds = trim.map((a) => S.sd(a));
    /* 규칙이 반품과 발주 취소를 막지 않으므로 발주가 음수로 내려갈 수 있다. 화면에서 알린다 */
    const mins = trim.map((a) => Math.min.apply(null, a));
    return { series: trim, sds: sds, mins: mins, ratios: sds.map((x) => x / sds[0]) };
  }

  /* 4. 공장 물리학: 리틀의 법칙(Little 1961) + 킹맨 VUT(Hopp & Spearman) + TOC */
  function factoryPhysics(u, cv, te, capPerDay, unitCost) {
    te = te === undefined ? 1.0 : te;          /* 순수 가공시간(일). 하루 100개를 한 묶음으로 가공 */
    capPerDay = capPerDay === undefined ? 100 : capPerDay; /* 병목 일 최대 생산량(개) */
    unitCost = unitCost === undefined ? 0.01 : unitCost;   /* 개당 변동원가(억원, 100만원) */
    const uClamped = Math.min(0.98, Math.max(0.05, u));
    const vFactor = cv * cv;                   /* (ca² + ce²) / 2, ca = ce = cv */
    const uFactor = uClamped / (1 - uClamped);
    const ctQueue = vFactor * uFactor * te;
    const ctTotal = te + ctQueue;
    const th = capPerDay * uClamped;           /* 일 산출량(개/일) */
    const wip = th * ctTotal;                  /* 리틀의 법칙: WIP = TH × CT */
    const wipCash = wip * unitCost;            /* 재공품에 묶인 운전자본(억원) */
    return {
      u: uClamped, cv: cv, te: te, th: th,
      ctQueue: ctQueue, ctTotal: ctTotal,
      wip: wip, wipCash: wipCash
    };
  }
  /* TOC vs 전부원가(Absorption): 판매량은 병목(800개)에 막혀 있는데 비병목 공정을 더 돌려 생산량을 늘릴 때 */
  function tocTrap(prodQty, salesQty, price, tvc, fixedCost) {
    salesQty = salesQty === undefined ? 800 : salesQty;
    price = price === undefined ? 1.0 : price;     /* 단위 판가(억원). 왼쪽 통과시간 그림과 다른, 대형 장비를 만드는 가상 공장 */
    tvc = tvc === undefined ? 0.4 : tvc;           /* 개당 재료비(억원) */
    fixedCost = fixedCost === undefined ? 360 : fixedCost;
    const q = Math.max(salesQty, prodQty);
    const invAdd = q - salesQty;
    const throughputProfit = salesQty * (price - tvc) - fixedCost; /* TOC 순이익: 팔린 만큼만 */
    const fixedPerUnit = fixedCost / q;
    const deferredFixed = invAdd * fixedPerUnit;
    const absProfit = throughputProfit + deferredFixed;            /* 전부원가 영업이익: 재고에 숨긴 고정비만큼 증가 */
    const cashFlow = throughputProfit - invAdd * tvc;              /* 현금흐름: 안 팔린 재료비만큼 오히려 감소 */
    return { prodQty: q, salesQty: salesQty, invAdd: invAdd, throughputProfit: throughputProfit, absProfit: absProfit, deferredFixed: deferredFixed, cashFlow: cashFlow };
  }

  /* 5. 체계적 경영관리 실증(Bloom et al. 2013 QJE) + 공장 손익 번역 */
  const WMS_BENCH = {
    source: "Bloom, Eifert, Mahajan, McKenzie & Roberts (2013, QJE)",
    sample: "인도 뭄바이 면직물 17개사 · 28개 공장 무작위 대조실험(RCT)",
    productivityPct: 16.6,   /* 1년차 생산성 +16.6% (요약 문구 약 17%) */
    defectCutPct: 50,        /* 품질 불량 약 50% 감소 */
    outputPct: 9.4,          /* 산출량 +9.4% */
    profitUsd: 325000        /* 공장당 연간 추정 추가 이익 약 $325,000 */
  };
  /* 가상 공장(매출 1,000억원, 불량원가 60억원, 가동손실 80억원, 재고 150억원)에 관리 체계 점수(1~5) 개선을 반영한 예시 모형 */
  function wmsSim(scoreFrom, scoreTo) {
    const rev = 1000, baseOp = 80, baseIc = 600, baseScrap = 60, baseInv = 150;
    const step = Math.max(0, scoreTo - scoreFrom);
    /* 점수 +1점(5점 척도) 개선당 가정(예시): 불량 25% 감축, 유효 산출 +4.5%(공헌이익률 35%), 재고 12% 감축 */
    const scrapSave = baseScrap * (1 - Math.pow(0.75, step));
    const revGain = rev * (Math.pow(1.045, step) - 1);
    const volOpGain = revGain * 0.35;
    const invRelease = baseInv * (1 - Math.pow(0.88, step));
    const newOp = baseOp + scrapSave + volOpGain;
    const newIc = baseIc - invRelease;
    return {
      scoreFrom: scoreFrom, scoreTo: scoreTo, step: step,
      baseOp: baseOp, newOp: newOp, opGain: newOp - baseOp,
      scrapSave: scrapSave, volOpGain: volOpGain, invRelease: invRelease,
      baseRoic: baseOp / baseIc, newRoic: newOp / newIc
    };
  }

  /* 6. 판단의 잡음(Kahneman·Sibony·Sunstein 2021): MSE = Bias² + Noise², 위원회 평균의 분산 축소 */
  function noiseModel(bias, noise, k, rho) {
    k = Math.max(1, Math.round(k));
    rho = Math.max(0, Math.min(0.99, rho));
    const mseSingle = bias * bias + noise * noise;
    const noiseVarAvg = (noise * noise) * (1 + (k - 1) * rho) / k;
    const noiseSdAvg = Math.sqrt(noiseVarAvg);
    const mseAvg = bias * bias + noiseVarAvg;
    /* 독립 채점(rho=0) 기준선 */
    const noiseSdIndep = noise / Math.sqrt(k);
    const mseIndep = bias * bias + noise * noise / k;
    return {
      bias: bias, noise: noise, k: k, rho: rho,
      mseSingle: mseSingle, rmseSingle: Math.sqrt(mseSingle),
      noiseShareSingle: (noise * noise) / Math.max(1e-9, mseSingle),
      noiseVarAvg: noiseVarAvg, noiseSdAvg: noiseSdAvg,
      mseAvg: mseAvg, rmseAvg: Math.sqrt(mseAvg),
      noiseSdIndep: noiseSdIndep, rmseIndep: Math.sqrt(mseIndep),
      varCutPct: 1 - noiseVarAvg / Math.max(1e-9, noise * noise)
    };
  }
  /* 투자심의 오판 확률 시뮬레이션: 진짜 NPV ~ N(5, 30), 심사 오차 ~ N(bias, noiseEff) */
  function committeeErrors(bias, noiseEff, n, seed) {
    n = n || 4000;
    const r = S.rng(seed || 8821);
    let fp = 0, fn = 0, lossFp = 0, lossFn = 0;
    for (let i = 0; i < n; i++) {
      const trueNpv = 5 + 30 * r.normal();
      const est = trueNpv + bias + noiseEff * r.normal();
      if (est > 0 && trueNpv <= 0) { fp++; lossFp += -trueNpv; }
      if (est <= 0 && trueNpv > 0) { fn++; lossFn += trueNpv; }
    }
    return { fpRate: fp / n, fnRate: fn / n, errRate: (fp + fn) / n, avgLoss: (lossFp + lossFn) / n };
  }

  /* 7. 전략 성과의 분산분해 벤치마크 비교 + 업종·기업 백분위 기대 ROA 계산 */
  const STRAT_BENCH = [
    { name: "Rumelt (1991, 미국 제조업)", ind: 8.32, iy: 7.84, corp: 0.80, firm: 46.37, other: 36.67, note: "FTC 제조업 1974~1977(Sample A, 원표 오차 36.87·합계 조정 36.67)" },
    { name: "McGahan·Porter (1997, 미국 전체)", ind: 18.68, iy: 0.0, corp: 4.33, firm: 31.71, other: 45.28, note: "Compustat 전 업종 1981~1994(연도 2.39·오차 48.40·본사-업종 공분산 −5.51)" },
    { name: "McGahan·Porter (1997, 미국 제조업)", ind: 10.81, iy: 0.0, corp: 0.0, firm: 35.45, other: 53.74, note: "Compustat 제조업 표본, 표 4(업종 10.81·사업 부문 35.45, 나머지는 연도 2.34·오차 53.67·공분산 합)" },
    { name: "Vanneste (2017, 16편 메타분석)", ind: 8.0, iy: 0.0, corp: 14.0, firm: 36.0, other: 42.0, note: "16편 18개 표본(N=225,183) 랜덤효과 분산 몫" },
    { name: "코스피 제조업 446곳(이 사이트 실증)", ind: 4.58, iy: 3.42, corp: 0.0, firm: 45.50, other: 46.50, note: "OpenDART 2016~2022(2,744건, 연도 0.79 + 일시 변동 45.71 = 46.50)" }
  ];
  /* 업종 백분위(pInd)·기업 백분위(pFirm)에 따른 기대 ROA(코스피 실증 평균 3.78%, σ_ind 1.24%p, σ_firm 3.91%p) */
  function expectedRoa(pInd, pFirm, mu, sdInd, sdFirm) {
    mu = mu === undefined ? 3.78 : mu;
    sdInd = sdInd === undefined ? 1.24 : sdInd;
    sdFirm = sdFirm === undefined ? 3.91 : sdFirm;
    const zI = S.normInv(Math.min(0.99, Math.max(0.01, pInd)));
    const zF = S.normInv(Math.min(0.99, Math.max(0.01, pFirm)));
    const dInd = sdInd * zI, dFirm = sdFirm * zF;
    return { mu: mu, zI: zI, zF: zF, dInd: dInd, dFirm: dFirm, roa: mu + dInd + dFirm };
  }

  return {
    stickyCost, kinkBonus, linearBonus, budgetGaming,
    bullwhipBound, bullwhipSim,
    factoryPhysics, tocTrap,
    WMS_BENCH, wmsSim,
    noiseModel, committeeErrors,
    STRAT_BENCH, expectedRoa
  };
});
