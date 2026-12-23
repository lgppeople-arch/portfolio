/* 반도체 8대 공정 화면(tools/semi-cos.html #s-steps). 자료 assets/data/semi-steps.js, 이익률은 assets/data/semi-kr.js. 단면 그림은 직접 그린 개념도(비율은 실제와 다름) */
(function () {
  "use strict";
  const F = window.Fin, $ = F.$, el = F.el, S = window.SEMI_STEPS, K = window.SEMI_KR;
  if (!S || !$("s8-tabs")) return;
  const ALL = S.steps.concat([S.between]);
  const NAT = { us: "미국", tw: "대만", kr: "한국", jp: "일본", eu: "유럽", ot: "홍콩" };
  const opm = {}; K.cos.forEach((c) => { opm[c.name] = c.op25 / c.rev25 * 100; });

  /* ---------- 단면 그림(320 × 180). big이면 이름표를 붙인다 ---------- */
  function draw(id, big) {
    const svg = F.svgEl("svg", { viewBox: "0 0 320 180", class: "s8-svg", "aria-hidden": "true" });
    const R = (x, y, w, h, c, o) => F.svgEl("rect", Object.assign({ x: x, y: y, width: w, height: h, class: c }, o || {}), svg);
    const P = (d, c) => F.svgEl("path", { d: d, class: c }, svg);
    const C = (x, y, r, c) => F.svgEl("circle", { cx: x, cy: y, r: r, class: c }, svg);
    const T = (x, y, s, a) => { if (big) F.svgEl("text", { x: x, y: y, class: "s8-t", "text-anchor": a || "middle" }, svg).textContent = s; };
    const arrow = (x, y1, y2, c) => P("M" + x + " " + y1 + "V" + y2 + "M" + (x - 5) + " " + (y2 - 7) + "L" + x + " " + y2 + "L" + (x + 5) + " " + (y2 - 7), "s8-l " + (c || ""));
    const base = () => R(20, 125, 280, 40, "s8-si");
    const GAP = [[90, 130], [190, 230]], SOLID = [[20, 90], [130, 190], [230, 300]];
    if (id === "wafer") {
      C(100, 88, 74, "s8-si");
      for (let i = -3; i <= 2; i++) for (let j = -3; j <= 2; j++) { const x = 100 + i * 20 + 1, y = 88 + j * 20 + 1; if (Math.hypot(Math.max(Math.abs(x - 100), Math.abs(x + 18 - 100)), Math.max(Math.abs(y - 88), Math.abs(y + 18 - 88))) < 71) R(x, y, 18, 18, i === 0 && j === -1 ? "s8-cu" : "s8-die"); }
      P("M96 162L100 154L104 162Z", "s8-bg");
      T(196, 40, "300mm 웨이퍼", "start"); T(196, 76, "칩 한 개(다이)", "start"); if (big) P("M121 77L192 72", "s8-l thin");
    } else if (id === "oxid") {
      base(); R(20, 108, 280, 17, "s8-ox"); [70, 130, 190, 250].forEach((x) => arrow(x, 56, 98, "in"));
      T(160, 44, "산소 · 수증기(고온)"); T(160, 121, "산화막"); T(160, 150, "실리콘");
    } else if (id === "photo") {
      base(); R(20, 108, 280, 17, "s8-ox"); R(20, 88, 280, 20, "s8-pr"); GAP.forEach((g) => R(g[0], 88, g[1] - g[0], 20, "s8-prx"));
      SOLID.forEach((g) => R(g[0], 42, g[1] - g[0], 9, "s8-mask")); GAP.forEach((g) => { [g[0] + 9, g[0] + 20, g[0] + 31].forEach((x) => P("M" + x + " 16V86", "s8-l ray")); });
      T(55, 36, "마스크"); T(160, 14, "빛"); T(55, 102, "감광액"); T(160, 121, "산화막"); T(160, 150, "실리콘");
    } else if (id === "etch") {
      base(); SOLID.forEach((g) => { R(g[0], 108, g[1] - g[0], 17, "s8-ox"); R(g[0], 88, g[1] - g[0], 20, "s8-pr"); });
      GAP.forEach((g) => { [g[0] + 12, g[0] + 28].forEach((x) => arrow(x, 40, 120, "ac")); });
      T(160, 30, "플라즈마"); T(55, 102, "감광액"); T(160, 102, "남는 곳"); T(160, 150, "실리콘");
    } else if (id === "dep") {
      base(); GAP.forEach((g) => P("M" + (g[0] - 4) + " 125H" + (g[1] + 4) + "Q" + (g[1] + 2) + " 146 " + (g[0] + 20) + " 146Q" + (g[0] - 2) + " 146 " + (g[0] - 4) + " 125Z", "s8-dop"));
      SOLID.forEach((g) => R(g[0], 108, g[1] - g[0], 17, "s8-ox"));
      P("M20 100H98V117H122V100H198V117H222V100H300V108H230V125H190V108H130V125H90V108H20Z", "s8-film");
      GAP.forEach((g) => arrow(g[0] + 20, 44, 92, "ac")); [160, 265].forEach((x) => arrow(x, 58, 94, "in"));
      T(110, 36, "이온"); T(210, 36, "이온"); T(265, 50, "막 재료 가스"); T(55, 92, "새 박막"); T(160, 160, "불순물을 넣은 자리");
    } else if (id === "metal") {
      base(); GAP.forEach((g) => P("M" + (g[0] - 4) + " 125H" + (g[1] + 4) + "Q" + (g[1] + 2) + " 146 " + (g[0] + 20) + " 146Q" + (g[0] - 2) + " 146 " + (g[0] - 4) + " 125Z", "s8-dop"));
      R(20, 46, 280, 79, "s8-ox"); GAP.forEach((g) => { R(g[0] + 12, 92, 16, 33, "s8-w"); R(g[0] - 8, 74, 56, 18, "s8-cu"); });
      R(152, 60, 16, 0, "s8-cu"); R(202, 58, 16, 16, "s8-cu"); R(60, 40, 200, 18, "s8-cu");
      T(160, 53, "구리 배선"); T(160, 87, "절연막"); T(160, 112, "텅스텐 기둥"); T(160, 158, "실리콘(소자)");
    } else if (id === "eds") {
      base(); for (let i = 0; i < 5; i++) { R(28 + i * 54, 112, 48, 13, i === 3 ? "s8-bad" : "s8-die"); [12, 30].forEach((d) => R(28 + i * 54 + d, 108, 7, 4, "s8-cu")); }
      R(110, 34, 100, 18, "s8-mask"); P("M130 52L151 107M150 52L169 107", "s8-l cu"); arrow(230, 34, 62, "in");
      T(160, 28, "프로브카드"); T(214, 104, "불량"); T(160, 150, "자르기 전 웨이퍼");
    } else if (id === "pkg") {
      R(60, 118, 200, 16, "s8-pcb"); P("M80 118V40Q80 34 86 34H234Q240 34 240 40V118Z", "s8-mold");
      for (let k = 0; k < 4; k++) { R(110, 98 - k * 17, 100, 12, "s8-si2"); [125, 150, 175, 195].forEach((x) => R(x - 2, 98 - k * 17 + 12, 4, 5, "s8-cu")); }
      [125, 150, 175, 195].forEach((x) => R(x - 1.5, 47, 3, 63, "s8-cu")); [80, 112, 144, 176, 208, 240].forEach((x) => C(x, 141, 7, "s8-w"));
      T(272, 70, "쌓은 칩", "start"); if (big) P("M212 72L268 66", "s8-l thin"); T(56, 60, "수지", "end"); T(56, 130, "기판", "end"); T(160, 168, "볼(바깥과 연결)");
    } else {
      base(); R(20, 113, 280, 12, "s8-ox"); [60, 110, 160, 210, 260].forEach((x) => R(x - 14, 101, 28, 12, "s8-cu"));
      P("M60 30Q48 50 48 58A12 12 0 0 0 72 58Q72 50 60 30Z", "s8-drop"); P("M146 74q-9 -11 0 -20t0 -20M162 74q-9 -11 0 -20t0 -20M178 74q-9 -11 0 -20t0 -20", "s8-l ac"); C(258, 48, 16, "s8-lens"); P("M258 64V96", "s8-l in dash"); P("M270 60L284 74", "s8-l in");
      T(60, 88, "세정"); T(160, 92, "열처리"); T(226, 40, "계측", "end"); T(160, 150, "공정 사이의 웨이퍼");
    }
    return svg;
  }

  /* ---------- 단계 단추와 설명 ---------- */
  function chips(list) {
    const box = el("div", { class: "tchips" });
    list.forEach((c) => {
      const m = c[1] === "kr" ? opm[c[0]] : undefined;
      const b = el("button", { type: "button", class: "tchip r-" + c[1], title: "설명으로 이동" }, [c[0], el("small", { text: NAT[c[1]] + (m == null ? "" : " · 이익률 " + m.toFixed(0) + "%") })]);
      b.addEventListener("click", () => window.SEMI_GO(c[0], c[1], c[2]));
      box.appendChild(b);
    });
    return box;
  }
  /* 따로 분석한 회사는 이름에서 그 리포트로 이어진다 */
  function linked(t) {
    const p = el("p"), m = t.split("나우라(002371)");
    m.forEach((x, i) => { if (i) p.appendChild(el("a", { href: "naura-kematek.html", text: "나우라(002371)" })); p.appendChild(document.createTextNode(x)); });
    return p;
  }
  const tabs = $("s8-tabs"), host = $("s8-panels");
  ALL.forEach((s) => {
    const mid = s.id === "mid";
    const b = el("button", { type: "button", role: "tab", id: "s8-t-" + s.id, "aria-controls": "s8-p-" + s.id, class: "s8-tab" + (mid ? " mid" : "") });
    if (!mid) b.appendChild(draw(s.id, false));
    b.appendChild(el("span", { class: "s8-n", text: String(s.n) })); b.appendChild(el("b", { text: s.name })); b.appendChild(el("small", { text: s.tag }));
    b.addEventListener("click", () => pick(s.id));
    tabs.appendChild(b);

    const p = el("div", { class: "s8-panel", role: "tabpanel", id: "s8-p-" + s.id, "aria-labelledby": "s8-t-" + s.id, tabindex: "0" });
    const fig = el("div", { class: "s8-fig" }); fig.appendChild(draw(s.id, true));
    fig.appendChild(el("dl", { class: "s8-w2" }, s.word.map((w) => el("div", {}, [el("dt", { text: w[0] }), el("dd", { text: w[1] })]))));
    p.appendChild(fig);
    const t = el("div", { class: "s8-txt" }, [el("h3", { text: (mid ? "" : s.n + ". ") + s.name }), el("p", { class: "s8-one", text: s.one }), el("ol", {}, s.how.map((h) => el("li", { text: h }))), el("p", {}, [el("b", { text: "돈이 들어오는 때 " }), s.money])]);
    p.appendChild(t);
    const w = el("div", { class: "s8-who" });
    if (s.eq.length) { w.appendChild(el("span", { class: "s8-k", text: "장비" })); w.appendChild(chips(s.eq)); }
    if (s.mat.length) { w.appendChild(el("span", { class: "s8-k", text: s.id === "pkg" ? "소켓·위탁 조립" : "소재·부품" })); w.appendChild(chips(s.mat)); }
    w.appendChild(el("span", { class: "s8-k", text: "한국" })); w.appendChild(el("p", { text: s.kr }));
    w.appendChild(el("span", { class: "s8-k", text: "중국 상장사" })); w.appendChild(linked(s.cn));
    p.appendChild(w); host.appendChild(p);
  });
  function pick(id, focus) {
    ALL.forEach((s) => {
      const on = s.id === id, b = $("s8-t-" + s.id);
      b.setAttribute("aria-selected", on ? "true" : "false"); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus();
      $("s8-p-" + s.id).classList.toggle("on", on);
    });
  }
  tabs.addEventListener("keydown", (e) => {
    const i = ALL.findIndex((s) => $("s8-t-" + s.id) === document.activeElement), n = ALL.length;
    const to = { ArrowRight: (i + 1) % n, ArrowDown: (i + 1) % n, ArrowLeft: (i + n - 1) % n, ArrowUp: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
    if (i < 0 || to == null) return;
    e.preventDefault(); pick(ALL[to].id, true);
  });
  pick("wafer");

  /* ---------- 공정별 국내 회사의 2025년 영업이익률 ---------- */
  function drawOpm() {
    const rows = ALL.filter((s) => S.main[s.id]), RH = 54, fr = F.plotFrame($("c-steps"), rows.length * RH + 30, "공정별 국내 회사의 2025년 영업이익률"), svg = fr.svg;
    const L = 92, x = (v) => L + (v + 5) / 60 * (fr.W - L - 78), bot = rows.length * RH;
    [0, 20, 40].forEach((v) => { F.svgEl("line", { x1: x(v), x2: x(v), y1: 6, y2: bot, stroke: F.css("--rule") }, svg); F.svgEl("text", { x: x(v), y: bot + 18, class: "val", "text-anchor": "middle" }, svg).textContent = v + "%"; });
    rows.forEach((s, i) => {
      const y = i * RH + 38, d = S.main[s.id].map((n) => [n, opm[n]]).sort((a, b) => a[1] - b[1]), a = d[0], z = d[d.length - 1];
      F.svgEl("text", { x: 0, y: y - 20, class: "qlab" }, svg).textContent = (s.id === "mid" ? "사이 공정" : s.n + ". " + s.name) + " · " + d.length + "곳";
      F.svgEl("line", { x1: x(a[1]), x2: x(z[1]), y1: y, y2: y, stroke: F.css("--mark-muted"), "stroke-width": 2 }, svg);
      d.forEach((c) => { const o = F.svgEl("circle", { cx: x(c[1]), cy: y, r: 5.5, fill: F.css("--accent"), stroke: F.css("--surface"), "stroke-width": 1.5 }, svg); F.svgEl("title", {}, o).textContent = c[0] + " " + c[1].toFixed(1) + "%"; });
      F.svgEl("text", { x: x(a[1]) - 10, y: y + 4, class: "lab", "text-anchor": "end" }, svg).textContent = a[0];
      F.svgEl("text", { x: x(z[1]) + 10, y: y + 4, class: "lab" }, svg).textContent = z[0];
    });
    $("s8-list").textContent = rows.map((s) => (s.id === "mid" ? "사이 공정" : s.name) + ": " + S.main[s.id].slice().sort((a, b) => opm[b] - opm[a]).map((n) => n + " " + opm[n].toFixed(1) + "%").join(", ")).join(" / ");
  }
  drawOpm();
  F.onRedraw(drawOpm);
})();
