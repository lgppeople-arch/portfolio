/* 코웨이와 미국 관세(tools/coway.html #s-tariff·#s-origin·#s-tship). 2027-01-01 정리.
   ship 본사가 미국 법인(Coway USA)에 판 물건값, 백만원. 별도 주석 '특수관계자 거래'의 누계에서 앞 분기 누계를 뺀다.
   steps 한국산 공기청정기(HTS 8421.39, 기본세율 0%)에 실제로 걸린 세율. 2025.11.14부터 15%는 기본세율을 포함한 값이고 청정기는 기본세율이 0이라 같다.
   분기 보고서가 나오면 ship에 누계를 더하고 us를 바꾼다. 301조 최종 고시가 나오면 steps·origin을 바꾼다 */
(function (root, f) { if (typeof module === "object" && module.exports) module.exports = f(); else root.CowayTariff = f(); })(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const DATA = {
    /* [연도, 1분기 누계, 반기 누계, 3분기 누계, 연간 누계] 백만원 */
    ship: [[2024, 11703.466, 24513.004, 43442.942, 62980.877], [2025, 31022.124, 57312.769, 63183.488, 83644.592], [2026, 19360.888, 41883.737, 72982.708, null]],
    /* 미국 법인(억원): 매출 2025년·2025년 1~9월·2026년 1~9월, 영업이익 같은 순서, 환급은 신한투자증권 추정(보도) */
    us: { rev: [2367, 2082 / 1.186, 2082], op: [88, 63, 269], refund: 35 },
    steps: [["2025-01-01", 0, "관세 없음"], ["2025-04-05", 0.10, "상호관세 10%"], ["2025-08-07", 0.15, "상호관세 15%"], ["2026-02-24", 0.10, "122조 10%"], ["2026-07-24", 0.125, "301조 12.5%"]],
    ieepa: ["2025-04-05", "2026-02-24"],
    /* 나라별 [지금, 제안된 상한, 협의가 틀어질 때]. 중국은 2018년부터의 301조 25%가 36kg 미만 공기청정기에 2027-01-09까지 예외(9903.88.69)라 지금 12.5%, 제안은 예외가 끝난 값(이어지면 20%). cnEnd는 예외가 끝난 뒤의 현행 세율. 베트남은 협의 실패 세율이 없고 합의하면 20% */
    origin: [["한국", 0.125, 0.15, 0.25], ["말레이시아", 0.10, 0.18, 0.25], ["태국", 0.125, 0.18, 0.25], ["베트남", 0.125, 0.35, null], ["중국", 0.125, 0.45, 0.65]],
    cnEnd: 0.375, cnKeep: 0.20,
    fund: 0.04508
  };
  const day = (s) => Date.parse(s + "T00:00:00Z") / 864e5, sum = (a) => a.reduce((x, y) => x + y, 0);
  function quarters() {
    const o = []; DATA.ship.forEach((r) => { for (let q = 1; q <= 4; q++) if (r[q] != null) o.push({ y: r[0], q: q, l: r[0] + "." + q + "분기", v: (r[q] - (q > 1 ? r[q - 1] : 0)) / 100 }); });
    o.forEach((x) => { x.a = Date.UTC(x.y, (x.q - 1) * 3, 1) / 864e5; x.b = Date.UTC(x.y, x.q * 3, 1) / 864e5; }); return o;
  }
  const Q = quarters(), base = () => sum(Q.slice(-4).map((x) => x.v));
  function rateOn(d) { let r = 0; DATA.steps.forEach((s) => { if (day(s[0]) <= d) r = s[1]; }); return r; }
  /* a일부터 b일 앞까지 통관된 물건의 관세(억원). 한 분기 안에서는 날마다 같은 금액을 보냈고 lag일 뒤에 통관한다고 본다 */
  function duty(a, b, lag) { let s = 0; for (let d = a; d < b; d++) { const q = Q.find((x) => d - (lag || 0) >= x.a && d - (lag || 0) < x.b); if (q) s += q.v / (q.b - q.a) * rateOn(d); } return s; }
  const ieepaPaid = (lag) => duty(day(DATA.ieepa[0]), day(DATA.ieepa[1]), lag);
  const ltmPaid = () => duty(Q[Q.length - 4].a, Q[Q.length - 1].b, 0);
  const us = () => { const u = DATA.us, l = (a) => a[0] - a[1] + a[2]; return { rev: l(u.rev), op: l(u.op), core: l(u.op) - u.refund }; };
  /* 세율과 가격 인상에 따른 미국 법인의 한 해 영업이익. 판매량은 그대로라고 본다 */
  function year(rate, up) { const u = us(), d = base() * rate, op = u.core + ltmPaid() - d + u.rev * (up || 0); return { duty: d, op: op, vs: d - base() * 0.125, margin: op / (u.rev * (1 + (up || 0))) }; }
  const needUp = (rate) => base() * (rate - 0.125) / us().rev;
  /* 만드는 나라를 바꿀 때 도착 원가가 같아지는 공장도 가격의 비율 */
  const parity = (to, from, k) => (1 + from[k]) / (1 + to[k]);
  /* 세율이 diff만큼 오르기 전에 미리 보낼 때 이자로 본전이 되는 개월 수 */
  const aheadMonths = (diff, r) => diff / (r || DATA.fund) * 12;
  /* 한 분기 물량을 m개월 앞당겨 보낼 때 남는 돈(억원) */
  const aheadGain = (diff, m) => base() / 4 * (diff - DATA.fund * m / 12);
  return { aheadGain: aheadGain, DATA: DATA, quarters: () => Q, base: base, rateOn: rateOn, day: day, duty: duty, ieepaPaid: ieepaPaid, ltmPaid: ltmPaid, us: us, year: year, needUp: needUp, parity: parity, aheadMonths: aheadMonths };
});
