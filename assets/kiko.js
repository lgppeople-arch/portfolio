/* 2008년 키코 화면: 그림과 표를 assets/engines/kiko.js(자료와 계산)로 그린다 */
(function () {
  "use strict";
  const F = window.Fin, C = window.Kiko;
  if (!F || !C || !document.getElementById("c-pay")) return;
  const $ = F.$, D = C.DATA, A = D.simm, T = D.tae, HALO = "paint-order: stroke; stroke: var(--surface); stroke-width: 4px";
  const fx = (v, d) => (v < 0 ? "−" : "") + F.num(Math.abs(v), d || 0), eok = (v, d) => fx(v, d) + "억원", p0 = (v) => F.pct(v, 0), won = (v) => F.num(Math.round(v)) + "원";
  const avg = (y) => { const r = C.FX.filter((x) => x.m.slice(0, 4) === String(y)); return r.reduce((a, x) => a + x.avg, 0) / r.length; };
  const mon = (exp, y) => exp / avg(y) * 100 / 12;                               /* 연간 억원 → 월 백만 달러 */
  const BOOK = C.book(A.deals, "2008-01", "2010-12"), LEG_S = C.remaining(A.deals, "2008-12"), LEG_T = C.taeLegs(T), KS = C.killRate(LEG_S, A.eq[1]), KT = C.killRate(LEG_T, T.eq[1]);
  const taeMon = T.kiko.usd * 2 / T.kiko.months + T.pivot.usd * 2 / T.pivot.months, taeUsd = mon(T.exp[2] - T.mat * T.matUsd, 2008);

  /* 선 그림: series [{ n, c, dash, pts: [[x, y]], end }], 가로가 환율 */
  function curves(id, label, series, o) {
    const H = o.H || 330, fr = F.plotFrame($(id), H, label), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), narrow = W < 560, pad = { l: 46, r: narrow ? 14 : 24, t: 22, b: 34 };
    const X = (v) => pad.l + (v - o.x0) / (o.x1 - o.x0) * (W - pad.l - pad.r), ticks = F.niceTicks(o.y0, o.y1, 5).ticks, lo = ticks[0], hi = ticks[ticks.length - 1], Y = (v) => pad.t + (hi - v) / (hi - lo) * (H - pad.t - pad.b);
    ticks.forEach((t) => { F.svgEl("line", { class: t ? "grid" : "base", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, pad.l - 6, Y(t) + 4, F.num(t), { "text-anchor": "end" }); });
    o.xt.filter((t, i) => !narrow || i % 2 === 0).forEach((t) => F.svgText(svg, X(t), H - 12, won(t), { "text-anchor": "middle", class: "lab" }));
    (o.vl || []).forEach((v) => { F.svgEl("line", { class: "ref", x1: X(v[0]), x2: X(v[0]), y1: pad.t, y2: H - pad.b }, svg); if (!narrow || v[2]) F.svgText(svg, X(v[0]) + (v[3] ? -5 : 5), pad.t + (v[4] || 10), v[1], { "text-anchor": v[3] ? "end" : "start", class: "lab", style: HALO }); });
    if (o.hl != null) F.svgEl("line", { class: "ref", x1: pad.l, x2: W - pad.r, y1: Y(o.hl), y2: Y(o.hl) }, svg);
    series.forEach((s) => {
      let d = ""; s.pts.forEach((p, i) => { d += (i && !p[2] ? "L" : "M") + X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1); });
      F.svgEl("path", { class: "cline rv-line", d: d, stroke: F.css(s.c), "stroke-dasharray": s.dash || null }, svg);
      (s.dots || []).forEach((q) => { F.svgEl("circle", { cx: X(q[0]), cy: Y(q[1]), r: 5, fill: F.css(s.c), stroke: F.css("--surface"), "stroke-width": 2 }, svg); F.svgText(svg, X(q[0]) + (q[3] || 0), Y(q[1]) + (q[4] || -10), q[2], { "text-anchor": q[5] || "middle", class: "val", style: HALO }); });
    });
    const n = o.hit.length, w = (W - pad.l - pad.r) / n;
    o.hit.forEach((x, i) => { const h = F.svgEl("rect", { class: "hit", x: pad.l + w * i, y: pad.t, width: w, height: H - pad.t - pad.b }, svg); F.wireHit(h, fr.plot, tip, () => ({ title: "환율 " + won(x), rows: series.map((s) => [s.n, o.fmt(s.f(x)), F.css(s.c)]) })); });
  }

  const E = D.example, SPOT = D.deal.spot;
  const kik = (put) => (S) => C.eok(1, S) + C.payoff({ K: E.K, KO: E.KO, KI: E.KI, put: put, lev: E.lev }, { lo: S, hi: S, end: S });
  function seq(f, a, b) { const p = [], cut = [E.KO, E.KI]; for (let x = a; x <= b; x += 2) { const j = cut.some((c) => x - 2 <= c && x > c && Math.abs(f(x) - f(x - 2)) > 0.05); p.push([x, f(x), j]); } return p; }
  function drawPay() {
    const none = (S) => C.eok(1, S), fwd = () => C.eok(1, SPOT), one = kik(0.5), two = kik(1), a = 850, b = 1500, peak = 1468;
    const S = [{ n: "헤지 안 함", c: "--ink-2", dash: "4 4", f: none }, { n: "선물환", c: "--mark-muted", f: fwd }, { n: "키코, 팔 의무 = 수출", c: "--input", f: one }, { n: "키코, 팔 의무 = 수출의 두 배", c: "--accent", f: two }];
    S.forEach((s) => { s.pts = seq(s.f, a, b); });
    S[0].dots = [[peak, none(peak), F.num(none(peak), 1), -8, -8, "end"]]; S[2].dots = [[peak, one(peak), F.num(one(peak), 1), 0, -11]]; S[3].dots = [[peak, two(peak), F.num(two(peak), 1), -8, 19, "end"]];
    curves("c-pay", "환율에 따라 한 달에 손에 쥐는 돈", S, { x0: a, x1: b, y0: 0, y1: 15, xt: [900, 1000, 1100, 1200, 1300, 1400, 1500], vl: [[E.KO, "녹아웃 900", 0, 1], [E.KI, "녹인 960"], [peak, "2008년 11월 말 1,468원", 1, 1, 262]], hit: Array.from({ length: 26 }, (_, i) => 862.5 + 25 * i), fmt: (v) => eok(v, 1) });
  }

  function drawSim() {
    const c = Number($("i-c").value) / 100, d = Number($("i-d").value) / 100, path = $("i-p").value, r = C.simulate({ usd: 1, cover: c, drop: d, path: path }), got = r.got;
    $("v-c").textContent = p0(c); $("v-d").textContent = p0(d);
    let fm = 0, fr0 = 0; r.list.forEach((x) => { if (x.end > SPOT) { const s = C.split(1, got, x.end - SPOT); fm += s.missed; fr0 += s.real; } });
    const rows = [["헤지 안 함", r.S.none, 0, 0], ["선물환으로 전액", r.S.fwd, fm, fr0], ["풋옵션을 삼", r.S.put, 0, 0], ["키코", r.S.kiko, r.k.missed, r.k.real]];
    const rowH = 46, H = rowH * 4 + 30, fr = F.plotFrame($("c-sim"), H, "열두 달 동안 손에 쥔 돈"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), l = W < 520 ? 96 : 130, max = Math.max(r.S.none, r.plan, 1) * 1.03, X = (v) => l + v / max * (W - l - 12);
    rows.forEach((q, i) => {
      const y = 22 + rowH * i, v = Math.max(q[1], 0), bar = (a, b, k) => { if (b - a > 0.05) F.svgEl("rect", { x: X(a), y: y + 6, width: X(b) - X(a), height: 28, fill: F.css(k) }, svg); };
      F.svgText(svg, l - 8, y + 25, q[0], { "text-anchor": "end", class: "lab", "font-weight": 700 });
      const top = v + q[2] + q[3];
      bar(0, v, i === 3 ? "--accent" : "--input"); bar(v, v + q[3], "--neg"); bar(v + q[3], top, "--rule");
      F.svgText(svg, X(v) - 8, y + 25, F.num(q[1], 1), { "text-anchor": "end", fill: F.css("--surface"), "font-weight": 700, style: "fill: var(--surface); font-size: 13px" });
      const lab = (a, b, t, dark) => { if (X(b) - X(a) > 34) F.svgText(svg, (X(a) + X(b)) / 2, y + 25, t, { "text-anchor": "middle", style: "font-size: 12px; fill: var(" + (dark ? "--surface" : "--ink-2") + ")" }); };
      lab(v, v + q[3], F.num(q[3], 1), 1); lab(v + q[3], top, F.num(q[2], 1));
      const h = F.svgEl("rect", { class: "hit", x: 0, y: y, width: W, height: rowH }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: q[0], rows: [["손에 쥔 돈", eok(q[1], 1)], ["놓친 이익", eok(q[2], 1)], ["진짜 손실", eok(q[3], 1)], ["921원으로 계산한 수입", eok(r.plan, 1)]] }));
    });
    F.svgEl("line", { class: "ref", x1: X(r.plan), x2: X(r.plan), y1: 18, y2: H - 8, style: "stroke: var(--ink); stroke-width: 1.5" }, svg);
    F.svgText(svg, X(r.plan), 13, "921원으로 계산한 수입 " + F.num(r.plan, 1), { "text-anchor": X(r.plan) > W * 0.7 ? "end" : "middle", class: "lab" });
    const base = c === 2 && !d && path === "y2008", gap = r.S.kiko - r.plan;
    $("sim-say").textContent = path === "fall" ? "환율이 내린 해에 키코는 줄어든 수입 " + eok(r.plan - r.S.none, 1) + " 가운데 " + eok(r.k.gain, 1) + "만 막고 석 달째에 사라집니다. 선물환은 전부 막습니다."
      : (base ? "처음 조건에서는 " : "이 조건에서는 ") + "키코로 진짜 손실 " + eok(r.k.real, 1) + "이 생겨 921원으로 계산한 수입보다 " + eok(Math.abs(gap), 1) + (gap < 0 ? " 적습니다." : " 많습니다.") + (base ? " 선물환은 계획과 같고, 값을 치른 풋옵션은 오른 환율을 거의 다 가져갑니다." : "");
    $("sim-note").textContent = "팔 의무는 한 달 " + F.num(r.call * 100) + "만 달러, 실제 수출은 " + F.num(got * 100) + "만 달러입니다. 풋옵션에 치른 값은 열두 달에 " + eok(r.prem, 1) + "입니다. 기준에 닿았는지는 그달의 일별 최저·최고 환율로 봤습니다.";
    const m = (v) => ({ t: fx(v, 1), c: v < -0.05 ? "neg" : "" });
    table("t-sim", ["억원"].concat(r.list.map((x) => Number(x.m.slice(5)) + "월")), [["월말 환율(원)"].concat(r.list.map((x) => F.num(Math.round(x.end)))), ["키코 손익"].concat(r.list.map((x) => m(x.kiko))), ["손에 쥔 돈"].concat(r.list.map((x) => m(x.net)))]);
  }

  function drawOver() {
    const S = D.cases, rows = []; S.forEach((c) => { rows.push({ g: c.n, s: c.basis + " " + F.num(c.usd * 100) + "만 달러" }); c.steps.forEach((s, i) => rows.push({ l: s[0], d: s[1], v: s[2] / (c.id === "2012다13637" && i ? 4.772631 : c.usd), q: s[2] })); if (c.buyer) rows.push({ l: "가장 큰 거래처를 잃으면", d: "계산", v: c.steps[0][2] / (c.usd * 0.35), q: c.steps[0][2] }); });
    const rowH = 30, H = rowH * rows.length + 26, fr = F.plotFrame($("c-over"), H, "팔아야 할 달러를 버는 달러로 나눈 비율"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), narrow = W < 560, l = narrow ? 150 : 230, X = (v) => l + v / 2.6 * (W - l - 30);
    F.svgEl("line", { class: "ref", x1: X(1), x2: X(1), y1: 16, y2: H - 6, style: "stroke: var(--ink)" }, svg); F.svgText(svg, X(1), 11, "100%", { "text-anchor": "middle", class: "lab" });
    rows.forEach((r, i) => {
      const y = 18 + rowH * i;
      if (r.g) { F.svgText(svg, 0, y + 21, r.g + (narrow ? "" : ", " + r.s), { class: "lab", "font-weight": 700, style: HALO }); return; }
      F.svgText(svg, l - 8, y + 19, r.l + (narrow ? "" : " (" + r.d + ")"), { "text-anchor": "end", class: "lab" });
      F.svgEl("rect", { class: "rv-bar", x: l, y: y + 5, width: X(r.v) - l, height: 20, rx: 3, fill: F.css(r.v > 1 ? "--accent" : "--input"), "fill-opacity": r.d === "계산" ? 0.55 : 1 }, svg);
      F.svgText(svg, X(r.v) + 6, y + 20, p0(r.v), { class: "val", style: HALO });
      const h = F.svgEl("rect", { class: "hit", x: 0, y: y, width: W, height: rowH }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: r.l, rows: [["팔아야 할 달러(1년)", F.num(r.q * 100) + "만 달러"], ["버는 달러 대비", p0(r.v)]] }));
    });
  }

  function drawBook() {
    const H = 310, fr = F.plotFrame($("c-book"), H, "심텍이 달마다 팔아야 할 달러"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), pad = { l: 38, r: 10, t: 22, b: 32 }, n = BOOK.length, gw = (W - pad.l - pad.r) / n, Y = (v) => pad.t + (40 - v) / 40 * (H - pad.t - pad.b);
    [0, 10, 20, 30, 40].forEach((t) => { F.svgEl("line", { class: t ? "grid" : "base", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, pad.l - 6, Y(t) + 4, t, { "text-anchor": "end" }); });
    BOOK.forEach((b, i) => {
      const x = pad.l + gw * i;
      F.svgEl("path", { class: "rv-bar", d: F.barPath(x + gw * 0.12, gw * 0.76, Y(0), Y(b.call), 2), fill: F.css("--accent") }, svg);
      if (i % 12 === 0) F.svgText(svg, x + gw * 6, H - 9, b.m.slice(0, 4) + "년", { "text-anchor": "middle", class: "lab" });
      if (i === 1 || i === 16) F.svgText(svg, x + gw / 2, Y(b.call) - (i === 16 ? 12 : 6), b.call, { "text-anchor": "middle", class: "val", style: HALO });
      const h = F.svgEl("rect", { class: "hit", x: x, y: 0, width: gw, height: H }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: b.m.replace("-", "년 ") + "월", rows: [["팔아야 할 달러", b.call + "백만 달러"], ["평균 행사환율", won(b.k)], ["월평균 환율로 정산하면", eok(b.avg)]] }));
    });
    [[2008, A.exp[2]], [2009, A.exp[3]]].forEach((q, i) => { const v = mon(q[1], q[0]), x = pad.l + gw * 12 * i; F.svgEl("line", { x1: x + 2, x2: x + gw * 12 - 2, y1: Y(v), y2: Y(v), stroke: F.css("--ink-2"), "stroke-width": 2.5 }, svg); F.svgText(svg, x + gw * (i ? 9.5 : 5), Y(v) - 7, "수출 " + F.num(v, 1), { "text-anchor": "middle", class: "val", style: HALO }); });
  }

  const DER = [17.4, -2172.6, 219.2];                                            /* 파생상품 거래·평가손익의 합(손익계산서, 2007~2009) */
  function drawSimm() {
    const G = [1, 2, 3].map((i) => ({ l: A.years[i] + "년", v: [A.op[i], DER[i - 1], A.eq[i]] })), K = ["--mark-muted", "--accent", "--input"], N = ["영업이익", "파생상품 손익", "연말 자기자본"];
    const H = 320, fr = F.plotFrame($("c-simm"), H, "심텍의 영업이익, 파생상품 손익, 자기자본"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), narrow = W < 560, pad = { l: narrow ? 8 : 56, r: 8, t: 22, b: 30 }, lo = -2500, hi = 1500, Y = (v) => pad.t + (hi - v) / (hi - lo) * (H - pad.t - pad.b), gw = (W - pad.l - pad.r) / 3, bw = Math.min(58, gw * 0.27);
    [-2000, -1000, 0, 1000].forEach((t) => { F.svgEl("line", { class: t ? "grid" : "base", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); if (!narrow) F.svgText(svg, pad.l - 6, Y(t) + 4, fx(t), { "text-anchor": "end" }); });
    G.forEach((g, i) => {
      const cx = pad.l + gw * (i + 0.5);
      g.v.forEach((v, k) => { const x = cx + (k - 1.5) * (bw + 3), y = Y(v); F.svgEl("path", { class: "rv-bar", d: F.barPath(x, bw, Y(0), y, 3), fill: F.css(K[k]) }, svg); F.svgText(svg, x + bw / 2, v < 0 ? y + 14 : y - 6, fx(v), { "text-anchor": "middle", class: "val", style: HALO }); });
      F.svgText(svg, cx, H - 8, g.l, { "text-anchor": "middle", class: "lab", "font-weight": 700 });
      const h = F.svgEl("rect", { class: "hit", x: cx - gw / 2, y: 0, width: gw, height: H }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: g.l, rows: g.v.map((v, k) => [N[k], eok(v), F.css(K[k])]) }));
    });
  }

  function drawTwo() {
    const mk = (legs, eq) => (S) => C.lossAt(legs, S) / eq, s = mk(LEG_S, A.eq[1]), t = mk(LEG_T, T.eq[1]), pts = (f) => Array.from({ length: 81 }, (_, i) => [900 + 5 * i, f(900 + 5 * i)]), R = A.rate08;
    curves("c-two", "환율에 따른 평가손실을 자기자본으로 나눈 값", [
      { n: "심텍", c: "--input", f: s, pts: pts(s), dots: [[R, s(R), F.num(s(R), 1) + "배", -4, -11, "end"]] },
      { n: "태산엘시디", c: "--accent", f: t, pts: pts(t), dots: [[R, t(R), F.num(t(R), 1) + "배", -10, -4, "end"]] }
    ], { x0: 900, x1: 1300, y0: 0, y1: 12, xt: [900, 950, 1000, 1050, 1100, 1150, 1200, 1250, 1300], hl: 1, vl: [[KT, "태산 " + won(KT), 1, 0, 10], [KS, "심텍 " + won(KS), 1, 0, 10], [R, "2008년 말", 0, 0, -8]], hit: Array.from({ length: 20 }, (_, i) => 910 + 20 * i), fmt: (v) => F.num(v, 1) + "배" });
  }

  function table(id, head, rows, txt) {
    const t = $(id); t.textContent = "";
    const cell = (c, i) => { const o = c && typeof c === "object" ? c : { t: c }; return F.el(i ? "td" : "th", { scope: i ? null : "row", class: [i && txt ? "txt" : "", o.c || ""].join(" ").trim() || null, text: o.t }); };
    t.appendChild(F.el("thead", {}, [F.el("tr", {}, head.map((h, i) => F.el("th", { class: i && !txt ? null : "txt", scope: "col", text: h })))]));
    t.appendChild(F.el("tbody", {}, rows.map((r) => F.el("tr", {}, r.map(cell)))));
  }
  function tables() {
    const y9 = BOOK.filter((b) => b.m.slice(0, 4) === "2009").reduce((a, b) => a + b.avg, 0), l8 = C.lossAt(LEG_S, A.rate08), df = (a, b) => (a > b ? "+" : "−") + F.pct(Math.abs(a / b - 1), 0);
    table("t-fit", ["억원", "계약 조건으로 계산", "회사가 공시", "차이"], [["2008년 말 남은 계약의 손실", F.num(Math.round(l8)), F.num(A.fair, 0), df(l8, A.fair)], ["2009년에 파생상품으로 나간 돈", F.num(Math.round(y9)), F.num(A.cash09.out, 0), df(y9, A.cash09.out)]]);
    const sum = LEG_S.reduce((a, x) => a + x[1], 0), pk = Math.max.apply(null, BOOK.map((b) => b.call)), e9 = mon(A.exp[3], 2009), lt = C.lossAt(LEG_T, A.rate08);
    table("t-two", ["", "심텍", "태산엘시디"], [
      ["한 달에 팔 의무(백만 달러)", F.num(pk, 0) + " (2009년 최대)", F.num(taeMon, 1) + " (2008년 말 평균)"], ["월평균 수출(백만 달러)", F.num(e9, 1) + " (2009년)", F.num(mon(T.exp[2], 2008), 1) + " (2008년)"],
      ["팔 의무 ÷ 수출", p0(pk / e9), { t: p0(taeMon / mon(T.exp[2], 2008)) + ", 달러 원재료를 빼면 " + p0(taeMon / taeUsd), c: "neg" }],
      ["2008년 영업이익률", F.pct(A.op[2] / 4150.1, 1), F.pct(T.op[2] / T.rev[2], 1)], ["2007년 말 자기자본", eok(A.eq[1]), eok(T.eq[1])], ["환율 100원이 오를 때 손실 ÷ 자기자본", p0(sum / A.eq[1]), { t: p0((LEG_T[0][1] + LEG_T[1][1]) / T.eq[1]), c: "neg" }],
      ["자본이 사라지는 환율", won(KS), { t: won(KT), c: "neg" }], ["2008년 말 자기자본", { t: eok(A.eq[2]), c: "neg" }, { t: eok(T.eq[2]), c: "neg" }], ["그 뒤", "2009년 말 자기자본 140억원", "2008년 9월 회생절차 신청, 2009년 2월 출자전환 약정"]]);
    table("t-rule", ["무엇을", "어떻게", "멈추는 기준의 예"], [
      ["1. 합계", "모든 은행, 모든 상품의 콜옵션 계약금액을 달마다 더해 달러 순수입(달러로 나가는 원가를 뺀 돈)과 견줍니다", "어느 달이든 100%를 넘으면 새 계약을 맺지 않습니다"],
      ["2. 수출이 줄 때", "가장 큰 거래처를 잃은 달러 순수입으로 1번을 다시 계산합니다", "그래도 100% 안이어야 합니다. 거래처 비중이 30%면 한도는 70%입니다"],
      ["3. 위기 환율", "남은 계약의 손실이 자기자본을 모두 없애는 환율을 구합니다", "1997년처럼 환율이 85% 올라도 손실이 자기자본의 절반 안이어야 합니다"],
      ["4. 판 옵션", "공짜로 보이는 계약에서 회사가 무엇을 팔았는지 한 줄로 적습니다", "보호하는 금액보다 큰 옵션은 팔지 않습니다. 필요하면 값을 내고 풋옵션을 삽니다"],
      ["5. 보고", "재무 담당이 아닌 사람이 1~3번을 다시 계산하고, 은행에도 다른 은행 계약을 알립니다", "새 계약마다, 그리고 매달 이사회나 대표에게 숫자 세 개를 올립니다"]], 1);
    const ok = (t) => ({ t: "통과, " + t, c: "good" }), no = (t) => ({ t: "걸림, " + t, c: "neg" }), nil = "자료 없음";
    table("t-apply", ["", "1번 합계", "2번 수출이 줄 때(30% 감소)", "3번 자본이 사라지는 환율"], [
      ["의료기기 회사, 첫 은행까지", ok("96%"), no(p0(12 / 12.5005 / 0.7)), nil], ["의료기기 회사, 두 번째 은행 뒤", no("192%"), no(p0(24 / 12.5005 / 0.7)), nil], ["두 번 권유받은 회사, 첫 계약", no("115%"), no(p0(5.5 / 4.767065 / 0.7)), nil],
      ["의류 회사", ok("83%"), no("거래처 65%를 잃으면 236%"), nil], ["심텍, 2009년 4월", no(p0(pk / e9)), no(p0(pk / e9 / 0.7)), no(won(KS))], ["태산엘시디, 2008년 말", no(p0(taeMon / taeUsd)), no(p0(taeMon / taeUsd / 0.7)), no(won(KT))]], 1);
    table("t-med", ["2019년 분쟁조정(억원)", "손실", "배상 권고", "비율"], D.mediation.firms.map((f) => [f[0] + "사", F.num(f[1]), F.num(f[2]), p0(f[3])]).concat([["합계", F.num(D.mediation.firms.reduce((a, f) => a + f[1], 0)), F.num(D.mediation.firms.reduce((a, f) => a + f[2], 0)), "평균 " + p0(D.mediation.avg)]]));
  }

  function calc() {
    const v = (k) => Number($("i-" + k).value), n = v("n"), q = v("q"), m = v("m"), k = v("k"), e = v("e"), b = v("b") / 100, S = k * D.crisis.to[1] / D.crisis.from[1], legs = [[k, q * m]], loss = C.lossAt(legs, S), h = q / n, h2 = h / (1 - b), kill = q ? C.killRate(legs, e) : Infinity;
    $("v-n").textContent = F.num(n * 100) + "만 달러"; $("v-q").textContent = F.num(q * 100) + "만 달러"; $("v-m").textContent = m + "개월"; $("v-k").textContent = won(k); $("v-e").textContent = eok(e); $("v-b").textContent = p0(b);
    const box = $("calc"); box.textContent = "";
    [[h > 1, p0(h), "1번: 팔 의무 ÷ 달러 순수입. " + (h > 1 ? "100%를 넘었습니다." : "100% 안입니다.")], [h2 > 1.0001, p0(h2), "2번: 가장 큰 거래처를 잃었을 때. " + (h2 > 1.0001 ? "한도는 " + p0(1 - b) + "입니다." : "그래도 100% 안입니다.")],
      [loss > e / 2, kill > 4990 ? "없음" : won(kill), "3번: 자본이 사라지는 환율. 85% 오르면(" + won(S) + ") 손실은 " + eok(loss) + "으로 자기자본의 " + p0(loss / e) + "입니다."]].forEach((x) => box.appendChild(F.el("div", { class: x[0] ? "bad" : null }, [F.el("b", { text: x[1] }), F.el("span", { text: x[2] })])));
  }

  function checkList() {
    const ul = $("checks-list");
    window.Checks.run({ Fin: F, Kiko: C }).filter((r) => r.group === "키코").forEach((r) => ul.appendChild(F.el("li", { class: r.ok ? "" : "bad", text: r.name + (r.detail ? " — " + r.detail : "") })));
    const p = $("src-list"); p.textContent = "자료: ";
    D.links.concat(D.sources.map((s) => [s[0] + "(DART)", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=" + s[1]])).forEach((s, i) => { if (i) p.appendChild(document.createTextNode(", ")); p.appendChild(F.el("a", { href: s[1], text: s[0] })); });
    p.appendChild(document.createTextNode(". 손실 규모는 금융감독원 집계를 옮긴 학술지 논문(2008년, 2차 자료)입니다. 공개 자료로 만든 분석 연습이며 투자나 법률 조언이 아니고, 제가 다니거나 다닌 회사의 자료나 견해와 관계없습니다."));
  }
  function render() { drawPay(); drawSim(); drawOver(); drawBook(); drawSimm(); drawTwo(); }
  tables(); calc(); checkList(); render(); F.onRedraw(render);
  ["i-c", "i-d"].forEach((id) => $(id).addEventListener("input", drawSim)); $("i-p").addEventListener("change", drawSim);
  ["n", "q", "m", "k", "e", "b"].forEach((k) => $("i-" + k).addEventListener("input", calc));
  const h1 = C.simulate({ usd: 1, cover: 1, drop: 0 }), h2 = C.simulate({ usd: 1, cover: 2, drop: 0 });
  window.Report.heroFig(document.querySelector(".rpt-hero"), { type: "rows", title: "1,200만 달러를 수출하고 손에 쥔 돈", unit: "억원, 2008년 환율에 넣은 계산", dec: 1, data: [{ l: "헤지 안 함", v: h1.S.none }, { l: "선물환", v: h1.S.fwd }, { l: "키코, 수출만큼", v: h1.S.kiko }, { l: "키코, 수출의 두 배", v: h2.S.kiko, hi: 1 }] });
  window.Report.toc("#toc", ".rpt-body > section");
  window.Report.reveal("[data-rv]");
})();
