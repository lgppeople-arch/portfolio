/* 코웨이 화면 4: 체험 매장(#s-shop)과 호텔(#s-hotel). 숫자는 CowayShop에서 온다 */
(function () {
  "use strict";
  const F = window.Fin, X = window.CowayShop, V = window.CowayViz;
  if (!F || !X || !V || !document.getElementById("f-shop")) return;
  const $ = F.$, D = X.DATA, S = F.svgEl, T = F.svgText, n0 = V.n0, HALO = V.HALO, f1 = (v) => v.toFixed(1), man = (v) => n0(v * 1e4) + "만";
  const Q = X.quarters(), band = (id, a) => { $(id).innerHTML = a.map((c) => "<div><b>" + c[0] + "</b><span>" + c[1] + "<br><small>" + c[2] + "</small></span></div>").join(""); };

  /* 매장 한 곳이 분기마다 받은 수수료(막대). 첫 분기는 두 달치라 뺀다 */
  function drawShop() {
    const P = Q.slice(1), host = $("f-shop").querySelector(".plot-host"), nar = (host.clientWidth || 700) < 600, H = 300, fr = F.plotFrame($("f-shop"), H, "체험 매장 한 곳이 분기마다 받은 수수료"), W = fr.W, tip = F.makeTip(fr.plot), b0 = 66, t0 = 30, bw = W / P.length, Y = (v) => H - b0 - v / 1.1 * (H - b0 - t0);
    P.forEach((q, i) => {
      const x = bw * i, cx = x + bw / 2, last = i === P.length - 1, mid = (y, s, st) => T(fr.svg, cx, y, s, { "text-anchor": "middle", style: st });
      S("rect", { x: x + bw * 0.18, y: Y(q.per), width: bw * 0.64, height: H - b0 - Y(q.per), rx: 3, style: "fill: var(--" + (last ? "neg" : "mark-muted") + ")", class: "rv-bar" }, fr.svg);
      mid(Y(q.per) - 8, nar ? n0(q.per * 1e4) : man(q.per), HALO + "fill: var(--ink); font-weight: 700; font-size: " + (nar ? 12 : 14) + "px");
      mid(H - b0 + 18, nar ? "'" + String(q.y).slice(2) + " " + q.q + "Q" : q.y + "년 " + q.q + "분기", "fill: var(--ink); font-weight: 600; font-size: " + (nar ? 11 : 13) + "px");
      mid(H - b0 + 36, "약 " + Math.round(q.n) + "곳", "fill: var(--ink-2); font-size: " + (nar ? 11 : 12.5) + "px");
      mid(H - b0 + 53, (nar ? "" : "모두 ") + f1(q.fee) + "억", "fill: var(--muted); font-size: " + (nar ? 11 : 12.5) + "px");
      F.wireHit(S("rect", { class: "hit", x: x, y: 0, width: bw, height: H }, fr.svg), fr.plot, tip, () => ({ title: q.y + "년 " + q.q + "분기", rows: [["매장 법인이 받은 수수료", f1(q.fee) + "억"], ["순손익", f1(q.ni) + "억"], ["매장 수(추정)", f1(q.n) + "곳"], ["한 곳당", man(q.per) + "원"]] }));
    });
    S("line", { x1: 0, x2: W, y1: H - b0, y2: H - b0, style: "stroke: var(--ink-2); stroke-width: 1.2" }, fr.svg);
  }
  function drawRival() {
    const from = { "바디프랜드": 167, "세라젬": 136, "코웨이": 19 };
    V.hbars("f-rival", "회사별 체험 매장 수의 변화", D.rivals.map((r) => { const b = from[r[0]], dn = b > r[1]; return { n: r[0], s: r[2], b: b == null ? undefined : b, bc: "var(--mark-muted)", v: r[1], c: dn ? "var(--neg)" : b == null ? "var(--mark-muted)" : "var(--accent)", t: b == null ? r[1] + "곳" : b + " → " + r[1] + "곳", tip: { title: r[0], rows: [[r[2].replace(/ ?\d+곳$/, ""), b == null ? r[1] + "곳" : b + "곳"]].concat(b == null ? [] : [["2026년 가을", r[1] + "곳"]]) } }; }), { x0: 0, x1: 180, l: 130, r: 110, rn: 100 });
  }

  /* 매장 계산기 */
  const A = { c: 4000, f: 5, o: 30 }, B = { n: 20, v: 1, c: 10 };
  function calcShop() {
    $("v-sc").textContent = n0(A.c) + "만원"; $("v-sf").textContent = f1(A.f) + "만원"; $("v-so").textContent = A.o + "%";
    const a = X.need(A.c, A.f, 0), b = X.need(A.c, A.f, A.o / 100);
    band("sh-read", [[n0(X.worth(A.f)) + "만", "계약 한 건이 6년 동안 남기는 돈", "판매수수료를 빼기 전(모형)"], [f1(a) + "건", "한 달에 이만큼은 팔아야 본전", "매장 비용 ÷ 계약 한 건이 남기는 돈"], [f1(b) + "건", "원래 살 고객을 빼면", "매장에서 센 계약이 이보다 많아야 본전"], [f1(b / 30) + "건", "하루로 나누면", "쉬는 날 없이 30일로 나눔"]]);
  }
  function calcHotel() {
    $("v-hn").textContent = B.n + "실"; $("v-hv").textContent = f1(B.v) + "%"; $("v-hc").textContent = B.c + "만원";
    const h = X.hotel(B.n, B.v / 100, 0, 0), l = X.roomLeft(B.n, B.v / 100, B.c, 5, 0.3), q = X.spread(h.deals / 2);
    band("ho-read", [[n0(h.teams) + "팀", "한 해에 묵는 투숙객", "객실 × 365일 × 점유율 65.1% ÷ 2박"], [n0(h.deals) + "건", "여기서 나오는 계약", "반년이면 우연으로 " + q[0] + "~" + q[1] + "건까지 흔들림"], [(X.roomNeed(B.c, 5, 0.3) * 100).toFixed(2) + "%", "본전이 되는 계약률", "원래 살 고객 30%를 뺀 뒤"], [(l < 0 ? "−" : "+") + n0(Math.abs(l) * 1e4) + "만", "한 해 계약이 남기는 돈", "객실 비용을 뺀 뒤, 월 5만원 계약 기준"]]);
  }
  const on = (id, o, k, fn) => $(id).addEventListener("input", (e) => { o[k] = +e.target.value; fn(); });
  on("i-sc", A, "c", calcShop); on("i-sf", A, "f", calcShop); on("i-so", A, "o", calcShop);
  on("i-hn", B, "n", calcHotel); on("i-hv", B, "v", calcHotel); on("i-hc", B, "c", calcHotel);

  function table() {
    const R = D.visit.rows, sub = (v) => n0(v) + "억", note = { "중국": "구매 상담은 어려움. 현지 매출이 아직 작음", "미국": "아마존 등에서 바로 살 수 있게 연결", "인도네시아": "시험 단계라 기록만 남김", "태국": "적자라 판매 조건을 지키며 연결", "말레이시아": "현지 법인의 판매원에게 바로 연결" };
    $("t-visit").innerHTML = "<thead><tr><th>어느 나라에서</th><th>한국 방문객, 1~11월</th><th>코웨이 현지 법인 매출, 1~9월</th><th>호텔에서 할 일{{hotR}}</th></tr></thead><tbody>" + R.map((r) => V.row([r[0], n0(r[1]) + "만 명", sub(r[2]), note[r[0]]])).join("") + "</tbody>";
  }
  function draw() { drawShop(); drawRival(); }
  table(); calcShop(); calcHotel(); draw(); F.onRedraw(draw);
})();
