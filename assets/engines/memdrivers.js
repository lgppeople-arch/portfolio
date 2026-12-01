/* 메모리 시나리오 v2.4 보강 엔진: 수급 요인, 메모리 가격 설명 방법 비교, 정부 정책 덧씌우기.
   자료는 assets/data/mem-drivers.js(examples/memdrivers/build.py), 가치 계산은 assets/engines/memscen.js의 evaluate에 맡긴다.

   1) 수급 요인: 외국인 일별 순매수(조원)와 일별 수익률(%)을 네 동인(미국 10년물 금리 bp·반도체지수 %·VIX·원/달러 %)에 회귀.
      R²는 섀플리 값으로 동인마다 나눈다(동인끼리 상관이 커서 계수만 보면 몫이 흔들린다).
      수급 시나리오 = 한 달 동안의 동인 변화 Δx → 누적 외국인 순매수 b·Δx, 단기 수익률 b·Δx(절편 = 표본 기간의 평균 매도는 뺌).
      적정가 경로: 금리만 자기자본비용을 바꾼다(ΔCOE = 전이율 × Δ미국 10년물). 변동성·심리·환율의 단기 매매는 적정가를 바꾸지 않는다고 본다.
   2) 메모리 가격: Micron 회계연도 D램 ASP 변화(2007~2026, 20년)로 시계열 경험칙 다섯 가지를 표본 밖에서 검증하고,
      2027~29 가격 경로를 만들어 수급 모형(중심 시나리오)과 같은 손익·가치 계산에 넣는다.
   3) 정책: 증안펀드 매수(지수 비중 배분 × 외국인 매매 기울기), 증권거래세(회전율 × 세율 변화 ÷ 자기자본비용),
      배당소득 분리과세(배당수익률 × 세율 인하 × 과세 대상 몫), 법인세율.
   교육용 모형이며 투자 권유가 아니다. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MemDrivers = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* ---------- 선형대수: 정규방정식(작은 p) ---------- */
  function solve(A, b) {
    const n = A.length, M = A.map((r, i) => r.concat([b[i]]));
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-14) return null;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    return M.map((r, i) => r[n] / r[i]);
  }
  function inv(A) { const n = A.length; return A.map((_, j) => solve(A, A.map((__, i) => (i === j ? 1 : 0)))).reduce((acc, col, j) => { col.forEach((v, i) => { (acc[i] = acc[i] || [])[j] = v; }); return acc; }, []); }
  /* 최소제곱(절편 포함): b = (AᵀA)⁻¹Aᵀy, se = √(s² diag((AᵀA)⁻¹)), s² = SSE/(n − k) */
  function ols(X, y) {
    const n = y.length, A = X.map((r) => [1].concat(r)), k = A[0].length;
    const AtA = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (__, j) => A.reduce((s, r) => s + r[i] * r[j], 0)));
    const Aty = Array.from({ length: k }, (_, i) => A.reduce((s, r, t) => s + r[i] * y[t], 0));
    const b = solve(AtA, Aty); if (!b) return null;
    const fit = A.map((r) => r.reduce((s, v, i) => s + v * b[i], 0)), resid = y.map((v, i) => v - fit[i]);
    const my = y.reduce((s, v) => s + v, 0) / n, sst = y.reduce((s, v) => s + (v - my) * (v - my), 0), sse = resid.reduce((s, v) => s + v * v, 0);
    const s2 = sse / (n - k), Ai = inv(AtA), se = b.map((_, i) => Math.sqrt(s2 * Ai[i][i]));
    return { b: b, se: se, t: b.map((v, i) => v / se[i]), r2: 1 - sse / sst, sse: sse, sst: sst, sigma: Math.sqrt(s2), resid: resid, fit: fit, n: n, k: k };
  }
  /* R² 섀플리 분해: φⱼ = Σ_{S∌j} |S|!(p−|S|−1)!/p! [R²(S∪j) − R²(S)], Σφ = R²(전체) */
  function shapleyR2(X, y) {
    const p = X[0].length, memo = {}, fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
    const r2 = (mask) => { if (!mask) return 0; if (memo[mask] != null) return memo[mask]; const cols = []; for (let j = 0; j < p; j++) if (mask & (1 << j)) cols.push(j); const r = ols(X.map((row) => cols.map((j) => row[j])), y); return (memo[mask] = r ? r.r2 : 0); };
    const phi = Array.from({ length: p }, (_, j) => { let s = 0; for (let m = 0; m < (1 << p); m++) { if (m & (1 << j)) continue; let c = 0; for (let q = 0; q < p; q++) if (m & (1 << q)) c++; s += fact(c) * fact(p - c - 1) / fact(p) * (r2(m | (1 << j)) - r2(m)); } return s; });
    return { share: phi, total: r2((1 << p) - 1) };
  }

  /* ---------- 1) 수급 요인 ---------- */
  const CODES = { skh: "000660", sec: "005930" };
  const PASS = 0.5;   /* 한국 10년물이 미국 10년물을 따라가는 비율(가정). 자기자본비용의 무위험이자율 부분만 바꾼다 */
  const MONTH = 20;   /* 시나리오 한 달 = 20거래일 */
  function flowFit(D, co, what) {
    const c = CODES[co], y = D.flow[c][what || "F"], X = D.flow.X, r = ols(X, y);
    r.shap = shapleyR2(X, y); r.names = D.flow.short; return r;
  }
  /* 한 달 시나리오(동인 누적 변화 Δx: 금리 bp, 반도체지수 %, VIX 포인트, 원/달러 %) */
  function flowScenarios(D) {
    const nv = D.flow.nov;
    return [
      { id: "risk-on", name: "위험선호 회복", dx: [-25, 15, -8, -2], note: "금리 인하 기대 + 반도체 반등 + 원화 강세" },
      { id: "flat", name: "중립", dx: [0, 0, 0, 0], note: "동인 변화 없음(표본의 평균 매도 흐름은 뺌)" },
      { id: "rates", name: "금리 상승", dx: [40, -5, 3, 1], note: "미국 10년물 +40bp(인플레이션 재가속), 성장주 할인" },
      { id: "vol-fx", name: "변동성·원화 약세", dx: [10, -10, 10, 3], note: "VIX +10, 원/달러 +3%(약 1,370원), 반도체 −10%" },
      { id: "nov", name: "11월 재현", dx: nv.dx.map((v) => Math.round(v * 10) / 10), note: nv.from.slice(5).replace("-", ".") + "~" + nv.to.slice(5).replace("-", ".") + " 실제 누적 변화(" + nv.n + "거래일)" }
    ];
  }
  function flowScenario(D, co, dx, M) {
    const f = flowFit(D, co, "F"), r = flowFit(D, co, "R");
    const F = dx.reduce((s, v, i) => s + v * f.b[i + 1], 0), R = dx.reduce((s, v, i) => s + v * r.b[i + 1], 0);
    const out = { F: F, R: R / 100, bandF: f.sigma * Math.sqrt(MONTH), bandR: r.sigma * Math.sqrt(MONTH) / 100, dCoe: PASS * dx[0] / 1e4,
      parts: dx.map((v, i) => ({ F: v * f.b[i + 1], R: v * r.b[i + 1] / 100 })) };
    if (M) {
      const base = M.evaluate(co, M.CENTRAL).value, v = M.evaluate(co, M.CENTRAL, { dCoe: out.dCoe }).value;
      out.value = v; out.dValue = v / base - 1; out.base = base;
    }
    return out;
  }

  /* ---------- 2) 메모리 가격 설명 방법 ---------- */
  function aspSeries(D) { return { years: D.asp.map((r) => r[0]), pct: D.asp.map((r) => r[1]), d: D.asp.map((r) => Math.log(1 + r[1] / 100)) }; }
  const EXIT = 1.40;  /* 4Q26 연환산 가격 ÷ FY2026 평균(가정): 2026년 분기마다 약 15%씩 올랐다면 (1.15⁴ ÷ 평균) ≈ 1.40 */
  /* 각 방법: d(과거 연 로그 변화) → 앞으로 h년의 연 로그 변화. lift = 지금 수준이 마지막 연평균보다 높은 정도(로그) */
  const METHODS = [
    { id: "rw", name: "무작위 보행", kind: "기준선", idea: "내년 값 = 지금 값. 다른 방법이 이것보다 못하면 정보가 없는 것",
      f: (d, h) => new Array(h).fill(0) },
    { id: "drift", name: "원가 추세", kind: "경험칙", idea: "비트당 가격은 장기적으로 원가를 따라 매년 일정 비율로 내린다(20년 평균 로그 변화)",
      f: (d, h) => { const m = d.reduce((s, v) => s + v, 0) / d.length; return new Array(h).fill(m); } },
    { id: "regime", name: "국면 지속", kind: "경험칙 상관", idea: "오른 해 다음은 또 오를 확률, 내린 해 다음은 또 내릴 확률(2국면 마르코프)로 기대 변화를 낸다",
      f: (d, h) => { const s = regime(d); let p = d[d.length - 1] > 0 ? 1 : 0; const o = []; for (let k = 0; k < h; k++) { p = p * s.puu + (1 - p) * (1 - s.pdd); o.push(p * s.mu + (1 - p) * s.md); } return o; } },
    { id: "meanrev", name: "추세 회귀", kind: "경험칙 상관", idea: "가격 수준이 장기 추세선에서 벗어난 만큼 이듬해 되돌아온다(추세 이탈의 AR(1))",
      f: (d, h, lift) => { const n = d.length, L = cum(d), tr = linfit(L), dev = L.map((v, t) => v - tr.a - tr.b * t), fit = ols(dev.slice(0, -1).map((v) => [v]), d.slice(1)); const o = []; let lev = L[n - 1] + (lift || 0), t = n - 1; for (let k = 0; k < h; k++) { const g = fit.b[0] + fit.b[1] * (lev - tr.a - tr.b * t); o.push(g); lev += g; t++; } return o; } },
    { id: "cobweb", name: "거미집(증설 시차)", kind: "수요-공급 이론", idea: "올해 값이 오르면 증설이 2년 뒤 공급으로 나와 값을 누른다: Δp_t = a + b₁Δp_{t−1} + b₂Δp_{t−2}",
      f: (d, h) => { const n = d.length, X = [], y = []; for (let t = 2; t < n; t++) { X.push([d[t - 1], d[t - 2]]); y.push(d[t]); } const r = ols(X, y), hs = d.slice(); const o = []; for (let k = 0; k < h; k++) { const m = hs.length, g = r.b[0] + r.b[1] * hs[m - 1] + r.b[2] * hs[m - 2]; o.push(g); hs.push(g); } return o; } }
  ];
  function cum(d) { let s = 0; return d.map((v) => (s += v)); }
  function linfit(L) { const n = L.length, mx = (n - 1) / 2, my = L.reduce((s, v) => s + v, 0) / n; let sxy = 0, sxx = 0; L.forEach((v, t) => { sxy += (t - mx) * (v - my); sxx += (t - mx) * (t - mx); }); const b = sxy / sxx; return { a: my - b * mx, b: b }; }
  function regime(d) {
    const up = d.map((v) => v > 0); let nu = 0, uu = 0, nd = 0, dd = 0;
    for (let t = 1; t < d.length; t++) { if (up[t - 1]) { nu++; if (up[t]) uu++; } else { nd++; if (!up[t]) dd++; } }
    const ups = d.filter((v) => v > 0), dns = d.filter((v) => v <= 0), avg = (a) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
    /* 라플라스 보정(+1/+2): 짧은 표본에서 확률 0·1을 피한다 */
    const puu = (uu + 1) / (nu + 2), pdd = (dd + 1) / (nd + 2);
    return { puu: puu, pdd: pdd, mu: avg(ups), md: avg(dns), nu: nu, uu: uu, nd: nd, dd: dd, piUp: (1 - pdd) / (2 - puu - pdd) };
  }
  /* 표본 밖 검증: start 해부터 매년, 그 전해까지 자료만으로 그해를 예측. 오차는 로그 변화 기준 */
  function backtest(D, start) {
    const S = aspSeries(D), i0 = S.years.indexOf(start || 2013);
    return METHODS.map((m) => {
      const e = [], hit = [], fc = [];
      for (let i = i0; i < S.d.length; i++) { const f = m.f(S.d.slice(0, i), 1, 0)[0]; fc.push(f); e.push(S.d[i] - f); hit.push(f !== 0 && Math.sign(f) === Math.sign(S.d[i])); }
      const rm = (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);
      return { id: m.id, name: m.name, rmse: rm(e), rmseEx: rm(e.slice(0, -1)), hit: hit.filter(Boolean).length, n: hit.length, fc: fc, err: e };
    });
  }
  /* 하강기 경험칙: 연속으로 내린 해를 한 번의 하강으로 묶어 누적 낙폭과 길이 */
  function busts(D) {
    const S = aspSeries(D), out = []; let cur = null;
    S.pct.forEach((p, i) => { if (p < 0) { if (!cur) cur = { from: S.years[i], to: S.years[i], f: 1 }; cur.to = S.years[i]; cur.f *= 1 + p / 100; } else if (cur) { out.push(cur); cur = null; } });
    if (cur) out.push(cur);
    out.forEach((b) => { b.len = b.to - b.from + 1; b.drop = b.f - 1; });
    const g = Math.exp(out.reduce((s, b) => s + Math.log(b.f), 0) / out.length), len = out.reduce((s, b) => s + b.len, 0) / out.length;
    return { list: out, avgF: g, avgLen: len, worst: Math.min.apply(null, out.map((b) => b.f)), mild: Math.max.apply(null, out.map((b) => b.f)) };
  }
  /* 2027~29 가격 지수(4Q26 = 1) */
  function paths(D, M) {
    const S = aspSeries(D), lift = Math.log(EXIT), C = M.industry(M.CENTRAL), anchor = C[0].price.conv, B = busts(D);
    const toIdx = (g) => { let L = 0; return g.map((v) => Math.exp(L += v)); };
    const out = METHODS.map((m) => ({ id: m.id, name: m.name, kind: m.kind, idea: m.idea, g: m.f(S.d, 3, lift) })).map((x) => Object.assign(x, { idx: toIdx(x.g) }));
    out.push({ id: "bust", name: "하강기 경험칙", kind: "경험칙", idea: "2027년(계약가 닻 " + anchor.toFixed(2) + ")을 정점으로 과거 하강기 평균 낙폭(" + Math.round((B.avgF - 1) * 100) + "%, 평균 " + B.avgLen.toFixed(1) + "년)을 2년에 나눠 밟는다",
      idx: [anchor, anchor * Math.sqrt(B.avgF), anchor * B.avgF] });
    out.push({ id: "sd", name: "수요-공급 균형(중심)", kind: "수요-공급 이론", idea: "비트 수요·공급의 누적 갭 → 가격(k: 과잉 7.4, 부족 8.5), 2027년은 TrendForce 계약가 경로에 고정",
      idx: C.map((y) => y.price.conv) });
    return out;
  }
  /* 방법별 가격 경로를 중심 조합의 손익·가치에 넣는다: 범용 D램·낸드 시장가격 × (방법 지수 ÷ 중심 범용 D램 지수). HBM은 연 계약이라 그대로 */
  function valueByPath(M, co, idx, lv) {
    lv = lv || M.CENTRAL;
    const C = M.industry(lv), mult = idx.map((v, t) => v / C[t].price.conv);
    const r = M.evaluate(co, lv, { pxPath: { conv: mult, nand: mult } });
    return { value: r.value, upside: r.upside, op27: r.years[0].op, op29: r.years[2].op, mult: mult };
  }
  /* 모형의 부족 국면 반응 점검: 2026 말 갭(범용 −8%)을 가격식에 넣은 값과 Micron FY2026 실제(+180%) */
  function kCheck(D, M) { const act = 1 + D.asp[D.asp.length - 1][1] / 100; return { model: M.priceOfGap(M.START.gap.conv), actual: act, kNeeded: -Math.log(act) / M.START.gap.conv }; }

  /* ---------- 3) 정책 ---------- */
  const POL = {
    fundW: (D, co) => D.policy.mcap[CODES[co]] / D.policy.fund.kospiCap,       /* 지수형 매수의 종목 배분 ≈ 코스피 시가총액 비중 */
    divShare: 0.15,      /* 배당 분리과세의 혜택을 받는 개인 고액 배당소득자 보유 몫(가정) */
    divOfPay: 0.25,      /* 모형 환원율(배당 + 자사주) 중 현금배당 몫(가정). 나머지는 자사주 매입·소각 */
    divCut: 0.495 - 0.30 /* 최고 구간: 종합과세 최고 49.5%(지방세 포함) → 분리과세 최고 30% */
  };
  function policyItems(D, co, M, flowBeta) {
    const c = M.CO[co], base = M.evaluate(co, M.CENTRAL), v0 = base.value, coe = base.coe, P = D.policy;
    const w = POL.fundW(D, co), buy = P.fund.size * w, fundUp = flowBeta * buy;
    const stt = P.tax.stt[1] - P.tax.stt[0], turn = P.turnover[CODES[co]], sttV = -stt * turn / coe;
    const dps = base.years[0].eps * c.payout * POL.divOfPay, yld = dps / c.price, dCoeDiv = -yld * POL.divCut * POL.divShare;
    const divV = M.evaluate(co, M.CENTRAL, { dCoe: dCoeDiv }).value / v0 - 1;
    const corpV = M.evaluate(co, M.CENTRAL, { dTax: P.tax.corp }).value / v0 - 1;
    const credV = M.evaluate(co, M.CENTRAL, { dTax: -0.02 }).value / v0 - 1;
    return [
      { id: "fund", name: "증안펀드 집행(10.76조)", horizon: "단기 수급", short: fundUp, value: 0, calc: "지수형 매수 × 시총 비중 " + (w * 100).toFixed(0) + "%(코스피 시총 3,600조 하한 기준이라 비중은 상한) = " + buy.toFixed(2) + "조 × 외국인 매매 기울기 " + (flowBeta * 100).toFixed(1) + "%/조", w: w, buy: buy },
      { id: "fund2", name: "증안펀드 확대 집행(20조 가정)", horizon: "단기 수급", short: flowBeta * 20 * w, value: 0, calc: "확대 규모는 미정(11.25 출자 가능액 파악 단계). 20조는 가정" },
      { id: "stt", name: "증권거래세 0.15→0.20%(2026 시행)", horizon: "가치", short: 0, value: sttV, calc: "−Δ세율 " + (stt * 100).toFixed(2) + "%p × 연 회전율 " + Math.round(turn * 100) + "% ÷ 자기자본비용 " + (coe * 100).toFixed(1) + "%" },
      { id: "div", name: "배당소득 분리과세(최고 30%, 2026 시행)", horizon: "가치", short: 0, value: divV, calc: "2027 배당수익률 " + (yld * 100).toFixed(1) + "%(환원의 " + Math.round(POL.divOfPay * 100) + "%를 현금배당으로 가정) × 세율 인하 " + Math.round(POL.divCut * 100) + "%p × 혜택 몫 " + Math.round(POL.divShare * 100) + "% = 요구수익률 " + (dCoeDiv * 1e4).toFixed(1) + "bp" },
      { id: "corp", name: "법인세 +1%p", horizon: "가치", short: 0, value: corpV, calc: "유효세율 " + Math.round(c.tax * 100) + "% → " + Math.round((c.tax + P.tax.corp) * 100) + "%" },
      { id: "credit", name: "반도체 투자세액공제 확대(유효세율 −2%p 가정)", horizon: "가치", short: 0, value: credV, calc: "유효세율 " + Math.round(c.tax * 100) + "% → " + Math.round((c.tax - 0.02) * 100) + "%" }
    ];
  }
  /* 정책 묶음 시나리오: 항목 id → 적용 여부. 가치 효과는 곱으로, 단기 수급 효과는 더한다 */
  const POLICY_SCEN = [
    { id: "support", name: "지원 강화", on: ["fund2", "credit"], note: "증안펀드 확대 집행 + 세액공제 확대" },
    { id: "now", name: "현행(시행된 세제만)", on: ["stt", "div"], note: "2026 시행 거래세 인상·배당 분리과세. 증안펀드는 대기" },
    { id: "now-fund", name: "현행 + 증안펀드 집행", on: ["stt", "div", "fund"], note: "약정 10.76조 전액을 지수형으로 매수" },
    { id: "burden", name: "부담 확대", on: ["stt", "div", "corp"], note: "법인세 추가 인상, 증안펀드 미집행" }
  ];
  function policyScenario(items, on) {
    let v = 1, s = 0; items.forEach((it) => { if (on.indexOf(it.id) >= 0) { v *= 1 + it.value; s += it.short; } });
    return { value: v - 1, short: s };
  }

  return { solve, ols, shapleyR2, CODES, PASS, MONTH, flowFit, flowScenarios, flowScenario, aspSeries, EXIT, METHODS, regime, backtest, busts, paths, valueByPath, kCheck, POL, policyItems, POLICY_SCEN, policyScenario };
});
