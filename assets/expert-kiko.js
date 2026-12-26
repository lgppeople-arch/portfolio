/* 2008년 키코 Expert 구역: E1 초과 헤지의 손실, E2 삼항 격자로 본 계약의 값 */
(function () {
  "use strict";
  const F = window.Fin, X = window.Expert, C = window.Kiko;
  if (!F || !X || !C || !document.getElementById("x-kk-heat")) return;
  const $ = F.$, D = C.DATA, E = D.example, Hs = [0.5, 0.7, 1, 1.5, 2], Ds = [0, 0.2, 0.4, 0.6], Ss = [921, 960, 1000, 1100], Vs = [4.8, 10, 20, 29.1], s1 = (v) => (v < 0 ? "−" : "") + F.num(Math.abs(v), 1);
  const V = Ss.map((S) => Vs.map((v) => C.strip(S === 921 ? D.deal.spot : S, v, E).net)), a = C.strip(D.deal.spot, 4.8, E), A = D.simm, T = D.tae, L = C.remaining(A.deals, "2008-12");
  const drawHeat = () => X.heatmap($("x-kk-heat"), Ds.map((d) => Hs.map((h) => C.realShare(h / (1 - d), 1262, E.K) * 100)), { rows: Ds.map((d) => (d ? "수출 −" + F.pct(d, 0) : "수출 그대로")), cols: Hs.map((h) => "의무 " + F.pct(h, 0)), digits: 0, cell: 96, padL: 84, padT: 64, valueName: "실제 손실(%)", label: "실제 손실의 비율" });
  const drawVal = () => X.heatmap($("x-kk-val"), V, { rows: Ss.map((s) => F.num(s) + "원"), cols: Vs.map((v) => "변동성 " + v + "%"), digits: 0, cell: 110, padL: 72, padT: 74, valueName: "원", label: "환율과 변동성에 따른 계약의 값" });
  $("x-kk-e1-stat").innerHTML = "<span>손실이 자기자본과 같아지는 환율: 심텍 <b>" + F.num(C.killRate(L, A.eq[1])) + "원</b> · 태산엘시디 <b>" + F.num(C.killRate(C.taeLegs(T), T.eq[1])) + "원</b></span><span>심텍 2008년 말 손실: 식 <b>" + F.num(C.lossAt(L, A.rate08)) + "억원</b> · 공시 <b>" + F.num(A.fair) + "억원</b></span>";
  $("x-kk-e2-stat").innerHTML = "<span>계약일(921원, 변동성 4.8%): 풋 <b>" + s1(a.put) + "원</b> − 콜 두 배 <b>" + s1(a.call) + "원</b> = <b>" + s1(a.net) + "원</b></span><span>연 환율 변동성: 계약 전 1년 <b>4.8%</b> · 2008년 <b>29.1%</b> · 2008년 9~12월 <b>48.5%</b></span>";
  const draw = () => { drawHeat(); drawVal(); };
  draw(); F.onRedraw(draw);
})();
