/* 장비사 심층 분석 Expert 구역: E1 재무 지표 상관행렬과 주성분 바이플롯(회사별 궤적), E2 영업 레버리지 회귀(공통 기울기와 회사 고정효과) */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, D = window.EquipCos || window.EQUIP_COS;
  if (!F || !E || !X || !document.getElementById("x-eq-corr")) return;
  const DATA = D && D.cos ? D : (window.EquipCosData || null);
  if (!DATA) return;
  const $ = F.$, el = F.el;
  const VN = ["매출 증가율", "영업이익률", "매출총이익률", "R&D ÷ 매출", "영업현금흐름 ÷ 매출", "설비투자 ÷ 매출"];
  const rows = [];
  DATA.cos.forEach((c, ci) => c.years.forEach((y, i) => {
    if (i === 0) return; const p = c.years[i - 1]; if (!y.rev || !p.rev) return;
    rows.push({ co: c.name, ci: ci, fy: y.fy, v: [y.rev / p.rev - 1, y.op / y.rev, y.gp / y.rev, y.rd / y.rev, y.ocf / y.rev, y.capex / y.rev], dopm: y.op / y.rev - p.op / p.rev });
  }));
  const COLS = () => [F.css("--input"), F.css("--accent"), F.css("--pos"), F.css("--violet"), F.css("--neg")];
  const Xm = rows.map((r) => r.v), R = E.corrMatrix(Xm), P = E.pca(Xm, { k: 2 });

  /* E2: ΔOPMᵢₜ = a + b·gᵢₜ (+ 회사 더미) */
  const pooled = E.ols(rows.map((r) => [r.v[0]]), rows.map((r) => r.dopm), ["매출 증가율"]);
  const cos = DATA.cos.map((c) => c.name);
  const fe = E.ols(rows.map((r) => [r.v[0]].concat(cos.slice(1).map((n) => (r.co === n ? 1 : 0)))), rows.map((r) => r.dopm), ["매출 증가율"].concat(cos.slice(1)));
  const per = cos.map((n) => { const rr = rows.filter((r) => r.co === n); const s = E.Stats.linreg(rr.map((r) => r.v[0]), rr.map((r) => r.dopm)); return [n, s ? s.b : NaN]; });

  function draw() {
    const col = COLS();
    X.heatmap($("x-eq-corr"), R, { rows: VN, label: "재무 지표 상관행렬", valueName: "상관" });
    X.biplot($("x-eq-bi"), P, { varNames: VN, names: rows.map((r) => r.co + " " + r.fy), colors: rows.map((r) => col[r.ci % 5]), paths: cos.map((n, ci) => ({ ix: rows.map((r, i) => (r.co === n ? i : -1)).filter((i) => i >= 0), color: col[ci % 5] })), pointLabels: rows.map((r, i) => (i === rows.length - 1 || rows[i + 1].co !== r.co ? r.co.split(" ")[0] + " " + String(r.fy).slice(2) : "")), H: 420, label: "주성분 바이플롯" });
    X.scatter($("x-eq-lev"), rows.map((r) => ({ x: r.v[0], y: r.dopm, color: col[r.ci % 5], r: 4.5, title: r.co + " " + r.fy, rows: [["매출 증가율", (r.v[0] * 100).toFixed(1) + "%"], ["영업이익률 변화", (r.dopm * 100 >= 0 ? "+" : "") + (r.dopm * 100).toFixed(1) + "%p"]] })), { labels: false, line: pooled ? [pooled.b[0], pooled.b[1]] : null, xName: "매출 증가율", yName: "영업이익률 변화", fx: (v) => (v * 100).toFixed(0) + "%", fy: (v) => (v * 100).toFixed(0) + "%p", label: "매출 증가율과 영업이익률 변화" });
    X.bars($("x-eq-per"), per, { label: "회사별 영업 레버리지(기울기)", f: (v) => v.toFixed(2) });
  }
  (function () {
    const lg = $("x-eq-lgd"), col = COLS();
    cos.forEach((n, i) => { const s = el("span"), d = el("i"); d.style.background = col[i % 5]; s.appendChild(d); s.appendChild(document.createTextNode(n)); lg.appendChild(s); });
    $("x-e1-stat").innerHTML = "<span>회사·연도 <b>" + rows.length + "</b>개 × 지표 <b>6</b>개(표준화)</span><span>PC1 <b>" + Math.round(P.explained[0] * 100) + "%</b> · PC2 <b>" + Math.round(P.explained[1] * 100) + "%</b></span>";
    if (pooled && fe) $("x-e2-stat").innerHTML = "<span>공통 기울기 <b>" + pooled.b[1].toFixed(3) + "</b>(95% " + pooled.lo[1].toFixed(2) + " ~ " + pooled.hi[1].toFixed(2) + ")</span><span>R² <b>" + pooled.r2.toFixed(2) + "</b></span><span>회사 고정효과를 넣은 기울기 <b>" + fe.b[1].toFixed(3) + "</b>(R² " + fe.r2.toFixed(2) + ")</span><span>표본 <b>" + rows.length + "</b>개</span>";
  })();
  draw(); F.onRedraw(draw);
})();
