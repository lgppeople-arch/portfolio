/* 기관 환율전망이 코웨이에 주는 영향과 나라·통화별 차입 비교(2027-01-01 작성). 함수의 첫 인자 C는 CowayEngine.
   환율 전망은 기관이 낸 값 그대로이고, 원/링깃·원/바트는 원/달러를 링깃/달러·바트/달러로 나눈 계산값이다 */
(function (root, f) { if (typeof module === "object" && module.exports) module.exports = f(); else root.CowayFx = f(); })(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const DATA = {
    asof: "2026-12-31",
    /* 2026년 12월 31일: 달러 한 단위의 값, 1링깃·1바트의 원화 값. sep은 9월 30일 */
    spot: { krw: 1325.9, myr: 4.1775, thb: 34.085, wonMyr: 318.51, wonThb: 39.044 }, sep: { krw: 1355.91, wonMyr: 333.11, wonThb: 40.450 },
    /* 2027년 1~4분기 전망. basis는 기관이 밝힌 기준(말·평균), 밝히지 않으면 "표기 없음" */
    fc: [
      { id: "mufg", n: "MUFG(일본)", d: "2026.12.1", basis: "분기 말", s: "mufg", krw: [1330, 1320, 1300, 1280], myr: [4.10, 4.05, 4.00, 3.95], thb: [34.4, 34.0, 33.8, 33.5] },
      { id: "uob", n: "UOB(싱가포르)", d: "2026.12.4", basis: "표기 없음", s: "uob", krw: [1350, 1360, 1380, 1380], myr: [4.18, 4.22, 4.26, 4.26], thb: [34.5, 35.0, 35.3, 35.3] },
      { id: "ing", n: "ING(네덜란드)", d: "2026.11.12", basis: "표기 없음", s: "ing", krw: [1325, 1300, 1300, 1275] },
      { id: "kb", n: "KB국민은행", d: "2026.11.27", basis: "분기 평균", s: "kbfx", krw: [1350, 1340, 1310, 1280] },
      { id: "hana", n: "하나증권", d: "2026.11.25", basis: "분기 평균", s: "hanafx", krw: [1330, 1360, 1375, 1365] },
      { id: "ken", n: "Kenanga(말레이시아)", d: "2026.12.28", basis: "표기 없음", s: "ken", myr: [4.11, 4.09, 3.97, 3.90] },
      { id: "rhb", n: "RHB(말레이시아)", d: "2026.12.15", basis: "표기 없음", s: "rhb", myr: [4.15, 4.11, 4.05, 4.00] }
    ],
    /* 화면에서 고르는 경우: 원/달러, 링깃/달러, 바트/달러를 어느 기관에서 가져오나 */
    cases: [
      { id: "mufg", n: "MUFG", k: ["mufg", "mufg", "mufg"] }, { id: "uob", n: "UOB", k: ["uob", "uob", "uob"] }, { id: "flat", n: "12월 말 환율 그대로", k: null },
      { id: "low", n: "링깃이 가장 약한 조합", k: ["ing", "uob", "uob"] }, { id: "high", n: "링깃이 가장 강한 조합", k: ["uob", "ken", "mufg"] }
    ],
    /* 빚의 구성(억원, 연말과 2026년 9월 말). 해외는 통화별 현지 은행 빚. 본사 은행·기업어음은 전체에서 나머지를 뺀 값 */
    debt: [
      { y: "2023년 말", total: 12689.9, bond: 7293.8, usd: 2828.1, myr: 1387.9, thb: 0, due1: 6701.1 },
      { y: "2024년 말", total: 13673.5, bond: 7292.6, usd: 3166.6, myr: 1637.8, thb: 0, due1: 8254.7 },
      { y: "2025년 말", total: 20605.2, bond: 10285.3, usd: 3093.8, myr: 1772.8, thb: 684.3, due1: 11555.6 },
      { y: "2026년 9월 말", total: 28266.9, bond: 19267.0, usd: 543.4, myr: 3957.3, thb: 1213.8, due1: 11729.8 }
    ],
    /* 현지 통화로 본 빚(백만) [2025년 말, 2026년 9월 말]과 달러 대출을 바꾼 환율 */
    loc: { myr: [500, 1190.55], usdMy: [175, 0], thb: [1500, 3000], usdUs: [40, 40], swapTo: 690.55, mkt: 3.8913 },
    /* 돈을 빌리는 값(%): 기준 금리 + 지금 대출의 가산금리. 원화는 본사가 2026년 9월에 찍은 3년 회사채 */
    rate: { myr: [3.78, 1.20], thb: [1.01, 1.30], usd: [4.20, 1.25], krw: [4.508, 0] }
  };
  const sum = (a) => a.reduce((s, x) => s + x, 0), avg = (a) => sum(a) / a.length, by = (id) => DATA.fc.find((f) => f.id === id), kase = (id) => DATA.cases.find((c) => c.id === id);
  const OPM = 0.18;
  /* 한 경우의 분기별 환율: 원/달러, 1링깃·1바트의 원화 값 */
  function path(id) {
    const c = kase(id), S = DATA.spot; if (!c.k) return [0, 1, 2, 3].map(() => ({ usd: S.krw, myr: S.wonMyr, thb: S.wonThb }));
    const f = c.k.map(by); return [0, 1, 2, 3].map((i) => ({ usd: f[0].krw[i], myr: f[0].krw[i] / f[1].myr[i], thb: f[0].krw[i] / f[2].thb[i] }));
  }
  const q26 = (C, k) => [0, 1, 2, 3].map((q) => avg(C.DATA.fx[k][2026].slice(q * 3, q * 3 + 3)));
  /* 링깃 매출이 g만큼 늘 때 분기마다 발표될 원화 매출 증가율 */
  function growth(C, id, g) { const b = q26(C, "myr"); return path(id).map((p, i) => (1 + g) * p.myr / b[i] - 1); }
  /* 2027년 평균 원/링깃이 2026년 평균과 다를 때의 매출·영업이익 차이(억원). 링깃 매출은 최근 12개월 그대로 */
  function profit(C, id) { const a = avg(q26(C, "myr")), b = avg(path(id).map((p) => p.myr)), L = C.local("my").ltm.loc; return { a26: a, a27: b, rev: L * (b - a), op: L * (b - a) * OPM }; }
  /* 본사가 해외 법인에서 받을 돈의 환율 손익(억원): 2026년 4분기와 2027년. 9월 말 잔액이 현지 돈으로 그대로라고 본다 */
  function hqFx(C, id) {
    const S = DATA.spot, P = DATA.sep, e = path(id)[3], h = (n) => C.DATA.hq.find((x) => x[0] === n)[2], R = [["말레이시아", S.wonMyr / P.wonMyr, e.myr / P.wonMyr], ["태국", S.wonThb / P.wonThb, e.thb / P.wonThb], ["미국", S.krw / P.krw, e.usd / P.krw]];
    const rows = R.map((r) => ({ n: r[0], v: h(r[0]), q4: h(r[0]) * (r[1] - 1), y27: h(r[0]) * (r[2] - r[1]) })); return { rows: rows, q4: sum(rows.map((r) => r.q4)), y27: sum(rows.map((r) => r.y27)) };
  }
  /* 빚 구성: 본사 은행·기업어음, 해외 합계와 몫 */
  function mix() { return DATA.debt.map((d) => { const o = d.usd + d.myr + d.thb; return Object.assign({ over: o, home: d.total - d.bond - o, bondP: d.bond / d.total, dueP: d.due1 / d.total, usdP: d.usd / o }, d); }); }
  const allIn = (c) => sum(DATA.rate[c]);
  /* 법인이 버는 돈(home)으로 잰 1년 차입 비용(%) = (1 + 금리) × (1 + 빌린 통화가 home에 대해 오르는 폭) − 1. 환율은 2027년 4분기 전망까지 */
  function cost(cur, home, id) {
    const S = DATA.spot, e = path(id)[3], won = (c, t) => (c === "krw" ? 1 : t ? { usd: e.usd, myr: e.myr, thb: e.thb }[c] : { usd: S.krw, myr: S.wonMyr, thb: S.wonThb }[c]);
    const mv = won(cur, 1) / won(home, 1) / (won(cur, 0) / won(home, 0)) - 1; return { rate: allIn(cur), fx: mv * 100, all: ((1 + allIn(cur) / 100) * (1 + mv) - 1) * 100 };
  }
  return { DATA: DATA, path: path, q26: q26, growth: growth, profit: profit, hqFx: hqFx, mix: mix, allIn: allIn, cost: cost, by: by, kase: kase };
});
