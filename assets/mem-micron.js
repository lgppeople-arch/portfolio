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

  /* 제품 셋 × 가격·수요공급 여섯 칸 */
  const MX = U.matrix(M), SP = U.hbmSplit(M);
  $("mu-tb").innerHTML = "<thead><tr><th scope='col'>제품 · 구분</th><th scope='col'>마이크론(12.17)</th><th scope='col'>모형 중심</th><th scope='col'>판정</th><th scope='col'>이 칸만 바꾸면<br><small>덧씌운 내용 · 하이닉스 · 삼성</small></th></tr></thead><tbody>" + MX.map((r) => "<tr><th scope='row'>" + r.prod + "<br><small class='muted'>" + r.lens + "</small></th><td>" + r.mu + "</td><td>" + r.model + "</td><td>" + (r.effect ? "<b>" + r.verdict + "</b>" : r.verdict) + "</td><td>" + r.how + (r.effect ? "<br><span class='n'>" + pc(r.effect.skh, 1) + " · " + pc(r.effect.sec, 1) + "</span>" : "") + "</td></tr>").join("") + "</tbody>";

  /* HBM 시장 3배를 가격과 물량으로 나누기 */
  const lab = { 1: "모두 가격", 0.5: "반반(로그 기준)", 0: "모두 물량" };
  $("mu-split").innerHTML = "<thead><tr><th scope='col'>시장 3배를 채우는 방법</th><th scope='col'>HBM 가격 배수 · 2027 가격 지수</th><th scope='col'>HBM 물량 배수 · 2027 비트 증가</th><th scope='col'>하이닉스</th><th scope='col'>삼성</th></tr></thead><tbody>" + SP.map((r) => "<tr><th scope='row'>" + lab[r.theta] + "</th><td class='n'>×" + r.px.toFixed(2) + " · " + r.priceIdx.toFixed(2) + "</td><td class='n'>×" + r.q.toFixed(2) + " · " + pc(r.bits27) + "</td><td class='n'>" + pc(r.skh.dv, 1) + "</td><td class='n'>" + pc(r.sec.dv, 1) + "</td></tr>").join("") + "</tbody>";

  /* 덧씌우기 결과 */
  $("mu-ov").innerHTML = "<thead><tr><th scope='col'>덧씌우기</th><th scope='col'>하이닉스 적정가</th><th scope='col'>삼성 적정가</th><th scope='col'>2027 영업이익<br><small>하이닉스 · 삼성</small></th></tr></thead><tbody>" + OV.map((r) => "<tr><th scope='row'>" + r.name + "</th><td class='n'>" + man(r.skh.value) + " <small>(" + (r.id === "base" ? "주가 대비 " + pc(r.skh.upside) : "중심 대비 " + pc(r.skh.dv, 1)) + ")</small></td><td class='n'>" + man(r.sec.value) + " <small>(" + (r.id === "base" ? "주가 대비 " + pc(r.sec.upside) : "중심 대비 " + pc(r.sec.dv, 1)) + ")</small></td><td class='n'>" + jo(r.skh.op27) + " · " + jo(r.sec.op27) + "</td></tr>").join("") + "</tbody>";

  const both = OV.find((r) => r.id === "both"), hp = MX[0], hq = MX[1], np = MX[4], nq = MX[5];
  $("mu-out").textContent = "여섯 칸 중 범용 D램 두 칸(가격 +" + Math.round(MU.dram.px * 100) + "%, 2028년까지 부족)은 모형 중심과 맞아 덧씌우지 않았습니다. HBM은 마이크론이 2027년 시장을 약 " + MU.hbmTam.mult + "배로 보는데 모형은 " + H.center.mult.toFixed(2) + "배(AI 투자 " + H.aiEq.toFixed(1) + "단계에 해당)입니다. 이 차이를 가격으로 채우면 하이닉스 " + pc(hp.effect.skh, 1) + "·삼성 " + pc(hp.effect.sec, 1) + ", 물량으로 채우면 " + pc(hq.effect.skh, 1) + "·" + pc(hq.effect.sec, 1) + "입니다. 물량은 원가도 함께 늘어 같은 매출 증가라도 가격보다 가치가 덜 오르고, 2027년 HBM 비트 " + pc(SP[2].bits27) + "는 2027 웨이퍼가 이미 정해져 있어 가격 쪽보다 근거가 약합니다. 낸드는 가격(4Q26 유지 " + pc(np.effect.skh, 1) + ")과 수급(업계 공급 증가 절반, 가격은 그대로 " + pc(nq.effect.skh, 1) + ")을 따로 보면 둘 다 작습니다. 가격 칸 둘(HBM·낸드)을 합친 '마이크론 시각'은 하이닉스 " + man(both.skh.value) + "(" + pc(both.skh.dv, 1) + "), 삼성 " + man(both.sec.value) + "(" + pc(both.sec.dv, 1) + ")입니다.";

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
