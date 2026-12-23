/* 손익추정·롤링 포캐스트 엔진. 가상의 반도체 부품 회사 2026년(제품 3개, 달러 판매·달러 재료). 금액 백만원.
   1. 드라이버 손익: 매출 = 수량 × 달러 단가 × 환율, 변동원가 = 수량 × (달러 재료비 × 환율 + 원화 가공 변동비), 고정비
   2. 연간 전망 = 1~9월 실적 + 10~12월 드라이버 추정. 롤링 포캐스트는 같은 식으로 앞으로 12개월(2026.10~2027.9)
      추정 물량 = 최근 3개월 평균 물량 × (계획 계절성 ÷ 최근 3개월 계획 계절성 평균) × (1 + 물량 증감), 단가 = 9월 단가 × (1 + 단가 변화), 환율 = 가정
   3. 예실 차이 분해(영업이익, 1~9월 누계, 월·제품 단위로 계산해 합산):
      물량 = (실적 총수량 − 계획 총수량) × 계획 구성비 가중 계획 단위 공헌이익
      믹스 = Σ (실적 수량 − 실적 총수량 × 계획 구성비) × 계획 단위 공헌이익
      판매단가 = Σ 실적 수량 × (실적 − 계획 달러 단가) × 계획 환율
      재료비 = −Σ 실적 수량 × (실적 − 계획 달러 재료비) × 계획 환율, 가공비 = −Σ 실적 수량 × (실적 − 계획 원화 가공 변동비)
      환율 = Σ 실적 수량 × (실적 단가 − 실적 재료비) × (실적 − 계획 환율)   (달러 순노출 × 환율 차이)
      고정비 = −(실적 − 계획). 일곱 효과의 합 = 실적 영업이익 − 계획 영업이익
   4. 추정 정확도: 3~8월 말에 만든 1~3개월 앞 매출 추정(빈티지)을 실적과 비교해 시차별 MAPE·편향, 직전 달 실적을 그대로 쓴 순진한 추정과 비교
   SQL은 같은 결과를 내는 질의이며 scripts/check-sql.py가 DuckDB(없으면 SQLite)로 돌려 엔진과 맞춰 본다. */
