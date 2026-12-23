/* 나우라·커마텍 공시 분석 엔진. 자료는 assets/data/cnequip.js(억 위안).
   - quarters: 누적 공시에서 앞 기간을 빼 단일 분기를 만든다
   - core: 한국식 영업이익 = 매출 − 매출원가 − 세금및부가 − 판매비 − 관리비 − 연구비 (정부보조금·손상·투자손익·이자 제외)
   - bridge: 두 기간의 지배주주 순이익 차이를 항목별로 나눈다(합 = 차이)
   - rdAdjust: 자산으로 올린 연구비를 그해 비용으로 돌리고 무형자산상각을 되돌린 순이익
   - amortRatio: 연구비 자산화가 해마다 g씩 늘고 L년 뒤부터 N년 동안 상각할 때 상각 ÷ 자산화
   - heaterMargin: 두 평균 이익률(전체, 히터·정전척 제외)에서 숨은 이익률을 푼다
   - project·solveEsc: 커마텍 증설 사업 1을 회사 가정으로 다시 만들고 판매율·가격을 바꾼다 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CnEquip = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const Q = ["1Q25", "2Q25", "3Q25", "4Q25", "1Q26", "2Q26", "3Q26"], BASE = ["rev", "cogs", "nip"];
  const minus = (a, b) => { const o = {}; BASE.forEach((k) => { o[k] = a[k] - b[k]; }); return o; };
  function quarters(I) {
    return { "1Q25": I["1Q25"], "2Q25": minus(I["1H25"], I["1Q25"]), "3Q25": minus(I["9M25"], I["1H25"]), "4Q25": minus(I["2025"], I["9M25"]),
      "1Q26": I["1Q26"], "2Q26": minus(I["1H26"], I["1Q26"]), "3Q26": minus(I["9M26"], I["1H26"]) };
  }
  const gm = (x) => 1 - x.cogs / x.rev;
  const core = (x) => x.rev - x.cogs - x.tax - x.sell - x.adm - x.rd;
  const pretax = (x) => core(x) - x.fin + x.oth + x.imp + x.etc;

  const STEPS = [["매출총이익", (x) => x.rev - x.cogs], ["판매·관리비", (x) => -(x.sell + x.adm + x.tax)], ["연구비", (x) => -x.rd], ["정부보조금 등", (x) => x.oth],
    ["이자·손상·기타", (x) => -x.fin + x.imp + x.etc], ["법인세", (x) => -x.it], ["비지배 몫", (x) => -x.nmi]];
  function bridge(a, b) {
    const items = STEPS.map((s) => [s[0], s[1](b) - s[1](a)]);
    return { from: a.nip, to: b.nip, items: items, sum: items.reduce((s, r) => s + r[1], 0) };
  }

  /* 연구개발 */
  function rdAdjust(D, tax) {
    const t = tax == null ? 0.15 : tax;
    return Object.keys(D.rd).map((y) => { const r = D.rd[y], net = r.cap - r.amort; return { y: y, ni: r.ni, rate: r.cap / r.total, exp: r.total - r.cap, cap: r.cap, amort: r.amort, net: net, adj: r.ni - net * (1 - t) }; });
  }
  /* 9개월 동안 자산으로 올린 몫의 하한 = 개발지출 잔액 증가 ÷ 연구개발 총투입(무형자산으로 옮긴 금액은 빠져 있어 하한이다) */
  function capFloor(D) {
    const t26 = D.rdTotal["9M26"], t25 = t26 / (1 + D.rdTotal.yoy);
    return { "9M25": (D.dev["9M25"] - D.dev["2024"]) / t25, "9M26": (D.dev["9M26"] - D.dev["2025"]) / t26, total25: t25 };
  }
  const devLife = (D) => (D.devGross["2024"] + D.devGross["2025"]) / 2 / D.devAmort25;
  const amortRatio = (g, N, L) => (Math.abs(g) < 1e-9 ? 1 : (1 - Math.pow(1 + g, -N)) / (g * N) * Math.pow(1 + g, -(L || 0)));

  /* 자회사 카이신의 손익 기여: 비지배 몫이 전부 카이신이라고 보고 지분율로 되돌린다 */
  function kaixin(D) {
    const s = D.kaixin.stake, f = (x) => ({ all: x.nmi / (1 - s), parent: x.nmi / (1 - s) * s }), a = f(D.is.kema["9M25"]), b = f(D.is.kema["9M26"]), drop = D.is.kema["9M26"].nip - D.is.kema["9M25"].nip;
    return { a: a, b: b, drop: drop, share: (b.parent - a.parent) / drop };
  }

  /* 히터: 단가와 숨은 이익률 */
  const price = (h) => h.rev / h.n;
  function heaterMargin(s, d) {
    const e = d || [0, 0], h = s.heat + s.esc, g = ((s.gm + e[0]) * s.rev - (s.gmEx + e[1]) * (s.rev - h)) / h;
    return { w: h / s.rev, g: g };
  }

  function link(D) {
    return Object.keys(D.cust).map((k) => { const c = D.cust[k]; return { k: k, sales: c.naura / 1e4, dep: c.naura / c.base, cost: c.naura / 1e4 / D.nauraCogs[k], q: c.q ? c.q / c.base : null, top5: c.top5 }; });
  }

  /* 증설 사업 1. o: { esc 정전척 계획 대비 판매율, heat 히터 판매율, ph 히터 가격 배수, pe 정전척 가격 배수 }
     재료·인건비·제조경비·가공비는 판매율(계획 매출로 가중)에 비례, 감가상각은 고정, 판매·관리·연구비는 매출의 23% */
  function project(D, o) {
    const P = D.proj, x = Object.assign({ esc: 1, heat: 1, ph: 1, pe: 1 }, o), at = (a, t) => a[Math.min(t, 5)], cf = [], yrs = [];
    const wcRate = P.wcSeed / 0.3 / P.pub.rev, spend = [0.35, 0.35, 0.30];
    let wc0 = 0;
    for (let t = 0; t < P.years; t++) {
      const h = at(P.heater, t), e = at(P.esc, t), base = h + e, rev = h * x.heat * x.ph + e * x.esc * x.pe, w = base ? (h * x.heat + e * x.esc) / base : 0;
      const cogs = w * (at(P.fill, t) * (P.mat + P.mfg + P.proc) + at(P.labor, t)) + at(P.da, t), opex = base ? rev * P.opex + at(P.admExtra, t) : 0, sur = base ? at(P.surtax, t) * rev / base : 0;
      const pt = rev - cogs - opex - sur, ni = pt - Math.max(0, pt) * P.tax, wc = wcRate * rev;
      let c = ni + at(P.da, t) - (wc - wc0) - (t < 3 ? P.capex * spend[t] : 0);
      wc0 = wc;
      if (t === P.years - 1) c += wc + P.terminal;
      cf.push(c); yrs.push({ rev: rev, cogs: cogs, ni: ni, gm: rev ? 1 - cogs / rev : null });
    }
    return { cf: cf, yrs: yrs, full: yrs[5], irr: irr(cf), payback: payback(cf) };
  }
  function irr(cf) {
    const f = (r) => cf.reduce((s, c, i) => s + c / Math.pow(1 + r, i + 1), 0);
    let a = -0.6, b = 1.5;
    if (f(a) * f(b) > 0) return null;
    for (let i = 0; i < 100; i++) { const m = (a + b) / 2; if (f(a) * f(m) <= 0) b = m; else a = m; }
    return (a + b) / 2;
  }
  function payback(cf) { let s = 0; for (let i = 0; i < cf.length; i++) { if (s < 0 && s + cf[i] >= 0) return i + -s / cf[i]; s += cf[i]; } return null; }
  /* 수익률이 hurdle이 되는 정전척 판매율. 0~150%에서 없으면 null */
  function solveEsc(D, hurdle, o) {
    const f = (e) => project(D, Object.assign({}, o, { esc: e })).irr - hurdle;
    let a = 0, b = 1.5;
    if (f(a) > 0) return 0;
    if (f(b) < 0) return null;
    for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (f(m) < 0) a = m; else b = m; }
    return (a + b) / 2;
  }
  return { Q, quarters, gm, core, pretax, bridge, rdAdjust, capFloor, devLife, amortRatio, kaixin, price, heaterMargin, link, project, irr, payback, solveEsc };
});
