/* 캐시플로우 분석 엔진: 이익과 현금은 왜 다른가. 가상의 반도체 부품 회사, 분기 자료(2024년 4분기 기초 + 2025년 1분기~2026년 3분기). 금액 백만원.
   1. 간접법 브리지: 영업이익 + 감가상각비 = EBITDA, − 매출채권 증가 − 재고 증가 + 매입채무 증가 + 계약부채(선수금) 증가 − 법인세 납부 = 영업현금흐름(OCF),
      − 설비투자 = 잉여현금흐름(FCF). 현금 전환율 = OCF ÷ EBITDA
   2. 운전자본 일수: DSO = 매출채권 ÷ 분기 매출 × 91.25, DIO = 재고 ÷ 분기 매출원가 × 91.25, DPO = 매입채무 ÷ 분기 매출원가 × 91.25, CCC = DSO + DIO − DPO
   3. 운전자본 증감 분해(잔액 = 일수 × 하루 금액): Δ잔액 = 성장 효과 + 일수 효과. 성장 = 기초 일수 × Δ하루 금액, 일수 = Δ일수 × 기말 하루 금액(순서: 성장 먼저)
   SQL은 같은 결과를 내는 질의이며 scripts/check-sql.py가 DuckDB(없으면 SQLite)로 돌려 엔진과 맞춰 본다. */
