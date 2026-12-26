/* 접을 사업과 지킬 사업 Expert 구역: E1 손실 한도의 최악 배율, E2 기다림의 값을 넣은 철수 기준선 */
(function () {
  "use strict";
  const F = window.Fin, X = window.Expert, L = window.LgExit;
  if (!F || !X || !L || !document.getElementById("x-lg-ratio")) return;
  const $ = F.$, D = L.DATA, r = 0.08, C = L.BASE.cost, HALO = "paint-order: stroke; stroke: var(--surface); stroke-width: 4px";
  const M = L.meter(D.mc), b0 = M[1].cum / C, b1 = M[M.length - 1].cum / C, s = L.mcMoves(2012).sd, T = L.driftTable(r), sg = (v) => (v < 0 ? "−" : "") + F.num(Math.abs(v));

  function frame(id, label, H, x, y, fx, fy, xt, yt, xName) {
    const fr = F.plotFrame($(id), H, label), svg = fr.svg, W = fr.W, p = { l: 50, r: 18, t: 18, b: 42 };
    const PX = (v) => p.l + (v - x[0]) / (x[1] - x[0]) * (W - p.l - p.r), PY = (v) => p.t + (y[1] - v) / (y[1] - y[0]) * (H - p.t - p.b);
    yt.forEach((t) => { F.svgEl("line", { class: t ? "grid" : "base", x1: p.l, x2: W - p.r, y1: PY(t), y2: PY(t) }, svg); F.svgText(svg, p.l - 6, PY(t) + 4, fy(t), { "text-anchor": "end" }); });
    xt.forEach((t) => F.svgText(svg, PX(t), H - 24, fx(t), { "text-anchor": "middle" }));
    F.svgText(svg, W - p.r, H - 6, xName, { "text-anchor": "end", class: "lab" });
    return { fr: fr, svg: svg, W: W, X: PX, Y: PY, tip: F.makeTip(fr.plot) };
  }
  function dot(g, x, y, c, t, dx, dy, anchor, rows) {
    F.svgEl("circle", { cx: g.X(x), cy: g.Y(y), r: 5, fill: F.css(c), stroke: F.css("--surface"), "stroke-width": 2 }, g.svg);
    F.svgText(g.svg, g.X(x) + dx, g.Y(y) + dy, t, { class: "val", "text-anchor": anchor, style: HALO });
    F.wireHit(F.svgEl("circle", { class: "hit", cx: g.X(x), cy: g.Y(y), r: 12 }, g.svg), g.fr.plot, g.tip, () => ({ title: t, rows: rows }));
  }
  function drawRatio() {
    const g = frame("x-lg-ratio", "최악의 배율", 310, [0.2, 3], [0, 6], (v) => F.num(v, 1), (v) => v + "배", [0.5, 1, 1.5, 2, 2.5, 3], [0, 1, 2, 3, 4, 5, 6], "한도 b (철수 비용의 몇 배)");
    let d = ""; for (let b = 0.2; b <= 3.0001; b += 0.02) d += (d ? "L" : "M") + g.X(b).toFixed(1) + " " + g.Y(L.worstRatio(b)).toFixed(1);
    F.svgEl("path", { class: "cline rv-line", d: d, stroke: F.css("--accent") }, g.svg);
    [[b0, "첫 적자에 접기", 10, -6, "start"], [1, "한도 = 철수 비용", 0, 20, "middle"], [b1, "실제(2020년 말)", 0, -12, "middle"]].forEach((q) => dot(g, q[0], L.worstRatio(q[0]), q[0] === 1 ? "--pos" : "--input", q[1] + " " + F.num(L.worstRatio(q[0]), 1) + "배", q[2], q[3], q[4], [["한도 b", F.num(q[0], 2) + "배"], ["최악의 배율", F.num(L.worstRatio(q[0]), 2) + "배"]]));
  }
  function drawExit() {
    const x = [-4500, 1500], y = [-16000, 1000], g = frame("x-lg-exit", "철수 기준선과 해마다의 위치", 350, x, y, (v) => F.num(v / 1e4, 1), (v) => F.num(v / 1e4, 1), [-4000, -3000, -2000, -1000, 0, 1000], [-15000, -10000, -5000, 0], "이익이 한 해에 변하는 폭(지난 3년 평균, 조원)");
    const pts = []; for (let m = x[0]; m <= x[1]; m += 50) { const v = L.exitLine(m, s, r, C); if (v >= y[0]) pts.push([m, v]); }
    const d = pts.map((p, i) => (i ? "L" : "M") + g.X(p[0]).toFixed(1) + " " + g.Y(p[1]).toFixed(1)).join("");
    F.svgEl("path", { d: d + "L" + g.X(pts[pts.length - 1][0]) + " " + g.Y(y[0]) + "L" + g.X(x[0]) + " " + g.Y(y[0]) + "Z", fill: F.css("--neg"), "fill-opacity": 0.08 }, g.svg);
    F.svgEl("path", { class: "cline rv-line", d: d, stroke: F.css("--accent") }, g.svg);
    F.svgText(g.svg, g.X(-4400), g.Y(-14800), "접는 편이 나은 곳", { class: "lab" });
    F.svgText(g.svg, g.X(1450), g.Y(-1700), "기다릴 만한 곳", { class: "lab", "text-anchor": "end" });
    T.forEach((t) => dot(g, t.trend, t.p, t.trend < t.need ? "--neg" : "--pos", t.y + "년", 9, 4, "start", [["접으면 없어질 이익", sg(t.p) + "억원"], ["지난 3년 추세", "해마다 " + sg(t.trend) + "억원"], ["기다리려면 필요한 추세", t.need < -19000 ? "제한 없음" : "해마다 " + sg(t.need) + "억원"]]));
  }
  $("x-lg-e1-stat").innerHTML = "<span>첫 적자(2010년) b <b>" + F.num(b0, 2) + "</b> · 최악 <b>" + F.num(L.worstRatio(b0), 1) + "배</b></span><span>한도 규칙 b <b>1</b> · 최악 <b>2배</b></span><span>실제(2020년 말) b <b>" + F.num(b1, 2) + "</b> · 최악 <b>" + F.num(L.worstRatio(b1), 1) + "배</b></span>";
  const t16 = T.find((t) => t.y === 2016);
  $("x-lg-e2-stat").innerHTML = "<span>변동성 σ <b>" + F.num(s) + "억원</b>(변화 9개) · r <b>8%</b> · C <b>" + F.num(C) + "억원</b></span><span>추세가 0일 때 철수 기준선 <b>" + sg(L.exitLine(0, s, r, C)) + "억원</b></span><span>2016년: 추세 <b>" + sg(t16.trend) + "</b> · 필요 <b>" + sg(t16.need) + "억원</b></span>";
  const draw = () => { drawRatio(); drawExit(); };
  draw(); F.onRedraw(draw);
})();
