/* 두 인수(코웨이·홈플러스) 화면: 그림과 표를 assets/engines/pebuyout.js(자료와 계산)로 그린다 */
(function () {
  "use strict";
  const F = window.Fin, C = window.PeBuyout;
  if (!F || !C || !document.getElementById("c-fixed")) return;
  const $ = F.$, D = C.DATA, HALO = "paint-order: stroke; stroke: var(--surface); stroke-width: 4px";
  const eok = (v) => F.num(Math.round(v)) + "억원", jo = (v) => { const n = Math.round(v), a = Math.floor(n / 1e4), b = n % 1e4; return a ? a + "조" + (b ? " " + F.num(b) + "억" : "") + "원" : F.num(n) + "억원"; };
  const yl = (y, narrow) => narrow ? "’" + String(y).slice(2) : String(y);

  /* 세로축 눈금과 바탕선 */
  function yAxis(svg, W, pad, ticks, Y, fmt) {
    ticks.forEach((t) => { F.svgEl("line", { class: t ? "grid" : "base", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, pad.l - 6, Y(t) + 4, fmt(t), { "text-anchor": "end" }); });
  }

  /* 인수용 회사가 받은 배당과 낸 이자 */
  function drawSpc() {
    const H = 280, fr = F.plotFrame($("c-spc"), H, "코웨이홀딩스가 받은 배당과 낸 이자"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), pad = { l: 50, r: 10, t: 22, b: 30 }, gw = (W - pad.l - pad.r) / D.spc.length, bw = Math.min(34, gw * 0.34), hi = 1400, Y = (v) => pad.t + (hi - v) / hi * (H - pad.t - pad.b);
    yAxis(svg, W, pad, [0, 400, 800, 1200], Y, (t) => F.num(t));
    D.spc.forEach((r, k) => {
      const cx = pad.l + gw * (k + 0.5);
      [[r.div, "--accent", cx - bw - 1], [r.int, "--mark-muted", cx + 1]].forEach((s) => {
        F.svgEl("path", { class: "rv-bar", d: F.barPath(s[2], bw, Y(0), Y(s[0]), 3), fill: F.css(s[1]) }, svg);
        F.svgText(svg, s[2] + bw / 2, Y(s[0]) - 6, F.num(s[0]), { "text-anchor": "middle", class: "val" });
      });
      F.svgText(svg, cx, H - 9, r.y, { "text-anchor": "middle", class: "lab" });
      const h = F.svgEl("rect", { class: "hit", x: cx - gw / 2, y: pad.t, width: gw, height: H - pad.t - pad.b }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: r.y + "년", rows: [["받은 배당", eok(r.div), F.css("--accent")], ["이자비용", eok(r.int), F.css("--mark-muted")], ["연말 차입금", eok(r.debt)], ["주주에게 준 돈", eok(r.out)]] }));
    });
  }

  /* 이자 + 임차료 */
  function drawFixed() {
    const B = D.home.map(C.burden), H = 330, fr = F.plotFrame($("c-fixed"), H, "홈플러스가 해마다 낸 이자와 임차료"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), narrow = W < 560, pad = { l: 50, r: 8, t: 34, b: 30 };
    const gap = 0.6, gw = (W - pad.l - pad.r) / (B.length + gap), bw = Math.min(46, gw * 0.68), hi = 7000, Y = (v) => pad.t + (hi - v) / hi * (H - pad.t - pad.b), at = (k) => pad.l + gw * (k + 0.5 + (k > 1 ? gap : 0));
    yAxis(svg, W, pad, [0, 2000, 4000, 6000], Y, (t) => F.num(t));
    const cut = (at(1) + at(2)) / 2;
    F.svgEl("line", { class: "ref", x1: cut, x2: cut, y1: 14, y2: Y(0) }, svg);
    F.svgText(svg, cut + 5, 22, "인수 2015.10", { class: "lab" });
    B.forEach((b, k) => {
      const x = at(k) - bw / 2;
      F.svgEl("rect", { class: "rv-bar", x: x, y: Y(b.rent), width: bw, height: Y(0) - Y(b.rent), fill: F.css("--mark-muted") }, svg);
      F.svgEl("path", { class: "rv-bar", d: F.barPath(x, bw, Y(b.rent) - 2, Y(b.fixed), 3), fill: F.css("--accent") }, svg);
      F.svgText(svg, at(k), Y(b.fixed) - 7, F.pct(b.share, 1).replace(narrow ? "%" : "", ""), { "text-anchor": "middle", class: "val", style: HALO });
      F.svgText(svg, at(k), H - 9, yl(b.y, narrow), { "text-anchor": "middle", class: "lab" });
      const h = F.svgEl("rect", { class: "hit", x: at(k) - gw / 2, y: pad.t, width: gw, height: H - pad.t - pad.b }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: b.y + "년도", rows: [["차입 이자", eok(b.interest), F.css("--accent")], ["임차료", eok(b.rent), F.css("--mark-muted")], ["합계", eok(b.fixed)], ["매출 대비", F.pct(b.share, 1)], ["낼 현금 ÷ 낼 돈", F.num(b.cover, 2) + "배"]].concat(D.home[k].debt ? [["연말 차입금", eok(D.home[k].debt)]] : []) }));
    });
  }

  /* 들어온 돈과 나간 돈 */
  function drawLedger() {
    const L = C.ledger(D), rows = [["장사로 번 현금", L.earned, 1], ["부동산을 판 돈", L.sold, 1], ["그 밖의 돈", L.other, 1], ["빚을 갚은 돈", L.repaid], ["차입 이자", L.interest], ["점포·설비 투자", L.capex], ["우선주·배당", L.pref], ["늘어난 현금", L.change]];
    const rowH = 36, H = rowH * rows.length + 22, fr = F.plotFrame($("c-ledger"), H, "홈플러스의 현금이 들어온 곳과 나간 곳"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), l = W < 520 ? 104 : 140, X = (v) => l + v / L.sold * (W - l - 66), inn = L.earned + L.sold + L.other;
    F.svgEl("line", { class: "base", x1: l, x2: l, y1: 2, y2: H - 4 }, svg);
    rows.forEach((r, i) => {
      const y = 4 + rowH * i + (r[2] ? 0 : 14);
      F.svgText(svg, l - 10, y + 20, r[0], { "text-anchor": "end", class: "lab", "font-weight": 700 });
      F.svgEl("rect", { class: "rv-bar", x: l, y: y + 5, width: Math.max(2, X(r[1]) - l), height: 22, rx: 3, fill: F.css(r[2] ? "--input" : "--accent") }, svg);
      F.svgText(svg, X(r[1]) + 8, y + 21, F.num(Math.round(r[1])), { class: "val" });
      const h = F.svgEl("rect", { class: "hit", x: 0, y: y, width: W, height: rowH - 4 }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: r[0], rows: [["금액", jo(r[1])], [r[2] ? "들어온 돈 가운데" : "나간 돈 가운데", F.pct(r[1] / inn, 1)]] }));
    });
    F.svgEl("line", { class: "grid", x1: 0, x2: W, y1: 4 + rowH * 3 + 6, y2: 4 + rowH * 3 + 6 }, svg);
  }

  /* 홈플러스와 이마트를 견주는 선 그림. 홈플러스는 인수 전·후를 끊어 그린다 */
  function pair(id, label, f, ticks, digits, ends) {
    const H = 310, fr = F.plotFrame($(id), H, label), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), narrow = W < 560, pad = { l: 46, r: narrow ? 40 : 48, t: 18, b: 30 }, lo = ticks[0], hi = ticks[ticks.length - 1];
    const X = (y) => pad.l + 10 + (y - 2013) / 11 * (W - pad.l - pad.r - 10), Y = (v) => pad.t + (hi - v) / (hi - lo) * (H - pad.t - pad.b);
    yAxis(svg, W, pad, ticks, Y, (t) => F.pct(t, 0));
    for (let y = 2013; y <= 2024; y++) if (!narrow || y % 2) F.svgText(svg, X(y), H - 9, yl(y, narrow), { "text-anchor": "middle", class: "lab" });
    F.svgEl("line", { class: "ref", x1: X(2015.3), x2: X(2015.3), y1: pad.t, y2: H - pad.b }, svg);
    const path = (rows) => rows.map((r, i) => (i ? "L" : "M") + X(r.y).toFixed(1) + " " + Y(f(r)).toFixed(1)).join("");
    F.svgEl("path", { class: "cline rv-line", d: path(D.emart), stroke: F.css("--mark-muted") }, svg);
    [["a"], ["b"], ["c"]].forEach((b) => F.svgEl("path", { class: "cline rv-line", d: path(D.home.filter((r) => b.includes(r.basis))), stroke: F.css("--accent") }, svg));
    [[D.emart, "--mark-muted"], [D.home, "--accent"]].forEach((s) => {
      s[0].forEach((r) => F.svgEl("circle", { cx: X(r.y), cy: Y(f(r)), r: 3.5, fill: F.css(s[1]), stroke: F.css("--surface"), "stroke-width": 1.5 }, svg));
      const e = s[0][s[0].length - 1], v = f(e), o = f((s[0] === D.home ? D.emart : D.home).slice(-1)[0]), near = Math.abs(Y(v) - Y(o)) < 16;
      F.svgText(svg, X(e.y) + 8, Y(v) + 4 + (near ? (v >= o ? -7 : 9) : 0), F.pct(v, digits), { class: "val" });
    });
    ends.forEach((t) => F.svgText(svg, X(t[0]), Y(t[1]) + (t[3] || 0), t[2], { "text-anchor": "middle", class: "lab", style: HALO }));
    D.emart.forEach((e) => {
      const r = D.home.find((x) => x.y === e.y), w = (X(1) - X(0)), h = F.svgEl("rect", { class: "hit", x: X(e.y) - w / 2, y: pad.t, width: w, height: H - pad.t - pad.b }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: e.y + "년", rows: [["홈플러스", r ? F.pct(f(r), 1) : "연결 자료 없음", F.css("--accent")], ["이마트", F.pct(f(e), 1), F.css("--mark-muted")]] }));
    });
  }
  const drawCapex = () => pair("c-capex", "매출 대비 유형자산 투자", (r) => r.capex / r.rev, [0, 0.02, 0.04, 0.06, 0.08], 1, [[2018, 0.0506, "이마트", -12], [2017, 0.0082, "홈플러스", 20]]);
  const drawMargin = () => pair("c-margin", "영업이익률", (r) => r.op / r.rev, [-0.06, -0.03, 0, 0.03, 0.06, 0.09], 1, [[2017, 0.0513, "이마트", -14], [2016.6, 0.0404, "홈플러스", 24]]);

  /* 버티는 햇수 계산기 */
  function drawLife() {
    const q = { debt: Number($("i-debt").value), d: Number($("i-d").value) / 100, s: Number($("i-s").value), y: Number($("i-y").value) / 100 };
    q.s = Math.min(q.s, q.debt);
    $("v-debt").textContent = q.debt ? jo(q.debt) : "없음"; $("v-d").textContent = F.pct(q.d, 1); $("v-s").textContent = q.s ? jo(q.s) : "없음"; $("v-y").textContent = F.pct(q.y, 2);
    const n = 20, S = C.simulate(q, n), T = C.life(q), H = 310, fr = F.plotFrame($("c-life"), H, "벌이와 꼭 나가는 돈"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), pad = { l: 54, r: 16, t: 18, b: 42 }, hi = 12000;
    const X = (t) => pad.l + t / n * (W - pad.l - pad.r), Y = (v) => pad.t + (hi - Math.min(hi, v)) / hi * (H - pad.t - pad.b);
    yAxis(svg, W, pad, [0, 3000, 6000, 9000, 12000], Y, (t) => F.num(t));
    [0, 5, 10, 15, 20].forEach((t) => F.svgText(svg, X(t), H - 22, t, { "text-anchor": "middle" }));
    F.svgText(svg, W - pad.r, H - 5, "인수 뒤 햇수", { "text-anchor": "end", class: "lab" });
    F.svgEl("path", { class: "cline", d: "M" + X(0) + " " + Y(S[0].f) + "H" + X(n), stroke: F.css("--input") }, svg);
    F.svgEl("path", { class: "cline rv-line", d: S.map((p, i) => (i ? "L" : "M") + X(p.t).toFixed(1) + " " + Y(p.e).toFixed(1)).join(""), stroke: F.css("--accent") }, svg);
    if (T <= n) {
      F.svgEl("line", { class: "ref", x1: X(T), x2: X(T), y1: Y(S[0].f), y2: Y(0) }, svg);
      F.svgEl("circle", { cx: X(T), cy: Y(S[0].f), r: 6, fill: F.css("--ink"), stroke: F.css("--surface"), "stroke-width": 2 }, svg);
      F.svgText(svg, X(T) + (T > 16 ? -10 : 10), Y(S[0].f) - 12, F.num(T, 1) + "년", { class: "val", "text-anchor": T > 16 ? "end" : "start", style: HALO });
    }
    S.forEach((p) => { const w = X(1) - X(0), h = F.svgEl("rect", { class: "hit", x: X(p.t) - w / 2, y: pad.t, width: w, height: H - pad.t - pad.b }, svg); F.wireHit(h, fr.plot, tip, () => ({ title: p.t + "년 뒤", rows: [["벌이", eok(p.e), F.css("--accent")], ["꼭 나가는 돈", eok(p.f), F.css("--input")], ["남는 돈", eok(p.e - p.f)]] })); });
    const base = C.life(Object.assign({}, q, { debt: 16178, s: 0 })), word = (t) => t === Infinity ? "끝없이" : F.num(t, 1) + "년을";
    $("life-note").textContent = "이 조건에서 꼭 나가는 돈은 한 해 " + eok(S[0].f) + "이고, " + word(T) + " 버팁니다. 인수 전 빚 1조 6,178억원이라면 " + word(base) + " 버팁니다. 10년을 버티는 빚의 한도는 " + (C.debtLimit(10, q) > 0 ? "약 " + jo(Math.round(C.debtLimit(10, q) / 100) * 100) : "없습니다. 빚이 없어도 10년을 버티지 못합니다") + (C.debtLimit(10, q) > 0 ? "입니다." : ".") + (q.s ? " 판 점포의 임차료율이 금리 5%" + (q.y > C.BASE.i ? "보다 높아 매각이 부담을 늘립니다." : q.y < C.BASE.i ? "보다 낮아 매각이 부담을 줄입니다." : "와 같아 매각해도 부담은 그대로입니다.") : "");
  }

  function table(id, head, rows, cls) {
    const t = $(id), cell = (c, i) => F.el(i ? "td" : "th", { scope: i ? null : "row", class: i ? cls : null, text: c }); t.textContent = "";
    t.appendChild(F.el("thead", {}, [F.el("tr", {}, head.map((h, i) => F.el("th", { class: i && !cls ? null : "txt", scope: "col", text: h })))]));
    t.appendChild(F.el("tbody", {}, rows.map((r) => F.el("tr", {}, r.map(cell)))));
  }
  function tables() {
    const p = D.spcDeal, c0 = D.coway[0];
    table("t-deal", ["", "코웨이", "홈플러스"], [
      ["누가 팔았나", "웅진그룹. 자금난으로 내놓아 회생절차 중에 마무리", "영국 테스코. 본사의 빚을 줄이려고 매각"],
      ["산 때와 몫", "2013년 1월, 지분 30.9%", "2015년 10월, 지분 전부"],
      ["값", jo(p.price) + "(취득원가)", "약 7조 2,000억원(떠안은 빚 포함, MBK 발표)"],
      ["투자자가 넣은 돈", jo(p.equity), jo(D.homeDeal.investors) + "(전환사채로 넣어 주식으로 바꿈)"],
      ["인수 뒤 빚", "회사 " + jo(c0.debt) + " + 인수용 회사 " + jo(p.loan), jo(D.homeDebt0)],
      ["빚 ÷ 한 해 영업이익", F.num((c0.debt + p.loan) / c0.op, 1) + "배", F.num(D.homeDebt0 / D.home[1].op, 1) + "배"],
      ["인수 빚이 놓인 곳", "인수용 회사. 코웨이는 상장사로 남아 배당만", "2019년도 합병으로 점포를 운영하는 회사 안"],
      ["영업이익의 방향", "인수 뒤 2018년까지 대체로 늘었음", "인수 직전 해에 이미 29% 줄었음"],
      ["결말", "2019년 3월 웅진에 매각", "2025년 3월 회생절차, 2026년 11월 전면 휴업"]], "txt");
    const ys = [2020, 2021, 2022, 2023, 2024].map((y) => D.home.find((r) => r.y === y)), m = (v) => (v < 0 ? "−" : "") + F.num(Math.abs(v));
    table("t-cash", ["억원"].concat(ys.map((r) => r.y + "년도")), [
      ["영업활동 현금흐름(공시)"].concat(ys.map((r) => m(r.ocf))),
      ["재무활동에 적힌 카드대금 상환"].concat(ys.map((r) => m(-r.card))),
      ["리스부채 원금"].concat(ys.map((r) => m(-r.lp))),
      ["조정한 현금"].concat(ys.map((r) => m(r.ocf - r.card - r.lp)))]);
    table("t-ask", ["물을 것", "왜 묻나", "통과 기준의 예"], [
      ["1. 벌이가 최근 5년 속도로 계속 줄면 몇 년을 버티나", "홈플러스의 벌이는 해마다 5.3%씩 줄었습니다", "빌린 돈의 만기보다 두 배 이상"],
      ["2. 이자와 임차료를 더하면 벌이의 얼마인가", "빚만 보면 임차료로 옮겨 간 부담이 안 보입니다", "벌이가 두 배 이상"],
      ["3. 판 점포를 다시 빌리는 임차료율이 금리보다 낮은가", "높으면 팔수록 고정으로 나가는 돈이 늡니다", "높으면 팔고 닫을 점포만 판다"],
      ["4. 인수 빚을 회사가 언제 떠안게 되나", "합병 뒤에는 이익이 줄어도 이자가 그대로입니다", "회사의 빚 배율이 정한 선을 넘으면 합병하지 않는다"],
      ["5. 경쟁사만큼 투자하고도 빚을 갚나", "인수 뒤 네 해 동안 투자 비율이 이마트의 4분의 1 안팎이었습니다", "경쟁사 비율의 투자를 먼저 빼고 상환 계획을 짠다"],
      ["6. 영업현금에서 카드대금과 리스 원금을 빼도 남나", "2024년도는 1조 3,051억원이 −5,644억원으로 바뀝니다", "두 값을 함께 보고받는다"]], "txt");
  }
  function checkList() {
    const ul = $("checks-list");
    window.Checks.run({ Fin: F, PeBuyout: C }).filter((r) => r.group === "두 인수").forEach((r) => ul.appendChild(F.el("li", { class: r.ok ? "" : "bad", text: r.name + (r.detail ? " — " + r.detail : "") })));
    const p = $("src-list"); p.textContent = "자료: ";
    D.sources.forEach((s, i) => { if (i) p.appendChild(document.createTextNode(", ")); p.appendChild(F.el("a", { href: s[1], text: s[0] })); });
    p.appendChild(document.createTextNode(", 코웨이 사업보고서(2015·2018년, OpenDART). 공개 자료로 만든 분석 연습이며 투자 권유가 아니고, 제가 다니거나 다닌 회사의 자료나 견해와 관계없습니다."));
  }
  function render() { drawSpc(); drawFixed(); drawLedger(); drawCapex(); drawMargin(); drawLife(); }
  tables(); checkList(); render(); F.onRedraw(render);
  ["i-debt", "i-d", "i-s", "i-y"].forEach((id) => $(id).addEventListener("input", drawLife));
  const c0 = D.coway[0];
  window.Report.heroFig(document.querySelector(".rpt-hero"), { type: "rows", title: "인수 뒤 빚은 한 해 영업이익의 몇 배였나", unit: "인수용 회사의 빚 포함", dec: 1, suffix: "배",
    data: [{ l: "코웨이", s: "2013년 말", v: (c0.debt + D.spcDeal.loan) / c0.op }, { l: "홈플러스", s: "2016년 2월 말", v: D.homeDebt0 / D.home[1].op, hi: 1 }] });
  window.Report.toc("#toc", ".rpt-body > section");
  window.Report.reveal("[data-rv]");
})();
