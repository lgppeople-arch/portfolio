/* 지주사 NAV Expert 구역(㈜LG 2025년 말 공시값 프리셋): E1 스텁 가치: 시가총액에서 상장 자회사 지분 시가를 빼면 나머지(기타 투자자산·순현금·로열티)에
   시장이 매기는 값, E2 할인된 지주사가 자회사 지분을 팔아 자사주를 사면: 양도세 누수율과 할인율의 손익분기(주당 NAV 증가 조건 d > 누수율) */
(function () {
  "use strict";
  const F = window.Fin, X = window.Expert, H = window.HoldcoEngine;
  if (!F || !X || !H || !document.getElementById("x-hn-stub")) return;
  const $ = F.$, L = H.PRESETS.lg, h = L.holdco, n = H.nav(h, L.subs), out = h.shares - h.treasury, t = h.tax / 100;
  const listed = n.parts.filter((p) => p.listed).reduce((s, p) => s + p.value, 0), rest = n.other + n.royaltyValue - n.netDebt, stub = n.mcap - listed;
  const dListed = 1 - (n.mcap - rest) / listed;
  const nd = H.nav(H.DEFAULTS.holdco, H.DEFAULTS.subs), ndListed = nd.parts.filter((p) => p.listed).reduce((s, p) => s + p.value, 0);
  const eok = (v) => Math.round(v).toLocaleString(), pc = (v, d) => (v * 100).toFixed(d === undefined ? 1 : d) + "%";

  /* ---------- E2 ---------- */
  const LK = L.subs.map((s, i) => { const V = n.parts[i].value, C = V - t * Math.max(V - s.book, 0); return { name: s.name, V: V, C: C, leak: 1 - C / V, bv: s.book / V }; });
  const k = LK.reduce((b, r, i) => (r.V > 10000 && r.leak > LK[b].leak ? i : b), 0), S = LK[k];
  const ps0 = n.perShare, v = S.V / n.nav, c = S.C / n.nav;
  const ratioBuy = (d) => (1 - v) / (1 - c / (1 - d)), ratioKeep = 1 - (S.V - S.C) / n.nav;
  const DS = []; for (let d = 0; d <= 0.6001; d += 0.01) DS.push(d);
  const dNow = n.discount, buyNow = ratioBuy(dNow), sh = S.C * 1e4 / h.price;

  function draw() {
    X.bars($("x-hn-stub"), [["상장 자회사 5곳 지분 시가", listed], ["기타 투자자산(장부)", n.other], ["순현금", -n.netDebt], ["로열티 가치", n.royaltyValue], ["NAV", n.nav], ["시가총액", n.mcap], ["스텁 = 시가총액 − 상장 지분", stub]], { label: "㈜LG 2025년 말(억원)", f: (v) => eok(v) });
    X.bars($("x-hn-leak"), LK.map((r) => [r.name + " · 장부/시가 " + pc(r.bv, 0), r.leak]), { label: "전부 팔 때 양도세로 새는 몫(= 손익분기 할인율, 지금 할인율 " + pc(dNow) + ")", f: (v) => pc(v) });
    X.scatter($("x-hn-buy"), [{ x: dNow * 100, y: (buyNow - 1) * 100, r: 6, color: F.css("--accent"), label: "지금 " + pc(dNow) + " → " + ((buyNow - 1) * 100 > 0 ? "+" : "") + ((buyNow - 1) * 100).toFixed(1) + "%", title: "현재 할인율" }, { x: S.leak * 100, y: 0, r: 5, color: F.css("--neg"), label: "손익분기 " + pc(S.leak), title: "할인율 = 누수율" }, { x: 0, y: (ratioBuy(0) - 1) * 100 - 1, r: 0.01 }, { x: 60, y: (ratioBuy(0.6) - 1) * 100 + 1, r: 0.01 }],
      { paths: [{ pts: DS.map((d) => [d * 100, (ratioBuy(d) - 1) * 100]), color: F.css("--accent") }, { pts: [[0, (ratioKeep - 1) * 100], [60, (ratioKeep - 1) * 100]], color: F.css("--neg") }, { pts: [[0, 0], [60, 0]], color: F.css("--mark-muted") }], xName: "지주사 할인율(%)", yName: "주당 NAV 변화(%)", fx: (v) => v.toFixed(0), fy: (v) => v.toFixed(1), label: S.name + " 지분을 팔아 자사주를 살 때 주당 NAV", H: 300 });
  }
  $("x-hn-e1-stat").innerHTML = "<span>시가총액 <b>" + eok(n.mcap) + "억</b> · 상장 자회사 지분 시가 <b>" + eok(listed) + "억</b> → 스텁 <b>" + eok(stub) + "억</b></span><span>나머지(기타 투자자산 + 순현금 + 로열티) <b>" + eok(rest) + "억</b>을 장부대로 인정하면 상장 지분에 매긴 할인 <b>" + pc(dListed) + "</b></span><span>가상 예시도 스텁 <b>" + eok(nd.mcap - ndListed) + "억</b>(상장 지분 " + eok(ndListed) + " · 시가총액 " + eok(nd.mcap) + ")</span>";
  $("x-hn-e2-stat").innerHTML = "<span>" + S.name + " 전부 매각(할증 없음): 지분 시가 <b>" + eok(S.V) + "억</b> → 세후 현금 <b>" + eok(S.C) + "억</b>(누수 " + pc(S.leak) + ")</span><span>주당 NAV " + eok(ps0) + "원 → 현금 보유 <b>" + eok(ps0 * ratioKeep) + "원</b>(" + ((ratioKeep - 1) * 100).toFixed(1) + "%) · 자사주 매입 <b>" + eok(ps0 * buyNow) + "원</b>(+" + ((buyNow - 1) * 100).toFixed(1) + "%, " + eok(sh) + "만 주)</span>";
  draw(); F.onRedraw(draw);
})();
