/* CXMT 공시 분석 Expert 구역: E1 물량 배수에 따른 가격 몫(부분 식별), E2 가격 하락과 원가 하락의 경주(로그정규 경로 대 손익분기 가격),
   E3 비트 공급의 곱셈 구조(웨이퍼 × 공정 전환 × 가동률) */
(function () {
  "use strict";
  const F = window.Fin, X = window.Expert, S = window.Stats, C = window.Cxmt, D = window.CxmtData, A = window.MEM_DRIVERS;
  if (!F || !X || !S || !C || !D || !A || !document.getElementById("x-cx-pid")) return;
  const $ = F.$, pct = (v, d) => F.pct(v, d == null ? 0 : d), band = () => "color-mix(in srgb, var(--input) 18%, var(--surface))";

  /* ---------- E1 ---------- */
  const B = C.base26(D), PA = C.split26(D, D.path.A), PB = C.split26(D, D.path.B), w0 = D.wafer.CXMT.wpm / D.wpm25 - 1;
  const V0 = 1 + w0, V1 = (1 + w0) * (1 + D.die5 * 0.5), th = (v) => C.fromVolume(D, v).share;
  function drawPid() {
    const H = 300, fr = F.plotFrame($("x-cx-pid"), H, "물량 배수에 따른 가격 몫"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), pad = { l: 48, r: 14, t: 14, b: 40 };
    const X0 = (v) => pad.l + (v - 1) / 1.2 * (W - pad.l - pad.r), Y = (s) => pad.t + (1.1 - s) / 0.6 * (H - pad.t - pad.b);
    F.svgEl("rect", { x: X0(V0), y: pad.t, width: X0(V1) - X0(V0), height: H - pad.t - pad.b, style: "fill: " + band() }, svg);
    [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1].forEach((t) => { F.svgEl("line", { class: t === 1 ? "base" : "grid", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, pad.l - 6, Y(t) + 4, pct(t), { "text-anchor": "end" }); });
    (W < 520 ? [1, 1.4, 1.8, 2.2] : [1, 1.2, 1.4, 1.6, 1.8, 2, 2.2]).forEach((t) => F.svgText(svg, X0(t), H - 20, "×" + t.toFixed(1), { "text-anchor": t === 2.2 ? "end" : "middle" }));
    F.svgText(svg, W - pad.r, H - 4, "1년 사이 물량 배수 V", { "text-anchor": "end", class: "lab" });
    let d = ""; for (let i = 0; i <= 60; i++) { const v = 1 + 1.2 * i / 60; d += (i ? "L" : "M") + X0(v).toFixed(1) + " " + Y(th(v)).toFixed(1); }
    F.svgEl("path", { class: "cline rv-line", d: d, stroke: F.css("--accent") }, svg);
    F.svgText(svg, X0(V0) + 5, H - pad.b - 8, "물리적으로 가능한 물량", { class: "lab" });
    [[PA, "A 계약가", -12, "start"], [PB, "B SemiAnalysis", -12, "start"]].forEach((p) => {
      F.svgEl("circle", { cx: X0(p[0].V), cy: Y(p[0].share), r: 6, fill: F.css("--ink"), stroke: F.css("--surface"), "stroke-width": 2 }, svg);
      F.svgText(svg, X0(p[0].V) + 8, Y(p[0].share) + p[2], p[1] + " " + pct(p[0].share), { class: "val", "text-anchor": p[3] });
      const h = F.svgEl("circle", { class: "hit", cx: X0(p[0].V), cy: Y(p[0].share), r: 14 }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: "경로 " + p[1], rows: [["단가", "×" + p[0].P.toFixed(2)], ["물량", "×" + p[0].V.toFixed(2)], ["단위원가", "×" + p[0].U.toFixed(2)], ["가격 몫", pct(p[0].share, 1)]] }));
    });
  }

  /* ---------- E2 ---------- */
  const g = A.asp.map((r) => Math.log(1 + r[1] / 100)), mu = S.mean(g), sd = S.sd(g), be = C.breakEven(D), B0 = 1 - be.drop, CUT = -0.15;
  const pBelow = (h, c) => S.normCdf((Math.log(B0) + h * Math.log(1 + c) - mu * h) / (sd * Math.sqrt(h)));
  const qAt = (h, z) => Math.exp(mu * h + z * sd * Math.sqrt(h)) * 100;
  function drawRace() {
    const H = 330, fr = F.plotFrame($("x-cx-race"), H, "가격 경로와 손익분기 가격"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), pad = { l: 44, r: 16, t: 12, b: 30 }, lo = Math.log(4), hi = Math.log(320);
    const X0 = (h) => pad.l + h / 4 * (W - pad.l - pad.r), Y = (v) => pad.t + (hi - Math.log(v)) / (hi - lo) * (H - pad.t - pad.b), hs = Array.from({ length: 61 }, (_, i) => i / 15);
    const path = (f) => hs.map((h, i) => (i ? "L" : "M") + X0(h).toFixed(1) + " " + Y(f(h)).toFixed(1)).join("");
    F.svgEl("path", { d: path((h) => Math.min(320, qAt(h, 1.645))) + hs.slice().reverse().map((h) => "L" + X0(h).toFixed(1) + " " + Y(qAt(h, -1.645)).toFixed(1)).join("") + "Z", style: "fill: " + band() }, svg);
    [5, 10, 20, 50, 100, 200].forEach((t) => { F.svgEl("line", { class: t === 100 ? "base" : "grid", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, pad.l - 6, Y(t) + 4, String(t), { "text-anchor": "end" }); });
    [0, 1, 2, 3, 4].forEach((h) => F.svgText(svg, X0(h), H - 9, h ? h + "년 뒤" : "지금", { "text-anchor": h === 4 ? "end" : h ? "middle" : "start" }));
    F.svgEl("path", { class: "cline rv-line", d: path((h) => qAt(h, 0)), stroke: F.css("--input") }, svg);
    F.svgEl("path", { class: "cline rv-line", d: path((h) => B0 * Math.pow(1 + CUT, h) * 100), stroke: F.css("--accent") }, svg);
    F.svgEl("path", { class: "cline", d: path(() => B0 * 100), stroke: F.css("--ink-2"), "stroke-dasharray": "5 4" }, svg);
    F.svgText(svg, X0(0) + 6, Y(B0 * 100) - 7, "손익분기 " + (B0 * 100).toFixed(0), { class: "val" });
    [1, 2, 3].forEach((n) => {
      const r = C.worstRun(A.asp, n), v = (1 + r.drop) * 100;
      F.svgEl("circle", { cx: X0(n), cy: Y(v), r: 5, fill: F.css("--ink"), stroke: F.css("--surface"), "stroke-width": 2 }, svg);
      const L = W < 520 && n === 3;
      F.svgText(svg, X0(n) + (L ? 14 : 8), Y(v) - (L ? 9 : 6), (n === 1 ? r.from + "" : r.from + "~" + String(r.to).slice(2)) + " −" + F.num(-r.drop * 100) + "%", { class: "lab", "text-anchor": L ? "middle" : "start" });
    });
    [1, 2, 3, 4].forEach((h) => { const z = F.svgEl("rect", { class: "hit", x: X0(h) - 30, y: pad.t, width: h === 4 ? 30 : 60, height: H - pad.t - pad.b }, svg); F.wireHit(z, fr.plot, tip, () => ({ title: h + "년 뒤 (지금 = 100)", rows: [["가격 중앙값", F.num(qAt(h, 0))], ["가격 5%", F.num(qAt(h, -1.645), 1)], ["손익분기(원가 −15%/년)", F.num(B0 * Math.pow(1 + CUT, h) * 100, 1)], ["손익분기 아래일 확률", pct(pBelow(h, CUT), 1)], ["원가 고정이면", pct(pBelow(h, 0), 1)]] })); });
  }

  /* ---------- E3 ---------- */
  const W1 = D.wpmNext / D.wafer.CXMT.wpm - 1, plan = C.bitGrowth(W1, 0.3), Ws = [0, 0.1, 0.2, W1, 0.4], Ss = [0, 0.15, 0.3, 0.45, 0.6];
  function drawBit() {
    X.heatmap($("x-cx-bit"), Ws.map((w) => Ss.map((s) => C.bitGrowth(w, s) * 100)), { rows: Ws.map((w) => "웨이퍼 +" + F.num(w * 100) + "%"), cols: Ss.map((s) => "5세대 +" + F.num(s * 100) + "%p"), digits: 0, cell: 120, padL: 104, padT: 84, valueName: "비트 증가율(%)", label: "비트 공급 증가율" });
  }

  $("x-cx-e1-stat").innerHTML = "<span>R <b>" + B.R.toFixed(2) + "</b> · K <b>" + B.K.toFixed(3) + "</b> · ln(R ÷ K) <b>" + B.dln.toFixed(3) + "</b></span><span>경로 A 단가 ×<b>" + PA.P.toFixed(2) + "</b> · 물량 ×<b>" + PA.V.toFixed(2) + "</b> · 가격 몫 <b>" + pct(PA.share, 1) + "</b></span><span>경로 B 단가 ×<b>" + PB.P.toFixed(2) + "</b> · 물량 ×<b>" + PB.V.toFixed(2) + "</b> · 가격 몫 <b>" + pct(PB.share, 1) + "</b></span><span>물리적 물량 ×<b>" + V0.toFixed(2) + "~" + V1.toFixed(2) + "</b> · 가격 몫 <b>" + pct(th(V1)) + "~" + pct(th(V0)) + "</b></span>";
  $("x-cx-e2-stat").innerHTML = "<span>로그 변동 평균 <b>" + mu.toFixed(3) + "</b> · 표준편차 <b>" + sd.toFixed(3) + "</b>(20년)</span><span>손익분기 아래로 내려갈 확률, 원가 고정: 2년 <b>" + pct(pBelow(2, 0), 1) + "</b> · 3년 <b>" + pct(pBelow(3, 0), 1) + "</b> · 4년 <b>" + pct(pBelow(4, 0), 1) + "</b></span><span>원가 −15%/년: 3년 <b>" + pct(pBelow(3, CUT), 1) + "</b> · 4년 <b>" + pct(pBelow(4, CUT), 1) + "</b></span>";
  $("x-cx-e3-stat").innerHTML = "<span>계획(웨이퍼 +" + pct(W1) + ", 5세대 +30%p) <b>+" + pct(plan) + "</b></span><span>웨이퍼 동결 <b>+" + pct(C.bitGrowth(0, 0.3)) + "</b> · 전환 없음 <b>+" + pct(W1) + "</b></span><span>로그 몫: 웨이퍼 <b>" + pct(Math.log(1 + W1) / Math.log(1 + plan)) + "</b> · 공정 <b>" + pct(Math.log(1.15) / Math.log(1 + plan)) + "</b></span><span>전환을 지우는 가동률 하락 a* <b>−" + pct(1 - 1 / 1.15, 1) + "</b></span>";
  const draw = () => { drawPid(); drawRace(); drawBit(); };
  draw(); F.onRedraw(draw);
})();
