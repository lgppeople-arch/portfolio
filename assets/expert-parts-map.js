/* 반도체 장비 부품 세그먼트 지도 Expert 구역: E1 수익성 점수 = S w ÷ 1ᵀw 의 가중치 민감도(단체 위 균등 가중치 4,000개로 순위 분포),
   E2 역량 유형 × 세그먼트 인접성 행렬 A: 역량끼리 겹침(코사인)과 도달 가능 수익성 A p */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, P = window.PartsMap;
  if (!F || !E || !X || !P || !E.Stats || !document.getElementById("x-pm-top")) return;
  const $ = F.$, K = P.PROFIT_KEYS, SEG = P.SEGS, N = 4000;
  const SN = { heater: "AlN 히터", esc_dep: "증착용 정전척", esc_etch: "식각용 정전척", bond: "본딩 히터·척", ring_si: "Si 포커스링", ring_sic: "SiC 포커스링", ring_cer: "세라믹 링", y2o3: "Y₂O₃ 파츠", coat: "코팅·재생", shower: "샤워헤드", quartz: "쿼츠웨어", struct: "구조·이송", powder: "원료 파우더" };
  const short = (s) => SN[s.id] || s.name;

  /* ---------- E1: w ~ 단체 위 균등(지수 난수를 합으로 나눔), 순위 분포 ---------- */
  const u = E.Stats.rng(7).u, ranks = SEG.map(() => []), top = SEG.map(() => 0);
  for (let it = 0; it < N; it++) {
    const w = {}; K.forEach((k) => { w[k] = -Math.log(1 - u()); });
    P.score(w).rows.map((x, i) => [x.profit, i]).sort((a, b) => b[0] - a[0]).forEach((x, rk) => { ranks[x[1]].push(rk + 1); if (rk < 3) top[x[1]]++; });
  }
  const q = (a, f) => a[Math.min(a.length - 1, Math.floor(a.length * f))];
  const R = SEG.map((s, i) => { const a = ranks[i].sort((x, y) => x - y); return { name: short(s), top3: top[i] / N, med: q(a, 0.5), lo: q(a, 0.05), hi: q(a, 0.95) }; });
  const base = P.score().rows, baseRank = {}; P.score().order.forEach((r) => { baseRank[r.id] = r.rank; });
  const byTop = R.map((r, i) => Object.assign({ i: i }, r)).sort((a, b) => b.top3 - a.top3 || a.med - b.med);
  const always = R.filter((r) => r.top3 === 0).length;

  /* ---------- E2: A (역량 7 × 세그먼트 13, 0~1로 나눈 인접성) ---------- */
  const A = P.BASES.map((b) => SEG.map((s) => b.v[s.id] / 3)), pv = base.map((r) => r.profit);
  const Sb = E.cosineMatrix(A), cover = A.map((r) => r.reduce((a, x) => a + x, 0)), Ap = A.map((r) => r.reduce((a, x, j) => a + x * pv[j], 0));
  const BN = P.BASES.map((b) => b.id + " " + b.name.split(/[ +(]/)[0]);
  const avgP = Ap.map((v, i) => v / cover[i]);
  const pairs = []; P.BASES.forEach((_, i) => P.BASES.forEach((__, j) => { if (j > i) pairs.push([BN[i] + " – " + BN[j], Sb[i][j]]); }));
  pairs.sort((a, b) => b[1] - a[1]);

  function draw() {
    X.bars($("x-pm-top"), byTop.map((r) => [r.name, r.top3]), { label: "가중치를 무작위로 바꿨을 때 상위 3위 안에 드는 비율", f: (v) => (v * 100).toFixed(0) + "%" });
    X.bars($("x-pm-band"), byTop.map((r) => [r.name + " (" + r.lo + "~" + r.hi + "위)", r.hi - r.lo]), { label: "순위 90% 구간의 폭", f: (v) => v + "계단" });
    X.heatmap($("x-pm-ov"), Sb, { rows: P.BASES.map((b) => b.id), cols: P.BASES.map((b) => b.id), label: "역량 유형끼리 겹침(코사인)", valueName: "겹침", max: 1, cell: 50 });
    X.bars($("x-pm-ap"), BN.map((n, i) => [n, Ap[i]]).sort((a, b) => b[1] - a[1]), { label: "도달 가능 수익성 A p", f: (v) => v.toFixed(1) });
  }
  $("x-pm-e1-stat").innerHTML = "<span>표본 가중치 <b>" + N.toLocaleString() + "</b>개(시드 7)</span><span>상위 3위 비율 1위 <b>" + byTop[0].name + " " + (byTop[0].top3 * 100).toFixed(0) + "%</b> · 2위 <b>" + byTop[1].name + " " + (byTop[1].top3 * 100).toFixed(0) + "%</b></span><span>한 번도 3위 안에 못 든 세그먼트 <b>" + always + "</b>개</span>";
  $("x-pm-e2-stat").innerHTML = "<span>A: 역량 × 세그먼트 <b>" + A.length + " × " + SEG.length + "</b></span><span>가장 겹치는 역량 <b>" + pairs[0][0] + " " + pairs[0][1].toFixed(2) + "</b></span><span>A p 최대 <b>" + BN[Ap.indexOf(Math.max.apply(null, Ap))] + " " + Math.max.apply(null, Ap).toFixed(1) + "</b></span><span>도달 평균 수익성 A p ÷ A 1 <b>" + BN.map((n, i) => n.split(" ")[0] + " " + avgP[i].toFixed(2)).join(" · ") + "</b></span>";
  draw(); F.onRedraw(draw);
})();
