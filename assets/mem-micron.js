/* 메모리 시나리오 화면의 마이크론 실적 점검 구역(#s-mu). 계산은 assets/engines/memmicron.js */
(function () {
  "use strict";
  const F = window.Fin, M = window.MemScen, U = window.MemMicron;
  if (!F || !M || !U || !document.getElementById("s-mu")) return;
  const $ = F.$, c = (n) => F.css(n), NS = "http://www.w3.org/2000/svg";
  const sv = (tag, a, p) => { const e = document.createElementNS(NS, tag); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const tx = (p, x, y, s, a) => { const e = sv("text", Object.assign({ x: x, y: y, fill: c("--ink-2"), "font-size": 11 }, a || {}), p); e.textContent = s; return e; };
  const man = (v) => (v >= 1e4 ? (v / 1e4).toFixed(v >= 1e6 ? 0 : 1) + "만" : Math.round(v).toLocaleString()) + "원";
  const jo = (v) => Math.round(v).toLocaleString() + "조";
  const pc = (v, d) => { const t = Math.abs(v * 100).toFixed(d == null ? 0 : d); return (+t === 0 ? "" : v >= 0 ? "+" : "−") + t + "%"; };
  const S = U.summary(), H = U.hbmTam(M), OV = U.overlays(M), MU = U.MU;

  /* 마이크론 손익 요약 표 */
  const b = (x) => "$" + (x / 1000).toFixed(1) + "B";
  const rows = [
    ["매출", b(MU.rev), "직전 분기 " + pc(S.qoq) + ", 전년 " + pc(S.yoy)],
    ["D램 / 낸드 매출", "$" + MU.dram.rev + "B / $" + MU.nand.rev + "B", "D램 가격 약 " + pc(MU.dram.px) + "·출하 " + MU.dram.bits + ", 낸드 가격 +20%대 초반·출하 " + MU.nand.bits],
    ["매출총이익률 / 영업이익률(비GAAP)", (S.gm * 100).toFixed(1) + "% / " + (S.om * 100).toFixed(1) + "%", "GAAP 영업이익률 " + (S.omG * 100).toFixed(1) + "%"],
    ["순설비투자 / 조정 잉여현금", b(MU.capexNet) + " / " + b(MU.fcfAdj), "매출 대비 " + (S.capexR * 100).toFixed(0) + "% / " + (S.fcfR * 100).toFixed(0) + "%"],
    ["재고", b(MU.inv), "직전 분기 " + b(MU.invPrev) + ", 재고 일수 " + MU.dio + "일(보도)"],
    ["다음 분기 가이던스", b(MU.guide.rev) + " ± " + (MU.guide.revBand / 1000).toFixed(1) + "B", "직전 분기 대비 " + pc(S.guideQoq, 1) + ", 매출총이익률 약 " + Math.round(MU.guide.gm * 100) + "%"]
  ];
  $("mu-pl").innerHTML = "<thead><tr><th scope='col'>항목(FQ1-27)</th><th scope='col'>값</th><th scope='col'>비교</th></tr></thead><tbody>" + rows.map((q) => "<tr><th scope='row'>" + q[0] + "</th><td class='n'>" + q[1] + "</td><td>" + q[2] + "</td></tr>").join("") + "</tbody>";

  /* 모형 가정과 대조 */
  $("mu-tb").innerHTML = "<thead><tr><th scope='col'>항목</th><th scope='col'>마이크론(12.17)</th><th scope='col'>모형 중심</th><th scope='col'>판정</th></tr></thead><tbody>" + U.compare(M).map((r) => "<tr><th scope='row'>" + r.k + "</th><td>" + r.mu + "</td><td>" + r.model + "</td><td>" + (r.dir ? "<b>" + r.verdict + "</b>" : r.verdict) + "</td></tr>").join("") + "</tbody>";

  /* 덧씌우기 결과 */
  $("mu-ov").innerHTML = "<thead><tr><th scope='col'>덧씌우기</th><th scope='col'>하이닉스 적정가</th><th scope='col'>삼성 적정가</th><th scope='col'>2027 영업이익<br><small>하이닉스 · 삼성</small></th></tr></thead><tbody>" + OV.map((r) => "<tr><th scope='row'>" + r.name + "</th><td class='n'>" + man(r.skh.value) + " <small>(" + (r.id === "base" ? "주가 대비 " + pc(r.skh.upside) : "중심 대비 " + pc(r.skh.dv, 1)) + ")</small></td><td class='n'>" + man(r.sec.value) + " <small>(" + (r.id === "base" ? "주가 대비 " + pc(r.sec.upside) : "중심 대비 " + pc(r.sec.dv, 1)) + ")</small></td><td class='n'>" + jo(r.skh.op27) + " · " + jo(r.sec.op27) + "</td></tr>").join("") + "</tbody>";

  const both = OV.find((r) => r.id === "both"), hb = OV.find((r) => r.id === "hbm"), nd = OV.find((r) => r.id === "nand");
  $("mu-out").textContent = "마이크론의 D램 가격(+" + Math.round(MU.dram.px * 100) + "%)과 다음 분기 가이던스(" + pc(S.guideQoq, 1) + ")는 모형 중심의 4Q26 출발점·2027 닻과 맞습니다. 어긋나는 곳은 두 군데입니다. ① 2027년 업계 HBM 시장을 마이크론은 약 " + MU.hbmTam.mult + "배로 보는데 모형 중심은 " + H.center.mult.toFixed(2) + "배이고, 이는 AI 투자 단계로 " + H.aiEq.toFixed(1) + "단계(1 = 가속, 중심 3)에 해당합니다. 물량은 두고 HBM 가격을 " + H.need.toFixed(2) + "배 올려 맞추면 적정가는 하이닉스 " + pc(hb.skh.dv, 1) + ", 삼성 " + pc(hb.sec.dv, 1) + "입니다. ② 낸드는 마이크론이 2028년까지 부족을, TrendForce(11.25)가 2027년 과잉을 봅니다. 마이크론 쪽을 따르면 " + pc(nd.skh.dv, 1) + "·" + pc(nd.sec.dv, 1) + "로 작습니다. 둘을 합친 '마이크론 시각'은 하이닉스 " + man(both.skh.value) + "(" + pc(both.skh.dv, 1) + "), 삼성 " + man(both.sec.value) + "(" + pc(both.sec.dv, 1) + ")입니다.";

  /* 그림: AI 투자 단계별 2027 HBM 시장 배수와 마이크론 3배 */
  function draw() {
    const host = $("f-mu"); host.textContent = "";
    const W = Math.max(300, Math.round(host.clientWidth || 680)), Hh = 230, l = 44, r2 = W - 16, top = 16, bot = Hh - 40;
    const vals = H.byAi.map((q) => q.mult), mx = Math.max(3.4, Math.max.apply(null, vals) * 1.08);
    const y = (v) => bot - v / mx * (bot - top), bw = (r2 - l) / 5;
    const s = sv("svg", { viewBox: "0 0 " + W + " " + Hh, width: W, height: Hh, role: "img", "aria-label": "AI 투자 단계별 2027 HBM 시장 배수: " + vals.map((v, i) => (i + 1) + "단계 " + v.toFixed(2)).join(", ") + ", 마이크론 전망 " + MU.hbmTam.mult + "배" }, host);
    [0, 1, 2, 3].forEach((v) => { sv("line", { x1: l, x2: r2, y1: y(v), y2: y(v), stroke: c("--rule-soft") }, s); tx(s, l - 6, y(v) + 4, v + "배", { "text-anchor": "end", "font-size": 10, fill: c("--muted"), class: "n" }); });
    const tags = M.VARS[M.IDX.ai].levels.map((q) => q.tag);
    vals.forEach((v, i) => {
      const x0 = l + i * bw + bw * 0.2, w = bw * 0.6, cen = i === M.CENTRAL[M.IDX.ai];
      sv("rect", { x: x0, y: y(v), width: w, height: bot - y(v), fill: cen ? c("--input") : c("--muted"), opacity: cen ? 0.9 : 0.45 }, s);
      tx(s, x0 + w / 2, y(v) - 5, v.toFixed(2), { "text-anchor": "middle", "font-size": 11, fill: c("--ink"), "font-weight": cen ? 700 : 500, class: "n" });
      tx(s, x0 + w / 2, bot + 15, (i + 1) + " " + (tags[i] || ""), { "text-anchor": "middle", "font-size": 10.5, fill: c("--ink-2") });
    });
    tx(s, l + (r2 - l) / 2, bot + 31, "AI 투자 단계(진한 막대 = 중심)", { "text-anchor": "middle", "font-size": 10, fill: c("--muted") });
    sv("line", { x1: l, x2: r2, y1: y(MU.hbmTam.mult), y2: y(MU.hbmTam.mult), stroke: c("--accent"), "stroke-width": 2, "stroke-dasharray": "5 3" }, s);
    tx(s, r2 - 4, y(MU.hbmTam.mult) - 6, "마이크론 전망 약 " + MU.hbmTam.mult + "배", { "text-anchor": "end", "font-size": 11, fill: c("--accent"), "font-weight": 700 });
  }
  draw();
  let tm = null; window.addEventListener("resize", () => { clearTimeout(tm); tm = setTimeout(draw, 150); });
})();
