/* 설비투자 키트 Expert 구역(기본값, 일괄 투자 NPV 41.7억): E1 기대 NPV의 닫힌 식(판매량 천장 = 수요에 대한 콜옵션 매도,
   로그정규 부분 기댓값)과 몬테카를로 비교, E2 단계 투자 옵션가치의 출처: 정보 없이 나눠 짓기의 비용과 관측 정확도에 따른 정보의 가치 */
(function () {
  "use strict";
  const F = window.Fin, X = window.Expert, C = window.CapexMcEngine, S = window.Stats;
  if (!F || !X || !C || !S || !document.getElementById("x-cx-wf")) return;
  const $ = F.$, p = C.P0, u = C.UNC, st = C.STAGE, NS = 10000;
  const ln = (s, z) => Math.exp(s * z - s * s / 2);
  /* 본문 시뮬레이션과 같은 순서로 난수를 뽑는다(같은 시드면 같은 경로) */
  const draws = (sdU, n) => { const r = S.rng(u.seed), su = sdU / 100, out = []; for (let i = 0; i < n; i++) { const z1 = r.normal(), z2 = u.rho * z1 + Math.sqrt(1 - u.rho * u.rho) * r.normal(); out.push({ k: { util: ln(su, z1), asp: ln(u.sdA / 100, z2), uvc: ln(u.sdV / 100, r.normal()), fixed: ln(u.sdF / 100, r.normal()), capex: 1 + S.triInv(r.u(), u.capexLo, 0, u.capexHi) / 100 }, zo: r.normal() }); } return out; };

  /* ---------- E1 ---------- */
  const EN = C.expectedNpv(p, u), kc = 1 + (u.capexLo + u.capexHi) / 300;
  const SU = [0, 5, 10, 15, 20, 25, 30, 35, 40];
  const MC = SU.map((sd) => { const v = draws(sd, NS).map((d) => C.project(p, d.k).npv); return { sd: sd, m: S.mean(v), se: S.sd(v) / Math.sqrt(NS) }; });
  const m15 = MC[3], z15 = (m15.m - EN.value) / m15.se;
  const LS = []; for (let sd = 0; sd <= 40; sd += 1) LS.push(sd);
  const cf = LS.map((sd) => [sd, C.expectedNpv(p, Object.assign({}, u, { sdU: sd })).value]);
  const noCap = LS.map((sd) => [sd, C.project(p, { capex: kc, asp: Math.exp(u.rho * sd / 100 * u.sdA / 100) }).npv]);

  /* ---------- E2: 같은 경로에서 정책만 바꾼다 ---------- */
  const D = draws(u.sdU, NS), yes = Object.assign({}, st, { expand: true }), no = Object.assign({}, st, { expand: false });
  const full = [], Y = [], Nn = [];
  D.forEach((d) => { full.push(C.project(p, d.k).npv); Y.push(C.project(p, d.k, yes).npv); Nn.push(C.project(p, d.k, no).npv); });
  const paired = (a) => { const df = a.map((v, i) => v - full[i]); return { m: S.mean(df), se: S.sd(df) / Math.sqrt(NS) }; };
  const OB = [0, 2.5, 5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60, 80];
  const pol = (o) => D.map((d, i) => { const kO = Object.assign({}, d.k, { util: d.k.util * ln(o / 100, d.zo) }); return C.project(p, kO, yes).npv > C.project(p, kO, no).npv ? Y[i] : Nn[i]; });
  const OV = OB.map((o) => Object.assign({ o: o }, paired(pol(o)))), pY = paired(Y), pN = paired(Nn), noInfo = Math.max(pY.m, pN.m);
  let be = null; for (let i = 1; i < OV.length; i++) if (OV[i - 1].m > 0 && OV[i].m <= 0) { be = OV[i - 1].o + (OV[i].o - OV[i - 1].o) * OV[i - 1].m / (OV[i - 1].m - OV[i].m); break; }
  let lo = 0.3, hi = 3; for (let i = 0; i < 60; i++) { const mm = (lo + hi) / 2; if (C.project(p, { util: mm }, yes).npv > C.project(p, { util: mm }, no).npv) hi = mm; else lo = mm; }
  const cut = (lo + hi) / 2, o5 = OV[2];
  const f1 = (v) => (v > 0 ? "+" : "") + v.toFixed(1);

  function draw() {
    X.bars($("x-cx-wf"), [["기본 가정 NPV", EN.base], ["투자비 평균 초과(+" + ((kc - 1) * 100).toFixed(1) + "%)", EN.parts.capex], ["판매량 천장(수요 σ " + u.sdU + "%)", EN.parts.cap], ["수요·단가 상관(ρ " + u.rho + ")", EN.parts.corr], ["기대 NPV(닫힌 식)", EN.value], ["기대 NPV(시뮬레이션 " + NS.toLocaleString() + "번)", m15.m]], { label: "기대 NPV 다리(억원)", f: f1 });
    X.scatter($("x-cx-sd"), MC.map((r) => ({ x: r.sd, y: r.m, r: 4.5, color: F.css("--accent"), title: "수요 σ " + r.sd + "%", rows: [["시뮬레이션 평균", r.m.toFixed(1) + "억"], ["표준오차", r.se.toFixed(2)], ["닫힌 식", C.expectedNpv(p, Object.assign({}, u, { sdU: r.sd })).value.toFixed(1) + "억"]] })).concat([{ x: 0, y: Math.min.apply(null, cf.map((q) => q[1])) - 2, r: 0.01 }, { x: 40, y: EN.base + 2, r: 0.01 }]),
      { paths: [{ pts: cf, color: F.css("--accent") }, { pts: noCap, color: F.css("--mark-muted") }, { pts: [[0, EN.base], [40, EN.base]], color: F.css("--input") }], xName: "수요 불확실성 σ(%)", yName: "기대 NPV(억원)", fx: (v) => v.toFixed(0), fy: (v) => v.toFixed(0), label: "수요 불확실성에 따른 기대 NPV", H: 300 });
    X.scatter($("x-cx-info"), OV.map((r) => ({ x: r.o, y: r.m, r: 4.5, color: r.m > 0 ? F.css("--accent") : F.css("--neg"), label: r.o === 5 ? "본문 5%" : "", title: "관측 오차 σ " + r.o + "%", rows: [["옵션가치", f1(r.m) + "억"], ["표준오차", r.se.toFixed(2)]] })).concat([{ x: 0, y: Math.min(pN.m, pY.m) - 1, r: 0.01 }, { x: 80, y: OV[0].m + 1, r: 0.01 }]),
      { paths: [{ pts: OV.map((r) => [r.o, r.m]), color: F.css("--accent") }, { pts: [[0, 0], [80, 0]], color: F.css("--mark-muted") }, { pts: [[0, pY.m], [80, pY.m]], color: F.css("--neg") }], xName: "2단계 결정 때 수요 관측 오차 σ(%)", yName: "나눠 짓기 − 한 번에 짓기(억원)", fx: (v) => v.toFixed(0), fy: (v) => v.toFixed(0), label: "관측 정확도에 따른 단계 투자의 옵션가치", H: 300 });
  }
  $("x-cx-e1-stat").innerHTML = "<span>기본 가정 NPV <b>" + EN.base.toFixed(1) + "억</b> → 기대 NPV(닫힌 식) <b>" + EN.value.toFixed(1) + "억</b></span><span>시뮬레이션 " + NS.toLocaleString() + "번 <b>" + m15.m.toFixed(1) + "억</b>(표준오차 " + m15.se.toFixed(1) + ", 차이 " + z15.toFixed(1) + "배) · 본문 3,000번 26.2억</span><span>차이의 출처: 투자비 <b>" + EN.parts.capex.toFixed(1) + "</b> · 천장 <b>" + EN.parts.cap.toFixed(1) + "</b> · 상관 <b>" + f1(EN.parts.corr) + "</b>억</span>";
  $("x-cx-e2-stat").innerHTML = "<span>옵션가치(관측 오차 5%) <b>" + f1(o5.m) + "억</b> = 정보 없이 나눠 짓는 비용 <b>" + noInfo.toFixed(1) + "</b> + 정보의 가치 <b>" + f1(o5.m - noInfo) + "</b></span><span>완전한 관측 <b>" + f1(OV[0].m) + "억</b> · 이점이 사라지는 관측 오차 <b>약 " + (be === null ? "–" : be.toFixed(0)) + "%</b></span><span>2단계를 짓는 선: 관측 수요가 계획의 <b>" + (cut * 100).toFixed(1) + "%</b> 이상(다른 가정은 기본값)</span>";
  draw(); F.onRedraw(draw);
})();
