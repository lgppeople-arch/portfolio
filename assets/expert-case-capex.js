/* 컨설팅 사례 Expert 구역: E1 설비투자 감속 비율 × 매출채권 일수 변화에 따른 자체 조달 성장률 지도,
   E2 공정별 가동률이 90%·100%에 닿기까지 남은 분기 */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, CF = window.CashflowEngine, CO = window.CoClose;
  if (!F || !E || !X || !CF || !CO || !document.getElementById("x-cc-map")) return;
  const $ = F.$, Q = CF.Q, pl = CF.DATA.pl, lq = Q[Q.length - 1], rows = CF.bridge().rows, last = rows[rows.length - 1];
  const bal = (a) => CF.DATA.bs.find((r) => r.quarter === lq && r.account === a).balance;
  const nwc = bal("매출채권") + bal("재고자산") - bal("매입채무"), S = pl[pl.length - 1].revenue, capex = -last.capex;
  const tax = CF.DATA.cash.filter((c) => c.quarter.slice(0, 4) === "2026").reduce((s, c, _, a) => s + c.tax_paid / a.length, 0);
  const g = Math.pow(S / pl[4].revenue, 1 / 3) - 1, cuts = [0, 0.1, 0.2, 0.3, 0.4], dd = [5, 0, -5, -10];
  const gs = (c, d) => E.selfFundGrowth(last.ebitda - tax, capex * (1 - c), nwc + d * S / CF.DAYS);
  const M = dd.map((d) => cuts.map((c) => gs(c, d) * 100));
  $("x-cc-e1-stat").innerHTML = "<span>NWC <b>" + F.num(nwc, 0) + "</b></span><span>∂g*/∂c <b>" + F.num(capex / nwc * 100, 1) + "%p</b></span><span>g*(0, 0) <b>" + F.num(gs(0, 0) * 100, 2) + "%</b> → g*(20%, 0) <b>" + F.num(gs(0.2, 0) * 100, 2) + "%</b> → g*(20%, −5일) <b>" + F.num(gs(0.2, -5) * 100, 2) + "%</b></span><span>최근 성장률 <b>" + F.num(g * 100, 2) + "%</b></span>";
  const U = CO.DATA.activity.map((a) => ({ name: a.cc + " " + a.act, u: a.actual_qty / a.plan_qty }));
  $("x-cc-e2-stat").innerHTML = U.map((a) => "<span>" + a.name + " <b>" + F.num(a.u * 100, 1) + "%</b> → 90%까지 <b>" + F.num(E.periodsTo(a.u, 0.9, g), 1) + "</b>분기</span>").join("");
  function draw() {
    X.heatmap($("x-cc-map"), M, { rows: dd.map((d) => "DSO " + (d > 0 ? "+" : d < 0 ? "−" : "±") + Math.abs(d) + "일"), cols: cuts.map((c) => "감속 " + c * 100 + "%"), digits: 1, valueName: "g*(분기 %)", label: "자체 조달 성장률 지도" });
    const items = [];
    [0.02, g].forEach((gg) => U.forEach((a) => { items.push([a.name + " · " + F.num(gg * 100, 1) + "%: 90%까지", E.periodsTo(a.u, 0.9, gg)]); }));
    [0.02, g].forEach((gg) => U.forEach((a) => { items.push([a.name + " · " + F.num(gg * 100, 1) + "%: 100%까지", E.periodsTo(a.u, 1, gg)]); }));
    X.bars($("x-cc-cap"), items, { label: "가동률 목표까지 남은 분기", f: (v) => F.num(v, 1) + "분기" });
  }
  draw(); F.onRedraw(draw);
})();
