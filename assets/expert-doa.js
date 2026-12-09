/* 위임전결 기준 Expert 구역(설비투자 집행 한도 [1, 10, 100]억 기준, 금액 분포와 비용은 예시 가정):
   E1 로그정규 금액 분포에서 결재 단계별 건수 몫과 금액 몫(부분 기댓값),
   E2 결재 비용 cₖ + 손실률 rₖ × 금액의 아래 포락선: 최적 한도 = Δc ÷ Δr 은 금액 분포와 무관하다 */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, D = window.DoaEngine;
  if (!F || !E || !X || !D || !document.getElementById("x-doa-share")) return;
  const $ = F.$, LV = D.LEVELS, item = D.DEFAULTS.items.find((i) => i.id === "capex"), LIM = item.limits;
  const MU = Math.log(0.3), SG = 1.6;                              /* 가정: 설비투자 품의 금액 중앙값 0.3억, 로그 표준편차 1.6 */
  const Cc = [0.001, 0.005, 0.02, 0.2], Rr = [0.03, 0.025, 0.02, 0.018];   /* 가정: 건당 결재 비용(억), 놓치는 손실률 */

  /* ---------- E1 ---------- */
  const edge = [0].concat(LIM).concat([Infinity]), sh = edge.map((l) => E.lognormShare(MU, SG, l));
  const cnt = LV.map((_, k) => sh[k + 1].count - sh[k].count), val = LV.map((_, k) => sh[k + 1].value - sh[k].value), mean = Math.exp(MU + SG * SG / 2);
  /* 표본으로 확인: 같은 분포에서 20만 건 */
  const rng = E.Stats.rng(7), sim = Array.from({ length: 200000 }, () => Math.exp(MU + SG * rng.normal()));
  const simV = LV.map((_, k) => sim.filter((v) => v > edge[k] && v <= edge[k + 1]).reduce((a, b) => a + b, 0) / sim.reduce((a, b) => a + b, 0));

  /* ---------- E2 ---------- */
  const env = E.envelopeCuts(Cc, Rr);
  const costPer1000 = (T, sg) => { const t = [0].concat(T).concat([Infinity]), m = Math.exp(MU + sg * sg / 2); let s = 0; for (let k = 0; k < 4; k++) { const a = E.lognormShare(MU, sg, t[k]), b = E.lognormShare(MU, sg, t[k + 1]); s += Cc[k] * (b.count - a.count) + Rr[k] * m * (b.value - a.value); } return s * 1000; };
  const opt = env.cuts, cNow = costPer1000(LIM, SG), cOpt = costPer1000(opt, SG);
  const lx = []; for (let e = -1; e <= 2.5; e += 0.02) lx.push(e);
  const curve = (k) => lx.map((e) => { const x = Math.pow(10, e); return [e, Math.min(6, (Cc[k] / x + Rr[k]) * 100)]; });
  const SGS = [1.2, 1.6, 2.0], L2 = []; for (let e = 0; e <= 1.5; e += 0.02) L2.push(e);
  const prof = SGS.map((sg) => { const base = costPer1000(opt, sg); return L2.map((e) => [e, (costPer1000([opt[0], Math.pow(10, e), opt[2]], sg) / base - 1) * 100]); });

  function draw() {
    X.bars($("x-doa-share"), LV.map((n, k) => [n + " · 건수", cnt[k]]).concat(LV.map((n, k) => [n + " · 금액", val[k]])), { label: "결재 단계별 몫(설비투자, 현재 한도)", f: (v) => (v * 100).toFixed(1) + "%" });
    const col = [F.css("--mark-muted"), F.css("--input"), F.css("--accent"), F.css("--neg")];
    X.scatter($("x-doa-env"), opt.map((x, k) => ({ x: Math.log10(x), y: (Cc[k] / x + Rr[k]) * 100, r: 5, color: col[k + 1], label: x.toFixed(1) + "억", title: LV[k] + " → " + LV[k + 1] + " 경계", rows: [["Δc ÷ Δr", x.toFixed(2) + "억"]] })).concat([{ x: -1, y: 1.5, r: 0.01 }, { x: 2.5, y: 6, r: 0.01 }]),
      { paths: LV.map((_, k) => ({ pts: curve(k), color: col[k] })), xName: "품의 금액(log₁₀ 억원)", yName: "금액 대비 (결재 비용 + 놓치는 손실)(%)", fx: (v) => (Math.pow(10, v) >= 1 ? Math.pow(10, v).toFixed(0) : Math.pow(10, v).toFixed(1)), fy: (v) => v.toFixed(1), label: "결재 단계별 비용 곡선과 바뀌는 점", H: 320 });
    X.scatter($("x-doa-flat"), [{ x: Math.log10(3), y: 0, r: 5, color: F.css("--accent"), label: "Δc ÷ Δr = 3억", title: "최적 본부장 한도" }, { x: 0, y: 0, r: 0.01 }, { x: 1.5, y: Math.max.apply(null, prof.map((p) => Math.max.apply(null, p.map((q) => q[1])))), r: 0.01 }],
      { paths: prof.map((p, i) => ({ pts: p, color: [F.css("--input"), F.css("--accent"), F.css("--neg")][i] })), xName: "본부장 한도(log₁₀ 억원)", yName: "최소 대비 늘어난 총비용(%)", fx: (v) => Math.pow(10, v).toFixed(v < 0.5 ? 1 : 0), fy: (v) => v.toFixed(1), label: "금액 분포의 퍼짐이 달라도 같은 곳에서 최소", H: 300 });
  }
  $("x-doa-e1-stat").innerHTML = "<span>가정: 품의 금액 중앙값 <b>0.3억</b> · 로그 표준편차 <b>" + SG + "</b> · 평균 " + mean.toFixed(2) + "억</span><span>팀장 건수 <b>" + (cnt[0] * 100).toFixed(0) + "%</b> · 금액 <b>" + (val[0] * 100).toFixed(0) + "%</b></span><span>대표이사 이상 건수 <b>" + ((cnt[2] + cnt[3]) * 100).toFixed(1) + "%</b> · 금액 <b>" + ((val[2] + val[3]) * 100).toFixed(0) + "%</b> · 표본 20만 건 " + ((simV[2] + simV[3]) * 100).toFixed(0) + "%</span>";
  $("x-doa-e2-stat").innerHTML = "<span>바뀌는 점(Δc ÷ Δr) <b>" + opt.map((v) => v.toFixed(1)).join(" · ") + "억</b> · 현재 " + LIM.join(" · ") + "억</span><span>1,000건당 총비용 현재 <b>" + cNow.toFixed(1) + "억</b> → 최적 <b>" + cOpt.toFixed(1) + "억</b>(" + ((cOpt / cNow - 1) * 100).toFixed(1) + "%)</span><span>이사회 부의 기준 <b>" + D.boardLine(D.DEFAULTS).toFixed(0) + "억</b>(자기자본 × " + D.DEFAULTS.boardPct + "%)</span>";
  draw(); F.onRedraw(draw);
})();
