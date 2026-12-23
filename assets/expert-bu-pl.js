/* 사업부 손익배부 Expert 구역: E1 단일·이중 배부율에서 한 사업부가 덜 쓸 때 모두의 배부액 변화, E2 따로 차릴 때의 원가와 견준 코어 조건과 섀플리 값 */
(function () {
  "use strict";
  const F = window.Fin, X = window.Expert, E = window.BuPl;
  if (!F || !X || !E || !document.getElementById("x-bp-heat")) return;
  const $ = F.$, L = E.LAB, q = L.plan, sum = (a) => a.reduce((s, x) => s + x, 0), Q = sum(q), n2 = (v) => F.num(v, 2);
  const single = (p) => p.map((x) => x * (L.fix / sum(p) + L.vr)), base = single(q);
  const cut = q.map((x) => Math.min(1000, x)), after = q.map((_, j) => single(q.map((x, i) => i === j ? x - cut[j] : x)));
  const M = q.map((_, i) => q.map((__, j) => after[j][i] - base[i]));
  $("x-bp-e1-stat").innerHTML = "<span>지금 단가 <b>" + F.num((L.fix / Q + L.vr) * 1e4, 1) + "</b>만원/건</span><span>회사가 아끼는 돈 <b>" + F.num(L.vr * 1e4, 0) + "</b>만원/건</span><span>디스플레이 부품이 모두 떠난 뒤 단가 <b>" + F.num((L.fix / (Q - q[1]) + L.vr) * 1e4, 1) + "</b>만원/건</span><span>산업용 세라믹 열은 600건을 모두 줄인 값</span>";
  const tot = sum(base), rev = E.DRV["매출액"].map((x) => tot * x / sum(E.DRV["매출액"])), sh = E.shapley(), cR = E.core(rev), cU = E.core(base);
  const bad = (c) => c.filter((x) => x.over > 1e-9).length, line = (a) => a.map(n2).join(" / ");
  $("x-bp-e2-stat").innerHTML = "<span>따로 차릴 때 <b>" + line(q.map(E.alone)) + "</b></span><span>사용량 <b>" + line(base) + "</b> · 떠날 묶음 <b>" + bad(cU) + "</b></span><span>매출액 <b>" + line(rev) + "</b> · 떠날 묶음 <b>" + bad(cR) + "</b></span><span>섀플리 <b>" + line(sh) + "</b> · 떠날 묶음 <b>" + bad(E.core(sh)) + "</b></span>";
  const short = ["반도체", "디스플레이", "세라믹", "신사업"];
  function draw() {
    X.heatmap($("x-bp-heat"), M, { rows: E.BU, cols: short, label: "시험을 줄일 때 배부액 변화", valueName: "배부액 변화(억원)", cell: 74, padL: 120 });
    X.bars($("x-bp-core"), cR.slice().sort((a, b) => b.over - a.over).map((c) => [c.S.map((i) => short[i]).join("+"), c.over]), { label: "묶음별 초과 부담(억원)", f: (v) => (v > 0 ? "+" : "") + n2(v) });
  }
  draw(); F.onRedraw(draw);
})();
