/* Expert 구역 공용 그림: 행렬 히트맵, 회귀계수 신뢰구간, 주성분 바이플롯, 실제 대 예측, 막대.
   계산은 assets/engines/expert.js(ExpertMath), 그림 틀은 assets/fin.js(Fin)를 쓴다. 각 함수는 host(.chart > .plot-host 구조)에 SVG를 그린다. */
(function (root) {
  "use strict";
  const F = root.Fin;
  if (!F) return;
  const fmt = (v, d) => (v == null || !isFinite(v) ? "–" : (Math.abs(v) < 1e-12 ? 0 : v).toFixed(d == null ? 2 : d));
  /* 발산형 색: 음수는 파랑(--input), 양수는 구리(--accent), 0은 바탕 */
  function divColor(v, max) {
    const a = Math.min(1, Math.abs(v) / (max || 1));
    return "color-mix(in srgb, " + (v >= 0 ? "var(--accent)" : "var(--input)") + " " + Math.round(a * 85) + "%, var(--surface))";
  }

  /* 행렬 히트맵. opt: { rows, cols, max, digits, label, cell } */
  function heatmap(host, M, opt) {
    opt = opt || {};
    const rows = opt.rows, cols = opt.cols || rows, n = M.length, m = M[0].length;
    const fr0 = host.querySelector(".plot-host"), W0 = Math.max(280, fr0.clientWidth || 600), narrow = W0 < 560;
    const padL = opt.padL || (narrow ? 70 : 110), padT = opt.padT || (narrow ? 70 : 96), cw = Math.max(16, Math.min(opt.cell || 46, (W0 - padL - 8) / m)), ch = Math.min(cw, 34);
    const H = padT + ch * n + 8, fr = F.plotFrame(host, H, opt.label || "행렬"), svg = fr.svg, tip = F.makeTip(fr.plot);
    const max = opt.max || Math.max.apply(null, M.map((r) => Math.max.apply(null, r.map(Math.abs)))) || 1, showNum = cw >= 30;
    cols.forEach((c, j) => { const x = padL + cw * j + cw / 2; F.svgText(svg, x, padT - 6, c, { transform: "rotate(-45 " + x + " " + (padT - 6) + ")", class: "lab", "font-size": 10.5 }); });
    M.forEach((row, i) => {
      F.svgText(svg, padL - 6, padT + ch * i + ch / 2 + 4, rows[i], { "text-anchor": "end", class: "lab", "font-size": 10.5 });
      row.forEach((v, j) => {
        const x = padL + cw * j, y = padT + ch * i;
        F.svgEl("rect", { x: x + 0.5, y: y + 0.5, width: cw - 1, height: ch - 1, fill: divColor(v, max) }, svg);
        if (showNum) F.svgText(svg, x + cw / 2, y + ch / 2 + 4, fmt(v, opt.digits == null ? 2 : opt.digits), Object.assign({ "text-anchor": "middle", class: "val", "font-size": 10 }, Math.abs(v) / max > 0.55 ? { style: "fill: var(--surface)" } : {}));
        const h = F.svgEl("rect", { class: "hit", x: x, y: y, width: cw, height: ch }, svg);
        F.wireHit(h, fr.plot, tip, () => ({ title: rows[i] + " × " + cols[j], rows: [[opt.valueName || "값", fmt(v, 3)]] }));
      });
    });
  }

  /* 회귀계수와 95% 신뢰구간(절편 제외). r: ExpertMath.ols 결과 */
  function coefPlot(host, r, opt) {
    opt = opt || {};
    const k = r.b.length - 1, rowH = 30, padT = 10, padB = 28, H = padT + padB + rowH * k, fr = F.plotFrame(host, H, opt.label || "회귀계수와 신뢰구간"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot);
    const padL = W < 560 ? 104 : 170, padR = 60, lo = Math.min(0, Math.min.apply(null, r.lo.slice(1))), hi = Math.max(0, Math.max.apply(null, r.hi.slice(1)));
    const span = hi - lo || 1, X = (v) => padL + (v - lo + span * 0.05) / (span * 1.1) * (W - padL - padR);
    F.svgEl("line", { x1: X(0), x2: X(0), y1: padT, y2: H - padB, stroke: F.css("--ink-2"), "stroke-dasharray": "3 3" }, svg);
    F.niceTicks(lo, hi, 5).ticks.filter((t) => t >= lo && t <= hi).forEach((t) => F.svgText(svg, X(t), H - 8, opt.tick ? opt.tick(t) : fmt(t, 2), { "text-anchor": "middle" }));
    for (let i = 1; i <= k; i++) {
      const y = padT + rowH * (i - 1) + rowH / 2, sig = r.lo[i] > 0 || r.hi[i] < 0, c = sig ? F.css("--accent") : F.css("--mark-muted");
      F.svgText(svg, padL - 8, y + 4, r.names[i], { "text-anchor": "end", class: "lab" });
      F.svgEl("line", { x1: X(r.lo[i]), x2: X(r.hi[i]), y1: y, y2: y, stroke: c, "stroke-width": 2.5 }, svg);
      F.svgEl("circle", { cx: X(r.b[i]), cy: y, r: 5, fill: c }, svg);
      F.svgText(svg, W - padR + 6, y + 4, (opt.tick ? opt.tick(r.b[i]) : fmt(r.b[i], 3)), { class: "val" });
      const h = F.svgEl("rect", { class: "hit", x: 0, y: y - rowH / 2, width: W, height: rowH }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: r.names[i], rows: [["계수", fmt(r.b[i], 4), c], ["95% 구간", fmt(r.lo[i], 3) + " ~ " + fmt(r.hi[i], 3)], ["t값 · p값", fmt(r.t[i], 2) + " · " + fmt(r.p[i], 3)]] }));
    }
  }

  /* 점 그림 + 선택적 45도선/회귀선. pts: [{x, y, label, color}] */
  function scatter(host, pts, opt) {
    opt = opt || {};
    const H = opt.H || 340, fr = F.plotFrame(host, H, opt.label || "산점도"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot);
    const pad = { l: 52, r: 16, t: 14, b: 40 };
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    let x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    if (opt.diag) { x0 = y0 = Math.min(x0, y0); x1 = y1 = Math.max(x1, y1); }
    const dx = (x1 - x0) * 0.06 || 1, dy = (y1 - y0) * 0.08 || 1; x0 -= dx; x1 += dx; y0 -= dy; y1 += dy;
    const X = (v) => pad.l + (v - x0) / (x1 - x0) * (W - pad.l - pad.r), Y = (v) => pad.t + (y1 - v) / (y1 - y0) * (H - pad.t - pad.b);
    F.niceTicks(x0, x1, 5).ticks.filter((t) => t >= x0 && t <= x1).forEach((t) => { F.svgEl("line", { class: "grid", x1: X(t), x2: X(t), y1: pad.t, y2: H - pad.b }, svg); F.svgText(svg, X(t), H - pad.b + 15, opt.fx ? opt.fx(t) : fmt(t, 2), { "text-anchor": "middle" }); });
    F.niceTicks(y0, y1, 5).ticks.filter((t) => t >= y0 && t <= y1).forEach((t) => { F.svgEl("line", { class: "grid", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, pad.l - 6, Y(t) + 4, opt.fy ? opt.fy(t) : fmt(t, 2), { "text-anchor": "end" }); });
    if (opt.xName) F.svgText(svg, W - pad.r, H - 4, opt.xName + " →", { "text-anchor": "end", class: "lab" });
    if (opt.yName) F.svgText(svg, pad.l + 4, pad.t + 10, "↑ " + opt.yName, { class: "lab" });
    if (opt.diag) F.svgEl("line", { x1: X(x0), y1: Y(x0), x2: X(x1), y2: Y(x1), stroke: F.css("--ink-2"), "stroke-dasharray": "4 4" }, svg);
    if (opt.line) F.svgEl("line", { x1: X(x0), y1: Y(opt.line[0] + opt.line[1] * x0), x2: X(x1), y2: Y(opt.line[0] + opt.line[1] * x1), stroke: F.css("--accent"), "stroke-width": 1.5 }, svg);
    if (opt.paths) opt.paths.forEach((ph) => F.svgEl("polyline", { points: ph.pts.map((p) => X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1)).join(" "), fill: "none", stroke: ph.color, "stroke-width": 1.2, "stroke-opacity": 0.55 }, svg));
    const boxes = [];
    pts.forEach((p) => {
      const cx = X(p.x), cy = Y(p.y);
      F.svgEl("circle", { cx: cx, cy: cy, r: p.r || 4, fill: p.color || F.css("--input"), "fill-opacity": 0.8 }, svg);
      if (p.label && opt.labels !== false) {
        const w = p.label.length * 10, left = cx + 6 + w >= W, b = { x: left ? cx - 6 - w : cx + 6, y: cy - 7, w: w, h: 13 };   /* 오른쪽에 자리가 없으면 점 왼쪽에 */
        if (!boxes.some((o) => b.x < o.x + o.w && b.x + b.w > o.x && b.y < o.y + o.h && b.y + b.h > o.y) && b.x >= 0) { boxes.push(b); F.svgText(svg, left ? cx - 6 : b.x, cy + 4, p.label, Object.assign({ class: "lab", "font-size": 10.5 }, left ? { "text-anchor": "end" } : {})); }
      }
      const h = F.svgEl("circle", { class: "hit", cx: cx, cy: cy, r: 8 }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: p.title || p.label || "", rows: p.rows || [[opt.xName || "x", fmt(p.x, 3)], [opt.yName || "y", fmt(p.y, 3)]] }));
    });
  }

  /* 주성분 바이플롯: 점수(점)와 변수 적재값(화살표) */
  function biplot(host, P, opt) {
    opt = opt || {};
    const H = opt.H || 400, fr = F.plotFrame(host, H, opt.label || "주성분 바이플롯"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), pad = 30;
    const sx = P.scores.map((s) => s[0]), sy = P.scores.map((s) => s[1]), m = Math.max.apply(null, sx.concat(sy).map(Math.abs)) * 1.1 || 1;
    const X = (v) => W / 2 + v / m * (W / 2 - pad), Y = (v) => H / 2 - v / m * (H / 2 - pad);
    F.svgEl("line", { class: "grid", x1: pad, x2: W - pad, y1: H / 2, y2: H / 2 }, svg); F.svgEl("line", { class: "grid", x1: W / 2, x2: W / 2, y1: pad / 2, y2: H - pad / 2 }, svg);
    F.svgText(svg, W - pad, H / 2 - 6, "PC1 " + Math.round(P.explained[0] * 100) + "%", { "text-anchor": "end", class: "lab" });
    F.svgText(svg, W / 2 + 6, 14, "PC2 " + Math.round(P.explained[1] * 100) + "%", { class: "lab" });
    if (opt.paths) opt.paths.forEach((ph) => F.svgEl("polyline", { points: ph.ix.map((i) => X(sx[i]).toFixed(1) + "," + Y(sy[i]).toFixed(1)).join(" "), fill: "none", stroke: ph.color, "stroke-width": 1.4, "stroke-opacity": 0.6 }, svg));
    const la = opt.varNames ? P.loadings[0].map((v, j) => [v, P.loadings[1][j]]) : [], lm = Math.max.apply(null, la.map((l) => Math.hypot(l[0], l[1])).concat([1e-9])), ls = m * 0.85 / lm;
    la.forEach((l, j) => {
      const x2 = X(l[0] * ls), y2 = Y(l[1] * ls);
      F.svgEl("line", { x1: X(0), y1: Y(0), x2: x2, y2: y2, stroke: F.css("--ink-2"), "stroke-width": 1.2, "marker-end": "" }, svg);
      F.svgText(svg, x2 + (l[0] >= 0 ? 4 : -4), y2 + (l[1] >= 0 ? -4 : 12), opt.varNames[j], { "text-anchor": l[0] >= 0 ? "start" : "end", class: "lab", "font-weight": 700, "font-size": 10.5 });
    });
    P.scores.forEach((s, i) => {
      const cx = X(s[0]), cy = Y(s[1]), c = opt.colors ? opt.colors[i] : F.css("--input");
      F.svgEl("circle", { cx: cx, cy: cy, r: opt.r ? opt.r(i) : 4, fill: c, "fill-opacity": 0.75 }, svg);
      if (opt.pointLabels && opt.pointLabels[i]) F.svgText(svg, cx + 5, cy - 5, opt.pointLabels[i], { class: "lab", "font-size": 10 });
      const h = F.svgEl("circle", { class: "hit", cx: cx, cy: cy, r: 8 }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: opt.names ? opt.names[i] : "#" + i, rows: [["PC1", fmt(s[0], 2), c], ["PC2", fmt(s[1], 2)]] }));
    });
  }

  /* 가로 막대(주성분 설명 몫, 적재값 등). items: [[이름, 값]] */
  function bars(host, items, opt) {
    opt = opt || {};
    const rowH = 22, H = 16 + rowH * items.length + 18, fr = F.plotFrame(host, H, opt.label || "막대"), svg = fr.svg, W = fr.W, padL = W < 560 ? 110 : 160, padR = 54;
    const lo = Math.min(0, Math.min.apply(null, items.map((x) => x[1]))), hi = Math.max(0, Math.max.apply(null, items.map((x) => x[1]))), X = (v) => padL + (v - lo) / ((hi - lo) || 1) * (W - padL - padR);
    items.forEach((it, i) => {
      const y = 10 + rowH * i;
      F.svgText(svg, padL - 8, y + rowH / 2 + 4, it[0], { "text-anchor": "end", class: "lab" });
      F.svgEl("rect", { x: Math.min(X(0), X(it[1])), y: y + 4, width: Math.max(1, Math.abs(X(it[1]) - X(0))), height: rowH - 8, rx: 2, fill: it[1] >= 0 ? F.css("--accent") : F.css("--input") }, svg);
      F.svgText(svg, Math.max(X(0), X(it[1])) + 5, y + rowH / 2 + 4, opt.f ? opt.f(it[1]) : fmt(it[1], 2), { class: "val" });
    });
  }

  root.Expert = { heatmap: heatmap, coefPlot: coefPlot, scatter: scatter, biplot: biplot, bars: bars, fmt: fmt };
})(typeof self !== "undefined" ? self : this);
