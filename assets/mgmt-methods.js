/* 과학적 경영관리의 기법 노트(tools/mgmt-methods.html)의 도표. 계산은 assets/engines/mgmtlab.js */
(function () {
  "use strict";
  const F = window.Fin, S = window.Stats, M = window.MgmtLab, $ = F.$, NS = "http://www.w3.org/2000/svg";
  const c = (n) => F.css(n);
  const sv = (tag, a, p) => { const e = document.createElementNS(NS, tag); for (const k in a) if (a[k] !== null && a[k] !== undefined) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const tx = (p, x, y, s, a) => { const e = sv("text", Object.assign({ x: x, y: y, fill: c("--ink-2"), "font-size": 11 }, a || {}), p); e.textContent = s; return e; };
  const lin = (d0, d1, r0, r1) => (v) => r0 + (v - d0) / (d1 - d0) * (r1 - r0);
  const path = (pts) => "M" + pts.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join("L");
  const fmt = (v, d) => (v < 0 ? "−" : "") + Math.abs(v).toLocaleString("ko-KR", { minimumFractionDigits: d, maximumFractionDigits: d });
  const sg = (v, d) => (v > 0 ? "+" : "") + fmt(v, d);
  const pc = (v, d) => fmt(v * 100, d === undefined ? 1 : d) + "%";
  const put = (o) => { for (const k in o) { const e = $(k); if (e) e.textContent = o[k]; } };
  function frame(id, H, label) { const host = $(id); host.textContent = ""; const W = Math.max(260, Math.round(host.clientWidth || 640)); return { svg: sv("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": label }, host), W: W, nar: W < 520 }; }
  function axes(svg, x, y, xt, yt, l, r, t, b, fx, fy) {
    yt.forEach((v) => { sv("line", { x1: l, x2: r, y1: y(v), y2: y(v), stroke: c("--rule-soft") }, svg); tx(svg, l - 6, y(v) + 4, fy(v), { "text-anchor": "end", class: "n", "font-size": 10.5, fill: c("--muted") }); });
    xt.forEach((v) => { sv("line", { x1: x(v), x2: x(v), y1: b, y2: b + 4, stroke: c("--rule") }, svg); tx(svg, x(v), b + 16, fx(v), { "text-anchor": "middle", class: "n", "font-size": 10.5, fill: c("--muted") }); });
  }
  function table(id, head, rows) {
    const host = $(id); host.textContent = ""; const t = F.el("table", { class: "mini" }), th = F.el("thead"), tr = F.el("tr");
    head.forEach((h) => tr.appendChild(F.el("th", { text: h }))); th.appendChild(tr); t.appendChild(th);
    const tb = F.el("tbody"); rows.forEach((r) => { const row = F.el("tr"); r.forEach((v) => row.appendChild(F.el("td", { text: String(v) }))); tb.appendChild(row); }); t.appendChild(tb); host.appendChild(t);
  }

  /* 표지 요약 그림: 실증 연구별 핵심 효과 크기 */
  const hero = document.querySelector(".rpt-hero");
  if (hero && window.Report) {
    const stDef = M.stickyCost(-0.15, 0.55, 0.20), bwDef = M.bullwhipBound(2, 6, 3);
    Report.heroFig(hero, {
      type: "rows", title: "논문이 숫자로 보인 관리의 함정과 효과", unit: "대표 기준값", dec: 1, suffix: "%", max: 60,
      data: [
        { l: "판관비 상승 탄력성", s: "ABJ 2003 · 매출 +1%당", v: 55.0 },
        { l: "판관비 하락 탄력성", s: "ABJ 2003 · 매출 −1%당", v: 35.0, hi: true },
        { l: "언더라이터 판단 잡음", s: "Kahneman 외 · 동일 안건 중앙차", v: 55.0, hi: true },
        { l: "지속 회사 효과 몫", s: "코스피 제조업 446곳 ROA 분산", v: M.STRAT_BENCH[M.STRAT_BENCH.length - 1].firm, hi: true },
        { l: "관리 체계 도입 1년", s: "Bloom 외 2013 · 공장 생산성", v: 16.6 }
      ]
    });
    void stDef; void bwDef;
  }

  /* 1. 원가 비대칭성 (Sticky Costs) */
  function drawST() {
    const dS = +$("st-ds").value / 100, b1 = +$("st-b1").value, b2a = +$("st-b2").value;
    const R = M.stickyCost(dS, b1, b2a, 100, 30, 0.45);
    const fr = frame("st-fig", 275, "매출 변동률에 따른 판관비 변화: 대칭 모형 대 하방경직성"), svg = fr.svg, l = 48, r = fr.W - (fr.nar ? 14 : 116);
    const x = lin(-0.3, 0.3, l, r), y = lin(-0.3, 0.3, 234, 18);
    axes(svg, x, y, [-0.3, -0.15, 0, 0.15, 0.3], [-0.25, -0.15, -0.05, 0, 0.05, 0.15, 0.25], l, r, 18, 234, (v) => sg(v * 100, 0) + "%", (v) => sg(v * 100, 0) + "%");
    sv("line", { x1: x(0), x2: x(0), y1: 18, y2: 234, stroke: c("--rule") }, svg);
    sv("line", { x1: l, x2: r, y1: y(0), y2: y(0), stroke: c("--rule") }, svg);
    const xs = []; for (let v = -0.30; v <= 0.301; v += 0.01) xs.push(v);
    const symPts = xs.map((v) => [x(v), y(M.stickyCost(v, b1, b2a).dCSym)]);
    const stPts = xs.map((v) => [x(v), y(M.stickyCost(v, b1, b2a).dCSticky)]);
    /* 하강 구간의 '덜 줄어든 비용' 빗금 영역 */
    const negX = xs.filter((v) => v <= 0.0001);
    const areaD = path(negX.map((v) => [x(v), y(M.stickyCost(v, b1, b2a).dCSticky)])) + "L" + negX.slice().reverse().map((v) => x(v).toFixed(1) + "," + y(M.stickyCost(v, b1, b2a).dCSym).toFixed(1)).join("L") + "Z";
    sv("path", { d: areaD, fill: c("--accent"), opacity: 0.14 }, svg);
    sv("path", { d: path(symPts), fill: "none", stroke: c("--mark-muted"), "stroke-width": 1.8, "stroke-dasharray": "5 4" }, svg);
    sv("path", { d: path(stPts), fill: "none", stroke: c("--accent"), "stroke-width": 2.6 }, svg);
    sv("circle", { cx: x(dS), cy: y(R.dCSym), r: 4.5, fill: c("--mark-muted"), stroke: c("--surface"), "stroke-width": 1.5 }, svg);
    sv("circle", { cx: x(dS), cy: y(R.dCSticky), r: 6, fill: c("--accent"), stroke: c("--surface"), "stroke-width": 2 }, svg);
    if (!fr.nar) {
      tx(svg, r + 8, y(M.stickyCost(0.3, b1, b2a).dCSticky) + 4, "하방경직 모형", { fill: c("--accent"), "font-weight": 700, "font-size": 10.5 });
      tx(svg, r + 8, y(M.stickyCost(0.3, b1, b2a).dCSym) + 20, "대칭 모형(점선)", { fill: c("--muted"), "font-size": 10.5 });
      tx(svg, x(-0.18), y(M.stickyCost(-0.22, b1, b2a).dCSym) + 18, "덜 줄어든 비용", { "text-anchor": "middle", fill: c("--accent"), "font-size": 10.5, "font-weight": 600 });
    }
    tx(svg, r, 264, "매출 변동률", { "text-anchor": "end", fill: c("--muted"), "font-size": 10.5 });
    tx(svg, l, 11, "판관비 변동률", { fill: c("--muted"), "font-size": 10.5 });
    $("st-dsv").textContent = sg(dS * 100, 0) + "%";
    $("st-b1v").textContent = fmt(b1, 2);
    $("st-b2v").textContent = fmt(b2a, 2) + " (하락 탄력성 " + fmt(R.eDown, 2) + ")";
    put({
      "st-out": "매출 " + sg(dS * 100, 0) + "% 때 판관비: 대칭 " + sg(R.dCSym * 100, 1) + "%(" + fmt(R.cSym, 2) + "억) vs 하방경직 " + sg(R.dCSticky * 100, 1) + "%(" + fmt(R.cSticky, 2) + "억) · 차이 " + sg(R.costGap, 2) + "억 · 영업이익률 " + pc(R.opmSym, 1) + " → " + pc(R.opmSticky, 1) + (dS < 0 ? " (매출이 원래 100으로 회복돼도 단기 비용 초과 +" + fmt(R.roundTripOverhang, 2) + "억)" : " (상승 구간은 두 모형이 같습니다)")
    });
  }

  /* 2. 꺾인 보상선과 예산 게임 (Jensen) */
  function drawJN() {
    const x1 = +$("jn-x1").value, f = +$("jn-f").value, cp = +$("jn-c").value;
    const x2 = 200 - x1; /* 2년 합계 실력 = 200 고정 */
    const G = M.budgetGaming(x1, x2, f, cp, 20);
    const fr = frame("jn-fig", 270, "전통 꺾인 보상선과 젠센 선형 보상선"), svg = fr.svg, l = 44, r = fr.W - 16;
    const yMax = 215;
    const x = lin(55, 145, l, r), y = lin(0, yMax, 228, 20);
    axes(svg, x, y, [60, 80, 100, 120, 140], [0, 50, 100, 150, 200], l, r, 20, 228, (v) => v + "%", (v) => String(v));
    /* 게임 유인 구간 음영 */
    sv("rect", { x: x(55), y: 20, width: x(f) - x(55), height: 208, fill: c("--neg"), opacity: 0.08 }, svg);
    sv("rect", { x: x(cp), y: 20, width: x(145) - x(cp), height: 208, fill: c("--accent"), opacity: 0.09 }, svg);
    tx(svg, (x(55) + x(f)) / 2, 34, "포기·이연 구간", { "text-anchor": "middle", fill: c("--neg-ink"), "font-size": 10, "font-weight": 600 });
    tx(svg, (x(cp) + x(145)) / 2, y(150) + 18, "상한·숨기기", { "text-anchor": "middle", fill: c("--accent"), "font-size": 10, "font-weight": 600 });
    /* 선형 보상선 (0~yMax 범위 안의 점만 연결해 직선 유지) */
    const linPts = [];
    for (let v = 55; v <= 145; v += 0.5) {
      const lv = M.linearBonus(v, f, cp);
      if (lv >= 0 && lv <= yMax) linPts.push([x(v), y(lv)]);
    }
    if (linPts.length > 1) sv("path", { d: path(linPts), fill: "none", stroke: c("--input"), "stroke-width": 2, "stroke-dasharray": "6 4" }, svg);
    /* 꺾인 보상선 (불연속 계단 표현) */
    const kLeft = [[55, 0], [f - 0.1, 0]], kRight = [[f, M.kinkBonus(f, f, cp)], [100, 100], [cp, 150], [145, 150]];
    sv("path", { d: path(kLeft.map((p) => [x(p[0]), y(p[1])])), fill: "none", stroke: c("--accent"), "stroke-width": 2.8 }, svg);
    sv("line", { x1: x(f), x2: x(f), y1: y(0), y2: y(50), stroke: c("--accent"), "stroke-dasharray": "3 3", "stroke-width": 1.4 }, svg);
    sv("path", { d: path(kRight.map((p) => [x(p[0]), y(p[1])])), fill: "none", stroke: c("--accent"), "stroke-width": 2.8 }, svg);
    sv("circle", { cx: x(x1), cy: y(M.kinkBonus(x1, f, cp)), r: 6, fill: c("--accent"), stroke: c("--surface"), "stroke-width": 2 }, svg);
    sv("circle", { cx: x(x1), cy: y(Math.max(0, Math.min(yMax, M.linearBonus(x1, f, cp)))), r: 5, fill: c("--input"), stroke: c("--surface"), "stroke-width": 1.5 }, svg);
    tx(svg, r, 258, "예산 대비 실적 달성률", { "text-anchor": "end", fill: c("--muted"), "font-size": 10.5 });
    tx(svg, l, 12, "보너스 지수(목표=100)", { fill: c("--muted"), "font-size": 10.5 });
    $("jn-x1v").textContent = x1 + "% (내년 " + x2 + "%)";
    $("jn-fv").textContent = f + "%";
    $("jn-cv").textContent = cp + "%";
    put({
      "jn-out": "올해 " + x1 + "% · 내년 " + x2 + "%(2년 합계 200 고정) → 상태: " + G.zone + " · 꺾인 보상선은 실적을 " + (G.bestShift === 0 ? "옮길 유인이 없지만" : (G.bestShift > 0 ? "내년에서 +" + G.bestShift + "%p 당겨오면" : "내년으로 " + Math.abs(G.bestShift) + "%p 미루면") + " 보너스 +" + fmt(G.kinkGain, 1) + "점 증가") + " · 젠센 선형 보상선은 차익 0.0점"
    });
    table("jn-tb", ["보상 방식", "그대로 보고(2년)", "실적 이동 후", "게임 차익", "목표 10% 낮출 때"], [
      ["전통 꺾인 보상", fmt(G.baseKink, 1), fmt(G.bestKink, 1), sg(G.kinkGain, 1), sg(G.sandbagKink, 1)],
      ["젠센 선형 보상", fmt(G.baseLin, 1), fmt(G.baseLin, 1), "0.0", sg(G.sandbagLin, 1)]
    ]);
  }

  /* 3. 채찍효과 (Lee et al. 1997; Chen et al. 2000) */
  const TIER_NM = ["최종 수요", "1단계(완제품)", "2단계(장비)", "3단계(부품)", "4단계(원소재)"];
  function drawBW() {
    const L = +$("bw-l").value, p = +$("bw-p").value, k = +$("bw-k").value;
    const B = M.bullwhipBound(L, p, k), sim = M.bullwhipSim(L, p, k, 36, 7103);
    /* 왼쪽: 단계별 표준편차 배수(정보 단절 vs 최종수요 공유) */
    const fr = frame("bw-fig", 240, "공급망 단계별 변동성 증폭 배수"), svg = fr.svg, l = 42, r = fr.W - 14;
    const top = Math.max(2.5, B.stages[k].decSd * 1.18), y = lin(0, top, 198, 22), bw = (r - l) / (k + 1);
    F.niceTicks(0, top, 4).ticks.filter((v) => v <= top).forEach((v) => { sv("line", { x1: l, x2: r, y1: y(v), y2: y(v), stroke: c("--rule-soft") }, svg); tx(svg, l - 6, y(v) + 4, fmt(v, 1) + "×", { "text-anchor": "end", class: "n", "font-size": 10.5, fill: c("--muted") }); });
    B.stages.forEach((st, i) => {
      const gx = l + i * bw, w = Math.min(34, bw * 0.34);
      sv("rect", { x: gx + bw / 2 - w - 2, y: y(st.decSd), width: w, height: y(0) - y(st.decSd), fill: i === 0 ? c("--mark-muted") : c("--accent"), opacity: 0.88, rx: 2 }, svg);
      tx(svg, gx + bw / 2 - w / 2 - 2, y(st.decSd) - 5, fmt(st.decSd, 2) + "×", { "text-anchor": "middle", class: "n", fill: c("--ink"), "font-weight": 700, "font-size": 10.5 });
      if (i > 0) {
        sv("rect", { x: gx + bw / 2 + 2, y: y(st.cenSd), width: w, height: y(0) - y(st.cenSd), fill: c("--input"), opacity: 0.85, rx: 2 }, svg);
        tx(svg, gx + bw / 2 + w / 2 + 2, y(st.cenSd) - 5, fmt(st.cenSd, 2) + "×", { "text-anchor": "middle", class: "n", fill: c("--input"), "font-weight": 600, "font-size": 10 });
      }
      tx(svg, gx + bw / 2, 216, fr.nar ? (i === 0 ? "수요" : i + "단계") : TIER_NM[i], { "text-anchor": "middle", fill: c("--ink-2"), "font-size": 10.5 });
    });
    tx(svg, l, 12, "표준편차 배수(주황: 정보 단절 · 파랑: 최종수요 공유)", { fill: c("--muted"), "font-size": 10.5 });

    /* 오른쪽/아래: 36개월 시뮬레이션 파동 */
    const fr2 = frame("bw-wave", 210, "36개월 최종 수요와 최상류 발주 파동 비교"), svg2 = fr2.svg, l2 = 42, r2 = fr2.W - 14;
    const d0 = sim.series[0], dk = sim.series[k];
    const allV = d0.concat(dk), lo2 = Math.min(80, Math.floor(Math.min.apply(null, allV) / 10) * 10), hi2 = Math.max(120, Math.ceil(Math.max.apply(null, allV) / 10) * 10);
    const x2 = lin(0, d0.length - 1, l2, r2), y2 = lin(lo2, hi2, 174, 18);
    axes(svg2, x2, y2, [0, 11, 23, 35], F.niceTicks(lo2, hi2, 3).ticks.filter((v) => v >= lo2 && v <= hi2), l2, r2, 18, 174, (v) => (v + 1) + "월", (v) => fmt(v, 0));
    sv("line", { x1: l2, x2: r2, y1: y2(100), y2: y2(100), stroke: c("--rule"), "stroke-dasharray": "4 3" }, svg2);
    sv("path", { d: path(dk.map((v, i) => [x2(i), y2(v)])), fill: "none", stroke: c("--accent"), "stroke-width": 1.9 }, svg2);
    sv("path", { d: path(d0.map((v, i) => [x2(i), y2(v)])), fill: "none", stroke: c("--ink"), "stroke-width": 2.2 }, svg2);
    tx(svg2, l2, 11, "검정: 최종 수요(σ=" + fmt(sim.sds[0], 1) + ") · 주황: " + k + "단계 발주(σ=" + fmt(sim.sds[k], 1) + ", " + fmt(sim.ratios[k], 2) + "배)", { fill: c("--muted"), "font-size": 10.5 });

    $("bw-lv").textContent = L + "개월"; $("bw-pv").textContent = p + "개월"; $("bw-kv").textContent = k + "단계";
    const last = B.stages[k];
    put({
      "bw-out": "단계당 이론 분산 하한 " + fmt(B.single, 2) + "배 → " + k + "단계(정보 단절) 표준편차 " + fmt(last.decSd, 2) + "배(분산 " + fmt(last.decVar, 1) + "배) · 최종수요 공유 시 " + fmt(last.cenSd, 2) + "배로 " + pc(1 - last.cenSd / last.decSd, 0) + " 완화" + (sim.mins[k] < 0 ? " · 아래 그림의 음수 발주(최저 " + fmt(sim.mins[k], 0) + ")는 반품·발주 취소를 막지 않는 규칙이 만든 값이라 실제 크기로 읽지 않습니다" : "")
    });
  }

  /* 4. 공장 물리학(리틀의 법칙 + 킹맨 VUT + TOC) */
  function drawFP() {
    const u = +$("fp-u").value / 100, cv = +$("fp-cv").value, q = +$("fp-q").value;
    const F1 = M.factoryPhysics(u, cv, 1.0, 100, 0.01);
    const F85 = M.factoryPhysics(0.85, cv, 1.0, 100, 0.01);
    const T = M.tocTrap(q, 800, 1.0, 0.4, 360);
    const fr = frame("fp-fig", 265, "가동률에 따른 공정 통과시간(리드타임) 급등 곡선"), svg = fr.svg, l = 48, r = fr.W - (fr.nar ? 14 : 112);
    const x = lin(0.5, 0.97, l, r), maxCt = Math.max(18, Math.min(60, M.factoryPhysics(0.95, cv).ctTotal * 1.15)), y = lin(0, maxCt, 224, 18);
    axes(svg, x, y, [0.5, 0.65, 0.8, 0.9, 0.95], F.niceTicks(0, maxCt, 4).ticks.filter((v) => v <= maxCt), l, r, 18, 224, (v) => pc(v, 0), (v) => fmt(v, 0) + "일");
    const us = []; for (let v = 0.50; v <= 0.966; v += 0.01) us.push(v);
    /* 저변동 기준선(CV=0.5) 비교 */
    sv("path", { d: path(us.map((v) => [x(v), y(Math.min(maxCt, M.factoryPhysics(v, 0.5).ctTotal))])), fill: "none", stroke: c("--input"), "stroke-width": 1.6, "stroke-dasharray": "5 4" }, svg);
    sv("path", { d: path(us.map((v) => [x(v), y(Math.min(maxCt, M.factoryPhysics(v, cv).ctTotal))])), fill: "none", stroke: c("--accent"), "stroke-width": 2.6 }, svg);
    sv("circle", { cx: x(u), cy: y(Math.min(maxCt, F1.ctTotal)), r: 6, fill: c("--accent"), stroke: c("--surface"), "stroke-width": 2 }, svg);
    tx(svg, x(u) - 10, Math.max(28, y(Math.min(maxCt, F1.ctTotal)) - 10), fmt(F1.ctTotal, 1) + "일", { "text-anchor": "end", class: "n", fill: c("--accent"), "font-weight": 700 });
    if (!fr.nar) {
      tx(svg, r + 8, y(Math.min(maxCt, M.factoryPhysics(0.95, cv).ctTotal)) + 4, "현재 CV " + fmt(cv, 1), { fill: c("--accent"), "font-weight": 700, "font-size": 10.5 });
      tx(svg, r + 8, y(Math.min(maxCt, M.factoryPhysics(0.95, 0.5).ctTotal)) + 4, "표준화 CV 0.5", { fill: c("--input"), "font-size": 10.5 });
    }
    tx(svg, r, 254, "병목 가동률", { "text-anchor": "end", fill: c("--muted"), "font-size": 10.5 });
    tx(svg, l, 11, "공정 통과시간 CT(일, 순수가공 1일)", { fill: c("--muted"), "font-size": 10.5 });
    $("fp-uv").textContent = pc(u, 0); $("fp-cvv").textContent = fmt(cv, 1); $("fp-qv").textContent = fmt(q, 0) + "개";
    put({
      "fp-out": "가동률 " + pc(u, 0) + " · CV " + fmt(cv, 1) + " → 대기시간 " + fmt(F1.ctQueue, 1) + "일 · 총 통과시간 " + fmt(F1.ctTotal, 1) + "일 · 재공품(WIP = TH×CT) " + fmt(F1.wip, 0) + "개(" + fmt(F1.wipCash, 1) + "억원 묶임, 85% 대비 " + fmt(F1.ctTotal / F85.ctTotal, 2) + "배)"
    });
    table("fp-tb", ["구분(판매 800개 고정)", "생산 " + fmt(q, 0) + "개", "800개 대비 차이"], [
      ["늘어난 재고", fmt(T.invAdd, 0) + "개", "+" + fmt(T.invAdd, 0) + "개"],
      ["전부원가 영업이익", fmt(T.absProfit, 1) + "억", sg(T.deferredFixed, 1) + "억 (고정비 이연)"],
      ["TOC 처리량 이익", fmt(T.throughputProfit, 1) + "억", "0.0억 (판매 동일)"],
      ["현금흐름", fmt(T.cashFlow, 1) + "억", sg(-T.invAdd * 0.4, 1) + "억 (재료비 묶임)"]
    ]);
  }

  /* 5. 체계적 경영관리 실증 (Bloom et al. 2013 QJE) */
  function drawWM() {
    let s0 = +$("wm-from").value, s1 = +$("wm-to").value;
    if (s1 < s0) { s1 = s0; $("wm-to").value = s1; }
    const W = M.wmsSim(s0, s1);
    const fr = frame("wm-fig", 250, "관리 체계 개선에 따른 가상 공장 영업이익 다리"), svg = fr.svg, l = 16, r = fr.W - 16;
    const steps = [["기존 이익", W.baseOp, 0], ["불량 감축", W.scrapSave, 1], ["가동·산출", W.volOpGain, 1], ["개선 후 이익", W.newOp, 0]];
    const bw = (r - l) / steps.length, hi = Math.max(140, W.newOp * 1.18), y = lin(0, hi, 206, 24);
    let acc = 0;
    steps.forEach((st, i) => {
      const x0 = l + i * bw + bw * 0.16, w = bw * 0.68;
      let a, b;
      if (st[2] === 0) { a = 0; b = st[1]; acc = st[1]; } else { a = acc; b = acc + st[1]; acc = b; }
      sv("rect", { x: x0, y: y(b), width: w, height: Math.max(1, y(a) - y(b)), fill: st[2] === 0 ? c("--total") : c("--pos"), opacity: 0.86, rx: 2 }, svg);
      tx(svg, x0 + w / 2, y(b) - 6, st[2] === 0 ? fmt(st[1], 1) + "억" : sg(st[1], 1) + "억", { "text-anchor": "middle", class: "n", fill: c("--ink"), "font-weight": 700, "font-size": 11 });
      tx(svg, x0 + w / 2, 224, st[0], { "text-anchor": "middle", fill: c("--ink-2"), "font-size": 11 });
      if (i < steps.length - 1) sv("line", { x1: x0 + w, x2: x0 + bw, y1: y(acc), y2: y(acc), stroke: c("--mark-muted"), "stroke-dasharray": "3 3" }, svg);
    });
    tx(svg, l, 244, "가상 공장(매출 1,000억 · 기존 이익 80억 · 투하자본 600억) 예시 · 관리 점수 +1점당 불량 −25%·산출 +4.5%·재고 −12% 가정", { fill: c("--muted"), "font-size": 10 });
    $("wm-fromv").textContent = fmt(s0, 1) + "점"; $("wm-tov").textContent = fmt(s1, 1) + "점";
    put({
      "wm-out": "관리 점수 " + fmt(s0, 1) + " → " + fmt(s1, 1) + " (+" + fmt(W.step, 1) + "점) · 영업이익 " + fmt(W.baseOp, 1) + " → " + fmt(W.newOp, 1) + "억원 (+" + fmt(W.opGain, 1) + "억) · 재고 해제 " + fmt(W.invRelease, 1) + "억원 · ROIC " + pc(W.baseRoic, 1) + " → " + pc(W.newRoic, 1)
    });
  }

  /* 6. 판단의 잡음과 의사결정 위생 (Kahneman·Sibony·Sunstein 2021) */
  const NSIM = 20000; /* 오판율 모의 건수: 표본오차 약 ±0.6%p */
  function drawNS() {
    const bias = +$("ns-b").value, noise = +$("ns-s").value, k = +$("ns-k").value, rho = +$("ns-r").value;
    const N = M.noiseModel(bias, noise, k, rho);
    const e1 = M.committeeErrors(bias, noise, NSIM, 8821), ek = M.committeeErrors(bias, N.noiseSdAvg, NSIM, 8821), ei = M.committeeErrors(bias, N.noiseSdIndep, NSIM, 8821);
    const fr = frame("ns-fig", 265, "심사위원 수와 동조율에 따른 남은 잡음(표준편차)"), svg = fr.svg, l = 48, r = fr.W - (fr.nar ? 14 : 118);
    const x = lin(1, 9, l, r), top = Math.max(noise * 1.12, 15), y = lin(0, top, 224, 18);
    axes(svg, x, y, [1, 3, 5, 7, 9], F.niceTicks(0, top, 4).ticks.filter((v) => v <= top), l, r, 18, 224, (v) => v + "명", (v) => fmt(v, 0) + "억");
    const ks = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    const pIndep = ks.map((m) => [x(m), y(M.noiseModel(bias, noise, m, 0).noiseSdAvg)]);
    const pCorr = ks.map((m) => [x(m), y(M.noiseModel(bias, noise, m, rho).noiseSdAvg)]);
    /* 동조율 바닥선 √ρ · σ */
    if (rho > 0.01) {
      const fl = noise * Math.sqrt(rho);
      sv("line", { x1: l, x2: r, y1: y(fl), y2: y(fl), stroke: c("--neg"), "stroke-dasharray": "4 3", opacity: 0.7 }, svg);
      if (!fr.nar) tx(svg, r + 6, y(fl) + 4, "동조 하한 " + fmt(fl, 1) + "억", { fill: c("--neg-ink"), "font-size": 10 });
    }
    sv("path", { d: path(pIndep), fill: "none", stroke: c("--pos"), "stroke-width": 2.4 }, svg);
    sv("path", { d: path(pCorr), fill: "none", stroke: c("--accent"), "stroke-width": 2.4 }, svg);
    sv("circle", { cx: x(k), cy: y(N.noiseSdIndep), r: 5.5, fill: c("--pos"), stroke: c("--surface"), "stroke-width": 2 }, svg);
    sv("circle", { cx: x(k), cy: y(N.noiseSdAvg), r: 6, fill: c("--accent"), stroke: c("--surface"), "stroke-width": 2 }, svg);
    if (!fr.nar) {
      tx(svg, r + 6, y(M.noiseModel(bias, noise, 9, rho).noiseSdAvg) - 6, "동조 회의 ρ=" + fmt(rho, 1), { fill: c("--accent"), "font-weight": 700, "font-size": 10.5 });
      tx(svg, r + 6, y(M.noiseModel(bias, noise, 9, 0).noiseSdAvg) + 4, "독립 사전 채점", { fill: c("--pos"), "font-weight": 700, "font-size": 10.5 });
    }
    tx(svg, r, 254, "심사위원 수 k", { "text-anchor": "end", fill: c("--muted"), "font-size": 10.5 });
    tx(svg, l, 11, "평균 판단의 잡음 σ(억원)", { fill: c("--muted"), "font-size": 10.5 });
    $("ns-bv").textContent = bias + "억"; $("ns-sv").textContent = noise + "억"; $("ns-kv").textContent = k + "명"; $("ns-rv").textContent = fmt(rho, 1);
    put({
      "ns-out": "1명 총오차(RMSE) " + fmt(N.rmseSingle, 1) + "억(잡음 비중 " + pc(N.noiseShareSingle, 0) + ", 오판율 " + pc(e1.errRate, 1) + ") → " + k + "명 독립 채점 시 잡음 " + fmt(N.noiseSdIndep, 1) + "억(오판율 " + pc(ei.errRate, 1) + ") · 동조 ρ=" + fmt(rho, 1) + " 회의 시 잡음 " + fmt(N.noiseSdAvg, 1) + "억(오판율 " + pc(ek.errRate, 1) + ")"
    });
  }

  /* 7. 전략 성과의 분산분해 (Rumelt · McGahan-Porter · Vanneste · 코스피 실증) */
  function drawSR() {
    const pi = +$("sr-i").value / 100, pf = +$("sr-f").value / 100;
    const E = M.expectedRoa(pi, pf);
    const fr = frame("sr-fig", 250, "연구별 영업 ROA 분산분해 비교"), svg = fr.svg, l = fr.nar ? 132 : 210, r = fr.W - 14;
    const x = lin(0, 100, l, r), rows = M.STRAT_BENCH, rh = 34;
    const cols = [["ind", c("--input"), "업종"], ["iy", c("--pos"), "업종×연도"], ["corp", c("--total"), "본사·그룹"], ["firm", c("--accent"), "기업·사업부"], ["other", c("--mark-muted"), "연도·일시 변동"]];
    rows.forEach((d, i) => {
      const yy = 26 + i * rh;
      tx(svg, l - 8, yy + 15, fr.nar ? d.name.replace(/\(.*\)/, "").trim() : d.name, { "text-anchor": "end", fill: i === rows.length - 1 ? c("--ink") : c("--ink-2"), "font-weight": i === rows.length - 1 ? 700 : 500, "font-size": fr.nar ? 10 : 11 });
      let acc = 0;
      cols.forEach(([k, col]) => {
        const v = d[k]; if (v <= 0.05) return;
        const x0 = x(acc), w = x(acc + v) - x0;
        sv("rect", { x: x0, y: yy, width: Math.max(1, w - 0.8), height: 22, fill: col, opacity: k === "other" ? 0.35 : 0.88, rx: 1 }, svg);
        if (w >= 30) tx(svg, x0 + w / 2, yy + 15, fmt(v, 0) + "%", { "text-anchor": "middle", class: "n", fill: k === "other" ? c("--ink-2") : "#fff", "font-weight": 700, "font-size": 10 });
        acc += v;
      });
    });
    [0, 25, 50, 75, 100].forEach((v) => tx(svg, x(v), 26 + rows.length * rh + 14, v + "%", { "text-anchor": "middle", class: "n", "font-size": 10, fill: c("--muted") }));
    /* 범례 */
    let lx = l;
    cols.forEach(([, col, lab]) => {
      sv("rect", { x: lx, y: 6, width: 9, height: 9, fill: col, opacity: lab.indexOf("일시") >= 0 ? 0.4 : 0.9, rx: 2 }, svg);
      tx(svg, lx + 13, 14, lab, { fill: c("--muted"), "font-size": 10 });
      lx += fr.nar ? 62 : 84;
    });
    $("sr-iv").textContent = "상위 " + fmt((1 - pi) * 100, 0) + "%";
    $("sr-fv").textContent = "상위 " + fmt((1 - pf) * 100, 0) + "%";
    put({
      "sr-out": "코스피 제조업 평균 ROA 3.78% + 업종 몫(" + sg(E.dInd, 2) + "%p, σ=1.24%p) + 업종 안 회사 몫(" + sg(E.dFirm, 2) + "%p, σ=3.91%p) = 기대 ROA " + fmt(E.roa, 2) + "%"
    });
  }

  function all() { drawST(); drawJN(); drawBW(); drawFP(); drawWM(); drawNS(); drawSR(); }
  all();
  [["st-ds", drawST], ["st-b1", drawST], ["st-b2", drawST],
   ["jn-x1", drawJN], ["jn-f", drawJN], ["jn-c", drawJN],
   ["bw-l", drawBW], ["bw-p", drawBW], ["bw-k", drawBW],
   ["fp-u", drawFP], ["fp-cv", drawFP], ["fp-q", drawFP],
   ["wm-from", drawWM], ["wm-to", drawWM],
   ["ns-b", drawNS], ["ns-s", drawNS], ["ns-k", drawNS], ["ns-r", drawNS],
   ["sr-i", drawSR], ["sr-f", drawSR]].forEach((q) => $(q[0]).addEventListener("input", q[1]));
  F.onRedraw(all);
  if (window.Report) {
    Report.toc("#toc", ".rpt-body > section");
    Report.reveal("[data-rv]");
  }
})();
