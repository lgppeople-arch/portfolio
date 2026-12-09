/* 캐시플로우 분석 화면: 엔진(engines/cashflow.js)으로 이익 → 현금 다리, 회전일수, 성장·일수 분해, 일수 목표 시나리오를 그린다 */
(function () {
  "use strict";
  const F = window.Fin, CE = window.CashflowEngine;
  if (!F || !CE || !document.getElementById("t1")) return;
  const $ = (id) => document.getElementById(id);
  const n0 = (v) => F.num(v, 0), n1 = (v) => F.num(v, 1), sg = (v) => (v > 0.5 ? "+" : "") + F.num(v, 0), sg1 = (v) => (v > 0.05 ? "+" : "") + F.num(v, 1);
  const td = (v, cls) => "<td" + (cls ? ' class="' + cls + '"' : "") + ">" + v + "</td>", neg = (v) => (v < -0.5 ? "neg" : "");
  const ok = (b) => '<span class="' + (b ? "ok" : "bad") + '">' + (b ? "✓" : "✕") + "</span>";
  const ql = (q) => q.slice(2, 4) + "." + q.slice(5) + "Q";
  const W = 640, B = CE.bridge(), DY = CE.days(), Q = CE.Q;
  let pick = "all", span = ["2025Q3", "2026Q3"];

  function frame(H, label) { return F.svgEl("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": label }); }
  function axis(svg, lo, hi, pl, pr, pt, H, pb) {
    const NT = F.niceTicks(lo, hi, 5), Y = (v) => pt + (NT.hi - v) / (NT.hi - NT.lo) * (H - pt - pb);
    NT.ticks.forEach((t) => { F.svgEl("line", { x1: pl, x2: W - pr, y1: Y(t), y2: Y(t), stroke: F.css(t === 0 ? "--ink-2" : "--rule-soft") }, svg); F.svgText(svg, pl - 6, Y(t) + 4, F.num(t, 0), { "text-anchor": "end" }); });
    return Y;
  }
  function segButtons(host, items, cur, on) {
    host.innerHTML = items.map((it) => '<button type="button" data-k="' + it[0] + '" aria-pressed="' + (it[0] === cur) + '">' + it[1] + "</button>").join("");
    host.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { on(b.dataset.k); host.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); }));
  }

  function renderBridge() {
    const r = pick === "all" ? B.total : B.rows.find((x) => x.quarter === pick);
    const lab = pick === "all" ? "7분기 누계" : ql(pick), rev0 = CE.DATA.pl[0].revenue, rev1 = CE.DATA.pl[Q.length - 1].revenue;
    $("k1").innerHTML = [["영업이익(" + lab + ")", n0(r.op), "EBITDA " + n0(r.ebitda)], ["영업현금흐름", n0(r.ocf), "현금 전환율 " + F.num(r.ocf / r.ebitda * 100, 1) + "%"], ["잉여현금흐름", sg(r.fcf), "설비투자 " + n0(-r.capex)], ["운전자본이 쓴 현금", sg(r.wc), pick === "all" ? "매출 " + n0(rev0) + " → " + n0(rev1) + " (+" + F.num((rev1 / rev0 - 1) * 100, 0) + "%)" : "EBITDA의 " + F.num(-r.wc / r.ebitda * 100, 0) + "%"]]
      .map((k) => '<div class="kpi"><div class="label">' + k[0] + '</div><div class="v num">' + k[1] + '</div><div class="sub">' + k[2] + "</div></div>").join("");
    const steps = [["영업이익", r.op, "t"], ["감가상각", r.dep], ["EBITDA", r.ebitda, "t"], ["매출채권", r.ar], ["재고", r.inv], ["매입채무", r.ap], ["선수금", r.cl], ["법인세", r.tax], ["OCF", r.ocf, "t"], ["설비투자", r.capex], ["FCF", r.fcf, "t"]];
    let run = 0; const lv = [0]; steps.forEach((s) => { run = s[2] ? s[1] : run + s[1]; lv.push(run); });
    const H = 300, pt = 22, pb = 40, pl = 52, svg = frame(H, "이익에서 현금까지 다리 " + lab);
    const Y = axis(svg, Math.min.apply(null, lv), Math.max.apply(null, lv) * 1.08, pl, 10, pt, H, pb), cw = (W - pl - 10) / steps.length;
    run = 0;
    steps.forEach((s, i) => {
      const a = s[2] ? 0 : run, b = s[2] ? s[1] : run + s[1], x = pl + cw * i + cw * 0.14, col = s[2] ? (s[0] === "FCF" && s[1] < 0 ? F.css("--neg") : F.css("--ink-2")) : (s[1] >= 0 ? F.css("--pos") : F.css("--neg"));
      F.svgEl("rect", { x: x, y: Math.min(Y(a), Y(b)), width: cw * 0.72, height: Math.max(1, Math.abs(Y(a) - Y(b))), fill: col, rx: 2, "fill-opacity": s[2] ? 1 : 0.85 }, svg);
      F.svgText(svg, x + cw * 0.36, Math.min(Y(a), Y(b)) - 4, s[2] ? n0(s[1]) : sg(s[1]), { "text-anchor": "middle" });
      F.svgText(svg, x + cw * 0.36, H - pb + 16, s[0], { "text-anchor": "middle" });
      run = b;
    });
    $("p1").replaceChildren(svg);
  }

  function renderStatic() {
    const rows = B.rows, T = B.total, ks = [["영업이익", "op"], ["감가상각비", "dep"], ["EBITDA", "ebitda", 1], ["매출채권 증감", "ar"], ["재고 증감", "inv"], ["매입채무 증감", "ap"], ["선수금 증감", "cl"], ["법인세 납부", "tax"], ["영업현금흐름", "ocf", 1], ["설비투자", "capex"], ["잉여현금흐름", "fcf", 1]];
    $("t1").innerHTML = "<thead><tr><th>항목</th>" + rows.map((r) => "<th>" + ql(r.quarter) + "</th>").join("") + "<th>누계</th></tr></thead><tbody>" +
      ks.map((k) => "<tr" + (k[2] ? ' class="sum"' : "") + ">" + td(k[0]) + rows.map((r) => td(n0(r[k[1]]), neg(r[k[1]]))).join("") + td(n0(T[k[1]]), neg(T[k[1]])) + "</tr>").join("") +
      "<tr>" + td("현금 전환율(OCF ÷ EBITDA)") + rows.map((r) => td(F.num(r.conv * 100, 0) + "%")).join("") + td(F.num(T.conv * 100, 1) + "%") + "</tr></tbody>";
    const chk = rows.every((r) => r.ocf === r.ebitda + r.ar + r.inv + r.ap + r.cl + r.tax && r.fcf === r.ocf + r.capex);
    $("id1").innerHTML = "<div>" + ok(chk) + " 분기마다 EBITDA + 운전자본 증감 + 법인세 = OCF, OCF + 설비투자 = FCF</div>";
    /* 2. 일수 */
    const H = 260, pt = 26, pb = 30, pl = 40, svg = frame(H, "분기별 회전일수"), lines = [["DSO", "dso", F.css("--input")], ["DIO", "dio", F.css("--accent")], ["DPO", "dpo", F.css("--ink-2")], ["CCC", "ccc", F.css("--neg")]];
    const Y = axis(svg, 0, Math.max.apply(null, DY.map((d) => d.ccc)) * 1.05, pl, 12, pt, H, pb), gx = (W - pl - 40) / (DY.length - 1), X = (i) => pl + 14 + gx * i;
    lines.forEach((l) => {
      F.svgEl("polyline", { points: DY.map((d, i) => X(i).toFixed(1) + "," + Y(d[l[1]]).toFixed(1)).join(" "), fill: "none", stroke: l[2], "stroke-width": l[1] === "ccc" ? 2.4 : 1.8 }, svg);
      DY.forEach((d, i) => F.svgEl("circle", { cx: X(i), cy: Y(d[l[1]]), r: 2.6, fill: l[2] }, svg));
    });
    DY.forEach((d, i) => F.svgText(svg, X(i), H - pb + 16, ql(d.quarter), { "text-anchor": "middle" }));
    lines.forEach((l, k) => { F.svgEl("rect", { x: pl + k * 90, y: 6, width: 10, height: 10, fill: l[2], rx: 2 }, svg); F.svgText(svg, pl + 14 + k * 90, 15, l[0]); });
    $("p2").replaceChildren(svg);
    $("t2").innerHTML = "<thead><tr><th>분기</th><th>DSO</th><th>DIO</th><th>DPO</th><th>CCC</th></tr></thead><tbody>" +
      DY.map((d) => "<tr>" + td(ql(d.quarter)) + td(n1(d.dso)) + td(n1(d.dio)) + td(n1(d.dpo)) + td("<b>" + n1(d.ccc) + "</b>") + "</tr>").join("") + "</tbody>";
  }

  function renderSplit() {
    const S = CE.split(null, span[0], span[1]);
    $("t3").innerHTML = "<thead><tr><th>계정</th><th>일수</th><th>잔액 증감</th><th>성장 효과</th><th>일수 효과</th></tr></thead><tbody>" +
      S.rows.map((r) => "<tr>" + td(r.account) + td(n1(r.days0) + " → " + n1(r.days1)) + td(sg(r.delta)) + td(sg(r.cashGrowth), neg(r.cashGrowth)) + td(sg(r.cashDays), neg(r.cashDays)) + "</tr>").join("") +
      '<tr class="sum">' + td("현금 영향 합계") + td("") + td(sg(S.cash), neg(S.cash)) + td(sg(S.cashGrowth), neg(S.cashGrowth)) + td(sg(S.cashDays), neg(S.cashDays)) + "</tr></tbody>";
    const ar = S.rows[0], others = S.cashDays - ar.cashDays;
    $("c3").innerHTML = ql(span[0]) + " → " + ql(span[1]) + ": 세 계정의 잔액 변화로 현금 <b>" + n0(Math.abs(S.cash)) + "</b>이 " + (S.cash < 0 ? "묶였습니다" : "풀렸습니다") + ". 성장 효과가 <b>" + sg(S.cashGrowth) + "</b>, 일수 효과가 <b>" + sg(S.cashDays) + "</b>입니다. " +
      (ar.cashDays < 0 && others > 0 && S.cashDays < 0 ? "매출채권 일수가 " + n1(ar.days0) + " → " + n1(ar.days1) + "일로 늘어 " + n0(-ar.cashDays) + "을 묶었고, 재고·매입채무는 " + sg(others) + "만 되돌렸습니다. 일수 효과의 원인은 채권 회수입니다."
        : ar.cashDays < 0 && others > 0 ? "다만 매출채권 일수가 " + n1(ar.days0) + " → " + n1(ar.days1) + "일로 늘어 " + n0(-ar.cashDays) + "을 묶었고, 재고·매입채무가 " + sg(others) + "을 풀어 가렸습니다. 합계만 보면 '일수 관리는 괜찮다'로 읽히지만 채권 회수는 나빠지고 있습니다."
        : S.cashDays < 0 ? "일수가 늘어난 것도 현금을 썼습니다. 성장 몫은 피할 수 없지만 일수 몫 " + n0(-S.cashDays) + "은 관리로 줄일 수 있었던 돈입니다." : "일수가 줄어 성장 몫 일부를 스스로 메웠습니다.");
    $("id3").innerHTML = "<div>" + ok(S.rows.every((r) => Math.abs(r.growth + r.days - r.delta) < 1e-6)) + " 계정마다 성장 효과 + 일수 효과 = 잔액 증감</div>";
  }

  function renderGoal() {
    const p = CE.DATA.pl[Q.length - 1], s = p.revenue / CE.DAYS, c = p.cogs / CE.DAYS, d = DY[DY.length - 1];
    const v = (id, dv) => F.clamp(F.readNum($(id), dv), -30, 30), a = v("g-dso", -5), b = v("g-dio", -5), e = v("g-dpo", 0);
    const rel = -(a * s + b * c - e * c), ccc1 = d.ccc + a + b - e, fcf = B.total.fcf;
    $("k4").innerHTML = [["풀리는 현금(한 번)", sg(rel), "DSO " + sg1(a) + " · DIO " + sg1(b) + " · DPO " + sg1(e) + "일"], ["CCC", n1(d.ccc) + " → " + n1(ccc1), "일"], ["하루의 값", n0(s) + " / " + n0(c), "매출채권 / 재고·매입채무"], ["7분기 누계 FCF와 비교", F.num(rel / -fcf * 100, 0) + "%", "누계 FCF " + sg(fcf)]]
      .map((k) => '<div class="kpi"><div class="label">' + k[0] + '</div><div class="v num">' + k[1] + '</div><div class="sub">' + k[2] + "</div></div>").join("");
    $("c4").innerHTML = "DSO를 하루 줄이면 <b>" + n0(s) + "</b>, 재고를 하루 줄이거나 지급을 하루 늦추면 <b>" + n0(c) + "</b>백만원이 풀립니다(2026년 3분기 규모). 매입채무 일수를 늘리는 것은 협력사의 현금을 쓰는 일이라 거래 조건·하도급 규정과 함께 봐야 하고, 재고 일수는 결품 위험과 맞바꾸는 숫자입니다. 그래서 실무에서는 DSO(회수 조건·연체 관리)부터 봅니다.";
  }

  segButtons($("b-seg"), [["all", "7분기 누계"]].concat(B.rows.map((r) => [r.quarter, ql(r.quarter)])), pick, (k) => { pick = k; renderBridge(); });
  segButtons($("s-seg"), [["2025Q3|2026Q3", "최근 1년(25.3Q → 26.3Q)"], ["2024Q4|2025Q4", "2025년(24.4Q → 25.4Q)"], ["2024Q4|2026Q3", "전체(24.4Q → 26.3Q)"]], "2025Q3|2026Q3", (k) => { span = k.split("|"); renderSplit(); });
  ["g-dso", "g-dio", "g-dpo"].forEach((id) => $(id).addEventListener("input", renderGoal));
  $("g-reset").addEventListener("click", () => { $("g-dso").value = -5; $("g-dio").value = -5; $("g-dpo").value = 0; renderGoal(); });
  function all() { renderBridge(); renderStatic(); renderSplit(); renderGoal(); }
  all();
  F.onRedraw(all);
  if (window.SqlRun) window.SqlRun.mount(CE);
})();
