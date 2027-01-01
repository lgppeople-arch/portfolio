/* 코웨이 화면 3: 미국 관세(#s-tariff 부담과 계산기, #s-origin 만드는 나라, #s-tship 미리 보내기와 환급). 숫자는 CowayTariff에서 온다 */
(function () {
  "use strict";
  const F = window.Fin, X = window.CowayTariff, V = window.CowayViz, C = window.CowayEngine;
  if (!F || !X || !V || !C || !document.getElementById("f-tship")) return;
  const $ = F.$, D = X.DATA, S = F.svgEl, T = F.svgText, n0 = V.n0, sg = V.sg, HALO = V.HALO, p1 = (v) => (+(v * 100).toFixed(1)) + "%";
  const Q = X.quarters(), U = X.us();

  /* 분기마다 미국으로 보낸 물건값(막대)과 그때 세율(위쪽 글자) */
  function drawShip() {
    const host = $("f-tship").querySelector(".plot-host"), nar = (host.clientWidth || 700) < 600, H = nar ? 290 : 310, fr = F.plotFrame($("f-tship"), H, "본사가 미국 법인에 분기마다 보낸 물건값과 그때의 관세율"), W = fr.W, tip = F.makeTip(fr.plot), t0 = 46, b0 = 44, max = 340, bw = W / Q.length, Y = (v) => H - b0 - v / max * (H - t0 - b0);
    Q.forEach((q, i) => {
      const x = bw * i, cx = x + bw / 2, hot = q.l === "2025.1분기" || q.l === "2025.2분기", low = q.l === "2025.3분기", rs = []; for (let d = q.a; d < q.b; d++) { const r = X.rateOn(d); if (rs.indexOf(r) < 0) rs.push(r); }
      const lb = rs.length > 1 ? p1(rs[0]).replace("%", "") + "→" + p1(rs[rs.length - 1]) : p1(rs[0]);
      S("rect", { x: x + bw * 0.16, y: Y(q.v), width: bw * 0.68, height: H - b0 - Y(q.v), rx: 3, style: "fill: var(--" + (hot ? "input" : low ? "neg" : "mark-muted") + ")", class: "rv-bar" }, fr.svg);
      T(fr.svg, cx, Y(q.v) - 7, n0(q.v), { "text-anchor": "middle", style: HALO + "fill: var(--ink); font-weight: 700; font-size: " + (nar ? 12 : 14) + "px" });
      T(fr.svg, cx, 16, nar && rs.length > 1 ? p1(rs[rs.length - 1]) : lb, { "text-anchor": "middle", style: "fill: var(--" + (rs[rs.length - 1] ? "neg-ink" : "muted") + "); font-weight: 600; font-size: " + (nar ? 9.5 : 12) + "px" });
      T(fr.svg, cx, H - b0 + 18, q.q + (nar ? "" : "분기"), { "text-anchor": "middle", style: "fill: var(--ink-2); font-size: 12px" });
      if (q.q === 1) T(fr.svg, x + bw * 0.16, H - 8, q.y + "년", { style: "fill: var(--ink); font-weight: 600; font-size: 13px" });
      F.wireHit(S("rect", { class: "hit", x: x, y: 0, width: bw, height: H }, fr.svg), fr.plot, tip, () => ({ title: q.y + "년 " + q.q + "분기", rows: [["미국으로 보낸 물건값", n0(q.v) + "억"], ["그때 세율", lb]].concat(i >= 4 ? [["1년 전보다", sg((q.v / Q[i - 4].v - 1) * 100) + "%"]] : []) }));
    });
    S("line", { x1: 0, x2: W, y1: H - b0, y2: H - b0, style: "stroke: var(--ink-2); stroke-width: 1.2" }, fr.svg);
  }

  /* 만드는 나라별 세율: 지금, 제안된 상한 */
  function drawOrigin() {
    V.hbars("f-origin", "미국이 공기청정기에 매기는 세율, 만든 나라별", D.origin.map((o) => ({ n: o[0], b: o[1] * 100, bc: "var(--mark-muted)", v: o[2] * 100, c: o[0] === "한국" ? "var(--input)" : "var(--accent)", t: p1(o[1]) + " → " + p1(o[2]), tip: { title: o[0] + "에서 만든 공기청정기", rows: [["지금 세율", p1(o[1])], ["12월 제안의 상한", p1(o[2])], ["협의가 틀어지면", o[3] == null ? "제안에 없음" : p1(o[3])]] } })), { x0: 0, x1: 50, l: 110, r: 130, rn: 120, ticks: [0, 10, 20, 30, 40, 50], fx: (v) => v + "%" });
  }

  /* 계산기 */
  const SL = { r: 12.5, u: 0 };
  function calc() {
    const y = X.year(SL.r / 100, SL.u / 100), co = C.DATA.ltm ? C.BASE.E : 9467, d = y.op - X.year(0.125, 0).op;
    $("v-tr").textContent = SL.r.toFixed(1) + "%"; $("v-tu").textContent = SL.u.toFixed(1) + "%";
    $("tf-read").innerHTML = [[n0(y.duty) + "억", "한 해 관세", "최근 12개월 물건값 " + n0(X.base()) + "억 × 세율"], [n0(y.op) + "억", "미국 법인의 한 해 영업이익", "환급을 뺀 최근 12개월은 " + n0(U.core) + "억"], [p1(y.margin), "미국 법인의 이익률", "가격을 올려도 판매량은 그대로라고 본 값"], [(Math.abs(d) < 0.5 ? "0.0" : sg(d / co * 100, 1)) + "%", "코웨이 전체 이익의 변화", "지금 세율(12.5%)일 때와의 차이 ÷ 전체 영업이익 " + n0(co) + "억"]].map((c) => "<div><b>" + c[0] + "</b><span>" + c[1] + "<br><small>" + c[2] + "</small></span></div>").join("");
    document.querySelectorAll("#tf-pre button").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.r === SL.r)));
  }
  function table() {
    const rows = [[0.10, "한국산이 아닌 말레이시아산의 지금 세율"], [0.125, "지금"], [0.15, "12월 제안대로"], [0.25, "협의가 틀어지면"]].map((r) => { const y = X.year(r[0]); return V.row([p1(r[0]) + " <small>" + r[1] + "</small>", n0(y.duty) + "억", Math.abs(y.vs) < 0.5 ? "–" : sg(y.vs) + "억", n0(y.op) + "억", r[0] > 0.125 ? p1(X.needUp(r[0])) : "–"]); });
    $("t-tariff").innerHTML = "<thead><tr><th>세율{{tfy}}</th><th>한 해 관세</th><th>지금보다</th><th>미국 법인 영업이익</th><th>메우려면 올릴 가격</th></tr></thead><tbody>" + rows.join("") + "</tbody>";
  }
  $("s-tr").addEventListener("input", (e) => { SL.r = +e.target.value; calc(); }); $("s-tu").addEventListener("input", (e) => { SL.u = +e.target.value; calc(); });
  document.querySelectorAll("#tf-pre button").forEach((b) => b.addEventListener("click", () => { SL.r = +b.dataset.r; $("s-tr").value = SL.r; calc(); }));
  function draw() { drawShip(); drawOrigin(); }
  table(); calc(); draw(); F.onRedraw(draw);
})();
