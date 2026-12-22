/* 메모리 시나리오 화면의 제품별 가격 구역(#s-px): HBM·범용 D램·낸드 가격을 따로 움직인다. 계산은 assets/engines/memscen.js(productPx·productMix·hbmBreakEven) */
(function () {
  "use strict";
  const F = window.Fin, M = window.MemScen;
  if (!F || !M || !document.getElementById("s-px")) return;
  const $ = F.$, C = M.CENTRAL, COS = ["skh", "sec"], NAME = { skh: "하이닉스", sec: "삼성" };
  const man = (v) => (v >= 1e4 ? (v / 1e4).toFixed(v >= 1e6 ? 0 : 1) + "만" : Math.round(v).toLocaleString()) + "원";
  const jo = (v) => Math.round(v).toLocaleString() + "조";
  const pc = (v, d) => { const t = Math.abs(v * 100).toFixed(d == null ? 0 : d); return (+t === 0 ? "0%" : (v >= 0 ? "+" : "−") + t + "%"); };
  const pct = (v) => Math.round(v * 100) + "%";
  const PN = { hbm: "HBM", conv: "범용 D램", nand: "낸드" }, ORD = ["hbm", "conv", "nand"];

  /* 2028년 제품별 매출·이익 몫 */
  const mix = {}; COS.forEach((co) => { mix[co] = M.productMix(co, C, 1); });
  $("px-mix").innerHTML = "<thead><tr><th scope='col'>2028년(중심)</th>" + ORD.map((p) => "<th scope='col'>" + PN[p] + "<br><small>매출 몫 · 매출총이익 몫</small></th>").join("") + "</tr></thead><tbody>" +
    COS.map((co) => "<tr><th scope='row'>" + NAME[co] + "</th>" + ORD.map((p) => "<td class='n'>" + pct(mix[co][p].revShare) + " · " + pct(mix[co][p].gpShare) + " <small>(" + jo(mix[co][p].gp) + ")</small></td>").join("") + "</tr>").join("") + "</tbody>";

  /* 조절기 */
  const sl = { hbm: $("px-h"), conv: $("px-c"), nand: $("px-n") }, lab = { hbm: $("px-hv"), conv: $("px-cv"), nand: $("px-nv") };
  const PRE = [
    { name: "중심", m: { hbm: 1, conv: 1, nand: 1 } },
    { name: "HBM ×1.5, 범용·낸드 ×0.7", m: { hbm: 1.5, conv: 0.7, nand: 0.7 } },
    { name: "HBM ×2, 범용·낸드 ×0.5", m: { hbm: 2, conv: 0.5, nand: 0.5 } },
    { name: "HBM만 ×2", m: { hbm: 2, conv: 1, nand: 1 } }
  ];
  const pre = $("px-pre");
  PRE.forEach((p) => { const b = document.createElement("button"); b.type = "button"; b.textContent = p.name; b.addEventListener("click", () => { M.PRODUCTS.forEach((k) => { sl[k].value = p.m[k]; }); run(); }); pre.appendChild(b); });
  const base = {}; COS.forEach((co) => { base[co] = M.evaluate(co, C); });
  function run() {
    const m = {}; M.PRODUCTS.forEach((p) => { m[p] = +sl[p].value; lab[p].textContent = "×" + m[p].toFixed(2) + " (2027 ×" + Math.sqrt(m[p]).toFixed(2) + ")"; });
    let h = "<thead><tr><th scope='col'>회사</th><th scope='col'>적정가</th><th scope='col'>중심 대비</th><th scope='col'>주가 대비</th><th scope='col'>2028 영업이익<br><small>중심 → 조절</small></th></tr></thead><tbody>";
    COS.forEach((co) => { const r = M.productPx(co, C, m); h += "<tr><th scope='row'>" + NAME[co] + "</th><td class='n'>" + man(r.value) + "</td><td class='n'><b>" + pc(r.dv, 1) + "</b></td><td class='n'>" + pc(r.upside) + "</td><td class='n'>" + jo(base[co].years[1].op) + " → " + jo(r.op28) + "</td></tr>"; });
    $("px-out").innerHTML = h + "</tbody>";
    pre.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", M.PRODUCTS.every((k) => Math.abs(PRE[i].m[k] - m[k]) < 1e-9) ? "true" : "false"));
  }
  M.PRODUCTS.forEach((p) => sl[p].addEventListener("input", run));
  run();

  /* 격자 */
  const HS = [0.8, 1, 1.25, 1.5, 2], DS = [0.5, 0.7, 0.85, 1, 1.15];
  let g = "<thead><tr><th scope='col'>HBM ↓ · 범용·낸드 →</th>" + DS.map((d) => "<th scope='col'>×" + d + "</th>").join("") + "</tr></thead><tbody>";
  HS.forEach((hm) => {
    g += "<tr><th scope='row'>×" + hm + "</th>" + DS.map((d) => {
      const v = COS.map((co) => pc(M.productPx(co, C, { hbm: hm, conv: d, nand: d }).dv)).join(" / ");
      return "<td class='n'>" + (hm > 1 && d < 1 ? "<b>" + v + "</b>" : v) + "</td>";
    }).join("") + "</tr>";
  });
  $("px-grid").innerHTML = g + "</tbody>";

  const be = {}; COS.forEach((co) => { be[co] = [0.85, 0.7, 0.5].map((d) => M.hbmBreakEven(co, C, d)); });
  const fmt = (v) => (v == null ? "범위 밖" : "×" + v.toFixed(2));
  const only = COS.map((co) => M.productPx(co, C, { hbm: 2 }).dv), cv = COS.map((co) => M.productPx(co, C, { conv: 0.7 }).dv);
  $("px-read").textContent = "HBM 가격이 2배가 되면(다른 가격 그대로) 하이닉스 " + pc(only[0]) + ", 삼성 " + pc(only[1]) + "입니다. 범용 D램만 30% 내리면 " + pc(cv[0]) + "·" + pc(cv[1]) + "입니다. 범용 D램·낸드가 15%·30%·50% 내릴 때 적정가를 지키려면 HBM이 하이닉스는 " + be.skh.map(fmt).join("·") + ", 삼성은 " + be.sec.map(fmt).join("·") + " 올라야 합니다. 2028년 하이닉스 이익의 약 " + pct(mix.skh.hbm.gpShare) + "(삼성 " + pct(mix.sec.hbm.gpShare) + ")가 HBM이고 범용 D램은 그 두 배 안팎이라, 같은 10%라도 HBM 가격의 효과가 범용 D램보다 작습니다. 그래서 HBM이 범용·낸드 하락을 메우려면 하락 폭보다 훨씬 크게 올라야 합니다.";

  /* 변수로 만든 HBM 독주 */
  const P = M.PRESETS.find((q) => q.id === "hbmrun"), I0 = M.industry(C), I1 = M.industry(P.lv);
  let r = "<thead><tr><th scope='col'>항목</th><th scope='col'>중심</th><th scope='col'>HBM 독주 <small>" + M.code(P.lv) + "</small></th></tr></thead><tbody>";
  ORD.forEach((p) => { r += "<tr><th scope='row'>" + PN[p] + " 가격 지수 2027·28·29</th><td class='n'>" + I0.map((y) => y.price[p].toFixed(2)).join(" · ") + "</td><td class='n'>" + I1.map((y) => y.price[p].toFixed(2)).join(" · ") + "</td></tr>"; });
  COS.forEach((co) => {
    const a = M.evaluate(co, C), b = M.evaluate(co, P.lv), gp = (e) => { const y = e.years[1]; return jo(y.prod.hbm.rev - y.prod.hbm.cost) + " / " + jo(y.prod.conv.rev - y.prod.conv.cost); };
    r += "<tr><th scope='row'>" + NAME[co] + " 2028 매출총이익 HBM / 범용</th><td class='n'>" + gp(a) + "</td><td class='n'>" + gp(b) + "</td></tr>";
    r += "<tr><th scope='row'>" + NAME[co] + " 적정가</th><td class='n'>" + man(a.value) + "</td><td class='n'>" + man(b.value) + " <b>(" + pc(b.value / a.value - 1) + ")</b></td></tr>";
  });
  $("px-run").innerHTML = r + "</tbody>";
})();
