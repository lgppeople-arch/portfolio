/* 비용예산 증액 우선순위 Expert 구역(예시값 기준): E1 0-1 배낭의 선형계획 완화(LP)와 쌍대 가격 λ, 정수 해와의 차이(정수성 간극),
   E2 예산을 늘릴 때 최적 조합이 단조롭게 늘어나나: 예산 × 요청 선택 행렬 */
(function () {
  "use strict";
  const F = window.Fin, X = window.Expert, B = window.BudgetEngine;
  if (!F || !X || !B || !document.getElementById("x-bo-lp")) return;
  const $ = F.$, x = B.DEFAULTS, A = B.analyze(x), Ev = A.E;
  const must = Ev.filter((e) => e.it.must), cand = Ev.filter((e) => !e.it.must && e.ce > 0).sort((a, b) => b.ce / b.it.cost - a.ce / a.it.cost);
  const mc = must.reduce((s, e) => s + e.it.cost, 0), mv = must.reduce((s, e) => s + e.ce, 0);

  /* ---------- E1: LP 완화 = 효율 순으로 채우고 마지막 요청은 쪼갬, λ = 그 요청의 효율 ---------- */
  function lp(b) {
    let left = b - mc, v = mv, lam = 0;
    for (const e of cand) { if (left <= 1e-12) { if (!lam) lam = e.ce / e.it.cost; break; } const t = Math.min(1, left / e.it.cost); v += t * e.ce; left -= t * e.it.cost; if (t < 1) lam = e.ce / e.it.cost; }
    return { v: b < mc ? null : v, lam: lam };
  }
  const ip = (b) => { const f = A.frontier[Math.max(0, Math.min(A.frontier.length - 1, Math.round(b / B.UNIT)))]; return f ? f.v : null; };
  const L30 = lp(x.budget), I30 = ip(x.budget), dual = (lam) => mv + cand.reduce((s, e) => s + Math.max(0, e.ce - lam * e.it.cost), 0) + lam * (x.budget - mc);
  let gmax = [0, 0]; A.frontier.forEach((f) => { if (f.v === null || f.b < 10) return; const l = lp(f.b).v, g = l - f.v; if (g > gmax[0]) gmax = [g, f.b]; });

  /* ---------- E2: 예산 b마다 최적 조합 ---------- */
  const BS = []; for (let b = 8; b <= 44; b += 2) BS.push(b);
  const items = Ev.filter((e) => e.it.must || e.ce > 0).map((e) => e.i);
  const SEL = BS.map((b) => B.knapsack(Ev, b).sel);
  const M = items.map((i) => SEL.map((s) => (s.indexOf(i) >= 0 ? 1 : 0)));
  const flips = items.map((_, r) => { let c = 0; for (let j = 1; j < BS.length; j++) if (M[r][j - 1] === 1 && M[r][j] === 0) c++; return c; });
  const nFlipItems = flips.filter((c) => c > 0).length, nDrop = flips.reduce((a, b) => a + b, 0);
  const S28 = B.knapsack(Ev, x.budget - 2).sel, seq = B.knapsack(Ev, x.budget, { force: S28 }).value;            /* 28억에서 먼저 승인하고 2억을 더 받은 경우 */
  const short = (i) => x.items[i].name.replace(/ (확대|임차|취득|고도화 개발|시범 적용|재입찰 컨설팅|진단·개선|관제 구독|출원·유지|인력 파견|판촉 지원 확대|정밀점검|·고객 샘플)$/, "");

  function draw() {
    const pts = BS.map((b) => ({ x: b, y: ip(b), r: 2.5, color: F.css("--accent"), title: "한도 " + b + "억", rows: [["정수 최적", ip(b).toFixed(2) + "억"], ["LP 상한", lp(b).v.toFixed(2) + "억"]] })).concat([{ x: x.budget, y: I30, r: 5, color: F.css("--accent"), label: "한도 " + x.budget + "억", title: "승인 한도", rows: [["정수 최적", I30.toFixed(2) + "억"], ["LP 상한", L30.v.toFixed(2) + "억"]] }]);
    X.scatter($("x-bo-lp"), pts, { paths: [{ pts: A.frontier.filter((f) => f.v !== null).map((f) => [f.b, f.v]), color: F.css("--accent") }, { pts: A.frontier.filter((f) => f.v !== null).map((f) => [f.b, lp(f.b).v]), color: F.css("--input") }], xName: "승인 한도(억원)", yName: "위험조정 순효과 합(억원)", fx: (v) => v.toFixed(0), fy: (v) => v.toFixed(1), label: "정수 최적값과 LP 완화 상한", H: 320 });
    X.heatmap($("x-bo-sel"), M, { rows: items.map(short), cols: BS.map((b) => b + "억"), label: "예산별 최적 조합", valueName: "승인(1)", max: 1, digits: 0, cell: 30 });
  }
  $("x-bo-e1-stat").innerHTML = "<span>한도 " + x.budget + "억: 정수 최적 <b>" + I30.toFixed(2) + "</b> · LP 상한 <b>" + L30.v.toFixed(2) + "</b> · 간극 <b>" + (L30.v - I30).toFixed(2) + "억(" + ((L30.v / I30 - 1) * 100).toFixed(1) + "%)</b></span><span>쌍대 가격 λ <b>" + L30.lam.toFixed(3) + "</b>(쌍대 목적값 " + dual(L30.lam).toFixed(2) + ") · 정수 해의 1억 한계가치 <b>+" + A.shadowUp.toFixed(2) + " / −" + A.shadowDown.toFixed(2) + "</b></span><span>10억 이상에서 간극이 가장 큰 한도 <b>" + gmax[1].toFixed(1) + "억 " + gmax[0].toFixed(2) + "</b></span>";
  $("x-bo-e2-stat").innerHTML = "<span>예산 " + BS[0] + "~" + BS[BS.length - 1] + "억(2억 간격) × 요청 <b>" + items.length + "</b>건</span><span>예산을 늘렸는데 빠진 적이 있는 요청 <b>" + nFlipItems + "</b>건 · 빠진 횟수 합 <b>" + nDrop + "</b>번</span><span>가장 자주 들락날락 <b>" + short(items[flips.indexOf(Math.max.apply(null, flips))]) + " " + Math.max.apply(null, flips) + "번</b></span><span>" + (x.budget - 2) + "억 승인 뒤 2억 추가 <b>" + seq.toFixed(2) + "</b> 대 처음부터 " + x.budget + "억 <b>" + I30.toFixed(2) + "억</b></span>";
  draw(); F.onRedraw(draw);
})();
