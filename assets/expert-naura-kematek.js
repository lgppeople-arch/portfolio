/* 나우라·커마텍 Expert 구역: E1 연구비 자산화와 뒤따라오는 상각, E2 두 평균으로 푸는 히터 이익률과 단가 인하의 효과, E3 증설 사업 수익률의 지형 */
(function () {
  "use strict";
  const F = window.Fin, X = window.Expert, C = window.CnEquip, D = window.CnEquipData;
  if (!F || !X || !C || !D || !document.getElementById("x-nk-amort")) return;
  const $ = F.$, pct = (v, d) => F.pct(v, d == null ? 0 : d), HALO = "paint-order: stroke; stroke: var(--surface); stroke-width: 4px";

  /* ---------- E1 ---------- */
  const N = C.devLife(D), R = D.rd, g0 = Math.pow(R["2025"].cap / R["2021"].cap, 1 / 4) - 1, L0 = D.dev["9M26"] / R["2025"].cap, now = D.devAmort25 / R["2025"].cap, steady = C.amortRatio(g0, N, L0), wave = D.dev["9M26"] / N;
  function drawAmort() {
    const H = 300, fr = F.plotFrame($("x-nk-amort"), H, "자산화 증가율과 상각 비율"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), pad = { l: 48, r: 14, t: 14, b: 40 }, X0 = (g) => pad.l + g / 0.4 * (W - pad.l - pad.r), Y = (v) => pad.t + (1.05 - v) / 1.05 * (H - pad.t - pad.b);
    [0, 0.25, 0.5, 0.75, 1].forEach((t) => { F.svgEl("line", { class: t ? "grid" : "base", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, pad.l - 6, Y(t) + 4, pct(t), { "text-anchor": "end" }); });
    [0, 0.1, 0.2, 0.3, 0.4].forEach((t) => F.svgText(svg, X0(t), H - 20, pct(t), { "text-anchor": t === 0.4 ? "end" : "middle" }));
    F.svgText(svg, W - pad.r, H - 4, "자산으로 올리는 연구비의 연 증가율 g", { "text-anchor": "end", class: "lab" });
    [[0, "--mark-muted", "바로 상각"], [L0, "--accent", F.num(L0, 1) + "년 뒤 상각"]].forEach((s) => {
      let d = ""; for (let i = 0; i <= 40; i++) d += (i ? "L" : "M") + X0(i / 100).toFixed(1) + " " + Y(C.amortRatio(i / 100, N, s[0])).toFixed(1);
      F.svgEl("path", { class: "cline rv-line", d: d, stroke: F.css(s[1]) }, svg);
      F.svgText(svg, X0(0.3), Y(C.amortRatio(0.3, N, s[0])) - 9, s[2], { class: "lab", style: HALO });
    });
    [[now, (W < 520 ? "2025 실제 " : "2025년 실제 ") + pct(now), "--input"], [steady, "안정 상태 " + pct(steady), "--accent"]].forEach((p, i) => {
      F.svgEl("circle", { cx: X0(g0), cy: Y(p[0]), r: 6, fill: F.css(p[2]), stroke: F.css("--surface"), "stroke-width": 2 }, svg);
      const under = !i && W < 520;   // 좁은 화면에서는 세로축 글자와 겹치지 않게 점 아래에 쓴다
      F.svgText(svg, X0(g0) - (under ? 0 : 10), Y(p[0]) + (i ? 18 : under ? 22 : 16), p[1], { class: "val", "text-anchor": under ? "middle" : "end", style: HALO });
      const h = F.svgEl("circle", { class: "hit", cx: X0(g0), cy: Y(p[0]), r: 14 }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: p[1], rows: [["증가율 g", pct(g0, 1)], ["상각 ÷ 자산화", pct(p[0], 1)]] }));
    });
  }

  /* ---------- E2 ---------- */
  const S = D.semi9m25, M = C.heaterMargin(S), pr = C.price(D.heater["9M25"]), uc = pr * (1 - M.g), P0 = C.price(D.heater["2024"]), P1 = D.proj.priceH[5];
  const mg = (p) => 1 - uc / p, mix = (p) => { const h = (S.heat + S.esc) * p / pr, o = S.rev - S.heat - S.esc; return (h - (S.heat + S.esc) * (1 - M.g) + o * S.gmEx) / (h + o); };
  function drawPrice() {
    const H = 300, fr = F.plotFrame($("x-nk-price"), H, "히터 단가와 이익률"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), pad = { l: 48, r: 16, t: 14, b: 40 }, X0 = (p) => pad.l + (p - 15) / 35 * (W - pad.l - pad.r), Y = (v) => pad.t + (0.9 - v) / 0.6 * (H - pad.t - pad.b);
    [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].forEach((t) => { F.svgEl("line", { class: t === 0.3 ? "base" : "grid", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, pad.l - 6, Y(t) + 4, pct(t), { "text-anchor": "end" }); });
    [15, 20, 25, 30, 35, 40, 45, 50].forEach((t) => F.svgText(svg, X0(t), H - 20, F.num(t), { "text-anchor": t === 50 ? "end" : "middle" }));
    F.svgText(svg, W - pad.r, H - 4, "히터 한 개 단가(만 위안)", { "text-anchor": "end", class: "lab" });
    [[mg, "--accent", "히터·정전척"], [mix, "--input", "반도체용 부품 전체"]].forEach((s) => {
      let d = ""; for (let i = 0; i <= 70; i++) { const p = 15 + i / 2; d += (i ? "L" : "M") + X0(p).toFixed(1) + " " + Y(s[0](p)).toFixed(1); }
      F.svgEl("path", { class: "cline rv-line", d: d, stroke: F.css(s[1]) }, svg);
      F.svgText(svg, X0(49.5), Y(s[0](49.5)) - 9, s[2], { class: "lab", "text-anchor": "end", style: HALO });
    });
    [[P1, "회사 계획"], [pr, "2025년 1~9월"], [P0, "2024년"]].forEach((p) => {
      F.svgEl("line", { class: "ref", x1: X0(p[0]), x2: X0(p[0]), y1: pad.t, y2: H - pad.b }, svg);
      F.svgText(svg, X0(p[0]) + (p[0] === P0 ? -5 : 5), H - pad.b - (W < 520 && p[0] === P0 ? 26 : 8), (W < 520 ? { "회사 계획": "계획", "2025년 1~9월": "2025", "2024년": "2024" }[p[1]] : p[1]) + " " + F.num(p[0], 1), { class: "lab", "text-anchor": p[0] === P0 ? "end" : "start", style: HALO });
      [mg, mix].forEach((f, i) => {
        F.svgEl("circle", { cx: X0(p[0]), cy: Y(f(p[0])), r: 5, fill: F.css(i ? "--input" : "--accent"), stroke: F.css("--surface"), "stroke-width": 2 }, svg);
        if (p[0] !== P0) F.svgText(svg, X0(p[0]) + 8, Y(f(p[0])) + 16, pct(f(p[0])), { class: "val", style: HALO });
      });
      const h = F.svgEl("rect", { class: "hit", x: X0(p[0]) - 12, y: pad.t, width: 24, height: H - pad.t - pad.b }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: p[1] + " " + F.num(p[0], 1) + "만 위안", rows: [["히터·정전척", pct(mg(p[0]), 1)], ["반도체용 전체", pct(mix(p[0]), 1)]] }));
    });
  }

  /* ---------- E3 ---------- */
  const Es = [0.1, 0.25, 0.5, 0.75, 1], Ps = [1.1, 1, 0.9, 0.8, 0.7], irr = (e, p) => C.project(D, { esc: e, ph: p, pe: p }).irr;
  function drawIrr() {
    X.heatmap($("x-nk-irr"), Ps.map((p) => Es.map((e) => Math.round(irr(e, p) * 1000) / 10 + 0)), { rows: Ps.map((p) => "가격 " + (p === 1 ? "계획대로" : F.pctSigned(p - 1, 0))), cols: Es.map((e) => F.num(e * 2500) + "개"), digits: 1, cell: 110, padL: 100, padT: 84, valueName: "내부수익률(%)", label: "증설 사업 수익률" });
  }
  const full = C.project(D), dE = (irr(1.05, 1) - irr(0.95, 1)) / 0.1, dP = (irr(1, 1.05) - irr(1, 0.95)) / 0.1, dH = (C.project(D, { heat: 1.05 }).irr - C.project(D, { heat: 0.95 }).irr) / 0.1;

  $("x-nk-e1-stat").innerHTML = "<span>상각 연수 N <b>" + N.toFixed(1) + "년</b> · 자산화 증가율 g <b>" + pct(g0, 1) + "</b> · 대기 기간 L <b>" + L0.toFixed(1) + "년</b></span><span>상각 ÷ 자산화: 2025년 실제 <b>" + pct(now, 1) + "</b> · 안정 상태 <b>" + pct(steady, 1) + "</b></span><span>쌓인 잔액 " + F.num(D.dev["9M26"], 1) + "억 위안이 모두 넘어갈 때 늘어나는 상각 <b>연 " + wave.toFixed(1) + "억 위안</b>, 세금 뒤 2025년 순이익의 <b>" + pct(wave * 0.85 / D.rd["2025"].ni, 1) + "</b></span>";
  $("x-nk-e2-stat").innerHTML = "<span>히터·정전척의 매출 비중 w <b>" + pct(M.w, 1) + "</b> · 이익률 g_H <b>" + pct(M.g, 1) + "</b>(반올림 오차 ±" + F.num((C.heaterMargin(S, [0.00005, -0.00005]).g - M.g) * 100, 2) + "%p)</span><span>개당 원가 <b>" + uc.toFixed(1) + "만 위안</b></span><span>계획 단가 " + P1 + "만 위안이면 히터 <b>" + pct(mg(P1), 1) + "</b>, 전체 <b>" + pct(mix(P1), 1) + "</b></span>";
  $("x-nk-e3-stat").innerHTML = "<span>회사 발표 <b>" + pct(D.proj.pub.irr, 1) + "</b> · 다시 만든 값 <b>" + pct(full.irr, 1) + "</b> · 회수기간 <b>" + full.payback.toFixed(1) + "년</b>(회사 " + D.proj.pub.payback.toFixed(1) + "년)</span><span>10% 줄 때 수익률: 가격 <b>−" + F.num(dP * 10, 1) + "%p</b> · 정전척 수량 <b>−" + F.num(dE * 10, 1) + "%p</b> · 히터 수량 <b>−" + F.num(dH * 10, 1) + "%p</b></span>";
  const draw = () => { drawAmort(); drawPrice(); drawIrr(); };
  draw(); F.onRedraw(draw);
})();
