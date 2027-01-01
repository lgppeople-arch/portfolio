/* 코웨이 화면 2: 이자까지 낸 현금, 해외 자금, 3년 현금, 제품·채널·나라, 다섯 회사, 재무제표 항목별 해석, 새 영업이익. 숫자는 CowayEngine·Ifrs18·CowayFs에서 온다 */
(function () {
  "use strict";
  const F = window.Fin, C = window.CowayEngine, V = window.CowayViz, I = window.Ifrs18, FS = window.CowayFs;
  if (!F || !C || !V || !I || !FS || !document.getElementById("f-cash12")) return;
  const $ = F.$, D = C.DATA, S = F.svgEl, T = F.svgText, sg = V.sg, n0 = V.n0, minus = V.minus, pc = V.pc, x2 = V.x2, row = V.row, sum = F.sum, HALO = V.HALO;
  const m0 = (v) => minus(Math.round(v)), table = (id, head, rows) => { $(id).innerHTML = "<thead><tr>" + head.map((h, i) => "<th" + (h.l ? ' class="l"' : "") + ">" + (h.t || h) + "</th>").join("") + "</tr></thead><tbody>" + rows.join("") + "</tbody>"; };
  const neg = (v, f) => (v < 0 ? '<b class="neg">' : "<b>") + (f || m0)(v) + "</b>";

  /* 쌓은 가로 막대: rows = {n, s, v: [값], tip}, parts = [[이름, 색]]. pct면 합을 100으로 */
  function stack(id, label, rows, parts, o) {
    const host = $(id).querySelector(".plot-host"), nar = (host.clientWidth || 700) < 600, rh = nar ? 62 : 52, l = nar ? 0 : o.l || 150, H = rh * rows.length + 6, fr = F.plotFrame($(id), H, label), W = fr.W, tip = F.makeTip(fr.plot);
    const max = o.pct ? 100 : Math.max.apply(null, rows.map((r) => sum(r.v))) * 1.02, r0 = o.pct ? 4 : nar ? 62 : 80;
    rows.forEach((r, i) => {
      const tot = sum(r.v), y0 = rh * i, y = nar ? y0 + 26 : y0 + 12, w = W - l - r0; let x = l;
      const t = T(fr.svg, nar ? 0 : l - 12, nar ? y0 + 16 : y + (r.s ? 11 : 18), r.n, { "text-anchor": nar ? "start" : "end", style: "fill: var(--ink); font-weight: 600; font-size: 14px" });
      if (r.s) { if (nar) { const s = S("tspan", { style: "fill: var(--muted); font-weight: 400; font-size: 12px" }, t); s.textContent = "  " + r.s; } else T(fr.svg, l - 12, y + 27, r.s, { "text-anchor": "end", style: "fill: var(--muted); font-size: 12px" }); }
      r.v.forEach((v, k) => {
        const q = o.pct ? v / tot * 100 : v, ww = q / max * w; if (ww <= 0) return;
        S("rect", { x: x, y: y, width: Math.max(1, ww - 1.5), height: 28, rx: 2, style: "fill: var(--" + parts[k][1] + ")", class: "rv-bar-x" }, fr.svg);
        const tx = o.pct ? q.toFixed(0) : n0(v); if (ww > tx.length * 8 + 8) T(fr.svg, x + ww / 2, y + 19, tx, { "text-anchor": "middle", style: "fill: var(--" + (parts[k][2] || "surface") + "); font-weight: 700; font-size: 13px; pointer-events: none" });
        x += ww;
      });
      if (!o.pct) T(fr.svg, x + 8, y + 19, n0(tot), { style: "fill: var(--ink); font-weight: 700; font-size: 14px" });
      F.wireHit(S("rect", { class: "hit", x: 0, y: y0, width: W, height: rh }, fr.svg), fr.plot, tip, () => ({ title: r.n, rows: parts.map((p, k) => [p[0], n0(r.v[k]) + "억 (" + (r.v[k] / tot * 100).toFixed(0) + "%)", F.css("--" + p[1])]) }));
    });
  }

  /* ---------- 이자까지 낸 뒤의 현금 ---------- */
  const CA = C.cashAfter(), LT = CA[3];
  function drawCash12() {
    const etc = LT.ocf - (LT.op - D.ltm.line - LT.tax);
    const nar = ($("f-cash12").querySelector(".plot-host").clientWidth || 700) < 560, all = [
      { n: "영업이익", s: "영업|이익", v: LT.op, total: 1 }, { n: "받을 돈에|묶임", s: "받을|돈", v: -D.ltm.line }, { n: "세금", s: "세금", v: -LT.tax }, { n: "감가상각·|재고 등", s: "그|밖", v: etc }, { n: "발표되는|영업현금", s: "영업|현금", v: LT.ocf, total: 1 },
      { n: "이자", s: "이자", v: -LT.int }, { n: "설비와|렌탈 제품", s: "설비", v: -LT.capex }, { n: "리스 상환", s: "리스", v: -LT.lease }, { n: "배당과|자사주", s: "배당", v: -LT.ret }, { n: "밖에서|메운 돈", s: "메운|돈", v: LT.left, total: 1 }];
    /* 휴대폰에서는 숫자가 겹치지 않게 세금·그 밖, 설비·리스를 합쳐 여덟 칸으로 그린다 */
    const few = [all[0], all[1], { n: "세금과|그 밖", v: all[2].v + all[3].v }, all[4], all[5], { n: "설비와|리스", v: all[6].v + all[7].v }, all[8], all[9]];
    V.waterfall("f-cash12", 340, "최근 12개월 영업이익에서 밖에서 메운 돈까지", nar ? few : all, { y0: -10000, y1: 11000, fy: (v) => minus(v), ft: m0, fd: (v) => sg(v), bad: (v) => v < 0 });
  }
  function cashTable() {
    const line = (n, f, b) => row([n].concat(CA.map((c) => (b ? neg(f(c)) : m0(f(c))))));
    table("t-cash", ["억원{{cash12}}"].concat(CA.map((c) => c.l)), [line("발표되는 영업현금", (c) => c.ocf, 1), line("낸 이자", (c) => -c.int), line("이자까지 낸 현금", (c) => c.own, 1), line("설비·렌탈 제품을 산 돈", (c) => -c.capex), line("리스 상환", (c) => -c.lease), line("배당과 자사주", (c) => -c.ret), line("남은 돈(빼기면 밖에서 메운 돈)", (c) => c.left, 1), row(["영업이익 100원당 낸 이자"].concat(CA.map((c) => (c.int / c.op * 100).toFixed(1) + "원")))]);
  }

  /* ---------- 해외 자금 ---------- */
  const MIX = C.fundMix(), LS = C.loanSum(), CUR = [["달러", "mark-muted", "ink"], ["링깃", "input"], ["바트", "pos"]], WHO = [["자기 돈", "pos"], ["현지 은행", "input"], ["본사 외상", "accent"], ["그 밖(미지급금·리스 등)", "mark-muted", "ink"]];
  function drawFunds() {
    stack("f-who", "해외 법인 자산 100원을 댄 곳", MIX.map((m) => ({ n: m.n, s: "자산 " + n0(m.a) + "억", v: [m.eq, m.bank, m.hq, m.etc] })), WHO, { pct: 1, l: 130 });
    const L = D.loans; stack("f-cur", "해외 법인이 현지 은행에서 빌린 돈의 통화", [{ n: "2025년 말", v: [LS.usd0, L[0].v[0], L[1].v[0]] }, { n: "2026년 9월 말", v: [L[2].v[1], L[0].v[1], L[1].v[1]] }], CUR, { l: 120 });
  }
  function fundTable() {
    table("t-loan", ["법인[[qLoan]][[y25]]", { t: "빌린 돈", l: 0 }, "2025년 말", "2026년 9월 말", { t: "금리를 정하는 법", l: 1 }, { t: "만기", l: 1 }], D.loans.map((l) => "<tr><th scope=\"row\">" + l.n + "</th><td>" + l.at + "</td><td>" + n0(l.v[0] + l.usd0) + "</td><td><b>" + n0(l.v[1]) + "</b></td><td class=\"l\">" + l.base + " + " + l.spread + "%p</td><td class=\"l\">" + l.due + "</td></tr>"));
  }

  /* ---------- 3년 현금 ---------- */
  const SF = { r: 4.5, g: 10, p: "base" }, rn = () => (SF.r === 4.5 ? 0.04508 : SF.r / 100), opt = () => Object.assign({}, SF.p === "pkg" ? C.PKG : {}, { g: SF.g / 100 });
  const sums = (P) => ({ int: sum(P.map((q) => q.int)), need: sum(P.map((q) => q.need)), ret: sum(P.map((q) => q.ret)) });
  function drawFcf() {
    const P = C.cashPath(opt(), rn()), act = LT.ocf - LT.capex - LT.lease, G = [{ n: "최근 12개월", s: "지금(실제)", f: act, i: LT.int, r: LT.ret, z: -LT.left }].concat(P.map((q) => ({ n: q.t + "년 뒤", s: q.t + "년 뒤", f: q.fcf, i: q.int, r: q.ret, z: q.need })));
    const up = Math.max.apply(null, G.map((g) => Math.max(0, -g.f) + g.i + g.r)), dn = Math.max.apply(null, G.map((g) => Math.max(0, g.f))), H = 350, pad = { l: 58, r: 10, t: 24, b: 34 }, y1 = Math.max(10000, Math.ceil(up / 2000) * 2000), y0 = dn ? -Math.ceil(dn / 2000) * 2000 : 0, fr = V.frame("f-fcf", H, "해마다 밖에서 메워야 할 돈", pad, y0, y1, (v) => minus(v), 5), bw = (fr.W - pad.l - pad.r) / 4, w = Math.min(96, bw * 0.56);
    G.forEach((g, i) => {
      const x = pad.l + bw * (i + 0.5) - w / 2; let y = 0;
      [[Math.max(0, -g.f), "mark-muted", "ink"], [g.i, "neg", "surface"], [g.r, "input", "surface"]].forEach((k) => { if (k[0] <= 0) return; const h = fr.Y(y) - fr.Y(y + k[0]); S("rect", { x: x, y: fr.Y(y + k[0]), width: w, height: Math.max(1, h - 1), style: "fill: var(--" + k[1] + ")" + (i ? "" : "; opacity: .75"), rx: 2 }, fr.svg); if (h > 18) T(fr.svg, x + w / 2, fr.Y(y + k[0] / 2) + 5, n0(k[0]), { "text-anchor": "middle", style: "fill: var(--" + k[2] + "); font-weight: 600" }); y += k[0]; });
      if (g.f > 0) { S("rect", { x: x, y: fr.Y(0), width: w, height: fr.Y(-g.f) - fr.Y(0), style: "fill: var(--pos)", rx: 2 }, fr.svg); }
      T(fr.svg, x + w / 2, fr.Y(y) - 8, (g.z > 0 ? "빚 +" : "빚 −") + n0(Math.abs(g.z)), { "text-anchor": "middle", style: HALO + "fill: var(--ink); font-weight: 700; font-size: 14px" });
      T(fr.svg, x + w / 2, H - 12, g.s, { "text-anchor": "middle" });
      V.hit(fr, pad.l + bw * i, bw, H - pad.b, () => ({ title: g.n, rows: [[g.f < 0 ? "장사와 투자에서 모자란 돈" : "장사와 투자에서 남은 돈", n0(Math.abs(g.f)) + "억"], ["이자", n0(g.i) + "억"], ["배당과 자사주", n0(g.r) + "억"], ["늘어나는 빚", sg(g.z) + "억"]] }));
    });
    const s = sums(P), last = P[2], a = C.selfGrowth("own", SF.p === "pkg" ? C.PKG : {}, rn()), b = C.selfGrowth("need", SF.p === "pkg" ? C.PKG : {}, rn()), gp = (v) => (v == null ? "범위 밖" : sg(v * 100, 1) + "%");
    $("fcf-read").innerHTML = [[n0(s.int) + "억", "3년 동안 낼 이자", "최근 12개월에는 " + n0(LT.int) + "억을 냈습니다"], [m0(last.own) + "억", "3년째, 이자까지 낸 현금", "0보다 작으면 이자도 빌려서 내는 것입니다"], [sg(s.need) + "억", "3년 동안 늘어나는 빚", "그 가운데 배당과 자사주가 " + n0(s.ret) + "억"], [gp(a), "이자까지 스스로 낼 수 있는 판매 증가율", "배당과 자사주까지 내려면 " + gp(b)]].map((q) => "<div><b>" + q[0] + "</b><span>" + q[1] + ". " + q[2] + "</span></div>").join("");
    $("v-fr").textContent = SF.r.toFixed(1) + "%"; $("v-fg").textContent = SF.g + "%"; document.querySelectorAll("#fcf-pre button").forEach((e) => e.setAttribute("aria-pressed", String(e.dataset.p === SF.p)));
  }
  $("s-fr").addEventListener("input", (e) => { SF.r = +e.target.value; drawFcf(); }); $("s-fg").addEventListener("input", (e) => { SF.g = +e.target.value; drawFcf(); });
  document.querySelectorAll("#fcf-pre button").forEach((b) => b.addEventListener("click", () => { SF.p = b.dataset.p; drawFcf(); }));
  function fcfTable() {
    const R = [["지금대로, 금리 4.5%", {}, null], ["지금대로, 금리 5.5%", {}, 0.05508], ["판매를 늘리지 않음", { g: 0 }, null], ["권고 셋을 함께", C.PKG, null], ["권고 셋, 금리 5.5%", C.PKG, 0.05508]];
    table("t-fcf", ["조건{{fcf}}", "3년 이자 합", "1년째 이자까지 낸 현금", "2년째", "3년째", "3년 동안 늘어나는 빚"], R.map((r) => { const P = C.cashPath(r[1], r[2]), s = sums(P); return row([r[0], n0(s.int)].concat(P.map((q) => neg(q.own)), ["<b>" + sg(s.need) + "</b>"])); }));
  }

  /* ---------- 무엇이, 어디서, 누구를 통해 ---------- */
  const GM = C.gmSplit(), GP = C.growthParts();
  function drawMix() {
    V.hbars("f-grow", "1~9월에 늘어난 매출이 나온 곳", GP.rows.map((r) => ({ n: r[0], v: r[1], c: r[2] === "fx" ? "var(--mark-muted)" : "var(--accent)", t: "+" + n0(r[1]) + "억", t2: (r[1] / GP.total * 100).toFixed(0) + "%", tip: { title: r[0], rows: [["늘어난 매출", n0(r[1]) + "억"], ["전체 증가액에서", (r[1] / GP.total * 100).toFixed(1) + "%"]] } })), { x0: 0, x1: 2000, l: 170, r: 130, rn: 110, rh: 40 });
    V.hbars("f-gm", "총이익률 변화에 기여한 정도", GM.rows.map((r) => ({ n: r.n, s: "매출의 " + pc(r.w[1], 0), v: (r.mix + r.rate) * 100, c: r.mix + r.rate < 0 ? "var(--neg)" : "var(--pos)", t: sg((r.mix + r.rate) * 100, 2) + "%p", tip: { title: r.n, rows: [["이익률 변화의 몫", sg(r.rate * 100, 2) + "%p"], ["비중 변화의 몫", sg(r.mix * 100, 2) + "%p"]] } })), { x0: -0.72, x1: 0.2, zero: 0, l: 190, r: 80, rn: 74, rh: 46 });
    const c = D.ch, H = [["렌탈", c.rent], ["관리만 받는 고객(멤버십)", c.member], ["바로 판매(일시불)", c.once]];
    V.hbars("f-ch", "본사 국내 매출의 1년 새 변화", H.map((h) => { const g = (h[1][1] / h[1][0] - 1) * 100; return { n: h[0], s: n0(h[1][0]) + "억 → " + n0(h[1][1]) + "억", v: g, c: g < 0 ? "var(--neg)" : "var(--accent)", t: sg(g, 1) + "%" }; }), { x0: -40, x1: 90, zero: 0, l: 230, r: 70, rn: 64, rh: 46 });
  }
  function mixTables() {
    table("t-kind", ["1~9월[[qRev]]{{gm}}", "매출 2025년", "매출 2026년", "증가율", "총이익률 2025년", "총이익률 2026년"], D.kind.map((k, i) => row([k.n, n0(k.rev[0]), "<b>" + n0(k.rev[1]) + "</b>", sg((k.rev[1] / k.rev[0] - 1) * 100, 1) + "%", pc(GM.rows[i].g[0]), "<b>" + pc(GM.rows[i].g[1]) + "</b>"])).concat([row(["합계", n0(sum(D.kind.map((k) => k.rev[0]))), "<b>" + n0(sum(D.kind.map((k) => k.rev[1]))) + "</b>", "+13.8%", pc(GM.from), "<b>" + pc(GM.to) + "</b>"])]));
    const man = (v) => (v / 1e4).toFixed(1);
    table("t-prod", ["제품[[qRaw]][[qPrice]][[y25]]", "2024년 생산(만 대)", "2025년", "2026년 1~9월", "1년 속도로 보면", "가동률", "일시불 평균 단가(만원) 2025년", "2026년 1~9월"], D.prod.map((p) => row([p.n, man(p.q[0]), man(p.q[1]), man(p.q[2]), sg((p.q[2] / 0.75 / p.q[1] - 1) * 100, 0) + "%", "<b" + (p.use > 90 ? ' class="neg"' : "") + ">" + p.use.toFixed(1) + "%</b>", p.p ? p.p[1].toFixed(1) : "–", p.p ? p.p[2].toFixed(1) : "–"])));
    const s = D.subs, L = { "말레이시아": C.local("my").nine.loc, "태국": C.local("th").nine.loc };
    table("t-cty", ["1~9월, 억원[[qSeg]][[qSub]]{{cty}}{{grow}}", "매출", "원화 증가율", "현지 돈 증가율", "순손익", "1년 전", "자기 돈 100원당 순이익(1년 속도)", "매출 100원에 필요한 자산"], s.map((x) => row([x.n, n0(x.rev), sg((x.rev / x.rev0 - 1) * 100, 1) + "%", L[x.n] == null ? "계산하지 않음" : "<b>" + sg(L[x.n] * 100, 1) + "%</b>", neg(x.ni), m0(x.ni0), x.eq < 100 || x.ni < 0 ? "–" : (x.ni / 0.75 / x.eq * 100).toFixed(0) + "원", (x.a / (x.rev / 0.75) * 100).toFixed(0) + "원"])));
    const g = D.get, t = [0, 1].map((i) => g.fee[i] + g.ad[i] + g.promo[i]), rv = [36881.9, 41980.5], li = (n, a) => row([n, n0(a[0]), n0(a[1]), sg((a[1] / a[0] - 1) * 100, 1) + "%", (a[0] / rv[0] * 100).toFixed(1) + "원", "<b>" + (a[1] / rv[1] * 100).toFixed(1) + "원</b>"]);
    table("t-get", ["1~9월, 억원[[qSga]]{{chan}}", "2025년", "2026년", "증가율", "매출 100원당 2025년", "2026년"], [li("판매수수료(방문판매 인력)", g.fee), li("광고비", g.ad), li("판매촉진비", g.promo), li("합계", t)]);
  }

  /* ---------- 다섯 회사와 침대 ---------- */
  const FV = C.fivePer();
  function drawFive() {
    const id = "f-five", host = $(id).querySelector(".plot-host"), nar = (host.clientWidth || 700) < 600, rh = nar ? 78 : 60, l = nar ? 0 : 190, H = rh * FV.length + 8, fr = F.plotFrame($(id), H, "매출 100원당 이익과 현금"), W = fr.W, tip = F.makeTip(fr.plot), lab = 52, X = (v) => l + lab + (v + 8) / 28 * (W - l - lab * 2);
    S("line", { x1: X(0), x2: X(0), y1: 0, y2: H, stroke: F.css("--ink-2"), "stroke-width": 1.2 }, fr.svg);
    FV.forEach((r, i) => {
      const y0 = rh * i + (nar ? 28 : 8), t = T(fr.svg, nar ? 0 : l - 12, nar ? y0 - 10 : y0 + 15, r.n, { "text-anchor": nar ? "start" : "end", style: "fill: var(--ink); font-weight: 600; font-size: 14px" });
      if (!nar) T(fr.svg, l - 12, y0 + 32, r.s, { "text-anchor": "end", style: "fill: var(--muted); font-size: 12px" });
      [[r.op * 100, "mark-muted", 0], [r.own * 100, r.own < 0 ? "neg" : "pos", 20]].forEach((k) => { S("rect", { x: Math.min(X(0), X(k[0])), y: y0 + k[2], width: Math.max(1.5, Math.abs(X(k[0]) - X(0))), height: 18, rx: 2, style: "fill: var(--" + k[1] + ")", class: "rv-bar-x" }, fr.svg); T(fr.svg, X(k[0]) + (k[0] < 0 ? -7 : 7), y0 + k[2] + 14, minus(k[0], 1) + "원", { "text-anchor": k[0] < 0 ? "end" : "start", style: HALO + "fill: var(--ink); font-weight: " + (k[2] ? 700 : 400) + "; font-size: 13px" }); });
      F.wireHit(S("rect", { class: "hit", x: 0, y: rh * i, width: W, height: rh }, fr.svg), fr.plot, tip, () => ({ title: r.n + " 2026년 1~9월", rows: [["매출 100원당 영업이익", minus(r.op * 100, 1) + "원"], ["이자까지 낸 현금", minus(r.own * 100, 1) + "원"], ["매출 증가율", sg(r.g * 100, 1) + "%"]] }));
    });
    V.hbars("f-bed", "2025년 침대 매출", D.beds.map((b, i) => ({ n: b[0], v: b[1], c: i ? "var(--mark-muted)" : "var(--accent)", t: n0(b[1]) + "억", t2: b[2] })), { x0: 0, x1: 4000, l: 150, r: 240, rn: 10, t2s: 1, rh: 42 });
  }
  function fiveTable() {
    table("t-five", ["매출 100원에서(2026년 1~9월){{five}}", "만드는 값", "팔고 관리하는 비용", "영업이익", "이자까지 낸 현금", "매출 증가율"], FV.map((r) => row([r.n + ({ "코웨이": "[[qPl]][[qCf]]", "쿠쿠홈시스": "[[ck]]", "SK인텔릭스": "[[sk]]", "바디프랜드": "[[bf]]", "에이스침대": "[[ace]]" }[r.n] || ""), ((1 - r.gm) * 100).toFixed(1) + "원", (r.sga * 100).toFixed(1) + "원", neg(r.op * 100, (v) => minus(v, 1) + "원"), neg(r.own * 100, (v) => minus(v, 1) + "원"), sg(r.g * 100, 1) + "%"])));
  }

  /* ---------- 재무제표 한 줄씩 ---------- */
  function drawBs() {
    const m = FS.mix, ys = ["2023년 말", "2026년 9월 말"], A = [["고객에게 받을 돈", "accent"], ["공장·렌탈 제품·건물", "input"], ["현금·재고 등 나머지", "mark-muted", "ink"]], B = [["빌린 돈", "neg"], ["자기 돈", "pos"], ["그 밖의 갚을 돈", "mark-muted", "ink"]];
    stack("f-as", "자산의 구성", ys.map((y, i) => ({ n: y, s: V.jo(m.total[i]), v: [m.rec[i], m.tan[i], m.total[i] - m.rec[i] - m.tan[i]] })), A, { pct: 1, l: 130 });
    stack("f-li", "자금의 구성", ys.map((y, i) => ({ n: y, s: V.jo(m.total[i]), v: [m.debt[i], m.eq[i], m.total[i] - m.debt[i] - m.eq[i]] })), B, { pct: 1, l: 130 });
  }
  function fsTables() {
    const nm = (r) => r[0] + "<small>" + r[1] + "</small>", v = (x) => (x == null ? "–" : m0(x)), ch = (a, b) => (a < 0 && b < 0 ? sg((b / a - 1) * 100) + "%" : a * b < 0 ? "부호 바뀜" : sg((b / a - 1) * 100).replace(/^[−-]0$/, "0") + "%"), body = (r, c, a, b, t) => '<tr><th scope="row">' + nm(r) + "</th>" + c.map((x) => "<td>" + v(x) + "</td>").join("") + "<td><b>" + ch(a, b) + '</b></td><td class="l">' + t[0] + '</td><td class="l">' + t[1] + "</td></tr>", hd = (c) => ["항목(공시 이름)"].concat(c, ["변화", { t: "무슨 뜻인가{{fsx}}", l: 1 }, { t: "다음에 볼 것", l: 1 }]);
    table("t-bs", hd(["2023년 말", "2025년 말", "2026년 9월 말"]), FS.bs.map((r) => body(r, r.slice(2, 5), r[3], r[4], r.slice(5))));
    table("t-pl", hd(["2025년 1~9월", "2026년 1~9월"]), FS.pl.map((r) => body(r, r.slice(2, 4), r[2], r[3], r.slice(4))));
    table("t-cf", hd(["2025년 1~9월", "2026년 1~9월"]), FS.cf.map((r) => body(r, r.slice(2, 4), r[2], r[3], r.slice(4))));
  }

  /* ---------- 새 영업이익 ---------- */
  const Q = I.quarters(), q3 = Q[Q.length - 1], P9 = I.DATA.p["9M26"], P8 = I.DATA.p["9M25"], LI = I.ltm(), RC = I.recheck();
  function draw18() {
    const it = (g) => sum(I.DATA.items.filter((x) => x.g === g).map((x) => x.v));
    V.waterfall("f-1118", 290, "2026년 3분기 영업이익, 지금 기준에서 새 기준으로", [{ n: "지금 기준|영업이익", s: "지금|기준", v: q3.old, total: 1 }, { n: "환율 손실", s: "환율", v: it("fx") }, { n: "손상·처분|잡손익", s: "그 밖", v: it("etc") }, { n: "새 기준|영업이익", s: "새|기준", v: q3.now, total: 1 }], { y0: 0, y1: 3000, fy: n0, ft: n0, fd: (v) => sg(v), bad: (v) => v < 0 });
  }
  function t18() {
    const f9 = I.withFinancing("9M26", 1), f8 = I.withFinancing("9M25", 1), a = I.newOp(P9), b = I.newOp(P8), g = (x, y) => sg((x / y - 1) * 100, 1) + "%";
    table("t-1118", ["{{op18}}{{op18u}}", "지금 기준(공시)", "새 기준(추정)", "이자까지 영업으로 보면(추정)"], [row(["2026년 3분기 영업이익", n0(q3.old) + "억", "<b class=\"neg\">" + n0(q3.now) + "억</b>", "계산하지 않음"]), row(["1~9월 영업이익", n0(P9.op) + "억", "<b>" + n0(a) + "억</b>", n0(f9) + "억"]), row(["1~9월 증가율", g(P9.op, P8.op), "<b>" + g(a, b) + "</b>", g(f9, f8)]), row(["1~9월 증가율, 달러 빚의 환율 이익을 빼면", g(P9.op, P8.op), "<b>" + sg(RC.growth[1] * 100, 1) + "%</b>", "계산하지 않음"]), row(["1~9월 영업현금", m0(D.cf["9M26"].ocf) + "억", m0(D.cf["9M26"].ocf) + "억", "<b class=\"neg\">" + m0(D.cf["9M26"].ocf - (D.cf["9M26"].int - P9.lease)) + "억</b>"]), row(["빚 배율(최근 1년)", x2(LI.r[0]), "<b>" + x2(LI.r[1]) + "</b>", x2(LI.r[2])])]);
  }

  function drawAll() { drawCash12(); drawFunds(); drawFcf(); drawMix(); drawFive(); drawBs(); draw18(); }
  cashTable(); fundTable(); fcfTable(); mixTables(); fiveTable(); fsTables(); t18(); drawAll(); F.onRedraw(drawAll);
})();
