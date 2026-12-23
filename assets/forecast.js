/* 손익추정·롤링 포캐스트 화면: 엔진(engines/forecast.js)으로 연간 전망·예실 브리지·추정 정확도·롤링 12개월을 그린다 */
(function () {
  "use strict";
  const F = window.Fin, FE = window.ForecastEngine;
  if (!F || !FE || !document.getElementById("t1")) return;
  const $ = (id) => document.getElementById(id), sum = (a) => a.reduce((s, x) => s + x, 0);
  const n1 = (v) => F.num(v, 1), n0 = (v) => F.num(v, 0), sg = (v) => (v > 0.05 ? "+" : "") + F.num(v, 1);
  const td = (v, cls) => "<td" + (cls ? ' class="' + cls + '"' : "") + ">" + v + "</td>", neg = (v) => (v < -0.05 ? "neg" : "");
  const ok = (b) => '<span class="' + (b ? "ok" : "bad") + '">' + (b ? "✓" : "✕") + "</span>";
  const o = Object.assign({}, FE.DEFAULTS);
  const W = 640;

  function frame(H, label) { return F.svgEl("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": label }); }
  function axis(svg, lo, hi, pl, pr, pt, H, pb) {
    const NT = F.niceTicks(lo, hi, 5), Y = (v) => pt + (NT.hi - v) / (NT.hi - NT.lo) * (H - pt - pb);
    NT.ticks.forEach((t) => { F.svgEl("line", { x1: pl, x2: W - pr, y1: Y(t), y2: Y(t), stroke: F.css(t === 0 ? "--ink-2" : "--rule-soft") }, svg); F.svgText(svg, pl - 6, Y(t) + 4, F.num(t, 0), { "text-anchor": "end" }); });
    return Y;
  }

  function render() {
    const O = FE.outlook(null, o), B = FE.bridge(), A = FE.accuracy();
    /* 1. KPI·월별 */
    const d = O.outlook.op - O.plan.op;
    $("k1").innerHTML = [["연간 계획 영업이익", n0(O.plan.op), "매출 " + n0(O.plan.rev)], ["연간 전망(실적 9 + 추정 3)", n0(O.outlook.op), "매출 " + n0(O.outlook.rev)], ["계획 대비", sg(d), F.num(d / O.plan.op * 100, 1) + "%"], ["롤링 12개월 영업이익", n0(O.r12.op), "2026.10~2027.9 · 매출 " + n0(O.r12.rev)]]
      .map((k) => '<div class="kpi"><div class="label">' + k[0] + '</div><div class="v num">' + k[1] + '</div><div class="sub">' + k[2] + "</div></div>").join("");
    const svg = frame(260, "월별 영업이익"), pl = 44, pr = 10, pt = 26, pb = 30, H = 260;
    const all = O.months.map((m) => [m.plan.op, m.best.op]).reduce((a, b) => a.concat(b), [0]);
    const Y = axis(svg, 0, Math.max.apply(null, all), pl, pr, pt, H, pb), gw = (W - pl - pr) / 12;
    O.months.forEach((m, i) => {
      const x = pl + gw * i + gw * 0.2, w = gw * 0.6, v = m.best.op, act = !!m.actual;
      F.svgEl("rect", { x: x, y: Y(v), width: w, height: Y(0) - Y(v), rx: 2, fill: act ? F.css("--ink-2") : "none", stroke: act ? "none" : F.css("--accent"), "stroke-width": 1.5, "stroke-dasharray": act ? "" : "4 3" }, svg);
      F.svgEl("line", { x1: x - 3, x2: x + w + 3, y1: Y(m.plan.op), y2: Y(m.plan.op), stroke: F.css("--input"), "stroke-width": 2 }, svg);
      F.svgText(svg, x + w / 2, H - pb + 16, m.month + "월", { "text-anchor": "middle" });
    });
    [["실적", F.css("--ink-2")], ["추정(10~12월)", F.css("--accent")], ["계획", F.css("--input")]].forEach((l, k) => { F.svgEl("rect", { x: pl + k * 130, y: 6, width: 10, height: 10, fill: l[1], rx: 2 }, svg); F.svgText(svg, pl + 14 + k * 130, 15, l[0]); });
    $("p1").replaceChildren(svg);
    const q = [[1, 3], [4, 6], [7, 9], [10, 12]];
    $("t1").innerHTML = "<thead><tr><th>분기</th><th>계획 매출</th><th>실적·추정 매출</th><th>계획 영업이익</th><th>실적·추정 영업이익</th><th>차이</th></tr></thead><tbody>" +
      q.map((r, k) => { const M = O.months.slice(r[0] - 1, r[1]), pr2 = sum(M.map((m) => m.plan.rev)), br = sum(M.map((m) => m.best.rev)), po = sum(M.map((m) => m.plan.op)), bo = sum(M.map((m) => m.best.op)); return "<tr>" + td((k + 1) + "분기" + (k === 3 ? " (추정)" : "")) + td(n0(pr2)) + td(n0(br)) + td(n0(po)) + td(n0(bo)) + td(sg(bo - po), neg(bo - po)) + "</tr>"; }).join("") +
      '<tr class="sum">' + td("연간") + td(n0(O.plan.rev)) + td(n0(O.outlook.rev)) + td(n0(O.plan.op)) + td(n0(O.outlook.op)) + td(sg(d), neg(d)) + "</tr></tbody>";
    /* 2. 브리지 */
    const e = B.effects, steps = [["물량", e.volume], ["믹스", e.mix], ["판매단가($)", e.price], ["재료비($)", e.material], ["가공비", e.conversion], ["환율", e.fx], ["고정비", e.fixed]];
    const s2 = frame(300, "영업이익 브리지"), H2 = 300, pt2 = 20, pb2 = 40, pl2 = 52;
    let run = B.opPlan; const lv = [B.opPlan]; steps.forEach((s) => { run += s[1]; lv.push(run); });
    const Y2 = axis(s2, Math.min(0, Math.min.apply(null, lv)) , Math.max.apply(null, lv) * 1.08, pl2, 10, pt2, H2, pb2), cols = steps.length + 2, cw = (W - pl2 - 10) / cols;
    const bar = (i, a, b, col, lab, val) => { const x = pl2 + cw * i + cw * 0.15; F.svgEl("rect", { x: x, y: Math.min(Y2(a), Y2(b)), width: cw * 0.7, height: Math.max(1, Math.abs(Y2(a) - Y2(b))), fill: col, rx: 2 }, s2); F.svgText(s2, x + cw * 0.35, Math.min(Y2(a), Y2(b)) - 4, val, { "text-anchor": "middle" }); F.svgText(s2, x + cw * 0.35, H2 - pb2 + 16, lab, { "text-anchor": "middle" }); };
    bar(0, 0, B.opPlan, F.css("--input"), "계획", n0(B.opPlan));
    run = B.opPlan; steps.forEach((s, i) => { bar(i + 1, run, run + s[1], s[1] >= 0 ? F.css("--pos") : F.css("--neg"), s[0], sg(s[1])); run += s[1]; });
    bar(cols - 1, 0, B.opActual, F.css("--ink-2"), "실적", n0(B.opActual));
    $("p2").replaceChildren(s2);
    const P = FE.PRODUCTS, keys = [["volume", "물량"], ["mix", "믹스"], ["price", "단가"], ["material", "재료비"], ["conversion", "가공비"], ["fx", "환율"]];
    $("t2").innerHTML = "<thead><tr><th>제품</th>" + keys.map((k) => "<th>" + k[1] + "</th>").join("") + "<th>합계</th></tr></thead><tbody>" +
      P.map((p) => { const r = B.byProduct[p.product], t = sum(keys.map((k) => r[k[0]])); return "<tr>" + td(p.product + " " + p.name) + keys.map((k) => td(sg(r[k[0]]), neg(r[k[0]]))).join("") + td("<b>" + sg(t) + "</b>", neg(t)) + "</tr>"; }).join("") +
      '<tr class="sum">' + td("합계(고정비 " + sg(e.fixed) + " 별도)") + keys.map((k) => td(sg(e[k[0]]), neg(e[k[0]]))).join("") + td(sg(e.total - e.fixed)) + "</tr></tbody>";
    $("c2").innerHTML = "누계 영업이익은 계획보다 <b>" + sg(B.diff) + "</b>백만원 차이가 나지만, 환율 효과(" + sg(e.fx) + ")를 빼면 <b>" + sg(B.diff - e.fx) + "</b>입니다. 물량은 " + sg(e.volume) + "입니다. 다만 늘어난 것은 단위 공헌이익이 작은 범용 세라믹이고 줄어든 것은 히터라서, 믹스 효과는 " + sg(e.mix) + "입니다. 경영회의에서는 '환율 덕분의 초과달성'과 '제품 구성 악화'를 따로 보고해야 다음 분기 판단을 그르치지 않습니다.";
    $("id2").innerHTML = "<div>" + ok(Math.abs(e.total - B.diff) < 1e-9) + " 일곱 효과의 합 " + n1(e.total) + " = 실적 " + n1(B.opActual) + " − 계획 " + n1(B.opPlan) + "</div>";
    /* 3. 정확도 */
    $("t3").innerHTML = "<thead><tr><th>시차</th><th>건수</th><th>MAPE</th><th>평균 오차(편향)</th><th>순진한 추정 MAPE</th><th>판정</th></tr></thead><tbody>" +
      A.byLag.map((l) => "<tr>" + td(l.lag + "개월 앞") + td(l.n) + td(F.num(l.mape * 100, 1) + "%") + td("+" + F.num(l.bias * 100, 1) + "%") + td(F.num(l.mapeNaive * 100, 1) + "%") + td(l.mape < l.mapeNaive ? "추정이 낫다" : "순진한 추정이 낫다", l.mape < l.mapeNaive ? "" : "neg") + "</tr>").join("") + "</tbody>";
    const dl = A.byLag, q4 = O.months.slice(9), cut = sum(q4.map((m, i) => m.best.cm * (1 - 1 / (1 + dl[i].bias))));
    $("t3b").innerHTML = "<thead><tr><th>시차</th><th>부서가 올린 추정: 편향</th><th>드라이버 방식: 편향</th><th>드라이버 방식: MAPE</th></tr></thead><tbody>" +
      dl.map((l) => "<tr>" + td(l.lag + "개월 앞") + td("+" + F.num(l.bias * 100, 1) + "%") + td(F.num(l.biasDriver * 100, 1) + "%") + td(F.num(l.mapeDriver * 100, 1) + "%") + "</tr>").join("") + "</tbody>";
    $("c3").innerHTML = "1절의 연간 전망은 부서가 올린 숫자가 아니라 드라이버 방식(최근 3개월 평균 × 계절성)입니다. 같은 방식을 3~8월 말로 되돌려 보면 편향이 " + F.num(Math.min.apply(null, dl.map((l) => l.biasDriver)) * 100, 1) + " ~ " + F.num(Math.max.apply(null, dl.map((l) => l.biasDriver)) * 100, 1) + "%로 작고, 세 달 앞까지도 순진한 추정보다 낫습니다. 반대로 부서 추정으로 4분기를 채웠다면 영업이익이 약 <b>" + n0(cut) + "</b>백만원 부풀었을 것입니다(4분기 추정 영업이익의 " + F.num(cut / sum(q4.map((m) => m.best.op)) * 100, 0) + "%). 그래서 연간 전망은 드라이버로 세우고, 부서 추정은 새로 받은 주문처럼 드라이버가 모르는 정보만 더하는 데 씁니다.";
    const s3 = frame(240, "빈티지별 추정 오차"), H3 = 240, pt3 = 26, pb3 = 30, pl3 = 44;
    const Y3 = axis(s3, 0, Math.max.apply(null, A.rows.map((r) => r.err * 100)) * 1.1, pl3, 10, pt3, H3, pb3), tw = (W - pl3 - 10) / 6, col = [F.css("--ink-2"), F.css("--input"), F.css("--accent")];
    A.rows.forEach((r) => { const x = pl3 + tw * (r.made - 3) + tw * (0.2 + 0.25 * (r.lag - 1)); F.svgEl("rect", { x: x, y: Y3(r.err * 100), width: tw * 0.22, height: Y3(0) - Y3(r.err * 100), fill: col[r.lag - 1], rx: 2 }, s3); });
    for (let k = 3; k <= 8; k++) F.svgText(s3, pl3 + tw * (k - 3) + tw / 2, H3 - pb3 + 16, k + "월 말 추정", { "text-anchor": "middle" });
    ["1개월 앞", "2개월 앞", "3개월 앞"].forEach((l, k) => { F.svgEl("rect", { x: pl3 + k * 110, y: 6, width: 10, height: 10, fill: col[k], rx: 2 }, s3); F.svgText(s3, pl3 + 14 + k * 110, 15, l); });
    F.svgText(s3, W - 10, 15, "추정 ÷ 실적 − 1 (%)", { "text-anchor": "end" });
    $("p3").replaceChildren(s3);
    /* 4. 롤링 */
    const R = O.rolling;
    $("t4").innerHTML = "<thead><tr><th>항목</th>" + R.map((m) => "<th>" + m.ym.slice(2).replace("-", ".") + "</th>").join("") + "<th>12개월</th></tr></thead><tbody>" +
      [["매출", "rev"], ["공헌이익", "cm"], ["고정비", "fixed"], ["영업이익", "op"]].map((k, i) => "<tr" + (i === 3 ? ' class="sum"' : "") + ">" + td(k[0]) + R.map((m) => td(n0(m[k[1]]), neg(m[k[1]]))).join("") + td(n0(sum(R.map((m) => m[k[1]])))) + "</tr>").join("") + "</tbody>";
  }
  function read() { o.fxF = F.clamp(F.readNum($("d-fx"), 1420), 1000, 2000); o.priceChg = F.clamp(F.readNum($("d-pc"), -1), -20, 20) / 100; o.volChg = F.clamp(F.readNum($("d-vc"), 0), -30, 30) / 100; render(); }
  ["d-fx", "d-pc", "d-vc"].forEach((id) => $(id).addEventListener("input", read));
  $("d-reset").addEventListener("click", () => { $("d-fx").value = 1420; $("d-pc").value = -1; $("d-vc").value = 0; read(); });
  render();
  F.onRedraw(render);
  if (window.SqlRun) window.SqlRun.mount(FE);
})();
