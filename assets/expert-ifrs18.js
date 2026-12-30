/* IFRS 18 Expert 구역: E1 결제 통화와 연결 외환손익, E2 헤지 금액을 정하는 두 방법 */
(function () {
  "use strict";
  const F = window.Fin, X = window.Expert, C = window.Ifrs18;
  if (!F || !X || !C || !document.getElementById("x-i-cur")) return;
  const $ = F.$, D = C.DATA, n0 = (v) => (v < 0 ? "−" : "") + F.num(Math.abs(Math.round(v)));
  const G = ["USD", "LOC", "KRW"].map((c) => C.intragroup(D.hq.q3, -0.05, 0.01, c)), M = C.fxFit("myr"), U = C.fxFit("usd"), N1 = C.fxFit("myr", true).b * 100, H = [["헤지 없음", 0], ["과거 회귀로 정함", N1], ["2025년 말 잔액", D.hq.y25]].map((h) => [h[0], C.hedge3q(h[1]), h[1]]);
  $("x-i-e1-stat").innerHTML = "<span>원/링깃 1%당 <b>" + F.num(M.b, 1) + "억원</b>(표준오차 " + F.num(M.se, 1) + "), R² <b>" + F.num(M.r2, 2) + "</b></span><span>원/달러 R² <b>" + F.num(U.r2, 2) + "</b> · 2026년 3분기를 빼면 링깃 <b>" + F.num(C.fxFit("myr", true).r2, 2) + "</b>, 달러 <b>" + F.num(C.fxFit("usd", true).r2, 2) + "</b></span>";
  $("x-i-e2-stat").innerHTML = "<span>과거 회귀 <b>" + n0(N1) + "억원</b> → 손실의 <b>" + F.pct(1 - H[1][1] / H[0][1], 0) + "</b> 상쇄</span><span>2025년 말 잔액 <b>" + n0(D.hq.y25) + "억원</b> → <b>" + F.pct(1 - H[2][1] / H[0][1], 0) + "</b> 상쇄</span>";
  const draw = () => {
    X.heatmap($("x-i-cur"), G.map((g) => [g.hq, g.sub, g.group]), { rows: ["달러 청구", "링깃 청구", "원화 청구"], cols: ["본사", "해외 법인", "연결 합계"], digits: 0, cell: 120, padL: 84, padT: 56, valueName: "억원", label: "결제 통화별 외환손익" });
    X.bars($("x-i-hedge"), H.map((h) => [h[0], h[1]]), { f: n0, label: "헤지 금액에 따른 3분기 기타손익" });
  };
  draw(); F.onRedraw(draw);
})();
