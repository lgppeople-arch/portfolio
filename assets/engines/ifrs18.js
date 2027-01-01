/* K-IFRS 1118(IFRS 18) 적용 차이 엔진(tools/ifrs18.html). 금액은 억원, 환율은 원, 별도 표시가 없으면 연결.
   - newOp: 종전 영업이익 + 기타수익 − 기타비용 − 임대료(투자 범주) + 확정급여 순이자(재무 범주). 회사 공시가 아니라 추정이다
   - quarters: 분기별 추정. 임대료를 모르는 분기는 0으로 두고, 확정급여 순이자는 분기 값이 없어 넣지 않는다(합쳐도 분기 3억원 안팎)
   - withFinancing: 렌탈을 '고객 금융제공이 주된 사업활동'으로 볼 때 조달 이자 가운데 share만큼을 영업비용으로 옮긴다(리스부채 이자는 재무 유지)
   - fxFit: 분기 기타손익을 분기 말 환율 변화율에 회귀
   - planGap·budgetFx: 2부의 가상 회사(계획 100억원) 계산. 코웨이와 관계없는 예시 숫자다
   - intragroup: 본사가 해외 법인에서 받을 돈의 결제 통화별 외환손익(본사·법인·연결) */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Ifrs18 = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const DATA = {
    asof: "2026-12-30",
    /* [분기, 종전 영업이익, 기타수익, 기타비용, 임대료(모르면 null)]. 4분기 = 연간 − 1~9월 */
    q: [
      ["1Q24", 1937.4458, 214.0007, 230.1520, null], ["2Q24", 2111.9478, 208.9245, 96.0328, null], ["3Q24", 2070.5106, 387.7633, -11.6806, null], ["4Q24", 1833.8345, 542.3621, 499.2664, null],
      ["1Q25", 2112.4477, 170.4804, 155.2693, null], ["2Q25", 2427.2114, 271.5167, 378.8889, null], ["3Q25", 2430.5738, 157.0400, -36.9056, 0.6701], ["4Q25", 1816.2847, 251.1424, -8.9752, null],
      ["1Q26", 2509.3455, 718.2934, 463.3510, null], ["2Q26", 2532.0600, 233.0910, 184.1102, null], ["3Q26", 2608.3987, -248.4335, 665.3499, -0.4902]
    ],
    rev3q: 14261.6,
    /* 누계와 연간: 종전 영업이익, 기타수익, 기타비용, 임대료, 확정급여 순이자, 이자비용, 리스부채 이자(모르면 null) */
    p: {
      "2024": { op: 7953.7386, oi: 1353.0505, oe: 813.7706, rent: 2.7594, pen: 4.9414, int: 627.0435, lease: null },
      "2025": { op: 8786.5177, oi: 850.1795, oe: 488.2775, rent: 2.6520, pen: 11.1324, int: 750.1582, lease: null },
      "9M25": { op: 6970.2330, oi: 599.0371, oe: 497.2527, rent: 1.9506, pen: 7.7227, int: 547.0247, lease: 36.6996 },
      "9M26": { op: 7649.8042, oi: 702.9509, oe: 1312.8111, rent: 0.2823, pen: 3.5247, int: 744.5692, lease: 51.5164 }
    },
    /* 2026년 3분기 석 달의 기타손익 항목(+는 이익). 범주는 이 글의 판단: O 영업, I 투자 */
    items: [
      { n: "외화환산손실", v: -583.2857, c: "O", g: "fx" }, { n: "외화환산이익", v: -343.5145, c: "O", g: "fx" }, { n: "외환차익", v: 76.2907, c: "O", g: "fx" }, { n: "외환차손", v: -71.5533, c: "O", g: "fx" },
      { n: "기타채권 손상", v: -2.8667, c: "O", g: "etc" }, { n: "무형자산 손상", v: -0.0344, c: "O", g: "etc" }, { n: "유형자산 처분손실", v: -0.5562, c: "O", g: "etc" }, { n: "잡이익", v: 17.6522, c: "O", g: "etc" },
      { n: "잡손실", v: -5.6532, c: "O", g: "etc" }, { n: "기타수익의 기타", v: 1.6282, c: "O", g: "etc" }, { n: "기타비용의 기타", v: -1.4006, c: "O", g: "etc" }, { n: "임대료", v: -0.4902, c: "I", g: "rent" }
    ],
    /* 외환손익(외환차익 + 환산이익 − 외환차손 − 환산손실): 연결과 별도 */
    fx: { "9M25": { con: 68.2779, sep: -208.5850 }, "3Q26": { con: -922.0628, sep: -915.5272 } },
    revenueInterest: { "9M26": 2515.3128, "9M25": 1931.1594 },
    unsure: { deriv: 44.6341, guar: 23.2919, cashInt: 38.7413 },   /* 2026년 1~9월: 파생 순이익, 금융보증수익, 현금 이자수익 */
    sens: { sep: 305.53, con: 176.76, usdRec: 5790.7 },             /* 2025년 말: 환율 5%의 세전이익 영향(별도·연결), 별도 달러 매출채권 */
    hq: { y25: 5361.1, q3: 6452.4 },                                /* 본사가 해외 법인 네 곳에서 받을 물건값: 2025년 말, 2026년 9월 말 */
    ltm: { nd: 26102, goal: 2.5 },
    /* 말레이시아 법인의 달러 단기차입금(억 달러, 2025년 말). 2026년 9월 말에는 모두 링깃 차입으로 바뀜. 빌린 돈의 환율 손익은 재무 범주다 */
    myLoan: 1.75,
    fxSide: { "9M25": [-103.3, 276.9], "9M26": [-696.4, -165.7] },   /* 외화환산손익(순액): [금융자산, 금융부채], 금융상품 범주별 손익 주석 */
    /* 분기 말 환율(FRED, 뉴욕 정오). 2023년 4분기부터: 원/달러, 링깃/달러, 바트/달러 */
    usd: [1290.97, 1347.08, 1376.55, 1314.94, 1477.86, 1474.44, 1353.50, 1404.63, 1444.55, 1523.50, 1548.78, 1355.91],
    myr: [4.5903, 4.7225, 4.7157, 4.1210, 4.4695, 4.4365, 4.2084, 4.2060, 4.0560, 4.0472, 4.0820, 4.0775],
    /* 다른 회사의 2026년 3분기: 종전, 새 기준. d 공시(조기 적용), e 이 글의 추정 */
    peers: {
      apr: { n: "에이피알", old: 1766.75, now: 1606.40, fx: -157.72, k: "d", m9: [5077.03, 5034.65] },
      cuckoo: { n: "쿠쿠홈시스", old: 450.5871, oi: -35.7144, oe: 83.7053, k: "e", prev: [403.5282, 36.0168, 9.9752], fx: -129.93 },
      apco: { n: "앱코", m9: [-0.83, 19.8], gain: 18.6 }
    }
  };
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  const newOp = (o) => o.op + o.oi - o.oe - (o.rent || 0) + (o.pen || 0);
  const quarters = () => DATA.q.map((r) => { const x = r[2] - r[3] - (r[4] || 0); return { l: r[0], old: r[1], x: x, now: r[1] + x }; });
  const funding = (k) => DATA.p[k].int - DATA.p[k].lease;
  const withFinancing = (k, share) => newOp(DATA.p[k]) - share * funding(k);
  function ltm() {
    const P = DATA.p, f = (g) => g(P["2025"]) - g(P["9M25"]) + g(P["9M26"]), old = f((o) => o.op), now = f(newOp);
    const lease = P["9M25"].lease * 4 / 3, fund = P["2025"].int - lease - funding("9M25") + funding("9M26");      /* 2025년 4분기 리스 이자는 앞 아홉 달의 평균으로 가정 */
    return { old: old, now: now, fin: now - fund, r: [old, now, now - fund].map((v) => DATA.ltm.nd / v) };
  }
  /* 2026년 3월 말 보고서부터 이 대출의 금리 기준이 KLIBOR이고 원화 금액이 링깃 6억 9,055만과 맞는다. 그래서 2월 27일 만기 무렵 링깃으로 바꿨다고 본다.
     rate는 바꿀 때의 링깃/달러: 기본은 690.55 ÷ 175 = 3.946, 만기일 시장 환율은 3.8913 */
  const SWAP = 690.55 / 175, SWAP_MKT = 3.8913;
  function swapGain(rate) { const w = (DATA.usd[8] / DATA.myr[8] + DATA.usd[9] / DATA.myr[9]) / 2; return DATA.myLoan * (DATA.myr[8] - rate) * w; }
  /* 달러 차입금을 a분기 말부터 b분기 말까지 그대로 들고 있었다면 생겼을 환율 손익(억원, +는 이익). usd·myr 배열의 자리. 잔액이 유지됐다는 가정 */
  function loanFx(a, b) { let v = 0; for (let i = a + 1; i <= b; i++) { const w = (DATA.usd[i] / DATA.myr[i] + DATA.usd[i - 1] / DATA.myr[i - 1]) / 2; v -= DATA.myLoan * (DATA.myr[i] - DATA.myr[i - 1]) * w; } return v; }
  /* 달러 차입금의 환율 손익을 재무로 보냈을 때의 새 영업이익(1~9월 둘과 최근 1년의 배율) */
  function recheck(rate) {
    const g25 = loanFx(4, 7), g4 = loanFx(7, 8), g26 = swapGain(rate || SWAP), q3 = 0, P = DATA.p, a = newOp(P["9M25"]), b = newOp(P["9M26"]), L = ltm();
    return { g25: g25, g4: g4, g26: g26, q3: q3, m25: [a, a - g25], m26: [b, b - g26], growth: [b / a - 1, (b - g26) / (a - g25) - 1], ratio: DATA.ltm.nd / (L.now - g4 - g26) };
  }
  /* 분기 말 환율의 변화율(%). myr는 1링깃의 원화 값 */
  function moves() {
    const k = DATA.usd.map((u, i) => u / DATA.myr[i]), d = (a) => a.slice(1).map((v, i) => (v / a[i] - 1) * 100);
    return { usd: d(DATA.usd), myr: d(k), won: k };
  }
  function fit(x, y) {
    const n = x.length, mx = sum(x) / n, my = sum(y) / n, sxx = sum(x.map((v) => (v - mx) * (v - mx))), sxy = sum(x.map((v, i) => (v - mx) * (y[i] - my))), b = sxy / sxx, a = my - b * mx;
    const sse = sum(x.map((v, i) => Math.pow(y[i] - a - b * v, 2))), sst = sum(y.map((v) => (v - my) * (v - my)));
    return { a: a, b: b, r2: 1 - sse / sst, se: Math.sqrt(sse / (n - 2) / sxx), n: n };
  }
  function fxFit(which, skipLast) { const m = moves()[which], y = quarters().map((q) => q.x), n = skipLast ? y.length - 1 : y.length; return fit(m.slice(0, n), y.slice(0, n)); }
  const sd = (a) => { const m = sum(a) / a.length; return Math.sqrt(sum(a.map((v) => (v - m) * (v - m))) / (a.length - 1)); };
  /* 2026년 3분기에 링깃을 notional만큼 원화로 팔아 두었다면 남았을 기타손익(비용과 만기 차이는 넣지 않음) */
  function hedge3q(notional) { const q = quarters(), m = moves().myr; return q[q.length - 1].x - notional * m[m.length - 1] / 100; }
  /* 본사가 해외 법인에서 받을 돈 R(원화)의 결제 통화별 외환손익. usd·loc = 원/달러, 원/현지통화의 로그 변화 */
  function intragroup(R, usd, loc, cur) {
    const hq = cur === "USD" ? R * usd : cur === "LOC" ? R * loc : 0, sub = cur === "USD" ? -R * (usd - loc) : cur === "LOC" ? 0 : R * loc;
    return { hq: hq, sub: sub, group: hq + sub };
  }
  /* 가상 회사의 계획 대비 실적: 본업 차이, 환율 손익(외화 순채권 × 변화율 %), 일회성 손익. 계획의 환율·일회성은 0 */
  function planGap(o) { const core = o.plan + o.core, fx = o.bal * o.rate / 100; return { plan: o.plan, core: core, fx: fx, one: o.one, now: core + fx + o.one }; }
  /* 계획 환율이 기초 환율과 다를 때 예산에 넣을 환율 손익 */
  const budgetFx = (bal, open, bud) => bal * (bud / open - 1);
  const peerNow = (o) => (o.now !== undefined ? o.now : o.old + o.oi - o.oe);
  return { swapGain: swapGain, SWAP_MKT: SWAP_MKT, loanFx: loanFx, recheck: recheck, DATA: DATA, newOp: newOp, quarters: quarters, funding: funding, withFinancing: withFinancing, ltm: ltm, moves: moves, fit: fit, fxFit: fxFit, sd: sd, hedge3q: hedge3q, intragroup: intragroup, peerNow: peerNow, planGap: planGap, budgetFx: budgetFx, sum: sum };
});
