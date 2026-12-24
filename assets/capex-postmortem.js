/* 투자 되짚기 화면: 그림과 표를 assets/engines/capexpost.js(자료와 계산)로 그린다 */
(function () {
  "use strict";
  const F = window.Fin, C = window.CapexPost;
  if (!F || !C || !document.getElementById("c-gantt")) return;
  const $ = F.$, D = C.DATA, HALO = "paint-order: stroke; stroke: var(--surface); stroke-width: 4px";
  const dot = (d) => d.replace(/-/g, "."), ym = (d) => d.slice(0, 4) + "년 " + Number(d.slice(5, 7)) + "월", eok = (v) => F.num(Math.round(v)) + "억원";

  /* 투자 기간: 처음 기한, 늘어난 기간, 고친 날 */
  function drawGantt() {
    const rowH = 50, top = 40, n = D.projects.length, H = top + rowH * n + 30, fr = F.plotFrame($("c-gantt"), H, "투자마다 처음 기한과 고친 기한"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), narrow = W < 560;
    const l = narrow ? 92 : 128, r = narrow ? 58 : 64, t0 = C.T("2020-01-01"), t1 = C.T("2029-01-01"), X = (d) => l + (C.T(d) - t0) / (t1 - t0) * (W - l - r);
    for (let y = 2020; y <= 2029; y++) {
      const x = X(y + "-01-01");
      F.svgEl("line", { class: "grid", x1: x, x2: x, y1: top - 6, y2: H - 26 }, svg);
      if (y < 2029 && !(narrow && y % 2)) F.svgText(svg, X(y + "-07-01"), H - 9, narrow ? "’" + String(y).slice(2) : y, { "text-anchor": "middle", class: "lab" });
    }
    [[D.signal, "포드 연기 2023.10.26", "end", -6], [D.asof, "오늘", "start", 6]].forEach((m) => {
      F.svgEl("line", { class: "ref", x1: X(m[0]), x2: X(m[0]), y1: 20, y2: H - 26 }, svg);
      F.svgText(svg, X(m[0]) + m[3], 28, m[1], { "text-anchor": m[2], class: "lab" });
    });
    D.projects.forEach((p, i) => {
      const y = top + rowH * i, end = p.due[p.due.length - 1], x0 = X(p.start), x1 = X(p.due[0]), x2 = X(end), late = p.due.length > 1;
      F.svgText(svg, l - 10, y + 17, p.name, { "text-anchor": "end", class: "lab", "font-weight": 700 });
      F.svgText(svg, l - 10, y + 32, p.who, { "text-anchor": "end", class: "lab" });
      F.svgEl("rect", { class: "rv-bar", x: x0, y: y + 8, width: x1 - x0, height: 20, rx: 3, fill: F.css("--mark-muted") }, svg);
      if (late) F.svgEl("rect", { class: "rv-bar", x: x1 + 2, y: y + 8, width: x2 - x1 - 2, height: 20, rx: 3, fill: F.css("--accent") }, svg);
      p.fix.forEach((d) => { const x = X(d); F.svgEl("path", { d: "M" + x + " " + (y + 10) + "l8 8l-8 8l-8 -8z", fill: F.css("--ink"), stroke: F.css("--surface"), "stroke-width": 2 }, svg); });
      F.svgText(svg, x2 + (p.fix.some((d) => Math.abs(X(d) - x2) < 10) ? 12 : 6), y + 22, p.open ? "미정" : p.done ? "두 달 일찍" : end.slice(0, 4) + "년 말", { class: "val", style: HALO });
      const h = F.svgEl("rect", { class: "hit", x: 0, y: y, width: W, height: rowH }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: p.name + "(" + p.who + ")", rows: [["시작", dot(p.start)], ["처음 기한", ym(p.due[0])]].concat(late ? [["고친 기한", p.open ? "미정" : ym(end)]] : []).concat(p.fix.map((d) => ["계획을 고친 날", dot(d)])).concat(p.done ? [["첫 장비 반입", ym(p.done)]] : []) }));
    });
  }

  /* 가동률: 공시한 누적 평균과 되푼 석 달치 */
  const YS = ["2024", "2025", "2026"], NAMES = ["1분기", "상반기", "1~9월", "연간"];
  function drawUtil() {
    const H = 320, fr = F.plotFrame($("c-util"), H, "SK온 공장 가동률"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), narrow = W < 560, pad = { l: 44, r: narrow ? 14 : 24, t: 18, b: 30 };
    const X = (y) => pad.l + 8 + (y - 2022) / 4.75 * (W - pad.l - pad.r - 8), Y = (v) => pad.t + (1 - v) * (H - pad.t - pad.b);
    [0, 0.25, 0.5, 0.75, 1].forEach((t) => { F.svgEl("line", { class: t ? "grid" : "base", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, pad.l - 6, Y(t) + 4, F.pct(t, 0), { "text-anchor": "end" }); });
    for (let y = 2022; y <= 2026; y++) F.svgText(svg, X(y + (y === 2026 ? 0.375 : 0.5)), H - 9, y, { "text-anchor": "middle", class: "lab" });
    const ap = X(2023 + 354 / 365);
    F.svgEl("line", { class: "ref", x1: ap, x2: ap, y1: pad.t, y2: Y(0) }, svg);
    F.svgText(svg, ap - 6, Y(0.08), narrow ? "서산 공시" : "서산 투자 공시 2023.12.20", { "text-anchor": "end", class: "lab" });
    ["2022", "2023"].forEach((y) => {
      const v = D.util[y], x0 = X(Number(y)) + 3, x1 = X(Number(y) + 1) - 3;
      F.svgEl("path", { class: "cline", d: "M" + x0 + " " + Y(v) + "H" + x1, stroke: F.css("--mark-muted"), style: "stroke-width: 4px" }, svg);
      F.svgText(svg, (x0 + x1) / 2, Y(v) - 10, F.pct(v, 1), { "text-anchor": "middle", class: "val" });
      const h = F.svgEl("rect", { class: "hit", x: x0, y: pad.t, width: x1 - x0, height: H - pad.t - pad.b }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: y + "년", rows: [["연간 평균", F.pct(v, 1)]] }));
    });
    YS.forEach((y) => {
      const cum = D.util[y], q = C.quarterly(cum, 0), at = (i) => X(Number(y) + (i + 0.5) / 4);
      [[cum, "--mark-muted"], [q, "--accent"]].forEach((s) => {
        F.svgEl("path", { class: "cline rv-line", d: s[0].map((v, i) => (i ? "L" : "M") + at(i) + " " + Y(v)).join(""), stroke: F.css(s[1]) }, svg);
        s[0].forEach((v, i) => { if (i || s[1] === "--accent") F.svgEl("circle", { cx: at(i), cy: Y(v), r: 4, fill: F.css(s[1]), stroke: F.css("--surface"), "stroke-width": 2 }, svg); });
      });
      if (y === "2024") { F.svgText(svg, at(1) + 8, Y(cum[1]) - 8, "누적 " + F.pct(cum[1], 0), { class: "val", style: HALO }); F.svgText(svg, at(1) - 2, Y(q[1]) + 22, "2분기 " + F.pct(q[1], 0), { "text-anchor": "middle", class: "val", style: HALO }); }
      if (y === "2026") F.svgText(svg, at(2), Y(cum[2]) - 12, F.pct(cum[2], 1), { "text-anchor": "middle", class: "val", style: HALO });
      cum.forEach((v, i) => {
        const w = (X(1) - X(0)) / 4, h = F.svgEl("rect", { class: "hit", x: at(i) - w / 2, y: pad.t, width: w, height: H - pad.t - pad.b }, svg);
        F.wireHit(h, fr.plot, tip, () => ({ title: y + "년 " + (i + 1) + "분기", rows: [["공시한 " + NAMES[i] + " 평균", F.pct(v, 1), F.css("--mark-muted")], ["석 달만 되푼 값", F.pct(q[i], 1), F.css("--accent")]] }));
      });
    });
  }

  /* 가로 막대 */
  function hbars(id, label, rows, fmt, max) {
    const rowH = 46, H = rowH * rows.length + 8, fr = F.plotFrame($(id), H, label), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), l = W < 520 ? 116 : 160, hi = max || Math.max.apply(null, rows.map((r) => r.v)), X = (v) => l + v / hi * (W - l - 74);
    F.svgEl("line", { class: "base", x1: l, x2: l, y1: 2, y2: H - 4 }, svg);
    rows.forEach((r, i) => {
      const y = 4 + rowH * i;
      F.svgText(svg, l - 10, y + 17, r.l, { "text-anchor": "end", class: "lab", "font-weight": 700 });
      F.svgText(svg, l - 10, y + 32, r.s, { "text-anchor": "end", class: "lab" });
      if (r.v) F.svgEl("rect", { class: "rv-bar", x: l, y: y + 8, width: Math.max(2, X(r.v) - l), height: 22, rx: 3, fill: F.css(r.c || "--accent") }, svg);
      F.svgText(svg, X(r.v) + 8, y + 24, fmt(r.v), { class: "val" });
      const h = F.svgEl("rect", { class: "hit", x: 0, y: y, width: W, height: rowH - 4 }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: r.l + (r.s ? " · " + r.s : ""), rows: r.tip }));
    });
  }
  const drawLate = () => hbars("c-late", "정정 공시와 투자 기한 사이의 날", C.leads(D).map((x, i) => ({ l: x.l, s: x.s, v: x.n, tip: [["고친 날", dot(D.fixes[i].on)], ["그때의 기한", dot(D.fixes[i].due)]] })), (v) => v ? v + "일 전" : "기한 당일");
  const drawTon = () => hbars("c-ton", "연간 용량 1톤당 투자액", D.pohang.map((x, i) => ({ l: x.l, s: F.num(x.i) + "억원 ÷ " + F.num(x.t / 1e4, 1) + "만 톤", v: x.i / x.t * 1e4, c: i === 2 ? "--accent" : "--mark-muted", tip: [["투자액", eok(x.i)], ["연간 용량", F.num(x.t) + "톤"]] })), (v) => F.num(v));

  /* 나눠 짓기 계산기 */
  function drawGate() {
    const p = Number($("i-p").value) / 100, s = Number($("i-s").value) / 100, r = Number($("i-r").value) / 100, I = D.seosan.plan, half = D.seosan.spent / I;
    $("v-p").textContent = F.pct(p, 0); $("v-s").textContent = F.pct(s, 1); $("v-r").textContent = F.pct(r, 0);
    const H = 310, fr = F.plotFrame($("c-gate"), H, "나눠 짓는 추가 비용의 한도"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), pad = { l: 48, r: 18, t: 16, b: 42 }, hi = 0.8;
    const X = (v) => pad.l + v / 0.6 * (W - pad.l - pad.r), Y = (v) => pad.t + (hi - Math.min(hi, v)) / hi * (H - pad.t - pad.b);
    [0, 0.2, 0.4, 0.6, 0.8].forEach((t) => { F.svgEl("line", { class: t ? "grid" : "base", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, pad.l - 6, Y(t) + 4, F.pct(t, 0), { "text-anchor": "end" }); });
    [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].forEach((t) => F.svgText(svg, X(t), H - 22, F.pct(t, 0), { "text-anchor": t === 0.6 ? "end" : "middle" }));
    F.svgText(svg, W - pad.r, H - 5, "수요가 어긋날 확률", { "text-anchor": "end", class: "lab" });
    const path = (ss) => { let d = ""; for (let i = 0; i <= 60; i++) { const v = C.breakEven({ p: i / 100, r: r, s: ss }); if (v > hi) break; d += (i ? "L" : "M") + X(i / 100).toFixed(1) + " " + Y(v).toFixed(1); } return d; };
    F.svgEl("path", { class: "cline", d: path(half), stroke: F.css("--mark-muted") }, svg);
    F.svgEl("path", { class: "cline rv-line", d: path(s), stroke: F.css("--accent") }, svg);
    const b = C.breakEven({ p: p, r: r, s: s }), top = b > hi, left = p > 0.35;
    F.svgEl("circle", { cx: X(p), cy: Y(b), r: 6, fill: F.css("--input"), stroke: F.css("--surface"), "stroke-width": 2 }, svg);
    F.svgText(svg, X(p) + (left ? -12 : -10), Y(b) + (top ? 18 : -10), "한도 " + F.pct(b, 1), { class: "val", "text-anchor": "end", style: HALO });
    for (let i = 1; i <= 12; i++) { const v = i / 20, z = F.svgEl("rect", { class: "hit", x: X(v) - 12, y: pad.t, width: 24, height: H - pad.t - pad.b }, svg); F.wireHit(z, fr.plot, tip, () => ({ title: "어긋날 확률 " + F.pct(v, 0), rows: [["지금 조건의 한도", F.pct(C.breakEven({ p: v, r: r, s: s }), 1), F.css("--accent")], ["절반(53%) 쓰고 멈출 때", F.pct(C.breakEven({ p: v, r: r, s: half }), 1), F.css("--mark-muted")]] })); }
    const a = C.compare({ p: p, r: r, s: s, x: 0 });
    $("gate-note").textContent = "어긋날 확률을 곱한 기대손실은 한 번에 지으면 " + eok(a.once * I) + ", 나눠 지으면 " + eok(a.staged * I) + "입니다. 차이 " + eok((a.once - a.staged) * I) + "이 나눠 짓는 데 쓸 수 있는 돈입니다. 추가 비용은 수요가 맞아 끝까지 지을 때만 내므로 투자액의 " + F.pct(b, 1) + "(" + eok(b * I) + ")까지입니다.";
  }

  function table(id, head, rows, cls) {
    const t = $(id), cell = (c, i) => F.el(i ? "td" : "th", { scope: i ? null : "row", class: i ? cls : null, text: c }); t.textContent = "";
    t.appendChild(F.el("thead", {}, [F.el("tr", {}, head.map((h, i) => F.el("th", { class: i && !cls ? null : "txt", scope: "col", text: h })))]));
    t.appendChild(F.el("tbody", {}, rows.map((r) => F.el("tr", {}, r.map(cell)))));
  }
  function tables() {
    const S = D.seosan;
    table("t-all", ["투자", "처음 계획", "지금", "공개된 이유"], [
      ["서산 2·3공장", "1조 7,534억원, 2025년 말", "9,364억원 집행 뒤 보류, 기한 2026년 말", "경영환경 변화"],
      ["포항 CAM9", "4,732억원·5만 4,000톤, 2024년 말", "부지 조성까지, 기한 2028년 말", "수요 변동성에 따른 속도 조정"],
      ["켄터키 2공장", "켄터키 1·테네시와 함께 129GWh, 2026년 가동", "2023년 10월 연기, 합작은 2025년 12월 정리 발표", "전기차 수요 둔화"],
      ["포항 인조흑연", "2,177억원·1만 6,000톤, 2023년", "4,612억원·1만 3,000톤, 완공 시점 미정", "설비 개선과 물가 상승(금액 변경)"],
      ["청주 M15X", "건물 5조 3,000억원, 2025년 11월 준공", "2025년 10월 첫 장비 반입, 2026년 2월 웨이퍼 투입", "수요 증가로 앞당김"]], "txt");
    table("t-size", ["투자", "멈출 때까지 한 일", "묶인 돈", "잃은 것"], [
      ["포항 CAM9", "부지 조성", "금액 미공개", "시간 4년. 대신 투자를 4년 미뤄 아낀 돈이 현재가치로 최대 " + eok(C.delayValue(D.cam9.plan, D.cam9.years, 0.08)) + "(할인율 8% 가정)"],
      ["서산 2·3공장", "2공장 개조 대부분, 3공장 부지·토목", eok(S.spent) + "(계획의 " + F.pct(S.spent / S.plan, 0) + ")", "3공장이 도는 날까지 해마다 최대 " + eok(S.spent * 0.05) + "의 자금 비용(금리 5% 가정)"],
      ["켄터키 1·2공장", "1공장 가동, 2공장 건물", "합작 투자(두 회사 114억 달러 계획의 일부)", "SK온 손상 약 4조 2,000억원, 포드도 2025년 말 약 30억 달러 손상"]], "txt");
    table("t-good", ["", "청주 M15X", "베트남 인조흑연", "서산 3공장"], [
      ["먼저 승인한 것", "건물 5조 3,000억원. 장비는 차례로", "1단계 3,570억원", "2공장 교체와 3공장을 묶어 1조 7,534억원"],
      ["팔 곳", "고객이 여러 해 계약을 요구", "1조 149억원 공급계약(2027~2032년)", "신규 수주 대응. 확정 물량은 공개되지 않음"],
      ["다음 단계를 여는 조건", "수요에 맞춘 장비 투자", "추가 주문", "공개되지 않음"],
      ["지금", "가동 중", "2028년 양산 목표", "보류"]], "txt");
    table("t-ask", ["물을 것", "왜 묻나", "통과 기준의 예"], [
      ["1. 고객이 최근 60일 안에 자기 투자를 바꿨나", "서산은 공시 55일 전에 신호가 있었습니다", "바꿨다면 확정 물량을 문서로 다시 받는다"],
      ["2. 새 용량의 몇 %가 계약돼 있나", "\"수요가 늘 것\"은 물량이 아닙니다", "장비를 넣기 전에 절반 이상"],
      ["3. 가동률은 최근 석 달만 떼어 봐도 높은가", "누적 평균은 떨어지는 것을 늦게 보여 줍니다", "누적과 석 달치를 함께 보고"],
      ["4. 멈출 수 있는 지점이 어디고, 그때 묶인 돈은 얼마인가", "손실의 크기를 정한 것은 이 금액이었습니다", "부지·건물·장비마다 금액과 되찾을 돈을 적는다"],
      ["5. 톤당·GWh당 투자비가 승인 때보다 얼마나 올랐나", "포항은 계획을 고칠 때마다 올라 2.6배가 됐습니다", "20% 넘게 오르면 처음부터 다시 심의"],
      ["6. 다른 제품으로 돌려 쓸 수 있나", "서산 2공장은 일부를 에너지저장장치용으로 바꿨습니다", "바꾸는 비용과 기간을 미리 견적"]], "txt");
  }
  function checkList() {
    const ul = $("checks-list");
    window.Checks.run({ Fin: F, CapexPost: C }).filter((r) => r.group === "투자 되짚기").forEach((r) => ul.appendChild(F.el("li", { class: r.ok ? "" : "bad", text: r.name + (r.detail ? " — " + r.detail : "") })));
    const p = $("src-list"); p.textContent = "자료: ";
    D.sources.forEach((s, i) => { if (i) p.appendChild(document.createTextNode(", ")); p.appendChild(F.el("a", { href: s[1], text: s[0] })); });
    p.appendChild(document.createTextNode(". 공개 자료로 만든 분석 연습이며 투자 권유가 아니고, 제가 다니거나 다닌 회사의 자료나 견해와 관계없습니다."));
  }
  function render() { drawGantt(); drawUtil(); drawLate(); drawTon(); drawGate(); }
  tables(); checkList(); render(); F.onRedraw(render);
  ["i-p", "i-s", "i-r"].forEach((id) => $(id).addEventListener("input", drawGate));
  const U = D.util, last = (y) => U[y][U[y].length - 1] * 100;
  window.Report.heroFig(document.querySelector(".rpt-hero"), { type: "bars", title: "SK온 공장 가동률", unit: "그해 평균, 2026년은 1~9월. 서산 투자는 2023년 12월", dec: 1, suffix: "%",
    data: [{ l: "2022", v: U["2022"] * 100 }, { l: "2023", v: U["2023"] * 100, hi: 1 }, { l: "2024", v: last("2024") }, { l: "2025", v: last("2025") }, { l: "2026", v: last("2026") }] });
  window.Report.toc("#toc", ".rpt-body > section");
  window.Report.reveal("[data-rv]");
})();
