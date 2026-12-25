/* 이익의 차이는 업종 탓인가, 회사 실력인가 Expert 구역:
   E1 헨더슨 1법 3×3 연립방정식과 시드 고정 부트스트랩 95% 신뢰구간(240회, 회사 효과는 여러 해에 그대로)
   E2 규모 통제 분산분해와 Vanneste(2017) 표준편차 비중(SD share) 비교 */
(function () {
  "use strict";
  const F = window.Fin, X = window.Expert, P = window.ProfitVar, D = window.CapexPanelData;
  if (!F || !X || !P || !D || !document.getElementById("x-pv-ci")) return;
  const $ = F.$;
  const A = P.analyze(D), w0 = A.w0, sz0 = A.sz0;
  const B = P.bootstrap(A.w, 240, 6209);
  const pct = (v, d) => (v * 100).toFixed(d === undefined ? 1 : d) + "%";

  $("x-pv-e1-stat").innerHTML =
    "<span>관측치 <b>" + w0.N.toLocaleString("ko-KR") + "</b>건 (업종 " + w0.KI + " · 연도 " + w0.KY + " · 칸 " + w0.KIY + ")</span>" +
    "<span>지속 회사 <b>" + pct(w0.share.firm) + "</b> (95% CI " + pct(B.ci.firm[0]) + "~" + pct(B.ci.firm[1]) + ")</span>" +
    "<span>업종 <b>" + pct(w0.share.ind) + "</b> (95% CI " + pct(B.ci.ind[0]) + "~" + pct(B.ci.ind[1]) + ")</span>" +
    "<span>업종×연도 <b>" + pct(w0.share.iy) + "</b> (95% CI " + pct(B.ci.iy[0]) + "~" + pct(B.ci.iy[1]) + ")</span>";

  $("x-pv-e2-stat").innerHTML =
    "<span>표준편차 비중: 회사 <b>" + pct(w0.sdShare.firm) + "</b> (" + (w0.sdPp.firm * 100).toFixed(2) + "%p) vs 업종 <b>" + pct(w0.sdShare.ind) + "</b> (" + (w0.sdPp.ind * 100).toFixed(2) + "%p)</span>" +
    "<span>규모(자산 10분위) 통제 후 회사 몫 <b>" + pct(sz0.share.firm) + "</b> · 업종 몫 <b>" + pct(sz0.share.ind) + "</b></span>";

  /* coefPlot 형식을 빌려 5개 분산성분의 점추정과 부트스트랩 95% 신뢰구간을 그린다 */
  const keys = ["firm", "err", "ind", "year", "iy"];
  const labels = ["", "지속 회사 효과", "일시 변동·오차", "업종 효과", "연도(거시 경기)", "업종 × 연도"];
  const ciSpec = {
    names: labels,
    b: [0].concat(keys.map((k) => w0.share[k] * 100)),
    lo: [0].concat(keys.map((k) => B.ci[k][0] * 100)),
    hi: [0].concat(keys.map((k) => B.ci[k][1] * 100)),
    t: [0].concat(keys.map((k) => w0.share[k] / Math.max(1e-6, (B.ci[k][1] - B.ci[k][0]) / 3.92))),
    p: [0, 0.001, 0.001, 0.001, 0.05, 0.1]
  };

  function draw() {
    X.coefPlot($("x-pv-ci"), ciSpec, { label: "분산성분 비중과 부트스트랩 95% 신뢰구간(%)", tick: (v) => v.toFixed(1) + "%" });
    X.bars($("x-pv-sd"), [
      ["회사 고유 · 표준편차 비중", w0.sdShare.firm * 100],
      ["회사 고유 · 분산 비중 (기본)", w0.share.firm * 100],
      ["회사 고유 · 규모 통제 후", sz0.share.firm * 100],
      ["업종 · 표준편차 비중", w0.sdShare.ind * 100],
      ["업종 · 분산 비중 (기본)", w0.share.ind * 100],
      ["업종 · 규모 통제 후", sz0.share.ind * 100]
    ], { label: "분산 비중 대 표준편차 비중 및 규모 통제 비교", f: (v) => v.toFixed(1) + "%" });
  }
  draw();
  F.onRedraw(draw);
})();
