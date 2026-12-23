/* 메모리 사이클 시나리오 가치평가 v2 화면(tools/mem-scenario.html). 계산은 assets/engines/memscen.js */
(function () {
  "use strict";
  const F = window.Fin, M = window.MemScen, $ = F.$, el = F.el, c = (n) => F.css(n), NS = "http://www.w3.org/2000/svg";
  if (!M) return;
  const sv = (tag, a, p) => { const e = document.createElementNS(NS, tag); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const tx = (p, x, y, s, a) => { const e = sv("text", Object.assign({ x: x, y: y, fill: c("--ink-2"), "font-size": 11 }, a || {}), p); e.textContent = s; return e; };
  const lin = (d0, d1, r0, r1) => (v) => r0 + (v - d0) / (d1 - d0) * (r1 - r0);
  const won = (v) => Math.round(v).toLocaleString() + "원";
  const man = (v) => (v >= 1e4 ? (v / 1e4).toFixed(v >= 1e6 ? 0 : 1) + "만" : Math.round(v).toLocaleString()) + "원";
  const jo = (v) => Math.round(v).toLocaleString() + "조";
  const pc = (v, d) => (v >= 0 ? "+" : "") + (v * 100).toFixed(d == null ? 0 : d) + "%";
  const CO = ["skh", "sec"];
  let lv = M.CENTRAL.slice(), coPL = "skh", coTor = "skh", coMC = "skh", mc = null;
  (function () { const m = /lv=([1-5]{9})/.exec(location.hash); if (m) lv = m[1].split("").map((d) => +d - 1); })();

  /* ---------- 요약·출발점 ---------- */
  $("asof-px").textContent = "SK하이닉스 " + won(M.CO.skh.price) + " · 삼성전자 " + won(M.CO.sec.price);
  (function () {
    const r = M.CO, h = "<thead><tr><th scope='col'>항목</th><th scope='col'>SK하이닉스</th><th scope='col'>삼성전자</th><th scope='col'>근거</th></tr></thead><tbody>"
      + [["3Q26 매출 / 영업이익", jo(r.skh.q3.rev) + " / " + jo(r.skh.q3.op), "DS " + jo(r.sec.q3.rev) + " / " + jo(r.sec.q3.op), "실적 발표(하이닉스 D램 78.2조·낸드 26.0조)"],
        ["4Q26E 연환산 메모리 매출", jo(r.skh.exit.hbm + r.skh.exit.conv + r.skh.exit.nand), jo(r.sec.exit.hbm + r.sec.exit.conv + r.sec.exit.nand), "v2.5: 4Q26 컨센서스 매출(하이닉스 126~136조)·삼성 메모리 168조로 추정"],
        ["그중 HBM / 범용 D램 / 낸드", [r.skh.exit.hbm, r.skh.exit.conv, r.skh.exit.nand].map(jo).join(" / "), [r.sec.exit.hbm, r.sec.exit.conv, r.sec.exit.nand].map(jo).join(" / "), "제품 비중은 추정"],
        ["원가율(HBM / 범용 / 낸드)", [r.skh.costR.hbm, r.skh.costR.conv, r.skh.costR.nand].map((v) => Math.round(v * 100) + "%").join(" / "), [r.sec.costR.hbm, r.sec.costR.conv, r.sec.costR.nand].map((v) => Math.round(v * 100) + "%").join(" / "), "성과급 뒤 4Q26 영업이익률이 컨센서스(하이닉스 80%·삼성 메모리 79%)가 되게 맞춤(v2.5)"],
        ["HBM 비트 점유율(3Q26)", Math.round(r.skh.hbmShare0 * 100) + "%", Math.round(r.sec.hbmShare0 * 100) + "%", "추정: 삼성 'D램 점유율(2Q 38%)과 같은 HBM 점유율 달성'(3Q26 실적발표), 하이닉스 약 50%(서울경제)"],
        ["HBM 중 엔비디아 몫", Math.round(r.skh.nv * 100) + "%", Math.round(r.sec.nv * 100) + "%", "하이닉스 2026 HBM 출하의 약 3분의 2(ZDNet), 삼성은 약 65%가 엔비디아 밖(KB증권 추정)"],
        ["D램 웨이퍼 중 HBM", Math.round(r.skh.hbmW0 * 100) + "%", Math.round(r.sec.hbmW0 * 100) + "%", "업계 23%(TrendForce) × HBM 점유율 ÷ D램 점유율로 추정"],
        ["기준주가(2026.12.17 종가)", won(r.skh.price), won(r.sec.price), "한국거래소(KIS 시세)"],
        ["주식 수(십억 주)", r.skh.shares.toFixed(3), r.sec.shares.toFixed(3), "하이닉스는 40조 원 자사주 소각 후 추정, 삼성은 보통주+우선주"],
        ["2026E BPS", won(r.skh.bps0), won(r.sec.bps0), "메리츠증권(2026.11.6)"],
        ["자기자본비용(현행)", (r.skh.coe * 100).toFixed(1) + "%", (r.sec.coe * 100).toFixed(1) + "%", "국고채 10년 4.2% + 베타(1.47·1.22) × 한국 ERP 4.87%(Damodaran). 할인율 단계로 ±1.5%p"]]
        .map((q) => "<tr><th scope='row'>" + q[0] + "</th><td class='n'>" + q[1] + "</td><td class='n'>" + q[2] + "</td><td>" + q[3] + "</td></tr>").join("") + "</tbody>";
    $("start-tb").innerHTML = h;
  })();
  function takeaways() {
    const a = M.evaluate("skh", M.CENTRAL), b = M.evaluate("sec", M.CENTRAL), S = mc || M.simulate(20000, 7, true);
    const ia = M.implied("skh", M.CENTRAL), ib = M.implied("sec", M.CENTRAL), I = M.industry(M.CENTRAL);
    const mk = M.marketCheck(M.CENTRAL, M.CONS.mkt.y27[0][1]), g = M.PRESETS.find((p) => p.id === "glut"), ga = M.evaluate("skh", g.lv), gb = M.evaluate("sec", g.lv);
    const items = [
      ["중심 시나리오 적정주가: 하이닉스 " + man(a.value) + "(" + pc(a.upside) + "), 삼성 " + man(b.value) + "(" + pc(b.upside) + ")", "증권사 수급 표(2027 D램 수요 +" + Math.round(I[0].d.dram * 100) + "%·공급 +" + Math.round(I[0].s.dram * 100) + "%)와 TrendForce 계약가 경로를 그대로 넣은 값입니다. 2027년 영업이익 하이닉스 " + jo(a.years[0].op) + "·삼성 " + jo(b.years[0].op) + ", 범용 D램 값은 2027 " + I[0].price.conv.toFixed(2) + " → 2029 " + I[2].price.conv.toFixed(2) + "(4Q26 = 1). 낙관적인 쪽의 값입니다. WSTS의 2027 메모리 시장 전망에 맞춰 가격을 낮추면 하이닉스 " + man(mk.fit.skh.value) + ", 삼성 " + man(mk.fit.sec.value) + "입니다(모형 기초 검증)."],
      ["지금 주가는 중심 가격의 " + Math.round(ia * 100) + "%·" + Math.round(ib * 100) + "%를 전제한다", "주가를 설명하려면 메모리 값이 중심 경로의 " + Math.round(ia * 100) + "%(하이닉스)·" + Math.round(ib * 100) + "%(삼성)여야 합니다. '2028 공급 과잉' 시나리오(신규 팹 네 곳의 증설이 2028년에 한꺼번에 풀림)도 적정가가 하이닉스 " + pc(ga.upside) + "·삼성 " + pc(gb.upside) + "로 주가보다 높아, 주가는 그보다 깊은 하락을 전제합니다. 남은 차이는 수급·심리(선거 뒤 위험 회피, 엔비디아 사태, 수출통제 입법)로 따로 봅니다."],
      ["단기 주가는 외국인 수급이 먼저 움직였다", (window.MEM_FLOWS ? "59거래일 외국인 순매도 하이닉스 " + Math.abs(window.MEM_FLOWS["000660"].cumF).toFixed(0) + "조·삼성 " + Math.abs(window.MEM_FLOWS["005930"].cumF).toFixed(0) + "조 원, 일별 수익률 변동의 약 " + Math.round(window.MEM_FLOWS["000660"].r2 * 100) + "%가 같은 날 외국인 매매와 함께 움직였습니다. 회사 자사주 매입이 받아 주던 9월에는 버텼고, 그 매수가 줄자 같은 매도에 크게 빠졌습니다. " : "") + "상관을 넣은 분포에서 주가 이상일 확률은 하이닉스 " + Math.round(S.skh.above * 100) + "%, 삼성 " + Math.round(S.sec.above * 100) + "%(증설 확대·과잉 45% 가정)."],
      ["중심에 삼성 HBM 점유율 확대를 넣었다: 2027 하이닉스 " + Math.round(a.years[0].hbmShare * 100) + "%·삼성 " + Math.round(b.years[0].hbmShare * 100) + "%", "3Q26에 이미 하이닉스 약 50%·삼성 30% 후반이고, UBS는 2027 비트 기준 약 40:40, 번스타인은 삼성 46%·하이닉스 37%를 봅니다. 그래도 하이닉스 적정가는 거의 줄지 않습니다. 지금은 범용 D램이 웨이퍼당 더 벌기 때문에, HBM에 덜 쓰는 웨이퍼를 범용으로 돌리면 이익이 비슷하게 유지됩니다(UBS도 하이닉스가 범용에 생산능력을 더 배정했다고 봄). 네오클라우드 노출은 하이닉스 매출의 약 " + (M.CO.skh.exit.hbm / (M.CO.skh.exit.hbm + M.CO.skh.exit.conv + M.CO.skh.exit.nand) * M.CO.skh.nv * M.PARAMS.ncW * 100).toFixed(1) + "%로 작고, 더 큰 차이는 HBM 가격 민감도와 시장이 주는 할인(베타·외국인 매도)입니다."]
    ];
    /* 마이크론 FQ1-27 점검(assets/engines/memmicron.js가 있을 때만) */
    if (window.MemMicron) {
      const U = window.MemMicron, Hm = U.hbmTam(M), bo = U.overlays(M).find((r) => r.id === "both");
      items.splice(1, 0, ["마이크론 실적(12.17): 출발점과 맞고, HBM은 v2.5 중심보다 조금 더 밝게 본다", "D램 가격 +" + Math.round(U.MU.dram.px * 100) + "%와 다음 분기 매출 가이던스 +" + ((U.MU.guide.rev / U.MU.rev - 1) * 100).toFixed(1) + "%는 4Q26 출발점·2027 닻과 맞습니다. 마이크론은 2027년 업계 HBM 시장을 약 3배로 보는데 모형 중심은 " + Hm.center.mult.toFixed(2) + "배입니다. 이 차이와 낸드 부족 지속을 가격으로 덧씌우면 적정가는 하이닉스 " + pc(bo.skh.dv, 1) + "(" + man(bo.skh.value) + ")·삼성 " + pc(bo.sec.dv, 1) + "(" + man(bo.sec.value) + "). 파는 쪽의 전망이라 중심은 그대로 두었습니다."]);
    }
    const tk = $("tk"); tk.textContent = "";
    items.forEach((q) => { const d = el("div"); d.appendChild(el("b", { text: q[0] })); d.appendChild(el("p", { text: q[1] })); tk.appendChild(d); });
    /* 근거 대조 */
    const C2 = I, sa = M.evaluate("skh", M.CENTRAL), sb = M.evaluate("sec", M.CENTRAL);
    const rows = [
      ["2027 D램 비트 수요(전체)", pc(C2[0].d.dram), "KB +25% · 골드만삭스 +24% · iM +31%"],
      ["2027 D램 비트 공급(전체)", pc(C2[0].s.dram), "KB +18% · 골드만삭스 +23% · iM +24%"],
      ["2028 D램 비트 수요 / 공급", pc(C2[1].d.dram) + " / " + pc(C2[1].s.dram), "iM +29% / +29%. 모건스탠리는 공급이 더 크다고 봄"],
      ["2027 HBM 비트 공급", pc(C2[0].s.hbm), "TrendForce +50~60%"],
      ["2027 HBM 웨이퍼 비중", Math.round(C2[0].w * 1000) / 10 + "%", "TrendForce 23% → 약 30%, 삼성 '약 30%'"],
      ["2027 범용 D램 평균 가격(4Q26 = 1)", C2[0].price.conv.toFixed(2), "TrendForce 1Q27 +5~10%, 2Q +3~8%, 3Q·4Q +0~5% 누적 평균 약 1.14(닻)"],
      ["2027 영업이익 하이닉스 / 삼성", jo(sa.years[0].op) + " / " + jo(sb.years[0].op), "하이닉스 " + M.CONS.y27.skh.map((x) => x[0] + " " + x[1]).join("·") + " / 삼성 " + M.CONS.y27.sec.map((x) => x[0] + " " + x[1]).join("·") + "조(2026.12)"],
      ["2028 EPS / 2027 EPS 하이닉스 / 삼성", pc(sa.years[1].eps / sa.years[0].eps - 1) + " / " + pc(sb.years[1].eps / sb.years[0].eps - 1), "iM +17% / +19%"]
    ];
    $("ev-tb").innerHTML = "<thead><tr><th scope='col'>항목(중심 시나리오)</th><th scope='col'>모형</th><th scope='col'>근거</th></tr></thead><tbody>" + rows.map((q) => "<tr><th scope='row'>" + q[0] + "</th><td class='n'>" + q[1] + "</td><td>" + q[2] + "</td></tr>").join("") + "</tbody>";
  }

  /* ---------- 외국인 수급 ---------- */
  function drawFlows() {
    const FL = window.MEM_FLOWS; if (!FL || !$("f-flow")) return;
    const K = [["000660", "skh"], ["005930", "sec"]];
    $("fl-out").textContent = K.map((k) => { const x = FL[k[0]]; return x.name + ": 59거래일 주가 " + pc(x.move) + ", 외국인 누적 " + x.cumF.toFixed(1) + "조 원(보유율 " + x.holdFrom.toFixed(2) + "% → " + x.holdTo.toFixed(2) + "%). 일별 수익률의 " + Math.round(x.r2 * 100) + "%가 같은 날 외국인 순매수와 함께 움직였고(기관은 " + Math.round(x.r2Org * 100) + "%). 순매수 1조 원 차이가 같은 날 수익률 " + (x.beta * 100).toFixed(1) + "%p 차이와 함께 움직임"; }).join(". ") + ".";
    const host = $("f-flow"); host.textContent = "";
    const W = Math.max(300, Math.round(host.clientWidth || 680)), nar = W < 600, cw = nar ? W : W / 2, ch = 200, H = nar ? ch * 2 : ch;
    const s = sv("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": "두 회사의 외국인 누적 순매수와 주가 지수 59거래일" }, host);
    K.forEach((k, j) => {
      const x = FL[k[0]], S = x.series, ox = nar ? 0 : j * cw, oy = nar ? j * ch : 0, l = ox + 36, r2 = ox + cw - 34, top = oy + 24, bot = oy + ch - 22;
      let c0 = 0, p = 100; const cum = S.map((q) => (c0 += q[2])), px = S.map((q) => (p *= 1 + q[1]));
      const mnC = Math.min(0, Math.min.apply(null, cum)), xs = lin(0, S.length - 1, l, r2), yc = lin(mnC, 0, bot, top), yp = lin(Math.min.apply(null, px) * 0.95, Math.max(100, Math.max.apply(null, px)) * 1.03, bot, top);
      tx(s, l - 30, oy + 13, x.name, { "font-size": 12, "font-weight": 700, fill: c("--ink") });
      cum.forEach((v, i) => sv("rect", { x: xs(i) - 1.6, y: yc(0), width: 3.2, height: Math.max(0.5, yc(v) - yc(0)), fill: c("--neg"), opacity: 0.45 }, s));
      sv("polyline", { points: px.map((v, i) => xs(i).toFixed(1) + "," + yp(v).toFixed(1)).join(" "), fill: "none", stroke: c("--input"), "stroke-width": 2 }, s);
      tx(s, l - 4, yc(mnC) + 4, mnC.toFixed(0) + "조", { "text-anchor": "end", "font-size": 10, fill: c("--neg"), class: "n" });
      tx(s, r2 + 4, yp(px[px.length - 1]) + 4, Math.round(px[px.length - 1]), { "font-size": 10, fill: c("--input"), "font-weight": 700, class: "n" });
      [0, Math.floor(S.length / 2), S.length - 1].forEach((i) => tx(s, xs(i), bot + 15, S[i][0].slice(4, 6) + "." + S[i][0].slice(6), { "text-anchor": "middle", "font-size": 10, fill: c("--muted"), class: "n" }));
    });
    let h = "<thead><tr><th scope='col'>회사·월</th><th scope='col'>외국인</th><th scope='col'>기관</th><th scope='col'>개인</th><th scope='col'>기타(자사주 매입 등)</th><th scope='col'>주가</th></tr></thead><tbody>";
    K.forEach((k) => FL[k[0]].month.forEach((m) => { h += "<tr><th scope='row'>" + FL[k[0]].name + " " + +m[0].slice(4) + "월</th>" + [m[1], m[2], m[3], m[4]].map((v) => "<td class='n'>" + (v >= 0 ? "+" : "") + v.toFixed(1) + "조</td>").join("") + "<td class='n'><b>" + pc(m[5], 1) + "</b></td></tr>"; }));
    $("fl-tb").innerHTML = h + "</tbody>";
    $("fl-note").textContent = "기타 = −(외국인 + 기관 + 개인)으로, 회사의 자사주 매입과 기타법인이 들어갑니다. 하이닉스는 9월 외국인이 11.6조 원을 팔았는데도 기타가 21.9조 원을 사들여 주가가 올랐고(8월 결의 40조 원 자사주 매입 집행 구간), 기타 매수가 9.7조·7.0조로 줄어든 10~11월에는 비슷한 외국인 매도에 −20%·−27%였습니다. 삼성도 기타 매수가 10.3조 → 1.3조 → 0조로 줄며 하락 폭이 커졌습니다. 외국인 지분율은 삼성 45.8%(2009년 이후 최저), 하이닉스 49%대입니다(11.17 하이닉스 보유율이 1.5%p 뛴 것은 자사주 소각으로 주식 수가 줄어든 효과로 보입니다).";
  }
  function drawCmp() {
    if (!$("cmp-tb")) return;
    const a = M.evaluate("skh", M.CENTRAL), b = M.evaluate("sec", M.CENTRAL), FL = window.MEM_FLOWS || {};
    const sh = (k) => (FL[k] ? FL[k].cumF : null);
    const rows = [
      ["지금 주가 ÷ 중심 2027 EPS", (M.CO.skh.price / a.years[0].eps).toFixed(2) + "배", (M.CO.sec.price / b.years[0].eps).toFixed(2) + "배", "시장이 하이닉스 이익에 더 낮은 배수를 주고 있음"],
      ["적정가 ÷ 중심 2027 EPS", (a.value / a.years[0].eps).toFixed(2) + "배", (b.value / b.years[0].eps).toFixed(2) + "배", "모형은 오히려 삼성에 더 높은 배수(낮은 할인율)를 줌"],
      ["자기자본비용(베타)", (a.coe * 100).toFixed(1) + "% (1.47)", (b.coe * 100).toFixed(1) + "% (1.22)", "하이닉스 변동성 75% vs 삼성 60%(3년)"],
      ["메모리 매출 중 HBM(4Q26E)", Math.round(M.CO.skh.exit.hbm / (M.CO.skh.exit.hbm + M.CO.skh.exit.conv + M.CO.skh.exit.nand) * 100) + "%", Math.round(M.CO.sec.exit.hbm / (M.CO.sec.exit.hbm + M.CO.sec.exit.conv + M.CO.sec.exit.nand) * 100) + "%", "HBM은 연 계약이라 2028년 범용 가격 하락에 덜 흔들림"],
      ["메모리 외 사업", "없음", "모바일·가전·파운드리·디스플레이", "삼성은 메모리 호황의 몫이 희석되고, 하강기엔 완충"],
      ["59거래일 외국인 순매도(시가총액 대비)", sh("000660") != null ? sh("000660").toFixed(1) + "조 (" + (sh("000660") * 1e12 / (M.CO.skh.price * 706.8e6) * 100).toFixed(1) + "%)" : "–", sh("005930") != null ? sh("005930").toFixed(1) + "조 (" + (sh("005930") * 1e12 / (M.CO.sec.price * 6649e6) * 100).toFixed(1) + "%)" : "–", "매도 압력이 하이닉스에 몰림"]
    ];
    $("cmp-tb").innerHTML = "<thead><tr><th scope='col'>항목</th><th scope='col'>SK하이닉스</th><th scope='col'>삼성전자</th><th scope='col'>뜻</th></tr></thead><tbody>" + rows.map((q) => "<tr><th scope='row'>" + q[0] + "</th><td class='n'>" + q[1] + "</td><td class='n'>" + q[2] + "</td><td>" + q[3] + "</td></tr>").join("") + "</tbody>";
  }

  /* 엔비디아·네오클라우드 노출: 매출 구성, 고객 구성 보정, 가격 민감도 */
  function drawExp() {
    if (!$("exp-tb")) return;
    const C = M.CENTRAL, P = M.PARAMS, bust = M.PRESETS.find((p) => p.id === "bust").lv, nv = M.PRESETS.find((p) => p.id === "nvda").lv;
    const tot = (k) => M.CO[k].exit.hbm + M.CO[k].exit.conv + M.CO[k].exit.nand, hb = (k) => M.CO[k].exit.hbm / tot(k);
    const scaled = (p, m) => M.industry(C).map((y) => Object.assign({}, y, { price: Object.assign({}, y.price, { [p]: y.price[p] * m }) }));
    const sens = (k, p) => M.evaluate(k, C, { ind: scaled(p, 0.8) }).value / M.evaluate(k, C).value - 1;
    const mixV = (k, L) => { const k0 = P.ncK; P.ncK = 1; const a = M.evaluate(k, L).value; P.ncK = k0; return M.evaluate(k, L).value / a - 1; };
    const step = (k, rho) => { const r0 = P.realloc; P.realloc = rho; const l = C.slice(), b = M.evaluate(k, C).value; l[M.IDX.hbm] = 1; const v = M.evaluate(k, l).value / b - 1; P.realloc = r0; return v; };
    const mx = M.custMix(bust)[1];
    const pz = (v) => (Math.abs(v) < 0.0005 ? "0%" : pc(v, 1));
    const rows = [
      ["메모리 매출 중 HBM(4Q26E)", Math.round(hb("skh") * 100) + "%", Math.round(hb("sec") * 100) + "%", "출발점 표의 제품별 매출"],
      ["→ 엔비디아용 HBM(매출 대비)", (hb("skh") * M.CO.skh.nv * 100).toFixed(1) + "%", (hb("sec") * M.CO.sec.nv * 100).toFixed(1) + "%", "하이닉스 최대 고객(엔비디아 추정) 1~9월 매출 비중 14.79%(3분기보고서)와 비슷"],
      ["→ 그중 네오클라우드 몫", (hb("skh") * M.CO.skh.nv * P.ncW * 100).toFixed(1) + "%", (hb("sec") * M.CO.sec.nv * P.ncW * 100).toFixed(1) + "%", "엔비디아 수요의 " + Math.round(P.ncW * 100) + "%(네오클라우드 = AI 인프라의 약 8%, 삼성 김용관 사장 2026.11.18)"],
      ["'AI 투자 급랭' 2028 HBM 점유율 보정", "×" + mx.skh.toFixed(3), "×" + mx.sec.toFixed(3), "업계 HBM 수요 " + pc(mx.D) + " 중 엔비디아 " + pc(mx.DN) + "·나머지 " + pc(mx.DO) + "(네오클라우드가 빅테크의 " + P.ncK + "배로 줄어든다고 가정)"],
      ["이 보정이 적정가에 주는 영향(AI 급랭 / 엔비디아 충격)", pz(mixV("skh", bust)) + " / " + pz(mixV("skh", nv)), pz(mixV("sec", bust)) + " / " + pz(mixV("sec", nv)), "작음: 잃은 HBM 물량의 웨이퍼 일부가 범용 D램으로 가고, 수요 감소의 대부분은 두 회사 공통 가격 하락으로 옴"],
      ["HBM 가격 −20%일 때 적정가", pc(sens("skh", "hbm"), 1), pc(sens("sec", "hbm"), 1), "엔비디아 사양 축소(루빈 대역폭 −13~26%, 8단 HBM4E 검토, TrendForce)가 HBM 값에 오면 하이닉스가 더 맞음"],
      ["범용 D램 가격 −20%일 때 적정가", pc(sens("skh", "conv"), 1), pc(sens("sec", "conv"), 1), "두 회사 모두 범용 D램 값이 HBM보다 두 배 넘게 중요"],
      ["HBM 점유율 1단계 하이닉스 쪽(웨이퍼 전환 0% / 50% / 100%)", [0, 0.5, 1].map((r) => pz(step("skh", r))).join(" / "), [0, 0.5, 1].map((r) => pz(step("sec", r))).join(" / "), "지금은 범용 D램이 웨이퍼당 더 벌어서, 전환이 되면 점유율의 값이 거의 사라짐"]
    ];
    $("exp-tb").innerHTML = "<thead><tr><th scope='col'>항목(중심 시나리오 기준)</th><th scope='col'>SK하이닉스</th><th scope='col'>삼성전자</th><th scope='col'>뜻</th></tr></thead><tbody>" + rows.map((q) => "<tr><th scope='row'>" + q[0] + "</th><td class='n'>" + q[1] + "</td><td class='n'>" + q[2] + "</td><td>" + q[3] + "</td></tr>").join("") + "</tbody>";
  }

  /* ---------- 시나리오 고르기 ---------- */
  (function () {
    const h = $("presets");
    M.PRESETS.forEach((p) => { const b = el("button", { type: "button", "data-p": p.id, title: p.note }); b.appendChild(el("b", { text: p.name })); b.appendChild(el("small", { text: M.code(p.lv) })); b.addEventListener("click", () => { lv = p.lv.slice(); update(); }); h.appendChild(b); });
    const V = $("vars");
    M.VARS.forEach((v, i) => {
      const box = el("div", { class: "var" }), head = el("div", { class: "vh" });
      head.appendChild(el("b", { text: (i + 1) + ". " + v.name })); head.appendChild(el("span", { class: "muted", text: v.what })); box.appendChild(head);
      const g = el("div", { class: "lv", role: "group", "aria-label": v.name });
      v.levels.forEach((L, k) => { const b = el("button", { type: "button", "data-i": i, "data-k": k, "aria-pressed": "false" }); b.appendChild(el("span", { class: "n", text: String(k + 1) })); b.appendChild(el("span", { text: L.tag })); b.addEventListener("click", () => { lv[i] = k; update(); }); g.appendChild(b); });
      box.appendChild(g); box.appendChild(el("p", { class: "vnote", id: "vn-" + i })); V.appendChild(box);
    });
    ["pl-co", "tor-co", "mc-co"].forEach((id) => { const s = $(id); CO.forEach((k) => { const b = el("button", { type: "button", "data-co": k, text: M.CO[k].name }); b.addEventListener("click", () => { if (id === "pl-co") coPL = k; else if (id === "tor-co") coTor = k; else coMC = k; update(true); }); s.appendChild(b); }); });
    $("mc-corr").addEventListener("change", () => { mc = null; drawMC(); });
  })();

  function drawBoard() {
    const B = $("board"); B.textContent = "";
    CO.forEach((k) => {
      const r = M.evaluate(k, lv), d = el("div", { class: "card " + (r.upside >= 0 ? "up" : "down") });
      d.appendChild(el("span", { class: "nm", text: M.CO[k].name }));
      d.appendChild(el("b", { class: "v", text: won(r.value) }));
      d.appendChild(el("span", { class: "vs", text: "기준주가 " + won(r.price) + " 대비 " + pc(r.upside) }));
      d.appendChild(el("span", { class: "mx", text: "2027 영업이익 " + jo(r.years[0].op) + " · 2029E PER " + (r.per29 ? r.per29.toFixed(1) + "배" : "적자") + " · PBR " + r.pbr29.toFixed(2) + "배" }));
      B.appendChild(d);
    });
    const p = M.PRESETS.find((q) => q.lv.join("") === lv.join(""));
    B.appendChild(el("p", { class: "code", text: "조합 " + M.code(lv) + (p ? " · " + p.name + ": " + p.note : "") }));
    document.querySelectorAll("#presets button").forEach((b) => b.setAttribute("aria-pressed", p && b.getAttribute("data-p") === p.id ? "true" : "false"));
    document.querySelectorAll("#vars .lv button").forEach((b) => b.setAttribute("aria-pressed", lv[+b.getAttribute("data-i")] === +b.getAttribute("data-k") ? "true" : "false"));
    M.VARS.forEach((v, i) => { $("vn-" + i).textContent = (lv[i] + 1) + "단계 " + v.levels[lv[i]].tag + ": " + v.levels[lv[i]].note; });
  }

  /* ---------- 수급과 가격 ---------- */
  function drawSupply() {
    const I = M.industry(lv), C0 = M.industry(M.CENTRAL), host = $("f-px"); host.textContent = "";
    const W = Math.max(300, Math.round(host.clientWidth || 680)), nar = W < 600, cols = nar ? 1 : 3, cw = W / cols, ch = 170, H = ch * (nar ? 3 : 1);
    const s = sv("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": "제품별 가격 지수 2026~2029: " + M.PRODUCTS.map((p) => M.PNAME[p] + " " + I.map((y) => y.price[p].toFixed(2)).join("→")).join(", ") }, host);
    const col = { conv: c("--input"), hbm: c("--accent"), nand: c("--violet") };
    M.PRODUCTS.forEach((p, j) => {
      const ox = nar ? 0 : j * cw, oy = nar ? j * ch : 0, l = ox + 38, r2 = ox + cw - 14, top = oy + 26, bot = oy + ch - 24;
      const ys = [1].concat(I.map((y) => y.price[p])), yc = [1].concat(C0.map((y) => y.price[p])), mx = Math.max(2.0, Math.max.apply(null, ys.concat(yc)) * 1.05), x = lin(0, 3, l, r2), y = lin(0, mx, bot, top);
      tx(s, l, oy + 14, M.PNAME[p], { "font-size": 12, "font-weight": 700, fill: c("--ink") });
      [0, 0.5, 1, 1.5, 2].filter((v) => v <= mx).forEach((v) => { sv("line", { x1: l, x2: r2, y1: y(v), y2: y(v), stroke: v === 1 ? c("--rule") : c("--rule-soft") }, s); tx(s, l - 5, y(v) + 4, v.toFixed(1), { "text-anchor": "end", "font-size": 10, fill: c("--muted"), class: "n" }); });
      ["4Q26", "27", "28", "29"].forEach((t, i) => tx(s, x(i), bot + 15, t, { "text-anchor": "middle", "font-size": 10, fill: c("--muted"), class: "n" }));
      sv("polyline", { points: yc.map((v, i) => x(i) + "," + y(v)).join(" "), fill: "none", stroke: col[p], "stroke-width": 1.4, "stroke-dasharray": "4 3", opacity: 0.6 }, s);
      sv("polyline", { points: ys.map((v, i) => x(i) + "," + y(v)).join(" "), fill: "none", stroke: col[p], "stroke-width": 2.2 }, s);
      ys.forEach((v, i) => { sv("circle", { cx: x(i), cy: y(v), r: 3, fill: col[p] }, s); if (i) tx(s, x(i), y(v) - 7, v.toFixed(2), { "text-anchor": "middle", "font-size": 10, "font-weight": 600, fill: c("--ink"), class: "n" }); });
    });
    let h = "<thead><tr><th scope='col'>연도</th>" + M.PRODUCTS.map((p) => "<th scope='col'>" + M.PNAME[p] + " 수요 / 공급 / 누적 갭</th>").join("") + "<th scope='col'>HBM 웨이퍼 비중</th></tr></thead><tbody>";
    h += "<tr><th scope='row'>2026 말</th>" + M.PRODUCTS.map((p) => "<td class='n'>– / – / " + pc(M.START.gap[p], 1) + "</td>").join("") + "<td class='n'>" + Math.round(M.START.w * 100) + "%</td></tr>";
    I.forEach((y) => { h += "<tr><th scope='row'>" + y.year + "</th>" + M.PRODUCTS.map((p) => "<td class='n'>" + pc(y.d[p]) + " / " + pc(y.s[p]) + " / " + pc(y.gap[p], 1) + "</td>").join("") + "<td class='n'>" + Math.round(y.w * 100) + "%</td></tr>"; });
    $("sd-tb").innerHTML = h + "</tbody>";
  }

  /* ---------- 손익 ---------- */
  function drawPL() {
    const r = M.evaluate(coPL, lv), Y = r.years, row = (k, f) => "<tr><th scope='row'>" + k + "</th>" + Y.map((y) => "<td class='n'>" + f(y) + "</td>").join("") + "</tr>";
    let h = "<thead><tr><th scope='col'>" + M.CO[coPL].name + "</th>" + Y.map((y) => "<th scope='col'>" + y.year + "</th>").join("") + "</tr></thead><tbody>";
    M.PRODUCTS.forEach((p) => { h += row(M.PNAME[p] + " 매출", (y) => jo(y.prod[p].rev) + " <small>(가격 " + y.prod[p].pr.toFixed(2) + " · 물량 " + y.prod[p].q.toFixed(2) + (y.prod[p].lta ? " · 계약 " + Math.round(y.prod[p].lta * 100) + "%" : "") + ")</small>"); });
    h += row("메모리 매출", (y) => "<b>" + jo(y.rev) + "</b>") + row("원가(감가상각 포함)", (y) => jo(y.cost));
    if (coPL === "sec") h += row("메모리 외 영업이익", (y) => jo(y.nonmem));
    h += row("영업이익(성과급 후)", (y) => "<b>" + jo(y.op) + "</b>") + row("순이익", (y) => jo(y.ni)) + row("EPS", (y) => won(y.eps)) + row("ROE(기초 BPS)", (y) => (y.roe * 100).toFixed(0) + "%")
      + row("기말 BPS", (y) => won(y.bps)) + row("잔여이익(EPS − 자기자본비용 × BPS)", (y) => won(y.ri)) + row("PER(적정가 ÷ EPS)", (y) => (y.eps > 0 ? (r.value / y.eps).toFixed(1) + "배" : "적자"));
    $("pl-tb").innerHTML = h + "</tbody>";
    const lo = M.evaluate(coPL, lv, { payout: 0.2 }).value, hi = M.evaluate(coPL, lv, { payout: 0.8 }).value;
    $("pl-note").textContent = "적정주가 " + won(r.value) + " = 2026E BPS " + won(M.CO[coPL].bps0) + " + 잔여이익 현재가치 " + won(r.value - M.CO[coPL].bps0 - r.tv) + " + 잔존가치 " + won(r.tv) + ". 자기자본비용 " + (r.coe * 100).toFixed(2) + "%. 환원율을 20%로 낮추면 " + won(lo) + ", 80%로 높이면 " + won(hi) + ": 환원은 BPS를 바꾸지만 기존 주주 가치는 거의 같고, 차이는 쌓아 둔 현금이 3%만 버는 데서 생깁니다.";
  }

  /* ---------- 토네이도 ---------- */
  function drawTor() {
    const T = M.tornado(coTor, lv), host = $("f-tor"); host.textContent = "";
    const W = Math.max(300, Math.round(host.clientWidth || 680)), nar = W < 560, rh = 30, l = nar ? 96 : 150, r2 = W - 16, top = 10, H = top + T.length * rh + 26, price = M.CO[coTor].price;
    const lo = Math.min(price, Math.min.apply(null, T.map((q) => q.lo))) * 0.95, hi = Math.max(price, Math.max.apply(null, T.map((q) => q.hi))) * 1.03, x = lin(lo, hi, l, r2);
    const s = sv("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": M.CO[coTor].name + " 변수별 적정주가 범위: " + T.map((q) => q.name + " " + man(q.lo) + "~" + man(q.hi)).join(", ") }, host);
    T.forEach((q, i) => {
      const y = top + i * rh + rh / 2, cur = q.vals[lv[M.IDX[q.id]]];
      tx(s, l - 8, y + 4, q.name, { "text-anchor": "end", "font-size": 11.5, fill: c("--ink") });
      sv("rect", { x: x(q.lo), y: y - 7, width: Math.max(2, x(q.hi) - x(q.lo)), height: 14, rx: 3, fill: c("--input"), opacity: 0.18 }, s);
      q.vals.forEach((v) => sv("circle", { cx: x(v), cy: y, r: 2.6, fill: c("--input"), opacity: 0.6 }, s));
      sv("circle", { cx: x(cur), cy: y, r: 5, fill: c("--input") }, s);
    });
    sv("line", { x1: x(price), x2: x(price), y1: top - 4, y2: H - 22, stroke: c("--accent"), "stroke-width": 1.5 }, s);
    tx(s, x(price), H - 8, "기준주가 " + man(price), { "text-anchor": "middle", "font-size": 10.5, fill: c("--accent"), "font-weight": 600 });
  }

  /* ---------- 몬테카를로 ---------- */
  function drawMC() {
    if (!mc) mc = M.simulate(20000, 7, $("mc-corr").checked);
    const S = mc[coMC], price = M.CO[coMC].price, host = $("f-mc"); host.textContent = "";
    const W = Math.max(300, Math.round(host.clientWidth || 680)), H = 220, l = 40, r2 = W - 14, top = 14, bot = H - 30, nb = 40;
    const N = S.sorted.length, lo = S.sorted[Math.floor(N * 0.005)], hi = S.sorted[Math.floor(N * 0.995)], step = (hi - lo) / nb, bins = new Array(nb).fill(0);
    S.sorted.forEach((v) => { const b = Math.min(nb - 1, Math.max(0, Math.floor((v - lo) / step))); bins[b]++; });
    const mx = Math.max.apply(null, bins), x = lin(lo, hi, l, r2), y = lin(0, mx, bot, top);
    const s = sv("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": M.CO[coMC].name + " 적정주가 분포(2만 회): 중앙값 " + man(S.p50) + ", 기준주가 이상 " + Math.round(S.above * 100) + "%" }, host);
    bins.forEach((n, i) => { const v0 = lo + i * step; sv("rect", { x: x(v0) + 0.5, y: y(n), width: Math.max(1, x(v0 + step) - x(v0) - 1), height: bot - y(n), fill: v0 + step <= price ? c("--neg") : c("--pos"), opacity: 0.55 }, s); });
    sv("line", { x1: x(price), x2: x(price), y1: top, y2: bot, stroke: c("--ink"), "stroke-width": 1.6 }, s);
    tx(s, x(price) + 4, top + 10, "기준주가", { "font-size": 10.5, fill: c("--ink"), "font-weight": 600 });
    [S.p10, S.p50, S.p90].forEach((v, i) => { sv("line", { x1: x(v), x2: x(v), y1: bot, y2: bot + 6, stroke: c("--muted") }, s); tx(s, x(v), bot + 18, ["10%", "중앙", "90%"][i] + " " + man(v), { "text-anchor": "middle", "font-size": 10, fill: c("--muted"), class: "n" }); });
    $("mc-out").textContent = M.CO[coMC].name + ": 2만 개 시나리오 중 적정주가가 기준주가(" + man(price) + ") 이상인 비율 " + Math.round(S.above * 100) + "%, 평균 " + man(S.mean) + ", 중앙값 " + man(S.p50) + ".";
    let h = "<thead><tr><th scope='col'>회사</th><th scope='col'>10%</th><th scope='col'>25%</th><th scope='col'>중앙값</th><th scope='col'>75%</th><th scope='col'>90%</th><th scope='col'>평균</th><th scope='col'>기준주가 이상</th></tr></thead><tbody>";
    CO.forEach((k) => { const q = mc[k]; h += "<tr><th scope='row'>" + M.CO[k].name + "</th>" + [q.p10, q.p25, q.p50, q.p75, q.p90, q.mean].map((v) => "<td class='n'>" + man(v) + "</td>").join("") + "<td class='n'><b>" + Math.round(q.above * 100) + "%</b></td></tr>"; });
    $("mc-tb").innerHTML = h + "</tbody>";
    $("mc-note").textContent = "단계 확률(1~5단계): " + M.VARS.map((v, i) => v.name + " " + M.PROB[i].map((p) => Math.round(p * 100)).join("·")).join(" / ") + ". 상관: AI 투자–범용 수요 0.4, AI–할인율 0.4, AI–증설 −0.4, AI–환율 −0.3 등(같은 부호 = 같이 불리해짐). 시드 7 고정.";
  }

  /* ---------- 역산 ---------- */
  function drawImp() {
    const a = M.implied("skh", lv), b = M.implied("sec", lv);
    $("imp-out").textContent = "지금 조합(" + M.code(lv) + ")의 적정가와 기준주가의 차이를 메모리 가격으로 바꾸면 하이닉스 " + a.toFixed(2) + "배, 삼성 " + b.toFixed(2) + "배입니다. " + (a < 1 ? "주가는 이 조합보다 메모리 값이 " + Math.round((1 - a) * 100) + "% 낮은 경로와 같습니다(하이닉스 기준). 이 차이가 펀더멘털 전망의 차이인지, 아래 일정에 따른 수급·심리인지는 계약가와 증설 발주가 확인되며 갈립니다." : "주가가 이 조합보다 높은 메모리 값을 전제하고 있습니다.");
    let h = "<thead><tr><th scope='col'>대표 시나리오</th><th scope='col'>하이닉스 적정주가</th><th scope='col'>주가 설명 가격 비율</th><th scope='col'>삼성 적정주가</th><th scope='col'>주가 설명 가격 비율</th></tr></thead><tbody>";
    M.PRESETS.forEach((p) => { const x = M.evaluate("skh", p.lv), y = M.evaluate("sec", p.lv); h += "<tr><th scope='row'>" + p.name + "</th><td class='n'>" + man(x.value) + " (" + pc(x.upside) + ")</td><td class='n'>" + M.implied("skh", p.lv).toFixed(2) + "</td><td class='n'>" + man(y.value) + " (" + pc(y.upside) + ")</td><td class='n'>" + M.implied("sec", p.lv).toFixed(2) + "</td></tr>"; });
    $("imp-tb").innerHTML = h + "</tbody>";
  }

  function update(onlyCo) {
    if (!onlyCo) { try { history.replaceState(null, "", "#lv=" + M.code(lv)); } catch (e) { /* 파일로 열면 막힐 수 있다 */ } }
    ["pl-co", "tor-co", "mc-co"].forEach((id, i) => { const cur = [coPL, coTor, coMC][i]; document.querySelectorAll("#" + id + " button").forEach((b) => b.setAttribute("aria-pressed", b.getAttribute("data-co") === cur ? "true" : "false")); });
    drawBoard(); drawSupply(); drawPL(); drawTor(); drawImp(); drawMC();
  }
  update(); takeaways(); drawFlows(); drawCmp(); drawExp();
  F.onRedraw(() => { drawSupply(); drawTor(); drawMC(); drawFlows(); });
  if (window.Report) {
    const hs = (id) => { const p = M.PRESETS.find((x) => x.id === id); return [100].concat(M.industry(p.lv).map((y) => y.price.conv * 100)); };
    Report.heroFig(document.querySelector(".rpt-hero"), { type: "lines", title: "시나리오별 범용 D램 가격", unit: "2026년 4분기 = 100, 모형 계산", min: 0, ends: 1, ticks: [[0, "4Q26"]].concat(M.YEARS.map((y, i) => [i + 1, y + "년"])),
      series: [{ n: "AI 슈퍼사이클 연장", v: hs("bull") }, { n: "중심", v: hs("central"), hi: 1 }, { n: "AI 투자 급랭", v: hs("bust") }] });
    Report.toc("#toc", ".rpt-body > section"); Report.reveal("[data-rv]");
  }
})();
