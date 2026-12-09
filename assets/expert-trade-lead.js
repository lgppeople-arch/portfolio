/* 장비 수출입으로 읽는 반도체 투자 사이클 Expert 구역: E1 여섯 계열 증가율의 상관행렬과 주성분(공통 장비 사이클),
   E2 분기 증가율로 한 그레인저 인과 검정(겹친 회귀의 F 검정, 양방향 · 시차 1~3분기) */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, D = window.TradeSemi, T = window.TradeLead;
  if (!F || !E || !X || !D || !T || !document.getElementById("x-tl-corr")) return;
  const $ = F.$, KEYS = ["KOR_X_854232", "KOR_M_8486", "CHN_M_8486", "JPN_X_8486", "NLD_X_8486", "USA_X_8486"];
  const NM = ["한국 메모리 수출", "한국 장비 수입", "중국 장비 수입", "일본 장비 수출", "네덜란드 장비 수출", "미국 장비 수출"];

  /* ---------- E1: 3개월 합계 전년비 증가율, 여섯 계열이 모두 있는 달만 ---------- */
  const G = KEYS.map((k) => T.yoy3(D.series[k]));
  const idx = D.months.map((_, i) => i).filter((i) => G.every((g) => g[i] !== null && isFinite(g[i])));
  const M = idx.map((i) => G.map((g) => g[i])), R = E.corrMatrix(M), P = E.pca(M, { k: 2 });

  /* ---------- E2: 분기 매출 로그 전년비 gₜ, 제약 yₜ ~ y(t−1..t−p) 대 비제약 + x(t−1..t−p) ---------- */
  const quarter = (v) => { const o = []; for (let i = 2; i < v.length; i += 3) o.push(v[i - 2] == null || v[i - 1] == null || v[i] == null ? null : v[i - 2] + v[i - 1] + v[i]); return o; };
  const qy = (v) => { const a = quarter(v); return a.map((x, i) => (i >= 4 && x != null && a[i - 4] > 0 ? Math.log(x / a[i - 4]) : null)); };
  const mem = qy(D.series.KOR_X_854232), eq = qy(D.series.KOR_M_8486);
  function granger(y, x, p) {
    const X0 = [], X1 = [], Y = [];
    for (let t = p; t < y.length; t++) {
      const yl = [], xl = []; let ok = y[t] != null;
      for (let l = 1; l <= p; l++) { yl.push(y[t - l]); xl.push(x[t - l]); ok = ok && y[t - l] != null && x[t - l] != null; }
      if (ok) { X0.push(yl); X1.push(yl.concat(xl)); Y.push(y[t]); }
    }
    const r = E.nestedF(X0, X1, Y); if (r) { r.X1 = X1; r.Y = Y; } return r;
  }
  const TESTS = [1, 2, 3].map((p) => ({ p: p, e2m: granger(mem, eq, p), m2e: granger(eq, mem, p) }));
  const t2 = TESTS[1].e2m;
  const fit2 = t2 ? E.ols(t2.X1, t2.Y, ["메모리 1분기 전", "메모리 2분기 전", "장비 수입 1분기 전", "장비 수입 2분기 전"]) : null;

  function draw() {
    X.heatmap($("x-tl-corr"), R, { rows: NM, label: "여섯 계열 증가율 상관행렬", valueName: "상관", max: 1 });
    X.bars($("x-tl-pc"), NM.map((n, j) => ["PC1 · " + n, P.loadings[0][j]]).concat(NM.map((n, j) => ["PC2 · " + n, P.loadings[1][j]])), { label: "주성분 적재값(변수와 주성분의 상관)", f: (v) => v.toFixed(2) });
    X.bars($("x-tl-p"), TESTS.map((t) => ["장비 → 메모리 · " + t.p + "분기", t.e2m.p]).concat(TESTS.map((t) => ["메모리 → 장비 · " + t.p + "분기", t.m2e.p])), { label: "그레인저 검정 p값(작을수록 '앞선다')", f: (v) => v.toFixed(3) });
    if (fit2) X.coefPlot($("x-tl-coef"), fit2, { label: "메모리 수출 증가율 회귀(시차 2분기)", tick: (v) => v.toFixed(1) });
  }
  $("x-tl-e1-stat").innerHTML = "<span>공통 기간 <b>" + D.months[idx[0]].replace(/(\d{4})(\d\d)/, "$1.$2") + "~" + D.months[idx[idx.length - 1]].replace(/(\d{4})(\d\d)/, "$1.$2") + "</b>(" + idx.length + "개월)</span><span>PC1 <b>" + (P.explained[0] * 100).toFixed(0) + "%</b> · PC2 <b>" + (P.explained[1] * 100).toFixed(0) + "%</b></span><span>corr(한국 장비 수입, 중국 장비 수입) <b>" + R[1][2].toFixed(2) + "</b></span>";
  $("x-tl-e2-stat").innerHTML = "<span>분기 표본 <b>" + t2.n + "</b>개(시차 2분기)</span><span>장비 → 메모리 <b>F " + t2.F.toFixed(2) + " · p " + t2.p.toFixed(3) + "</b> · R² " + t2.r2r.toFixed(2) + " → " + t2.r2u.toFixed(2) + "</span><span>메모리 → 장비 <b>F " + TESTS[1].m2e.F.toFixed(2) + " · p " + TESTS[1].m2e.p.toFixed(3) + "</b></span>";
  draw(); F.onRedraw(draw);
})();
