/* SAP CO 월마감 엔진. 가상의 세라믹 부품 공장 한 달(금액 백만원). SAP CO 마감 순서를 그대로 따른다.
   1. 원가센터 1차 원가 집계(FI → CO, 원가요소별, 변동·고정 구분)
   2. 배부 사이클(KSU5): ① 본사관리 → 모든 원가센터(인원) ② 유틸리티 → 설비보전·생산(전력 kWh) ③ 설비보전 → 생산(보전시간). 단계배부
   3. 실제 활동단가(KSII) = 생산 원가센터 원가 ÷ 실제 활동량, 변동·고정 단가로 나눔
   4. 제품(오더) 원가 = 직접재료 + Σ 활동 사용량 × 활동단가 → 정산(CO88)으로 매출원가
   5. CO-PA 수익성 세그먼트(고객 × 제품): 매출 − 변동제조원가 = 공헌이익 I, − 고정제조원가 = 공헌이익 II, − 판관비 = 세그먼트 이익
      판관비(영업·주문처리 원가센터)는 매출 비율(전통) 또는 활동기준(ABC: 주문 건수·출하 건수·지원 시간)으로 나눈다
   6. 이전가격: 해외판매법인을 거치는 매출의 사내 가격(원가가산법·재판매가격법). 공장 + 법인 이익 합계는 방법과 무관
   항등식: 배부 전후 원가 합계 보존, 보조·공통 원가센터는 0이 됨, 제품원가 합계 = 생산 원가센터 + 재료, 세그먼트 이익 합계 = 영업이익
   SQL은 같은 표에서 같은 결과를 내는 질의이며 scripts/check-sql.py가 DuckDB(없으면 SQLite)로 돌려 엔진과 맞춰 본다. */
