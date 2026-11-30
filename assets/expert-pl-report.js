/* 월 손익 보고 Expert 구역(예시 데이터, 9월 누계): E1 공헌이익 차이의 물량·믹스·비율 분해(전사 분해와 사업부 합이 다른 이유),
   E2 추정 방식 세 가지의 이동 원점 백테스트(기준월 3~8월, 다음 석 달 영업이익 오차) */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, P = window.PlEngine;
  if (!F || !E || !X || !P || !document.getElementById("x-pl-mix")) return;
  const $ = F.$, rows = P.sample(), AS = 9, BU = P.BUS;
  const sumTo = (mo, side, n) => { const o = { rev: 0, mat: 0, lab: 0, ovh: 0, sga: 0 }; for (let i = 0; i < n; i++) Object.keys(o).forEach((k) => { o[k] += mo[i][side][k]; }); return o; };

  /* ---------- E1 ---------- */
  const D = BU.map((b) => { const mo = P.cube(rows, b); return { p: P.derive(sumTo(mo, "plan", AS)), a: P.derive(sumTo(mo, "act", AS)) }; });
  const co = P.cube(rows, "전사"), cb = P.bridge(sumTo(co, "plan", AS), sumTo(co, "act", AS));
  const db = D.map((d) => P.bridge(d.p, d.a));
  const ms = E.mixSplit(D.map((d) => d.p.rev), D.map((d) => d.p.cmr), D.map((d) => d.a.rev), D.map((d) => d.a.cmr));
  const dVol = db.reduce((s, b) => s + b.items[0].v, 0), dCmr = db.reduce((s, b) => s + b.items[1].v, 0);
  const wP = D.map((d) => d.p.rev / D.reduce((s, x) => s + x.p.rev, 0)), wA = D.map((d) => d.a.rev / D.reduce((s, x) => s + x.a.rev, 0));

  /* ---------- E2 ---------- */
  const M = ["plan", "ytd", "trend3"], MN = ["계획 유지", "누계 달성률", "최근 3개월"], SC = ["전사"].concat(BU);
  const BT = SC.map((sc) => { const mo = P.cube(rows, sc); return M.map((m) => { const e = []; for (let t = 3; t < AS; t++) { const fc = P.forecast(mo, t, m); for (let h = 0; h < 3 && t + h < AS; h++) e.push(P.derive(fc[h].v).op - P.derive(mo[t + h].act).op); } return { mae: E.mean(e.map(Math.abs)), bias: E.mean(e), n: e.length }; }); });
  const best = BT.map((r) => r.reduce((b, x, j) => (x.mae < r[b].mae ? j : b), 0));

  function draw() {
    X.bars($("x-pl-mix"), [["전사 분해 · 매출 증감", cb.items[0].v], ["전사 분해 · 공헌이익률 변화", cb.items[1].v], ["사업부 합 · 매출 증감", dVol], ["사업부 합 · 공헌이익률 변화", dCmr], ["3분해 · 물량", ms.vol], ["3분해 · 믹스", ms.mix], ["3분해 · 사업부 공헌이익률", ms.rate]], { label: "9월 누계 공헌이익 차이의 세 가지 분해(억원)", f: (v) => (v > 0 ? "+" : "") + v.toFixed(1) });
    X.heatmap($("x-pl-bt"), BT.map((r) => r.map((x) => x.mae)), { rows: SC, cols: MN, label: "추정 방식별 평균 절대 오차(억원)", valueName: "MAE(억원)", max: 6, digits: 2, cell: 80 });
  }
  $("x-pl-e1-stat").innerHTML = "<span>공헌이익 차이 <b>" + ms.total.toFixed(1) + "억</b> = 물량 <b>" + ms.vol.toFixed(1) + "</b> + 믹스 <b>+" + ms.mix.toFixed(1) + "</b> + 사업부 공헌이익률 <b>" + ms.rate.toFixed(1) + "</b></span><span>매출 비중 1사업부 <b>" + (wP[0] * 100).toFixed(1) + "% → " + (wA[0] * 100).toFixed(1) + "%</b> · 공헌이익률 <b>" + (D[0].p.cmr * 100).toFixed(1) + "%</b> 대 2사업부 <b>" + (D[1].p.cmr * 100).toFixed(1) + "%</b>(계획)</span>";
  $("x-pl-e2-stat").innerHTML = "<span>기준월 3~8월 × 다음 석 달(9월까지) = 범위마다 <b>" + BT[0][0].n + "</b>개 오차</span>" + SC.map((sc, i) => "<span>" + sc + " 최선 <b>" + MN[best[i]] + " " + BT[i][best[i]].mae.toFixed(2) + "</b> · 계획 유지 " + BT[i][0].mae.toFixed(2) + "(편향 " + (BT[i][0].bias > 0 ? "+" : "") + BT[i][0].bias.toFixed(2) + ")</span>").join("");
  draw(); F.onRedraw(draw);
})();
