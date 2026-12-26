/* 대우조선해양 화면: 그림과 표를 assets/engines/dsme.js(자료와 계산)로 그린다 */
(function () {
  "use strict";
  const F = window.Fin, C = window.Dsme;
  if (!F || !C || !document.getElementById("c-ver")) return;
  const $ = F.$, D = C.DATA, HALO = "paint-order: stroke; stroke: var(--surface); stroke-width: 4px";
  const n0 = (v) => (v < 0 ? "−" : "") + F.num(Math.abs(Math.round(v))), eok = (v) => n0(v) + "억원", p1 = (v) => F.pct(v, 1);

  /* 묶음 막대: groups [{ l, s, v: [..], tip }], 0선 위아래 */
  function grouped(id, label, groups, colors, names, H) {
    const fr = F.plotFrame($(id), H, label), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), narrow = W < 560, pad = { l: narrow ? 8 : 58, r: 8, t: 24, b: 46 };
    const all = groups.flatMap((g) => g.v), T = F.niceTicks(Math.min(0, Math.min.apply(null, all)), Math.max(0, Math.max.apply(null, all)), 5).ticks, lo = T[0], hi = T[T.length - 1];
    const Y = (v) => pad.t + (hi - v) / (hi - lo) * (H - pad.t - pad.b), gw = (W - pad.l - pad.r) / groups.length, bw = Math.min(62, gw * 0.36);
    T.forEach((t) => { F.svgEl("line", { class: t ? "grid" : "base", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); if (!narrow) F.svgText(svg, pad.l - 6, Y(t) + 4, n0(t), { "text-anchor": "end" }); });
    groups.forEach((g, i) => {
      const cx = pad.l + gw * (i + 0.5);
      g.v.forEach((v, k) => {
        const x = cx + (k ? 2 : -bw - 2), y = Y(v);
        F.svgEl("path", { class: "rv-bar", d: F.barPath(x, bw, Y(0), y, 3), fill: F.css(colors[k]) }, svg);
        F.svgText(svg, x + bw / 2, v < 0 ? y + 14 : y - 6, n0(v), { "text-anchor": "middle", class: "val", style: HALO });
      });
      F.svgText(svg, cx, H - (g.s ? 22 : 12), g.l, { "text-anchor": "middle", class: "lab", "font-weight": 700 });
      if (g.s) F.svgText(svg, cx, H - 7, g.s, { "text-anchor": "middle", class: "lab" });
      const h = F.svgEl("rect", { class: "hit", x: cx - gw / 2, y: 0, width: gw, height: H }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: g.l, rows: g.v.map((v, k) => [names[k], eok(v), F.css(colors[k])]) }));
    });
  }
  const PAIR = ["--mark-muted", "--accent"], NM = ["영업이익", "영업현금흐름"];
  const drawVer = () => grouped("c-ver", "공시 세 번의 영업이익과 영업현금흐름", D.versions.map((v) => ({ l: v.l, s: v.d.slice(0, 7).replace("-", "."), v: [C.sum(v.op), C.sum(v.cfo)] })), PAIR, NM, 310);
  const drawYear = () => grouped("c-year", "해마다 영업이익과 영업현금흐름", D.years.map((y, i) => ({ l: y + "년", v: [D.dsme.op[i], D.dsme.cfo[i]] })), PAIR, NM, 300);

  function drawGap() {
    const g = C.gap(D), rows = [["미청구공사 − 초과청구공사", g.net], ["매출채권(장기 포함)", g.ar], ["재고", g.inv], ["그 밖", g.rest]];
    const rowH = 38, H = rowH * rows.length + 8, fr = F.plotFrame($("c-gap"), H, "이익과 현금의 차이가 쌓인 곳"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), l = W < 520 ? 150 : 190, lo = Math.min(0, g.rest), X = (v) => l + 56 + (v - lo) / (g.net - lo) * (W - l - 130);
    rows.forEach((r, i) => {
      const y = 4 + rowH * i, a = X(Math.min(0, r[1])), b = X(Math.max(0, r[1]));
      F.svgText(svg, l - 8, y + 22, r[0], { "text-anchor": "end", class: "lab", "font-weight": 700 });
      F.svgEl("rect", { class: "rv-bar", x: a, y: y + 6, width: b - a, height: 24, rx: 3, fill: F.css(r[1] < 0 ? "--mark-muted" : "--accent") }, svg);
      F.svgText(svg, r[1] < 0 ? a - 6 : b + 6, y + 22, n0(r[1]), { "text-anchor": r[1] < 0 ? "end" : "start", class: "val" });
      const h = F.svgEl("rect", { class: "hit", x: 0, y: y, width: W, height: rowH }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: r[0], rows: [["늘어난 금액", eok(r[1])], ["차이에서 차지하는 몫", F.pct(r[1] / g.gap, 0)]] }));
    });
    F.svgEl("line", { class: "base", x1: X(0), x2: X(0), y1: 2, y2: H - 2 }, svg);
  }

  /* 선 그림: series [{ n, v, c }], xs 이름 */
  function lines(id, label, xs, series, o) {
    const H = o.H || 310, fr = F.plotFrame($(id), H, label), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), pad = { l: 54, r: 26, t: 20, b: 30 };
    const all = series.flatMap((s) => s.v), T = F.niceTicks(Math.min(0, Math.min.apply(null, all)), Math.max.apply(null, all), 5).ticks, lo = T[0], hi = T[T.length - 1];
    const X = (i) => pad.l + 14 + i / (xs.length - 1) * (W - pad.l - pad.r - 14), Y = (v) => pad.t + (hi - v) / (hi - lo) * (H - pad.t - pad.b);
    T.forEach((t) => { F.svgEl("line", { class: t ? "grid" : "base", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, pad.l - 6, Y(t) + 4, o.tick(t), { "text-anchor": "end" }); });
    xs.forEach((x, i) => F.svgText(svg, X(i), H - 9, x, { "text-anchor": "middle", class: "lab" }));
    series.forEach((s) => {
      F.svgEl("path", { class: "cline rv-line", d: s.v.map((v, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1)).join(""), stroke: F.css(s.c), "stroke-dasharray": s.dash || null }, svg);
      s.v.forEach((v, i) => { F.svgEl("circle", { cx: X(i), cy: Y(v), r: 4, fill: F.css(s.c), stroke: F.css("--surface"), "stroke-width": 2 }, svg); if (s.show && s.show(i)) F.svgText(svg, X(i), Y(v) + ((typeof s.below === "function" ? s.below(i) : s.below) ? 18 : -9), o.fmt(v), { "text-anchor": "middle", class: "val", style: HALO }); });
    });
    xs.forEach((x, i) => { const w = (X(1) - X(0)), h = F.svgEl("rect", { class: "hit", x: X(i) - w / 2, y: pad.t, width: w, height: H - pad.t - pad.b }, svg); F.wireHit(h, fr.plot, tip, () => ({ title: x, rows: series.map((s) => [s.n, o.fmt(s.v[i]), F.css(s.c)]) })); });
  }
  const drawRatio = () => lines("c-ratio", "매출 대비 미청구공사", D.years.map((y) => y + "년"), [["hhi", "--mark-muted"], ["shi", "--input"], ["dsme", "--accent"]].map((k) => ({ n: D[k[0]].n, c: k[1], v: D[k[0]].due.map((v, i) => v / D[k[0]].rev[i]), show: (i) => i === 2 || i === 4, below: (i) => i === 2 ? k[0] === "dsme" : k[0] === "shi" })), { tick: (t) => F.pct(t, 0), fmt: p1 });

  function drawJob() {
    const u = Number($("i-u").value) / 100, h = Number($("i-h").value) / 100, a = C.poc({ u: u, h: h }), t = C.poc({ u: 0, h: h }), XS = ["시작", "1년째", "2년째", "3년째", "4년째(인도)"];
    $("v-u").textContent = F.pct(u, 0); $("v-h").textContent = F.pct(h, 0);
    const z = (r, k) => [0].concat(r.map((x) => x[k]));
    lines("c-job", "공사 한 건의 누적 이익과 누적 현금", XS, [{ n: "현금", v: z(a, "cash"), c: "--input", show: (i) => i === 3 }, { n: "원칙대로 적은 이익", v: z(t, "profit"), c: "--ink-2", dash: "5 4", show: (i) => i === 2, below: 1 }, { n: "장부 이익", v: z(a, "profit"), c: "--accent", show: (i) => i === 3 }], { tick: n0, fmt: n0 });
    const drop = a[3].profit - a[2].profit;
    $("job-note").textContent = "지금 조건: 3년째까지 장부 이익 " + eok(a[2].profit) + ", 4년째 한 해에 " + (Math.abs(drop) < 0.5 ? "더 적을 손실이 없습니다" : eok(drop)) + ". 1~3년째 이익이 원칙대로일 때보다 " + eok(a[2].profit - t[2].profit) + " 많아 보입니다. 예정원가는 마지막 해에 실제 값으로 바로잡는다고 봤습니다.";
    const H = 250, fr = F.plotFrame($("c-due"), H, "미청구공사의 두 몫"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), pad = { l: 54, r: 14, t: 22, b: 30 };
    const T = F.niceTicks(Math.min(0, Math.min.apply(null, t.map((x) => x.due))), Math.max.apply(null, a.map((x) => x.due)), 4).ticks, lo = T[0], hi = T[T.length - 1], Y = (v) => pad.t + (hi - v) / (hi - lo) * (H - pad.t - pad.b), gw = (W - pad.l - pad.r) / 4, bw = Math.min(90, gw * 0.5);
    T.forEach((v) => { F.svgEl("line", { class: v ? "grid" : "base", x1: pad.l, x2: W - pad.r, y1: Y(v), y2: Y(v) }, svg); F.svgText(svg, pad.l - 6, Y(v) + 4, n0(v), { "text-anchor": "end" }); });
    a.forEach((x, i) => {
      const cx = pad.l + gw * (i + 0.5), b = t[i].due;
      const seg = (v0, v1, c) => { if (Math.abs(v1 - v0) > 0.5) F.svgEl("rect", { x: cx - bw / 2, width: bw, y: Y(Math.max(v0, v1)), height: Math.abs(Y(v0) - Y(v1)), fill: F.css(c) }, svg); };
      if (b >= 0) { seg(0, b, "--mark-muted"); seg(b, x.due, "--accent"); } else { seg(0, Math.min(0, x.due), "--mark-muted"); if (x.due > b) seg(b, x.due, "--accent"); }
      F.svgText(svg, cx, Y(Math.max(0, x.due)) - 6, n0(x.due), { "text-anchor": "middle", class: "val" });
      F.svgText(svg, cx, H - 9, XS[i + 1], { "text-anchor": "middle", class: "lab" });
      const hit = F.svgEl("rect", { class: "hit", x: cx - gw / 2, y: 0, width: gw, height: H }, svg);
      F.wireHit(hit, fr.plot, tip, () => ({ title: XS[i + 1], rows: [["미청구공사", eok(x.due)], ["원칙대로일 때", eok(b), F.css("--mark-muted")], ["늘어난 몫", eok(x.due - b), F.css("--accent")]] }));
    });
  }

  function drawGrid() {
    const P = D.panel, rowH = 28, top = 26, H = top + rowH * P.length + 6, fr = F.plotFrame($("c-grid"), H, "회사마다 이익과 현금의 방향"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), narrow = W < 560, l = narrow ? 104 : 130, cw = (W - l - 4) / 12;
    for (let i = 0; i < 12; i++) F.svgText(svg, l + cw * (i + 0.5), 16, narrow ? "’" + (D.y0 + i - 2000) : D.y0 + i, { "text-anchor": "middle", class: "lab" });
    P.forEach((f, r) => {
      const y = top + rowH * r;
      F.svgText(svg, l - 8, y + 18, f.n, { "text-anchor": "end", class: "lab", "font-weight": 600 });
      f.op.forEach((v, i) => {
        const k = v < 0 ? "--accent" : f.cfo[i] < 0 ? "--input" : "--rule";
        F.svgEl("rect", { x: l + cw * i + 1.5, y: y + 2, width: cw - 3, height: rowH - 5, rx: 3, fill: F.css(k) }, svg);
        const h = F.svgEl("rect", { class: "hit", x: l + cw * i, y: y, width: cw, height: rowH }, svg);
        F.wireHit(h, fr.plot, tip, () => ({ title: f.n + " " + (D.y0 + i) + "년", rows: [["영업이익", eok(v)], ["영업현금흐름", eok(f.cfo[i])]] }));
      });
    });
  }

  function table(id, head, rows, txt) {
    const t = $(id); t.textContent = "";
    const cell = (c, i) => { const o = c && typeof c === "object" ? c : { t: c }; return F.el(i ? "td" : "th", { scope: i ? null : "row", class: [i && txt ? "txt" : "", o.c || ""].join(" ").trim() || null, text: o.t }); };
    t.appendChild(F.el("thead", {}, [F.el("tr", {}, head.map((h, i) => F.el("th", { class: i && !txt ? null : "txt", scope: "col", text: h })))]));
    t.appendChild(F.el("tbody", {}, rows.map((r) => r.grp ? F.el("tr", { class: "grp" }, [F.el("th", { colspan: head.length, scope: "colgroup", text: r.grp })]) : F.el("tr", {}, r.map(cell)))));
  }
  const m = (v) => ({ t: n0(v), c: v < 0 ? "neg" : "" });
  function tables() {
    const V = D.versions, row = (l, k) => [l].concat([0, 1].flatMap((y) => V.map((v) => m(v[k][y]))));
    table("t-ver", ["억원", "2013년 처음", "첫 정정", "두 번째 정정", "2014년 처음", "첫 정정", "두 번째 정정"], [row("매출", "rev"), row("영업이익", "op"), row("순이익", "ni"), row("미청구공사", "due"), row("자본총계", "eq"), row("영업현금흐름", "cfo")]);
    const co = (k) => { const f = D[k], bad = f.op.map((v, i) => v > 0 && f.cfo[i] < 0); return [{ grp: f.n }, ["영업이익"].concat(f.op.map(m)), ["영업현금흐름"].concat(f.cfo.map((v, i) => ({ t: n0(v), c: bad[i] ? "sig" : v < 0 ? "neg" : "" }))), ["미청구공사 − 초과청구공사"].concat(f.due.map((v, i) => m(v - f.over[i])))]; };
    const d = co("dsme"); d.push(["장기 매출채권"].concat(D.dsme.lar.map(m)));
    table("t-sig", ["억원, 처음 공시"].concat(D.years.map((y) => y + "년")), d.concat(co("shi"), co("hhi")));
    const a = C.test(D.panel, 2), b = C.test(D.panel, 1), r = (x) => x[1] + "번 중 " + x[0] + "번 (" + F.pct(x[0] / x[1], 0) + ")";
    table("t-test", ["", "2년 안에 영업적자(미리 정한 기준)", "다음 해에 영업적자(나중에 본 기준)"], [["흑자인데 현금 적자, 두 해 연속", r(a.T.A), r(b.T.A)], ["흑자인데 현금 적자, 한 해", r(a.T.B), r(b.T.B)], ["흑자이고 현금도 흑자", r(a.T.none), r(b.T.none)], ["신호가 쓸모없어도 이만큼 차이 날 확률(p값)", a.pAny.toFixed(2), b.pAny.toFixed(3)]]);
    table("t-agent", ["누가", "볼 수 있었거나 정할 수 있었던 것", "확인된 일", "출처"], [
      ["경영진", "공사마다 앞으로 들 원가. 이 숫자가 이익을 정합니다", "예정원가를 줄여 매출을 늘려 적었고, 전임 대표이사와 재무 책임자의 유죄가 확정됐습니다", "대법원 판결 공시"],
      ["대주주(산업은행)", "출자회사의 분식을 찾는 재무이상치 분석시스템", "2013년 2월 뒤로 대우조선해양을 분석하지 않았습니다. 감사원이 돌려 보니 2013·2014년 모두 가장 위험한 5등급이었습니다", "감사원 발표(보도)"],
      ["이사회", "투자와 수주 안건의 승인", "산업은행 출신 재무 책임자 등이 모든 안건에 찬성했습니다", "감사원 발표(보도)"],
      ["성과급", "지급 기준이 된 이익", "부풀린 실적을 바탕으로 임원 " + D.bonus.exec + "억원, 직원 " + F.num(D.bonus.staff) + "억원의 성과급이 나갔습니다", "감사원 발표(보도)"],
      ["투자자와 채권자", "사업보고서의 현금흐름표", "영업현금 적자는 처음 공시부터 그대로 적혀 있었습니다", "사업보고서"]], 1);
    table("t-rule", ["무엇을", "어떻게", "움직이는 기준의 예"], [
      ["1. 이익과 현금의 차이", "공사별 누적 이익과 누적 현금을 한 표에 놓고 차이의 까닭을 적게 합니다", "두 해 연속 흑자이면서 현금 적자면 공사별 원가를 다시 셉니다"],
      ["2. 예정원가가 바뀐 기록", "바꾼 날, 금액, 바꾼 사람과 근거를 남기고 재무 부서가 따로 확인합니다", "한 분기에 3% 넘게 내려가면 현장이 아닌 사람이 다시 추정합니다"],
      ["3. 미청구공사", "계약서의 대금 일정으로 설명되는 몫과 남는 몫을 나눕니다", "설명되지 않는 몫이 그 공사 매출의 5%를 넘으면 매출을 멈춥니다"],
      ["4. 1년 넘은 받을 돈", "발주처마다 갚을 능력과 담보를 적습니다", "한 해에 두 배가 되면 손실을 먼저 잡고 봅니다"],
      ["5. 성과급", "이익의 일부는 현금이 들어온 뒤에 줍니다", "공사가 끝날 때까지 절반을 미루고, 이익이 고쳐지면 돌려받습니다"],
      ["6. 경보 장치", "결과뿐 아니라 돌리지 않은 회사의 목록도 이사회에 올립니다", "분기마다 빠진 곳이 있으면 까닭을 적습니다"]], 1);
    const f = V[0], z = V[2], K = D.court, S = D.sfc, sf = (i) => S.before[i] - S.after[i];
    table("t-fact", ["많이 적은 금액, 억원", "무엇을", "2013년", "2014년"], [
      ["감사원(2016.6)", "영업이익", "4,407", "10,935"], ["대법원 판결", "영업이익", n0(K.op[1]), n0(K.op[2])], ["회사의 두 번째 정정", "영업이익(연결)", n0(f.op[0] - z.op[0]), n0(f.op[1] - z.op[1])],
      ["증권선물위원회", "순이익(별도)", n0(sf(5)), n0(sf(6))], ["대법원 판결", "연말 자기자본", n0(K.eq[1]), n0(K.eq[2])], ["회사의 두 번째 정정", "연말 자본총계(연결)", n0(f.eq[0] - z.eq[0]), n0(f.eq[1] - z.eq[1])], ["증권선물위원회", "연말 자기자본(별도)", n0(S.eqBefore[5] - S.eqAfter[5]), n0(S.eqBefore[6] - S.eqAfter[6])]]);
  }
  function checkList() {
    const ul = $("checks-list");
    window.Checks.run({ Fin: F, Dsme: C }).filter((r) => r.group === "대우조선해양").forEach((r) => ul.appendChild(F.el("li", { class: r.ok ? "" : "bad", text: r.name + (r.detail ? " — " + r.detail : "") })));
    const p = $("src-list"); p.textContent = "자료: ";
    D.sources.map((s) => [s[0] + "(DART)", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=" + s[1]]).concat(D.press).forEach((s, i) => { if (i) p.appendChild(document.createTextNode(", ")); p.appendChild(F.el("a", { href: s[1], text: s[0] })); });
    p.appendChild(document.createTextNode(". 13곳의 숫자는 OpenDART 전체 재무제표에서 받았습니다. 공개 자료로 만든 분석 연습이며 투자 권유가 아니고, 제가 다니거나 다닌 회사의 자료나 견해와 관계없습니다."));
  }
  function render() { drawVer(); drawYear(); drawGap(); drawJob(); drawRatio(); drawGrid(); }
  tables(); checkList(); render(); F.onRedraw(render);
  ["i-u", "i-h"].forEach((id) => $(id).addEventListener("input", drawJob));
  const jo = (a) => C.sum(a) / 1e4;
  window.Report.heroFig(document.querySelector(".rpt-hero"), { type: "rows", title: "다섯 해를 더하면", unit: "조원, 2010~2014년 합계, 처음 공시한 숫자", dec: 1, data: [{ l: "영업이익", v: jo(D.dsme.op) }, { l: "순이익", v: jo(D.dsme.ni) }, { l: "영업현금흐름", v: jo(D.dsme.cfo), hi: 1 }] });
  window.Report.toc("#toc", ".rpt-body > section");
  window.Report.reveal("[data-rv]");
})();
