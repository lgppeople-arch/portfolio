/* 자산 손상·운전자본 키트 Expert 구역(예시값): E1 손상까지 남은 거리(K-IFRS 1036 '합리적으로 가능한 변동' 공시의 계산):
   가정 하나씩의 손익분기, 할인율 × 영구성장률 손익분기 곡선(음함수 기울기), 사용가치의 듀레이션과 볼록성,
   E2 성장과 현금: 투하자본이 매출에 비례하면 FCF = IC × (ROIC − g), 운전자본 개선이 옮기는 자체 조달 성장률 */
(function () {
  "use strict";
  const F = window.Fin, X = window.Expert, A = window.AssetEngine;
  if (!F || !X || !A || !document.getElementById("x-ak-be")) return;
  const $ = F.$, p = A.IMP, im = A.impairment(p), C = im.carrying;
  const V = (o) => A.viu(Object.assign({}, p, o)).value, v0 = V({});
  const bis = (f, lo, hi) => { for (let i = 0; i < 90; i++) { const m = (lo + hi) / 2; if ((f(lo) > 0) === (f(m) > 0)) lo = m; else hi = m; } return (lo + hi) / 2; };

  /* ---------- E1 ---------- */
  const BE = { r: bis((x) => V({ r: x }) - C, p.gT + 0.01, 60), gT: bis((x) => V({ gT: x }) - C, -20, p.r - 0.01), g: bis((x) => V({ g: x }) - C, -40, 40), cf: bis((x) => V({ cf1: x }) - C, 0, p.cf1) };
  const J = bis((x) => V({ r: p.r + x, gT: p.gT - x }) - C, 0, 10);
  const dVr = (V({ r: p.r + 0.01 }) - V({ r: p.r - 0.01 })) / 0.02, dVg = (V({ gT: p.gT + 0.01 }) - V({ gT: p.gT - 0.01 })) / 0.02;
  const vr = (V({ r: BE.r + 0.01 }) - V({ r: BE.r - 0.01 })) / 0.02, vg = (V({ r: BE.r, gT: p.gT + 0.01 }) - V({ r: BE.r, gT: p.gT - 0.01 })) / 0.02;
  const dur = -dVr * 100 / v0, slope = -vg / vr, up1 = V({ r: p.r + 1 }) - v0, dn1 = V({ r: p.r - 1 }) - v0;
  const GS = []; for (let g = -4; g <= 5.001; g += 0.25) GS.push(g);
  const curve = GS.map((g) => [g, bis((r) => V({ r: r, gT: g }) - C, g + 0.3, 60)]);
  const RS = []; for (let r = 6; r <= 18.001; r += 0.25) RS.push(r);

  /* ---------- E2 ---------- */
  const w = A.WC, wc = A.wc(w), ic0 = w.ic, ic1 = w.ic - wc.release, r0 = w.nopat / ic0, r1 = w.nopat / ic1;
  const G2 = []; for (let g = 0; g <= 25.001; g += 0.5) G2.push(g);
  const fcf = (ic, g) => ic * (w.nopat / ic - g / 100), gap0 = ic0 * w.growth / 100 - w.nopat, gap1 = ic1 * w.growth / 100 - w.nopat;
  const day = w.rev / 365, dayRoic = (w.nopat / (ic0 - day) - r0) * 1e4;
  const f1 = (v, d) => (v > 0 ? "+" : "") + v.toFixed(d === undefined ? 1 : d);

  function draw() {
    X.scatter($("x-ak-be"), [{ x: p.gT, y: p.r, r: 6, color: F.css("--accent"), label: "지금 " + p.r + "% · " + p.gT + "%", title: "현재 가정", rows: [["여유", im.headroom.toFixed(0) + "억원"]] },
      { x: p.gT - J, y: p.r + J, r: 5, color: F.css("--neg"), label: "함께 " + J.toFixed(1) + "%p", title: "할인율 ↑ · 영구성장률 ↓ 같은 폭", rows: [["할인율", (p.r + J).toFixed(2) + "%"], ["영구성장률", (p.gT - J).toFixed(2) + "%"]] },
      { x: p.gT, y: BE.r, r: 4.5, color: F.css("--input"), label: "할인율만 " + BE.r.toFixed(1) + "%", title: "할인율만 올릴 때" }, { x: -4, y: 6, r: 0.01 }, { x: 5, y: 18, r: 0.01 }],
      { paths: [{ pts: curve, color: F.css("--neg") }, { pts: [[p.gT, p.r], [p.gT - J, p.r + J]], color: F.css("--mark-muted") }], xName: "영구성장률(%)", yName: "할인율(%, 세전)", fx: (v) => v.toFixed(0), fy: (v) => v.toFixed(0), label: "사용가치 = 장부금액이 되는 할인율 × 영구성장률", H: 300 });
    X.scatter($("x-ak-dur"), [{ x: p.r, y: v0, r: 5.5, color: F.css("--accent"), label: "사용가치 " + v0.toFixed(0) + "억", title: "현재 할인율" }, { x: BE.r, y: C, r: 4.5, color: F.css("--neg"), label: "장부금액 " + C.toLocaleString() + "억", title: "손익분기 할인율", rows: [["할인율", BE.r.toFixed(2) + "%"]] }, { x: 6, y: 700, r: 0.01 }, { x: 18, y: V({ r: 6 }), r: 0.01 }],
      { paths: [{ pts: RS.map((r) => [r, V({ r: r })]), color: F.css("--accent") }, { pts: [[8, v0 + dVr * (8 - p.r)], [16, v0 + dVr * (16 - p.r)]], color: F.css("--mark-muted") }, { pts: [[6, C], [18, C]], color: F.css("--neg") }], xName: "할인율(%, 세전)", yName: "사용가치(억원)", fx: (v) => v.toFixed(0), fy: (v) => v.toFixed(0), label: "할인율에 따른 사용가치와 접선", H: 300 });
    X.scatter($("x-ak-g"), [{ x: r0 * 100, y: 0, r: 5.5, color: F.css("--input"), label: "", title: "자체 조달 성장률(지금) " + (r0 * 100).toFixed(1) + "%" }, { x: r1 * 100, y: 0, r: 5.5, color: F.css("--accent"), label: (r0 * 100).toFixed(1) + " → " + (r1 * 100).toFixed(1) + "%", title: "자체 조달 성장률(목표 회전일)" }, { x: w.growth, y: -gap0, r: 4.5, color: F.css("--neg"), label: "", title: "내년 성장 " + w.growth + "%", rows: [["FCF(지금)", f1(-gap0) + "억"], ["FCF(목표 회전일)", f1(-gap1) + "억"]] }, { x: w.growth, y: -gap1, r: 4.5, color: F.css("--neg"), title: "내년 성장 " + w.growth + "%" }, { x: 0, y: fcf(ic1, 0), r: 0.01 }, { x: 25, y: fcf(ic0, 25), r: 0.01 }],
      { paths: [{ pts: G2.map((g) => [g, fcf(ic0, g)]), color: F.css("--input") }, { pts: G2.map((g) => [g, fcf(ic1, g)]), color: F.css("--accent") }, { pts: [[0, 0], [25, 0]], color: F.css("--mark-muted") }], xName: "매출 성장률(%)", yName: "잉여현금흐름(억원)", fx: (v) => v.toFixed(0), fy: (v) => v.toFixed(0), label: "성장률에 따른 잉여현금흐름", H: 300 });
  }
  $("x-ak-e1-stat").innerHTML = "<span>여유 <b>" + im.headroom.toFixed(0) + "억</b>(사용가치 " + v0.toFixed(0) + " − 장부 " + C.toLocaleString() + ") · 잔존가치 비중 " + (im.viu.tvShare * 100).toFixed(0) + "%</span><span>손익분기(하나씩): 할인율 <b>" + p.r + " → " + BE.r.toFixed(1) + "%</b> · 영구성장률 <b>" + p.gT + " → " + BE.gT.toFixed(1) + "%</b> · 1~5년 성장률 <b>" + p.g + " → " + BE.g.toFixed(1) + "%</b> · 내년 현금흐름 <b>" + f1((BE.cf / p.cf1 - 1) * 100, 1) + "%</b></span><span>할인율 ↑ · 영구성장률 ↓ 함께 <b>" + J.toFixed(1) + "%p</b> · 곡선 기울기 <b>" + slope.toFixed(2) + "</b> · 수정 듀레이션 <b>" + dur.toFixed(1) + "</b>(+1%p " + up1.toFixed(0) + " · −1%p " + f1(dn1, 0) + "억)</span>";
  $("x-ak-e2-stat").innerHTML = "<span>ROIC = 자체 조달 성장률 <b>" + (r0 * 100).toFixed(1) + "% → " + (r1 * 100).toFixed(1) + "%</b>(목표 회전일, 투하자본 −" + wc.release.toFixed(0) + "억)</span><span>매출 " + w.growth + "% 성장 시 외부 조달 <b>" + gap0.toFixed(0) + " → " + gap1.toFixed(0) + "억</b></span><span>매출채권 회전일 하루 <b>" + day.toFixed(1) + "억</b> = ROIC " + dayRoic.toFixed(1) + "bp</span>";
  draw(); F.onRedraw(draw);
})();
