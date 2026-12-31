/* IFRS 18 화면: 그림과 표를 assets/engines/ifrs18.js(자료와 계산)로 그린다 */
(function () {
  "use strict";
  const F = window.Fin, C = window.Ifrs18, R = window.Report;
  if (!F || !C || !document.getElementById("c-q")) return;
  const $ = F.$, D = C.DATA, P = D.p, Q = C.quarters(), HALO = "paint-order: stroke; stroke: var(--surface); stroke-width: 4px";
  const n0 = (v) => (v < 0 ? "−" : "") + F.num(Math.abs(Math.round(v))), eok = (v) => n0(v) + "억원", sg = (v, d) => (v < 0 ? "−" : "+") + F.num(Math.abs(v), d || 0), pc = (a, b) => sg((a / b - 1) * 100) + "%", last = Q[Q.length - 1], py = Q[Q.length - 5];
  const ql = (l) => "20" + l.slice(2) + "년 " + l[0] + "분기";

  function drawQ() {
    const H = 320, fr = F.plotFrame($("c-q"), H, "분기 영업이익, 종전과 새 기준"), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), narrow = W < 560, pad = { l: 46, r: 24, t: 22, b: 32 }, lo = 1500, hi = 3000, n = Q.length, gw = (W - pad.l - pad.r) / n, X = (i) => pad.l + gw * (i + 0.5), Y = (v) => pad.t + (hi - v) / (hi - lo) * (H - pad.t - pad.b);
    [1500, 2000, 2500, 3000].forEach((t) => { F.svgEl("line", { class: "grid", x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, pad.l - 6, Y(t) + 4, F.num(t), { "text-anchor": "end" }); });
    Q.forEach((q, i) => { if (!narrow || i % 2 === 0) F.svgText(svg, X(i), H - 10, narrow ? q.l : q.l.slice(2) + "년 " + q.l[0] + "분기", { "text-anchor": "middle", class: "lab" }); F.svgEl("line", { x1: X(i), x2: X(i), y1: Y(q.old), y2: Y(q.now), stroke: F.css(q.now < q.old ? "--neg" : "--pos"), "stroke-opacity": 0.35, "stroke-width": 6 }, svg); });
    [["old", "--mark-muted"], ["now", "--accent"]].forEach((s) => {
      F.svgEl("path", { class: "cline rv-line", d: Q.map((q, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(q[s[0]]).toFixed(1)).join(""), stroke: F.css(s[1]) }, svg);
      Q.forEach((q, i) => F.svgEl("circle", { cx: X(i), cy: Y(q[s[0]]), r: 4, fill: F.css(s[1]), stroke: F.css("--surface"), "stroke-width": 1.5 }, svg));
    });
    [[8, "now", -11], [10, "old", -11], [10, "now", 20]].forEach((a) => F.svgText(svg, X(a[0]), Y(Q[a[0]][a[1]]) + a[2], n0(Q[a[0]][a[1]]), { "text-anchor": "middle", class: "val", "font-weight": 700, style: HALO }));
    Q.forEach((q, i) => { const h = F.svgEl("rect", { class: "hit", x: X(i) - gw / 2, y: 0, width: gw, height: H }, svg); F.wireHit(h, fr.plot, tip, () => ({ title: ql(q.l), rows: [["종전(공시)", eok(q.old)], ["새로 들어오는 손익", sg(q.x) + "억원"], ["새 기준(추정)", eok(q.now), F.css("--accent")]] })); });
  }

  function drawBridge() {
    const it = (k) => D.items.filter((x) => k(x)).reduce((a, x) => a + x.v, 0), steps = [["종전 영업이익", last.old, 1], ["외화환산 손익", it((x) => /환산/.test(x.n))], ["외환차손익", it((x) => /^외환/.test(x.n))], ["손상·처분·잡손익", it((x) => x.g === "etc")], ["새 영업이익", last.now, 1]];
    bridge("c-br", "종전 영업이익에서 새 영업이익까지", steps, ["종전", "환산", "외환차", "그 밖", "새 기준"], 2700);
  }
  /* 계단 그림: steps = [이름, 금액, 합계 막대면 1] */
  function bridge(id, label, steps, short, hi) {
    const H = 300, fr = F.plotFrame($(id), H, label), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), narrow = W < 560, pad = { l: 8, r: 8, t: 26, b: 34 }, gw = (W - pad.l - pad.r) / steps.length, Y = (v) => pad.t + (hi - v) / hi * (H - pad.t - pad.b);
    F.svgEl("line", { class: "base", x1: pad.l, x2: W - pad.r, y1: Y(0), y2: Y(0) }, svg);
    let run = 0;
    steps.forEach((s, i) => {
      const a = s[2] ? 0 : run, b = s[2] ? s[1] : run + s[1], x = pad.l + gw * i + gw * 0.16, w = gw * 0.68, top = Math.min(Y(a), Y(b)); run = b;
      F.svgEl("rect", { class: "rv-bar", x: x, y: top, width: w, height: Math.max(2, Math.abs(Y(a) - Y(b))), rx: 2, fill: F.css(s[2] ? "--input" : s[1] < 0 ? "--neg" : "--pos") }, svg);
      if (i < steps.length - 1) F.svgEl("line", { class: "conn", x1: x + w, x2: x + gw, y1: Y(b), y2: Y(b) }, svg);
      F.svgText(svg, x + w / 2, top - 7, s[2] ? n0(s[1]) : s[1] ? sg(s[1]) : "0", { "text-anchor": "middle", class: "val", "font-weight": 700, style: HALO });
      F.svgText(svg, x + w / 2, H - 12, narrow ? short[i] : s[0], { "text-anchor": "middle", class: "lab" });
      const h = F.svgEl("rect", { class: "hit", x: pad.l + gw * i, y: 0, width: gw, height: H }, svg); F.wireHit(h, fr.plot, tip, () => ({ title: s[0], rows: [["금액", (s[2] ? n0(s[1]) : sg(s[1], 1)) + "억원"]] }));
    });
  }
  function drawPlan() {
    const v = (k) => Number($("i-" + k).value), o = { plan: 100, core: v("core"), bal: v("bal"), rate: v("rate"), one: v("one") }, g = C.planGap(o), s0 = (x, u) => (x ? sg(x) : "0") + u, ok = (x, t) => ({ t: x >= t ? "달성" : "미달", c: x >= t ? "good" : "neg" });
    $("v-core").textContent = s0(o.core, "억원"); $("v-bal").textContent = n0(o.bal) + "억원"; $("v-rate").textContent = s0(o.rate, "%"); $("v-one").textContent = s0(o.one, "억원");
    bridge("c-plan", "계획에서 새 영업이익까지", [["계획", o.plan, 1], ["본업", o.core], ["환율 손익", g.fx], ["손상·처분", o.one], ["새 영업이익", g.now, 1]], ["계획", "본업", "환율", "손상", "새 기준"], Math.max(o.plan, g.core, g.core + g.fx, g.now) * 1.12);
    const a = g.core >= o.plan, b = g.now >= o.plan;
    $("plan-say").textContent = "본업 이익은 " + n0(g.core) + "억원으로 계획을 " + (a ? "채웠습니다" : "채우지 못했습니다") + (a === b ? ". 새 영업이익도 " : ". 그러나 새 영업이익은 ") + n0(g.now) + "억원으로 " + (b ? "계획 이상입니다." : "계획에 못 미칩니다.") + (a === b ? "" : " 어느 숫자로 평가하느냐에 따라 달성 여부가 갈립니다.");
    table("t-own", ["책임자", "보는 숫자", "계획", "실적", "평가"], [["사업부", "본업 이익", "100억원", n0(g.core) + "억원", ok(g.core, 100)], ["재무팀(환율 관리)", "환율 손익", "0", s0(g.fx, "억원"), "정한 헤지 비율을 지켰는지로 봅니다"], ["투자를 승인한 임원", "손상·처분 손익", "0", s0(o.one, "억원"), "투자 사후관리에서 따로 봅니다"], ["회사 전체", "새 영업이익", "100억원", n0(g.now) + "억원", ok(g.now, 100)]], 1);
  }

  function drawFx() {
    const w = $("i-cur").value, m = C.moves()[w], f = C.fxFit(w), g = C.fxFit(w, true), nm = w === "myr" ? "원/링깃" : "원/달러";
    window.Expert.scatter($("c-fx"), Q.map((q, i) => ({ x: m[i], y: q.x, label: q.l, r: i === 10 ? 6 : 5, color: F.css(i === 10 ? "--accent" : "--input"), title: ql(q.l), rows: [[nm + " 변화", sg(m[i], 1) + "%"], ["새로 들어오는 손익", sg(q.x) + "억원"]] })), { H: 340, line: [f.a, f.b], label: nm + " 변화율과 기타손익", xName: nm + " 변화율(%)", yName: "새로 들어오는 손익(억원)", fx: (v) => (v ? sg(v) : "0") + "%", fy: n0 });
    $("fx-say").textContent = w === "myr" ? "원화로 본 링깃 값이 1% 움직이면 새로 들어오는 손익도 약 " + n0(f.b) + "억원 움직였습니다. 분기별 차이의 " + n0(f.r2 * 100) + "%가 이 관계로 설명됩니다. 변화가 컸던 2026년 3분기를 빼도 " + n0(g.r2 * 100) + "%입니다."
      : "달러로는 분기별 차이의 " + n0(f.r2 * 100) + "%만 설명됩니다. 2026년 3분기를 빼면 거의 설명하지 못합니다. 달러가 12% 오른 2024년 4분기에도 이익은 43억원뿐이었습니다.";
  }

  function hrows(id, label, rows, o) {
    const rowH = 44, H = rowH * rows.length + 14, fr = F.plotFrame($(id), H, label), svg = fr.svg, W = fr.W, tip = F.makeTip(fr.plot), l = W < 520 ? 104 : 190, X = (v) => l + (v - o.lo) / (o.hi - o.lo) * (W - l - 64);
    F.svgEl("line", { class: "base", x1: X(0), x2: X(0), y1: 4, y2: H - 6 }, svg);
    rows.forEach((r, i) => {
      const y = 6 + rowH * i;
      F.svgText(svg, 0, y + 25, W < 520 ? r.s || r.l : r.l, { class: "lab", "font-weight": 700, style: "font-size: 13px" });
      F.svgEl("rect", { class: "rv-bar", x: Math.min(X(0), X(r.v)), y: y + 6, width: Math.abs(X(r.v) - X(0)), height: 28, rx: 3, fill: F.css(r.c) }, svg);
      F.svgText(svg, X(Math.max(r.v, 0)) + 8, y + 25, o.f(r.v), { class: "val", "font-weight": 700, style: "font-size: 13px" });
      const h = F.svgEl("rect", { class: "hit", x: 0, y: y, width: W, height: rowH }, svg); F.wireHit(h, fr.plot, tip, () => ({ title: r.l, rows: r.t }));
    });
  }
  function drawFin() {
    const s = Number($("i-s").value) / 100, o = P["9M26"].op, a = C.newOp(P["9M26"]), b = C.withFinancing("9M26", s);
    $("v-s").textContent = n0(s * 100) + "%";
    hrows("c-fin", "2026년 1~9월 영업이익", [{ l: "종전(공시)", v: o, c: "--mark-muted", t: [["영업이익", eok(o)]] }, { l: "기타손익만 옮기면", s: "기타손익만", v: a, c: "--input", t: [["영업이익", eok(a)], ["종전 대비", pc(a, o)]] }, { l: "이자까지 옮기면", s: "이자까지", v: b, c: "--accent", t: [["영업이익", eok(b)], ["옮긴 이자", eok(s * C.funding("9M26"))], ["종전 대비", pc(b, o)]] }], { lo: 0, hi: o, f: n0 });
    $("fin-say").textContent = s === 1 ? "이자를 모두 옮기면 약 " + eok(b) + "으로 종전보다 " + n0((1 - b / o) * 100) + "% 작습니다. 이자를 옮기지 않으면 " + n0((1 - a / o) * 100) + "% 작습니다." : "이자의 " + n0(s * 100) + "%를 옮기면 약 " + eok(b) + "으로 종전보다 " + n0((1 - b / o) * 100) + "% 작습니다.";
  }
  function drawPeer() {
    const E = D.peers, L = [["에이피알", E.apr.old, C.peerNow(E.apr), "--input", "회사 공시"], ["쿠쿠홈시스", E.cuckoo.old, C.peerNow(E.cuckoo), "--accent", "추정"], ["코웨이", last.old, last.now, "--accent", "추정"]];
    hrows("c-peer", "새 기준에서 달라지는 폭", L.map((x) => ({ l: x[0], v: (x[2] / x[1] - 1) * 100, c: x[3], t: [["종전", eok(x[1])], ["새 기준(" + x[4] + ")", eok(x[2])]] })), { lo: -40, hi: 0, f: (v) => sg(v) + "%" });
  }

  function table(id, head, rows, txt) {
    const t = $(id); t.textContent = "";
    const cell = (c, i) => { const o = c && typeof c === "object" ? c : { t: c }, e = F.el(i ? "td" : "th", { scope: i ? null : "row", class: [i && txt ? "txt" : "", o.c || ""].join(" ").trim() || null }); R.rich(e, String(o.t)); return e; };
    t.appendChild(F.el("thead", {}, [F.el("tr", {}, head.map((h, i) => F.el("th", { class: i && !txt ? null : "txt", scope: "col", text: h })))]));
    t.appendChild(F.el("tbody", {}, rows.map((r) => F.el("tr", {}, r.map(cell)))));
  }
  function tables() {
    table("t-map", ["칸", "들어가는 것", "코웨이에서 해당하는 예"], [["영업", "아래 네 칸에 들지 않는 전부", "렌탈·판매 이익, 물건값의 환율 손익, 자산 손상과 처분손익"], ["투자", "예금, 관계기업, 투자부동산처럼 따로 수익을 내는 자산의 손익", "예금 이자, 관계기업 손익, 임대료"], ["재무", "빌린 돈의 이자와 손익, 리스부채·퇴직급여의 이자", "차입금·회사채 이자, 리스 이자"], ["법인세", "법인세비용", "법인세비용"], ["중단영업", "접거나 판 사업의 손익", "해당 없음"]], 1);
    const y = (k, l) => { const o = P[k], v = C.newOp(o); return [l, n0(o.op), { t: sg(v - o.op), c: v < o.op ? "neg" : "" }, n0(v), pc(v, o.op)]; };
    table("t-year", ["억원", "종전(공시)", "새로 들어오는 손익", "새 기준(추정)", "차이"], [y("2024", "2024년"), y("2025", "2025년"), y("9M25", "2025년 1~9월"), y("9M26", "2026년 1~9월"), ["2025년 3분기", n0(py.old), sg(py.x), n0(py.now), pc(py.now, py.old)], ["2026년 3분기", n0(last.old), { t: sg(last.x), c: "neg" }, n0(last.now), pc(last.now, last.old)]]);
    const M = C.moves(), v5 = [(D.usd[7] / D.usd[4] - 1) * 100, (M.won[7] / M.won[4] - 1) * 100], neg = (v) => ({ t: sg(v) + "억원", c: v < 0 ? "neg" : "" });
    table("t-why", ["", "원/달러 변화", "원/링깃 변화", "본사만의 환율 손익", "연결 환율 손익"], [["2025년 1~9월", sg(v5[0], 1) + "%", sg(v5[1], 1) + "%", neg(D.fx["9M25"].sep), neg(D.fx["9M25"].con)], ["2026년 3분기", sg(M.usd[10], 1) + "%", sg(M.myr[10], 1) + "%", neg(D.fx["3Q26"].sep), neg(D.fx["3Q26"].con)]]);
    table("t-judge", ["볼 것", "금융으로 보게 하는 사실", "서비스로 보게 하는 사실"], [["사업의 모습", "긴 렌탈은 금융리스이고, 리스 제공은 기준서가 든 고객 금융의 예입니다[[std]]", "방문 관리와 필터 교체가 계약에 함께 들어 있습니다"], ["돈의 크기", "1~9월에 매출로 잡은 이자가 2,515억원으로 종전 영업이익의 33%입니다[[q3]]", "나머지 매출이 훨씬 큽니다. 이자는 1~9월 매출의 6%입니다"], ["회사의 설명", "금융제공이 주된 사업이면 표시가 달라진다는 설명을 주석에 넣었습니다[[q3]]", "해당한다고 밝히지는 않았습니다[[q3]]"], ["정한 뒤", "고객용이 아닌 차입금의 이자는 영업과 재무 중에 고를 수 있습니다. 그룹 전체에 같은 방법을 씁니다[[ifi]]", "모든 차입금 이자가 재무에 남습니다"]], 1);
    const T = C.ltm(), x = (v) => F.num(v, 2) + "배", mg = (v) => F.pct(v / D.rev3q, 1), f9 = C.withFinancing("9M26", 1), g9 = C.withFinancing("9M25", 1), a9 = C.newOp(P["9M26"]), b9 = C.newOp(P["9M25"]);
    table("t-met", ["", "종전(공시)", "새 기준(추정)", "이자까지 옮기면(추정)"], [["3분기 영업이익 증가율", pc(last.old, py.old), { t: pc(last.now, py.now), c: "neg" }, "계산하지 않음"], ["3분기 영업이익률", mg(last.old), mg(last.now), "계산하지 않음"], ["1~9월 영업이익 증가율", pc(P["9M26"].op, P["9M25"].op), { t: sg((a9 / b9 - 1) * 100, 1) + "%", c: "neg" }, { t: sg((f9 / g9 - 1) * 100, 1) + "%", c: "neg" }], ["최근 1년 영업이익", eok(T.old), eok(T.now), eok(T.fin)], ["순차입금 ÷ 영업이익", x(T.r[0]), x(T.r[1]), "약 " + F.num(T.r[2], 1) + "배"], ["1~9월 증가율, 달러 빚의 환율 이익을 빼면", pc(P["9M26"].op, P["9M25"].op), "약 " + sg(C.recheck().growth[1] * 100, 1) + "%", "계산하지 않음"], ["1~9월 영업현금흐름", "−2,158억원", "−2,158억원", { t: "약 −2,805억원", c: "neg" }], ["순이익, 가진 현금, 빚", "그대로", "그대로", "그대로"]]);
    table("t-acct", ["계정", "영업", "투자", "재무"], [["외환손익", "매출채권, 매입채무", "외화 예금", "외화 차입금"], ["이자수익", "매출로 잡는 렌탈·할부 이자", "예금, 대여금", "해당 없음"], ["이자비용", "금융이 주된 사업일 때의 조달 이자", "해당 없음", "차입금, 사채, 리스부채"], ["손상과 대손", "매출채권, 공장, 특허권", "대여금, 관계기업 주식", "해당 없음"], ["처분손익", "기계, 건물, 소프트웨어", "투자부동산, 관계기업 주식", "차입금을 일찍 갚은 손익"], ["임대료수익", "본업에 쓰는 건물의 일부", "투자부동산", "해당 없음"], ["파생상품", "수출대금 환헤지", "투자자산 헤지", "차입금 금리·환율 헤지"], ["퇴직급여", "그해 일한 몫", "해당 없음", "순이자"]], 1);
    table("t-work", ["업무", "달라지는 점", "담당자가 할 일"], [
      ["사업계획·예산", "영업이익에 환율, 손상, 처분 손익이 들어옵니다[[std]]", "본업 이익과 환율 손익을 다른 줄로 세웁니다. 계획 환율과 1%당 민감도를 적습니다"],
      ["월 손익 보고", "두 영업이익의 차이를 분기마다 주석에 적습니다[[fss]]", "차이표를 매달 만듭니다. 계획과의 차이는 본업, 환율, 일회성으로 나눠 설명합니다"],
      ["제품 원가·배부", "퇴직급여의 이자 몫이 제조원가와 판관비에서 재무로 빠집니다[[pwc]]", "표준원가와 배부율에서 그 몫을 뺍니다. 새로 들어온 환율·손상 손익은 제품에 배부하지 않습니다"],
      ["비용 집계", "감가상각비, 인건비 등 다섯 비용이 매출원가와 판관비에 얼마씩 있는지 적습니다[[std]]", "원가센터와 계정을 엮어 다섯 비용을 뽑는 표를 미리 만듭니다. 재고에 남은 몫도 확인합니다"],
      ["KPI·성과급", "같은 성과라도 영업이익이 달라집니다[[dlt]]", "규정에 어느 영업이익인지 적습니다. 2026년 실적으로 두 기준의 지급액을 모두 계산해 봅니다"],
      ["해외 법인 손익", "본사와 법인 사이 외상의 환율 손익도 연결 영업이익에 남습니다[[ifx]]", "법인별 외상 잔액과 통화를 매달 받습니다. 영업이익률로 정한 이전가격도 세무팀과 다시 봅니다[[pwc]]"],
      ["차입 약정·투자 심의", "이자보상배율처럼 영업이익을 쓰는 비율이 바뀝니다[[dlt]]", "약정서와 심의 기준에서 '영업이익'을 찾아 기준을 정합니다. 은행과는 1분기 결산 전에 이야기합니다"],
      ["현금흐름표", "간접법의 첫 줄이 순이익에서 영업손익으로 바뀝니다[[wik]]", "현금흐름 예측 양식의 출발점을 바꾸고 조정 항목을 다시 맞춥니다"]], 1);
    table("t-cal", ["시기", "회사가 하는 것", "관리회계가 할 일"], [
      ["2027년 1~2월", "2026년 결산", "2026년 네 분기를 새 기준으로 다시 나눕니다. 2027년 목표의 기준을 정합니다"],
      ["2027년 3월", "2026년 사업보고서", "주석에 적는 예상 영향과 내부 추정이 같은지 맞춥니다"],
      ["2027년 4월", "첫 분기 결산", "두 영업이익을 함께 뽑고 차이표를 확정합니다"],
      ["2027년 5월", "1분기 보고서 공시", "새 기준의 2026년 1분기 숫자가 처음 나옵니다. 경영진 설명 자료를 같은 숫자로 만듭니다"],
      ["2027년 하반기", "반기·3분기 보고서", "2028년 예산을 새 기준으로 짭니다. 본업 이익의 정의를 규정에 넣습니다"],
      ["2029 회계연도", "종전 영업이익을 주석에 적는 마지막 해", "이 해가 끝나기 전에 내부 목표를 종전 영업이익에서 떼어 냅니다"]], 1);
    const q1 = Q[8];
    table("t-may", ["확인할 숫자", "이 글의 추정", "다르게 나오면"], [["2026년 1분기 새 영업이익", "약 " + eok(q1.now) + "(종전 " + eok(q1.old) + ")", "차이를 조정 주석의 항목과 하나씩 맞춥니다"], ["두 영업이익의 차이 가운데 외환손익", "대부분", "외환손익 일부가 재무로 갔다면 법인 사이에 빌려준 돈이 있을 수 있습니다"], ["차입금 이자의 위치", "재무", "영업에 있으면 렌탈을 고객 금융으로 판단한 것입니다. 배율을 3.2배 쪽으로 봅니다"], ["파생상품과 금융보증 손익", "정하지 않음", "영업이면 새 영업이익 추정을 고칩니다"], ["회사가 따로 알리는 이익 지표", "'환율 제외 이익'이 나올 수 있음", "계산 방법과 조정 내역이 주석에 있는지 봅니다"]], 1);
  }
  function checkList() {
    const ul = $("checks-list");
    window.Checks.run({ Fin: F, Ifrs18: C, Coway: window.CowayEngine }).filter((r) => r.group === "IFRS 18").forEach((r) => ul.appendChild(F.el("li", { class: r.ok ? "" : "bad", text: r.name + (r.detail ? " — " + r.detail : "") })));
  }
  function render() { drawPlan(); drawQ(); drawBridge(); drawFx(); drawFin(); drawPeer(); }
  tables(); checkList(); render(); R.cites("#src-tb"); F.onRedraw(render);
  $("i-cur").addEventListener("change", drawFx); $("i-s").addEventListener("input", drawFin);
  ["core", "bal", "rate", "one"].forEach((k) => $("i-" + k).addEventListener("input", drawPlan));
  R.heroFig(document.querySelector(".rpt-hero"), { type: "rows", title: "코웨이 3분기 영업이익", unit: "억원, 새 기준은 추정", data: [{ l: "2025년, 종전", v: py.old }, { l: "2026년, 종전", v: last.old }, { l: "2025년, 새 기준", v: py.now }, { l: "2026년, 새 기준", v: last.now, hi: 1 }] });
  R.toc("#toc", ".rpt-body > section");
  R.reveal("[data-rv]");
})();
