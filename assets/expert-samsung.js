/* 삼성전자 재무 분석 Expert 구역: E1 부문 영업이익 변화의 중간점 분해(매출 효과·이익률 효과),
   E2 분기 비용 = 고정비 + 변동비율 × 매출 회귀(2026 전후 기울기 비교, 손익분기·영업 레버리지), E3 ROE 변화의 로그 분해(DuPont 세 인수) */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, D = window.SamsungData;
  if (!F || !E || !X || !D || !document.getElementById("x-ss-split")) return;
  const $ = F.$, I = D.is, B = D.bs, S = D.seg, T = 1e6;   /* 백만원 → 조원 */
  const jo = (v, d) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(d == null ? 1 : d) + "조";

  /* ---------- E1: ΔOP = Σₛ [Δrₛ·m̄ₛ + r̄ₛ·Δmₛ], 2025년 2분기 → 2026년 2분기 ---------- */
  const SEG = ["DX", "DS", "SDC", "Harman"], SN = ["DX(스마트폰·TV·가전)", "DS(반도체)", "SDC(디스플레이)", "하만"];
  const r0 = SEG.map((s) => S["2Q25"].rev[s] / T), r1 = SEG.map((s) => S["2Q26"].rev[s] / T);
  const m0 = SEG.map((s, i) => S["2Q25"].op[s] / T / r0[i]), m1 = SEG.map((s, i) => S["2Q26"].op[s] / T / r1[i]);
  const M = E.midpointSplit(r0, m0, r1, m1), sum = (a) => a.reduce((s, v) => s + v, 0);
  const dOp = (I.op["2Q26"] - I.op["2Q25"]) / T, dsI = SEG.indexOf("DS");

  /* ---------- E2: 분기 비용 cₜ = F + v·rₜ + εₜ (조원, 분기 환산) ---------- */
  const half = (k, q) => I[k]["2025H1"] - I[k][q];   /* 2025 1분기 = 상반기 − 2분기 */
  const Q = [
    ["2023 분기 평균", I.rev["2023"] / 4, I.op["2023"] / 4],
    ["2024 분기 평균", I.rev["2024"] / 4, I.op["2024"] / 4],
    ["2025 1분기", half("rev", "2Q25"), half("op", "2Q25")],
    ["2025 2분기", I.rev["2Q25"], I.op["2Q25"]],
    ["2025 하반기 분기 평균", (I.rev["2025"] - I.rev["2025H1"]) / 2, (I.op["2025"] - I.op["2025H1"]) / 2],
    ["2026 1분기", I.rev["2026H1"] - I.rev["2Q26"], I.op["2026H1"] - I.op["2Q26"]],
    ["2026 2분기", I.rev["2Q26"], I.op["2Q26"]]
  ].map((q) => ({ name: q[0], rev: q[1] / T, op: q[2] / T, cost: (q[1] - q[2]) / T, y26: q[0].indexOf("2026") === 0 }));
  const R = E.ols(Q.map((q) => [q.rev]), Q.map((q) => q.cost), ["매출 1조원당 비용"]);
  const pre = Q.filter((q) => !q.y26), R0 = E.ols(pre.map((q) => [q.rev]), pre.map((q) => q.cost), ["매출 1조원당 비용"]);
  const last = Q[Q.length - 1];

  /* ---------- E3: Δln ROE = Δln(순이익률) + Δln(총자산회전율) + Δln(재무레버리지) ---------- */
  const prev = { "2024": "2023", "2025": "2024", "2026H1": "2025" }, avg = (a, b) => (a + b) / 2;
  const fac = (k) => { const x = k === "2026H1" ? 2 : 1, aA = avg(B.ta[prev[k]], B.ta[k]), aE = avg(B.te[prev[k]], B.te[k]); return [x * I.ni[k] / (x * I.rev[k]), x * I.rev[k] / aA, aA / aE]; };
  const roe = (f) => f[0] * f[1] * f[2];
  const L1 = E.logSplit(fac("2024"), fac("2025")), L2 = E.logSplit(fac("2025"), fac("2026H1"));
  const FN = ["순이익률", "총자산회전율", "재무레버리지"];

  function draw() {
    if (M) X.bars($("x-ss-split"), [].concat(...SEG.map((s, i) => [[SN[i] + " · 매출", M.scale[i]], [SN[i] + " · 이익률", M.rate[i]]])), { label: "부문별 영업이익 변화의 분해(조원)", f: (v) => jo(v) });
    if (R) {
      const lo = Math.min.apply(null, pre.map((q) => q.rev)), hi = Math.max.apply(null, pre.map((q) => q.rev)) + 8;   /* 2026 전 선은 그 표본 범위 근처만 그린다 */
      X.scatter($("x-ss-cost"), Q.map((q) => ({ x: q.rev, y: q.cost, label: q.name.replace(" 분기 평균", "").replace("2025 하반기", "25 하반기").replace(/^20(\d\d) (\d)분기$/, "$2Q$1"), color: q.y26 ? F.css("--accent") : F.css("--input"), r: 5, title: q.name, rows: [["매출", q.rev.toFixed(1) + "조"], ["비용(매출 − 영업이익)", q.cost.toFixed(1) + "조"], ["영업이익률", (q.op / q.rev * 100).toFixed(1) + "%"]] })), {
        line: [R.b[0], R.b[1]], paths: R0 ? [{ pts: [[lo, R0.b[0] + R0.b[1] * lo], [hi, R0.b[0] + R0.b[1] * hi]], color: F.css("--input") }] : null,
        xName: "분기 매출(조원)", yName: "분기 비용(조원)", fx: (v) => v.toFixed(0), fy: (v) => v.toFixed(0), label: "분기 매출과 비용"
      });
    }
    X.bars($("x-ss-roe"), [["24→25 · " + FN[0], L1.dln[0]], ["24→25 · " + FN[1], L1.dln[1]], ["24→25 · " + FN[2], L1.dln[2]], ["25→26 · " + FN[0], L2.dln[0]], ["25→26 · " + FN[1], L2.dln[1]], ["25→26 · " + FN[2], L2.dln[2]]], { label: "ROE 로그 변화의 인수별 몫", f: (v) => (v >= 0 ? "+" : "") + v.toFixed(3) });
  }

  if (M) $("x-ss-e1-stat").innerHTML = "<span>전사 영업이익 변화 <b>" + jo(dOp) + "</b>(4.7조 → 89.5조)</span><span>매출 효과 합 <b>" + jo(sum(M.scale)) + "</b> · 이익률 효과 합 <b>" + jo(sum(M.rate)) + "</b></span><span>DS 몫 <b>" + (M.total[dsI] / sum(M.total) * 100).toFixed(0) + "%</b>(매출 " + jo(M.scale[dsI]) + " · 이익률 " + jo(M.rate[dsI]) + ")</span><span>부문 합 − 전사 <b>" + (sum(M.total) - dOp).toFixed(2) + "조</b></span>";
  if (R) {
    const v = R.b[1], f = R.b[0], be = f / (1 - v), dol = (1 - v) * last.rev / last.op;
    $("x-ss-e2-stat").innerHTML = "<span>점 <b>" + R.n + "</b>개(분기 환산)</span><span>변동비율 v̂ <b>" + v.toFixed(2) + "</b>(95% " + R.lo[1].toFixed(2) + "~" + R.hi[1].toFixed(2) + ") · 고정비 F̂ <b>" + f.toFixed(1) + "조</b>/분기</span><span>R² <b>" + R.r2.toFixed(2) + "</b></span>"
      + (R0 ? "<span>2026 빼면 v̂ <b>" + R0.b[1].toFixed(2) + "</b> · F̂ <b>" + R0.b[0].toFixed(1) + "조</b></span>" : "")
      + "<span>손익분기 매출 F̂ ÷ (1 − v̂) <b>" + be.toFixed(0) + "조</b>/분기 · 2026 2분기 영업 레버리지 <b>" + dol.toFixed(2) + "</b></span>";
  }
  $("x-ss-e3-stat").innerHTML = "<span>ROE <b>" + (roe(fac("2024")) * 100).toFixed(1) + "% → " + (roe(fac("2025")) * 100).toFixed(1) + "% → " + (roe(fac("2026H1")) * 100).toFixed(1) + "%</b>(2026은 상반기 ×2)</span><span>24→25 Δln ROE <b>" + L1.total.toFixed(3) + "</b> · 순이익률 몫 <b>" + (L1.share[0] * 100).toFixed(0) + "%</b></span><span>25→26 Δln ROE <b>" + L2.total.toFixed(3) + "</b> · 순이익률 <b>" + (L2.share[0] * 100).toFixed(0) + "%</b> · 회전율 <b>" + (L2.share[1] * 100).toFixed(0) + "%</b> · 레버리지 <b>" + (L2.share[2] * 100).toFixed(0) + "%</b></span>";
  draw(); F.onRedraw(draw);
})();