(function (root, factory) {
  const node = typeof module === "object" && module.exports;
  const api = factory();
  if (node) module.exports = api; else root.ForecastEngine = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  const r2 = (v) => Math.round(v * 100) / 100;
  const PRODUCTS = [
    { product: "H", name: "고정밀 히터", price_usd: 600, mat_usd: 180, conv_krw: 120, base_qty: 1800 },
    { product: "E", name: "정전척", price_usd: 900, mat_usd: 300, conv_krw: 200, base_qty: 1200 },
    { product: "C", name: "범용 세라믹", price_usd: 30, mat_usd: 12, conv_krw: 10, base_qty: 18000 }
  ];
  const SEASON = [0.92, 0.94, 1.00, 0.98, 1.00, 1.04, 1.00, 0.98, 1.04, 1.04, 1.02, 1.04];
  const FX_PLAN = 1350, FX_ACT = [1360, 1375, 1390, 1410, 1420, 1405, 1395, 1415, 1430];
  const FIX_PLAN = 1400, FIX_ACT = [1395, 1402, 1398, 1405, 1410, 1404, 1418, 1422, 1425];
  /* 실적: 히터는 물량이 계획보다 점점 약하고 단가가 분기마다 1% 내림, 정전척은 물량·단가 모두 강함, 범용은 물량만 늘고 단가가 내림 */
  const ACT = {
    H: { vol: [0.99, 0.98, 0.97, 0.95, 0.94, 0.93, 0.92, 0.91, 0.90], price: [600, 600, 600, 594, 594, 594, 588, 588, 588], mat: [180, 180, 182, 184, 184, 184, 186, 186, 186], conv: [120, 120, 121, 123, 124, 124, 124, 125, 125] },
    E: { vol: [1.02, 1.04, 1.05, 1.07, 1.08, 1.10, 1.11, 1.12, 1.13], price: [900, 900, 900, 918, 918, 918, 918, 918, 918], mat: [300, 300, 300, 302, 302, 302, 304, 304, 304], conv: [200, 200, 199, 198, 198, 198, 197, 197, 196] },
    C: { vol: [1.03, 1.04, 1.05, 1.05, 1.06, 1.06, 1.07, 1.07, 1.08], price: [30, 30, 30, 29.5, 29.5, 29.5, 29, 29, 29], mat: [12, 12, 12.2, 12.3, 12.3, 12.3, 12.4, 12.4, 12.4], conv: [10, 10, 10, 10, 10, 10, 10, 10, 10] }
  };
  /* 추정 빈티지: k월 말에 만든 k+1~k+3월 수량 추정. 시차가 길수록 낙관(하키 스틱) + 정해진 잡음 */
  const BIAS = [0, 0.015, 0.035, 0.06], WIG = [0.012, -0.018, 0.009, -0.006, 0.021, -0.014, 0.004, -0.011, 0.016];

  function build() {
    const product = PRODUCTS.map((p) => ({ product: p.product, name: p.name, price_usd: p.price_usd, mat_usd: p.mat_usd, conv_krw: p.conv_krw }));
    const plan = [], actual = [], fx = [], fixed = [], vintage = [];
    for (let m = 1; m <= 12; m++) {
      PRODUCTS.forEach((p) => plan.push({ month: m, product: p.product, qty: Math.round(p.base_qty * SEASON[m - 1]), price_usd: p.price_usd, mat_usd: p.mat_usd, conv_krw: p.conv_krw }));
      fx.push({ month: m, plan_fx: FX_PLAN, actual_fx: m <= 9 ? FX_ACT[m - 1] : null });
      fixed.push({ month: m, plan_fixed: FIX_PLAN, actual_fixed: m <= 9 ? FIX_ACT[m - 1] : null });
    }
    PRODUCTS.forEach((p) => { for (let m = 1; m <= 9; m++) { const a = ACT[p.product]; actual.push({ month: m, product: p.product, qty: Math.round(p.base_qty * SEASON[m - 1] * a.vol[m - 1]), price_usd: a.price[m - 1], mat_usd: a.mat[m - 1], conv_krw: a.conv[m - 1] }); } });
    actual.sort((a, b) => a.month - b.month || "HEC".indexOf(a.product) - "HEC".indexOf(b.product));
    for (let k = 3; k <= 8; k++) for (let h = 1; h <= 3 && k + h <= 9; h++) PRODUCTS.forEach((p, j) => {
      const a = actual.find((x) => x.month === k + h && x.product === p.product);
      vintage.push({ made: k, target: k + h, product: p.product, qty_fc: Math.round(a.qty * (1 + BIAS[h] + WIG[(k + h + j) % 9])) });
    });
    return { product: product, plan: plan, actual: actual, fx: fx, fixed: fixed, vintage: vintage };
  }
  const DATA = build();
  const DEFAULTS = { fxF: 1420, priceChg: -0.01, volChg: 0, months: 12 };

  /* 행 하나의 손익(백만원) */
  const line = (q, p, m, v, x) => ({ rev: q * p * x / 1e6, varc: q * (m * x / 1e6 + v / 1e3), cm: q * ((p - m) * x / 1e6 - v / 1e3) });
  function monthPL(rows, fxv, fix) {
    const L = rows.map((r) => line(r.qty, r.price_usd, r.mat_usd, r.conv_krw, fxv));
    return { rev: sum(L.map((l) => l.rev)), cm: sum(L.map((l) => l.cm)), fixed: fix, op: sum(L.map((l) => l.cm)) - fix };
  }

  /* ---------- 2. 롤링 포캐스트 ---------- */
  function rolling(d, o) {
    d = d || DATA; o = Object.assign({}, DEFAULTS, o || {});
    const last = 9, out = [];
    const recent = [7, 8, 9], seasonR = sum(recent.map((m) => SEASON[m - 1])) / 3;
    for (let k = 1; k <= o.months; k++) {
      const m = last + k, mm = ((m - 1) % 12) + 1, yr = m > 12 ? 2027 : 2026;
      const rows = PRODUCTS.map((p) => {
        const hist = d.actual.filter((a) => a.product === p.product && recent.includes(a.month)), avg = sum(hist.map((a) => a.qty)) / 3, l9 = hist.find((a) => a.month === 9);
        return { product: p.product, qty: avg * SEASON[mm - 1] / seasonR * (1 + o.volChg), price_usd: l9.price_usd * (1 + o.priceChg), mat_usd: l9.mat_usd, conv_krw: l9.conv_krw };
      });
      const pl = monthPL(rows, o.fxF, FIX_ACT[8]);
      out.push(Object.assign({ ym: yr + "-" + String(mm).padStart(2, "0"), month: mm, year: yr, rows: rows }, pl));
    }
    return out;
  }

  /* ---------- 1~2. 월별 계획·실적·전망과 연간 전망 ---------- */
  function outlook(d, o) {
    d = d || DATA; o = Object.assign({}, DEFAULTS, o || {});
    const R = rolling(d, o), months = [];
    for (let m = 1; m <= 12; m++) {
      const plan = monthPL(d.plan.filter((r) => r.month === m), FX_PLAN, FIX_PLAN);
      const act = m <= 9 ? monthPL(d.actual.filter((r) => r.month === m), FX_ACT[m - 1], FIX_ACT[m - 1]) : null;
      const fc = m > 9 ? R[m - 10] : null;
      months.push({ month: m, plan: plan, actual: act, forecast: fc, best: act || fc });
    }
    const tot = (k, f) => sum(months.map((x) => (f(x) ? f(x)[k] : 0)));
    return { months: months, rolling: R,
      plan: { rev: tot("rev", (x) => x.plan), op: tot("op", (x) => x.plan) },
      outlook: { rev: tot("rev", (x) => x.best), op: tot("op", (x) => x.best) },
      ytd: { planRev: sum(months.slice(0, 9).map((x) => x.plan.rev)), planOp: sum(months.slice(0, 9).map((x) => x.plan.op)), rev: sum(months.slice(0, 9).map((x) => x.actual.rev)), op: sum(months.slice(0, 9).map((x) => x.actual.op)) },
      r12: { rev: sum(R.slice(0, 12).map((x) => x.rev)), op: sum(R.slice(0, 12).map((x) => x.op)) } };
  }

  /* ---------- 3. 예실 차이 분해(1~9월 누계) ---------- */
  function bridge(d, upTo) {
    d = d || DATA; const M = upTo || 9;
    const e = { volume: 0, mix: 0, price: 0, material: 0, conversion: 0, fx: 0, fixed: 0, interaction: 0 };
    const byProd = {}; PRODUCTS.forEach((p) => { byProd[p.product] = { volume: 0, mix: 0, price: 0, material: 0, conversion: 0, fx: 0 }; });
    let opP = 0, opA = 0;
    for (let m = 1; m <= M; m++) {
      const P = d.plan.filter((r) => r.month === m), A = d.actual.filter((r) => r.month === m), xa = FX_ACT[m - 1], xb = FX_PLAN;
      const Qb = sum(P.map((r) => r.qty)), Qa = sum(A.map((r) => r.qty));
      const cb = {}, sh = {}; P.forEach((r) => { cb[r.product] = (r.price_usd - r.mat_usd) * xb / 1e6 - r.conv_krw / 1e3; sh[r.product] = r.qty / Qb; });
      const wcm = sum(P.map((r) => sh[r.product] * cb[r.product]));
      A.forEach((a) => {
        const b = P.find((r) => r.product === a.product), bp = byProd[a.product];
        const vol = (Qa - Qb) * sh[a.product] * wcm, mix = (a.qty - Qa * sh[a.product]) * cb[a.product];
        const price = a.qty * (a.price_usd - b.price_usd) * xb / 1e6, mat = -a.qty * (a.mat_usd - b.mat_usd) * xb / 1e6, conv = -a.qty * (a.conv_krw - b.conv_krw) / 1e3;
        const fxe = a.qty * (a.price_usd - a.mat_usd) * (xa - xb) / 1e6;
        e.interaction += a.qty * ((a.price_usd - b.price_usd) - (a.mat_usd - b.mat_usd)) * (xa - xb) / 1e6;
        bp.volume += vol; bp.mix += mix; bp.price += price; bp.material += mat; bp.conversion += conv; bp.fx += fxe;
        e.volume += vol; e.mix += mix; e.price += price; e.material += mat; e.conversion += conv; e.fx += fxe;
      });
      e.fixed += -(FIX_ACT[m - 1] - FIX_PLAN);
      opP += monthPL(P, xb, FIX_PLAN).op; opA += monthPL(A, xa, FIX_ACT[m - 1]).op;
    }
    e.total = e.volume + e.mix + e.price + e.material + e.conversion + e.fx + e.fixed;
    return { effects: e, byProduct: byProd, opPlan: opP, opActual: opA, diff: opA - opP };
  }

  /* ---------- 4. 추정 정확도 ---------- */
  function accuracy(d) {
    d = d || DATA;
    const actRev = (m) => sum(d.actual.filter((a) => a.month === m).map((a) => a.qty * a.price_usd * FX_ACT[m - 1] / 1e6));
    const rows = [];
    for (let k = 3; k <= 8; k++) for (let h = 1; h <= 3 && k + h <= 9; h++) {
      const t = k + h, V = d.vintage.filter((v) => v.made === k && v.target === t);
      /* 추정 매출 = 추정 수량 × 추정 시점(k월) 단가 × k월 환율. 순진한 추정 = k월 매출 그대로 */
      const fc = sum(V.map((v) => { const a = d.actual.find((x) => x.month === k && x.product === v.product); return v.qty_fc * a.price_usd * FX_ACT[k - 1] / 1e6; }));
      /* 1절의 드라이버 방식을 k월 말로 되돌린 추정: 최근 3개월 평균 수량 × 계획 계절성 비율, 단가·환율은 k월 */
      const seasonK = (SEASON[k - 3] + SEASON[k - 2] + SEASON[k - 1]) / 3;
      const drv = sum(PRODUCTS.map((p) => {
        const hist = d.actual.filter((x) => x.product === p.product && x.month > k - 3 && x.month <= k), last = hist.find((x) => x.month === k);
        return sum(hist.map((x) => x.qty)) / 3 * SEASON[t - 1] / seasonK * last.price_usd * FX_ACT[k - 1] / 1e6;
      }));
      const act = actRev(t), naive = actRev(k);
      rows.push({ made: k, target: t, lag: h, fc: fc, actual: act, naive: naive, driver: drv, err: fc / act - 1, errNaive: naive / act - 1, errDriver: drv / act - 1 });
    }
    const byLag = [1, 2, 3].map((h) => {
      const R = rows.filter((r) => r.lag === h), n = R.length;
      return { lag: h, n: n, mape: sum(R.map((r) => Math.abs(r.err))) / n, bias: sum(R.map((r) => r.err)) / n, mapeNaive: sum(R.map((r) => Math.abs(r.errNaive))) / n,
        mapeDriver: sum(R.map((r) => Math.abs(r.errDriver))) / n, biasDriver: sum(R.map((r) => r.errDriver)) / n };
    });
    return { rows: rows, byLag: byLag };
  }

  /* ---------- SQL ---------- */
  const SQL = [
    { id: "q1", title: "연간 전망 = 1~9월 실적 + 10~12월 추정(제품별 매출)", sql:
`WITH act AS (           -- 1~9월 실적: 수량 × 달러 단가 × 그달 실제 환율
  SELECT a.product, SUM(a.qty * a.price_usd * f.actual_fx) / 1e6 AS rev
  FROM actual a JOIN fx f ON f.month = a.month
  GROUP BY a.product),
pln AS (               -- 연간 계획: 계획 환율
  SELECT p.product, SUM(p.qty * p.price_usd * f.plan_fx) / 1e6 AS rev
  FROM plan p JOIN fx f ON f.month = p.month
  GROUP BY p.product),
fc AS (                -- 10~12월 추정(엔진이 드라이버로 만든 표, 기본 가정)
  SELECT product, SUM(qty * price_usd * fx) / 1e6 AS rev
  FROM forecast_q4 GROUP BY product)
SELECT pln.product, pln.rev AS plan_rev, act.rev AS ytd_rev, fc.rev AS q4_fc_rev,
       act.rev + fc.rev AS outlook_rev,
       act.rev + fc.rev - pln.rev AS gap_rev
FROM pln JOIN act ON act.product = pln.product JOIN fc ON fc.product = pln.product
ORDER BY pln.product` },
    { id: "q2", title: "예실 영업이익 차이 분해(1~9월, 물량·믹스·단가·재료비·가공비·환율·고정비)", sql:
`WITH b AS (            -- 계획: 월별 총수량, 구성비, 계획 단위 공헌이익(백만원)
  SELECT p.month, p.product, p.qty, p.price_usd, p.mat_usd, p.conv_krw, f.plan_fx AS xb, f.actual_fx AS xa,
         p.qty * 1.0 / SUM(p.qty) OVER (PARTITION BY p.month) AS sh,
         (p.price_usd - p.mat_usd) * f.plan_fx / 1e6 - p.conv_krw / 1e3 AS cb
  FROM plan p JOIN fx f ON f.month = p.month
  WHERE p.month <= 9),
w AS (SELECT month, SUM(sh * cb) AS wcm, SUM(qty) AS qb FROM b GROUP BY month),
a AS (SELECT month, product, qty, price_usd, mat_usd, conv_krw,
             SUM(qty) OVER (PARTITION BY month) AS qa FROM actual),
e AS (
  SELECT (a.qa - w.qb) * b.sh * w.wcm                              AS volume,
         (a.qty - a.qa * b.sh) * b.cb                               AS mix,
         a.qty * (a.price_usd - b.price_usd) * b.xb / 1e6           AS price,
         -a.qty * (a.mat_usd - b.mat_usd) * b.xb / 1e6              AS material,
         -a.qty * (a.conv_krw - b.conv_krw) / 1e3                   AS conversion,
         a.qty * (a.price_usd - a.mat_usd) * (b.xa - b.xb) / 1e6    AS fx
  FROM a JOIN b ON b.month = a.month AND b.product = a.product
         JOIN w ON w.month = a.month)
SELECT SUM(volume) AS volume, SUM(mix) AS mix, SUM(price) AS price, SUM(material) AS material,
       SUM(conversion) AS conversion, SUM(fx) AS fx,
       (SELECT -SUM(actual_fixed - plan_fixed) FROM fixed WHERE month <= 9) AS fixed_cost
FROM e` },
    { id: "q3", title: "추정 정확도: 시차별 MAPE·편향과 순진한 추정", sql:
`WITH ar AS (           -- 월 실적 매출
  SELECT a.month, SUM(a.qty * a.price_usd * f.actual_fx) / 1e6 AS rev
  FROM actual a JOIN fx f ON f.month = a.month GROUP BY a.month),
fc AS (                -- k월 말 빈티지: 추정 수량 × k월 단가 × k월 환율
  SELECT v.made, v.target, v.target - v.made AS lag,
         SUM(v.qty_fc * a.price_usd * f.actual_fx) / 1e6 AS fc
  FROM vintage v
  JOIN actual a ON a.month = v.made AND a.product = v.product
  JOIN fx f ON f.month = v.made
  GROUP BY v.made, v.target),
err AS (
  SELECT fc.lag, fc.fc / t.rev - 1 AS e, k.rev / t.rev - 1 AS e_naive
  FROM fc JOIN ar t ON t.month = fc.target JOIN ar k ON k.month = fc.made)
SELECT lag, COUNT(*) AS n,
       AVG(ABS(e)) AS mape, AVG(e) AS bias, AVG(ABS(e_naive)) AS mape_naive
FROM err GROUP BY lag ORDER BY lag` },
    { id: "q4", title: "롤링 추정의 출발점: 제품별 3개월 이동평균 수량", sql:
`SELECT * FROM (       -- 창 함수는 WHERE보다 먼저 계산되도록 안쪽에서
  SELECT month, product, qty,
         AVG(qty * 1.0) OVER (PARTITION BY product ORDER BY month
                              ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS qty_ma3
  FROM actual) t
WHERE month >= 7
ORDER BY month, product` }
  ];
  const SAVE_AS = {};

  function q4table(o) {
    const R = rolling(DATA, Object.assign({}, DEFAULTS, o || {})).slice(0, 3), out = [];
    R.forEach((m) => m.rows.forEach((r) => out.push({ month: m.month, product: r.product, qty: r.qty, price_usd: r.price_usd, fx: DEFAULTS.fxF })));
    return out;
  }
  DATA.forecast_q4 = q4table();

  function expected() {
    const O = outlook(DATA), B = bridge(DATA), A = accuracy(DATA);
    const pr = (m, k) => sum(DATA[k].filter((r) => r.product === m && (k !== "plan" || true)).map((r) => r.qty * r.price_usd * (k === "plan" ? FX_PLAN : FX_ACT[r.month - 1]))) / 1e6;
    const q1 = PRODUCTS.map((p) => p.product).sort().map((pp) => {
      const plan = pr(pp, "plan"), ytd = pr(pp, "actual"), fc = sum(DATA.forecast_q4.filter((r) => r.product === pp).map((r) => r.qty * r.price_usd * r.fx)) / 1e6;
      return { product: pp, plan_rev: plan, ytd_rev: ytd, q4_fc_rev: fc, outlook_rev: ytd + fc, gap_rev: ytd + fc - plan };
    });
    const e = B.effects;
    const ma = []; DATA.actual.filter((a) => a.month >= 7).forEach((a) => {
      const h = DATA.actual.filter((x) => x.product === a.product && x.month <= a.month && x.month >= Math.max(1, a.month - 2));
      ma.push({ month: a.month, product: a.product, qty: a.qty, qty_ma3: sum(h.map((x) => x.qty)) / h.length });
    });
    ma.sort((a, b) => a.month - b.month || a.product.localeCompare(b.product));
    return {
      q1: q1,
      q2: [{ volume: e.volume, mix: e.mix, price: e.price, material: e.material, conversion: e.conversion, fx: e.fx, fixed_cost: e.fixed }],
      q3: A.byLag.map((l) => ({ lag: l.lag, n: l.n, mape: l.mape, bias: l.bias, mape_naive: l.mapeNaive })),
      q4: ma,
      _outlook: O
    };
  }

  return { DATA: DATA, DEFAULTS: DEFAULTS, PRODUCTS: PRODUCTS, SEASON: SEASON, FX_PLAN: FX_PLAN, FX_ACT: FX_ACT, FIX_PLAN: FIX_PLAN, FIX_ACT: FIX_ACT, line: line, monthPL: monthPL, rolling: rolling, outlook: outlook, bridge: bridge, accuracy: accuracy, SQL: SQL, SAVE_AS: SAVE_AS, expected: expected, r2: r2 };
});
