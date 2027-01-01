/* 코웨이 Expert 구역. E1: 채권 재고–유량식의 정상상태와 한계 배율, 만기 구조로 본 이론 회수율. E2: 리스 내재이자율과 금융업으로 본 마진. E3: 판매 코호트로 푼 만기(5년 규칙의 맞음과 어긋남). E5: 만기마다 새 금리로 바뀌는 평균 조달금리. E6: 회사별 본전 금리와 이자 증가의 두 몫. E4: 등급선 3.0배까지 가장 짧은 충격 조합(1차 신뢰도법) */
(function () {
  "use strict";
  const F = window.Fin, C = window.CowayEngine, X = window.Expert;
  if (!F || !C || !X || !document.getElementById("x-cw-theory")) return;
  const $ = F.$, D = C.DATA, B = C.BASE, n0 = (v) => F.num(v, 0), pc = (v, d) => (v * 100).toFixed(d == null ? 1 : d) + "%", col = (n) => F.css("--" + n);
  const S = F.svgEl, T = F.svgText;

  /* 여러 선 그림: series = [{n, c, pts: [[x, y]], dash}] */
  function lines(id, H, label, series, o) {
    const fr = F.plotFrame($(id), H, label), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), pad = { l: 46, r: o.r || 74, t: 14, b: 36 };
    const X0 = (v) => pad.l + (v - o.x0) / (o.x1 - o.x0) * (W - pad.l - pad.r), Y = (v) => pad.t + (o.y1 - v) / (o.y1 - o.y0) * (H - pad.t - pad.b);
    F.niceTicks(o.y0, o.y1, 5).ticks.filter((t) => t >= o.y0 - 1e-9 && t <= o.y1 + 1e-9).forEach((t) => { S("line", { class: "grid", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); T(svg, pad.l - 6, Y(t) + 4, o.fy(t), { "text-anchor": "end" }); });
    o.xt.forEach((t) => T(svg, X0(t), H - 18, o.fx(t), { "text-anchor": "middle" }));
    if (o.xName) T(svg, W - pad.r, H - 3, o.xName, { "text-anchor": "end" });
    const lb = [];
    series.forEach((s) => {
      S("path", { d: s.pts.map((p, i) => (i ? "L" : "M") + X0(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1)).join(""), fill: "none", stroke: s.c, "stroke-width": 2.2, "stroke-dasharray": s.dash || "none" }, svg);
      const e = s.pts[s.pts.length - 1]; let y = Y(e[1]) + 4; while (lb.some((q) => Math.abs(q - y) < 13)) y += 13; lb.push(y);
      T(svg, X0(e[0]) + 6, y, s.n, { style: "fill: " + s.c + "; font-weight: 600" });
      s.pts.forEach((p) => { S("circle", { cx: X0(p[0]), cy: Y(p[1]), r: 3, fill: s.c }, svg); F.wireHit(S("circle", { class: "hit", cx: X0(p[0]), cy: Y(p[1]), r: 9 }, svg), fr.plot, tip, () => ({ title: s.n, rows: [[o.fx(p[0]), o.fy(p[1], 1), s.c]] })); });
    });
    return { svg: svg, X: X0, Y: Y };
  }

  const st = C.steady(D.ltm.S, B.c, B.i - B.l), dND = 1 - B.m * (1 - B.tc) + B.pay * B.ni * B.m, G = [0, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30];
  const fm = C.nearest(C.PKG, 3), fm2 = C.nearest(Object.assign({}, C.PKG, { pay: 0.25 }), 3), ord = fm.u.map((u, i) => [fm.n[i], u]).sort((a, b) => b[1] - a[1]);
  function draw() {
    const cs = [col("accent"), col("input"), col("pos")];
    const r = lines("x-cw-theory", 300, "판매 증가율과 이론 회수율", [5, 6, 7].map((t, k) => ({ n: t + "년 계약", c: cs[k], pts: G.map((g) => [g, C.collectionTheory(g, t, 0.059)]) })), { x0: 0, x1: 0.30, y0: 0.26, y1: 0.46, xt: [0, 0.1, 0.2, 0.3], fx: (v) => pc(v, 0), fy: (v, d) => pc(v, d || 0), xName: "판매 증가율(해마다)" });
    const y = r.Y(0.32); S("line", { x1: r.X(0), x2: r.X(0.30), y1: y, y2: y, stroke: col("ink"), "stroke-dasharray": "4 3" }, r.svg); T(r.svg, r.X(0) + 4, y - 5, "실제 32%", { style: "fill: var(--ink); font-weight: 600" });
    const c = C.collection()[2];
    X.bars($("x-cw-spread"), [["받는 이자", c.i * 100], ["손상차손", -c.l * 100], ["조달이자(80% 차입)", -B.r * 80], ["남는 몫", (c.i - c.l - B.r * 0.8) * 100]], { label: "채권 100원이 한 해 남기는 것", f: (v) => (v < 0 ? "−" : "+") + Math.abs(v).toFixed(Math.abs(v) > 5 ? 1 : 2) + "원" });
    X.bars($("x-cw-form"), ord, { label: "3.0배에 닿는 가장 짧은 충격 조합", f: (v) => v.toFixed(2) + "배" });
    const q = lines("x-cw-roll", 280, "새로 빌리는 금리와 평균 금리", RN.map((x) => ({ n: x[1], c: col(x[2]), dash: x[3], pts: C.rollover(x[0]).map((z) => [z.t, z.avg]) })), { x0: 0, x1: 3, y0: 0.036, y1: 0.050, xt: [0, 1, 2, 3], fx: (v) => (v ? v + "년 뒤" : "지금"), fy: (v, d) => pc(v, d ? 2 : 1), r: 92 }), yb = q.Y(C.breakEven());
    S("line", { x1: q.X(0), x2: q.X(3), y1: yb, y2: yb, stroke: col("neg"), "stroke-dasharray": "4 3" }, q.svg); T(q.svg, q.X(0) + 4, yb - 6, "본전 금리 " + pc(C.breakEven(), 2), { style: "fill: var(--neg-ink); font-weight: 600" });
    const A = C.accountBridge();
    lines("x-cw-cohort", 300, "만기 계정: 계산과 5년 규칙", [
      { n: "5년 규칙", c: col("input"), dash: "5 4", pts: [2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028].map((y2) => [y2, C.cohortMaturity(y2, 5)]) },
      { n: "실제(역산)", c: col("accent"), pts: A.map((r2) => [r2.y, r2.expiry]).concat([[2026, m26.year]]) }
    ], { x0: 2019, x1: 2028, y0: 400, y1: 1300, xt: [2019, 2021, 2023, 2025, 2027], fx: (v) => v + "년", fy: (v) => n0(v) });
  }
  /* E5 */
  const RN = [[0.052, "5.2%", "input", "5 4"], [0.04508, "4.51%(9월)", "accent"], [0.038, "3.8%", "pos", "5 4"]], ro = C.rollover(0.04508), l0 = C.ladder();
  $("x-cw-s5").innerHTML = "<span>실제로 낸 평균 이자율 <b>" + pc(C.paidRate(), 2) + "</b></span><span>회사채 평균 표면금리 <b>" + l0.avg.toFixed(2) + "%</b></span>" + ro.slice(1).map((r) => "<span>" + r.t + "년 뒤 평균 <b>" + pc(r.avg, 2) + "</b></span>").join("") + "<span>본전 금리 <b>" + pc(C.breakEven(), 2) + "</b>(일회성 손상을 빼면 " + pc(C.breakEven(D.ltm.L - D.credit.oneoff), 2) + ")</span><span>금리를 " + pc(ro[3].avg, 2) + "로 고친 3년 뒤 빚 배율 <b>" + C.project({ r: ro[3].avg })[2].ratio.toFixed(2) + "배</b></span>";
  /* E4 */
  $("x-cw-s4").innerHTML = "<span>충격이 없을 때 <b>" + C.together(C.PKG, []).debtEbitda.toFixed(2) + "배</b></span><span>3.0배까지 거리 β <b>" + fm.beta.toFixed(2) + "</b></span>" + ord.map((x) => "<span>" + x[0] + " <b>" + pc(x[1] * x[1] / (fm.beta * fm.beta), 0) + "</b></span>").join("") + "<span>환원 25%면 거리 <b>" + fm2.beta.toFixed(2) + "</b></span>";
  $("x-cw-b2").textContent = fm2.beta.toFixed(2);
  /* 2026년: 9개월 이탈에서 해약(2025년 해약률 유지로 가정)을 빼고 1년으로 늘린다 */
  const m9 = D.acc.m9.cur, out9 = m9.sales - m9.net, can9 = D.acc.churn[2025] / 100 * 9 * (7292 + 7936) / 2, m26 = { nine: out9 - can9, year: (out9 - can9) / 9 * 12 };
  $("x-cw-s1").innerHTML = "<span>정상상태 채권 <b>" + n0(st.A) + "억</b>(지금 " + n0(B.A) + "억)</span><span>거리가 절반으로 주는 데 <b>" + st.half.toFixed(1) + "년</b></span><span>판매 1원 → 빚 <b>+" + dND.toFixed(2) + "원</b>, 이익 <b>+" + B.m.toFixed(2) + "원</b></span><span>한계 배율 <b>" + (dND / B.m).toFixed(2) + "배</b></span>";
  $("x-cw-s2").innerHTML = D.lease.map((l) => "<span>" + l.p + " <b>" + pc(C.implicitRate(l.g, l.pv), 2) + "</b></span>").join("") + "<span>1~5년 구간의 해마다 감소 비율 <b>" + C.decay(D.lease[3].g).toFixed(2) + "</b></span>";
  $("x-cw-s3").innerHTML = "<span>5년 규칙 오차 " + C.accountBridge().filter((r) => r.y >= 2022).map((r) => r.y + "년 <b>" + ((C.cohortMaturity(r.y, 5) / r.expiry - 1) * 100).toFixed(1).replace("-", "−") + "%</b>").join(" · ") + "</span><span>2026년 5년 규칙 <b>" + n0(C.cohortMaturity(2026, 5)) + "천</b> 대 실제 페이스 <b>" + n0(m26.year) + "천</b></span>";
  /* E6 */
  const be = C.breakEvens(), p3 = C.interestPath(0.04508)[2], drawBe = () => X.bars($("x-cw-be"), be.map((b) => [b.n, b.be * 100]), { label: "회사별 본전 금리", f: (v) => v.toFixed(2) + "%" });
  $("x-cw-s6").innerHTML = be.map((b) => "<span>" + b.n + " 받는 이자 <b>" + pc(b.y) + "</b> − 못 받는 돈 <b>" + pc(b.l) + "</b></span>").join("") + "<span>SK인텔릭스가 실제로 내는 이자율 <b>" + pc(C.skPaid(), 2) + "</b></span><span>코웨이 3년 뒤 이자 증가: 금리 몫 <b>" + n0(p3.rate) + "억</b>, 빚의 몫 <b>" + n0(p3.vol) + "억</b></span>";
  /* E7 */
  const SG = [-0.1, -0.05, 0, 0.05, 0.1, 0.15, 0.2], rn7 = 0.04508, g7 = [C.selfGrowth("own", {}, rn7), C.selfGrowth("own", {}, rn7 + 0.01), C.selfGrowth("own", C.PKG, rn7), C.selfGrowth("need", {}, rn7), C.selfGrowth("need", C.PKG, rn7)], sw = C.swapHq(1000, 0.05), pg = (v) => pc(v).replace("-", "−");
  $("x-cw-s7").innerHTML = "<span>이자까지 내는 한계 증가율: 지금대로 <b>" + pg(g7[0]) + "</b>, 금리 +1%p <b>" + pg(g7[1]) + "</b>, 권고 <b>" + pg(g7[2]) + "</b></span><span>환원까지 내려면: 지금대로 <b>" + pg(g7[3]) + "</b>, 권고 <b>" + pg(g7[4]) + "</b></span><span>외상 1,000억을 링깃 대출로: 비용 <b>" + sw.cost.toFixed(1) + "억</b>, 링깃 5%에 사라지는 손익 <b>" + n0(sw.swing) + "억</b></span>";
  const draw7 = () => { const own = (o) => SG.map((g) => [g, C.cashPath(Object.assign({}, o, { g: g }), rn7)[2].own]), q = lines("x-cw-self", 300, "판매 증가율과 이자까지 낸 현금", [{ n: "지금대로", c: col("accent"), pts: own({}) }, { n: "권고대로", c: col("pos"), pts: own(C.PKG) }], { x0: -0.1, x1: 0.2, y0: -10000, y1: 8000, xt: [-0.1, 0, 0.1, 0.2], fx: (v) => pg(v), fy: (v, d) => (v / 1000).toFixed(d || 0).replace("-", "−"), xName: "판매 증가율(해마다)", r: 84 }), y = q.Y(0); S("line", { x1: q.X(-0.1), x2: q.X(0.2), y1: y, y2: y, stroke: col("ink"), "stroke-width": 1.4 }, q.svg); };
  /* E8 */
  const TM = C.termPath(), yy = (v) => v.toFixed(2) + "년";
  $("x-cw-s8").innerHTML = TM.map((r) => "<span>" + r.p + " <b>" + r.lo.toFixed(2) + "~" + yy(r.hi) + "</b>(5년 초과 " + pc(r.rem.five) + ")</span>").join("") + "<span>지금 받을 돈의 평균 남은 기간 <b>" + yy(TM[3].rem.avg) + "</b></span>";
  const AT = [2023, 2024, 2025, 2025.75], draw8 = () => lines("x-cw-term", 270, "평균 계약 기간의 범위", [{ n: "가장 긴 값", c: col("accent"), pts: TM.map((r, k) => [AT[k], r.hi]) }, { n: "가장 짧은 값", c: col("input"), pts: TM.map((r, k) => [AT[k], r.lo]) }], { x0: 2023, x1: 2025.75, y0: 5, y1: 6.2, r: 84, xt: AT, fx: (v) => (v === 2025.75 ? "26.9말" : String(v).slice(2) + "말"), fy: (v, d) => v.toFixed(d ? 2 : 1) });
  draw(); drawBe(); draw7(); draw8(); F.onRedraw(() => { draw(); drawBe(); draw7(); draw8(); });
  /* 마지막에 실리는 스크립트라 여기서 번호를 매긴다: 표의 [[출처]]·{{근거}} → 번호, 근거표, 출처표 순서 */
  if (window.Report) { window.Report.mark(".rpt-body"); window.Report.basis("#basis-tb"); window.Report.cites("#src-tb"); }
})();
