/* 경영권 거래 후보 스크리닝 Expert 구역: E1 점수에 쓰는 일곱 지표의 상관행렬과 고윳값(유효 지표 수),
   E2 지분이 얇은 회사가 더 비싼가: ln(EV/EBIT) = a + b·최대주주 지분 + c·ln 시가총액 + 업종 더미 (정밀 조회 370곳), 부분 회귀 그림 */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, D = window.MNA_DATA;
  if (!F || !E || !X || !D || !document.getElementById("x-ms-corr")) return;
  const $ = F.$;

  /* ---------- E1: 후보 123곳 × 지표 7개 ---------- */
  const VN = ["ln EV/EBIT", "FCF 수익률", "ln PBR", "매출 성장률", "영업이익률", "최대주주 지분", "순현금 ÷ 시총"];
  const rows = Object.values(D.cos).map((c) => [c.evebit > 0 ? Math.log(c.evebit) : null, c.fcfy, c.pbr > 0 ? Math.log(c.pbr) : null, c.cagr, c.opm, c.vote != null ? c.vote : c.grp, c.netcash]).filter((r) => r.every((v) => v != null && isFinite(v)));
  const R = E.corrMatrix(rows), EG = E.eig(R), lam = EG.values.map((v) => Math.max(0, v));
  const pr = Math.pow(lam.reduce((a, b) => a + b, 0), 2) / lam.reduce((a, b) => a + b * b, 0);   /* 참여비: (Σλ)² ÷ Σλ² */
  let offMax = [0, 0, 0]; R.forEach((r, i) => r.forEach((v, j) => { if (j > i && Math.abs(v) > Math.abs(offMax[0])) offMax = [v, i, j]; }));

  /* ---------- E2: 정밀 조회 370곳 ---------- */
  const dots = D.dots.filter((d) => d[1] != null && d[2] > 0 && d[3] > 0), groups = Array.from(new Set(dots.map((d) => d[0])));
  const dum = (d) => groups.slice(1).map((g) => (d[0] === g ? 1 : 0));
  const y = dots.map((d) => Math.log(d[2])), Xf = dots.map((d) => [d[1], Math.log(d[3])].concat(dum(d)));
  const full = E.ols(Xf, y, ["최대주주 지분", "ln 시가총액"].concat(groups.slice(1)));
  const simple = E.ols(dots.map((d) => [d[1]]), y, ["최대주주 지분"]);
  const fw = E.fwl(dots.map((d) => d[1]), y, dots.map((d) => [Math.log(d[3])].concat(dum(d))));
  const two = full ? { b: full.b.slice(0, 3), lo: full.lo.slice(0, 3), hi: full.hi.slice(0, 3), t: full.t.slice(0, 3), p: full.p.slice(0, 3), names: full.names.slice(0, 3) } : null;
  const NB = 15, ord = fw.ex.map((_, i) => i).sort((a, b) => fw.ex[a] - fw.ex[b]);
  const bins = Array.from({ length: NB }, (_, b) => { const ix = ord.slice(Math.floor(b * ord.length / NB), Math.floor((b + 1) * ord.length / NB)); return { x: E.mean(ix.map((i) => fw.ex[i])), y: E.mean(ix.map((i) => fw.ey[i])), n: ix.length }; });

  function draw() {
    X.heatmap($("x-ms-corr"), R, { rows: VN, label: "일곱 지표 상관행렬", valueName: "상관", max: 1 });
    X.bars($("x-ms-eig"), lam.map((v, i) => ["λ" + (i + 1), v / lam.reduce((a, b) => a + b, 0)]), { label: "고윳값 몫", f: (v) => (v * 100).toFixed(0) + "%" });
    if (two) X.coefPlot($("x-ms-coef"), two, { label: "ln(EV/EBIT) 회귀계수(업종 더미 포함)", tick: (v) => v.toFixed(2) });
    X.scatter($("x-ms-fwl"), bins.map((b, i) => ({ x: b.x * 100, y: b.y, r: 5, color: F.css("--input"), title: (i + 1) + "번째 구간(" + b.n + "곳)", rows: [["걸러 낸 지분", (b.x * 100).toFixed(1) + "%p"], ["걸러 낸 ln(EV/EBIT)", b.y.toFixed(3)]] })), { line: [0, fw.slope / 100], xName: "규모·업종으로 설명되지 않는 최대주주 지분(%p)", yName: "같은 방식으로 걸러 낸 ln(EV/EBIT)", fx: (v) => v.toFixed(0), fy: (v) => v.toFixed(2), label: "부분 회귀 그림(15개 구간 평균)", H: 320 });
  }
  $("x-ms-e1-stat").innerHTML = "<span>후보 × 지표 <b>" + rows.length + " × " + VN.length + "</b></span><span>가장 큰 상관 <b>" + VN[offMax[1]] + " · " + VN[offMax[2]] + " " + offMax[0].toFixed(2) + "</b></span><span>λ₁ 몫 <b>" + (lam[0] / 7 * 100).toFixed(0) + "%</b> · 유효 지표 수(참여비) <b>" + pr.toFixed(1) + "</b>개 / 7</span>";
  if (full) $("x-ms-e2-stat").innerHTML = "<span>회사 <b>" + full.n + "</b>곳 · 업종 <b>" + groups.length + "</b>개</span><span>지분 계수 단순 <b>" + simple.b[1].toFixed(2) + "</b>(p " + simple.p[1].toFixed(2) + ") → 통제 후 <b>" + full.b[1].toFixed(2) + "</b>(95% " + full.lo[1].toFixed(2) + "~" + full.hi[1].toFixed(2) + ")</span><span>ln 시가총액 <b>" + full.b[2].toFixed(2) + "</b>(p " + full.p[2].toFixed(3) + ") · R² <b>" + full.r2.toFixed(2) + "</b></span>";
  draw(); F.onRedraw(draw);
})();
