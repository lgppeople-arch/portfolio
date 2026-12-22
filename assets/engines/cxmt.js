/* CXMT 공시 분석 엔진. 자료는 assets/data/cxmt.js(금액 십억 위안).
   - quarters: 누적 공시(반기·9개월)에서 단일 분기를 빼서 만든다. 1·2분기 원가는 회사가 밝힌 2분기 매출총이익률로 나눈다
   - gmChain: 단가 변동 p, 단위원가 변동 c일 때 1 − GM₁ = (1 − GM₀) × (1 + c) ÷ (1 + p)
   - split26: 가격 경로를 가정해 3Q25 → 3Q26 마진 상승을 가격 몫과 단위원가 몫으로 나눈다(물량 = 매출 배수 ÷ 가격 배수)
   - breakEven·shock: 3분기 비용을 고정으로 두고 가격이 내려갈 때의 이익률과 손익분기
   - runway: 순현금으로 버틸 수 있는 햇수, bitGrowth: 웨이퍼 × 웨이퍼당 다이 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Cxmt = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const LINES = ["rev", "cogs", "tax", "sell", "adm", "rd", "fin", "ni", "nip", "nmi"];
  const Q = ["3Q25", "4Q25", "1Q26", "2Q26", "3Q26"];
  const minus = (a, b) => { const o = {}; LINES.forEach((k) => { o[k] = a[k] - b[k]; }); return o; };

  /* 한국식 영업이익 = 매출 − 매출원가 − 세금및부가 − 판매비 − 관리비 − 연구비 (정부보조금·투자손익·재무비용·평가손익 제외) */
  const core = (x) => x.rev - x.cogs - x.tax - x.sell - x.adm - x.rd;
  const gm = (x) => 1 - x.cogs / x.rev;

  function quarters(D) {
    const I = D.is, o = {
      "1H25": I["1H25"], "3Q25": minus(I["9M25"], I["1H25"]), "4Q25": minus(I["2025"], I["9M25"]), "3Q26": minus(I["9M26"], I["1H26"])
    };
    const r1 = D.q1.rev, r2 = I["1H26"].rev - r1, c2 = r2 * (1 - D.gm2q26);
    o["1Q26"] = { rev: r1, cogs: I["1H26"].cogs - c2, ni: D.q1.ni, nip: D.q1.nip, nmi: D.q1.ni - D.q1.nip };
    o["2Q26"] = { rev: r2, cogs: c2, ni: I["1H26"].ni - D.q1.ni, nip: I["1H26"].nip - D.q1.nip, nmi: I["1H26"].nmi - (D.q1.ni - D.q1.nip) };
    return o;
  }

  const gmChain = (g0, p, c) => 1 - (1 - g0) * (1 + c) / (1 + p);
  /* 2023 → 2025: 누적 단가·단위원가 배수와 가격 몫 = ln P ÷ (ln P − ln C) */
  function unitSplit(u) {
    const g24 = gmChain(u.gm["2023"], u.dp["2024"], u.dc["2024"]), g25 = gmChain(g24, u.dp["2025"], u.dc["2025"]);
    const P = (1 + u.dp["2024"]) * (1 + u.dp["2025"]), C = (1 + u.dc["2024"]) * (1 + u.dc["2025"]);
    return { gm24: g24, gm25: g25, P: P, C: C, P24: 1 + u.dp["2024"], C24: 1 + u.dc["2024"], share: Math.log(P) / (Math.log(P) - Math.log(C)) };
  }

  /* 3Q25 → 3Q26. 매출 배수 R = P × V, 원가 배수 K = U × V. ln(매출 ÷ 원가)의 변화 = ln P − ln U */
  function base26(D) {
    const q = quarters(D), R = q["3Q26"].rev / q["3Q25"].rev, K = q["3Q26"].cogs / q["3Q25"].cogs, FX = D.fx.cnyusd["3Q26"] / D.fx.cnyusd["3Q25"];
    return { R: R, K: K, FX: FX, dln: Math.log(R / K) };
  }
  function split26(D, path) {
    const b = base26(D), usd = path.reduce((s, x) => s * (1 + x), 1), P = usd * b.FX, V = b.R / P, U = b.K / V;
    return { usd: usd, P: P, V: V, U: U, share: Math.log(P) / b.dln };
  }
  /* 물량 배수 V를 먼저 정하면 가격 배수와 가격 몫이 정해진다 */
  function fromVolume(D, V) { const b = base26(D), P = b.R / V; return { V: V, P: P, U: b.K / V, share: Math.log(P) / b.dln }; }

  /* 손익분기: 가격이 x만큼 내려가면 이익 = 매출 × (1 − x) × (1 − t) − 비용. t는 매출에 붙는 세금및부가 비율 */
  function breakEven(D) {
    const q = quarters(D)["3Q26"], a = D.da1h26, t = q.tax / q.rev, fixed = q.cogs + q.sell + q.adm + q.rd, da = (a.ppe + a.rou + a.intg + a.lt) / 2;
    return { rev: q.rev, t: t, fixed: fixed, da: da, fin: q.fin, drop: 1 - fixed / (q.rev * (1 - t)), cashDrop: 1 - (fixed - da) / (q.rev * (1 - t)), finDrop: 1 - (fixed + q.fin) / (q.rev * (1 - t)) };
  }
  /* o: { x 가격 하락, v 물량 변화, c 단위원가 변화 }. 매출원가만 물량·단위원가에 비례, 판매·관리·연구비는 고정 */
  function shock(D, o) {
    const q = quarters(D)["3Q26"], b = breakEven(D), v = 1 + (o.v || 0), rev = q.rev * (1 - o.x) * v, cogs = q.cogs * v * (1 + (o.c || 0)), opex = q.sell + q.adm + q.rd;
    const op = rev * (1 - b.t) - cogs - opex;
    return { rev: rev, cogs: cogs, op: op, m: op / rev, gm: 1 - cogs / rev, be: 1 - (cogs + opex) / (q.rev * v * (1 - b.t)) };
  }

  const cashOf = (b) => b.cash + b.fa, debtOf = (b) => b.sd + b.cur + b.ld, netCash = (b) => cashOf(b) - debtOf(b);
  /* 1년 잉여현금흐름 = 영업현금(이익 + 감가상각 − 세금) − 설비투자. 음수면 순현금 ÷ 부족액 = 버틸 수 있는 햇수. 운전자본 변화·이자는 뺐다 */
  function runway(D, o) {
    const b = breakEven(D), s = shock(D, { x: o.x }), tax = o.tax == null ? 0.091 : o.tax, op = 4 * s.op, cfo = op + 4 * b.da - Math.max(0, op) * tax, fcf = cfo - o.capex, nc = netCash(D.bs["9M26"]);
    return { op: op, cfo: cfo, fcf: fcf, net: nc, years: fcf >= 0 ? Infinity : nc / -fcf };
  }

  /* 웨이퍼 한 장당 매출(달러) = 분기 매출 ÷ (월 투입 능력 × 3) */
  function wafer(D) {
    const usd = quarters(D)["3Q26"].rev / D.fx.cnyusd["3Q26"], per = (r, w) => r * 1e6 / (3 * w), W = D.wafer;
    const rows = Object.keys(W).map((k) => ({ name: k, wpm: W[k].wpm, rev: W[k].rev == null ? usd : W[k].rev })).map((r) => Object.assign(r, { per: per(r.rev, r.wpm) }));
    const peers = rows.filter((r) => r.name !== "CXMT"), avg = per(peers.reduce((s, r) => s + r.rev, 0), peers.reduce((s, r) => s + r.wpm, 0));
    return { rows: rows, peer: avg, ratio: rows[0].per / avg, usd: usd, share: usd / D.ind["3Q26"] };
  }
  /* 비트 생산 증가율: 웨이퍼 w 증가, 새 공정 비중이 s만큼 늘고 새 공정의 웨이퍼당 다이가 d 많을 때 */
  const bitGrowth = (w, s, d) => (1 + w) * (1 + (d == null ? 0.5 : d) * s) - 1;

  /* 원재료: 내재 물량 = 금액 배수 ÷ 단가 지수 배수 */
  function parts(D, name) {
    const a = D.buy.amt[name], p = D.buy.idx[name];
    return a.map((x, i) => ({ amt: x, idx: p[i], qty: (x / a[0]) / (p[i] / p[0]), kwh: D.buy.kwh[i] / D.buy.kwh[0] }));
  }
  /* 연평균 가격 변동(%)의 n년 누적 최악값 */
  function worstRun(rows, n) {
    let w = null;
    for (let i = 0; i + n <= rows.length; i++) { const m = rows.slice(i, i + n).reduce((s, r) => s * (1 + r[1] / 100), 1) - 1; if (!w || m < w.drop) w = { from: rows[i][0], to: rows[i + n - 1][0], drop: m }; }
    return w;
  }

  return { Q, quarters, core, gm, gmChain, unitSplit, base26, split26, fromVolume, breakEven, shock, cashOf, debtOf, netCash, runway, wafer, bitGrowth, parts, worstRun };
});
