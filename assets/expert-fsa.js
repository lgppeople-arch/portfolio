/* 재무제표 분석 프레임워크 Expert 구역(가상 제조사, 기본 입력값): E1 동인 12개 → 결과 4개의 탄력성 야코비 J = ∂ln y ÷ ∂ln x,
   E2 ROE = 순이익률 × 총자산회전율 × 재무레버리지의 로그 분해(2026 → 2030, 해마다 누적) */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, T = window.ThreeEngine;
  if (!F || !E || !X || !T || !document.getElementById("x-fs-j")) return;
  const $ = F.$, D = T.DEFAULTS, K = Object.keys(D.d);
  const KN = { growth: "매출 성장률", cogs: "매출원가율", sga: "판관비율", dep: "감가상각률", capex: "설비투자 ÷ 매출", dso: "매출채권 일수", dio: "재고 일수", dpo: "매입채무 일수", rate: "이자율", tax: "법인세율", payout: "배당성향", minCash: "최소 보유현금" };
  const YN = ["2030 ROE", "2030 ROIC", "5년 누적 FCF", "5년 차입금 감소"];

  /* ---------- E1: x = 기본값 × e^u, y = 결과, J = ∂ln y ÷ ∂u ---------- */
  const out = (r) => { const y = r.years[r.years.length - 1]; return [y.r.roe, y.r.roic, r.years.reduce((a, q) => a + q.cf.cfo + q.cf.cfi, 0), D.open.debt - y.bs.debt]; };
  const base = T.run(D), y0 = out(base);
  const f = (u) => { const x = JSON.parse(JSON.stringify(D)); K.forEach((k, i) => { x.d[k] = D.d[k] * Math.exp(u[i]); }); return out(T.run(x)).map(Math.log); };
  const J = E.jacobian(f, K.map(() => 0), 1e-4), JT = E.T(J);                       /* JT: 동인 × 결과 */
  const top = (j) => K.map((k, i) => [KN[k], JT[i][j]]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));

  /* ---------- E2: ln ROE = ln 순이익률 + ln 회전율 + ln 레버리지 ---------- */
  const Y = base.years, fac = (y) => [y.r.margin, y.r.turnover, y.r.leverage];
  const sp = E.logSplit(fac(Y[0]), fac(Y[Y.length - 1]));
  const FN = ["순이익률", "총자산회전율", "재무레버리지"], FC = ["--accent", "--input", "--pos"];
  const cum = Y.map((y) => { const s = E.logSplit(fac(Y[0]), fac(y)); return [y.year].concat(s.dln, [s.total]); });

  function draw() {
    X.heatmap($("x-fs-j"), JT, { rows: K.map((k) => KN[k]), cols: YN, label: "동인 → 결과 탄력성 행렬", valueName: "탄력성", max: 4, digits: 2, cell: 64 });
    X.bars($("x-fs-split"), FN.map((n, j) => [n, sp.dln[j] * 100]).concat([["ln ROE 변화(합)", sp.total * 100]]), { label: "2026 → 2030 ln ROE 변화의 분해", f: (v) => (v > 0 ? "+" : "") + v.toFixed(1) + "%p" });
    const pts = []; FN.concat(["ln ROE"]).forEach((n, j) => cum.forEach((c) => pts.push({ x: c[0], y: c[j + 1] * 100, r: 3.5, color: F.css(FC[j] || "--mark-muted"), title: n + " " + c[0], rows: [["2026 대비 로그 변화", (c[j + 1] * 100).toFixed(1) + "%p"]] })));
    X.scatter($("x-fs-path"), pts, { paths: FN.concat(["ln ROE"]).map((n, j) => ({ pts: cum.map((c) => [c[0], c[j + 1] * 100]), color: F.css(FC[j] || "--mark-muted") })), xName: "연도", yName: "2026 대비 누적 로그 변화(%p)", fx: (v) => v.toFixed(0), fy: (v) => v.toFixed(0), label: "ROE 세 인수의 누적 로그 변화", H: 320 });
  }
  const t0 = top(0), t3 = top(3);
  $("x-fs-e1-stat").innerHTML = "<span>J: 결과 × 동인 <b>" + J.length + " × " + K.length + "</b>(기본 입력값에서 중심 차분)</span><span>기본 결과 ROE <b>" + (y0[0] * 100).toFixed(1) + "%</b> · ROIC <b>" + (y0[1] * 100).toFixed(1) + "%</b> · 누적 FCF <b>" + y0[2].toFixed(0) + "억</b> · 차입금 감소 <b>" + y0[3].toFixed(0) + "억</b></span><span>ROE에 가장 큰 동인 <b>" + t0[0][0] + " " + t0[0][1].toFixed(2) + "</b> · 차입금 감소에 <b>" + t3[0][0] + " " + t3[0][1].toFixed(2) + "</b></span>";
  $("x-fs-e2-stat").innerHTML = "<span>ROE <b>" + (Y[0].r.roe * 100).toFixed(1) + "% → " + (Y[Y.length - 1].r.roe * 100).toFixed(1) + "%</b>(ln 변화 " + (sp.total * 100).toFixed(1) + "%p)</span><span>순이익률 <b>+" + (sp.dln[0] * 100).toFixed(1) + "%p</b> · 회전율 <b>+" + (sp.dln[1] * 100).toFixed(1) + "%p</b> · 레버리지 <b>" + (sp.dln[2] * 100).toFixed(1) + "%p</b></span><span>레버리지 <b>" + Y[0].r.leverage.toFixed(2) + " → " + Y[Y.length - 1].r.leverage.toFixed(2) + "배</b> · 차입금 <b>" + D.open.debt + " → " + Y[Y.length - 1].bs.debt.toFixed(0) + "억</b></span>";
  draw(); F.onRedraw(draw);
})();
