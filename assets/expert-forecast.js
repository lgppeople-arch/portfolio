/* 손익추정 Expert 구역(기본값 기준): E1 달러 순단가와 환율의 두 요인 분해(순서 1·2·섀플리, 상호작용)와 환율 민감도,
   E2 시차별 추정 오차의 편향 t 검정·테일의 U·FVA */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, FE = window.ForecastEngine;
  if (!F || !E || !X || !FE || !document.getElementById("x-fc-order")) return;
  const $ = F.$, D = FE.DATA;
  let A1 = [0, 0], B1 = [0, 0], S = [0, 0], I = 0, expo = 0;
  for (let m = 1; m <= 9; m++) D.actual.filter((a) => a.month === m).forEach((a) => {
    const b = D.plan.find((r) => r.month === m && r.product === a.product), t = E.twoFactorSplit(b.price_usd - b.mat_usd, a.price_usd - a.mat_usd, FE.FX_PLAN, FE.FX_ACT[m - 1]), k = a.qty / 1e6;
    A1 = [A1[0] + t.aFirst[0] * k, A1[1] + t.aFirst[1] * k]; B1 = [B1[0] + t.bFirst[0] * k, B1[1] + t.bFirst[1] * k]; S = [S[0] + t.shapley[0] * k, S[1] + t.shapley[1] * k]; I += t.interaction * k; expo += a.qty * (a.price_usd - a.mat_usd);
  });
  const Acc = FE.accuracy(), CRIT = { 5: 2.571, 4: 2.776, 3: 3.182 };
  const st = [1, 2, 3].map((h) => { const R = Acc.rows.filter((r) => r.lag === h); return Object.assign({ lag: h }, E.forecastStats(R.map((r) => r.err), R.map((r) => r.errNaive))); });
  $("x-fc-e1-stat").innerHTML = "<span>상호작용 <b>" + F.num(I, 1) + "</b></span><span>섀플리 순단가 <b>" + F.num(S[0], 1) + "</b> · 환율 <b>+" + F.num(S[1], 1) + "</b></span><span>달러 순노출 <b>" + F.num(expo / 1e6, 2) + "</b>백만 달러</span><span>환율 10원당 <b>" + F.num(expo * 10 / 1e6, 1) + "</b>백만원</span>";
  $("x-fc-e2-stat").innerHTML = st.map((s) => "<span>" + s.lag + "개월: U <b>" + F.num(s.theilU, 2) + "</b> · t <b>" + F.num(s.t, 2) + "</b>(임곗값 " + CRIT[s.n - 1] + ") · FVA <b>" + (s.fva >= 0 ? "+" : "") + F.num(s.fva * 100, 1) + "%p</b></span>").join("");
  function draw() {
    X.bars($("x-fc-order"), [["단가 먼저: 순단가", A1[0]], ["단가 먼저: 환율", A1[1]], ["환율 먼저: 순단가", B1[0]], ["환율 먼저: 환율", B1[1]], ["섀플리: 순단가", S[0]], ["섀플리: 환율", S[1]]], { label: "순서별 효과(백만원)", f: (v) => (v > 0 ? "+" : "") + F.num(v, 1) });
    X.bars($("x-fc-u"), st.map((s) => [s.lag + "개월 앞: 테일의 U", s.theilU]).concat(st.map((s) => [s.lag + "개월 앞: t ÷ 임곗값", s.t / CRIT[s.n - 1]])), { label: "1을 넘으면: U는 순진한 추정보다 나쁨, t ÷ 임곗값은 편향이 유의", f: (v) => F.num(v, 2) });
  }
  draw(); F.onRedraw(draw);
})();
