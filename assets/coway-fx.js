/* 코웨이 화면 3: 기관 환율전망의 영향과 나라·통화별 차입 비교. 숫자는 CowayFx(assets/engines/cowayfx.js)와 CowayEngine에서 온다 */
(function () {
  "use strict";
  const F = window.Fin, C = window.CowayEngine, X = window.CowayFx, V = window.CowayViz;
  if (!F || !C || !X || !V || !V.stack || !document.getElementById("f-fxq")) return;
  const $ = F.$, D = X.DATA, S = F.svgEl, T = F.svgText, sg = V.sg, n0 = V.n0, minus = V.minus, row = V.row, table = V.table, SP = D.spot, last = (f, k) => f[k][3];
  const won = (v) => v.toFixed(0) + "원";

  /* ---------- 빚의 구성과 통화 ---------- */
  const M = X.mix();
  function drawDebt() {
    V.stack("f-debt", "빚을 어디서 빌렸나", M.map((m) => ({ n: m.y, s: V.jo(m.total), v: [m.bond, m.home, m.over] })), [["회사채", "accent"], ["본사의 은행 빚·기업어음", "mark-muted", "ink"], ["해외 법인의 현지 은행 빚", "input"]], { pct: 1, l: 130 });
    V.stack("f-cur", "해외 법인이 현지 은행에서 빌린 돈의 통화", M.map((m) => ({ n: m.y, v: [m.usd, m.myr, m.thb] })), [["달러", "mark-muted", "ink"], ["링깃", "input"], ["바트", "pos"]], { l: 120 });
  }
  function debtTable() {
    const p = (v) => (v * 100).toFixed(0) + "%", li = (n, f) => row([n].concat(M.map(f)));
    table("t-debt", ["억원[[qLoan]][[y25L]][[y24L]][[y23L]]{{dmix}}"].concat(M.map((m) => m.y)), [li("전체 빚", (m) => "<b>" + n0(m.total) + "</b>"), li("회사채", (m) => n0(m.bond)), li("본사의 은행 빚·기업어음", (m) => n0(m.home)), li("해외 법인의 은행 빚", (m) => n0(m.over)), li("해외 은행 빚 가운데 달러", (m) => p(m.usdP)), li("전체 빚 가운데 회사채", (m) => p(m.bondP)), li("1년 안에 갚을 빚의 비중", (m) => "<b>" + p(m.dueP) + "</b>")]);
  }

  /* ---------- 통화별로 빌리는 값 ---------- */
  function costTable() {
    const H = [["말레이시아", "링깃", "myr"], ["태국", "바트", "thb"], ["미국", "달러", "usd"]], N = { myr: "링깃", thb: "바트", usd: "달러", krw: "원화(본사 회사채)" }, pc1 = (v) => minus(v, 1) + "%";
    const rows = []; H.forEach((h) => [h[2]].concat(["usd", "krw"].filter((c) => c !== h[2])).forEach((c, i) => {
      const a = X.cost(c, h[2], "mufg"), b = X.cost(c, h[2], "uob"), own = c === h[2];
      rows.push("<tr><th scope=\"row\">" + (i ? "" : h[0] + "(" + h[1] + "으로 벎)") + "</th><td class=\"l\">" + (own ? "<b>" + N[c] + "</b>" : N[c]) + "</td><td>" + a.rate.toFixed(2) + "%</td><td>" + (own ? "0%" : sg(a.fx, 1) + "%") + "</td><td>" + (own ? "0%" : sg(b.fx, 1) + "%") + "</td><td><b>" + (own ? a.rate.toFixed(2) + "%" : Math.abs(a.all - b.all) < 0.15 ? "약 " + pc1((a.all + b.all) / 2) : pc1(Math.min(a.all, b.all)) + " ~ " + pc1(Math.max(a.all, b.all))) + "</b></td></tr>");
    }));
    table("t-cost", ["법인{{fxcost}}", { t: "빌리는 돈", l: 1 }, "지금 금리[[kli]][[thor]][[sofr]][[qDebt]]", "1년 환율 변화, MUFG[[mufg]]", "UOB[[uob]]", "법인이 버는 돈으로 잰 1년 비용"], rows);
  }

  /* ---------- 전망 표와 방향 ---------- */
  function fcTable() {
    const sec = (t) => '<tr class="grp"><th scope="rowgroup" colspan="7">' + t + "</th></tr>", r = (f, k, d) => "<tr><th scope=\"row\">" + f.n + "[[" + f.s + "]]</th><td>" + f.d + "</td><td>" + f.basis + "</td>" + f[k].map((v, i) => "<td>" + (i === 3 ? "<b>" : "") + (d ? v.toFixed(d) : n0(v)) + (i === 3 ? "</b>" : "") + "</td>").join("") + "</tr>", part = (k, d) => D.fc.filter((f) => f[k]).map((f) => r(f, k, d));
    const calc = (id, k, d) => { const f = X.by(id), p = X.path(id); return "<tr><th scope=\"row\">" + f.n + "</th><td>계산</td><td>나눈 값</td>" + p.map((q, i) => "<td>" + (i === 3 ? "<b>" : "") + q[k].toFixed(d) + (i === 3 ? "</b>" : "") + "</td>").join("") + "</tr>"; };
    table("t-fx", ["기관", "발표일", "기준", "2027년 1분기", "2분기", "3분기", "4분기"], [].concat(sec("1달러에 몇 원인가 (12월 31일 1,325.9원[[won31]])"), part("krw", 0), sec("1달러에 몇 링깃인가 (12월 31일 4.18링깃[[myr31]])"), part("myr", 2), sec("1달러에 몇 바트인가 (12월 31일 34.1바트[[thb31]])"), part("thb", 1), sec("1링깃에 몇 원인가 (12월 31일 318.5원[[fx]]){{fxc}}"), calc("mufg", "myr", 1), calc("uob", "myr", 1), sec("1바트에 몇 원인가 (12월 31일 39.0원[[fxt]]){{fxc}}"), calc("mufg", "thb", 1), calc("uob", "thb", 1)));
  }
  function drawDir() {
    const R = (f, v, s, sep) => ({ n: f.n, s: s, v: v, c: v < 0 ? "var(--neg)" : "var(--accent)", t: sg(v, 1) + "%", sep: sep });
    const K = D.fc.filter((f) => f.krw).sort((a, b) => last(b, "krw") - last(a, "krw")).map((f, i) => R(f, (last(f, "krw") / SP.krw - 1) * 100, n0(last(f, "krw")) + "원", i ? null : "1달러의 원화 값"));
    const G = ["mufg", "uob"].map((id, i) => { const p = X.path(id)[3]; return R(X.by(id), (p.myr / SP.wonMyr - 1) * 100, won(p.myr), i ? null : "1링깃의 원화 값"); });
    V.hbars("f-fxdir", "2027년 4분기 전망이 2026년 12월 말과 다른 정도", K.concat(G), { x0: -6, x1: 6, zero: 0, l: 180, r: 30, rn: 20, rh: 44 });
  }

  /* ---------- 전망을 넣은 분기별 증가율 ---------- */
  const st = { id: "mufg", g: 10 };
  function drawQ() {
    const g = st.g / 100, o = C.DATA.oq.my.yoy, b25 = C.local("my").q4.fx, P = X.growth(C, st.id, g), A = o.map((v, i) => ({ n: "2026년 " + (i + 1) + "분기(발표)", s: (i + 1) + "분기", y: "26년", v: v, old: 1 })).concat([{ n: "2026년 4분기(계산)", s: "4분기", y: "26년", v: (1 + g) * (1 + b25) - 1 }], P.map((v, i) => ({ n: "2027년 " + (i + 1) + "분기(계산)", s: (i + 1) + "분기", y: "27년", v: v })));
    const lo = Math.min(-0.1, Math.floor(Math.min.apply(null, A.map((a) => a.v)) * 20) / 20 - 0.05), hi = Math.max(0.3, Math.ceil(Math.max.apply(null, A.map((a) => a.v)) * 20) / 20 + 0.05), H = 330, pad = { l: 46, r: 8, t: 20, b: 44 }, fr = V.frame("f-fxq", H, "말레이시아 원화 매출의 1년 전 대비 증가율", pad, lo, hi, (v) => minus(v * 100) + "%", 6), bw = (fr.W - pad.l - pad.r) / A.length, w = Math.min(54, bw * 0.6), nar = bw < 52;
    A.forEach((a, i) => {
      const x = pad.l + bw * (i + 0.5) - w / 2, y = fr.Y(Math.max(0, a.v)), h = Math.abs(fr.Y(a.v) - fr.Y(0));
      S("rect", { x: x, y: y, width: w, height: Math.max(1.5, h), rx: 2, style: "fill: var(--" + (a.old ? "mark-muted" : a.v < 0 ? "neg" : "accent") + ")" }, fr.svg);
      T(fr.svg, x + w / 2, a.v < 0 ? y + h + 16 : y - 7, sg(a.v * 100, nar ? 0 : 1) + (nar ? "" : "%"), { "text-anchor": "middle", style: V.HALO + "fill: var(--ink); font-weight: 700; font-size: 13px" });
      T(fr.svg, x + w / 2, H - 24, nar ? a.s.replace("분기", "Q") : a.s, { "text-anchor": "middle" }); if (i % 4 === 0) T(fr.svg, x, H - 7, "20" + a.y, { style: "fill: var(--ink-2); font-weight: 600" });
      V.hit(fr, pad.l + bw * i, bw, H - pad.b, () => ({ title: a.n, rows: [["원화 매출 증가율", sg(a.v * 100, 1) + "%"]] }));
    });
    const x4 = pad.l + bw * 3; S("line", { x1: x4, x2: fr.W - pad.r, y1: fr.Y(g), y2: fr.Y(g), style: "stroke: var(--ink-2); stroke-width: 1.6; stroke-dasharray: 5 4" }, fr.svg); T(fr.svg, x4 + 2, fr.Y(g) - 7, "링깃 매출 " + sg(st.g) + "%", { style: V.HALO + "fill: var(--ink-2); font-weight: 600" });
    const q = X.profit(C, st.id), h = X.hqFx(C, st.id), e = X.path(st.id)[3];
    $("fx-read").innerHTML = [[q.a27.toFixed(0) + "원", "2027년 평균 1링깃", "2026년 평균은 " + won(q.a26) + "입니다"], [sg(q.op) + "억", "환율 때문에 바뀌는 한 해 영업이익", "링깃 매출이 그대로일 때, 2026년 평균 환율과 견준 값"], [sg(h.y27) + "억", "본사가 받을 외화의 2027년 환율 손익", "말레이시아·태국·미국. 4분기 말 1링깃 " + won(e.myr) + ", 1달러 " + n0(e.usd) + "원"]].map((a) => "<div><b>" + a[0] + "</b><span>" + a[1] + ". " + a[2] + "</span></div>").join("");
    $("v-fxg").textContent = sg(st.g) + "%"; document.querySelectorAll("#fx-pre button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.p === st.id)));
  }
  $("s-fxg").addEventListener("input", (e) => { st.g = +e.target.value; drawQ(); });
  document.querySelectorAll("#fx-pre button").forEach((b) => b.addEventListener("click", () => { st.id = b.dataset.p; drawQ(); }));
  function effTable() {
    table("t-fxe", ["경우{{fxp}}{{fxh}}", "4분기 1링깃", "2027년 평균", "환율로 바뀌는 매출", "환율로 바뀌는 영업이익", "받을 돈 손익: 말레이시아", "태국", "미국", "합계"], D.cases.map((c) => { const q = X.profit(C, c.id), h = X.hqFx(C, c.id), m = (v) => (Math.abs(v) < 0.5 ? "0" : sg(v)); return row([c.n, won(X.path(c.id)[3].myr), won(q.a27), m(q.rev), "<b>" + m(q.op) + "</b>"].concat(h.rows.map((r) => m(r.y27)), ["<b>" + m(h.y27) + "</b>"])); }));
  }
  function drawAll() { drawDebt(); drawDir(); drawQ(); }
  debtTable(); costTable(); fcTable(); effTable(); drawAll(); F.onRedraw(drawAll);
})();