(function (root, factory) {
  const node = typeof module === "object" && module.exports;
  const api = factory();
  if (node) module.exports = api; else root.CashflowEngine = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const D = 91.25, sum = (a) => a.reduce((s, x) => s + x, 0);
  const Q = ["2024Q4", "2025Q1", "2025Q2", "2025Q3", "2025Q4", "2026Q1", "2026Q2", "2026Q3"];
  const P = {
    rev: [8600, 9000, 9800, 10600, 11500, 11800, 12400, 12900],
    cogsR: [0.72, 0.72, 0.715, 0.71, 0.705, 0.71, 0.71, 0.715],
    sga: [1050, 1080, 1100, 1130, 1180, 1200, 1230, 1250],
    dep: [600, 610, 620, 640, 660, 690, 710, 730],
    dso: [58, 60, 61, 63, 64, 66, 67, 68],
    dio: [88, 90, 93, 96, 100, 98, 95, 92],
    dpo: [44, 45, 45, 46, 48, 49, 50, 50],
    cl: [250, 280, 320, 400, 520, 610, 700, 800],
    tax: [0, 900, 0, 450, 0, 1200, 0, 650],
    capex: [0, 1500, 1600, 1800, 2000, 2200, 2400, 2500]
  };
  const r0 = (v) => Math.round(v);
  function build() {
    const pl = [], bs = [], cash = [];
    Q.forEach((q, i) => {
      const rev = P.rev[i], cogs = r0(rev * P.cogsR[i]);
      pl.push({ quarter: q, revenue: rev, cogs: cogs, sga: P.sga[i], depreciation: P.dep[i], op_income: rev - cogs - P.sga[i] });
      bs.push({ quarter: q, account: "매출채권", balance: r0(P.dso[i] * rev / D) }, { quarter: q, account: "재고자산", balance: r0(P.dio[i] * cogs / D) },
        { quarter: q, account: "매입채무", balance: r0(P.dpo[i] * cogs / D) }, { quarter: q, account: "계약부채", balance: P.cl[i] });
      if (i > 0) cash.push({ quarter: q, tax_paid: P.tax[i], capex: P.capex[i] });
    });
    return { pl: pl, bs: bs, cash: cash };
  }
  const DATA = build();
  const bal = (d, q, a) => d.bs.find((r) => r.quarter === q && r.account === a).balance;
  const SIGN = { "매출채권": -1, "재고자산": -1, "매입채무": 1, "계약부채": 1 };

  function bridge(d) {
    d = d || DATA;
    const rows = d.cash.map((c) => {
      const i = Q.indexOf(c.quarter), q0 = Q[i - 1], p = d.pl[i];
      const dWc = {}; Object.keys(SIGN).forEach((a) => { dWc[a] = SIGN[a] * (bal(d, c.quarter, a) - bal(d, q0, a)); });
      const ebitda = p.op_income + p.depreciation, wc = sum(Object.values(dWc)), ocf = ebitda + wc - c.tax_paid;
      return { quarter: c.quarter, op: p.op_income, dep: p.depreciation, ebitda: ebitda, ar: dWc["매출채권"], inv: dWc["재고자산"], ap: dWc["매입채무"], cl: dWc["계약부채"], wc: wc, tax: -c.tax_paid, ocf: ocf, capex: -c.capex, fcf: ocf - c.capex, conv: ocf / ebitda };
    });
    const tot = {}; ["op", "dep", "ebitda", "ar", "inv", "ap", "cl", "wc", "tax", "ocf", "capex", "fcf"].forEach((k) => { tot[k] = sum(rows.map((r) => r[k])); });
    tot.conv = tot.ocf / tot.ebitda;
    return { rows: rows, total: tot };
  }

  function days(d) {
    d = d || DATA;
    return Q.map((q, i) => {
      const p = d.pl[i], dso = bal(d, q, "매출채권") / p.revenue * D, dio = bal(d, q, "재고자산") / p.cogs * D, dpo = bal(d, q, "매입채무") / p.cogs * D;
      return { quarter: q, dso: dso, dio: dio, dpo: dpo, ccc: dso + dio - dpo };
    });
  }

  /* 기간(q0 → q1)의 운전자본 증감을 성장·일수 효과로 */
  function split(d, q0, q1) {
    d = d || DATA;
    const i0 = Q.indexOf(q0), i1 = Q.indexOf(q1), p0 = d.pl[i0], p1 = d.pl[i1];
    const base = { "매출채권": ["revenue", 1], "재고자산": ["cogs", 1], "매입채무": ["cogs", 1] };
    const out = Object.keys(base).map((a) => {
      const k = base[a][0], s0 = p0[k] / D, s1 = p1[k] / D, B0 = bal(d, q0, a), B1 = bal(d, q1, a), d0 = B0 / s0, d1 = B1 / s1;
      return { account: a, days0: d0, days1: d1, perDay0: s0, perDay1: s1, delta: B1 - B0, growth: d0 * (s1 - s0), days: (d1 - d0) * s1, cash: SIGN[a] * (B1 - B0), cashGrowth: SIGN[a] * d0 * (s1 - s0), cashDays: SIGN[a] * (d1 - d0) * s1 };
    });
    return { rows: out, cashGrowth: sum(out.map((r) => r.cashGrowth)), cashDays: sum(out.map((r) => r.cashDays)), cash: sum(out.map((r) => r.cash)) };
  }

  const SQL = [
    { id: "q1", title: "분기별 이익 → 현금 브리지(간접법)", sql:
`WITH w AS (            -- 운전자본 잔액을 계정별 열로 펼친다
  SELECT quarter,
         SUM(CASE WHEN account = '매출채권' THEN balance END) AS ar,
         SUM(CASE WHEN account = '재고자산' THEN balance END) AS inv,
         SUM(CASE WHEN account = '매입채무' THEN balance END) AS ap,
         SUM(CASE WHEN account = '계약부채' THEN balance END) AS cl
  FROM bs GROUP BY quarter),
d AS (                 -- 직전 분기와의 차이(LAG)
  SELECT quarter,
         ar  - LAG(ar)  OVER (ORDER BY quarter) AS d_ar,
         inv - LAG(inv) OVER (ORDER BY quarter) AS d_inv,
         ap  - LAG(ap)  OVER (ORDER BY quarter) AS d_ap,
         cl  - LAG(cl)  OVER (ORDER BY quarter) AS d_cl
  FROM w)
SELECT p.quarter, p.op_income, p.op_income + p.depreciation AS ebitda,
       -d.d_ar - d.d_inv + d.d_ap + d.d_cl AS wc_change,
       p.op_income + p.depreciation - d.d_ar - d.d_inv + d.d_ap + d.d_cl - c.tax_paid AS ocf,
       p.op_income + p.depreciation - d.d_ar - d.d_inv + d.d_ap + d.d_cl - c.tax_paid - c.capex AS fcf
FROM pl p JOIN d ON d.quarter = p.quarter JOIN cash c ON c.quarter = p.quarter
ORDER BY p.quarter` },
    { id: "q2", title: "분기별 운전자본 일수(DSO·DIO·DPO·CCC)", sql:
`SELECT p.quarter,
       MAX(CASE WHEN b.account = '매출채권' THEN b.balance END) * 91.25 / p.revenue AS dso,
       MAX(CASE WHEN b.account = '재고자산' THEN b.balance END) * 91.25 / p.cogs    AS dio,
       MAX(CASE WHEN b.account = '매입채무' THEN b.balance END) * 91.25 / p.cogs    AS dpo,
       (MAX(CASE WHEN b.account = '매출채권' THEN b.balance END) * 1.0 / p.revenue
      + MAX(CASE WHEN b.account = '재고자산' THEN b.balance END) * 1.0 / p.cogs
      - MAX(CASE WHEN b.account = '매입채무' THEN b.balance END) * 1.0 / p.cogs) * 91.25 AS ccc
FROM pl p JOIN bs b ON b.quarter = p.quarter
GROUP BY p.quarter, p.revenue, p.cogs
ORDER BY p.quarter` },
    { id: "q3", title: "운전자본이 쓴 현금: 성장 효과 대 일수 효과(2025Q3 → 2026Q3)", sql:
`WITH x AS (
  SELECT b.account, b.quarter, b.balance,
         CASE WHEN b.account = '매출채권' THEN p.revenue ELSE p.cogs END / 91.25 AS per_day,
         CASE WHEN b.account = '매입채무' THEN 1 ELSE -1 END AS sgn
  FROM bs b JOIN pl p ON p.quarter = b.quarter
  WHERE b.account IN ('매출채권', '재고자산', '매입채무')
    AND b.quarter IN ('2025Q3', '2026Q3')),
y AS (
  SELECT a.account, a.sgn,
         a.balance / a.per_day AS days0, b.balance / b.per_day AS days1,
         a.per_day AS s0, b.per_day AS s1, b.balance - a.balance AS delta
  FROM x a JOIN x b ON b.account = a.account AND a.quarter = '2025Q3' AND b.quarter = '2026Q3')
SELECT account, days0, days1, delta,
       sgn * days0 * (s1 - s0)   AS cash_growth,
       sgn * (days1 - days0) * s1 AS cash_days
FROM y ORDER BY account` }
  ];
  const SAVE_AS = {};

  function expected() {
    const B = bridge(), Dy = days(), S = split(null, "2025Q3", "2026Q3");
    return {
      q1: B.rows.map((r) => ({ quarter: r.quarter, op_income: r.op, ebitda: r.ebitda, wc_change: r.wc, ocf: r.ocf, fcf: r.fcf })),
      q2: Dy.map((r) => ({ quarter: r.quarter, dso: r.dso, dio: r.dio, dpo: r.dpo, ccc: r.ccc })),
      q3: S.rows.map((r) => ({ account: r.account, days0: r.days0, days1: r.days1, delta: r.delta, cash_growth: r.cashGrowth, cash_days: r.cashDays })).sort((a, b) => a.account.localeCompare(b.account))
    };
  }

  return { DATA: DATA, Q: Q, DAYS: D, bridge: bridge, days: days, split: split, SQL: SQL, SAVE_AS: SAVE_AS, expected: expected };
});
