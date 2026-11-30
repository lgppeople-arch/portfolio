/* 반도체 사이클과 재무 Expert 구역: E1 매출총이익률의 자기상관으로 잰 사이클 주기(시차와의 회귀, 투자 반응별 감쇠·지속),
   E2 모형 출력 4개 × 가정 6개의 탄력성(야코비) 행렬과 그 고유분해(가장 민감한 가정 조합). 모두 기본 가정(CycleEngine.DEFAULTS)에서 계산한다. */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, CY = window.CycleEngine;
  if (!F || !E || !X || !CY || !document.getElementById("x-cy-acf")) return;
  const $ = F.$, D0 = CY.DEFAULTS, NQ = 80, BURN = 8;
  const sim = (o) => CY.run(Object.assign({}, D0, o, { quarters: NQ })).quarters;
  const gpm = (o) => sim(o).slice(BURN).map((q) => q.gpm);

  /* ---------- E1: ρ(k)와 주기, 주기 = a + b · 시차 ---------- */
  const base = E.acfPeriod(gpm({}), 40);
  const LEADS = [2, 3, 4, 5, 6, 7, 8], per = LEADS.map((L) => { const p = E.acfPeriod(gpm({ lead: L }), 40); return p ? p.lag : null; });
  const ok = LEADS.map((L, i) => [L, per[i]]).filter((r) => r[1] != null);
  const R = E.ols(ok.map((r) => [r[0]]), ok.map((r) => r[1]), ["시차(분기)"]);
  /* 투자 반응별: 후반 7년(53~80분기) 이익률 폭 ÷ 초반 7년(9~36분기) 이익률 폭. 1보다 작으면 사그라듦 */
  const span = (a) => Math.max.apply(null, a) - Math.min.apply(null, a);
  const RN = ["없음", "작게", "보통", "크게"];
  const damp = [0, 1, 2, 3].map((r) => { const q = sim({ react: r }).map((x) => x.gpm); return span(q.slice(52, 80)) / span(q.slice(8, 36)); });

  /* ---------- E2: 탄력성 Eᵢⱼ = (∂yᵢ/∂xⱼ) · xⱼ ÷ yᵢ ---------- */
  const PK = ["growth", "costdown", "react", "lead", "shock", "target"], PN = ["수요 증가율", "원가 하락률", "투자 반응", "투자 시차", "수요 충격", "기준 이익률"];
  const H = [2, 2, 1, 1, 2, 2], x0 = PK.map((k) => D0[k]);
  const YN = ["이익률 폭(최고 − 최저)", "설비투자 변동폭", "누적 잉여현금", "최대 재고 주수"];
  const out = (x) => { const o = {}; PK.forEach((k, i) => { o[k] = x[i]; }); const s = CY.run(Object.assign({}, D0, o)).summary; return [s.gpmMax - s.gpmMin, s.capexSwing, s.cumFcf, s.weeksMax]; };
  const y0 = out(x0), J = E.jacobian(out, x0, H), EL = J.map((r, i) => r.map((v, j) => v * x0[j] / y0[i]));
  const G = E.eig(E.mul(E.T(EL), EL)), sv = G.values.map((v) => Math.sqrt(Math.max(0, v))), v1 = G.vectors[0];
  const svShare = G.values[0] / G.values.reduce((s, v) => s + Math.max(0, v), 0);

  function draw() {
    const col = F.css("--input");
    if (base) X.scatter($("x-cy-acf"), base.acf.map((r, i) => ({ x: i + 1, y: r, r: i + 1 === base.lag ? 6 : 2.5, color: i + 1 === base.lag ? F.css("--accent") : col, label: i + 1 === base.lag ? base.lag + "분기" : "", title: "시차 " + (i + 1) + "분기", rows: [["자기상관", r.toFixed(3)]] })), { paths: [{ pts: base.acf.map((r, i) => [i + 1, r]), color: col }], xName: "시차(분기)", yName: "자기상관 ρ(k)", fx: (v) => v.toFixed(0), fy: (v) => v.toFixed(1), label: "매출총이익률의 자기상관함수" });
    if (R) X.scatter($("x-cy-lead"), ok.map((r) => ({ x: r[0], y: r[1], r: 5, color: r[0] === D0.lead ? F.css("--accent") : col, label: r[1] + "분기", title: "시차 " + r[0] + "분기", rows: [["주기", r[1] + "분기(" + (r[1] / 4).toFixed(1) + "년)"]] })), { line: [R.b[0], R.b[1]], xName: "투자 → 생산 시차(분기)", yName: "사이클 주기(분기)", fx: (v) => v.toFixed(0), fy: (v) => v.toFixed(0), label: "시차와 사이클 주기" });
    X.bars($("x-cy-damp"), RN.map((n, i) => ["투자 반응 " + n, damp[i]]), { label: "후반 7년 이익률 폭 ÷ 초반 7년", f: (v) => v.toFixed(2) + "배" });
    X.heatmap($("x-cy-jac"), EL, { rows: YN, cols: PN, label: "탄력성 행렬", valueName: "탄력성", digits: 2, cell: 64 });
    X.bars($("x-cy-v1"), PN.map((n, j) => [n, v1[j]]), { label: "가장 민감한 가정 조합(첫 고유벡터)", f: (v) => v.toFixed(2) });
  }
  if (base && R) $("x-cy-e1-stat").innerHTML = "<span>기본 가정(시차 " + D0.lead + "분기) 주기 <b>" + base.lag + "분기</b>(" + (base.lag / 4).toFixed(1) + "년) · ρ = <b>" + base.r.toFixed(2) + "</b></span><span>주기 ≈ <b>" + R.b[0].toFixed(1) + " + " + R.b[1].toFixed(2) + " × 시차</b> · R² <b>" + R.r2.toFixed(2) + "</b></span><span>후반 ÷ 초반 이익률 폭 <b>" + damp.map((v) => v.toFixed(2)).join(" · ") + "</b>(반응 없음 → 크게)</span>";
  $("x-cy-e2-stat").innerHTML = "<span>출력 × 가정 <b>" + YN.length + " × " + PN.length + "</b></span><span>첫 고유값 몫 <b>" + (svShare * 100).toFixed(0) + "%</b> · 특잇값 <b>" + sv.slice(0, 3).map((v) => v.toFixed(2)).join(" · ") + "</b></span><span>기본값 출력: 이익률 폭 <b>" + (y0[0] * 100).toFixed(0) + "%p</b> · 설비투자 변동폭 <b>" + y0[1].toFixed(1) + "배</b> · 최대 재고 <b>" + y0[3].toFixed(1) + "주</b></span>";
  draw(); F.onRedraw(draw);
})();
