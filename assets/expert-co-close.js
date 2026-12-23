/* SAP CO 월마감 Expert 구역(기본값 기준): E1 판관비 배부 기준(매출 비율 → ABC)이 옮기는 세그먼트 이익과 총변동거리, K3 ABC 몫의 활동별 분해,
   E2 조업도와 활동단가 r(q) = v + F/q, 유휴 원가 F(1 − q/q₀)와 탄력성,
   E3 팔지 않은 한 개가 만드는 이익 min(f, NRV − v)와 현금 −v */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, C = window.CoClose;
  if (!F || !E || !X || !C || !document.getElementById("x-co-shift")) return;
  const $ = F.$, D = C.DATA, R = C.close(D, { sgaMethod: "abc" }), CP = R.copa, P = CP.total.sga;
  const tot = (k) => D.sales.reduce((s, x) => s + x[k], 0);
  const lab = CP.rows.map((r) => r.customer.split(" ")[0] + " " + { H: "히터", E: "정전척", C: "범용" }[r.product]);
  const sh = E.allocShift(P, CP.rows.map((r) => r.sgaAbc), D.sales.map((s) => s.revenue));   /* Δ = ABC 판관비 − 매출 비율 판관비 */
  const k3 = D.sga_activity.map((q) => [q.act, q.share * D.sales[4][q.driver] / tot(q.driver)]);
  const cap = D.activity.map((a) => { const f = R.cycle.final[a.cc]; return Object.assign({ cc: a.cc, act: a.act, u: a.actual_qty / a.plan_qty, F: f.F, v: f.V / a.actual_qty, q0: a.plan_qty }, E.capacityRate(f.F, f.V / a.actual_qty, a.actual_qty, a.plan_qty)); });
  const idle = cap.reduce((s, c) => s + c.idle, 0);
  $("x-co-e1-stat").innerHTML = "<span>판관비 풀 P <b>" + F.num(P, 1) + "</b></span><span>총변동거리 TV <b>" + F.num(sh.tv, 3) + "</b></span><span>옮겨 간 이익 <b>" + F.num(sh.moved, 1) + "</b>백만원</span><span>K3 몫: 매출 <b>" + F.num(800 / CP.total.revenue * 100, 1) + "%</b> → ABC <b>" + F.num(CP.rows[4].sgaAbc / P * 100, 1) + "%</b></span>";
  $("x-co-e2-stat").innerHTML = cap.map((c) => "<span>" + c.act + " 조업도 <b>" + F.num(c.u * 100, 0) + "%</b> · 단가 <b>+" + F.num((c.rate / c.rate0 - 1) * 100, 1) + "%</b> · 탄력성 <b>" + F.num(c.elasticity, 2) + "</b></span>").join("") + "<span>유휴 원가 합계 <b>" + F.num(idle, 1) + "</b>백만원</span>";
  const IV = C.inventory(D, R, "normal"), IVv = C.inventory(D, R, "var");
  const un = IV.rows.map((r) => { const f = r.add_f, v = r.add_v; return { name: { H: "히터", E: "정전척", C: "범용" }[r.product], f: f, v: v, price: r.price, nrv: r.nrv, gain: Math.min(f, r.nrv - v) }; });
  $("x-co-e3-stat").innerHTML = un.map((u) => "<span>" + u.name + " 한 개: 이익 <b>+" + F.num(u.gain * 1000, 1) + "</b>천원 · 현금 <b>−" + F.num(u.v * 1000, 1) + "</b>천원</span>").join("") + "<span>재고에 실린 고정비 증가 = 두 이익의 차이 <b>" + F.num(IV.pre - IVv.pre, 1) + "</b>백만원</span>";
  function draw() {
    X.bars($("x-co-unsold"), [].concat.apply([], un.map((u) => [[u.name + " 이익(저가법 전)", u.f / u.price * 100], [u.name + " 이익(저가법 뒤)", u.gain / u.price * 100], [u.name + " 현금", -u.v / u.price * 100]])), { label: "팔지 않은 한 개가 바꾸는 이익과 현금(판매가 대비 %)", f: (v) => (v > 0 ? "+" : "") + F.num(v, 1) + "%" });
    X.bars($("x-co-shift"), lab.map((l, i) => [l, -sh.delta[i]]), { label: "세그먼트 이익 이동(ABC − 매출 비율, 백만원)", f: (v) => (v > 0 ? "+" : "") + F.num(v, 1) });
    X.bars($("x-co-k3"), k3.map((x) => [x[0], x[1] * 100]).concat([["ABC 몫 합계", k3.reduce((s, x) => s + x[1], 0) * 100], ["비교: 매출 몫", 800 / CP.total.revenue * 100]]), { label: "K3의 판관비 몫(%)", f: (v) => F.num(v, 1) + "%" });
    const pts = [], paths = [], col = [F.css("--accent"), F.css("--input"), F.css("--ink-2")];
    cap.forEach((c, k) => {
      const line = []; for (let u = 0.5; u <= 1.201; u += 0.02) { const r = E.capacityRate(c.F, c.v, u * c.q0, c.q0); line.push([u * 100, r.rate / r.rate0 * 100]); }
      paths.push({ pts: line, color: col[k] });
      pts.push({ x: c.u * 100, y: c.rate / c.rate0 * 100, r: 5, color: col[k], label: c.act, title: c.cc + " " + c.act, rows: [["조업도", F.num(c.u * 100, 1) + "%"], ["단가 ÷ 정상 단가", F.num(c.rate / c.rate0 * 100, 1) + "%"], ["유휴 원가", F.num(c.idle, 1) + "백만원"]] });
    });
    const ys = [].concat.apply([], paths.map((p) => p.pts.map((q) => q[1])));
    X.scatter($("x-co-rate"), pts.concat([{ x: 50, y: Math.max.apply(null, ys), r: 0.01 }, { x: 120, y: Math.min.apply(null, ys), r: 0.01 }]), { paths: paths, xName: "조업도(실제 ÷ 정상 활동량, %)", yName: "활동단가 ÷ 정상 조업도 단가(%)", fx: (v) => v.toFixed(0), fy: (v) => v.toFixed(0), label: "조업도와 활동단가", H: 320 });
  }
  draw();
  F.onRedraw(draw);
})();
