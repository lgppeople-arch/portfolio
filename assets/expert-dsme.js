/* 대우조선해양 Expert 구역: E1 예정원가 오차와 이익, E2 신호 시험의 불확실성 */
(function () {
  "use strict";
  const F = window.Fin, X = window.Expert, C = window.Dsme;
  if (!F || !X || !C || !document.getElementById("x-ds-heat")) return;
  const $ = F.$, D = C.DATA, J = C.JOB, Ss = [0.2, 0.4, 0.6, 0.8], Us = [0, 0.05, 0.1, 0.15, 0.2];
  const V = D.versions, iu = [0, 1].map((i) => C.impliedU(V[0].rev[i], V[2].rev[i])), om = [0, 1].map((i) => V[0].op[i] / V[0].rev[i]);
  const one = C.test(D.panel, 1), two = C.test(D.panel, 2), loo = D.panel.map((f) => C.test(D.panel.filter((g) => g !== f), 1).pAny);
  const drawHeat = () => X.heatmap($("x-ds-heat"), Ss.map((s) => Us.map((u) => C.over(J.P, J.C, u, s) / J.P * 100)), { rows: Ss.map((s) => "진행 " + F.pct(s, 0)), cols: Us.map((u) => "낮게 " + F.pct(u, 0)), digits: 1, cell: 96, padL: 84, padT: 64, valueName: "부풀린 이익(%)", label: "부풀린 누적 이익" });
  const G = [["두 해 연속 신호", one.T.A], ["한 해 신호", one.T.B], ["신호 없음", one.T.none]];
  function drawCI() {
    const rowH = 44, H = rowH * 3 + 34, fr = F.plotFrame($("x-ds-ci"), H, "다음 해 영업적자 비율과 95% 구간"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), l = 116, r = 62, Xs = (v) => l + v * (W - l - r);
    [0, 0.25, 0.5, 0.75, 1].forEach((t) => { F.svgEl("line", { class: t ? "grid" : "base", x1: Xs(t), x2: Xs(t), y1: 4, y2: H - 28 }, svg); F.svgText(svg, Xs(t), H - 10, F.pct(t, 0), { "text-anchor": "middle" }); });
    G.forEach((g, i) => {
      const y = 4 + rowH * (i + 0.5), ci = C.exactCI(g[1][0], g[1][1]), v = g[1][0] / g[1][1], c = F.css(i < 2 ? "--accent" : "--mark-muted");
      F.svgText(svg, l - 10, y - 2, g[0], { "text-anchor": "end", class: "lab", "font-weight": 700 });
      F.svgText(svg, l - 10, y + 13, g[1][0] + "/" + g[1][1], { "text-anchor": "end", class: "lab" });
      F.svgEl("line", { x1: Xs(ci[0]), x2: Xs(ci[1]), y1: y, y2: y, stroke: c, "stroke-width": 4, "stroke-linecap": "round" }, svg);
      F.svgEl("circle", { cx: Xs(v), cy: y, r: 7, fill: c, stroke: F.css("--surface"), "stroke-width": 2 }, svg);
      F.svgText(svg, W - r + 12, y + 4, F.pct(v, 0), { class: "val" });
      const h = F.svgEl("rect", { class: "hit", x: 0, y: y - rowH / 2, width: W, height: rowH }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: g[0], rows: [["다음 해 영업적자", g[1][1] + "번 중 " + g[1][0] + "번"], ["95% 구간", F.pct(ci[0], 0) + "~" + F.pct(ci[1], 0)]] }));
    });
  }
  $("x-ds-e1-stat").innerHTML = "<span>낮게 적은 비율 2013년 <b>" + F.pct(iu[0], 1) + "</b> · 2014년 <b>" + F.pct(iu[1], 1) + "</b></span><span>처음 공시한 영업이익률 <b>" + F.pct(om[0], 1) + "</b> · <b>" + F.pct(om[1], 1) + "</b></span>";
  $("x-ds-e2-stat").innerHTML = "<span>2년 기준(미리 정함): 연속 신호 p <b>" + two.pA.toFixed(2) + "</b> · 신호 전체 p <b>" + two.pAny.toFixed(2) + "</b></span><span>1년 기준(나중에 봄): 신호 전체 p <b>" + one.pAny.toFixed(3) + "</b> · 회사 하나씩 빼면 <b>" + Math.min.apply(null, loo).toFixed(3) + "~" + Math.max.apply(null, loo).toFixed(3) + "</b></span>";
  const draw = () => { drawHeat(); drawCI(); };
  draw(); F.onRedraw(draw);
})();
