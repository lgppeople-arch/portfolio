/* 성과평가(MBO·KPI) Expert 구역(기본값·예시 48개 팀 기준): E1 평가자 보정이 지우는 분산(본부 몫과 같은 본부 안 평가자 몫, 겹친 회귀 F 검정)과 등급 이동 행렬,
   E2 구간 점수의 기울기(조각별 선형의 야코비)와 다음 등급까지 지표 하나로 필요한 거리 */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, M = window.MboEngine;
  if (!F || !E || !X || !M || !document.getElementById("x-mb-move")) return;
  const $ = F.$, x = M.DEFAULTS, sum = (a) => a.reduce((s, v) => s + v, 0);

  /* ---------- E1 ---------- */
  const t = M.sampleTeams(), d = M.distribution(t, x.grades, x.pool), o = d.order, y = t.map((q) => q.score);
  const DV = Array.from(new Set(t.map((q) => q.div))), RS = Array.from(new Set(t.map((q) => q.rater))).sort();
  const nf = E.nestedF(t.map((q) => DV.slice(1).map((v) => (q.div === v ? 1 : 0))), t.map((q) => RS.slice(1).map((v) => (q.rater === v ? 1 : 0))), y);
  const sst = sum(y.map((v) => (v - d.d.mean) * (v - d.d.mean))), shDiv = nf.r2r, shRater = nf.r2u - nf.r2r;
  const MOVE = o.map((a) => o.map((b) => t.filter((_, i) => d.g0[i] === a && d.g1[i] === b).length));
  const byR = RS.map((r) => { const ix = t.map((_, i) => i).filter((i) => t[i].rater === r), q = d.byRater.stats.find((s) => s.key === r); return { r: r, ch: ix.filter((i) => d.g0[i] !== d.g1[i]).length, stretch: d.d.sd / q.sd, sd: q.sd }; });
  const moved = sum(d.alloc0.map((v, i) => Math.abs(v - d.alloc1[i]))) / 2;

  /* ---------- E2: 지표 하나만 움직일 때 ---------- */
  const ev = M.evaluate(x), up = x.grades.slice().sort((a, b) => a.min - b.min);
  const totalWith = (oi, ki, a) => { const z = JSON.parse(JSON.stringify(x)); z.orgs[oi].kpis[ki].act = a; return M.evaluate(z).orgs[oi].total; };
  const K = [];
  ev.orgs.forEach((g, oi) => {
    const nx = up.find((q) => q.min > g.total);
    x.orgs[oi].kpis.forEach((k, ki) => {
      const s = k.dir === "down" ? -1 : 1, band = Math.abs(k.tg - k.th), step = 0.1 * band;
      const gain = totalWith(oi, ki, k.act + s * step) - g.total;          /* 하한~목표 폭의 10%만큼 좋아질 때 총점 변화 */
      let need = null;
      if (nx && totalWith(oi, ki, k.st) >= nx.min) { let lo = 0, hi = Math.abs(k.st - k.act); for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (totalWith(oi, ki, k.act + s * m) >= nx.min) hi = m; else lo = m; } need = hi; }
      K.push({ org: g.name, grade: g.grade, next: nx ? nx.g : null, gap: nx ? nx.min - g.total : null, k: k, gain: gain, need: need, band: band });
    });
  });
  const reach = K.filter((r) => r.need !== null);

  function draw() {
    X.heatmap($("x-mb-move"), MOVE, { rows: o.map((g) => "보정 전 " + g), cols: o.map((g) => "보정 후 " + g), label: "등급 이동(팀 수)", valueName: "팀 수", digits: 0, max: 13, cell: 56 });
    X.bars($("x-mb-var"), [["본부 차이", shDiv], ["같은 본부 안 평가자 차이(생산 B·C)", shRater], ["팀 사이 나머지", 1 - nf.r2u]], { label: "점수 분산의 몫", f: (v) => (v * 100).toFixed(1) + "%" });
    X.bars($("x-mb-grad"), K.map((r) => [r.org.slice(0, 2) + " · " + r.k.name, r.gain]), { label: "하한~목표 폭의 10%만큼 좋아질 때 총점 변화(점)", f: (v) => v.toFixed(2) });
  }
  $("x-mb-e1-stat").innerHTML = "<span>점수 제곱합 <b>" + sst.toFixed(0) + "</b>(분산 " + (sst / (y.length - 1)).toFixed(1) + ") = 본부 <b>" + (shDiv * 100).toFixed(1) + "%</b> + 같은 본부 안 평가자 <b>" + (shRater * 100).toFixed(1) + "%</b> + 나머지 " + ((1 - nf.r2u) * 100).toFixed(1) + "%</span><span>평가자 효과 F 검정(본부 통제) <b>F " + nf.F.toFixed(2) + " · p " + nf.p.toFixed(3) + "</b></span><span>등급이 바뀐 팀 <b>" + d.changed + "</b> / " + d.n + " · 옮겨 간 인센티브 <b>" + moved.toFixed(2) + "억</b> / " + x.pool + "억</span>";
  $("x-mb-e2-stat").innerHTML = ev.orgs.map((g) => { const nx = up.find((q) => q.min > g.total); return "<span>" + g.name + " <b>" + g.total.toFixed(1) + " " + g.grade + "</b>" + (nx ? " → " + nx.g + "까지 " + (nx.min - g.total).toFixed(1) + "점" : "") + "</span>"; }).join("") + "<span>지표 하나로 다음 등급에 닿는 경우 <b>" + reach.length + "</b> / " + K.length + "개</span>";
  draw(); F.onRedraw(draw);
})();
