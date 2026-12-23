/* SAP CO 월마감 매뉴얼의 계산. 공장 숫자는 engines/coclose.js(가상 세라믹 공장 한 달, 백만원)에서 읽는다.
   1. stages: 마감 단계가 끝날 때마다 1차 원가 + 직접재료가 어디에 있는가. 어느 때든 합은 같고, 비어 있어야 하는 곳은 0
   2. split: 자재원장의 가격차이 나누기. 차이 = 기초의 차이 + 송장 수량 × (매입단가 − 표준단가).
      송장 수량이 누적 재고(기초 + 입고)보다 많으면 재고가 덮는 비율만 자재에 붙고 나머지는 남는다(가격 제한, price limiter)
      실제단가 = 표준단가 + 자재에 붙은 차이 ÷ 누적 재고, 붙은 차이는 출고와 기말재고에 수량 비율로 나뉜다
   3. late: 마감 뒤에 들어온 비용 전표를 원가센터에 더해 처음부터 다시 계산했을 때의 변화 */
(function (root, factory) {
  const node = typeof module === "object" && module.exports;
  const api = factory(node ? require("./coclose.js") : root.CoClose);
  if (node) module.exports = api; else root.SapManual = api;
})(typeof self !== "undefined" ? self : this, function (C) {
  "use strict";
  const sum = (a) => a.reduce((s, x) => s + x, 0), tot = (b) => b.V + b.F;
  const KEYS = ["support", "prod", "order", "cogs", "seg", "sga"];

  function stages(d) {
    d = d || C.DATA;
    const R = C.close(d), P = R.cycle.primary, E = R.cycle.final, by = (k, b) => sum(d.cost_center.filter((c) => k.indexOf(c.kind) >= 0).map((c) => tot(b[c.cc])));
    const mk = (step, name, zero, v) => { const o = { step: step, name: name, zero: zero, total: 0 }; KEYS.forEach((k) => { o[k] = v[k] || 0; o.total += o[k]; }); return o; };
    const help = ["공통", "보조"], prod = by("생산", E), sga = by("판관", E);
    return [
      mk(2, "1차 원가 확인", [], { support: by(help, P), prod: by("생산", P), sga: by("판관", P), order: R.material }),
      mk(4, "배부 사이클", ["support"], { support: by(help, E), prod: prod, sga: sga, order: R.material }),
      mk(5, "실제단가 재평가", ["support", "prod"], { sga: sga, order: R.material + sum(R.products.map((p) => p.conv)) }),
      mk(7, "오더 정산", ["support", "prod", "order"], { sga: sga, cogs: sum(R.products.map((p) => p.total)) }),
      mk(9, "CO-PA 배부", ["support", "prod", "order", "sga"], { seg: sum(R.copa.rows.map((r) => r.varCost + r.fixCost + r.sga)) })
    ];
  }

  /* i: std·openPrice·price(천원/단위), openQty·grQty·invQty·useQty. 금액은 백만원 */
  function split(i) {
    const q = i.openQty + i.grQty, use = Math.min(i.useQty, q), end = q - use, k = 1 / 1000;
    const dOpen = i.openQty * (i.openPrice - i.std) * k, dInv = i.invQty * (i.price - i.std) * k, cover = i.invQty > 0 ? Math.min(1, q / i.invQty) : 1;
    const on = dOpen + dInv * cover, off = dInv * (1 - cover), act = q > 0 ? i.std + on / q / k : i.std;
    return { qty: q, use: use, end: end, cover: cover, diff: dOpen + dInv, on: on, off: off, act: act,
      useStd: use * i.std * k, useDiff: q > 0 ? on * use / q : 0, endStd: end * i.std * k, endDiff: q > 0 ? on * end / q : 0 };
  }
  /* 기본값: 월마감 재현 5단계의 질화알루미늄 분말 */
  function splitDefault(d) {
    d = d || C.DATA; const m = d.raw_material[0], use = sum(d.raw_issue.filter((r) => r.mat === m.mat).map((r) => r.qty));
    return { std: m.std_price * 1000, openQty: m.open_qty, openPrice: m.open_amt / m.open_qty * 1000, grQty: m.gr_qty, invQty: m.gr_qty, price: m.gr_amt / m.gr_qty * 1000, useQty: use };
  }

  function late(cc, amount, d) {
    d = d || C.DATA; const e = JSON.parse(JSON.stringify(d)); e.primary_cost.push({ cc: cc, element: "늦은 전표", vf: "F", amount: amount });
    const a = C.close(d), b = C.close(e), kind = d.cost_center.find((c) => c.cc === cc).kind, from = { "공통": 4, "보조": 4, "생산": 5, "판관": 9 }[kind];
    return { kind: kind, from: from, redo: [4, 5, 6, 7, 8, 9].filter((s) => s >= from), op: b.opProfit - a.opProfit,
      products: a.products.map((p, i) => ({ name: p.name, before: p.unit, after: b.products[i].unit, pct: b.products[i].unit / p.unit - 1 })),
      segs: a.copa.rows.map((r, i) => ({ customer: r.customer, product: r.product, before: r.profit, after: b.copa.rows[i].profit, d: b.copa.rows[i].profit - r.profit })) };
  }
  return { KEYS: KEYS, stages: stages, split: split, splitDefault: splitDefault, late: late };
});
