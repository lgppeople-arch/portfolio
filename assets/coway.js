/* 코웨이 기업분석 화면: 표와 그림을 채운다. 숫자는 모두 assets/engines/coway.js(CowayEngine)에서 온다. 단위: 억원, 천 계정 */
(function () {
  "use strict";
  const F = window.Fin, C = window.CowayEngine;
  if (!F || !C || !document.getElementById("f-unit")) return;
  const $ = F.$, D = C.DATA, S = F.svgEl, T = F.svgText;
  const n0 = (v) => F.num(v, 0), pc = (v, d) => (v * 100).toFixed(d == null ? 1 : d) + "%", x2 = (v) => v.toFixed(2) + "배";
  const sg = (v, d) => (v > 0 ? "+" : v < 0 ? "−" : "") + F.num(Math.abs(v), d == null ? 0 : d);
  const minus = (v, d) => (v < 0 ? "−" : "") + F.num(Math.abs(v), d == null ? 0 : d);
  const col = (n) => F.css("--" + n);
  const row = (cells, tag) => "<tr>" + cells.map((c, i) => (i === 0 ? '<th scope="row">' + c + "</th>" : "<td>" + c + "</td>")).join("") + "</tr>";

  /* 축과 선이 있는 그림 틀 */
  function frame(id, H, label, pad, y0, y1, fy, count) {
    const fr = F.plotFrame($(id), H, label), W = fr.W, Y = (v) => pad.t + (y1 - v) / (y1 - y0) * (H - pad.t - pad.b);
    F.niceTicks(y0, y1, count || 5).ticks.filter((t) => t >= y0 - 1e-9 && t <= y1 + 1e-9).forEach((t) => {
      S("line", { class: Math.abs(t) < 1e-9 ? "base" : "grid", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, fr.svg);
      T(fr.svg, pad.l - 6, Y(t) + 4, fy(t), { "text-anchor": "end" });
    });
    return { svg: fr.svg, plot: fr.plot, W: W, H: H, Y: Y, tip: F.makeTip(fr.plot) };
  }
  const path = (pts) => pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1)).join("");
  const line = (svg, pts, color, extra) => S("path", Object.assign({ d: path(pts), fill: "none", stroke: color, "stroke-width": 2.2, "stroke-linejoin": "round", class: "rv-line" }, extra || {}), svg);
  const hit = (fr, x, w, H, fn, y) => F.wireHit(S("rect", { class: "hit", x: x, y: y || 0, width: w, height: H }, fr.svg), fr.plot, fr.tip, fn);

  const soft = (n, p) => "color-mix(in srgb, var(--" + n + ") " + p + "%, transparent)";
  const jo = (v) => { v = Math.round(v); return Math.floor(v / 1e4) + "조 " + n0(v % 1e4) + "억"; };
  const HALO = "paint-order: stroke; stroke: var(--surface); stroke-width: 5px; stroke-linejoin: round; ";
  const area = (svg, up, dn, color) => S("path", { d: path(up) + path(dn.slice().reverse()).replace("M", "L") + "Z", style: "fill: " + color, stroke: "none" }, svg);
  /* 가로 막대: rows = {n 이름, s 덧붙임, v 값, c 색, t 막대 옆 글, b 출발점, bc 출발점 색, tip}. o = {x0, x1, line, lineT, ticks, fx, sep} */
  function hbars(id, label, rows, o) {
    const host = $(id).querySelector(".plot-host"), nar = (host.clientWidth || 700) < 600, rh = nar ? 54 : (o.rh || 42), pad = { l: nar ? (o.ln || 2) : (o.l || 200), r: nar ? (o.rn || 58) : (o.r || 90), t: o.line == null ? 6 : 30, b: o.ticks ? 28 : 6 };
    const gap = (i) => rows.slice(0, i + 1).filter((r) => r.sep).length * (nar ? 26 : 30), H = pad.t + pad.b + rh * rows.length + gap(rows.length - 1), fr = F.plotFrame($(id), H, label), W = fr.W, tip = F.makeTip(fr.plot), X = (v) => pad.l + (v - o.x0) / (o.x1 - o.x0) * (W - pad.l - pad.r), bh = nar ? 18 : 20, tops = [];
    (o.ticks || []).forEach((v) => { S("line", { class: "grid", x1: X(v), x2: X(v), y1: pad.t - 4, y2: H - pad.b }, fr.svg); T(fr.svg, X(v), H - 8, o.fx(v), { "text-anchor": X(v) < 14 ? "start" : "middle" }); });
    rows.forEach((r0, i) => {
      const r = nar && o.t2s ? Object.assign({}, r0, { s: r0.t2, t2: "" }) : r0, y0 = pad.t + rh * i + gap(i), y = nar ? y0 + 30 : y0 + rh / 2;
      if (r.sep) T(fr.svg, nar ? 0 : pad.l, y0 - (nar ? 10 : 6), r.sep, { style: HALO + "fill: var(--ink-2); font-weight: 600" });
      const lx = nar ? 0 : pad.l - 12, ly = nar ? y0 + 13 : r.s ? y - 2 : y + 5, an = nar ? "start" : "end";
      const tx = T(fr.svg, lx, ly, r.n, { "text-anchor": an, style: HALO + "fill: var(--ink); font-weight: 600; font-size: 14px; pointer-events: none" }); tops.push(tx);
      if (r.s) { if (nar) { const s = S("tspan", { style: "fill: var(--muted); font-weight: 400; font-size: 12px" }, tx); s.textContent = "  " + r.s; } else T(fr.svg, lx, y + 14, r.s, { "text-anchor": an, style: "fill: var(--muted); font-size: 12px" }); }
      const seg = (a, b, c) => S("rect", { x: Math.min(X(a), X(b)), y: y - bh / 2, width: Math.max(1.5, Math.abs(X(b) - X(a))), height: bh, rx: 3, style: "fill: " + c, class: "rv-bar-x" }, fr.svg);
      const z = o.zero == null ? o.x0 : o.zero;
      if (r.b != null) { seg(z, Math.min(r.b, r.v), r.bc); seg(r.b, r.v, r.c); } else if (r.v != null) seg(z, r.v, r.c);
      const neg = r.v != null && r.v < z, end = r.v == null ? X(z) : Math.max(X(r.v), r.b == null ? 0 : X(r.b));
      const tt = T(fr.svg, neg ? X(r.v) - 8 : end + 8, y + 5, r.t, { "text-anchor": neg ? "end" : "start", style: HALO + "fill: var(--" + (r.tc || "ink") + "); font-weight: 700; font-size: 14px" });
      tops.push(tt); tt.style.pointerEvents = "none";
      if (r.t2) { const s = S("tspan", { style: "fill: var(--muted); font-weight: 400; font-size: 12px" }, tt); s.textContent = "  " + r.t2; }
      if (r.tip) F.wireHit(S("rect", { class: "hit", x: 0, y: y0, width: W, height: rh }, fr.svg), fr.plot, tip, () => r.tip);
    });
    if (o.zero != null) S("line", { x1: X(o.zero), x2: X(o.zero), y1: pad.t - 2, y2: H - pad.b, stroke: col("ink-2"), "stroke-width": 1.2 }, fr.svg);
    if (o.line != null) { const last = X(o.line) + (o.lineT.length * 12) > W; S("line", { x1: X(o.line), x2: X(o.line), y1: pad.t - 8, y2: H - pad.b, stroke: col("neg"), "stroke-width": 2 }, fr.svg); T(fr.svg, X(o.line) + (last ? 4 : 0), 14, o.lineT, { "text-anchor": last ? "end" : "middle", style: "fill: var(--neg-ink); font-weight: 700" }); }
    tops.forEach((e) => fr.svg.appendChild(e));   /* 숫자가 기준선에 가리지 않게 맨 위로 */
    return fr;
  }

  /* ---------- 1. 한 대의 경제 ---------- */
  const st = { term: 72, comm: 31 };
  function drawUnit() {
    const u = C.unit({ term: st.term, comm: st.comm / 100 }), man = (v) => v / 1e4, r = u.rows;
    const all = r.map((x) => [man(x.cash), man(x.fin), man(x.op)]), hi = Math.max.apply(null, all.map((a) => Math.max.apply(null, a))), lo = Math.min.apply(null, all.map((a) => Math.min.apply(null, a)));
    const nar0 = ($("f-unit").querySelector(".plot-host").clientWidth || 700) < 560, pad = { l: 46, r: nar0 ? 14 : 96, t: 22, b: 34 }, H = 360, fr = frame("f-unit", H, "계약 한 건의 누적 현금과 누적 이익", pad, Math.floor(lo / 20) * 20, Math.ceil(hi / 20) * 20, (v) => minus(v));
    const X = (m) => pad.l + m / st.term * (fr.W - pad.l - pad.r), K = [["fin", "장부 이익, 긴 계약", col("accent")], ["op", "장부 이익, 짧은 계약", col("input")], ["cash", "통장 현금", col("ink")]], pts = (k) => r.map((x) => [X(x.m), fr.Y(man(x[k]))]);
    area(fr.svg, pts("fin"), pts("cash"), soft("accent", 13));
    for (let m = 0; m <= st.term; m += nar0 ? 24 : 12) T(fr.svg, X(m), H - 12, m === 0 ? "계약일" : m / 12 + "년", { "text-anchor": m === 0 && nar0 ? "start" : "middle" });
    K.forEach((k) => line(fr.svg, pts(k[0]), k[2], { "stroke-width": k[0] === "cash" ? 3.4 : k[0] === "fin" ? 3 : 2 }));
    const xb = X(u.payback), f0 = man(r[0].fin), c0 = man(r[0].cash);
    [[X(0), f0, "accent"], [X(0), c0, "ink"], [xb, 0, "ink"]].forEach((p) => S("circle", { cx: p[0], cy: fr.Y(p[1]), r: 5, fill: col(p[2]), stroke: col("surface"), "stroke-width": 2 }, fr.svg));
    T(fr.svg, xb + 10, fr.Y(0) + 20, u.payback + "개월째 본전", { style: HALO + "fill: var(--ink); font-weight: 700; font-size: 14px" });
    T(fr.svg, X(0) + 10, fr.Y(f0) - (nar0 ? 62 : 42), "첫날 이익 +" + f0.toFixed(0) + "만", { style: HALO + "fill: var(--accent); font-weight: 700; font-size: 14px" });
    T(fr.svg, X(0) + 34, fr.Y(c0) + 6, "첫날 현금 −" + Math.abs(c0).toFixed(0) + "만", { style: HALO + "fill: var(--ink); font-weight: 700; font-size: 14px" });
    if (!nar0) { T(fr.svg, X(st.term) + 8, fr.Y(man(u.total)) - 2, "모두", { style: "fill: var(--ink-2)" }); T(fr.svg, X(st.term) + 8, fr.Y(man(u.total)) + 15, "+" + man(u.total).toFixed(0) + "만", { style: "fill: var(--ink); font-weight: 700; font-size: 14px" }); }
    const w = (fr.W - pad.l - pad.r) / st.term;
    r.forEach((x) => hit(fr, X(x.m) - w / 2, w, H - pad.b, () => ({ title: x.m === 0 ? "계약일" : x.m + "개월째까지", rows: K.map((k) => [k[1], minus(man(x[k[0]]), 1) + "만원", k[2]]).concat([["아직 받을 돈", man(x.bal).toFixed(1) + "만원"]]) })));
    $("u-term").textContent = st.term / 12 + "년"; $("u-comm").textContent = st.comm + "%";
    $("u-read").innerHTML = [["첫날 매출", man(u.pv).toFixed(0) + "만원", "월 렌탈료 " + u.months.toFixed(0) + "개월치를 한꺼번에"], ["첫날 이익", man(u.day1).toFixed(0) + "만원", "제품 원가와 수수료를 뺀 뒤"], ["첫날 나간 현금", man(u.cost + u.comm).toFixed(0) + "만원", "제품 원가 + 판매수수료"], ["본전", u.payback + "개월", "쓴 돈을 다 돌려받는 때"]]
      .map((a) => '<div><b>' + a[1] + "</b><span>" + a[0] + ". " + a[2] + "</span></div>").join("");
  }
  [["term", 12], ["comm", 1]].forEach((k) => { const e = $("i-" + k[0]); e.addEventListener("input", () => { st[k[0]] = +e.value * k[1]; drawUnit(); }); });

  /* ---------- 1-1. 렌탈기간과 회수기간 ---------- */
  const GP = C.groupPayback(), TP = C.termPath()[3], ST5 = C.stay()[6], U0 = C.unit();
  function drawTerm() {
    const yr = (m) => m / 12, mk = (v) => v.toFixed(1) + "년";
    hbars("f-term", "렌탈기간과 회수기간", [
      { n: "정수기 한 대의 본전", s: "6년 계약 예시", v: yr(U0.payback), c: "var(--ink-2)", t: U0.payback + "개월" },
      { n: "회사 전체의 본전", s: "제품값 + 서비스", v: yr(GP.months), c: "var(--ink-2)", t: "약 " + n0(GP.months) + "개월" },
      { n: "제품값만으로 본전", s: "서비스에서 남는 돈 제외", v: yr(GP.prodOnly), c: "var(--ink-2)", t: "약 " + n0(GP.prodOnly) + "개월" },
      { n: "받을 돈의 남은 기간", s: "2026년 9월 말 평균", v: TP.rem.avg, c: "var(--accent)", t: mk(TP.rem.avg) },
      { n: "계정이 머무는 기간", s: "국내, 2025년", v: ST5.v, c: "var(--input)", t: mk(ST5.v) },
      { n: "긴 계약의 평균 약정", s: "추정 범위", b: TP.lo, bc: soft("input", 45), v: TP.hi, c: "var(--input)", t: mk(TP.lo) + "~" + mk(TP.hi) }
    ], { x0: 0, x1: 7, l: 190, r: 84, rn: 84, ticks: [0, 1, 2, 3, 4, 5, 6, 7], fx: (v) => v + "년" });
  }
  function planTable() {
    const P = D.term.plans, man = (v) => n0(v / 1e4) + "만원", R0 = P.map((p) => [p.y + "년" + (p.c > p.y ? "(계약은 " + p.c + "년)" : ""), C.plan(p.fee, p.c)]).concat([["6년, 처음 12개월 반값", C.plan(33900, 6, 12)], ["6년, 처음 15개월 반값", C.plan(33900, 6, 15)]]);
    $("t-plan").innerHTML = "<thead><tr>" + ["의무사용기간", "월 요금", "본전", "본전 전에 떠나는 고객", "끝까지 쓸 때 남는 돈"].map((h) => "<th>" + h + "</th>").join("") + "</tr></thead><tbody>" + R0.map((r) => row([r[0], n0(r[1].fee) + "원", "<b>" + r[1].pay + "개월</b>", pc(r[1].left), man(r[1].total)])).join("") + "</tbody>";
  }

  /* ---------- 2. 9년 재무 ---------- */
  const LT = { op: D.ltm.op, ocf: D.ocf[8] - D.m9.prev.ocf + D.m9.cur.ocf, flr: D.m9.cur.flr, rev: D.rev[8] - D.m9.prev.rev + D.m9.cur.rev };
  function drawFin() {
    const lab = D.years.map(String).concat(["최근 12개월"]), op = D.op.concat([LT.op]), oc = D.ocf.concat([LT.ocf]), fl = D.flr.concat([LT.flr]), pad = { l: 56, r: 12, t: 34, b: 34 };
    const fr = frame("f-fin", 344, "영업이익과 영업현금흐름", pad, -2000, 10000, (v) => minus(v), 6), bw = (fr.W - pad.l - pad.r) / lab.length, X = (i) => pad.l + bw * (i + 0.5), nar = fr.W < 560;
    T(fr.svg, 0, 14, "한 해 동안 번 이익과 들어온 현금(억원)", { style: "fill: var(--ink); font-weight: 700; font-size: 13.5px" });
    const g0 = 2, up = op.map((v, i) => [X(i), fr.Y(v)]).slice(g0), dn = oc.map((v, i) => [X(i), fr.Y(Math.min(v, op[i]))]).slice(g0); area(fr.svg, up, dn, soft("accent", 13));
    line(fr.svg, op.map((v, i) => [X(i), fr.Y(v)]), col("accent"), { "stroke-width": 3 }); line(fr.svg, oc.map((v, i) => [X(i), fr.Y(v)]), col("ink"), { "stroke-width": 3 });
    lab.forEach((l, i) => {
      [[op[i], "accent"], [oc[i], "ink"]].forEach((p) => S("circle", { cx: X(i), cy: fr.Y(p[0]), r: 4, fill: col(p[1]) }, fr.svg));
      hit(fr, X(i) - bw / 2, bw, 310, () => ({ title: l, rows: [["이익(영업이익)", n0(op[i]) + "억", col("accent")], ["현금(영업현금흐름)", minus(oc[i]) + "억", col("ink")], ["이익 100원당 들어온 현금", (oc[i] / op[i] * 100).toFixed(0).replace("-", "−") + "원"]] }));
    });
    [0, 3, 8, 9].forEach((i) => { const nr = i === 8; T(fr.svg, X(i), fr.Y(op[i]) + (i === 0 ? 20 : -12), n0(op[i]), { "text-anchor": "middle", style: HALO + "fill: var(--accent); font-weight: 700; font-size: 13.5px" }); T(fr.svg, X(i) - (nr ? 10 : 0), fr.Y(oc[i]) + (i === 0 ? -12 : nr ? 14 : 22), minus(oc[i]), { "text-anchor": nr ? "end" : "middle", style: HALO + "fill: var(--ink); font-weight: 700; font-size: 13.5px" }); });
    const f2 = frame("f-flr", 230, "금융리스채권 잔액", { l: 56, r: 12, t: 46, b: 34 }, 0, 60000, (v) => (v ? (v / 1e4).toFixed(0) + "조" : "0"), 3);
    T(f2.svg, 0, 16, "그해 말에 남아 있는 받을 돈(조원)", { style: "fill: var(--ink); font-weight: 700; font-size: 13.5px" });
    fl.forEach((v, i) => {
      S("path", { d: F.barPath(X(i) - bw * 0.32, bw * 0.64, f2.Y(0), f2.Y(v), 3), fill: col("mark-muted"), class: "rv-bar" }, f2.svg);
      T(f2.svg, X(i), f2.Y(v) - 7, (v / 1e4).toFixed(1), { "text-anchor": "middle", style: "fill: var(--ink); font-weight: 600" });
      T(f2.svg, X(i), 214, nar && i < 9 ? "’" + lab[i].slice(2) : i === 9 ? "26.9" : lab[i], { "text-anchor": "middle" });
      hit(f2, X(i) - bw / 2, bw, 200, () => ({ title: i === 9 ? "2026년 9월 말" : lab[i] + "년 말", rows: [["받을 돈(금융리스채권)", n0(v) + "억"]] }));
    });
  }

  /* ---------- 3. 빚의 잣대 ---------- */
  const DE0 = D.ltm.debt / (D.ltm.op + D.ltm.dep);
  function drawTwo() {
    const L = C.leverage(), r = L[L.length - 1].ratio, rows = [{ n: "빚 배율", s: "회사가 약속한 잣대", v: r, m: 2.5, c: "accent", mt: "목표 2.5배", nt: "이미 넘음" }, { n: "등급 배율", s: "신용평가사가 보는 잣대", v: DE0, m: 3, c: "input", mt: "하향 검토 3.0배", nt: "아직 여유 있음" }];
    const host = $("f-two").querySelector(".plot-host"), nar = (host.clientWidth || 700) < 600, rh = nar ? 92 : 78, l = nar ? 2 : 190, H = rh * 2 + 8, fr = F.plotFrame($("f-two"), H, "두 잣대로 본 빚"), X = (v) => l + v / 3.6 * (fr.W - l - 8);
    rows.forEach((q, i) => {
      const y = rh * i + (nar ? 58 : 46);
      T(fr.svg, nar ? 0 : l - 14, nar ? y - 36 : y - 1, q.n, { "text-anchor": nar ? "start" : "end", style: "fill: var(--ink); font-weight: 700; font-size: 15px" });
      T(fr.svg, nar ? 70 : l - 14, nar ? y - 36 : y + 16, q.s, { "text-anchor": nar ? "start" : "end", style: "fill: var(--muted); font-size: 12.5px" });
      S("rect", { x: X(0), y: y - 14, width: X(3.6) - X(0), height: 28, rx: 4, style: "fill: var(--rule-soft)" }, fr.svg);
      S("rect", { x: X(q.m), y: y - 14, width: X(3.6) - X(q.m), height: 28, rx: 4, style: "fill: " + soft("neg", 14) }, fr.svg);
      S("rect", { x: X(0), y: y - 14, width: X(q.v) - X(0), height: 28, rx: 4, fill: col(q.c), class: "rv-bar-x" }, fr.svg);
      T(fr.svg, X(0) + 12, y + 6, "지금 " + q.v.toFixed(2) + "배, " + q.nt, { style: "fill: var(--surface); font-weight: 700; font-size: 14px" });
      S("line", { x1: X(q.m), x2: X(q.m), y1: y - 20, y2: y + 18, stroke: col("neg"), "stroke-width": 3 }, fr.svg);
      T(fr.svg, X(q.m), y - 25, q.mt, { "text-anchor": nar && q.m > 2.8 ? "end" : "middle", style: "fill: var(--neg-ink); font-weight: 700" });
    });
  }
  function drawLev() {
    const L = C.leverage(), pad = { l: 44, r: 30, t: 16, b: 34 }, H = 310, fr = frame("f-lev", H, "순차입금 ÷ 영업이익(최근 네 분기)", pad, 1, 3, (v) => v.toFixed(1) + "배", 4), nar = fr.W < 560;
    const X = (k) => pad.l + 14 + k / 12 * (fr.W - pad.l - pad.r - 28), step = X(1) - X(0);   /* 4Q24 = 0, 4Q27 = 12 */
    S("rect", { x: pad.l, y: fr.Y(3), width: fr.W - pad.l - pad.r, height: fr.Y(2.5) - fr.Y(3), style: "fill: " + soft("neg", 9) }, fr.svg);
    S("line", { x1: pad.l, x2: fr.W - pad.r, y1: fr.Y(2.5), y2: fr.Y(2.5), stroke: col("neg"), "stroke-width": 1.8 }, fr.svg);
    T(fr.svg, pad.l + 6, fr.Y(2.5) - 8, "회사 목표 2.5배", { style: "fill: var(--neg-ink); font-weight: 700" });
    line(fr.svg, [[X(0), fr.Y(1.6)], [X(4), fr.Y(2.1)], [X(12), fr.Y(2.5)]], col("input"), { "stroke-dasharray": "6 5", class: "", "stroke-width": 2.4 });
    T(fr.svg, X(nar ? 9.6 : 9.2), fr.Y(2.36) + 22, "회사가 계획한 길", { "text-anchor": "middle", style: "fill: var(--input); font-weight: 600" });
    line(fr.svg, L.map((r, k) => [X(k), fr.Y(r.ratio)]), col("accent"), { "stroke-width": 3.2 });
    const QN = (q) => "20" + q.slice(2) + "년 " + q[0] + "분기 말";
    L.forEach((r, k) => {
      S("circle", { cx: X(k), cy: fr.Y(r.ratio), r: 4.6, fill: col("accent") }, fr.svg);
      if (k === 0 || (k === 4 && !nar) || k === 7) T(fr.svg, X(k) + (k === 7 ? 10 : k ? 0 : -4), fr.Y(r.ratio) + (k === 7 ? 4 : 24), r.ratio.toFixed(2) + "배", { "text-anchor": k === 4 ? "middle" : "start", style: HALO + "fill: var(--accent); font-weight: 700; font-size: 14px" });
      hit(fr, X(k) - step / 2, step, H - pad.b, () => ({ title: QN(r.q), rows: [["빚(순차입금)", n0(r.nd) + "억"], ["최근 네 분기 이익", n0(r.op) + "억"], ["빚 배율", x2(r.ratio), col("accent")]] }));
    });
    [["2024년 말", 0], ["2025년 말", 4], ["2026년 말", 8], ["2027년 말", 12]].forEach((q) => T(fr.svg, X(q[1]), H - 12, nar ? q[0].replace("20", "") : q[0], { "text-anchor": q[1] === 12 ? "end" : q[1] === 0 && nar ? "start" : "middle" }));
  }
  function waterfall(id, H, label, items, o) {
    const vals = []; let run = 0; items.forEach((it) => { if (it.total) { vals.push([0, it.v]); run = it.v; } else { vals.push([run, run + it.v]); run += it.v; } });
    const pad = { l: o.l || 58, r: 10, t: 24, b: 44 }, fr = frame(id, H, label, pad, o.y0, o.y1, o.fy, 4), bw = (fr.W - pad.l - pad.r) / items.length, wrap = fr.W < 620;
    items.forEach((it, i) => {
      const a = it.total ? Math.max(vals[i][0], o.y0) : vals[i][0], b = vals[i][1], x = pad.l + bw * i, top = Math.min(fr.Y(a), fr.Y(b)), h = Math.max(1.5, Math.abs(fr.Y(a) - fr.Y(b)));
      S("rect", { x: x + bw * 0.16, y: top, width: bw * 0.68, height: h, rx: 2, fill: it.total ? col("total") : (o.bad(it.v) ? col("neg") : col("pos")), class: "rv-bar" }, fr.svg);
      if (i < items.length - 1) S("line", { x1: x + bw * 0.84, x2: x + bw * 1.16, y1: fr.Y(b), y2: fr.Y(b), stroke: col("mark-muted"), "stroke-dasharray": "2 2" }, fr.svg);
      T(fr.svg, x + bw / 2, top - 8, it.total ? o.ft(it.v) : o.fd(it.v), { "text-anchor": "middle", style: "fill: var(--ink); font-weight: 700; font-size: " + (wrap ? 12 : 14) + "px" });
      const nm = wrap && it.s ? it.s : it.n, ws = nm.split("|"); ws.forEach((t, k) => T(fr.svg, x + bw / 2, H - 26 + 15 * k, t, { "text-anchor": "middle", style: "fill: var(--ink-2); font-size: " + (wrap ? 11.5 : 13) + "px" }));
      hit(fr, x, bw, H - pad.b, () => ({ title: nm.replace("|", " "), rows: [[it.total ? "값" : "변화", it.total ? o.ft(it.v) : o.fd(it.v)]] }));
    });
  }
  function drawNd() {
    const b = D.ndBridge;
    waterfall("f-nd", 300, "순차입금 다리 2024년 말에서 2026년 9월 말", [{ n: "2024년 말 빚", s: "24년 말|빚", v: b.start, total: 1 }, { n: "장사에서|현금이 모자람", s: "현금|부족", v: b.fcf }, { n: "배당과 자사주", s: "배당·|자사주", v: b.ret }, { n: "이자·기타", s: "이자|기타", v: b.other }, { n: "2026년 9월 말 빚", s: "26년 9월|빚", v: b.end, total: 1 }],
      { y0: 0, y1: 30000, fy: n0, ft: n0, fd: (v) => sg(v), bad: (v) => v > 0 });
  }

  /* ---------- 3-1. 얼마에, 언제까지 빌렸나 ---------- */
  const YM = (d) => { const a = d.split("."); return a[0] + "년 " + a[1] + "월"; }, BE = C.breakEven() * 100;
  function drawFund() {
    const L = C.ladder();
    hbars("f-rate", "3년 만기 회사채의 발행 금리", L.three.map((b) => ({ n: YM(b.d), s: n0(b.v) + "억원", v: b.r, c: b.r > BE ? "var(--neg)" : "var(--mark-muted)", t: b.r.toFixed(2) + "%", tc: b.r > BE ? "neg-ink" : "ink", tip: { title: YM(b.d) + "에 찍은 3년 회사채", rows: [["금리", b.r.toFixed(2) + "%"], ["금액", n0(b.v) + "억원"], ["신용등급", "AA−"]] } })),
      { x0: 0, x1: 5, line: BE, lineT: "남는 것이 없어지는 선 " + BE.toFixed(1) + "%", l: 130, r: 70, rh: 44 });
    hbars("f-ladder", "만기 연도별 회사채", L.rows.map((r) => ({ n: r.y + "년", s: "평균 " + r.r.toFixed(1) + "%", v: r.v, c: "var(--mark-muted)", t: n0(r.v) + "억", tip: { title: r.y + "년에 만기", rows: [["금액", n0(r.v) + "억원"], ["처음 빌린 평균 금리", r.r.toFixed(2) + "%"], ["4.51%로 다시 빌리면 늘어나는 이자", "한 해 " + n0(r.more) + "억원"]] } })), { x0: 0, x1: 7000, l: 110, r: 90, rh: 44 });
  }

  /* ---------- 4. 이익의 질 ---------- */
  /* 아홉 달과 3분기를 한 줄에 겹쳐 그린다(3분기 크기 순) */
  function drawOpm() {
    const nm = { "매출원가": "제품 만드는 값(매출원가)", "손상차손": "못 받는 돈(손상차손)", "급여·상여": "인건비(급여·상여)", "감가상각": "감가상각비", "광고선전": "광고비", "판매촉진": "판매촉진비", "지급수수료·기타": "지급수수료·기타" };
    const a = C.opmBridge().items, b = C.opmBridge(1).items, R = b.map((x, i) => ({ n: nm[x[0]] || x[0], q: x[1] * 100, m: a[i][1] * 100 })).sort((p, q) => p.q - q.q);
    const host = $("f-opm").querySelector(".plot-host"), nar = (host.clientWidth || 700) < 600, rh = nar ? 68 : 48, l = nar ? 0 : 200, lab = nar ? 44 : 52, H = rh * R.length + 8, fr = F.plotFrame($("f-opm"), H, "영업이익률 변화의 항목별 몫, 1~9월과 3분기"), W = fr.W, tip = F.makeTip(fr.plot), X = (v) => l + lab + (v + 1.45) / 2.4 * (W - l - lab * 2);
    S("line", { x1: X(0), x2: X(0), y1: 0, y2: H, stroke: col("ink-2"), "stroke-width": 1.2 }, fr.svg);
    R.forEach((r, i) => {
      const y0 = rh * i + (nar ? 26 : 5);
      T(fr.svg, nar ? 0 : l - 12, nar ? y0 - 9 : y0 + 23, r.n, { "text-anchor": nar ? "start" : "end", style: HALO + "fill: var(--ink); font-weight: 600; font-size: 14px" });
      [[r.m, "mark-muted", 0, 400], [r.q, "accent", 18, 700]].forEach((k) => {
        S("rect", { x: Math.min(X(0), X(k[0])), y: y0 + k[2], width: Math.max(1.5, Math.abs(X(k[0]) - X(0))), height: 16, rx: 2, style: "fill: var(--" + k[1] + ")", class: "rv-bar-x" }, fr.svg);
        T(fr.svg, X(k[0]) + (k[0] < 0 ? -7 : 7), y0 + k[2] + 13, sg(k[0], 2), { "text-anchor": k[0] < 0 ? "end" : "start", style: HALO + "fill: var(--" + (k[2] ? "ink" : "ink-2") + "); font-weight: " + k[3] + "; font-size: 13px" });
      });
      F.wireHit(S("rect", { class: "hit", x: 0, y: rh * i, width: W, height: rh }, fr.svg), fr.plot, tip, () => ({ title: r.n, rows: [["1~9월, 매출 100원당", sg(r.m, 2) + "원", col("mark-muted")], ["3분기, 매출 100원당", sg(r.q, 2) + "원", col("accent")]] }));
    });
    $("t-raw").innerHTML = "<thead><tr><th>부품[[qRaw]]</th><th>2025년</th><th>2026년 3분기</th><th>변화</th></tr></thead><tbody>" + D.raw.map((r) => row([r[0], n0(r[1]), n0(r[2]), "<b" + (r[2] / r[1] > 1.05 ? ' class="neg"' : "") + ">" + sg((r[2] / r[1] - 1) * 100, 1) + "%</b>"])).join("") + "</tbody>";
    $("t-comm").innerHTML = "<thead><tr><th>기간{{comm}}</th><th>판매수수료[[qSga]][[y25]]</th><th>긴 계약 매출</th><th>수수료 ÷ 긴 계약 매출</th><th>수수료 ÷ 전체 매출</th></tr></thead><tbody>" + D.comm.map((r) => {
      const rev = { "2023": D.rev[6], "2024": D.rev[7], "2025": D.rev[8], "9M25": D.m9.prev.rev, "9M26": D.m9.cur.rev }[r.p];
      return row([r.p.replace("9M25", "2025년 1~9월").replace("9M26", "2026년 1~9월"), n0(r.c), n0(r.S), "<b>" + pc(r.c / r.S) + "</b>", pc(r.c / rev)]);
    }).join("") + "</tbody>";
  }

  /* ---------- 5. 계정 다리와 만기 ---------- */
  const man1 = (v) => (v / 10).toFixed(0);   /* 천 계정 → 만 계정 */
  function drawAcc() {
    const B = C.accountBridge(), pad = { l: 48, r: 8, t: 22, b: 32 }, H = 380, fr = frame("f-acc", H, "국내 렌탈 계정의 들고 남", pad, -1500, 2000, (v) => minus(v / 10), 6), bw = (fr.W - pad.l - pad.r) / B.length, w = Math.min(64, bw * 0.66), nar = fr.W < 560, fs = nar ? 11 : 13;
    B.forEach((r, i) => {
      const x = pad.l + bw * (i + 0.5) - w / 2, y = fr.Y, bar = (a, b, c) => S("rect", { x: x, y: y(Math.max(a, b)), width: w, height: Math.max(1, Math.abs(y(a) - y(b)) - 1), fill: c, rx: 1.5, class: "rv-bar" }, fr.svg);
      bar(0, r.sales + r.buy, col("mark-muted")); bar(0, -r.cancel, col("input")); bar(-r.cancel, -r.cancel - r.expiry, col("accent"));
      S("line", { x1: x - 5, x2: x + w + 5, y1: y(r.net), y2: y(r.net), stroke: col("ink"), "stroke-width": 4 }, fr.svg);
      T(fr.svg, x + w / 2, y(r.sales + r.buy) - 7, man1(r.sales + r.buy), { "text-anchor": "middle", style: "fill: var(--ink-2); font-weight: 600; font-size: " + fs + "px" });
      T(fr.svg, x + w / 2, y(r.net) - 8, "+" + man1(r.net), { "text-anchor": "middle", style: "fill: var(--ink); font-weight: 800; font-size: " + (fs + 1) + "px" });
      T(fr.svg, x + w / 2, y(-r.cancel - r.expiry / 2) + 5, man1(r.expiry), { "text-anchor": "middle", style: "fill: var(--surface); font-weight: 700; font-size: " + fs + "px" });
      T(fr.svg, x + w / 2, y(-r.cancel / 2) + 5, man1(r.cancel), { "text-anchor": "middle", style: "fill: var(--surface); font-weight: 700; font-size: " + fs + "px" });
      T(fr.svg, x + w / 2, H - 10, nar ? "’" + String(r.y).slice(2) : r.y + "년", { "text-anchor": "middle" });
      hit(fr, pad.l + bw * i, bw, H - pad.b, () => ({ title: r.y + "년(만 계정)", rows: [["판매", (r.sales / 10).toFixed(1)]].concat(r.buy ? [["다른 회사에서 사 옴", (r.buy / 10).toFixed(1)]] : []).concat([["중간에 해약", (r.cancel / 10).toFixed(1), col("input")], ["만기", (r.expiry / 10).toFixed(1), col("accent")], ["순증", "+" + (r.net / 10).toFixed(1)]]) }));
    });
  }
  function drawWave() {
    const ex = C.flExit().filter((r) => r.y >= 2023), W = C.wave(0.04), G = ex.map((r) => ({ y: r.y, a: 0, b: r.out })).concat(W.map((w) => ({ y: w.y, a: w.lo, b: w.hi, v: w.v }))), pad = { l: 48, r: 8, t: 22, b: 32 }, H = 320;
    const fr = frame("f-wave", H, "긴 계약 계정의 이탈과 만기 예상 범위", pad, 0, 2000, (v) => (v / 10).toFixed(0), 4), bw = (fr.W - pad.l - pad.r) / G.length, w = Math.min(70, bw * 0.6), nar = fr.W < 560;
    G.forEach((g, i) => {
      const cx = pad.l + bw * (i + 0.5), st2 = { "text-anchor": "middle", style: "fill: var(--ink); font-weight: 700; font-size: " + (nar ? 11.5 : 14) + "px" };
      S("rect", { x: cx - w / 2, y: fr.Y(g.b), width: w, height: fr.Y(g.a) - fr.Y(g.b), rx: 4, style: "fill: " + (g.v ? soft("accent", 45) : "var(--total)"), class: "rv-bar" }, fr.svg);
      T(fr.svg, cx, fr.Y(g.b) - 8, man1(g.b), st2); if (g.v) T(fr.svg, cx, fr.Y(g.a) + 18, man1(g.a), st2);
      T(fr.svg, cx, H - 10, nar ? "’" + String(g.y).slice(2) : g.y + (g.v ? "년 예상" : "년"), { "text-anchor": "middle" });
      hit(fr, pad.l + bw * i, bw, H - pad.b, () => ({ title: g.y + "년(만 계정)", rows: g.v ? g.v.map((v, j) => ["모두 " + (5 + j) + "년 계약이면", (v / 10).toFixed(0)]) : [["실제로 떠남", (g.b / 10).toFixed(0)]] }));
    });
    const x = pad.l + bw * ex.length; S("line", { x1: x, x2: x, y1: pad.t, y2: H - pad.b, stroke: col("mark-muted"), "stroke-dasharray": "3 3" }, fr.svg);
  }

  /* ---------- 6. 해외와 경쟁사 ---------- */
  function tables() {
    const mg = (a) => (a ? n0(a[0]) + " <small>(" + pc(a[1] / a[0]).replace("-", "−") + ")</small>" : "–");
    $("t-over").innerHTML = "<thead><tr><th>법인[[ir3]][[y25]][[qSub]]</th><th>2023 매출 (이익률)</th><th>2024</th><th>2025</th><th>2026년 3분기</th><th>1~9월 순손익</th><th>한 줄 요약</th></tr></thead><tbody>" + D.over.map((r) => row([r.n, mg(r.y23), mg(r.y24), mg(r.y25), mg(r.q), minus(r.ni9), r.role])).join("") + "</tbody>";
    const P = ["2023", "2024", "2025", "2026년 1~9월"];
    $("t-peer").innerHTML = "<thead><tr><th>회사{{peer}}</th><th class=\"l\">항목</th>" + P.map((p) => "<th>" + p + "</th>").join("") + "</tr></thead><tbody>" + D.peers.map((r) => {
      const line2 = [["매출", r.rev.map(n0)], ["영업이익률", r.op.map((v, i) => pc(v / r.rev[i]))], ["현금 ÷ 이익", r.ocf.map((v, i) => "<b" + (v < 0 ? ' class="neg"' : "") + ">" + pc(v / r.op[i], 0).replace("-", "−") + "</b>")], [r.recName + " ÷ 연 매출", r.rec.map((v, i) => (v == null || i === 3 ? "–" : pc(v / r.rev[i], 0)))]];
      return line2.map((l, k) => "<tr>" + (k === 0 ? '<th scope="rowgroup" rowspan="4">' + r.n + ({ "코웨이": "[[qPl]][[y25]]", "쿠쿠홈시스": "[[ck]][[ck25]]", "SK인텔릭스": "[[sk]][[sk25]]" }[r.n] || "") + "</th>" : "") + '<td class="l">' + l[0] + "</td>" + l[1].map((c) => "<td>" + c + "</td>").join("") + "</tr>").join("");
    }).join("") + "</tbody>";
    const c = C.collection(), R = D.lease.map((l) => C.implicitRate(l.g, l.pv));
    $("t-par").innerHTML = "<thead><tr><th>넣은 숫자</th><th>값</th><th>어디서 왔나</th></tr></thead><tbody>" + [
      ["회수율 (1년에 들어온 돈 ÷ 연초 받을 돈)", "32%", "긴 계약 매출에서 받을 돈이 늘어난 만큼을 뺀 값. 2024년 " + pc(c[0].c) + ", 2025년 " + pc(c[1].c) + ", 최근 12개월 " + pc(c[2].c) + "{{coll}}"],
      ["고객에게 받는 이자율, 못 받는 비율", "6.4%, 3.2%", "이자수익과 손상차손을 평균 받을 돈으로 나눔. 이자율은 " + c.map((r) => pc(r.i)).join(", ") + ", 못 받는 비율은 " + c.map((r) => pc(r.l)).join(", ") + "[[qRev]][[qSga]][[y25]]{{be}}"],
      ["새 계약 매출 가운데 첫날 이익", "34%", "100%에서 제품 원가 35%(33~37%로 추정한 값의 가운데)와 판매수수료 31%를 뺌[[qRev]][[qSga]]{{unit}}{{comm}}"],
      ["해마다 저절로 줄어드는 이익", "1,300억", "위 항목으로 설명되지 않는 영업이익 감소. 2024→2025년 1,366억, 2026년 1~9월을 1년으로 늘려 1,216억. 짧은 계약 매출이 해마다 약 1,000억씩 주는 것과 인건비·지급수수료 증가가 담깁니다[[y24]][[y25]][[qPl]]{{model}}"],
      ["그 밖의 현금", "800억", "감가상각비 + 기타 운전자본 − 설비투자. 2025년 1,079억, 최근 12개월 815억[[y25]][[qCf]]{{ltm}}"],
      ["빌리는 금리 · 세금 · 주주환원", "4.0% · 30% · 40%", "2026년 1~9월에 실제로 낸 평균 이자는 " + pc(C.paidRate()) + "(리스 이자 제외, 계산), 9월에 새로 찍은 회사채는 4.34~4.71%라 그 사이로 둠. 최근 법인세 납부 실적, 회사가 약속한 환원율(순이익은 세전이익의 76%로 봄)[[qFin]][[qDebt]][[qCf]][[goal]]{{xavg}}"]
    ].map((r) => row(r)).join("") + "</tbody>";
    const b = C.backtest(), er = (m, a) => sg(m - a);
    $("t-back").innerHTML = "<thead><tr><th>되돌려 보기{{back}}</th><th class=\"l\">항목</th><th>모형</th><th>실제</th><th>차이</th></tr></thead><tbody>" + [["2024년 말 → 2025년 말<br><small>2025년에 맞춘 숫자로 그 해를 다시 계산</small>", b.a], ["2025년 말 → 2026년 9월 말<br><small>2025년 숫자 그대로 다음 해를 계산</small>", b.b]].map((g) => [["받을 돈", "A"], ["이익", "op"], ["잉여현금", "fcf"]].map((k, i) => "<tr>" + (i === 0 ? '<th scope="rowgroup" rowspan="3">' + g[0] + "</th>" : "") + '<td class="l">' + k[0] + "</td><td>" + minus(g[1].model[k[1]]) + "</td><td>" + minus(g[1].actual[k[1]]) + "</td><td>" + er(g[1].model[k[1]], g[1].actual[k[1]]) + "</td></tr>").join("")).join("") + "</tbody>";
  }

  /* ---------- 6-1. 밖에서 본 코웨이 ---------- */
  const LM = C.local("my"), FXN = { myr: 320, g: 10 };
  function drawMy() {
    const next = (1 + FXN.g / 100) * FXN.myr / (LM.ltm.won / LM.ltm.loc) - 1, G = LM.rows.map((r) => ({ n: "2026년 " + r.q + "분기", s: r.q + "분기", a: D.oq.my.yoy[r.q - 1], b: r.loc, fx: r.fx })).concat([{ n: "1~9월 합", s: "1~9월", a: LM.nine.krw, b: LM.nine.loc }, { n: "앞으로 1년(가정)", s: "앞으로", a: next, b: FXN.g / 100, fx: FXN.myr / (LM.ltm.won / LM.ltm.loc) - 1, h: 1 }]);
    const lo = Math.min(-0.05, Math.floor(Math.min.apply(null, G.map((g) => Math.min(g.a, g.b))) * 20) / 20), hi = Math.max(0.28, Math.ceil(Math.max.apply(null, G.map((g) => Math.max(g.a, g.b))) * 20) / 20 + 0.03);
    const pad = { l: 46, r: 10, t: 16, b: 34 }, H = 290, fr = frame("f-my", H, "말레이시아 매출 증가율, 원화와 링깃", pad, lo, hi, (v) => pc(v, 0).replace("-", "−"), 5), bw = (fr.W - pad.l - pad.r) / G.length, w = Math.min(46, bw * 0.34);
    G.forEach((g, i) => {
      const cx = pad.l + bw * (i + 0.5);
      if (g.h) S("line", { x1: cx - bw / 2, x2: cx - bw / 2, y1: pad.t, y2: H - pad.b, stroke: col("mark-muted"), "stroke-dasharray": "3 3" }, fr.svg);
      [[g.a, "mark-muted", -1], [g.b, "accent", 0]].forEach((k) => {
        const x = cx + k[2] * w + (k[2] ? -1 : 1);
        S("path", Object.assign({ d: F.barPath(x, w, fr.Y(0), fr.Y(k[0]), 3), class: g.h ? "" : "rv-bar" }, g.h ? { fill: col(k[1]), "fill-opacity": 0.35, stroke: col(k[1]), "stroke-dasharray": "4 3" } : { fill: col(k[1]) }), fr.svg);
        T(fr.svg, x + w / 2, fr.Y(k[0]) + (k[0] < 0 ? 14 : -6), sg(k[0] * 100, fr.W < 560 ? 0 : 1) + "%", { "text-anchor": "middle", style: "font-weight: 600; fill: var(--" + (k[2] ? "ink-2" : "accent") + ")" });
      });
      T(fr.svg, cx, H - 12, fr.W < 620 ? g.s : g.n, { "text-anchor": "middle" });
      hit(fr, cx - bw / 2, bw, H - pad.b, () => ({ title: g.n, rows: [["원화 매출 증가율", sg(g.a * 100, 1) + "%", col("mark-muted")], ["링깃 매출 증가율", sg(g.b * 100, 1) + "%", col("accent")]].concat(g.fx == null ? [] : [["환율 변화", sg(g.fx * 100, 1) + "%"]]) }));
    });
    const op = (LM.ltm.loc * FXN.myr - LM.ltm.won) * 0.18;
    $("v-myr").textContent = FXN.myr + "원"; $("v-myg").textContent = sg(FXN.g) + "%";
    $("my-read").innerHTML = [[sg(next * 100, 1) + "%", "앞으로 1년 원화 매출 증가율", "1링깃이 " + FXN.myr + "원에 머물 때"], [sg(op) + "억", "환율 때문에 바뀌는 한 해 이익", "최근 12개월 평균 " + n0(LM.ltm.won / LM.ltm.loc) + "원과 비교"], [sg(LM.q4.same * 100, 1) + "%", "2026년 4분기 원화 증가율(예상)", "링깃으로 " + pc(LM.nine.loc) + " 성장하고 실제 환율을 넣으면"], [pc(LM.nine.fxWon / (F.sum(D.oq.my.cur) - F.sum(D.oq.my.prev)), 0), "1~9월에 늘어난 원화 매출 중 환율 몫", n0(LM.nine.fxWon) + "억"]].map((a) => "<div><b>" + a[0] + "</b><span>" + a[1] + ". " + a[2] + "</span></div>").join("");
  }
  [["s-myr", "myr"], ["s-myg", "g"]].forEach((k) => $(k[0]).addEventListener("input", (e) => { FXN[k[1]] = +e.target.value; drawMy(); }));

  function outsideTables() {
    const K = D.cuckooMy, y4 = K.years.indexOf(2024), n1 = (v) => minus(v, 1), dash = "–", m0 = K.m9.prev, m1 = K.m9.cur;
    $("t-ck").innerHTML = "<thead><tr><th>쿠쿠 말레이시아[[cka]][[ckq]]</th><th>2024년</th><th>2025년</th><th>2025년 1~9월</th><th>2026년 1~9월</th><th>변화</th></tr></thead><tbody>" + [
      ["매출", n1(K.rev[y4]), n1(K.rev[y4 + 1]), n1(m0.rev), n1(m1.rev), "<b class=\"neg\">" + sg((m1.rev / m0.rev - 1) * 100, 1) + "%</b>"],
      ["순이익", n1(K.pat[y4]), n1(K.pat[y4 + 1]), n1(m0.pat), n1(m1.pat), "<b>" + sg((m1.pat / m0.pat - 1) * 100, 1) + "%</b>"],
      ["영업현금흐름", dash, "19.3", n1(m0.ocf), n1(m1.ocf), "<b>흑자 전환</b>"],
      ["못 받는 돈(손상차손)", dash, "76.0", n1(m0.imp), n1(m1.imp), "<b>" + sg((m1.imp / m0.imp - 1) * 100, 1) + "%</b>"],
      ["못 받는 돈 ÷ 매출", pc(K.impR[2024]), pc(K.impR[2025]), pc(m0.imp / m0.rev), pc(m1.imp / m1.rev), "<b class=\"neg\">" + sg((m1.imp / m1.rev - m0.imp / m0.rev) * 100, 1) + "%p</b>"],
      ["차입금(기말)", n1(K.debt[2024]), n1(K.debt[2025]), dash, n1(K.debt["2026.9"]), "2025년 상장 자금 포함"],
      ["활성 주문(만 건)", n0(K.orders[2024] * 100), n0(K.orders[2025] * 100), dash, dash, "2025년 " + sg((K.orders[2025] / K.orders[2024] - 1) * 100) + "%"]
    ].map((r) => row(r)).join("") + "</tbody>";
    const how = { "코웨이": "제품값을 첫날 매출로 적고 5~7년에 나눠 받음", "쿠쿠 말레이시아": "코웨이와 같음(3~7년)", "업바운드": "빌려준 물건은 회사 것. 고객이 언제든 돌려줄 수 있어 매달 받은 돈만 매출로 적음", "프리모 브랜즈": "물 기계는 회사 것. 배달한 물값과 기계 대여료를 그때그때 받음", "프리미엄워터": "물 기계를 놓아 주고 마신 만큼 매달 받음. 가입시키는 비용은 나눠서 비용으로 적음", "유레카 포브스": "정수기는 팔고, 관리 계약은 1년치를 먼저 받음" };
    $("t-ways").innerHTML = "<thead><tr><th>회사</th><th>기준</th><th>매출 100원당<br>남은 현금</th><th>매출 100원당<br>못 받은 돈</th><th>순이익 100원당<br>남은 현금</th><th>돈 받는 방식</th></tr></thead><tbody>" + D.models.map((m) => row([m.n + " <small>" + m.at + "</small>" + ({ "코웨이": "[[y25]]", "쿠쿠 말레이시아": "[[cka]]", "업바운드": "[[upE]][[upQ]]", "프리모 브랜즈": "[[prm]]", "프리미엄워터": "[[jpx]][[fis]]", "유레카 포브스": "[[eur]][[scr]]" }[m.n] || ""), m.y, "<b" + (m.ocf / m.rev < 0.03 ? ' class="neg"' : "") + ">" + (m.ocf / m.rev * 100).toFixed(1) + "원</b>", m.rec == null ? "–" : (m.rec / m.rev * 100).toFixed(1) + "원", n0(m.ocf / m.ni * 100) + "원", how[m.n]])).join("") + "</tbody>";
  }

  /* 렌탈 3사: 이익 100원당 현금 */
  function drawPeer() {
    const P = D.peers, cs = ["accent", "input", "pos"], lb = ["2023년", "2024년", "2025년", "2026년 1~9월"], V = P.map((p) => p.op.map((v, i) => p.ocf[i] / v * 100)), pad = { l: 44, r: 112, t: 18, b: 34 }, H = 320, fr = frame("f-peer", H, "영업현금 ÷ 영업이익, 렌탈 3사", pad, -75, 125, (v) => minus(v), 5), nar = fr.W < 560;
    if (nar) pad.r = 84; const X = (i) => pad.l + 24 + i / 3 * (fr.W - pad.l - pad.r - 36);
    S("line", { x1: pad.l, x2: fr.W - pad.r, y1: fr.Y(100), y2: fr.Y(100), stroke: col("mark-muted"), "stroke-dasharray": "4 4" }, fr.svg); T(fr.svg, pad.l + 4, fr.Y(100) - 7, "이익만큼 현금이 들어온 선", { style: "fill: var(--ink-2)" });
    S("line", { x1: pad.l, x2: fr.W - pad.r, y1: fr.Y(0), y2: fr.Y(0), stroke: col("ink-2"), "stroke-width": 1.4 }, fr.svg);
    V.forEach((v, k) => { line(fr.svg, v.map((y, i) => [X(i), fr.Y(y)]), col(cs[k]), { "stroke-width": k ? 2.4 : 3.4 }); v.forEach((y, i) => S("circle", { cx: X(i), cy: fr.Y(y), r: k ? 3.8 : 5, fill: col(cs[k]) }, fr.svg)); });
    const ends = V.map((v, k) => ({ k: k, y: fr.Y(v[3]) })).sort((a, b) => a.y - b.y); for (let i = 1; i < 3; i++) if (ends[i].y - ends[i - 1].y < 18) ends[i].y = ends[i - 1].y + 18;
    ends.forEach((e) => T(fr.svg, X(3) + 10, e.y + 4, (nar ? ["코웨이", "쿠쿠", "SK"][e.k] : ["코웨이", "쿠쿠", "SK인텔릭스"][e.k]) + " " + minus(V[e.k][3]), { style: "fill: var(--" + cs[e.k] + "); font-weight: 700; font-size: " + (nar ? 12 : 13.5) + "px" }));
    lb.forEach((l, i) => { T(fr.svg, X(i), H - 10, nar ? l.replace("20", "").replace(" 1~9월", " 9월") : l, { "text-anchor": "middle" }); hit(fr, X(i) - 40, 80, H - pad.b, () => ({ title: l, rows: P.map((p, k) => [p.n, minus(V[k][i]) + "원", col(cs[k])]) })); });
  }
  function drawLg() {
    const L = D.lg, addL = L.lt[2] - L.lt[1], addC = D.ltm.line, c = addC / (addC + LT.ocf) * 100, g = addL / (addL + L.ocf[2]) * 100;
    hbars("f-lg", "벌어들인 현금 가운데 고객 할부에 묶인 몫", [{ n: "코웨이", s: "최근 12개월", v: c, c: "var(--accent)", t: c.toFixed(0) + "원", tc: "neg-ink", tip: { title: "코웨이(최근 12개월)", rows: [["고객에게 새로 묶인 돈", n0(addC) + "억"], ["그러고 남은 영업현금", minus(LT.ocf) + "억"]] } },
      { n: "LG전자", s: "2025년", v: g, c: "var(--mark-muted)", t: g.toFixed(0) + "원", tip: { title: "LG전자(2025년)", rows: [["장기 매출채권 증가", n0(addL) + "억"], ["그러고 남은 영업현금", n0(L.ocf[2]) + "억"]] } }], { x0: 0, x1: 130, line: 100, lineT: "번 돈 100원", l: 130, r: 70, rh: 52 });
    $("lg-read").textContent = "코웨이는 받을 돈에 " + jo(addC) + " 원을 넣고 영업현금이 " + minus(LT.ocf) + "억원이 됐습니다. LG전자는 장기 매출채권이 " + jo(addL) + " 원 늘고도 영업현금이 " + jo(L.ocf[2]) + " 원 남았습니다(사업보고서 2025, 연결). LG전자의 이 증가를 구독으로 본 것은 제 해석입니다. LG가 따로 나눠 공시하지 않습니다.";
  }
  /* 쿠쿠 말레이시아: 심사 강화 전후 */
  function ckCards() {
    const K = D.cuckooMy, a = K.m9.prev, b = K.m9.cur, m = (v) => minus(v, 0) + "M";
    $("ck-cards").innerHTML = [["매출", m(a.rev), m(b.rev), sg((b.rev / a.rev - 1) * 100, 0) + "%", "dn"], ["영업현금", m(a.ocf), m(b.ocf), "흑자 전환", "up"], ["못 받는 돈 ÷ 매출", pc(a.imp / a.rev), pc(b.imp / b.rev), "아직 그대로", "eq"], ["활성 주문", n0(K.orders[2024] * 100) + "만", n0(K.orders[2025] * 100) + "만", sg((K.orders[2025] / K.orders[2024] - 1) * 100, 0) + "%", "dn"]]
      .map((r) => '<div><span>' + r[0] + '</span><p><i>' + r[1] + '</i><em>→</em><b>' + r[2] + '</b></p><small class="' + r[4] + '">' + r[3] + "</small></div>").join("");
  }
  function drawMyco() {
    hbars("f-myco", "말레이시아 렌탈 계정", D.myAcc.map((r, i) => ({ n: r[0], v: r[1], c: i ? "var(--mark-muted)" : "var(--accent)", t: r[1].toFixed(0) + "만", t2: r[2] })), { x0: 0, x1: 480, l: 110, r: 20, rn: 8, t2s: 1 });
  }
  /* 해외 여섯 회사: 매출 100원당 영업현금과 못 받은 돈 */
  function drawWays() {
    const M = D.models, cs = { day1: "accent", asgo: "input", svc: "pos" }, host = $("f-ways").querySelector(".plot-host"), nar = (host.clientWidth || 700) < 600, rh = nar ? 58 : 46, l = nar ? 0 : 150, t = 44, H = t + rh * M.length + 6, fr = F.plotFrame($("f-ways"), H, "매출 100원당 영업현금과 못 받은 돈"), W = fr.W, tip = F.makeTip(fr.plot), g = nar ? 22 : 40, w = (W - l - g) / 2, lab = nar ? 36 : 54;
    const X1 = (v) => l + v / 30 * (w - lab), X2 = (v) => l + w + g + v / 130 * (w - lab);
    [[l, "남은 현금", "길수록 좋음"], [l + w + g, "아직 못 받은 돈", "짧을수록 좋음"]].forEach((h) => { const e = T(fr.svg, h[0], 16, h[1], { style: "fill: var(--ink); font-weight: 700; font-size: 14px" }); if (nar) T(fr.svg, h[0], 32, h[2], { style: "fill: var(--muted); font-size: 12px" }); else { const s = S("tspan", { style: "fill: var(--muted); font-weight: 400; font-size: 12.5px" }, e); s.textContent = "  " + h[2]; } });
    M.forEach((m, i) => {
      const y0 = t + rh * i, y = nar ? y0 + 36 : y0 + rh / 2, a = m.ocf / m.rev * 100, b = m.rec == null ? null : m.rec / m.rev * 100, c = "var(--" + cs[m.k] + ")";
      if (i && m.k !== M[i - 1].k) S("line", { x1: 0, x2: W, y1: y0, y2: y0, stroke: col("rule") }, fr.svg);
      const nm = T(fr.svg, nar ? 0 : l - 14, nar ? y0 + 18 : y - 1, m.n, { "text-anchor": nar ? "start" : "end", style: "fill: var(--ink); font-weight: 600; font-size: 14px" });
      if (nar) { const s = S("tspan", { style: "fill: var(--muted); font-weight: 400; font-size: 12px" }, nm); s.textContent = "  " + m.at; } else T(fr.svg, l - 14, y + 15, m.at, { "text-anchor": "end", style: "fill: var(--muted); font-size: 12px" });
      [[X1, a, l], [X2, b, l + w + g]].forEach((q) => {
        if (q[1] == null) { T(fr.svg, q[2], y + 5, "자료에 없음", { style: "fill: var(--muted); font-size: 12.5px" }); return; }
        S("rect", { x: q[2], y: y - 10, width: Math.max(2, q[0](q[1]) - q[2]), height: 20, rx: 3, style: "fill: " + c, class: "rv-bar-x" }, fr.svg);
        T(fr.svg, q[0](q[1]) + 8, y + 5, q[1].toFixed(q[1] < 10 ? 1 : 0) + (nar ? "" : "원"), { style: "fill: var(--ink); font-weight: 700; font-size: 14px" });
      });
      F.wireHit(S("rect", { class: "hit", x: 0, y: y0, width: W, height: rh }, fr.svg), fr.plot, tip, () => ({ title: m.n + " " + m.y, rows: [["매출 100원당 남은 현금", a.toFixed(1) + "원"], ["매출 100원당 못 받은 돈", b == null ? "자료에 없음" : b.toFixed(1) + "원"]].concat(m.capex ? [["설비투자까지 빼면", ((m.ocf - m.capex) / m.rev * 100).toFixed(1) + "원"]] : []) }));
    });
  }

  /* 본사가 해외 법인에서 못 받은 물건값 */
  function drawHq() {
    hbars("f-hq", "해외 법인별로 본사가 못 받은 물건값", C.hqMonths().map((h) => ({ n: h.n, s: n0(h.v) + "억원", v: h.m, c: "var(--accent)", t: h.m.toFixed(0) + "개월 치", tip: { title: h.n, rows: [["2025년 말에 못 받은 물건값", n0(h.v0) + "억"], ["2026년 9월 말", n0(h.v) + "억 (" + sg((h.v / h.v0 - 1) * 100) + "%)"], ["1~9월에 보낸 물건값", n0(h.s) + "억"]] } })),
      { x0: 0, x1: 36, ticks: [0, 12, 24, 36], fx: (v) => (v ? v / 12 + "년" : "0"), l: 130, r: 90, rh: 44, rn: 82 });
  }
  /* 한화투자증권의 2027년 전망 세 번 */
  function drawStreet() {
    const K = D.street, H = 270, fr = F.plotFrame($("f-street"), H, "한화투자증권의 2027년 영업이익과 순차입금 전망"), W = fr.W, tip = F.makeTip(fr.plot), nar = W < 560, g = nar ? 22 : 56, pw = (W - g) / 2, y0 = H - 34, top = 66;
    [["2027년 이익", K.op27, "이익을"], ["2027년 말 빚", K.nd27, "빚을"]].forEach((q, k) => {
      const x0 = k * (pw + g), v = q[1], ch = v[2] / v[0] - 1, bw = pw / 3, Y = (z) => y0 - z / 14500 * (y0 - top);
      const e = T(fr.svg, x0, 16, q[0], { style: "fill: var(--ink); font-weight: 700; font-size: 15px" });
      if (nar) T(fr.svg, x0, 34, "석 달 새 " + sg(ch * 100) + "%", { style: "fill: var(--neg-ink); font-weight: 700; font-size: 13px" }); else { const t = S("tspan", { style: "fill: var(--neg-ink); font-weight: 700; font-size: 14px" }, e); t.textContent = "   석 달 새 " + sg(ch * 100) + "%"; }
      S("line", { class: "base", x1: x0, x2: x0 + pw, y1: y0, y2: y0 }, fr.svg);
      v.forEach((z, i) => {
        const w = Math.min(84, bw * 0.68), x = x0 + bw * (i + 0.5) - w / 2;
        S("path", { d: F.barPath(x, w, y0, Y(z), 4), fill: col(i === 2 ? "accent" : "mark-muted"), class: "rv-bar" }, fr.svg);
        T(fr.svg, x + w / 2, Y(z) - 8, (z / 1e4).toFixed(2) + (nar ? "" : "조"), { "text-anchor": "middle", style: "fill: var(--ink); font-weight: 700; font-size: 14px" });
        T(fr.svg, x + w / 2, H - 12, nar ? K.d[i].replace("월 ", ".").replace("일", "") : K.d[i], { "text-anchor": "middle" });
        F.wireHit(S("rect", { class: "hit", x: x0 + bw * i, y: top - 20, width: bw, height: H - top + 20 }, fr.svg), fr.plot, tip, () => ({ title: "2026년 " + K.d[i] + " 리포트", rows: [["2027년 " + (k ? "말 순차입금(한화 정의)" : "영업이익"), n0(z) + "억"], ["2026년 " + (k ? "말 순차입금" : "영업이익"), n0((k ? K.nd26 : K.op26)[i]) + "억"]] }));
      });
    });
  }
  function streetTable() {
    const A = C.project(), P = C.project(C.PKG), B = C.withStreet().r, Q = C.withStreet(C.PKG).r, c = (r, k, lim) => [0, 2].map((i) => (r[i][k] > lim ? '<b class="neg">' : "<b>") + r[i][k].toFixed(2) + "배</b>");
    $("t-withst").innerHTML = "<thead><tr><th>이익을 어떻게 보나{{str}}</th><th>빚 배율 1년 뒤</th><th>3년 뒤</th><th>등급 배율 1년 뒤</th><th>3년 뒤</th></tr></thead><tbody>" + [["이 페이지의 가정, 지금대로", A], ["한화투자증권의 이익, 지금대로", B], ["이 페이지의 가정, 권고 세 가지", P], ["한화투자증권의 이익, 권고 세 가지", Q]].map((r) => row([r[0]].concat(c(r[1], "ratio", 2.5), c(r[1], "debtEbitda", 3)))).join("") + "</tbody>";
  }

  /* 선택지: 3년 뒤 등급 배율 */
  const OPN = { base: ["지금대로", ""], g0: ["판매 늘리지 않기", "판매 증가 0%"], pay: ["주주환원 줄이기", "40% → 20%"], loss: ["못 받는 돈 줄이기", "3.2% → 2.5%"], coll: ["빨리 받기", "회수율 +3%p"], comm: ["수수료 나눠 주기", "30%를 1년 뒤에"], abs: ["받을 돈 넘기기", "해마다 5,000억"], pkg: ["셋을 함께(권고)", "빨리 받기 + 나눠 주기 + 넘기기"], pkg2: ["권고 + 자사주 멈춤", "환원 25%"] };
  function drawOpt() {
    hbars("f-opt", "선택지별 3년 뒤 총차입금 ÷ EBITDA", C.levers().map((l) => { const r = l.r[2], ok = r.debtEbitda < 3; return { n: OPN[l.id][0], s: OPN[l.id][1], v: r.debtEbitda, c: ok ? "var(--input)" : "var(--mark-muted)", t: r.debtEbitda.toFixed(2) + "배", tc: ok ? "input" : "ink", t2: "(" + r.ratio.toFixed(2) + ")", tip: { title: OPN[l.id][0] + ", 3년 뒤", rows: [["등급 배율", x2(r.debtEbitda)], ["빚 배율", x2(r.ratio)], ["영업이익", n0(r.op) + "억"], ["3년 누적 잉여현금", minus(F.sum(l.r.map((q) => q.fcf))) + "억"]] } }; }),
      { x0: 0, x1: 4, line: 3, lineT: "신용평가사의 선 3.0배", l: 210, r: 120, rh: 44, rn: 76 });
  }

  /* 충격 시험: 권고대로 했을 때. 옅은 막대 = 충격 전, 진한 막대 = 더해진 몫 */
  const SHN = { g: ["판매가 늘지 않음", "판매 증가 10% → 0%"], l: ["못 받는 돈이 늘어남", "손상률 +1.0%p"], c: ["돈이 늦게 들어옴", "회수율 −2%p"], E: ["링깃 약세가 이어짐", "이익 −330억"], m: ["국내 판매 경쟁", "수수료율 +2.4%p"], r: ["금리가 오름", "조달금리 +0.7%p"] };
  function drawEnv() {
    const p0 = C.together(C.PKG, []).debtEbitda, one = C.stress(C.PKG).map((r) => ({ n: SHN[r.id][0], s: SHN[r.id][1], v: r.de })).sort((x, y) => y.v - x.v);
    const two = [["판매 경쟁 + 늦은 회수", ["m", "c"]], ["못 받는 돈 + 늦은 회수", ["l", "c"]], ["환율 + 금리", ["E", "r"]]].map((k, i) => ({ n: k[0], s: "", v: C.together(C.PKG, k[1]).debtEbitda, sep: i ? null : "둘이 겹치면" }));
    hbars("f-env", "충격 뒤 3년 뒤 총차입금 ÷ EBITDA", one.concat(two).map((r) => Object.assign(r, { b: r.v < p0 ? null : p0, bc: soft("input", 30), c: r.v < p0 ? soft("input", 30) : r.v > 3 ? "var(--neg)" : "var(--input)", t: r.v.toFixed(2) + "배", tc: r.v > 3 ? "neg-ink" : "ink", t2: sg(r.v - p0, 2), tip: { title: r.n, rows: [["충격 전", x2(p0)], ["충격 뒤", x2(r.v)]] } })),
      { x0: 2.4, x1: 3.25, line: 3, lineT: "신용평가사의 선 3.0배", ticks: [2.4, 2.6, 2.8, 3.0, 3.2], fx: (v) => v.toFixed(1), l: 210, r: 110, rh: 42, rn: 84 });
  }

  /* ---------- 7. 현금 계산기 ---------- */
  const SL = { g: 10, c: 32, defer: 0, sell: 0, pay: 40 }, FM = { g: (v) => v + "%", c: (v) => v + "%", defer: (v) => v + "%", sell: (v) => n0(v) + "억", pay: (v) => v + "%" };
  const PRE = { base: { g: 10, c: 32, defer: 0, sell: 0, pay: 40 }, g0: { g: 0, c: 32, defer: 0, sell: 0, pay: 40 }, pkg: { g: 10, c: 35, defer: 30, sell: 5000, pay: 40 }, pkg2: { g: 10, c: 35, defer: 30, sell: 5000, pay: 25 } };
  function drawCalc() {
    const u = C.project({ g: SL.g / 100, c: SL.c / 100, defer: SL.defer / 100, sell: SL.sell, pay: SL.pay / 100 }), b = C.project(), now = D.ltm;
    const R0 = 26102 / 9467, ys = (r) => [R0].concat(r.map((x) => x.ratio)), hi = Math.max(5.5, Math.ceil(Math.max.apply(null, ys(u)) * 2) / 2 + 0.2), lo = Math.min(1.5, Math.floor(Math.min.apply(null, ys(u)) * 2) / 2);
    const pad = { l: 48, r: 40, t: 22, b: 34 }, H = 310, fr = frame("f-calc", H, "빚 배율(순차입금 ÷ 영업이익) 3년 경로", pad, lo, hi, (v) => v.toFixed(1) + "배", 5), X = (k) => pad.l + 16 + k / 3 * (fr.W - pad.l - pad.r - 24);
    S("line", { x1: pad.l, x2: fr.W - pad.r, y1: fr.Y(2.5), y2: fr.Y(2.5), stroke: col("neg"), "stroke-width": 2, "stroke-dasharray": "6 5" }, fr.svg); T(fr.svg, pad.l + 6, fr.Y(2.5) + 18, "회사 목표 2.5배", { style: "fill: var(--neg-ink); font-weight: 600" });
    line(fr.svg, ys(b).map((v, k) => [X(k), fr.Y(v)]), col("mark-muted"), { "stroke-dasharray": "5 4", class: "" }); line(fr.svg, ys(u).map((v, k) => [X(k), fr.Y(v)]), col("accent"), { "stroke-width": 3.4, class: "" });
    if (Math.abs(ys(b)[3] - ys(u)[3]) > 0.15) T(fr.svg, X(3), fr.Y(ys(b)[3]) + (ys(b)[3] > ys(u)[3] ? -10 : 20), ys(b)[3].toFixed(2), { "text-anchor": "middle", style: HALO + "fill: var(--ink-2); font-weight: 600" });
    ys(u).forEach((v, k) => {
      S("circle", { cx: X(k), cy: fr.Y(v), r: 4.5, fill: col("accent") }, fr.svg); T(fr.svg, X(k) - (k ? 0 : 4), fr.Y(v) - 10, v.toFixed(2), { "text-anchor": k ? "middle" : "start", style: HALO + "fill: var(--accent); font-weight: 700; font-size: 14px" });
      T(fr.svg, X(k), H - 12, k === 0 ? "지금" : k + "년 뒤", { "text-anchor": "middle" });
      hit(fr, X(k) - 40, 80, H - pad.b, () => ({ title: k === 0 ? "2026년 9월 말(실제)" : k + "년 뒤", rows: k === 0 ? [["빚", n0(now.op * R0) + "억"], ["이익(최근 12개월)", n0(now.op) + "억"], ["빚 배율", x2(R0)]] : [["빚 배율(지금 고른 조건)", x2(v), col("accent")], ["빚 배율(지금대로)", x2(b[k - 1].ratio), col("mark-muted")], ["빚", n0(u[k - 1].nd) + "억"], ["이익", n0(u[k - 1].op) + "억"], ["잉여현금", minus(u[k - 1].fcf) + "억"], ["받을 돈", n0(u[k - 1].A) + "억"]] }));
    });
    const last = u[2], cross = u.findIndex((r) => r.debtEbitda > 3);
    $("c-read").innerHTML = [["3년 뒤 빚 배율", x2(last.ratio), "지금대로면 " + x2(b[2].ratio)], ["3년 뒤 빚", n0(last.nd) + "억", "지금보다 " + sg(last.nd - 26102) + "억"], ["3년 동안 모이는 현금", minus(F.sum(u.map((r) => r.fcf))) + "억", "배당과 이자를 내기 전"], ["등급 배율의 선 3.0배", cross < 0 ? "안 넘음" : cross + 1 + "년째 넘음", "3년 뒤 " + last.debtEbitda.toFixed(2) + "배"]]
      .map((a) => "<div><b>" + a[1] + "</b><span>" + a[0] + ". " + a[2] + "</span></div>").join("");
    document.querySelectorAll("#c-pre button").forEach((e) => e.setAttribute("aria-pressed", String(Object.keys(SL).every((k) => PRE[e.dataset.p][k] === SL[k]))));
    Object.keys(SL).forEach((k) => { $("v-" + k).textContent = FM[k](SL[k]); $("s-" + k).value = SL[k]; });
  }
  Object.keys(SL).forEach((k) => $("s-" + k).addEventListener("input", (e) => { SL[k] = +e.target.value; drawCalc(); }));
  document.querySelectorAll("#c-pre button").forEach((b) => b.addEventListener("click", () => { Object.assign(SL, PRE[b.dataset.p]); drawCalc(); }));

  /* 회수율 × 성장률 지도(2년 뒤 배율) */
  const MC = [0.40, 0.37, 0.35, 0.32, 0.30], MG = [0, 0.05, 0.10, 0.15, 0.20, 0.25];
  function mapTable() {
    const cell = (v) => { const a = Math.max(0, Math.min(1, (v - 2.5) / 2.7)); return '<td style="background: color-mix(in srgb, var(--neg) ' + Math.round(a * 62) + '%, var(--surface))">' + v.toFixed(2) + "</td>"; };
    $("t-map").innerHTML = '<thead><tr><th>회수율(세로), 판매 증가율(가로){{model}}</th>' + MG.map((g) => "<th>" + pc(g, 0) + "</th>").join("") + "</tr></thead><tbody>" + MC.map((c) => '<tr><th scope="row">' + pc(c, 0) + (c === 0.32 ? " <small>지금</small>" : "") + "</th>" + MG.map((g) => cell(C.project({ g: g, c: c })[1].ratio)).join("") + "</tr>").join("") + "</tbody>";
  }

  /* ---------- 8. 선택지 비교 ---------- */
  function leverTable() {
    const de = (v) => (v > 3 ? '<b class="neg">' + v.toFixed(2) + "</b>" : v.toFixed(2));
    $("t-lev").innerHTML = "<thead><tr><th>선택지{{opt}}</th><th>빚 배율<br>1년 뒤</th><th>2년 뒤</th><th>3년 뒤</th><th>등급 배율<br>2년 뒤</th><th>3년 뒤</th><th>3년 뒤 이익</th><th>3년 동안<br>모이는 현금</th></tr></thead><tbody>" + C.levers().map((l) => '<tr class="' + l.id + '"><th scope="row">' + OPN[l.id][0] + (OPN[l.id][1] ? " <small>" + OPN[l.id][1] + "</small>" : "") + "</th>" + l.r.map((r, k) => "<td>" + (k === 2 ? "<b>" + r.ratio.toFixed(2) + "</b>" : r.ratio.toFixed(2)) + "</td>").join("") + "<td>" + de(l.r[1].debtEbitda) + "</td><td>" + de(l.r[2].debtEbitda) + "</td><td>" + n0(l.r[2].op) + "</td><td>" + minus(F.sum(l.r.map((r) => r.fcf))) + "</td></tr>").join("") + "</tbody>";
  }

  /* ---------- 금리 인상기: 이자의 양, 지난 인상기, 체력 비교 ---------- */
  const SM = C.stamina(0.01);
  function drawInt() {
    const up = 0.01, r0 = C.RATES.now, a = C.interestPath(r0)[2], b = C.interestPath(r0 + up)[2], p = C.interestPath(r0 + up, C.PKG)[2], N = a.now;
    const R = [["빚이 그대로, 지금 금리", N + a.rate, 0], ["빚이 그대로, 1%p 더", N + b.rate, 0], ["지금대로 판매, 지금 금리", a.tot, 1], ["지금대로 판매, 1%p 더", b.tot, 1], ["권고대로, 1%p 더", p.tot, 0]];
    hbars("f-int", "3년 뒤 한 해 이자", R.map((r) => ({ n: r[0], v: r[1], b: N, bc: "var(--mark-muted)", c: "var(--accent)", t: n0(r[1]) + "억", t2: "+" + n0(r[1] - N), tc: r[2] ? "neg-ink" : "ink", tip: { title: r[0], rows: [["지금 내는 이자", n0(N) + "억"], ["3년 뒤", n0(r[1]) + "억"], ["늘어나는 이자", n0(r[1] - N) + "억"]] } })), { x0: 0, x1: 2700, l: 190, r: 130, rn: 100, rh: 44 });
  }
  function drawPast() {
    hbars("f-past", "코웨이가 해마다 낸 이자", C.RATES.past.map((r) => ({ n: r[0] + "년", s: "기준금리 " + r[1].toFixed(2) + "%", v: r[2], c: r[0] > 2023 ? "var(--accent)" : "var(--mark-muted)", t: n0(r[2]) + "억", tip: { title: r[0] + "년", rows: [["낸 이자", n0(r[2]) + "억"], ["연말 기준금리", r[1].toFixed(2) + "%"]] } })), { x0: 0, x1: 760, l: 140, r: 70, rh: 44 });
  }
  function drawCash() {
    hbars("f-cash", "1년 안에 갚을 빚 100원당 현금", ["ck", "lg", "cw", "sk", "ch"].map((id) => { const m = SM.find((x) => x.id === id), r = C.RIVALS.find((x) => x.id === id); return { n: r.n, s: "현금 " + (r.cash > 1e4 ? (r.cash / 1e4).toFixed(1) + "조" : n0(r.cash) + "억"), v: m.cashPer, c: id === "cw" ? "var(--accent)" : "var(--mark-muted)", t: m.cashPer == null ? "갚을 빚 없음" : m.cashPer.toFixed(0) + "원", tc: m.cashPer != null && m.cashPer < 100 ? "neg-ink" : "ink", tip: { title: r.n, rows: [["현금과 단기금융상품", n0(r.cash) + "억"], ["1년 안에 갚을 빚", n0(r.due1) + "억"]] } }; }), { x0: 0, x1: 290, line: 100, lineT: "100원", l: 150, r: 70, rh: 46 });
  }
  function rateTables() {
    const tb = (id, head, rows) => { $(id).tHead.innerHTML = "<tr>" + head.map((h) => "<th>" + h + "</th>").join("") + "</tr>"; $(id).tBodies[0].innerHTML = rows.join(""); };
    const tm = (v) => v >= 20 ? n0(v) + "배" : v.toFixed(1) + "배", R = C.RIVALS, big = (v) => v >= 1e4 ? jo(v) : n0(v), line = (n, f) => row([n].concat(SM.map((m, i) => f(m, R[i]))));
    tb("t-stam", ["2026년 9월 말{{stam}}"].concat(R.map((r) => r.n + { cw: "[[qBs]][[qRisk]]", ck: "[[ck]]", sk: "[[sk]]", ch: "[[ch]]", lg: "[[lgq]]" }[r.id])), [
      line("가진 현금", (m, r) => big(r.cash)), line("빌린 돈 전체", (m, r) => r.debt ? big(r.debt) : "없음"), line("1년 안에 갚을 빚", (m, r) => r.due1 ? big(r.due1) : "없음"),
      line("영업이익(한 해)", (m, r) => big(r.op)), line("이익 ÷ 이자", (m, r) => !r.debt ? "이자 거의 없음" : m.cover < 1.5 ? '<b class="neg">' + tm(m.cover) + "</b>" : "<b>" + tm(m.cover) + "</b>"),
      line("금리 1%p 오르면 줄어드는 이익", (m) => m.bite > 10 ? '<b class="neg">' + m.bite.toFixed(0) + "%</b>" : m.add ? m.bite.toFixed(1) + "%" : "0%"),
      line("1년에 빌려야 할 돈", (m) => m.need > 0 ? big(m.need) + "<br><small>이익의 " + (m.needOp >= 10 ? n0(m.needOp) : m.needOp.toFixed(1)) + "배</small>" : "없음"),
      line("고객에게 1년 안에 받을 돈", (m, r) => r.get1 ? big(r.get1) + (r.due1 ? "<br><small>갚을 빚의 " + m.getPer.toFixed(1) + "배</small>" : "") : "따로 공시 안 함")]);
    const H = C.RATES.hike, ch = (a) => { const g = (a[1] / a[0] - 1) * 100; return n0(a[0]) + " → " + n0(a[1]) + "<br><small>" + (Math.abs(g) >= 100 ? (a[1] / a[0]).toFixed(1) + "배" : sg(g, 1) + "%") + "</small>"; };
    tb("t-hike", ["2021년 → 2023년(억원)", "매출", "영업이익", "실제로 낸 이자", "2023년 이익 ÷ 이자"], [["코웨이[[y22]][[y25]]", H.cw], ["SK인텔릭스[[sk23]]", H.sk], ["쿠쿠홈시스[[ck25]]", H.ck]].map((x) => row([x[0], ch(x[1].rev), ch(x[1].op), ch(x[1].intr), tm(x[1].op[1] / x[1].intr[1])])));
  }

  function drawAll() { drawUnit(); drawTerm(); drawFin(); drawTwo(); drawLev(); drawNd(); drawFund(); drawOpm(); drawAcc(); drawWave(); drawPeer(); drawLg(); drawMy(); drawMyco(); drawWays(); drawCalc(); drawOpt(); drawEnv(); drawInt(); drawPast(); drawCash(); drawHq(); drawStreet(); }
  planTable(); tables(); rateTables(); outsideTables(); ckCards(); streetTable(); mapTable(); leverTable(); drawAll(); F.onRedraw(drawAll);

  /* 2026-12-31에 더한 그림(coway-more.js)이 같은 틀을 쓴다 */
  window.CowayViz = { frame: frame, hbars: hbars, waterfall: waterfall, line: line, hit: hit, jo: jo, soft: soft, HALO: HALO, row: row, sg: sg, minus: minus, n0: n0, pc: pc, x2: x2, col: col };

  const R = window.Report;
  if (R) {
    const h0 = D.years.indexOf(2019), cut = (k) => D[k].slice(h0);
    R.heroFig(document.querySelector(".rpt-hero"), { type: "lines", title: "영업이익과 영업현금흐름", unit: "억원, 연결", min: 0, ends: 1,
      ticks: [[0, "2019년"], [2, "2021년"], [4, "2023년"], [6, "2025년"]], series: [{ n: "영업현금흐름", v: cut("ocf"), hi: 1 }, { n: "영업이익", v: cut("op") }] });
    R.toc("#toc", ".rpt-body > section"); R.reveal("[data-rv]");
  }
})();
