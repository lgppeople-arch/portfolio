/* 메모리 시나리오 Expert 구역: E1 상관행렬·촐레스키·고유값(몬테카를로의 상관), E2 기울기 벡터와 선형 근사(볼록성) */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, M = window.MemScen;
  if (!F || !E || !X || !M || !document.getElementById("x-corr")) return;
  const $ = F.$, el = F.el, names = M.VARS.map((v) => v.name), man = (v) => (v / 1e4).toFixed(0) + "만";

  /* ---------- E1 ---------- */
  const R = M.CORR, Lc = M.chol(R), ev = E.eig(R).values;
  function drawE1() {
    X.heatmap($("x-corr"), R, { rows: names, label: "변수 9개의 잠재 상관행렬 R", valueName: "상관" });
    X.heatmap($("x-chol"), Lc, { rows: names, label: "촐레스키 인자 L(R = L Lᵀ)", valueName: "L 원소" });
    X.bars($("x-eig"), ev.map((v, i) => ["λ" + (i + 1), v]), { label: "R의 고유값", f: (v) => v.toFixed(2) });
  }
  $("x-e1-stat").innerHTML = "<span>고유값 합 <b>" + ev.reduce((a, b) => a + b, 0).toFixed(2) + "</b>(= 변수 수 9)</span><span>가장 큰 고유값 <b>" + ev[0].toFixed(2) + "</b> · 가장 작은 <b>" + ev[ev.length - 1].toFixed(2) + "</b></span><span>조건수 <b>" + (ev[0] / ev[ev.length - 1]).toFixed(1) + "</b></span>";

  /* ---------- E2 ---------- */
  const N = 1500, D = M.draws(N, 11, true), c = M.CENTRAL;
  let co = "skh";
  const cache = {};
  function calc(k) {
    if (cache[k]) return cache[k];
    const f = (lv) => M.evaluate(k, lv).value, V0 = f(c), g = E.gradient(f, c, 1);
    const act = D.map(f), lin = D.map((lv) => V0 + lv.reduce((s, v, i) => s + g[i] * (v - c[i]), 0));
    const my = E.mean(act), sst = act.reduce((s, v) => s + (v - my) * (v - my), 0), sse = act.reduce((s, v, i) => s + (v - lin[i]) * (v - lin[i]), 0);
    const ols = E.ols(D, act, names);
    return (cache[k] = { V0: V0, g: g, act: act, lin: lin, r2lin: 1 - sse / sst, ols: ols });
  }
  function drawE2() {
    const r = calc(co);
    X.bars($("x-grad"), names.map((n, i) => [n, r.g[i]]), { label: "중심에서의 기울기(1단계당 적정주가 변화)", f: man });
    X.bars($("x-olsb"), names.map((n, i) => [n, r.ols.b[i + 1]]), { label: "1,500개 조합 회귀 기울기(평균 민감도)", f: man });
    const pts = []; for (let i = 0; i < N; i += 4) pts.push({ x: r.lin[i], y: r.act[i], r: 2.6, color: F.css("--input"), title: M.code(D[i]), rows: [["선형 근사", man(r.lin[i])], ["실제 모형", man(r.act[i])]] });
    X.scatter($("x-lin"), pts, { diag: true, labels: false, label: "선형 근사 대 실제 적정주가", xName: "선형 근사", yName: "실제 모형", fx: man, fy: man, H: 360 });
    $("x-e2-stat").innerHTML = "<span>중심 적정주가 <b>" + man(r.V0) + "원</b></span><span>선형 근사의 설명력 <b>" + (r.r2lin * 100).toFixed(0) + "%</b></span><span>조합 회귀의 R² <b>" + (r.ols.r2 * 100).toFixed(0) + "%</b></span><span>표본 <b>" + N + "</b>개(상관 반영, 시드 11)</span>";
  }
  (function () {
    const box = $("x-co");
    [["skh", "SK하이닉스"], ["sec", "삼성전자"]].forEach((x, i) => {
      const b = el("button", { type: "button", "aria-pressed": i === 0 ? "true" : "false", text: x[1] });
      b.addEventListener("click", () => { co = x[0]; box.querySelectorAll("button").forEach((y) => y.setAttribute("aria-pressed", y === b ? "true" : "false")); drawE2(); });
      box.appendChild(b);
    });
  })();
  function draw() { drawE1(); drawE2(); }
  draw(); F.onRedraw(draw);
})();
