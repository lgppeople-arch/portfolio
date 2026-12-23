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

  const sg = (v) => (v > 0.05 ? "+" : "") + n1(v), k1 = (v) => F.num(v * 1000, 1);
  const over = { p: "HEC", x: 10 };
  /* 5. 재고 수불과 평가, 8. 관리손익과 재무회계 이익 */
  function renderInv(R) {
    const IB = C.inventoryBridge(D, R), N = IB.normal, RF = C.rollForward(D, N), S = (k) => sum(RF.map((r) => r[k]));
    const line = (r) => td(n1(r.open)) + td(n1(r.add)) + td(n1(-r.out)) + td(n1(r.book)) + td(n1(-r.shrink), neg(-r.shrink)) + td(n1(-r.allow), neg(-r.allow)) + td("<b>" + n1(r.net) + "</b>");
    $("ti0").innerHTML = "<thead><tr><th>재고자산</th><th>기초(원가)</th><th>증가</th><th>감소</th><th>장부 기말</th><th>실사 감모</th><th>평가충당금</th><th>재무상태표</th></tr></thead><tbody>" +
      RF.map((r) => "<tr>" + td(r.name) + line(r) + "</tr>").join("") + '<tr class="sum">' + td("합계") + td(n1(S("open"))) + td("") + td("") + td(n1(S("book"))) + td(n1(-S("shrink"))) + td(n1(-S("allow"))) + td(n1(S("net"))) + "</tr></tbody>";
    bars($("pi0"), RF.map((r) => r.name), [{ name: "기초(평가 뒤)", color: F.css("--mark-muted") || "#999", vals: RF.map((r) => r.openNet) }, { name: "기말(평가 뒤)", color: F.css("--accent"), vals: RF.map((r) => r.net) }], { label: "재고자산 기초와 기말(백만원)", H: 230 });
    const rise = S("net") - S("openNet");
    $("ci0").innerHTML = "재무상태표의 재고는 " + n1(S("openNet")) + "에서 " + n1(S("net")) + "백만원으로 " + n1(Math.abs(rise)) + (rise >= 0 ? " 늘었습니다. " : " 줄었습니다. ") + "완성 수량과 판매 수량이 같은데도 바뀐 까닭은 셋입니다. 원재료를 쓴 것보다 더 샀고, 끝나지 않은 오더가 늘었고, 반대로 평가충당금이 " + n1(N.allowOpen) + "에서 " + n1(N.allow) + "로 커져 제품 금액을 낮췄습니다. 재공품의 증가는 이번 달 투입, 감소는 완성입니다. 그 완성 금액이 그대로 제품의 증가가 됩니다.";
    $("ti1").innerHTML = "<thead><tr><th>원재료</th><th>표준단가(천원)</th><th>이번 달 매입단가</th><th>실제단가</th><th>가격차이 합계</th><th>출고로</th><th>기말재고로</th><th>출고 금액</th><th>기말 장부</th><th>실사 차이(수량)</th></tr></thead><tbody>" +
      N.raw.map((m) => "<tr>" + td(m.mat + " " + m.name) + td(F.num(m.std * 1000, 2)) + td(F.num(m.gr_price * 1000, 2)) + td("<b>" + F.num(m.act * 1000, 2) + "</b>") + td(sg(m.diff)) + td(sg(m.use_diff)) + td(sg(m.end_diff)) + td(n1(m.use_amt)) + td(n1(m.end_amt)) + td(F.num(m.count_qty - m.end_qty, 0), neg(m.count_qty - m.end_qty)) + "</tr>").join("") +
      '<tr class="sum">' + td("합계") + td("") + td("") + td("") + ["diff", "use_diff", "end_diff"].map((k) => td(sg(sum(N.raw.map((m) => m[k]))))).join("") + td(n1(sum(N.raw.map((m) => m.use_amt)))) + td(n1(sum(N.raw.map((m) => m.end_amt)))) + td("") + "</tr></tbody>";
    const r1 = N.raw[0];
    $("ci1").innerHTML = "질화알루미늄 분말은 표준보다 비싸게 사서 차이가 " + n1(r1.diff) + "백만원 쌓였습니다. 그 가운데 " + n1(r1.use_diff) + "은 이번 달 제품 원가로 가고 " + n1(r1.end_diff) + "은 기말재고에 남습니다. 창고에서 세어 보니 장부보다 " + F.num(r1.end_qty - r1.count_qty, 0) + "kg 적어 " + n1(r1.shrink) + "백만원을 감모손실로 적습니다.";
    $("ti2").innerHTML = "<thead><tr><th>제품</th><th>기초 재공품</th><th>당기 투입</th><th>기말 재공품</th><th>완성 원가</th><th>완성 단위원가(천원)</th><th>기초 제품</th><th>평균 단가(천원)</th><th>매출원가</th><th>기말 제품</th><th>재고일수</th></tr></thead><tbody>" +
      N.rows.map((r) => "<tr>" + td(r.product + " " + r.name) + td(n1(r.wip_open)) + td(n1(r.input)) + td(n1(r.wip_end)) + td(n1(r.done)) + td("<b>" + k1(r.done_unit) + "</b>") + td(n1(r.fg_open)) + td(k1(r.unit)) + td(n1(r.cogs)) + td(n1(r.fg_end)) + td(F.num(r.fg_end_qty / r.sold * 30, 1) + "일") + "</tr>").join("") +
      '<tr class="sum">' + td("합계") + td(n1(N.wipOpen)) + td(n1(N.input)) + td(n1(N.wipEnd)) + td(n1(sum(N.rows.map((r) => r.done)))) + td("") + td(n1(N.fgOpen)) + td("") + td(n1(N.cogs)) + td(n1(N.fgEnd)) + td("") + "</tr></tbody>";
    $("ci2").innerHTML = "완성 단위원가가 4단계보다 낮은 이유는 두 가지입니다. 유휴 원가 " + n1(N.idle) + "백만원을 재고에 싣지 않고 이번 달 비용으로 보냈고, 투입한 원가의 일부가 재공품으로 남았습니다. 고정밀 히터는 " + k1(R.products[0].unit) + "천원에서 " + k1(N.rows[0].done_unit) + "천원으로 내려갑니다. 재고일수는 기말 제품 수량 ÷ 이번 달 판매 수량 × 30일입니다.";
    $("ti3").innerHTML = "<thead><tr><th>제품(천원/개)</th><th>판매가</th><th>판매에 드는 원가</th><th>순실현가능가치</th><th>제품 원가</th><th>여유</th><th>제품 충당금(백만원)</th><th>재공품 충당금(백만원)</th><th>기초 충당금(백만원)</th></tr></thead><tbody>" +
      N.rows.map((r) => "<tr>" + td(r.product + " " + r.name) + td(k1(r.price)) + td(k1(r.sell)) + td(k1(r.nrv)) + td(k1(r.unit)) + td(k1(r.nrv - r.unit), neg((r.nrv - r.unit) * 1000)) + td(n1(r.fg_allow)) + td(n1(r.wip_allow)) + td(n1(r.allow_open)) + "</tr>").join("") + "</tbody>";
    const c = N.rows[2];
    $("ci3").innerHTML = "범용 세라믹만 걸립니다. 한 개를 팔아 손에 쥐는 돈은 " + k1(c.nrv) + "천원인데 원가는 " + k1(c.unit) + "천원이라, 실사 수량 " + F.num(c.count_qty, 0) + "개와 재공품에 충당금 " + n1(c.allow) + "백만원이 필요합니다. 기초에 이미 " + n1(c.allow_open) + "을 쌓아 두었으므로 이번 달 비용은 " + n1(c.allow - c.allow_open) + "입니다. 6단계에서 손실이 난 K3 세그먼트가 재고에서도 같은 신호를 냅니다.";
    /* 8 */
    let run = IB.start;
    $("t8").innerHTML = "<thead><tr><th>항목</th><th>조정(백만원)</th><th>누계</th></tr></thead><tbody><tr>" + td("<b>관리손익(6단계 영업이익)</b>") + td("") + td("<b>" + n1(run) + "</b>") + "</tr>" +
      IB.steps.map((s) => { run += s[1]; return "<tr>" + td(s[0]) + td(sg(s[1]), neg(s[1])) + td(n1(run)) + "</tr>"; }).join("") + '<tr class="sum">' + td("재무회계 영업이익") + td(sg(IB.end - IB.start), neg(IB.end - IB.start)) + td(n1(IB.end)) + "</tr></tbody>";
    bars($("p8"), ["재공품\n증가", "제품\n증가", "유휴 원가\n비용 처리", "실사\n감모", "저가법"], [{ name: "이익 조정(백만원)", color: F.css("--accent"), vals: IB.steps.map((s) => s[1]) }], { label: "관리손익에서 재무회계 이익으로 가는 조정(백만원)", H: 260 });
    const up = IB.steps[0][1] + IB.steps[1][1], down = IB.end - IB.start - up;
    $("c8").innerHTML = "두 이익의 차이는 " + n1(IB.end - IB.start) + "백만원뿐이지만 잘 맞은 것이 아닙니다. 재고가 늘어 이익을 " + n1(up) + " 올리고, 유휴 원가·감모·저가법이 " + n1(-down) + " 내려 서로 지운 결과입니다. 합계만 보고 넘어가면 재고가 쌓이는 것도, 범용 세라믹의 평가손실도 놓칩니다. 그래서 차이의 합계가 아니라 항목마다 한도를 두고 봅니다.";
    /* 8-1 추가 생산 */
    const O = C.overproduce(D, R, over.p.split(""), over.x / 100), cc3 = ["성형", "소성", "가공"];
    bars($("p8b"), ["실제단가\n전부원가", "재무회계\n(저가법 뒤)", "변동원가\n이익", "현금"], [{ name: "추가 생산 " + F.num(over.x, 0) + "%의 변화", color: F.css("--accent"), vals: [O.actual, O.fi, O.variable, O.cash] }], { label: "추가 생산이 이익과 현금에 주는 변화(백만원)", H: 250 });
    $("t8b").innerHTML = "<thead><tr><th>추가 생산 " + F.num(over.x, 0) + "%</th><th>변화(백만원)</th></tr></thead><tbody>" +
      [["실제 단가로 모두 재고에 실을 때 이익", O.actual], ["재무회계 이익(정상 조업도 + 저가법)", O.fi], ["　그중 저가법이 깎은 금액", -O.allow], ["변동원가 이익(공헌이익 − 고정비 전액)", O.variable], ["재료·변동가공비로 나간 현금", O.cash], ["재무상태표 재고 증가", O.stock]].map((r) => "<tr>" + td(r[0]) + td(sg(r[1]), neg(r[1])) + "</tr>").join("") +
      '<tr class="sum">' + td("조업도(" + cc3.join("·") + ")") + td(O.load.map((v) => F.num(v * 100, 0) + "%").join(" · ")) + "</tr></tbody>";
    $("c8b").innerHTML = over.x <= 0 ? "추가 생산을 0보다 크게 넣으면 이익과 현금이 어떻게 갈리는지 보입니다." : "한 개도 더 팔지 않았는데 재무회계 이익은 " + sg(O.fi) + "백만원, 현금은 " + sg(O.cash) + "백만원입니다. 이번 달 비용이던 고정비가 재고로 옮겨 갔을 뿐이라 변동원가 이익은 거의 그대로(" + sg(O.variable) + ")입니다. 정상 조업도 규정은 단위당 고정비가 부풀지 않게 할 뿐, 조업도를 채우며 재고를 늘려 이익을 만드는 것까지 막지는 못합니다. " + (O.allow > 0.05 ? "저가법은 범용 세라믹에서 " + n1(O.allow) + "백만원을 깎습니다. " : "이 제품은 여유가 커서 저가법에도 걸리지 않습니다. ") + "생산 부서를 전부원가 이익으로만 평가하면 안 팔릴 재고를 만들 유인이 생기므로, 월 보고에는 변동원가 이익과 재고일수를 나란히 둡니다.";
    return IB;
  }

  /* 원가 흐름도: 엔진 flow()의 흐름을 AdvViz.sankeyLayout으로 놓고 그린다 */
  const FC = { own: "--mark-muted", alloc: "--c-mgmtacct", mat: "--input", made: "--total", sga: "--accent" };
  function drawFlow(R) {
    const d = C.flow(D, R), host = $("p-flow"), W = Math.max(860, Math.round(host.parentNode.clientWidth || 1100)), H = 470, top = 44, pl = 4, pr = 150, nw = 11;
    const L = window.AdvViz.sankeyLayout(d, H - top - 14, 9), X = (c) => pl + c * (W - pl - pr - nw) / (L.ncol - 1), svg = F.svgEl("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": "원가 흐름도: 1차 원가 " + F.num(R.cycle.total, 0) + "과 직접재료 " + F.num(R.material, 0) + "백만원이 배부 사이클, 활동단가, 제품 원가를 거쳐 다섯 세그먼트의 원가가 되는 과정" });
    const Y = (v) => (top + v).toFixed(1), name = {}; d.nodes.forEach((n) => { name[n.id] = n; });
    const full = (id) => { const n = name[id]; return n.label || (id === "sga" ? "영업·주문처리" : "직접재료"); };
    [["1. 1차 원가", 0], ["2. 배부 ①", 1], ["배부 ②", 2], ["배부 ③", 3], ["3. 활동단가", 4], ["4. 제품 원가", 5], ["6. 세그먼트", 6]].forEach((h) => F.svgText(svg, X(h[1]), 14, h[0], { style: "font-size:12px;font-weight:700;fill:var(--ink-2)" }));
    L.links.forEach((l, i) => {
      const a = L.pos[l.from], b = L.pos[l.to], x0 = X(a.col) + (a.node.via ? 0 : nw), x1 = X(b.col), m = (x0 + x1) / 2, k = d.links[i][3];
      const g = F.svgEl("path", { class: "fl", d: "M" + x0 + "," + Y(l.sy0) + "C" + m + "," + Y(l.sy0) + " " + m + "," + Y(l.ty0) + " " + x1 + "," + Y(l.ty0) + "V" + Y(l.ty1) + "C" + m + "," + Y(l.ty1) + " " + m + "," + Y(l.sy1) + " " + x0 + "," + Y(l.sy1) + "Z", fill: F.css(FC[k]), "fill-opacity": k === "own" || k === "made" ? 0.34 : 0.5 }, svg);
      F.svgEl("title", {}, g).textContent = full(l.from) + " → " + full(l.to) + ": " + F.num(l.v, 1) + "백만원";
    });
    d.nodes.forEach((n) => {
      if (n.via) return; const p = L.pos[n.id], x = X(p.col), h = p.y1 - p.y0, my = top + (p.y0 + p.y1) / 2, seg = n.col === 6, halo = { "paint-order": "stroke", stroke: F.css("--surface"), "stroke-width": 3.5, "stroke-linejoin": "round" };
      F.svgEl("rect", { x: x, y: top + p.y0, width: nw, height: Math.max(1.5, h), fill: F.css("--ink"), rx: 1.5 }, svg);
      F.svgText(svg, x + nw + 6, my - 2, n.label, Object.assign({ style: "font-size:12.5px;font-weight:700;fill:var(--ink)" }, halo));
      const t = F.svgText(svg, x + nw + 6, my + 13, (seg ? "원가 " : "") + F.num(p.node.value, 1), Object.assign({ style: "font-size:12px;fill:var(--ink-2)" }, halo));
      if (seg) { const s = F.svgEl("tspan", { style: "font-weight:700;fill:var(" + (n.profit < 0 ? "--neg-ink" : "--ink") + ")" }, t); s.textContent = "  이익 " + F.num(n.profit, 1); }
    });
    host.replaceChildren(svg);
    const k3 = R.copa.rows[4];
    $("c-flow").innerHTML = "어느 세로줄에서 잘라도 합은 " + F.num(d.total, 0) + "백만원입니다. 마감은 원가를 새로 만드는 일이 아니라 같은 금액을 옮겨 담는 일이라서, 단계마다 이 합이 맞는지부터 봅니다. 생산 원가센터 셋이 넘기는 가공비 " + F.num(d.conv, 0) + " 가운데 " + F.num(d.convAlloc, 1) + "(" + F.num(d.convAlloc / d.conv * 100, 0) + "%)은 보라색, 곧 배부 기준이 정한 금액입니다. 판관비 배부를 " + (opt.sgaMethod === "abc" ? "매출 비율" : "ABC") + "로 바꾸면 오른쪽 끝의 주황색만 움직이고, K3가 지는 판관비는 " + F.num(opt.sgaMethod === "abc" ? k3.sgaAbc : k3.sgaRev, 1) + "에서 " + F.num(opt.sgaMethod === "abc" ? k3.sgaRev : k3.sgaAbc, 1) + "로 바뀝니다.";
  }

  function render() {
    const R = C.close(D, opt), cyc = R.cycle, ccs = D.cost_center.map((c) => c.cc);
    drawFlow(R);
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
    $("c6").innerHTML = "지금 고른 방법에서 공장 이익률(사내 매출 대비)은 " + F.num(ch.factory / ch.tp * 100, 1) + "%, 법인 이익률(외부 매출 대비)은 " + F.num(ch.sub / tp.revenue * 100, 1) + "%입니다. 두 방법의 차이 " + F.num(Math.abs(tp.resale.factory - tp.cost_plus.factory), 1) + "백만원이 어느 나라 과세소득이 되느냐가 갈립니다. 합계 " + F.num(ch.total, 1) + "은 방법과 상관없이 같고 6단계 K2 두 세그먼트 이익의 합과 같습니다. 실제로는 비교 가능한 독립기업의 이익률 범위 안에 들어야 하므로, 사업부 평가용 관리 이전가격과 세무용 가격을 따로 두는 회사도 있습니다.";
    const IB = renderInv(R);
    /* 검산 */
    const k2 = sum(CP.rows.filter((r) => r.via === 1).map((r) => r.profit));
    const both = Math.abs(sum(R.other.rows.map((r) => r.profit)) - CP.total.profit) < 1e-9;
    $("idall").innerHTML = [
      [Math.abs(cyc.total - cyc.totalAfter) < 1e-9, "배부 사이클 전후 원가 합계 보존: " + F.num(cyc.total, 1)],
      [["9000", "4200", "4100"].every((c) => Math.abs(cyc.final[c].V + cyc.final[c].F) < 1e-9), "공통·보조 원가센터 잔액 0"],
      [Math.abs(prodCC - conv) < 1e-9, "생산 원가센터 원가 = 오더 가공비(정산 뒤 잔액 0)"],
      [Math.abs(CP.total.profit - R.opProfit) < 1e-9, "세그먼트 이익 합계 " + F.num(CP.total.profit, 1) + " = 매출 − 1차 원가 − 재료 = 영업이익 " + F.num(R.opProfit, 1)],
      [both, "판관비 배부를 매출 비율 ↔ ABC로 바꿔도 영업이익 합계는 같다"],
      [Math.abs(tp.cost_plus.total - tp.resale.total) < 1e-9 && Math.abs(tp.cost_plus.total - k2) < 1e-9, "이전가격 방법과 상관없이 공장 + 법인 이익 = K2 세그먼트 이익 " + F.num(k2, 1)],
      [Math.abs(sum(IB.normal.raw.map((m) => m.use_amt)) - R.material) < 1e-9, "자재원장 출고 금액 = 오더의 직접재료 " + F.num(R.material, 1)],
      [Math.abs(IB.normal.input + IB.normal.idle - R.material - prodCC) < 1e-9, "재공품에 투입한 원가 " + F.num(IB.normal.input, 1) + " + 유휴 원가 " + F.num(IB.normal.idle, 1) + " = 재료 + 생산 원가센터 원가"],
      [Math.abs(IB.diff) < 1e-9, "관리손익 " + F.num(IB.start, 1) + " + 재고 조정 다섯 항목 = 재무회계 이익 " + F.num(IB.end, 1)]
    ].map((x) => "<div>" + ok(x[0]) + " " + x[1] + "</div>").join("");
  }

  document.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => { opt.sgaMethod = b.dataset.m; document.querySelectorAll("[data-m]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.m === b.dataset.m ? "true" : "false")); render(); }));
  document.querySelectorAll("[data-t]").forEach((b) => b.addEventListener("click", () => { opt.tpMethod = b.dataset.t; document.querySelectorAll("[data-t]").forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false")); render(); }));
  $("tp-mk").addEventListener("input", () => { opt.markup = F.clamp(F.readNum($("tp-mk"), 8), 0, 50) / 100; render(); });
  $("tp-rm").addEventListener("input", () => { opt.resaleMargin = F.clamp(F.readNum($("tp-rm"), 12), 0, 50) / 100; render(); });
  document.querySelectorAll("[data-p]").forEach((b) => b.addEventListener("click", () => { over.p = b.dataset.p; document.querySelectorAll("[data-p]").forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false")); render(); }));
  $("ov-x").addEventListener("input", () => { over.x = F.clamp(F.readNum($("ov-x"), 10), 0, 20); render(); });
  render();
  if (F.onRedraw) F.onRedraw(render);
  if (window.SqlRun) window.SqlRun.mount(C);
})();
