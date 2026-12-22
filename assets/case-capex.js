/* 컨설팅 방식 사례 화면: 손익추정·SAP CO 월마감·캐시플로우 엔진에서 가설 네 개의 근거 숫자를 다시 계산해 표로 보여 준다 */
(function () {
  "use strict";
  const F = window.Fin, FE = window.ForecastEngine, CO = window.CoClose, CF = window.CashflowEngine, E = window.ExpertMath;
  if (!F || !FE || !CO || !CF || !E || !document.getElementById("t-h")) return;
  const $ = (id) => document.getElementById(id), n0 = (v) => F.num(v, 0), n1 = (v) => F.num(v, 1), sg = (v) => (v > 0 ? "+" : "") + F.num(v, 0);
  const pc = (v, d) => F.num(v * 100, d == null ? 1 : d) + "%";
  /* 근거 숫자 */
  const B = FE.bridge(), e = B.effects, A = FE.accuracy(), l3 = A.byLag[2], R3 = A.rows.filter((r) => r.lag === 3), st = E.forecastStats(R3.map((r) => r.err), R3.map((r) => r.errNaive));
  const act = CO.DATA.activity.map((a) => ({ cc: a.cc, act: a.act, u: a.actual_qty / a.plan_qty })), idle = CO.close().rates.reduce((s, r) => s + r.idle, 0), prod = CO.close().rates.reduce((s, r) => s + r.cost, 0);
  const T = CF.bridge().total, rows = CF.bridge().rows, last = rows[rows.length - 1], Q = CF.Q, pl = CF.DATA.pl;
  const bal = (q, a) => CF.DATA.bs.find((r) => r.quarter === q && r.account === a).balance, lq = Q[Q.length - 1];
  const nwc = bal(lq, "매출채권") + bal(lq, "재고자산") - bal(lq, "매입채무");
  const tax = CF.DATA.cash.filter((c) => c.quarter.slice(0, 4) === "2026").reduce((s, c, _, a) => s + c.tax_paid / a.length, 0);
  const g = Math.pow(pl[pl.length - 1].revenue / pl[4].revenue, 1 / 3) - 1, gs = E.selfFundGrowth(last.ebitda - tax, -last.capex, nwc);
  const neg = rows.filter((r) => r.fcf < 0).length, umax = Math.max.apply(null, act.map((a) => a.u)), umin = Math.min.apply(null, act.map((a) => a.u));
  const V = { no: '<span class="verdict no">기각</span>', part: '<span class="verdict part">부분 기각</span>' };
  const H = [
    ["H1 수요", "영업 추정이 실적과 맞는가(시차별 편향·순진한 추정 대비)", "3개월 앞 추정 편향 <b>+" + pc(l3.bias) + "</b>(t = " + F.num(st.t, 2) + ", 우연 아님), 테일의 U <b>" + F.num(st.theilU, 2) + "</b>: '직전 달 그대로'보다 나쁨", V.part, "수요는 늘고 있지만 영업 추정은 체계적으로 높다. 투자 계획의 수요 가정에서 편향을 빼야 한다", "forecast.html#s-3"],
    ["H2 수익성", "1~9월 영업이익 초과달성의 출처(물량·믹스·가격·환율)", "계획 대비 <b>" + sg(B.diff) + "</b> 중 환율 <b>" + sg(e.fx) + "</b>, 믹스 <b>" + sg(e.mix) + "</b>. 환율을 빼면 <b>" + sg(B.diff - e.fx) + "</b>", V.no, "초과달성은 환율 덕분이고, 늘어난 물량은 공헌이익이 작은 제품이었다", "forecast.html#s-2"],
    ["H3 현금", "이익 → 현금 전환, 자체 조달 성장률 g*", "7분기 FCF 누계 <b>" + sg(T.fcf) + "</b>(" + neg + "분기 마이너스), 현금 전환율 " + pc(T.ocf / T.ebitda) + ", g* <b>" + pc(gs, 2) + "</b> 대 성장률 <b>" + pc(g) + "</b>", V.no, "지금 투자 속도로는 성장이 분기 0.3%만 넘어도 외부 자금이 필요하다", "cashflow.html#s-1"],
    ["H4 생산능력", "공정별 가동률(실제 ÷ 계획 활동량), 유휴 원가", "가동률 <b>" + pc(umin, 0) + "~" + pc(umax, 1) + "</b>, 9월 유휴 원가 <b>" + n1(idle) + "</b>(공정 원가의 " + pc(idle / prod) + ")", V.no, "지금은 여유가 있다. 다만 병목 공정은 약 2분기 뒤 90%에 닿는다(Expert E2)", "co-close.html#s-3"]
  ];
  $("t-h").innerHTML = "<thead><tr><th>가설</th><th class=\"wrap\">무엇을 보면 판정되나</th><th class=\"wrap\">숫자</th><th>판정</th><th class=\"wrap\">그래서</th></tr></thead><tbody>" +
    H.map((h) => "<tr><td><b>" + h[0] + "</b></td><td class=\"wrap\">" + h[1] + "</td><td class=\"wrap\">" + h[2] + ' · <a href="' + h[5] + '">근거</a></td><td>' + h[3] + "</td><td class=\"wrap\">" + h[4] + "</td></tr>").join("") + "</tbody>";
  $("k-h").innerHTML = [["자체 조달 성장률(지금)", pc(gs, 2), "분기, 설비투자 " + n0(-last.capex)], ["20% 감속하면", pc(E.selfFundGrowth(last.ebitda - tax, -last.capex * 0.8, nwc), 1), "최근 성장률 " + pc(g)], ["환율 제외 초과달성", sg(B.diff - e.fx), "1~9월 영업이익"], ["병목 공정 가동률", pc(umax, 1), "90%까지 " + F.num(E.periodsTo(umax, 0.9, g), 1) + "분기"]]
    .map((k) => '<div class="kpi"><div class="label">' + k[0] + '</div><div class="v num">' + k[1] + '</div><div class="sub">' + k[2] + "</div></div>").join("");
  /* 선택지 비교: 앞으로 4분기 누계 FCF(성장 최근 속도 · 2%) */
  const opts = [["지금대로", -last.capex, "성장이 이어질수록 현금이 더 빠짐. 외부 자금이 필요", V.no], ["20% 감속(권고)", -last.capex * 0.8, "병목 가동률 90%에서 다음 단계를 승인해야 제때 들어옴", '<span class="verdict part">채택</span>'],
    ["2025년 초 수준", 1500, "현금은 남지만 약 5분기 뒤 병목을 풀 설비가 늦어질 수 있음", V.no], ["중단", 0, "교체·유지 투자까지 끊기고, 약 5분기 뒤부터 매출을 놓침", V.no]];
  $("t-opt").innerHTML = "<thead><tr><th>선택지</th><th>분기 설비투자</th><th>자체 조달 성장률</th><th>4분기 누계 FCF<br>성장 " + pc(g) + "</th><th>4분기 누계 FCF<br>성장 2%</th><th class=\"wrap\">남는 위험</th><th>판단</th></tr></thead><tbody>" +
    opts.map((o) => { const c0 = last.ebitda - tax; return "<tr><td><b>" + o[0] + "</b></td><td class=\"num\">" + n0(o[1]) + "</td><td class=\"num\">" + pc(E.selfFundGrowth(c0, o[1], nwc)) + "</td><td class=\"num\">" + sg(E.fcfPath(c0, o[1], nwc, g, 4).sum) + "</td><td class=\"num\">" + sg(E.fcfPath(c0, o[1], nwc, 0.02, 4).sum) + "</td><td class=\"wrap\">" + o[2] + "</td><td>" + o[3] + "</td></tr>"; }).join("") + "</tbody>";
})();
