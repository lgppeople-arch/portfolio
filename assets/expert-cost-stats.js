/* 원가 행태와 불량 관리 Expert 구역(예시 데이터 34개월): E1 원가 회귀의 영향점(지렛값·쿡의 거리)과 증설 전후 기울기 비교,
   E2 관리도의 평균 런 길이(ARL): 슈하트 3σ 대 EWMA, 브룩-에번스 마르코프 연쇄 */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, C = window.CostEngine, S = window.Stats;
  if (!F || !E || !X || !C || !S || !document.getElementById("x-cs-inf")) return;
  const $ = F.$, rows = C.sample(), m = C.costModel(rows), k = m.k, xs = rows.map((r) => r.vol), ys = rows.map((r) => r.cost);

  /* ---------- E1 ---------- */
  const I = E.influence(xs.map((x) => [x]), ys), cut = 4 / rows.length;
  const topH = I.h.map((h, i) => i).sort((a, b) => I.h[b] - I.h[a]), topD = I.cook.map((d, i) => i).sort((a, b) => I.cook[b] - I.cook[a]);
  let loo = { d: 0, i: 0, b: 0 };
  rows.forEach((_, i) => { const r = S.linreg(xs.filter((__, j) => j !== i), ys.filter((__, j) => j !== i)); if (Math.abs(r.b - m.ols.b) > loo.d) loo = { d: Math.abs(r.b - m.ols.b), i: i, b: r.b }; });
  const P = rows.slice(k), hiP = P.reduce((b, r, i) => (r.vol > P[b].vol ? i : b), 0), loP = P.reduce((b, r, i) => (r.vol < P[b].vol ? i : b), 0);
  const hlPost = (P[hiP].cost - P[loP].cost) / (P[hiP].vol - P[loP].vol);
  const sxx = (a) => { const mu = S.mean(a); return S.sum(a.map((x) => (x - mu) * (x - mu))); };
  const eff = [xs.slice(0, k), xs.slice(k)].map((a) => Math.sqrt(2 * sxx(a)) / (Math.max.apply(null, a) - Math.min.apply(null, a)));
  const label = (i) => (i === m.hl.hi || i === m.hl.lo || I.cook[i] > cut ? rows[i].ym.replace("-", ".") : "");

  /* ---------- E2 ---------- */
  const DL = [0, 0.5, 1, 1.5, 2, 3];
  const CH = [["슈하트 3σ(규칙 1만)", (d) => E.shewhartArl(d, 3)], ["EWMA λ 0.2 · L 3(이 페이지)", (d) => E.ewmaArl(0.2, 3, d)], ["EWMA λ 0.2 · L 2.86", (d) => E.ewmaArl(0.2, 2.86, d)], ["EWMA λ 0.05 · L 2.615", (d) => E.ewmaArl(0.05, 2.615, d)], ["EWMA λ 0.4 · L 2.92", (d) => E.ewmaArl(0.4, 2.92, d)]];
  const ARL = CH.map((c) => DL.map((d) => c[1](d)));
  const pc = C.pChart(rows), sig = pc.pbar > 0 ? Math.sqrt(pc.pbar * (1 - pc.pbar) / S.mean(rows.map((r) => r.n))) : 0;
  const firstE = pc.ewma.findIndex((e) => e.out);

  function draw() {
    X.scatter($("x-cs-inf"), rows.map((r, i) => ({ x: I.h[i], y: I.cook[i], r: (i === m.hl.hi || i === m.hl.lo) ? 7 : 4.5, color: i >= k ? F.css("--accent") : F.css("--input"), label: label(i), title: r.ym + (i === m.hl.hi ? " · 고저점법 고점" : i === m.hl.lo ? " · 고저점법 저점" : ""), rows: [["생산량", r.vol.toFixed(1) + "만 개"], ["지렛값 h", I.h[i].toFixed(3)], ["쿡의 거리 D", I.cook[i].toFixed(3)]] })), { xName: "지렛값 h(생산량이 평균에서 먼 달일수록 큼)", yName: "쿡의 거리 D", fx: (v) => v.toFixed(2), fy: (v) => v.toFixed(2), label: "34개월의 지렛값과 쿡의 거리", H: 320 });
    X.bars($("x-cs-slope"), [["고저점법 · 전체", m.hl.b], ["회귀 · 전체(한 직선)", m.ols.b], ["회귀 · 증설 전 18개월", m.pre.b], ["회귀 · 증설 후 16개월", m.post.b], ["고저점법 · 증설 후", hlPost]], { label: "단위당 변동비 추정(억원/만 개)", f: (v) => v.toFixed(3) });
    X.heatmap($("x-cs-arl"), ARL, { rows: CH.map((c) => c[0]), cols: DL.map((d) => (d === 0 ? "변화 없음" : "+" + d + "σ")), label: "평균 런 길이(개월)", valueName: "평균 몇 달 뒤 신호", digits: 1, max: 60, cell: 64, padL: 150 });
  }
  $("x-cs-e1-stat").innerHTML = "<span>고저점법의 두 달 지렛값 <b>" + I.h[m.hl.hi].toFixed(3) + " · " + I.h[m.hl.lo].toFixed(3) + "</b>(34개월 중 " + (topH.indexOf(m.hl.hi) + 1) + "위·" + (topH.indexOf(m.hl.lo) + 1) + "위)</span><span>쿡의 거리 최대 <b>" + rows[topD[0]].ym.replace("-", ".") + " " + I.cook[topD[0]].toFixed(2) + "</b> · 한 달 빼면 기울기 최대 <b>" + m.ols.b.toFixed(3) + " → " + loo.b.toFixed(3) + "</b></span><span>증설 후 16개월을 빼면 <b>" + m.ols.b.toFixed(3) + " → " + m.pre.b.toFixed(3) + "</b> · 고저점법 표준오차 = 회귀의 <b>" + eff.map((v) => v.toFixed(1)).join("·") + "</b>배</span>";
  $("x-cs-e2-stat").innerHTML = "<span>1σ = 불량률 <b>" + (sig * 100).toFixed(2) + "%p</b>(평균 " + (pc.pbar * 100).toFixed(2) + "%, 월 검사 " + Math.round(S.mean(rows.map((r) => r.n))).toLocaleString() + "개)</span><span>+1σ 변화 슈하트 <b>" + ARL[0][2].toFixed(1) + "</b>개월 · EWMA <b>" + ARL[1][2].toFixed(1) + "</b>개월</span><span>오경보 간격 슈하트 <b>" + ARL[0][0].toFixed(0) + "</b> · EWMA <b>" + ARL[1][0].toFixed(0) + "</b>개월 · 첫 EWMA 신호 <b>" + (firstE >= 0 ? pc.ewma[firstE].ym.replace("-", ".") : "–") + "</b></span>";
  draw(); F.onRedraw(draw);
})();
