/* 마이크론 실적으로 메모리 시나리오 가정 점검(tools/mem-scenario.html #s-mu, tools/samsung.html #s-cycle).
   마이크론은 회계연도가 9월 초에 끝나므로 FQ1-27(2026.9.4~12.3)은 달력 4분기와 거의 겹친다.
   자료는 회사 발표 원문(SEC 8-K 첨부 99.1)이 우선이고, 원문 보도자료에 없는 제품별 수치(D램·낸드 매출, 가격·출하 변화,
   HBM 시장 규모)는 실적 발표 보도 두 곳이 같은 값을 적은 것만 쓴다.
   계산: 모형 중심 시나리오(MemScen.CENTRAL)의 2027년 HBM 시장 규모 배수 = (1 + HBM 비트 공급 증가) × HBM 가격 지수,
   마이크론의 '2027년 업계 HBM 시장 약 3배'에 맞추는 HBM 가격 배수, 낸드 가격을 2028년까지 4Q26 수준에 두는 경로,
   그리고 이를 evaluate의 pxPath 덧씌우기로 넣은 적정가. 교육용이며 투자 권유가 아니다. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MemMicron = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const MU = {
    asof: "2026-12-17",
    period: "FQ1-27(2026.9.4~12.3, 13주)",
    /* 원문: Form 8-K 첨부 99.1 보도자료(백만 달러) */
    rev: 63613, revPrev: 54229, revYear: 13643,
    gpN: 55332, opN: 53177, opG: 52763, niG: 47211,
    epsN: 39.93, cfo: 48248, capexNet: 11733, fcfAdj: 36515,
    inv: 10993, invPrev: 10372,
    seg: [   /* 사업부: 매출(백만 달러), 매출총이익률, 영업이익률 */
      { id: "CMBU", name: "클라우드 메모리(HBM·클라우드 D램)", rev: 20909, gm: 0.83, om: 0.78 },
      { id: "CDBU", name: "코어 데이터센터", rev: 20892, gm: 0.90, om: 0.86 },
      { id: "MCBU", name: "모바일·PC", rev: 13485, gm: 0.90, om: 0.89 },
      { id: "AEBU", name: "자동차·임베디드", rev: 8323, gm: 0.85, om: 0.83 }
    ],
    guide: { rev: 68000, revBand: 1500, gm: 0.87, epsN: 43.50 },   /* FQ2-27(2026.12~2027.2) 가이던스 */
    /* 보도(실적 발표 자료 인용, 두 곳 일치): D램·낸드 매출(십억 달러)과 직전 분기 대비 가격·출하 */
    dram: { rev: 46.5, px: 0.10, bits: "한 자릿수 중반 증가" },
    nand: { rev: 16.6, px: 0.22, bits: "한 자릿수 초반 감소(공급 제약)" },
    dio: 115,   /* 재고 일수(보도) */
    hbmTam: { mult: 3, usd: 200, note: "2027년 업계 HBM 시장 약 3배, 2,000억 달러에 근접" },
    says: [
      "2027년 HBM은 가격과 물량을 확정하고 완판, 2027년 가격은 2026년보다 크게 높다",
      "고객의 D램·낸드 수요가 2027·2028년 공급 가능량을 웃돈다",
      "HBM4 출하가 2027년 초 HBM3E를 넘어선다"
    ]
  };

  /* 같은 시점의 반대 시각: TrendForce(2026.11.25) 중국 CSP 주문 축소로 2027 낸드는 공급 과잉·가격 하락, D램은 부족 지속·인상 폭 축소 */
  const TF = { date: "2026-11-25", nandRev27: 419.3, nandG: 0.29, dramRev27: 1150, dramG: 0.69 };

  const ratio = (a, b) => a / b;
  /* 마이크론 손익 요약 */
  function summary() {
    const m = MU;
    return {
      qoq: ratio(m.rev, m.revPrev) - 1, yoy: ratio(m.rev, m.revYear) - 1,
      gm: m.gpN / m.rev, om: m.opN / m.rev, omG: m.opG / m.rev,
      capexR: m.capexNet / m.rev, fcfR: m.fcfAdj / m.rev,
      guideQoq: m.guide.rev / m.rev - 1,
      segSum: m.seg.reduce((a, s) => a + s.rev, 0),
      dramShare: m.dram.rev * 1000 / m.rev, nandShare: m.nand.rev * 1000 / m.rev
    };
  }

  /* 모형 중심의 2027 HBM 시장 규모 배수(4Q26 가격·2026 물량 = 1)와 AI 투자 단계별 값 */
  function hbmTam(M, lv) {
    lv = lv || M.CENTRAL;
    const at = (l) => { const y = M.industry(l)[0]; return { bits: 1 + y.s.hbm, px: y.price.hbm, mult: (1 + y.s.hbm) * y.price.hbm }; };
    const c = at(lv), byAi = [0, 1, 2, 3, 4].map((a) => { const l = lv.slice(); l[M.IDX.ai] = a; return at(l); });
    const need = MU.hbmTam.mult / c.mult;   /* 물량은 그대로 두고 가격만으로 맞출 때의 배수 */
    /* 마이크론 배수가 AI 단계 몇에 해당하나(단계 사이 선형 보간, 1 = 가속) */
    let eq = null;
    for (let k = 0; k < 4; k++) {
      const hi = byAi[k].mult, lo = byAi[k + 1].mult;
      if (MU.hbmTam.mult <= hi && MU.hbmTam.mult >= lo) { eq = k + 1 + (hi - MU.hbmTam.mult) / (hi - lo); break; }
    }
    if (eq == null) eq = MU.hbmTam.mult > byAi[0].mult ? 1 : 5;
    return { center: c, byAi: byAi, need: need, pxNeeded: c.px * need, aiEq: eq };
  }

  /* 낸드를 2028년까지 4Q26 수준(1.00)에 두고, 2029년은 중심의 2028→2029 변화율만 따르는 경로의 배수 */
  function nandHold(M, lv) {
    const P = M.industry(lv || M.CENTRAL).map((y) => y.price.nand);
    const target = [1, 1, P[2] / P[1]];
    return { center: P, target: target, mult: target.map((t, i) => t / P[i]) };
  }

  /* 덧씌우기: hbm(시장 3배를 가격으로), nand(부족 지속), both */
  function overlays(M, lv) {
    lv = lv || M.CENTRAL;
    const h = hbmTam(M, lv), n = nandHold(M, lv), H = [h.need, h.need, h.need];
    const sets = [
      { id: "base", name: "모형 중심(변경 없음)", opt: {} },
      { id: "hbm", name: "HBM: 2027 시장 3배를 가격으로", opt: { pxPath: { hbm: H } } },
      { id: "nand", name: "낸드: 2028년까지 4Q26 가격 유지", opt: { pxPath: { nand: n.mult } } },
      { id: "both", name: "둘 다(마이크론 시각)", opt: { pxPath: { hbm: H, nand: n.mult } } }
    ];
    const ind = M.industry(lv);
    return sets.map((s) => {
      const out = { id: s.id, name: s.name };
      ["skh", "sec"].forEach((co) => {
        const e = M.evaluate(co, lv, Object.assign({ ind: ind }, s.opt));
        out[co] = { value: e.value, upside: e.upside, op27: e.years[0].op, op28: e.years[1].op };
      });
      return out;
    }).map((r, i, a) => { ["skh", "sec"].forEach((co) => { r[co].dv = r[co].value / a[0][co].value - 1; }); return r; });
  }

  /* HBM 시장 3배를 가격과 물량으로 나눔: θ = 가격이 맡는 몫(로그 기준). 가격 × need^θ, 물량 × need^(1−θ) */
  function hbmSplit(M, lv) {
    lv = lv || M.CENTRAL;
    const h = hbmTam(M, lv), ind = M.industry(lv), base = { skh: M.evaluate("skh", lv, { ind: ind }).value, sec: M.evaluate("sec", lv, { ind: ind }).value };
    return [1, 0.5, 0].map((th) => {
      const px = Math.pow(h.need, th), q = Math.pow(h.need, 1 - th), opt = { ind: ind, pxPath: { hbm: [px, px, px] }, qPath: { hbm: [q, q, q] } };
      const r = { theta: th, px: px, q: q, bits27: h.center.bits * q - 1, priceIdx: h.center.px * px };
      ["skh", "sec"].forEach((co) => { const e = M.evaluate(co, lv, opt); r[co] = { value: e.value, dv: e.value / base[co] - 1, op27: e.years[0].op }; });
      return r;
    });
  }

  /* 제품 셋 × (가격, 수요·공급) 여섯 칸: 마이크론 발표, 모형 중심, 판정, 그 칸만 덧씌운 적정가 효과(덧씌우지 않으면 null) */
  const NAND_Q = 0.5;   /* 낸드 수급 칸: 마이크론 '공급 제약'을 업계 2027 낸드 비트 공급 증가가 모형의 절반이라고 본 가정 */
  function matrix(M, lv) {
    lv = lv || M.CENTRAL;
    const S = summary(), I = M.industry(lv), h = hbmTam(M, lv), n = nandHold(M, lv), ind = I;
    const base = { skh: M.evaluate("skh", lv, { ind: ind }).value, sec: M.evaluate("sec", lv, { ind: ind }).value };
    const eff = (opt) => { const o = {}; ["skh", "sec"].forEach((co) => { o[co] = M.evaluate(co, lv, Object.assign({ ind: ind }, opt)).value / base[co] - 1; }); return o; };
    const H = [h.need, h.need, h.need], sN = I[0].s.nand, qn = (1 + sN * NAND_Q) / (1 + sN), pc = (v) => (v >= 0 ? "+" : "−") + Math.abs(v * 100).toFixed(0) + "%";
    return [
      { prod: "HBM", lens: "가격", mu: "2027년 가격·물량 확정, 2027 가격이 2026보다 크게 높음", model: "2027 HBM 가격 " + I[0].price.hbm.toFixed(2) + "(4Q26 = 1, " + pc(I[0].price.hbm - 1) + ")", verdict: "모형이 낮을 수 있음", how: "시장 3배를 모두 가격으로: ×" + h.need.toFixed(2), effect: eff({ pxPath: { hbm: H } }) },
      { prod: "HBM", lens: "수요·공급", mu: "2027년 완판, 업계 HBM 시장 약 3배(2,000억 달러 근접)", model: "비트 공급 " + pc(I[0].s.hbm) + "·수요 " + pc(I[0].d.hbm) + ", 갭 " + (I[0].gap.hbm * 100).toFixed(0) + "%(부족)", verdict: "부족은 맞음, 물량은 웨이퍼가 막음", how: "시장 3배를 모두 물량으로: ×" + h.need.toFixed(2) + "(비트 " + pc(h.center.bits * h.need - 1) + ")", effect: eff({ qPath: { hbm: H } }) },
      { prod: "범용 D램", lens: "가격", mu: "D램 가격 약 +" + Math.round(MU.dram.px * 100) + "%(9~11월), 다음 분기 매출 +" + (S.guideQoq * 100).toFixed(1) + "%·이익률 유지", model: "4Q26 계약가 +10~15% 출발, 2027 닻 " + I[0].price.conv.toFixed(2), verdict: "맞음", how: "덧씌우지 않음", effect: null },
      { prod: "범용 D램", lens: "수요·공급", mu: "출하 " + MU.dram.bits + ", 2028년까지 수요 > 공급", model: "범용 공급 " + pc(I[0].s.conv) + "·수요 " + pc(I[0].d.conv) + ", 갭 2027 " + (I[0].gap.conv * 100).toFixed(0) + "%·2028 " + (I[1].gap.conv * 100).toFixed(0) + "%", verdict: "맞음", how: "덧씌우지 않음", effect: null },
      { prod: "낸드", lens: "가격", mu: "가격 +20%대 초반(9~11월)", model: "2027 " + n.center[0].toFixed(2) + " → 2029 " + n.center[2].toFixed(2) + "(TrendForce 11.25: 2027 하락)", verdict: "시각이 갈림", how: "2027·2028년 4Q26 가격(1.00) 유지", effect: eff({ pxPath: { nand: n.mult } }) },
      { prod: "낸드", lens: "수요·공급", mu: "출하 " + MU.nand.bits + ", 2027·28 수요 > 공급", model: "공급 " + pc(sN) + "·수요 " + pc(I[0].d.nand) + ", 갭 " + (I[0].gap.nand * 100).toFixed(0) + "% → 2029 " + (I[2].gap.nand * 100).toFixed(0) + "%(모형도 부족)", verdict: "방향은 같고 폭이 갈림(TrendForce: 공급 크게 증가)", how: "업계 2027 공급 증가를 절반으로(가정): 물량 ×" + qn.toFixed(3), effect: eff({ qPath: { nand: [qn, qn, qn] } }) }
    ];
  }

  return { MU: MU, TF: TF, NAND_Q: NAND_Q, summary: summary, hbmTam: hbmTam, nandHold: nandHold, overlays: overlays, hbmSplit: hbmSplit, matrix: matrix };
});
