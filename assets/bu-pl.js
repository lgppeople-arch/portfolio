/* 사업부 손익배부 화면: 엔진(engines/bupl.js)으로 손익 단계, 비용 묶음별 배부, 배부율 세 가지, 철수 판단을 그린다 */
(function () {
  "use strict";
  const F = window.Fin, E = window.BuPl;
  if (!F || !E || !document.getElementById("t1")) return;
  const $ = F.$, BU = E.BU, n0 = (v) => F.num(v, 0), n1 = (v) => F.num(v, 1), n2 = (v) => F.num(v, 2);
  const sg = (v, d) => (v > 0.5 * Math.pow(10, -(d == null ? 1 : d)) ? "+" : "") + F.num(v, d == null ? 1 : d);
  const td = (v, cls) => "<td" + (cls ? ' class="' + cls + '"' : "") + ">" + v + "</td>", nv = (v, d) => td(F.num(v, d == null ? 1 : d), v < -0.05 ? "neg" : "");
  const ok = (b, t) => '<div><span class="' + (b ? "ok" : "bad") + '">' + (b ? "✓" : "✕") + "</span> " + t + "</div>";
  const same = (a, b) => Math.abs(a - b) < 1e-6, sum = (a) => a.reduce((s, x) => s + x, 0);
  const PRE = [["cause", "원인별(추천)", E.CAUSE], ["rev", "매출액 하나로", E.all("매출액")], ["head", "인원 하나로", E.all("인원")], ["area", "면적 하나로", E.all("면적")], ["causeall", "원인별 + 본사비는 매출액으로", E.CAUSE.map((d) => d === "hq" ? "매출액" : d)]];
  let pick = E.CAUSE.slice(), price = E.IC.price, act = E.LAB.act.slice(), cost = E.LAB.cost, out = 3, avoid = null;

  function frame(host, H, label, min) {
    host.textContent = "";
    const W = Math.max(min || 520, Math.floor(host.clientWidth) || 0);
    return { W: W, svg: F.svgEl("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": label, style: "font-size: 12px" }, host) };
  }
  const rect = (svg, x, y, w, h, fill, op) => F.svgEl("rect", { x: x, y: y, width: Math.max(1, w), height: Math.max(1, h), fill: fill, "fill-opacity": op == null ? 1 : op, rx: 2 }, svg);
  function legend(svg, x, y, items) { items.forEach((it) => { rect(svg, x, y - 9, 10, 10, it[1], it[2]); F.svgText(svg, x + 14, y, it[0]); x += 26 + it[0].length * 11.5; }); }
  function buttons(host, items, isOn, on) {
    host.innerHTML = items.map((it) => '<button type="button" data-k="' + it[0] + '" aria-pressed="' + isOn(it) + '">' + it[1] + "</button>").join("");
    host.querySelectorAll("button").forEach((b, i) => b.addEventListener("click", () => on(items[i])));
  }

  function step1() {
    const A = E.allocate(pick, price), R = A.stages.rows, T = A.stages.total, d = 0;
    const L = [["외부 매출", "rev"], ["사내 매출", "inSale"], ["변동비", "vari", -1], ["사내 매입", "inBuy", -1], ["공헌이익", "cm", 0], ["통제 가능 고정비", "ctrl", -1], ["통제가능이익", "ctl", 0], ["전용 설비비", "own", -1], ["사업부이익", "seg", 0]];
    $("t1").innerHTML = "<thead><tr><th>억원</th>" + BU.map((b) => "<th>" + b + "</th>").join("") + "<th>회사</th></tr></thead><tbody>" +
      L.map((l) => "<tr" + (l[2] === 0 ? ' class="sum"' : "") + ">" + td(l[0]) + R.concat([T]).map((r) => nv((l[2] === -1 ? -1 : 1) * r[l[1]], d)).join("") + "</tr>").join("") +
      "<tr>" + td("공통비 배부") + A.charge.map((c) => nv(-c)).join("") + nv(-sum(A.charge)) + "</tr>" +
      '<tr class="sum">' + td("배부 후 이익") + A.after.map((c) => nv(c)).join("") + nv(sum(A.after)) + "</tr>" +
      "<tr>" + td("본사에 남긴 비용") + BU.map(() => td("")).join("") + nv(-A.hq) + "</tr>" +
      '<tr class="sum">' + td("회사 영업이익") + BU.map(() => td("")).join("") + nv(A.op) + "</tr></tbody>";
    const H = 280, f = frame($("p1"), H, "사업부별 통제가능이익, 사업부이익, 배부 후 이익", 480), svg = f.svg, W = f.W, pl = 40, pt = 34, pb = 26;
    const vals = R.map((r, i) => [r.ctl, r.seg, A.after[i]]), all = [].concat.apply([0], vals), NT = F.niceTicks(Math.min.apply(null, all), Math.max.apply(null, all) * 1.06, 5);
    const Y = (v) => pt + (NT.hi - v) / (NT.hi - NT.lo) * (H - pt - pb), cw = (W - pl - 6) / 4, bw = Math.min(34, cw / 3.8), C = [F.css("--mark-muted"), F.css("--ink-2"), F.css("--accent")];
    NT.ticks.forEach((t) => { F.svgEl("line", { x1: pl, x2: W, y1: Y(t), y2: Y(t), stroke: F.css(t === 0 ? "--ink-2" : "--rule-soft") }, svg); F.svgText(svg, pl - 6, Y(t) + 4, n0(t), { "text-anchor": "end" }); });
    vals.forEach((v, i) => {
      const x0 = pl + cw * i + (cw - bw * 3 - 4) / 2;
      v.forEach((y, k) => { rect(svg, x0 + k * (bw + 2), Math.min(Y(0), Y(y)), bw, Math.abs(Y(y) - Y(0)), C[k]); F.svgText(svg, x0 + k * (bw + 2) + bw / 2, y >= 0 ? Y(y) - 4 : Y(y) + 14, n0(y), { "text-anchor": "middle" }); });
      F.svgText(svg, pl + cw * (i + 0.5), H - 6, BU[i], { "text-anchor": "middle" });
    });
    legend(svg, pl, 14, [["통제가능이익", C[0]], ["사업부이익", C[1]], ["배부 후 이익", C[2]]]);
    const minus = BU.filter((_, i) => A.after[i] < -0.05);
    $("c1").textContent = "사업부이익은 " + (R.every((r) => r.seg > 0) ? "네 곳 모두 흑자" : "일부 적자") + "입니다. 배부 뒤에는 " + (minus.length ? minus.join(", ") + F.josa(minus[minus.length - 1], "이", "가").slice(minus[minus.length - 1].length) + " 적자로 바뀝니다." : "적자로 바뀌는 곳이 없습니다.") + " 회사 영업이익은 " + n0(A.op) + "억원 그대로입니다.";
    const dp = (price - E.IC.price) * E.IC.ton / 1e4;
    $("c1b").innerHTML = "사내 거래 단가를 톤당 100만원 올리면 산업용 세라믹의 이익이 <b>10억원</b> 늘고 반도체 부품이 같은 만큼 줄어듭니다. 회사 이익은 그대로입니다. " + (same(dp, 0) ? "지금 단가 600만원은 밖에서 살 때의 값과 같게 두었습니다. 시장가격이 있으면 그 값을 쓰는 것이 다툼이 가장 적습니다." : "지금은 시장가격 600만원과 달라 산업용 세라믹에 <b>" + sg(dp) + "억원</b>이 옮겨 가 있습니다. 어느 쪽도 일을 더 잘한 것이 아닙니다.");
    $("id1").innerHTML = ok(same(T.inSale, T.inBuy), "사내 매출 합계 = 사내 매입 합계") + ok(same(sum(A.after) - A.hq, A.op) && same(A.op, 110), "배부 후 이익 합계 − 본사에 남긴 비용 = 회사 영업이익 " + n0(A.op));
  }

  function step2() {
    const A = E.allocate(pick, price), key = pick.join("|"), D = Object.keys(E.DRV);
    buttons($("a-seg"), PRE, (p) => p[2].join("|") === key, (p) => { pick = p[2].slice(); step1(); step2(); });
    $("t2").innerHTML = "<thead><tr><th>비용 묶음</th><th>금액</th><th class=\"l\">나누는 기준</th>" + BU.map((b) => "<th>" + b + "</th>").join("") + '<th>본사</th><th class="l">원인별 방법에서 이 기준을 고른 까닭</th></tr></thead><tbody>' +
      A.pools.map((p, k) => "<tr>" + td(p.pool) + td(n0(p.amount)) + '<td class="l"><select data-k="' + k + '" aria-label="' + p.pool + ' 배부 기준">' + D.concat(["hq"]).map((d) => '<option value="' + d + '"' + (d === p.driver ? " selected" : "") + ">" + (d === "hq" ? "본사에 남김" : d) + "</option>").join("") + "</select></td>" +
        p.parts.map((x) => p.hq ? td("–", "zero") : td(n1(x))).join("") + (p.hq ? td(n0(p.hq)) : td("–", "zero")) + td((E.CAUSE[k] === "hq" ? "본사에 남김: " : E.CAUSE[k] + ": ") + E.POOLS[k][4], "why") + "</tr>").join("") +
      '<tr class="sum">' + td("배부액 합계") + td(n0(sum(A.pools.map((p) => p.amount)))) + td("") + A.charge.map((c) => td(n1(c))).join("") + td(n0(A.hq)) + td("") + "</tr>" +
      '<tr class="sum">' + td("배부 후 이익") + td("") + td("") + A.after.map((c) => nv(c)).join("") + nv(-A.hq) + td("회사 영업이익 " + n0(A.op), "l") + "</tr></tbody>";
    $("t2").querySelectorAll("select").forEach((s) => s.addEventListener("change", () => { const k = +s.dataset.k; pick[k] = s.value; step1(); step2(); $("t2").querySelector('select[data-k="' + k + '"]').focus(); }));
    const sets = PRE.map((p) => E.allocate(p[2], price).after), H = 250, f = frame($("p2"), H, "배부 방법별 배부 후 이익", 620), svg = f.svg, W = f.W, pl = 118, pr = 24, pt = 14, pb = 28;
    const all = [].concat.apply([0], sets.concat([A.after])), NT = F.niceTicks(Math.min.apply(null, all), Math.max.apply(null, all), 8), X = (v) => pl + (v - NT.lo) / (NT.hi - NT.lo) * (W - pl - pr), rh = (H - pt - pb) / 4;
    NT.ticks.forEach((t) => { F.svgEl("line", { x1: X(t), x2: X(t), y1: pt, y2: H - pb, stroke: F.css(t === 0 ? "--ink-2" : "--rule-soft") }, svg); F.svgText(svg, X(t), H - 8, n0(t), { "text-anchor": "middle" }); });
    BU.forEach((b, i) => {
      const y = pt + rh * (i + 0.62), v = sets.map((s) => s[i]), lo = Math.min.apply(null, v), hi = Math.max.apply(null, v);
      F.svgText(svg, pl - 12, y + 4, b, { "text-anchor": "end" });
      F.svgEl("line", { x1: X(lo), x2: X(hi), y1: y, y2: y, stroke: F.css("--mark-muted"), "stroke-width": 3 }, svg);
      v.forEach((x) => F.svgEl("circle", { cx: X(x), cy: y, r: 5, fill: F.css("--mark-muted"), stroke: F.css("--surface") }, svg));
      F.svgEl("circle", { cx: X(A.after[i]), cy: y, r: 8, fill: F.css("--accent"), stroke: F.css("--surface"), "stroke-width": 2 }, svg);
      F.svgText(svg, X(A.after[i]), y - 13, n1(A.after[i]), { "text-anchor": "middle", style: "font-weight:700" });
    });
    const sp = BU.map((b, i) => { const v = sets.map((s) => s[i]); return { b: b, lo: Math.min.apply(null, v), hi: Math.max.apply(null, v) }; }), w = sp.slice().sort((a, b) => (b.hi - b.lo) - (a.hi - a.lo))[0], flip = sp.filter((s) => s.lo < 0 && s.hi > 0).map((s) => s.b);
    $("c2").textContent = "가장 크게 흔들리는 곳은 " + w.b + "입니다. 방법에 따라 " + n1(w.lo) + "억원에서 " + n1(w.hi) + "억원까지 " + n1(w.hi - w.lo) + "억원 차이가 납니다." + (flip.length ? " 방법만 바꿔도 흑자와 적자가 뒤집히는 곳은 " + flip.join(", ") + "입니다." : "") + " 신사업은 어떤 방법으로도 적자지만 크기는 " + n1(-sp[3].hi) + "억원에서 " + n1(-sp[3].lo) + "억원까지 다릅니다.";
    const G = E.process(), gap = G.split.map((x, i) => x - G.lump[i]), g = gap.indexOf(Math.max.apply(null, gap));
    $("t2b").innerHTML = "<thead><tr><th>억원</th><th>시간당 만원</th>" + BU.map((b) => "<th>" + b + "</th>").join("") + "</tr></thead><tbody>" +
      E.allocate().pools.filter((p) => G.rows.some((r) => r.pool === p.pool)).map((p, k) => "<tr>" + td(p.pool) + td(n0(G.rows[k].rate)) + p.parts.map((x) => td(n1(x))).join("") + "</tr>").join("") +
      '<tr class="sum">' + td("공정마다 따로 나눈 합계") + td("") + G.split.map((x) => td(n1(x))).join("") + "</tr><tr>" + td("시간을 모두 더해 한 번에 나눌 때") + td(n0(G.rate)) + G.lump.map((x) => td(n1(x))).join("") + '</tr><tr class="sum">' + td("한 번에 나누면 달라지는 금액") + td("") + gap.map((x) => td(sg(-x))).join("") + "</tr></tbody>";
    $("c2b").innerHTML = "공용 공정 비용 " + n0(G.amount) + "억원을 총 투입시간 하나로 나누면 " + BU[g] + F.josa(BU[g], "이", "가").slice(BU[g].length) + " <b>" + n1(gap[g]) + "억원</b>을 덜 냅니다. 한 시간에 30만원인 열처리를 가장 많이 쓰는데 평균 " + n0(G.rate) + "만원으로 계산되기 때문입니다. 덜 낸 몫은 값이 싼 세정을 많이 쓰는 사업부가 대신 냅니다.";
    $("id2").innerHTML = ok(A.pools.every((p) => same(sum(p.parts) + p.hq, p.amount)), "비용 묶음마다 배부액 + 본사에 남긴 금액 = 원래 금액") + ok(sets.concat([A.after]).length > 0 && PRE.every((p) => same(E.allocate(p[2], price).op, 110)), "어떤 방법으로 나눠도 회사 영업이익은 110");
  }

  const M3 = [["actual", "실제 단일"], ["budget", "예산 단일"], ["dual", "이중"]];
  function step3() {
    const R = E.rates(act, cost), q = sum(act);
    $("t3").innerHTML = "<thead><tr><th>억원</th><th>계획</th><th>실제 단일</th><th>예산 단일</th><th>이중</th></tr></thead><tbody>" +
      BU.map((b, i) => "<tr>" + td(b + " (" + n0(E.LAB.plan[i]) + " → " + n0(act[i]) + "건)") + td(n2(R.plan[i])) + M3.map((m) => td(n2(R[m[0]].charge[i]))).join("") + "</tr>").join("") +
      '<tr class="sum">' + td("사업부에 청구한 금액") + td(n2(sum(R.plan))) + M3.map((m) => td(n2(sum(R[m[0]].charge)))).join("") + "</tr><tr>" + td("분석실에 남은 금액") + td(n2(0)) + M3.map((m) => td(n2(R[m[0]].left))).join("") + "</tr>" +
      '<tr class="sum">' + td("실제 원가") + td(n2(sum(R.plan))) + M3.map(() => td(n2(cost))).join("") + "</tr></tbody>";
    const H = 300, f = frame($("p3"), H, "계획 대비 배부액 차이", 480), svg = f.svg, W = f.W, pl = 112, pr = 46, pt = 34, pb = 8, C = [F.css("--neg"), F.css("--mark-muted"), F.css("--input")];
    const D = BU.map((_, i) => M3.map((m) => R[m[0]].charge[i] - R.plan[i])), all = [].concat.apply([0], D), lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), l0 = pl + 40, X = (v) => l0 + (v - lo) / ((hi - lo) || 1) * (W - l0 - pr), rh = (H - pt - pb) / 4;
    F.svgEl("line", { x1: X(0), x2: X(0), y1: pt - 4, y2: H - pb, stroke: F.css("--ink-2") }, svg);
    D.forEach((r, i) => {
      F.svgText(svg, pl - 8, pt + rh * (i + 0.5) + 4, BU[i], { "text-anchor": "end" });
      r.forEach((v, k) => { const y = pt + rh * i + 6 + k * ((rh - 12) / 3), h = (rh - 12) / 3 - 2; rect(svg, Math.min(X(0), X(v)), y, Math.abs(X(v) - X(0)), h, C[k]); F.svgText(svg, v >= -0.005 ? X(Math.max(0, v)) + 5 : X(v) - 5, y + h / 2 + 4, sg(v, 2), { "text-anchor": v >= -0.005 ? "start" : "end" }); });
    });
    legend(svg, 6, 14, [["실제 단일", C[0]], ["예산 단일", C[1]], ["이중", C[2]]]);
    const still = BU.map((b, i) => ({ b: b, i: i, d: D[i][0] })).filter((x) => act[x.i] === E.LAB.plan[x.i]).sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0];
    $("c3").textContent = q <= 0 ? "실제 건수를 넣어 주세요." : (still ? still.b + F.josa(still.b, "은", "는").slice(still.b.length) + " 계획대로 썼는데도 실제 단일 배부율에서는 " + n2(Math.abs(still.d)) + "억원을 " + (still.d >= 0 ? "더" : "덜") + " 냅니다. 이중 배부율에서는 차이가 0입니다. " : "") + "이중 배부율에서 분석실에 남는 " + n2(R.dual.left) + "억원은 분석실이 예산보다 " + (R.spend >= 0 ? "더" : "덜") + " 쓴 돈이라 분석실이 설명할 몫입니다.";
    $("id3").innerHTML = ok(M3.every((m) => same(sum(R[m[0]].charge) + R[m[0]].left, cost)), "청구한 금액 + 분석실에 남은 금액 = 실제 원가") + ok(same(R.budget.left, R.spend + R.idle), "예산 단일에서 남은 금액 " + n2(R.budget.left) + " = 더 쓴 돈 " + n2(R.spend) + " + 비워 둔 설비값 " + n2(R.idle));
  }

  function step4() {
    const x = E.exit(out, avoid == null ? null : E.POOLS.map((p) => p[2] === "hq" ? 0 : avoid)), op = 110, b = BU[out], rate = x.saved / x.charge, A = E.allocate();
    buttons($("x-seg"), BU.map((n, i) => [i, n]), (it) => it[0] === out, (it) => { out = it[0]; step4(); });
    if (document.activeElement !== $("x-av")) $("x-av").value = Math.round(rate * 100);
    $("x-note").textContent = avoid == null ? "비용마다 다른 비율을 쓴 평균입니다" : "모든 비용에 같은 비율을 썼습니다";
    $("k4").innerHTML = [["접으면 회사 이익 변화", sg(x.change), n0(op) + " → " + n1(op + x.change)], ["배부 후 이익", n1(x.after), "보고서에 찍히는 숫자"], ["함께 사라지는 이익", n1(x.lost), "통제가능이익"], ["접는 것이 나은 조건", x.need > 1 ? "없음" : F.num(x.need * 100, 0) + "% 이상", "배부액 가운데 줄어야 하는 비율"]]
      .map((k) => '<div class="kpi"><div class="label">' + k[0] + '</div><div class="v num">' + k[1] + '</div><div class="sub">' + k[2] + "</div></div>").join("");
    const steps = [["지금", op, 1], ["사라지는 이익", -x.lost], ["줄어드는 공통비", x.saved], ["접은 뒤", op + x.change, 1]], H = 250, f = frame($("p4"), H, "접은 뒤 회사 영업이익", 440), svg = f.svg, W = f.W, pt = 24, pb = 26, cw = W / 4;
    const lv = [0, op, op - x.lost, op + x.change], lo = Math.min.apply(null, lv), hi = Math.max.apply(null, lv), Y = (v) => pt + (hi - v) / (hi - lo) * (H - pt - pb - (lo < 0 ? 14 : 0));
    let run = 0;
    steps.forEach((s, i) => { const a = s[2] ? 0 : run, z = s[2] ? s[1] : run + s[1], top = Math.min(Y(a), Y(z)); rect(svg, cw * i + cw * 0.2, top, cw * 0.6, Math.abs(Y(a) - Y(z)), s[2] ? F.css("--ink-2") : s[1] < 0 ? F.css("--neg") : F.css("--pos")); F.svgText(svg, cw * (i + 0.5), top - 6, s[2] ? n1(s[1]) : sg(s[1]), { "text-anchor": "middle", style: "font-weight:700" }); F.svgText(svg, cw * (i + 0.5), H - 6, s[0], { "text-anchor": "middle" }); run = z; });
    F.svgEl("line", { x1: 0, x2: W, y1: Y(0), y2: Y(0), stroke: F.css("--ink-2") }, svg);
    $("c4").textContent = b + F.josa(b, "을", "를").slice(b.length) + " 접으면 회사 이익이 " + n1(Math.abs(x.change)) + "억원 " + (x.change < 0 ? "줄어듭니다" : "늘어납니다") + ". " + (x.after < 0 && x.change < 0 ? "배부 후 " + n1(-x.after) + "억원 적자인데도 그렇습니다. 배부액 " + n1(x.charge) + "억원 가운데 " + n1(x.charge - x.saved) + "억원이 남아 다른 사업부로 옮겨 가기 때문입니다." : x.change >= 0 ? "공통비가 이만큼 정말 줄어드는지부터 부서별로 확인해야 합니다." : "통제가능이익이 줄어드는 공통비보다 크기 때문입니다.");
    $("t4").innerHTML = "<thead><tr><th>비용 묶음</th><th>" + b + " 배부액</th><th>줄어드는 금액</th><th>남는 금액</th></tr></thead><tbody>" + A.pools.map((p, k) => p.hq ? "" : "<tr>" + td(p.pool) + td(n1(p.parts[out])) + td(n1(x.savedBy[k])) + td(n1(p.parts[out] - x.savedBy[k])) + "</tr>").join("") + '<tr class="sum">' + td("합계") + td(n1(x.charge)) + td(n1(x.saved)) + td(n1(x.charge - x.saved)) + "</tr></tbody>";
  }

  $("r-in").innerHTML = BU.map((b, i) => "<label>" + b + ' <input type="number" min="0" max="20000" step="100" data-i="' + i + '" value="' + act[i] + '">건</label>').join("") + '<label>실제 원가 <input type="number" min="0" max="200" step="0.1" id="r-cost" value="' + cost + '">억원</label><button type="button" class="btn sqlbtn" id="r-reset">처음 값</button>';
  $("r-in").querySelectorAll("input[data-i]").forEach((x) => x.addEventListener("input", () => { act[+x.dataset.i] = F.clamp(F.readNum(x, 0), 0, 20000); step3(); }));
  $("r-cost").addEventListener("input", () => { cost = F.clamp(F.readNum($("r-cost"), 0), 0, 200); step3(); });
  $("r-reset").addEventListener("click", () => { act = E.LAB.act.slice(); cost = E.LAB.cost; $("r-in").querySelectorAll("input[data-i]").forEach((x) => { x.value = act[+x.dataset.i]; }); $("r-cost").value = cost; step3(); });
  $("ic").addEventListener("input", () => { price = F.clamp(F.readNum($("ic"), E.IC.price), 400, 800); step1(); step2(); });
  $("x-av").addEventListener("input", () => { avoid = F.clamp(F.readNum($("x-av"), 0), 0, 100) / 100; step4(); });
  $("x-reset").addEventListener("click", () => { avoid = null; step4(); });
  function all() { step1(); step2(); step3(); step4(); }
  all(); F.onRedraw(all);
  if (window.SqlRun) window.SqlRun.mount(E);
})();
