/* 13주 자금수지 Expert 구역(기본값, 한도대출 자동 인출을 끈 '자체 현금' 기준):
   E1 최저 잔액의 기울기(포락선 정리: 저점일까지의 흐름만 움직인다)와 회수 지연 주수에 따른 계단,
   E2 위험의 출처: 매출 충격만·회수 지연만 시뮬레이션과, 회수 지연 3⁵ = 243가지 상태를 모두 세는 정확한 분포 */
(function () {
  "use strict";
  const F = window.Fin, X = window.Expert, C = window.CashEngine;
  if (!F || !X || !C || !document.getElementById("x-cw-grad")) return;
  const $ = F.$, X0 = JSON.parse(JSON.stringify(C.DEFAULTS));
  const low = (x) => { x.rcf = Object.assign({}, x.rcf, { auto: false }); const f = C.forecast(x); let d = f.daily[0]; f.daily.forEach((q) => { if (q.cash < d.cash) d = q; }); return d; };
  const cp = () => JSON.parse(JSON.stringify(X0)), base = low(cp());

  /* ---------- E1: 입력 1단위가 최저 잔액을 얼마나 움직이나 ---------- */
  const fd = (fn) => { const x = cp(); fn(x); return low(x).cash - base.cash; };
  const SK = Object.keys(X0.sales);
  const G = SK.map((k) => ["매출 " + k.replace("-", ".") + " +1억", fd((x) => { x.sales[k] += 1; })])
    .concat([["기초 현금 +1억", fd((x) => { x.opening += 1; })], ["매입 비율 +1%p", fd((x) => { x.purchaseRatio += 1; })], ["월 급여 +1억", fd((x) => { x.payroll += 1; })]])
    .concat(X0.capex.map((c, i) => ["설비투자 " + c.date.slice(5).replace("-", ".") + " +1억", fd((x) => { x.capex[i].amount += 1; })]))
    .concat(X0.debt.map((c, i) => [(c.amount < 0 ? "상환 " : "차입 ") + c.date.slice(5).replace("-", ".") + " +1억", fd((x) => { x.debt[i].amount += 1; })]))
    .concat([["부가세 +1억", fd((x) => { x.vat[0].amount += 1; })]]);
  const DW = [0, 1, 2, 3, 4].map((w) => { const x = cp(); x.stress.delayWeeks = w; const d = low(x); return { w: w, cash: d.cash, date: d.date }; });
  const SD = [0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3].map((m) => { const x = cp(); x.stress.salesDrop = (1 - m) * 100; return low(x).cash; });

  /* ---------- E2: 위험의 출처 ---------- */
  const MO = { n: 2000 }, sOnly = C.simulate(cp(), Object.assign({}, MO, { p1: 0, p2: 0 })), dOnly = C.simulate(cp(), Object.assign({}, MO, { salesSd: 0 })), both = C.simulate(cp(), MO);
  const o = C.MC_DEFAULTS, PD = [1 - (o.p1 + o.p2) / 100, o.p1 / 100, o.p2 / 100], dist = {};
  let Em = 0, Pn = 0;
  (function rec(i, del, p) {
    if (i === SK.length) { const x = cp(); x.mc = { mult: {}, delay: del }; const m = Math.round(low(x).cash * 10) / 10; dist[m] = (dist[m] || 0) + p; Em += p * m; if (m < X0.minCash) Pn += p; return; }
    for (let d = 0; d < 3; d++) { const nd = Object.assign({}, del); nd[SK[i]] = d; rec(i + 1, nd, p * PD[d]); }
  })(0, {}, 1);
  const DV = Object.keys(dist).map(Number).sort((a, b) => a - b);
  const one = SK.map((k) => [1, 2].map((d) => { const x = cp(); x.mc = { mult: {}, delay: {} }; x.mc.delay[k] = d; return low(x).cash; }));
  const pc = (v) => (v * 100).toFixed(1) + "%";

  function draw() {
    X.bars($("x-cw-grad"), G, { label: "입력 1단위 변화 → 최저 잔액 변화(억원)", f: (v) => (v > 0 ? "+" : "") + v.toFixed(2) });
    X.bars($("x-cw-step"), DW.map((d) => ["회수 " + d.w + "주 지연 · 저점 " + d.date.slice(5).replace("-", "."), d.cash]), { label: "최저 잔액(억원)", f: (v) => v.toFixed(1) });
    X.bars($("x-cw-src"), [["매출 충격만", sOnly.need.p], ["회수 지연만", dOnly.need.p], ["둘 다(본문 설정)", both.need.p], ["정확한 값(지연 243가지 상태)", Pn]], { label: "한도대출이 필요할 확률(최저 잔액 < 최소 보유현금)", f: pc });
    X.bars($("x-cw-dist"), DV.map((v) => ["최저 잔액 " + v.toFixed(1) + "억", dist[v]]), { label: "회수 지연 상태별 확률(정확)", f: pc });
  }
  $("x-cw-e1-stat").innerHTML = "<span>최저 잔액 <b>" + base.cash.toFixed(1) + "억</b> · 저점일 <b>" + base.date.replace(/-/g, ".") + "</b>(한도대출 없이)</span><span>매출 ±30%에도 저점 <b>" + (Math.max.apply(null, SD) - Math.min.apply(null, SD) < 0.05 ? SD[0].toFixed(1) + "억 그대로" : Math.min.apply(null, SD).toFixed(1) + "~" + Math.max.apply(null, SD).toFixed(1) + "억") + "</b></span><span>회수 1주 지연 <b>" + DW[1].cash.toFixed(1) + "억</b>(" + (DW[1].cash - base.cash).toFixed(1) + ")</span>";
  $("x-cw-e2-stat").innerHTML = "<span>한도대출 필요 확률: 매출 충격만 <b>" + pc(sOnly.need.p) + "</b> · 회수 지연만 <b>" + pc(dOnly.need.p) + "</b> · 정확한 값 <b>" + pc(Pn) + "</b></span><span>최저 잔액 평균 <b>" + Em.toFixed(1) + "억</b>(정확) · " + both.minMean.toFixed(1) + "억(시뮬레이션 " + both.n.toLocaleString() + "번) &lt; 기본 경로 " + base.cash.toFixed(1) + "억</span><span>10월분만 1주 늦으면 <b>" + one[1][0].toFixed(1) + "억</b> · 9월분 2주 <b>" + one[0][1].toFixed(1) + "억</b></span>";
  draw(); F.onRedraw(draw);
})();
