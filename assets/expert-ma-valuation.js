/* M&A 가치평가 Expert 구역(기본값): E1 영구가치의 가치동인 공식 TV = NOPAT(1 − g/RONIC) ÷ (WACC − g):
   성장은 RONIC > WACC일 때만 가치를 만들고, 출구배수 7배에 숨은 (g, RONIC), E2 가치 범위는 어느 가정의 불확실성에서 오나:
   입력 8개를 함께 흔든 2만 번 계산의 소볼 1차 민감도 지수(분산 분해) */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, M = window.MAEngine, S = window.Stats;
  if (!F || !E || !X || !M || !S || !document.getElementById("x-mv-g")) return;
  const $ = F.$, x = M.DEFAULTS, clone = (o) => JSON.parse(JSON.stringify(o)), v = M.value(x), r = v.w.wacc, pr = M.project(x), last = pr.rows[pr.rows.length - 1];
  const bis = (f, lo, hi) => { for (let i = 0; i < 90; i++) { const m = (lo + hi) / 2; if ((f(lo) > 0) === (f(m) > 0)) lo = m; else hi = m; } return (lo + hi) / 2; };
  const evAt = (ronic, gPct) => { const y = clone(x); y.tv.ronic = ronic; return M.dcfAt(y, pr, r, "gordon", gPct / 100, x.tv.exit).ev; };

  /* ---------- E1 ---------- */
  const RON = [r * 100, x.tv.ronic, 20, 1e9], GS = []; for (let g = 0; g <= 5.0001; g += 0.1) GS.push(g);
  const exitEv = M.dcfAt(x, pr, r, "exit", x.tv.g / 100, x.tv.exit).ev, tvExit = last.ebitda * x.tv.exit;
  const gFor = (ronic) => { const y = clone(x); y.tv.ronic = ronic; return bis((g) => M.terminal(y, pr, r, "gordon", g, x.tv.exit) - tvExit, -0.05, r - 0.001) * 100; };
  const g14 = gFor(x.tv.ronic), gInf = gFor(1e9), ronFor = bis((ro) => { const y = clone(x); y.tv.ronic = ro; return M.terminal(y, pr, r, "gordon", x.tv.g / 100, x.tv.exit) - tvExit; }, 3, 500);
  const slope = (ronic) => (evAt(ronic, x.tv.g + 0.5) - evAt(ronic, x.tv.g - 0.5));

  /* ---------- E2: 가정의 불확실성(예시 범위) ---------- */
  const IN = [["무위험이자율 2.7~3.3%", "rf"], ["시장위험프리미엄 6~8%", "mrp"], ["무부채 베타 1.05 ± 0.15", "betaU"], ["부채비율 D/E 20~40%", "de"], ["규모 프리미엄 0~1%", "size"], ["영구성장률 1.5~3.5%", "g"], ["신규투자수익률 10~20%", "ronic"], ["이익률 전 기간 ±2%p", "mg"]];
  const U = (q, a, b) => a + (b - a) * q.u(), drawIn = (q) => [U(q, 2.7, 3.3), U(q, 6, 8), 1.05 + 0.15 * q.normal(), U(q, 20, 40), U(q, 0, 1), U(q, 1.5, 3.5), U(q, 10, 20), U(q, -2, 2)];
  const ev = (a) => { const y = clone(x); y.wacc.rf = a[0]; y.wacc.mrp = a[1]; y.wacc.betaU = a[2]; y.wacc.de = a[3]; y.wacc.size = a[4]; y.tv.g = a[5]; y.tv.ronic = a[6]; y.grid.margin = x.grid.margin.map((m) => m + a[7]); return M.dcfAt(y, M.project(y), M.wacc(y.wacc, y.tax).wacc, "gordon", a[5] / 100, x.tv.exit).ev; };
  const q = S.rng(3), NS = 20000, XS = [], YS = []; for (let i = 0; i < NS; i++) { const a = drawIn(q); XS.push(a); YS.push(ev(a)); }
  const so = E.sobolFirst(XS, YS, 40), sorted = YS.slice().sort((a, b) => a - b), Q = (p) => S.quantile(sorted, p), pOffer = YS.filter((y) => y > v.offer.ev).length / NS;
  const sumS = so.S.reduce((a, b) => a + b, 0), wS = so.S[0] + so.S[1] + so.S[2] + so.S[3] + so.S[4];
  const pc = (t, d) => (t * 100).toFixed(d === undefined ? 1 : d) + "%";

  function draw() {
    const col = [F.css("--mark-muted"), F.css("--accent"), F.css("--input"), F.css("--neg")];
    X.scatter($("x-mv-g"), [{ x: x.tv.g, y: v.dcf.ev, r: 6, color: F.css("--accent"), label: "기본 " + Math.round(v.dcf.ev).toLocaleString() + "억", title: "영구성장 " + x.tv.g + "% · RONIC " + x.tv.ronic + "%" },
      { x: g14, y: exitEv, r: 5, color: F.css("--neg"), label: "출구배수 " + x.tv.exit + "배 = g " + g14.toFixed(1) + "%", title: "출구배수와 같은 가치", rows: [["RONIC " + x.tv.ronic + "%일 때 g", g14.toFixed(2) + "%"], ["g " + x.tv.g + "%일 때 RONIC", ronFor.toFixed(0) + "%"]] }, { x: 0, y: evAt(r * 100, 0) - 50, r: 0.01 }, { x: 5, y: evAt(1e9, 5) + 30, r: 0.01 }],
      { paths: RON.map((ro, i) => ({ pts: GS.map((g) => [g, evAt(ro, g)]), color: col[i] })).concat([{ pts: [[0, exitEv], [5, exitEv]], color: F.css("--neg") }]), xName: "영구성장률(%)", yName: "기업가치(억원)", fx: (t) => t.toFixed(1), fy: (t) => t.toFixed(0), label: "영구성장률과 신규투자수익률에 따른 기업가치", H: 320 });
    X.bars($("x-mv-sobol"), IN.map((n, i) => [n[0], so.S[i]]), { label: "기업가치 분산 가운데 그 가정 하나로 설명되는 몫(소볼 1차 지수)", f: (t) => pc(t) });
  }
  $("x-mv-e1-stat").innerHTML = "<span>WACC <b>" + pc(r, 2) + "</b> · 잔존가치 비중 " + pc(v.tvShare, 0) + " · 영구성장 방식 기업가치 <b>" + Math.round(v.dcf.ev).toLocaleString() + "억</b></span><span>영구성장률 +1%p의 가치: RONIC = WACC <b>" + Math.round(slope(r * 100)) + "억</b> · " + x.tv.ronic + "% <b>" + Math.round(slope(x.tv.ronic)) + "억</b> · 재투자 없음 <b>" + Math.round(slope(1e9)) + "억</b></span><span>출구배수 " + x.tv.exit + "배(기업가치 " + Math.round(exitEv).toLocaleString() + "억) = g <b>" + g14.toFixed(1) + "%</b>(RONIC " + x.tv.ronic + "%) · 또는 RONIC <b>" + ronFor.toFixed(0) + "%</b>(g " + x.tv.g + "%)</span>";
  $("x-mv-e2-stat").innerHTML = "<span>기업가치 " + NS.toLocaleString() + "번: 중앙값 <b>" + Math.round(Q(0.5)).toLocaleString() + "억</b> · 90% 범위 <b>" + Math.round(Q(0.05)).toLocaleString() + "~" + Math.round(Q(0.95)).toLocaleString() + "억</b> · 제시가 기업가치 " + Math.round(v.offer.ev).toLocaleString() + "억을 넘을 확률 <b>" + pc(pOffer, 0) + "</b></span><span>할인율 다섯 가정의 몫 <b>" + pc(wS, 0) + "</b>(베타 " + pc(so.S[2], 0) + " · 시장위험프리미엄 " + pc(so.S[1], 0) + ") · 1차 지수 합 " + sumS.toFixed(2) + "</span>";
  draw(); F.onRedraw(draw);
})();
