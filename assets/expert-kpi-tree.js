/* KPI 트리 Expert 구역(예시값 기준): E1 샤플리 값 대 기울기 근사(계획 시점 ∇f · Δx, 중간점 ∇f · Δx),
   E2 말단 지표끼리의 상호작용 행렬 Iᵢⱼ = f(i, j) − f(i) − f(j) + f(∅)와 '주효과 + ½ Σ 상호작용' 근사 */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, K = window.KpiTreeEngine;
  if (!F || !E || !X || !K || !document.getElementById("x-kt-sc")) return;
  const $ = F.$, L = K.LEAVES, KS = K.KEYS;
  const P = KS.map((k) => L[k].plan), A = KS.map((k) => L[k].act), D = A.map((a, i) => a - P[i]);
  const f = (x) => { const v = {}; KS.forEach((k, i) => { v[k] = x[i]; }); return K.calc(v).roic; };
  const h = P.map((v) => Math.abs(v) * 1e-5);
  const sh = K.shapley(L, "roic");

  /* ---------- E1: 1차 근사 두 가지 ---------- */
  const gP = E.jacobian((x) => [f(x)], P, h)[0], gM = E.jacobian((x) => [f(x)], P.map((p, i) => (p + A[i]) / 2), h)[0];
  const tP = gP.map((g, i) => g * D[i]), tM = gM.map((g, i) => g * D[i]), sum = (a) => a.reduce((s, v) => s + v, 0);
  const pl = sh.players, ix = pl.map((k) => KS.indexOf(k));
  const gap = (t) => Math.sqrt(ix.reduce((s, i) => s + Math.pow(t[i] - sh.by[KS[i]], 2), 0) / ix.length);

  /* ---------- E2: 상호작용 ---------- */
  const at = (S) => { const x = P.slice(); S.forEach((i) => { x[i] = A[i]; }); return f(x); }, f0 = f(P);
  const main = ix.map((i) => at([i]) - f0);
  const I = ix.map((i) => ix.map((j) => (i === j ? 0 : at([i, j]) - at([i]) - at([j]) + f0)));
  const appr = ix.map((_, a) => main[a] + 0.5 * sum(I[a]));
  let mx = [0, 0, 0]; I.forEach((r, a) => r.forEach((v, b) => { if (b > a && Math.abs(v) > Math.abs(mx[0])) mx = [v, a, b]; }));
  const err2 = Math.max.apply(null, pl.map((k, a) => Math.abs(appr[a] - sh.by[k])));

  function draw() {
    const pts = [];
    ix.forEach((i) => { const k = KS[i], big = Math.abs(sh.by[k]) > 0.5;
      pts.push({ x: sh.by[k], y: tP[i], r: 4, color: F.css("--mark-muted"), title: L[k].label + " · 계획 시점 기울기", rows: [["샤플리", sh.by[k].toFixed(3) + "%p"], ["∇f(계획) · Δx", tP[i].toFixed(3) + "%p"]] });
      pts.push({ x: sh.by[k], y: tM[i], r: 4, color: F.css("--accent"), label: big ? L[k].label : "", title: L[k].label + " · 중간점 기울기", rows: [["샤플리", sh.by[k].toFixed(3) + "%p"], ["∇f(중간점) · Δx", tM[i].toFixed(3) + "%p"]] }); });
    X.scatter($("x-kt-sc"), pts, { line: [0, 1], xName: "샤플리 값(%p)", yName: "기울기 × 변화(%p)", fx: (v) => v.toFixed(1), fy: (v) => v.toFixed(1), label: "샤플리 값과 기울기 근사", H: 340 });
    X.heatmap($("x-kt-int"), I.map((r) => r.map((v) => v * 100)), { rows: pl.map((k) => L[k].label), label: "말단 지표 상호작용 행렬(bp)", valueName: "상호작용(bp)", max: 4, digits: 1, cell: 46 });
  }
  $("x-kt-e1-stat").innerHTML = "<span>ROIC <b>" + sh.plan.toFixed(2) + "% → " + sh.act.toFixed(2) + "%</b>(차이 " + sh.total.toFixed(3) + "%p, 바뀐 지표 " + pl.length + "개)</span><span>합계 샤플리 <b>" + sh.total.toFixed(3) + "</b> · 계획 기울기 <b>" + sum(tP).toFixed(3) + "</b> · 중간점 기울기 <b>" + sum(tM).toFixed(3) + "</b></span><span>지표별 오차(RMS) 계획 <b>" + gap(tP).toFixed(3) + "</b> · 중간점 <b>" + gap(tM).toFixed(4) + "%p</b></span>";
  $("x-kt-e2-stat").innerHTML = "<span>가장 큰 상호작용 <b>" + L[pl[mx[1]]].label + " × " + L[pl[mx[2]]].label + " " + (mx[0] * 100).toFixed(1) + "bp</b></span><span>상호작용 합(쌍) <b>" + (sum(I.map(sum)) / 2 * 100).toFixed(1) + "bp</b> · 주효과 합 <b>" + sum(main).toFixed(3) + "%p</b></span><span>주효과 + ½ Σ 상호작용 vs 샤플리 최대 오차 <b>" + (err2 * 100).toFixed(2) + "bp</b></span>";
  draw(); F.onRedraw(draw);
})();
