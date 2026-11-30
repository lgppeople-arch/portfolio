/* M&A 절차 Expert 구역(예시 가정): E1 경쟁입찰의 승자의 저주: 공통가치의 추정 오차와 입찰자 수에 따른 최댓값 순서통계량,
   이긴다는 조건을 넣은 추정(E[V | s, 이김] = s − σ·E[max])과 시뮬레이션, E2 언아웃으로 가격 차이 메우기:
   매수인·매도인의 다른 기대 아래 콜(로그정규 부분 기댓값)의 가치 차이와 행사가격별 효율 */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, S = window.Stats;
  if (!F || !E || !X || !S || !document.getElementById("x-mp-wc")) return;
  const $ = F.$, pc = (v, d) => (v * 100).toFixed(d === undefined ? 1 : d) + "%";

  /* ---------- E1: 추정치 sᵢ = V(1 + σεᵢ), 가장 높게 추정한 쪽이 이긴다 ---------- */
  const SG = [0.1, 0.15, 0.2, 0.3], NS = [1, 2, 3, 4, 5, 6, 8, 10, 12], EM = NS.map((n) => E.expMaxNormal(n));
  const rng = S.rng(5), R = 40000;
  const MC = NS.map((n, j) => { let naive = 0, shaded = 0; for (let a = 0; a < R; a++) { let m = -Infinity; for (let i = 0; i < n; i++) { const e = rng.normal(); if (e > m) m = e; } naive += 0.15 * m; shaded += 0.15 * m - 0.15 * EM[j]; } return { n: n, naive: naive / R, shaded: shaded / R }; });
  const i5 = NS.indexOf(5);

  /* ---------- E2: 2년차 EBITDA X ~ 로그정규, 매수인 중앙값 100억, 매도인 120억, σ 25%, 배수 8배(가정) ---------- */
  const sg = 0.25, M = 8, Fb = 100 * Math.exp(sg * sg / 2), Fs = 120 * Math.exp(sg * sg / 2), gap = M * (Fs - Fb);
  const KS = []; for (let K = 0; K <= 160.001; K += 5) KS.push(K);
  const eo = KS.map((K) => { const b = E.lognormCall(Fb, sg, K), s = E.lognormCall(Fs, sg, K); return { K: K, b: b, s: s, cost: gap / (s / b - 1), k: M * (Fs - Fb) / (s - b) }; });
  const at = (K) => eo.find((q) => q.K === K), e100 = at(100), bridge = M * (e100.s - e100.b), cost = M * e100.b;

  function draw() {
    const col = [F.css("--input"), F.css("--accent"), F.css("--neg"), F.css("--mark-muted")];
    X.scatter($("x-mp-wc"), MC.map((r) => ({ x: r.n, y: r.naive * 100, r: 4.5, color: F.css("--accent"), title: "입찰자 " + r.n + "곳 · σ 15%", rows: [["추정대로 쓸 때 로그 과지불(시뮬레이션)", pc(r.naive, 2)], ["σ·E[max]", pc(0.15 * EM[NS.indexOf(r.n)], 2)], ["깎아 쓸 때", pc(r.shaded, 2)]] })).concat([{ x: 1, y: 0, r: 0.01 }, { x: 12, y: 0.3 * EM[EM.length - 1] * 100, r: 0.01 }]),
      { paths: SG.map((s, i) => ({ pts: NS.map((n, j) => [n, s * EM[j] * 100]), color: col[i] })), xName: "입찰자 수", yName: "이긴 쪽의 평균 과대추정(로그, %)", fx: (v) => v.toFixed(0), fy: (v) => v.toFixed(0), label: "입찰자 수와 추정 오차에 따른 승자의 저주", H: 300 });
    X.scatter($("x-mp-eo"), eo.filter((q) => q.K % 20 === 0).map((q) => ({ x: q.K, y: q.cost, r: 4.5, color: q.K === 100 ? F.css("--neg") : F.css("--accent"), label: q.K >= 60 ? "지급 " + q.k.toFixed(0) + "배" : "", title: "행사가격 " + q.K + "억", rows: [["매수인 기대 비용", q.cost.toFixed(0) + "억"], ["EBITDA 1억 초과당 지급", q.k.toFixed(1) + "억"], ["매도인 ÷ 매수인 가치", (q.s / q.b).toFixed(2) + "배"]] })).concat([{ x: 0, y: 0, r: 0.01 }, { x: 160, y: gap * 5.2, r: 0.01 }]),
      { paths: [{ pts: eo.map((q) => [q.K, q.cost]), color: F.css("--accent") }, { pts: [[0, gap], [160, gap]], color: F.css("--mark-muted") }], xName: "언아웃 기준 EBITDA(행사가격, 억원)", yName: "차이를 다 메우는 언아웃의 매수인 기대 비용(억원)", fx: (v) => v.toFixed(0), fy: (v) => v.toFixed(0), label: "행사가격별로 가격 차이를 메우는 데 드는 비용", H: 300 });
  }
  $("x-mp-e1-stat").innerHTML = "<span>E[n개 정규 최댓값]: 2곳 <b>" + EM[1].toFixed(2) + "</b> · 5곳 <b>" + EM[i5].toFixed(2) + "</b> · 10곳 <b>" + EM[NS.indexOf(10)].toFixed(2) + "</b></span><span>5곳 · σ 15%: 추정대로 쓰면 로그로 평균 <b>" + pc(0.15 * EM[i5]) + "</b> 비싸게 삼(시뮬레이션 " + R.toLocaleString() + "번 " + pc(MC[i5].naive) + ")</span><span>상한 = 내 추정 × e^(−σ·E[max]) = <b>" + pc(Math.exp(-0.15 * EM[i5]), 0) + "</b> → 이긴 뒤 평균 과지불 <b>" + pc(MC[i5].shaded, 2) + "</b></span>";
  $("x-mp-e2-stat").innerHTML = "<span>가정: 2년차 EBITDA 중앙값 매수인 <b>100억</b> · 매도인 <b>120억</b> · σ 25% · 배수 8배 → 가격 차이 <b>" + gap.toFixed(0) + "억</b></span><span>8배 × (EBITDA − 100억)⁺: 매수인 기대 비용 <b>" + cost.toFixed(0) + "억</b> · 메우는 차이 <b>" + bridge.toFixed(0) + "억</b>(" + pc(bridge / gap, 0) + ")</span><span>차이를 다 메우는 비용: 행사가격 0 <b>" + at(0).cost.toFixed(0) + "억</b> · 100억 <b>" + e100.cost.toFixed(0) + "억</b> · 140억 <b>" + at(140).cost.toFixed(0) + "억</b></span>";
  draw(); F.onRedraw(draw);
})();
