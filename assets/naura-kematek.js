/* 나우라·커마텍 공시 분석 화면: 그림과 표를 assets/data/cnequip.js(공시)와 assets/engines/cnequip.js(계산)로 그린다 */
(function () {
  "use strict";
  const F = window.Fin, C = window.CnEquip, D = window.CnEquipData;
  if (!F || !C || !D || !document.getElementById("c-gm")) return;
  const $ = F.$, N = C.quarters(D.is.naura), K = C.quarters(D.is.kema), I = D.is, P = D.proj;
  const HALO = "paint-order: stroke; stroke: var(--surface); stroke-width: 4px";
  const qn = (k) => "20" + k.slice(2) + "년 " + k[0] + "분기";

  /* 두 회사의 분기 매출총이익률 */
  function drawGm() {
    const H = 300, fr = F.plotFrame($("c-gm"), H, "분기 매출총이익률"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), narrow = W < 520, pad = { l: 44, r: narrow ? 50 : 84, t: 16, b: 28 };
    const X = (i) => pad.l + 14 + i * (W - pad.l - pad.r - 14) / 6, Y = (v) => pad.t + (0.6 - v) / 0.3 * (H - pad.t - pad.b);
    [0.3, 0.4, 0.5, 0.6].forEach((t) => { F.svgEl("line", { class: t === 0.3 ? "base" : "grid", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, pad.l - 6, Y(t) + 4, F.pct(t, 0), { "text-anchor": "end" }); });
    [["커마텍", K, "--accent", -12], ["나우라", N, "--input", 20]].forEach((s) => {
      const g = C.Q.map((k) => C.gm(s[1][k]));
      F.svgEl("path", { class: "cline rv-line", d: g.map((v, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1)).join(""), stroke: F.css(s[2]) }, svg);
      g.forEach((v, i) => F.svgEl("circle", { cx: X(i), cy: Y(v), r: 4, fill: F.css(s[2]), stroke: F.css("--surface"), "stroke-width": 2 }, svg));
      F.svgText(svg, X(0), Y(g[0]) + s[3] + (narrow && s[3] > 0 ? 24 : 0), s[0] + " " + F.pct(g[0], 1), { class: "val", "text-anchor": "start", style: HALO });
      F.svgText(svg, X(6) + 9, Y(g[6]) + (s[0] === "커마텍" ? -4 : 13), F.pct(g[6], 1), { class: "val" });
    });
    C.Q.forEach((k, i) => {
      F.svgText(svg, X(i), H - 9, narrow ? k : k.slice(2) + "년 " + k[0] + "분기", { "text-anchor": "middle", class: "lab" });
      const h = F.svgEl("rect", { class: "hit", x: X(i) - 22, y: pad.t, width: 44, height: H - pad.t - pad.b }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: qn(k), rows: [["커마텍", F.pct(C.gm(K[k]), 1), F.css("--accent")], ["나우라", F.pct(C.gm(N[k]), 1), F.css("--input")], ["커마텍 매출", F.num(K[k].rev, 2) + "억 위안"], ["나우라 매출", F.num(N[k].rev, 1) + "억 위안"]] }));
    });
  }

  /* 순이익 다리 */
  function drawBridge(id, co, d) {
    const b = C.bridge(I[co]["9M25"], I[co]["9M26"]), narrow = $(id).querySelector(".plot-host").clientWidth < 560, rowH = 30, n = b.items.length + 2, H = rowH * n + 14;
    const fr = F.plotFrame($(id), H, "순이익 변화"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), pad = { l: narrow ? 98 : 120, r: 58 };
    let acc = b.from; const rows = [["2025년 1~9월", 0, b.from, true]].concat(b.items.map((it) => { const r = [it[0], acc, acc + it[1], false]; acc += it[1]; return r; })).concat([["2026년 1~9월", 0, b.to, true]]);
    const hi = Math.max.apply(null, rows.map((r) => Math.max(r[1], r[2]))), X = (v) => pad.l + v / hi * (W - pad.l - pad.r);
    F.svgEl("line", { class: "base", x1: X(0), x2: X(0), y1: 4, y2: H - 6 }, svg);
    rows.forEach((r, i) => {
      const y = 8 + rowH * i, v = r[2] - r[1], x0 = X(Math.min(r[1], r[2])), x1 = X(Math.max(r[1], r[2])), c = r[3] ? "--ink-2" : v >= 0 ? "--pos" : "--neg";
      F.svgText(svg, pad.l - 10, y + 16, r[0], { "text-anchor": "end", class: "lab", "font-weight": r[3] ? 700 : 400 });
      F.svgEl("rect", { class: "rv-bar", x: x0, y: y + 3, width: Math.max(2, x1 - x0), height: rowH - 12, rx: 2, fill: F.css(c) }, svg);
      if (i < rows.length - 1) F.svgEl("line", { class: "conn", x1: X(r[2]), x2: X(r[2]), y1: y + rowH - 9, y2: y + rowH + 3 }, svg);
      F.svgText(svg, x1 + 6, y + 16, r[3] ? F.num(v, d) : (v >= 0 ? "+" : "−") + F.num(Math.abs(v), d), { class: "val", style: HALO });
      const h = F.svgEl("rect", { class: "hit", x: 0, y: y, width: W, height: rowH }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: r[0], rows: [[r[3] ? "지배주주 순이익" : "순이익에 준 영향", (r[3] ? "" : v >= 0 ? "+" : "−") + F.num(Math.abs(v), 3) + "억 위안"]] }));
    });
  }

  /* 세로 막대 묶음. stack이면 쌓는다. 0 아래도 그린다 */
  function cols(id, H, label, groups, series, o) {
    const fr = F.plotFrame($(id), H, label), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), pad = { l: 42, r: 10, t: 28, b: 28 }, all = groups.flatMap((g) => o.stack ? [g.v.reduce((s, v) => s + v, 0)] : g.v), T = F.niceTicks(Math.min(0, Math.min.apply(null, all)), Math.max.apply(null, all), 5);
    const Y = (v) => pad.t + (T.hi - v) / (T.hi - T.lo) * (H - pad.t - pad.b), gw = (W - pad.l - pad.r) / groups.length, n = o.stack ? 1 : series.length, bw = Math.min(o.bw || 40, gw * 0.74 / n);
    T.ticks.forEach((t) => { F.svgEl("line", { class: Math.abs(t) < 1e-9 ? "base" : "grid", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, pad.l - 6, Y(t) + 4, F.num(t), { "text-anchor": "end" }); });
    groups.forEach((g, i) => {
      const cx = pad.l + gw * (i + 0.5), x0 = cx - (n * bw + (n - 1) * 2) / 2; let acc = 0;
      g.v.forEach((v, j) => {
        const x = o.stack ? cx - bw / 2 : x0 + j * (bw + 2), y0 = o.stack ? Y(acc) - (j ? 2 : 0) : Y(0), y1 = o.stack ? Y(acc + v) : Y(v);
        F.svgEl("path", { class: "rv-bar", d: F.barPath(x, bw, y0, y1, o.stack && j < g.v.length - 1 ? 0 : 3), fill: F.css(series[j][1]) }, svg);
        if (o.stack) acc += v; else F.svgText(svg, x + bw / 2, v >= 0 ? y1 - 6 : y1 + 13, (v < 0 ? "−" : "") + F.num(Math.abs(v), W < 520 ? 0 : 1), { "text-anchor": "middle", class: "val" });
      });
      if (g.top) F.svgText(svg, cx, Y(acc) - 8, g.top, { "text-anchor": "middle", class: "val" });
      F.svgText(svg, cx, H - 9, g.name, { "text-anchor": "middle", class: "lab" });
      const h = F.svgEl("rect", { class: "hit", x: pad.l + gw * i, y: pad.t, width: gw, height: H - pad.t - pad.b }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: g.title || g.name, rows: g.v.map((v, j) => [series[j][0], (v < 0 ? "−" : "") + F.num(Math.abs(v), 1) + "억 위안", F.css(series[j][1])]).concat(g.rows || []) }));
    });
  }
  const RA = C.rdAdjust(D);
  function drawRd() {
    cols("c-rd", 270, "연구개발 투입", RA.map((r) => ({ name: r.y, title: r.y + "년", v: [r.exp, r.cap], top: F.pct(r.rate, 0), rows: [["자산으로 올린 비율", F.pct(r.rate, 1)]] })), [["비용으로 처리", "--mark-muted"], ["자산으로 올림", "--accent"]], { stack: true, bw: 58 });
    cols("c-adj", 270, "공시 순이익과 다시 계산한 순이익", RA.map((r) => ({ name: r.y, title: r.y + "년", v: [r.ni, r.adj], rows: [["자산으로 올린 연구비", F.num(r.cap, 1) + "억"], ["무형자산상각", F.num(r.amort, 1) + "억"]] })), [["공시 순이익", "--mark-muted"], ["모두 비용으로 처리했다면", "--input"]], { bw: 42 });
  }

  function table(id, head, rows) {
    const t = $(id); t.textContent = "";
    t.appendChild(F.el("thead", {}, [F.el("tr", {}, head.map((h, i) => F.el("th", { class: i ? null : "txt", text: h })))]));
    t.appendChild(F.el("tbody", {}, rows.map((r) => F.el("tr", { class: r.cls || null }, r.c.map((c, i) => i ? F.el("td", { class: c && c.cls ? c.cls : null, text: c && c.t !== undefined ? c.t : c }) : F.el("th", { scope: "row", text: c }))))));
  }
  function tables() {
    const n = I.naura, k = I.kema, r = (x, m) => F.pct(m / x.rev, 1), chg = (a, b, d) => F.pctSigned(b / a - 1, d == null ? 1 : d);
    const line = (nm, f, d) => ({ c: [nm, F.num(f(n["9M25"]), 1), F.num(f(n["9M26"]), 1), chg(f(n["9M25"]), f(n["9M26"])), F.num(f(k["9M25"]), 2), F.num(f(k["9M26"]), 2), chg(f(k["9M25"]), f(k["9M26"]))], cls: d });
    table("t-pl", ["억 위안", "나우라 25.1~9", "26.1~9", "증감", "커마텍 25.1~9", "26.1~9", "증감"], [line("매출", (x) => x.rev, "tot"), line("매출총이익", (x) => x.rev - x.cogs), line("판매비·관리비", (x) => x.sell + x.adm), line("연구비(비용 처리분)", (x) => x.rd), line("영업이익(한국식)", C.core, "tot"),
      { c: ["　이익률", r(n["9M25"], C.core(n["9M25"])), r(n["9M26"], C.core(n["9M26"])), F.pp(C.core(n["9M26"]) / n["9M26"].rev - C.core(n["9M25"]) / n["9M25"].rev), r(k["9M25"], C.core(k["9M25"])), r(k["9M26"], C.core(k["9M26"])), F.pp(C.core(k["9M26"]) / k["9M26"].rev - C.core(k["9M25"]) / k["9M25"].rev)] },
      line("정부보조금 등 기타수익", (x) => x.oth), line("지배주주 순이익", (x) => x.nip, "tot")]);
    const iv = D.inv, days = (inv, cogs) => F.num(inv / cogs * 273, 0) + "일";
    table("t-inv", ["재고", "기준일", "원가(억 위안)", "평가충당금", "충당 비율", "9월 말 재고 회전"], [{ c: ["나우라", iv.naura.t, F.num(iv.naura.gross, 1), F.num(iv.naura.prov, 2), F.pct(iv.naura.prov / iv.naura.gross, 2), days(D.bal.naura.inv[1], n["9M26"].cogs)] }, { c: ["커마텍", iv.kema.t, F.num(iv.kema.gross, 2), F.num(iv.kema.prov, 2), F.pct(iv.kema.prov / iv.kema.gross, 1), days(D.bal.kema.inv[1], k["9M26"].cogs)] }]);
    const h = D.heater, s = D.struct;
    table("t-heat", ["반도체용 제품", "2023년", "2024년", "2025년 1~9월", "비고"], [
      { cls: "grp", c: ["세라믹 히터", "", "", "", ""] },
      { c: ["판매 수량(개)"].concat(Object.keys(h).map((y) => F.num(h[y].n))).concat(["2025년은 아홉 달"]) },
      { cls: "tot", c: ["개당 단가(만 위안)"].concat(Object.keys(h).map((y) => F.num(C.price(h[y]), 1))).concat(["1년 새 " + F.pctSigned(C.price(h["9M25"]) / C.price(h["2024"]) - 1, 0)]) },
      { c: ["매출(억 위안)"].concat(Object.keys(h).map((y) => F.num(h[y].rev / 1e4, 2))).concat([""]) },
      { cls: "grp", c: ["구조부품(링·원통·노즐 등)", "", "", "", ""] },
      { c: ["판매 수량(만 개)"].concat(Object.keys(s).map((y) => F.num(s[y].n / 1e4, 1))).concat([""]) },
      { c: ["개당 단가(위안)"].concat(Object.keys(s).map((y) => F.num(C.price(s[y]) * 1e4, 0))).concat([""]) },
      { c: ["매출(억 위안)"].concat(Object.keys(s).map((y) => F.num(s[y].rev / 1e4, 2))).concat([""]) }]);
    const nm = { "2022": "2022년", "2023": "2023년", "2024": "2024년", "9M25": "2025년 1~9월" };
    table("t-link", ["기간", "커마텍이 나우라에 판 금액(억 위안)", "커마텍 매출 중 비중", "나우라 매출원가 중 비중", "커마텍 상위 5개 고객 비중"], C.link(D).map((r) => ({ c: [nm[r.k], F.num(r.sales, 2), F.pct(r.dep, 1), F.pct(r.cost, 1), F.pct(r.top5, 1)] })));
  }

  /* 히터 이익률과 견줄 막대 */
  const HM = C.heaterMargin(D.semi9m25);
  function drawMargin() {
    const rows = [["히터·정전척(역산)", HM.g, "--accent"], ["그 밖의 반도체용 부품", D.semi9m25.gmEx, "--mark-muted"], ["증설 사업의 회사 가정", P.pub.gm, "--input"], ["표면처리 서비스", 0.2087, "--mark-muted"]], H = 36 * rows.length + 10;
    const fr = F.plotFrame($("c-margin"), H, "제품별 매출총이익률"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), l = W < 520 ? 128 : 160, X = (v) => l + v / 0.8 * (W - l - 54);
    rows.forEach((r, i) => {
      const y = 6 + 36 * i;
      F.svgText(svg, l - 10, y + 18, r[0], { "text-anchor": "end", class: "lab" });
      F.svgEl("rect", { class: "rv-bar", x: l, y: y + 3, width: X(r[1]) - l, height: 22, rx: 3, fill: F.css(r[2]) }, svg);
      F.svgText(svg, X(r[1]) + 7, y + 18, F.pct(r[1], 1), { class: "val" });
      const h = F.svgEl("rect", { class: "hit", x: 0, y: y, width: W, height: 32 }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: r[0], rows: [["매출총이익률", F.pct(r[1], 1)]] }));
    });
  }

  /* 증설 사업 계산기 */
  function drawProj() {
    const e = Number($("i-e").value) / 100, h = Number($("i-h").value) / 100, p = 1 + Number($("i-p").value) / 100, o = { heat: h, ph: p, pe: p }, r = C.project(D, Object.assign({ esc: e }, o)), wacc = D.kaixin.wacc, need = C.solveEsc(D, wacc, o);
    $("v-e").textContent = F.num(e * P.unit.esc) + "개"; $("v-h").textContent = F.num(h * P.unit.heater) + "개"; $("v-p").textContent = F.pctSigned(p - 1, 0);
    const H = 310, fr = F.plotFrame($("c-proj"), H, "정전척 판매량과 사업 수익률"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), pad = { l: 46, r: 16, t: 14, b: 42 }, lo = -0.15, hi = 0.25;
    const X = (v) => pad.l + v * (W - pad.l - pad.r), Y = (v) => pad.t + (hi - Math.max(lo, Math.min(hi, v))) / (hi - lo) * (H - pad.t - pad.b);
    [-0.1, 0, 0.1, 0.2].forEach((t) => { F.svgEl("line", { class: t === 0 ? "base" : "grid", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, pad.l - 6, Y(t) + 4, F.pct(t, 0), { "text-anchor": "end" }); });
    [0, 500, 1000, 1500, 2000, 2500].forEach((u) => F.svgText(svg, X(u / 2500), H - 22, F.num(u), { "text-anchor": u === 2500 ? "end" : u ? "middle" : "start" }));
    F.svgText(svg, W - pad.r, H - 5, "다 지은 뒤 해마다 파는 정전척(개)", { "text-anchor": "end", class: "lab" });
    F.svgEl("line", { class: "ref", x1: pad.l, x2: W - pad.r, y1: Y(wacc), y2: Y(wacc) }, svg);
    F.svgText(svg, pad.l + 6, Y(wacc) - 6, "비교 기준 " + F.pct(wacc, 1), { class: "lab", style: HALO });
    const path = (oo) => { let d = ""; for (let i = 0; i <= 50; i++) { const v = C.project(D, Object.assign({ esc: i / 50 }, oo)).irr; if (v == null || v < lo) continue; d += (d ? "L" : "M") + X(i / 50).toFixed(1) + " " + Y(v).toFixed(1); } return d; };
    if (h !== 1 || p !== 1) F.svgEl("path", { class: "cline", d: path({}), stroke: F.css("--mark-muted") }, svg);
    F.svgEl("path", { class: "cline rv-line", d: path(o), stroke: F.css("--accent") }, svg);
    if (r.irr != null && r.irr > lo) {
      F.svgEl("circle", { cx: X(e), cy: Y(r.irr), r: 6, fill: F.css("--input"), stroke: F.css("--surface"), "stroke-width": 2 }, svg);
      F.svgText(svg, X(e) + (e > 0.6 ? -10 : 10), Y(r.irr) + 20, "수익률 " + F.pct(r.irr, 1), { class: "val", "text-anchor": e > 0.6 ? "end" : "start", style: HALO });
    }
    for (let i = 0; i <= 10; i++) { const v = i / 10, z = F.svgEl("rect", { class: "hit", x: X(v) - 14, y: pad.t, width: 28, height: H - pad.t - pad.b }, svg); F.wireHit(z, fr.plot, tip, () => { const q = C.project(D, Object.assign({ esc: v }, o)); return { title: "정전척 " + F.num(v * 2500) + "개", rows: [["내부수익률", q.irr == null ? "계산 안 됨" : F.pct(q.irr, 1)], ["연 매출", F.num(q.full.rev / 1e4, 2) + "억 위안"], ["연 순이익", F.num(q.full.ni / 1e4, 2) + "억 위안"]] }; }); }
    $("proj-note").textContent = "완공 뒤 한 해 매출 " + F.num(r.full.rev / 1e4, 2) + "억 위안, 매출총이익률 " + F.pct(r.full.gm, 1) + ", 순이익 " + (r.full.ni < 0 ? "−" : "") + F.num(Math.abs(r.full.ni) / 1e4, 2) + "억 위안입니다. " + (need == null ? "이 가격에서는 정전척을 계획의 1.5배 팔아도 비교 기준 12.6%에 닿지 못합니다." : need === 0 ? "이 조건에서는 정전척이 없어도 12.6%를 넘습니다." : "수익률이 12.6%가 되려면 정전척을 해마다 " + F.num(Math.round(need * 250) * 10) + "개 팔아야 합니다.") + (need != null && need > 1 ? " 계획한 2,500개보다 많습니다." : "");
  }

  function cards() {
    const box = $("ncards"); box.textContent = "";
    [["나우라(北方华创)", "사업보고서 34쪽", "393.5억 위안", "2025년 매출, 약 8.3조원", "중국에서 가장 큰 반도체 장비 회사입니다. 식각과 증착 장비가 각각 100억 위안을 넘고, 열처리·세정·이온주입까지 만듭니다. 2025년에 도포·현상 장비 회사 킹세미(芯源微)를 연결 자회사로 들였습니다."],
      ["커마텍(珂玛科技)", "반기보고서 13쪽", "10.7억 위안", "2025년 매출, 약 2,260억원", "장비 안에 들어가는 세라믹 부품 회사입니다. 웨이퍼를 데우는 히터를 중국에서 처음 양산한 축에 들고, 2026년 6월까지 2,000개 넘게 내보냈습니다. 2024년 8월 선전 창업판에 상장했습니다."]
    ].forEach((c) => box.appendChild(F.el("article", { class: "nc" }, [F.el("div", { class: "h" }, [F.el("b", { text: c[0] }), F.el("span", { text: c[1] })]), F.el("div", { class: "big" }, [c[2], F.el("small", { text: c[3] })]), F.el("p", { text: c[4] })])));
  }
  function checkList() {
    const ul = $("checks-list"); ul.textContent = "";
    window.Checks.run({ Fin: F, CnEquip: C, CnEquipData: D }).filter((r) => r.group === "나우라·커마텍 공시").forEach((r) => ul.appendChild(F.el("li", { class: r.ok ? "" : "bad", text: r.name + (r.detail ? " — " + r.detail : "") })));
    const p = $("src-list"); p.textContent = "자료: ";
    D.meta.sources.forEach((s, i) => { if (i) p.appendChild(document.createTextNode(", ")); p.appendChild(F.el("a", { href: s.url, text: s.title })); p.appendChild(document.createTextNode("(" + s.filed.replace(/-/g, ".") + ")")); });
    p.appendChild(document.createTextNode(". 원화는 2026년 3분기 평균 210.7원/위안으로 바꾼 어림값입니다. 공개 자료로 만든 분석 연습이며 투자 권유가 아니고, 제가 다니거나 다닌 회사의 자료나 견해와 관계없습니다."));
  }

  function render() { drawGm(); drawBridge("c-br-n", "naura", 1); drawBridge("c-br-k", "kema", 2); drawRd(); drawMargin(); drawProj(); }
  cards(); tables(); checkList(); render(); F.onRedraw(render);
  ["i-e", "i-h", "i-p"].forEach((id) => $(id).addEventListener("input", drawProj));
  const hm = (c, k) => C.core(D.is[c][k]) / D.is[c][k].rev * 100;
  window.Report.heroFig(document.querySelector(".rpt-hero"), { type: "rows", title: "매출 100원에서 남긴 본업 이익", unit: "한국식 영업이익률, 각 해 1~9월", dec: 1, suffix: "%",
    data: [["나우라", "naura"], ["커마텍", "kema"]].flatMap((c) => [{ l: c[0], s: "2025년", v: hm(c[1], "9M25") }, { l: c[0], s: "2026년", v: hm(c[1], "9M26"), hi: 1 }]) });
  window.Report.toc("#toc", ".rpt-body > section");
  window.Report.reveal("[data-rv]");
})();
