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

  /* ---------- 1. 한 대의 경제 ---------- */
  const st = { term: 72, comm: 31 };
  function drawUnit() {
    const u = C.unit({ term: st.term, comm: st.comm / 100 }), man = (v) => v / 1e4, r = u.rows;
    const all = r.map((x) => [man(x.cash), man(x.fin), man(x.op)]), hi = Math.max.apply(null, all.map((a) => Math.max.apply(null, a))), lo = Math.min.apply(null, all.map((a) => Math.min.apply(null, a)));
    const pad = { l: 46, r: 84, t: 18, b: 34 }, H = 320, fr = frame("f-unit", H, "계약 한 건의 누적 현금과 누적 이익", pad, Math.floor(lo / 20) * 20, Math.ceil(hi / 20) * 20, (v) => minus(v));
    const X = (m) => pad.l + m / st.term * (fr.W - pad.l - pad.r), K = [["fin", "금융리스 이익", col("accent")], ["op", "운용리스 이익", col("input")], ["cash", "현금", col("ink")]];
    for (let m = 0; m <= st.term; m += 12) T(fr.svg, X(m), H - 14, m === 0 ? "계약일" : m / 12 + "년", { "text-anchor": "middle" });
    K.forEach((k) => line(fr.svg, r.map((x) => [X(x.m), fr.Y(man(x[k[0]]))]), k[2], k[0] === "cash" ? { "stroke-width": 2.8 } : null));
    const xb = X(u.payback); S("line", { x1: xb, x2: xb, y1: fr.Y(0) - 26, y2: fr.Y(0) + 5, stroke: col("ink-2"), "stroke-dasharray": "3 3" }, fr.svg);
    T(fr.svg, xb + 5, fr.Y(0) + 17, "현금 본전 " + u.payback + "개월", { class: "lab", style: "fill: var(--ink-2)" });
    if (fr.W >= 560) T(fr.svg, X(0) + 6, fr.Y(man(r[0].fin)) - 24, "첫날 이익 +" + man(u.day1).toFixed(0) + "만", { style: "fill: var(--accent); font-weight: 600" });
    T(fr.svg, X(0) + 34, fr.Y(man(r[0].cash)) + 5, "첫날 현금 −" + Math.abs(man(r[0].cash)).toFixed(0) + "만", { style: "fill: var(--ink); font-weight: 600" });
    T(fr.svg, X(st.term) + 6, fr.Y(man(u.total)) + 4, "셋 다 " + man(u.total).toFixed(0) + "만", { style: "fill: var(--ink)" });
    const w = (fr.W - pad.l - pad.r) / st.term;
    r.forEach((x) => hit(fr, X(x.m) - w / 2, w, H - pad.b, () => ({ title: x.m === 0 ? "계약일" : x.m + "개월째", rows: K.map((k) => [k[1] + "(누적)", minus(man(x[k[0]]), 1) + "만 원", k[2]]).concat([["남은 채권", man(x.bal).toFixed(1) + "만 원"]]) })));
    $("u-term").textContent = st.term / 12 + "년"; $("u-comm").textContent = st.comm + "%";
    $("u-read").innerHTML = [["첫날 매출", man(u.pv).toFixed(0) + "만 원", "월 렌탈료 " + u.months.toFixed(0) + "개월치"], ["첫날 이익", man(u.day1).toFixed(0) + "만 원", "원가 35%, 수수료 " + st.comm + "%를 뺀 뒤"], ["첫날 나간 현금", man(u.cost + u.comm).toFixed(0) + "만 원", "제품 원가 + 판매수수료"], ["현금 본전", u.payback + "개월", "제품 몫만 보면 " + u.prodBack + "개월"]]
      .map((a) => '<div><b>' + a[1] + "</b><span>" + a[0] + " · " + a[2] + "</span></div>").join("");
  }
  [["term", 12], ["comm", 1]].forEach((k) => { const e = $("i-" + k[0]); e.addEventListener("input", () => { st[k[0]] = +e.value * k[1]; drawUnit(); }); });

  /* ---------- 2. 9년 재무 ---------- */
  const LT = { op: D.ltm.op, ocf: D.ocf[8] - D.m9.prev.ocf + D.m9.cur.ocf, flr: D.m9.cur.flr, rev: D.rev[8] - D.m9.prev.rev + D.m9.cur.rev };
  function drawFin() {
    const lab = D.years.map(String).concat(["최근 12개월"]), op = D.op.concat([LT.op]), oc = D.ocf.concat([LT.ocf]), fl = D.flr.concat([LT.flr]), pad = { l: 52, r: 20, t: 18, b: 8 };
    const fr = frame("f-fin", 270, "영업이익과 영업현금흐름", pad, -2000, 10000, (v) => minus(v), 6), bw = (fr.W - pad.l - pad.r) / lab.length, X = (i) => pad.l + bw * (i + 0.5);
    line(fr.svg, op.map((v, i) => [X(i), fr.Y(v)]), col("accent")); line(fr.svg, oc.map((v, i) => [X(i), fr.Y(v)]), col("ink"));
    lab.forEach((l, i) => {
      [[op[i], "accent"], [oc[i], "ink"]].forEach((p) => S("circle", { cx: X(i), cy: fr.Y(p[0]), r: 3.4, fill: col(p[1]) }, fr.svg));
      hit(fr, X(i) - bw / 2, bw, 262, () => ({ title: l, rows: [["영업이익", n0(op[i]) + "억", col("accent")], ["영업현금흐름", minus(oc[i]) + "억", col("ink")], ["현금 ÷ 이익", pc(oc[i] / op[i], 0).replace("-", "−")]] }));
    });
    [0, 3, 8, 9].forEach((i) => { T(fr.svg, X(i), fr.Y(op[i]) + (i === 0 ? 18 : -10), n0(op[i]), { "text-anchor": "middle", style: "fill: var(--accent); font-weight: 600" }); const nr = fr.W < 560 && i === 8; T(fr.svg, X(i) - (nr ? 7 : 0), fr.Y(oc[i]) + (i === 0 ? -10 : nr ? 8 : 18), minus(oc[i]), { "text-anchor": nr ? "end" : "middle", style: "fill: var(--ink); font-weight: 600" }); });
    const f2 = frame("f-flr", 190, "금융리스채권 잔액", { l: 52, r: 20, t: 18, b: 34 }, 0, 60000, (v) => n0(v), 3);
    fl.forEach((v, i) => {
      S("path", { d: F.barPath(X(i) - bw * 0.32, bw * 0.64, f2.Y(0), f2.Y(v), 3), fill: col("mark-muted"), class: "rv-bar" }, f2.svg);
      T(f2.svg, X(i), f2.Y(v) - 6, f2.W < 560 ? (v / 1e4).toFixed(1) + "조" : n0(v), { "text-anchor": "middle", style: "fill: var(--ink-2)" });
      T(f2.svg, X(i), 174, f2.W < 560 && i < 9 ? "’" + lab[i].slice(2) : i === 9 ? (f2.W < 560 ? "26.9" : "26.9말") : lab[i], { "text-anchor": "middle" });
      hit(f2, X(i) - bw / 2, bw, 160, () => ({ title: i === 9 ? "2026년 9월 말" : lab[i] + "년 말", rows: [["금융리스채권(순액)", n0(v) + "억"]] }));
    });
  }

  /* ---------- 3. 빚의 잣대 ---------- */
  function drawLev() {
    const L = C.leverage(), pad = { l: 40, r: 30, t: 16, b: 34 }, H = 290, fr = frame("f-lev", H, "순차입금 ÷ 영업이익(최근 네 분기)", pad, 1, 3, (v) => v.toFixed(1), 4);
    const X = (k) => pad.l + 14 + k / 12 * (fr.W - pad.l - pad.r - 28), step = X(1) - X(0);   /* 4Q24 = 0, 4Q27 = 12 */
    S("rect", { x: pad.l, y: fr.Y(3), width: fr.W - pad.l - pad.r, height: fr.Y(2.5) - fr.Y(3), fill: col("neg"), "fill-opacity": 0.07 }, fr.svg);
    S("line", { x1: pad.l, x2: fr.W - pad.r, y1: fr.Y(2.5), y2: fr.Y(2.5), stroke: col("neg"), "stroke-width": 1.4 }, fr.svg);
    T(fr.svg, pad.l + 6, fr.Y(2.5) - 6, fr.W < 560 ? "2027년 목표 2.5배" : "회사가 정한 2027년 목표 2.5배", { style: "fill: var(--neg-ink); font-weight: 600" });
    line(fr.svg, [[X(0), fr.Y(1.6)], [X(4), fr.Y(2.1)], [X(12), fr.Y(2.5)]], col("input"), { "stroke-dasharray": "5 4", class: "" });
    if (fr.W >= 560) T(fr.svg, X(9.2), fr.Y(2.36) + 16, "회사 계획 경로", { "text-anchor": "middle", style: "fill: var(--input)" });
    line(fr.svg, L.map((r, k) => [X(k), fr.Y(r.ratio)]), col("accent"), { "stroke-width": 2.8 });
    L.forEach((r, k) => {
      S("circle", { cx: X(k), cy: fr.Y(r.ratio), r: 4, fill: col("accent") }, fr.svg);
      if (k === 0 || (k === 4 && fr.W >= 560) || k === 7) T(fr.svg, X(k) + (k === 7 ? 8 : 0), fr.Y(r.ratio) + (k === 0 ? 20 : k === 7 ? 4 : 20), r.ratio.toFixed(2) + "배", { "text-anchor": k === 7 ? "start" : "middle", style: "fill: var(--accent); font-weight: 700" });
      hit(fr, X(k) - step / 2, step, H - pad.b, () => ({ title: r.q, rows: [["순차입금", n0(r.nd) + "억"], ["최근 네 분기 영업이익", n0(r.op) + "억"], ["배율", x2(r.ratio), col("accent")]] }));
    });
    ["4Q24", "2Q25", "4Q25", "2Q26", "4Q26", "2Q27", "4Q27"].forEach((q, k) => T(fr.svg, X(k * 2), H - 14, q, { "text-anchor": "middle" }));
  }
  function waterfall(id, H, label, items, o) {
    const vals = []; let run = 0; items.forEach((it) => { if (it.total) { vals.push([0, it.v]); run = it.v; } else { vals.push([run, run + it.v]); run += it.v; } });
    const pad = { l: o.l || 52, r: 10, t: 22, b: 40 }, fr = frame(id, H, label, pad, o.y0, o.y1, o.fy, 4), bw = (fr.W - pad.l - pad.r) / items.length, wrap = fr.W < 620;
    items.forEach((it, i) => {
      const a = it.total ? Math.max(vals[i][0], o.y0) : vals[i][0], b = vals[i][1], x = pad.l + bw * i, top = Math.min(fr.Y(a), fr.Y(b)), h = Math.max(1.5, Math.abs(fr.Y(a) - fr.Y(b)));
      S("rect", { x: x + bw * 0.16, y: top, width: bw * 0.68, height: h, rx: 2, fill: it.total ? col("total") : (o.bad(it.v) ? col("neg") : col("pos")), class: "rv-bar" }, fr.svg);
      if (i < items.length - 1) S("line", { x1: x + bw * 0.84, x2: x + bw * 1.16, y1: fr.Y(b), y2: fr.Y(b), stroke: col("mark-muted"), "stroke-dasharray": "2 2" }, fr.svg);
      const sm = wrap && items.length > 7; T(fr.svg, x + bw / 2, top - 6, it.total ? (sm ? it.v.toFixed(1) : o.ft(it.v)) : sm ? sg(it.v, 1) : o.fd(it.v), { "text-anchor": "middle", style: "fill: var(--ink); font-weight: 600; font-size: " + (sm ? 9 : wrap ? 10 : 11) + "px" });
      const nm = wrap && it.s ? it.s : it.n, ws = nm.split("|"); ws.forEach((t, k) => T(fr.svg, x + bw / 2, H - 24 + 13 * k, t, { "text-anchor": "middle", style: "font-size: " + (wrap ? (items.length > 7 ? 9 : 10) : 11) + "px" }));
      hit(fr, x, bw, H - pad.b, () => ({ title: nm.replace("|", " "), rows: [[it.total ? "값" : "변화", it.total ? o.ft(it.v) : o.fd(it.v)]] }));
    });
  }
  function drawNd() {
    const b = D.ndBridge;
    waterfall("f-nd", 260, "순차입금 다리 2024년 말에서 2026년 9월 말", [{ n: "2024년 말", s: "24년|말", v: b.start, total: 1 }, { n: "잉여현금 적자", s: "현금|적자", v: b.fcf }, { n: "배당·자사주", s: "배당·|자사주", v: b.ret }, { n: "이자·기타", s: "이자|기타", v: b.other }, { n: "2026년 9월 말", s: "26년|9월", v: b.end, total: 1 }],
      { y0: 0, y1: 30000, fy: n0, ft: n0, fd: (v) => sg(v), bad: (v) => v > 0 });
  }

  /* ---------- 4. 이익의 질 ---------- */
  function drawOpm() {
    const b = C.opmBridge(), short = { "매출원가": "원가", "판매수수료": "판매|수수료", "손상차손": "손상", "급여·상여": "급여", "감가상각": "감가", "광고선전": "광고", "판매촉진": "판촉", "지급수수료·기타": "기타" };
    waterfall("f-opm", 270, "영업이익률 다리 2025년 9개월에서 2026년 9개월", [{ n: "2025년|1~9월", s: "25년", v: b.from * 100, total: 1 }].concat(b.items.map((x) => ({ n: x[0] === "지급수수료·기타" ? "지급수수료|·기타" : x[0], s: short[x[0]], v: x[1] * 100 }))).concat([{ n: "2026년|1~9월", s: "26년", v: b.to * 100, total: 1 }]),
      { y0: 15, y1: 20, fy: (v) => v.toFixed(0) + "%", ft: (v) => v.toFixed(1) + "%", fd: (v) => sg(v, 2), bad: (v) => v < 0, l: 40 });
    $("t-comm").innerHTML = "<thead><tr><th>기간</th><th>판매수수료</th><th>금융리스 매출</th><th>수수료 ÷ 금융리스 매출</th><th>수수료 ÷ 전체 매출</th></tr></thead><tbody>" + D.comm.map((r) => {
      const rev = { "2023": D.rev[6], "2024": D.rev[7], "2025": D.rev[8], "9M25": D.m9.prev.rev, "9M26": D.m9.cur.rev }[r.p];
      return row([r.p.replace("9M25", "2025년 1~9월").replace("9M26", "2026년 1~9월"), n0(r.c), n0(r.S), "<b>" + pc(r.c / r.S) + "</b>", pc(r.c / rev)]);
    }).join("") + "</tbody>";
  }

  /* ---------- 5. 계정 다리와 만기 ---------- */
  function drawAcc() {
    const B = C.accountBridge(), pad = { l: 48, r: 12, t: 20, b: 32 }, H = 330, fr = frame("f-acc", H, "국내 렌탈 계정의 들고 남", pad, -1500, 2000, (v) => minus(v), 6), bw = (fr.W - pad.l - pad.r) / B.length, w = Math.min(56, bw * 0.56);
    B.forEach((r, i) => {
      const x = pad.l + bw * (i + 0.5) - w / 2, y = fr.Y, bar = (a, b, c) => S("rect", { x: x, y: y(Math.max(a, b)), width: w, height: Math.max(1, Math.abs(y(a) - y(b)) - 1), fill: c, rx: 1.5, class: "rv-bar" }, fr.svg);
      bar(0, r.sales + r.buy, col("mark-muted")); bar(0, -r.cancel, col("input")); bar(-r.cancel, -r.cancel - r.expiry, col("accent"));
      S("line", { x1: x - 5, x2: x + w + 5, y1: y(r.net), y2: y(r.net), stroke: col("ink"), "stroke-width": 3 }, fr.svg);
      T(fr.svg, x + w / 2, y(r.sales + r.buy) - 6, n0(r.sales + r.buy), { "text-anchor": "middle" });
      T(fr.svg, x + w / 2, y(r.net) - 6, sg(r.net), { "text-anchor": "middle", style: "fill: var(--ink); font-weight: 700" });
      T(fr.svg, x + w / 2, y(-r.cancel - r.expiry / 2) + 4, n0(r.expiry), { "text-anchor": "middle", style: "fill: var(--surface); font-weight: 600; font-size: " + (fr.W < 560 ? 9 : 11) + "px" });
      T(fr.svg, x + w / 2, y(-r.cancel / 2) + 4, n0(r.cancel), { "text-anchor": "middle", style: "fill: var(--surface); font-weight: 600; font-size: " + (fr.W < 560 ? 9 : 11) + "px" });
      T(fr.svg, x + w / 2, H - 12, String(r.y), { "text-anchor": "middle" });
      hit(fr, pad.l + bw * i, bw, H - pad.b, () => ({ title: r.y + "년 (천 계정)", rows: [["새 계약", n0(r.sales)], ["양수", n0(r.buy)], ["해약(계산)", n0(r.cancel), col("input")], ["만기(나머지)", n0(r.expiry), col("accent")], ["공시된 소유권 도래", r.own ? n0(r.own) : "공시 없음"], ["순증", sg(r.net)]] }));
    });
  }
  function drawWave() {
    const ex = C.flExit().filter((r) => r.y >= 2023), W = C.wave(0.04), G = ex.map((r) => ({ y: r.y, v: [r.out] })).concat(W), pad = { l: 48, r: 12, t: 20, b: 32 }, H = 280;
    const fr = frame("f-wave", H, "금융리스 계정의 이탈과 만기 예상", pad, 0, 2000, n0, 4), bw = (fr.W - pad.l - pad.r) / G.length, C3 = ["accent", "input", "pos"];
    G.forEach((g, i) => {
      const k = g.v.length, w = Math.min(34, bw * 0.8 / Math.max(k, 1.6)), x0 = pad.l + bw * (i + 0.5) - w * k / 2;
      g.v.forEach((v, j) => {
        S("path", { d: F.barPath(x0 + w * j + 1, w - 2, fr.Y(0), fr.Y(v), 2), fill: k === 1 ? col("total") : col(C3[j]), class: "rv-bar" }, fr.svg);
        if (fr.W >= 560 || j === 0) T(fr.svg, x0 + w * (j + 0.5), fr.Y(v) - 5, n0(v), { "text-anchor": "middle" });
      });
      T(fr.svg, pad.l + bw * (i + 0.5), H - 12, g.y + (k === 1 ? "" : "E"), { "text-anchor": "middle" });
      hit(fr, pad.l + bw * i, bw, H - pad.b, () => ({ title: g.y + "년 (천 계정)", rows: k === 1 ? [["실제 이탈(판매 − 순증)", n0(g.v[0])]] : g.v.map((v, j) => ["모두 " + (5 + j) + "년 계약이면", n0(v), col(C3[j])]) }));
    });
  }

  /* ---------- 6. 해외와 경쟁사 ---------- */
  function tables() {
    const mg = (a) => (a ? n0(a[0]) + " <small>(" + pc(a[1] / a[0]).replace("-", "−") + ")</small>" : "–");
    $("t-over").innerHTML = "<thead><tr><th>법인</th><th>2023 매출 (이익률)</th><th>2024</th><th>2025</th><th>2026년 3분기</th><th>1~9월 순손익</th><th>한 줄 진단</th></tr></thead><tbody>" + D.over.map((r) => row([r.n, mg(r.y23), mg(r.y24), mg(r.y25), mg(r.q), minus(r.ni9), r.role])).join("") + "</tbody>";
    const P = ["2023", "2024", "2025", "2026년 1~9월"];
    $("t-peer").innerHTML = "<thead><tr><th>회사</th><th class=\"l\">항목</th>" + P.map((p) => "<th>" + p + "</th>").join("") + "</tr></thead><tbody>" + D.peers.map((r) => {
      const line2 = [["매출", r.rev.map(n0)], ["영업이익률", r.op.map((v, i) => pc(v / r.rev[i]))], ["영업현금 ÷ 영업이익", r.ocf.map((v, i) => "<b" + (v < 0 ? ' class="neg"' : "") + ">" + pc(v / r.op[i], 0).replace("-", "−") + "</b>")], [r.recName + " ÷ 연 매출", r.rec.map((v, i) => (v == null || i === 3 ? "–" : pc(v / r.rev[i], 0)))]];
      return line2.map((l, k) => "<tr>" + (k === 0 ? '<th scope="rowgroup" rowspan="4">' + r.n + "</th>" : "") + '<td class="l">' + l[0] + "</td>" + l[1].map((c) => "<td>" + c + "</td>").join("") + "</tr>").join("");
    }).join("") + "</tbody>";
    const c = C.collection(), R = D.lease.map((l) => C.implicitRate(l.g, l.pv));
    $("t-par").innerHTML = "<thead><tr><th>계수</th><th>값</th><th>어디서 왔나</th></tr></thead><tbody>" + [
      ["회수율 c (1년 회수 ÷ 기초 채권)", "32%", "금융리스 매출 − 현금흐름표의 채권 증가액으로 역산. 2024년 " + pc(c[0].c) + ", 2025년 " + pc(c[1].c) + ", 최근 12개월 " + pc(c[2].c)],
      ["이자율 i ÷ 손상률 l (평균 채권 대비)", "6.4% ÷ 3.2%", "금융리스 이자수익과 손상차손 ÷ 평균 채권. 이자율은 " + c.map((r) => pc(r.i)).join(", ") + ", 손상률은 " + c.map((r) => pc(r.l)).join(", ")],
      ["새 계약의 이익 몫 m", "34%", "1 − 제품 원가율 35%(감가상각을 뺀 렌탈 원가로 추정한 33~37%의 가운데) − 판매수수료율 31%"],
      ["해마다 줄어드는 이익 d", "1,300억", "위 항목으로 설명되지 않는 영업이익 감소. 2024→2025년 1,366억, 2026년 1~9월을 1년으로 늘려 1,216억. 운용리스 매출이 해마다 약 1,000억씩 주는 것과 인건비·지급수수료 증가가 담깁니다"],
      ["그 밖의 현금 X", "800억", "감가상각비 + 기타 운전자본 − 설비투자. 2025년 1,079억, 최근 12개월 815억"],
      ["조달금리 r · 세금 · 환원", "4.0% · 30% · 40%", "2026년 9월 회사채 3.74~4.23%, 최근 법인세 납부 실적, 회사가 약속한 환원율(순이익은 세전이익의 76%로 봄)"]
    ].map((r) => row(r)).join("") + "</tbody>";
    const b = C.backtest(), er = (m, a) => sg(m - a);
    $("t-back").innerHTML = "<thead><tr><th>되돌려 보기</th><th class=\"l\">항목</th><th>모형</th><th>실제</th><th>차이</th></tr></thead><tbody>" + [["2024년 말 → 2025년 말<br><small>계수를 2025년에 맞춤: 재현 점검</small>", b.a], ["2025년 말 → 2026년 9월 말<br><small>2025년 계수 그대로: 맞추지 않은 기간</small>", b.b]].map((g) => [["금융리스채권", "A"], ["영업이익", "op"], ["잉여현금흐름", "fcf"]].map((k, i) => "<tr>" + (i === 0 ? '<th scope="rowgroup" rowspan="3">' + g[0] + "</th>" : "") + '<td class="l">' + k[0] + "</td><td>" + minus(g[1].model[k[1]]) + "</td><td>" + minus(g[1].actual[k[1]]) + "</td><td>" + er(g[1].model[k[1]], g[1].actual[k[1]]) + "</td></tr>").join("")).join("") + "</tbody>";
  }

  /* ---------- 7. 현금 계산기 ---------- */
  const SL = { g: 10, c: 32, defer: 0, sell: 0, pay: 40 }, FM = { g: (v) => v + "%", c: (v) => v + "%", defer: (v) => v + "%", sell: (v) => n0(v) + "억", pay: (v) => v + "%" };
  function drawCalc() {
    const u = C.project({ g: SL.g / 100, c: SL.c / 100, defer: SL.defer / 100, sell: SL.sell, pay: SL.pay / 100 }), b = C.project(), now = D.ltm;
    const R0 = 26102 / 9467, ys = (r) => [R0].concat(r.map((x) => x.ratio)), hi = Math.max(5.5, Math.ceil(Math.max.apply(null, ys(u)) * 2) / 2 + 0.2), lo = Math.min(1.5, Math.floor(Math.min.apply(null, ys(u)) * 2) / 2);
    const pad = { l: 40, r: 64, t: 14, b: 32 }, H = 280, fr = frame("f-calc", H, "순차입금 ÷ 영업이익 3년 경로", pad, lo, hi, (v) => v.toFixed(1), 5), X = (k) => pad.l + 16 + k / 3 * (fr.W - pad.l - pad.r - 24);
    S("line", { x1: pad.l, x2: fr.W - pad.r, y1: fr.Y(2.5), y2: fr.Y(2.5), stroke: col("neg"), "stroke-dasharray": "4 3" }, fr.svg); T(fr.svg, fr.W - pad.r + 6, fr.Y(2.5) + 4, "목표 2.5", { style: "fill: var(--neg-ink)" });
    line(fr.svg, ys(b).map((v, k) => [X(k), fr.Y(v)]), col("mark-muted"), { "stroke-dasharray": "5 4", class: "" }); line(fr.svg, ys(u).map((v, k) => [X(k), fr.Y(v)]), col("accent"), { "stroke-width": 2.8, class: "" });
    ys(u).forEach((v, k) => {
      S("circle", { cx: X(k), cy: fr.Y(v), r: 4.5, fill: col("accent") }, fr.svg); T(fr.svg, X(k), fr.Y(v) - 10, v.toFixed(2), { "text-anchor": "middle", style: "fill: var(--accent); font-weight: 700" });
      T(fr.svg, X(k), H - 12, k === 0 ? "2026.9" : k + "년 뒤", { "text-anchor": "middle" });
      hit(fr, X(k) - 40, 80, H - pad.b, () => ({ title: k === 0 ? "2026년 9월 말(실제)" : k + "년 뒤", rows: k === 0 ? [["순차입금", n0(now.op * R0) + "억"], ["영업이익(최근 12개월)", n0(now.op) + "억"], ["배율", x2(R0)]] : [["배율(지금 고른 값)", x2(v), col("accent")], ["배율(지금대로)", x2(b[k - 1].ratio), col("mark-muted")], ["순차입금", n0(u[k - 1].nd) + "억"], ["영업이익", n0(u[k - 1].op) + "억"], ["잉여현금흐름", minus(u[k - 1].fcf) + "억"], ["금융리스채권", n0(u[k - 1].A) + "억"]] }));
    });
    const last = u[2], cross = u.findIndex((r) => r.debtEbitda > 3);
    $("c-read").innerHTML = [["3년 뒤 배율", x2(last.ratio), "지금대로면 " + x2(b[2].ratio)], ["3년 뒤 순차입금", n0(last.nd) + "억", "지금보다 " + sg(last.nd - 26102) + "억"], ["3년 누적 잉여현금", minus(F.sum(u.map((r) => r.fcf))) + "억", "환원·이자를 내기 전"], ["총차입금 ÷ EBITDA 3배", cross < 0 ? "3년 안에 안 넘음" : cross + 1 + "년째에 넘음", "3년 뒤 " + last.debtEbitda.toFixed(2) + "배"]]
      .map((a) => "<div><b>" + a[1] + "</b><span>" + a[0] + " · " + a[2] + "</span></div>").join("");
    Object.keys(SL).forEach((k) => { $("v-" + k).textContent = FM[k](SL[k]); $("s-" + k).value = SL[k]; });
  }
  Object.keys(SL).forEach((k) => $("s-" + k).addEventListener("input", (e) => { SL[k] = +e.target.value; drawCalc(); }));
  const PRE = { base: { g: 10, c: 32, defer: 0, sell: 0, pay: 40 }, g0: { g: 0, c: 32, defer: 0, sell: 0, pay: 40 }, pkg: { g: 10, c: 35, defer: 30, sell: 5000, pay: 40 }, pkg2: { g: 10, c: 35, defer: 30, sell: 5000, pay: 25 } };
  document.querySelectorAll("#c-pre button").forEach((b) => b.addEventListener("click", () => { Object.assign(SL, PRE[b.dataset.p]); drawCalc(); }));

  /* 회수율 × 성장률 지도(2년 뒤 배율) */
  const MC = [0.40, 0.37, 0.35, 0.32, 0.30], MG = [0, 0.05, 0.10, 0.15, 0.20, 0.25];
  function mapTable() {
    const cell = (v) => { const a = Math.max(0, Math.min(1, (v - 2.5) / 2.7)); return '<td style="background: color-mix(in srgb, var(--neg) ' + Math.round(a * 62) + '%, var(--surface))">' + v.toFixed(2) + "</td>"; };
    $("t-map").innerHTML = '<thead><tr><th>회수율 ↓ · 판매 증가율 →</th>' + MG.map((g) => "<th>" + pc(g, 0) + "</th>").join("") + "</tr></thead><tbody>" + MC.map((c) => '<tr><th scope="row">' + pc(c, 0) + (c === 0.32 ? " <small>지금</small>" : "") + "</th>" + MG.map((g) => cell(C.project({ g: g, c: c })[1].ratio)).join("") + "</tr>").join("") + "</tbody>";
  }

  /* ---------- 8. 선택지 비교 ---------- */
  function leverTable() {
    const L = C.levers(), mx = 6, bar = (v) => '<span class="lb"><i style="width:' + (v / mx * 100).toFixed(1) + '%"></i></span>', de = (v) => (v > 3 ? '<b class="neg">' + v.toFixed(2) + "</b>" : v.toFixed(2));
    $("t-lev").innerHTML = "<thead><tr><th>선택지 (판매 +10%, 다른 조건은 그대로)</th><th>1년 뒤</th><th>2년 뒤</th><th>3년 뒤</th><th></th><th>총차입금 ÷ EBITDA<br>2년 뒤 → 3년 뒤</th><th>3년 뒤 영업이익</th><th>3년 누적 잉여현금</th></tr></thead><tbody>" + L.map((l) => '<tr class="' + l.id + '"><th scope="row">' + l.n + "</th>" + l.r.map((r, k) => "<td>" + (k === 2 ? "<b>" + r.ratio.toFixed(2) + "</b>" : r.ratio.toFixed(2)) + "</td>").join("") + "<td>" + bar(l.r[2].ratio) + "</td><td>" + de(l.r[1].debtEbitda) + " → " + de(l.r[2].debtEbitda) + "</td><td>" + n0(l.r[2].op) + "</td><td>" + minus(F.sum(l.r.map((r) => r.fcf))) + "</td></tr>").join("") + "</tbody>";
  }

  function drawAll() { drawUnit(); drawFin(); drawLev(); drawNd(); drawOpm(); drawAcc(); drawWave(); drawCalc(); }
  tables(); mapTable(); leverTable(); drawAll(); F.onRedraw(drawAll);

  const R = window.Report;
  if (R) {
    R.flows($("hero-art"), { area: { span: 0.42, max: 580, min: 1000, within: ".rpt-hero .wrap" },
      nodes: [{ x: 0.08, y: 0.30, label: "새 계약", ly: -28 }, { x: 0.46, y: 0.30, label: "금융리스채권", ly: -28 }, { x: 0.92, y: 0.30, label: "현금", ly: -28 }, { x: 0.46, y: 0.72, label: "차입금" }, { x: 0.92, y: 0.72, label: "주주환원" }],
      links: [{ from: 0, to: 1, bend: 0, c: 0, label: "매출 2.4조", dy: 20, n: 34 }, { from: 1, to: 2, bend: 0, c: 2, label: "회수 1.4조", dy: 20, n: 20 }, { from: 3, to: 1, bend: 0, c: 1, label: "", n: 14 }, { from: 3, to: 4, bend: 0, c: 1, label: "", n: 8 }] });
    R.toc("#toc", ".rpt-body > section"); R.reveal("[data-rv]");
  }
})();
