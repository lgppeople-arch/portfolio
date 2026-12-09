/* AI 인프라 읽기 노트 Expert 구역: E1 전력 전망을 로그 선형 경로로(연 증가율·두 배 기간·단일 클러스터 ÷ 세계 데이터센터),
   E2 세쿼이아 '6,000억 달러 질문'의 민감도: 필요 매출 R = C ÷ s ÷ (1 − m)의 탄력성(기울기)과 s × m 격자 */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert;
  if (!F || !E || !X || !document.getElementById("x-rd-path")) return;
  const $ = F.$, H8 = 8.76;                                                         /* TWh ÷ 8,760시간 = 평균 GW */

  /* ---------- E1: 글에 적힌 점들(GW) ---------- */
  const SER = [
    { k: "iea", name: "세계 데이터센터(IEA)", css: "--mark-muted", at: 2030, lab: "IEA", pts: [[2024, 415 / H8], [2030, 945 / H8], [2035, 1200 / H8]] },
    { k: "sa", name: "데이터센터 IT 용량(SemiAnalysis)", css: "--input", at: 2026, lab: "SemiAnalysis", pts: [[2023, 49], [2026, 96]] },
    { k: "la", name: "단일 클러스터(Aschenbrenner)", css: "--accent", at: 2026, lab: "Aschenbrenner", pts: [[2022, 0.01], [2026, 1], [2028, 10], [2030, 100]] }
  ];
  const seg = (p, i) => (Math.log(p[i + 1][1]) - Math.log(p[i][1])) / (p[i + 1][0] - p[i][0]);
  const g = { iea: seg(SER[0].pts, 0), iea2: seg(SER[0].pts, 1), sa: seg(SER[1].pts, 0), la: seg(SER[2].pts, 2) };
  const iea = (t) => SER[0].pts[0][1] * Math.exp(g.iea * (t - 2024));
  const share = [2026, 2028, 2030].map((t) => [t, SER[2].pts.find((p) => p[0] === t)[1] / iea(t)]);
  const RATES = [["IEA 24→30", g.iea], ["IEA 30→35(기준)", g.iea2], ["SemiAnalysis 23→26", g.sa], ["Aschenbrenner 26→30", g.la]];

  /* ---------- E2: R = C ÷ s ÷ (1 − m), 간극 G = R − A ---------- */
  const B0 = { C: 150, s: 0.5, m: 0.5, A: 100 };                                    /* 십억 달러 */
  const R = (p) => p.C / p.s / (1 - p.m), K = ["C", "s", "m", "A"];
  const lnGap = (u) => { const p = {}; K.forEach((k, i) => { p[k] = B0[k] * Math.exp(u[i]); }); return Math.log(R(p) - p.A); };
  const el = E.gradient(lnGap, [0, 0, 0, 0], 1e-5);                                 /* ∂ln G ÷ ∂ln θ */
  const KN = ["엔비디아 매출 C", "GPU 비중 s", "최종 마진 m", "AI 매출 A"];
  const SV = [0.3, 0.4, 0.5, 0.6, 0.7], MV = [0.3, 0.4, 0.5, 0.6, 0.7];
  const GRID = MV.map((m) => SV.map((s) => (R({ C: B0.C, s: s, m: m }) / R(B0) - 1) * 100));

  function draw() {
    const L = (v) => Math.log10(v), pts = [];
    SER.forEach((s) => s.pts.forEach((p) => pts.push({ x: p[0], y: L(p[1]), r: 4, color: F.css(s.css), label: p[0] === s.at ? s.lab : "", title: s.name + " " + p[0], rows: [["전력", F.num(p[1], p[1] < 1 ? 2 : 0) + "GW"]] })));
    pts.push({ x: 2030, y: L(3), r: 4, color: F.css("--pos"), label: "Epoch 1~5GW", title: "단일 캠퍼스 2030(Epoch AI)", rows: [["전력", "1~5GW"]] });
    X.scatter($("x-rd-path"), pts, { paths: SER.map((s) => ({ pts: s.pts.map((p) => [p[0], L(p[1])]), color: F.css(s.css) })).concat([{ pts: [[2030, 0], [2030, L(5)]], color: F.css("--pos") }, { pts: [[2035, L(700 / H8)], [2035, L(1700 / H8)]], color: F.css("--mark-muted") }]), xName: "연도", yName: "전력(GW, 로그 눈금)", fx: (v) => v.toFixed(0), fy: (v) => { const x = Math.pow(10, v); return x < 1 ? x.toFixed(2) : x < 10 ? x.toFixed(1) : x.toFixed(0); }, label: "전력 전망의 로그 경로", H: 360 });
    X.bars($("x-rd-g"), RATES.map((r) => [r[0], r[1]]), { label: "연 증가율(로그)", f: (v) => (v * 100).toFixed(0) + "%(" + (Math.LN2 / v).toFixed(1) + "년)" });
    X.heatmap($("x-rd-grid"), GRID, { rows: MV.map((m) => "마진 " + (m * 100) + "%"), cols: SV.map((s) => "GPU 비중 " + (s * 100) + "%"), label: "필요 매출의 기준(6,000억 달러) 대비 변화(%)", valueName: "기준 대비(%)", max: 180, digits: 0, cell: 60 });
    X.bars($("x-rd-el"), KN.map((n, i) => [n, el[i]]), { label: "간극의 탄력성 ∂ln G ÷ ∂ln θ", f: (v) => (v > 0 ? "+" : "") + v.toFixed(2) });
  }
  $("x-rd-e1-stat").innerHTML = "<span>연 증가율(로그) IEA <b>" + (g.iea * 100).toFixed(1) + "%</b> · SemiAnalysis <b>" + (g.sa * 100).toFixed(1) + "%</b> · Aschenbrenner <b>" + (g.la * 100).toFixed(0) + "%</b></span><span>두 배 걸리는 기간 <b>" + [g.iea, g.sa, g.la].map((v) => (Math.LN2 / v).toFixed(1)).join(" · ") + "년</b></span><span>단일 클러스터 ÷ 세계 데이터센터 <b>" + share.map((s) => s[0] + " " + (s[1] * 100).toFixed(s[1] < 0.1 ? 1 : 0) + "%").join(" → ") + "</b></span>";
  $("x-rd-e2-stat").innerHTML = "<span>R = " + B0.C + " ÷ " + B0.s + " ÷ (1 − " + B0.m + ") = <b>$" + R(B0).toFixed(0) + "B</b> · 간극 <b>$" + (R(B0) - B0.A).toFixed(0) + "B</b></span><span>탄력성 C <b>" + el[0].toFixed(2) + "</b> · s <b>" + el[1].toFixed(2) + "</b> · m <b>" + el[2].toFixed(2) + "</b> · A <b>" + el[3].toFixed(2) + "</b></span><span>격자 범위 <b>$" + R({ C: B0.C, s: 0.7, m: 0.3 }).toFixed(0) + "B ~ $" + R({ C: B0.C, s: 0.3, m: 0.7 }).toFixed(0) + "B</b></span>";
  draw(); F.onRedraw(draw);
})();
