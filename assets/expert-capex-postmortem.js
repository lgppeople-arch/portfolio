/* 투자 되짚기 Expert 구역: E1 누적 평균에서 석 달치 가동률 되풀기, E2 신호가 틀릴 때 단계 투자의 값 */
(function () {
  "use strict";
  const F = window.Fin, X = window.Expert, C = window.CapexPost;
  if (!F || !X || !C || !document.getElementById("x-cp-q")) return;
  const $ = F.$, D = C.DATA, g = Math.pow(D.capGrowth, 0.25) - 1, YS = ["2024", "2025", "2026"];
  const Q = YS.flatMap((y) => { const a = C.quarterly(D.util[y], 0), b = C.quarterly(D.util[y], g); return a.map((v, i) => ({ y: y, i: i, a: v, b: b[i], c: D.util[y][i] })); });

  function drawQ() {
    const H = 300, fr = F.plotFrame($("x-cp-q"), H, "석 달치 가동률"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), pad = { l: 44, r: 10, t: 22, b: 30 }, gw = (W - pad.l - pad.r) / Q.length, bw = Math.min(20, gw * 0.36), Y = (v) => pad.t + (0.8 - v) / 0.8 * (H - pad.t - pad.b);
    [0, 0.2, 0.4, 0.6, 0.8].forEach((t) => { F.svgEl("line", { class: t ? "grid" : "base", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, pad.l - 6, Y(t) + 4, F.pct(t, 0), { "text-anchor": "end" }); });
    Q.forEach((q, k) => {
      const cx = pad.l + gw * (k + 0.5);
      [[q.a, "--accent", cx - bw - 1], [q.b, "--input", cx + 1]].forEach((s) => F.svgEl("path", { class: "rv-bar", d: F.barPath(s[2], bw, Y(0), Y(s[0]), 3), fill: F.css(s[1]) }, svg));
      F.svgText(svg, cx, Y(Math.max(q.a, q.b)) - 7, F.num(q.a * 100), { "text-anchor": "middle", class: "val" });
      F.svgText(svg, cx, H - 9, W < 620 ? (q.i ? q.i + 1 : "’" + q.y.slice(2)) : q.y.slice(2) + "년 " + (q.i + 1) + "분기", { "text-anchor": "middle", class: "lab" });
      const h = F.svgEl("rect", { class: "hit", x: cx - gw / 2, y: pad.t, width: gw, height: H - pad.t - pad.b }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: q.y + "년 " + (q.i + 1) + "분기", rows: [["공시한 누적 평균", F.pct(q.c, 1)], ["생산능력 그대로", F.pct(q.a, 1), F.css("--accent")], ["분기마다 " + F.pct(g, 1) + " 증가", F.pct(q.b, 1), F.css("--input")]] }));
    });
  }
  const As = [0, 0.1, 0.2, 0.3], Bs = [0, 0.25, 0.5, 0.75];
  const drawHeat = () => X.heatmap($("x-cp-heat"), As.map((a) => Bs.map((b) => C.breakEven({ alpha: a, beta: b }) * 100)), { rows: As.map((a) => "잘못 멈춤 " + F.pct(a, 0)), cols: Bs.map((b) => "놓침 " + F.pct(b, 0)), digits: 1, cell: 110, padL: 104, padT: 74, valueName: "한도(%)", label: "더 낼 수 있는 돈의 한도" });

  const gap = Math.max.apply(null, Q.map((q) => Math.abs(q.a - q.b))), o = C.compare({ x: 0 }), I = D.seosan.plan;
  $("x-cp-e1-stat").innerHTML = "<span>2024년 상반기 누적 <b>" + F.pct(Q[1].c, 1) + "</b> · 2분기만 <b>" + F.pct(Q[1].a, 1) + "</b></span><span>생산능력 증가 g <b>분기 " + F.pct(g, 1) + "</b> · 두 가정의 최대 차이 <b>" + F.num(gap * 100, 1) + "%p</b></span>";
  $("x-cp-e2-stat").innerHTML = "<span>p <b>30%</b> · r <b>20%</b> · s <b>26.5%</b> · v <b>10%</b></span><span>기대손실: 한 번에 <b>" + F.num(o.once * I) + "억원</b> · 나눠서 <b>" + F.num(o.staged * I) + "억원</b>(추가 비용 빼고)</span><span>한도 x* <b>" + F.pct(C.breakEven({}), 1) + "</b> · 신호가 나쁘면(β 50%, α 20%) <b>" + F.pct(C.breakEven({ alpha: 0.2, beta: 0.5 }), 1) + "</b></span>";
  const draw = () => { drawQ(); drawHeat(); };
  draw(); F.onRedraw(draw);
})();
