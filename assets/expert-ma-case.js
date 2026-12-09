/* 공개 M&A 사례(HD현대중공업 × HD현대미포) Expert 구역: E1 합병비율을 δ만큼 바꿨을 때 주주 집단 사이의 가치 이전과 지분율(야코비),
   E2 수주잔고 다리(기초 + 합병 + 신규 수주 − 매출 인식 = 기말)의 로그 증가율 섀플리 분해 */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, D = window.DealHhi, S = window.SectorsData;
  if (!F || !E || !X || !D || !document.getElementById("x-mc-tr")) return;
  const $ = F.$;

  /* ---------- E1: n(δ) = n₀(1 + δ), 합친 시가 V 고정(시너지 0) ---------- */
  const T = D.terms, O = D.owner, P = T.mergerPrice, N = O.capitalBefore * 1e6 / T.par, n0 = T.newShares, B = O.before, q = O.added / n0;
  const V = (N + n0) * P / 1e12, VH = N * P / 1e12, VM = n0 * P / 1e12, sH = B / N;
  const C = [sH * VH + q * VM, (1 - sH) * VH, (1 - q) * VM];                       /* 합병 전 각 집단이 가진 가치(조원) */
  const f = (x) => { const n = n0 * (1 + x[0]), t = N + n, a = [(B + q * n) / t, (N - B) / t, (1 - q) * n / t]; return a.map((v, g) => V * v - C[g]).concat([(B + q * n) / t]); };
  const J = E.jacobian(f, [0], 1e-4).map((r) => r[0] / 100);                        /* δ 1%p당 */
  const GN = ["최대주주", "중공업 일반주주", "미포 일반주주"], GC = ["--accent", "--input", "--pos"];
  const grid = []; for (let d = -10; d <= 10; d += 1) grid.push(d);
  const curves = GN.map((_, g) => grid.map((d) => [d, f([d / 100])[g] * 1e4]));      /* 억원 */

  /* ---------- E2: 수주잔고 다리 ---------- */
  const BL = (S && S.companies && S.companies.hhi && S.companies.hhi.notes.backlog) || null;
  const FN = ["합병", "신규 수주", "매출 인식"];
  const lines = BL ? [["전체", [BL.open, BL.merger, BL.new, BL.delivered, BL.close]]].concat(Object.keys(BL.byLine).map((k) => [k, BL.byLine[k]])) : [];
  const SP = lines.map((l) => ({ name: l[0], a: l[1], r: E.bridgeShapley(l[1][0], [l[1][1], l[1][2], -l[1][3]]) }));
  const tot = SP[0] && SP[0].r;

  function draw() {
    X.scatter($("x-mc-tr"), [].concat.apply([], GN.map((nm, g) => [-10, 0, 10].map((d) => { const v = f([d / 100])[g] * 1e4; return { x: d, y: v, r: d === 0 ? 3 : 4.5, color: F.css(GC[g]), title: nm + " · 합병비율 " + (d > 0 ? "+" : "") + d + "%", rows: [["가치 이전", F.num(v, 0) + "억원"]] }; }))),
      { paths: curves.map((pts, g) => ({ pts: pts, color: F.css(GC[g]) })), xName: "합병비율을 실제보다 바꾼 폭 δ(%)", yName: "합병 전 대비 가치 변화(억원)", fx: (v) => v.toFixed(0), fy: (v) => F.num(v, 0), label: "합병비율에 따른 주주 집단 사이의 가치 이전", H: 340 });
    X.bars($("x-mc-j"), GN.map((nm, g) => [nm, J[g] * 1e4]), { label: "δ 1%p당 가치 변화(야코비)", f: (v) => F.num(v, 0) + "억원" });
    if (tot) {
      X.heatmap($("x-mc-bl"), SP.map((s) => s.r ? s.r.phi.map((v) => v * 100) : [0, 0, 0]), { rows: SP.map((s) => s.name), cols: FN, label: "수주잔고 로그 증가율의 섀플리 몫(%p)", valueName: "몫(%p)", max: 45, digits: 1, cell: 64 });
      X.bars($("x-mc-bt"), FN.map((n, j) => [n, tot.phi[j] * 100]).concat([["합계 ln(기말 ÷ 기초)", tot.total * 100], ["합병 빼고(수주 + 매출)", (tot.phi[1] + tot.phi[2]) * 100]]), { label: "전체 수주잔고 로그 증가율 분해", f: (v) => (v > 0 ? "+" : "") + v.toFixed(1) + "%p" });
    }
  }
  $("x-mc-e1-stat").innerHTML = "<span>합친 시가 V <b>" + V.toFixed(2) + "조원</b> = 중공업 " + VH.toFixed(2) + " + 미포 " + VM.toFixed(2) + "</span><span>최대주주 지분 중공업 <b>" + (sH * 100).toFixed(2) + "%</b> · 미포 몫 q <b>" + (q * 100).toFixed(2) + "%</b> → 합병 후 <b>" + (f([0])[3] * 100).toFixed(2) + "%</b></span><span>δ 1%p당 미포 일반주주 <b>+" + F.num(J[2] * 1e4, 0) + "억원</b> · 최대주주 <b>" + F.num(J[0] * 1e4, 0) + "억원</b> · 최대주주 지분율 <b>" + (J[3] * 100).toFixed(3) + "%p</b></span>";
  if (tot) $("x-mc-e2-stat").innerHTML = "<span>수주잔고 <b>" + (BL.open / 1e12).toFixed(2) + " → " + (BL.close / 1e12).toFixed(2) + "조원</b>(ln 증가율 " + (tot.total * 100).toFixed(1) + "%)</span><span>합병 <b>+" + (tot.phi[0] * 100).toFixed(1) + "%p</b> · 신규 수주 <b>+" + (tot.phi[1] * 100).toFixed(1) + "%p</b> · 매출 인식 <b>" + (tot.phi[2] * 100).toFixed(1) + "%p</b></span><span>합병 빼면 <b>" + ((tot.phi[1] + tot.phi[2]) * 100).toFixed(1) + "%p</b> · 수주 ÷ 매출 <b>" + (BL.new / BL.delivered).toFixed(2) + "</b></span>";
  draw(); F.onRedraw(draw);
})();
