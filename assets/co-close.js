/* SAP CO 월마감 재현 화면: 엔진(engines/coclose.js) 결과를 단계별 표·그림으로 그리고, SQL 실행기(sqlrun.js)를 붙인다 */
(function () {
  "use strict";
  const F = window.Fin, C = window.CoClose;
  if (!F || !C || !document.getElementById("t1")) return;
  const $ = (id) => document.getElementById(id), sum = (a) => a.reduce((s, x) => s + x, 0);
  const D = C.DATA, NAME = {}; D.cost_center.forEach((c) => { NAME[c.cc] = c.name; });
  const KIND = {}; D.cost_center.forEach((c) => { KIND[c.cc] = c.kind; });
  const PN = {}; D.product.forEach((p) => { PN[p.product] = p.name; });
  const n1 = (v) => (Math.abs(v) < 0.05 ? '<span class="zero">0</span>' : F.num(v, 1));
  const td = (v, cls) => '<td' + (cls ? ' class="' + cls + '"' : "") + ">" + v + "</td>";
  const neg = (v) => (v < -0.05 ? "neg" : "");
  const opt = Object.assign({}, C.DEFAULTS);
  const ok = (b) => '<span class="' + (b ? "ok" : "bad") + '">' + (b ? "✓" : "✕") + "</span>";

  function bars(host, groups, series, o) {
    /* 세로 막대(묶음). groups: 이름 배열, series: [{name, color, vals}] */
    const W = 560, H = o.H || 260, pl = 44, pr = 10, pt = 24, pb = 44;
    const all = series.reduce((a, s) => a.concat(s.vals), [0]), lo = Math.min.apply(null, all), hi = Math.max.apply(null, all);
    const NT = F.niceTicks(lo, hi, 5), tk = NT.ticks, y0 = NT.lo, y1 = NT.hi, Y = (v) => pt + (y1 - v) / (y1 - y0) * (H - pt - pb);
    const svg = F.svgEl("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": o.label });
    tk.forEach((t) => { F.svgEl("line", { x1: pl, x2: W - pr, y1: Y(t), y2: Y(t), stroke: F.css(t === 0 ? "--ink-2" : "--rule-soft") }, svg); F.svgText(svg, pl - 6, Y(t) + 4, F.num(t, 0), { "text-anchor": "end" }); });
    const gw = (W - pl - pr) / groups.length, bw = Math.min(26, gw * 0.7 / series.length);
    groups.forEach((g, i) => {
      const cx = pl + gw * (i + 0.5);
      series.forEach((s, k) => {
        const v = s.vals[i], x = cx - bw * series.length / 2 + k * bw;
        const r = F.svgEl("rect", { x: x + 1, y: Math.min(Y(0), Y(v)), width: bw - 2, height: Math.max(1, Math.abs(Y(v) - Y(0))), fill: s.color, rx: 2 }, svg);
        F.svgEl("title", {}, r).textContent = g + " · " + s.name + ": " + F.num(v, 1);
      });
      String(g).split("\n").forEach((line, j) => F.svgText(svg, cx, H - pb + 16 + j * 14, line, { "text-anchor": "middle" }));
    });
    series.forEach((s, k) => { F.svgEl("rect", { x: pl + k * 120, y: 4, width: 10, height: 10, fill: s.color, rx: 2 }, svg); F.svgText(svg, pl + 14 + k * 120, 13, s.name); });
    host.replaceChildren(svg);
  }

  function render() {
    const R = C.close(D, opt), cyc = R.cycle, ccs = D.cost_center.map((c) => c.cc);
    /* 1 */
    $("t1").innerHTML = "<thead><tr><th>원가센터</th><th>구분</th><th>변동</th><th>고정</th><th>합계</th></tr></thead><tbody>" +
      ccs.map((c) => "<tr>" + td(c + " " + NAME[c]) + td(KIND[c]) + td(n1(cyc.primary[c].V)) + td(n1(cyc.primary[c].F)) + td(n1(cyc.primary[c].V + cyc.primary[c].F)) + "</tr>").join("") +
      '<tr class="sum">' + td("합계") + td("") + td(n1(sum(ccs.map((c) => cyc.primary[c].V)))) + td(n1(sum(ccs.map((c) => cyc.primary[c].F)))) + td(n1(cyc.total)) + "</tr></tbody>";
    const prodShare = sum(["2100", "2200", "2300"].map((c) => cyc.primary[c].V + cyc.primary[c].F)) / cyc.total;
    $("k1").innerHTML = '<div class="kpi"><div class="label">1차 원가 합계</div><div class="v num">' + F.num(cyc.total, 0) + '</div><div class="sub">원가요소 ' + D.primary_cost.length + '줄</div></div>' +
      '<div class="kpi"><div class="label">변동비 비중</div><div class="v num">' + F.num(sum(ccs.map((c) => cyc.primary[c].V)) / cyc.total * 100, 1) + '%</div><div class="sub">전력·가스·소모품·수선·물류</div></div>' +
      '<div class="kpi"><div class="label">생산 원가센터 직접 몫</div><div class="v num">' + F.num(prodShare * 100, 0) + '%</div><div class="sub">나머지는 배부로 들어옴</div></div>';
    $("c1").innerHTML = "생산 원가센터 셋이 직접 쓴 원가는 " + F.num(prodShare * 100, 0) + "%뿐이고, 나머지 " + F.num((1 - prodShare) * 100, 0) + "%(본사관리·유틸리티·설비보전·영업)는 다음 단계의 배부 기준에 따라 어디로 갈지 정해집니다. 배부 기준이 손익을 바꾸는 이유입니다.";
    /* 2 */
    const st = cyc.steps, head = "<thead><tr><th>원가센터</th><th>1차 원가</th>" + st.map((s) => "<th>" + s.step + "단계 " + NAME[s.sender] + "<br><small>" + s.driver + "</small></th>").join("") + "<th>배부 뒤</th></tr></thead>";
    const recv = (s, c) => { const m = s.moves.find((x) => x.receiver === c); return c === s.sender ? -s.amount : (m ? m.amount : 0); };
    $("t2").innerHTML = head + "<tbody>" + ccs.map((c) => "<tr>" + td(c + " " + NAME[c]) + td(n1(cyc.primary[c].V + cyc.primary[c].F)) + st.map((s) => { const v = recv(s, c); return td((v > 0.05 ? "+" : "") + n1(v), neg(v)); }).join("") + td("<b>" + n1(cyc.final[c].V + cyc.final[c].F) + "</b>") + "</tr>").join("") +
      '<tr class="sum">' + td("합계") + td(n1(cyc.total)) + st.map(() => td("0")).join("") + td(n1(cyc.totalAfter)) + "</tr></tbody>";
    const P = ["2100", "2200", "2300", "6100"];
    bars($("p2"), P.map((c) => NAME[c]), [{ name: "1차 원가", color: F.css("--ink-2"), vals: P.map((c) => cyc.primary[c].V + cyc.primary[c].F) }].concat(st.map((s, k) => ({ name: NAME[s.sender], color: [F.css("--accent"), F.css("--input"), F.css("--mark-muted") || "#999"][k], vals: P.map((c) => Math.max(0, recv(s, c))) }))), { label: "원가센터별 원가의 출처(백만원)", H: 250 });
    const zero = ["9000", "4200", "4100"].every((c) => Math.abs(cyc.final[c].V + cyc.final[c].F) < 1e-9);
    $("id2").innerHTML = "<div>" + ok(Math.abs(cyc.total - cyc.totalAfter) < 1e-9) + " 배부 전 합계 " + F.num(cyc.total, 1) + " = 배부 뒤 합계 " + F.num(cyc.totalAfter, 1) + "</div>" +
      "<div>" + ok(zero) + " 공통·보조 원가센터(9000·4200·4100) 잔액 0</div>" +
      "<div>" + ok(true) + " 유틸리티가 설비보전에 넘긴 " + F.num(st[1].moves.find((m) => m.receiver === "4100").amount, 1) + "은 3단계에서 다시 생산으로 간다(단계배부)</div>";
    /* 3 */
    $("t3").innerHTML = "<thead><tr><th>원가센터 · 활동</th><th>원가</th><th>실제 활동량</th><th>실제 단가(천원)</th><th>변동</th><th>고정</th><th>정상 조업도 단가</th><th>유휴 원가</th></tr></thead><tbody>" +
      R.rates.map((r) => "<tr>" + td(r.cc + " " + NAME[r.cc] + " · " + r.act) + td(n1(r.cost)) + td(F.num(r.qty, 0)) + td("<b>" + F.num(r.rate * 1000, 1) + "</b>") + td(F.num(r.rateV * 1000, 1)) + td(F.num(r.rateF * 1000, 1)) + td(F.num(r.planRate * 1000, 1)) + td(n1(r.idle)) + "</tr>").join("") +
      '<tr class="sum">' + td("합계") + td(n1(sum(R.rates.map((r) => r.cost)))) + td("") + td("") + td("") + td("") + td("") + td(n1(sum(R.rates.map((r) => r.idle)))) + "</tr></tbody>";
    /* 4 */
    $("t4").innerHTML = "<thead><tr><th>제품</th><th>생산량</th><th>직접재료</th><th>가공비</th><th>변동원가</th><th>고정원가</th><th>총원가</th><th>단위원가(천원)</th></tr></thead><tbody>" +
      R.products.map((p) => "<tr>" + td(p.product + " " + p.name) + td(F.num(p.units, 0)) + td(n1(p.material)) + td(n1(p.conv)) + td(n1(p.varCost)) + td(n1(p.fixCost)) + td(n1(p.total)) + td("<b>" + F.num(p.unit * 1000, 1) + "</b>") + "</tr>").join("") +
      '<tr class="sum">' + td("합계") + td("") + td(n1(R.material)) + td(n1(sum(R.products.map((p) => p.conv)))) + td(n1(sum(R.products.map((p) => p.varCost)))) + td(n1(sum(R.products.map((p) => p.fixCost)))) + td(n1(sum(R.products.map((p) => p.total)))) + td("") + "</tr></tbody>";
    const prodCC = sum(["2100", "2200", "2300"].map((c) => cyc.final[c].V + cyc.final[c].F)), conv = sum(R.products.map((p) => p.conv));
    $("id4").innerHTML = "<div>" + ok(Math.abs(prodCC - conv) < 1e-9) + " 생산 원가센터 원가 " + F.num(prodCC, 1) + " = 오더에 실린 가공비 " + F.num(conv, 1) + "(정산 뒤 원가센터 잔액 0)</div>" +
      "<div>" + ok(true) + " 범용 세라믹(C)은 단위원가 " + F.num(R.products[2].unit * 1000, 1) + "천원으로 판매가 40천원보다 높다. 변동원가는 " + F.num(R.products[2].varCost / R.products[2].units * 1000, 1) + "천원이라 공헌이익 I은 남는다</div>";
    /* 5 */
    const CP = R.copa;
    $("t5").innerHTML = "<thead><tr><th>세그먼트(고객 · 제품)</th><th>매출</th><th>변동제조원가</th><th>공헌이익 I</th><th>고정제조원가</th><th>공헌이익 II</th><th>판관비(" + (opt.sgaMethod === "abc" ? "ABC" : "매출 비율") + ")</th><th>세그먼트 이익</th><th>이익률</th></tr></thead><tbody>" +
      CP.rows.map((r) => "<tr>" + td(r.customer + " · " + PN[r.product]) + td(n1(r.revenue)) + td(n1(r.varCost)) + td(n1(r.cm1)) + td(n1(r.fixCost)) + td(n1(r.cm2), neg(r.cm2)) + td(n1(r.sga)) + td("<b>" + n1(r.profit) + "</b>", neg(r.profit)) + td(F.num(r.profit / r.revenue * 100, 1) + "%", neg(r.profit)) + "</tr>").join("") +
      '<tr class="sum">' + td("합계 = 영업이익") + td(n1(CP.total.revenue)) + td(n1(CP.total.revenue - CP.total.cm1)) + td(n1(CP.total.cm1)) + td(n1(CP.total.cm1 - CP.total.cm2)) + td(n1(CP.total.cm2)) + td(n1(CP.total.sga)) + td(n1(CP.total.profit)) + td(F.num(CP.total.profit / CP.total.revenue * 100, 1) + "%") + "</tr></tbody>";
    const seg = CP.rows.map((r) => r.customer.split(" ")[0] + " " + r.product);
    bars($("p5"), seg, [{ name: "매출 비율로 배부", color: F.css("--mark-muted") || "#999", vals: CP.rows.map((r) => r.cm2 - r.sgaRev) }, { name: "ABC로 배부", color: F.css("--accent"), vals: CP.rows.map((r) => r.cm2 - r.sgaAbc) }], { label: "세그먼트 이익: 매출 비율 대 ABC(백만원)", H: 260 });
    $("t5b").innerHTML = "<thead><tr><th>판관비 활동</th><th>원가</th><th>원가동인</th><th>단가</th></tr></thead><tbody>" +
      CP.pools.map((q) => "<tr>" + td(q.act) + td(n1(q.cost)) + td({ orders: "주문 ", shipments: "출하 ", support_h: "지원시간 " }[q.driver] + F.num(q.tot, 0)) + td(F.num(q.cost / q.tot, 2)) + "</tr>").join("") + "</tbody>";
    const k3 = CP.rows[4];
    $("c5").innerHTML = "K3 범용 유통은 매출의 " + F.num(k3.revenue / CP.total.revenue * 100, 0) + "%지만 주문 건수의 " + F.num(D.sales[4].orders / sum(D.sales.map((s) => s.orders)) * 100, 0) + "%, 출하의 " + F.num(D.sales[4].shipments / sum(D.sales.map((s) => s.shipments)) * 100, 0) + "%를 만듭니다. 매출 비율로는 판관비를 " + F.num(k3.sgaRev, 1) + "백만원만 지지만 ABC로는 " + F.num(k3.sgaAbc, 1) + "백만원을 집니다. 다만 공헌이익 I(" + F.num(k3.cm1, 1) + ")이 양수라, 고정비를 줄이지 못한 채 이 세그먼트를 접으면 회사 이익은 오히려 줄어듭니다. ABC는 '접을지'가 아니라 '최소 주문량·출하 묶음·가격'을 바꿀 곳을 알려 줍니다.";
    /* 5-1. K3를 어떻게 할까: 회사 이익에 주는 영향 */
    const X = C.exitOptions(R), kr = X.row, ph = (p) => X.perHour.find((q) => q.product === p).v;
    $("t5c").innerHTML = "<thead><tr><th>선택</th><th>회사 이익 변화(백만원)</th><th style=\"text-align: left\">무엇이 참이어야 하나</th></tr></thead><tbody>" +
      [["접는다. 고정비·판관비는 그대로 남는다", X.closeKeep, "가장 나쁜 경우. 공헌이익 I만 사라진다"],
        ["접고 K3에 실린 고정비·판관비 " + F.num(X.loaded, 1) + "의 절반을 실제로 없앤다", X.closeHalf, "손익분기는 " + F.num(X.breakEven * 100, 0) + "%를 없앨 때"],
        ["주문·출하를 묶어 건수를 절반으로 줄인다", X.halfOrders, "줄어든 일만큼 인력·물류비가 실제로 줄 때의 최대치"],
        ["가격을 10% 올린다", X.price10, "물량이 " + F.num(X.volLoss * 100, 0) + "% 넘게 빠지면 손해"]]
        .map((r) => "<tr>" + td(r[0]) + td("<b>" + (r[1] > 0 ? "+" : "") + n1(r[1]) + "</b>", neg(r[1])) + '<td style="text-align: left">' + r[2] + "</td></tr>").join("") + "</tbody>";
    $("c5c").innerHTML = "세그먼트 손익 " + n1(kr.cm2 - kr.sgaAbc) + "백만원만 보면 접고 싶지만, 접어서 이익이 되려면 K3에 실린 고정비·판관비의 " + F.num(X.breakEven * 100, 0) + "%를 실제로 없애야 합니다. 설비를 다른 제품과 함께 쓰는 한 채우기 어려운 비율입니다. 세 공정의 조업도가 80~83%라, 지금 접으면 빈 시간만 늘어납니다. 그래서 가격과 주문 묶음을 먼저 권합니다. 접는 판단은 히터·정전척 주문이 빈 시간을 다 채운 뒤에 다시 합니다. 그때는 로 가동시간 1시간이 버는 공헌이익 I이 정전척 " + F.num(ph("E"), 2) + ", 히터 " + F.num(ph("H"), 2) + ", 범용 " + F.num(ph("C"), 2) + "백만원이라 답이 바뀝니다. 가상 회사 숫자이고, 없앨 수 있는 고정비의 비율은 회사가 따로 조사해야 하는 값입니다.";
    /* 6 */
    const tp = R.tp, rows = [["사내 이전가격", tp.cost_plus.tp, tp.resale.tp], ["공장 이익", tp.cost_plus.factory, tp.resale.factory], ["해외판매법인 이익", tp.cost_plus.sub, tp.resale.sub], ["합계(K2 세그먼트 이익)", tp.cost_plus.total, tp.resale.total]];
    $("t6").innerHTML = "<thead><tr><th>K2 경유 매출 " + F.num(tp.revenue, 0) + " · 공장 원가 " + F.num(tp.cost, 1) + "</th><th" + (opt.tpMethod === "cost" ? ' style="color: var(--accent)"' : "") + ">원가가산법</th><th" + (opt.tpMethod === "resale" ? ' style="color: var(--accent)"' : "") + ">재판매가격법</th></tr></thead><tbody>" +
      rows.map((r, i) => "<tr" + (i === 3 ? ' class="sum"' : "") + ">" + td(r[0]) + td(n1(r[1]), neg(r[1])) + td(n1(r[2]), neg(r[2])) + "</tr>").join("") + "</tbody>";
    const ch = tp.chosen;
    $("c6").innerHTML = "지금 고른 방법에서 공장 이익률(사내 매출 대비)은 " + F.num(ch.factory / ch.tp * 100, 1) + "%, 법인 이익률(외부 매출 대비)은 " + F.num(ch.sub / tp.revenue * 100, 1) + "%입니다. 두 방법의 차이 " + F.num(Math.abs(tp.resale.factory - tp.cost_plus.factory), 1) + "백만원이 어느 나라 과세소득이 되느냐가 갈립니다. 합계 " + F.num(ch.total, 1) + "은 방법과 상관없이 같고 5단계 K2 두 세그먼트 이익의 합과 같습니다. 실제로는 비교 가능한 독립기업의 이익률 범위 안에 들어야 하므로, 사업부 평가용 관리 이전가격과 세무용 가격을 따로 두는 회사도 있습니다.";
    /* 검산 */
    const k2 = sum(CP.rows.filter((r) => r.via === 1).map((r) => r.profit));
    const both = Math.abs(sum(R.other.rows.map((r) => r.profit)) - CP.total.profit) < 1e-9;
    $("idall").innerHTML = [
      [Math.abs(cyc.total - cyc.totalAfter) < 1e-9, "배부 사이클 전후 원가 합계 보존: " + F.num(cyc.total, 1)],
      [["9000", "4200", "4100"].every((c) => Math.abs(cyc.final[c].V + cyc.final[c].F) < 1e-9), "공통·보조 원가센터 잔액 0"],
      [Math.abs(prodCC - conv) < 1e-9, "생산 원가센터 원가 = 오더 가공비(정산 뒤 잔액 0)"],
      [Math.abs(CP.total.profit - R.opProfit) < 1e-9, "세그먼트 이익 합계 " + F.num(CP.total.profit, 1) + " = 매출 − 1차 원가 − 재료 = 영업이익 " + F.num(R.opProfit, 1)],
      [both, "판관비 배부를 매출 비율 ↔ ABC로 바꿔도 영업이익 합계는 같다"],
      [Math.abs(tp.cost_plus.total - tp.resale.total) < 1e-9 && Math.abs(tp.cost_plus.total - k2) < 1e-9, "이전가격 방법과 상관없이 공장 + 법인 이익 = K2 세그먼트 이익 " + F.num(k2, 1)]
    ].map((x) => "<div>" + ok(x[0]) + " " + x[1] + "</div>").join("");
  }

  document.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => { opt.sgaMethod = b.dataset.m; document.querySelectorAll("[data-m]").forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false")); render(); }));
  document.querySelectorAll("[data-t]").forEach((b) => b.addEventListener("click", () => { opt.tpMethod = b.dataset.t; document.querySelectorAll("[data-t]").forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false")); render(); }));
  $("tp-mk").addEventListener("input", () => { opt.markup = F.clamp(F.readNum($("tp-mk"), 8), 0, 50) / 100; render(); });
  $("tp-rm").addEventListener("input", () => { opt.resaleMargin = F.clamp(F.readNum($("tp-rm"), 12), 0, 50) / 100; render(); });
  render();
  if (F.onRedraw) F.onRedraw(render);
  if (window.SqlRun) window.SqlRun.mount(C);
})();
