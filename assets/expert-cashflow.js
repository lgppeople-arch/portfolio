/* 캐시플로우 Expert 구역: E1 자체 조달 성장률(FCF = 0이 되는 분기 성장률)과 분기별 성장·일수 효과,
   E2 성장·일수 분해의 순서(성장 먼저·일수 먼저·섀플리) 의존과 기간·경로 의존 */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, CE = window.CashflowEngine;
  if (!F || !E || !X || !CE || !document.getElementById("x-cf-q")) return;
  const $ = F.$, Q = CE.Q, pl = CE.DATA.pl, last = Q[Q.length - 1];
  const bal = (q, a) => CE.DATA.bs.find((r) => r.quarter === q && r.account === a).balance;
  const ql = (q) => q.slice(2, 4) + "." + q.slice(5) + "Q", sg = (v, d) => (v > 0 ? "+" : "") + F.num(v, d == null ? 1 : d);
  const nwc = bal(last, "매출채권") + bal(last, "재고자산") - bal(last, "매입채무");
  const p = pl[Q.length - 1], br = CE.bridge().rows, ebitda = br[br.length - 1].ebitda, capex = -br[br.length - 1].capex;
  const tax = CE.DATA.cash.filter((c) => c.quarter.slice(0, 4) === "2026").reduce((s, c, _, a) => s + c.tax_paid / a.length, 0);
  const g = Math.pow(p.revenue / pl[4].revenue, 1 / 3) - 1, sDay = p.revenue / CE.DAYS;
  $("x-cf-e1-stat").innerHTML = "<span>NWC <b>" + F.num(nwc, 0) + "</b></span><span>g*(FCF = 0) <b>" + F.num((ebitda - tax - capex) / nwc * 100, 2) + "%</b>/분기</span><span>g*(OCF = 0) <b>" + F.num((ebitda - tax) / nwc * 100, 1) + "%</b></span><span>2026년 평균 성장 <b>" + F.num(g * 100, 1) + "%</b> → 분기 <b>" + F.num(g * nwc, 0) + "</b> = DSO <b>" + F.num(g * nwc / sDay, 1) + "</b>일</span>";
  const qs = Q.slice(1).map((q, i) => CE.split(null, Q[i], q));
  /* 순서 셋 */
  const S = CE.split(null, "2025Q3", last), sign = { "매출채권": -1, "재고자산": -1, "매입채무": 1 };
  const ord = S.rows.map((r) => { const t = E.twoFactorSplit(r.days0, r.days1, r.perDay0, r.perDay1), s = sign[r.account]; return { a: r.account, growth: s * t.bFirst[0], days: s * t.aFirst[0], shap: s * t.shapley[0], inter: s * t.interaction }; });
  const tot = (k) => ord.reduce((s, r) => s + r[k], 0), chain = qs.reduce((s, x) => s + x.cashDays, 0), once = CE.split(null, Q[0], last).cashDays;
  $("x-cf-e2-stat").innerHTML = "<span>일수 효과: 성장 먼저 <b>" + sg(tot("growth")) + "</b> · 일수 먼저 <b>" + sg(tot("days")) + "</b> · 섀플리 <b>" + sg(tot("shap")) + "</b></span><span>상호작용 <b>" + sg(tot("inter")) + "</b></span><span>2025년 <b>" + sg(CE.split(null, Q[0], "2025Q4").cashDays) + "</b></span><span>24.4Q → 26.3Q 한 번 <b>" + sg(once) + "</b> · 분기 합 <b>" + sg(chain) + "</b></span>";
  function draw() {
    X.bars($("x-cf-q"), qs.map((s, i) => [[ql(Q[i + 1]) + " 성장", s.cashGrowth], [ql(Q[i + 1]) + " 일수", s.cashDays]]).reduce((a, b) => a.concat(b), []), { label: "분기별 성장 효과와 일수 효과(백만원)", f: (v) => sg(v, 0) });
    X.bars($("x-cf-order"), ord.map((r) => [[r.a + ": 성장 먼저", r.growth], [r.a + ": 일수 먼저", r.days], [r.a + ": 섀플리", r.shap]]).reduce((a, b) => a.concat(b), []), { label: "계정별 일수 효과(백만원)", f: (v) => sg(v) });
  }
  draw(); F.onRedraw(draw);
})();
