/* 투자 사후관리 Expert 구역(예시 실적, 경과 2년): E1 램프업 부진이 정상 가동률에 대해 말해 주는 것(로그 가동률의 베이즈 신뢰도 가중,
   재추정 84%에 숨은 가정), E2 이미 확정된 몫과 재추정에 달린 몫, 계획 NPV로 돌아가려면 남은 기간 가정이 얼마나 바뀌어야 하나 */
(function () {
  "use strict";
  const F = window.Fin, X = window.Expert, P = window.PostEngine;
  if (!F || !X || !P || !document.getElementById("x-pr-w")) return;
  const $ = F.$, p = P.PLAN_DEFAULTS, a = P.sampleActual(p, 2), k = a.k, SU = 0.15;   /* 설비투자 키트 확률 분석의 수요 σ 15% */
  const npv = (x) => P.run(p, P.actualPath(p, x)).npv, plan = P.run(p, P.planPath(p)).npv, cur = npv(a), pp = P.planPath(p);

  /* ---------- E1: y_t = ln(실적 가동률 ÷ 계획 가동률) = ln kᵤ + e_t ---------- */
  const y = a.util.map((u, t) => Math.log(u / 100 / pp.util[t])), yb = y.reduce((s, v) => s + v, 0) / k;
  const withW = (w) => { const f = Math.exp(w * yb); return npv(Object.assign({}, a, { fUtil: p.util * f, fUtil2: p.ramp2 * f })); };
  const wImp = Math.log(a.fUtil / p.util) / yb, ratio = Math.sqrt(k * (1 / wImp - 1));
  const wOf = (r) => k / (k + r * r);                                  /* σₑ = r · σᵤ 일 때 신뢰도 */
  const WS = []; for (let w = 0; w <= 1.0001; w += 0.02) WS.push([w, withW(w)]);
  const MARK = [["재추정(예시) " + a.fUtil + "%", wImp], ["σₑ = 2σᵤ", wOf(2)], ["σₑ = σᵤ", wOf(1)], ["전부 지속", 1]];
  let lo = 0, hi = 1; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (withW(m) > 0) lo = m; else hi = m; }
  const w0 = (lo + hi) / 2;

  /* ---------- E2 ---------- */
  const back = npv(Object.assign({}, a, { fUtil: p.util, fUtil2: p.ramp2, fCr: p.cr, fUvc: p.uvc, fFixed: p.fixed }));
  const LEV = [["fUtil", "정상 가동률", "%", 0, 100], ["fCr", "연간 단가 인하율", "%", -20, 20], ["fUvc", "단위 변동비", "천원", 0, 130], ["fFixed", "고정비", "억원", -50, 100]].map((q) => {
    const at = (v) => npv(Object.assign({}, a, { [q[0]]: v })), g = at(a[q[0]] + 0.5) - at(a[q[0]] - 0.5);
    let l = q[3], h = q[4]; const up = at(h) > at(l); for (let i = 0; i < 80; i++) { const m = (l + h) / 2; if ((at(m) < plan) === up) l = m; else h = m; }
    const need = (l + h) / 2;
    return { key: q[0], name: q[1], unit: q[2], v: a[q[0]], g: g, need: need, rel: need / a[q[0]] - 1 };
  });
  const f1 = (v) => (v > 0 ? "+" : "") + v.toFixed(1);

  function draw() {
    X.scatter($("x-pr-w"), MARK.map((m, i) => ({ x: m[1], y: withW(m[1]), r: 5.5, color: i === 0 ? F.css("--neg") : F.css("--accent"), label: m[0], title: m[0], rows: [["신뢰도 w", m[1].toFixed(2)], ["정상 가동률", (p.util * Math.exp(m[1] * yb)).toFixed(1) + "%"], ["재추정 NPV", f1(withW(m[1])) + "억"]] })).concat([{ x: 0, y: withW(1) - 3, r: 0.01 }, { x: 1, y: withW(0) + 3, r: 0.01 }]),
      { paths: [{ pts: WS, color: F.css("--accent") }, { pts: [[0, 0], [1, 0]], color: F.css("--mark-muted") }], xName: "램프업 부진이 이어진다고 보는 몫(신뢰도 w)", yName: "재추정 NPV(억원)", fx: (v) => v.toFixed(1), fy: (v) => v.toFixed(0), label: "신뢰도에 따른 재추정 NPV", H: 300 });
    X.bars($("x-pr-gap"), [["승인 당시 NPV", plan], ["이미 확정된 몫(투자비·지난 2년)", back - plan], ["재추정 가정의 몫", cur - back], ["재추정 NPV", cur]], { label: "승인 NPV → 재추정 NPV(억원)", f: f1 });
    X.bars($("x-pr-lev"), LEV.map((r) => [r.name + " " + r.v + " → " + r.need.toFixed(1) + r.unit, r.rel]), { label: "계획 NPV로 돌아가는 데 필요한 변화(지금 값 대비, 하나만 움직일 때)", f: (v) => (v > 0 ? "+" : "") + (v * 100).toFixed(0) + "%" });
  }
  $("x-pr-e1-stat").innerHTML = "<span>램프업 가동률 " + a.util.map((u, t) => u + "% / 계획 " + Math.round(pp.util[t] * 100) + "%").join(" · ") + " → 로그 평균 <b>" + (yb * 100).toFixed(1) + "%</b></span><span>재추정 " + a.fUtil + "%의 신뢰도 <b>w " + wImp.toFixed(2) + "</b> = 일시적 잡음 σₑ가 σᵤ의 <b>" + ratio.toFixed(1) + "배</b>라는 가정</span><span>σₑ = σᵤ면 정상 가동률 <b>" + (p.util * Math.exp(wOf(1) * yb)).toFixed(1) + "%</b> · NPV <b>" + f1(withW(wOf(1))) + "억</b> · NPV 0이 되는 w <b>" + w0.toFixed(2) + "</b></span>";
  $("x-pr-e2-stat").innerHTML = "<span>승인 NPV <b>" + plan.toFixed(1) + "억</b> → 확정된 몫 <b>" + f1(back - plan) + "</b> → 재추정 가정 <b>" + f1(cur - back) + "</b> → 재추정 <b>" + f1(cur) + "억</b></span><span>입력 1단위당 NPV: " + LEV.map((r) => r.name + " <b>" + f1(r.g) + "</b>").join(" · ") + "</span>";
  draw(); F.onRedraw(draw);
})();
