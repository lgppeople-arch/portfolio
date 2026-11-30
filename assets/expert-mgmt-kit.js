/* 관리회계 키트 Expert 구역(기본값 기준): E1 보조부문 상호배부를 행렬로: t = (I − A)⁻¹c 의 노이만 급수(라운드별 미배부액)와
   '상호 − 직접 = 순이전 N × (설비보전 분배 비율 − 전력 분배 비율)' 항등식, 상호 사용 비율 격자,
   E2 경제적 주문량 비용 곡선의 평평함: Q/Q*의 벌점 cosh(ln r) − 1 과 2차 근사, 수요·보유비 추정 오차 격자 */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, M = window.MgmtEngine;
  if (!F || !E || !X || !M || !document.getElementById("x-mk-round")) return;
  const $ = F.$, sum = (a) => a.reduce((s, v) => s + v, 0), OPS = [2, 3, 4];

  /* ---------- E1: 보조부문 두 곳 ---------- */
  const sv = M.DIV.svc, u = sv.use, A = [[0, u[1][0]], [u[0][1], 0]];   /* A[i][k] = k가 i에게 넘기는 비율 */
  const NU = E.neumann(A, sv.cost, 8), t = NU.exact;
  const share = [0, 1].map((i) => OPS.map((j) => u[i][j] / sum(OPS.map((k) => u[i][k]))));   /* 운영부문 분배 비율 s₁, s₂ */
  const opsOf = (tv) => OPS.map((j) => tv[0] * u[0][j] + tv[1] * u[1][j]);
  const left = NU.part.map((p) => sum(sv.cost) - sum(opsOf(p)));        /* 라운드 k까지 운영부문에 닿지 않은 금액 */
  const N = u[0][1] * t[0] - u[1][0] * t[1];                             /* 전력 → 설비보전 순이전 */
  const dir = M.service(M.DIV, "direct"), rec = M.service(M.DIV, "reciprocal"), stp = M.service(M.DIV, "step");
  const iden = share[1].map((v, j) => N * (v - share[0][j]));
  /* 격자: 전력이 설비보전에 주는 비율 a, 설비보전이 전력에 주는 비율 b. 운영부문 사이 비율은 그대로 두고 비례로 줄인다 */
  const G = [0, 0.1, 0.2, 0.3, 0.4, 0.5];
  const grid = G.map((a) => G.map((b) => {
    const d = JSON.parse(JSON.stringify(M.DIV));
    d.svc.use = [[0, a].concat(share[0].map((s) => s * (1 - a))), [b, 0].concat(share[1].map((s) => s * (1 - b)))];
    return M.service(d, "reciprocal")[0] - M.service(d, "direct")[0];
  }));

  /* ---------- E2: 경제적 주문량 ---------- */
  const e = M.INV.eoq, q = M.eoq(e), pen = (r) => (r + 1 / r) / 2 - 1;
  const QS = [5000, 8000, 10000, 15000, 20000, 25000];
  const curve = [], approx = [];
  for (let x = 0.35; x <= 2.05; x += 0.025) { curve.push([x, pen(x) * 100]); approx.push([x, Math.log(x) * Math.log(x) / 2 * 100]); }
  const ER = [0.5, 0.7, 1, 1.4, 2], EN = ER.map((v) => "×" + v);
  const egrid = ER.map((a) => ER.map((b) => pen(Math.sqrt(a / b)) * 100));   /* 행 = 수요 추정 배수, 열 = 보유비 추정 배수 */

  function draw() {
    X.bars($("x-mk-round"), left.slice(0, 6).map((v, k) => [(k === 0 ? "0라운드(자기 원가만)" : k + "라운드까지"), v]), { label: "라운드별 아직 운영부문에 닿지 않은 금액(백만원)", f: (v) => (v >= 1 ? v.toFixed(1) : v.toFixed(3)) });
    X.heatmap($("x-mk-grid"), grid, { rows: G.map((a) => "전력→보전 " + (a * 100).toFixed(0) + "%"), cols: G.map((b) => "보전→전력 " + (b * 100).toFixed(0) + "%"), label: "A 사업부 배부액: 상호배부 − 직접배부(백만원)", valueName: "차이(백만원)", digits: 1, max: 17, cell: 56 });
    X.scatter($("x-mk-eoq"), QS.map((Q) => ({ x: Q / q.q, y: (q.cost(Q) / q.minCost - 1) * 100, r: 5, color: F.css("--input"), label: (Q / 1000).toFixed(0) + "천 개", title: "1회 " + Q.toLocaleString() + "개 주문", rows: [["Q / Q*", (Q / q.q).toFixed(2)], ["연 비용", q.cost(Q).toFixed(2) + "백만원"], ["최소 대비", "+" + ((q.cost(Q) / q.minCost - 1) * 100).toFixed(1) + "%"]] })).concat([{ x: 0.35, y: 0, r: 0.01 }, { x: 2.05, y: 0, r: 0.01 }]), { paths: [{ pts: curve, color: F.css("--accent") }, { pts: approx, color: F.css("--mark-muted") }], xName: "주문량 ÷ 경제적 주문량(Q / Q*)", yName: "최소 비용 대비 늘어난 비용(%)", fx: (v) => v.toFixed(1), fy: (v) => v.toFixed(0), label: "주문량을 벗어날 때의 비용 벌점", H: 320 });
    X.heatmap($("x-mk-err"), egrid, { rows: ER.map((v) => "수요 " + "×" + v), cols: ER.map((v) => "보유비 ×" + v), label: "추정이 틀렸을 때 늘어나는 연 비용(%)", valueName: "비용 증가(%)", digits: 1, max: 25, cell: 64 });
  }
  $("x-mk-e1-stat").innerHTML = "<span>스펙트럼 반지름 ρ(A) = √(u₁₂·u₂₁) <b>" + NU.rho.toFixed(3) + "</b> · 두 라운드마다 미배부액 × <b>" + (NU.rho * NU.rho).toFixed(2) + "</b></span><span>총원가 t = <b>" + t.map((v) => v.toFixed(1)).join(" · ") + "</b>(받은 몫 포함) · 순이전 N <b>" + N.toFixed(1) + "</b></span><span>A 사업부 직접 <b>" + dir[0].toFixed(1) + "</b> · 단계 <b>" + stp[0].toFixed(1) + "</b> · 상호 <b>" + rec[0].toFixed(1) + "</b>백만원</span>";
  $("x-mk-e2-stat").innerHTML = "<span>Q* <b>" + Math.round(q.q).toLocaleString() + "</b>개 · 최소 연 비용 <b>" + q.minCost.toFixed(1) + "</b>백만원</span><span>Q ±20% → <b>+" + (pen(1.2) * 100).toFixed(1) + "% · +" + (pen(0.8) * 100).toFixed(1) + "%</b></span><span>수요를 두 배로 잘못 잡으면 <b>+" + (pen(Math.SQRT2) * 100).toFixed(1) + "%</b>(" + (pen(Math.SQRT2) * q.minCost).toFixed(1) + "백만원)</span>";
  draw(); F.onRedraw(draw);
})();
