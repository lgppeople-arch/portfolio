/* 투자를 늘린 제조업체는 3년 뒤 더 벌까 Expert 구역: E1 프리시-워-러벨 부분 회귀(통제변수를 걸러 낸 투자율과 ROA 변화, 20개 구간 평균)와 VIF,
   E2 결정계수의 섀플리 분해(ROA 변화의 설명력 가운데 투자율 몫). 모두 연도 × 업종 평균을 뺀(고정효과) 2,744개 관측치를 한데 모아 계산한다. */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, D = window.CapexPanelData, C = window.CapexPanel;
  if (!F || !E || !X || !D || !C || !document.getElementById("x-cp-fwl")) return;
  const $ = F.$, P = C.prep(D), KEYS = ["droa", "inv_w", "roa0_w", "size", "g0_w"];
  const Z = [];
  P.years.forEach((t) => {
    const g = P.D.filter((d) => d.year === t), s = {};
    g.forEach((d) => { const q = s[d.grp] || (s[d.grp] = { n: 0 }); q.n++; KEYS.forEach((k) => { q[k] = (q[k] || 0) + d[k]; }); });
    g.forEach((d) => { const o = {}; KEYS.forEach((k) => { o[k] = d[k] - s[d.grp][k] / s[d.grp].n; }); Z.push(o); });
  });
  const y = Z.map((z) => z.droa), Xa = Z.map((z) => [z.inv_w, z.roa0_w, z.size, z.g0_w]), VN = ["투자율", "올해 ROA", "규모(10분위)", "매출 증가율"];

  /* ---------- E1: 전체 회귀, FWL 잔차, 20구간 평균 ---------- */
  const full = E.ols(Xa, y, VN), f = E.fwl(Z.map((z) => z.inv_w), y, Z.map((z) => [z.roa0_w, z.size, z.g0_w])), vif = E.vif(Xa);
  const NB = 20, ord = f.ex.map((_, i) => i).sort((a, b) => f.ex[a] - f.ex[b]);
  const bins = Array.from({ length: NB }, (_, b) => { const ix = ord.slice(Math.floor(b * ord.length / NB), Math.floor((b + 1) * ord.length / NB)); return { x: E.mean(ix.map((i) => f.ex[i])), y: E.mean(ix.map((i) => f.ey[i])), n: ix.length }; });

  /* ---------- E2: 섀플리 R² ---------- */
  const SH = E.shapleyR2(Xa, y), r0 = E.Stats.mlr(Xa.map((r) => r.slice(1)), y), pr2 = (r0.sse - full.sse) / r0.sse;

  function draw() {
    X.scatter($("x-cp-fwl"), bins.map((b, i) => ({ x: b.x * 100, y: b.y * 100, r: 5, color: F.css("--input"), title: (i + 1) + "번째 구간(" + b.n + "곳)", rows: [["걸러 낸 투자율", (b.x * 100).toFixed(1) + "%p"], ["걸러 낸 3년 뒤 ROA 변화", (b.y * 100).toFixed(2) + "%p"]] })), { line: [0, f.slope], xName: "통제변수로 설명되지 않는 투자율(%p)", yName: "같은 방식으로 걸러 낸 3년 뒤 ROA 변화(%p)", fx: (v) => v.toFixed(0), fy: (v) => v.toFixed(1), label: "부분 회귀 그림(20개 구간 평균)", H: 340 });
    X.bars($("x-cp-sh"), VN.map((n, j) => [n, SH.share[j]]), { label: "섀플리 R² 몫", f: (v) => (v * 100).toFixed(2) + "%p" });
  }
  $("x-cp-e1-stat").innerHTML = "<span>관측치 <b>" + Z.length.toLocaleString() + "</b>개(연도 × 업종 평균 제거)</span><span>전체 회귀 투자율 계수 <b>" + full.b[1].toFixed(4) + "</b> = FWL 기울기 <b>" + f.slope.toFixed(4) + "</b></span><span>VIF <b>" + vif.map((v) => v.toFixed(2)).join(" · ") + "</b></span>";
  $("x-cp-e2-stat").innerHTML = "<span>전체 R² <b>" + (SH.total * 100).toFixed(1) + "%</b></span><span>올해 ROA <b>" + (SH.share[1] * 100).toFixed(1) + "%p</b>(" + (SH.share[1] / SH.total * 100).toFixed(0) + "%) · 투자율 <b>" + (SH.share[0] * 100).toFixed(2) + "%p</b>(" + (SH.share[0] / SH.total * 100).toFixed(1) + "%)</span><span>투자율의 부분 R² <b>" + (pr2 * 100).toFixed(2) + "%</b></span>";
  draw(); F.onRedraw(draw);
})();
