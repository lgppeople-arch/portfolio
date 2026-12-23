/* 사업부 손익배부 엔진. 가상의 부품 회사, 사업부 넷, 연간. 금액 억원.
   1. 손익 단계: 외부 매출 + 사내 매출 − 변동비 − 사내 매입 = 공헌이익, − 통제 가능 고정비 = 통제가능이익, − 전용 설비비 = 사업부이익, − 공통비 배부 = 배부 후 이익
      사내 매출과 사내 매입은 회사 합계에서 서로 지워진다
   2. 공통비 배부: 비용 묶음마다 기준(쓴 양)을 정해 나눈다. 원인이 없는 본사비는 나누지 않고 본사에 남긴다("hq")
      사업부 이익 합계 − 본사에 남긴 비용 = 회사 영업이익(기준을 바꿔도 같다)
   3. 배부율: 실제 단일(실제 원가 ÷ 실제 사용량), 예산 단일(예산 단가 × 실제 사용량), 이중(고정비 = 약정 비율, 변동비 = 예산 단가 × 실제 사용량)
   4. 철수 판단: 사라지는 이익 = 통제가능이익(전용 설비비는 이미 쓴 돈), 줄어드는 비용 = 배부액 × 회피 비율
   5. 따로 사는 값과 견주기: 혼자 쓸 때의 원가 c(S)로 코어(어느 묶음도 따로 사는 것보다 더 내지 않는다)와 섀플리 값
   SQL은 같은 결과를 내는 질의이며 scripts/check-sql.py가 확인한다. */
