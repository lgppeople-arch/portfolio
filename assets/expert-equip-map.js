/* 반도체 장비 세그먼트 지도 Expert 구역: E1 세그먼트 평가 점수 5개의 상관행렬과 주성분 바이플롯,
   E2 세그먼트 × 업체 참여 행렬 B로 본 업체별 노출(D⁻¹ Bᵀ S)과 업체끼리 겹침(Bᵀ 열의 코사인) */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, P = window.EquipMap;
  if (!F || !E || !X || !P || !document.getElementById("x-em-corr")) return;
  const $ = F.$, S = P.SEGS, K = P.SCORE_KEYS, KN = K.map((k) => P.SCORE_NAMES[k]);

  /* ---------- E1: M (세그먼트 19 × 점수 5), 상관행렬과 주성분 ---------- */
  const M = S.map((s) => K.map((k) => s[k])), R = E.corrMatrix(M), PC = E.pca(M, { k: 2 });
  const iM = K.indexOf("m"), iG = K.indexOf("g");

  /* ---------- E2: B (세그먼트 × 업체, 주력 1 · 참여 0.5) ---------- */
  const B = S.map((s) => P.COS.map((c) => (s.co[c[0]] || 0) / 2)), BT = E.T(B);
  const w = BT.map((r) => r.reduce((a, b) => a + b, 0));                          /* 업체별 참여 합 = Bᵀ1 */
  const EX = BT.map((r, j) => K.map((_, ki) => r.reduce((a, x, i) => a + x * M[i][ki], 0) / w[j]));   /* D⁻¹ Bᵀ M */
  const O = E.cosineMatrix(BT), pairs = [];
  P.COS.forEach((a, i) => P.COS.forEach((b, j) => { if (j > i) pairs.push([a[1] + " – " + b[1], O[i][j]]); }));
  pairs.sort((a, b) => b[1] - a[1]);
  const iC = K.indexOf("cn");

  function draw() {
    X.heatmap($("x-em-corr"), R, { rows: KN, label: "평가 점수 상관행렬", valueName: "상관", max: 1, cell: 64 });
    const gcol = (g) => F.css((P.GROUPS[g] && P.GROUPS[g].css) || "--input");
    X.biplot($("x-em-bi"), PC, { varNames: KN, names: S.map((s) => s.name), pointLabels: S.map((s, i) => (Math.hypot(PC.scores[i][0], PC.scores[i][1]) > 1.3 ? s.name.split(/[ (·]/)[0] : "")), colors: S.map((s) => gcol(s.grp)), H: 420, label: "세그먼트 평가 바이플롯" });
    X.scatter($("x-em-co"), P.COS.map((c, j) => ({ x: EX[j][iG], y: EX[j][iC], r: 3 + 2.2 * Math.sqrt(w[j]), label: c[1].replace(" International", "").replace(" Materials", "").replace(" Research", "").replace(" Electron", "").replace(" High-Tech", "").replace(" Innovation", "").replace(" Electric", "").replace(" 장비사군", ""), title: c[1], rows: [["성장 동인 노출", EX[j][iG].toFixed(2)], ["중국 노출", EX[j][iC].toFixed(2)], ["참여 합(주력 1·참여 0.5)", w[j].toFixed(1)]] })), { xName: "성장 동인 노출", yName: "중국 노출", fx: (v) => v.toFixed(1), fy: (v) => v.toFixed(1), label: "업체별 성장 동인 × 중국 노출", H: 380 });
  }
  $("x-em-e1-stat").innerHTML = "<span>세그먼트 × 점수 <b>" + M.length + " × " + K.length + "</b></span><span>corr(성숙도, 성장 동인) <b>" + R[iM][iG].toFixed(2) + "</b></span><span>PC1 <b>" + (PC.explained[0] * 100).toFixed(0) + "%</b> · PC2 <b>" + (PC.explained[1] * 100).toFixed(0) + "%</b></span>";
  $("x-em-e2-stat").innerHTML = "<span>B: 세그먼트 × 업체 <b>" + B.length + " × " + P.COS.length + "</b></span><span>가장 겹치는 업체 <b>" + pairs.slice(0, 3).map((p) => p[0] + " " + p[1].toFixed(2)).join(" · ") + "</b></span>";
  draw(); F.onRedraw(draw);
})();
