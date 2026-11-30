/* 적정 부채와 파산 위험 Expert 구역(기본값): E1 최적 부채의 일계 조건(한계 절세효과 = 한계 부실비용)과
   음함수 정리로 본 최적 부채의 탄력성, E2 5년 자료로 잰 EBITDA 변동성의 추정 오차(카이제곱 신뢰구간, t 예측분포)가
   상환 부족 확률과 부채 수용력에 주는 영향 */
(function () {
  "use strict";
  const F = window.Fin, X = window.Expert, C = window.CapitalEngine, S = window.Stats;
  if (!F || !X || !C || !S || !document.getElementById("x-cap-foc")) return;
  const $ = F.$, x = C.DEFAULTS, b = C.base(x), h = 5;

  /* ---------- E1 ---------- */
  const T0 = C.tradeoff(x), D0 = T0.opt.D;
  const MB = (D, y) => (C.shield(D + h, y || x) - C.shield(D - h, y || x)) / (2 * h);
  const MC = (D, y) => (C.valueAt(D + h, y || x).cost - C.valueAt(D - h, y || x).cost) / (2 * h);
  const V = (D, y) => C.valueAt(D, y || x).value, VDD = (V(D0 + h) - 2 * V(D0) + V(D0 - h)) / (h * h);
  const PAR = [["rollover", "만기 원금 차환 비율"], ["capex", "유지 설비투자"], ["tax", "법인세율"], ["horizon", "누적 기간"], ["distress", "부실비용"], ["multiple", "EBITDA 배수"]];
  const IFT = PAR.map((p) => {
    const v = x[p[0]], dh = v * 0.01, yp = Object.assign({}, x), ym = Object.assign({}, x); yp[p[0]] = v + dh; ym[p[0]] = v - dh;
    const dMB = (MB(D0, yp) - MB(D0, ym)) / (2 * dh), dMC = (MC(D0, yp) - MC(D0, ym)) / (2 * dh), dD = -(dMB - dMC) / VDD;
    return { key: p[0], name: p[1], dMB: dMB, dMC: dMC, el: dD * v / D0 };
  });
  const grid = []; for (let D = 50; D <= 2250; D += 25) grid.push(D);

  /* ---------- E2: 5년 표본의 표준편차 s, (n − 1)s²/σ² ~ χ²(n − 1) ---------- */
  const n = x.ebitdaHist.length, s = b.sd;
  const chiQ = (p, k) => { let lo = 0, hi = 200; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (1 - S.chi2Sf(m, k) < p) lo = m; else hi = m; } return lo; };
  const QS = [0.05, 0.25, 0.5, 0.75, 0.95].map((q) => { const sig = s * Math.sqrt((n - 1) / chiQ(1 - q, n - 1)), y = Object.assign({}, x, { sdOverride: sig }); return { q: q, sig: sig, pd: C.cashPd(x.debt, y).pdShort, cap: C.capacity(y).items[3].v }; });
  const cur = C.cashPd(x.debt, x), pdT = S.tCdf(cur.z, n - 1);
  let L = 0, H = 6000; for (let i = 0; i < 80; i++) { const m = (L + H) / 2; if (S.tCdf(C.cashPd(m, x).z, n - 1) <= x.policy.maxPd / 100) L = m; else H = m; }
  const capT = L, capN = C.capacity(x).items[3].v;
  const pc = (v) => (v * 100).toFixed(1) + "%";

  function draw() {
    X.scatter($("x-cap-foc"), [{ x: D0, y: MB(D0), r: 6, color: F.css("--accent"), label: "최적 " + Math.round(D0).toLocaleString() + "억", title: "최적 부채", rows: [["부채", Math.round(D0).toLocaleString() + "억원"], ["한계 절세 = 한계 부실비용", MB(D0).toFixed(3)]] },
      { x: x.debt, y: MC(x.debt), r: 6, color: F.css("--neg"), label: "현재 " + x.debt.toLocaleString() + "억", title: "현재 부채", rows: [["한계 절세", MB(x.debt).toFixed(3)], ["한계 부실비용", MC(x.debt).toFixed(3)]] }, { x: grid[0], y: 0, r: 0.01 }, { x: grid[grid.length - 1], y: Math.max.apply(null, grid.map((D) => MC(D))), r: 0.01 }],
      { paths: [{ pts: grid.map((D) => [D, MB(D)]), color: F.css("--input") }, { pts: grid.map((D) => [D, MC(D)]), color: F.css("--neg") }], xName: "총차입금(억원)", yName: "부채 1억원을 더할 때 가치 변화(억원)", fx: (v) => v.toFixed(0), fy: (v) => v.toFixed(1), label: "한계 절세효과와 한계 부실비용", H: 320 });
    X.bars($("x-cap-ift"), IFT.map((r) => [r.name, r.el]), { label: "최적 부채의 탄력성(입력 1% → 최적 부채 %)", f: (v) => (v > 0 ? "+" : "") + v.toFixed(2) });
    X.bars($("x-cap-pd"), QS.map((r) => ["σ " + (r.q * 100).toFixed(0) + "% 분위 " + r.sig.toFixed(0) + "억", r.pd]).concat([["σ를 모를 때(t 예측분포)", pdT]]), { label: "현재 부채(1,800억)의 상환 부족 확률", f: pc });
    X.bars($("x-cap-cap"), QS.map((r) => ["σ " + (r.q * 100).toFixed(0) + "% 분위 " + r.sig.toFixed(0) + "억", r.cap]).concat([["σ를 모를 때(t 예측분포)", capT]]), { label: "'상환 부족 확률 ≤ 2%' 기준의 부채 수용력(억원)", f: (v) => Math.round(v).toLocaleString() });
  }
  $("x-cap-e1-stat").innerHTML = "<span>최적 부채 <b>" + Math.round(D0).toLocaleString() + "억</b> · 현재 " + x.debt.toLocaleString() + "억 · 가치 차이 <b>" + T0.gain.toFixed(1) + "억</b></span><span>최적점에서 한계 절세 <b>" + MB(D0).toFixed(3) + "</b> = 한계 부실비용 <b>" + MC(D0).toFixed(3) + "</b>(= 세율 " + x.tax + "%)</span><span>V″(D*) <b>" + VDD.toExponential(2) + "</b></span>";
  $("x-cap-e2-stat").innerHTML = "<span>EBITDA 표준편차 s <b>" + s.toFixed(1) + "억</b>(n = " + n + ") · 90% 구간 <b>" + QS[0].sig.toFixed(0) + "~" + QS[4].sig.toFixed(0) + "억</b></span><span>상환 부족 확률 정규 <b>" + pc(cur.pdShort) + "</b> → t(" + (n - 1) + ") <b>" + pc(pdT) + "</b></span><span>2% 기준 수용력 <b>" + Math.round(capN).toLocaleString() + " → " + Math.round(capT).toLocaleString() + "억</b></span>";
  draw(); F.onRedraw(draw);
})();