(function (root, factory) {
  const node = typeof module === "object" && module.exports;
  const api = factory();
  if (node) module.exports = api; else root.BuPl = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  const BU = ["반도체 부품", "디스플레이 부품", "산업용 세라믹", "신사업"];
  const row = (f) => BU.map((b, i) => f(b, i));
  const col = { rev: [1200, 800, 500, 200], vari: [600, 480, 320, 120], ctrl: [200, 130, 80, 50], own: [90, 60, 30, 14] };
  /* 사내 거래: 산업용 세라믹이 만든 소재 1,000톤을 반도체 부품이 산다. 단가 만원/톤, 금액 억원 = 톤 × 만원 ÷ 10,000 */
  const IC = { from: 2, to: 0, ton: 1000, price: 600, vc: 400, market: 600 };
  /* 비용 묶음: [이름, 금액, 기본 기준, 철수하면 줄어드는 비율, 기준을 고른 까닭] */
  const POOLS = [
    ["IT 시스템", 40, "인원", 0.2, "계정과 장비가 사람 수를 따라간다"],
    ["인사·총무", 36, "인원", 0.3, "급여·복리후생·채용 일이 사람 수만큼 생긴다"],
    ["건물·시설", 30, "면적", 0, "임차료와 관리비가 차지한 넓이에서 나온다"],
    ["공용 세정 공정", 28, "세정 시간", 0.3, "설비를 쓴 시간만큼 약품과 인력이 든다"],
    ["공용 열처리 공정", 36, "열처리 시간", 0.3, "시간당 전력비가 가장 커서 따로 떼어 나눈다"],
    ["공용 정밀검사 공정", 20, "정밀검사 시간", 0.3, "검사 장비를 쓴 시간이 기록된다"],
    ["품질 분석실", 45, "시험 건수", 0.4, "시험 한 건마다 장비 시간과 시약이 든다"],
    ["공통 연구소", 60, "연구 프로젝트", 0.5, "프로젝트마다 맡긴 사업부가 있어 투입 시간으로 나눈다"],
    ["영업지원", 26, "매출액", 0.3, "수주와 고객 대응 일이 매출 규모와 비슷하게 움직인다"],
    ["경영진·브랜드·감사", 55, "hq", 0, "어느 사업부가 늘려도 줄여도 그대로다"]
  ];
  const HOURS = { "세정 시간": [11000, 7000, 800, 1200], "열처리 시간": [3000, 1500, 6600, 900], "정밀검사 시간": [4000, 2400, 400, 1200] };
  const DRV = Object.assign({ "인원": [420, 300, 200, 80], "연구 프로젝트": [14000, 5000, 2000, 9000] }, HOURS, {
    "공정 시간 합계": BU.map((_, i) => sum(Object.keys(HOURS).map((k) => HOURS[k][i]))), "매출액": col.rev, "면적": [9000, 7000, 7500, 1500], "시험 건수": [5200, 2400, 600, 1800] });
  /* 품질 분석실: 예산 고정비 27 + 변동 단가 18만원/건 × 10,000건 = 45. 실제는 디스플레이 부품의 시험만 1,000건 줄었다 */
  const LAB = { fix: 27, vr: 0.0018, plan: DRV["시험 건수"], act: [5200, 1400, 600, 1800], cost: 47.1 };
  const DATA = {
    bu_pl: row((b, i) => ({ bu: b, seq: i + 1, revenue: col.rev[i], variable_cost: col.vari[i], controllable_fixed: col.ctrl[i], own_asset_cost: col.own[i] })),
    internal_sale: [{ seller: BU[IC.from], buyer: BU[IC.to], ton: IC.ton, price: IC.price, unit_vc: IC.vc }],
    cost_pool: POOLS.map((p) => ({ pool: p[0], amount: p[1], driver: p[2] === "hq" ? "본사에 남김" : p[2] })),
    driver_qty: [].concat.apply([], Object.keys(DRV).map((d) => row((b, i) => ({ driver: d, bu: b, qty: DRV[d][i] })))),
    lab_usage: row((b, i) => ({ bu: b, seq: i + 1, plan_qty: LAB.plan[i], actual_qty: LAB.act[i] })),
    lab_cost: [{ budget_fixed: LAB.fix, budget_unit_vc: LAB.vr, actual_cost: LAB.cost }]
  };

  /* 1. 손익 단계(배부 전). price: 사내 단가(만원/톤) */
  function stages(price) {
    const p = price == null ? IC.price : price, amt = IC.ton * p / 10000, vc = IC.ton * IC.vc / 10000;
    const rows = row((b, i) => {
      const inS = i === IC.from ? amt : 0, inB = i === IC.to ? amt : 0, v = col.vari[i] + (i === IC.from ? vc : 0);
      const cm = col.rev[i] + inS - v - inB, ctl = cm - col.ctrl[i];
      return { bu: b, rev: col.rev[i], inSale: inS, vari: v, inBuy: inB, cm: cm, ctrl: col.ctrl[i], ctl: ctl, own: col.own[i], seg: ctl - col.own[i] };
    });
    const total = { bu: "회사" };
    ["rev", "inSale", "vari", "inBuy", "cm", "ctrl", "ctl", "own", "seg"].forEach((k) => { total[k] = sum(rows.map((r) => r[k])); });
    return { rows: rows, total: total };
  }
  /* 2. 배부. pick: 묶음마다 기준 이름 또는 "hq" */
  const CAUSE = POOLS.map((p) => p[2]), all = (d) => POOLS.map(() => d);
  function allocate(pick, price) {
    pick = pick || CAUSE;
    const S = stages(price), pools = POOLS.map((p, k) => {
      const d = DRV[pick[k]], t = d ? sum(d) : 0;
      return { pool: p[0], amount: p[1], driver: pick[k], parts: d ? d.map((q) => p[1] * q / t) : row(() => 0), hq: d ? 0 : p[1] };
    });
    const charge = row((_, i) => sum(pools.map((p) => p.parts[i]))), hq = sum(pools.map((p) => p.hq)), after = S.rows.map((r, i) => r.seg - charge[i]);
    return { stages: S, pools: pools, charge: charge, hq: hq, after: after, op: sum(after) - hq };
  }
  /* 공용 공정 비용: 공정마다 따로 나눌 때(split)와 세 공정 시간을 더해 한 번에 나눌 때(lump) */
  function process() {
    const P = allocate().pools.filter((p) => HOURS[p.driver]), h = DRV["공정 시간 합계"], amt = sum(P.map((p) => p.amount));
    return { rows: P.map((p) => ({ pool: p.pool, amount: p.amount, hours: sum(HOURS[p.driver]), rate: p.amount * 1e4 / sum(HOURS[p.driver]) })), amount: amt, rate: amt * 1e4 / sum(h),
      split: row((_, i) => sum(P.map((p) => p.parts[i]))), lump: h.map((x) => amt * x / sum(h)) };
  }
  /* 3. 배부율 세 가지. 반환: 사업부별 청구액과 공통부서에 남는 금액 */
  function rates(act, cost) {
    act = act || LAB.act; cost = cost == null ? LAB.cost : cost;
    const q = sum(act), q0 = sum(LAB.plan), bRate = LAB.fix / q0 + LAB.vr, aRate = q > 0 ? cost / q : 0;
    const one = (f) => { const c = act.map(f); return { charge: c, left: cost - sum(c) }; };
    return { plan: LAB.plan.map((x) => x * bRate), aRate: aRate, bRate: bRate, actual: one((x) => x * aRate), budget: one((x) => x * bRate), dual: one((x, i) => LAB.fix * LAB.plan[i] / q0 + LAB.vr * x),
      spend: cost - LAB.fix - LAB.vr * q, idle: LAB.fix * (1 - q / q0) };
  }
  /* 4. 철수 판단. avoid: 묶음마다 줄어드는 비율(없으면 기본값) */
  function exit(i, avoid) {
    const A = allocate(), r = A.stages.rows[i], av = avoid || POOLS.map((p) => p[3]);
    const saved = A.pools.map((p, k) => p.parts[i] * av[k]);
    return { after: A.after[i], seg: r.seg, lost: r.ctl, own: r.own, saved: sum(saved), savedBy: saved, change: sum(saved) - r.ctl, need: r.ctl / A.charge[i], charge: A.charge[i] };
  }
  /* 5. 분석실을 따로 차릴 때의 원가: 고정비는 규모의 0.6제곱(설비비 추정에 쓰는 6/10 법칙), 변동비는 건당 같음 */
  const EXPO = 0.6;
  const alone = (q) => q > 0 ? LAB.fix * Math.pow(q / sum(LAB.plan), EXPO) + LAB.vr * q : 0;
  function core(charge) {
    const n = BU.length, out = [];
    for (let m = 1; m < (1 << n) - 1; m++) {
      const S = row((_, i) => i).filter((i) => m & (1 << i)), c = alone(sum(S.map((i) => LAB.plan[i]))), x = sum(S.map((i) => charge[i]));
      out.push({ S: S, name: S.map((i) => BU[i]).join(" + "), alone: c, pay: x, over: x - c });
    }
    return out;
  }
  function shapley() {
    const n = BU.length, f = [1, 1, 2, 6, 24], phi = row(() => 0);
    for (let m = 0; m < (1 << n); m++) {
      const S = row((_, i) => i).filter((i) => m & (1 << i)), q = sum(S.map((i) => LAB.plan[i]));
      for (let i = 0; i < n; i++) if (!(m & (1 << i))) phi[i] += f[S.length] * f[n - S.length - 1] / f[n] * (alone(q + LAB.plan[i]) - alone(q));
    }
    return phi;
  }

  const SQL = [
    { id: "q1", title: "사업부 손익 단계: 공헌이익 → 통제가능이익 → 사업부이익", sql:
`WITH ic AS (          -- 사내 거래를 파는 쪽(+)과 사는 쪽(-) 두 줄로 편다
  SELECT seller AS bu, ton * price / 10000.0 AS sale, 0.0 AS buy, ton * unit_vc / 10000.0 AS vc FROM internal_sale
  UNION ALL
  SELECT buyer, 0.0, ton * price / 10000.0, 0.0 FROM internal_sale),
g AS (SELECT bu, SUM(sale) AS sale, SUM(buy) AS buy, SUM(vc) AS vc FROM ic GROUP BY bu)
SELECT p.bu,
       p.revenue + COALESCE(g.sale, 0) - p.variable_cost - COALESCE(g.vc, 0) - COALESCE(g.buy, 0) AS contribution,
       p.revenue + COALESCE(g.sale, 0) - p.variable_cost - COALESCE(g.vc, 0) - COALESCE(g.buy, 0)
         - p.controllable_fixed AS controllable_profit,
       p.revenue + COALESCE(g.sale, 0) - p.variable_cost - COALESCE(g.vc, 0) - COALESCE(g.buy, 0)
         - p.controllable_fixed - p.own_asset_cost AS segment_profit
FROM bu_pl p LEFT JOIN g ON g.bu = p.bu
ORDER BY p.seq` },
    { id: "q2", title: "비용 묶음마다 다른 기준으로 배부한 뒤의 사업부 이익", sql:
`WITH share AS (       -- 기준마다 사업부 비율
  SELECT driver, bu, qty * 1.0 / SUM(qty) OVER (PARTITION BY driver) AS pct
  FROM driver_qty),
charge AS (            -- 기준이 없는 본사비는 JOIN에서 빠져 본사에 남는다
  SELECT s.bu, SUM(c.amount * s.pct) AS allocated
  FROM cost_pool c JOIN share s ON s.driver = c.driver
  GROUP BY s.bu)
SELECT p.bu, s.segment_profit, c.allocated, s.segment_profit - c.allocated AS profit_after
FROM bu_pl p JOIN seg s ON s.bu = p.bu JOIN charge c ON c.bu = p.bu
ORDER BY p.seq` },
    { id: "q3", title: "품질 분석실 비용: 배부율 세 가지", sql:
`WITH t AS (
  SELECT SUM(plan_qty) AS plan_total, SUM(actual_qty) AS actual_total FROM lab_usage)
SELECT u.bu,
       c.actual_cost * 1.0 * u.actual_qty / t.actual_total AS actual_single,
       (c.budget_fixed * 1.0 / t.plan_total + c.budget_unit_vc) * u.actual_qty AS budget_single,
       c.budget_fixed * 1.0 * u.plan_qty / t.plan_total + c.budget_unit_vc * u.actual_qty AS dual_rate
FROM lab_usage u CROSS JOIN t CROSS JOIN lab_cost c
ORDER BY u.seq` }
  ];
  const SAVE_AS = { q1: "seg" };
  function expected() {
    const A = allocate(), R = rates();
    return {
      q1: A.stages.rows.map((r) => ({ bu: r.bu, contribution: r.cm, controllable_profit: r.ctl, segment_profit: r.seg })),
      q2: A.stages.rows.map((r, i) => ({ bu: r.bu, segment_profit: r.seg, allocated: A.charge[i], profit_after: A.after[i] })),
      q3: BU.map((b, i) => ({ bu: b, actual_single: R.actual.charge[i], budget_single: R.budget.charge[i], dual_rate: R.dual.charge[i] }))
    };
  }
  return { BU: BU, IC: IC, POOLS: POOLS, DRV: DRV, LAB: LAB, EXPO: EXPO, CAUSE: CAUSE, DATA: DATA, all: all, stages: stages, allocate: allocate, process: process, rates: rates, exit: exit, alone: alone, core: core, shapley: shapley, SQL: SQL, SAVE_AS: SAVE_AS, expected: expected };
});
