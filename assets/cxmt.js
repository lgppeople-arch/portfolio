/* CXMT 공시 분석 화면: 그림과 표를 assets/data/cxmt.js(공시)와 assets/engines/cxmt.js(계산)로 그린다 */
(function () {
  "use strict";
  const F = window.Fin, C = window.Cxmt, D = window.CxmtData, M = window.MemScen, A = window.MEM_DRIVERS;
  if (!F || !C || !D || !document.getElementById("c-qtr")) return;
  const $ = F.$, Q = C.quarters(D), eok = (v, d) => F.num(v * 10, d || 0);   /* 십억 위안 → 억 위안 */
  const BE = C.breakEven(D), SA = C.split26(D, D.path.A), SB = C.split26(D, D.path.B), B26 = C.base26(D);
  const X2 = (v, d) => F.num(v, d == null ? 2 : d) + "배";
  const QN = { "3Q25": "2025 3분기", "4Q25": "2025 4분기", "1Q26": "2026 1분기", "2Q26": "2026 2분기", "3Q26": "2026 3분기" };

  /* 막대 공통: 묶음(groups)마다 시리즈 막대. 0 아래도 그린다 */
  function bars(id, H, label, groups, series, o) {
    const fr = F.plotFrame($(id), H, label), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), pad = { l: 46, r: 10, t: 26, b: 28 };
    const all = groups.flatMap((g) => o.stack ? [g.v.reduce((s, v) => s + Math.max(0, v), 0)] : g.v), T = F.niceTicks(Math.min(0, Math.min.apply(null, all)), Math.max.apply(null, all), 5);
    const Y = (v) => pad.t + (T.hi - v) / (T.hi - T.lo) * (H - pad.t - pad.b), gw = (W - pad.l - pad.r) / groups.length, n = o.stack ? 1 : series.length, bw = Math.min(o.bw || 44, gw * 0.72 / n);
    T.ticks.forEach((t) => { F.svgEl("line", { class: Math.abs(t) < 1e-9 ? "base" : "grid", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, pad.l - 6, Y(t) + 4, F.num(t), { "text-anchor": "end" }); });
    groups.forEach((g, i) => {
      const cx = pad.l + gw * (i + 0.5), x0 = cx - (n * bw + (n - 1) * 2) / 2;
      let acc = 0;
      g.v.forEach((v, j) => {
        const x = o.stack ? cx - bw / 2 : x0 + j * (bw + 2), y0 = o.stack ? Y(acc) - (j ? 2 : 0) : Y(0), y1 = o.stack ? Y(acc + v) : Y(v);
        F.svgEl("path", { class: "rv-bar", d: F.barPath(x, bw, y0, y1, o.stack && j < g.v.length - 1 ? 0 : 3), fill: g.c || series[j].c }, svg);
        if (o.stack) acc += v;
        else if (o.val !== false && (W > 520 || j === g.v.length - 1 || n === 1)) F.svgText(svg, x + bw / 2, v >= 0 ? y1 - 6 : y1 + 13, F.num(v), { "text-anchor": "middle", class: "val" });
      });
      if (g.top) F.svgText(svg, cx, Y(o.stack ? acc : Math.max.apply(null, g.v.concat([0]))) - (o.stack ? 7 : 20), g.top, { "text-anchor": "middle", class: "val" });
      F.svgText(svg, cx, H - 9, W < 480 ? g.short || g.name : g.name, { "text-anchor": "middle", class: "lab" });
      const h = F.svgEl("rect", { class: "hit", x: pad.l + gw * i, y: pad.t, width: gw, height: H - pad.t - pad.b }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: g.name, rows: g.v.map((v, j) => [series[j].n, F.num(v) + (o.unit || ""), series[j].c]).concat(g.rows || []) }));
    });
  }

  function drawQtr() {
    bars("c-qtr", 280, "분기 매출과 매출원가", C.Q.map((k) => ({ name: QN[k], short: k, v: [Q[k].rev * 10, Q[k].cogs * 10], rows: [["매출총이익률", F.pct(C.gm(Q[k]), 1)]] })),
      [{ n: "매출", c: F.css("--mark-muted") }, { n: "매출원가", c: F.css("--accent") }], { unit: "억 위안" });
  }

  /* 단가·단위원가 지수: DDR·LPDDR 두 칸, 같은 축 */
  function drawUnit() {
    const H = 270, fr = F.plotFrame($("c-unit"), H, "단가와 단위원가 지수"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), narrow = W < 520;
    const T = F.niceTicks(0, 260, 5), pad = { t: 34, b: 28, l: 38 }, gap = narrow ? 26 : 44, pw = (W - pad.l - gap - 6) / 2, Y = (v) => pad.t + (T.hi - v) / T.hi * (H - pad.t - pad.b);
    T.ticks.forEach((t) => { F.svgText(svg, pad.l - 6, Y(t) + 4, F.num(t), { "text-anchor": "end" }); });
    ["DDR", "LPDDR"].forEach((k, j) => {
      const s = C.unitSplit(D.unit[k]), x0 = pad.l + j * (pw + gap), X = (i) => x0 + 14 + i * (pw - (narrow ? 44 : 64)) / 2, g = [D.unit[k].gm["2023"], s.gm24, s.gm25];
      T.ticks.forEach((t) => F.svgEl("line", { class: t === 0 ? "base" : "grid", x1: x0, x2: x0 + pw, y1: Y(t), y2: Y(t) }, svg));
      F.svgText(svg, x0, 16, k, { class: "val", "font-weight": 700 });
      const ser = [["평균단가", [100, s.P24 * 100, s.P * 100], "--accent"], ["단위원가", [100, s.C24 * 100, s.C * 100], "--input"]];
      ser.forEach((r) => {
        F.svgEl("path", { class: "cline rv-line", d: r[1].map((v, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1)).join(""), stroke: F.css(r[2]) }, svg);
        r[1].forEach((v, i) => F.svgEl("circle", { cx: X(i), cy: Y(v), r: 4, fill: F.css(r[2]), stroke: F.css("--surface"), "stroke-width": 2 }, svg));
        F.svgText(svg, X(2) + 8, Y(r[1][2]) + 4, F.num(r[1][2]), { class: "val" });
      });
      ["2023", "2024", "2025"].forEach((y, i) => {
        F.svgText(svg, X(i), H - 9, y, { "text-anchor": "middle", class: "lab" });
        const h = F.svgEl("rect", { class: "hit", x: X(i) - 24, y: pad.t, width: 48, height: H - pad.t - pad.b }, svg);
        F.wireHit(h, fr.plot, tip, () => ({ title: k + " " + y, rows: ser.map((r) => [r[0], F.num(r[1][i], 0), F.css(r[2])]).concat([["매출총이익률", F.pct(g[i], 1)]]) }));
      });
    });
  }

  /* 3Q25 → 3Q26 배수: 공시는 점, 추정은 범위 막대(로그 눈금) */
  function drawSplit() {
    const rows = [["매출", B26.R, B26.R], ["평균단가", SB.P, SA.P], ["판매 물량", SA.V, SB.V], ["매출원가", B26.K, B26.K], ["단위원가", SB.U, SA.U]];
    const H = 230, fr = F.plotFrame($("c-split"), H, "1년 사이 배수"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), pad = { l: 72, r: 78, t: 8, b: 26 };
    const lo = Math.log(0.6), hi = Math.log(9), X = (v) => pad.l + (Math.log(v) - lo) / (hi - lo) * (W - pad.l - pad.r), rh = (H - pad.t - pad.b) / rows.length;
    (W < 520 ? [1, 2, 4, 8] : [0.75, 1, 1.5, 2, 3, 5, 8]).forEach((t) => { F.svgEl("line", { class: t === 1 ? "base" : "grid", x1: X(t), x2: X(t), y1: pad.t, y2: H - pad.b }, svg); F.svgText(svg, X(t), H - 9, "×" + t, { "text-anchor": "middle" }); });
    rows.forEach((r, i) => {
      const y = pad.t + rh * (i + 0.5), pub = r[1] === r[2], txt = pub ? "×" + F.num(r[1], 2) : "×" + F.num(r[1], 2) + "~" + F.num(r[2], 2);
      F.svgText(svg, pad.l - 10, y + 4, r[0], { "text-anchor": "end", class: "lab" });
      if (pub) F.svgEl("circle", { cx: X(r[1]), cy: y, r: 6, fill: F.css("--ink-2") }, svg);
      else F.svgEl("rect", { x: X(r[1]) - 3, y: y - 6, width: X(r[2]) - X(r[1]) + 6, height: 12, rx: 4, fill: F.css("--accent") }, svg);
      F.svgText(svg, X(r[2]) + 12, y + 4, txt, { class: "val" });
      const h = F.svgEl("rect", { class: "hit", x: 0, y: y - rh / 2, width: W, height: rh }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: r[0], rows: pub ? [["공시", txt]] : [["경로 A(계약가)", X2({ "평균단가": SA.P, "판매 물량": SA.V, "단위원가": SA.U }[r[0]])], ["경로 B(SemiAnalysis)", X2({ "평균단가": SB.P, "판매 물량": SB.V, "단위원가": SB.U }[r[0]])]] }));
    });
  }

  /* 매출 100원당 원가: 회사마다 점 3개(연도가 갈수록 진하게) */
  const YEARS = ["2023", "2024", "2025"], shade = (i, on) => "color-mix(in srgb, " + (on ? "var(--accent)" : "var(--ink-2)") + " " + [35, 65, 100][i] + "%, var(--surface))";
  function drawPeer() {
    const names = Object.keys(D.gm), H = 46 * names.length + 34, fr = F.plotFrame($("c-peer"), H, "매출 100원당 매출원가"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), pad = { l: 78, r: 22, t: 8, b: 26 };
    const X = (v) => pad.l + v / 220 * (W - pad.l - pad.r), rh = (H - pad.t - pad.b) / names.length;
    [0, 50, 100, 150, 200].forEach((t) => { F.svgEl("line", { class: t === 100 ? "base" : "grid", x1: X(t), x2: X(t), y1: pad.t, y2: H - pad.b }, svg); F.svgText(svg, X(t), H - 9, t + (t === 100 ? " (본전)" : ""), { "text-anchor": "middle" }); });
    names.forEach((n, i) => {
      const y = pad.t + rh * (i + 0.5), v = D.gm[n].map((g) => (1 - g) * 100), on = n === "CXMT";
      F.svgText(svg, pad.l - 10, y + 4, n, { "text-anchor": "end", class: "lab", "font-weight": on ? 700 : 400 });
      F.svgEl("line", { class: "conn", x1: X(Math.min.apply(null, v)), x2: X(Math.max.apply(null, v)), y1: y, y2: y }, svg);
      v.forEach((x, k) => F.svgEl("circle", { cx: X(x), cy: y, r: 6, style: "fill: " + shade(k, on) + "; stroke: var(--surface); stroke-width: 2" }, svg));
      F.svgText(svg, X(v[2]), y - 11, F.num(v[2]), { "text-anchor": "middle", class: "val" });
      if (on) F.svgText(svg, X(v[0]), y - 11, F.num(v[0]), { "text-anchor": "middle", class: "val" });
      const h = F.svgEl("rect", { class: "hit", x: 0, y: y - rh / 2, width: W, height: rh }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: n, rows: YEARS.map((yr, k) => [yr, F.num(v[k], 1) + "원"]) }));
    });
    const lg = $("peer-legend"); lg.textContent = "";
    YEARS.forEach((yr, k) => { const i = F.el("i", { class: "key-bar" }); i.style.background = shade(k, false); i.style.borderRadius = "50%"; lg.appendChild(F.el("span", {}, [i, yr])); });
  }

  function table(id, head, rows) {
    const t = $(id); t.textContent = "";
    t.appendChild(F.el("thead", {}, [F.el("tr", {}, head.map((h, i) => F.el("th", { class: i ? null : "txt", text: h })))]));
    t.appendChild(F.el("tbody", {}, rows.map((r) => F.el("tr", { class: r.cls || null }, r.c.map((c, i) => i ? F.el("td", { class: c && c.cls ? c.cls : null, text: c && c.t !== undefined ? c.t : c }) : F.el("th", { scope: "row", text: c }))))));
  }
  function opmTable() {
    const q = Q["3Q26"], rows = D.opm.concat([{ name: "CXMT", q: "2026년 3분기", rev: eok(q.rev) + "억 위안", m: C.core(q) / q.rev, note: "한국식으로 다시 계산", on: true }]).sort((a, b) => b.m - a.m);
    table("t-opm", ["최근 분기", "기간", "매출", "영업이익률", "기준"], rows.map((r) => ({ cls: r.on ? "tot" : "", c: [r.name, r.q, r.rev, F.pct(r.m, 1), r.note] })));
  }
  function drawWafer() {
    const w = C.wafer(D);
    bars("c-wafer", 230, "웨이퍼 한 장당 D램 매출", w.rows.map((r) => ({ name: r.name, c: r.name === "CXMT" ? null : F.css("--mark-muted"), v: [r.per / 1000], rows: [["분기 D램 매출", "$" + F.num(r.rev, 1) + "B"], ["월 투입 능력", F.num(r.wpm / 10, 1) + "만 장"], ["3사 평균 대비", F.pct(r.per / w.peer, 0)]] })),
      [{ n: "웨이퍼 한 장당", c: F.css("--accent") }], { unit: "천 달러", bw: 56 });
  }

  /* 손익분기 곡선. 글자가 점선 위에 걸리면 바탕색 테두리로 띄운다 */
  const HALO = "paint-order: stroke; stroke: var(--surface); stroke-width: 4px";
  function drawBreak() {
    const x = Number($("i-x").value) / 100, v = Number($("i-v").value) / 100, c = Number($("i-c").value) / 100, s = C.shock(D, { x: -x, v: v, c: c });
    $("v-x").textContent = F.pctSigned(x, 0); $("v-v").textContent = F.pctSigned(v, 0); $("v-c").textContent = F.pctSigned(c, 0);
    const H = 320, fr = F.plotFrame($("c-break"), H, "가격 하락 폭과 영업이익률"), svg = fr.svg, W = fr.W, pad = { l: 50, r: 14, t: 14, b: 40 }, lo = -1.5, hi = 1;
    const X = (d) => pad.l + d * (W - pad.l - pad.r), Y = (m) => pad.t + (hi - m) / (hi - lo) * (H - pad.t - pad.b), narrow = W < 560;
    [1, 0.5, 0, -0.5, -1, -1.5].forEach((t) => { F.svgEl("line", { class: t === 0 ? "base" : "grid", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, pad.l - 6, Y(t) + 4, F.pct(t, 0), { "text-anchor": "end" }); });
    (narrow ? [0, 0.2, 0.4, 0.6, 0.8] : [0, 0.2, 0.4, 0.6, 0.8, 1]).forEach((t) => F.svgText(svg, X(t), H - 20, t ? "−" + t * 100 + "%" : "지금", { "text-anchor": t === 1 ? "end" : "middle" }));
    F.svgText(svg, W - pad.r, H - 4, "3분기 대비 가격 변화", { "text-anchor": "end", class: "lab" });
    const marks = [[-C.worstRun(A.asp, 1).drop, "1년 최악"], [-C.worstRun(A.asp, 2).drop, "2년 최악"], [1 - 1 / SA.P, "1년 전 가격"]];
    marks.forEach((k, i) => {
      F.svgEl("line", { class: "ref", x1: X(k[0]), x2: X(k[0]), y1: pad.t, y2: H - pad.b }, svg);
      F.svgText(svg, X(k[0]) - 5, H - pad.b - 8 - i * 16, k[1] + " −" + F.num(k[0] * 100) + "%", { "text-anchor": "end", class: "lab", style: HALO });
    });
    let d = ""; for (let i = 0; i <= 200; i++) { const p = i / 200 * 0.985, m = C.shock(D, { x: p, v: v, c: c }).m; if (m < lo) break; d += (d ? "L" : "M") + X(p).toFixed(1) + " " + Y(m).toFixed(1); }
    F.svgEl("path", { class: "cline rv-line", d: d, stroke: F.css("--accent") }, svg);
    F.svgEl("circle", { cx: X(s.be), cy: Y(0), r: 5, fill: F.css("--surface"), stroke: F.css("--accent"), "stroke-width": 2 }, svg);
    F.svgText(svg, X(s.be) + (narrow ? -8 : 9), Y(0) + (narrow ? 17 : -8), "손익분기 −" + F.num(s.be * 100, 1) + "%", { class: "val", "text-anchor": narrow ? "end" : "start" });
    if (s.m > lo) { F.svgEl("circle", { cx: X(-x), cy: Y(s.m), r: 6, fill: F.css("--input"), stroke: F.css("--surface"), "stroke-width": 2 }, svg); F.svgText(svg, X(-x) - 8, Y(s.m) + 18, "영업이익률 " + F.pct(s.m, 1), { "text-anchor": -x < 0.25 ? "start" : "end", class: "val", style: HALO }); }
    const back = [SA, SB].map((p) => (1 - s.be) * p.P);
    $("break-note").textContent = "가격 " + F.pctSigned(x, 0) + ", 물량 " + F.pctSigned(v, 0) + ", 단위원가 " + F.pctSigned(c, 0) + "이면 분기 매출 " + eok(s.rev) + "억 위안, 영업이익 " + F.money(s.op * 10, 0) + "억 위안입니다. 이 비용에서 손익분기 가격은 1년 전(2025년 3분기) 평균 가격의 " + F.pct(Math.min.apply(null, back), 0) + "~" + F.pct(Math.max.apply(null, back), 0) + "입니다(추정). 과거 하락 폭은 마이크론 10-K의 회계연도 평균단가입니다.";
  }
  function sensTable() {
    table("t-sens", ["월 출하량 \\ 평균단가"].concat(D.sens.dp.map((x) => x ? F.pctSigned(x, 0) : "가정대로")), D.sens.rows.map((r) => ({ c: [r.dv].concat(r.y.map((y) => ({ t: String(y), cls: y === 2026 ? "on" : null }))) })));
  }

  /* 현금·차입금 */
  function drawCash() {
    const P = [["2025", "2025년 말", "25년 말"], ["1H26", "2026년 6월 말", "26년 6월"], ["9M26", "2026년 9월 말", "26년 9월"]];
    bars("c-cash", 270, "현금과 차입금", P.map((p) => { const b = D.bs[p[0]], n = C.netCash(b) * 10; return { name: p[1], short: p[2], v: [C.cashOf(b) * 10, C.debtOf(b) * 10], top: "순현금 " + (n < 0 ? "−" : "+") + F.num(Math.abs(n)) }; }),
      [{ n: "현금·거래성 금융자산", c: F.css("--input") }, { n: "차입금", c: F.css("--mark-muted") }], { unit: "억 위안", bw: 60 });
  }
  function runTable() {
    const xs = [0.5, 0.7, 1 - 1 / SA.P, BE.drop, 0.9, 0.95], ks = [50, 71.23, 100], nm = ["−50%", "−70%", "−80% (1년 전 가격)", "−86% (손익분기)", "−90%", "−95%"];
    table("t-run", ["가격 하락"].concat(ks.map((k) => "설비투자 " + eok(k) + "억/년")), xs.map((x, i) => ({ c: [nm[i]].concat(ks.map((k) => {
      const r = C.runway(D, { x: x, capex: k });
      return { t: (r.fcf >= 0 ? "+" : "−") + eok(Math.abs(r.fcf)) + " · " + (r.years === Infinity ? "줄지 않음" : r.years > 10 ? "10년 이상" : F.num(r.years, 1) + "년"), cls: r.years < 4 ? "neg" : null };
    })) })));
  }
  function drawMi() {
    bars("c-mi", 250, "분기 순이익과 지배주주 몫", ["1Q26", "2Q26", "3Q26"].map((k) => ({ name: QN[k], short: k, v: [Q[k].nip * 10, Q[k].nmi * 10], top: F.pct(Q[k].nip / Q[k].ni, 1), rows: [["순이익", eok(Q[k].ni) + "억 위안"], ["지배주주 몫", F.pct(Q[k].nip / Q[k].ni, 1)]] })),
      [{ n: "지배주주", c: F.css("--accent") }, { n: "비지배주주", c: F.css("--mark-muted") }], { stack: true, unit: "억 위안", bw: 72 });
  }

  const PN = "부품(备件) 및 기타";
  function drawParts() {
    const p = C.parts(D, PN), ser = [["부품 단가", p.map((r) => r.idx), "--accent"], ["부품 물량", p.map((r) => r.qty * 100), "--input"], ["전력 사용량", p.map((r) => r.kwh * 100), "--mark-muted"]];
    const H = 260, fr = F.plotFrame($("c-parts"), H, "부품 단가와 물량"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), pad = { l: 40, r: 108, t: 12, b: 28 }, T = F.niceTicks(0, 240, 5);
    const X = (i) => pad.l + 16 + i * (W - pad.l - pad.r - 16) / 2, Y = (v) => pad.t + (T.hi - v) / T.hi * (H - pad.t - pad.b);
    T.ticks.forEach((t) => { F.svgEl("line", { class: t === 0 ? "base" : "grid", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, pad.l - 6, Y(t) + 4, F.num(t), { "text-anchor": "end" }); });
    ser.forEach((s) => {
      F.svgEl("path", { class: "cline rv-line", d: s[1].map((v, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1)).join(""), stroke: F.css(s[2]) }, svg);
      s[1].forEach((v, i) => F.svgEl("circle", { cx: X(i), cy: Y(v), r: 4, fill: F.css(s[2]), stroke: F.css("--surface"), "stroke-width": 2 }, svg));
      F.svgText(svg, X(2) + 9, Y(s[1][2]) + 4, s[0] + " " + F.num(s[1][2]), { class: "val" });
    });
    D.buy.years.forEach((y, i) => {
      F.svgText(svg, X(i), H - 9, y, { "text-anchor": "middle", class: "lab" });
      const h = F.svgEl("rect", { class: "hit", x: X(i) - 40, y: pad.t, width: 80, height: H - pad.t - pad.b }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: y + "년 (2023 = 100)", rows: ser.map((s) => [s[0], F.num(s[1][i], 1), F.css(s[2])]) }));
    });
  }
  function buyTable() {
    table("t-buy", ["품목", "2025년 구매액(억 위안)", "금액 배수(2023 대비)", "단가 지수(2023 = 100)", "물량 배수"], Object.keys(D.buy.amt).map((k) => { const r = C.parts(D, k), a = r[2]; return { cls: k === PN ? "tot" : "", c: [k, eok(a.amt, 1), X2(a.amt / r[0].amt), F.num(a.idx, 1), X2(a.qty)] }; }));
  }

  function memTable() {
    const i = M.IDX.cxmt, L = M.VARS[i].levels, val = (co, k) => { const lv = M.CENTRAL.slice(); lv[i] = k; return M.evaluate(co, lv).value; };
    const row = (co, nm) => ({ c: [nm].concat(L.map((_, k) => { const r = val(co, k) / val(co, M.CENTRAL[i]) - 1; return { t: k === M.CENTRAL[i] ? "기준" : F.pctSigned(r, 1), cls: k === M.CENTRAL[i] ? "on" : r < 0 ? "neg" : null }; })) });
    table("t-mem", ["적정주가 변화"].concat(L.map((l) => l.tag)), [row("skh", "SK하이닉스"), row("sec", "삼성전자"), { c: ["모형의 뜻(범용 D램 공급)"].concat(M.VARS[i].gap.map((g) => g ? F.pp(g, 1) + "/년" : "전망에 반영")) }]);
  }

  function cards() {
    const h = D.prod1h26, tot = h.DDR.rev + h.LPDDR.rev + h.etc.rev, box = $("ncards"); box.textContent = "";
    [["무엇을 만드나", "반기 144쪽", F.pct(h.DDR.rev / tot, 0) + " · " + F.pct(h.LPDDR.rev / tot, 0), "상반기 매출 중 DDR · LPDDR", "2016년 허페이에서 세운 D램 전업 회사입니다. 설계, 생산, 판매를 직접 합니다. DDR5와 LPDDR5X가 주력이고 LPDDR6 출하를 시작했습니다."],
      ["누가 사나", "반기 144·181쪽", "88.8%", "상반기 매출 중 유통사 경유", "2025년 상위 5개 고객이 매출의 68.1%였습니다. 상반기 매출의 64%가 중국 대륙 밖으로 잡혔지만, 유통사를 거치므로 최종 사용 지역과는 다를 수 있습니다."],
      ["누구의 회사인가", "반기 25쪽", "31% · 32%", "허페이 신공장 · 베이징 공장 지분", "지배주주가 없습니다. 지방정부와 국가 반도체 펀드가 나눠 갖고 있고, 새 공장은 상장회사가 지분 3분의 1가량만 갖고 약정으로 지배합니다."],
      ["언제 상장했나", "투자설명서 27·307쪽", "666억 위안", "2026년 7월 27일 상하이 과창판", "계획한 사업은 295억 위안이었는데 666억 위안을 모았습니다. 라인 개조, 공정 연구, 후공정 시험에 씁니다. 상장 직전 분기(4~6월) 매출이 2025년 한 해의 1.6배였습니다."]
    ].forEach((c) => box.appendChild(F.el("article", { class: "nc" }, [F.el("div", { class: "h" }, [F.el("b", { text: c[0] }), F.el("span", { text: c[1] })]), F.el("div", { class: "big" }, [c[2], F.el("small", { text: c[3] })]), F.el("p", { text: c[4] })])));
  }
  function checkList() {
    const ul = $("checks-list"); ul.textContent = "";
    window.Checks.run({ Fin: F, Cxmt: C, CxmtData: D, MemDriversData: A }).filter((r) => r.group === "CXMT 공시").forEach((r) => ul.appendChild(F.el("li", { class: r.ok ? "" : "bad", text: r.name + (r.detail ? " — " + r.detail : "") })));
    const p = $("src-list"); p.textContent = "자료: ";
    D.meta.sources.forEach((s, i) => { if (i) p.appendChild(document.createTextNode(", ")); p.appendChild(F.el("a", { href: s.url, text: s.title })); p.appendChild(document.createTextNode("(" + s.filed.replace(/-/g, ".") + ")")); });
    p.appendChild(document.createTextNode(". 원화 환산은 분기 평균 210.7원/위안입니다. 공개 자료로 만든 분석 연습이며 투자 권유가 아니고, 제가 다니거나 다닌 회사의 자료나 견해와 관계없습니다."));
  }

  function render() { drawQtr(); drawUnit(); drawSplit(); drawPeer(); drawWafer(); drawBreak(); drawCash(); drawMi(); drawParts(); }
  cards(); opmTable(); sensTable(); runTable(); buyTable(); if (M) memTable(); checkList();
  render(); F.onRedraw(render);
  ["i-x", "i-v", "i-c"].forEach((id) => $(id).addEventListener("input", drawBreak));
  const hq = C.quarters(D);
  window.Report.heroFig(document.querySelector(".rpt-hero"), { type: "bars", title: "매출총이익률", unit: "%, 분기 공시에서 계산", dec: 1,
    data: [["1H25", "2025년 상반기"], ["3Q25", "3분기"], ["4Q25", "4분기"], ["1Q26", "2026년 1분기"], ["2Q26", "2분기"], ["3Q26", "3분기"]].map((k) => ({ l: k[1], v: C.gm(hq[k[0]]) * 100, hi: k[0] === "3Q26" })) });
  window.Report.toc("#toc", ".rpt-body > section");
  window.Report.reveal("[data-rv]");
})();
