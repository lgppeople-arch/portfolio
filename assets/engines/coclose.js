/* SAP CO 월마감 엔진. 가상의 세라믹 부품 공장 한 달(금액 백만원). SAP CO 마감 순서를 그대로 따른다.
   1. 원가센터 1차 원가 집계(FI → CO, 원가요소별, 변동·고정 구분)
   2. 배부 사이클(KSU5): ① 본사관리 → 모든 원가센터(인원) ② 유틸리티 → 설비보전·생산(전력 kWh) ③ 설비보전 → 생산(보전시간). 단계배부
   3. 실제 활동단가(KSII) = 생산 원가센터 원가 ÷ 실제 활동량, 변동·고정 단가로 나눔
   4. 제품(오더) 원가 = 직접재료 + Σ 활동 사용량 × 활동단가 → 정산(CO88)으로 매출원가
   5. CO-PA 수익성 세그먼트(고객 × 제품): 매출 − 변동제조원가 = 공헌이익 I, − 고정제조원가 = 공헌이익 II, − 판관비 = 세그먼트 이익
      판관비(영업·주문처리 원가센터)는 매출 비율(전통) 또는 활동기준(ABC: 주문 건수·출하 건수·지원 시간)으로 나눈다
   6. 이전가격: 해외판매법인을 거치는 매출의 사내 가격(원가가산법·재판매가격법). 공장 + 법인 이익 합계는 방법과 무관
   7. 재고: ① 원재료 자재원장(표준단가 + 가격차이 → 월말 실제단가) ② 재공품(완성품환산량)·제품 수불(가중평균, 고정비는 정상 조업도까지만)
      ③ 저가법(순실현가능가치)과 실사 감모 ④ 관리손익 → 재무회계 이익 다리 ⑤ 팔지 않고 더 만들 때의 이익
      1~6은 '이번 달 제조원가가 모두 이번 달 매출에 붙는다'는 관리손익이고, 7이 재고를 거친 차이만 따로 더한다
   항등식: 기초재고 + 당기 투입 = 매출원가 + 기말재고(+ 기간비용으로 보낸 유휴 원가), 배부 전후 원가 합계 보존, 보조·공통 원가센터는 0이 됨, 제품원가 합계 = 생산 원가센터 + 재료, 세그먼트 이익 합계 = 영업이익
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
    ],
    /* 원재료 자재원장: 기초·입고의 수량과 실제 금액, 표준단가(백만원/단위), 월말 실사 수량 */
    raw_material: [
      { mat: "R1", name: "질화알루미늄 분말(kg)", std_price: 0.096, open_qty: 1000, open_amt: 94, gr_qty: 4000, gr_amt: 406, count_qty: 1385 },
      { mat: "R2", name: "알루미나 분말(kg)", std_price: 0.0205, open_qty: 4500, open_amt: 99, gr_qty: 18000, gr_amt: 351, count_qty: 3000 },
      { mat: "R3", name: "전극·금속 부자재(개)", std_price: 0.049, open_qty: 800, open_amt: 38, gr_qty: 3200, gr_amt: 162, count_qty: 1000 }
    ],
    raw_issue: [
      { mat: "R1", product: "H", qty: 2000 }, { mat: "R3", product: "H", qty: 1200 },
      { mat: "R1", product: "E", qty: 1600 }, { mat: "R2", product: "E", qty: 2500 }, { mat: "R3", product: "E", qty: 1800 },
      { mat: "R2", product: "C", qty: 17000 }
    ],
    /* 재공품: 재료는 공정 처음에 모두, 가공은 완성도(end_pct)만큼 들어간다. 기초 금액은 재료·변동가공비·고정가공비 */
    wip: [
      { product: "H", open_units: 200, open_mat: 25, open_v: 13, open_f: 33, end_units: 320, end_pct: 0.5 },
      { product: "E", open_units: 150, open_mat: 29, open_v: 11, open_f: 26, end_units: 210, end_pct: 0.5 },
      { product: "C", open_units: 2000, open_mat: 33, open_v: 7, open_f: 17, end_units: 1500, end_pct: 0.5 }
    ],
    /* 제품: 기초 수량과 금액(변동 = 재료 + 변동가공비, 고정), 기초 평가충당금, 월말 실사 수량 */
    fg: [
      { product: "H", open_units: 260, open_v: 68, open_f: 83, allow_open: 0, count_qty: 260 },
      { product: "E", open_units: 180, open_v: 62, open_f: 63, allow_open: 0, count_qty: 180 },
      { product: "C", open_units: 4200, open_v: 100, open_f: 73, allow_open: 22, count_qty: 4150 }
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

  /* ---------- 7. 재고 ---------- */
  /* ① 자재원장: 월중에는 표준단가로 움직이고, 월말에 쌓인 가격차이를 출고와 기말재고에 수량 비율로 나눈다(실제단가 = 총평균) */
  function rawLedger(d) {
    return d.raw_material.map((m) => {
      const use = sum(d.raw_issue.filter((r) => r.mat === m.mat).map((r) => r.qty)), q = m.open_qty + m.gr_qty, amt = m.open_amt + m.gr_amt;
      const act = amt / q, diff = amt - q * m.std_price, end = q - use;
      return { mat: m.mat, name: m.name, std: m.std_price, act: act, open: m.open_amt, receipt: m.gr_amt, gr_price: m.gr_amt / m.gr_qty, diff: diff, use_qty: use, use_std: use * m.std_price, use_diff: diff * use / q, use_amt: use * act,
        end_qty: end, end_std: end * m.std_price, end_diff: diff * end / q, end_amt: end * act, count_qty: m.count_qty, shrink: (end - m.count_qty) * act };
    });
  }
  /* ②③ 재공품·제품 수불과 저가법. basis: normal = 고정비를 정상 조업도 단가로(남은 유휴 원가는 기간비용), actual = 실제 단가로 모두, var = 고정비를 모두 기간비용으로.
     extra = 제품별로 판매는 그대로 두고 완성 수량을 더 늘리는 비율(재료·변동가공비는 늘고 고정비 총액은 그대로) */
  function inventory(d, R, basis, extra) {
    basis = basis || "normal"; extra = extra || {};
    const cc = {}, sga = R.cycle.final["6100"].V + R.cycle.final["6100"].F, rev = sum(d.sales.map((s) => s.revenue));
    const grow = {}; d.product.forEach((p) => {
      const w = d.wip.find((x) => x.product === p.product), more = p.units * (extra[p.product] || 0);
      grow[p.product] = { mat: 1 + more / (p.units + w.end_units - w.open_units), conv: 1 + more / (p.units + (w.end_units - w.open_units) * w.end_pct), done: p.units + more };
    });
    d.activity.forEach((a) => {
      const f = R.cycle.final[a.cc], q = sum(d.order_activity.filter((o) => o.cc === a.cc).map((o) => o.qty * grow[o.product].conv)), den = basis === "actual" ? q : Math.max(q, a.plan_qty);
      cc[a.cc] = { v: f.V / a.actual_qty, f: basis === "var" ? 0 : f.F / den, idle: basis === "var" ? f.F : f.F * (1 - q / den), load: q / a.plan_qty };
    });
    const ship = d.sga_activity.find((a) => a.driver === "shipments"), shipTot = sum(d.sales.map((s) => s.shipments));
    const rows = d.product.map((p) => {
      const w = d.wip.find((x) => x.product === p.product), g = d.fg.find((x) => x.product === p.product), k = grow[p.product], use = d.order_activity.filter((o) => o.product === p.product), zf = basis === "var" ? 0 : 1;
      const inM = p.material * k.mat, inV = sum(use.map((o) => o.qty * k.conv * cc[o.cc].v)), inF = sum(use.map((o) => o.qty * k.conv * cc[o.cc].f));
      const euM = k.done + w.end_units, euC = k.done + w.end_units * w.end_pct;
      const uM = (w.open_mat + inM) / euM, uV = (w.open_v + inV) / euC, uF = (w.open_f * zf + inF) / euC;
      const wipOpen = w.open_mat + w.open_v + w.open_f * zf, wipEndV = w.end_units * (uM + w.end_pct * uV), wipEndF = w.end_units * w.end_pct * uF;
      const doneV = k.done * (uM + uV), doneF = k.done * uF, qty = g.open_units + k.done, uv = (g.open_v + doneV) / qty, uf = (g.open_f * zf + doneF) / qty;
      const sold = sum(d.sales.filter((s) => s.product === p.product).map((s) => s.units)), endQ = qty - sold, unit = uv + uf, lost = g.open_units + p.units - sold - g.count_qty;
      const price = sum(d.sales.filter((s) => s.product === p.product).map((s) => s.revenue)) / sold;
      const sell = sga * ship.share * sum(d.sales.filter((s) => s.product === p.product).map((s) => s.shipments)) / shipTot / sold;
      const nrv = price - sell, fgAllow = (endQ - lost) * Math.max(0, unit - nrv);
      const wipUnit = uM + w.end_pct * (uV + uF), wipNrv = nrv - (1 - w.end_pct) * (uV + uF), wipAllow = w.end_units * Math.max(0, wipUnit - wipNrv);
      return { product: p.product, name: p.name, input: inM + inV + inF, inM: inM, inV: inV, inF: inF, wip_open: wipOpen, wip_units: w.end_units, wip_end: wipEndV + wipEndF, wip_endF: wipEndF, done_qty: k.done, done: doneV + doneF, done_unit: uM + uV + uF, uM: uM,
        add_v: inM / (k.done + w.end_units - w.open_units) + inV / (k.done + (w.end_units - w.open_units) * w.end_pct), add_f: inF / (k.done + (w.end_units - w.open_units) * w.end_pct),   /* 이번 달 투입 기준 한 개 더 만드는 데 드는 변동·고정원가 */
        fg_open_qty: g.open_units, fg_open: g.open_v + g.open_f * zf, unit: unit, unit_f: uf, sold: sold, cogs: sold * unit, fg_end_qty: endQ, fg_end: endQ * unit, fg_endF: endQ * uf,
        count_qty: endQ - lost, shrink: lost * unit, price: price, sell: sell, nrv: nrv, wip_unit: wipUnit, wip_nrv: wipNrv, fg_allow: fgAllow, wip_allow: wipAllow, allow: fgAllow + wipAllow, allow_open: g.allow_open };
    });
    const T = (k) => sum(rows.map((r) => r[k])), idle = sum(Object.keys(cc).map((c) => cc[c].idle));
    const raw = rawLedger(d), rawShrink = sum(raw.map((r) => r.shrink)), pre = rev - T("cogs") - idle - sga;
    return { basis: basis, rows: rows, load: cc, idle: idle, input: T("input"), cogs: T("cogs"), wipOpen: T("wip_open"), wipEnd: T("wip_end"), fgOpen: T("fg_open"), fgEnd: T("fg_end"), fixedEnd: T("wip_endF") + T("fg_endF"),
      raw: raw, rawShrink: rawShrink, fgShrink: T("shrink"), allow: T("allow"), allowOpen: T("allow_open"), pre: pre, fi: pre - rawShrink - T("shrink") - (T("allow") - T("allow_open")) };
  }
  /* 재고자산 수불 총괄(재무회계 기준 = normal): 기초 + 증가 − 감소 = 장부, − 감모 − 평가충당금 = 재무상태표 금액 */
  function rollForward(d, I) {
    const S = (k) => sum(I.raw.map((r) => r[k])), T = (k) => sum(I.rows.map((r) => r[k]));
    const mk = (name, open, add, out, shrink, allow, allowOpen) => ({ name: name, open: open, add: add, out: out, book: open + add - out, shrink: shrink, allow: allow, net: open + add - out - shrink - allow, openNet: open - allowOpen });
    return [mk("원재료", S("open"), S("receipt"), S("use_amt"), S("shrink"), 0, 0), mk("재공품", I.wipOpen, I.input, T("done"), 0, T("wip_allow"), 0), mk("제품", I.fgOpen, T("done"), I.cogs, T("shrink"), T("fg_allow"), I.allowOpen)];
  }
  /* ④ 관리손익(재고를 거치지 않은 이익) → 재무회계 이익 */
  function inventoryBridge(d, R) {
    const A = inventory(d, R, "actual"), N = inventory(d, R, "normal");
    const steps = [["재공품 증가", A.wipEnd - A.wipOpen], ["제품 증가", A.fgEnd - A.fgOpen], ["기말재고의 유휴 원가를 비용으로", N.pre - A.pre], ["실사 감모손실", -(N.rawShrink + N.fgShrink)], ["평가충당금 증가(저가법)", -(N.allow - N.allowOpen)]];
    return { start: R.opProfit, steps: steps, end: N.fi, actual: A, normal: N, diff: N.fi - R.opProfit - sum(steps.map((s) => s[1])) };
  }
  /* ⑤ 판매는 그대로 두고 products의 완성 수량만 x만큼 늘릴 때 이익 변화: 실제 단가 / 재무회계(정상 조업도 + 저가법) / 변동원가 */
  function overproduce(d, R, products, x) {
    const extra = {}; products.forEach((p) => { extra[p] = x; });
    const f = (b, k) => inventory(d, R, b, extra)[k] - inventory(d, R, b)[k], N = inventory(d, R, "normal", extra), N0 = inventory(d, R, "normal");
    const inM = (I) => sum(I.rows.map((r) => r.inM + r.inV));
    return { x: x, actual: f("actual", "pre"), fi: N.fi - N0.fi, normalPre: N.pre - N0.pre, allow: N.allow - N0.allow, variable: f("var", "pre"), cash: -(inM(N) - inM(N0)), stock: (N.wipEnd + N.fgEnd - N.allow) - (N0.wipEnd + N0.fgEnd - N0.allow), load: Object.keys(N.load).map((c) => N.load[c].load) };
  }

  /* ---------- 원가 흐름도(생키) ----------
     열 0 전표(FI)·자재(MM) → 1~3 공통·보조 원가센터 → 4 생산·판관 원가센터 → 5 제품 → 6 세그먼트.
     열을 건너뛰는 흐름은 지나가는 자리(via)를 두고 잇는다. 그래서 어느 열에서 잘라도 합이 같다(1차 원가 + 직접재료).
     흐름 종류: own 자기 1차 원가, alloc 배부로 받은 원가, mat 재료, made 제품 원가, sga 판관비 */
  function flow(d, R) {
    const send = R.cycle.steps.map((s) => s.sender), kind = {}, name = {}; d.cost_center.forEach((c) => { kind[c.cc] = c.kind; name[c.cc] = c.name; });
    const ends = d.cost_center.map((c) => c.cc).filter((c) => kind[c] === "생산").concat("6100"), col = {}, last = send.length + 1;
    send.forEach((c, i) => { col[c] = i + 1; }); ends.forEach((c) => { col[c] = last; });
    const nodes = [], links = [], tot = (b) => b.V + b.F, add = (id, label, c, via) => { nodes.push({ id: id, label: label, col: c, via: !!via }); return id; };
    const link = (a, b, v, k) => { if (v > 1e-9) links.push([a, b, v, k]); }, at = (cc, c) => (col[cc] === c ? cc : cc + "@" + c);
    add("MM", "직접재료", 0); add("FI", "1차 원가", 0);
    for (let c = 1; c <= last; c++) { add("mat@" + c, "", c, true); send.concat(ends).forEach((cc) => { if (col[cc] >= c) add(at(cc, c), name[cc], c, col[cc] > c); }); }
    link("MM", "mat@1", R.material, "mat");
    send.concat(ends).forEach((cc) => link("FI", at(cc, 1), tot(R.cycle.primary[cc]), "own"));
    const got = {}; send.concat(ends).forEach((cc) => { got[cc] = 0; });
    for (let c = 1; c < last; c++) {
      const st = R.cycle.steps[c - 1];
      link("mat@" + c, "mat@" + (c + 1), R.material, "mat");
      send.concat(ends).forEach((cc) => { const m = st.moves.find((x) => x.receiver === cc); if (m) link(st.sender, at(cc, c + 1), m.amount, "alloc"); });
      send.concat(ends).forEach((cc) => { if (col[cc] > c) { link(at(cc, c), at(cc, c + 1), got[cc], "alloc"); link(at(cc, c), at(cc, c + 1), tot(R.cycle.primary[cc]), "own"); } });
      st.moves.forEach((m) => { got[m.receiver] += m.amount; });
    }
    const rate = {}; R.rates.forEach((r) => { rate[r.cc] = r.rate; });
    d.product.forEach((p) => { add(p.product, p.name, last + 1); link("mat@" + last, p.product, p.material, "mat"); });
    ends.forEach((cc) => d.order_activity.filter((o) => o.cc === cc).forEach((o) => link(cc, o.product, o.qty * rate[cc], "made")));
    add("sga", "", last + 1, true); link("6100", "sga", tot(R.cycle.final["6100"]), "sga");
    const segs = []; d.product.forEach((p) => R.copa.rows.forEach((r, i) => { if (r.product === p.product) segs.push({ id: "S" + i, r: r, p: p }); }));
    segs.forEach((s) => { add(s.id, s.r.customer.split(" ")[0] + " · " + s.p.name, last + 2); nodes[nodes.length - 1].profit = s.r.profit; });
    segs.forEach((s) => link(s.p.product, s.id, s.r.varCost + s.r.fixCost, "made"));
    segs.forEach((s) => link("sga", s.id, s.r.sga, "sga"));
    const prod = ends.filter((c) => kind[c] === "생산");
    return { nodes: nodes, links: links, total: R.cycle.total + R.material, conv: sum(prod.map((c) => tot(R.cycle.final[c]))), convAlloc: sum(prod.map((c) => got[c])) };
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
ORDER BY s.customer, s.product` },
    { id: "q6", step: 5, title: "원재료 자재원장: 표준단가 + 가격차이 → 실제단가", key: ["mat"], sql:
`WITH u AS (SELECT mat, SUM(qty) AS use_qty FROM raw_issue GROUP BY mat),
t AS (                -- 기초 + 입고의 수량·실제 금액, 표준 금액과의 차이
  SELECT m.*, m.open_qty + m.gr_qty AS q, m.open_amt + m.gr_amt AS amt,
         m.open_amt + m.gr_amt - (m.open_qty + m.gr_qty) * m.std_price AS diff
  FROM raw_material m)
SELECT t.mat, t.name, t.std_price, t.amt * 1.0 / t.q AS actual_price, t.diff,
       t.diff * u.use_qty / t.q AS diff_to_use,          -- 출고(제품 원가)로 가는 차이
       t.diff * (t.q - u.use_qty) / t.q AS diff_to_stock, -- 기말재고에 남는 차이
       u.use_qty * t.amt * 1.0 / t.q AS use_amt,
       (t.q - u.use_qty) * t.amt * 1.0 / t.q AS end_amt,
       (t.q - u.use_qty - t.count_qty) * t.amt * 1.0 / t.q AS shrink
FROM t JOIN u ON u.mat = t.mat
ORDER BY t.mat` },
    { id: "q7", step: 5, title: "재공품·제품 수불(가중평균, 정상 조업도 단가)", key: ["product"], sql:
`WITH r AS (            -- 변동 단가는 실제, 고정 단가는 정상 조업도(plan_qty)로 나눈다
  SELECT a.cc, f.var_cost * 1.0 / a.actual_qty AS rv,
         f.fix_cost * 1.0 / CASE WHEN a.actual_qty > a.plan_qty THEN a.actual_qty ELSE a.plan_qty END AS rf
  FROM activity a JOIN cc_after_cycle f ON f.cc = a.cc),
conv AS (
  SELECT o.product, SUM(o.qty * r.rv) AS v, SUM(o.qty * r.rf) AS f
  FROM order_activity o JOIN r ON r.cc = o.cc GROUP BY o.product),
eu AS (               -- 완성품환산량 단위원가: 재료는 전량, 가공비는 완성도만큼
  SELECT p.product, p.name, p.units AS done_qty, w.end_units, w.end_pct,
         (w.open_mat + p.material) * 1.0 / (p.units + w.end_units) AS um,
         (w.open_v + w.open_f + c.v + c.f) * 1.0 / (p.units + w.end_units * w.end_pct) AS uc
  FROM product p JOIN wip w ON w.product = p.product JOIN conv c ON c.product = p.product),
s AS (SELECT product, SUM(units) AS sold FROM sales GROUP BY product)
SELECT eu.product, eu.name, eu.um + eu.uc AS done_unit, eu.uc,
       eu.end_units, eu.um + eu.end_pct * eu.uc AS wip_unit,
       eu.end_units * (eu.um + eu.end_pct * eu.uc) AS wip_end,
       (g.open_v + g.open_f + eu.done_qty * (eu.um + eu.uc)) * 1.0 / (g.open_units + eu.done_qty) AS fg_unit,
       s.sold * (g.open_v + g.open_f + eu.done_qty * (eu.um + eu.uc)) * 1.0 / (g.open_units + eu.done_qty) AS cogs,
       g.open_units + eu.done_qty - s.sold AS fg_end_qty,
       (g.open_units + eu.done_qty - s.sold) * (g.open_v + g.open_f + eu.done_qty * (eu.um + eu.uc)) * 1.0 / (g.open_units + eu.done_qty) AS fg_end
FROM eu JOIN fg g ON g.product = eu.product JOIN s ON s.product = eu.product
ORDER BY eu.product` },
    { id: "q8", step: 5, title: "저가법: 순실현가능가치와 평가충당금", key: ["product"], sql:
`WITH pool AS (        -- 판매에 드는 원가 = 출하·물류 활동 원가를 출하 건수로 나눈 것
  SELECT f.total * a.share AS amt FROM cc_after_cycle f CROSS JOIN sga_activity a
  WHERE f.cc = '6100' AND a.driver = 'shipments'),
tot AS (SELECT SUM(shipments) AS n FROM sales),
s AS (
  SELECT product, SUM(revenue) * 1.0 / SUM(units) AS price,
         (SELECT amt FROM pool) * SUM(shipments) / (SELECT n FROM tot) / SUM(units) AS sell_cost
  FROM sales GROUP BY product),
n AS (                -- 재공품은 완성까지 더 들어갈 가공비도 뺀다
  SELECT i.product, i.name, s.price, s.sell_cost, s.price - s.sell_cost AS nrv, i.fg_unit, g.count_qty, g.allow_open,
         i.wip_unit, s.price - s.sell_cost - (1 - w.end_pct) * i.uc AS wip_nrv, i.end_units
  FROM inventory_ledger i JOIN s ON s.product = i.product      -- q7의 결과
  JOIN fg g ON g.product = i.product JOIN wip w ON w.product = i.product)
SELECT product, name, price, sell_cost, nrv, fg_unit,
       count_qty * CASE WHEN fg_unit > nrv THEN fg_unit - nrv ELSE 0 END AS fg_allow,
       end_units * CASE WHEN wip_unit > wip_nrv THEN wip_unit - wip_nrv ELSE 0 END AS wip_allow,
       allow_open
FROM n
ORDER BY product` }
  ];
  /* SQL이 앞 단계 결과를 표 이름으로 쓴다: 실행기는 q2 → cc_after_cycle, q3 → activity_rate, q4 → product_cost, q7 → inventory_ledger로 저장한다 */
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

  const SAVE_AS = { q2: "cc_after_cycle", q3: "activity_rate", q4: "product_cost", q7: "inventory_ledger" };

  /* 엔진으로 계산한 SQL 기대 결과(같은 열 이름) */
  function expected(d) {
    d = d || DATA;
    const r = close(d, { sgaMethod: "abc" }), cyc = r.cycle, name = {}; d.cost_center.forEach((c) => { name[c.cc] = c.name; });
    const ccs = Object.keys(cyc.primary).sort();
    const I = inventory(d, r, "normal"), byP = (a, b) => a.product.localeCompare(b.product);
    const pcMap = {}; r.products.forEach((p) => { pcMap[p.product] = p; });
    return {
      q1: ccs.filter((c) => d.primary_cost.some((p) => p.cc === c)).map((c) => ({ cc: c, name: name[c], var_cost: cyc.primary[c].V, fix_cost: cyc.primary[c].F, total: cyc.primary[c].V + cyc.primary[c].F })),
      q2: ccs.map((c) => ({ cc: c, var_cost: cyc.final[c].V, fix_cost: cyc.final[c].F, total: cyc.final[c].V + cyc.final[c].F })),
      q3: r.rates.map((x) => ({ cc: x.cc, act: x.act, cost: x.cost, actual_qty: x.qty, rate: x.rate, rate_v: x.rateV, rate_f: x.rateF })),
      q4: r.products.map((p) => ({ product: p.product, name: p.name, material: p.material, conversion: p.conv, var_cost: p.varCost, fix_cost: p.fixCost, unit_cost: p.unit })).sort((a, b) => a.product.localeCompare(b.product)),
      q5: r.copa.rows.map((x) => ({ customer: x.customer, product: x.product, revenue: x.revenue, cm1: x.cm1, cm2: x.cm2, sga_rev: x.sgaRev, sga_abc: x.sgaAbc, profit_rev: x.cm2 - x.sgaRev, profit_abc: x.cm2 - x.sgaAbc }))
        .sort((a, b) => (a.customer + a.product).localeCompare(b.customer + b.product)),
      q6: I.raw.map((m) => ({ mat: m.mat, name: m.name, std_price: m.std, actual_price: m.act, diff: m.diff, diff_to_use: m.use_diff, diff_to_stock: m.end_diff, use_amt: m.use_amt, end_amt: m.end_amt, shrink: m.shrink })),
      q7: I.rows.map((x) => ({ product: x.product, name: x.name, done_unit: x.done_unit, uc: x.done_unit - x.uM, end_units: x.wip_units, wip_unit: x.wip_unit, wip_end: x.wip_end, fg_unit: x.unit, cogs: x.cogs, fg_end_qty: x.fg_end_qty, fg_end: x.fg_end })).sort(byP),
      q8: I.rows.map((x) => ({ product: x.product, name: x.name, price: x.price, sell_cost: x.sell, nrv: x.nrv, fg_unit: x.unit, fg_allow: x.fg_allow, wip_allow: x.wip_allow, allow_open: x.allow_open })).sort(byP)
    };
  }

  return { DATA: DATA, DEFAULTS: DEFAULTS, cycle: cycle, rates: rates, productCost: productCost, copa: copa, transfer: transfer, close: close, flow: flow, exitOptions: exitOptions, rawLedger: rawLedger, inventory: inventory, rollForward: rollForward, inventoryBridge: inventoryBridge, overproduce: overproduce, SQL: SQL, SAVE_AS: SAVE_AS, expected: expected };
});
