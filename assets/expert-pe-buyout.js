/* 두 인수 Expert 구역: E1 버티는 햇수와 매각 후 재임차의 손익분기, E2 비교하는 해를 바꾼 이중차분 */
(function () {
  "use strict";
  const F = window.Fin, X = window.Expert, C = window.PeBuyout;
  if (!F || !X || !C || !document.getElementById("x-pb-life")) return;
  const $ = F.$, D = C.DATA, L = D.lease16, lam = (L.after - L.before) / L.rev;
  const debts = [0, 15000, 30000, 45000], ds = [0.02, 0.04, 0.06, 0.08];
  const y1s = D.home.filter((r) => r.y > 2014).map((r) => r.y), adj = (y) => (y >= 2019 ? lam : 0);
  const drawL = () => X.heatmap($("x-pb-life"), ds.map((d) => debts.map((v) => C.life({ d: d, debt: v }))), { rows: ds.map((d) => "해마다 −" + F.pct(d, 0)), cols: debts.map((v) => v ? "빚 " + F.num(v / 1e4, 1) + "조" : "빚 없음"), digits: 1, cell: 110, padL: 92, padT: 62, valueName: "버티는 햇수", label: "버티는 햇수" });
  const drawD = () => X.heatmap($("x-pb-did"), [2013, 2014].map((b) => y1s.map((y) => (C.commonShare(D.home, D.emart, b, y).only - adj(y)) * 100)), { rows: ["2013년부터", "2014년부터"], cols: y1s.map(String), digits: 1, cell: 62, padL: 80, padT: 50, valueName: "홈플러스만의 변화(%p)", label: "홈플러스만의 이익률 변화" });
  const q = C.BASE, S = -D.home.filter((r) => r.net < 0 || r.net > 0).reduce((s, r) => s + r.net, 0), a = C.commonShare(D.home, D.emart, 2014, 2024);
  $("x-pb-e1-stat").innerHTML = "<span>E₀ <b>" + F.num(q.e) + "억원</b> · d <b>" + F.pct(q.d, 1) + "</b> · F <b>" + F.num(C.outgo(q)) + "억원</b></span><span>T*: 실제 빚 <b>" + F.num(C.life({}), 1) + "년</b> · 인수 전 빚 <b>" + F.num(C.life({ debt: 16178 }), 1) + "년</b> · 빚 없음 <b>" + F.num(C.life({ debt: 0 }), 1) + "년</b></span><span>" + F.num(S) + "억원을 팔아 갚으면: 임차료율 6% <b>" + F.num(C.life({ s: S }), 1) + "년</b> · 8% <b>" + F.num(C.life({ s: S, y: 0.08 }), 1) + "년</b></span>";
  $("x-pb-e2-stat").innerHTML = "<span>2014 → 2024년도: 홈플러스 <b>−" + F.num(-a.own * 100, 1) + "%p</b> · 이마트 <b>−" + F.num(-a.peer * 100, 1) + "%p</b></span><span>공통 하락의 비중 <b>" + F.pct(a.share, 0) + "</b> · 리스 조정(λ " + F.num(lam * 100, 1) + "%p) 뒤 <b>" + F.pct(a.peer / (a.own - lam), 0) + "</b></span>";
  const draw = () => { drawL(); drawD(); };
  draw(); F.onRedraw(draw);
})();