(function (root, factory) {
  const node = typeof module === "object" && module.exports;
  const api = factory();
  if (node) module.exports = api; else root.CoClose = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  const clone = (o) => JSON.parse(JSON.stringify(o));

  /* ---------- 표(가상 자료) ---------- */
  const DATA = {
    cost_center: [
      { cc: "9000", name: "본사관리", kind: "공통" },
      { cc: "4200", name: "유틸리티", kind: "보조" },
      { cc: "4100", name: "설비보전", kind: "보조" },
      { cc: "2100", name: "성형", kind: "생산" },
      { cc: "2200", name: "소성", kind: "생산" },
      { cc: "2300", name: "가공", kind: "생산" },
      { cc: "6100", name: "영업·주문처리", kind: "판관" }
    ],
    /* 원가요소별 1차 원가(FI에서 넘어온 실제). vf = V 변동, F 고정 */
    primary_cost: [
      { cc: "9000", element: "인건비", vf: "F", amount: 180 }, { cc: "9000", element: "감가상각비", vf: "F", amount: 40 }, { cc: "9000", element: "지급수수료", vf: "F", amount: 60 },
      { cc: "4200", element: "전력비", vf: "V", amount: 260 }, { cc: "4200", element: "감가상각비", vf: "F", amount: 60 }, { cc: "4200", element: "인건비", vf: "F", amount: 30 },
      { cc: "4100", element: "인건비", vf: "F", amount: 120 }, { cc: "4100", element: "수선비", vf: "V", amount: 80 }, { cc: "4100", element: "감가상각비", vf: "F", amount: 20 },
      { cc: "2100", element: "인건비", vf: "F", amount: 210 }, { cc: "2100", element: "감가상각비", vf: "F", amount: 150 }, { cc: "2100", element: "소모품비", vf: "V", amount: 90 },
      { cc: "2200", element: "인건비", vf: "F", amount: 160 }, { cc: "2200", element: "감가상각비", vf: "F", amount: 240 }, { cc: "2200", element: "가스비", vf: "V", amount: 200 },
      { cc: "2300", element: "인건비", vf: "F", amount: 250 }, { cc: "2300", element: "감가상각비", vf: "F", amount: 110 }, { cc: "2300", element: "소모품비", vf: "V", amount: 70 },
      { cc: "6100", element: "인건비", vf: "F", amount: 150 }, { cc: "6100", element: "물류비", vf: "V", amount: 90 }, { cc: "6100", element: "지급수수료", vf: "F", amount: 40 }
    ],
    /* 배부 사이클: 순서(step), 보내는 곳, 받는 곳, 배부 기준량 */
    alloc_rule: [
      { step: 1, sender: "9000", receiver: "4200", driver: "인원", qty: 6 }, { step: 1, sender: "9000", receiver: "4100", driver: "인원", qty: 12 },
      { step: 1, sender: "9000", receiver: "2100", driver: "인원", qty: 40 }, { step: 1, sender: "9000", receiver: "2200", driver: "인원", qty: 30 },
      { step: 1, sender: "9000", receiver: "2300", driver: "인원", qty: 52 }, { step: 1, sender: "9000", receiver: "6100", driver: "인원", qty: 20 },
      { step: 2, sender: "4200", receiver: "4100", driver: "전력 MWh", qty: 50 }, { step: 2, sender: "4200", receiver: "2100", driver: "전력 MWh", qty: 300 },
      { step: 2, sender: "4200", receiver: "2200", driver: "전력 MWh", qty: 900 }, { step: 2, sender: "4200", receiver: "2300", driver: "전력 MWh", qty: 250 },
      { step: 3, sender: "4100", receiver: "2100", driver: "보전시간", qty: 400 }, { step: 3, sender: "4100", receiver: "2200", driver: "보전시간", qty: 700 },
      { step: 3, sender: "4100", receiver: "2300", driver: "보전시간", qty: 500 }
    ],
    /* 생산 원가센터의 활동유형: 실제·계획(정상 조업도) 활동량 */
    activity: [
      { cc: "2100", act: "기계시간", actual_qty: 8000, plan_qty: 10000 },
      { cc: "2200", act: "로 가동시간", actual_qty: 3000, plan_qty: 3600 },
      { cc: "2300", act: "가공시간", actual_qty: 10000, plan_qty: 12000 }
    ],
    product: [
      { product: "H", name: "고정밀 히터", units: 2000, material: 260 },
      { product: "E", name: "정전척", units: 1500, material: 300 },
      { product: "C", name: "범용 세라믹", units: 20000, material: 340 }
    ],
    /* 생산오더의 활동 사용량(확인 실적) */
    order_activity: [
      { product: "H", cc: "2100", qty: 2500 }, { product: "H", cc: "2200", qty: 1200 }, { product: "H", cc: "2300", qty: 5000 },
      { product: "E", cc: "2100", qty: 2000 }, { product: "E", cc: "2200", qty: 1000 }, { product: "E", cc: "2300", qty: 4000 },
      { product: "C", cc: "2100", qty: 3500 }, { product: "C", cc: "2200", qty: 800 }, { product: "C", cc: "2300", qty: 1000 }
    ],
    /* 판매(CO-PA 특성: 고객 × 제품)와 ABC 원가동인. via = 해외판매법인 경유 여부(1/0) */
    sales: [
      { customer: "K1 국내 메모리", product: "H", via: 0, units: 1200, revenue: 960, orders: 40, shipments: 60, support_h: 30 },
      { customer: "K1 국내 메모리", product: "E", via: 0, units: 900, revenue: 990, orders: 30, shipments: 45, support_h: 40 },
      { customer: "K2 해외 파운드리", product: "H", via: 1, units: 800, revenue: 680, orders: 12, shipments: 12, support_h: 60 },
      { customer: "K2 해외 파운드리", product: "E", via: 1, units: 600, revenue: 690, orders: 10, shipments: 10, support_h: 70 },
      { customer: "K3 범용 유통", product: "C", via: 0, units: 20000, revenue: 800, orders: 260, shipments: 300, support_h: 20 }
    ],
    /* 판관 원가센터 6100의 원가를 활동으로 나누는 몫(자원 동인)과 각 활동의 원가동인 */
    sga_activity: [
      { act: "주문처리", share: 0.30, driver: "orders" },
      { act: "출하·물류", share: 0.45, driver: "shipments" },
      { act: "고객지원", share: 0.25, driver: "support_h" }
    ]
  };
  const DEFAULTS = { sgaMethod: "abc", tpMethod: "cost", markup: 0.08, resaleMargin: 0.12, subCost: 0 };

  /* ---------- 1~2. 원가센터와 배부 사이클 ---------- */
  function cycle(d) {
    const ccs = d.cost_center.map((c) => c.cc);
    const bal = {}; ccs.forEach((c) => { bal[c] = { V: 0, F: 0 }; });
    d.primary_cost.forEach((r) => { bal[r.cc][r.vf] += r.amount; });
    const primary = clone(bal);
    const steps = [];
    const order = Array.from(new Set(d.alloc_rule.map((r) => r.step))).sort((a, b) => a - b);
    order.forEach((st) => {
      const rules = d.alloc_rule.filter((r) => r.step === st), sender = rules[0].sender, tot = sum(rules.map((r) => r.qty));
      const out = { V: bal[sender].V, F: bal[sender].F };
      const moves = rules.map((r) => {
        const sh = r.qty / tot, m = { receiver: r.receiver, share: sh, V: out.V * sh, F: out.F * sh, amount: (out.V + out.F) * sh };
        bal[r.receiver].V += m.V; bal[r.receiver].F += m.F; return m;
      });
      bal[sender] = { V: 0, F: 0 };
      steps.push({ step: st, sender: sender, driver: rules[0].driver, amount: out.V + out.F, moves: moves, after: clone(bal) });
    });
    return { primary: primary, steps: steps, final: bal, total: sum(ccs.map((c) => primary[c].V + primary[c].F)), totalAfter: sum(ccs.map((c) => bal[c].V + bal[c].F)) };
  }

  /* ---------- 3. 실제 활동단가 ---------- */
  function rates(d, cyc) {
    return d.activity.map((a) => {
      const b = cyc.final[a.cc], cost = b.V + b.F;
      return { cc: a.cc, act: a.act, cost: cost, qty: a.actual_qty, rate: cost / a.actual_qty, rateV: b.V / a.actual_qty, rateF: b.F / a.actual_qty,
        planRate: b.V / a.actual_qty + b.F / a.plan_qty, idle: b.F * (1 - a.actual_qty / a.plan_qty) };
    });
  }

  /* ---------- 4. 제품원가 ---------- */
  function productCost(d, R) {
    const byCc = {}; R.forEach((r) => { byCc[r.cc] = r; });
    return d.product.map((p) => {
      const use = d.order_activity.filter((o) => o.product === p.product);
      const conv = sum(use.map((o) => o.qty * byCc[o.cc].rate)), V = sum(use.map((o) => o.qty * byCc[o.cc].rateV)), F = sum(use.map((o) => o.qty * byCc[o.cc].rateF));
      return { product: p.product, name: p.name, units: p.units, material: p.material, conv: conv, varCost: p.material + V, fixCost: F, total: p.material + conv, unit: (p.material + conv) / p.units };
    });
  }

  /* ---------- 5. CO-PA ---------- */
  function copa(d, PC, cyc, method) {
    const pc = {}; PC.forEach((p) => { pc[p.product] = p; });
    const sga = cyc.final["6100"].V + cyc.final["6100"].F, rev = sum(d.sales.map((s) => s.revenue));
    const pools = d.sga_activity.map((a) => ({ act: a.act, driver: a.driver, cost: sga * a.share, tot: sum(d.sales.map((s) => s[a.driver])) }));
    const rows = d.sales.map((s) => {
      const p = pc[s.product], k = s.units / p.units;
      const varC = p.varCost * k, fixC = p.fixCost * k;
      const sgaRev = sga * s.revenue / rev, sgaAbc = sum(pools.map((q) => q.cost * s[q.driver] / q.tot));
      const sg = method === "rev" ? sgaRev : sgaAbc;
      return { customer: s.customer, product: s.product, via: s.via, revenue: s.revenue, varCost: varC, cm1: s.revenue - varC, fixCost: fixC, cm2: s.revenue - varC - fixC, sga: sg, sgaRev: sgaRev, sgaAbc: sgaAbc, profit: s.revenue - varC - fixC - sg };
    });
    const tot = { revenue: rev, cm1: sum(rows.map((r) => r.cm1)), cm2: sum(rows.map((r) => r.cm2)), sga: sga, profit: sum(rows.map((r) => r.profit)) };
    return { rows: rows, pools: pools, total: tot };
  }

  /* ---------- 6. 이전가격 ---------- */
  function transfer(d, CP, o) {
    const rows = CP.rows.filter((r) => r.via === 1);
    const cost = sum(rows.map((r) => r.varCost + r.fixCost)), revenue = sum(rows.map((r) => r.revenue)), sga = sum(rows.map((r) => r.sga));
    const price = (m) => m === "resale" ? revenue * (1 - o.resaleMargin) : cost * (1 + o.markup);
    const one = (m) => { const tp = price(m); return { method: m, tp: tp, factory: tp - cost, sub: revenue - tp - sga, total: revenue - cost - sga }; };
    return { revenue: revenue, cost: cost, sga: sga, cost_plus: one("cost"), resale: one("resale"), chosen: one(o.tpMethod) };
  }

  function close(d, opt) {
    d = d || DATA; const o = Object.assign({}, DEFAULTS, opt || {});
    const cyc = cycle(d), R = rates(d, cyc), PC = productCost(d, R), CP = copa(d, PC, cyc, o.sgaMethod), CPo = copa(d, PC, cyc, o.sgaMethod === "abc" ? "rev" : "abc");
    const material = sum(d.product.map((p) => p.material));
    return { cycle: cyc, rates: R, products: PC, copa: CP, other: CPo, tp: transfer(d, CP, o), opProfit: sum(d.sales.map((s) => s.revenue)) - cyc.total - material, material: material, opt: o };
  }

  /* ---------- SQL: 화면에 보여 주고, 브라우저(DuckDB-WASM)와 scripts/check-sql.py가 실행한다 ---------- */
  const SQL = [
    { id: "q1", step: 1, title: "원가센터별 1차 원가(변동·고정)", key: ["cc"], sql:
`SELECT p.cc, c.name,
       SUM(CASE WHEN p.vf = 'V' THEN p.amount ELSE 0 END) AS var_cost,
       SUM(CASE WHEN p.vf = 'F' THEN p.amount ELSE 0 END) AS fix_cost,
       SUM(p.amount) AS total
FROM primary_cost p JOIN cost_center c ON c.cc = p.cc
GROUP BY p.cc, c.name
ORDER BY p.cc` },
    { id: "q2", step: 2, title: "배부 사이클(단계배부) 뒤 원가센터 잔액", key: ["cc"], sql:
`WITH share AS (       -- 단계마다 받는 곳의 몫 = 기준량 ÷ 그 단계 기준량 합
  SELECT step, sender, receiver, qty * 1.0 / SUM(qty) OVER (PARTITION BY step) AS sh
  FROM alloc_rule),
s0 AS (               -- 0단계 = 1차 원가
  SELECT cc, SUM(CASE WHEN vf = 'V' THEN amount ELSE 0 END) AS v,
             SUM(CASE WHEN vf = 'F' THEN amount ELSE 0 END) AS f
  FROM primary_cost GROUP BY cc),
s1 AS (    -- 1단계: 보내는 곳은 0, 받는 곳은 몫만큼 더한다
  SELECT b.cc,
         CASE WHEN b.cc = r.sender THEN 0 ELSE b.v + COALESCE(x.sh, 0) * sv.v END AS v,
         CASE WHEN b.cc = r.sender THEN 0 ELSE b.f + COALESCE(x.sh, 0) * sv.f END AS f
  FROM s0 b
  CROSS JOIN (SELECT DISTINCT sender FROM alloc_rule WHERE step = 1) r
  JOIN s0 sv ON sv.cc = r.sender
  LEFT JOIN share x ON x.step = 1 AND x.receiver = b.cc),
s2 AS (    -- 2단계: 보내는 곳은 0, 받는 곳은 몫만큼 더한다
  SELECT b.cc,
         CASE WHEN b.cc = r.sender THEN 0 ELSE b.v + COALESCE(x.sh, 0) * sv.v END AS v,
         CASE WHEN b.cc = r.sender THEN 0 ELSE b.f + COALESCE(x.sh, 0) * sv.f END AS f
  FROM s1 b
  CROSS JOIN (SELECT DISTINCT sender FROM alloc_rule WHERE step = 2) r
  JOIN s1 sv ON sv.cc = r.sender
  LEFT JOIN share x ON x.step = 2 AND x.receiver = b.cc),
s3 AS (    -- 3단계: 보내는 곳은 0, 받는 곳은 몫만큼 더한다
  SELECT b.cc,
         CASE WHEN b.cc = r.sender THEN 0 ELSE b.v + COALESCE(x.sh, 0) * sv.v END AS v,
         CASE WHEN b.cc = r.sender THEN 0 ELSE b.f + COALESCE(x.sh, 0) * sv.f END AS f
  FROM s2 b
  CROSS JOIN (SELECT DISTINCT sender FROM alloc_rule WHERE step = 3) r
  JOIN s2 sv ON sv.cc = r.sender
  LEFT JOIN share x ON x.step = 3 AND x.receiver = b.cc)
SELECT cc, v AS var_cost, f AS fix_cost, v + f AS total
FROM s3
ORDER BY cc` },
    { id: "q3", step: 3, title: "실제 활동단가(원가 ÷ 실제 활동량)", key: ["cc"], sql:
`WITH fin AS (SELECT * FROM cc_after_cycle)   -- q2의 결과
SELECT a.cc, a.act, f.total AS cost, a.actual_qty,
       f.total * 1.0 / a.actual_qty AS rate,
       f.var_cost * 1.0 / a.actual_qty AS rate_v,
       f.fix_cost * 1.0 / a.actual_qty AS rate_f
FROM activity a JOIN fin f ON f.cc = a.cc
ORDER BY a.cc` },
    { id: "q4", step: 4, title: "제품(오더) 원가와 단위원가", key: ["product"], sql:
`WITH r AS (SELECT * FROM activity_rate)   -- q3의 결과
SELECT p.product, p.name, p.material,
       SUM(o.qty * r.rate) AS conversion,
       p.material + SUM(o.qty * r.rate_v) AS var_cost,
       SUM(o.qty * r.rate_f) AS fix_cost,
       (p.material + SUM(o.qty * r.rate)) / p.units AS unit_cost
FROM product p
JOIN order_activity o ON o.product = p.product
JOIN r ON r.cc = o.cc
GROUP BY p.product, p.name, p.material, p.units
ORDER BY p.product` },
    { id: "q5", step: 5, title: "CO-PA 세그먼트 손익(판관비: 매출 비율 대 ABC)", key: ["customer", "product"], sql:
`WITH pc AS (SELECT * FROM product_cost),            -- q4의 결과
sga AS (SELECT total AS amt FROM cc_after_cycle WHERE cc = '6100'),
tot AS (SELECT SUM(revenue) AS rev, SUM(orders) AS orders, SUM(shipments) AS shipments, SUM(support_h) AS support_h FROM sales),
abc AS (              -- 활동 풀(6100 원가 × 몫)을 활동별 원가동인 비율로 나눈다
  SELECT s.customer, s.product,
         SUM((SELECT amt FROM sga) * a.share *
             CASE a.driver WHEN 'orders'    THEN s.orders    * 1.0 / t.orders
                           WHEN 'shipments' THEN s.shipments * 1.0 / t.shipments
                           ELSE                  s.support_h * 1.0 / t.support_h END) AS sga_abc,
         MAX((SELECT amt FROM sga) * s.revenue / t.rev) AS sga_rev
  FROM sales s CROSS JOIN tot t CROSS JOIN sga_activity a
  GROUP BY s.customer, s.product)
SELECT s.customer, s.product, s.revenue,
       s.revenue - pc.var_cost * s.units / p.units AS cm1,
       s.revenue - (pc.var_cost + pc.fix_cost) * s.units / p.units AS cm2,
       a.sga_rev, a.sga_abc,
       s.revenue - (pc.var_cost + pc.fix_cost) * s.units / p.units - a.sga_rev AS profit_rev,
       s.revenue - (pc.var_cost + pc.fix_cost) * s.units / p.units - a.sga_abc AS profit_abc
FROM sales s
JOIN product p ON p.product = s.product
JOIN pc ON pc.product = s.product
JOIN abc a ON a.customer = s.customer AND a.product = s.product
ORDER BY s.customer, s.product` }
  ];
  /* SQL이 앞 단계 결과를 표 이름으로 쓴다: 실행기는 q2 → cc_after_cycle, q3 → activity_rate, q4 → product_cost로 저장한다 */
  /* 손실 세그먼트의 선택지가 회사 이익을 얼마나 바꾸나(백만원). 접으면 공헌이익 I을 잃고, 실제로 없앤 고정비·판관비만 아낀다 */
  function exitOptions(R, key) {
    key = key || "K3";
    const row = R.copa.rows.find((r) => r.customer.indexOf(key) === 0);
    const loaded = row.fixCost + row.sgaAbc, s = DATA.sales.find((x) => x.customer.indexOf(key) === 0), dPrice = 0.1 * row.revenue;
    const events = sum(R.copa.pools.filter((q) => q.driver !== "support_h").map((q) => q.cost / q.tot * s[q.driver]));
    /* 로 가동시간(2200) 1시간이 버는 공헌이익 I: 설비가 꽉 찼을 때 무엇을 먼저 만들지의 기준 */
    const perHour = R.products.map((p) => ({ product: p.product, v: sum(R.copa.rows.filter((r) => r.product === p.product).map((r) => r.cm1)) / DATA.order_activity.find((o) => o.product === p.product && o.cc === "2200").qty }));
    return { row: row, loaded: loaded, perHour: perHour, breakEven: row.cm1 / loaded, closeKeep: -row.cm1, closeHalf: loaded / 2 - row.cm1, halfOrders: events / 2, price10: dPrice, volLoss: dPrice / (row.cm1 + dPrice) };
  }

  const SAVE_AS = { q2: "cc_after_cycle", q3: "activity_rate", q4: "product_cost" };

  /* 엔진으로 계산한 SQL 기대 결과(같은 열 이름) */
  function expected(d) {
    d = d || DATA;
    const r = close(d, { sgaMethod: "abc" }), cyc = r.cycle, name = {}; d.cost_center.forEach((c) => { name[c.cc] = c.name; });
    const ccs = Object.keys(cyc.primary).sort();
    const pcMap = {}; r.products.forEach((p) => { pcMap[p.product] = p; });
    return {
      q1: ccs.filter((c) => d.primary_cost.some((p) => p.cc === c)).map((c) => ({ cc: c, name: name[c], var_cost: cyc.primary[c].V, fix_cost: cyc.primary[c].F, total: cyc.primary[c].V + cyc.primary[c].F })),
      q2: ccs.map((c) => ({ cc: c, var_cost: cyc.final[c].V, fix_cost: cyc.final[c].F, total: cyc.final[c].V + cyc.final[c].F })),
      q3: r.rates.map((x) => ({ cc: x.cc, act: x.act, cost: x.cost, actual_qty: x.qty, rate: x.rate, rate_v: x.rateV, rate_f: x.rateF })),
      q4: r.products.map((p) => ({ product: p.product, name: p.name, material: p.material, conversion: p.conv, var_cost: p.varCost, fix_cost: p.fixCost, unit_cost: p.unit })).sort((a, b) => a.product.localeCompare(b.product)),
      q5: r.copa.rows.map((x) => ({ customer: x.customer, product: x.product, revenue: x.revenue, cm1: x.cm1, cm2: x.cm2, sga_rev: x.sgaRev, sga_abc: x.sgaAbc, profit_rev: x.cm2 - x.sgaRev, profit_abc: x.cm2 - x.sgaAbc }))
        .sort((a, b) => (a.customer + a.product).localeCompare(b.customer + b.product))
    };
  }

  return { DATA: DATA, DEFAULTS: DEFAULTS, cycle: cycle, rates: rates, productCost: productCost, copa: copa, transfer: transfer, close: close, exitOptions: exitOptions, SQL: SQL, SAVE_AS: SAVE_AS, expected: expected };
});
