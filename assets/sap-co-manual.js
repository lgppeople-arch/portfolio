/* SAP CO 월마감 매뉴얼 화면: 본문의 공장 숫자를 엔진 값으로 채우고, 그림·가격차이 나누기·늦은 전표·찾기를 붙인다 */
(function () {
  "use strict";
  const F = window.Fin, C = window.CoClose, S = window.SapManual;
  if (!F || !C || !S || !document.getElementById("p-where")) return;
  const $ = (id) => document.getElementById(id), D = C.DATA, R = C.close(), IB = C.inventoryBridge(D, R), sum = (a) => a.reduce((s, x) => s + x, 0);
  const td = (v, cls) => "<td" + (cls ? ' class="' + cls + '"' : "") + ">" + v + "</td>", sg = (v, d) => (v > 0 ? "+" : "") + F.num(v, d), neg = (v) => (v < -0.05 ? "neg" : "");

  /* ---------- 본문 속 숫자 ---------- */
  const step = (n) => R.cycle.steps[n - 1], rate = (cc) => R.rates.find((r) => r.cc === cc), qty = (n) => sum(D.alloc_rule.filter((r) => r.step === n).map((r) => r.qty)), k3 = R.copa.rows[4], m = IB.normal.raw[0], raw = D.raw_material[0];
  const gstd = raw.gr_qty * raw.std_price, hstd = sum(D.raw_issue.filter((r) => r.product === "H").map((r) => r.qty * D.raw_material.find((x) => x.mat === r.mat).std_price)), wip = (p) => D.wip.find((w) => w.product === p).end_units;
  const V = {
    q2100: [rate("2100").qty, 0], q2200: [rate("2200").qty, 0], q2300: [rate("2300").qty, 0], h2100: [D.order_activity.find((o) => o.product === "H" && o.cc === "2100").qty, 0],
    prim: [R.cycle.total, 0], hc: [qty(1), 0], mwh: [qty(2), 0], mh: [qty(3), 0], s9000: [step(1).amount, 1], s4200: [step(2).amount, 1], s4100: [step(3).amount, 1],
    c2100: [rate("2100").cost, 1], r2100: [rate("2100").rate * 1000, 1], p2100: [(rate("2100").rate / rate("2100").planRate - 1) * 100, 1],
    wH: [wip("H"), 0], wE: [wip("E"), 0], wC: [wip("C"), 0], wip: [IB.normal.wipEnd, 1], conv: [sum(R.products.map((p) => p.conv)), 0], mat: [R.material, 0], cogs: [sum(R.products.map((p) => p.total)), 0],
    r1std: [m.std * 1000, 1], r1act: [m.act * 1000, 1], r1d: [m.diff, 1], r1u: [m.use_diff, 1], r1e: [m.end_diff, 1], sga: [R.copa.total.sga, 0], k3rev: [k3.sgaRev, 1], k3abc: [k3.sgaAbc, 1],
    rev: [R.copa.total.revenue, 0], op: [R.opProfit, 1], fi: [IB.end, 1], g1: [gstd, 1], g2: [raw.gr_amt - gstd, 1], g3: [raw.gr_amt, 1], g4: [hstd, 1]
  };
  document.querySelectorAll("[data-v]").forEach((b) => { const x = V[b.dataset.v]; if (x) b.textContent = F.num(x[0], x[1]); });

  /* ---------- 그림 1: 단계가 끝날 때마다 돈이 있는 자리 ---------- */
  const PLACE = { support: ["공통·보조 원가센터", "--c-mgmtacct"], prod: ["생산 원가센터", "--mark-muted"], order: ["생산오더", "--input"], sga: ["판관 원가센터", "--accent"], cogs: ["제조원가", "--total"], seg: ["세그먼트", "--pos"] };
  const zeroText = (r) => r.zero.length ? r.zero.map((k) => PLACE[k][0].replace(" 원가센터", "")).join(", ") : "";
  function drawWhere() {
    const host = $("p-where"), room = Math.round(host.parentNode.clientWidth || 1100), nar = room < 720, W = Math.max(300, room), rows = S.stages(), RH = nar ? 76 : 50, top = nar ? 0 : 34, H = top + rows.length * RH + 6;
    const pl = nar ? 0 : 176, pr = nar ? 0 : 190, tot = rows[0].total, X = (v) => pl + v / tot * (W - pl - pr), head = "font-weight:600;fill:var(--muted)";
    const svg = F.svgEl("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "group", "aria-label": "마감 단계마다 1차 원가와 직접재료 " + F.num(tot, 0) + "백만원이 있는 자리" });
    const t = (x, y, s, st, a) => F.svgText(svg, x, y, s, Object.assign({ style: st || "" }, a || {}));
    if (!nar) { t(0, 16, "이 단계가 끝나면", head); t(pl, 16, "합계 " + F.num(tot, 0) + "이 있는 자리", head); t(W - pr + 14, 16, "0이어야 하는 자리", head); }
    rows.forEach((r, i) => {
      const y = top + i * RH, yb = nar ? y + 26 : y + 4, a = F.svgEl("a", { href: "#m-" + r.step }, svg), z = zeroText(r);
      F.svgText(a, 0, nar ? y + 17 : y + 22, r.step + ". " + r.name, { style: "font-size:13.5px;font-weight:700;fill:var(--ink)" });
      let x = 0;
      S.KEYS.forEach((k) => {
        if (r[k] < 1e-6) return;
        const w = X(x + r[k]) - X(x), g = F.svgEl("rect", { x: X(x) + 1, y: yb, width: Math.max(1, w - 2), height: 28, rx: 3, fill: F.css(PLACE[k][1]), "fill-opacity": 0.24, stroke: F.css(PLACE[k][1]), "stroke-opacity": 0.75 }, svg);
        const v = F.num(r[k], 0), long = PLACE[k][0] + " " + v, fits = w >= long.length * 11.5;
        F.svgEl("title", {}, g).textContent = long;
        t(fits ? X(x) + 9 : X(x) + w / 2, yb + 18, fits ? long : v, "font-size:" + (w < 40 ? 11 : 12.5) + "px;font-weight:600;fill:var(--ink)", fits ? {} : { "text-anchor": "middle" });
        x += r[k];
      });
      if (nar) t(W, y + 17, z ? "0: " + z : "", "font-size:11.5px;fill:var(--ink-2)", { "text-anchor": "end" });
      else t(W - pr + 14, y + 22, z || "아직 없음", "font-size:12px;fill:var(--ink-2)");
      if (i) F.svgEl("line", { x1: 0, x2: W, y1: y - (nar ? 5 : 6), y2: y - (nar ? 5 : 6), stroke: F.css("--rule-soft") }, svg);
    });
    host.replaceChildren(svg);
  }

  /* ---------- 가격차이 나누기 ---------- */
  const DEF = S.splitDefault(), IDS = { std: "ml-std", openQty: "ml-oq", openPrice: "ml-op", grQty: "ml-gq", invQty: "ml-iq", price: "ml-pr", useQty: "ml-uq" };
  const fill = () => Object.keys(IDS).forEach((k) => { $(IDS[k]).value = +DEF[k].toFixed(4); });
  function drawMl() {
    const inp = {}; Object.keys(IDS).forEach((k) => { inp[k] = Math.max(0, F.readNum($(IDS[k]), DEF[k])); });
    const r = S.split(inp), host = $("p-ml"), W = Math.max(300, Math.round(host.clientWidth || 640)), nar = W < 480, H = 170, pl = nar ? 62 : 84, rows = [["이번 달 출고", r.useStd, r.useDiff, r.use], ["기말재고", r.endStd, r.endDiff, r.end], ["못 나눈 차이", 0, r.off, null]];
    const max = Math.max.apply(null, rows.map((q) => Math.max(q[1], q[1] + q[2], Math.abs(q[2])))) || 1, min = Math.min(0, r.off), X = (v) => pl + (v - min) / (max - min) * (W - pl - (nar ? 74 : 110));
    const svg = F.svgEl("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": "표준단가 금액과 가격차이가 출고와 기말재고로 나뉘는 모습(백만원)" });
    [["표준단가 금액", "--mark-muted", 0], ["불리한 차이(+)", "--accent", nar ? 92 : 120], ["유리한 차이(−)", "--pos", nar ? 190 : 250]].forEach((g) => { F.svgEl("rect", { x: pl + g[2], y: 4, width: 10, height: 10, rx: 2, fill: F.css(g[1]) }, svg); F.svgText(svg, pl + g[2] + 14, 13, g[0], nar ? { style: "font-size:11px" } : {}); });
    rows.forEach((q, i) => {
      const y = 32 + i * 46; F.svgText(svg, 0, y + 19, q[0], { style: "font-weight:700;fill:var(--ink);font-size:" + (nar ? 10.5 : 12.5) + "px" });
      if (q[1] > 0) F.svgEl("rect", { x: X(0), y: y + 3, width: Math.max(1, X(q[1]) - X(0)), height: 24, rx: 2, fill: F.css("--mark-muted"), "fill-opacity": 0.55 }, svg);
      const a = X(q[1]), b = X(q[1] + q[2]); if (Math.abs(q[2]) > 1e-9) F.svgEl("rect", { x: Math.min(a, b), y: y + 3, width: Math.max(1.5, Math.abs(b - a)), height: 24, rx: 2, fill: F.css(q[2] > 0 ? "--accent" : "--pos") }, svg);
      F.svgText(svg, Math.max(a, b, X(0)) + 6, y + 19, F.num(q[1] + q[2], 1) + (nar || Math.abs(q[2]) < 0.05 || !q[1] ? "" : " (" + sg(q[2], 1) + ")"), { style: "font-weight:600;fill:var(--ink)" });
    });
    host.replaceChildren(svg);
    $("t-ml").innerHTML = "<thead><tr><th>항목</th><th>수량(kg)</th><th>표준단가로</th><th>차이</th><th>실제 금액</th></tr></thead><tbody>" + rows.map((q) => "<tr>" + td(q[0]) + td(q[3] === null ? "" : F.num(q[3], 0)) + td(q[3] === null ? "" : F.num(q[1], 1)) + td(sg(q[2], 1)) + td(F.num(q[1] + q[2], 1)) + "</tr>").join("") + '<tr class="sum">' + td("합계") + td(F.num(r.qty, 0)) + td(F.num(r.useStd + r.endStd, 1)) + td(sg(r.diff, 1)) + td(F.num(r.useStd + r.endStd + r.diff, 1)) + "</tr></tbody>";
    const all = r.useDiff + r.endDiff;
    $("c-ml").innerHTML = "실제단가는 표준 " + F.num(inp.std, 1) + "천원에서 <b>" + F.num(r.act, 1) + "천원</b>이 됩니다. " + (r.off ? "송장 수량이 누적 재고 " + F.num(r.qty, 0) + "kg보다 많아 재고가 덮는 " + F.num(r.cover * 100, 0) + "%만 자재에 붙고, 차이 " + sg(r.off, 1) + "백만원은 나누지 못한 채 남습니다. 이미 써 버린 자재의 송장이 뒤늦게 온 경우가 대표적입니다." : "차이 " + sg(all, 1) + "백만원은 수량 비율대로 출고에 " + sg(r.useDiff, 1) + ", 기말재고에 " + sg(r.endDiff, 1) + " 나뉩니다. 전부 이번 달 원가로 보냈다면 이번 달 이익이 " + F.num(Math.abs(r.endDiff), 1) + "백만원 " + (r.endDiff >= 0 ? "적게" : "많게") + " 보였을 것입니다(출고한 재료가 모두 팔린 제품에 들어갔을 때).") + (inp.useQty > r.qty ? " 출고를 기초재고와 입고의 합보다 크게 넣어 있는 만큼만 계산했습니다." : "");
  }

  /* ---------- 늦은 전표 ---------- */
  const STEP = { 4: "배부 사이클", 5: "활동단가·재평가", 6: "재공품·차이", 7: "오더 정산", 8: "자재원장", 9: "CO-PA" };
  $("lt-cc").innerHTML = D.cost_center.map((c) => '<option value="' + c.cc + '"' + (c.cc === "4200" ? " selected" : "") + ">" + c.cc + " " + c.name + "</option>").join("");
  function drawLate() {
    const cc = $("lt-cc").value, a = F.clamp(F.readNum($("lt-a"), 20), 0, 500), L = S.late(cc, a), c = D.cost_center.find((x) => x.cc === cc), top = L.segs.slice().sort((x, y) => x.d - y.d)[0], PN = {}; D.product.forEach((p) => { PN[p.product] = p.name; });
    $("t-lt1").innerHTML = "<thead><tr><th>제품 단위원가(천원)</th><th>지금</th><th>다시 계산</th><th>변화</th></tr></thead><tbody>" + L.products.map((p) => "<tr>" + td(p.name) + td(F.num(p.before * 1000, 1)) + td(F.num(p.after * 1000, 1)) + td((p.pct > 0 ? "+" : "") + F.num(p.pct * 100, 2) + "%") + "</tr>").join("") + "</tbody>";
    $("t-lt2").innerHTML = "<thead><tr><th>세그먼트 이익(백만원)</th><th>지금</th><th>다시 계산</th><th>변화</th></tr></thead><tbody>" + L.segs.map((s) => "<tr>" + td(s.customer.split(" ")[0] + " · " + PN[s.product]) + td(F.num(s.before, 1), neg(s.before)) + td(F.num(s.after, 1), neg(s.after)) + td(sg(s.d, 1), neg(s.d)) + "</tr>").join("") + '<tr class="sum">' + td("합계 = 관리손익") + td(F.num(R.opProfit, 1)) + td(F.num(R.opProfit + L.op, 1)) + td(sg(L.op, 1), neg(L.op)) + "</tr></tbody>";
    $("c-lt").innerHTML = a <= 0 ? "금액을 0보다 크게 넣으면 다시 돌릴 단계와 바뀌는 숫자가 나옵니다." : "<b>다시 돌릴 단계:</b> " + L.redo.map((s) => '<a href="#m-' + s + '">' + s + ". " + STEP[s] + "</a>").join(", ") + ". " + (L.from === 9 ? "판관 원가센터의 비용은 제품 원가와 재고를 건드리지 않아 CO-PA 배부만 다시 하면 됩니다." : c.name + " 비용은 제품 원가로 들어가므로 뒤 단계를 모두 다시 돌려야 하고, 재고 금액도 바뀝니다.") + " 회사 이익은 " + F.num(a, 0) + "백만원(지금 이익의 " + F.num(a / R.opProfit * 100, 1) + "%) 줄고, 가장 많이 줄어드는 세그먼트는 " + top.customer.split(" ")[0] + " " + PN[top.product] + "(" + sg(top.d, 1) + ")입니다. 이 폭이 회사가 정한 중요성 기준보다 작으면 이번 달 대사표에 적고 다음 달에 반영하고, 크면 다시 돌립니다. 재고와 외부 공시 숫자가 걸리면 기준을 더 좁게 잡습니다.";
  }

  /* ---------- 찾기 ---------- */
  const rows = Array.from(document.querySelectorAll("#t-code tbody tr")); let grp = "";
  function find() {
    const q = $("cd-q").value.trim().toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
    rows.forEach((r) => { const s = r.textContent.toLowerCase(), ok = (!grp || r.dataset.g === grp) && q.every((w) => s.indexOf(w) >= 0); r.hidden = !ok; if (ok) n++; });
    $("cd-n").textContent = n + "개"; $("cd-0").hidden = n > 0;
  }
  $("cd-q").addEventListener("input", find);
  document.querySelectorAll(".cdq [data-g]").forEach((b) => b.addEventListener("click", () => { grp = b.dataset.g; document.querySelectorAll(".cdq [data-g]").forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false")); find(); }));

  /* ---------- 접기: 위의 링크로 오면 그 단계를 열고, 인쇄·PDF에서는 모두 편다 ---------- */
  const steps = Array.from(document.querySelectorAll("#s-steps .mst")), every = Array.from(document.querySelectorAll(".mst"));
  const openHash = () => { const d = /^#m-\d+$/.test(location.hash) && document.querySelector(location.hash); if (d) { d.open = true; d.scrollIntoView(); } };
  $("m-all").addEventListener("click", () => { const on = !steps.every((d) => d.open); steps.forEach((d) => { d.open = on; }); });
  steps.forEach((d) => d.addEventListener("toggle", () => { const on = steps.every((x) => x.open); $("m-all").textContent = on ? "10단계 모두 접기" : "10단계 모두 펴기"; $("m-all").setAttribute("aria-pressed", on ? "true" : "false"); }));
  document.addEventListener("click", (e) => { const a = e.target.closest && e.target.closest('a[href^="#m-"]'); if (a) { const d = document.querySelector(a.getAttribute("href")); if (d) d.open = true; } });
  window.addEventListener("hashchange", openHash);
  if (/[?&]open=all/.test(location.search)) every.forEach((d) => { d.open = true; }); else steps[0].open = true;
  window.addEventListener("beforeprint", () => every.forEach((d) => { d.open = true; }));

  fill(); drawWhere(); drawMl(); drawLate(); openHash();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (window.scrollY > 0) requestAnimationFrame(openHash); });   // 글꼴이 바뀌며 밀린 자리를 다시 맞춘다
  Object.keys(IDS).forEach((k) => $(IDS[k]).addEventListener("input", drawMl));
  $("ml-reset").addEventListener("click", () => { fill(); drawMl(); });
  $("lt-cc").addEventListener("change", drawLate); $("lt-a").addEventListener("input", drawLate);
  if (F.onRedraw) F.onRedraw(() => { drawWhere(); drawMl(); });
})();
