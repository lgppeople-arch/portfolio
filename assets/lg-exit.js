/* 접을 사업과 지킬 사업 화면: 그림과 표를 assets/engines/lgexit.js(자료와 계산)로 그린다 */
(function () {
  "use strict";
  const F = window.Fin, L = window.LgExit;
  if (!F || !L || !document.getElementById("c-margin")) return;
  const $ = F.$, D = L.DATA, HALO = "paint-order: stroke; stroke: var(--surface); stroke-width: 4px";
  const eok = (v) => F.num(Math.round(v)) + "억원", jo = (v, d) => F.num(v / 1e4, d === undefined ? 2 : d), won = (v) => (v < 0 ? "−" : "") + F.num(Math.abs(v)) + "억원";
  const yNum = (y) => Number(y), yName = (y) => y === "2026" ? "2026년 1~9월" : y + "년";

  /* 연도 선 그림. series: [{n, c, pts: [[연도, 값]], label}] */
  function lines(id, label, series, o) {
    const H = o.H || 330, fr = F.plotFrame($(id), H, label), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), narrow = W < 560, pad = { l: 46, r: narrow ? 40 : 56, t: 18, b: 30 };
    const all = series.flatMap((s) => s.pts), x0 = Math.min.apply(null, all.map((p) => yNum(p[0]))), x1 = Math.max.apply(null, all.map((p) => yNum(p[0])));
    const X = (y) => pad.l + (yNum(y) - x0) / (x1 - x0) * (W - pad.l - pad.r), Y = (v) => pad.t + (o.hi - v) / (o.hi - o.lo) * (H - pad.t - pad.b);
    o.ticks.forEach((t) => { F.svgEl("line", { class: t === o.base ? "base" : "grid", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, pad.l - 6, Y(t) + 4, o.f(t, 0), { "text-anchor": "end" }); });
    for (let y = x0; y <= x1; y++) if (!narrow || (y - x0) % 3 === 0) F.svgText(svg, X(y), H - 9, narrow || W < 820 ? "’" + String(y).slice(2) : y, { "text-anchor": "middle", class: "lab" });
    series.forEach((s) => {
      F.svgEl("path", { class: "cline rv-line", d: s.pts.map((p, i) => (i ? "L" : "M") + X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1)).join(""), stroke: F.css(s.c) }, svg);
      const e = s.pts[s.pts.length - 1];
      F.svgEl("circle", { cx: X(e[0]), cy: Y(e[1]), r: 4, fill: F.css(s.c), stroke: F.css("--surface"), "stroke-width": 2 }, svg);
      F.svgText(svg, X(e[0]) + 7, Y(e[1]) + 4 + (s.dy || 0), o.f(e[1], 1), { class: "val", style: HALO });
    });
    (o.marks || []).forEach((m) => { F.svgEl("circle", { cx: X(m.y), cy: Y(m.v), r: 4, fill: F.css(m.c), stroke: F.css("--surface"), "stroke-width": 2 }, svg); F.svgText(svg, X(m.y) + (m.dx || 0), Y(m.v) + m.dy, m.t, { "text-anchor": "middle", class: "val", style: HALO }); });
    const w = (W - pad.l - pad.r) / (x1 - x0);
    for (let y = x0; y <= x1; y++) {
      const has = series.map((s) => [s, s.pts.find((p) => yNum(p[0]) === y)]).filter((q) => q[1]), h = F.svgEl("rect", { class: "hit", x: X(y) - w / 2, y: pad.t, width: w, height: H - pad.t - pad.b }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: yName(has[0][1][0]), rows: has.map((q) => [q[0].n, o.f(q[1][1], 1), F.css(q[0].c)]) }));
    }
  }
  const mg = (rows) => rows.map((r) => [r[0], L.margin(r)]), LG = L.lgSum();
  function drawMargin() {
    const mc = mg(D.mc);
    lines("c-margin", "네 사업의 영업이익률", [{ n: "LG TV", c: "--mark-muted", pts: mg(D.tv), dy: 12 }, { n: "삼성 TV·가전", c: "--input", pts: mg(D.ss) }, { n: "LG 가전", c: "--pos", pts: mg(D.ha), dy: -4 }, { n: "LG 휴대폰", c: "--neg", pts: mc, dy: 4 }],
      { H: 370, lo: -0.18, hi: 0.12, base: 0, ticks: [-0.15, -0.1, -0.05, 0, 0.05, 0.1], f: F.pct, marks: [{ y: 2010, v: mc[1][1], c: "--neg", t: F.pct(mc[1][1], 1), dy: 18 }, { y: 2016, v: mc[7][1], c: "--neg", t: F.pct(mc[7][1], 1), dy: 18 }] });
  }
  const drawSame = () => { const a = mg(LG), b = mg(D.ss); lines("c-same", "TV와 가전을 더한 영업이익률", [{ n: "삼성", c: "--input", pts: b }, { n: "LG", c: "--pos", pts: a }], { H: 310, lo: -0.02, hi: 0.1, base: 0, ticks: [-0.02, 0, 0.02, 0.04, 0.06, 0.08, 0.1], f: F.pct, marks: [{ y: 2025, v: a[13][1], c: "--pos", t: F.pct(a[13][1], 1), dy: 18, dx: -4 }, { y: 2025, v: b[13][1], c: "--input", t: F.pct(b[13][1], 1), dy: 18, dx: -4 }] }); };
  function drawHa() {
    const base = D.ha.find((r) => r[0] === 2020), rows = D.ha.filter((r) => r[0] >= 2015 && r[0] !== "2026"), ix = (k) => rows.map((r) => [r[0], r[k] / base[k] * 100]);
    lines("c-ha", "LG 가전의 매출, 자산, 이익", [{ n: "매출", c: "--mark-muted", pts: ix(1), dy: 4 }, { n: "부문 자산", c: "--input", pts: ix(3), dy: -4 }, { n: "영업이익", c: "--accent", pts: ix(2) }], { H: 310, lo: 30, hi: 180, base: 100, ticks: [40, 60, 80, 100, 120, 140, 160, 180], f: (v) => F.num(v) });
  }

  /* 손실 누계와 닫는 비용. 두 조절 칸이 막대와 두 선을 함께 움직인다 */
  function drawMeter() {
    const cost = Number($("i-c").value) * 1e4, u = Number($("i-u").value) / 100, def = $("i-c").value === "1.57" && $("i-u").value === "15.6", o = def ? {} : { cost: cost, avoid: 1 - u };
    $("v-c").textContent = def ? "1조 5,718억원" : F.num(cost / 1e4, 2) + "조원"; $("v-u").textContent = F.pct(u, 1);
    const a = L.meter(D.mc, o), b = L.meter(D.mc, Object.assign({ scale: true }, o)), rows = a.slice(1), H = 340, fr = F.plotFrame($("c-meter"), H, "손실 누계와 닫는 비용"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), narrow = W < 560, pad = { l: 40, r: 12, t: 18, b: 30 };
    const hi = 4.4e4, gw = (W - pad.l - pad.r) / rows.length, bw = Math.min(44, gw * 0.6), X = (i) => pad.l + gw * (i + 0.5), Y = (v) => pad.t + (hi - Math.min(hi, v)) / hi * (H - pad.t - pad.b);
    [0, 1, 2, 3, 4].forEach((t) => { F.svgEl("line", { class: t ? "grid" : "base", x1: pad.l, x2: W - pad.r, y1: Y(t * 1e4), y2: Y(t * 1e4) }, svg); F.svgText(svg, pad.l - 6, Y(t * 1e4) + 4, t, { "text-anchor": "end" }); });
    rows.forEach((r, i) => {
      if (r.cum) F.svgEl("path", { class: "rv-bar", d: F.barPath(X(i) - bw / 2, bw, Y(0), Y(r.cum), 3), fill: F.css(r.hit ? "--neg" : "--mark-muted") }, svg);
      F.svgText(svg, X(i), H - 9, narrow ? "’" + String(r.y).slice(2) : r.y, { "text-anchor": "middle", class: "lab" });
    });
    F.svgEl("path", { class: "cline", d: "M" + pad.l + " " + Y(a[0].limit) + "H" + (W - pad.r), stroke: F.css("--input") }, svg);
    F.svgEl("path", { class: "cline", d: b.slice(1).map((r, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(r.limit).toFixed(1)).join(""), stroke: F.css("--ink-2"), "stroke-dasharray": "6 5" }, svg);
    rows.forEach((r, i) => {
      F.svgText(svg, X(i), Y(r.cum) - 7, r.cum ? jo(r.cum, 1) : "흑자", { "text-anchor": "middle", class: r.cum ? "val" : "lab", style: HALO });
      const h = F.svgEl("rect", { class: "hit", x: X(i) - gw / 2, y: pad.t, width: gw, height: H - pad.t - pad.b }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: r.y + "년", rows: [["그해 영업이익", won(r.op)], ["손실 누계", eok(r.cum)], ["닫는 비용", eok(r.limit), F.css("--input")], ["매출만큼 늘린 비용", eok(b[i + 1].limit), F.css("--ink-2")]] }));
    });
    const ko = (v) => { const e = Math.round(Math.abs(v)), t = Math.floor(e / 1e4), q = e % 1e4; return (t ? t + "조" : "") + (q || !t ? (t ? " " : "") + F.num(q) + "억" : "") + "원"; };
    const act = (y, sc) => { if (y === null) return "2020년까지 한도에 닿지 않습니다."; if (y === 2020) return "2020년 말에 닫습니다. 실제로 결정한 때와 같습니다."; const v = L.saving(y, Object.assign({ scale: sc }, o)); return y + "년 말에 닫습니다. 실제 결정보다 " + (2020 - y) + "년 빠르고, 그 뒤의 손실에서 더 드는 닫는 비용을 빼면 " + ko(v) + (v < 0 ? "을 더 씁니다." : "을 아낍니다."); };
    $("meter-note").textContent = "닫는 비용이 늘 같다면 " + act(L.firstHit(a), false) + " 사업이 컸던 해에는 닫는 비용도 컸다고 보면 " + act(L.firstHit(b), true);
  }

  /* 가로 막대(음수 가능) */
  function hbars(id, label, rows, fmt) {
    const rowH = 44, H = rowH * rows.length + 8, fr = F.plotFrame($(id), H, label), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), l = W < 520 ? 112 : 190, lo = Math.min.apply(null, rows.map((r) => r.v).concat([0])), hi = Math.max.apply(null, rows.map((r) => (r.from || 0) + r.v).concat([0])), pl = lo < 0 ? 56 : 0;
    const X = (v) => l + pl + (v - lo) / (hi - lo) * (W - l - pl - 70);
    F.svgEl("line", { class: "base", x1: X(0), x2: X(0), y1: 2, y2: H - 4 }, svg);
    rows.forEach((r, i) => {
      const y = 4 + rowH * i, s = r.from || 0, a = X(Math.min(s, s + r.v)), b = X(Math.max(s, s + r.v));
      F.svgText(svg, l - 10, y + (r.s ? 17 : 24), r.l, { "text-anchor": "end", class: "lab", "font-weight": 700 });
      if (r.s) F.svgText(svg, l - 10, y + 32, r.s, { "text-anchor": "end", class: "lab" });
      F.svgEl("rect", { class: "rv-bar", x: a, y: y + 8, width: Math.max(2, b - a), height: 22, rx: 3, fill: F.css(r.c) }, svg);
      F.svgText(svg, r.v < 0 ? a - 7 : b + 7, y + 24, fmt(r.v), { class: "val", "text-anchor": r.v < 0 ? "end" : "start" });
      const h = F.svgEl("rect", { class: "hit", x: 0, y: y, width: W, height: rowH - 4 }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: r.l, rows: r.tip }));
    });
  }
  const R = D.restate[2020], gone = R.after - R.before, left = -R.mc - gone;
  const drawLeave = () => hbars("c-leave", "2020년 휴대폰 손실이 간 곳", [
    { l: "휴대폰 부문의 손실", v: -R.mc, c: "--neg", tip: [["2020년 사업보고서", eok(-R.mc)]] },
    { l: "접어서 사라진 손실", v: gone, c: "--pos", tip: [["휴대폰 포함 전사 이익", eok(R.before)], ["휴대폰을 뺀 전사 이익", eok(R.after)]] },
    { l: "다른 부문에 남은 비용", from: gone, v: left, c: "--accent", tip: [["손실 가운데 비율", F.pct(left / -R.mc, 1)]] },
    { l: "그 가운데 가전의 몫", from: gone, v: R.ha[0] - R.ha[1], c: "--accent", tip: [["다시 쓰기 전 가전 이익", eok(R.ha[0])], ["다시 쓴 가전 이익", eok(R.ha[1])]] }], (v) => F.num(v));
  const tvLoss = L.margin(D.tv.find((r) => r[0] === 2025));
  const drawSplit = () => hbars("c-split", "TV 이익률 가정에 따른 가전 이익률", [tvLoss, -0.02, 0, 0.02, 0.04].map((m) => { const q = L.impliedRest(2025, m); return { l: "TV " + F.pct(m, 1), s: m === tvLoss ? "LG TV와 같다면" : null, v: q.margin, c: q.margin < 0 ? "--neg" : "--pos", tip: [["TV 이익(가정)", won(Math.round(D.ssTv[2025] * m))], ["가전 쪽 이익", won(Math.round(q.op))]] }; }), (v) => F.pct(v, 1));

  function table(id, head, rows, cls) {
    const t = $(id), cell = (c, i) => F.el(i ? "td" : "th", { scope: i ? null : "row", class: i ? cls || (/^−/.test(c) ? "neg" : null) : null, text: c }); t.textContent = "";
    t.appendChild(F.el("thead", {}, [F.el("tr", {}, head.map((h, i) => F.el("th", { class: i && !cls ? null : "txt", scope: "col", text: h })))]));
    t.appendChild(F.el("tbody", {}, rows.map((r) => F.el("tr", {}, r.map(cell)))));
  }
  function tables() {
    const n = (v) => v === undefined ? "–" : (v < 0 ? "−" : "") + F.num(Math.abs(v));
    table("t-mc", ["LG 휴대폰(억원)", "매출", "영업이익", "영업이익률", "부문 자산", "부문 부채", "점유율"], D.mc.map((r) => [r[0] + "년", n(r[1]), n(r[2]), F.pct(L.margin(r), 1), n(r[3]), n(r[4]), D.share[r[0]] === undefined ? "–" : F.num(D.share[r[0]], 1) + "%"]));
    const g = (loss, y, rows) => F.pct(L.gauge(loss, rows.find((r) => r[0] === y)[1]), 0);
    table("t-now", ["사업", "지금 상태", "손실 계량기", "나의 결정", "결정을 바꿀 조건"], [
      ["LG 가전", "17년 동안 연간 적자 없음. 자산 대비 이익은 5년 새 절반", "0%", "계속한다. 다만 새 투자는 자산 대비 이익이 8%를 넘는 계획만 받는다", "한 해라도 적자가 나면 계량기를 켠다"],
      ["LG TV", "2025년 7,509억원 적자, 2026년 1~9월 7,379억원 흑자", "2025년 말 " + g(7509, 2025, D.tv) + ", 올해 흑자로 끝나면 0%", "계속한다. 되살아난 이유가 일회성인지 분기마다 확인한다", "2027년에 다시 적자면 한도를 정해 센다"],
      ["삼성 TV·가전", "2025년 약 2,000억원 적자, 2026년 1~9월은 거의 0", "약 " + g(2100, 2025, D.ss), "사업은 계속하고, 제품·지역별로 손익과 함께 사라질 비용을 따로 낸 뒤 가려서 접는다", "제품별 계량기가 100%에 닿은 것부터 접는다"]], "txt");
    table("t-ask", ["적어 둘 것", "왜", "LG 휴대폰에서는"], [
      ["1. 지금 닫으면 드는 돈", "한도가 되는 숫자입니다", "세전 1조 5,718억원(2021년)"],
      ["2. 접어도 남는 비용", "이만큼은 좋아지지 않습니다", "손실의 16%"],
      ["3. 되돌릴 구체적 계기와 날짜", "\"내년에는 나아진다\"를 검증할 수 있게 합니다", "공개된 자료로는 알 수 없음"],
      ["4. 한도에 닿으면 누가 결정하나", "처음 투자를 정한 사람과 다른 사람이어야 합니다", "이사회 결정(2021년 4월 5일)"],
      ["5. 줄이면서 버틸 때 닫는 비용이 얼마나 주나", "줄이는 동안의 손실과 견줍니다", "부문 자산 5조 4,420억원(2017년)에서 3조 5,021억원(2020년)으로"]], "txt");
    table("t-theory", ["이론", "주장과 근거", "이 숫자로 보면", "그래서 관리에서는"], [
      ["몰입 상승", "이미 쓴 돈과 처음 결정한 책임 때문에 계속 투자한다(슬리스먼 외 2012, 학술 메타분석, 표본 166개). 매몰비용과의 상관은 0.24로 크지 않다", "늦었다는 사실은 보이지만 이유는 보이지 않습니다. 매출이 줄고 부문 자산도 줄였으므로 무턱대고 더 쏟아부은 모습은 아닙니다", "이유를 다투기보다 첫해에 한도를 적어 둡니다"],
      ["흑자로 돌아올 확률", "적자 사업이 3년 안에 뚜렷이 성장하거나 흑자가 될 확률은 35%가 안 된다(매킨지 2006, 컨설팅 기고, 미국 1993~2004년, 표본 수 비공개)", "휴대폰은 2010~2011년 적자 뒤 이듬해 흑자가 됐습니다. 드문 쪽에 들었지만 2년 뒤 이익률도 1%를 넘지 못했습니다", "흑자로 돌아왔다고 끝내지 않고 이익률을 함께 봅니다"],
      ["기다림의 값", "불확실하면 적자를 보면서도 기다리는 편이 합리적일 수 있다(딕싯 1989, 학술 논문)", "출렁임만 보면 기다릴 만했고, 추세를 보면 2016년에 닫는 편이 나았습니다(Expert E2)", "기다리자는 쪽이 추세가 바뀐다는 근거를 냅니다"],
      ["스키 대여 문제", "언제 끝날지 모르는 지출은 누계가 사는 값과 같아질 때 사면 최악이 두 배를 넘지 않는다(칼린 외 1988, 컴퓨터과학 논문)", "2010~2011년은 견디고 2017년에 끊습니다", "이 리포트의 한도 규칙으로 씁니다"]], "txt");
  }
  function checkList() {
    const ul = $("checks-list");
    window.Checks.run({ Fin: F, LgExit: L }).filter((r) => r.group === "철수와 유지").forEach((r) => ul.appendChild(F.el("li", { class: r.ok ? "" : "bad", text: r.name + (r.detail ? " — " + r.detail : "") })));
    const p = $("src-list"), link = (s) => p.appendChild(F.el("a", { href: s[1], text: s[0] })); p.textContent = "자료: ";
    D.sources.forEach((s, i) => { if (i) p.appendChild(document.createTextNode(", ")); link(s); });
    p.appendChild(document.createTextNode(". 연구: "));
    D.studies.forEach((s, i) => { if (i) p.appendChild(document.createTextNode(", ")); link(s); });
    p.appendChild(document.createTextNode(". 공개 자료로 만든 분석 연습이며 투자 권유가 아니고, 제가 다니거나 다닌 회사의 자료나 견해와 관계없습니다."));
  }
  function render() { drawMargin(); drawMeter(); drawLeave(); drawSame(); drawSplit(); drawHa(); }
  tables(); checkList(); render(); F.onRedraw(render);
  ["i-c", "i-u"].forEach((id) => $(id).addEventListener("input", drawMeter));
  window.Report.heroFig(document.querySelector(".rpt-hero"), { type: "bars", title: "LG 휴대폰의 영업이익", unit: "천억원. 2017년 말에 손실 누계가 닫는 비용을 넘음", dec: 1,
    data: D.mc.filter((r) => r[0] >= 2010).map((r) => ({ l: "’" + String(r[0]).slice(2), v: r[2] / 1e3 })) });
  window.Report.toc("#toc", ".rpt-body > section");
  window.Report.reveal("[data-rv]");
})();
