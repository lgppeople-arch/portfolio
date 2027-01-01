/* 검산: 사이트의 모든 계산 엔진이 지켜야 할 항등식과 규칙.
   노드(node assets/checks.js)와 브라우저(tools/checks.html)에서 같은 코드가 돈다. */
(function (root, factory) {
  const node = typeof module === "object" && module.exports;
  const env = node ? {
    Fin: require("./fin.js"),
    Stats: require("./stats.js"),
    Capital: require("./engines/capital.js"),
    PlanRisk: require("./engines/planrisk.js"),
    Budget: require("./engines/budget.js"),
    Costs: require("./engines/costs.js"),
    CapexMc: require("./engines/capexmc.js"),
    KpiTree: require("./engines/kpitree.js"),
    Bsc: require("./engines/bsc.js"),
    StatLab: require("./engines/statlab.js"),
    ProLab: require("./engines/prolab.js"),
    Mgmt: require("./engines/mgmt.js"),
    Asset: require("./engines/asset.js"),
    Rules: require("./engines/rules.js"),
    OpSim: require("./op-sim.js"),
    AdvViz: require("./engines/advviz.js"),
    TradeLead: require("./engines/tradelead.js"),
    TradeSemi: require("./data/trade-semi.js"),
    CapexPanel: require("./engines/capexpanel.js"),
    PartsMap: require("./engines/partsmap.js"),
    LinkMap: require("./engines/linkmap.js"),
    EquipMap: require("./engines/equipmap.js"),
    EquipCosEngine: require("./engines/equipcos.js"),
    EquipCos: require("./data/equip-cos.js"),
    EquipKr: require("./data/equip-kr.js"),
    Ideas: require("./engines/ideas.js"),
    CapexPanelData: require("./data/capex-panel.js"),
    Post: require("./engines/post.js"),
    MA: require("./engines/ma.js"),
    Holdco: require("./engines/holdco.js"),
    Cash: require("./engines/cash.js"),
    Fx: require("./engines/fx.js"),
    Mbo: require("./engines/mbo.js"),
    Pl: require("./engines/pl.js"),
    Three: require("./engines/three.js"),
    Cycle: require("./engines/cycle.js"),
    Samsung: require("./data/samsung.js"),
    Sectors: require("./data/sectors.js"),
    Deal: require("./data/deal-hhi.js"),
    Doa: require("./engines/doa.js"),
    MemScen: require("./engines/memscen.js"),
    MnaEngine: require("./engines/mnascreen.js"),
    MemFlows: require("./data/mem-flows.js"),
    MemDrivers: require("./engines/memdrivers.js"),
    MemDriversData: require("./data/mem-drivers.js"),
    MemMicron: require("./engines/memmicron.js"),
    MnaData: require("./data/mna-screen.js"),
    SimMap: require("./engines/simmap.js"),
    SemiTags: require("./data/semi-tags.js"),
    ExpertMath: require("./engines/expert.js"),
    CoClose: require("./engines/coclose.js"),
    SapManual: require("./engines/sapmanual.js"),
    Forecast: require("./engines/forecast.js"),
    Cashflow: require("./engines/cashflow.js"),
    BuPl: require("./engines/bupl.js"),
    Cxmt: require("./engines/cxmt.js"),
    CxmtData: require("./data/cxmt.js"),
    Coway: require("./engines/coway.js"),
    CowayFx: require("./engines/cowayfx.js"),
    CowayItem: require("./engines/cowayitem.js"),
    CowayFs: require("./data/coway-fs.js"),
    CowayShop: require("./engines/cowayshop.js"),
    CowayTariff: require("./engines/cowaytariff.js"),
    Ledger: require("./engines/ledger.js"),
    CnEquip: require("./engines/cnequip.js"),
    CnEquipData: require("./data/cnequip.js"),
    CapexPost: require("./engines/capexpost.js"),
    Dsme: require("./engines/dsme.js"),
    Kiko: require("./engines/kiko.js"),
    Ifrs18: require("./engines/ifrs18.js"),
    LgExit: require("./engines/lgexit.js"),
    MgmtLab: require("./engines/mgmtlab.js"),
    ProfitVar: require("./engines/profitvar.js"),
    PeBuyout: require("./engines/pebuyout.js")
  } : null;
  const api = factory();
  if (node) {
    module.exports = api;
    if (require.main === module) {
      const res = api.run(env);
      res.forEach((r) => console.log((r.ok ? "PASS" : "FAIL") + "  [" + r.group + "] " + r.name + (r.detail ? "  — " + r.detail : "")));
      const bad = res.filter((r) => !r.ok).length;
      console.log("\n" + (res.length - bad) + " / " + res.length + " 통과");
      process.exitCode = bad ? 1 : 0;
    }
  } else root.Checks = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const TOL = 1e-6;
  const clone = (o) => JSON.parse(JSON.stringify(o));

  /* 설비투자 분석 키트(tools/capex-kit.html)의 runModel을 그대로 옮긴 기준 구현 */
  function legacyNpv(p) {
    const N = Math.round(p.years), r = p.rate / 100, tax = p.tax / 100, capex = p.capex;
    const depY = capex / p.taxlife, fcf = [-capex];
    let wcPrev = 0;
    for (let t = 1; t <= N; t++) {
      const baseU = t === 1 ? p.ramp1 : t === 2 ? p.ramp2 : p.util;
      const u = Math.min(baseU / 100, 1), units = p.capa * u;
      const asp = p.asp * Math.pow(1 - p.cr / 100, t - 1);
      const rev = units * asp / 100, vc = units * p.uvc / 100, dep = t <= p.taxlife ? depY : 0;
      const ebit = rev - vc - p.fixed - dep, maint = capex * p.maint / 100, wc = rev * p.wc / 100;
      const dwc = wc - wcPrev; wcPrev = wc;
      let f = ebit - ebit * tax + dep - maint - dwc;
      if (t === N) {
        const book = Math.max(capex - depY * Math.min(N, p.taxlife), 0), salv = capex * p.salvage / 100;
        f += salv - (salv - book) * tax + wc;
      }
      fcf.push(f);
    }
    return fcf.reduce((s, c, i) => s + c / Math.pow(1 + r, i), 0);
  }

  /* 재현 가능한 의사난수 */
  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  function run(env) {
    const { Fin, Stats, Capital, PlanRisk, Budget, Costs, CapexMc, KpiTree, Bsc, StatLab, ProLab, Mgmt, Asset, Rules, OpSim, AdvViz, TradeLead, TradeSemi, CapexPanel, CapexPanelData, PartsMap, LinkMap, EquipMap, EquipCosEngine, EquipCos, EquipKr, Ideas, Post, MA, Holdco, Cash, Fx, Mbo, Pl, Three, Cycle, Samsung, Doa, Sectors, Deal, MemScen, MnaEngine, MnaData, MemFlows, MemDrivers, MemDriversData, MemMicron, Coway, SimMap, SemiTags, ExpertMath, CoClose, SapManual, Forecast, Cashflow, BuPl, Ledger } = env;
    const out = [];
    const add = (group, name, ok, detail) => out.push({ group: group, name: name, ok: !!ok, detail: detail || "" });
    const near = (a, b, tol) => Math.abs(a - b) <= (tol || TOL) * Math.max(1, Math.abs(a), Math.abs(b));
    const fmt = (x) => (Math.abs(x) < 1e-9 ? "0" : x.toExponential(1));
    const F_ = (x) => x.toFixed(2);

    /* ---------- 공통 계산 ---------- */
    {
      const flows = [-300, 40, 60, 80, 90, 100, 110];
      const r = Fin.irr(flows);
      add("공통", "할인율을 IRR로 두면 NPV는 0", near(Fin.npv(r, flows), 0, 1e-9), "IRR " + (r * 100).toFixed(4) + "%, NPV " + fmt(Fin.npv(r, flows)));
      const q = Fin.quantile([1, 2, 3, 4], 0.25), m = Fin.median([5, 1, 3]);
      add("공통", "사분위수가 엑셀 PERCENTILE.INC와 같다", q === 1.75 && m === 3, "{1,2,3,4}의 25% = " + q);
      add("공통", "회수기간은 누적 현금흐름이 0이 되는 시점", near(Fin.payback([-100, 30, 30, 30, 30]), 3 + 10 / 30), Fin.payback([-100, 30, 30, 30, 30]).toFixed(4) + "년");
    }

    /* ---------- 투자 사후관리 ---------- */
    if (Post) {
      const R = rng(7);
      let worst = 0;
      for (let i = 0; i < 200; i++) {
        const p = {
          capex: 100 + R() * 900, years: 5 + Math.floor(R() * 11), taxlife: 3 + Math.floor(R() * 10), maint: R() * 4, salvage: R() * 20,
          capa: 50 + R() * 400, util: 50 + R() * 50, ramp1: 20 + R() * 60, ramp2: 40 + R() * 60, asp: 50 + R() * 200, cr: R() * 5,
          uvc: 20 + R() * 60, fixed: R() * 80, wc: R() * 30, tax: 10 + R() * 20, rate: 3 + R() * 10
        };
        const d = Math.abs(Post.run(p, Post.planPath(p)).npv - legacyNpv(p));
        if (d > worst) worst = d;
      }
      add("사후관리", "계획 NPV가 설비투자 분석 키트 계산과 같다 (무작위 가정 200개)", worst < 1e-9, "최대 차이 " + fmt(worst) + "억원");

      const p = Object.assign({}, Post.PLAN_DEFAULTS);
      add("사후관리", "예시 가정의 계획 NPV는 설비투자 분석 키트와 같은 41.7억원", Post.run(p, Post.planPath(p)).npv.toFixed(1) === "41.7", Post.run(p, Post.planPath(p)).npv.toFixed(4) + "억원");
      [1, 2, 3].forEach((k) => {
        const r = Post.analyze(p, Post.planAsActual(p, k));
        add("사후관리", "실적을 계획과 같게 두면 재추정 NPV 차이는 0 (경과 " + k + "년)", Math.abs(r.ma.npv - r.mp.npv) < 1e-9 && r.att.shapley.every((v) => Math.abs(v) < 1e-9), "차이 " + fmt(r.ma.npv - r.mp.npv) + "억원");
      });
      [1, 2, 3].forEach((k) => {
        const r = Post.analyze(p, Post.sampleActual(p, k));
        const total = r.ma.npv - r.mp.npv;
        const sumS = Fin.sum(r.att.shapley), sumQ = Fin.sum(r.att.seq);
        add("사후관리", "동인별 기여도를 더하면 총 NPV 차이 (경과 " + k + "년)", near(sumS, total) && near(sumQ, total), "총 차이 " + total.toFixed(4) + ", 섀플리 합 " + sumS.toFixed(4) + ", 단계 대체 합 " + sumQ.toFixed(4));
        const inside = r.att.shapley.every((v, i) => v >= r.att.lo[i] - TOL && v <= r.att.hi[i] + TOL);
        add("사후관리", "섀플리 값은 대체 순서별 기여 범위 안에 있다 (경과 " + k + "년)", inside, "");
      });
    }

    /* ---------- M&A 가치평가 ---------- */
    if (MA) {
      const x = clone(MA.DEFAULTS);
      const v = MA.value(x);
      add("M&A", "기업가치 → 지분가치 → 기업가치가 원래 값으로 돌아온다", near(MA.toEV(x, MA.toEquity(x, v.dcf.ev)), v.dcf.ev), v.dcf.ev.toFixed(2) + "억원");
      add("M&A", "민감도 표 가운데 칸은 기준 기업가치", near(v.sens.cells[2][2], v.dcf.ev), v.sens.cells[2][2].toFixed(2) + " = " + v.dcf.ev.toFixed(2));

      const x2 = clone(x); x2.tv.method = "exit"; x2.tv.exit = v.impliedExit;
      const v2 = MA.value(x2);
      add("M&A", "출구배수를 영구성장법이 암시하는 배수로 두면 두 DCF 값이 같다", near(v2.dcf.ev, v.dcf.ev), "출구배수 " + v.impliedExit.toFixed(3) + "배, " + v2.dcf.ev.toFixed(2) + " = " + v.dcf.ev.toFixed(2));

      const x3 = clone(x); x3.midYear = true;
      const v3 = MA.value(x3), r = v.w.wacc;
      add("M&A", "기중 할인은 기말 할인보다 기업가치를 (1 + WACC)^0.5배 높인다 (영구성장법)", near(v3.dcf.ev, v.dcf.ev * Math.sqrt(1 + r)), v3.dcf.ev.toFixed(2) + " = " + (v.dcf.ev * Math.sqrt(1 + r)).toFixed(2));

      const x4 = clone(x); x4.tv.ronic = r * 100;
      const v4 = MA.value(x4), last = v4.proj.rows[v4.proj.rows.length - 1];
      add("M&A", "RONIC = WACC면 영구가치는 NOPAT(N+1) ÷ WACC (성장이 가치를 만들지 않음)", near(v4.dcf.tv, last.nopat * (1 + x.tv.g / 100) / r), v4.dcf.tv.toFixed(2) + "억원");

      const w = MA.wacc(x.wacc, x.tax);
      add("M&A", "WACC 가중치 합은 1이고 무부채 베타를 재레버리지한 값과 맞다", near(w.wd + w.we, 1) && near(w.betaL, x.wacc.betaU * (1 + (1 - x.tax / 100) * x.wacc.de / 100)), "βL " + w.betaL.toFixed(4) + ", WACC " + (w.wacc * 100).toFixed(3) + "%");

      const x5 = clone(x); x5.offer.equity = v.equity;
      const v5 = MA.value(x5);
      add("M&A", "제시가가 DCF 지분가치와 같으면 필요 시너지는 0", Math.abs(v5.offer.synPre) < 1e-9 && Math.abs(v5.offer.premium) < 1e-12, "프리미엄 " + fmt(v5.offer.premium));

      const f0 = clone(MA.FDD_DEFAULTS);
      f0.qoe.forEach((q) => { q.amount = 0; }); f0.debtLike.forEach((d) => { d.amount = 0; }); f0.nwcClose = f0.nwcPeg;
      const z = MA.fdd(x, v, f0);
      add("M&A", "실사 조정이 모두 0이면 매매대금은 처음 제시가와 같다", Math.abs(z.diff) < 1e-9, "매매대금 " + z.price.toFixed(2) + " = 제시가 " + x.offer.equity);
      const fd = MA.fdd(x, v, clone(MA.FDD_DEFAULTS));
      add("M&A", "실사 반영 매매대금 = 조정 후 기업가치를 지분가치 브리지에 넣은 값", near(fd.price, fd.viaBridge), fd.price.toFixed(2) + " = " + fd.viaBridge.toFixed(2) + "억원");
    }

    /* ---------- 지주사 ---------- */
    if (Holdco) {
      const x = clone(Holdco.DEFAULTS);
      const n = Holdco.nav(x.holdco, x.subs);
      const manual = Fin.sum(n.parts.map((p) => p.value)) + n.royaltyValue + x.holdco.other - x.holdco.netDebt;
      add("지주사", "NAV = 자회사 지분가치 합 + 로열티 순가치 + 기타자산 − 순차입금", near(n.nav, manual), n.nav.toFixed(2) + "억원");
      add("지주사", "주당 NAV × 유통주식수 = NAV (단위 환산)", near(n.perShare * (x.holdco.shares - x.holdco.treasury) / 1e4, n.nav), Math.round(n.perShare).toLocaleString("ko-KR") + "원");
      if (Holdco.PRESETS && Holdco.PRESETS.lg) {
        const L = Holdco.PRESETS.lg, nl = Holdco.nav(L.holdco, L.subs), held = Fin.sum(nl.parts.map((p) => p.value));
        add("지주사", "㈜LG 공시값: 상장 관계사 보유 지분가치 합 = 사업보고서 시가 합 " + Fin.num(L.heldMarket, 0) + "억원", near(held, L.heldMarket, 1e-6), "NAV " + Fin.num(nl.nav, 0) + "억원 · 할인율 " + (nl.discount * 100).toFixed(1) + "%");
        const bsGap = L.holdco.assets - L.holdco.liab - L.holdco.equity;
        add("지주사", "㈜LG 공시값: 별도 자산총계 = 부채총계 + 자본총계", near(bsGap, 0, 0.01), "자산 " + Fin.num(L.holdco.assets, 0) + "억원");
        if (Sectors && Sectors.companies.lg) {
          const sec = Sectors.companies.lg.notes.listed.reduce((t, r) => t + r[2], 0) / 1e8;
          add("지주사", "㈜LG 공시값의 시가 합이 업종별 리포트 데이터(같은 공시)와 같다", near(sec, L.heldMarket, 1e-6), Fin.num(sec, 2) + "억원");
        }
      }

      const y = clone(x), s = y.subs[y.sale.idx];
      s.book = Holdco.equity100(s) * s.stake / 100;
      y.sale.premium = 0;
      const sNeutral = Holdco.sale(y.holdco, y.subs, y.sale);
      add("지주사", "장부가로 장부가만큼 팔면(차익 0) NAV는 변하지 않는다", near(sNeutral.after.nav, sNeutral.before.nav) && Math.abs(sNeutral.tax) < 1e-9, "매각 전후 " + sNeutral.before.nav.toFixed(2) + " / " + sNeutral.after.nav.toFixed(2));

      const sc = Holdco.sale(x.holdco, x.subs, x.sale);
      const expect = (sc.cBefore.bookSum - sc.bookSold) / sc.h2.assets;
      add("지주사", "매각 후 지주비율 = (자회사 장부가 합 − 매각분) ÷ 매각 후 자산총액", near(sc.cAfter.holdRatio, expect), (sc.cAfter.holdRatio * 100).toFixed(2) + "%");
      const sumBS = sc.h2.assets - sc.h2.liab - sc.h2.equity, sumBS0 = x.holdco.assets - x.holdco.liab - x.holdco.equity;
      add("지주사", "매각 전후 재무상태표 차이(자산 − 부채 − 자본)가 그대로 유지된다", near(sumBS, sumBS0), "전 " + sumBS0.toFixed(2) + " / 후 " + sumBS.toFixed(2));
    }

    /* ---------- 환리스크 헤지 ---------- */
    if (Fx) {
      const m = clone(Fx.DEFAULTS.mkt);
      let worstPc = 0;
      [1300, 1391.28, 1450].forEach((K) => [3, 6, 12].forEach((mo) => {
        const o = Fx.option(m, K, mo);
        worstPc = Math.max(worstPc, Math.abs((o.call - o.put) - o.df * (o.F - K)));
      }));
      add("환리스크", "풋-콜 패리티: 콜 − 풋 = 할인계수 × (선물환율 − 행사가)", worstPc < 1e-9, "최대 오차 " + fmt(worstPc) + "원");
      const same = Object.assign({}, m, { rf: m.rd });
      add("환리스크", "두 통화 금리가 같으면 선물환율 = 현물환율", near(Fx.forward(same, 6), same.spot), Fx.forward(same, 6).toFixed(4) + "원");

      const shocks = [-20, -10, 0, 10, 20];
      const d1 = clone(Fx.DEFAULTS.deal); d1.ratio = 100;
      const c1 = Fx.deal(m, d1, shocks).curve.map((c) => c.close.fwd);
      add("환리스크", "선물환으로 100% 헤지하면 종결 비용은 환율과 무관하다", c1.every((v) => near(v, c1[0])), F_(c1[0]) + "억원");
      const d0 = clone(Fx.DEFAULTS.deal); d0.ratio = 0;
      const c0 = Fx.deal(m, d0, shocks).curve;
      add("환리스크", "헤지 비율이 0이면 모든 전략이 헤지 안 함과 같다 (종결·무산)", c0.every((c) => ["fwd", "opt", "dc"].every((k) => near(c.close[k], c.close.none) && Math.abs(c.fail[k]) < 1e-9)), "");
      const dz = clone(Fx.DEFAULTS.deal); dz.dcp = 0;
      const cz = Fx.deal(m, dz, shocks).curve;
      add("환리스크", "딜 컨틴전트 선물환은 무산돼도 부담이 없고, 프리미엄 0이면 일반 선물환과 같다", cz.every((c) => c.fail.dc === 0 && near(c.close.dc, c.close.fwd)), "");
      const s = Fx.dealSetup(m, d1), up = Fx.dealAt(m, d1, s.K * 1.15, s);
      add("환리스크", "콜옵션 헤지의 종결 비용 상한 = (행사가 + 프리미엄의 종결 시점 가치) × 금액", near(up.close.opt, Fx.eok(d1.usd, s.K + s.premFV)), F_(up.close.opt) + "억원");
      const o1 = clone(Fx.DEFAULTS.ops); o1.ratios = [100, 100, 100];
      const a = Fx.ops(m, o1, -15).hedged, b = Fx.ops(m, o1, 15).hedged;
      add("환리스크", "수출 순노출을 100% 헤지하면 원화 매출은 환율과 무관하다", near(a, b), F_(a) + "억원");
    }

    /* ---------- 성과평가 ---------- */
    if (Mbo) {
      const sc = { th: 60, tg: 100, st: 120 };
      const up = (a) => Mbo.score({ dir: "up", th: 80, tg: 100, st: 110, act: a }, sc);
      const dn = (a) => Mbo.score({ dir: "down", th: 10, tg: 6, st: 4, act: a }, sc);
      const okUp = up(79) === 0 && up(80) === 60 && up(90) === 80 && up(100) === 100 && up(105) === 110 && up(130) === 120;
      const okDn = dn(11) === 0 && dn(10) === 60 && dn(8) === 80 && dn(6) === 100 && dn(5) === 110 && dn(1) === 120;
      add("성과평가", "KPI 점수 구간: 하한 60, 목표 100, 도전 120, 하한 미달 0 (클수록·작을수록 좋은 지표 모두)", okUp && okDn, "");
      const x = clone(Mbo.DEFAULTS), r = Mbo.evaluate(x);
      add("성과평가", "인센티브 배분액을 모두 더하면 총액과 같다", near(r.allocSum, x.pool), F_(r.allocSum) + "억원");
      const y = clone(x); y.grades.forEach((g) => { g.mult = 1; });
      const ry = Mbo.evaluate(y), heads = Fin.sum(y.orgs.map((o) => o.heads));
      add("성과평가", "등급 배수가 모두 같으면 인원 비례로 나뉜다", ry.orgs.every((o) => near(o.alloc, y.pool * o.heads / heads)), "");
      const z = clone(x); z.orgs.forEach((o) => o.kpis.forEach((k) => { k.w *= 2; }));
      add("성과평가", "가중치를 같은 비율로 키워도 조직 점수는 그대로다", Mbo.evaluate(z).orgs.every((o, i) => near(o.total, r.orgs[i].total)), "");
    }

    /* ---------- 월 손익 보고 ---------- */
    if (Pl) {
      const rows = Pl.sample();
      const all = Pl.report(rows, 9, "전사", "trend3");
      const parts = Pl.BUS.map((b) => Pl.report(rows, 9, b, "trend3"));
      add("손익보고", "사업부 합계 = 전사 (누계 매출·영업이익)", near(Fin.sum(parts.map((q) => q.ytd.act.rev)), all.ytd.act.rev) && near(Fin.sum(parts.map((q) => q.ytd.act.op)), all.ytd.act.op), F_(all.ytd.act.op) + "억원");
      const bridgeOk = [all].concat(parts).every((q) => near(Fin.sum(q.bridge.items.map((i) => i.v)), q.bridge.total));
      add("손익보고", "영업이익 차이 분해를 더하면 영업이익 차이와 같다 (전사·사업부)", bridgeOk, F_(all.bridge.total) + "억원");
      const plan = Pl.report(rows, 9, "전사", "plan");
      const months = Pl.cube(rows, "전사");
      let restOp = 0; for (let i = 9; i < 12; i++) restOp += Pl.derive(months[i].plan).op;
      add("손익보고", "계획 유지 방식이면 연간 전망 = 누계 실적 + 남은 달 계획", near(plan.year.outlook.op, plan.ytd.act.op + restOp), F_(plan.year.outlook.op) + "억원");
      const back = Pl.parse(Pl.toCsv(rows));
      add("손익보고", "표로 내보냈다가 다시 읽어도 결과가 같다", back.errors.length === 0 && near(Pl.report(back.rows, 9, "전사", "trend3").year.outlook.op, all.year.outlook.op), back.rows.length + "줄");
    }

    /* ---------- 세 재무제표 연결 모형 ---------- */
    if (Three) {
      const x = clone(Three.DEFAULTS), r = Three.run(x), ys = r.years;
      const maxAbs = (f) => Math.max.apply(null, ys.map((y) => Math.abs(f(y))));
      add("재무제표", "해마다 자산 = 부채 + 자본", ys.every((y) => Math.abs(y.check.balance) < 1e-9), ys.length + "년, 최대 차이 " + fmt(maxAbs((y) => y.check.balance)));
      add("재무제표", "현금흐름표의 기말현금 = 재무상태표의 현금", ys.every((y) => Math.abs(y.check.cashTie) < 1e-9), "최대 차이 " + fmt(maxAbs((y) => y.check.cashTie)));
      add("재무제표", "기초 자본 + 순이익 − 배당 = 기말 자본", ys.every((y) => Math.abs(y.check.reTie) < 1e-9), F_(ys[0].bs.eq) + "억원 (" + ys[0].year + ")");
      add("재무제표", "ROE = 순이익률 × 총자산회전율 × 재무레버리지 (DuPont)", ys.every((y) => near(y.r.roe, y.r.margin * y.r.turnover * y.r.leverage, 1e-12)), (ys[0].r.roe * 100).toFixed(2) + "%");
      const cfoOk = ys.every((y) => near(y.cf.cfo, y.is.ni + y.is.dep + y.cf.dAR + y.cf.dINV + y.cf.dAP));
      add("재무제표", "영업현금흐름 = 순이익 + 감가상각 + 운전자본 변동", cfoOk, F_(ys[0].cf.cfo) + "억원");
      /* 무작위 동인 300가지(적자·대규모 투자·차입 포함)에서도 항등식이 깨지지 않는지 */
      const rnd = rng(20261031);
      let worst = 0, floor = true, lossYears = 0, drawYears = 0;
      for (let k = 0; k < 300; k++) {
        const z = clone(Three.DEFAULTS), d = z.d;
        d.growth = -25 + rnd() * 70; d.cogs = 40 + rnd() * 60; d.sga = rnd() * 30; d.dep = rnd() * 20; d.capex = rnd() * 40;
        d.dso = rnd() * 150; d.dio = rnd() * 180; d.dpo = rnd() * 120; d.rate = rnd() * 12; d.tax = rnd() * 40; d.payout = rnd() * 100; d.minCash = rnd() * 300;
        Three.run(z).years.forEach((y) => {
          worst = Math.max(worst, Math.abs(y.check.balance) / Math.max(1, y.bs.assets), Math.abs(y.check.cashTie) / Math.max(1, y.bs.assets));
          if (y.bs.cash < d.minCash - 1e-9 || y.bs.debt < -1e-9) floor = false;
          if (y.is.ni < 0) lossYears++;
          if (y.cf.draw > 0) drawYears++;
        });
      }
      add("재무제표", "무작위 동인 300가지에서도 대차·현금이 맞는다 (적자·차입 포함)", worst < 1e-12, "적자 " + lossYears + "개 연도, 차입 " + drawYears + "개 연도");
      add("재무제표", "현금은 최소 보유현금 아래로 내려가지 않고, 차입금은 음수가 되지 않는다", floor, "300가지 × " + x.years + "년");
    }

    /* ---------- 반도체 사이클 개념 모형 ---------- */
    if (Cycle) {
      const D = Cycle.DEFAULTS, runWith = (o) => Cycle.run(Object.assign(clone(D), o));
      const st = runWith({ shock: 0 }).quarters;
      const steady = st.every((q) => Math.abs(q.gpm - D.target / 100) < 1e-9 && Math.abs(q.weeks - Cycle.CONST.wStar) < 1e-9 && Math.abs(q.priceIdx - 100) < 1e-9);
      add("반도체 사이클", "수요 충격이 없으면 가격·이익률·재고 주수가 정상 상태에서 움직이지 않는다", steady, st.length + "분기, 매출총이익률 " + D.target + "%");
      let n = 0, badUnits = 0, badGp = 0, badAllow = 0;
      [-20, -10, 0, 10, 20].forEach((sh) => [0, 1, 2, 3].forEach((rc) => [2, 5, 8].forEach((ld) => [false, true].forEach((ct) => {
        const r = runWith({ shock: sh, react: rc, lead: ld, cut: ct });
        let wdSum = 0;
        r.quarters.forEach((q) => {
          if (Math.abs(q.check.units) > 1e-9 * Math.max(1, q.inv)) badUnits++;
          if (Math.abs(q.check.gp) > 1e-9 * Math.max(1, Math.abs(q.rev))) badGp++;
          wdSum += q.wd;
          if (q.allow < -1e-12 || Math.abs(wdSum - q.allow) > 1e-9 * Math.max(1, q.rev)) badAllow++;
        });
        n++;
      }))));
      add("반도체 사이클", "재고 수량: 기초 + 생산 − 판매 = 기말 (" + n + "가지 설정 × 32분기)", badUnits === 0, "어긋난 분기 " + badUnits);
      add("반도체 사이클", "매출총이익 = 매출 − 당기 제조원가 + 재고(원가) 증가 − 평가손실 증가", badGp === 0, "어긋난 분기 " + badGp);
      add("반도체 사이클", "재고평가손실 누계 = 기말 충당금, 충당금은 음수가 되지 않는다(환입은 쌓인 만큼만)", badAllow === 0, "");
      const byReact = [0, 1, 2, 3].map((rc) => runWith({ react: rc }).summary.gpmMin);
      add("반도체 사이클", "투자 반응이 클수록 불황의 최저 매출총이익률이 낮다", byReact.every((v, i) => i === 0 || v <= byReact[i - 1] + 1e-12), byReact.map((v) => Fin.pct(v, 1)).join(" → "));
      const byLead = [2, 3, 4, 5, 6, 7, 8].map((ld) => runWith({ lead: ld }).summary.gpmMin);
      add("반도체 사이클", "투자 시차가 길수록 최저 매출총이익률이 낮다", byLead.every((v, i) => i === 0 || v <= byLead[i - 1] + 1e-12), "2분기 " + Fin.pct(byLead[0], 1) + " → 8분기 " + Fin.pct(byLead[6], 1));
      const a = runWith({ cut: false }), b = runWith({ cut: true });
      const idleOk = a.quarters.every((q) => q.idle === 0) && b.quarters.every((q) => (q.util < 1) === (q.idle > 0));
      add("반도체 사이클", "감산하면 최대 재고 주수가 줄고, 저조업 비용은 가동률을 낮춘 분기에만 생긴다", b.summary.weeksMax < a.summary.weeksMax && idleOk, a.summary.weeksMax.toFixed(1) + "주 → " + b.summary.weeksMax.toFixed(1) + "주");
    }

    /* ---------- 삼성전자 공시 원문 대조 (리포트 03) ---------- */
    if (Samsung) {
      const S = Samsung, I = S.is, B = S.bs, C = S.cf, N = S.notes;
      const eqAll = (pairs) => pairs.every((p) => p[0] === p[1]);
      const isP = ["2023", "2024", "2025", "2025H1", "2026H1", "2Q25", "2Q26"];
      add("삼성전자 공시", "손익계산서 소계: 매출총이익·영업이익·세전이익·순이익 (7개 기간)", eqAll([].concat.apply([], isP.map((p) => [
        [I.gp[p], I.rev[p] - I.cogs[p]], [I.op[p], I.gp[p] - I.sga[p]],
        [I.ebt[p], I.op[p] + I.oi[p] - I.oexp[p] + I.eq[p] + I.fin[p] - I.fcost[p]],
        [I.ni[p], I.ebt[p] - I.tax[p]], [I.ni[p], I.nip[p] + I.ninci[p]]]))), "백만원 단위 일치");
      const bsP = ["2023", "2024", "2025", "2026H1"];
      add("삼성전자 공시", "재무상태표: 자산 = 부채 + 자본, 유동 + 비유동 (4개 시점)", eqAll([].concat.apply([], bsP.map((p) => [
        [B.ta[p], B.ca[p] + B.nca[p]], [B.tl[p], B.cl[p] + B.ncl[p]], [B.te[p], B.pe[p] + B.nci[p]], [B.ta[p], B.tl[p] + B.te[p]]]))), "2026.6월말 자산 " + F_(B.ta["2026H1"] / 1e6) + "조원");
      const cfP = ["2023", "2024", "2025", "2025H1", "2026H1"];
      const det = (p) => S.cfDetail[p.indexOf("H1") > 0 ? "h1" : "annual"], col = { "2025": 0, "2024": 1, "2023": 2, "2026H1": 0, "2025H1": 1 };
      add("삼성전자 공시", "현금흐름표: 투자·재무활동 항목 합계, 영업활동 구성, 현금 증감 (5개 기간)", eqAll([].concat.apply([], cfP.map((p) => [
        [C.cfi[p], Fin.sum(det(p).cfi_items.map((r) => r[1][col[p]]))], [C.cff[p], Fin.sum(det(p).cff_items.map((r) => r[1][col[p]]))],
        [C.cfo[p], C.ni[p] + C.adj[p] + C.wc[p] + C.intr[p] + C.intp[p] + C.divr[p] + C.taxpaid[p]],
        [C.close[p] - C.open[p], C.cfo[p] + C.cfi[p] + C.cff[p] + C.fx[p] + (p === "2023" ? -14153 : 0)]]))), "");
      add("삼성전자 공시", "현금흐름표 기말현금 = 재무상태표 현금 (4개 시점)", eqAll(bsP.map((p) => [B.cash[p], C.close[p]])), "2026.6월말 " + F_(B.cash["2026H1"] / 1e6) + "조원");
      const segP = Object.keys(S.seg);
      add("삼성전자 공시", "부문 매출 합계 + 내부거래 = 연결 매출, 연결 영업이익과 일치 (" + segP.length + "개 기간)", segP.every((p) => {
        const r = S.seg[p].rev;
        return r.DX + r.DS + r.SDC + r.Harman + r.elim === r.total && (I.rev[p] === undefined || I.rev[p] === r.total) && (I.op[p] === undefined || I.op[p] === S.seg[p].op.total);
      }), "2026 상반기 DS 영업이익 " + F_(S.seg["2026H1"].op.DS / 1e6) + "조원");
      const inv = N.inventory, invOk = ["2024", "2025", "2026H1"].every((p) => {
        const x = inv[p], cats = ["fg", "wip", "raw", "transit"];
        return x.gross + x.allow === x.net && cats.every((c) => x[c][0] + x[c][1] === x[c][2]) && Fin.sum(cats.map((c) => x[c][2])) === x.net && x.net === B.inv[p];
      });
      add("삼성전자 공시", "재고자산 주석: 평가 전 금액 − 평가충당금 = 장부금액 = 재무상태표", invOk, "");
      const pv = N.provisions, pvOk = ["2025", "2026H1"].every((p) => pv[p].close.every((v, i) => pv[p].open[i] + pv[p].add[i] + pv[p].use[i] + pv[p].other[i] === v) && pv[p].close[4] === B.prov[p] + B.lprov[p]);
      add("삼성전자 공시", "충당부채 변동표: 기초 + 전입 + 사용 + 기타 = 기말 = 유동 + 비유동 충당부채", pvOk, "기술사용료 " + F_(pv["2025"].close[1] / 1e6) + " → " + F_(pv["2026H1"].close[1] / 1e6) + "조원");
      const pp = N.ppe, ppOk = ["2024", "2025"].every((p) => { const x = pp[p]; return x.open + x.acq + x.bc + x.dep + x.disp + x.imp + x.other === x.close && x.close === B.ppe[p] && x.gross + x.acc === x.close && x.dep_cogs + x.dep_sga === -x.dep; });
      add("삼성전자 공시", "유형자산 변동표와 감가상각비 배분이 재무상태표와 맞는다", ppOk && pp["2025"].dep === -S.seg["2025"].dep.total, "");
      if (S.q3) {
        const q = S.q3, i3 = q.is, b3 = q.bs, c9 = q.cf9m, per = ["3Q26", "2026M9", "3Q25", "2025M9"];
        const isOk = per.every((p) => i3.gp[p] === i3.rev[p] - i3.cogs[p] && i3.op[p] === i3.gp[p] - i3.sga[p] && i3.ebt[p] === i3.op[p] + i3.oi[p] - i3.oexp[p] + i3.eq[p] + i3.fin[p] - i3.fcost[p] && i3.ni[p] === i3.ebt[p] - i3.tax[p] && i3.ni[p] === i3.nip[p] + i3.ninci[p]);
        const bsOk = b3.ta === b3.ca + b3.nca && b3.tl === b3.cl + b3.ncl && b3.te === b3.pe + b3.nci && b3.ta === b3.tl + b3.te && c9.close === b3.cash && c9.close - c9.open === c9.cfo + c9.cfi + c9.cff + c9.fx;
        add("삼성전자 공시", "3분기보고서: 손익 소계(4개 기간)·대차·현금 증감·기말현금이 백만원까지 맞는다", isOk && bsOk, "3분기 영업이익 " + F_(i3.op["3Q26"] / 1e6) + "조원");
        const ties = ["rev", "cogs", "sga", "op", "fin", "fcost", "tax", "nip"].every((k) => i3[k]["2026M9"] - i3[k]["3Q26"] === I[k]["2026H1"]), seg = q.press.seg, segSum = Object.keys(seg).reduce((a, k) => a + seg[k][1], 0);
        add("삼성전자 공시", "3분기보고서의 9개월 누적 − 3분기 = 반기보고서 누적(8개 항목), 실적 발표의 부문 이익 합 = 연결 영업이익", ties && Math.abs(segSum - i3.op["3Q26"] / 1e6) < 0.11, "부문 합 " + segSum.toFixed(1) + "조원");
      }
      const eq = N.equity, mv = eq.h1Moves;
      const shOk = eq.outstanding["2025"].common - mv.bought + mv.granted === eq.outstanding["2026H1"].common &&
        eq.treasury["2025"].common + mv.bought - mv.granted - mv.cancelledCommon === eq.treasury["2026H1"].common &&
        eq.outstanding["2025"].pref === eq.outstanding["2026H1"].pref && eq.treasury["2025"].pref - mv.cancelledPref === eq.treasury["2026H1"].pref;
      add("삼성전자 공시", "주식 수: 유통주식·자기주식 변동(취득·지급·소각)이 맞는다", shOk, "소각 보통주 " + Fin.num(mv.cancelledCommon / 1e6, 1) + "백만 주");
    }

    /* ---------- 업종별 공시 원문 대조 (리포트 05) ---------- */
    if (Sectors) {
      Sectors.order.forEach((k) => {
        const c = Sectors.companies[k], I = c.is, B = c.bs, C = c.cf, ps = Object.keys(I.rev), bp = Object.keys(B.ta);
        const z = (o, key, p) => (o[key] && o[key][p]) || 0;
        /* 업종마다 손익계산서 모양이 달라 없는 줄은 0으로 본다: 매출총이익이 없는 회사(성격별 영업비용), 중단영업, 이자수익 별도 표시 */
        add("업종별 공시", c.name + ": 손익계산서 소계(" + (I.gp ? "매출총이익·" : "") + "영업이익·세전이익·순이익" + (I.niP ? "·지배/비지배" : "") + ") " + ps.length + "개 기간", ps.every((p) =>
          (!I.gp || I.gp[p] === I.rev[p] - I.cogs[p]) && (!I.sales || I.rev[p] === I.sales[p] + I.ampc[p]) &&
          I.op[p] === (I.gp ? I.gp[p] : I.rev[p]) - z(I, "sga", p) - z(I, "rnd", p) - z(I, "opex", p) &&
          I.ebt[p] === I.op[p] + z(I, "noi", p) - z(I, "noe", p) + z(I, "fi", p) - z(I, "fc", p) + z(I, "eq", p) + z(I, "int", p) &&
          I.ni[p] === I.ebt[p] - I.tax[p] + z(I, "disc", p) && (!I.niP || I.niP[p] + I.niN[p] === I.ni[p])), "원 단위 일치");
        add("업종별 공시", c.name + ": 재무상태표 자산 = 부채 + 자본, 유동 + 비유동 " + bp.length + "개 시점", bp.every((p) =>
          B.ta[p] === B.ca[p] + B.nca[p] && B.ta[p] === B.tl[p] + B.te[p] && B.tl[p] === B.cl[p] + B.ncl[p] && (!B.teP || B.teP[p] + B.teN[p] === B.te[p])), "");
        add("업종별 공시", c.name + ": 현금흐름표 기초 + 영업·투자·재무 + 환율 = 기말 = 재무상태표 현금", ps.every((p) =>
          C.close[p] === C.open[p] + C.cfo[p] + C.cfi[p] + C.cff[p] + C.fx[p] + z(C, "other", p) && (B.cash[p] === undefined || B.cash[p] === C.close[p])), "");
      });
    }

    if (Sectors && Sectors.q3) {
      const Q = Sectors.q3, gap = (k, m) => Math.abs(Sectors.companies[k].is[m]["2026H1"] + Q[k][m] - Q[k][m + "9"]);
      add("업종별 공시", "2026년 3분기 점검표: 7개사 모두 상반기 + 3분기(3개월) = 9개월 누적(매출·영업이익). 백만원 단위로 적는 HD현대중공업만 단수차이 1백만원 이내", Sectors.order.every((k) => ["rev", "op"].every((m) => gap(k, m) <= (k === "hhi" ? 1e6 : 0))), Sectors.order.length + "곳");
    }

    /* ---------- 공개 M&A 사례 (리포트 06): 공시 숫자끼리 맞는지 ---------- */
    if (Deal) {
      const A = Deal.acquired, sumv = (o) => Object.keys(o).filter((k) => k !== "total").reduce((t, k) => t + o[k], 0);
      add("M&A 사례", "취득 순자산 = 유동자산 + 비유동자산 − 유동부채 − 비유동부채, 세부 항목 합 = 소계", A.ca.total + A.nca.total - A.cl.total - A.ncl.total === A.net &&
        sumv(A.ca) === A.ca.total && sumv(A.nca) === A.nca.total && sumv(A.cl) === A.cl.total, Fin.num(A.net, 0) + "백만원");
      const T = Deal.terms, E2 = Deal.equityRow;
      add("M&A 사례", "신주 수 × 액면 5,000원 = 자본변동표의 자본금 증가", T.newShares * T.par === E2.capital * 1000, Fin.num(E2.capital, 0) + "천원");
      add("M&A 사례", "자본변동표 사업결합 행: 자본금 + 자본잉여금 + 자본조정 + 기타포괄손익 + 이익잉여금 = 합계", E2.capital + E2.surplus + E2.adj + E2.aoci + E2.retained === E2.total, Fin.num(E2.total, 0) + "천원");
      const O = Deal.owner, sh0 = O.capitalBefore * 1e6 / T.par, sh1 = O.capitalAfter * 1e6 / T.par;
      add("M&A 사례", "합병 전 주식 수 + 신주 = 합병 후 주식 수, 최대주주 지분 74.11% → 69.23%", sh0 + T.newShares === sh1 && O.before + O.added === O.after &&
        Math.abs(O.before / sh0 - 0.7411) < 5e-5 && Math.abs(O.after / sh1 - 0.6923) < 5e-5, Fin.num(sh0, 0) + " → " + Fin.num(sh1, 0) + "주");
      const P = Deal.proforma;
      add("M&A 사례", "합병 전후 요약 재무상태표: 두 회사 단순합 = 합병 후(원문 단수차이 1백만원 이내)", ["ta", "tl", "te"].every((k) => Math.abs(P.hhi[k] + P.mipo[k] - P.after[k]) <= 1), Fin.num(P.after.ta, 0) + "백만원");
      const Y = Deal.yearLater;
      add("M&A 사례", "합병 1년 뒤 비교표: 상반기 + 3분기 = 9개월(두 회사·올해, 단수차이 1백만원 이내), 존속회사 숫자는 업종별 리포트와 같다",
        ["rev", "op"].every((m) => ["py", "mipo", "now"].every((c) => Math.abs(Y.H1[m][c] + Y.Q3[m][c] - Y.M9[m][c]) <= 1)) &&
        (!Sectors || ["rev", "op"].every((m) => Math.abs(Sectors.companies.hhi.is[m]["2026H1"] / 1e6 - Y.H1[m].now) <= 1 && Math.abs(Sectors.companies.hhi.is[m]["2025H1"] / 1e6 - Y.H1[m].py) <= 1)),
        "9개월 매출 " + Fin.pctSigned(Y.M9.rev.now / Y.M9.rev.py - 1) + " → 미포 포함 비교 " + Fin.pctSigned(Y.M9.rev.now / (Y.M9.rev.py + Y.M9.rev.mipo) - 1));
      if (Sectors && Sectors.companies.hhi) add("M&A 사례", "수주잔고 합병분이 업종별 리포트 데이터(같은 공시)와 같다", Sectors.companies.hhi.notes.backlog.merger === Deal.backlogAdded * 1e6, Fin.num(Deal.backlogAdded, 0) + "백만원");
    }

    /* ---------- 위임전결 기준 점검 ---------- */
    if (Doa) {
      const D0 = clone(Doa.DEFAULTS), r0 = Doa.run(D0);
      add("위임전결", "예시 기준표는 구간 순서·부의 기준·법정 이사회 사항을 모두 지킨다", r0.issueCount === 0, "부의 기준 " + Fin.num(r0.board, 0) + "억원");
      /* 금액이 커질수록 결재권자가 낮아지지 않고, 모든 금액이 정확히 한 결재권자에게 간다 */
      const amts = []; for (let e = -2; e <= 4; e += 0.05) amts.push(Math.pow(10, e));
      const mono = D0.items.every((it) => amts.every((a, i) => i === 0 || Doa.approver(it, a) >= Doa.approver(it, amts[i - 1])));
      const cover = D0.items.every((it) => amts.every((a) => { const l = Doa.approver(it, a); return l >= 0 && l <= 3; }));
      add("위임전결", "금액이 커질수록 결재권자가 낮아지지 않고, 모든 금액에 결재권자가 정확히 하나", mono && cover, amts.length + "개 금액 × " + D0.items.length + "개 항목");
      const b1 = clone(D0); b1.items[0].limits = [10, 5, 100];
      const b2 = clone(D0); b2.items[0].limits = [1, 10, r0.board];
      const b3 = clone(D0); b3.items[8].limits = [0, 0, 1];
      const b4 = clone(D0); b4.items[7].limits = [0, 0, 50];
      const b5 = clone(b4); b5.delegateBond = true;
      const kinds = (x, i) => Doa.run(x).items[i].issues.map((z) => z.kind);
      add("위임전결", "꼬인 구간, 부의 기준 이상 대표이사 한도, 398조·469조 위반을 각각 잡아내고, 정관 위임 근거가 있으면 사채 대표이사 위임은 허용한다",
        kinds(b1, 0).indexOf("order") >= 0 && kinds(b2, 0).indexOf("board") >= 0 && kinds(b3, 8).indexOf("law") >= 0 && kinds(b4, 7).indexOf("law") >= 0 && kinds(b5, 7).length === 0, "");
    }

    /* ---------- 13주 자금수지 ---------- */
    if (Cash) {
      const x = clone(Cash.DEFAULTS);
      const base = Cash.forecast(x);
      add("자금수지", "기초현금 + 모든 입출금 = 기말현금", Math.abs(base.check) < 1e-9, "차이 " + fmt(base.check));
      const weekly = base.weeks.every((w) => near(w.open + w.net, w.close));
      add("자금수지", "주차마다 기초 + 순현금흐름 = 기말", weekly, base.weeks.length + "주");

      const pay = base.events.find((e) => e.memo === "2026-12 급여");
      const wh = base.events.find((e) => e.memo === "2027-01 원천세·4대보험");
      const col = base.events.find((e) => e.memo === "2026-11 매출 회수");
      add("자금수지", "영업일 규칙: 성탄절 급여는 전날, 일요일 원천세는 다음 날, 일요일 말일 회수는 직전 금요일",
        pay && pay.date === "2026-12-24" && wh && wh.date === "2027-01-11" && col && col.date === "2027-01-29",
        (pay && pay.date) + " · " + (wh && wh.date) + " · " + (col && col.date));

      const st = clone(x); st.stress = { salesDrop: 10, delayWeeks: 2, capexPull: 0 };
      const s = Cash.forecast(st);
      const floorOk = s.daily.every((d) => !Cash.isBiz(d.t) || d.cash >= st.minCash - 1e-9 || d.drawn >= st.rcf.limit - 1e-9);
      add("자금수지", "한도대출을 켜면 영업일 마감 잔액이 최소 보유현금 밑으로 가지 않는다 (한도 안에서)", floorOk && Math.abs(s.check) < 1e-9, "스트레스 최저 " + s.lowDay.pre.toFixed(1) + "억원 → 인출 후 " + st.minCash + "억원 유지");

      const z = clone(x); z.stress = { salesDrop: 0, delayWeeks: 0, capexPull: 0 };
      add("자금수지", "스트레스를 0으로 두면 기본 결과와 같다", near(Cash.forecast(z).close, base.close), base.close.toFixed(2) + "억원");
    }
    /* ---------- 통계 모듈: 알려진 값과 대조 ---------- */
    if (Stats) {
      const S = Stats;
      add("통계", "정규분포: Φ(1.96) = 0.975002, Φ⁻¹(0.975) = 1.959964", Math.abs(S.normCdf(1.96) - 0.9750021) < 1e-6 && Math.abs(S.normInv(0.975) - 1.959964) < 1e-6,
        S.normCdf(1.96).toFixed(7) + " · " + S.normInv(0.975).toFixed(6));
      add("통계", "t·카이제곱·F 분포 임계값이 통계표와 같다 (t₀.₉₇₅,₂₀ = 2.086, χ²₀.₉₅,₁ = 3.841, F₀.₉₅,₁,₂₀ = 4.351)",
        Math.abs(S.tInv(0.975, 20) - 2.085963) < 1e-4 && Math.abs(S.chi2Sf(3.841459, 1) - 0.05) < 1e-4 && Math.abs(S.fSf(4.351244, 1, 20) - 0.05) < 1e-4,
        "t " + S.tInv(0.975, 20).toFixed(4) + " · χ² p " + S.chi2Sf(3.841459, 1).toFixed(4) + " · F p " + S.fSf(4.351244, 1, 20).toFixed(4));
      const xs = [1, 2, 3, 4, 5, 6, 7, 8], exact = S.linreg(xs, xs.map((v) => 2 + 3 * v)), noisy = S.linreg(xs, [3, 9, 7, 15, 16, 21, 22, 27]);
      add("통계", "회귀: 직선 위의 점은 절편·기울기를 그대로 찾고(R² = 1), 잔차의 합은 0", near(exact.a, 2, 1e-12) && near(exact.b, 3, 1e-12) && near(exact.r2, 1, 1e-12) && Math.abs(Fin.sum(noisy.resid)) < 1e-9,
        "기울기 " + noisy.b.toFixed(4) + ", R² " + noisy.r2.toFixed(4));
      const av = S.anova([[1, 2, 3], [4, 5, 6], [7, 8, 9]]);
      add("통계", "분산분석: 손으로 푼 예제와 같다 (F = 27, η² = 0.9)", near(av.f, 27, 1e-12) && near(av.eta2, 0.9, 1e-12) && av.p < 0.002, "F " + av.f.toFixed(2) + ", p " + av.p.toFixed(5));
      const g = S.gini([0, 0, 0, 1]), h = S.hhi([1, 1, 1, 1]), q = S.quantile([1, 2, 3, 4], 0.25);
      add("통계", "지니계수·HHI·사분위수 기준값 (한 명이 전부 = 0.75, 넷이 같으면 HHI 0.25, PERCENTILE.INC)", near(g, 0.75) && near(h, 0.25) && q === Fin.quantile([1, 2, 3, 4], 0.25), "Gini " + g + " · HHI " + h);
      const r1 = S.rng(7), r2 = S.rng(7), a1 = [], a2 = [];
      for (let i = 0; i < 20000; i++) { a1.push(r1.normal()); a2.push(r2.normal()); }
      const same = a1.every((v, i) => v === a2[i]), m = S.mean(a1), sd = S.sd(a1);
      add("통계", "난수: 같은 시드면 같은 수열, 정규난수 2만 개의 평균 ≈ 0·표준편차 ≈ 1", same && Math.abs(m) < 0.03 && Math.abs(sd - 1) < 0.03, "평균 " + m.toFixed(4) + ", 표준편차 " + sd.toFixed(4));
    }

    /* ---------- 월 손익 보고: 추세와 계획 편향 ---------- */
    if (Pl && Stats) {
      const rows = Pl.sample(), T = Pl.trend(rows, "전사", "rev", 9, { seasonal: true });
      const resSum = Fin.sum(T.pts.map((p) => p.res)), zOk = T.pts.every((p) => near(p.z * T.sigma, p.res, 1e-9));
      add("손익보고", "추세선 잔차의 합 = 0, 각 달의 z × 표준편차 = 잔차", T.ok && Math.abs(resSum) < 1e-6 && zOk, T.pts.length + "개월, 잔차 합 " + fmt(resSum));
      const band = T.ahead.every((f) => f.lo < f.v && f.v < f.hi && near(f.v - f.lo, f.hi - f.v, 1e-9));
      add("손익보고", "추세 예측의 ±1σ 구간은 추정치를 가운데 둔 대칭 구간", T.ahead.length > 0 && band, T.ahead.length + "개월 앞");
      const B = Pl.planBias(rows, "전사", 9, "rev"), rates = B.months.map((r) => r.rate);
      const tHand = (Stats.mean(rates) - 1) / (Stats.sd(rates) / Math.sqrt(rates.length));
      add("손익보고", "계획 편향 t값 = (평균 달성률 − 1) ÷ (표준편차 ÷ √n)", B.ok && near(B.t, tHand, 1e-9), "평균 달성률 " + (B.mean * 100).toFixed(1) + "%, t " + B.t.toFixed(2));
    }

    /* ---------- 성과평가: 분포·평가자 보정 ---------- */
    if (Mbo && Stats) {
      const x = clone(Mbo.DEFAULTS), teams = Mbo.sampleTeams(), r = Mbo.distribution(teams, x.grades, x.pool);
      const cnt = (o) => Fin.sum(Object.keys(o).map((k) => o[k]));
      add("성과평가", "등급 인원의 합 = 팀 수 (보정 전·후), 기대 인원의 합 = 팀 수", cnt(r.grades0) === r.n && cnt(r.grades1) === r.n && near(Fin.sum(r.fit.exp), r.n), r.n + "팀");
      add("성과평가", "보정 전·후 모두 인센티브 합계 = 총액", near(Fin.sum(r.alloc0), x.pool) && near(Fin.sum(r.alloc1), x.pool), x.pool + "억원");
      const raterOk = r.byRater.keys.every((k) => {
        const v = r.adj.filter((_, i) => teams[i].rater === k);
        return near(Stats.mean(v), r.d.mean, 1e-9) && near(Stats.sd(v), r.d.sd, 1e-9);
      });
      add("성과평가", "평가자 보정 뒤 모든 평가자의 평균·표준편차가 전체와 같아진다", near(Stats.mean(r.adj), r.d.mean, 1e-9) && raterOk, "평균 " + r.d.mean.toFixed(2) + ", 표준편차 " + r.d.sd.toFixed(2));
    }

    /* ---------- 13주 자금수지: 몬테카를로 ---------- */
    if (Cash && Stats) {
      const x = clone(Cash.DEFAULTS);
      const z = Cash.simulate(x, { salesSd: 0, p1: 0, p2: 0, n: 20 });
      const base = Cash.forecast(Object.assign({}, x, { rcf: Object.assign({}, x.rcf, { auto: false }) }));
      const baseMin = Math.min.apply(null, base.daily.map((d) => d.cash));
      add("자금수지", "변동성 0이면 모든 시뮬레이션 경로가 기본 계획과 같다", Math.abs(z.p5 - baseMin) < 1e-9 && z.minSd < 1e-9, "최저 현금 " + baseMin.toFixed(1) + "억원");
      const s1 = Cash.simulate(x, { n: 300 }), s2 = Cash.simulate(x, { n: 300 });
      add("자금수지", "확률 순서(지급불능 ≤ 한도 소진 ≤ 한도 필요)와 같은 시드의 재현성", s1.insolv.p <= s1.short.p && s1.short.p <= s1.need.p && s1.need.p === s2.need.p && s1.p5 === s2.p5,
        "300회, 한도 필요 " + (s1.need.p * 100).toFixed(1) + "%");
    }

    /* ---------- 적정 부채와 파산 위험 ---------- */
    if (Capital && Stats) {
      const x = clone(Capital.DEFAULTS), a = Capital.analyze(x), c = a.capacity, t = a.tradeoff;
      const cd = Cash ? Cash.DEFAULTS : null;
      add("적정부채", "13주 자금수지와 같은 가상 회사 (차입금·현금·한도·EBITDA 일치, 연 이자 차이 1억원 이내)",
        !cd || (x.debt === cd.cov.debt0 && x.cash === cd.opening && x.rcf === cd.rcf.limit && x.minCash === cd.minCash && x.ebitdaHist[x.ebitdaHist.length - 1] === cd.cov.ebitda && Math.abs(a.current.interest - cd.cov.intLtm) < 1),
        "이자 " + a.current.interest.toFixed(1) + " vs " + (cd ? cd.cov.intLtm : "-") + "억원");
      add("적정부채", "상환 부족 확률 = Φ((상환 필요액 − 평균 EBITDA) ÷ 표준편차)", near(a.current.pdShort, Stats.normCdf((a.current.need - a.base.mu) / a.base.sd), 1e-12), (a.current.pdShort * 100).toFixed(2) + "%");
      const atCap = Capital.cashPd(c.cap, x), P = x.policy;
      const edge = { lev: (c.cap - x.cash) / a.base.mu - P.maxLev, icr: atCap.icr - P.minIcr, dscr: atCap.dscr - P.minDscr, pd: atCap.pdShort * 100 - P.maxPd }[c.bind];
      add("적정부채", "부채 한도 = 네 기준 중 가장 작은 값이고, 그 점에서 먼저 걸리는 기준이 정확히 경계", near(c.cap, Math.min.apply(null, c.items.map((i) => i.v))) && Math.abs(edge) < 1e-6,
        c.cap.toFixed(0) + "억원, 기준 " + c.bind);
      add("적정부채", "가치 극대 부채의 기업가치 ≥ 곡선의 모든 점, 부채 0이면 기업가치 = 무부채 가치", t.pts.every((p) => p.value <= t.opt.value + 1e-9) && near(Capital.valueAt(0, x).value, t.vu),
        t.opt.D.toFixed(0) + "억원");
      const mono = t.pts.every((p, i) => i === 0 || (p.merton >= t.pts[i - 1].merton - 1e-15 && p.rate >= t.pts[i - 1].rate - 1e-15));
      const shieldOk = t.pts.every((p) => p.shield <= x.tax / 100 * p.D + 1e-9);
      add("적정부채", "부채가 늘면 머튼 부도확률과 차입금리가 오르고, 절세효과는 법인세율 × 부채를 넘지 않는다", mono && shieldOk, t.pts.length + "점");
      const z = Capital.altman({ ta: 100, ca: 50, cl: 30, re: 20, sales: 150, te: 40, tl: 60, ebit: 10 });
      const hand = 0.717 * 0.2 + 0.847 * 0.2 + 3.107 * 0.1 + 0.420 * (40 / 60) + 0.998 * 1.5;
      add("적정부채", "Altman Z′ = 0.717·X1 + 0.847·X2 + 3.107·X3 + 0.420·X4 + 0.998·X5 (손 계산 예제)", near(z.z, hand, 1e-12) && z.zone === "grey", "Z′ " + z.z.toFixed(4));
    }
    /* ---------- 통계 모듈 2: 행렬·다중회귀·검정 ---------- */
    if (Stats) {
      const S = Stats, R = [[1, 0.4, 0.2], [0.4, 1, -0.3], [0.2, -0.3, 1]], L = S.cholesky(R);
      const llt = R.every((row, i) => row.every((v, j) => Math.abs(L[i].reduce((a, l, k) => a + l * L[j][k], 0) - v) < 1e-12));
      const x = S.solve([[2, 1, 0], [1, 3, 1], [0, 1, 4]], [3, 7, 13]);
      add("통계", "촐레스키 L·Lᵀ = 상관행렬, 모순된 상관(양의 정부호 아님)은 거부, 연립방정식 해가 정확", llt && S.cholesky([[1, 0.9, -0.9], [0.9, 1, 0.9], [-0.9, 0.9, 1]]) === null && near(x[0], 1, 1e-12) && near(x[1], 1, 1e-12) && near(x[2], 3, 1e-12), "x = " + x.map((v) => v.toFixed(3)).join(", "));
      const X = [[1, 2], [2, 1], [3, 4], [4, 3], [5, 6], [6, 5], [7, 8]], m = S.mlr(X, X.map((r) => 1 + 2 * r[0] + 3 * r[1]));
      add("통계", "다중회귀: 정확한 식 y = 1 + 2x₁ + 3x₂를 그대로 찾는다", near(m.b[0], 1, 1e-9) && near(m.b[1], 2, 1e-9) && near(m.b[2], 3, 1e-9) && near(m.r2, 1, 1e-12), m.b.map((v) => v.toFixed(4)).join(", "));
      const tp = S.twoProp(50, 1000, 30, 1000), a1 = 50, b1 = 950, a2 = 30, b2 = 970, N = 2000, chi = N * Math.pow(a1 * b2 - b1 * a2, 2) / ((a1 + b1) * (a2 + b2) * (a1 + a2) * (b1 + b2));
      const w = S.welch([1, 2, 3, 4, 5], [3, 4, 5, 6, 7, 8]);
      add("통계", "두 비율 z² = 2×2 카이제곱, 웰치 t검정 손 계산(t = 2.402, df = 8.99)", near(tp.z * tp.z, chi, 1e-9) && Math.abs(w.t - 2.4019) < 1e-4 && Math.abs(w.df - 8.9894) < 1e-3, "z² " + (tp.z * tp.z).toFixed(4) + " · χ² " + chi.toFixed(4));
      const r = S.rng(11), tri = []; for (let i = 0; i < 40000; i++) tri.push(S.triInv(r.u(), 1, 2, 6));
      add("통계", "삼각분포 역함수로 뽑은 표본의 평균·분산 ≈ 공식 (평균 3, 분산 1.1667)", Math.abs(S.mean(tri) - S.triMean(1, 2, 6)) < 0.02 && Math.abs(S.variance(tri) - S.triVar(1, 2, 6)) < 0.03, "평균 " + S.mean(tri).toFixed(4) + ", 분산 " + S.variance(tri).toFixed(4));
    }

    /* ---------- 사업계획 달성 확률 ---------- */
    if (PlanRisk && Stats) {
      const x = clone(PlanRisk.DEFAULTS), pl = PlanRisk.planPnl(x), s = PlanRisk.simulate(x, { n: 3000 });
      add("사업계획", "매출 − 원재료비 − 가공비 − 고정비 = 영업이익, 변동성 0이면 모든 경로 = 계획", near(pl.rev - pl.mat - pl.conv - pl.fc, pl.op) && (() => { const z = clone(x); PlanRisk.KEYS.forEach((k) => { z.drivers[k].sd = 0; }); const q = PlanRisk.simulate(z, { n: 30 }); return q.sd < 1e-9 && near(q.mean, pl.op); })(), "계획 영업이익 " + pl.op.toFixed(2) + "억원");
      add("사업계획", "변동 기여도(오일러 배분) 합계 = 100%", near(Fin.sum(s.contrib.map((c) => c.share)), 1, 1e-9), s.contrib.map((c) => c.key + " " + (c.share * 100).toFixed(1) + "%").join(", "));
      const corrOk = x.corr.every((row, i) => row.every((v, j) => Math.abs(s.realized[i][j] - v) < 0.06));
      const s2 = PlanRisk.simulate(x, { n: 3000 });
      add("사업계획", "뽑힌 난수의 상관 ≈ 입력 상관(±0.06), 같은 시드면 같은 결과", corrOk && s2.pAch === s.pAch && s2.p5 === s.p5, "달성 확률 " + (s.pAch * 100).toFixed(1) + "%");
      const bad = clone(x); bad.corr[0][1] = bad.corr[1][0] = 0.95; bad.corr[1][3] = bad.corr[3][1] = 0.95; bad.corr[0][3] = bad.corr[3][0] = -0.95;
      add("사업계획", "서로 모순된 상관행렬은 계산하지 않고 알린다", PlanRisk.simulate(bad, { n: 10 }).ok === false, "");
    }

    /* ---------- 비용예산 증액 우선순위 ---------- */
    if (Budget && Stats) {
      const x = clone(Budget.DEFAULTS), a = Budget.analyze(x), bf = Budget.brute(a.E, x.budget);
      add("예산배분", "정수계획(동적계획법) 최적값 = 2ⁿ개 조합을 모두 따진 최적값", near(a.opt.value, bf.value, 1e-9), x.items.length + "건, 2^" + x.items.length + " = " + Math.pow(2, x.items.length) + "개 조합, " + a.opt.value.toFixed(4) + "억원");
      add("예산배분", "최적 ≥ 효율 순 채우기 ≥ 일률 삭감, 승인액 ≤ 한도, 필수 요청 포함", a.opt.value >= a.greedy.value - 1e-9 && a.greedy.value >= a.proRata.value - 1e-9 && a.used <= x.budget + 1e-9 && a.E.every((e) => !e.it.must || a.opt.sel.indexOf(e.i) >= 0), a.opt.value.toFixed(2) + " ≥ " + a.greedy.value.toFixed(2) + " ≥ " + a.proRata.value.toFixed(2));
      const fv = a.frontier.filter((f) => f.v !== null), mono = fv.every((f, i) => i === 0 || f.v >= fv[i - 1].v - 1e-12);
      add("예산배분", "효율적 경계는 예산이 늘수록 줄지 않는다", mono, fv.length + "개 예산 수준");
      const big = clone(x); big.budget = 1e9; const ab = Budget.analyze(big), allUnits = ab.E.reduce((t, e) => t + e.units, 0);
      add("예산배분", "한도를 아주 크게 넣어도 계산 표가 후보 합계 크기에서 멈추고, 모든 효과가 있는 요청을 승인한다", ab.opt.dp.length <= allUnits + 1 && ab.opt.sel.length === ab.E.filter((e) => e.it.must || e.ce > 0).length, "표 " + ab.opt.dp.length + "칸");
      const rnd = rng(77); let allOk = true;
      for (let t = 0; t < 40; t++) {
        const y = clone(x); y.items = y.items.slice(0, 10).map((it) => Object.assign(it, { cost: Math.round((0.5 + rnd() * 5) * 10) / 10, mode: rnd() * 6, lo: 0, hi: 8, p: 30 + rnd() * 70, must: false })); y.budget = 5 + rnd() * 20; y.riskAversion = rnd() * 0.3;
        const b = Budget.analyze(y), bb = Budget.brute(b.E, y.budget); if (!near(b.opt.value, bb.value, 1e-9)) allOk = false;
      }
      add("예산배분", "무작위 요청 묶음 40가지(위험회피 포함)에서도 동적계획법 = 전수 조사", allOk, "");
      const s = Budget.simulate(a.E, a.opt.sel, { n: 8000 });
      add("예산배분", "몬테카를로 평균 ≈ 기대 순효과 합 (3 표준오차 이내)", Math.abs(s.mean - s.ev) <= 3 * s.sdA / Math.sqrt(s.n), s.mean.toFixed(3) + " vs " + s.ev.toFixed(3));
    }

    /* ---------- 원가 행태와 불량 관리도 ---------- */
    if (Costs && Stats) {
      const rows = Costs.sample(), m = Costs.costModel(rows), pc = Costs.pChart(rows), ba = Costs.beforeAfter(rows);
      add("원가관리", "회귀 잔차의 합 = 0, 더미 회귀 계수 = 증설 전·후 따로 회귀한 계수", Math.abs(Fin.sum(m.ols.resid)) < 1e-8 && near(m.dummy.b[0], m.pre.a, 1e-7) && near(m.dummy.b[1], m.pre.b, 1e-9) && near(m.dummy.b[0] + m.dummy.b[2], m.post.a, 1e-7) && near(m.dummy.b[1] + m.dummy.b[3], m.post.b, 1e-9), "증설 후 고정비 " + m.post.a.toFixed(2) + "억원");
      add("원가관리", "Chow 검정이 넣어 둔 구조변화(2025-07 증설)를 잡는다 (p < 0.01)", m.chow.p < 0.01, "F " + m.chow.f.toFixed(2) + ", p " + m.chow.p.toExponential(1));
      const spike = pc.pts.find((q) => q.ym === "2024-09"), drift = pc.pts.filter((q) => q.ym >= "2025-02" && q.ym <= "2025-07");
      const ewDrift = pc.ewma.filter((q) => q.ym >= "2025-02" && q.ym <= "2025-07").some((q) => q.out);
      add("원가관리", "관리도: 일시 급등은 3σ 규칙으로, 3σ 안의 서서히 나빠짐은 넬슨 규칙·EWMA로 잡는다", spike.rules.indexOf(1) >= 0 && drift.every((q) => Math.abs(q.z) < 3) && drift.some((q) => q.rules.length > 0) && ewDrift, "급등 z " + spike.z.toFixed(2));
      const a1 = ba.before.def, b1 = ba.before.n - a1, a2 = ba.after.def, b2 = ba.after.n - a2, N = a1 + b1 + a2 + b2, chi = N * Math.pow(a1 * b2 - b1 * a2, 2) / ((a1 + b1) * (a2 + b2) * (a1 + a2) * (b1 + b2));
      add("원가관리", "정비 효과: 두 비율 z² = 2×2 카이제곱, 신뢰구간이 차이를 포함", near(ba.test.z * ba.test.z, chi, 1e-9) && ba.test.lo < ba.test.diff && ba.test.diff < ba.test.hi, "불량률 " + (ba.test.p1 * 100).toFixed(2) + "% → " + (ba.test.p2 * 100).toFixed(2) + "%");
      const back = Costs.parse(Costs.toCsv(rows));
      add("원가관리", "표로 내보냈다가 다시 읽어도 같은 결과", back.errors.length === 0 && near(Costs.costModel(back.rows).post.a, m.post.a, 1e-9), back.rows.length + "개월");
    }

    if (Post) {
      const p = Object.assign({}, Post.PLAN_DEFAULTS), a = Post.sampleActual(p, 2), pp = Post.planPath(p), nv = (x) => Post.run(p, Post.actualPath(p, x)).npv;
      const plan = Post.run(p, pp).npv, yb = a.util.reduce((s, u, t) => s + Math.log(u / 100 / pp.util[t]), 0) / a.k, w = Math.log(a.fUtil / p.util) / yb;
      const back = nv(Object.assign({}, a, { fUtil: p.util, fCr: p.cr, fUvc: p.uvc, fFixed: p.fixed })), uNeed = a.fUtil + (plan - nv(a)) / (nv(Object.assign({}, a, { fUtil: a.fUtil + 1 })) - nv(a));
      add("투자 사후관리", "숨은 신뢰도 w로 가동률을 되살리면 재추정과 같은 NPV, 정상 가동률은 NPV에 선형이라 기울기로 푼 회복 가동률에서 승인 NPV", near(nv(Object.assign({}, a, { fUtil: p.util * Math.exp(w * yb) })), nv(a), 1e-9) && near(nv(Object.assign({}, a, { fUtil: uNeed })), plan, 1e-9) && near((back - plan) + (nv(a) - back), nv(a) - plan, 1e-12), "w " + w.toFixed(3) + " · 회복 가동률 " + uNeed.toFixed(2) + "%");
    }
    if (Asset) {
      const p = Asset.IMP, C = Asset.impairment(p).carrying, V = (o) => Asset.viu(Object.assign({}, p, o)).value, h = 1e-4;
      const solve = (f, lo, hi) => { for (let i = 0; i < 90; i++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; } return (lo + hi) / 2; };
      const J = solve((x) => V({ r: p.r + x, gT: p.gT - x }) - C, 0, 10), be = Asset.impairment(p).beR;
      const rb = (g) => solve((r) => V({ r: r, gT: g }) - C, g + 0.3, 60), dg = 0.01, slNum = (rb(p.gT + dg) - rb(p.gT - dg)) / (2 * dg);
      const at = (g) => { const r = rb(g), vr = (V({ r: r + h, gT: g }) - V({ r: r - h, gT: g })) / (2 * h), vg = (V({ r: r, gT: g + h }) - V({ r: r, gT: g - h })) / (2 * h); return -vg / vr; };
      const w = Asset.WC, wc = Asset.wc(w), ic1 = w.ic - wc.release;
      add("자산 손상·운전자본", "할인율·영구성장률이 함께 나빠질 때의 거리 < 할인율만의 거리, 경계 기울기(음함수 정리) = 수치로 그린 경계의 기울기, FCF = IC(ROIC − g)에서 외부 조달 차이 = g × 풀린 현금", J < be - p.r && Math.abs(at(p.gT) - slNum) < 1e-4 && near((ic1 - w.ic) * w.growth / 100, -wc.release * w.growth / 100, 1e-9), "함께 " + J.toFixed(2) + "%p · 할인율만 " + (be - p.r).toFixed(2) + "%p · 경계 기울기 " + slNum.toFixed(3));
    }
    if (ExpertMath && Stats) {
      const XM = ExpertMath, e2 = XM.expMaxNormal(2), e3 = XM.expMaxNormal(3), sg = 0.25, F = 100 * Math.exp(sg * sg / 2), mu = Math.log(F) - sg * sg / 2;
      let num = 0; const h = 0.0005; for (let z = -9; z <= 9; z += h) num += Math.max(Math.exp(mu + sg * z) - 120, 0) * Stats.normPdf(z) * h;
      add("M&A 절차", "정규 최댓값의 기댓값 e₂ = 1/√π, e₃ = 3/(2√π), 로그정규 콜의 닫힌 식 = 수치 적분", near(e2, 1 / Math.sqrt(Math.PI), 1e-6) && near(e3, 1.5 / Math.sqrt(Math.PI), 1e-6) && near(XM.lognormCall(F, sg, 120), num, 1e-4), "e₂ " + e2.toFixed(6) + " · e₃ " + e3.toFixed(6) + " · 콜 " + num.toFixed(4));
    }
    if (ExpertMath && MA && Stats) {
      const q = Stats.rng(1), Xs = [], Y = []; for (let i = 0; i < 20000; i++) { const a = [q.u(), q.u()]; Xs.push(a); Y.push(a[0] + 2 * a[1]); }
      const so = ExpertMath.sobolFirst(Xs, Y, 40), x = MA.DEFAULTS, pr = MA.project(x), r = MA.wacc(x.wacc, x.tax).wacc, last = pr.rows[pr.rows.length - 1];
      const y = JSON.parse(JSON.stringify(x)); y.tv.ronic = r * 100;
      const flat = [0.01, 0.02, 0.03].every((g) => near(MA.terminal(y, pr, r, "gordon", g, 7), last.nopat * (1 + g) / r, 1e-9));
      add("M&A 가치평가", "소볼 1차 지수: Y = X₁ + 2X₂(균등)이면 1/5 · 4/5, 영구가치는 RONIC = WACC일 때 NOPAT(N+1) ÷ WACC(재투자가 성장의 가치를 정확히 상쇄)", Math.abs(so.S[0] - 0.2) < 0.01 && Math.abs(so.S[1] - 0.8) < 0.01 && flat, "S " + so.S.map((v) => v.toFixed(3)).join(" · "));
    }
    if (Holdco) {
      const L = Holdco.PRESETS.lg, h = L.holdco, n = Holdco.nav(h, L.subs), out = h.shares - h.treasury, i = 3, V = n.parts[i].value;
      const sl = Holdco.sale(h, L.subs, { idx: i, part: 100, premium: 0, repay: false }), C = sl.cash, d = n.discount, leak = 1 - C / V;
      const buy = (n.nav - V) / (out - C * 1e4 / h.price) * 1e4, ratio = (1 - V / n.nav) / (1 - C / ((1 - d) * n.nav));
      const dBe = leak, buyBe = (1 - V / n.nav) / (1 - C / ((1 - dBe) * n.nav));
      add("지주사 NAV", "자회사 지분 매각 엔진의 세후 현금 = V − t(V − B), 자사주 매입 후 주당 NAV = 닫힌 식, 할인율 = 누수율이면 주당 NAV 불변", near(C, V - h.tax / 100 * (V - L.subs[i].book), 1e-9) && near(sl.after.nav, n.nav - (V - C), 1e-9) && near(buy / n.perShare, ratio, 1e-12) && near(buyBe, 1, 1e-12), "누수율 " + (leak * 100).toFixed(2) + "% · 매입 후 " + Math.round(buy).toLocaleString() + "원");
    }
    if (Fx && Stats) {
      const m = Fx.DEFAULTS.mkt, d = Fx.DEFAULTS.deal, s = Fx.dealSetup(m, d), t = d.months / 12, sg = m.vol / 100, p = 0.8, N = d.usd;
      const varS = s.F * s.F * (Math.exp(sg * sg * t) - 1), V = (h) => N * N * varS * (p - 2 * p * h + h * h) / 1e4;
      /* 엔진의 종결·무산 부담으로 직접 계산한 분산(환율 분포는 수치 적분) */
      const at = (h, ST) => { const y = Fx.dealAt(m, Object.assign({}, d, { ratio: h * 100 }), ST); return { c: y.close.fwd - Fx.eok(N, s.F), f: y.fail.fwd }; };
      const varEng = (h) => { let e1 = 0, e2 = 0; const dz = 0.001; for (let z = -8; z <= 8; z += dz) { const ST = s.F * Math.exp(sg * Math.sqrt(t) * z - sg * sg * t / 2), w = Stats.normPdf(z) * dz, a = at(h, ST); e1 += w * (p * a.c + (1 - p) * a.f); e2 += w * (p * a.c * a.c + (1 - p) * a.f * a.f); } return e2 - e1 * e1; };
      const hs = [0, 0.5, 0.8, 1], ok = hs.every((h) => Math.abs(varEng(h) - V(h)) < 1e-3 * V(0));
      add("환리스크 헤지", "무산 가능한 인수대금: 엔진의 종결·무산 부담으로 잰 분산 = N²σ²(p − 2ph + h²), 최소분산 비율 h* = p", ok && V(p) < V(p - 0.05) && V(p) < V(p + 0.05), "p 0.8 · 표준편차 " + Math.sqrt(V(p)).toFixed(1) + "억");
    }
    /* ---------- 설비투자 확률 분석 ---------- */
    if (CapexMc && Stats) {
      const p = clone(CapexMc.P0), base = CapexMc.project(p, {}).npv;
      add("설비투자 확률", "단계별 일반화 모형의 기본 NPV = 설비투자 키트 기준 구현(legacyNpv)", near(base, legacyNpv(p), 1e-9), base.toFixed(4) + "억원");
      const one = CapexMc.staged(p, {}, Object.assign({}, CapexMc.STAGE, { share1: 100 })).res.npv;
      const z = CapexMc.simulate(p, { sdU: 0, sdA: 0, sdV: 0, sdF: 0, capexLo: 0, capexHi: 0, n: 20 }, { obs: 0 });
      add("설비투자 확률", "1단계 100%면 단계 투자 = 일괄 투자, 흔들림 0이면 모든 경로 = 기본 NPV", near(one, base, 1e-9) && z.full.sd < 1e-9 && near(z.full.mean, base, 1e-9), "");
      const sw = CapexMc.sweep(p, {}, {}, [0, 15, 30]);
      add("설비투자 확률", "수요 불확실성이 클수록 단계 투자의 옵션가치가 커진다(0% → 15% → 30%)", sw[0].option < sw[1].option && sw[1].option < sw[2].option && sw[0].option < 0 && sw[2].option > 0, sw.map((r) => r.sd + "%: " + r.option.toFixed(1)).join(", "));
      const en = CapexMc.expectedNpv(p, {}), en0 = CapexMc.expectedNpv(p, { sdU: 0, capexLo: 0, capexHi: 0 }), rr = Stats.rng(11), lnN = (sg, z) => Math.exp(sg * z - sg * sg / 2), mv = [];
      for (let i = 0; i < 40000; i++) { const z1 = rr.normal(), z2 = 0.5 * z1 + Math.sqrt(0.75) * rr.normal(); mv.push(CapexMc.project(p, { util: lnN(0.15, z1), asp: lnN(0.06, z2), uvc: lnN(0.05, rr.normal()), fixed: lnN(0.05, rr.normal()), capex: 1 + Stats.triInv(rr.u(), -5, 0, 25) / 100 }).npv); }
      const mse = Stats.sd(mv) / Math.sqrt(mv.length);
      add("설비투자 확률", "일괄 투자 기대 NPV의 닫힌 식(판매량 천장 = 로그정규 콜옵션) = 시뮬레이션 4만 번(3 표준오차 안), 흔들림 0이면 기본 NPV", Math.abs(Stats.mean(mv) - en.value) < 3 * mse && near(en0.value, base, 1e-9) && near(en.base + en.parts.capex + en.parts.cap + en.parts.corr, en.value, 1e-9), en.value.toFixed(2) + " 대 " + Stats.mean(mv).toFixed(2) + " ± " + mse.toFixed(2));
    }
    /* ---------- KPI 트리 ---------- */
    if (KpiTree) {
      const K = KpiTree, x = clone(K.LEAVES), a = K.analyze(x), sumSh = Fin.sum(K.KEYS.map((k) => a.shapley.by[k]));
      add("KPI 트리", "섀플리 기여의 합 = 실적 ROIC − 계획 ROIC, 계획과 같은 지표의 기여 = 0", near(sumSh, a.act.roic - a.plan.roic, 1e-9) && Math.abs(a.shapley.by.tax) < 1e-15, "ROIC " + a.plan.roic.toFixed(2) + "% → " + a.act.roic.toFixed(2) + "%");
      const c = a.plan;
      add("KPI 트리", "트리 항등식: 영업이익 = 매출 − 매출원가 − 판관비, 순운전자본 = 채권 + 재고 − 채무, ROIC = NOPAT ÷ 투하자본", near(c.op, c.rev - c.cogs - c.sga) && near(c.nwc, c.ar + c.inv - c.ap) && near(c.roic, c.nopat / c.ic * 100), "영업이익 " + c.op.toFixed(1) + "억원");
      /* 순열 평균 = 섀플리: 참가자 순서를 모두 따지는 정의와 같은지(무작위 순열 2,000개 평균이 오차 안) */
      const P = K.pick(x, "plan"), A = K.pick(x, "act"), keys = a.shapley.players, rnd = rng(31), acc = {}; keys.forEach((k) => { acc[k] = 0; });
      const N = 2000;
      for (let t = 0; t < N; t++) { const ord = keys.slice(); for (let i = ord.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const tmp = ord[i]; ord[i] = ord[j]; ord[j] = tmp; }
        const v = Object.assign({}, P); let prev = K.calc(v).roic; ord.forEach((k) => { v[k] = A[k]; const now = K.calc(v).roic; acc[k] += now - prev; prev = now; }); }
      const maxErr = Math.max.apply(null, keys.map((k) => Math.abs(acc[k] / N - a.shapley.by[k])));
      add("KPI 트리", "정확한 섀플리 값 = 무작위 순서 2,000개로 대입한 평균(오차 0.01%p 이내)", maxErr < 0.01, "최대 차이 " + maxErr.toFixed(4) + "%p");
      const y = clone(x); K.KEYS.forEach((k) => { y[k].act = y[k].plan; }); y.p.act = y.p.plan * 1.02;
      const b = K.analyze(y);
      add("KPI 트리", "한 지표만 바뀌면 그 지표가 차이를 모두 가져간다(단가 +2%)", near(b.shapley.by.p, b.act.roic - b.plan.roic, 1e-12), "+" + b.shapley.by.p.toFixed(3) + "%p");
    }

    /* ---------- 통계 기법 노트 ---------- */
    if (StatLab && Stats) {
      const L = StatLab, S = Stats, G = "통계 기법";
      add(G, "분위수는 엑셀 PERCENTILE.INC와 같은 선형보간: [1, 2, 3, 4]의 25% = 1.75", near(S.quantile([1, 2, 3, 4], 0.25), 1.75, 1e-12), "1.75");
      const ans = L.ANSCOMBE.map(L.summary2), okA = ans.every((a) => near(a.mx, 9, 1e-12) && near(a.my, 7.5, 0.01) && near(a.r, 0.816, 0.0015) && near(a.a, 3, 0.01) && near(a.b, 0.5, 0.001));
      add(G, "앤스컴 4종: x 평균 9, y 평균 7.50, 상관 0.816, 회귀식 y = 3.00 + 0.500x가 네 데이터 모두 같다", okA, "상관 " + ans.map((a) => a.r.toFixed(3)).join(" / "));
      const cov = L.ciDraws(10, 4000, 77).filter((v) => v.hit).length / 4000;
      add(G, "95% 신뢰구간을 4,000번 만들면 약 95%가 참값을 포함(±1.5%p)", Math.abs(cov - 0.95) < 0.015, (cov * 100).toFixed(1) + "%");
      add(G, "표본 크기 n = (1.96 × 12 ÷ 3)² 올림 = 62, 다중검정 20번의 우연 유의 확률 1 − 0.95²⁰ = 64.2%", L.sampleSize(12, 3) === 62 && near(L.familywise(20), 0.6415, 1e-4), "62개 · " + (L.familywise(20) * 100).toFixed(1) + "%");
      const sp = L.simpson();
      add(G, "심슨의 역설 예시: A가 두 제품 모두 불량률이 낮은데 합계는 높고, 구성을 맞추면 다시 낮다", sp.A.X < sp.B.X && sp.A.Y < sp.B.Y && sp.A.total > sp.B.total && sp.A.std < sp.B.std, "합계 " + (sp.A.total * 100).toFixed(1) + "% vs " + (sp.B.total * 100).toFixed(1) + "%");
      const y = L.sales(), D = L.decompose(y); let idErr = 0; y.forEach((v, t) => { if (D.trend[t] !== null) idErr = Math.max(idErr, Math.abs(v - D.trend[t] - D.seasonal[t] - D.remainder[t])); });
      const sErr = Math.max.apply(null, D.index.map((v, m) => Math.abs(v - L.SEASON[m])));
      add(G, "시계열 분해: 원계열 = 추세 + 계절 + 불규칙, 계절 몫 합계 0, 심어 둔 계절 모양을 ±2억원 안에서 되찾음", idErr < 1e-9 && Math.abs(S.sum(D.index)) < 1e-9 && sErr < 2, "최대 차이 " + sErr.toFixed(2));
      const vr = [[0.5, 0.2, 6], [0.8, 0.1, 6], [0.3, 0.4, 4]].map((q) => { const B = q[0] * q[1], an = 1 + (q[2] - 1) * (q[0] * q[0] + q[0] * B * q[2] + B * B * q[2] * (2 * q[2] - 1) / 6); return L.holtSimVar(q[0], q[1], 1, q[2], 30000, 5) / an; });
      add(G, "홀트 예측분산 공식(ETS(A,A,N)) = 같은 모형으로 3만 번 굴린 분산(±3%)", vr.every((r) => Math.abs(r - 1) < 0.03), "비율 " + vr.map((r) => r.toFixed(3)).join(" / "));
      const my = L.material(), hb = L.holtFit(my, 6), others = [[0.3, 0.1], [0.6, 0.3], [0.9, 0.02]].map((q) => L.holt(my, q[0], q[1], 6).sse);
      add(G, "지수평활 모수 선택: 고른 값의 오차제곱합이 다른 조합보다 작거나 같다", others.every((v) => hb.sse <= v + 1e-9), "α " + hb.alpha + " · β " + hb.beta);
      const M = L.MC, tm = (a) => S.triMean(a[0], a[1], a[2]), an = tm(M.Q) * (tm(M.P) - tm(M.V)) / 10 - tm(M.FC), m0 = L.mcRun(0, 20000, 11);
      add(G, "몬테카를로(상관 0) 평균 = 해석적 기댓값(표준오차 3배 안), 최빈값 계획 13억", Math.abs(m0.mean - an) < 3 * m0.sd / Math.sqrt(20000) && near(m0.base, 13, 1e-9), m0.mean.toFixed(2) + " vs " + an.toFixed(2));
      const tor = L.tornado();
      add(G, "토네이도: 움직임 폭이 큰 순서로 정렬, 기준점은 최빈값 계획", tor.every((d, i) => i === 0 || tor[i - 1].swing >= d.swing) && tor.every((d) => near(d.base, 13, 1e-9)), tor.map((d) => d.name).join(" > "));
      const B = L.bayes(0.3, 10, 8, 4, 0.9); let integ = 0; for (let i = 0; i < 4000; i++) integ += L.betaPdf((i + 0.5) / 4000, B.a, B.b) / 4000;
      add(G, "베이지안 갱신: 사후 평균 = (a + 수주) ÷ (a + b + 견적), 90% 구간 끝의 누적확률 5%·95%, 밀도 적분 = 1", near(B.postMean, 7 / 18, 1e-12) && near(S.ibeta(B.lo, B.a, B.b), 0.05, 1e-6) && near(S.ibeta(B.hi, B.a, B.b), 0.95, 1e-6) && near(integ, 1, 1e-3), "Beta(7, 11) · " + (B.postMean * 100).toFixed(1) + "%");
      const rp = L.repairs(), bm = L.bootstrap(rp, S.mean, 20000, 9), mu = S.mean(rp), seTh = Math.sqrt(S.mean(rp.map((v) => (v - mu) * (v - mu))) / rp.length);
      add(G, "부트스트랩 평균의 표준오차 = 이론값 √(Σ(x − x̄)² ÷ n) ÷ √n(±3%), 구간이 추정값을 포함", Math.abs(bm.se / seTh - 1) < 0.03 && bm.lo < mu && mu < bm.hi, bm.se.toFixed(3) + " vs " + seTh.toFixed(3));
      const cc = L.concentration(L.customers()), hh = S.sum(cc.rows.map((r) => r.share * r.share)) * 10000;
      add(G, "집중도: 누적 비중 끝 = 100%, HHI = 비중 제곱합 × 10,000, A등급이 80% 이상", near(cc.rows[cc.rows.length - 1].cum, 1, 1e-12) && near(cc.hhi, hh, 1e-9) && S.sum(cc.rows.filter((r) => r.cls === "A").map((r) => r.share)) >= 0.8 && cc.gini > 0 && cc.gini < 1, "지니 " + cc.gini.toFixed(3) + " · HHI " + Math.round(cc.hhi));
      const ac = L.accounts(), ks = [1, 2, 3, 4, 5, 6].map((k) => L.kmeans(ac, k, 7, 10)), k3 = ks[2];
      const fixed = k3.z.every((p, i) => { let bj = 0, bd = Infinity; k3.zc.forEach((cc2, j) => { const d = (p[0] - cc2[0]) ** 2 + (p[1] - cc2[1]) ** 2; if (d < bd) { bd = d; bj = j; } }); return bj === k3.labels[i]; });
      add(G, "k-평균: 모든 점이 가장 가까운 중심에 배정, 군집 수가 늘면 거리 합이 줄어듦", fixed && ks.every((m, i) => i === 0 || ks[i - 1].inertia >= m.inertia - 1e-9), "k=3 크기 " + k3.sizes.join("/"));
      const big = L.rttm(20000, 11);
      add(G, "평균으로의 회귀: 실력 분산 = 운 분산이면 이듬해 점수의 회귀 기울기 ≈ 0.5(±0.02)", Math.abs(big.slope - big.reliability) < 0.02, "기울기 " + big.slope.toFixed(3));
      const pw = L.power(), rb = L.regBands(pw.x, pw.y), mx0 = S.mean(pw.x), at = rb.at(mx0);
      add(G, "회귀: 예측구간은 늘 신뢰구간보다 넓고, 평균 x에서 예측구간 반폭 = t × s × √(1 + 1/n)", [40, 60, 80, 100].every((v) => rb.at(v).pi > rb.at(v).ci) && near(at.pi, rb.t * rb.se * Math.sqrt(1 + 1 / rb.n), 1e-9), "반폭 ±" + at.pi.toFixed(3));
    }

    /* ---------- 추정·가치 기법 노트 ---------- */
    if (ProLab && Stats) {
      const L = ProLab, S = Stats, G = "추정 기법";
      add(G, "가치동인 공식: ROIC = WACC이면 성장률이 몇이든 가치 = 이익 ÷ WACC, ROIC > WACC이면 성장할수록 가치가 커지고 반대면 줄어든다",
        [0, 0.02, 0.05].every((g) => near(L.valueDriver(100, g, 0.09, 0.09), 100 / 0.09, 1e-9)) && L.valueDriver(100, 0.05, 0.15, 0.09) > L.valueDriver(100, 0.02, 0.15, 0.09) && L.valueDriver(100, 0.05, 0.06, 0.09) < L.valueDriver(100, 0.02, 0.06, 0.09), (100 / 0.09).toFixed(1) + "억원");
      const v = L.twoStage(100, 0.08, 7, 0.15, 0.09, 0.02, 0.09).value, gi = L.impliedGrowth(v, 100, 7, 0.15, 0.09, 0.02, 0.09);
      add(G, "역DCF: 성장률 8%로 계산한 가치를 넣으면 요구 성장률이 다시 8%로 풀린다", near(gi, 0.08, 1e-8), (gi * 100).toFixed(4) + "%");
      const ts = L.twoStage(100, 0.02, 7, 0.09, 0.09, 0.02, 0.09).value;
      add(G, "2단계 모형이 한 줄 공식과 일치: 전 기간 성장률·ROIC가 같으면 가치 = 이익₁ × (1 − g ÷ ROIC) ÷ (WACC − g)", near(ts, L.valueDriver(102, 0.02, 0.09, 0.09), 1e-6), ts.toFixed(2));
      const fd = [0, 5, 12, 25].map((k) => L.fade(1000, 0.09, 0.09, 0.07, k).value), mono = [0, 5, 10, 20].map((k) => L.fade(1000, 0.18, 0.09, 0.05, k).multiple);
      add(G, "페이드: ROIC = WACC이면 기간·성장과 무관하게 가치 = 투하자본, ROIC가 높으면 기간이 길수록 배수가 커진다", fd.every((x) => near(x, 1000, 1e-6)) && mono.every((m, i) => i === 0 || m > mono[i - 1]) && near(mono[0], 1, 1e-12), mono.map((m) => m.toFixed(2)).join(" < "));
      add(G, "기준율 보정: 예측력 0이면 기준율, 1이면 내 예측 그대로", near(L.shrink(20, 5, 0), 5, 1e-12) && near(L.shrink(20, 5, 1), 20, 1e-12) && near(L.shrink(20, 5, 0.3), 9.5, 1e-12), "9.5");
      const ex = [1, 2, 4, 8, 16, 64].map((n) => ({ n: n, c: L.expCost(100, n, 0.8) })), ef = L.expFit(ex), noisy = L.expFit(L.expData());
      add(G, "경험곡선: 두 배마다 80%로 만든 자료에서 진척률 80%를 되찾고, 잡음 섞인 자료의 95% 구간이 심어 둔 82%를 포함", near(ef.lr, 0.8, 1e-9) && near(ex[1].c, 80, 1e-9) && near(ex[2].c, 64, 1e-9) && noisy.lrLo < 0.82 && 0.82 < noisy.lrHi, (noisy.lr * 100).toFixed(1) + "% (" + (noisy.lrLo * 100).toFixed(1) + "~" + (noisy.lrHi * 100).toFixed(1) + ")");
      const p = 0.03, q = 0.38, tp = L.bassPeak(p, q); let bt = 0, bv = 0, area = 0;
      for (let t = 0.01; t < 60; t += 0.01) { const f = L.bassf(t, p, q); area += f * 0.01; if (f > bv) { bv = f; bt = t; } }
      add(G, "바스 모형: 판매 정점 시점 = ln(q ÷ p) ÷ (p + q), 판매를 모두 더하면 시장 규모(1), 밀도는 누적의 기울기", Math.abs(bt - tp) < 0.02 && Math.abs(area - 1) < 0.01 && near((L.bassF(5.001, p, q) - L.bassF(4.999, p, q)) / 0.002, L.bassf(5, p, q), 1e-5), tp.toFixed(2) + "년");
      const d = L.decide(L.TREE.payoff, [0.3, 0.4, 0.3]), dom = L.decide([[10, 8, 6], [5, 4, 3]], [0.3, 0.4, 0.3]);
      add(G, "정보의 가치: EVPI = 상태별 최선의 기댓값 − 최선 대안의 기댓값 ≥ 0, 한 대안이 늘 최선이면 0", near(d.emv[0], 24, 1e-9) && near(d.perfect, 48, 1e-9) && near(d.evpi, 24, 1e-9) && near(dom.evpi, 0, 1e-12), d.evpi.toFixed(1) + "억원");
      const pv = L.pvm(L.PVM), same = L.pvm(L.PVM.map((x) => ({ p0: x.p0, q0: x.q0, p1: x.p0, q1: x.q0 * 1.1 })));
      add(G, "가격 + 물량 + 믹스 = 매출 차이, 단가와 구성이 그대로면 가격·믹스 효과 = 0", near(pv.price + pv.volume + pv.mix, pv.r1 - pv.r0, 1e-6) && near(same.price, 0, 1e-9) && near(same.mix, 0, 1e-6), (pv.volume / 100).toFixed(0) + " + " + (pv.price / 100).toFixed(0) + " + " + (pv.mix / 100).toFixed(0));
    }

    /* ---------- 관리회계 키트 ---------- */
    if (Mgmt) {
      const M = Mgmt, G = "관리회계", x = clone(M.STD), V = M.variances(x);
      add(G, "표준원가 차이 8개의 합 = 실제원가 − 실제 생산량의 표준원가", near(V.total, V.actual - V.stdCost, 1e-9), V.total.toFixed(1) + "백만원");
      const y = clone(x); Object.assign(y, { prod: y.normal, matAQ: y.matQ * y.normal, matAP: y.matP, labAH: y.labH * y.normal, labAR: y.labR, mchAH: y.mchH * y.normal, vohA: y.mchH * y.normal * y.vohR / 1000, fohA: y.fohBudget });
      const Vz = M.variances(y);
      add(G, "실제가 모두 표준과 같고 기준 조업도만큼 만들면 모든 차이 = 0", Vz.list.every((d) => Math.abs(d.val) < 1e-9), "");
      const lo = M.volVar(x, x.normal * 0.5), hi = M.volVar(x, x.normal * 1.2);
      add(G, "조업도 차이: 기준 조업도에서 0, 덜 만들면 불리(+), 더 만들면 유리(−)", near(M.volVar(x, x.normal), 0, 1e-9) && lo > 0 && hi < 0, (lo).toFixed(0) + " / " + hi.toFixed(0));
      const cs = M.costing(x, false), cp = M.costing(x, true), eq = M.costing(Object.assign(clone(x), { sold: x.prod }), false);
      add(G, "전부원가 이익 − 변동원가 이익 = (생산 − 판매) × 단위 고정간접비, 생산 = 판매면 0", near(cs.diff, cs.theory, 1e-9) && near(eq.diff, 0, 1e-9) && near(cp.endInvAbs - cp.endInvVar, cp.diff, 1e-9), cs.diff.toFixed(1));
      const D = M.DIV, tots = Object.keys(D.bases).map((b) => M.divisions(D, b).total);
      add(G, "공통비 배부: 기준이 달라도 회사 이익 동일, 배부액 합계 = 공통비", tots.every((t) => near(t, tots[0], 1e-9)) && Object.keys(D.bases).every((b) => near(Fin.sum(M.divisions(D, b).alloc), D.common, 1e-9)), tots[0].toFixed(0));
      const sv = ["direct", "step", "reciprocal"].map((k) => Fin.sum(M.service(D, k))), T = M.reciprocalTotals(D);
      add(G, "보조부문 배부 세 방법 모두 원가 합계 보존, 상호배부 연립방정식 성립", sv.every((v) => near(v, Fin.sum(D.svc.cost), 1e-9)) && near(T[0], D.svc.cost[0] + D.svc.use[1][0] * T[1], 1e-9) && near(T[1], D.svc.cost[1] + D.svc.use[0][1] * T[0], 1e-9), sv.map((v) => v.toFixed(0)).join(" / "));
      const dr = M.dropTest(D, 2);
      add(G, "사업부를 접으면 회사 이익이 그 사업부 공헌이익만큼 줄어든다(공통비는 남음)", near(dr.before - dr.after, dr.loss, 1e-9), dr.before.toFixed(0) + " → " + dr.after.toFixed(0));
      const e = M.eoq(M.INV.eoq), d = e.q * 1e-3, I = M.inventory(M.INV);
      add(G, "EOQ: 주문비 = 보유비, 양옆보다 총비용이 작다 · 저가법 손실 = max(0, 원가 − 순실현가능가치) × 수량", near(M.INV.eoq.D / e.q * M.INV.eoq.S, e.q / 2 * M.INV.eoq.H / 1000, 1e-9) && e.cost(e.q - d) > e.minCost && e.cost(e.q + d) > e.minCost && I.nrv.every((n) => near(n.loss, Math.max(0, n.cost - n.nrv) * n.qty / 1000, 1e-12)), Math.round(e.q) + "개");
      const mx = M.mix(M.DEC.mix, "min"), it = mx.items; let best = 0;
      for (let a = 0; a <= it[0].dem; a += 25) for (let b = 0; b <= it[1].dem; b += 25) { const left = M.DEC.mix.cap - a * it[0].min - b * it[1].min; if (left < 0) continue; const cq = Math.min(it[2].dem, left / it[2].min); best = Math.max(best, (a * it[0].cm + b * it[1].cm + cq * it[2].cm) / 1000); }
      add(G, "병목 배합: 분당 공헌이익 순 배합 ≥ 격자 탐색 최대값, 병목 시간 초과 없음", mx.cm >= best - 1e-9 && mx.left >= -1e-9, mx.cm.toFixed(1) + " ≥ " + best.toFixed(1));
      const bp = M.multiBep(D), sp = M.special(M.DEC.special), mb = M.makeBuy(M.DEC.make);
      add(G, "손익분기에서 가중 공헌이익 = 고정비, 특별주문 최저 단가에서 증분이익 0, 외주 무차별 단가에서 두 비용 동일",
        near(bp.bep * bp.wcmr, bp.fixed, 1e-9) && near(M.special(Object.assign({}, M.DEC.special, { offer: sp.minPrice })).gain, 0, 1e-9) && near(M.makeBuy(Object.assign({}, M.DEC.make, { buy: mb.indiff })).diff, 0, 1e-9), "손익분기 " + bp.bep.toFixed(0));
    }
    if (Mgmt && Mgmt.pvm) {
      const M = Mgmt, G = "관리회계", R = M.pvm(M.PVM), same = M.pvm({ items: M.PVM.items.map((x) => Object.assign({}, x, { qa: x.qb, pa: x.pb, va: x.vb })), fb: 1, fa: 1 }), up = M.pvm({ items: M.PVM.items.map((x) => Object.assign({}, x, { qa: x.qb * 1.2, pa: x.pb, va: x.vb })), fb: 1, fa: 1 });
      add(G, "판매 차이(PVM): 물량 + 믹스 + 단가 + 변동비 + 고정비 = 영업이익 차이, 실적 = 계획이면 모두 0, 구성비가 같으면 믹스 0", near(R.volume + R.mix + R.price + R.cost + R.fixed, R.diff, 1e-9) && [same.volume, same.mix, same.price, same.cost, same.fixed].every((v) => Math.abs(v) < 1e-12) && Math.abs(up.mix) < 1e-9 && near(up.volume, up.diff, 1e-9), "믹스 " + R.mix.toFixed(1) + " · 차이 " + R.diff.toFixed(1));
    }

    if (OpSim) {
      const O = OpSim, G = "관리회계", z = O.calc(0, 0, 0), r = O.calc(0.03, -0.08, 0.04), p1 = O.calc(0.01, 0, 0);
      add(G, "홈 미니 시뮬레이터: 단가 + 물량 + 원가 효과 = 영업이익 차이, 기준에서 영업이익 100억·이익률 10%, 단가 1% = 10억", near(z.op, 100, 1e-12) && near(z.m, 0.1, 1e-12) && near(r.eff.price + r.eff.volume + r.eff.cost, r.op - r.op0, 1e-9) && near(p1.op - 100, 10, 1e-9) && near(z.dol, 3.5, 1e-12), (r.op - r.op0).toFixed(1) + "억원");
    }

    /* ---------- 데이터 분석: 장비 수출입 ---------- */
    if (TradeLead && TradeSemi) {
      const T = TradeLead, D = TradeSemi, P = D.py, A = T.analyze(D), G = "데이터 분석";
      const same = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
      add(G, "Python(examples/trade/analyze.py)과 브라우저 엔진이 같은 답: 시차·상관·검정 기준·예측 오차·적중률, 기간 나누기·시차 고르기 보정·평균 회귀 기준 23개", P.pre_lag === A.split[0].peakL.lag && P.post_lag === A.split[1].peakL.lag && P.level_lag === A.peak.lag && P.diff_lag === A.peakD.lag && P.n_bt === A.bt2.n && [[P.level_r, A.peak.r], [P.diff_r, A.peakD.r], [P.h1_r, A.h1.r], [P.h1_thr, A.h1.thr], [P.h2_thr, A.h2.thr], [P.bt1_mae, A.bt1.maeModel], [P.bt1_naive, A.bt1.maeNaive], [P.bt1_hit, A.bt1.hit], [P.bt2_mae, A.bt2.maeModel], [P.bt2_naive, A.bt2.maeNaive], [P.bt2_hit, A.bt2.hit], [P.pre_r, A.split[0].peakL.r], [P.post_r, A.split[1].peakL.r], [P.post_r6, A.split[1].level.find((q) => q.lag === -6).r], [P.shift_p, A.shiftL.p], [P.shift_pd, A.shiftD.p], [P.bt2_mean_mae, A.bt2.maeMean], [P.bt2_mean_hit, A.bt2.hitMean]].every((q) => same(q[0], q[1])), "시차 " + A.peakD.lag + "개월 · r " + A.peakD.r.toFixed(3));
      const v = [100, 110, 120, 130, 140, 150, 160, 170, 180, 190, 200, 210, 220, 230, 240, 250, 260], g = T.yoy3(v), s2 = [1, 3, 2, 5, 4, 6], lag = [null, null].concat(s2);
      const xc = T.xcorr(s2.concat([7, 9, 8]), [0, 0].concat(s2, [7]), 3).find((q) => q.lag === 2);
      add(G, "3개월 합계 증가율 손계산과 일치, 2개월 밀어 둔 같은 계열의 상관은 그 시차에서 1, 표본 밖 예측은 미래 자료를 쓰지 않음", near(g[14], ((240 + 230 + 220) / (120 + 110 + 100) - 1) * 100, 1e-12) && g[13] === null && near(xc.r, 1, 1e-12) && A.bt2.rows.every((r) => r.t + 6 < D.months.length), "");
      /* 시차 고르기 보정: 3개월 밀어 둔 같은 난수 계열은 p가 최솟값, 서로 상관없는 난수 계열은 p가 작지 않다 */
      let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, z1 = Array.from({ length: 90 }, rnd), z2 = Array.from({ length: 90 }, rnd), z3 = z1.map((_, i) => (i < 3 ? null : z1[i - 3])), st = T.shiftTest(z1, z3, 6), s0 = T.shiftTest(z1, z2, 6);
      add(G, "시차 고르기 보정: 3개월 밀어 둔 같은 계열은 우연 확률이 가장 작은 값 1 ÷ (이동 수 + 1), 관계없는 두 난수 계열은 5%보다 큼", near(st.obs, 1, 1e-12) && near(st.p, 1 / (st.m + 1), 1e-12) && s0.p > 0.05, "p " + st.p.toFixed(3) + " / " + s0.p.toFixed(2));
    }

    /* ---------- 데이터 분석: 공시 패널(투자와 3년 뒤 수익성) ---------- */
    if (CapexPanel && CapexPanelData) {
      const E = CapexPanel, D = CapexPanelData, P = D.py, A = E.analyze(D), G = "공시 패널";
      const same = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)), S = (m, j) => A.fm[m].stats[j];
      const js = [[P.m1_b, S("M1", 0).mean], [P.m1_t, S("M1", 0).tNw], [P.m0_b, S("M0", 0).mean], [P.m2_inv, S("M2_fe", 0).mean], [P.m2_inv_t, S("M2_fe", 0).tNw], [P.m2_inv_t0, S("M2_fe", 0).t], [P.m2_roa, S("M2_fe", 1).mean], [P.m3_ag, S("M3_fe", 0).mean], [P.m3_ag_t, S("M3_fe", 0).tNw], [P.q_droa, A.quint.spread.droa.mean], [P.q_resid, A.quint.spread.resid.mean], [P.q_resid_t, A.quint.spread.resid.tNw], [P.q_sg3, A.quint.spread.sg3.mean], [P.oos_m0, A.oos.mae.M0], [P.oos_m2, A.oos.mae.M2], [P.oos_naive, A.oos.mae.naive]];
      add(G, "Python(examples/dart/analyze.py)과 브라우저 엔진이 같은 답: 회귀 계수·t값·5분위 차이·표본 밖 오차 16개와 관측치 수", P.n === D.rows.length && P.oos_wins === A.oos.wins && js.every((q) => same(q[0], q[1])), "관측치 " + D.rows.length + " · 투자율 계수 " + S("M2_fe", 0).mean.toFixed(4));
      const w = E.winsor([5, 1, 2, 3, 4, 100, 6, 7, 8, 9], 0.2), b = E.ols([[1, 1], [1, 2], [1, 3], [1, 4]], [3, 5, 7, 9]), nw = E.nwT([1, 2, 3, 4, 5], 0);
      add(G, "절단은 경계값으로 바꾸기, 정확히 직선인 자료의 회귀는 기울기·절편을 그대로, 시차 0의 뉴이-웨스트 분산은 (n−1)/n × 표본분산", w[5] === 9 && w[1] === 2 && near(b[0], 1, 1e-12) && near(b[1], 2, 1e-12) && near(nw.tNw, nw.t * Math.sqrt(5 / 4), 1e-12), "");
      add(G, "표본 밖 예측은 결과가 확정된 과거 관측치(투자한 해 ≤ 대상 연도 − 3)만으로 추정, 공개 자료에 회사 식별자 없음", A.oos.years.every((r) => r.trainN === A.P.D.filter((d) => d.year <= r.year - 3).length && r.trainN > 0) && D.cols.join() === "year,ind,size,roa0,roa3,inv,ag,g0,sg3", A.oos.years.length + "개 연도");
    }

    /* ---------- 부품 세그먼트 지도 ---------- */
    if (PartsMap) {
      const P = PartsMap, G = "부품 지도", ids = P.SEGS.map((s) => s.id), pids = P.PROCS.map((p) => p.id);
      const okSeg = P.SEGS.every((s) => ["m", "b", "r", "p", "raw", "g", "br"].every((k) => Number.isInteger(s[k]) && s[k] >= 1 && s[k] <= 5) && [s.y, s.cn].every((v) => v >= 0 && v <= 3) && s.cyc >= 1 && s.cyc <= 3 && Object.keys(s.procs).every((k) => pids.indexOf(k) >= 0) && P.TECH_LABEL[s.tech] && P.GROUPS[s.grp]);
      const full = (rows) => rows.every((r) => ids.every((id) => [0, 1, 2, 3].indexOf(r.v[id]) >= 0) && Object.keys(r.v).length === ids.length);
      add(G, "자료 완결성: 세그먼트 점수는 1~5 정수, 공정·제조기술·기능 묶음이 정의된 값, 플레이어 유형과 역량 유형 표에 모든 세그먼트 값이 있음", okSeg && full(P.PLAYERS) && full(P.BASES) && P.RINGS.every((r) => r.v.length === P.RING_MATS.length), P.SEGS.length + "개 세그먼트 · " + P.PLAYERS.length + "개 유형 · " + P.BASES.length + "개 역량");
      const sg = P.SEGS[0], avg = (sg.b + sg.r + sg.p + sg.raw) / 4, R = P.score(), inRange = R.rows.every((q) => q.profit >= 1 && q.profit <= 5 && q.scal >= 1 && q.scal <= 5);
      add(G, "수익성 점수 = 가중 평균: 같은 가중치면 단순 평균, 가중치를 모두 같은 배수로 키워도 같음, 모두 0이면 단순 평균, 한 요인만 두면 그 요인 점수", near(P.profit(sg, { b: 1, r: 1, p: 1, raw: 1 }), avg, 1e-12) && near(P.profit(sg, { b: 70, r: 60, p: 40, raw: 30 }), P.profit(sg, P.W0), 1e-12) && near(P.profit(sg, { b: 0, r: 0, p: 0, raw: 0 }), avg, 1e-12) && P.profit(sg, { b: 0, r: 100, p: 0, raw: 0 }) === sg.r && inRange, "기본 가중치 1위 " + R.order[0].name);
      const rc = P.reach("A"), sorted = rc.every((q, i) => i === 0 || rc[i - 1].adj >= q.adj), ranks = R.order.map((q) => q.rank).join() === ids.map((_, i) => i + 1).join();
      const GR = P.graph(), colOf = {}; GR.nodes.forEach((n) => { colOf[n.id] = n.col; });
      const chain = P.SEGS.every((sg) => ["proc", "seg", "tech", "tier", "player"].every((cc) => GR.links.some((l) => l.seg === sg.id && (colOf[l.a] === cc || colOf[l.b] === cc))));
      const adj = GR.links.every((l) => { const i = GR.cols.findIndex((cc) => cc.id === colOf[l.a]), j = GR.cols.findIndex((cc) => cc.id === colOf[l.b]); return j === i + 1; });
      const one = P.select(GR, "s_heater"), ccp = P.select(GR, "p_ccp"), ccpSegs = P.SEGS.filter((sg) => sg.procs.ccp).map((sg) => sg.id).sort().join();
      const bw = P.bundle(GR.links).reduce((a, b) => a + b.w, 0) === GR.links.reduce((a, l) => a + l.w, 0);
      add(G, "한 장 지도: 모든 부품 줄기가 다섯 기둥을 다 지나고 선은 이웃 기둥끼리만, 부품을 고르면 그 부품 줄기만, 공정을 고르면 그 공정에 쓰이는 부품만, 묶어 그려도 굵기 합은 같음", chain && adj && one.segs.join() === "heater" && one.links.every((l) => l.seg === "heater") && ccp.segs.slice().sort().join() === ccpSegs && ccp.links.every((l) => colOf[l.a] !== "proc" || l.a === "p_ccp") && bw, GR.nodes.length + "칸 · 줄기 " + GR.links.length + "개");
      if (LinkMap) {
        const LM = LinkMap, SP = P.lmSpec(), all = LM.filterItems(SP, {}), ccp = LM.filterItems(SP, { p_ccp: "in" }).map((i) => i.id).sort().join();
        const both = LM.filterItems(SP, { p_ccp: "in", p_icp: "in" }).length, andc = LM.filterItems(SP, { p_ccp: "in", t_hp: "in" }).map((i) => i.id).sort().join();
        const out = LM.filterItems(SP, { g2: "out" }), cyc = LM.cycle(LM.cycle(LM.cycle({}, "x"), "x"), "x");
        const hide = LM.links(SP, ["proc", "tech"], all).every((l) => SP.nodes.find((n) => n.id === l.a).col === "proc" && SP.nodes.find((n) => n.id === l.b).col === "tech");
        add(G, "지도 탐색기: 조건 없으면 전체, 같은 기둥 포함은 OR(식각 CCP 또는 ICP ⊇ CCP), 다른 기둥은 AND(CCP 그리고 핫프레스), 제외는 그 칸에 닿는 항목을 뺌, 상태는 포함→제외→해제로 돌아옴, 기둥을 끄면 남은 기둥끼리 이음", all.length === P.SEGS.length && ccp === ccpSegs && both >= ccp.split(",").length && andc === ["esc_etch", "shower"].sort().join() && out.every((it) => !it.m.tier.g2) && !Object.keys(cyc).length && hide, "부품 " + all.length + "개");
      }
      add(G, "인접성 목록은 인접성 높은 순, '거의 그대로' 유형 = 인접성 3인 유형, 순위는 1부터 빠짐없이", sorted && P.SEGS.every((s) => P.owners(s.id).every((b) => P.BASES.find((x) => x.id === b).v[s.id] === 3)) && ranks, "");
    }

    /* ---------- 장비 지도 ---------- */
    if (EquipMap) {
      const M = EquipMap, G = "장비 지도", ids = (arr) => arr.map((q) => q[0]), cols = { step: ids(M.STEPS), tech: ids(M.TECH), part: ids(M.PARTS), co: ids(M.COS) };
      const ok = M.SEGS.every((sg) => M.SCORE_KEYS.every((k) => Number.isInteger(sg[k]) && sg[k] >= 1 && sg[k] <= 5) && M.GROUPS[sg.grp] && Object.keys(cols).every((cc) => Object.keys(sg[cc]).length > 0 && Object.keys(sg[cc]).every((id) => cols[cc].indexOf(id) >= 0 && [1, 2].indexOf(sg[cc][id]) >= 0)));
      const link = !PartsMap || Object.keys(M.PART_LINK).every((k) => cols.part.indexOf(k) >= 0 && M.PART_LINK[k].every((sid) => PartsMap.SEGS.some((x) => x.id === sid)));
      const B = M.coBreadth(), sumMain = B.reduce((a, q) => a + q.main, 0) === M.SEGS.reduce((a, sg) => a + Object.keys(sg.co).filter((k) => sg.co[k] === 2).length, 0);
      add(G, "자료 완결성: 장비 세그먼트 점수 1~5 정수, 다섯 기둥 모두 정의된 칸에만 닿음(굵기 1·2), 부품군 연결이 부품 지도 세그먼트와 일치, 업체별 주력 수 합 = 세그먼트별 주력 업체 수 합", ok && link && sumMain, M.SEGS.length + "개 장비 · " + M.COS.length + "개 업체");
      if (LinkMap) { const SP = M.lmSpec(), esc = LinkMap.filterItems(SP, { pt_esc: "in" }).map((i) => i.id).sort().join(), exp = M.SEGS.filter((sg) => sg.part.pt_esc).map((sg) => sg.id).sort().join();
        add(G, "장비 지도 탐색기: 정전척을 포함하면 정전척을 쓰는 장비만, 중국 장비사군을 제외하면 중국 업체가 없는 장비만", esc === exp && LinkMap.filterItems(SP, { c_cn: "out" }).every((it) => !it.m.co.c_cn), esc.split(",").length + "개"); }
    }

    /* ---------- 해외 장비사 5곳 ---------- */
    if (EquipCosEngine && EquipCos) {
      const E2 = EquipCosEngine, D2 = EquipCos, G = "장비사 비교", A2 = E2.analyze(D2);
      const geoOk = D2.cos.every((co) => { const last = co.years[co.years.length - 1], g = co.geo[String(last.fy)]; if (!g) return false; const t = Object.keys(g).reduce((a, k) => a + g[k], 0); return Math.abs(t / last.rev - 1) < 0.002; });
      const six = D2.cos.every((co) => co.years.length === 6 && co.years.every((y, i) => i === 0 || y.fy === co.years[i - 1].fy + 1));
      add(G, "공시 숫자 정합: 5곳 모두 연속 6개 회계연도, 최근 회계연도 지역별 매출 합 = 총매출(오차 0.2% 이내)", six && geoOk, D2.cos.map((co) => co.id + " FY" + co.years[co.years.length - 1].fy).join(" · "));
      const k = A2.find((a) => a.id === "KLAC"), ky = D2.cos.find((co) => co.id === "KLAC").years, asml = D2.cos.find((co) => co.id === "ASML"), tel = D2.cos.find((co) => co.id === "TEL");
      const au = D2.cos.filter((co) => co.audit), comp = au.reduce((p, co) => p + co.audit.compared, 0), dif = [].concat.apply([], au.map((co) => co.audit.diffs));
      add(G, "출처 대조: 미국 상장 4곳 손익·현금흐름은 SEC 원문 값, 표준화 데이터와 대조한 값 150개 이상, 0.1% 넘는 차이는 모두 원인이 분류된 항목(자사주 매입 정의·영업현금흐름 오류)뿐, SEC에 없는 연도는 잠정 표시", au.length === 4 && comp >= 150 && dif.every((d) => d.k === "buyback" || d.k === "ocf") && au.every((co) => co.years.every((y) => y.prelim || y.accn)), comp + "개 대조 · 차이 " + dif.length + "개");
      const rc = E2.recent(D2), rAs = rc.find((r) => r.id === "ASML");
      add(G, "최근 분기: 5곳 모두 있음, 증분 이익률 = 영업이익 증가액 ÷ 매출 증가액, 그리고 이익률 변화 = (증분 이익률 − 전년 이익률) × 매출 증가액 ÷ 이번 매출", rc.length === 5 && near(rAs.incr, (5172.8 - 2468.4) / (11662 - 7516) * 100, 1e-9) && rc.every((r) => near(r.dOpm, (r.incr - r.opmPy) * (r.rev - r.revPy) / r.rev, 1e-9)), rc.map((r) => r.id + " " + r.incr.toFixed(0) + "%").join(" · "));
      const cl = A2.map((a) => E2.chinaLoss(a, 0.5).op), tl = A2.find((a) => a.id === "TEL"), as = A2.find((a) => a.id === "ASML"), ty = tel.years[5], tg = tel.geo[String(ty.fy)].China;
      add(G, "중국 매출 감소: 절반을 잃을 때 이익 감소 = (중국 매출 ÷ 2 × 매출총이익률) ÷ 영업이익 손계산, 0이면 그대로, 본문 숫자(5곳 21~30%, Tokyo Electron이 최대, ASML 비중 19%면 14.5%)", near(E2.chinaLoss(tl, 0.5).op, -(tg / 2 / Object.values(tel.geo[String(ty.fy)]).reduce((p, v) => p + v, 0) * ty.gp) / ty.op * 100, 1e-9) && near(E2.chinaLoss(as, 0).opm, as.last.opm, 1e-12) && Math.round(-Math.max.apply(null, cl)) === 21 && Math.round(-Math.min.apply(null, cl)) === 30 && Math.min.apply(null, cl) === E2.chinaLoss(tl, 0.5).op && (-E2.chinaLoss(as, 0.5, 19).op).toFixed(1) === "14.5", A2.map((a, i) => a.id + " " + cl[i].toFixed(0) + "%").join(" · "));
      if (EquipKr) { const KA = E2.krAnalyze(EquipKr), wy = EquipKr.cos[0].years;
        add(G, "국내 장비사: 9곳 모두 2025년 매출 3,000억원 이상·연속 5년, 부품·부대설비로 뺀 회사는 대상에 없음, 영업이익률 = 영업이익 ÷ 매출, 2023 변화 = 2023 ÷ 2022 − 1, 중앙값 손계산", EquipKr.cos.every((co) => co.years.length === 5 && co.years[4].fy === 2025 && co.years[4].revenue >= 3000) && EquipKr.cos.every((co) => !EquipKr.excluded.some((x) => x.name === co.name)) && near(KA[0].opm, wy[4].op / wy[4].revenue * 100, 1e-9) && near(KA[0].down23, (wy[2].revenue / wy[1].revenue - 1) * 100, 1e-9) && E2.median([3, 1, 2]) === 2 && E2.median([4, 1, 3, 2]) === 2.5, EquipKr.cos.length + "곳"); }
      add(G, "비율·환산 손계산 일치: 영업이익률 = 영업이익 ÷ 매출, 연평균 성장률 = (마지막/처음)^(1/5) − 1, 유로는 같은 해·엔(3월 결산)은 앞 해 연준 연평균 환율", near(k.last.opm, ky[5].op / ky[5].rev * 100, 1e-9) && near(k.cagr, (Math.pow(ky[5].rev / ky[0].rev, 1 / 5) - 1) * 100, 1e-9) && E2.usdRate(asml, D2.fx) === D2.fx.EUR[2025] && near(E2.usdRate(tel, D2.fx), 1 / D2.fx.JPY[2025], 1e-15) && E2.usdRate(D2.cos[1], D2.fx) === 1, "KLA 영업이익률 " + k.last.opm.toFixed(1) + "%");
    }

    /* ---------- 아이디어 노트 ---------- */
    if (Ideas) {
      const X = Ideas, G = "아이디어", txt = ["title", "one", "why", "how", "aiHow", "barrier", "guard", "kpi"], sc = ["impact", "ease", "ai", "risk"];
      const fs = typeof require === "function" ? require("fs") : null, pth = typeof require === "function" ? require("path") : null;
      const ok = X.IDEAS.every((x) => txt.every((k) => typeof x[k] === "string" && x[k].length > 8) && sc.every((k) => Number.isInteger(x[k]) && x[k] >= 1 && x[k] <= 5) && X.CATS[x.cat] && x.first.length >= 3 && x.links.length >= 1 && x.tags.length >= 1);
      const ids = X.IDEAS.map((x) => x.id), uniq = new Set(ids).size === ids.length, per = Object.keys(X.CATS).every((k) => X.byCat(k).length === 8);
      const linksOk = !fs || X.IDEAS.every((x) => x.links.every((q) => fs.existsSync(pth.join(__dirname, "..", "tools", q[0].split("#")[0]))));
      const t = X.IDEAS[0], pr = X.priority(t);
      add(G, "아이디어 자료 완결성: 설명 칸 8개는 모두 글(점수와 이름이 겹쳐 덮어쓰지 않음), 점수 4개는 1~5 정수, 묶음마다 8개·고유 번호, 첫 2주 3단계 이상, 이어 볼 링크가 실제 페이지", ok && uniq && per && linksOk, X.IDEAS.length + "개");
      add(G, "우선순위 점수 = 효과 × 용이성 × √AI ÷ 위험, 순위는 점수 내림차순", Math.abs(pr - t.impact * t.ease * Math.sqrt(t.ai) / t.risk) < 1e-12 && X.rank("bold").every((q, i, a) => i === 0 || a[i - 1].p >= q.p), "");
      /* 비용 */
      const P = X.PRICES, cOk = X.IDEAS.every((x) => { const c = X.COST[x.id]; return c && c.u >= 1 && c.prem >= 0 && c.prem <= c.u && P.api[c.model] && c.tin >= 0 && c.tout >= 0 && c.dev > 0 && c.ops > 0 && (c.tier === "-" || X.TIERS[c.tier]) && X.SENS[c.sens] && typeof c.use === "string" && c.use.length > 4; }) && Object.keys(X.COST).length === X.IDEAS.length;
      add(G, "비용 자료 완결성: 아이디어마다 좌석(고급 ≤ 전체)·API 등급·월 토큰·개발 주·유지보수 시간·서버 등급·데이터 민감도가 있고, 남는 항목이 없음", cOk, Object.keys(X.COST).length + "개");
      const c0 = X.COST["close-bot"], a0 = X.costA(c0), wk = P.finYear / P.weeks;
      const seat0 = ((c0.u - c0.prem) * P.seatStd + c0.prem * P.seatPrem) * 12 * P.fx, api0 = (c0.tin * P.api[c0.model][0] + c0.tout * P.api[c0.model][1]) * 12 * P.fx;
      const runA = seat0 + api0 + c0.ops * 12 * wk / 40;
      const t0 = X.TIERS.S, b0 = X.costB(c0), runB = t0.kw * 8760 * P.util * P.pue * P.elec + t0.hw * P.fx * P.hwMaint + t0.fte * P.engYear + c0.ops * 12 * wk / 40;
      add(G, "비용 손계산(월마감 봇): 외부 AI 초기 = 개발 4주 인건비, 연간 = 좌석 + API + 유지보수, 사내 구축 초기 = 서버 + 구축 + 개발 × 배수, 3년 = 초기 + 연간 × 3", near(a0.init, 4 * wk, 1e-6) && near(a0.run, runA, 1e-6) && near(a0.tco3, a0.init + 3 * runA, 1e-6) && near(b0.init, t0.hw * P.fx + t0.setupWk * P.engYear / P.weeks + 4 * P.devMul * wk, 1e-6) && near(b0.run, runB, 1e-6), Math.round(a0.tco3 / 1e4) + "만원 / " + Math.round(b0.tco3 / 1e4) + "만원");
      const all = X.IDEAS.map((x) => x.id), Bd = X.bundle(all), sumA = all.reduce((s, id) => s + X.costA(X.COST[id]).tco3, 0), sumB = all.reduce((s, id) => s + X.costB(X.COST[id]).tco3, 0);
      const k2 = X.bundle(all, { apiMul: Bd.breakeven });
      add(G, "함께 할 때: 좌석·서버를 나눠 써서 개별 합보다 작고, 서버는 가장 높은 등급 1대, API 사용량을 손익분기 배수로 키우면 두 방식의 3년 비용이 같아짐", Bd.A.tco3 < sumA && Bd.B.tco3 < sumB && Bd.B.tier === "L" && near(k2.A.tco3, k2.B.tco3, 1), "분기 배수 " + Bd.breakeven.toFixed(1));
      add(G, "권고 규칙: 대외비·개인정보 아이디어는 모두 사내 구축, API 사용량을 늘리면 외부 AI 비용만 늘고 사내 구축은 그대로", X.IDEAS.every((x) => X.COST[x.id].sens < 3 || X.advise(X.COST[x.id]).pick === "B") && X.costA(c0, { apiMul: 10 }).api > a0.api && near(X.costB(c0, { apiMul: 10 }).tco3, b0.tco3, 1e-9), "");
    }

    /* ---------- 경영권 거래 후보 스크리닝 ---------- */
    if (MnaEngine && MnaData) {
      const M = MnaEngine, D = MnaData, G = "경영권 스크리닝", A = M.candidates(D, 40), ban = ["지주·투자"];
      const num = (v) => typeof v === "number" && isFinite(v);
      const okA = A.length >= 20 && A.every((x) => x.name && num(x.mcap) && num(x.price) && num(x.issued) && num(x.op) && x.op > 0 && num(x.evebit) && num(x.grp) && x.grp < 0.35 && x.mcap >= 1e11 && x.mcap <= 3e12 && x.opm >= 0.05 && ban.indexOf(x.group) < 0);
      const okB = Object.keys(D.groups).length >= 8 && Object.keys(D.groups).every((g) => ban.indexOf(g) < 0 && D.groups[g].top.every((k) => D.cos[k] && D.cos[k].group === g && D.cos[k].sB && D.cos[k].mcap <= 1e12));
      add(G, "자료 완결성: 후보는 모두 흑자·시가총액 1,000억~3조·최대주주 등 35% 미만·영업이익률 5% 이상, 지주회사 없음, 볼트온 후보는 자기 업종 표에만 있고 시가총액 1조 이하", okA && okB, A.length + "곳 · " + Object.keys(D.groups).length + "개 업종");
      const sortedA = A.every((x, i) => i === 0 || A[i - 1].sA.total >= x.sA.total - 1e-9) && A.every((x) => Math.abs(x.sA.total - (0.4 * x.sA.value + 0.25 * x.sA.quality + 0.25 * x.sA.contest + 0.1 * x.sA.fund)) < 2e-3);
      const sortedB = Object.keys(D.groups).every((g) => { const L = M.bolt(D, g); return L.every((x, i) => i === 0 || L[i - 1].sB.total >= x.sB.total - 1e-9) && L.every((x) => { const b = x.sB; return Math.abs(b.total - (0.3 * b.growth + 0.25 * b.margin + 0.2 * b.value + 0.15 * b.path + 0.1 * b.cash)) < 2e-3; }); });
      add(G, "점수식: 후보 = 0.4 싼가 + 0.25 버는 힘 + 0.25 지배권 + 0.1 자금, 볼트온 = 0.3 성장 + 0.25 이익률 + 0.2 가격 + 0.15 거래 경로 + 0.1 현금, 모두 점수 내림차순", sortedA && sortedB, "");
      const c0 = A[0], V = c0.issued - (c0.tre || 0), d = M.deal(c0, { prem: 0.3, mode: "majority" });
      const need = Math.ceil(V * (0.5 + 1 / V)), cost = need * c0.price * 1.3;
      const db = M.deal(c0, { prem: 0, mode: "beat" }), dfull = M.deal(c0, { prem: 0.2, mode: "full" });
      add(G, "지분 확보 비용 손계산(1위 후보): 의결권 주식 = 발행 − 자기주식, 과반 = 50% + 1주, 비용 = 주식 수 × 현재가 × 1.3, 최대주주 + 5%p, 전량 = 의결권 시가총액 × 1.2", d.shares === need && near(d.cost, cost, 1e-9) && near(db.stake, M.groupStake(c0) + 0.05, 1e-12) && near(dfull.cost, V * c0.price * 1.2, 1e-9), Math.round(d.cost / 1e8) + "억원");
      const f = M.funding(c0, d, 3), ebitda = c0.op + (c0.da || 0), cap = Math.max(0, ebitda * 3 - Math.max(0, c0.debt - c0.cash)) * d.stake, fcf = (c0.ocf - c0.capex) * d.stake;
      const f0 = M.funding(c0, d, 0);
      add(G, "자금 조달 손계산: 차입 = min(비용, (EBITDA × 배수 − 기존 순차입) × 지분), 차입 + 자기자본 = 비용, 회수 기간 = 비용 ÷ 지분만큼의 FCF, 배수 0이면 전액 자기자본", near(f.debt, Math.min(d.cost, cap), 1e-9) && near(f.debt + f.equity, d.cost, 1e-9) && (fcf > 0 ? near(f.payback, d.cost / fcf, 1e-9) : f.payback === null) && f0.debt === 0 && near(f0.equity, d.cost, 1e-9), f.payback ? f.payback.toFixed(1) + "년" : "");
      const H = A.filter((x) => x.spark), okH = H.length >= A.length - 2 && H.every((x) => x.dd52 <= 1e-9 && x.hi52 >= x.price * 0.999 && x.adv60 > 0 && x.spark[x.spark.length - 1] === 100);
      add(G, "주가 이력(금융위원회 시세): 52주 고점 대비 ≤ 0, 52주 고점 ≥ 현재가, 거래대금 > 0, 이력 마지막 = 100. 5% 매집 일수 = 5% × 시가총액 ÷ (거래대금 × 10%) 올림", okH && M.accumulate(c0) === Math.ceil(0.05 * c0.mcap / (0.1 * c0.adv60)), H.length + "곳");
      const big = { issued: 1000, tre: 0, price: 1, grp: 0.6, vote: 0.6, debt: 0, cash: 0, op: 1 }, small = Object.assign({}, big, { grp: 0.2, vote: 0.2 });
      add(G, "가능성 판정: 최대주주 측이 60%면 과반 공개매수는 대주주 동의 없이 불가능, 20%면 가능. 신호에 불리 표시가 붙는다", !M.deal(big, { mode: "majority" }).feasible && M.deal(small, { mode: "majority" }).feasible && M.signals(big, M.deal(big)).some((q) => q[0] === "down"), "");
    }

    /* ---------- 고급 차트의 배치 계산 ---------- */
    if (AdvViz) {
      const V = AdvViz, G = "고급 차트", S = V.sankey(V.SANKEY), L = V.sankeyLayout(V.SANKEY, 300, 10), end = S.nodes.filter((n) => n.out === 0);
      add(G, "생키: 중간 노드마다 들어온 양 = 나간 양, 끝 노드 합계 = 매출, 띠 굵기 = 금액 × 같은 배율", S.balanced && near(Fin.sum(end.map((n) => n.in)), S.total, 1e-9) && L.links.every((l) => near(l.sy1 - l.sy0, l.v * L.k, 1e-9) && near(l.ty1 - l.ty0, l.v * L.k, 1e-9)), S.total + "억원");
      const T = V.treemap(V.TREE, 600, 300), k = 600 * 300 / T.total, inside = T.cells.every((q) => q.x >= -1e-9 && q.y >= -1e-9 && q.x + q.w <= 600 + 1e-9 && q.y + q.h <= 300 + 1e-9);
      add(G, "트리맵: 사각형 넓이 = 금액 × 같은 배율, 넓이 합 = 전체, 모두 틀 안, 가로세로비 3 이하", T.cells.every((q) => near(q.w * q.h, q.it.v * k, 1e-9)) && near(Fin.sum(T.cells.map((q) => q.w * q.h)), 600 * 300, 1e-9) && inside && T.cells.every((q) => Math.max(q.w / q.h, q.h / q.w) <= 3), T.cells.length + "칸");
      const M = V.mekko(V.MEKKO);
      add(G, "마리메꼬: 폭의 합 = 1, 폭 × 높이 × 전체 매출 = 사업부 이익, 넓이 합 = 전사 이익", near(Fin.sum(M.rows.map((r) => r.w)), 1, 1e-12) && M.rows.every((r) => near(r.w * r.m / 100 * M.total, r.profit, 1e-9)) && near(M.profit, 116, 1e-9), M.profit + "억원");
      const P = V.pcScale(V.PC), dom = V.dominated({ axes: V.PC.axes, items: V.PC.items.concat([{ name: "열등안", npv: 12, irr: 10.1, pb: 7.4, loss: 41, capex: 1500 }]) });
      add(G, "평행 좌표: 축마다 0~1로 맞춘 값의 최소 0·최대 1, 모든 축에서 지는 안만 '지배당함'으로 판정", V.PC.axes.every((a, i) => near(Math.min.apply(null, P.rows.map((r) => r.t[i])), 0, 1e-12) && near(Math.max.apply(null, P.rows.map((r) => r.t[i])), 1, 1e-12)) && dom[dom.length - 1] === true && V.dominated(V.PC).every((d) => !d), "");
      const C = V.chord(V.FLOW, 0.07), last = C.groups[C.groups.length - 1];
      add(G, "코드 다이어그램: 호의 각 ∝ 행 합계, 호와 간격을 더하면 한 바퀴, 행 합계의 합 = 열 합계의 합", near(last.a1 + 0.07, 2 * Math.PI, 1e-9) && C.groups.every((g) => near(g.a1 - g.a0, g.v * C.k, 1e-12)) && near(Fin.sum(C.colSum), C.total, 1e-9), C.total + "억원");
      const xs = []; for (let x = 20; x <= 130; x += 0.25) xs.push(x);
      const kd = V.samples(V.RIDGE).map((g) => V.kde(g.v, xs)), po = V.portfolio(V.PORT);
      add(G, "능선 그림의 밀도는 적분 1, 버블 넓이 ∝ 값(반지름 ∝ √값), 포트폴리오 EVA = Σ 투하자본 × 초과수익률", kd.every((q) => Math.abs(Fin.sum(q.y) * 0.25 - 1) < 0.005) && near(Math.pow(V.bubbleR(400, 1600, 40), 2) * 4, 1600, 1e-9) && near(po.eva, Fin.sum(V.PORT.map((d) => d.ic * d.sp / 100)), 1e-9) && V.loopArea(V.LOOP) < 0, po.eva.toFixed(1) + "억원");
    }

    /* ---------- 균형성과표 ---------- */
    if (Bsc && KpiTree) {
      const B = Bsc, G = "균형성과표", cov = B.coverage(KpiTree.KEYS), ids = B.OBJ.map((o) => o.id);
      add(G, "KPI 트리 말단 13개가 네 관점에 빠짐없이 한 번씩 놓이고, 화살표는 아래(또는 같은) 관점에서 위로", !cov.missing.length && !cov.dup.length && !cov.extra.length && B.LINKS.every((l) => ids.indexOf(l[0]) >= 0 && ids.indexOf(l[1]) >= 0 && "LPCF".indexOf(l[0][0]) <= "LPCF".indexOf(l[1][0])), B.OBJ.length + "개 목표 · " + B.LINKS.length + "개 화살표");
      const L = clone(KpiTree.LEAVES); KpiTree.KEYS.forEach((k) => { L[k].act = L[k].plan; });
      const own = {}; Object.keys(B.OWN).forEach((k) => { own[k] = Object.assign({}, B.OWN[k], { act: B.OWN[k].plan }); });
      const P = KpiTree.calc(KpiTree.pick(L, "plan")), same = B.score(L, P, P, own);
      add(G, "실적 = 계획이면 모든 지표 판정 '같음', 모든 목표 '변화 없음'", same.every((o) => o.status === 0 && o.ms.every((m) => m.good === 0)), "");
      const S = B.series(), xc = B.xcorr(S.lead, S.lag, 6), pk = xc.reduce((b, x) => (x.r > b.r ? x : b)), sh = [1, 2, 3, 4, 5, 6, 7, 8];
      add(G, "시차별 상관: 심어 둔 시차에서 최고, 자기 자신과의 상관 = 1, 시차 0 = 피어슨 상관", pk.lag === S.planted && near(B.corr(sh, sh), 1, 1e-12) && near(B.corr(sh, sh.map((v) => -2 * v + 3)), -1, 1e-12) && near(xc[0].r, B.corr(S.lead, S.lag), 1e-12), pk.lag + "개월 · r " + pk.r.toFixed(2));
    }

    /* ---------- 자산 손상·운전자본 ---------- */
    if (Asset) {
      const A = Asset, G = "자산·운전자본", P = clone(A.IMP), I = A.impairment(P);
      const v = A.viu(P), manual = (function () { let pv = 0, cf = P.cf1; for (let t = 1; t <= 5; t++) { if (t > 1) cf *= 1 + P.g / 100; pv += cf / Math.pow(1 + P.r / 100, t); } return pv + cf * (1 + P.gT / 100) / (P.r / 100 - P.gT / 100) / Math.pow(1 + P.r / 100, 5); })();
      add(G, "사용가치 = 5년 현금흐름 현재가치 + 영구성장 잔존가치 현재가치(직접 계산과 일치), 회수가능액 = max(사용가치, 공정가치)", near(v.value, manual, 1e-12) && near(I.rec, Math.max(v.value, P.fv), 1e-12) && I.loss === 0, v.value.toFixed(1));
      const L = A.impairment(Object.assign(clone(P), { shock: 35 })), big = A.impairment(Object.assign(clone(P), { shock: 35, fv: 600 }));
      add(G, "손상차손 배분: 합계 = 손상차손, 영업권을 먼저 채우고 넘치는 몫만 다른 자산에 장부금액 비례", near(Fin.sum(L.alloc), L.loss, 1e-9) && near(L.alloc[0], 120, 1e-9) && near(L.alloc[1] / L.alloc[2], 900 / 80, 1e-9) && near(Fin.sum(big.alloc), big.loss, 1e-9), L.loss.toFixed(0) + "억원");
      add(G, "손익분기 할인율에서 사용가치 = 장부금액, 현금흐름을 손익분기 비율만큼 줄여도 사용가치 = 장부금액", near(A.viu(P, I.beR).value, I.carrying, 1e-6) && near(A.viu(P, undefined, undefined, 1 - I.beCut).value, I.carrying, 1e-9), I.beR.toFixed(2) + "%");
      const gr = A.grid(P, [P.r - 1, P.r, P.r + 1], [P.gT]);
      add(G, "민감도: 할인율이 오르면 여유가 줄고, 기준 칸 = 여유", gr[0][0] > gr[1][0] && gr[1][0] > gr[2][0] && near(gr[1][0], I.headroom, 1e-9), gr.map((r) => r[0].toFixed(0)).join(" > "));
      const W = A.wc(A.WC), same = A.wc(A.WC, { dso: W.dso, dio: W.dio, dpo: W.dpo });
      add(G, "현금전환주기 = 매출채권 + 재고 − 매입채무 회전일, 항목별 합계 = 풀리는 현금, 목표 = 현재면 0", near(W.ccc, W.dso + W.dio - W.dpo, 1e-12) && near(W.rel.ar + W.rel.inv + W.rel.ap, W.release, 1e-12) && near(same.release, 0, 1e-9), W.ccc.toFixed(1) + "일");
      add(G, "풀리는 현금 = 회전일 단축 × 하루 금액, 순운전자본 감소 = 풀리는 현금", near(W.rel.ar, (W.dso - A.WC.target.dso) * A.WC.rev / 365, 1e-9) && near(W.nwc - (A.WC.target.dso * A.WC.rev / 365 + A.WC.target.dio * A.WC.cogs / 365 - A.WC.target.dpo * A.WC.cogs / 365), W.release, 1e-9) && W.roic1 > W.roic0, W.release.toFixed(1) + "억원");
    }

    /* ---------- 메모리 사이클 시나리오 ---------- */
    if (MemScen) {
      const M = MemScen, G = "메모리 시나리오", C = M.CENTRAL;
      const ok1 = [0, 1, 77, 12345, 999999, M.TOTAL - 1].every((n) => M.encode(M.decode(n)) === n);
      add(G, "조합 수 = 5^9 = 1,953,125, 조합 번호 ↔ 단계 배열이 서로 되돌아온다", M.TOTAL === 1953125 && M.NV === 9 && ok1 && M.code(M.decode(0)) === "111111111", M.TOTAL + "개");
      const I = M.industry(C), y0 = I[0], S0 = M.VARS[M.IDX.capex].dram[C[M.IDX.capex]][0], w1 = M.VARS[M.IDX.ai].w[C[M.IDX.ai]][0], mx = (w) => (1 - w) + w / M.START.trade;
      const gW = (1 + S0) * mx(M.START.w) / mx(w1) - 1, sH = (1 + gW) * (w1 / M.START.w) - 1, sC = (1 + gW) * (1 - w1) / (1 - M.START.w) - 1 + M.VARS[M.IDX.cxmt].gap[C[M.IDX.cxmt]] * 0.4;
      const gC = (1 + M.START.gap.conv) * (1 + y0.s.conv) / (1 + y0.d.conv) - 1;
      add(G, "HBM 웨이퍼 잠식: 웨이퍼 증가 = (1+S)·m(w₀)/m(w₁) − 1, m(w) = (1−w) + w/3, HBM 공급 = (1+g)(w₁/w₀) − 1, 범용 = (1+g)(1−w₁)/(1−w₀) − 1 + 중국. 중심 2027 HBM 공급이 TrendForce +50~60% 안", near(y0.s.wafer, gW, 1e-12) && near(y0.s.hbm, sH, 1e-12) && near(y0.s.conv, sC, 1e-12) && near(y0.gap.conv, gC, 1e-12) && y0.s.hbm >= 0.5 && y0.s.hbm <= 0.6, (y0.s.hbm * 100).toFixed(0) + "%");
      add(G, "근거 대조: 중심 2027 D램 비트 공급이 KB~iM(+18~24%), 수요가 KB~iM(+24~31%) 안, 2027 범용 D램 가격 = TrendForce 닻 1.14", y0.s.dram >= 0.18 && y0.s.dram <= 0.24 && y0.d.dram >= 0.24 && y0.d.dram <= 0.31 && near(y0.price.conv, M.ANCHOR.conv, 1e-12) && near(y0.price.nand, M.ANCHOR.nand, 1e-12), "수요 " + (y0.d.dram * 100).toFixed(0) + "% · 공급 " + (y0.s.dram * 100).toFixed(0) + "%");
      const ps = [0.17, 0.4, 0.75, 1, 1.15, 1.25], bnd = [-3, -1, -0.2, 0, 0.2, 1, 3].every((lp) => { const v = M.bounded("conv", lp); return v <= M.BOUND.conv[0] + 1e-12 && v >= M.BOUND.conv[1] - 1e-12 && (lp > 0 ? v > 1 : lp < 0 ? v < 1 : v === 1); });
      add(G, "가격식: 갭 → 가격 → 갭 왕복, 갭 0이면 1, 상·하한(범용 D램 1.8배·0.3배) 안에서 단조", ps.every((p) => near(M.priceOfGap(M.gapOfPrice(p)), p, 1e-12)) && M.priceOfGap(0) === 1 && bnd, "");
      const vi = ["skh", "sec"].every((co) => { const r = M.evaluate(co, C); let pv = 0; r.years.forEach((y, t) => { pv += (y.eps - r.coe * y.bpsBeg) / Math.pow(1 + r.coe, t + 1); }); const rv = r.years.reduce((a, y) => a + M.PRODUCTS.reduce((b, p) => b + y.prod[p].rev, 0), 0) - r.years.reduce((a, y) => a + y.rev, 0);
        return near(r.value, M.CO[co].bps0 + pv + r.tv, 1e-12) && Math.abs(rv) < 1e-9 && r.years.every((y) => near(y.bps, y.bpsBeg + y.eps * (1 - M.CO[co].payout), 1e-12)); });
      add(G, "적정가 = 2026E BPS + 잔여이익 현재가치 + 잔존가치, 메모리 매출 = 제품 매출 합, 기말 BPS = 기초 + 이익 × (1 − 환원율)", vi, "");
      const off = C.slice(); off[M.IDX.lta] = 4;
      add(G, "장기공급계약 무력화(5단계)면 범용 D램·낸드 실현가격 = 시장가격, 계약 비중 0", ["skh", "sec"].every((co) => M.evaluate(co, off).years.every((y) => ["conv", "nand"].every((p) => y.prod[p].pr === y.prod[p].pm && y.prod[p].lta === 0))), "");
      const mono = ["ai", "cons", "capex", "cxmt", "disc"].every((id) => ["skh", "sec"].every((co) => { const v = [0, 1, 2, 3, 4].map((k) => { const l = C.slice(); l[M.IDX[id]] = k; return M.evaluate(co, l).value; }); return v.every((x, i) => i === 0 || x <= v[i - 1] + 1e-9); }));
      const r0 = M.PARAMS.realloc, px0 = M.VARS[M.IDX.hbm].px; M.PARAMS.realloc = 0; M.VARS[M.IDX.hbm].px = px0.map((r) => r.map(() => 1));   /* 점유율 경로만 보려고 가격 경쟁을 잠시 끔 */
      const hb = [0, 1, 2, 3, 4].map((k) => { const l = C.slice(); l[M.IDX.hbm] = k; return [M.evaluate("skh", l).value, M.evaluate("sec", l).value]; });
      M.PARAMS.realloc = r0;
      const hb1 = [0, 4].map((k) => { const l = C.slice(); l[M.IDX.hbm] = k; return M.evaluate("skh", l).value; });
      M.VARS[M.IDX.hbm].px = px0;
      add(G, "AI 투자·범용 수요·증설·중국·할인율이 나빠질수록 두 회사 적정가 하락. HBM 구도는 웨이퍼 전환을 끄면 두 회사에 반대로 작용하고, 켜면(기본 50%) 하이닉스 적정가 폭이 줄어든다(가격 경쟁을 끈 점유율 경로만)", mono && hb.every((v, i) => i === 0 || (v[0] < hb[i - 1][0] && v[1] > hb[i - 1][1])) && Math.abs(hb1[0] - hb1[1]) < hb[0][0] - hb[4][0], "");
      const bustLv = M.PRESETS.find((p) => p.id === "bust").lv, cmx = M.custMix(bustLv), cmc = M.custMix(C), vH = M.VARS[M.IDX.hbm], h = bustLv[M.IDX.hbm];
      const mixOk = cmx.every((m, t) => { const s0 = vH.skh[h][t], s1 = vH.sec[h][t], mu = 1 - s0 - s1, amp = 1 - M.PARAMS.ncW + M.PARAMS.ncW * M.PARAMS.ncK;
        const f = (n) => n * (1 + m.DN) + (1 - n) * (1 + m.DO), avg = s0 * f(M.CO.skh.nv) + s1 * f(M.CO.sec.nv) + mu * f(M.PARAMS.nvMu);
        return near(m.nvMkt * m.DN + (1 - m.nvMkt) * m.DO, m.D, 1e-12) && near(m.DN, amp * m.DO, 1e-12) && near(s0 * m.skh + s1 * m.sec + mu * f(M.PARAMS.nvMu) / avg, 1, 1e-12); })
        && cmc.every((m) => m.D === 0 && near(m.skh, 1, 1e-12) && near(m.sec, 1, 1e-12)) && cmx[1].skh < 1 && cmx[1].sec > 1;
      const ys = M.evaluate("skh", C).years, P0 = M.PARAMS, I0 = M.industry(C);
      const convOk = ys.every((y, t) => { const wc = Math.min(0.6, M.CO.skh.hbmW0 * I0[t].w / M.START.w); return near(y.convAdd, P0.realloc * wc * (1 - y.hbmShare / M.CO.skh.hbmShare0) / (1 - wc), 1e-12) && near(y.hbmShare, vH.skh[C[M.IDX.hbm]][t], 1e-12); });
      add(G, "고객 구성: 엔비디아·나머지 수요 변화의 가중합 = 업계 HBM 수요 변화, 엔비디아 = (1 − 네오클라우드 몫 + 몫 × 배수) × 나머지, 보정 후 점유율 합 유지, 중심이면 보정 없음. 남는 HBM 웨이퍼의 50%가 범용 D램 물량으로", mixOk && convOk, "AI 급랭 2028 점유율 배수 " + cmx[1].skh.toFixed(3) + " · " + cmx[1].sec.toFixed(3));
      const a = M.evaluate("skh", C).years[0].op, b = M.evaluate("sec", C).years[0].op;
      const vHp = M.VARS[M.IDX.hbm].px, pxOk = vHp.every((r) => r[0] === 1) && vHp[2].every((v) => v === 1) && [1, 2].every((t) => vHp.every((r, k) => k === 0 || r[t] <= vHp[k - 1][t]));
      const l5 = C.slice(); l5[M.IDX.hbm] = 4; const i5 = M.industry(l5), ic = M.industry(C);
      add(G, "HBM 가격 경쟁(v2.5): 2027 배수 1(계약 확정)·중심 배수 1, 단계가 삼성 쪽일수록 배수가 작음, '삼성 독주'의 2028 HBM 가격 = 중심 × 0.82(물량 갭은 같음), 하이닉스 적정가는 단계와 함께 내림",
        pxOk && near(i5[0].price.hbm, ic[0].price.hbm, 1e-12) && near(i5[1].price.hbm, ic[1].price.hbm * vHp[4][1], 1e-9) && [0, 1, 2, 3].every((k) => { const a1 = C.slice(), a2 = C.slice(); a1[M.IDX.hbm] = k; a2[M.IDX.hbm] = k + 1; return M.evaluate("skh", a1).value > M.evaluate("skh", a2).value; }),
        "2028 ×" + vHp.map((r) => r[1]).join("·"));
      {
        const p1 = M.productPx("skh", C, { hbm: 1, conv: 1, nand: 1 }), hs = [0.8, 1, 1.5, 2].map((h) => M.productPx("skh", C, { hbm: h }).dv);
        const mx = M.productMix("skh", C, 1), sh = mx.hbm.revShare + mx.conv.revShare + mx.nand.revShare;
        const be = M.hbmBreakEven("sec", C, 0.7), bv = be && M.productPx("sec", C, { hbm: be, conv: 0.7, nand: 0.7 }).dv, run = M.PRESETS.find((q) => q.id === "hbmrun");
        const ir = run && M.industry(run.lv), icc = M.industry(C);
        add(G, "제품별 가격 따로 움직이기(v2.6): 배수 1이면 중심과 같고, HBM 배수에 단조 증가, 매출 몫 합 1, 손익분기 HBM 배수에서 적정가 변화 0, 'HBM 독주' 대표 시나리오는 2028 HBM 가격이 중심보다 높고 범용 D램·낸드는 낮음",
          Math.abs(p1.dv) < 1e-12 && hs.every((v, i) => i === 0 || v > hs[i - 1]) && near(sh, 1, 1e-12) && be > 1 && Math.abs(bv) < 1e-6 && !!run && ir[1].price.hbm > icc[1].price.hbm && ir[1].price.conv < icc[1].price.conv && ir[1].price.nand < icc[1].price.nand,
          "삼성 범용·낸드 ×0.7 손익분기 HBM ×" + (be ? be.toFixed(2) : "?"));
      }
      const med = (L) => { const v = L.map((q) => q[1]).sort((x, y) => x - y), n = v.length; return n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2; };
      const qa = M.q4("skh"), qb = M.q4("sec"), cra = a / med(M.CONS.y27.skh), crb = b / med(M.CONS.y27.sec);
      add(G, "출발점 보정(v2.5): 성과급 뒤 4Q26 영업이익이 컨센서스와 1조 안(하이닉스 102.6·삼성 DS 132.9조), 매출은 추정 범위 안. 중심 2027 영업이익은 컨센서스 중앙값의 0.8~1.3배(맞추지 않고 차이를 화면에 표시)",
        Math.abs(qa.op - M.CONS.q4.skh.op) < 1 && Math.abs(qb.op - M.CONS.q4.sec.op) < 1 && qa.rev >= M.CONS.q4.skh.rev[0] && qa.rev <= M.CONS.q4.skh.rev[1] && cra > 0.8 && cra < 1.3 && crb > 0.8 && crb < 1.3,
        "4Q " + qa.op.toFixed(1) + " · " + qb.op.toFixed(1) + "조, 2027 " + a.toFixed(0) + " · " + b.toFixed(0) + "조(" + cra.toFixed(2) + "·" + crb.toFixed(2) + "배)");
      const mk = M.CONS.mkt.y27.map((t) => ({ tam: t[1], r: M.marketCheck(C, t[1]) }));
      add(G, "2027 시장 규모 대조: 가격 배수를 넣어 다시 계산한 두 회사 매출 합 = 3Q26 점유율 × 업계 전망(1e-6), 중심이 전제한 점유율은 3Q26보다 높고 두 기관 전망의 배수 차이는 0.05 안",
        mk.every((k) => near((k.r.fit.skh.years[0].rev + k.r.fit.sec.years[0].rev) / 1.335 / k.tam, k.r.share0, 1e-6) && k.r.share > k.r.share0 && k.r.mult < 1) && Math.abs(mk[0].r.mult - mk[1].r.mult) < 0.05,
        "점유율 " + (mk[0].r.share0 * 100).toFixed(0) + "% → " + (mk[0].r.share * 100).toFixed(0) + "%, 가격 ×" + mk[0].r.mult.toFixed(2));
      const fa = off.slice(), fb = off.slice(); fa[M.IDX.fx] = 0; fb[M.IDX.fx] = 2;
      const ra = M.evaluate("skh", fa).years, rb = M.evaluate("skh", fb).years;
      add(G, "환율 단계를 바꾸면 메모리 매출이 환율 비율만큼 바뀐다(1,450 ÷ 1,335)", ra.every((y, t) => near(y.rev / rb[t].rev, 1450 / 1335, 1e-12)), (1450 / 1335).toFixed(4));
      const m = M.implied("skh", C), at = M.evaluate("skh", C, { priceMult: m }).value;
      add(G, "주가 역산: 찾은 가격 비율로 다시 계산한 적정가 = 기준주가(±0.1%)", Math.abs(at / M.CO.skh.price - 1) < 1e-3, m.toFixed(3));
      const pay = ["skh", "sec"].every((co) => { const lo = M.evaluate(co, C, { payout: 0.2 }), hi = M.evaluate(co, C, { payout: 0.8 }); return Math.abs(lo.value / hi.value - 1) < 0.1 && lo.years[2].bps > hi.years[2].bps && lo.years[2].fin > hi.years[2].fin; });
      add(G, "환원 중립성: 환원율 20%↔80%면 BPS·이자수익은 달라도 적정가 차이는 10% 미만(쌓은 현금이 3%만 버는 만큼만 남음)", pay, "");
      const Lc = M.chol(M.CORR), back = M.CORR.every((row, i) => row.every((v, j) => { let s2 = 0; for (let k = 0; k < M.NV; k++) s2 += Lc[i][k] * Lc[j][k]; return Math.abs(s2 - v) < 1e-9; }));
      const S1 = M.simulate(3000, 11, true), S2 = M.simulate(3000, 11, true), pOk = M.PROB.every((p) => Math.abs(p.reduce((x, y) => x + y, 0) - 1) < 1e-9);
      const freq = [0, 0, 0, 0, 0]; S1.draws.forEach((l) => freq[l[M.IDX.ai]]++);
      add(G, "몬테카를로: 상관행렬 = L·Lᵀ(촐레스키), 단계 확률 합 1, 같은 시드면 같은 결과, 뽑힌 AI 단계 비율이 확률의 ±3%p", back && pOk && S1.skh.p50 === S2.skh.p50 && freq.every((f, k) => Math.abs(f / 3000 - M.PROB[M.IDX.ai][k]) < 0.03), "");
    }

    if (MemFlows) {
      const G = "메모리 시나리오", ok = ["000660", "005930"].every((k) => {
        const x = MemFlows[k], S = x.series, n = S.length, fx = S.map((q) => q[2]), ry = S.map((q) => q[1]);
        const mx = Fin.sum(fx) / n, my = Fin.sum(ry) / n, sxx = Fin.sum(fx.map((v) => (v - mx) * (v - mx))), sxy = Fin.sum(fx.map((v, i) => (v - mx) * (ry[i] - my))), syy = Fin.sum(ry.map((v) => (v - my) * (v - my)));
        const monthOk = x.month.every((m) => Math.abs(m[1] + m[2] + m[3] + m[4]) < 0.02);
        const cumOk = Math.abs(Fin.sum(x.month.map((m) => m[1])) - x.cumF) < 0.5;
        return Math.abs(sxy / sxx - x.beta) < 1e-3 && Math.abs(sxy * sxy / (sxx * syy) - x.r2) < 1e-3 && monthOk && cumOk;
      });
      add(G, "외국인 수급: 일별 수익률 ~ 외국인 순매수 회귀의 기울기·R²를 다시 계산해 일치, 월별 외국인 + 기관 + 개인 + 기타 = 0, 월별 외국인 합 ≈ 누적", ok, "R² " + MemFlows["000660"].r2.toFixed(2) + " · " + MemFlows["005930"].r2.toFixed(2));
    }
    if (MemDrivers && MemDriversData && MemScen && Stats) {
      const E = MemDrivers, D = MemDriversData, M = MemScen, G = "메모리 시나리오", C = M.CENTRAL;
      /* 수급 요인 */
      const fitOk = ["skh", "sec"].every((co) => ["F", "R"].every((w) => {
        const r = E.flowFit(D, co, w), y = D.flow[E.CODES[co]][w], s2 = Stats.mlr(D.flow.X, y);
        const orth = [0, 1, 2, 3].every((j) => Math.abs(D.flow.X.reduce((a, x, t) => a + x[j] * r.resid[t], 0)) < 1e-8 * D.flow.X.length);
        return r.b.every((b, i) => near(b, s2.b[i], 1e-9)) && near(r.r2, s2.r2, 1e-9) && Math.abs(Fin.sum(r.resid)) < 1e-9 && orth;
      }));
      add(G, "수급 요인 회귀: 계수·R²가 통계 모듈(Stats.mlr)의 독립 계산과 일치, 잔차 합 0, 잔차 ⟂ 동인 4개(59거래일)", fitOk && D.flow.days.length === 59 && D.flow.X.every((x) => x.length === 4), "R² " + E.flowFit(D, "skh", "R").r2.toFixed(2) + " · " + E.flowFit(D, "sec", "R").r2.toFixed(2));
      const sh = E.flowFit(D, "sec", "R").shap, one = E.shapleyR2(D.flow.X.map((x) => [x[1]]), D.flow["005930"].R), r1 = E.ols(D.flow.X.map((x) => [x[1]]), D.flow["005930"].R);
      add(G, "섀플리 R²: 동인 몫의 합 = 전체 R², 동인이 하나면 몫 = 그 회귀의 R²", near(Fin.sum(sh.share), sh.total, 1e-9) && near(sh.total, E.flowFit(D, "sec", "R").r2, 1e-9) && near(one.share[0], r1.r2, 1e-12), sh.share.map((v) => v.toFixed(3)).join("·"));
      const z = E.flowScenario(D, "skh", [0, 0, 0, 0], M), a = E.flowScenario(D, "skh", [10, -5, 3, 1]), b2 = E.flowScenario(D, "skh", [20, -10, 6, 2]), nv = D.flow.nov, i0 = D.flow.days.indexOf(nv.from), i1 = D.flow.days.indexOf(nv.to);
      const novOk = [0, 1, 2, 3].every((k) => Math.abs(Fin.sum(D.flow.X.slice(i0, i1 + 1).map((x) => x[k])) - nv.dx[k]) < 1e-3) && nv.n === i1 - i0 + 1;
      const rate = E.flowScenario(D, "sec", [40, 0, 0, 0], M);
      add(G, "수급 시나리오: 동인 변화 0이면 매매·수익률·적정가 변화 0, 동인을 두 배로 하면 결과도 두 배(선형), 금리 +40bp → 자기자본비용 +20bp(전이율 0.5)로 적정가 하락, '11월 재현' = 일별 동인의 합", z.F === 0 && z.R === 0 && Math.abs(z.dValue) < 1e-12 && near(b2.F, 2 * a.F, 1e-12) && near(b2.R, 2 * a.R, 1e-12) && near(rate.dCoe, 0.002, 1e-12) && rate.dValue < 0 && novOk, "금리 +40bp 삼성 " + (rate.dValue * 100).toFixed(2) + "%");
      /* 가격 이력과 방법 */
      const S = E.aspSeries(D), yrsOk = S.years.length === 20 && S.years.every((y, i) => y === 2007 + i), BU = E.busts(D), b0 = BU.list[0];
      add(G, "가격 이력: Micron D램 ASP 2007~2026 20년이 빠짐없음, 하강기 2007~09 누적 = 0.77 × 0.49 × 0.48 − 1, 하강기 평균은 누적 배수의 기하평균", yrsOk && near(b0.f, 0.77 * 0.49 * 0.48, 1e-12) && b0.len === 3 && near(BU.avgF, Math.exp(Fin.sum(BU.list.map((q) => Math.log(q.f))) / BU.list.length), 1e-12), "하강기 " + BU.list.length + "번, 평균 " + ((BU.avgF - 1) * 100).toFixed(0) + "%");
      const BT = E.backtest(D, 2013), rw = BT.find((q) => q.id === "rw"), dr = BT.find((q) => q.id === "drift"), k0 = S.years.indexOf(2013);
      const rwR = Math.sqrt(Fin.sum(S.d.slice(k0).map((v) => v * v)) / (S.d.length - k0)), drF = Fin.sum(S.d.slice(0, k0)) / k0;
      add(G, "표본 밖 검증: 무작위 보행 예측 = 0이라 오차 = 실제 변화의 제곱평균제곱근, 원가 추세의 첫 예측 = 2012년까지 평균, 그해 자료를 쓰지 않음(14번)", rw.fc.every((f) => f === 0) && near(rw.rmse, rwR, 1e-12) && near(dr.fc[0], drF, 1e-12) && BT.every((q) => q.n === 14 && q.hit <= q.n), "무작위 보행 " + rw.rmse.toFixed(3));
      const RG = E.regime(S.d), up = S.d.map((v) => v > 0); let nu = 0, uu = 0; for (let t = 1; t < up.length; t++) if (up[t - 1]) { nu++; if (up[t]) uu++; }
      add(G, "국면 지속(2국면 마르코프): 상승→상승 확률 = (횟수 + 1)/(상승 해 + 2), 정상분포의 상승 몫 = (1 − p_dd)/(2 − p_uu − p_dd)", near(RG.puu, (uu + 1) / (nu + 2), 1e-12) && nu === RG.nu && near(RG.piUp * (1 - RG.puu) , (1 - RG.piUp) * (1 - RG.pdd), 1e-12), "p_uu " + RG.puu.toFixed(2) + " · p_dd " + RG.pdd.toFixed(2));
      const P = E.paths(D, M), sd = P.find((q) => q.id === "sd"), vs = E.valueByPath(M, "skh", sd.idx), lo = E.valueByPath(M, "skh", sd.idx.map((v) => v * 0.8));
      const same = ["skh", "sec"].every((co) => near(M.evaluate(co, C, { dCoe: 0, dTax: 0, pxPath: { conv: [1, 1, 1], nand: [1, 1, 1] } }).value, M.evaluate(co, C).value, 1e-12));
      add(G, "가격 경로 넣기: 수요-공급(중심) 경로를 넣으면 중심 적정가와 같음, 경로를 20% 낮추면 적정가 하락, 덧씌우기 0이면 값이 그대로, 법인세·자기자본비용을 올리면 하락", near(vs.value, M.evaluate("skh", C).value, 1e-12) && lo.value < vs.value && same && M.evaluate("skh", C, { dTax: 0.01 }).value < vs.value && M.evaluate("skh", C, { dCoe: 0.01 }).value < vs.value && P.length === 7, "방법 " + P.length + "개");
      const KC = E.kCheck(D, M);
      add(G, "부족 국면 점검: 2026 말 갭 −8%를 가격식에 넣은 값 = exp(8.54 × 0.08), 필요한 k로 다시 넣으면 Micron FY2026 실제(2.8배)", near(KC.model, Math.exp(M.K.short * 0.08), 1e-12) && near(Math.exp(-KC.kNeeded * M.START.gap.conv), KC.actual, 1e-12), "필요 k " + KC.kNeeded.toFixed(1));
      /* 정책 */
      const IT = E.policyItems(D, "skh", M, 0.04), st = IT.find((q) => q.id === "stt"), fd = IT.find((q) => q.id === "fund"), co0 = M.evaluate("skh", C).coe;
      const comp = E.policyScenario(IT, ["stt", "div", "fund"]), dv = IT.find((q) => q.id === "div");
      add(G, "정책: 거래세 영향 = −0.05%p × 회전율 ÷ 자기자본비용, 증안펀드 = 기울기 × 10.76조 × 시총 비중, 묶음의 적정가 효과는 곱, 수급 효과는 합", near(st.value, -0.0005 * D.policy.turnover["000660"] / co0, 1e-12) && near(fd.short, 0.04 * 10.76 * D.policy.mcap["000660"] / D.policy.fund.kospiCap, 1e-12) && near(comp.value, (1 + st.value) * (1 + dv.value) - 1, 1e-12) && near(comp.short, fd.short, 1e-12), "거래세 " + (st.value * 100).toFixed(2) + "%");
    }



    if (MemMicron && MemScen) {
      const U = MemMicron, M = MemScen, G = "메모리 시나리오", C = M.CENTRAL, S = U.summary(), m = U.MU;
      add(G, "마이크론 FQ1-27: 사업부 매출 합 ≈ 총매출(반올림 5백만 달러 안), 비GAAP 영업이익률 = 영업이익 ÷ 매출, 가이던스 증가율 = 가이던스 ÷ 매출 − 1, D램 + 낸드 몫 ≤ 1",
        Math.abs(S.segSum - m.rev) <= 5 && near(S.om, m.opN / m.rev, 1e-12) && near(S.guideQoq, m.guide.rev / m.rev - 1, 1e-12) && S.dramShare + S.nandShare <= 1,
        "영업이익률 " + (S.om * 100).toFixed(1) + "% · 가이던스 +" + (S.guideQoq * 100).toFixed(1) + "%");
      const H = U.hbmTam(M), y0 = M.industry(C)[0], mono = H.byAi.every((q, i) => i === 0 || q.mult < H.byAi[i - 1].mult);
      add(G, "마이크론 HBM 시장 3배: 모형 배수 = (1 + HBM 공급) × HBM 가격, 필요한 가격 배수를 곱하면 정확히 3배, AI 단계가 불리할수록 배수가 작고 동등 단계는 1~5 안",
        near(H.center.mult, (1 + y0.s.hbm) * y0.price.hbm, 1e-12) && near(H.center.mult * H.need, m.hbmTam.mult, 1e-12) && mono && H.aiEq >= 1 && H.aiEq <= 5,
        "중심 " + H.center.mult.toFixed(2) + "배 · 동등 단계 " + H.aiEq.toFixed(1));
      const O = U.overlays(M), byId = {}; O.forEach((r) => { byId[r.id] = r; });
      const one = ["skh", "sec"].every((co) => near(M.evaluate(co, C, { pxPath: { hbm: [1, 1, 1], nand: [1, 1, 1] } }).value, M.evaluate(co, C).value, 1e-12) && near(byId.base[co].value, M.evaluate(co, C).value, 1e-12));
      const up = ["skh", "sec"].every((co) => byId.hbm[co].dv > 0 && byId.nand[co].dv > 0 && byId.both[co].value > Math.max(byId.hbm[co].value, byId.nand[co].value));
      const N = U.nandHold(M), nOk = near(N.center[0] * N.mult[0], 1, 1e-12) && near(N.center[1] * N.mult[1], 1, 1e-12);
      add(G, "마이크론 덧씌우기: 배수 1이면 중심 적정가와 같음, HBM·낸드 가격을 올리면 두 회사 모두 상승하고 둘 다 넣은 값이 가장 큼, 낸드 경로는 2027·2028년 1.00",
        one && up && nOk, "하이닉스 " + (byId.both.skh.dv * 100).toFixed(1) + "% · 삼성 " + (byId.both.sec.dv * 100).toFixed(1) + "%");
      const SP = U.hbmSplit(M), MX = U.matrix(M), q1 = ["skh", "sec"].every((co) => near(M.evaluate(co, C, { qPath: { hbm: [1, 1, 1], conv: [1, 1, 1], nand: [1, 1, 1] } }).value, M.evaluate(co, C).value, 1e-12));
      const spOk = SP.every((r) => near(r.px * r.q, H.need, 1e-12)) && near(SP[0].skh.dv, byId.hbm.skh.dv, 1e-12) && SP[0].skh.dv > SP[1].skh.dv && SP[1].skh.dv > SP[2].skh.dv;
      const mxOk = MX.length === 6 && MX.filter((r) => r.prod === "범용 D램").every((r) => r.effect === null) && near(MX[0].effect.skh, byId.hbm.skh.dv, 1e-12) && near(MX[4].effect.sec, byId.nand.sec.dv, 1e-12) && MX[1].effect.skh > 0 && MX[5].effect.skh < 0;
      add(G, "제품별 가격·수요공급 분리: 물량 배수 1이면 중심과 같음, HBM 시장 3배의 가격 배수 × 물량 배수 = 필요한 배수, 같은 배수라도 가격으로 채울 때가 물량보다 크고(원가가 따라오지 않음), 여섯 칸 중 범용 D램 두 칸은 덧씌우지 않음",
        q1 && spOk && mxOk, "가격 " + (SP[0].skh.dv * 100).toFixed(1) + "% · 물량 " + (SP[2].skh.dv * 100).toFixed(1) + "%");
    }

    /* ---------- Expert 구역 공용 계산(행렬·주성분·회귀) ---------- */
    if (ExpertMath && Stats) {
      const XM = ExpertMath, G = "Expert 공용 계산";
      const A = [[2, 1, 0.5], [1, 3, 0.2], [0.5, 0.2, 1.5], [1.2, 0.7, 2.2], [0.3, 2.5, 0.9], [1.8, 1.1, 0.4]];
      const st = XM.standardize(A), zc = XM.T(st.Z), R = XM.corrMatrix(A);
      const zOk = zc.every((c) => Math.abs(XM.mean(c)) < 1e-12 && near(XM.sd(c), 1, 1e-12)), rOk = near(R[0][1], Stats.corr(A.map((r) => r[0]), A.map((r) => r[1])), 1e-12) && R.every((row, i) => near(row[i], 1, 1e-12));
      const Ev = XM.eig(R), recon = XM.mul(XM.mul(XM.T(Ev.vectors), Ev.values.map((v, i) => Ev.values.map((_, j) => (i === j ? v : 0)))), Ev.vectors);
      add(G, "표준화하면 열 평균 0·표준편차 1, 상관행렬 = 쌍별 상관, 고유분해 V Λ Vᵀ로 상관행렬을 되살림", zOk && rOk && R.every((row, i) => row.every((v, j) => near(v, recon[i][j], 1e-10))), "λ " + Ev.values.map((v) => v.toFixed(2)).join(" · "));
      const P = XM.pca(A, { k: 3 }), varOk = [0, 1, 2].every((k) => near(XM.sd(P.scores.map((s) => s[k])) ** 2, P.values[k], 1e-9));
      const orth = Math.abs(P.vectors[0].reduce((a, v, j) => a + v * P.vectors[1][j], 0)) < 1e-10;
      add(G, "주성분: 설명 몫 합 1, 점수의 분산 = 고유값, 주성분 방향끼리 직교", near(P.explained.reduce((a, b) => a + b, 0), 1, 1e-12) && varOk && orth, P.explained.map((v) => (v * 100).toFixed(0) + "%").join(" · "));
      const q = (x) => 3 * x[0] * x[0] - 2 * x[0] * x[1] + 5 * x[1] + 7, g = XM.gradient(q, [1, 2], 0.5);
      const ys = A.map((r) => 1 + 2 * r[0] - r[1] + 0.5 * r[2]), o = XM.ols(A, ys, ["a", "b", "c"]), m = Stats.mlr(A, ys);
      const orthX = [[1, 1], [1, -1], [-1, 1], [-1, -1]], vf = XM.vif(orthX);
      add(G, "중심 차분 기울기가 2차식의 해석 미분과 같음, 오차 없는 자료의 회귀는 계수를 정확히 되찾고 Stats.mlr와 같음, 직교한 설명변수의 VIF = 1", near(g[0], 6 * 1 - 2 * 2, 1e-12) && near(g[1], -2 * 1 + 5, 1e-12) && [1, 2, -1, 0.5].every((b, i) => near(o.b[i], b, 1e-9) && near(m.b[i], o.b[i], 1e-12)) && vf.every((v) => near(v, 1, 1e-9)), "");
      const ms = XM.midpointSplit([10, 4], [0.1, 0.5], [30, 2], [0.4, 0.25]), ls = XM.logSplit([0.1, 0.6, 1.3], [0.2, 0.9, 1.3]);
      const msOk = ms.total.every((v, i) => near(v, [30 * 0.4 - 10 * 0.1, 2 * 0.25 - 4 * 0.5][i], 1e-12)) && near(ms.scale[0], 20 * 0.25, 1e-12) && near(ms.rate[0], 20 * 0.3, 1e-12);
      const lsOk = near(Math.exp(ls.total), (0.2 * 0.9 * 1.3) / (0.1 * 0.6 * 1.3), 1e-12) && near(ls.share.reduce((a, b) => a + b, 0), 1, 1e-12) && near(ls.dln[2], 0, 1e-15);
      add(G, "변화 분해: 중간점 분해의 매출 효과 + 이익률 효과 = 곱의 변화(교차항 없음), 로그 분해의 인수별 몫 합 = 1이고 exp(합) = 곱의 배율", msOk && lsOk, "");
      const Lx = [[0.1, 1, 2], [0.4, 0.5, 1.5], [0.2, 0.9, 3], [0.7, 0.3, 1.1], [0.5, 0.6, 2.2]], vs = XM.varShare(Lx), ysum = Lx.map((r) => r[0] + r[1] + r[2]);
      const cm = XM.cosineMatrix([[1, 0, 0], [0, 2, 0], [3, 3, 0]]);
      add(G, "분산 분해: 인수별 몫 합 = 1, 1ᵀC1 = 합 변수의 분산. 코사인 유사도: 자기 자신 1, 직교 0, 45도 1/√2", near(vs.share.reduce((a, b) => a + b, 0), 1, 1e-12) && near(vs.total, XM.sd(ysum) ** 2, 1e-12) && near(cm[0][0], 1, 1e-12) && near(cm[0][1], 0, 1e-12) && near(cm[0][2], Math.SQRT1_2, 1e-12), "");
      const sw = Array.from({ length: 92 }, (_, t) => Math.sin(2 * Math.PI * t / 23)), pp = XM.acfPeriod(sw, 40);
      const jf = (x) => [x[0] * x[1], x[0] + 3 * x[1] * x[1]], Jm = XM.jacobian(jf, [2, 3], [0.5, 0.5]);
      add(G, "시계열·야코비: 주기 23의 사인파에서 ACF 첫 봉우리 = 23, ρ(k)는 −1~1, 중심 차분 야코비가 2차식의 해석 미분과 같음", pp && pp.lag === 23 && pp.acf.every((v) => Math.abs(v) <= 1) && near(Jm[0][0], 3, 1e-12) && near(Jm[0][1], 2, 1e-12) && near(Jm[1][0], 1, 1e-12) && near(Jm[1][1], 18, 1e-12), pp ? pp.lag + "분기" : "");
      if (Cycle) {
        const per = [2, 5, 8].map((L) => { const p = XM.acfPeriod(Cycle.run(Object.assign({}, Cycle.DEFAULTS, { lead: L, quarters: 80 })).quarters.slice(8).map((q) => q.gpm), 40); return p ? p.lag : null; });
        const flat = Cycle.run(Object.assign({}, Cycle.DEFAULTS, { shock: 0, quarters: 80 })).quarters.map((q) => q.gpm);
        add(G, "반도체 사이클 Expert E1: 투자 시차가 길수록 주기가 길고(시차 2·5·8분기), 수요 충격이 없으면 이익률이 흔들리지 않음", per.every((v) => v) && per[0] < per[1] && per[1] < per[2] && Math.max.apply(null, flat) - Math.min.apply(null, flat) < 1e-9, per.join(" · ") + "분기");
      }
      if (PartsMap) {
        const PM = PartsMap, Am = PM.BASES.map((b) => PM.SEGS.map((s) => b.v[s.id] / 3)), Om = XM.cosineMatrix(Am), pv = PM.score().rows.map((r) => r.profit);
        const symOk = Om.every((r, i) => r.every((v, j) => near(v, Om[j][i], 1e-12) && v <= 1 + 1e-12 && v >= 0)), ApOk = Am.every((r) => r.reduce((a, x, j) => a + x * pv[j], 0) <= 5 * r.reduce((a, x) => a + x, 0));
        const eq = PM.score({ b: 1, r: 0, p: 0, raw: 0 }).rows.every((r, i) => near(r.profit, PM.SEGS[i].b, 1e-12));
        add(G, "부품 지도 Expert: 한 요인에만 가중치를 주면 수익성 = 그 요인 점수, 역량 겹침 행렬은 대칭이고 0~1, 도달 수익성 A p ≤ 5 × 도달 폭", symOk && ApOk && eq, "");
      }
      if (EquipMap) {
        const EM = EquipMap, Bm = EM.SEGS.map((s) => EM.COS.map((c) => (s.co[c[0]] || 0) / 2)), Mm = EM.SEGS.map((s) => EM.SCORE_KEYS.map((k) => s[k]));
        const wv = XM.T(Bm).map((r) => r.reduce((a, b) => a + b, 0)), br = EM.coBreadth();
        const ex = XM.T(Bm).map((r, j) => Mm[0].map((_, k) => r.reduce((a, x, i) => a + x * Mm[i][k], 0) / wv[j]));
        const okEx = ex.every((r) => r.every((v) => v >= 1 - 1e-12 && v <= 5 + 1e-12)), okW = br.every((b, j) => near(wv[j], b.main + 0.5 * b.part, 1e-12));
        add(G, "장비 지도 Expert: 업체별 참여 합 Bᵀ1 = 주력 수 + 0.5 × 참여 수(coBreadth와 일치), 참여 가중 평균 점수는 1~5 안", okEx && okW && wv.every((v) => v > 0), "");
      }
      const xa = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], xb = [2, 1, 4, 3, 6, 5, 8, 7, 10, 9], ye = xa.map((v, i) => 1 + 0.5 * v + 2 * xb[i] + [0.1, -0.2, 0.05, 0.3, -0.1, 0.2, -0.3, 0.1, 0, -0.15][i]);
      const nf = XM.nestedF(xa.map((v) => [v]), xa.map((v, i) => [v, xb[i]]), ye);
      add(G, "겹친 회귀 F 검정: F = [(R²₁ − R²₀) ÷ q] ÷ [(1 − R²₁) ÷ (n − k₁)], 실제로 쓰인 변수를 더하면 p값이 아주 작음", nf && near(nf.F, ((nf.r2u - nf.r2r) / 1) / ((1 - nf.r2u) / (10 - 3)), 1e-9) && nf.p < 0.001 && nf.df1 === 1 && nf.df2 === 7, nf ? "F " + nf.F.toFixed(0) : "");
      const Xs3 = A.map((r) => r.slice()), ys3 = A.map((r, i) => 0.3 * r[0] - r[1] + 0.8 * r[2] + [0.2, -0.1, 0.3, -0.25, 0.05, -0.2][i]);
      const sh3 = XM.shapleyR2(Xs3, ys3), fw = XM.fwl(A.map((r) => r[0]), ys3, A.map((r) => [r[1], r[2]])), ol3 = XM.ols(Xs3, ys3, ["a", "b", "c"]);
      add(G, "섀플리 R²: 몫의 합 = 전체 R², 프리시-워-러벨: 잔차끼리 기울기 = 전체 회귀의 계수", sh3 && near(sh3.share.reduce((a, b) => a + b, 0), sh3.total, 1e-12) && near(sh3.total, ol3.r2, 1e-9) && fw && near(fw.slope, ol3.b[1], 1e-9), sh3 ? "R² " + sh3.total.toFixed(3) : "");
      if (MnaData) {
        const ds = MnaData.dots.filter((d) => d[1] != null && d[2] > 0 && d[3] > 0), gs = Array.from(new Set(ds.map((d) => d[0])));
        const Wm = ds.map((d) => [Math.log(d[3])].concat(gs.slice(1).map((g) => (d[0] === g ? 1 : 0)))), ym = ds.map((d) => Math.log(d[2]));
        const om = XM.ols(ds.map((d, i) => [d[1]].concat(Wm[i])), ym, ["s"].concat(Wm[0].map((_, j) => "w" + j))), fm = XM.fwl(ds.map((d) => d[1]), ym, Wm);
        const Rm = XM.corrMatrix(Object.values(MnaData.cos).map((c) => [c.evebit > 0 ? Math.log(c.evebit) : null, c.fcfy, c.pbr > 0 ? Math.log(c.pbr) : null, c.cagr, c.opm, c.vote != null ? c.vote : c.grp, c.netcash]).filter((r) => r.every((v) => v != null && isFinite(v))));
        const lm = XM.eig(Rm).values.map((v) => Math.max(0, v)), prm = Math.pow(lm.reduce((a, b) => a + b, 0), 2) / lm.reduce((a, b) => a + b * b, 0);
        add(G, "경영권 스크리닝 Expert: 일곱 지표 고윳값 합 = 7, 참여비가 1~7 안, 업종 더미 회귀의 지분 계수 = FWL 기울기", near(lm.reduce((a, b) => a + b, 0), 7, 1e-9) && prm >= 1 && prm <= 7 && om && fm && near(om.b[1], fm.slope, 1e-9), "참여비 " + prm.toFixed(2));
      }
      {
        const bs = XM.bridgeShapley(10, [4, -3]), bl = Sectors && Sectors.companies.hhi ? Sectors.companies.hhi.notes.backlog : null, bt = bl ? XM.bridgeShapley(bl.open, [bl.merger, bl.new, -bl.delivered]) : null;
        const two = 0.5 * (Math.log(14 / 10) + Math.log(11 / 7));
        add(G, "잔고 다리 섀플리: 두 흐름이면 몫 = 두 순서의 평균, 몫의 합 = ln(B₁ ÷ B₀)(수주잔고 다리에서도)", bs && near(bs.phi[0], two, 1e-12) && near(bs.phi[0] + bs.phi[1], Math.log(11 / 10), 1e-12) && (!bl || (bt && near(bt.phi.reduce((a, b) => a + b, 0), Math.log(bl.close / bl.open), 1e-12))), bt ? "합병 몫 " + (bt.phi[0] * 100).toFixed(1) + "%p" : "");
      }
      {
        const b0 = [150, 0.5, 0.5, 100], lnG = (u) => { const p = b0.map((v, i) => v * Math.exp(u[i])); return Math.log(p[0] / p[1] / (1 - p[2]) - p[3]); }, el = XM.gradient(lnG, [0, 0, 0, 0], 1e-5), Rr = 600, Gg = 500;
        add(G, "읽기 노트 Expert: 필요 매출 R = C ÷ s ÷ (1 − m)의 간극 탄력성(수치 기울기) = [R/G, −R/G, (R/G)·m/(1−m), −A/G]", [Rr / Gg, -Rr / Gg, Rr / Gg, -100 / Gg].every((v, i) => near(el[i], v, 1e-6)), el.map((v) => v.toFixed(2)).join(" · "));
      }
      if (Three) {
        const ty = Three.run(Three.DEFAULTS).years, fz = (y) => [y.r.margin, y.r.turnover, y.r.leverage], ls = XM.logSplit(fz(ty[0]), fz(ty[ty.length - 1]));
        add(G, "세 재무제표 Expert E2: 해마다 ROE = 순이익률 × 총자산회전율 × 재무레버리지, 로그 분해의 합 = ln(ROE₂₀₃₀ ÷ ROE₂₀₂₆)", ty.every((y) => near(y.r.roe, y.r.margin * y.r.turnover * y.r.leverage, 1e-12)) && near(ls.dln.reduce((a, b) => a + b, 0), Math.log(ty[ty.length - 1].r.roe / ty[0].r.roe), 1e-12), (ls.total * 100).toFixed(1) + "%p");
      }
      if (KpiTree) {
        const KL = KpiTree.LEAVES, KK = KpiTree.KEYS, kP = KK.map((k) => KL[k].plan), kA = KK.map((k) => KL[k].act), kf = (x) => { const v = {}; KK.forEach((k, i) => { v[k] = x[i]; }); return KpiTree.calc(v).roic; };
        const ksh = KpiTree.shapley(KL, "roic"), gm = XM.jacobian((x) => [kf(x)], kP.map((p, i) => (p + kA[i]) / 2), kP.map((v) => Math.abs(v) * 1e-5))[0], tm = gm.reduce((s, g, i) => s + g * (kA[i] - kP[i]), 0);
        add(G, "KPI 트리 Expert E1: 중간점 기울기 × 변화의 합이 섀플리 총차이(실적 ROIC − 계획 ROIC)와 0.01%p 안에서 같다", Math.abs(tm - ksh.total) < 0.01 && near(ksh.total, kf(kA) - kf(kP), 1e-9), tm.toFixed(3) + " / " + ksh.total.toFixed(3));
      }
      if (PlanRisk) {
        const px = PlanRisk.DEFAULTS, PK = PlanRisk.KEYS, sg = PK.map((k) => px.drivers[k].sd / 100);
        const pop = (z) => { const v = {}; PK.forEach((k, j) => { v[k] = px.drivers[k].plan * Math.exp(sg[j] * z[j] - sg[j] * sg[j] / 2); }); return PlanRisk.pnl(v, px).op; };
        const pg = XM.gradient(pop, PK.map(() => 0), 1e-4), pRg = px.corr.map((r) => r.reduce((s, v, j) => s + v * pg[j], 0)), pV = pg.reduce((s, v, i) => s + v * pRg[i], 0);
        const pc = pg.map((v, i) => v * pRg[i] / pV), ps = PlanRisk.simulate(px);
        add(G, "사업계획 달성 확률 Expert E1: 델타 방법 오일러 기여의 합 = 1, 시뮬레이션 회귀 기여와 2%p 안, √gᵀRg가 시뮬레이션 표준편차와 2% 안", near(pc.reduce((a, b) => a + b, 0), 1, 1e-12) && pc.every((v, i) => Math.abs(v - ps.contrib[i].share) < 0.02) && Math.abs(Math.sqrt(pV) / ps.sd - 1) < 0.02, Math.sqrt(pV).toFixed(1) + " / " + ps.sd.toFixed(1));
      }
      if (Budget) {
        const bA = Budget.analyze(Budget.DEFAULTS), bE = bA.E, bm = bE.filter((e) => e.it.must), bc = bE.filter((e) => !e.it.must && e.ce > 0).sort((a, b) => b.ce / b.it.cost - a.ce / a.it.cost);
        const bmc = bm.reduce((s, e) => s + e.it.cost, 0), bmv = bm.reduce((s, e) => s + e.ce, 0);
        const blp = (b) => { let left = b - bmc, v = bmv, lam = null; bc.forEach((e) => { const t = Math.min(1, Math.max(left, 0) / e.it.cost); v += t * e.ce; left -= t * e.it.cost; if (lam === null && t < 1) lam = e.ce / e.it.cost; }); return { v: v, lam: lam }; };
        const l30 = blp(30), dualV = l30.lam * (30 - bmc) + bmv + bc.reduce((s, e) => s + Math.max(0, e.ce - l30.lam * e.it.cost), 0);
        add(G, "비용예산 Expert E1: 모든 한도에서 정수 최적 ≤ LP 완화, 30억에서 쌍대 목적값 = LP 최적(강한 쌍대성)", bA.frontier.every((f) => f.v === null || f.v <= blp(f.b).v + 1e-9) && near(dualV, l30.v, 1e-9), "LP " + l30.v.toFixed(3) + " · λ " + l30.lam.toFixed(3));
      }
      {
        const R0 = [100, 50], c0 = [0.6, 0.4], R1 = [120, 40], c1 = [0.55, 0.45], mx = XM.mixSplit(R0, c0, R1, c1);
        let plOk = true, plTxt = "";
        if (Pl) {
          const pr = Pl.sample(), su = (mo, side) => { const o = { rev: 0, mat: 0, lab: 0, ovh: 0, sga: 0 }; for (let i = 0; i < 9; i++) Object.keys(o).forEach((k) => { o[k] += mo[i][side][k]; }); return o; };
          const pd = Pl.BUS.map((b) => { const mo = Pl.cube(pr, b); return { p: Pl.derive(su(mo, "plan")), a: Pl.derive(su(mo, "act")) }; });
          const pm = XM.mixSplit(pd.map((d) => d.p.rev), pd.map((d) => d.p.cmr), pd.map((d) => d.a.rev), pd.map((d) => d.a.cmr));
          const co = Pl.cube(pr, "전사"), cb = Pl.bridge(su(co, "plan"), su(co, "act")), rateSum = pd.reduce((s, d) => s + Pl.bridge(d.p, d.a).items[1].v, 0);
          plOk = near(pm.vol + pm.mix + pm.rate, pm.total, 1e-9) && near(pm.rate, rateSum, 1e-9) && near(pm.mix + pm.rate, cb.items[1].v, 1e-9) && near(pm.vol, cb.items[0].v, 1e-9);
          plTxt = " · 손익 보고 믹스 " + pm.mix.toFixed(1);
        }
        add(G, "물량·믹스·비율 분해: 합 = 이익 변화, 월 손익 보고 9월 누계에서 비율 = 사업부별 공헌이익률 효과의 합, 믹스 + 비율 = 전사 공헌이익률 효과", near(mx.vol + mx.mix + mx.rate, mx.total, 1e-12) && plOk, "합 " + mx.total.toFixed(1) + plTxt);
      }
      if (Mgmt) {
        const sv = Mgmt.DIV.svc, u = sv.use, nu = XM.neumann([[0, u[1][0]], [u[0][1], 0]], sv.cost, 12), tt = nu.exact, ops = [2, 3, 4];
        const sh = [0, 1].map((i) => ops.map((j) => u[i][j] / ops.reduce((s, k) => s + u[i][k], 0))), N = u[0][1] * tt[0] - u[1][0] * tt[1];
        const rec = Mgmt.service(Mgmt.DIV, "reciprocal"), dir = Mgmt.service(Mgmt.DIV, "direct");
        const okN = nu.part[12].every((v, i) => near(v, tt[i], 1e-6)) && near(nu.rho, Math.sqrt(u[0][1] * u[1][0]), 1e-9) && rec.every((v, j) => near(v - dir[j], N * (sh[1][j] - sh[0][j]), 1e-9));
        add("관리회계", "관리회계 Expert E1: 노이만 급수 12항 = (I − A)⁻¹c, ρ(A) = √(u₁₂u₂₁), 상호배부 − 직접배부 = 순이전 × 분배 비율 차이", okN, "N " + N.toFixed(1) + " · A 차이 " + (rec[0] - dir[0]).toFixed(2));
      }
      if (Costs) {
        const cr = Costs.sample(), cx = cr.map((r) => r.vol), cy = cr.map((r) => r.cost), inf = XM.influence(cx.map((v) => [v]), cy), ols = Stats.linreg(cx, cy), mx = Stats.mean(cx), sx = cx.reduce((s, v) => s + (v - mx) * (v - mx), 0);
        const okH = inf.h.every((h, i) => near(h, 1 / cx.length + (cx[i] - mx) * (cx[i] - mx) / sx, 1e-9)) && near(inf.h.reduce((s, v) => s + v, 0), 2, 1e-9) && near(inf.b[1], ols.b, 1e-9);
        const i0 = 5, lo = Stats.linreg(cx.filter((_, j) => j !== i0), cy.filter((_, j) => j !== i0)), fitAll = cx.map((v) => ols.a + ols.b * v), fitLoo = cx.map((v) => lo.a + lo.b * v);
        const cookDirect = fitAll.reduce((s, v, j) => s + (v - fitLoo[j]) * (v - fitLoo[j]), 0) / (2 * inf.s2);
        const s0 = XM.shewhartArl(0, 3), e0 = XM.ewmaArl(0.2, 3, 0), e1 = XM.ewmaArl(0.2, 3, 1);
        add("원가·불량", "원가·불량 Expert: 지렛값 = 1/n + (x − x̄)²/Sxx(합 = 2), 쿡의 거리 = 한 달 뺀 적합값 이동 ÷ (p s²), 슈하트 ARL₀ 370.4, EWMA(0.2, 3) ARL₀ ≈ 559 · ARL(1σ) ≈ 10.8", okH && near(inf.cook[i0], cookDirect, 1e-9) && near(s0, 370.398, 1e-2) && Math.abs(e0 - 559.4) < 1 && Math.abs(e1 - 10.84) < 0.05, "D₅ " + inf.cook[i0].toFixed(4) + " · ARL " + e0.toFixed(1) + " · " + e1.toFixed(2));
      }
      if (Mbo) {
        const mt = Mbo.sampleTeams(), md = Mbo.distribution(mt, Mbo.DEFAULTS.grades, Mbo.DEFAULTS.pool), DV = ["생산본부", "연구소"], RS = ["B", "C", "D"], my = mt.map((q) => q.score);
        const mf = XM.nestedF(mt.map((q) => DV.map((v) => (q.div === v ? 1 : 0))), mt.map((q) => RS.map((v) => (q.rater === v ? 1 : 0))), my);
        const ss = my.reduce((s, v) => s + (v - md.d.mean) * (v - md.d.mean), 0);
        const okM = near(mf.r2r, md.byDiv.anova.ssb / ss, 1e-9) && near(mf.r2u, md.byRater.anova.ssb / ss, 1e-9) && near(mf.F, (md.byRater.anova.ssb - md.byDiv.anova.ssb) / (md.byRater.anova.ssw / 44), 1e-9);
        const ev = Mbo.evaluate(Mbo.DEFAULTS), k0 = Mbo.DEFAULTS.orgs[1].kpis[0], z = JSON.parse(JSON.stringify(Mbo.DEFAULTS)); z.orgs[1].kpis[0].act = k0.act - 0.1 * Math.abs(k0.tg - k0.th);
        const gain = Mbo.evaluate(z).orgs[1].total - ev.orgs[1].total, slope = 35 / 100 * 40 / Math.abs(k0.tg - k0.th) * 0.1 * Math.abs(k0.tg - k0.th);
        add("성과평가", "성과평가 Expert: 겹친 회귀 R²(본부·평가자) = 분산분석 SSB ÷ SST, F = 늘어난 SSB ÷ 평가자 잔차 분산, 원가율 기울기 = w ÷ Σw × 40 ÷ (목표 − 하한)", okM && near(gain, slope, 1e-9), "F " + mf.F.toFixed(2) + " · 기울기 " + gain.toFixed(2));
      }
      if (SemiTags) {
        const kc = SemiTags.CO.filter((c) => c[1] === "kr"), tg = Object.keys(SemiTags.TAG).filter((t) => kc.some((c) => c[3].indexOf(t) >= 0)), TM = kc.map((c) => tg.map((t) => (c[3].indexOf(t) >= 0 ? 1 : 0)));
        const DJ = XM.jaccard(TM), md = XM.mds(DJ, 2), grid = [];
        [6, 8, 10, 12].forEach((n) => [0.3, 0.5].forEach((g) => [0.45, 0.5, 0.55].forEach((e) => grid.push({ n: n, g: g, eps: e }))));
        const CC = XM.mapperConsensus(DJ, [md.X.map((x) => x[0]), md.X.map((x) => x[1]), DJ.map((r) => XM.mean(r))], grid);
        let pr = 0; for (let i = 0; i < CC.length; i++) for (let j = i + 1; j < CC.length; j++) if (CC[i][j] >= 0.8) pr++;
        const toy = XM.mapper([[0, 1, 5, 5], [1, 0, 5, 5], [5, 5, 0, 1], [5, 5, 1, 0]], [0, 1, 2, 3], { n: 2, g: 0.5, eps: 1.5 });
        const ix = (nm) => kc.findIndex((c) => c[0] === nm), okT = CC.every((r, i) => near(r[i], 1, 1e-12) && r.every((v, j) => near(v, CC[j][i], 1e-12))) && pr === 268 && CC[ix("리노공업")][ix("ISC")] >= 0.8 && CC[ix("티씨케이")][ix("한미반도체")] < 0.8 && toy.comps.length === 2 && toy.b1 === 0;
        add("반도체 기업 지도", "반도체 기업 지도 Expert E3: Mapper 공동 소속 행렬은 대각 1·대칭, 72번 중 80% 이상 같은 덩어리 268쌍, 떨어진 두 무리 예시는 덩어리 2개·고리 0", okT, "안정 쌍 " + pr);
      }
      if (Cash) {
        const cx = () => { const x = JSON.parse(JSON.stringify(Cash.DEFAULTS)); x.rcf.auto = false; return x; }, lowOf = (x) => Math.min.apply(null, Cash.forecast(x).daily.map((d) => d.cash));
        const m0 = lowOf(cx()), x1 = cx(); x1.sales["2026-10"] += 1; const x2 = cx(); x2.sales["2026-12"] += 1; const x3 = cx(); x3.stress.salesDrop = 30;
        const SK = Object.keys(Cash.DEFAULTS.sales), PD = [0.7, 0.25, 0.05]; let pn = 0, em = 0, tot = 0;
        (function rec(i, del, p) { if (i === SK.length) { const x = cx(); x.mc = { mult: {}, delay: del }; const m = lowOf(x); tot += p; em += p * m; if (m < x.minCash) pn += p; return; } for (let d = 0; d < 3; d++) { const nd = Object.assign({}, del); nd[SK[i]] = d; rec(i + 1, nd, p * PD[d]); } })(0, {}, 1);
        const okC = near(m0, 201.8, 1e-9) && near(lowOf(x1) - m0, -0.45, 1e-9) && near(lowOf(x2), m0, 1e-9) && near(lowOf(x3), m0, 1e-9) && near(tot, 1, 1e-12) && near(pn, 0.3, 1e-9) && em <= m0 && near(em, 157.595, 1e-6);
        add("13주 자금수지", "13주 자금수지 Expert: 저점 뒤 흐름(12월 매출·매출 −30%)은 최저 잔액에 영향 0, 10월 매출 1억당 −0.45, 회수 지연 243가지 상태의 확률 합 1 · 한도대출 필요 30% · E[최저] ≤ 지연 없는 경로", okC, "E[m] " + em.toFixed(2) + " · P " + pn.toFixed(3));
      }
      if (Capital) {
        const cx = Capital.DEFAULTS, T0 = Capital.tradeoff(cx), D0 = T0.opt.D, h = 5, MB = (D, y) => (Capital.shield(D + h, y) - Capital.shield(D - h, y)) / (2 * h), MC = (D, y) => (Capital.valueAt(D + h, y).cost - Capital.valueAt(D - h, y).cost) / (2 * h);
        const V = (D) => Capital.valueAt(D, cx).value, VDD = (V(D0 + h) - 2 * V(D0) + V(D0 - h)) / (h * h), v = cx.rollover, dh = v * 0.01, yp = Object.assign({}, cx, { rollover: v + dh }), ym = Object.assign({}, cx, { rollover: v - dh });
        const ift = -((MB(D0, yp) - MB(D0, ym)) - (MC(D0, yp) - MC(D0, ym))) / (2 * dh) / VDD, reopt = (Capital.tradeoff(yp).opt.D - Capital.tradeoff(ym).opt.D) / (2 * dh);
        const cp = Capital.cashPd(cx.debt, cx);
        add("적정 부채", "적정 부채 Expert: 최적점에서 한계 절세 = 한계 부실비용 = 세율, 음함수 정리의 dD*/d(차환 비율) = 다시 최적화한 값, t(4) 예측 부족 확률 > 정규", Math.abs(MB(D0, cx) - MC(D0, cx)) < 1e-3 && near(MB(D0, cx), cx.tax / 100, 1e-9) && Math.abs(ift / reopt - 1) < 0.02 && Stats.tCdf(cp.z, 4) > cp.pdShort && near(Stats.tCdf(cp.z, 4), 0.0790053, 1e-4), "D* " + D0.toFixed(0) + " · IFT " + ift.toFixed(2) + " · 재최적 " + reopt.toFixed(2));
      }
      {
        const mu = Math.log(0.3), sg = 1.6, rg = Stats.rng(11), xs = Array.from({ length: 40000 }, () => Math.exp(mu + sg * rg.normal())), tot = xs.reduce((a, b) => a + b, 0);
        const ls = XM.lognormShare(mu, sg, 10), simC = xs.filter((v) => v <= 10).length / xs.length, simV = xs.filter((v) => v <= 10).reduce((a, b) => a + b, 0) / tot;
        const ev = XM.envelopeCuts([0.001, 0.005, 0.02, 0.2], [0.03, 0.025, 0.02, 0.018]), skip = XM.envelopeCuts([0.001, 0.015, 0.02, 0.2], [0.03, 0.025, 0.02, 0.018]);
        const okD = Math.abs(ls.count - simC) < 0.01 && Math.abs(ls.value - simV) < 0.03 && ev.cuts.every((v, i) => near(v, [0.8, 3, 90][i], 1e-9)) && skip.lines.join() === "0,2,3" && near(skip.cuts[0], 1.9, 1e-9);
        add("위임전결", "위임전결 Expert: 로그정규 건수 몫 Φ(z)·금액 몫 Φ(z − σ) = 표본 4만 건, 아래 포락선 바뀌는 점 Δc ÷ Δr = 0.8·3·90, 비용 대비 효과가 작은 단계는 빠짐", okD, "금액 몫 " + ls.value.toFixed(3) + " · 표본 " + simV.toFixed(3));
      }
      if (Sectors) {
        const CO = Sectors.companies, ok7 = Sectors.order.every((k) => { const I = CO[k].is, B = CO[k].bs, f = [I.ni["2025"] / I.rev["2025"], I.rev["2025"] / B.ta["2025"], B.ta["2025"] / B.te["2025"]]; return f.every((v) => v > 0) && near(Math.log(f[0] * f[1] * f[2]), Math.log(I.ni["2025"] / B.te["2025"]), 1e-12); });
        add(G, "업종별 재무제표 Expert E2: 7곳 모두 세 인수가 양수라 로그를 쓸 수 있고, ln 세 인수의 합 = ln ROE", ok7, "");
      }
      if (Samsung) {
        const S = Samsung.seg, segs = ["DX", "DS", "SDC", "Harman"], r0 = segs.map((k) => S["2Q25"].rev[k]), r1 = segs.map((k) => S["2Q26"].rev[k]);
        const sp = XM.midpointSplit(r0, segs.map((k, i) => S["2Q25"].op[k] / r0[i]), r1, segs.map((k, i) => S["2Q26"].op[k] / r1[i]));
        const tot = sp.total.reduce((a, b) => a + b, 0), dOp = Samsung.is.op["2Q26"] - Samsung.is.op["2Q25"];
        add(G, "삼성전자 Expert E1: 부문별 매출 효과 + 이익률 효과의 합 = 부문 영업이익 변화 합, 전사 영업이익 변화와 0.1조원 안에서 일치", near(tot, segs.reduce((a, k) => a + S["2Q26"].op[k] - S["2Q25"].op[k], 0), 1e-3) && Math.abs(tot - dOp) < 1e5, (tot / 1e6).toFixed(1) + "조");
      }
    }

    /* ---------- 반도체 기업 지도: 기술 유사성(자카드 + 고전적 MDS) ---------- */
    if (SimMap) {
      const M = SimMap, G = "반도체 기업 지도";
      const j1 = M.jaccard(["a", "b", "c"], ["b", "c", "d"]), sym = M.jaccard(["a", "x"], ["x", "y", "z"]) === M.jaccard(["x", "y", "z"], ["a", "x"]);
      add(G, "자카드 유사도 = 공통 ÷ 합집합: {a,b,c}·{b,c,d} = 0.5, 같으면 1, 겹침 없으면 0, 순서를 바꿔도 같음", near(j1, 0.5, 1e-12) && M.jaccard(["a"], ["a"]) === 1 && M.jaccard(["a"], ["b"]) === 0 && sym, j1.toFixed(2));
      const P = [[0, 0], [1, 0], [1, 1], [0, 1], [0.5, 0.2]], Dq = P.map((a) => P.map((b) => Math.hypot(a[0] - b[0], a[1] - b[1]))), mq = M.mds(Dq, 2);
      const A = [[4, 1, 0.5], [1, 3, 0.2], [0.5, 0.2, 2]], E = M.eigSym(A);
      const eigOk = E.vectors.every((v, k) => A.every((row, i) => near(row.reduce((a, x, j) => a + x * v[j], 0), E.values[k] * v[i], 1e-9))) && E.values[0] >= E.values[1] && E.values[1] >= E.values[2];
      add(G, "고전적 MDS: 평면 위 다섯 점의 거리만 주면 같은 배치를 되살린다(스트레스 0), 야코비 고유분해 A·v = λ·v, 두 축 설명 몫 합 = 1", M.stress(Dq, mq.X) < 1e-9 && eigOk && near(mq.explained[0] + mq.explained[1], 1, 1e-9), "스트레스 " + M.stress(Dq, mq.X).toExponential(1));
      if (SemiTags) {
        const C = SemiTags.CO, names = new Set(C.map((c) => c[0])), tagsOk = C.every((c) => c[3].length >= 2 && c[3].every((t) => t in SemiTags.TAG));
        const kr = C.filter((c) => c[1] === "kr"), L1 = M.layout(kr.map((c) => c[3])), L2 = M.layout(kr.map((c) => c[3]));
        const same = L1.X.every((x, i) => x[0] === L2.X[i][0] && x[1] === L2.X[i][1]), nb = M.neighbors(L1.S, 0, 5);
        const nbOk = nb.length === 5 && nb.every((x, k) => x[0] !== 0 && (k === 0 || x[1] <= nb[k - 1][1]));
        add(G, "기술 태그: 회사 이름이 겹치지 않고 모든 태그가 사전에 있음, 같은 입력이면 같은 좌표, 이웃 목록은 자기 자신 없이 유사도 내림차순", names.size === C.length && tagsOk && same && nbOk, kr.length + "곳 · 두 축 " + Math.round((L1.explained[0] + L1.explained[1]) * 100) + "%");
      }
    }

    /* ---------- SAP CO 월마감 ---------- */
    if (CoClose) {
      const C = CoClose, G = "SAP CO 마감", r = C.close(), cyc = r.cycle, ccs = Object.keys(cyc.final);
      const zero = ["9000", "4200", "4100"].every((c) => Math.abs(cyc.final[c].V + cyc.final[c].F) < 1e-9);
      add(G, "배부 사이클(단계배부 3단계) 전후 원가 합계 보존, 공통·보조 원가센터 잔액 0", near(cyc.total, cyc.totalAfter, 1e-9) && zero && near(cyc.total, 2610, 1e-9), cyc.total.toFixed(1));
      const conv = r.products.reduce((s, p) => s + p.conv, 0), prod = ["2100", "2200", "2300"].reduce((s, c) => s + cyc.final[c].V + cyc.final[c].F, 0);
      const rateOk = r.rates.every((x) => near(x.rate, x.rateV + x.rateF, 1e-12) && near(x.rate * x.qty, x.cost, 1e-9));
      add(G, "실제 활동단가 = 변동 + 고정 단가, 단가 × 실제 활동량 = 원가센터 원가, 오더 가공비 합계 = 생산 원가센터 원가", rateOk && near(conv, prod, 1e-9), conv.toFixed(1));
      const abc = C.close(null, { sgaMethod: "abc" }), rev = C.close(null, { sgaMethod: "rev" }), op = r.opProfit;
      const sAbc = abc.copa.rows.reduce((s, x) => s + x.profit, 0), sRev = rev.copa.rows.reduce((s, x) => s + x.profit, 0);
      add(G, "CO-PA 세그먼트 이익 합계 = 매출 − 1차 원가 − 재료 = 영업이익(ABC·매출 비율 모두), 공헌이익 I ≥ II ≥ 세그먼트 이익", near(sAbc, op, 1e-9) && near(sRev, op, 1e-9) && near(op, 610, 1e-9) && abc.copa.rows.every((x) => x.cm1 >= x.cm2 && x.cm2 >= x.profit), op.toFixed(1));
      const t1 = C.close(null, { tpMethod: "cost", markup: 0.2 }).tp, k2 = abc.copa.rows.filter((x) => x.via === 1).reduce((s, x) => s + x.profit, 0);
      add(G, "이전가격: 원가가산법·재판매가격법 모두 공장 이익 + 법인 이익 = K2 세그먼트 이익, 가산율을 올리면 공장 이익만 는다", near(t1.cost_plus.total, k2, 1e-9) && near(t1.resale.total, k2, 1e-9) && t1.cost_plus.factory > abc.tp.cost_plus.factory, k2.toFixed(1));
      if (AdvViz) {
        const cut = [abc, rev].map((q) => { const d = C.flow(C.DATA, q), S = AdvViz.sankey(d), byCol = {}; S.nodes.forEach((n) => { byCol[n.col] = (byCol[n.col] || 0) + n.value; }); return S.balanced && Object.keys(byCol).length === 7 && Object.keys(byCol).every((k) => near(byCol[k], d.total, 1e-9)) && q.copa.rows.every((x, i) => near(S.nodes.find((n) => n.id === "S" + i).value, x.revenue - x.profit, 1e-9)); });
        const f = C.flow(C.DATA, r);
        add(G, "원가 흐름도: 일곱 열의 합이 모두 1차 원가 + 직접재료, 중간 마디는 들어온 양 = 나간 양, 끝의 세그먼트 원가 = 매출 − 세그먼트 이익(ABC·매출 비율)", cut.every(Boolean) && near(f.total, 3510, 1e-9), f.convAlloc.toFixed(1) + " / " + f.conv.toFixed(1));
      }
      const X = C.exitOptions(r), noK3 = r.copa.rows.filter((x) => x.customer.indexOf("K3") < 0).reduce((s, x) => s + x.cm1, 0) - r.copa.rows.reduce((s, x) => s + x.fixCost + x.sga, 0);
      add(G, "K3 선택지: 고정비를 그대로 두고 접은 이익 변화 = K3를 뺀 손익 − 지금 영업이익, 손익분기 비율에서 변화 0", near(noK3 - r.opProfit, X.closeKeep, 1e-9) && near(X.breakEven * X.loaded - X.row.cm1, 0, 1e-9), X.closeKeep.toFixed(1));
      const IB = C.inventoryBridge(C.DATA, r), IN = IB.normal, IA = IB.actual, IVr = C.inventory(C.DATA, r, "var"), S_ = (a, k) => a.reduce((s, x) => s + x[k], 0);
      const rawOk = IN.raw.every((m) => near(m.open + m.receipt, m.use_amt + m.end_amt, 1e-9) && near(m.use_std + m.use_diff, m.use_amt, 1e-9) && near(m.end_std + m.end_diff, m.end_amt, 1e-9)) && r.products.every((p) => near(C.DATA.raw_issue.filter((x) => x.product === p.product).reduce((s, x) => s + x.qty * IN.raw.find((m) => m.mat === x.mat).act, 0), p.material, 1e-9));
      add(G, "자재원장: 기초 + 입고 = 출고 + 기말, 표준 + 가격차이 = 실제, 출고 금액이 제품별 직접재료와 같다", rawOk, S_(IN.raw, "use_amt").toFixed(1));
      add(G, "재공품·제품: 기초재고 + 당기 투입 = 매출원가 + 기말재고, 투입 + 유휴 원가 = 이번 달 제조원가(정상·실제·변동 모두)", [IN, IA, IVr].every((I) => near(I.wipOpen + I.fgOpen + I.input, I.cogs + I.wipEnd + I.fgEnd, 1e-9) && near(I.input + I.idle, 3195, 1e-9)), IN.cogs.toFixed(1));
      add(G, "관리손익 610.0 + 재고 조정 다섯 항목 = 재무회계 이익 605.9", Math.abs(IB.diff) < 1e-9 && near(IB.start, 610, 1e-9) && IB.end.toFixed(1) === "605.9", IB.steps.map((s) => s[1].toFixed(1)).join(" · "));
      const net = C.rollForward(C.DATA, IN), Fo = S_(C.DATA.wip, "open_f") + S_(C.DATA.fg, "open_f");
      add(G, "전부원가 이익 − 변동원가 이익 = 재고에 실린 고정비 증가, 저가법 뒤 재고 단가는 순실현가능가치를 넘지 않는다", near(IN.pre - IVr.pre, IN.fixedEnd - Fo, 1e-9) && IN.rows.every((x) => x.unit - x.fg_allow / x.count_qty <= x.nrv + 1e-12) && net.every((x) => x.net > 0), (IN.pre - IVr.pre).toFixed(1));
      const ov = ["H", "E", "C"].map((p) => { const o = C.overproduce(C.DATA, r, [p], 0.1), w = IN.rows.find((x) => x.product === p), n = w.done_qty * 0.1; return [o.fi / n, Math.min(w.add_f, w.nrv - w.add_v), o.cash / n, -w.add_v]; });
      add(G, "팔지 않은 한 개의 이익 = min(f, NRV − v)(가중평균 차이 4% 안, 저가법에 걸린 제품은 0.2% 안), 현금 = −v", ov.every((q) => Math.abs(q[0] / q[1] - 1) < 0.04 && near(q[2], q[3], 1e-9)) && Math.abs(ov[2][0] / ov[2][1] - 1) < 0.002, ov.map((q) => (q[0] * 1000).toFixed(1)).join(" · ") + "천원");
      const E = C.expected(), same = Object.keys(E).every((k) => C.SQL.some((q) => q.id === k)) && C.SQL.length === 8;
      add(G, "화면의 SQL 여덟 개마다 엔진 기대 결과가 있다(실제 실행 대조는 scripts/check-sql.py)", same, C.SQL.length + "개");
      if (ExpertMath) {
        const sh = ExpertMath.allocShift(315, abc.copa.rows.map((x) => x.sgaAbc), C.DATA.sales.map((x) => x.revenue)), cp = ExpertMath.capacityRate(100, 2, 80, 100);
        add(G, "배부 기준 이동 Σ Δ = 0, 옮긴 총액 = P × TV = ½ Σ|Δ|, 유휴 원가 = F(1 − q/q₀) = (r − r₀)q", near(sh.delta.reduce((s, d) => s + d, 0), 0, 1e-9) && near(sh.moved, sh.delta.reduce((s, d) => s + Math.abs(d), 0) / 2, 1e-9) && near(cp.idle, 20, 1e-9) && near(cp.idle, (cp.rate - cp.rate0) * 80, 1e-9), sh.moved.toFixed(1));
      }
    }

    /* ---------- SAP CO 월마감 매뉴얼 ---------- */
    if (SapManual && CoClose) {
      const SM = SapManual, G = "SAP CO 매뉴얼", R = CoClose.close(), st = SM.stages(), T = R.cycle.total + R.material;
      add(G, "마감 다섯 시점의 합계 = 1차 원가 + 직접재료, 비어 있어야 하는 자리는 0", st.length === 5 && st.every((r) => near(r.total, T, 1e-6) && r.zero.every((k) => near(r[k], 0, 1e-6))), T.toFixed(0));
      const i0 = SM.splitDefault(), a = SM.split(i0), m = CoClose.inventoryBridge(CoClose.DATA, R).normal.raw[0], q = SM.split({ std: 10, openQty: 0, openPrice: 10, grQty: 100, invQty: 200, price: 12, useQty: 40 });
      add(G, "가격차이 나누기: 기본값 = 월마감 재현의 원재료 수불, 출고 + 기말재고 + 못 나눈 차이 = 전체, 재고 100에 송장 200이면 절반만 붙음", near(a.act, m.act * 1000, 1e-6) && near(a.useDiff, m.use_diff, 1e-6) && near(a.endDiff, m.end_diff, 1e-6) && near(a.useDiff + a.endDiff + a.off, a.diff, 1e-9) && near(q.cover, 0.5, 1e-12) && near(q.off, 0.2, 1e-9) && near(q.useDiff + q.endDiff + q.off, q.diff, 1e-9), a.act.toFixed(1) + "천원");
      const L = CoClose.DATA.cost_center.map((c) => SM.late(c.cc, 20));
      add(G, "늦은 전표 20을 어느 원가센터에 넣어도 회사 이익 변화 = 세그먼트 변화의 합 = −20, 판관비면 제품 원가는 그대로", L.every((x) => near(x.op, -20, 1e-6) && near(x.segs.reduce((t, r) => t + r.d, 0), -20, 1e-6) && (x.kind === "판관" ? x.products.every((p) => near(p.pct, 0, 1e-9)) && x.from === 9 : x.products.some((p) => p.pct > 0))), L.length + "곳");
    }

    /* ---------- 손익추정·롤링 포캐스트 ---------- */
    if (Forecast) {
      const FE = Forecast, G = "손익추정", B = FE.bridge(), e = B.effects, O = FE.outlook();
      add(G, "예실 차이 일곱 효과(물량·믹스·단가·재료비·가공비·환율·고정비)의 합 = 실적 − 계획 영업이익(1~9월)", near(e.total, B.diff, 1e-9), e.total.toFixed(1));
      const pb = Object.keys(B.byProduct).reduce((s, k) => s + B.byProduct[k].volume + B.byProduct[k].mix, 0), vm = FE.DATA.actual.reduce((s, a) => { const b = FE.DATA.plan.find((r) => r.month === a.month && r.product === a.product); return s + a.qty * ((b.price_usd - b.mat_usd) * FE.FX_PLAN / 1e6 - b.conv_krw / 1e3); }, 0) - FE.DATA.plan.filter((r) => r.month <= 9).reduce((s, b) => s + b.qty * ((b.price_usd - b.mat_usd) * FE.FX_PLAN / 1e6 - b.conv_krw / 1e3), 0);
      add(G, "물량 + 믹스 = 실적 수량 × 계획 단위 공헌이익 − 계획 공헌이익, 제품별 합 = 전체", near(e.volume + e.mix, vm, 1e-9) && near(pb, vm, 1e-9), vm.toFixed(1));
      const same = FE.outlook(null, { fxF: 1420 }), up = FE.outlook(null, { fxF: 1520 }), d = up.outlook.op - same.outlook.op;
      const exp = O.rolling.slice(0, 3).reduce((s, m) => s + m.rows.reduce((t, r) => t + r.qty * (r.price_usd - r.mat_usd), 0), 0) * 100 / 1e6;
      add(G, "연간 전망 = 1~9월 실적 + 10~12월 추정, 10월 이후 환율 +100원의 전망 변화 = 10~12월 달러 순노출 × 100", near(O.outlook.op, O.ytd.op + O.rolling.slice(0, 3).reduce((s, m) => s + m.op, 0), 1e-9) && near(d, exp, 1e-6), d.toFixed(1));
      const A = FE.accuracy(), okLag = A.byLag.every((l) => l.n === A.rows.filter((r) => r.lag === l.lag).length) && A.byLag[0].n === 6 && A.byLag[2].n === 4;
      const nowFc = FE.PRODUCTS.map((p) => { const h = FE.DATA.actual.filter((x) => x.product === p.product && x.month >= 6 && x.month <= 8), l = h[h.length - 1]; return h.reduce((s, x) => s + x.qty, 0) / (FE.SEASON[5] + FE.SEASON[6] + FE.SEASON[7]) * FE.SEASON[8] * l.price_usd * 1415 / 1e6; }).reduce((s, v) => s + v, 0);
      const r89 = A.rows.find((r) => r.made === 8 && r.target === 9);
      add(G, "드라이버 방식을 8월 말로 되돌린 9월 추정 = 손계산, 시차 셋 모두 편향이 부서 추정과 순진한 추정 MAPE보다 작다", near(r89.driver, nowFc, 1e-9) && A.byLag.every((l) => Math.abs(l.biasDriver) < l.bias && l.mapeDriver < l.mapeNaive), r89.driver.toFixed(1));
      add(G, "추정 정확도: 빈티지 15건(시차 1·2·3개월 6·5·4건), MAPE ≥ |편향|", okLag && A.byLag.every((l) => l.mape >= Math.abs(l.bias) - 1e-12), A.rows.length + "건");
      if (ExpertMath) {
        const t = ExpertMath.twoFactorSplit(400, 410, 1350, 1430), fs = ExpertMath.forecastStats([0.01, 0.03, 0.02], [0.02, 0.02, 0.02]);
        add(G, "두 요인 분해: 두 순서의 차이 = 상호작용 Δa·Δb, 각 순서·섀플리 합 = 전체 차이, 테일의 U·t 값 손계산과 일치", near(t.aFirst[0] + t.aFirst[1], t.total, 1e-9) && near(t.bFirst[0] + t.bFirst[1], t.total, 1e-9) && near(t.shapley[0] + t.shapley[1], t.total, 1e-9) && near(t.aFirst[1] - t.bFirst[1], t.interaction, 1e-9) && near(fs.t, 0.02 / (0.01 / Math.sqrt(3)), 1e-9) && near(fs.theilU, Math.sqrt((1 + 9 + 4) / 3) / 2, 1e-9), t.interaction.toFixed(0));
      }
    }

    /* ---------- 캐시플로우 분석 ---------- */
    if (Cashflow) {
      const CF = Cashflow, G = "캐시플로우", B = CF.bridge(), T = B.total, D = CF.DATA;
      add(G, "분기마다 EBITDA + 운전자본 증감 − 법인세 = OCF, OCF − 설비투자 = FCF, 누계 = 분기 합", B.rows.every((r) => r.ocf === r.ebitda + r.ar + r.inv + r.ap + r.cl + r.tax && r.fcf === r.ocf + r.capex) && T.fcf === B.rows.reduce((s, r) => s + r.fcf, 0), "FCF " + T.fcf);
      const b = (q, a) => D.bs.find((r) => r.quarter === q && r.account === a).balance, Q = CF.Q, nw = (q) => b(q, "매출채권") + b(q, "재고자산") - b(q, "매입채무") - b(q, "계약부채");
      add(G, "운전자본 증감 누계 = −(기말 순운전자본 − 기초 순운전자본)", T.wc === -(nw(Q[Q.length - 1]) - nw(Q[0])), T.wc + "");
      const dy = CF.days(), last = dy[dy.length - 1], pl = D.pl[D.pl.length - 1];
      add(G, "CCC = DSO + DIO − DPO, DSO × 분기 매출 ÷ 91.25 = 매출채권 잔액", dy.every((d) => near(d.ccc, d.dso + d.dio - d.dpo, 1e-9)) && near(last.dso * pl.revenue / CF.DAYS, b(Q[Q.length - 1], "매출채권"), 1e-9), last.ccc.toFixed(1) + "일");
      const S = CF.split(null, "2025Q3", "2026Q3"), qs = Q.slice(1).map((q, i) => CF.split(null, Q[i], q));
      add(G, "성장 효과 + 일수 효과 = 잔액 증감(계정별), 분기별 분해의 현금 합 = 세 계정 증감 누계", S.rows.every((r) => near(r.growth + r.days, r.delta, 1e-9)) && near(qs.reduce((s, x) => s + x.cash, 0), T.ar + T.inv + T.ap, 1e-9), S.cashDays.toFixed(1));
      if (ExpertMath && CoClose) {
        const lq = Q[Q.length - 1], nwc = b(lq, "매출채권") + b(lq, "재고자산") - b(lq, "매입채무"), lr = B.rows[B.rows.length - 1];
        const tax = D.cash.filter((c) => c.quarter.slice(0, 4) === "2026").reduce((s, c, _, a) => s + c.tax_paid / a.length, 0);
        const g0 = ExpertMath.selfFundGrowth(lr.ebitda - tax, -lr.capex, nwc), g20 = ExpertMath.selfFundGrowth(lr.ebitda - tax, -lr.capex * 0.8, nwc), gr = Math.pow(D.pl[7].revenue / D.pl[4].revenue, 1 / 3) - 1;
        const a = CoClose.DATA.activity.find((x) => x.cc === "2200"), t90 = ExpertMath.periodsTo(a.actual_qty / a.plan_qty, 0.9, gr);
        add("컨설팅 사례", "자체 조달 성장률: 지금 0.28%, 설비투자 20% 감속 3.89% ≈ 최근 성장률 3.90%, 병목 가동률 90%까지 2.0분기(사례 문장과 같음)", Math.abs(g0 - 0.00284) < 5e-5 && Math.abs(g20 - 0.0389) < 5e-4 && Math.abs(gr - 0.039) < 5e-4 && Math.abs(t90 - 2.01) < 0.01 && near(ExpertMath.periodsTo(0.5, 1, 1), 1, 1e-12), (g20 * 100).toFixed(2) + "%");
        const c0 = lr.ebitda - tax, p4 = Math.pow(1 + gr, 4), closed = (x) => c0 * (1 + gr) * (p4 - 1) / gr - 4 * x - nwc * (p4 - 1), sim = (x) => ExpertMath.fcfPath(c0, x, nwc, gr, 4).sum;
        add("컨설팅 사례", "선택지 비교: 분기별로 더한 4분기 누계 FCF = 등비수열 닫힌 식, 지금대로는 마이너스·20% 감속은 플러스", [-lr.capex, -lr.capex * 0.8, 1500, 0].every((x) => near(sim(x), closed(x), 1e-9)) && sim(-lr.capex) < 0 && sim(-lr.capex * 0.8) > 0, sim(-lr.capex).toFixed(0) + " → " + sim(-lr.capex * 0.8).toFixed(0));
      }
      if (ExpertMath) {
        const r = S.rows[0], t = ExpertMath.twoFactorSplit(r.days0, r.days1, r.perDay0, r.perDay1);
        add(G, "성장 먼저 분해 = 두 요인 분해의 '하루 금액 먼저' 순서, 두 순서 차이 = Δ일수 × Δ하루 금액", near(t.bFirst[0], r.days, 1e-9) && near(t.bFirst[1], r.growth, 1e-9) && near(t.aFirst[1] - t.bFirst[1], (r.days1 - r.days0) * (r.perDay1 - r.perDay0), 1e-9), t.interaction.toFixed(1));
      }
    }

    /* ---------- 사업부 손익배부 ---------- */
    if (BuPl) {
      const B = BuPl, G = "사업부 손익배부", sm = (a) => a.reduce((s, x) => s + x, 0), D = Object.keys(B.DRV).concat(["hq"]);
      const picks = [B.CAUSE].concat(D.map(B.all)), S = [400, 600, 800].map((p) => B.stages(p));
      add(G, "배부 기준과 사내 단가를 바꿔도 회사 영업이익은 110, 묶음마다 배부액 + 본사에 남긴 금액 = 원래 금액", picks.every((p) => [400, 600, 800].every((pr) => { const a = B.allocate(p, pr); return near(a.op, 110, 1e-9) && a.pools.every((x) => near(sm(x.parts) + x.hq, x.amount, 1e-9)); })), picks.length + "가지 × 단가 3");
      add(G, "사내 매출 합 = 사내 매입 합, 단가 200만원/톤 차이는 파는 쪽 +20·사는 쪽 −20, 나머지 사업부는 그대로", S.every((s) => near(s.total.inSale, s.total.inBuy, 1e-12)) && near(S[1].rows[2].seg - S[0].rows[2].seg, 20, 1e-9) && near(S[1].rows[0].seg - S[0].rows[0].seg, -20, 1e-9) && S[0].rows[1].seg === S[2].rows[1].seg && S[0].rows[3].seg === S[2].rows[3].seg);
      const A = B.allocate(), V = B.allocate(B.all("면적"));
      add(G, "본문 숫자: 산업용 세라믹 32.4(원인별)·−22.8(면적), 신사업 −27.3, 신사업 배부액이 묶음별 손계산 합과 같다", Math.abs(A.after[2] - 32.37) < 0.005 && near(V.after[2], -22.8, 1e-9) && Math.abs(A.after[3] + 27.29) < 0.005 && near(76 * 0.08 + 1.8 + 1.68 + 2.7 + 3 + 8.1 + 18 + 26 * 200 / 2700, A.charge[3], 1e-9), A.after.map((x) => x.toFixed(1)).join(" "));
      const Z = B.process();
      add(G, "공용 공정: 공정별로 나눈 합 = 한 번에 나눈 합 = 84, 산업용 세라믹은 한 번에 나누면 5.54 덜 낸다", near(sm(Z.split), 84, 1e-9) && near(sm(Z.lump), 84, 1e-9) && near(Z.split[2] - Z.lump[2], 5.54, 1e-9), Z.split.map((x) => x.toFixed(2)).join(" "));
      const R = B.rates(), P = B.LAB.plan, more = B.rates([5200, 0, 600, 1800]);
      add(G, "배부율: 청구액 + 남은 금액 = 실제 원가, 예산 단일에서 남은 금액 = 지출 차이 3.9 + 유휴 2.7, 이중에서 남은 금액 = 지출 차이", ["actual", "budget", "dual"].every((k) => near(sm(R[k].charge) + R[k].left, B.LAB.cost, 1e-9)) && near(R.budget.left, 6.6, 1e-9) && near(R.dual.left, 3.9, 1e-9) && near(R.idle, 2.7, 1e-9), R.budget.left.toFixed(1));
      add(G, "계획대로 쓴 사업부: 이중 배부율은 남이 얼마를 쓰든 계획 금액 그대로, 실제 단일은 오른다", [0, 2, 3].every((i) => near(R.dual.charge[i], R.plan[i], 1e-9) && near(more.dual.charge[i], R.plan[i], 1e-9) && more.actual.charge[i] > R.actual.charge[i] && R.actual.charge[i] > R.plan[i]), "+" + (R.actual.charge[0] - R.plan[0]).toFixed(2));
      const X = B.exit(3), at = B.exit(3, B.POOLS.map((p) => p[2] === "hq" ? 0 : X.need));
      add(G, "철수: 신사업을 접으면 −30 + 16.54 = −13.46, 줄어드는 비율이 69.3%면 회사 이익 변화 0", Math.abs(X.change + 13.464) < 5e-4 && near(at.change, 0, 1e-9) && near(X.need, 30 / A.charge[3], 1e-12), X.change.toFixed(2));
      const t = B.alone(sm(P)), use = P.map((x) => t * x / sm(P)), rv = B.DRV["매출액"].map((x) => t * x / 2700), sh = B.shapley(), over = (c) => B.core(c).filter((x) => x.over > 1e-9);
      add(G, "코어: 사용량 배부와 섀플리는 14개 묶음 모두 따로 하는 것보다 싸고, 매출액 배부는 산업용 세라믹 +2.26 등 3개 묶음이 비싸다. 섀플리 합 = 전체 원가", B.core(use).length === 14 && !over(use).length && !over(sh).length && over(rv).length === 3 && Math.abs(over(rv)[0].over - 2.26) < 0.005 && near(sm(sh), t, 1e-9), sh.map((x) => x.toFixed(2)).join(" "));
    }

    /* ---------- 코웨이 기업분석 ---------- */
    if (Coway) {
      const W = Coway, D = W.DATA, G = "코웨이", B = W.BASE, r2 = (x) => Math.round(x * 100) / 100, sm = (a) => a.reduce((s, x) => s + x, 0);
      /* 2027-01-01: 렌탈기간과 회수기간 */
      {
        const TP = W.termPath(), f2 = (v) => v.toFixed(2), GP = W.groupPayback(), P = D.term.plans.map((p) => W.plan(p.fee, p.c)), H12 = W.plan(33900, 6, 12), LG = W.longer(5.8, 6.8), DV = W.dueVsPaid(5.8), w = D.term.plans.filter((p) => p.y > 3), ch = sm(w.map((p) => p.w * p.y)) / sm(w.map((p) => p.w));
        add(G, "평균 계약 기간: 2023년 말 5.35~5.53년 → 2026년 9월 말 5.60~5.95년(추정), 약정별 선택 비율로는 5.80년, 받을 돈의 남은 기간 2.3년", Math.abs(TP[0].lo - 5.35) < 0.006 && Math.abs(TP[0].hi - 5.525) < 0.006 && Math.abs(TP[3].lo - 5.60) < 0.006 && Math.abs(TP[3].hi - 5.95) < 0.006 && f2(ch) === "5.80" && TP[3].rem.avg.toFixed(1) === "2.3" && TP[0].hi < TP[3].lo, TP.map((t) => f2(t.lo) + "~" + f2(t.hi)).join(" · "));
        const mix = [0.5, 0.2, 0.2, 0.1], known = [0, 1, 2].map((j) => sm([5, 6, 7, 9].map((T, i) => mix[i] * W.bookOf(T, [2026, 9])[j]))), back = W.termFit(known, [2026, 9]);
        add(G, "참값을 아는 가상 만기표(5·6·7·9년 = 50:20:20:10, 평균 6.0년)에서 평균 계약 기간을 되찾음", back.lo <= 6.0 && back.hi >= 6.0 && back.hi - back.lo < 0.5 && Math.abs(back.best.e) < 1e-9, f2(back.lo) + "~" + f2(back.hi) + "년");
        add(G, "회사 전체의 본전: 먼저 쓴 돈 57.3만원 ÷ 달마다 2만 582원 = 28개월, 제품값만으로 41개월", (GP.out / 1e4).toFixed(1) === "57.3" && Math.round(GP.prod + GP.svc) === 20582 && Math.round(GP.months) === 28 && Math.round(GP.prodOnly) === 41, GP.months.toFixed(1) + "개월");
        add(G, "약정별 본전 19·21·22·24개월, 12개월 반값이면 30개월. 6년 요금의 본전은 한 대 모형의 22개월과 같음", P.map((p) => p.pay).join() === "19,21,22,24" && H12.pay === 30 && P[2].pay === W.unit().payback && Math.round(P[1].total / 1e4) === 104 && Math.round(P[3].total / 1e4) === 136 && near(P[2].total, W.unit().total, 1));
        add(G, "새 계약이 5.8 → 6.8년이면 3년 현금 −3,171억·배율 5.0 → 5.3배, 만기표 대비 들어온 돈 78·83·81%, 계정이 머무는 기간 5.5년", Math.round(LG.cash) === 3171 && LG.ratio.toFixed(1) === "5.3" && Math.round((1 - LG.pay1 / LG.pay0) * 100) === 12 && DV.map((d) => Math.round(d.r * 100)).join() === "78,83,81" && W.stay()[6].v.toFixed(1) === "5.5");
      }
      /* 2027-01-01: 중국 */
      {
        const H = D.china, c = W.china(0.01, 0.5), y = (k) => H.y.find((r) => r[0] === k)[1], R0 = Math.round;
        add(G, "중국 법인: 2017년 −55%·2015년 −25%, 2015년부터 순손실 169억, 수수료를 뺀 매출 2025년 0.8억·2026년 1~9월 1.6억(수수료 93%), 자기 돈 변화 = 출자 + 손익 + 환율", R0((y("2017") / y("2016") - 1) * 100) === -55 && R0((y("2015") / y("2014") - 1) * 100) === -25 && R0(c.lost) === 169 && near(c.rest[3][1], 0.8, 0.05) && near(c.rest[4][1], 1.56, 0.02) && R0(c.rest[4][2] * 100) === 93 && near(H.eq[1] - H.eq[0], H.put - 10.1, 0.4) && H.hqDue < H.liab);
        add(G, "중국 점유율 1%: 606억원(정수기 361·공기청정기 153·안마의자 92), 최근 12개월 매출 5조 4,735억의 1.1%, 렌탈 절반이면 200억 먼저 나감, 최고 매출은 0.3%", c.rows.map((r) => R0(r.v)).join() === "361,153,92" && R0(c.tot) === 606 && c.ltm === 54735 && (c.part * 100).toFixed(1) === "1.1" && R0(c.out) === 200 && (c.peakPart * 100).toFixed(1) === "0.3" && near(W.china(0.02, 1).out, c.out * 4, 1e-6));
      }
      /* 2027-01-01: 제품 하나씩, 로봇렌탈. 본문 #s-item·#s-robocn·#s-robot의 숫자를 잠근다 */
      if (env.CowayItem) {
        const X = env.CowayItem, R0 = Math.round, m = X.months(), p = X.pace(), u = X.one(150), i = 0.059 / 12, c = X.cases(), v = X.versus(), h = X.china(2000);
        add(G, "제품값은 요금 몇 달 치: 정수기 41·공기청정기 35·비데 36·침대 65·안마의자 48·에어컨 38·음식물처리기 34, 로봇 48. 생산 +11·+11·+2%, 단가 +9·+4·+33·−19%, 공기청정기 여유 4만 6천 대", m.map((r) => R0(r.mid)).join() === "41,35,36,65,48,38,34" && R0(2790000 / 57900) === 48 && p.slice(0, 3).map((r) => R0(r.q * 100)).join() === "11,11,2" && p.map((r) => R0(r.p * 100)).join() === "9,4,33,-19" && R0(p[1].room / 1000) === 46);
        let pv = 0; for (let k = 1; k <= 60; k++) pv += u.m * Math.pow(1 + i, -k);
        add(G, "로봇 한 대: 첫날 매출 273만원(달마다 할인한 합과 같음), 150만원이면 본전 45개월·36개월에 끝나면 −45만원, 100만원이면 36개월. 이자율 0이고 수수료 없으면 본전 = 값 ÷ 월 요금", near(pv, u.pv, 1e-9) && R0(u.pv) === 273 && u.back === 45 && R0(u.at36) === -45 && X.one(100).back === 36 && X.one(u.m * 20 - 1e-9, 0).back === 20);
        add(G, "로봇의 크기: 3천 대 82억(0.15%), 1만 9천 대 519억(0.9%), 5%는 10만 대(계정의 1.3%, 중국의 5.3배). 60개월 347만원은 279만원의 1.25배. 중국: 공연·홍보 52%, 배달 54%, 본전 88일, 110일", c.map((r) => R0(r.rev)).join() === "82,519,2737" && (c[0].part * 100).toFixed(2) === "0.15" && (c[1].part * 100).toFixed(1) === "0.9" && R0(c[2].n) === 100 && (c[2].acc * 100).toFixed(1) === "1.3" && (c[2].n / 19).toFixed(1) === "5.3" && R0(v.tot) === 347 && v.ratio.toFixed(2) === "1.25" && sm(X.DATA.cn.mix.map((r) => r[1])) === 100 && h.show === 52 && R0(h.deliv * 100) === 54 && Math.ceil(h.exoDays) === 88 && R0(h.days) === 110);
      }
      /* 2026-12-31: 이자 뒤의 현금, 해외 자금, 3년 현금, 어디서 버나, 재무제표 한 줄씩 */
      {
        const R0 = Math.round, L4 = W.cashAfter(), T = L4[3], J = (a) => a.map(R0).join();
        add(G, "이자까지 낸 현금: 최근 12개월 −1,761 − 894 = −2,655, 투자·리스·환원 뒤 −8,596억원, 2023년은 +123억원", J([T.ocf, T.int, T.own, T.left, L4[0].left]) === "-1761,894,-2655,-8596,123" && L4.every((c) => near(c.ocf - c.int - c.capex - c.lease - c.div - c.buy, c.left, 1e-6)));
        const cp = W.cashPath({}), cq = W.cashPath({}, 0.05508), ck = W.cashPath(W.PKG), S3 = (P, k) => sm(P.map((q) => q[k]));
        add(G, "3년 현금: 이자 4,909억·빚 +20,311억, 권고 3,819억·+7,074억, 금리 1%p면 이자 +745억. 해마다 필요한 돈 = 모자란 돈 + 이자 + 환원", J([S3(cp, "int"), S3(cp, "need"), S3(ck, "int"), S3(ck, "need")]) === "4909,20311,3819,7074" && Math.abs(S3(cq, "int") - S3(cp, "int") - 745) < 1 && cp.concat(ck).every((q) => near(-q.fcf + q.int + q.ret, q.need, 1e-6)));
        const gs = [W.selfGrowth("own", {}, 0.04508), W.selfGrowth("own", W.PKG, 0.04508), W.selfGrowth("need", W.PKG, 0.04508)];
        add(G, "스스로 감당되는 판매 증가율: 지금대로 −0.7%, 권고 5.6%, 환원까지 1.4%. 그 증가율을 다시 넣으면 3년째 현금이 0", gs.map((g) => Math.round(g * 1000) / 10).join() === "-0.7,5.6,1.4" && Math.abs(W.cashPath({ g: gs[0] }, 0.04508)[2].own) < 1 && Math.abs(W.cashPath(Object.assign({}, W.PKG, { g: gs[2] }), 0.04508)[2].need) < 1);
        const fm3 = W.fundMix(), ls = W.loanSum(), sw = W.swapHq(1000, 0.05);
        add(G, "해외 법인 자금: 자기 돈 말레이시아 58%·태국 1%, 본사 외상 태국 48%·미국 45%·인도네시아 76%, 네 몫의 합 = 자산. 달러 빚 3,094 → 543억원. 외상 1,000억 전환 비용 4.7억", J([fm3[0].eq / fm3[0].a * 100, fm3[1].eq / fm3[1].a * 100, fm3[1].hq / fm3[1].a * 100, fm3[2].hq / fm3[2].a * 100, fm3[3].hq / fm3[3].a * 100]) === "58,1,48,45,76" && fm3.every((m) => near(m.eq + m.bank + m.hq + m.etc, m.a, 1e-6)) && R0(ls.usd0) === 3094 && R0(D.loans[2].v[1]) === 543 && Math.abs(sw.cost - 4.72) < 0.01);
        const gp = W.growthParts(), gq = W.gmSplit(), fxs = sm(gp.rows.filter((r) => r[2] === "fx").map((r) => r[1]));
        add(G, "늘어난 매출 5,099억의 합이 맞고 국내 1,827·환율 1,393억. 총이익률 64.4 → 63.7%의 분해 합 = 전체 변화", near(sm(gp.rows.map((r) => r[1])), gp.total, 0.5) && R0(gp.rows[0][1]) === 1827 && R0(fxs) === 1393 && near(sm(gq.rows.map((r) => r.mix + r.rate)), gq.to - gq.from, 1e-9) && Math.round(gq.to * 1000) === 637);
        const fv = W.fivePer();
        add(G, "다섯 회사: 매출 100원당 이익 18.2원, 이자까지 낸 현금 −6.8·−2.5·−2.6·−3.2·+14.4원, 매출 − 원가 − 판관비 = 영업이익", Math.round(fv[0].op * 1000) === 182 && fv.map((r) => Math.round(r.own * 1000) / 10).join() === "-6.8,-2.5,-2.6,-3.2,14.4" && D.five.every((c) => Math.abs(c.rev - c.cogs - c.sga - c.op) < 1));
        /* 2027-01-01: 체험 매장과 호텔. 본문 #s-shop·#s-hotel의 숫자를 잠근다 */
        if (env.CowayShop) {
          const X = env.CowayShop, q = X.quarters(), g = (l) => q.find((z) => z.l === l), R = Math.round, r1 = (z) => Math.round(z * 10) / 10, a = g("2026.3분기"), b = g("2025.3분기"), sp = X.spend(), nine = (y) => q.filter((z) => z.y === y && z.q < 4).reduce((t, z) => t + z.fee, 0);
          add(G, "체험 매장: 분기 합 = 공시 누계 106.7억(1년 전보다 +55%), 한 곳당 분기 수수료 9,300만 → 7,600만원(−18%), 매장 29·43곳", near(nine(2026), 106.74445, 1e-9) && R((nine(2026) / nine(2025) - 1) * 100) === 55 && R(b.per * 100) === 93 && R(a.per * 100) === 76 && R((a.per / b.per - 1) * 100) === -18 && R(b.n) === 29 && R(a.n) === 43);
          /* 참값을 아는 경우: 확인된 날짜에는 보도된 매장 수가 그대로 나오고, 두 날짜의 가운데는 평균이다 */
          add(G, "매장 수 잇기: 확인된 다섯 날짜에서 보도와 같고 가운데 날은 두 값의 평균", X.DATA.stores.every((p) => near(X.storesOn(X.day(p[0])), p[1], 1e-9)) && near(X.storesOn((X.day("2025-12-31") + X.day("2026-06-30")) / 2), 38, 1e-9));
          add(G, "매장 본전: 자회사 운영비 2,770만 + 임차료 780만, 계약 한 건 217만, 한 달 18.4건, 원래 살 30%를 빼면 26.3건", R(sp.month / 10) === 277 && R(sp.rent / 10) === 78 && R(X.worth(5)) === 217 && r1(X.need(4000, 5, 0)) === 18.4 && r1(X.need(4000, 5, 0.3)) === 26.3 && near(X.need(4000, 5, 0.3) * 0.7 * X.worth(5), 4000, 1e-9));
          add(G, "호텔: 객실 10% 공급 124억(0.2%), 20실 2,376팀, 1%면 24건, 본전 0.66%(월 20만이면 1.33%), 본전에서 남는 돈 0", R(X.hotel(1, 0, 0.1, 5).rev) === 124 && r1(X.hotel(1, 0, 0.1, 5).part * 100) === 0.2 && R(X.hotel(20, 0.01, 0, 0).teams) === 2376 && R(X.hotel(20, 0.01, 0, 0).deals) === 24 && R(X.roomNeed(10, 5, 0.3) * 1e4) === 66 && R(X.roomNeed(20, 5, 0.3) * 1e4) === 133 && near(X.roomLeft(20, X.roomNeed(10, 5, 0.3), 10, 5, 0.3), 0, 1e-9));
          const nk = (y) => { const z = X.DATA.nike.find((t) => t[0] === y); return R(X.directShare(z[1], z[2]) * 100); }, up = X.nikeMove(2019, 2024), dn = X.nikeMove(2024, 2026), hf = X.DATA.nikeHalf, sl = D.acc.sales;
          add(G, "나이키: 직접 판매 비중 32 → 44 → 39%, 2024년까지 직접 판매 +98억·도매 +23억 달러, 그 뒤 −38억·−3억 달러(줄어든 매출의 94%), 최근 반년 도매 −7%·직접 −8%, 비중 38%", nk(2019) === 32 && nk(2023) === 44 && nk(2024) === 44 && nk(2026) === 39 && R(up.direct) === 98 && R(up.whole) === 23 && R(dn.direct) === -38 && R(dn.whole) === -3 && R(dn.part * 100) === 94 && near(dn.whole + dn.direct, dn.all, 1e-9) && R((hf.cur[0] / hf.prev[0] - 1) * 100) === -7 && R((hf.cur[1] / hf.prev[1] - 1) * 100) === -8 && R(X.directShare(hf.cur[0], hf.cur[1]) * 100) === 38);
          add(G, "코디 수는 1만 2,714명에서 약 1만 2천 명으로 6% 줄고 국내 판매는 2014년 133만 → 2025년 185만(+39%)", R((X.DATA.cody.now / X.DATA.cody.then - 1) * 100) === -6 && R(sl[2014] / 10) === 133 && R(sl[2025] / 10) === 185 && R((sl[2025] / sl[2014] - 1) * 100) === 39);
          const vi = X.DATA.visit, s5 = X.spread(5);
          add(G, "방문객: 네 나라 12%, 제주의 중국인 71%. 푸아송 범위는 기대 5건이면 1~10건(누적확률표와 같음), 11.9건이면 6~19건", R(vi.rows.slice(1).reduce((t, z) => t + z[1], 0) / vi.all * 100) === 12 && R(X.DATA.jeju.cn / X.DATA.jeju.all * 100) === 71 && s5.join() === "1,10" && X.spread(X.hotel(20, 0.01, 0, 0).deals / 2).join() === "6,19" && vi.rows.slice(1).every((z) => D.subs.some((w) => w.n === z[0] && w.rev === z[2])));
        }
        /* 2027-01-01: 미국 관세. 본문 #s-tariff·#s-origin·#s-tship의 숫자를 잠근다 */
        if (env.CowayTariff) {
          const X = env.CowayTariff, q = X.quarters(), v = (l) => q.find((z) => z.l === l).v, O = X.DATA.origin, r0 = Math.round, r1 = (z) => Math.round(z * 10) / 10, us = X.us(), y = (r, u) => X.year(r, u);
          add(G, "미국으로 보낸 물건값: 분기의 합 = 공시 누계, 최근 12개월 934억. 2025년 상반기 573억(2.3배), 3분기 59억(−69%)", near(q.filter((z) => z.y === 2025).reduce((t, z) => t + z.v, 0), 836.44592, 1e-6) && r0(X.base()) === 934 && r0(v("2025.1분기") + v("2025.2분기")) === 573 && r1((v("2025.1분기") + v("2025.2분기")) / (v("2024.1분기") + v("2024.2분기"))) === 2.3 && r0(v("2025.3분기")) === 59 && r0((v("2025.3분기") / v("2024.3분기") - 1) * 100) === -69);
          add(G, "한 해 관세: 12.5%면 117억(전체 이익의 1.2%, 미국 이익의 45%), 15%면 +23억, 25%면 +117억. 미국 이익 258 → 141억, 메울 가격 4.3%", r0(y(0.125).duty) === 117 && r1(y(0.125).duty / 9467 * 100) === 1.2 && r0(y(0.125).duty / us.core * 100) === 45 && r0(y(0.15).vs) === 23 && r0(y(0.25).vs) === 117 && r0(y(0.125).op) === 258 && r0(y(0.25).op) === 141 && r1(X.needUp(0.25) * 100) === 4.3 && near(y(0.25, X.needUp(0.25)).op, y(0.125).op, 1e-9));
          /* 날마다 더하는 식을 답을 아는 경우로 시험: 세율이 내내 15%인 2025년 4분기는 물건값 × 15% */
          add(G, "낸 관세: 세율이 일정한 분기는 물건값 × 세율과 같음. 최근 12개월 115억, 상호관세 81억(한 달 늦게 통관하면 82억), 환급 35억은 43%, 남은 46억", near(X.duty(X.day("2025-10-01"), X.day("2026-01-01"), 0), v("2025.4분기") * 0.15, 1e-6) && r0(X.ltmPaid()) === 115 && r0(X.ieepaPaid(0)) === 81 && r0(X.ieepaPaid(30)) === 82 && r0(35 / X.ieepaPaid(0) * 100) === 43 && r0(X.ieepaPaid(0) - 35) === 46);
          add(G, "만드는 나라: 지금은 말레이시아가 2.5%p 낮고 제안대로면 한국이 3%p 낮음. 중국은 예외가 끝나면 18%(제안 21%) 싸야 같아지고, 예외가 이어져도 제안 세율은 한국보다 높음", near(O[0][1] - O[1][1], 0.025, 1e-12) && near(O[1][2] - O[0][2], 0.03, 1e-12) && O.every((z) => z[2] >= O[0][2]) && O[4][1] === O[0][1] && X.DATA.cnKeep > O[0][2] && r0((1 - X.parity([0, X.DATA.cnEnd], O[0], 1)) * 100) === 18 && r0((1 - X.parity(O[4], O[0], 2)) * 100) === 21);
          add(G, "미리 보내기 본전 6.7개월·33개월(한 분기 물량을 석 달 앞당기면 3억·27억), 환급 뺀 3분기 이익률 13.7%, 25%일 때 3년 뒤 빚 배율 5.00 → 5.08배, 20%가 중국산이고 예외가 끝나면 164억", r1(X.aheadMonths(0.025)) === 6.7 && r0(X.aheadMonths(0.125)) === 33 && r0(X.aheadGain(0.025, 3)) === 3 && r0(X.aheadGain(0.125, 3)) === 27 && r1((150 - 35) / 839 * 100) === 13.7 && W.project()[2].ratio.toFixed(2) === "5.00" && W.project(W.shocked({}, [{ E: -y(0.25).vs }]))[2].ratio.toFixed(2) === "5.08" && r0(X.base() * (0.8 * 0.125 + 0.2 * X.DATA.cnEnd)) === 164);
        }
        if (env.CowayFs) {
          const FS = env.CowayFs, B9 = (i) => FS.bs[i], g = (n) => FS.pl.find((r) => r[0] === n), c9 = D.cf["9M26"], fl = (n) => FS.cf.find((r) => r[0] === n);
          add(G, "재무제표 한 줄씩: 받을 돈·현금·빚·영업이익·영업현금·이자가 이 페이지의 다른 숫자와 같고, 자기 돈의 증감(순이익 − 환원 + 환산손익)이 893억원", R0(B9(0)[4]) === D.m9.cur.flr && near(B9(7)[4] + B9(8)[4], FS.mix.debt[1], 0.5) && near(FS.mix.debt[1] - B9(1)[4], D.ltm.debt - D.ltm.cash, 1) && near(g("영업이익")[3], c9.op, 0.1) && near(fl("장사로 들어온 현금")[3], c9.ocf, 0.1) && near(-fl("낸 이자")[3], c9.int, 0.1) && Math.abs(B9(12)[4] - B9(12)[3] - (g("순이익")[3] + g("장부 밖에서 줄어든 자기 돈")[3] + fl("배당과 자사주")[3])) < 5);
        }
      }
      if (env.CowayFx) {
        const X = env.CowayFx, R0 = Math.round, r1 = (x) => Math.round(x * 10) / 10, E4 = (id) => X.path(id)[3], mx = X.mix(), P = (id, g) => X.growth(W, id, g).map((v) => r1(v * 100)), ho = (id) => X.hqFx(W, id), cs = (c, h, i) => r1(X.cost(c, h, i).all), ld = (i, k) => X.DATA.debt[i][k];
        add(G, "기관 전망의 1링깃: MUFG·UOB 모두 4분기 324원, 섞은 극단 299·354원. 2027년 4분기 달러는 12월 말보다 −3.8~+4.1%, 링깃은 둘 다 +1.7%", ["mufg", "uob", "low", "high"].map((i) => R0(E4(i).myr)).join() === "324,324,299,354" && ["ing", "uob"].map((i) => r1((X.by(i).krw[3] / X.DATA.spot.krw - 1) * 100)).join() === "-3.8,4.1" && ["mufg", "uob"].every((i) => r1((E4(i).myr / X.DATA.spot.wonMyr - 1) * 100) === 1.7));
        add(G, "링깃 10% 성장의 원화 발표: MUFG 2027년 −3.4·−4.5·+2.8·+9.7%. 환율이 2026년 분기 평균 그대로면 10%가 되돌아온다. 영업이익 영향 −242·−255억원", P("mufg", 0.1).join() === "-3.4,-4.5,2.8,9.7" && X.q26(W, "myr").every((b, i) => near((1 + P("mufg", 0)[i] / 100) * b, X.path("mufg")[i].myr, 0.5)) && R0(X.profit(W, "mufg").op) === -242 && R0(X.profit(W, "uob").op) === -255);
        add(G, "받을 돈의 환율 손익: 2026년 4분기 −209억원(말레이시아 −125), 2027년 MUFG −28·UOB +98·환율 그대로 0", R0(ho("mufg").q4) === -209 && R0(ho("mufg").rows[0].q4) === -125 && R0(ho("mufg").y27) === -28 && R0(ho("uob").y27) === 98 && near(ho("flat").y27, 0, 1e-9));
        add(G, "통화별 1년 비용: 말레이시아 달러 0.1~7.9%·링깃 5.0%·원화 2.7~2.8%, 태국은 바트 2.3%가 가장 쌈. 환율이 그대로면 비용 = 금리", [cs("usd", "myr", "mufg"), cs("usd", "myr", "uob"), cs("myr", "myr", "uob"), cs("krw", "myr", "mufg"), cs("krw", "myr", "uob")].join() === "0.1,7.9,5,2.7,2.8" && ["mufg", "uob"].every((i) => ["usd", "krw"].every((c) => X.cost(c, "thb", i).all > X.cost("thb", "thb", i).all)) && near(X.cost("usd", "myr", "flat").all, 5.45, 1e-9));
        add(G, "빚의 구성: 전체 = 회사채 + 본사 은행·기업어음 + 해외, 회사채 50 → 68%, 1년 안 56 → 41%, 해외 몫 27 → 20%, 해외 빚의 달러 67 → 10%. 해외 잔액이 다른 표와 같다", mx.every((m) => near(m.bond + m.home + m.over, m.total, 1e-6) && m.home > 0) && [mx[2].bondP, mx[3].bondP, mx[2].dueP, mx[3].dueP, mx[2].over / mx[2].total, mx[3].over / mx[3].total, mx[0].usdP, mx[3].usdP].map((v) => R0(v * 100)).join() === "50,68,56,41,27,20,67,10" && near(mx[3].over, sm(D.loans.map((l) => l.v[1])), 0.1) && near(mx[2].over, sm(D.loans.map((l) => l.v[0] + l.usd0)), 0.1) && R0(ld(3, "total")) === 28267 && R0(ld(3, "due1")) === D.fund.due1);
      }
      const L = W.leverage(), at = (q) => L.find((r) => r.q === q).ratio;
      add(G, "순차입금 ÷ 최근 네 분기 영업이익이 회사 발표(2024년 1.6배, 2025년 2.1배)와 같고 2026년 9월 말은 2.76배", at("4Q24").toFixed(1) === "1.6" && at("4Q25").toFixed(1) === "2.1" && r2(at("3Q26")) === 2.76, L.map((r) => r.ratio.toFixed(2)).join(" "));
      const n = D.ndBridge, Q9 = D.op[8] - D.m9.prev.op + D.m9.cur.op;
      add(G, "순차입금 다리 합 = 기말 순차입금, 일곱 분기 FCF 합 = 다리의 적자, 최근 12개월 영업이익 = 연간 − 전년 누적 + 당기 누적", n.start + n.fcf + n.ret + n.other === n.end && Math.abs(-sm(D.qfcf.filter((x) => x != null)) - n.fcf) <= 20 && Q9 === D.ltm.op, n.end + "억");
      const ST = {}, BE = {}, ip = (r, f) => W.interestPath(r, f)[2], R0 = (x) => Math.round(x); W.stamina(0.01).forEach((x) => { ST[x.id] = x; }); W.breakEvens().forEach((x) => { BE[x.id] = (x.be * 100).toFixed(2); });
      add(G, "금리 체력: 1년 안에 갚을 빚 100원당 현금 코웨이 19·SK 4·쿠쿠 265·LG 263원, 이익 ÷ 이자 9.5·1.0·60·6.5배, 1%p에 이익의 3.0·26%, 1년에 빌려야 할 돈 1조 3,112억·4,464억", R0(ST.cw.cashPer) === 19 && R0(ST.sk.cashPer) === 4 && R0(ST.ck.cashPer) === 265 && R0(ST.lg.cashPer) === 263 && ST.cw.cover.toFixed(1) === "9.5" && ST.sk.cover.toFixed(1) === "1.0" && R0(ST.ck.cover) === 60 && ST.lg.cover.toFixed(1) === "6.5" && R0(ST.cw.add) === 283 && ST.cw.bite.toFixed(1) === "3.0" && R0(ST.sk.bite) === 26 && R0(ST.cw.need) === 13112 && R0(ST.sk.need) === 4464 && ["ck", "ch", "lg"].every((k) => ST[k].need < 0), "코웨이 " + ST.cw.cover.toFixed(1) + "배 · SK " + ST.sk.cover.toFixed(1) + "배");
      const a4 = ip(0.04508), a5 = ip(0.05508), k5 = ip(0.05508, W.PKG), L0 = W.ladder(), long = sm(D.bonds.filter((b) => b[2] > 2029).map((b) => b[0]));
      add(G, "3년 뒤 이자: 지금 1,069억, 빚이 그대로면 1,250·1,494억, 지금대로 2,155·2,601억, 권고대로 1,874억. 금리 몫 + 빚의 몫 = 증가액, 1%p 차이 = (총차입금 − 2030년 뒤 만기 회사채) × 1%", [a4.now, a4.now + a4.rate, a5.now + a5.rate, a4.tot, a5.tot, k5.tot].map(R0).join() === "1069,1250,1494,2155,2601,1874" && R0(a4.rate) === 181 && R0(a4.vol) === 906 && near(a4.now + a4.rate + a4.vol, a4.tot, 1e-9) && near(a5.tot - a4.tot, (a4.debt - long) * 0.01, 1e-6) && L0.total === 19300, R0(a4.tot) + "억 · " + R0(a5.tot) + "억");
      add(G, "본전 금리: 코웨이 4.18%·SK 3.75%·쿠쿠 3.30%·청호 5.93%, SK가 실제로 내는 이자율 3.99%는 본전보다 높음, SK 회사채 6,800억 가운데 2027년 2~3월 만기 2,100억", BE.cw === "4.18" && BE.sk === "3.75" && BE.ck === "3.30" && BE.ch === "5.93" && (W.skPaid() * 100).toFixed(2) === "3.99" && sm(W.RATES.skBonds.map((b) => b[0])) === 6800 && sm(W.RATES.skBonds.slice(0, 2).map((b) => b[0])) === 2100, "SK " + BE.sk + "%");
      const u6 = W.unit(), rm6 = D.unitEx.rate / 12, npv = (r) => sm(u6.rows.slice(0, 72).map((x) => x.bal)) / 12 * 0.8 * r, z = W.prize(10), H = W.RATES.hike;
      add(G, "금리 1%p의 요금 환산 월 약 320원(72개월 동안 더 받는 돈 = 늘어난 이자), 옮겨 온 10만 계정은 첫날 현금 −535억·장부 +276억, 지난 인상기 이익 +14.2%·−0.5%·−3.3%, 이자 3.0·3.1배", R0(W.feeFor(0.01) / 10) === 32 && near(W.feeFor(0.01) / 1.1 * 72, npv(0.01), 1e-6) && rm6 > 0 && R0(z.cash) === 535 && R0(z.op) === 276 && ["cw", "sk", "ck"].map((k) => ((H[k].op[1] / H[k].op[0] - 1) * 100).toFixed(1)).join() === "14.2,-0.5,-3.3" && (H.cw.intr[1] / H.cw.intr[0]).toFixed(1) === "3.0" && (H.sk.intr[1] / H.sk.intr[0]).toFixed(1) === "3.1" && r2(W.project()[1].debtEbitda) === 3.16 && r2(W.project(W.PKG)[1].debtEbitda) === 2.42, "월 " + R0(W.feeFor(0.01)) + "원");
      const c = W.collection();
      add(G, "회수액 = 금융리스 매출 − 채권 증가액으로 역산한 1년 회수율이 세 기간 모두 31~33.2%, 환율 잔차의 부호 = 원화 약세(2024·2025) +, 강세(최근) −", c.every((r) => r.c > 0.31 && r.c < 0.332) && c[0].fx > 0 && c[1].fx > 0 && c[2].fx < 0, c.map((r) => (r.c * 100).toFixed(1) + "%").join(" "));
      const P = W.project({ sell: 5000, defer: 0.3 });
      let dp = 0;
      const okP = P.every((r) => { const F1 = r.S - r.C, dd = 0.3 * B.comm * r.S - dp; dp = 0.3 * B.comm * r.S; return near(r.A, r.A0 - 5000 + r.S - r.C + r.I - r.L, 1e-9) && near(r.nd, r.nd0 - r.fcf + r.int + r.ret, 1e-6) && near(r.fcf, r.op - r.I + r.L - F1 + B.X - r.tax + dd + 4500, 1e-6); });
      const far = W.project({ g: 0, n: 80 })[79], st = W.steady(B.S, B.c, B.i - B.l);
      add(G, "빚 모형 항등식: 채권·순차입금·잉여현금의 기초 + 증감 = 기말, 판매가 그대로면 채권은 S ÷ (c − i + l)로 수렴", okP && near(far.A, st.A, 1e-6), Math.round(st.A) + "억 · 반감 " + st.half.toFixed(2) + "년");
      const u = W.unit(), e = u.rows[72], sv = sm(u.rows.slice(1).map((r, k) => u.prod / Math.pow(1 + D.unitEx.rate / 12, k + 1)));
      add(G, "한 대의 경제: 6년 뒤 누적 현금 = 금융리스 이익 = 운용리스 이익, 첫날 매출 = 제품 몫의 현재가치, 채권은 0으로 끝남, 현금 본전 22개월", near(e.cash, e.fin, 1e-9) && near(e.cash, e.op, 1e-9) && near(u.pv, sv, 1e-9) && Math.abs(e.bal) < 1e-3 && u.payback === 22, "첫날 +" + Math.round(u.day1 / 1e4) + "만 · 현금 −" + Math.round((u.cost + u.comm) / 1e4) + "만");
      const A = W.accountBridge(), own = A.filter((r) => r.own);
      add(G, "계정 다리: 새 계약 + 양수 − 해약 − 만기 = 순증, 역산한 만기는 공시된 소유권 도래(2019~2023)보다 2~9% 높음", A.every((r) => near(r.sales + r.buy - r.cancel - r.expiry, r.net, 1e-9)) && own.length === 5 && own.every((r) => r.expiry / r.own > 1.02 && r.expiry / r.own < 1.09), own.map((r) => "+" + ((r.expiry / r.own - 1) * 100).toFixed(1) + "%").join(" "));
      const w28 = W.wave(0.04).find((r) => r.y === 2028), er = A.map((r) => W.cohortMaturity(r.y, 5) / r.expiry - 1);
      add(G, "만기 예상: 2028년 97만~123만 계정(2025년 이탈의 1.6~2.1배), 5년 규칙은 2022~2025년 4% 안, 2019~2021년 26~38% 높음", Math.round(w28.lo / 10) === 97 && Math.round(w28.hi / 10) === 123 && r2(w28.lo / 595) >= 1.6 && r2(w28.hi / 595) <= 2.1 && er.slice(3).every((x) => Math.abs(x) < 0.04) && er.slice(0, 3).every((x) => x > 0.255 && x < 0.385), er.map((x) => (x * 100).toFixed(0) + "%").join(" "));
      const ir = D.lease.map((l) => W.implicitRate(l.g, l.pv)), rho = W.decay(D.lease[3].g), g3 = D.lease[3].g;
      const th = W.collectionTheory(0, 6, 0.059), thU = 12 * 72 / (sm(Array.from({ length: 72 }, (_, a) => (1 - Math.pow(1 + 0.059 / 12, -(72 - a))) / (0.059 / 12))));
      add(G, "내재이자율 네 시점 5.9~6.3%, 1~5년 구간 합 = 공시 금액, 판매가 그대로인 6년 계약의 이론 회수율 = 연 납입액 ÷ 평균 잔액 37.0%", ir.every((x) => x > 0.059 && x < 0.063) && near(g3[0] * (rho + rho ** 2 + rho ** 3 + rho ** 4), g3[1], 1e-6) && Math.abs(th - thU) < 1e-3 && r2(th) === 0.37, ir.map((x) => (x * 100).toFixed(2) + "%").join(" "));
      const V = {}; W.levers().forEach((l) => { V[l.id] = l.r; });
      const want = { base: [3.57, 5.00], g0: [3.68, 5.69], pay: [3.43, 4.60], coll: [3.40, 4.58], comm: [3.30, 4.67], abs: [3.29, 4.47], pkg: [2.86, 3.74], pkg2: [2.76, 3.43] };
      const okV = Object.keys(want).every((k) => r2(V[k][0].ratio) === want[k][0] && r2(V[k][2].ratio) === want[k][1]) && ["coll", "comm", "abs"].every((k) => V[k][2].debtEbitda > 3) && r2(V.pkg[2].debtEbitda) === 2.74 && r2(V.pkg2[2].debtEbitda) === 2.52;
      const fc = (g, cc) => W.project({ g: g, c: cc, n: 2 })[1].fcf, dN = 1 - B.m * (1 - B.tc) + B.pay * B.ni * B.m;
      add(G, "선택지 표와 권고 문장의 숫자 = 모형(지금대로 5.00배, 세 가지 묶음 3.74배·2.74배), 새 계약의 한계 배율 2.55배", okV && r2(dN / B.m) === 2.55 && r2(dN) === 0.87, Object.keys(want).map((k) => V[k][2].ratio.toFixed(2)).join(" "));
      const R1 = W.robust(1), R2 = W.robust(2);
      add(G, "가정 648가지에서 1·2년 뒤 배율이 2.5배 아래로 온 경우 0, 2년 뒤 흑자는 판매 0%(+315억) 또는 판매 +10%에 회수율 약 38%", R1.n === 648 && R1.under + R2.under === 0 && Math.round(fc(0, 0.32)) === 315 && fc(0.05, 0.32) < 0 && fc(0.1, 0.375) < 0 && fc(0.1, 0.385) > 0, "1년 " + R1.lo.toFixed(2) + "~" + R1.hi.toFixed(2) + " · 2년 " + R2.lo.toFixed(2) + "~" + R2.hi.toFixed(2));
      const O = W.opmBridge(), bk = W.backtest().b;
      add(G, "영업이익률 다리 합 = 18.2% − 18.9%, 맞추지 않은 2026년 9개월에서 채권·영업이익 오차 2% 안, 잉여현금은 모형이 1,300억쯤 낙관", near(O.from + sm(O.items.map((x) => x[1])), O.to, 1e-12) && Math.abs(bk.model.A / bk.actual.A - 1) < 0.02 && Math.abs(bk.model.op / bk.actual.op - 1) < 0.02 && Math.abs(bk.model.fcf - bk.actual.fcf - 1340) < 60, (O.items[1][1] * 100).toFixed(2) + "%p 판매수수료");
      const p1 = (x) => (x * 100).toFixed(1), my = W.local("my"), tha = W.local("th"), tf = W.twoFirms(), up = sm(D.oq.my.cur) - sm(D.oq.my.prev);
      add(G, "말레이시아 1~9월 원화 +22.4% = (1 + 링깃 +9.8%) × 환율, 환율 몫 1,301억(56%), 4분기 같은 성장이면 원화 +2.2%, 태국은 환율을 걷어내도 +33%", p1(my.nine.krw) === "22.4" && p1(my.nine.loc) === "9.8" && my.rows.every((r) => near((1 + r.loc) * (1 + r.fx) - 1, r.krw, 1e-12)) && Math.round(my.nine.fxWon) === 1301 && Math.round(up) === 2322 && my.rows.every((r, k) => Math.abs(r.krw - D.oq.my.yoy[k]) < 0.001) && p1(my.q4.same) === "2.2" && Math.round(tha.nine.loc * 100) === 33, my.rows.map((r) => p1(r.loc) + "%").join(" "));
      const ck = D.cuckooMy.m9, im = (r) => r.imp / r.rev;
      add(G, "쿠쿠 말레이시아: 매출 −17.4%, 손상 −14.3%라 손상 ÷ 매출은 7.2% → 7.5%, 줄인 매출은 코웨이가 늘린 3억 1,200만 링깃의 48%, 두 회사 합 +4.0%", p1(ck.cur.rev / ck.prev.rev - 1) === "-17.4" && p1(ck.cur.imp / ck.prev.imp - 1) === "-14.3" && p1(im(ck.prev)) === "7.2" && p1(im(ck.cur)) === "7.5" && Math.round(tf.up) === 312 && Math.round(tf.share * 100) === 48 && p1(tf.both) === "4.0", Math.round(tf.down) + " / " + Math.round(tf.up) + "백만 링깃");
      const K1 = W.stress(W.PKG), K0 = W.stress(), de = (xs) => r2(W.together(W.PKG, xs).debtEbitda), by = (a, id) => a.find((s) => s.id === id);
      add(G, "충격 시험: 권고 묶음은 여섯 충격 하나씩에 모두 3.0배 아래(판매 비용 2.98배가 최대), 손상 + 회수 3.04배, 지금대로는 충격 없이도 3.65배", K1.every((s) => s.de < 3) && r2(by(K1, "m").de) === 2.98 && K1.every((s) => s.de <= by(K1, "m").de) && de(["l", "c"]) === 3.04 && [["m", "l"], ["m", "c"], ["m", "E"], ["c", "E"]].every((x) => de(x) > 3) && r2(W.together({}, []).debtEbitda) === 3.65 && r2(by(K0, "g").ratio) === 5.69 && Math.abs(W.fxHit - 330) < 5 && Math.abs(W.lossHit - 0.01) < 0.0005, K1.map((s) => s.de.toFixed(2)).join(" "));
      const nr = W.nearest(W.PKG, 3), hd = W.headroom(W.PKG, 3), nl = Math.sqrt(sm(nr.u.map((x) => x * x)));
      add(G, "3.0배까지 가장 짧은 충격 조합: 경계 위에 있고(G = 0) 거리 0.77은 하나씩 갈 때의 어느 거리보다 짧음, 판매 비용 50%·회수 28%, 환원 25%면 1.30", Math.abs(nr.gap) < 1e-9 && near(nl, nr.beta, 1e-12) && r2(nr.beta) === 0.77 && hd.every((h) => h.t == null || h.t > nr.beta) && Math.round(nr.w[3] * 100) === 50 && Math.round(nr.w[1] * 100) === 28 && r2(W.nearest(Object.assign({}, W.PKG, { pay: 0.25 }), 3).beta) === 1.3, "β " + nr.beta.toFixed(2));
      add(G, "채권 100원의 한 해 마진: 조달금리 4.0% +0.15원, 4.7% −0.41원, 4.18%에서 0. LG전자는 벌어들인 현금의 21%, 코웨이는 121%를 채권에 넣음", r2(W.carry(0.04)) === 0.15 && r2(W.carry(0.047)) === -0.41 && Math.abs(W.carry(0.0418)) < 0.005 && Math.round(11379 / (11379 + D.lg.ocf[2]) * 100) === 21 && D.lg.lt[2] - D.lg.lt[1] === 11379 && Math.round(D.ltm.line / (D.ltm.line - 1761) * 100) === 121, W.carry(0.047).toFixed(2) + "원");
      const M = {}; D.models.forEach((m) => { M[m.n] = m; });
      const oc = (n) => (M[n].ocf / M[n].rev * 100).toFixed(1), rc = (n) => (M[n].rec / M[n].rev * 100).toFixed(1), fcx = (n) => ((M[n].ocf - M[n].capex) / M[n].rev * 100).toFixed(1), sk = D.us.shark, six = ["코웨이", "쿠쿠 말레이시아", "업바운드", "프리모 브랜즈", "프리미엄워터", "유레카 포브스"];
      add(G, "해외 여섯 회사: 매출 100원당 영업현금 코웨이 0.7·쿠쿠 1.8·업바운드 6.5·프리모 10.2·프리미엄워터 27.0·유레카 9.2원, 투자까지 빼면 프리모 3.7·프리미엄워터 13.6원, 업바운드의 빌려준 물건은 매출의 26%, 샤크닌자 부문 +51%", six.map(oc).join() === "0.7,1.8,6.5,10.2,27.0,9.2" && ["업바운드", "프리모 브랜즈", "유레카 포브스"].map(rc).join() === "4.3,6.5,8.5" && fcx("프리모 브랜즈") === "3.7" && fcx("프리미엄워터") === "13.6" && Math.round(M["업바운드"].goods / M["업바운드"].rev * 100) === 26 && Math.round((sk.home[1] / sk.home[0] - 1) * 100) === 51, six.map((n) => oc(n) + "원").join(" "));
      const nd0 = n.end, o0 = D.ltm.op, cut = (nd0 - 100 * dN) / (o0 - 100 * B.m), eb = o0 + D.ltm.dep, lgx = D.lg.lt[2] - D.lg.lt[1];
      add(G, "쉬운 설명의 예: 새 계약 100억을 줄이면 빚 87억·이익 34억이 줄어 빚 배율은 오히려 오름, 등급 배율은 지금 2.09배이고 3.0배까지 여유 1조 2,224억, 고객에게 묶인 돈 코웨이 121원·LG 21원", Math.round(100 * dN) === 87 && Math.round(100 * B.m) === 34 && cut > nd0 / o0 && r2(D.ltm.debt / eb) === 2.09 && Math.round(3 * eb - D.ltm.debt) === 12224 && Math.round(lgx / (lgx + D.lg.ocf[2]) * 100) === 21, (nd0 / o0).toFixed(4) + " → " + cut.toFixed(4));
      const o9 = O.items.map((x) => [x[0], (x[1] * 100).toFixed(2)]), Q3 = W.opmBridge(1), o3 = Q3.items.map((x) => [x[0], (x[1] * 100).toFixed(2)]), low = (a) => a.slice().sort((x, y) => x[1] - y[1])[0].join(" ");
      add(G, "3분기만 본 이익률 다리: 19.4% → 18.3%, 가장 많이 깎은 것은 매출원가 −1.05(1~9월은 판매수수료 −1.40), 판매수수료 −0.73·손상 −0.51·운반비 −0.44", near(Q3.from + sm(Q3.items.map((x) => x[1])), Q3.to, 1e-12) && p1(Q3.from) === "19.4" && p1(Q3.to) === "18.3" && low(o3) === "매출원가 -1.05" && low(o9) === "판매수수료 -1.40" && ["판매수수료 -0.73", "손상차손 -0.51", "운반비 -0.44"].every((t) => o3.some((x) => x.join(" ") === t)) && p1(D.cost3.cur[0] / D.cost3.rev[1]) === "36.7" && p1(D.cost3.prev[0] / D.cost3.rev[0]) === "35.6", o3.map((x) => x[1]).join(" "));
      const ld = W.ladder(), l28 = ld.rows.find((r) => r.y === 2028), fu = D.fund;
      add(G, "회사채 1조 9,300억(평균 3.73%): 2028년 만기 5,600억은 평균 3.3%, 4.51%로 바꾸면 한 해 +70억, 전부면 +150억. 2026년 발행액의 48%·2025년의 30%가 운영자금", ld.total === 19300 && sm(ld.rows.map((r) => r.v)) === ld.total && ld.avg.toFixed(2) === "3.73" && l28.v === 5600 && l28.r.toFixed(1) === "3.3" && Math.round(l28.more) === 70 && Math.abs(sm(ld.rows.map((r) => r.more)) - 151) < 1 && ld.three.map((b) => b.r.toFixed(2)).join() === "4.01,3.02,2.80,3.80,4.51" && Math.round(fu.issue[2026][1] / fu.issue[2026][0] * 100) === 48 && Math.round(fu.issue[2025][1] / fu.issue[2025][0] * 100) === 30, ld.rows.map((r) => r.y + " " + r.v).join(" · "));
      const ro = W.rollover(0.04508), pp = (x) => (x * 100).toFixed(2), ex = D.ltm.L - D.credit.oneoff;
      add(G, "평균 조달금리: 실제 3.78%, 새 금리 4.51%면 3.99·4.24·4.34%, 본전 금리 4.18%(일회성 114억을 빼면 4.47%), 4.51%의 마진 −0.26원·−0.03원, 3년 뒤 배율은 5.02배", pp(W.paidRate()) === "3.78" && ro.slice(1).map((r) => pp(r.avg)).join() === "3.99,4.24,4.34" && pp(W.breakEven()) === "4.18" && pp(W.breakEven(ex)) === "4.47" && r2(W.carry(0.04508)) === -0.26 && r2(W.carry(0.04508, ex)) === -0.03 && Math.abs(W.carry(W.breakEven())) < 1e-9 && r2(W.project({ r: ro[3].avg })[2].ratio) === 5.02 && W.rollover(0.038).every((r) => r.avg < W.breakEven()), ro.map((r) => pp(r.avg) + "%").join(" "));
      const sB = W.withStreet().r, sP = W.withStreet(W.PKG).r, K5 = D.street, ch = (a) => Math.round((a[2] / a[0] - 1) * 100), b1 = W.project()[0];
      add(G, "증권사(한화) 전망: 2027년 이익 −10%·빚 +44%(석 달), 그 이익을 넣으면 지금대로 3.05 → 3.19배(등급 2.36 → 2.58배), 권고대로 2.43 → 2.27배", ch(K5.op27) === -10 && ch(K5.nd27) === 44 && p1(K5.op27[2] / K5.op26[2] - 1) === "9.7" && p1(b1.op / D.ltm.op - 1) === "-2.1" && Math.round(b1.fcf) === -3308 && near(sB[0].op, W.withStreet().want, 1e-6) && [sB[0].ratio, sB[2].ratio, sB[0].debtEbitda, sB[2].debtEbitda, sP[0].ratio, sP[2].ratio].map((x) => x.toFixed(2)).join() === "3.05,3.19,2.36,2.58,2.43,2.27", sB.map((r) => r.ratio.toFixed(2)).join(" "));
      const hq = W.hqMonths(), h1 = sm(hq.map((h) => h.v)), h0 = sm(hq.map((h) => h.v0)), cr = D.credit, up5 = D.raw.map((r) => Math.round((r[2] / r[1] - 1) * 100));
      add(G, "본사가 못 받은 물건값: 말레이시아 9·미국 15·태국 23·인도네시아 34개월 치, 합 6,452억(+20%). 충당금 ÷ 리스총투자 6.5%, 3분기 손상 +41%, 제어 기판 +15%·와이어콘덴서 +11%", hq.map((h) => Math.round(h.m)).join() === "9,15,23,34" && Math.round(h1) === 6452 && Math.round((h1 / h0 - 1) * 100) === 20 && p1(cr.allow / cr.gross) === "6.5" && Math.round((D.cost3.cur[2] / D.cost3.prev[2] - 1) * 100) === 41 && up5[0] === 15 && up5[1] === 11 && W.project({ l: 0.032 - cr.oneoff / ((B.A + D.fl[2].a0) / 2), E: B.E + cr.oneoff, L: ex })[2].ratio.toFixed(1) === "4.9", Math.round(h1) + "억");
    }

    /* ---------- 제도 노트: 통합투자세액공제 ---------- */
    if (Rules) {
      const R = Rules, G = "제도 노트";
      const law = { gen: [10, 7.5, 5, 1], new: [12, 9, 6, 3], nst: [25, 20, 15, 15], semi: [30, 25, 20, 20] }; /* 조특법 제24조①2가 [시행 2026.9.18] */
      add(G, "공제율 표 = 조특법 제24조원문(16칸), 추가공제 10%·기본공제 2배 한도, 이월 10년", Object.keys(law).every((k) => R.SIZES.every((sz, i) => R.RATE[k][sz[0]] === law[k][i])) && R.ADD === 10 && R.ADD_CAP === 2 && R.CARRY_YEARS === 10, "16칸");
      const c0 = R.credit(R.EX), big = R.credit({ inv: 1000, avg3: 0, kind: "gen", size: "large" }), low = R.credit({ inv: 100, avg3: 300, kind: "new", size: "mid" });
      add(G, "공제액 = 기본(투자액 × 공제율) + 추가(min(초과분 × 10%, 기본 × 2)), 투자가 평균 이하면 추가 0", near(c0.base, 60, 1e-12) && near(c0.add, 10, 1e-12) && near(big.add, 20, 1e-12) && big.capped && low.add === 0 && near(low.base, 6, 1e-12), c0.total.toFixed(1) + "억원");
      const r4 = R.credit(Object.assign({}, R.EX, { region: "r4" })), kk = { r1: 1, r2: 1.1, r3: 1.3, r4: 1.5 };
      add(G, "지방우대계수(2027.1.1 시행)는 기본공제에만 곱한다: 1·1.1·1.3·1.5, 추가공제는 그대로", R.REGIONS.every((g) => g[2] === kk[g[0]]) && near(r4.base, 300 * 0.2 * 1.5, 1e-9) && near(r4.add, c0.add, 1e-12) && near(R.credit(Object.assign({}, R.EX, { region: undefined })).total, c0.total, 1e-12), c0.total.toFixed(0) + " → " + r4.total.toFixed(0) + "억원");
      const u = R.usage(c0.total, R.EX.cap, R.EX.r), all = R.usage(c0.total, 1e9, R.EX.r), tight = R.usage(c0.total, 5, R.EX.r);
      add(G, "이월: 사용액 + 소멸액 = 공제액, 한 해에 다 쓰면 현재가치 = 공제액 ÷ (1 + 할인율), 11년(당해 + 10년) 뒤 남은 몫은 소멸", near(u.used + u.lost, c0.total, 1e-9) && near(all.pv, c0.total / 1.08, 1e-9) && near(tight.lost, c0.total - 5 * 11, 1e-9) && u.pv < c0.total, u.pv.toFixed(1) + " / 소멸 " + tight.lost.toFixed(0));
    }
    /* ---------- 전표 종합 분석 보고서 ---------- */
    if (Ledger) {
      const G = "전표 종합 분석";
      const r = Ledger.analyze(Ledger.sample()), I = r.IS.X, B = r.BS.X, C = r.CF.X;
      const bal = r.years.every((y) => near(B[y].tot["자산총계"], B[y].tot["부채총계"] + B[y].tot["자본총계"], 1e-12));
      add(G, "예시 전표 → 손익: 결산 마감 전표는 빼고 매출 500·528, 영업이익 120·142, 재무상태표 자산 = 부채 + 자본", I[2024].rev === 500 && I[2025].rev === 528 && I[2024].op === 120 && I[2025].op === 142 && bal, "영업이익 " + I[2024].op + " → " + I[2025].op);
      const cfOk = r.years.every((y) => { const s = C[y].cat["영업"] + C[y].cat["투자"] + C[y].cat["재무"]; return near(s, C[y].cash1 - C[y].cash0, 1e-12) && ["영업", "투자", "재무"].every((k) => near(C[y].cat[k], r.cfDirect.X[y][k], 1e-12)); });
      add(G, "현금흐름: 간접법 세 활동의 합 = 현금 증감, 간접법 = 현금 행의 현금흐름 표시로 모은 직접법", cfOk, "2025 영업 " + C[2025].cat["영업"]);
      const pv = r.pvm.X[0];
      add(G, "물량·믹스·가격·원가 분해: 손으로 푼 값(물량 0, 믹스 20, 가격 −12, 원가 19)과 같고 합 = 매출총이익 변화 27", near(pv.vol, 0, 1e-9) && near(pv.mix, 20, 1e-9) && near(pv.price, -12, 1e-9) && near(pv.cost, 19, 1e-9) && near(pv.total, 27, 1e-9) && Math.abs(pv.resid) < 1e-9, "잔차 " + fmt(pv.resid));
      const dp = r.dupont.X, st = dp.steps[0], roeOk = dp.rows.every((w) => near(w.f[0] * w.f[1] * w.f[2], w.roe, 1e-12));
      add(G, "ROE 듀폰: 이익률 × 회전율 × 레버리지 = ROE, 세 로그 변화의 합 = ln(ROE₁ ÷ ROE₀)", roeOk && near(st.dln[0] + st.dln[1] + st.dln[2], Math.log(dp.rows[1].roe / dp.rows[0].roe), 1e-12) && near(st.total, Math.log(dp.rows[1].roe / dp.rows[0].roe), 1e-12), "Δln ROE " + st.total.toFixed(4));
      const ben = [], uni = [], rb = rng(5);
      for (let i = 0; i < 20000; i++) { ben.push(Math.pow(10, 5 + rb() * 4)); uni.push((1 + Math.floor(rb() * 9)) * 1e5 + rb() * 9e4); }
      const b1 = Ledger.benford(ben), b2 = Ledger.benford(uni);
      add(G, "벤포드 첫 자리: 로그 균등 금액은 MAD < 0.006(가까운 일치), 첫 자리가 고른 금액은 MAD > 0.015(불일치)", b1.mad < 0.006 && b2.mad > 0.015 && near(Ledger.BENFORD.reduce((a, v) => a + v, 0), 1, 1e-12), "MAD " + b1.mad.toFixed(4) + " · " + b2.mad.toFixed(4));
      const L2 = Ledger.sample(), base = { y: 2025, m: 5, memo: "", name: "", dept: "", prod: "", qty: 0, cf: "", ref: "", ent: "X" };
      [["D1", "2025-05-12"], ["D2", "2025-05-15"]].forEach(([no, dt]) => { L2.push(Object.assign({}, base, { no: no, date: dt, d: +dt.slice(8), typ: "비용", acct: "53300", dr: 2400000, cr: 0, partner: "v9" }), Object.assign({}, base, { no: no, date: dt, d: +dt.slice(8), typ: "비용", acct: "25100", dr: 0, cr: 2400000, partner: "v9" })); });
      L2.push(Object.assign({}, base, { no: "U1", date: "2025-05-20", d: 20, typ: "비용", acct: "81100", dr: 10, cr: 0 }), Object.assign({}, base, { no: "U1", date: "2025-05-20", d: 20, typ: "비용", acct: "10300", dr: 0, cr: 9 }));
      const q2 = Ledger.quality(L2.map((l) => Object.assign(l, { k: Ledger.classify(l.acct, l.name) })));
      add(G, "전표 품질: 사흘 사이 같은 거래처·계정·금액의 비용 전표 한 쌍을 중복 의심으로, 차대 1 차이 전표를 불일치로 잡는다", q2.nDupes === 1 && q2.dupes[0].amt === 2400000 && q2.nUnbalanced === 1 && Ledger.quality(Ledger.sample().map((l) => Object.assign(l, { k: Ledger.classify(l.acct, l.name) }))).nDupes === 0, "중복 " + q2.nDupes + " · 불일치 " + q2.nUnbalanced);
      const csv = "\ufeff회사코드,전기일,계정,debit,credit,거래처\nX,2025-01-03,10300,\"1,000\",0,\"a, b\"\nX,2025/01/03,33100,0,1000,\n";
      const rj = Ledger.readJournal(csv), miss = Ledger.readJournal("법인,일자,차변,대변\nX,2025-01-01,1,0\n");
      add(G, "전표 읽기: BOM·별칭 머리글·따옴표 속 쉼표·천 단위 쉼표를 읽고, 필수 열(계정코드)이 없으면 알린다", rj.errors.length === 0 && rj.lines.length === 2 && rj.lines[0].dr === 1000 && rj.lines[0].partner === "a, b" && miss.errors.length === 1 && /계정코드/.test(miss.errors[0]), rj.lines.length + "행");
    }
    /* ---------- CXMT 공시 분석 ---------- */
    if (env.Cxmt && env.CxmtData) {
      const C = env.Cxmt, D = env.CxmtData, G = "CXMT 공시", I = D.is, q = C.quarters(D), b = C.breakEven(D), A = C.split26(D, D.path.A), B = C.split26(D, D.path.B), r2 = (x, d) => x.toFixed(d == null ? 2 : d);
      add(G, "순이익 = 지배주주 + 비지배주주(일곱 기간)", Object.keys(I).every((k) => near(I[k].ni, I[k].nip + I[k].nmi, 0.0011)));
      add(G, "단일 분기의 합 = 누적 공시, 3분기 매출총이익률 = 회사 발표 89.53%", near(q["1H25"].rev + q["3Q25"].rev + q["4Q25"].rev, I["2025"].rev, 1e-9) && near(q["1Q26"].cogs + q["2Q26"].cogs + q["3Q26"].cogs, I["9M26"].cogs, 1e-9) && Math.abs(C.gm(q["3Q26"]) - D.gm3q26) < 5e-5, r2(C.gm(q["3Q26"]) * 100) + "%");
      add(G, "상반기 제품별 매출·원가의 합 = 손익계산서", near(D.prod1h26.DDR.rev + D.prod1h26.LPDDR.rev + D.prod1h26.etc.rev, I["1H26"].rev, 1e-5) && near(D.prod1h26.DDR.cogs + D.prod1h26.LPDDR.cogs + D.prod1h26.etc.cogs, I["1H26"].cogs, 1e-5));
      add(G, "단가·단위원가 변동률로 다시 구한 매출총이익률 = 공시(DDR·LPDDR, 2024·2025, 0.03%p 안)", ["DDR", "LPDDR"].every((k) => { const u = C.unitSplit(D.unit[k]); return Math.abs(u.gm24 - D.unit[k].gm["2024"]) < 3e-4 && Math.abs(u.gm25 - D.unit[k].gm["2025"]) < 3e-4; }));
      add(G, "2026 분해: 단가 × 물량 = 매출 배수, 단위원가 × 물량 = 원가 배수, 가격 몫 + 원가 몫 = 1", [A, B].every((s) => near(s.P * s.V, C.base26(D).R, 1e-9) && near(s.U * s.V, C.base26(D).K, 1e-9) && near(s.share - Math.log(s.U) / C.base26(D).dln, 1, 1e-9) && near(C.fromVolume(D, s.V).share, s.share, 1e-9)), "가격 몫 " + r2(B.share * 100, 0) + "~" + r2(A.share * 100, 0) + "%");
      const s0 = C.shock(D, { x: b.drop }), s1 = C.shock(D, { x: 0 });
      add(G, "손익분기 가격에서 영업이익 0, 하락 0이면 3분기 한국식 영업이익, 현금 손익분기가 더 깊음", Math.abs(s0.op) < 1e-9 && near(s0.be, b.drop, 1e-9) && near(s1.op, C.core(q["3Q26"]), 1e-9) && b.cashDrop > b.drop, "−" + r2(b.drop * 100, 1) + "% · 현금 −" + r2(b.cashDrop * 100, 1) + "%");
      add(G, "순현금 = 현금성 자산 − 차입금: −738억 → +2,160억 위안", Math.round(C.netCash(D.bs["2025"]) * 10) === -738 && Math.round(C.netCash(D.bs["9M26"]) * 10) === 2160);
      add(G, "버티는 햇수 × 연간 부족액 = 순현금, 가격이 더 내리면 기간이 짧아짐", (() => { const y = [b.drop, 0.9, 0.95].map((x) => C.runway(D, { x: x, capex: 71.23 })); return y.every((r) => near(r.years * -r.fcf, r.net, 1e-9)) && y[0].years > y[1].years && y[1].years > y[2].years; })());
      add(G, "회사 민감도 표: 단가·물량이 늘면 흑자 연도가 늦어지지 않음(원문 옮김 확인)", D.sens.rows.every((r) => r.y.every((y, i) => !i || y <= r.y[i - 1])) && D.sens.rows.every((r, j) => !j || r.y.every((y, i) => y <= D.sens.rows[j - 1].y[i])));
      add(G, "구매 물량 × 단가 지수 = 구매 금액 배수(여섯 품목), 부품은 2025년 단가 −49.5%·물량 +48%", Object.keys(D.buy.amt).every((k) => C.parts(D, k).every((r) => near(r.qty * r.idx / 100, r.amt / D.buy.amt[k][0], 1e-9))) && (() => { const p = C.parts(D, "부품(备件) 및 기타"); return Math.round((p[2].idx / p[1].idx - 1) * 1000) === -495 && Math.round((p[2].qty / p[1].qty - 1) * 100) === 48; })());
      const w = D.wpmNext / D.wafer.CXMT.wpm - 1, f = C.bitGrowth(w, 0.3);
      add(G, "비트 공급: 계획 51%, 웨이퍼 동결 15%, 로그 몫의 합 = 전체", Math.round(f * 100) === 51 && Math.round(C.bitGrowth(0, 0.3) * 100) === 15 && near(Math.log(1 + w) + Math.log(1.15), Math.log(1 + f), 1e-12));
      const day = (n) => new Date(Date.UTC(2027, 0, 1) + n * 864e5).toISOString().slice(0, 10);
      add(G, "수출통제법 기한: 2027-01-01부터 60일 = 3월 2일, 90일 = 4월 1일, 150일 = 5월 31일(90일 더 미루면 8월 29일), 270일 = 9월 28일, 1년 = 2028년 1월 1일. 가동률 13% 하락이면 공정 전환 15%가 사라짐", day(60) === "2027-03-02" && day(270) === "2027-09-28" && day(365) === "2028-01-01" && day(90) === "2027-04-01" && day(150) === "2027-05-31" && day(240) === "2027-08-29" && Math.round((1 - 1 / 1.15) * 100) === 13);
      if (env.MemScen) {
        const M = env.MemScen, ix = M.IDX.cxmt, up = (co) => { const l = M.CENTRAL.slice(); l[ix] = 0; return ((M.evaluate(co, l).value / M.evaluate(co, M.CENTRAL).value - 1) * 100).toFixed(1); };
        add(G, "'제재·지연' 단계의 적정주가 변화가 본문과 같음(하이닉스 +1.8%, 삼성전자 +1.6%)", up("skh") === "1.8" && up("sec") === "1.6", up("skh") + "% · " + up("sec") + "%");
      }
      if (env.MemDriversData) {
        const M = env.MemDriversData.asp, wr = (n) => Math.round(-C.worstRun(M, n).drop * 100);
        add(G, "마이크론 20년 단가의 최악 누적: 1년 −52%, 2년 −76%, 3년 −82%, 손익분기는 그보다 깊음", wr(1) === 52 && wr(2) === 76 && wr(3) === 82 && b.drop > 0.82);
      }
    }

    /* ---------- 나우라·커마텍 공시 분석 ---------- */
    if (env.CnEquip && env.CnEquipData) {
      const C = env.CnEquip, D = env.CnEquipData, G = "나우라·커마텍 공시", I = D.is, co = ["naura", "kema"], N9 = ["9M25", "9M26"], p = (x, d) => (x * 100).toFixed(d == null ? 1 : d) + "%";
      add(G, "매출에서 비용을 차례로 빼면 공시한 지배주주 순이익(두 회사, 2025·2026년 1~9월)", co.every((c) => N9.every((k) => Math.abs(C.pretax(I[c][k]) - I[c][k].it - I[c][k].nmi - I[c][k].nip) < 2e-5)));
      add(G, "단일 분기의 합 = 누적 공시(매출·매출원가·순이익)", co.every((c) => { const q = C.quarters(I[c]), s = (ks, f) => ks.reduce((a, k) => a + q[k][f], 0); return ["rev", "cogs", "nip"].every((f) => near(s(C.Q.slice(0, 4), f), I[c]["2025"][f], 1e-9) && near(s(C.Q.slice(4), f), I[c]["9M26"][f], 1e-9)); }));
      add(G, "순이익 다리: 일곱 항목의 합 = 순이익 변화, 한국식 영업이익은 두 회사 모두 감소", co.every((c) => { const b = C.bridge(I[c]["9M25"], I[c]["9M26"]); return Math.abs(b.sum - (b.to - b.from)) < 4e-5 && C.core(I[c]["9M26"]) < C.core(I[c]["9M25"]); }), "나우라 " + p(C.core(I.naura["9M26"]) / C.core(I.naura["9M25"]) - 1) + " · 커마텍 " + p(C.core(I.kema["9M26"]) / C.core(I.kema["9M25"]) - 1));
      add(G, "나우라 1~9월 매출총이익률 = 회사가 적은 41.41%·39.44%", Math.abs(C.gm(I.naura["9M25"]) - 0.4141) < 5e-5 && Math.abs(C.gm(I.naura["9M26"]) - 0.3944) < 6e-5);
      const ra = C.rdAdjust(D), pub = { "2021": 0.6231, "2022": 0.5547, "2023": 0.5139, "2024": 0.4248, "2025": 0.3450 };
      add(G, "연구비 자산화 비율 = 사업보고서 표(2021~2025), 자산화 = 상각이면 다시 계산한 순이익 = 공시", ra.every((r) => Math.abs(r.rate - pub[r.y]) < 2e-4) && near(C.rdAdjust({ rd: { x: { total: 5, cap: 2, amort: 2, ni: 7 } } })[0].adj, 7, 1e-12), "2025년 " + ra[4].adj.toFixed(1) + "억 위안");
      add(G, "상각 비율: 자산화가 늘지 않으면 1, 빨리 늘수록 작아짐, 40년 모의 계산과 일치", C.amortRatio(0, 10, 3) === 1 && C.amortRatio(0.1, 10, 3) > C.amortRatio(0.2, 10, 3) && (() => { const g = 0.12, c = (t) => Math.pow(1 + g, t); let a = 0; for (let k = 1; k <= 10; k++) a += c(40 - 3 - k + 1 - 1) / 10; return near(a / c(40), C.amortRatio(g, 10, 3), 1e-9); })());
      const H = D.heater, S = D.semi9m25, M = C.heaterMargin(S);
      add(G, "히터·구조부품 매출 ÷ 수량 = 원문 단가(히터 25.47·45.23·35.83만 위안)", [["2023", 25.47, 0.14], ["2024", 45.23, 0.14], ["9M25", 35.83, 0.16]].every((r) => Math.abs(C.price(H[r[0]]) - r[1]) < 0.0051 && Math.abs(C.price(D.struct[r[0]]) - r[2]) < 0.0051));
      add(G, "숨은 히터 이익률을 되넣으면 반도체용 전체 60.24%", near(M.w * M.g + (1 - M.w) * S.gmEx, S.gm, 1e-12), "히터·정전척 " + p(M.g));
      const f = C.project(D), P = D.proj.pub;
      add(G, "증설 사업: 3~6년째 순이익이 회사 표와 1만 위안 안에서 일치, 내부수익률 차이 1%p 안", P.nis.every((v, i) => Math.abs(f.yrs[i + 2].ni - v) < 1) && Math.abs(f.irr - P.irr) < 0.01 && Math.abs(f.cf.reduce((s, c, i) => s + c / Math.pow(1 + f.irr, i + 1), 0)) < 1e-4, "회사 " + p(P.irr) + " · 계산 " + p(f.irr));
      const e = C.solveEsc(D, D.kaixin.wacc);
      add(G, "역산한 정전척 판매량을 되넣으면 수익률 12.59%, 덜 팔거나 싸게 팔면 수익률이 내려감", near(C.project(D, { esc: e }).irr, D.kaixin.wacc, 1e-6) && C.project(D, { esc: 0.5 }).irr < f.irr && C.project(D, { ph: 0.9, pe: 0.9 }).irr < f.irr, "해마다 " + Math.round(e * 250) * 10 + "개");
      add(G, "카이신 몫: 비지배 27% + 지배 73% = 자회사 손익 전체", (() => { const k = C.kaixin(D); return near(k.b.all * 0.27, I.kema["9M26"].nmi, 1e-12) && near(k.b.parent + I.kema["9M26"].nmi, k.b.all, 1e-12); })(), "순이익 감소분의 " + p(C.kaixin(D).share, 0));
    }

    /* ---------- 투자 되짚기(계획대로 안 된 공장) ---------- */
    if (env.CapexPost) {
      const C = env.CapexPost, D = C.DATA, G = "투자 되짚기", r1 = (x) => Math.round(x * 1000) / 10, S = D.seosan;
      const L = C.leads(D).map((x) => x.n);
      add(G, "포드의 투자 연기는 서산 공시 55일 전, 기한을 바꾼 정정은 기한 0·3·9·70일 전", C.days(D.signal, "2023-12-20") === 55 && L.join() === "0,3,9,70");
      add(G, "서산: 집행액은 계획의 53%, 남은 돈 8,170억원", r1(S.spent / S.plan) === 53.4 && Math.round(S.plan - S.spent) === 8170);
      const q = C.quarterly(D.util["2024"], 0), g = Math.pow(D.capGrowth, 0.25) - 1;
      add(G, "되푼 석 달치를 다시 평균하면 공시한 누적 가동률(생산능력이 늘 때도)", Object.keys(D.util).filter((y) => Array.isArray(D.util[y])).every((y) => [0, g].every((h) => { const u = C.quarterly(D.util[y], h); let a = 0, k = 0; return u.every((v, i) => { a += v * Math.pow(1 + h, i); k += Math.pow(1 + h, i); return near(a / k, D.util[y][i], 1e-12); }); })) && r1(q[1]) === 36.5, "2024년 2분기 " + r1(q[1]) + "%");
      const b = C.breakEven({}), w = C.breakEven({ alpha: 0.2, beta: 0.5 }), e = (o) => { const c = C.compare(Object.assign({}, o, { x: C.breakEven(o) })); return near(c.once, c.staged, 1e-12); };
      add(G, "추가 비용이 한도와 같으면 두 방식의 기대손실이 같음, 본문의 25.2%·16.0%·8.0%", e({}) && e({ alpha: 0.2, beta: 0.5 }) && e({ p: 0.5, r: 0.4, s: 0.6 }) && r1(b) === 25.2 && r1(C.breakEven({ s: S.spent / S.plan })) === 16 && Math.abs(w - 0.0795) < 1e-9);
      add(G, "첫 단계가 투자 전체면 나눠 짓는 값은 0, 신호를 많이 놓칠수록 한도가 작아짐", near(C.breakEven({ s: 1 }), 0, 1e-12) && C.breakEven({ beta: 0.25 }) < b && C.breakEven({ beta: 0.5 }) < C.breakEven({ beta: 0.25 }));
      const t = D.pohang.map((x) => x.i / x.t * 1e4);
      add(G, "포항 인조흑연 톤당 투자비 1,361만원 → 3,548만원(2.6배), CAM9를 4년 미룬 값 1,254억원", Math.round(t[0]) === 1361 && Math.round(t[2]) === 3548 && Math.round(t[2] / t[0] * 10) === 26 && Math.round(C.delayValue(D.cam9.plan, 4, 0.08)) === 1254);
    }

    /* ---------- 대우조선해양: 이익과 현금 ---------- */
    if (env.Dsme) {
      const C = env.Dsme, D = C.DATA, G = "대우조선해양", V = D.versions, S = C.sum, g = C.gap(D), r1 = (x) => Math.round(x * 1000) / 10;
      add(G, "세 번 공시한 영업현금흐름은 같고(−17,581억) 영업이익만 9,120 → −15,109 → −15,751억", V.every((v) => S(v.cfo) === -17581) && V.map((v) => S(v.op)).join() === "9120,-15109,-15751");
      add(G, "순이익 − 영업현금 48,368억 = 순미청구 44,163 + 매출채권 8,165 + 재고 7,874 + 그 밖 −11,834", g.gap === 48368 && g.net === 44163 && g.ar === 8165 && g.inv === 7874 && g.net + g.ar + g.inv + g.rest === g.gap && g.rest === -11834);
      add(G, "처음 신호(2014-03-31)는 반기보고서(2015-08-17)보다 504일 빠름, 2013년까지 두 해 연속 신호는 세 회사 중 대우조선해양뿐", C.days(D.dates.fy2013, D.dates.loss) === 504 && C.fires(D.dsme, 3) === "A" && [D.shi, D.hhi].every((f) => [1, 2, 3, 4].every((i) => C.fires(f, i) !== "A")));
      const us = [0, 0.05, 0.1, 0.15, 0.2], base = C.poc({ u: 0 });
      add(G, "공사 한 건: 누적 이익 − 누적 현금 = 미청구공사 − 손실충당부채, 끝나면 어떻게 적어도 이익 = 현금 = P − C", us.every((u) => { const a = C.poc({ u: u }); return a.every((x, i) => near(x.profit - x.cash, x.due - x.prov, 1e-9) && x.cash === base[i].cash) && near(a[3].profit, -1000, 1e-9) && near(a[3].cash, -1000, 1e-9); }));
      const j = C.poc({}), q = [j[2].profit, j[3].profit - j[2].profit, j[2].due, j[2].due - base[2].due].map(Math.round);
      add(G, "본문의 612·−1,612·6,412·1,412억원, 누적 이익의 닫힌 식이 해마다 쌓은 계산과 같음", q.join() === "612,-1612,6412,1412" && us.every((u) => C.poc({ u: u }).slice(0, 3).every((x, i) => near(x.profit, C.cumProfit(10000, 11000, u, C.JOB.path[i]), 1e-9))));
      /* 참값 6%를 정한 가상 공사 40건에서 매출만 보고 축소율을 되찾는다 */
      const rnd = rng(1226); let tr = 0, bk = 0;
      for (let i = 0; i < 40; i++) { const c = 500 + 1500 * rnd(), P = c * (0.9 + 0.2 * rnd()), s0 = 0.1 + 0.3 * rnd(), s1 = s0 + 0.1 + 0.3 * rnd(), rev = (u) => { const w = C.poc({ P: P, C: c, u: u, path: [s0, s1, 1] }); return w[1].rev - w[0].rev; }; tr += rev(0); bk += rev(0.06); }
      add(G, "참값 6%인 가상 공사 40건의 매출에서 예정원가 축소율을 되찾음, 실제 자료는 4.7%·7.3%", near(C.impliedU(bk, tr), 0.06, 1e-9) && r1(C.impliedU(V[0].rev[0], V[2].rev[0])) === 4.7 && r1(C.impliedU(V[0].rev[1], V[2].rev[1])) === 7.3);
      const a = C.test(D.panel, 2), b = C.test(D.panel, 1), o = C.onsets(D.panel), t = (x) => [x.T.A, x.T.B, x.T.none].join();
      add(G, "13곳 시험: 2년 기준 2/3·5/18·16/71, 1년 기준 3/6·5/23·7/73, 적자 전환 15번 중 신호 없음 7번", D.panel.length === 13 && D.panel.every((f) => f.op.length === 12 && f.cfo.length === 12) && t(a) === "2,3,5,18,16,71" && t(b) === "3,6,5,23,7,73" && o.length === 15 && o.filter((x) => x.g === "none").length === 7);
      const ci = C.exactCI(3, 6), c0 = C.exactCI(0, 10);
      add(G, "피셔 검정은 차 맛 실험(3/4 대 1/4)의 17/70, 정확 구간은 알려진 값(0/10의 위쪽 30.8%, 3/6은 11.8~88.2%)과 같음", near(C.fisher([3, 4], [1, 4]), 17 / 70, 1e-12) && c0[0] === 0 && near(c0[1], 1 - Math.pow(0.025, 0.1), 1e-9) && r1(ci[0]) === 11.8 && r1(ci[1]) === 88.2 && a.pAny.toFixed(2) === "0.23" && b.pAny.toFixed(3) === "0.026");
    }

    /* ---------- 키코: 환헤지가 손실이 된 까닭 ---------- */
    if (env.Kiko) {
      const C = env.Kiko, D = C.DATA, E = D.example, A = D.simm, T = D.tae, G = "키코", r1 = (x) => Math.round(x * 10) / 10, sim = (cover, drop, path) => C.simulate({ usd: 1, cover: cover, drop: drop, path: path || "y2008" });
      const a1 = sim(1, 0), a2 = sim(2, 0), f2 = sim(2, 0, "fall"), f1 = sim(1, 0, "fall");
      add(G, "2008년 환율에 넣은 열두 달: 헤지 안 함 132.7, 선물환 110.5, 풋 131.2, 키코 111.9(수출만큼)·91.0억원(두 배)", [a1.S.none, a1.S.fwd, a1.S.put, a1.S.kiko, a2.S.kiko].map(r1).join() === "132.7,110.5,131.2,111.9,91");
      add(G, "수출만큼 맺은 키코는 실제 손실이 0, 두 배면 놓친 이익과 실제 손실이 똑같이 20.8억원, 수출이 40% 줄면 29.2억원", near(a1.k.real, 0, 1e-9) && r1(a2.k.real) === 20.8 && near(a2.k.real, a2.k.missed, 1e-9) && r1(sim(2, 0.4).k.real) === 29.2);
      const mix = [[0.5, 0], [1, 0.4], [2, 0], [2, 0.4], [3, 0.6]];
      add(G, "키코로 받은 돈 = 헤지 안 한 돈 + 풋 이익 − 놓친 이익 − 실제 손실(조건 다섯 벌, 두 환율 경로)", mix.every((m) => ["y2008", "fall"].every((p) => { const s = sim(m[0], m[1], p); return near(s.S.kiko, s.S.none + s.k.gain - s.k.missed - s.k.real, 1e-9); })));
      add(G, "환율이 10% 내린 해: 줄어든 수입 6.0억원 가운데 키코는 0.2억~0.4억원만 막음", r1(f2.plan - f2.S.none) === 6 && r1(f1.k.gain) === 0.2 && r1(f2.k.gain) === 0.4);
      const legs = C.remaining(A.deals, "2008-12"), y9 = C.book(A.deals, "2009-01", "2009-12").reduce((s, b) => s + b.avg, 0), l8 = C.lossAt(legs, A.rate08);
      add(G, "심텍 계약 11건으로 계산한 2008년 말 손실 2,068억원과 2009년 정산액 1,064억원이 공시한 2,025억·1,100억원과 4% 안에서 맞음", Math.round(l8) === 2068 && Math.round(y9) === 1064 && near(l8 / A.fair, 1, 0.04) && near(y9 / A.cash09.out, 1, 0.04));
      const ks = C.killRate(legs, A.eq[1]), tl = C.taeLegs(T), kt = C.killRate(tl, T.eq[1]);
      add(G, "손실이 자기자본과 같아지는 환율: 심텍 1,131원, 태산엘시디 1,007원. 그 환율의 손실 = 자기자본, 2008년 말에는 1.7배와 9.4배", Math.round(ks) === 1131 && Math.round(kt) === 1007 && near(C.lossAt(legs, ks), A.eq[1], 1e-6) && near(C.lossAt(tl, kt), T.eq[1], 1e-6) && r1(l8 / A.eq[1]) === 1.7 && r1(C.lossAt(tl, A.rate08) / T.eq[1]) === 9.4);
      /* 참값을 아는 값: 보통 옵션은 가먼-콜하겐, 닿으면 사라지는 풋은 반사 원리의 닫힌 식 */
      const vs = [[920.9, 4.8, 1], [920.9, 29.1, 0.5], [960, 10, 0.25], [1000, 20, 1]];
      add(G, "삼항 격자가 보통 풋·콜(가먼-콜하겐)과 닿으면 사라지는 풋(닫힌 식)의 값을 0.05원 안에서 되찾음", vs.every((v) => { const o = { S: v[0], K: E.K, KO: E.KO, KI: E.KI, vol: v[1], T: v[2] }, q = C.lattice(o); return near(q.vput, C.gk(v[0], E.K, v[1], v[2], true), 0.05) && near(q.vcall, C.gk(v[0], E.K, v[1], v[2], false), 0.05) && near(q.put, C.koPut(o), 0.05); }));
      const st = (S, v, n) => C.strip(S, v, E, n);
      add(G, "계약의 값: 921원에서 변동성 4.8%면 −9.7원(풋 2.5 − 콜 12.2), 29.1%면 −36.3원, 1,100원에서는 −340·−361원. 격자를 반으로 줄여도 같음", r1(st(D.deal.spot, 4.8).net) === -9.7 && r1(st(D.deal.spot, 29.1).net) === -36.3 && Math.round(st(1100, 4.8).net) === -340 && Math.round(st(1100, 29.1).net) === -361 && near(st(D.deal.spot, 29.1, 2000).net, st(D.deal.spot, 29.1).net, 0.02));
      add(G, "실제 손실 ÷ 수출대금: 의무가 두 배면 26%, 수출이 40% 줄면 61%, 의무가 줄어든 수출 안이면 0", Math.round(C.realShare(2, 1262, 930) * 100) === 26 && Math.round(C.realShare(2 / 0.6, 1262, 930) * 100) === 61 && [0, 0.2, 0.4, 0.6].every((d) => C.realShare((1 - d) / (1 - d), 1262, 930) === 0));
    }

    /* ---------- IFRS 18: 코웨이 영업이익 다시 나누기 ---------- */
    if (env.Ifrs18) {
      const C = env.Ifrs18, D = C.DATA, P = D.p, Q = C.quarters(), G = "IFRS 18", r0 = Math.round, r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100, col = (a, b, k) => C.sum(D.q.slice(a, b).map((r) => r[k]));
      add(G, "분기를 더하면 연간·누계 공시와 같음(영업이익, 기타수익, 기타비용)", [["2024", 0, 4], ["2025", 4, 8], ["9M25", 4, 7], ["9M26", 8, 11]].every((x) => near(col(x[1], x[2], 1), P[x[0]].op, 0.01) && near(col(x[1], x[2], 2), P[x[0]].oi, 0.01) && near(col(x[1], x[2], 3), P[x[0]].oe, 0.01)));
      add(G, "2026년 3분기 기타손익 항목의 합 = 기타수익 − 기타비용, 외환 네 항목의 합 = −922억원", near(C.sum(D.items.map((i) => i.v)), D.q[10][2] - D.q[10][3], 0.01) && near(C.sum(D.items.filter((i) => i.g === "fx").map((i) => i.v)), D.fx["3Q26"].con, 0.01));
      add(G, "분기 추정: 3Q26 2,608 → 1,695억원(−35.0%), 3Q25 2,431 → 2,624억원, 1Q26 2,764억원, 전년 대비 +7.3% → −35.4%", [Q[10].old, Q[10].now, Q[6].old, Q[6].now, Q[8].now].map(r0).join() === "2608,1695,2431,2624,2764" && r1((Q[10].now / Q[10].old - 1) * 100) === -35 && r1((Q[10].old / Q[6].old - 1) * 100) === 7.3 && r1((Q[10].now / Q[6].now - 1) * 100) === -35.4);
      add(G, "연간·누계 추정: 2024년 8,495, 2025년 9,157, 2025년 1~9월 7,078, 2026년 1~9월 7,043억원", ["2024", "2025", "9M25", "9M26"].map((k) => r0(C.newOp(P[k]))).join() === "8495,9157,7078,7043");
      add(G, "이자까지 옮기면 1~9월 6,350억원(옮긴 이자 693억원), 비율 0이면 옮기지 않은 값과 같음", r0(C.withFinancing("9M26", 1)) === 6350 && r0(C.funding("9M26")) === 693 && near(C.withFinancing("9M26", 0), C.newOp(P["9M26"]), 1e-9));
      const T = C.ltm();
      add(G, "순차입금 ÷ 최근 1년 영업이익: 2.76 → 2.86배, 이자까지 옮기면 3.2배", r2(T.r[0]) === 2.76 && r2(T.r[1]) === 2.86 && r1(T.r[2]) === 3.2);
      if (env.Coway) { const W = env.Coway.DATA; add(G, "코웨이 리포트의 숫자와 같음: 순차입금, 1~9월 이자비용과 리스 이자, 해외 법인에서 받을 돈", W.ltm.debt - W.ltm.cash === D.ltm.nd && near(W.fund.interest9, P["9M26"].int, 0.1) && near(W.fund.leaseInt9, P["9M26"].lease, 0.1) && near(C.sum(W.hq.map((h) => h[2])), D.hq.q3, 0.1) && near(C.sum(W.hq.map((h) => h[1])), D.hq.y25, 0.1)); }
      /* 참값을 정한 자료에서 기울기를 되찾는지 */
      const xs = C.moves().myr, tr = C.fit(xs, xs.map((v) => 60 * v - 20)), a = C.fxFit("myr"), b = C.fxFit("myr", true), u = C.fxFit("usd"), v = C.fxFit("usd", true);
      add(G, "회귀가 기울기 60인 가상 자료의 참값을 되찾고, 실제 자료의 설명력은 링깃 0.94(3Q26 제외 0.91), 달러 0.35(제외 0.00)", near(tr.b, 60, 1e-9) && near(tr.a, -20, 1e-9) && near(tr.r2, 1, 1e-9) && [a, b, u, v].map((f) => f.r2.toFixed(2)).join() === "0.94,0.91,0.35,0.00" && r0(a.b) === 58);
      add(G, "달러·링깃·원화 어느 통화로 청구해도 연결 외환손익은 받을 돈 × 원/링깃 변화율. 1링깃은 2026년 6월 말 379원, 9월 말 333원", r0(C.moves().won[10]) === 379 && r0(C.moves().won[11]) === 333 && [[-0.05, 0.01], [0.1, 0.04], [-0.125, -0.124]].every((m) => ["USD", "LOC", "KRW"].every((c) => near(C.intragroup(6452, m[0], m[1], c).group, 6452 * m[1], 1e-9))));
      add(G, "헤지 금액 시험: 과거 회귀는 3분기 손실의 56%, 2025년 말 잔액은 73%를 막음", r0((1 - C.hedge3q(b.b * 100) / C.hedge3q(0)) * 100) === 56 && r0((1 - C.hedge3q(D.hq.y25) / C.hedge3q(0)) * 100) === 73);
      const rc = C.recheck();
      add(G, "달러 빚의 환율 손익을 재무에 남기면(2026년 2월 말 링깃으로 전환): 3분기 영향 없음, 1~9월 증가율 −0.5 → +0.7%(만기일 시장 환율이면 +0.2%), 배율 2.91배", rc.q3 === 0 && r0(rc.g25) === 151 && r0(rc.g26) === 71 && r1(rc.growth[0] * 100) === -0.5 && r1(rc.growth[1] * 100) === 0.7 && r1(C.recheck(C.SWAP_MKT).growth[1] * 100) === 0.2 && r2(rc.ratio) === 2.91);
      const g = C.planGap({ plan: 100, core: 8, bal: 200, rate: -10, one: -6 });
      add(G, "가상 회사: 본업 108억원(달성), 새 영업이익 82억원(미달), 세 차이의 합 = 새 영업이익 − 계획", g.core === 108 && g.now === 82 && near((g.core - g.plan) + g.fx + g.one, g.now - g.plan, 1e-9));
      add(G, "예산의 환율 손익: 200억원 × (1,400 ÷ 1,450 − 1) = −6.9억원, 코웨이 링깃 5%는 323억원(3분기 종전 영업이익의 12%)", r1(C.budgetFx(200, 1450, 1400)) === -6.9 && C.budgetFx(200, 1400, 1400) === 0 && r0(D.hq.q3 * 0.05) === 323 && r0(D.hq.q3 * 5 / Q[10].old) === 12);
      const E = D.peers, k = E.cuckoo, kp = k.prev[0] + k.prev[1] - k.prev[2];
      add(G, "비교 회사: 에이피알 −9%(공시), 쿠쿠홈시스 −27%, 새 기준 전년 대비 −23%", r0((E.apr.now / E.apr.old - 1) * 100) === -9 && r0((C.peerNow(k) / k.old - 1) * 100) === -27 && r0((C.peerNow(k) / kp - 1) * 100) === -23 && r0(k.old / k.prev[0] * 100 - 100) === 12);
    }

    /* ---------- 접을 사업과 지킬 사업(LG 휴대폰, 양사 가전) ---------- */
    if (env.LgExit) {
      const L = env.LgExit, D = L.DATA, G = "철수와 유지", C = L.BASE.cost, pc = (x) => Math.round(x * 1000) / 10, m = L.meter(D.mc), ms = L.meter(D.mc, { scale: true }), at = (a, y) => a.find((r) => r[0] === y || r.y === y);
      add(G, "사라진 손실 7,101억원 = 휴대폰을 뺀 이익 − 처음 이익 = 중단영업 영업손실, 남은 비용 1,311억원(15.6%), 2019년은 15.1%", D.restate[2020].after - D.restate[2020].before === 7101 && Math.round(8412 * L.stranded(2020)) === 1311 && pc(L.stranded(2020)) === 15.6 && pc(L.stranded(2019)) === 15.1);
      add(G, "한도 규칙은 2017년 말, 철수 비용을 매출만큼 늘리면 2019년 말. 2011년은 한도의 50%", L.firstHit(m) === 2017 && L.firstHit(ms) === 2019 && pc(at(m, 2011).cum / C) === 50.2 && pc(at(m, 2017).cum / C) === 106.5);
      add(G, "아끼는 돈: 2017년 2조 2,194억원(철수 비용이 컸다면 2,764억원), 2019년 4,843억원, 2020년은 0", Math.round(L.saving(2017)) === 22194 && Math.round(L.saving(2017, { scale: true })) === 2764 && Math.round(L.saving(2019, { scale: true })) === 4843 && near(L.saving(2020), 0, 1e-9) && near(L.saving(2020, { scale: true }), 0, 1e-9));
      add(G, "흑자에 되돌리지 않고 이어서 셌다면 2016년 말에 한도의 95%", pc(D.mc.filter((r) => r[0] >= 2010 && r[0] <= 2016).reduce((s, r) => s - r[2] * L.BASE.avoid, 0) / C) === 94.9);
      const a = L.lgSum(), q = (rows, y) => pc(L.margin(at(rows, y)));
      add(G, "같은 범위(TV + 가전) 2025년: LG 54조 8,752억원에 2.1%, 삼성 −0.3%, 2014년부터 해마다 LG가 높음", at(a, 2025)[1] === 548752 && q(a, 2025) === 2.1 && q(D.ss, 2025) === -0.3 && a.every((r, i) => D.ss[i][0] === r[0] && (r[0] < 2014 || L.margin(r) > L.margin(D.ss[i]))));
      add(G, "삼성 가전 이익 계산: TV 이익 + 가전 쪽 이익 = 합계, TV −3.9%면 +3.8%, +2%면 −3.1%", [-0.04, 0, 0.03].every((t) => near(L.impliedRest(2025, t).op + D.ssTv[2025] * t, -2000, 1e-9)) && pc(L.impliedRest(2025, L.margin(at(D.tv, 2025))).margin) === 3.8 && pc(L.impliedRest(2025, 0.02).margin) === -3.1);
      const h0 = at(D.ha, 2020), h1 = at(D.ha, 2025), g = (k) => Math.round((h1[k] / h0[k] - 1) * 100);
      add(G, "LG 가전 2020 → 2025년: 매출 +59%, 자산 +69%, 이익 −18%, 자산 대비 이익 11.2% → 5.4%. 연간 적자 없음", g(1) === 59 && g(3) === 69 && g(2) === -18 && pc(h0[2] / h0[3]) === 11.2 && pc(h1[2] / h1[3]) === 5.4 && D.ha.every((r) => r[2] > 0));
      add(G, "최근 네 분기 LG 2조 2,577억원, 분기를 더한 2026년 1~9월이 공시 누계와 같음(반올림 1억원)", D.ttm.lg.reduce((x, y) => x + y, 0) === 22577 && Math.abs(D.ttm.lg[0] + 1622 - 15148) <= 1 && D.ttm.lg[1] + 2615 === 7379 && D.ttm.lg[2] + 1428 === 5715 && at(D.ha, "2026")[2] === 15148 + 5715);
      let worst = 0, over = false;
      [0.35, 0.5, 1, 1.5, 2.48].forEach((b) => { for (let k = 1; k <= 4000; k++) { const v = L.playRule(k / 4000 * 6 * C, C, b); if (v > L.worstRatio(b) + 1e-9) over = true; if (b === 1) worst = Math.max(worst, v); } });
      add(G, "손실 총액을 24,000가지로 바꿔도 최악의 배율을 넘지 않고, 한도 1배에서 2배로 가장 작음", !over && near(worst, 2, 1e-9) && [0.2, 0.6, 0.9, 1.1, 2, 3].every((b) => L.worstRatio(b) > 2) && Math.round(L.worstRatio(m[1].cum / C) * 10) === 38 && Math.round(L.worstRatio(m[m.length - 1].cum / C) * 10) === 35, "본문의 3.8배·3.5배");
      const s = L.mcMoves(2012).sd, V = (p, mu) => L.valueAt(-3000, p, mu, s, 0.08, C);
      add(G, "닫는 선은 사업 가치를 가장 크게 하는 선(조금 옮기면 가치가 줄어듦), 그 선에서 가치 = −철수 비용", [-2000, -500, 0, 800].every((mu) => { const p = L.exitLine(mu, s, 0.08, C), b = L.beta(mu, s, 0.08); return near(0.5 * s * s * b * b + mu * b, 0.08, 1e-9) && V(p, mu) > V(p + 50, mu) && V(p, mu) > V(p - 50, mu) && near(L.valueAt(p, p, mu, s, 0.08, C), -C, 1e-6); }));
      const T = L.driftTable(0.08);
      add(G, "추세로 보면 2016~2018년은 닫는 쪽, 2019~2020년은 기다리는 쪽. 2016년 필요한 추세 −250억원, 실제 −3,626억원", T.filter((t) => t.trend < t.need).map((t) => t.y).join() === "2016,2017,2018" && Math.round(T[1].need) === -250 && Math.round(T[1].trend) === -3626 && near(L.exitLine(L.needDrift(-6000, s, 0.08, C), s, 0.08, C), -6000, 1e-6));
    }

    /* ---------- 두 인수(코웨이·홈플러스) ---------- */
    if (env.PeBuyout) {
      const C = env.PeBuyout, D = C.DATA, G = "두 인수", r1 = (x) => Math.round(x * 1000) / 10, B = D.home.map(C.burden), by = (y) => B.find((b) => b.y === y), h = (y) => D.home.find((r) => r.y === y);
      add(G, "빚 ÷ 영업이익: 코웨이 2.4배, 홈플러스 18.5배. 코웨이홀딩스 다섯 해 배당 3,064억원, 이자 2,142억원", Math.round((D.coway[0].debt + D.spcDeal.loan) / D.coway[0].op * 10) === 24 && Math.round(D.homeDebt0 / h(2014).op * 10) === 185 && D.spc.reduce((s, r) => s + r.div, 0) === 3064 && D.spc.reduce((s, r) => s + r.int, 0) === 2142);
      add(G, "2016 → 2018년도: 빚 27% 감소, 이자 −775억원과 임차료 +714억원으로 둘의 합은 1% 감소", r1(1 - h(2018).debt / h(2016).debt) === 27.2 && by(2018).interest - by(2016).interest === -775 && by(2018).rent - by(2016).rent === 714 && r1(1 - by(2018).fixed / by(2016).fixed) === 1.2, "매출 대비 " + r1(by(2014).share) + "% → " + r1(by(2016).share) + "% → " + r1(by(2024).share) + "%");
      const L = C.ledger(D), inn = L.earned + L.sold + L.other, out = L.interest + L.repaid + L.capex + L.pref + L.change;
      add(G, "아홉 해 현금: 들어온 돈 = 나간 돈, 설명하지 못한 나머지는 들어온 돈의 5% 안", near(inn, out, 1e-9) && Math.abs(L.other) / inn < 0.05 && L.earned === 7326 && L.interest === 13481 && L.sold === 42105 && L.repaid === 25745 && L.capex === 8127, "나머지 " + L.other + "억원");
      add(G, "현금흐름으로 줄인 빚과 재무상태표에서 준 빚의 차이가 10% 안", Math.abs(L.repaid - (D.homeDebt0 - h(2024).debt)) / L.repaid < 0.1, L.repaid + "억원 · " + (D.homeDebt0 - h(2024).debt) + "억원");
      const g = C.gapVsPeer(D), twin = Object.assign({}, D, { emart: C.after(D).map((r) => ({ y: r.y, rev: r.rev * 2, capex: r.capex * 2 })) });
      add(G, "투자 비율 홈플러스 1.3%·이마트 2.9%, 차이 약 1조 368억원. 비율이 같은 회사와 비교하면 0", r1(g.own) === 1.3 && r1(g.peer) === 2.9 && Math.round(g.money) === 10368 && near(C.gapVsPeer(twin).money, 0, 1e-6));
      const a = C.commonShare(D.home, D.emart, 2014, 2024), lam = (D.lease16.after - D.lease16.before) / D.lease16.rev;
      const mk = (m) => m.map((v, i) => ({ y: i, rev: 1000, op: v * 1000 })), t = C.commonShare(mk([0.05, -0.01]), mk([0.06, 0.02]), 0, 1);
      add(G, "이중차분: 업황 −4%p·회사 −2%p로 만든 가상 자료에서 2%p와 67%를 되찾음, 본문의 72%·59%", near(t.only, -0.02, 1e-12) && near(t.share, 2 / 3, 1e-12) && Math.round(a.share * 100) === 72 && Math.round(a.peer / (a.own - lam) * 100) === 59 && r1(a.own) === -7.3 && r1(a.peer) === -5.3);
      const grid = [{}, { debt: 16178 }, { debt: 0, d: 0.08 }, { s: 20000, y: 0.08 }].every((o) => { const T = C.life(o), q = Object.assign({}, C.BASE, o); let e = q.e, k = 0; const f = Math.pow(1 - q.d, 0.001); while (e > C.outgo(q)) { e *= f; k += 0.001; } return Math.abs(k - T) < 0.01 && near(C.debtLimit(T, o), q.debt, 1e-6); });
      add(G, "버티는 햇수: 잘게 굴린 값과 닫힌 식이 같고 그 햇수를 넣으면 원래 빚이 나옴, 실제 빚 8.2년·인수 전 빚 12.8년", grid && Math.round(C.life({}) * 10) === 82 && Math.round(C.life({ debt: 16178 }) * 10) === 128 && Math.round(C.life({ d: 1 - 10006 / 10399 }) * 10) === 116 && Math.round(C.life({ d: 1 - 10006 / 10399, capex: 2283 }) * 10) === 69 && Math.round(C.debtLimit(10) / 1000) === 33 && C.life({ d: 0 }) === Infinity);
      add(G, "임차료율이 금리와 같으면 팔아 갚아도 햇수가 그대로, 높으면 줄고 낮으면 늘어남", near(C.life({ s: 25745, y: C.BASE.i }), C.life({}), 1e-12) && C.life({ s: 25745, y: 0.06 }) < C.life({}) && C.life({ s: 25745, y: 0.04 }) > C.life({}));
    }

    /* ---------- 과학적 경영관리의 기법 ---------- */
    if (env.MgmtLab) {
      const M = env.MgmtLab, G = "과학적 경영관리";
      const s0 = M.stickyCost(-0.2, 0.55, 0), s1 = M.stickyCost(-0.2, 0.55, 0.20), sUp = M.stickyCost(0.2, 0.55, 0.20);
      add(G, "원가 비대칭: β₂=0이면 대칭 원가와 같고, 매출 감소 시 비대칭 비용 > 대칭 비용 및 왕복 초과비용 > 0", near(s0.costGap, 0, 1e-12) && near(s0.roundTripOverhang, 0, 1e-12) && s1.costGap > 0 && s1.roundTripOverhang > 0 && near(sUp.costGap, 0, 1e-12), "감소 시 비용차 +" + s1.costGap.toFixed(2));
      const g1 = M.budgetGaming(76, 124, 80, 120, 20), g2 = M.budgetGaming(100, 100, 80, 120, 20);
      add(G, "예산 게임(Jensen): 꺾인 보상선은 실적 이동 차익 > 0, 선형 보상선은 어떤 이동에서도 차익 = 0", g1.kinkGain > 0 && near(g1.linGain, 0, 1e-12) && near(g2.linGain, 0, 1e-12) && near(M.linearBonus(100, 80, 120), 100, 1e-12), "꺾인 차익 +" + g1.kinkGain.toFixed(1) + "점 · 선형 0");
      const bw = M.bullwhipBound(3, 6, 3), exact1 = 1 + 2 * 3 / 6 + 2 * 9 / 36;
      add(G, "채찍효과(Chen et al. 2000): 1단계 분산 배율 = 1 + 2L/p + 2L²/p², 2단계 이상에서 정보 공유 < 분산 발주", near(bw.single, exact1, 1e-12) && near(bw.stages[3].decVar, Math.pow(exact1, 3), 1e-12) && bw.stages[2].cenVar < bw.stages[2].decVar && bw.stages[3].cenVar < bw.stages[3].decVar, "3단계 분산 " + bw.stages[3].decVar.toFixed(2) + "배 vs 공유 " + bw.stages[3].cenVar.toFixed(2) + "배");
      const sim1 = M.bullwhipSim(3, 6, 3, 36, 7103), sim2 = M.bullwhipSim(3, 6, 3, 36, 7103);
      add(G, "채찍효과 시뮬레이션: 시드 고정 재현성 및 상류로 갈수록 표준편차 증폭", near(sim1.ratios[3], sim2.ratios[3], 1e-12) && sim1.ratios[3] > sim1.ratios[0], "3단계 SD " + sim1.ratios[3].toFixed(2) + "배");
      const fp1 = M.factoryPhysics(0.75, 1.0, 1.0, 100, 0.01), fp2 = M.factoryPhysics(0.92, 1.0, 1.0, 100, 0.01);
      add(G, "공장 물리학: 리틀의 법칙 WIP = TH × CT 정확 일치, 가동률 상승 시 대기시간·재공품 급증", near(fp1.wip, fp1.th * fp1.ctTotal, 1e-9) && near(fp2.wip, fp2.th * fp2.ctTotal, 1e-9) && fp2.ctQueue > fp1.ctQueue * 3, "가동률 75%→92% 대기 " + fp1.ctQueue.toFixed(1) + "→" + fp2.ctQueue.toFixed(1) + "일");
      const t0 = M.tocTrap(800, 800), t1 = M.tocTrap(1000, 800);
      add(G, "TOC vs 전부원가: 생산=판매이면 두 이익·현금 일치, 과잉생산 시 전부원가 이익 증가·현금 감소", near(t0.absProfit, t0.throughputProfit, 1e-12) && near(t0.cashFlow, t0.throughputProfit, 1e-12) && t1.absProfit > t0.absProfit && t1.cashFlow < t0.cashFlow && near(t1.absProfit - t1.throughputProfit, t1.deferredFixed, 1e-12), "이익 +" + (t1.absProfit - t0.absProfit).toFixed(0) + " · 현금 " + (t1.cashFlow - t0.cashFlow).toFixed(0));
      const w0 = M.wmsSim(2.5, 2.5), w1 = M.wmsSim(2.5, 3.5);
      add(G, "체계적 경영관리(Bloom): 점수 변화 없으면 개선 0, 점수 상승 시 영업이익·ROIC 개선 및 불량+물량 합 = 이익 증가", near(w0.opGain, 0, 1e-12) && w1.opGain > 0 && w1.newRoic > w1.baseRoic && near(w1.scrapSave + w1.volOpGain, w1.opGain, 1e-12), "ROIC " + (w1.baseRoic * 100).toFixed(1) + "% → " + (w1.newRoic * 100).toFixed(1) + "%");
      const nmInd = M.noiseModel(6, 20, 5, 0), nmCor = M.noiseModel(6, 20, 5, 0.5);
      add(G, "판단의 잡음(Kahneman): MSE = Bias² + Noise² 항등식 및 독립 채점(ρ=0) < 집단 동조(ρ=0.5)", near(nmInd.mseSingle, 36 + 400, 1e-12) && near(nmInd.mseAvg, 36 + 400 / 5, 1e-12) && nmInd.noiseSdAvg < nmCor.noiseSdAvg && nmCor.noiseSdAvg < 20, "RMSE 1인 " + nmInd.rmseSingle.toFixed(1) + " → 독립 " + nmInd.rmseAvg.toFixed(1) + " vs 동조 " + nmCor.rmseAvg.toFixed(1));
      const erMid = M.expectedRoa(0.5, 0.5), erHiF = M.expectedRoa(0.5, 0.9), erHiI = M.expectedRoa(0.9, 0.5);
      add(G, "업종 대 기업 백분위: 중위(50/50)이면 평균 ROA, 기업 상위 10% 효과가 업종 상위 10%보다 큼", near(erMid.roa, 3.78, 1e-9) && erHiF.roa > erHiI.roa && M.STRAT_BENCH.every((b) => Math.abs(b.ind + b.iy + b.corp + b.firm + b.other - 100) < 0.05), "기업 90% " + erHiF.roa.toFixed(2) + "% > 업종 90% " + erHiI.roa.toFixed(2) + "%");
      const cl = M.stickyCost(-0.3, 0.3, 0.4);
      add(G, "하방경직성이 상승 탄력성보다 커도 매출이 줄 때 비용이 늘지 않음(하락 탄력성 0에서 멈춤)", near(cl.cSticky, cl.c0, 1e-12) && near(cl.eDown, 0, 1e-12) && [0.3, 0.6, 0.9].every((b1) => [0, 0.2, 0.4].every((b2) => M.stickyCost(-0.3, b1, b2).cSticky <= 30 + 1e-12)), "β₁ 0.30·|β₂| 0.40, 매출 −30% → " + cl.cSticky.toFixed(2) + "억");
      const sb = M.budgetGaming(75, 125, 80, 120, 20);
      add(G, "목표를 10% 낮추면 달성률 기준 선형 보상도 늘어남(75%에서 2.5점 × 8.33%p = 20.8점), 꺾인 보상은 58.3점", near(sb.sandbagLin, 2.5 * (75 / 0.9 - 75), 1e-9) && near(sb.sandbagKink, 50 + 2.5 * (75 / 0.9 - 80), 1e-9), "선형 +" + sb.sandbagLin.toFixed(1) + " · 꺾인 +" + sb.sandbagKink.toFixed(1));
    }

    /* ---------- 업종 대 실력 분산분해 (OpenDART 코스피 446곳) ---------- */
    if (env.ProfitVar && env.CapexPanelData) {
      const PV = env.ProfitVar, R = PV.PY_REF, G = "업종 대 실력";
      const A = PV.analyze(env.CapexPanelData), w0 = A.w0, r0 = A.r0, sz0 = A.sz0;
      const sumSh = (o) => o.share.year + o.share.ind + o.share.iy + o.share.firm + o.share.err;
      add(G, "헨더슨 1법 다섯 분산성분 비중 합 = 100% (기본·원자료·3년뒤·규모통제)", [w0, r0, A.w3, sz0].every((x) => near(sumSh(x), 1, 1e-12)) && w0.N === R.n, w0.N + "건");
      add(G, "브라우저 엔진 = Python 분석 결과(analyze.py) 소수점 9자리 일치 (기본 분산성분 5개)", near(w0.share.year, R.w_year, 1e-9) && near(w0.share.ind, R.w_ind, 1e-9) && near(w0.share.iy, R.w_iy, 1e-9) && near(w0.share.firm, R.w_firm, 1e-9) && near(w0.share.err, R.w_err, 1e-9), "회사 " + (w0.share.firm * 100).toFixed(2) + "% · 업종 " + (w0.share.ind * 100).toFixed(2) + "%");
      add(G, "단순 제곱합(SS/SST)은 업종을 1.6배, 업종×연도를 1.5배로 키움(본문 숫자)", near(w0.naive.iyIncr, R.w_naive_iy_incr, 1e-9) && (w0.naive.ind / w0.share.ind).toFixed(1) === "1.6" && (w0.naive.iyIncr / w0.share.iy).toFixed(1) === "1.5", "단순 " + (w0.naive.iyIncr * 100).toFixed(2) + "% vs 헨더슨 " + (w0.share.iy * 100).toFixed(2) + "%");
      add(G, "원자료·규모 통제 결과도 Python 기준과 일치하고 지속 회사 > 업종 5배 이상", near(r0.share.ind, R.raw_ind, 1e-9) && near(r0.share.firm, R.raw_firm, 1e-9) && near(sz0.share.firm, R.sz_firm, 1e-9) && sz0.share.firm / sz0.share.ind > 5, "규모통제 후 회사 " + (sz0.share.firm * 100).toFixed(2) + "%");
      const tr = A.trans;
      add(G, "3년 5분위 전이 행렬: 모든 행 합 = 100%, 전체 합 = 2,744건, Q5·Q1 잔류율 = Python 기준", tr.pct.every((row) => near(Fin.sum(row), 1, 1e-12)) && Fin.sum(tr.counts.map(Fin.sum)) === R.n && near(tr.pct[4][4], R.q5_stay, 1e-9) && near(tr.pct[0][0], R.q1_stay, 1e-9), "Q5 " + (tr.pct[4][4] * 100).toFixed(1) + "% · Q1 " + (tr.pct[0][0] * 100).toFixed(1) + "%");
      const ind26 = A.inds.find((d) => d.ind === 26), ind30 = A.inds.find((d) => d.ind === 30), ind21 = A.inds.find((d) => d.ind === 21), ind24 = A.inds.find((d) => d.ind === 24);
      add(G, "업종별 구조 차이: 전자부품 분산 > 자동차·부품, 의약품 3년 지속성 > 1차 금속", ind26 && ind30 && ind21 && ind24 && ind26.sd > ind30.sd * 1.8 && ind21.rank3.toFixed(2) === "0.61" && ind24.corr3.toFixed(2) === "0.04" && ind24.rank3.toFixed(2) === "0.36", "전자 SD " + (ind26.sd * 100).toFixed(1) + "%p · 같은 해 순위 상관 의약품 " + ind21.rank3.toFixed(2) + " · 1차 금속 " + ind24.rank3.toFixed(2));
      const dg = PV.diagnose(ind26, w0.mean, 0.08);
      add(G, "우리 회사 진단 항등식: 전체 평균 + 업종 효과 + 회사 격차 = 현재 ROA, 표준편차 비중² = 분산 비중", near(dg.overallMean + dg.indEff + dg.firmGap, 0.08, 1e-12) && near(w0.sdShare.firm * w0.sdShare.firm, w0.share.firm, 1e-12) && near(w0.sdShare.ind * w0.sdShare.ind, w0.share.ind, 1e-12), "3년 기대 ROA " + (dg.pred3 * 100).toFixed(2) + "%");
      const bal = []; ["a", "b"].forEach((j) => [1, 2, 3, 4].forEach(() => bal.push({ ind: j, n: 3 })));
      const fb = PV.firmRepeats(bal);
      add(G, "같은 회사 반복 계수: 업종 2·회사 3·4년 균형 자료의 손 계산(6과 3), 코스피 자료는 Python과 일치", near(fb.ind, 6, 1e-12) && near(fb.mu, 3, 1e-12) && fb.firms === 6 && near(w0.repeats.ind, R.rep_ind, 1e-9) && near(w0.repeats.mu, R.rep_mu, 1e-9), "C_I " + w0.repeats.ind.toFixed(1) + " · C_μ " + w0.repeats.mu.toFixed(2));
      /* 같은 식을 Python과 JS에 옮겨 맞춰 보는 것만으로는 식의 잘못을 못 잡는다. 분산을 미리 정한 자료에서 그 값을 되찾는지 본다 */
      const T = { year: 1, ind: 4, iy: 3, firm: 30, err: 32 }, tt = 70, tb = PV.bootstrap(A.w, 200, 1225, T);
      const off = (o) => Math.max.apply(null, Object.keys(T).map((k) => Math.abs(o[k] - T[k] / tt)));
      add(G, "분산을 미리 정한 가상 자료 200벌에서 다섯 성분을 1%p 안으로 되찾고, 회사 반복을 무시한 식은 못 찾음", off(tb.mean) < 0.01 && tb.meanNoRepeat.ind - T.ind / tt > 0.02 && T.iy / tt - tb.meanNoRepeat.iy > 0.02, "업종 참값 " + (T.ind / tt * 100).toFixed(1) + "% → " + (tb.mean.ind * 100).toFixed(1) + "%(무시하면 " + (tb.meanNoRepeat.ind * 100).toFixed(1) + "%)");
      add(G, "6년 뒤까지 이어지는 회사 몫: 상관 0.51 → 0.33, 공분산 36% 감소(Python과 일치)", near(A.pers.corr6, R.corr6, 1e-9) && near(A.pers.ratio, R.ratio6, 1e-9) && A.pers.linked === 1443 && A.pers.elig === 1510, "6년 기준 회사 몫 " + (A.pers.ratio * w0.share.firm * 100).toFixed(0) + "%");
    }
    return out;
  }

  return { run: run, legacyNpv: legacyNpv };
});
