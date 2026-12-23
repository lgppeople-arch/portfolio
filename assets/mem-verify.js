/* 메모리 시나리오 v2.5 모형 기초 검증(#s-verify): 출발점 보정, 2027 컨센서스 대조, 변수 작동 점검. 계산은 assets/engines/memscen.js */
(function () {
  "use strict";
  const F = window.Fin, M = window.MemScen;
  if (!F || !M || !document.getElementById("s-verify")) return;
  const $ = F.$, jo = (v) => (Math.round(v * 10) / 10).toLocaleString() + "조", pc = (v, d) => (v >= 0 ? "+" : "−") + Math.abs(v * 100).toFixed(d == null ? 0 : d) + "%";
  const C = M.CENTRAL, CO = ["skh", "sec"], NAME = { skh: "SK하이닉스", sec: "삼성전자(메모리)" };
  /* v2.4 출발점(고치기 전): 같은 식에 옛 원가율을 넣은 값 */
  const OLD = { skh: { op: 89.0, m: 0.697 }, sec: { op: 103.2, m: 0.666 } };

  /* 1) 출발점 */
  const q = { skh: M.q4("skh"), sec: M.q4("sec") };
  $("vf-start").innerHTML = "<thead><tr><th scope='col'>4Q26</th><th scope='col'>고치기 전 모형</th><th scope='col'>고친 모형</th><th scope='col'>컨센서스</th></tr></thead><tbody>" + CO.map((co) => "<tr><th scope='row'>" + NAME[co] + "</th><td class='n'>영업이익 " + jo(OLD[co].op) + " · 이익률 " + Math.round(OLD[co].m * 100) + "%</td><td class='n'>매출 " + jo(q[co].rev) + " · 영업이익 " + jo(q[co].op) + " · " + Math.round(q[co].margin * 100) + "%</td><td>" + M.CONS.q4[co].src + "</td></tr>").join("") + "</tbody>";

  /* 2) 2027 영업이익 대조 */
  const e = { skh: M.evaluate("skh", C), sec: M.evaluate("sec", C) };
  $("vf-27").innerHTML = "<thead><tr><th scope='col'>2027 영업이익</th><th scope='col'>모형 중심</th><th scope='col'>증권가</th><th scope='col'>모형 ÷ 4Q26×4</th><th scope='col'>컨센서스 ÷ 4Q26×4</th></tr></thead><tbody>" + CO.map((co) => {
    const L = M.CONS.y27[co], v = L.map((x) => x[1]).sort((a, b) => a - b), md = v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2, base = M.CONS.q4[co].op * 4;
    return "<tr><th scope='row'>" + NAME[co] + "</th><td class='n'><b>" + jo(e[co].years[0].op) + "</b></td><td>" + L.map((x) => x[0] + " " + x[1]).join(" · ") + "</td><td class='n'>" + pc(e[co].years[0].op / base - 1) + "</td><td class='n'>" + pc(md / base - 1) + "</td></tr>";
  }).join("") + "</tbody>";

  /* 2-2) 2027 업계 매출 대조 */
  const mk = M.CONS.mkt.y27.map((t) => ({ name: t[0], tam: t[1], r: M.marketCheck(C, t[1]) })), man = (v) => (v / 1e4).toFixed(v < 1e6 ? 1 : 0) + "만원";
  $("vf-mkt").innerHTML = "<thead><tr><th scope='col'>2027 메모리 시장</th><th scope='col'>업계 전체 전망</th><th scope='col'>모형 중심이 전제한 두 회사 몫</th><th scope='col'>3Q26 몫을 지키는 가격 배수</th><th scope='col'>그때 2027 영업이익<br><small>하이닉스 · 삼성</small></th><th scope='col'>그때 적정가<br><small>하이닉스 · 삼성</small></th></tr></thead><tbody>" + mk.map((k) => "<tr><th scope='row'>" + k.name + "</th><td class='n'>" + "1조 " + Math.round((k.tam - 1000) * 10).toLocaleString() + "억 달러</td><td class='n'>" + Math.round(k.r.share * 100) + "% (3Q26 " + Math.round(k.r.share0 * 100) + "%)</td><td class='n'>×" + k.r.mult.toFixed(2) + "</td><td class='n'>" + Math.round(k.r.fit.skh.years[0].op) + " · " + Math.round(k.r.fit.sec.years[0].op) + "조</td><td class='n'>" + man(k.r.fit.skh.value) + " (" + pc(k.r.fit.skh.value / k.r.base.skh.value - 1) + ") · " + man(k.r.fit.sec.value) + " (" + pc(k.r.fit.sec.value / k.r.base.sec.value - 1) + ")</td></tr>").join("") + "</tbody>";

  /* 3) 변수 작동 점검: 중심과 'AI 투자 급랭'에서 변수 하나만 1~5단계로 바꿀 때 적정가 폭(최고 − 최저) ÷ 그 조합 적정가 */
  const bust = M.PRESETS.find((p) => p.id === "bust").lv;
  const T = {}; CO.forEach((co) => { T[co] = { c: {}, b: {} }; M.tornado(co, C).forEach((t) => { T[co].c[t.id] = t.span / t.base; }); M.tornado(co, bust).forEach((t) => { T[co].b[t.id] = t.span / t.base; }); });
  const WHY = {
    hbm: "점유율을 잃으면 HBM 매출이 줄지만 남는 웨이퍼의 절반을 범용 D램으로 돌려(전환 50% 가정) 일부 상쇄됩니다. 고친 모형에서는 점유율 다툼에 따른 HBM 가격 인하(2028부터, 삼성 독주 ×0.80)를 넣어 하이닉스 폭이 커졌고, 삼성은 점유율 이득을 가격 인하가 깎아 폭이 작습니다.",
    lta: "장기공급계약은 가격이 떨어질 때 하한으로, 오를 때 상한(1.10배)으로만 작동합니다. 중심은 가격이 오르는 길이라 거의 0이고, 'AI 투자 급랭'에서는 두 번째로 큰 변수입니다.",
    cxmt: "중심이 2단계(지연)라 1단계로 가는 폭이 작고, 중국 물량은 범용 D램 공급에만 더해집니다."
  };
  const rows = M.VARS.map((v) => ({ id: v.id, name: v.name, c: T.skh.c[v.id], b: T.skh.b[v.id], c2: T.sec.c[v.id], b2: T.sec.b[v.id] })).sort((a, b) => b.c - a.c);
  const tag = (x) => (x < 0.02 ? "<b>거의 안 움직임</b>" : x < 0.08 ? "작음" : "작동");
  $("vf-var").innerHTML = "<thead><tr><th scope='col'>변수</th><th scope='col'>중심에서 폭<br><small>하이닉스 · 삼성</small></th><th scope='col'>AI 급랭에서 폭<br><small>하이닉스 · 삼성</small></th><th scope='col'>판정(중심, 하이닉스)</th><th scope='col'>작게 나오는 이유</th></tr></thead><tbody>" + rows.map((r) => "<tr><th scope='row'>" + r.name + "</th><td class='n'>" + Math.round(r.c * 1000) / 10 + "% · " + Math.round(r.c2 * 1000) / 10 + "%</td><td class='n'>" + Math.round(r.b * 1000) / 10 + "% · " + Math.round(r.b2 * 1000) / 10 + "%</td><td>" + tag(r.c) + "</td><td>" + (r.c < 0.08 ? (WHY[r.id] || "") : "") + "</td></tr>").join("") + "</tbody>";
})();
