/* 사업계획 달성 확률 Expert 구역(예시값 기준): E1 델타 방법 Var(OP) ≈ gᵀ R g와 오일러 기여(해석) 대 시뮬레이션 회귀 기여,
   E2 하위 5% 경로는 어떤 모습인가: 조건부 평균 E[z | 하위 5%] = −φ(1.645)/0.05 · R g ÷ √(gᵀRg) 대 시뮬레이션 꼬리 평균 */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, P = window.PlanRiskEngine, S = window.Stats;
  if (!F || !E || !X || !P || !S || !document.getElementById("x-pr-c")) return;
  const $ = F.$, x = P.DEFAULTS, K = P.KEYS, sig = K.map((k) => x.drivers[k].sd / 100), NM = K.map((k) => x.drivers[k].label);
  const op = (z) => { const v = {}; K.forEach((k, j) => { v[k] = x.drivers[k].plan * Math.exp(sig[j] * z[j] - sig[j] * sig[j] / 2); }); return P.pnl(v, x).op; };

  /* ---------- E1: g = ∂OP/∂z (z = 0), Var ≈ gᵀ R g ---------- */
  const z0 = K.map(() => 0), g = E.gradient(op, z0, 1e-4), R = x.corr;
  const Rg = R.map((r) => r.reduce((s, v, j) => s + v * g[j], 0)), V = g.reduce((s, gi, i) => s + gi * Rg[i], 0), V0 = g.reduce((s, gi) => s + gi * gi, 0);
  const cA = g.map((gi, i) => gi * Rg[i] / V);
  const sim = P.simulate(x), cS = sim.contrib.map((c) => c.share);

  /* ---------- E2: 꼬리 경로 (같은 시드로 다시 뽑아 z를 남김) ---------- */
  const L = S.cholesky(R), rg = S.rng(P.SIM.seed), rows = [];
  for (let i = 0; i < P.SIM.n; i++) { const e = K.map(() => rg.normal()), z = L.map((rw) => rw.reduce((s, l, j) => s + l * e[j], 0)); rows.push([op(z), z]); }
  rows.sort((a, b) => a[0] - b[0]);
  const nt = Math.floor(P.SIM.n * 0.05), tail = rows.slice(0, nt), zT = K.map((_, j) => E.mean(tail.map((q) => q[1][j])));
  const lam = Math.exp(-1.6449 * 1.6449 / 2) / Math.sqrt(2 * Math.PI) / 0.05;          /* E[u | u ≤ −1.645] = −λ */
  const zA = Rg.map((r) => -lam * r / Math.sqrt(V));
  const pctMove = (z, j) => (Math.exp(sig[j] * z - sig[j] * sig[j] / 2) - 1) * 100;

  function draw() {
    X.bars($("x-pr-c"), [].concat.apply([], K.map((k, i) => [[NM[i] + " · 해석", cA[i]], [NM[i] + " · 시뮬레이션", cS[i]]])), { label: "영업이익 분산 기여(오일러)", f: (v) => (v * 100).toFixed(1) + "%" });
    X.bars($("x-pr-t"), [].concat.apply([], K.map((k, i) => [[NM[i] + " · 해석", zA[i]], [NM[i] + " · 시뮬레이션", zT[i]]])), { label: "하위 5% 경로의 평균 충격(σ 단위)", f: (v) => (v > 0 ? "+" : "") + v.toFixed(2) + "σ" });
  }
  $("x-pr-e1-stat").innerHTML = "<span>g = ∂OP/∂z <b>" + g.map((v) => v.toFixed(1)).join(" · ") + "</b>억원/σ</span><span>표준편차 상관 무시 √gᵀg <b>" + Math.sqrt(V0).toFixed(1) + "</b> → 상관 반영 √gᵀRg <b>" + Math.sqrt(V).toFixed(1) + "</b> · 시뮬레이션 <b>" + sim.sd.toFixed(1) + "억원</b></span><span>선형 근사 R² <b>" + sim.r2.toFixed(3) + "</b> · 기여 최대 차이 <b>" + (Math.max.apply(null, cA.map((v, i) => Math.abs(v - cS[i]))) * 100).toFixed(1) + "%p</b></span>";
  $("x-pr-e2-stat").innerHTML = "<span>하위 5% 경로 <b>" + nt + "</b>개 평균 영업이익 <b>" + E.mean(tail.map((q) => q[0])).toFixed(1) + "억원</b></span><span>시뮬레이션 꼬리의 평균 충격 판매량 <b>" + pctMove(zT[0], 0).toFixed(1) + "%</b> · 단가 <b>" + pctMove(zT[1], 1).toFixed(1) + "%</b> · 환율 <b>" + pctMove(zT[2], 2).toFixed(1) + "%</b> · 원재료 <b>+" + pctMove(zT[3], 3).toFixed(1) + "%</b></span><span>λ = φ(1.645) ÷ 0.05 = <b>" + lam.toFixed(3) + "</b></span>";
  draw(); F.onRedraw(draw);
})();
