/* 이익의 차이는 업종 탓인가, 회사 실력인가(tools/profit-var.html) 화면.
   계산은 assets/engines/profitvar.js, 자료는 assets/data/capex-panel.js */
(function () {
  "use strict";
  const F = window.Fin, P = window.ProfitVar, D = window.CapexPanelData, R = window.Report, $ = F.$, NS = "http://www.w3.org/2000/svg";
  if (!F || !P || !D) return;
  const c = (n) => F.css(n);
  const sv = (tag, a, p) => { const e = document.createElementNS(NS, tag); for (const k in a) if (a[k] !== null && a[k] !== undefined) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const tx = (p, x, y, s, a) => { const e = sv("text", Object.assign({ x: x, y: y, fill: c("--ink-2"), "font-size": 11 }, a || {}), p); e.textContent = s; return e; };
  const lin = (d0, d1, r0, r1) => (v) => r0 + (v - d0) / (d1 - d0) * (r1 - r0);
  const fmt = (v, d) => (v < 0 ? "−" : "") + Math.abs(v).toLocaleString("ko-KR", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  const sg = (v, d) => (v > 0 ? "+" : "") + fmt(v, d);
  const pct = (v, d) => fmt(v * 100, d === undefined ? 1 : d) + "%";
  const pp = (v, d) => sg(v * 100, d === undefined ? 2 : d) + "%p";
  function frame(id, H, label) {
    const host = $(id); host.textContent = "";
    const W = Math.max(300, Math.round(host.clientWidth || 680));
    return { svg: sv("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": label }, host), W: W, nar: W < 560 };
  }

  const A = P.analyze(D), M = D.meta, w0 = A.w0, r0 = A.r0, w3 = A.w3, sz0 = A.sz0;
  const ratio = w0.share.firm / w0.share.ind;
  const sdRatio = w0.sdShare.firm / w0.sdShare.ind;
  const biasRatio = w0.naive.iyIncr / w0.share.iy;
  const byInd = (k) => A.inds.find((d) => d.ind === k), sdOf = (k) => fmt(byInd(k).sd * 100, 1), rk = (k) => fmt(byInd(k).rank3, 2);
  /* 업종 지도의 기준선: 두 축 모두 업종이 비어 있는 구간에 그었다 */
  const SD_LINE = 5.5, RK_LINE = 0.48;

  /* ---------- 표지 메타와 히어로 그래프 ---------- */
  $("hm-n").textContent = M.n_firms + "곳 · " + w0.N.toLocaleString("ko-KR") + "건 (" + M.years[0] + "~" + M.years[1] + ")";
  const hero = document.querySelector(".rpt-hero");
  if (hero && R && R.heroFig) {
    R.heroFig(hero, {
      type: "rows", title: "이익률(ROA) 차이는 어디서 왔나", unit: "차이 전체 = 100%", dec: 1, suffix: "%", max: 52,
      data: [
        { l: "오래가는 회사 차이", s: "3년 뒤에도 남는 회사 간 차이", v: w0.share.firm * 100, hi: true },
        { l: "일시적인 차이", s: "3년 안에 사라진 차이", v: w0.share.err * 100 },
        { l: "업종", s: "제조업 23개 업종의 차이", v: w0.share.ind * 100 },
        { l: "연도", s: "모든 회사가 함께 겪은 경기", v: w0.share.year * 100 },
        { l: "업종 × 연도", s: "그해 그 업종만의 호황·불황", v: w0.share.iy * 100 }
      ]
    });
  }

  /* ---------- 요약 카드와 질문 표 ---------- */
  const tk = $("tk");
  [
    ["업종보다 회사 차이가 큽니다", "이익률 차이의 " + pct(w0.share.firm) + "가 3년 뒤에도 남는 회사 간 차이였고, 업종 차이는 " + pct(w0.share.ind) + "였습니다. 이익률로 바꾸면(표준편차) 회사 " + fmt(w0.sdPp.firm * 100, 2) + "%p, 업종 " + fmt(w0.sdPp.ind * 100, 2) + "%p로 " + fmt(sdRatio, 1) + "배입니다."],
    ["흔한 계산법은 업종 비중을 " + fmt(w0.naive.ind / w0.share.ind, 1) + "배로 키웁니다", "우연한 차이와 같은 회사의 반복이 업종 차이로 계산되기 때문입니다. 바로잡으면 업종은 " + pct(w0.naive.ind) + "에서 " + pct(w0.share.ind) + "로, 업종×연도는 " + pct(w0.naive.iyIncr) + "에서 " + pct(w0.share.iy) + "로 줄어듭니다."],
    ["회사 간 차이는 업종마다 다릅니다", "전자부품은 회사 간 차이(표준편차 " + sdOf(26) + "%p)가 가장 크고, 식료품(순위 상관 " + rk(10) + ")·의복(" + rk(14) + ")·의약품(" + rk(21) + ")은 3년 뒤에도 순위가 가장 비슷합니다. 펄프·종이(" + rk(17) + ")와 1차 금속(" + rk(24) + ")은 순위가 더 많이 바뀝니다."]
  ].forEach((q) => { const d = F.el("div"); d.append(F.el("b", { text: q[0] }), F.el("p", { text: q[1] })); tk.appendChild(d); });

  const qa = $("qa-tb");
  [
    ["이익 차이는 업종 탓인가, 회사 실력인가", "이익률 차이를 연도, 업종, 업종×연도, 회사, 일시적인 차이로 나눔", "회사 " + pct(w0.share.firm) + ", 업종 " + pct(w0.share.ind) + ". 회사 크기 차이를 빼도 회사 " + pct(sz0.share.firm)],
    ["흔한 계산법은 왜 틀리나", "업종 평균만 비교한 값과 문제 두 가지를 바로잡은 값을 비교", "업종 " + pct(w0.naive.ind) + " → " + pct(w0.share.ind) + ", 업종×연도 " + pct(w0.naive.iyIncr) + " → " + pct(w0.share.iy) + "(" + fmt(biasRatio, 1) + "배 과대추정)"],
    ["회사 간 차이가 큰 업종은 어디인가", "업종 13개의 이익률 표준편차와 3년 뒤 순위 상관", "차이가 가장 큰 업종: 전자부품(" + sdOf(26) + "%p) · 순위가 가장 오래가는 업종: 식료품(" + rk(10) + ") · 가장 많이 바뀌는 업종: 펄프·종이(" + rk(17) + ")"],
    ["올해 상위 20%는 3년 뒤에도 상위 20%인가", "올해와 3년 뒤의 순위 구간을 비교(2,744건)", "상위 20%에 남음 " + pct(A.trans.pct[4][4]) + " (상위 40% 안 " + pct(A.trans.pct[4][4] + A.trans.pct[4][3]) + "), 하위 20%에 남음 " + pct(A.trans.pct[0][0])],
    ["큰 회사라서 잘 버는 것인가", "총자산 순서로 열 묶음을 만들고 묶음 평균을 뺀 뒤 다시 계산", "가장 작은 묶음 " + pct(A.sizes[0].mean) + ", 가장 큰 묶음 " + pct(A.sizes[9].mean) + ". 크기 차이를 빼도 회사 " + pct(sz0.share.firm)]
  ].forEach((q) => { const tr = F.el("tr"); tr.append(F.el("th", { text: q[0] }), F.el("td", { text: q[1] }), F.el("td", { text: q[2] })); qa.appendChild(tr); });

  /* ---------- Q1: 해외 선행연구 vs 코스피 446곳 누적 가로 막대 ---------- */
  const modeSel = $("pv-mode");
  const MODES = {
    w0: { d: w0, label: "코스피 제조업 446곳 (기본)" },
    r0: { d: r0, label: "코스피 제조업 446곳 (조정 없음)" },
    w3: { d: w3, label: "코스피 제조업 446곳 (3년 뒤 이익률)" },
    sz0: { d: sz0, label: "코스피 제조업 446곳 (크기 차이 뺌)" }
  };

  function drawQ1() {
    const m = MODES[modeSel.value] || MODES.w0, d = m.d;
    const rows = [
      { name: m.label, ind: d.share.ind * 100, iy: d.share.iy * 100, corp: 0, firm: d.share.firm * 100, other: (d.share.year + d.share.err) * 100, hi: true }
    ].concat(P.BENCH);
    const fr = frame("f-bench", 285, "미국 연구와 코스피 제조업 446곳의 이익률 차이 비교"), s = fr.svg, W = fr.W;
    const l = fr.nar ? 96 : 214, r2 = W - 12, top = 16, rowH = 44;
    const x = lin(0, 100, l, r2);
    const cols = [
      { k: "ind", name: "업종", col: c("--accent") },
      { k: "iy", name: "업종×연도", col: "color-mix(in srgb, var(--accent) 45%, var(--surface))" },
      { k: "corp", name: "그룹·본사", col: c("--pos") },
      { k: "firm", name: fr.nar ? "회사" : "회사·사업부", col: c("--input") },
      { k: "other", name: fr.nar ? "그 밖" : "연도·일시적인 차이", col: c("--mark-muted") }
    ];
    [0, 20, 40, 60, 80, 100].forEach((v) => {
      sv("line", { x1: x(v), x2: x(v), y1: top, y2: top + rows.length * rowH - 6, stroke: c("--rule-soft") }, s);
      tx(s, x(v), top + rows.length * rowH + 8, v + "%", { "text-anchor": "middle", "font-size": 9.5, fill: c("--muted"), class: "n" });
    });
    const shortRow = (nm) => nm
      .replace("코스피 제조업 446곳 (기본)", "코스피 (기본)")
      .replace("코스피 제조업 446곳 (조정 없음)", "코스피 (조정 없음)")
      .replace("코스피 제조업 446곳 (3년 뒤 이익률)", "코스피 (3년뒤)")
      .replace("코스피 제조업 446곳 (크기 차이 뺌)", "코스피 (크기 뺌)")
      .replace("Rumelt (1991, 미국 제조업)", "Rumelt '91")
      .replace("McGahan·Porter (1997, 미국 전체)", "M·P '97 전체")
      .replace("McGahan·Porter (1997, 미국 제조업)", "M·P '97 제조")
      .replace("Vanneste (2017, 16편 메타분석)", "Vanneste '17");
    rows.forEach((row, i) => {
      const y = top + i * rowH, bh = row.hi ? 24 : 20, by = y + (rowH - bh) / 2 - 4;
      const lbl = fr.nar ? shortRow(row.name) : row.name;
      tx(s, l - 8, by + bh / 2 + 4, lbl, { "text-anchor": "end", "font-size": fr.nar ? 9.5 : 10.5, fill: row.hi ? c("--ink") : c("--ink-2"), "font-weight": row.hi ? 700 : 400 });
      let acc = 0;
      cols.forEach((seg) => {
        const val = row[seg.k] || 0;
        if (val <= 0.05) return;
        const x0 = x(acc), x1 = x(Math.min(100, acc + val));
        sv("rect", { x: x0, y: by, width: Math.max(1, x1 - x0), height: bh, fill: seg.col, opacity: row.hi ? 0.96 : 0.78, stroke: c("--surface"), "stroke-width": 0.8 }, s);
        if (val >= (fr.nar ? 11 : 7.5)) {
          const lightBg = seg.k === "iy" || seg.k === "other";
          tx(s, (x0 + x1) / 2, by + bh / 2 + 4, fmt(val, 1) + "%", { "text-anchor": "middle", "font-size": fr.nar ? 8.5 : 9.5, fill: lightBg ? c("--ink") : "#fff", "font-weight": 600, class: "n" });
        }
        acc += val;
      });
    });
    /* 범례 */
    let lx = l, ly = top + rows.length * rowH + 26;
    cols.forEach((seg) => {
      const wItem = fr.nar ? 82 : 108;
      if (lx + wItem > W) { lx = l; ly += 16; }
      sv("rect", { x: lx, y: ly - 8, width: 10, height: 10, fill: seg.col, rx: 2 }, s);
      tx(s, lx + 14, ly, seg.name, { "font-size": 10 });
      lx += wItem;
    });
    const out = $("q1-out"); out.textContent = "";
    out.append(m.label + ": 평균 이익률 ", F.el("b", { text: pct(d.mean, 2) }), " · 표준편차 ", F.el("b", { text: fmt(d.sd * 100, 2) + "%p" }), " · 회사 ", F.el("b", { text: pct(d.share.firm) }), " (이익률로 ", fmt(d.sdPp.firm * 100, 2), "%p), 업종 ", F.el("b", { text: pct(d.share.ind) }), " (", fmt(d.sdPp.ind * 100, 2), "%p). 비중은 ", F.el("b", { text: fmt(d.share.firm / d.share.ind, 1) + "배" }));
  }

  /* 두 착시를 차례로 뺀 표: 단순 → 칸 수만 고침 → 회사 반복까지 고침 */
  const btb = $("bias-tb"), nr = w0.shareNoRepeat;
  btb.appendChild(F.el("thead", null, [F.el("tr", null, ["항목", "흔한 계산법", "첫째 문제만 고침", "둘 다 고침"].map((h) => F.el("th", { text: h })))]));
  btb.appendChild(F.el("tbody", null, [["업종", w0.naive.ind, nr.ind, w0.share.ind], ["업종×연도", w0.naive.iyIncr, nr.iy, w0.share.iy], ["연도", w0.naive.year, nr.year, w0.share.year]].map((q) => F.el("tr", null, [F.el("th", { text: q[0] })].concat(q.slice(1).map((v) => F.el("td", { text: pct(v, 2) })))))));

  /* ---------- Q2: 단순 SS/SST vs 헨더슨 1법 비교 ---------- */
  function drawQ2() {
    const items = [
      { l: "연도 (7개 해)", naive: w0.naive.year * 100, unbiased: w0.share.year * 100 },
      { l: "업종 (23개)", naive: w0.naive.ind * 100, unbiased: w0.share.ind * 100 },
      { l: "업종×연도 (161칸)", naive: w0.naive.iyIncr * 100, unbiased: w0.share.iy * 100 },
      { l: "세 항목 합계", naive: w0.naive.iyTot * 100, unbiased: (w0.share.year + w0.share.ind + w0.share.iy) * 100 }
    ];
    const fr = frame("f-bias", 240, "흔한 계산법과 바로잡은 계산법의 비중 비교"), s = fr.svg, W = fr.W;
    const l = fr.nar ? 136 : 196, r2 = W - 52, top = 14, rowH = 48;
    const maxV = Math.ceil(Math.max(w0.naive.iyTot * 100, 15));
    const x = lin(0, maxV, l, r2);
    [0, 5, 10, 15].filter((v) => v <= maxV).forEach((v) => {
      sv("line", { x1: x(v), x2: x(v), y1: top, y2: top + items.length * rowH - 6, stroke: c("--rule-soft") }, s);
      tx(s, x(v), top + items.length * rowH + 8, v + "%", { "text-anchor": "middle", "font-size": 9.5, fill: c("--muted"), class: "n" });
    });
    items.forEach((it, i) => {
      const y = top + i * rowH;
      tx(s, l - 8, y + 20, it.l, { "text-anchor": "end", "font-size": fr.nar ? 9.5 : 10.5, fill: i === 2 ? c("--ink") : c("--ink-2"), "font-weight": i === 2 ? 700 : 400 });
      sv("rect", { x: l, y: y + 4, width: Math.max(1, x(it.naive) - l), height: 13, fill: c("--mark-muted"), rx: 1.5 }, s);
      tx(s, x(it.naive) + 5, y + 14, fmt(it.naive, 2) + "%", { "font-size": 9.5, fill: c("--muted"), class: "n" });
      sv("rect", { x: l, y: y + 20, width: Math.max(1, x(it.unbiased) - l), height: 13, fill: i === 2 ? c("--accent") : c("--input"), rx: 1.5 }, s);
      tx(s, x(it.unbiased) + 5, y + 30, fmt(it.unbiased, 2) + "%", { "font-size": 9.5, fill: i === 2 ? c("--accent") : c("--ink"), "font-weight": 700, class: "n" });
    });
    const ly = top + items.length * rowH + 26;
    sv("rect", { x: l, y: ly - 8, width: 10, height: 10, fill: c("--mark-muted"), rx: 2 }, s);
    tx(s, l + 14, ly, "흔한 계산법", { "font-size": 10 });
    sv("rect", { x: l + (fr.nar ? 165 : 210), y: ly - 8, width: 10, height: 10, fill: c("--input"), rx: 2 }, s);
    tx(s, l + (fr.nar ? 179 : 224), ly, "바로잡은 계산법", { "font-size": 10 });
  }

  /* ---------- Q3: 업종별 격차(SD) × 3년 순위 유지 산점도 & 표 ---------- */
  function drawQ3() {
    const inds = A.inds;
    const fr = frame("f-ind", 320, "주요 13개 제조 업종의 ROA 표준편차(회사 간 격차)와 3년 순위 상관"), s = fr.svg, W = fr.W;
    const l = 52, r2 = W - 18, top = 22, bot = 272;
    const x = lin(2.8, 8.6, l, r2), y = lin(0.1, 0.8, bot, top);
    [0.2, 0.4, 0.6, 0.8].forEach((v) => {
      sv("line", { x1: l, x2: r2, y1: y(v), y2: y(v), stroke: c("--rule-soft") }, s);
      tx(s, l - 6, y(v) + 4, fmt(v, 1), { "text-anchor": "end", "font-size": 9.5, fill: c("--muted"), class: "n" });
    });
    [3, 4, 5, 6, 7, 8].forEach((v) => {
      sv("line", { x1: x(v), x2: x(v), y1: top, y2: bot, stroke: c("--rule-soft") }, s);
      tx(s, x(v), bot + 15, v + "%p", { "text-anchor": "middle", "font-size": 9.5, fill: c("--muted"), class: "n" });
    });
        sv("line", { x1: x(SD_LINE), x2: x(SD_LINE), y1: top, y2: bot, stroke: c("--accent"), "stroke-dasharray": "4 3", opacity: 0.45 }, s);
    sv("line", { x1: l, x2: r2, y1: y(RK_LINE), y2: y(RK_LINE), stroke: c("--accent"), "stroke-dasharray": "4 3", opacity: 0.45 }, s);
    tx(s, r2 - 4, top + 12, "차이 크고 순위 유지", { "text-anchor": "end", "font-size": 9.5, fill: c("--accent"), "font-weight": 600 });
    tx(s, l + 6, bot - 8, "차이 작고 순위 바뀜", { "font-size": 9.5, fill: c("--muted") });

    /* 원 자체의 영역도 장애물로 미리 등록해 라벨이 다른 점을 덮지 않게 한다 */
    const pts = inds.map((d) => ({ d: d, cx: x(d.sd * 100), cy: y(d.rank3), rad: 4.5 + Math.sqrt(d.n) * 0.35 }));
    const boxes = pts.map((p) => ({ x: p.cx - p.rad - 2, y: p.cy - p.rad - 2, w: p.rad * 2 + 4, h: p.rad * 2 + 4 }));
    const shortName = (n) => n.replace("전자부품·컴퓨터·통신", "전자부품").replace("고무·플라스틱", "고무·플라").replace("비금속 광물", "비금속").replace("기타 운송장비", "기타운송");
    pts.forEach((p) => {
      const d = p.d, cx = p.cx, cy = p.cy, rad = p.rad;
      const hi = d.ind === 26 || d.ind === 21 || d.ind === 30 || d.ind === 24 || d.ind === 23 || d.ind === 10;
      const col = d.rank3 >= RK_LINE && d.sd * 100 >= SD_LINE ? c("--accent") : d.rank3 < RK_LINE ? c("--neg") : c("--input");
      sv("circle", { cx: cx, cy: cy, r: rad, fill: col, "fill-opacity": hi ? 0.85 : 0.55, stroke: c("--surface"), "stroke-width": 1.2 }, s);
      const lb = shortName(d.name);
      const lw = lb.length * 10.5;
      const rightFirst = d.ind !== 28;
      const cands = rightFirst ? [
        { tx: cx + rad + 5, ty: cy + 3.5, an: "start", bx: cx + rad + 5, by: cy - 7 },
        { tx: cx - rad - 5, ty: cy + 3.5, an: "end", bx: cx - rad - 5 - lw, by: cy - 7 },
        { tx: cx, ty: cy - rad - 5, an: "middle", bx: cx - lw / 2, by: cy - rad - 16 },
        { tx: cx, ty: cy + rad + 13, an: "middle", bx: cx - lw / 2, by: cy + rad + 2 }
      ] : [
        { tx: cx - rad - 5, ty: cy + 3.5, an: "end", bx: cx - rad - 5 - lw, by: cy - 7 },
        { tx: cx, ty: cy - rad - 5, an: "middle", bx: cx - lw / 2, by: cy - rad - 16 },
        { tx: cx, ty: cy + rad + 13, an: "middle", bx: cx - lw / 2, by: cy + rad + 2 },
        { tx: cx + rad + 5, ty: cy + 3.5, an: "start", bx: cx + rad + 5, by: cy - 7 }
      ];
      for (let k = 0; k < cands.length; k++) {
        const q = cands[k];
        if (q.bx < l || q.bx + lw > r2 || q.by < top - 4 || q.by + 13 > bot + 4) continue;
        if (!boxes.some((o) => q.bx < o.x + o.w && q.bx + lw > o.x && q.by < o.y + o.h && q.by + 13 > o.y)) {
          boxes.push({ x: q.bx, y: q.by, w: lw, h: 13 });
          tx(s, q.tx, q.ty, lb, { "text-anchor": q.an, "font-size": 10, fill: hi ? c("--ink") : c("--ink-2"), "font-weight": hi ? 700 : 400 });
          break;
        }
      }
    });
    tx(s, r2, 308, "같은 업종 회사 간 이익률 차이(표준편차, %p) →", { "text-anchor": "end", "font-size": 10, fill: c("--muted") });
    tx(s, l + 4, top - 8, "↑ 3년 뒤에도 순위가 비슷한 정도(순위 상관)", { "font-size": 10, fill: c("--muted") });
  }

  /* 업종 표 */
  const itb = $("ind-tb");
  itb.appendChild(F.el("thead", null, [F.el("tr", null, ["업종", "자료 수", "평균 이익률", "표준편차", "하위 25% ~ 상위 25%", "3년 뒤 순위 상관", "1%p 중 3년 뒤 남은 크기", "유형"].map((h) => F.el("th", { text: h })))]));
  const itbody = F.el("tbody");
  A.inds.forEach((d) => {
    const tr = F.el("tr");
    const kind = "차이 " + (d.sd * 100 >= SD_LINE ? "큼" : "작음") + " · 순위 " + (d.rank3 >= RK_LINE ? "유지" : "바뀜");
    tr.appendChild(F.el("th", { text: d.name + " (" + d.ind + ")" }));
    [d.n + "건", pct(d.mean, 2), fmt(d.sd * 100, 2) + "%p", pct(d.q25, 1) + " ~ " + pct(d.q75, 1), fmt(d.rank3, 2), fmt(d.slope3, 2) + "%p", kind].forEach((v) => tr.appendChild(F.el("td", { text: v })));
    itbody.appendChild(tr);
  });
  itb.appendChild(itbody);

  /* ---------- Q4: 5×5 5분위 3년 전이 히트맵 ---------- */
  function drawQ4() {
    const M5 = A.trans.pct, labs = ["하위 20%", "20~40%", "40~60%", "60~80%", "상위 20%"];
    const fr = frame("f-trans", 268, "올해 ROA 5분위에서 3년 뒤 ROA 5분위로의 전이 확률 행렬"), s = fr.svg, W = fr.W;
    const padL = fr.nar ? 86 : 112, padT = 40, cw = Math.min(82, (W - padL - 16) / 5), ch = 38;
    const x0 = padL + Math.max(0, (W - padL - 16 - cw * 5) / 2);
    tx(s, x0 + cw * 2.5, 14, "3년 뒤 순위 →", { "text-anchor": "middle", "font-size": 10.5, fill: c("--muted"), "font-weight": 600 });
    labs.forEach((lb, j) => tx(s, x0 + cw * j + cw / 2, padT - 8, fr.nar ? "Q" + (j + 1) : lb, { "text-anchor": "middle", "font-size": 10, fill: c("--ink-2") }));
    for (let i = 0; i < 5; i++) {
      const y = padT + ch * i;
      tx(s, x0 - 8, y + ch / 2 + 4, fr.nar ? labs[i] : "올해 " + labs[i], { "text-anchor": "end", "font-size": 10, fill: c("--ink-2") });
      for (let j = 0; j < 5; j++) {
        const v = M5[i][j], x = x0 + cw * j, diag = i === j;
        const mix = Math.min(86, Math.round(v * 165));
        const fill = "color-mix(in srgb, " + (diag ? "var(--accent)" : "var(--input)") + " " + mix + "%, var(--surface))";
        sv("rect", { x: x + 1, y: y + 1, width: cw - 2, height: ch - 2, fill: fill, rx: 3, stroke: diag ? c("--accent") : c("--rule-soft"), "stroke-width": diag ? 1.4 : 0.8 }, s);
        tx(s, x + cw / 2, y + ch / 2 + 4, pct(v, 1), { "text-anchor": "middle", "font-size": 11, fill: v > 0.34 ? "#fff" : c("--ink"), "font-weight": diag ? 700 : 500, class: "n" });
      }
    }
    tx(s, x0 + cw * 2.5, padT + ch * 5 + 20, "순위가 우연이라면 모든 칸이 20% · 주황 테두리 = 같은 구간에 남음", { "text-anchor": "middle", "font-size": 10, fill: c("--muted") });
  }

  /* ---------- Q5: 자산 규모 10분위 막대 + 우리 회사 ROA 진단기 ---------- */
  function drawSize() {
    const sz = A.sizes;
    const fr = frame("f-size", 220, "자산 규모 10분위별 평균 ROA"), s = fr.svg, W = fr.W;
    const l = 48, r2 = W - 12, top = 16, bot = 178;
    const vals = sz.map((d) => d.mean * 100), ty = F.niceTicks(Math.min(-1, Math.min.apply(null, vals)), Math.max(6, Math.max.apply(null, vals)), 5);
    const y = lin(ty.lo, ty.hi, bot, top), gw = (r2 - l) / sz.length;
    ty.ticks.forEach((t) => {
      sv("line", { x1: l, x2: r2, y1: y(t), y2: y(t), stroke: Math.abs(t) < 1e-12 ? c("--ink-2") : c("--rule-soft") }, s);
      tx(s, l - 6, y(t) + 4, fmt(t, 0) + "%", { "text-anchor": "end", "font-size": 9.5, fill: c("--muted"), class: "n" });
    });
    sz.forEach((d, i) => {
      const v = d.mean * 100, x0 = l + gw * i + gw * 0.16, bw = gw * 0.68;
      sv("rect", { x: x0, y: Math.min(y(v), y(0)), width: bw, height: Math.max(1.5, Math.abs(y(v) - y(0))), fill: v < 0 ? c("--neg") : i >= 8 ? c("--accent") : c("--input"), rx: 1.5 }, s);
      tx(s, x0 + bw / 2, v >= 0 ? y(v) - 4 : y(v) + 11, fmt(v, 1), { "text-anchor": "middle", "font-size": fr.nar ? 8.5 : 9.5, fill: c("--ink"), class: "n" });
      tx(s, x0 + bw / 2, bot + 15, i === 0 ? "1(소형)" : i === 9 ? "10(대형)" : String(d.size), { "text-anchor": "middle", "font-size": fr.nar ? 8.5 : 9.5, fill: c("--muted"), class: "n" });
    });
    tx(s, r2, bot + 34, "총자산이 큰 회사 →", { "text-anchor": "end", "font-size": 10, fill: c("--muted") });
  }

  /* 우리 회사 진단기 컨트롤 */
  const diagInd = $("diag-ind"), diagRoa = $("diag-roa"), diagRoaVal = $("diag-roa-v");
  A.inds.forEach((d) => {
    const o = F.el("option", { text: d.name + " (평균 " + pct(d.mean, 1) + ", 표준편차 " + fmt(d.sd * 100, 1) + "%p)" });
    o.value = d.ind;
    if (d.ind === 26) o.selected = true;
    diagInd.appendChild(o);
  });

  function drawDiag() {
    const indRow = A.inds.find((d) => d.ind === +diagInd.value) || A.inds[0];
    const myRoa = (+diagRoa.value) / 100;
    diagRoaVal.textContent = sg(myRoa * 100, 1) + "%";
    const r = P.diagnose(indRow, w0.mean, myRoa);
    const fr = frame("f-diag", 210, "우리 회사 ROA의 전체 평균, 업종 효과, 회사 격차 분해 및 3년 뒤 예상 ROA"), s = fr.svg, W = fr.W;
    const l = fr.nar ? 110 : 148, r2 = W - 56, top = 16, rowH = 38;
    const pts = [0, r.overallMean * 100, r.indMean * 100, myRoa * 100, r.pred3 * 100];
    const lo = Math.min(-4, Math.floor(Math.min.apply(null, pts) - 2));
    const hi = Math.max(12, Math.ceil(Math.max.apply(null, pts) + 2));
    const x = lin(lo, hi, l, r2);
    F.niceTicks(lo, hi, 5).ticks.forEach((t) => {
      sv("line", { x1: x(t), x2: x(t), y1: top, y2: top + rowH * 4 - 4, stroke: Math.abs(t) < 1e-12 ? c("--ink-2") : c("--rule-soft") }, s);
      tx(s, x(t), top + rowH * 4 + 12, fmt(t, 0) + "%", { "text-anchor": "middle", "font-size": 9.5, fill: c("--muted"), class: "n" });
    });
    const steps = [
      { lb: "① 제조업 평균", a: 0, b: r.overallMean * 100, col: c("--mark-muted"), val: pct(r.overallMean, 2) },
      { lb: "② 업종 차이 (" + indRow.name.split("·")[0] + ")", a: r.overallMean * 100, b: r.indMean * 100, col: c("--accent"), val: pp(r.indEff, 2) },
      { lb: "③ 회사 차이", a: r.indMean * 100, b: myRoa * 100, col: r.firmGap >= 0 ? c("--input") : c("--neg"), val: pp(r.firmGap, 2) },
      { lb: "④ 3년 뒤 계산값", a: 0, b: r.pred3 * 100, col: c("--pos"), val: pct(r.pred3, 2) }
    ];
    steps.forEach((st, i) => {
      const y = top + i * rowH, xA = Math.min(x(st.a), x(st.b)), xB = Math.max(x(st.a), x(st.b));
      tx(s, l - 8, y + 18, st.lb, { "text-anchor": "end", "font-size": fr.nar ? 9.5 : 10.5, fill: i === 2 || i === 3 ? c("--ink") : c("--ink-2"), "font-weight": i >= 2 ? 700 : 400 });
      sv("rect", { x: xA, y: y + 6, width: Math.max(2, xB - xA), height: 18, fill: st.col, rx: 2 }, s);
      tx(s, xB + 5, y + 19, st.val, { "font-size": 10, fill: c("--ink"), "font-weight": 600, class: "n" });
    });
    const out = $("diag-out"); out.textContent = "";
    out.append("지금 이익률 ", F.el("b", { text: pct(myRoa, 1) }), " = 제조업 평균 ", pct(r.overallMean, 2), " ", F.el("b", { text: pp(r.indEff, 2) }), " (업종 차이) ", F.el("b", { text: pp(r.firmGap, 2) }), " (회사 차이, 표준편차의 ", fmt(r.z, 2), "배). 이 업종에서는 1%p 차이가 3년 뒤 ", fmt(indRow.slope3, 2), "%p 남았습니다. 이 비율로 계산한 3년 뒤 이익률은 ", F.el("b", { text: pct(r.pred3, 2) }), "입니다.");
  }

  /* ---------- 전체 렌더 및 이벤트 ---------- */
  function drawAll() { drawQ1(); drawQ2(); drawQ3(); drawQ4(); drawSize(); drawDiag(); }
  modeSel.addEventListener("change", drawQ1);
  diagInd.addEventListener("change", drawDiag);
  diagRoa.addEventListener("input", drawDiag);
  if (R) R.cites("#src-tb");
  drawAll();
  F.onRedraw(drawAll);
  if (R) { R.toc("#toc", ".rpt-body section[id]"); R.reveal("[data-rv]"); }
})();
