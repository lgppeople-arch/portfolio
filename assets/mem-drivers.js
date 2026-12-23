/* 메모리 시나리오 v2.4 보강 화면: 가격 설명 방법 비교(s-pxm), 수급 요인(s-drv), 정부 정책(s-pol).
   계산은 assets/engines/memdrivers.js, 자료는 assets/data/mem-drivers.js */
(function () {
  "use strict";
  const F = window.Fin, M = window.MemScen, E = window.MemDrivers, D = window.MEM_DRIVERS, FL = window.MEM_FLOWS;
  if (!F || !M || !E || !D || !document.getElementById("s-pxm")) return;
  const $ = F.$, c = (n) => F.css(n), NS = "http://www.w3.org/2000/svg";
  const sv = (tag, a, p) => { const e = document.createElementNS(NS, tag); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const tx = (p, x, y, s, a) => { const e = sv("text", Object.assign({ x: x, y: y, fill: c("--ink-2"), "font-size": 11 }, a || {}), p); e.textContent = s; return e; };
  const lin = (d0, d1, r0, r1) => (v) => r0 + (v - d0) / (d1 - d0) * (r1 - r0);
  const man = (v) => (v >= 1e4 ? (v / 1e4).toFixed(v >= 1e6 ? 0 : 1) + "만" : Math.round(v).toLocaleString()) + "원";
  const pc = (v, d) => { const t = Math.abs(v * 100).toFixed(d == null ? 0 : d); return (+t === 0 ? "" : v >= 0 ? "+" : "−") + t + "%"; };
  const sg = (v, d) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(d == null ? 1 : d);
  const CO = ["skh", "sec"];

  /* ---------- 가격 설명 방법 ---------- */
  const BT = E.backtest(D, 2013), PATHS = E.paths(D, M), BU = E.busts(D), KC = E.kCheck(D, M), RG = E.regime(E.aspSeries(D).d);
  const IMP = { skh: M.implied("skh", M.CENTRAL), sec: M.implied("sec", M.CENTRAL) }, C0 = M.industry(M.CENTRAL).map((y) => y.price.conv);
  const VAL = PATHS.map((p) => ({ skh: E.valueByPath(M, "skh", p.idx), sec: E.valueByPath(M, "sec", p.idx) }));
  const COL = { rw: "--muted", drift: "--violet", regime: "--input", meanrev: "--neg", cobweb: "--accent", bust: "--ink-2", sd: "--pos" };
  function drawPxm() {
    const host = $("f-pxm"); host.textContent = "";
    const W = Math.max(300, Math.round(host.clientWidth || 680)), nar = W < 560, legH = nar ? Math.ceil(PATHS.length / 2) * 16 + 10 : 0, H = (nar ? 260 : 280) + legH, l = 40, r2 = W - (nar ? 16 : 150), top = 14, bot = H - 28 - legH;
    const all = PATHS.reduce((a, p) => a.concat(p.idx), [1]), mx = Math.max(1.3, Math.max.apply(null, all) * 1.08), x = lin(0, 3, l, r2), y = lin(0, mx, bot, top);
    const s = sv("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": "방법별 범용 D램 가격 지수: " + PATHS.map((p) => p.name + " " + p.idx.map((v) => v.toFixed(2)).join("→")).join(", ") }, host);
    [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5].filter((v) => v <= mx).forEach((v) => { sv("line", { x1: l, x2: r2, y1: y(v), y2: y(v), stroke: v === 1 ? c("--rule") : c("--rule-soft") }, s); tx(s, l - 5, y(v) + 4, v.toFixed(2), { "text-anchor": "end", "font-size": 10, fill: c("--muted"), class: "n" }); });
    ["4Q26", "2027", "2028", "2029"].forEach((t, i) => tx(s, x(i), bot + 16, t, { "text-anchor": "middle", "font-size": 10, fill: c("--muted"), class: "n" }));
    /* 주가가 전제하는 띠: 중심 경로 × 역산 배수(두 회사 사이) */
    const lo = [1].concat(C0.map((v) => v * Math.min(IMP.skh, IMP.sec))), hi = [1].concat(C0.map((v) => v * Math.max(IMP.skh, IMP.sec)));
    sv("polygon", { points: lo.map((v, i) => x(i) + "," + y(v)).concat(hi.map((v, i) => x(i) + "," + y(v)).reverse()).join(" "), fill: c("--ink"), opacity: 0.09 }, s);
    const lab = PATHS.map((p) => ({ p: p, y: y(p.idx[2]) + 4 })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < lab.length; i++) if (lab[i].y - lab[i - 1].y < 12) lab[i].y = lab[i - 1].y + 12;
    const labY = {}; lab.forEach((q) => { labY[q.p.id] = q.y; });
    PATHS.forEach((p) => {
      const ys = [1].concat(p.idx), col = c(COL[p.id] || "--ink"), thick = p.id === "sd";
      sv("polyline", { points: ys.map((v, i) => x(i) + "," + y(v)).join(" "), fill: "none", stroke: col, "stroke-width": thick ? 2.6 : 1.7, "stroke-dasharray": p.id === "rw" ? "4 3" : null }, s);
      ys.forEach((v, i) => { if (i) sv("circle", { cx: x(i), cy: y(v), r: 2.6, fill: col }, s); });
      if (!nar) tx(s, r2 + 6, labY[p.id], p.name, { "font-size": 10.5, fill: col, "font-weight": thick ? 700 : 500 });
    });
    if (!nar) tx(s, r2 + 6, y((lo[3] + hi[3]) / 2) + 4, "주가 전제", { "font-size": 10.5, fill: c("--muted") });
    /* 좁은 화면: 끝 라벨 대신 아래에 범례 */
    if (nar) PATHS.forEach((p, i) => { const lx = l + (i % 2) * ((W - l) / 2), ly = bot + 34 + Math.floor(i / 2) * 16; sv("rect", { x: lx - 30, y: ly - 8, width: 14, height: 3, fill: c(COL[p.id] || "--ink") }, s); tx(s, lx - 12, ly - 3, p.name, { "font-size": 10.5, fill: c(COL[p.id] || "--ink") }); });
  }
  function tables() {
    const bt = {}; BT.forEach((b) => { bt[b.id] = b; });
    let h = "<thead><tr><th scope='col'>방법</th><th scope='col'>종류</th><th scope='col'>표본 밖 오차<br><small>2013~2026 (2026 제외)</small></th><th scope='col'>방향 적중</th><th scope='col'>범용 D램 지수<br><small>2027 · 2028 · 2029</small></th><th scope='col'>하이닉스 적정가</th><th scope='col'>삼성 적정가</th></tr></thead><tbody>";
    PATHS.forEach((p, i) => {
      const b = bt[p.id], v = VAL[i];
      h += "<tr><th scope='row'>" + p.name + "<br><small class='muted'>" + p.idea + "</small></th><td>" + p.kind + "</td><td class='n'>" + (b ? b.rmse.toFixed(2) + " (" + b.rmseEx.toFixed(2) + ")" : "검증 자료 없음") + "</td><td class='n'>" + (b ? b.hit + "/" + b.n : "–") + "</td><td class='n'>" + p.idx.map((q) => q.toFixed(2)).join(" · ") + "</td><td class='n'>" + man(v.skh.value) + " <small>(" + pc(v.skh.upside) + ")</small></td><td class='n'>" + man(v.sec.value) + " <small>(" + pc(v.sec.upside) + ")</small></td></tr>";
    });
    $("pxm-tb").innerHTML = h + "</tbody>";
    let g = "<thead><tr><th scope='col'>하강기(Micron 회계연도)</th><th scope='col'>길이</th><th scope='col'>누적 가격 변화</th></tr></thead><tbody>";
    BU.list.forEach((b) => { g += "<tr><th scope='row'>" + b.from + (b.to > b.from ? "~" + b.to : "") + "</th><td class='n'>" + b.len + "년</td><td class='n'>" + pc(b.drop) + "</td></tr>"; });
    g += "<tr><th scope='row'>평균(기하)</th><td class='n'>" + BU.avgLen.toFixed(1) + "년</td><td class='n'><b>" + pc(BU.avgF - 1) + "</b></td></tr>";
    $("pxm-bust").innerHTML = g + "</tbody>";
    const rw = bt.rw, best = BT.filter((b) => b.id !== "rw").sort((a, b2) => a.rmse - b2.rmse)[0];
    const sd = VAL[PATHS.findIndex((p) => p.id === "sd")], mr = VAL[PATHS.findIndex((p) => p.id === "meanrev")], bust = VAL[PATHS.findIndex((p) => p.id === "bust")];
    $("pxm-out").textContent = "과거 가격만 쓰는 네 방법(경험칙 셋과 거미집)은 모두 '내년 값 = 지금 값'(표본 밖 오차 " + rw.rmse.toFixed(2) + ")보다 못 맞혔습니다(가장 나은 " + best.name + " " + best.rmse.toFixed(2) + "). 그런데 2029년 범용 D램 값은 방법에 따라 " + Math.min.apply(null, PATHS.map((p) => p.idx[2])).toFixed(2) + "~" + Math.max.apply(null, PATHS.map((p) => p.idx[2])).toFixed(2) + "로 갈리고, 하이닉스 적정가는 " + man(Math.min.apply(null, VAL.map((v) => v.skh.value))) + "~" + man(Math.max.apply(null, VAL.map((v) => v.skh.value))) + "으로 벌어집니다. 지금 주가는 중심 경로의 " + Math.round(IMP.skh * 100) + "%(하이닉스)·" + Math.round(IMP.sec * 100) + "%(삼성) 가격을 전제하는데, 이는 '하강기 경험칙'(" + pc(bust.skh.upside) + ")과 '추세 회귀'(" + pc(mr.skh.upside) + ") 사이입니다.";
    const span = Math.max.apply(null, VAL.map((v) => v.skh.value)) - Math.min.apply(null, VAL.map((v) => v.skh.value));
    const TS = M.tornado("skh", M.CENTRAL).slice().sort((a, b2) => Math.abs(a.span - span) - Math.abs(b2.span - span))[0];
    const reads = [
      ["경험칙은 과거 가격에서 쓸 만한 정보를 찾지 못했다", "2013~2026년 14번의 한 해 앞 예측에서 과거 가격만 쓰는 네 방법은 모두 방향을 6번 맞혔고(동전 던지기 수준), 오차는 무작위 보행보다 컸습니다. 오른 해 다음 해에 또 오를 확률은 " + Math.round(RG.puu * 100) + "%, 내린 해 다음 해에 또 내릴 확률은 " + Math.round(RG.pdd * 100) + "%로, '상승은 상승을 부른다'는 국면 지속 경험칙은 이 20년 자료에서 지지되지 않습니다. 가격을 움직인 것은 과거 가격이 아니라 그때그때의 수요·공급 충격이었다는 뜻이고, 그래서 이 모형은 가격을 수급 갭에서 계산합니다."],
      ["그래도 방법 선택이 적정가를 가장 크게 바꾼다", "같은 중심 조합에서 가격 경로만 바꿔도 하이닉스 적정가가 " + man(Math.min.apply(null, VAL.map((v) => v.skh.value))) + "에서 " + man(Math.max.apply(null, VAL.map((v) => v.skh.value))) + "까지 움직입니다. 토네이도의 어떤 변수 하나보다 넓습니다. 핵심 차이는 2028년입니다: 수요-공급 균형은 2028년에도 갭이 작아 값이 거의 유지되고(" + PATHS.find((p) => p.id === "sd").idx[1].toFixed(2) + "), 거미집·하강기 경험칙은 2026년 급등이 부른 증설이 2028년에 값을 누른다고 봅니다(" + PATHS.find((p) => p.id === "cobweb").idx[1].toFixed(2) + "·" + PATHS.find((p) => p.id === "bust").idx[1].toFixed(2) + ")."],
      ["부족 국면에서 가격은 보정값보다 더 크게 반응했다", "2026년 말 범용 D램 갭(" + pc(M.START.gap.conv) + ")을 이 모형의 가격식에 넣으면 " + KC.model.toFixed(2) + "배인데, Micron FY2026 실제 D램 평균판매가격은 " + KC.actual.toFixed(2) + "배(+180%)였습니다. 같은 갭으로 실제를 맞추려면 부족 국면 k가 " + KC.kNeeded.toFixed(1) + "(지금 8.5)이어야 합니다. 부족할 때 값이 갭보다 크게 오른다면, 갭이 플러스로 돌아설 때도 보정값보다 크게 내릴 수 있다는 경고입니다. 2027년은 계약가 전망에 고정했기 때문에 이 차이는 2028~29년에 영향을 줍니다."],
      ["추세 회귀는 2026년 한 해에 끌려간다", "추세 회귀는 2026년 가격이 20년 추세선 위로 크게 벗어났다는 사실만으로 2029년 값을 " + PATHS.find((p) => p.id === "meanrev").idx[2].toFixed(2) + "까지 내립니다. 2026년을 빼고 검증하면 오차가 " + bt.meanrev.rmseEx.toFixed(2) + "로 여전히 가장 큽니다. 주가가 이 경로에 가깝다는 것은 시장이 '이번 상승도 과거처럼 되돌려진다'에 무게를 두고 있다는 뜻으로 읽을 수 있지만, 이 방법은 검증 성적이 가장 나쁩니다."]
    ];
    const box = $("pxm-read"); box.textContent = "";
    const tk = F.el("div", { class: "takeaways" }); reads.forEach((q) => { const d = F.el("div"); d.appendChild(F.el("b", { text: q[0] })); d.appendChild(F.el("p", { text: q[1] })); tk.appendChild(d); }); box.appendChild(tk);
    box.appendChild(F.el("p", { class: "muted", style: "font-size:13px", text: "자료: Micron 10-K의 회계연도 D램 평균판매가격 변화(2007~2026). 범위 표현은 '초반' +2, '중반' +5, '후반' +8로 숫자화했고(2023 −48%, 2024 +12%, 2025 +42%), 2022년은 매출 +12%와 비트 출하 '10% 남짓'에서 역산(+1%)했습니다. 회계연도는 9월 결산이라 달력 연도와 넉 달 어긋납니다. 지수는 4Q26 연환산 = 1이며, 2026년 4분기 값이 FY2026 평균보다 " + E.EXIT.toFixed(2) + "배 높다고 가정해 추세 회귀의 출발 수준에 넣었습니다(2026년 분기마다 약 15% 상승 가정). 각 방법의 경로는 중심 조합의 범용 D램·낸드 시장가격을 대체하고, 계약가(LTA)·HBM·물량·원가는 그대로 둡니다." }));
  }

  /* ---------- 수급 요인 ---------- */
  const FIT = {}; CO.forEach((k) => { FIT[k] = { F: E.flowFit(D, k, "F"), R: E.flowFit(D, k, "R") }; });
  const SC = E.flowScenarios(D);
  function drawDrv() {
    const host = $("f-drv"); host.textContent = "";
    const rows = [["하이닉스 외국인 매매", FIT.skh.F], ["하이닉스 수익률", FIT.skh.R], ["삼성 외국인 매매", FIT.sec.F], ["삼성 수익률", FIT.sec.R]];
    const W = Math.max(300, Math.round(host.clientWidth || 680)), nar = W < 560, rh = 34, l = nar ? 110 : 150, r2 = W - 54, top = 26, H = top + rows.length * rh + 8;
    const mx = Math.max(0.4, Math.max.apply(null, rows.map((q) => q[1].shap.total)) * 1.1), x = lin(0, mx, l, r2);
    const cols = ["--input", "--accent", "--neg", "--violet"].map(c), names = D.flow.short;
    const s = sv("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": "R² 섀플리 몫: " + rows.map((q) => q[0] + " " + q[1].shap.share.map((v, i) => names[i] + " " + v.toFixed(2)).join("·")).join(", ") }, host);
    let lx = l; names.forEach((n, i) => { sv("rect", { x: lx, y: 6, width: 10, height: 10, fill: cols[i] }, s); tx(s, lx + 14, 15, n, { "font-size": 10.5 }); lx += 14 + n.length * 11 + 16; });
    rows.forEach((q, j) => {
      const y = top + j * rh + rh / 2; let x0 = 0;
      tx(s, l - 8, y + 4, q[0], { "text-anchor": "end", "font-size": 11, fill: c("--ink") });
      q[1].shap.share.forEach((v, i) => { const w = Math.max(0, x(x0 + Math.max(0, v)) - x(x0)); sv("rect", { x: x(x0), y: y - 9, width: w, height: 18, fill: cols[i], opacity: 0.8 }, s); x0 += Math.max(0, v); });
      tx(s, x(x0) + 6, y + 4, "R² " + q[1].r2.toFixed(2), { "font-size": 10.5, class: "n", fill: c("--ink") });
    });
  }
  function drvTables() {
    const nm = D.flow.short, unit = ["bp", "%", "pt", "%"];
    let h = "<thead><tr><th scope='col'>동인(1단위)</th>" + CO.map((k) => "<th scope='col'>" + M.CO[k].short + " 외국인 순매수<br><small>조원 (t값) · R² 몫</small></th><th scope='col'>" + M.CO[k].short + " 수익률<br><small>%p (t값) · R² 몫</small></th>").join("") + "</tr></thead><tbody>";
    nm.forEach((n, i) => {
      h += "<tr><th scope='row'>" + D.flow.names[i] + "</th>" + CO.map((k) => { const f = FIT[k].F, r = FIT[k].R; return "<td class='n'>" + sg(f.b[i + 1], 3) + " (" + f.t[i + 1].toFixed(1) + ") · " + (f.shap.share[i] * 100).toFixed(1) + "%</td><td class='n'>" + sg(r.b[i + 1], 2) + " (" + r.t[i + 1].toFixed(1) + ") · " + (r.shap.share[i] * 100).toFixed(1) + "%</td>"; }).join("") + "</tr>";
    });
    h += "<tr><th scope='row'>절편(동인과 무관한 평균)</th>" + CO.map((k) => "<td class='n'>" + sg(FIT[k].F.b[0], 2) + "조/일</td><td class='n'>" + sg(FIT[k].R.b[0], 2) + "%/일</td>").join("") + "</tr>";
    h += "<tr><th scope='row'>R²</th>" + CO.map((k) => "<td class='n'><b>" + FIT[k].F.r2.toFixed(2) + "</b></td><td class='n'><b>" + FIT[k].R.r2.toFixed(2) + "</b></td>").join("") + "</tr>";
    $("drv-tb").innerHTML = h + "</tbody>";
    let g = "<thead><tr><th scope='col'>시나리오(한 달)</th><th scope='col'>동인 변화<br><small>금리 · 반도체 · VIX · 원/달러</small></th>" + CO.map((k) => "<th scope='col'>" + M.CO[k].short + " 외국인 누적<br><small>조원 (±1σ)</small></th><th scope='col'>" + M.CO[k].short + " 단기 수익률<br><small>(±1σ)</small></th><th scope='col'>" + M.CO[k].short + " 적정가<br><small>금리 경로만</small></th>").join("") + "</tr></thead><tbody>";
    SC.forEach((sc) => {
      const o = {}; CO.forEach((k) => { o[k] = E.flowScenario(D, k, sc.dx, M); });
      g += "<tr><th scope='row' style='min-width:9.5em'>" + sc.name + "<br><small class='muted'>" + sc.note + "</small></th><td class='n'>" + sc.dx.map((v, i) => sg(v, i === 1 || i === 3 ? 1 : 0) + unit[i]).join(" · ") + "</td>" + CO.map((k) => "<td class='n'>" + sg(o[k].F, 1) + " <small>(±" + o[k].bandF.toFixed(1) + ")</small></td><td class='n'>" + pc(o[k].R, 1) + " <small>(±" + Math.round(o[k].bandR * 100) + "%p)</small></td><td class='n'>" + pc(o[k].dValue, 1) + "</td>").join("") + "</tr>";
    });
    $("drv-sc").innerHTML = g + "</tbody>";
    const nv = D.flow.nov, ps = E.flowScenario(D, "skh", SC[4].dx), pss = E.flowScenario(D, "sec", SC[4].dx), VK = D.flow.vkospi;
    $("drv-out").textContent = "네 동인이 설명하는 몫은 외국인 순매수 " + Math.round(FIT.skh.F.r2 * 100) + "%(하이닉스)·" + Math.round(FIT.sec.F.r2 * 100) + "%(삼성), 일별 수익률 " + Math.round(FIT.skh.R.r2 * 100) + "%·" + Math.round(FIT.sec.R.r2 * 100) + "%이고, 그중 가장 큰 몫은 전날 밤 필라델피아 반도체지수(반도체 심리)입니다(수익률 R²의 " + Math.round(FIT.skh.R.shap.share[1] / FIT.skh.R.r2 * 100) + "%·" + Math.round(FIT.sec.R.shap.share[1] / FIT.sec.R.r2 * 100) + "%). 금리와 환율의 몫은 작았습니다. 11월(" + nv.from.slice(5).replace("-", ".") + "~" + nv.to.slice(5).replace("-", ".") + ") 실제 하락 " + pc(nv.R["000660"] / 100) + "·" + pc(nv.R["005930"] / 100) + " 가운데 네 동인으로 설명되는 것은 " + pc(ps.R) + "·" + pc(pss.R) + "입니다. 나머지 3분의 2는 종목 고유의 매도(엔비디아·네오클라우드 우려, 목표가 하향, 2028 공급 걱정)입니다.";
    $("drv-note").textContent = "VKOSPI는 공개 화면에서 23거래일(10.28~11.27)만 얻을 수 있어 회귀에 넣지 못했습니다. 그 기간 VKOSPI는 " + VK.level.from + " → " + VK.level.to + "(최고 " + VK.level.max + ")로, 코스피 20일 실현변동성과 상관 " + VK.corrRV.toFixed(2) + ", 전날 밤 VIX 변화와 일별 변화의 상관 " + VK.corrVIX.toFixed(2) + "입니다. 그래서 변동성 동인은 VIX로 대신했습니다. 같은 날 외국인 매매와 원/달러는 서로를 움직이므로(외국인이 팔면 달러 수요가 늘어 원화가 약해짐) 환율 계수는 인과로 읽지 않습니다. 금리 전이율 0.5와 시나리오의 동인 크기는 가정입니다. 최근 값: 원/달러 " + Math.round(D.flow.krw.to).toLocaleString() + "원, 미국 10년물 " + D.flow.us10y.to.toFixed(2) + "%(" + D.flow.krw.asof.slice(5).replace("-", ".") + " 기준).";
  }

  /* ---------- 정책 ---------- */
  function polTables() {
    const IT = {}; CO.forEach((k) => { IT[k] = E.policyItems(D, k, M, FL ? FL[E.CODES[k]].beta : 0.043); });
    const stat = { fund: "대기(가동 준비, 11.22)", fund2: "추진(11.25 출자 파악)", stt: "시행(2026)", div: "시행(2026 지급분)", corp: "가정", credit: "가정" };
    let h = "<thead><tr><th scope='col'>정책</th><th scope='col'>상태</th><th scope='col'>경로</th>" + CO.map((k) => "<th scope='col'>" + M.CO[k].short + "</th>").join("") + "<th scope='col'>계산(하이닉스)</th></tr></thead><tbody>";
    IT.skh.forEach((it, i) => {
      const cell = (x) => (x.horizon === "단기 수급" ? "주가 " + pc(x.short, 1) + " <small>(상한)</small>" : "적정가 " + pc(x.value, 1));
      h += "<tr><th scope='row'>" + it.name + "</th><td>" + stat[it.id] + "</td><td>" + it.horizon + "</td>" + CO.map((k) => "<td class='n'>" + cell(IT[k][i]) + "</td>").join("") + "<td><small>" + it.calc + "</small></td></tr>";
    });
    $("pol-tb").innerHTML = h + "</tbody>";
    let g = "<thead><tr><th scope='col'>묶음</th><th scope='col'>들어간 정책</th>" + CO.map((k) => "<th scope='col'>" + M.CO[k].short + " 적정가</th><th scope='col'>" + M.CO[k].short + " 단기 수급(상한)</th>").join("") + "</tr></thead><tbody>";
    E.POLICY_SCEN.forEach((sc) => {
      g += "<tr><th scope='row'>" + sc.name + "</th><td><small>" + sc.note + "</small></td>" + CO.map((k) => { const o = E.policyScenario(IT[k], sc.on), v = M.evaluate(k, M.CENTRAL).value * (1 + o.value); return "<td class='n'>" + man(v) + " <small>(" + pc(o.value, 1) + ")</small></td><td class='n'>" + (o.short ? pc(o.short, 1) : "–") + "</td>"; }).join("") + "</tr>";
    });
    $("pol-sc").innerHTML = g + "</tbody>";
    const f = IT.skh[0], fs = IT.sec[0];
    $("pol-out").textContent = "세제 변화가 적정가에 주는 영향은 항목마다 ±2.5% 안쪽입니다. 증권거래세 인상(하이닉스 " + pc(IT.skh[2].value, 1) + ")과 배당 분리과세(" + pc(IT.skh[3].value, 1) + ")는 거의 상쇄됩니다. 증안펀드 10.76조를 코스피 시가총액 비중대로 사면 하이닉스에 " + f.buy.toFixed(1) + "조, 삼성에 " + fs.buy.toFixed(1) + "조가 들어가고, 59거래일의 '외국인 순매수 1조당 수익률' 기울기를 그대로 쓰면 " + pc(f.short, 0) + "·" + pc(fs.short, 0) + "입니다. 다만 이 기울기는 같은 날 함께 움직인 정도라 매수가 값을 올린 효과의 상한으로 봐야 하고, 같은 59거래일 외국인 순매도(하이닉스 " + Math.abs(FL ? FL["000660"].cumF : 30).toFixed(0) + "조)에 비하면 작습니다.";
    const notes = [
      "증권시장안정펀드: 약정 10조 7,600억 원(2020년 조성, 산업은행 2조·5대 금융그룹 4.7조·금융투자업권 1.5조), 코스피200 등 지수 추종 상품에 투자, 투입은 재정경제부·한국은행·금융위원회·금융감독원이 결정합니다. 11.22 긴급 시장점검회의에서 가동 준비에 착수했고, 11.25 코스피가 6.16% 내린 날 산업은행이 출자 가능액 파악 공문을 보냈습니다(확대 규모 미정). 약정액은 코스피 시가총액의 0.3%에 못 미칩니다(파이낸셜뉴스·한국경제 11.25).",
      "효과에 대한 근거는 약합니다. 자본시장연구원(11.23 보고서, 한국경제 인용)은 1990년 이후 다섯 차례 조성·재가동에서 주가 반등 효과가 명확히 확인되지 않았다고 봤고, 2020년에는 3.19~4.9에 코스피가 26% 반등해 실제 매입이 거의 없었습니다. 11.23에는 가동 준비 발표에도 코스피가 3% 넘게 내렸습니다(헤럴드경제). 표의 단기 수급 효과를 상한으로만 표시한 이유입니다.",
      "세제(2026 시행): 고배당기업 배당소득 분리과세(최고 30%, 50억 원 초과 구간), 증권거래세 0.05%p 인상(코스피 0.15% → 0.20%), 법인세 각 구간 1%p 인상이 2026년부터 적용됩니다(분리과세·법인세: 뉴시스 2025.12.2 국회 통과, 거래세: 2025.12.31 '새해 달라지는 것' 보도). 이 모형의 법인세율(하이닉스 24%·삼성 23%)은 세액공제를 반영한 유효세율로 잡은 값이라, 인상이 이미 들어 있는지는 확인하지 못했습니다. 그래서 '+1%p'를 따로 보여 줍니다.",
      "대주주 양도세: 종목당 50억 원 이상 또는 코스피 지분 1% 이상이면 대주주로, 판정은 직전 연도 말 보유분 기준입니다(2026~2028 적용). 연말 기준일 전에 개인 고액 보유자가 파는 계절성 매도는 실제로 관찰되지만, 50억 원 기준에서는 대상이 적어 숫자로 넣지 않았습니다. 기준을 10억 원으로 낮추는 논의가 다시 나오면 12월 개인 매도 압력으로 따로 봐야 합니다.",
      "밸류업·MSCI 선진지수 편입 같은 정책은 요구수익률(할인율)에 작용하므로 위의 '할인율' 변수(재평가 −1.5%p ~ 디스카운트 확대 +1.5%p)로 고릅니다. 할인율 1단계(−0.75%p)는 하이닉스 적정가를 " + pc(M.evaluate("skh", M.CENTRAL.map((v, i) => (i === M.IDX.disc ? 1 : v))).value / M.evaluate("skh", M.CENTRAL).value - 1, 1) + " 바꿉니다. 이익의 대부분이 2027~29년에 몰려 있어 할인율에 덜 민감하기 때문이고, 그래서 정책은 적정가보다 단기 수급과 괴리 쪽에서 더 크게 보입니다."
    ];
    const ul = $("pol-notes"); ul.textContent = ""; notes.forEach((t) => ul.appendChild(F.el("li", { text: t })));
  }

  function draw() { drawPxm(); drawDrv(); }
  tables(); drvTables(); polTables(); draw();
  F.onRedraw(draw);
})();
