/* 업종별 재무제표 읽기 Expert 구역: E1 자산 구성 벡터의 코사인 유사도와 주성분(공분산), E2 ROE 차이의 분산 분해(DuPont 세 인수의 로그) */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, D = window.SectorsData;
  if (!F || !E || !X || !D || !document.getElementById("x-sc-cos")) return;
  const $ = F.$, CO = D.companies, K = D.order, p = "2025";
  const SHORT = { rino: "리노공업", hanmi: "한미반도체", lges: "LG엔솔", hmc: "현대차", hhi: "HD현대중", lg: "㈜LG", naver: "NAVER" };
  const names = K.map((k) => SHORT[k]);

  /* ---------- E1: aᵢ = 자산 구성(합 1) 7칸 벡터 ---------- */
  const PARTS = ["현금·단기금융", "매출채권·계약자산", "재고", "유형·무형", "금융업채권·리스", "투자자산", "기타"];
  const z = (o, k) => (o[k] && o[k][p]) || 0;
  const A = K.map((k) => { const B = CO[k].bs, ta = B.ta[p]; const v = [z(B, "cash") + z(B, "stfin"), z(B, "ar") + z(B, "conA"), z(B, "inv"), z(B, "ppe") + z(B, "intang"), z(B, "finRecv") + z(B, "oplease"), z(B, "ltinv")]; v.push(ta - v.reduce((s, x) => s + x, 0)); return v.map((x) => x / ta); });
  const S = E.cosineMatrix(A), P = E.pca(A, { scale: false, k: 2 });
  const pairs = []; K.forEach((_, i) => K.forEach((__, j) => { if (j > i) pairs.push([names[i] + "–" + names[j], S[i][j]]); }));
  pairs.sort((a, b) => b[1] - a[1]);

  /* ---------- E2: ln ROEᵢ = ln mᵢ + ln tᵢ + ln lᵢ, var(ln ROE) = Σₖ cov(ln fₖ, ln ROE) ---------- */
  const FN = ["순이익률", "총자산회전율", "자산 ÷ 자본"];
  const logs = (ks) => ks.map((k) => { const I = CO[k].is, B = CO[k].bs; return [I.ni[p] / I.rev[p], I.rev[p] / B.ta[p], B.ta[p] / B.te[p]].map(Math.log); });
  const K6 = K.filter((k) => k !== "lges");
  const V7 = E.varShare(logs(K)), V6 = E.varShare(logs(K6)), R6 = E.corrMatrix(logs(K6));
  const pc = (v) => (v < 0 ? "−" : "") + Math.abs(v * 100).toFixed(0) + "%";
  /* 바이플롯 화살표 이름은 두 축 적재값이 큰 4개만 적는다(가운데 겹침 방지) */
  const lenL = PARTS.map((_, j) => Math.hypot(P.loadings[0][j], P.loadings[1][j])), cut = lenL.slice().sort((a, b) => b - a)[3];
  const VN = PARTS.map((n, j) => (lenL[j] >= cut ? n : ""));

  function draw() {
    X.heatmap($("x-sc-cos"), S, { rows: names, label: "자산 구성 코사인 유사도", valueName: "코사인 유사도", max: 1 });
    X.biplot($("x-sc-bi"), P, { varNames: VN, names: names, pointLabels: names, colors: K.map(() => F.css("--input")), H: 400, label: "자산 구성 주성분 바이플롯" });
    X.heatmap($("x-sc-corr"), R6, { rows: FN, label: "ln 인수끼리 상관(LG엔솔 제외 6곳)", valueName: "상관", max: 1, cell: 70 });
    X.bars($("x-sc-share"), [["7곳 · " + FN[0], V7.share[0]], ["7곳 · " + FN[1], V7.share[1]], ["7곳 · " + FN[2], V7.share[2]], ["6곳 · " + FN[0], V6.share[0]], ["6곳 · " + FN[1], V6.share[1]], ["6곳 · " + FN[2], V6.share[2]]], { label: "ROE 차이(로그 분산)에서 인수별 몫", f: pc });
  }
  $("x-sc-e1-stat").innerHTML = "<span>회사 × 자산 항목 <b>" + A.length + " × " + PARTS.length + "</b></span><span>가장 닮은 쌍 <b>" + pairs[0][0] + " " + pairs[0][1].toFixed(2) + "</b> · <b>" + pairs[1][0] + " " + pairs[1][1].toFixed(2) + "</b></span><span>가장 먼 쌍 <b>" + pairs[pairs.length - 1][0] + " " + pairs[pairs.length - 1][1].toFixed(2) + "</b></span><span>PC1 <b>" + pc(P.explained[0]) + "</b> · PC2 <b>" + pc(P.explained[1]) + "</b></span>";
  $("x-sc-e2-stat").innerHTML = "<span>7곳 var(ln ROE) <b>" + V7.total.toFixed(2) + "</b> · 순이익률 몫 <b>" + pc(V7.share[0]) + "</b></span><span>LG엔솔 제외 6곳 var <b>" + V6.total.toFixed(2) + "</b> · 순이익률 <b>" + pc(V6.share[0]) + "</b> · 회전율 <b>" + pc(V6.share[1]) + "</b> · 자산 ÷ 자본 <b>" + pc(V6.share[2]) + "</b></span><span>6곳 corr(ln 순이익률, ln 자산 ÷ 자본) <b>" + R6[0][2].toFixed(2) + "</b></span>";
  draw(); F.onRedraw(draw);
})();
