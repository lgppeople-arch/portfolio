/* 반도체 기업 지도 Expert 구역: E1 태그 행렬 주성분분석(유사성 지도의 축), E2 이익률 다중회귀와 잔차(병목 프리미엄) */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, T = window.SEMI_TAGS, K = window.SEMI_KR, SM = window.SimMap;
  if (!F || !E || !X || !T || !K || !document.getElementById("x-scree")) return;
  const $ = F.$, pc = (v) => (v * 100).toFixed(1) + "%";

  /* ---------- E1: 태그 행렬 X(회사 × 태그, 0/1)의 공분산 주성분 ---------- */
  const C = T.CO.filter((c) => c[1] === "kr"), tags = Object.keys(T.TAG).filter((t) => C.some((c) => c[3].indexOf(t) >= 0));
  const M = C.map((c) => tags.map((t) => (c[3].indexOf(t) >= 0 ? 1 : 0)));
  const P = E.pca(M, { scale: false, k: 2 });
  const L = SM ? SM.layout(C.map((c) => c[3])) : null;
  const cor = (a, b) => { const ma = E.mean(a), mb = E.mean(b); let s = 0, sa = 0, sb = 0; a.forEach((v, i) => { s += (v - ma) * (b[i] - mb); sa += (v - ma) * (v - ma); sb += (b[i] - mb) * (b[i] - mb); }); return s / Math.sqrt(sa * sb); };
  const r1 = L ? cor(L.X.map((x) => x[0]), P.scores.map((s) => s[0])) : null, r2 = L ? cor(L.X.map((x) => x[1]), P.scores.map((s) => s[1])) : null;
  const topLoad = (k) => tags.map((t, j) => [T.TAG[t], P.vectors[k][j]]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 8);
  function drawE1() {
    X.bars($("x-scree"), P.explained.slice(0, 8).map((v, i) => ["PC" + (i + 1), v]), { label: "주성분별 설명 몫", f: pc });
    X.bars($("x-pc1"), topLoad(0), { label: "PC1 방향(고유벡터) 상위 태그" });
    X.bars($("x-pc2"), topLoad(1), { label: "PC2 방향(고유벡터) 상위 태그" });
  }
  $("x-e1-stat").innerHTML = "<span>회사 × 태그 <b>" + C.length + " × " + tags.length + "</b></span><span>PC1 <b>" + pc(P.explained[0]) + "</b> · PC2 <b>" + pc(P.explained[1]) + "</b></span>"
    + (L ? "<span>유사성 지도 축과의 상관 <b>가로 " + r1.toFixed(2) + " · 세로 " + r2.toFixed(2) + "</b>(부호는 방향만 다름)</span>" : "");

  /* ---------- E2: 2025 영업이익률 = β0 + β1 log10(매출) + β2 반복매출 + β3 HBM + β4 후공정 + ε (삼성·하이닉스 제외) ---------- */
  const BIG = { "005930": 1, "000660": 1 };
  const rows = K.cos.filter((c) => !BIG[c.code]).map((c) => { const tg = (T.CO.find((x) => x[0] === c.name) || [0, 0, 0, []])[3]; return { name: c.name, y: c.op25 / c.rev25, x: [Math.log10(c.rev25), tg.indexOf("recur") >= 0 ? 1 : 0, tg.indexOf("hbm") >= 0 ? 1 : 0, tg.indexOf("back") >= 0 ? 1 : 0] }; });
  const R = E.ols(rows.map((r) => r.x), rows.map((r) => r.y), ["log10 매출(억 원)", "반복 매출(소모품·소재)", "HBM 직접 노출", "후공정"]);
  const vif = E.vif(rows.map((r) => r.x));
  function drawE2() {
    if (!R) return;
    X.coefPlot($("x-coef"), R, { label: "영업이익률 회귀계수와 95% 신뢰구간", tick: (v) => (v * 100).toFixed(0) + "%p" });
    const res = rows.map((r, i) => [r.name, R.resid[i]]).sort((a, b) => b[1] - a[1]);
    X.bars($("x-resid"), res, { label: "잔차: 실제 이익률 − 모형 예측", f: (v) => (v >= 0 ? "+" : "") + (v * 100).toFixed(1) + "%p" });
  }
  if (R) $("x-e2-stat").innerHTML = "<span>회사 <b>" + R.n + "</b>곳 · 설명변수 <b>" + (R.k - 1) + "</b>개</span><span>R² <b>" + R.r2.toFixed(2) + "</b> · 조정 R² <b>" + R.adjR2.toFixed(2) + "</b></span><span>잔차 표준편차 <b>" + (R.sigma * 100).toFixed(1) + "%p</b></span><span>VIF 최대 <b>" + Math.max.apply(null, vif).toFixed(2) + "</b></span>";
  function draw() { drawE1(); drawE2(); }
  draw(); F.onRedraw(draw);
})();
