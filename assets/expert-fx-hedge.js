/* 환리스크 헤지 Expert 구역(기본값): E1 무산될 수 있는 인수대금의 최소분산 선물환 비율 = 종결 확률(h* = p)과 남는 위험 √(p(1 − p))σ,
   딜 컨틴전트 선물환이 없애는 위험의 값, E2 12개월 수출 순매출의 분산을 환율 경로의 공분산 행렬로 계산:
   같은 헤지 총량의 배분(레이어드 80·50·30 대 최소분산)과 예산 환율 미달 확률 */
(function () {
  "use strict";
  const F = window.Fin, X = window.Expert, Fx = window.FxEngine, S = window.Stats;
  if (!F || !X || !Fx || !S || !document.getElementById("x-fx-p")) return;
  const $ = F.$, m = Fx.DEFAULTS.mkt, d = Fx.DEFAULTS.deal, o = Fx.DEFAULTS.ops, sg = m.vol / 100;
  const eok = (v) => Math.round(v).toLocaleString(), pc = (v, k) => (v * 100).toFixed(k === undefined ? 1 : k) + "%";

  /* ---------- E1: 원화 부담의 계획 대비 차이 X = N (c − h)(S − F), c = 종결 여부(확률 p, 환율과 독립) ---------- */
  const s = Fx.dealSetup(m, d), t = d.months / 12, sdS = s.F * Math.sqrt(Math.exp(sg * sg * t) - 1), unit = d.usd * sdS / 100;   /* 억원 */
  const sdX = (p, h) => unit * Math.sqrt(p - 2 * p * h + h * h);
  const PS = [0.5, 0.8, 0.95, 1], HS = []; for (let h = 0; h <= 1.0001; h += 0.02) HS.push(h);
  const p0 = 0.8, dcCost = d.usd * (s.dcRate - s.F) / 100 * p0;
  /* 시뮬레이션으로 확인: p 0.8, h 0.8 */
  const r1 = S.rng(4), N1 = 100000, xs = []; for (let i = 0; i < N1; i++) { const c = r1.u() < p0 ? 1 : 0, ST = s.F * Math.exp(sg * Math.sqrt(t) * r1.normal() - sg * sg * t / 2); xs.push(d.usd * (c - p0) * (ST - s.F) / 100); }
  const sdMc = S.sd(xs);

  /* ---------- E2: 월별 순노출 net, Sᵢ = Fᵢ e^(σWᵢ − σ²tᵢ/2), Cov(Sᵢ, Sⱼ) = FᵢFⱼ(e^(σ² min(tᵢ, tⱼ)) − 1) ---------- */
  const net = o.sales - o.costs, FW = Array.from({ length: 12 }, (_, i) => Fx.forward(m, i + 1));
  const C = FW.map((a, i) => FW.map((b, j) => a * b * (Math.exp(sg * sg * Math.min(i + 1, j + 1) / 12) - 1) * net * net / 1e4));
  const varOf = (h) => { let v = 0; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) v += (1 - h[i]) * (1 - h[j]) * C[i][j]; return v; };
  const lay = FW.map((_, i) => o.ratios[i < 3 ? 0 : i < 6 ? 1 : 2] / 100), H = lay.reduce((a, b) => a + b, 0) / 12, flat = FW.map(() => H), none = FW.map(() => 0);
  /* 헤지 총량을 같게(평균 H) 두고 분산을 최소로: 사영 경사하강(0 ≤ hᵢ ≤ 1) */
  let mv = flat.slice();
  for (let it = 0; it < 6000; it++) {
    const y = mv.map((v, i) => { let g = 0; for (let j = 0; j < 12; j++) g -= 2 * (1 - mv[j]) * C[i][j]; return v - 0.00005 * g; });
    let lo = -2, hi = 2; for (let k = 0; k < 50; k++) { const mu = (lo + hi) / 2, sum = y.reduce((a, v) => a + Math.min(1, Math.max(0, v - mu)), 0); if (sum > 12 * H) lo = mu; else hi = mu; }
    const mu = (lo + hi) / 2; mv = y.map((v) => Math.min(1, Math.max(0, v - mu)));
  }
  const STR = [["헤지 안 함", none], ["레이어드 " + o.ratios.join("·"), lay], ["평평 " + pc(H, 1), flat], ["최소분산 배분", mv]];
  const mean = FW.reduce((a, f) => a + net * f / 100, 0), bud = net * 12 * o.budget / 100;
  const r2 = S.rng(1), N2 = 60000, miss = STR.map(() => 0);
  for (let k = 0; k < N2; k++) { let W = 0; const tot = STR.map(() => 0); for (let i = 0; i < 12; i++) { W += Math.sqrt(1 / 12) * r2.normal(); const Si = FW[i] * Math.exp(sg * W - sg * sg * (i + 1) / 24); STR.forEach((q, j) => { tot[j] += net * (q[1][i] * FW[i] + (1 - q[1][i]) * Si) / 100; }); } tot.forEach((v, j) => { if (v < bud) miss[j]++; }); }
  const RES = STR.map((q, j) => ({ name: q[0], sd: Math.sqrt(varOf(q[1])), miss: miss[j] / N2 }));

  function draw() {
    const col = [F.css("--mark-muted"), F.css("--accent"), F.css("--input"), F.css("--neg")];
    X.scatter($("x-fx-p"), PS.map((p, i) => ({ x: p * 100, y: sdX(p, p), r: 5, color: col[i], label: "p " + p, title: "종결 확률 " + pc(p, 0), rows: [["최소분산 비율", pc(p, 0)], ["남는 표준편차", eok(sdX(p, p)) + "억"], ["100% 헤지", eok(sdX(p, 1)) + "억"], ["헤지 안 함", eok(sdX(p, 0)) + "억"]] })).concat([{ x: 0, y: 0, r: 0.01 }, { x: 100, y: unit + 5, r: 0.01 }]),
      { paths: PS.map((p, i) => ({ pts: HS.map((h) => [h * 100, sdX(p, h)]), color: col[i] })), xName: "선물환 헤지 비율(%)", yName: "종결 시점 원화 부담의 표준편차(억원)", fx: (v) => v.toFixed(0), fy: (v) => v.toFixed(0), label: "종결 확률별 헤지 비율과 남는 위험", H: 300 });
    X.scatter($("x-fx-alloc"), FW.map((_, i) => ({ x: i + 1, y: mv[i] * 100, r: 4.5, color: F.css("--neg"), title: (i + 1) + "개월 뒤", rows: [["최소분산", pc(mv[i], 0)], ["레이어드", pc(lay[i], 0)]] })).concat(FW.map((_, i) => ({ x: i + 1, y: lay[i] * 100, r: 4.5, color: F.css("--input"), title: (i + 1) + "개월 뒤" }))).concat([{ x: 1, y: 0, r: 0.01 }, { x: 12, y: 100, r: 0.01 }]),
      { paths: [{ pts: FW.map((_, i) => [i + 1, mv[i] * 100]), color: F.css("--neg") }, { pts: FW.map((_, i) => [i + 1, lay[i] * 100]), color: F.css("--input") }], xName: "몇 개월 뒤 들어오는 대금", yName: "헤지 비율(%)", fx: (v) => v.toFixed(0), fy: (v) => v.toFixed(0), label: "같은 총량의 두 배분", H: 260 });
    X.bars($("x-fx-miss"), RES.map((q) => [q.name + " · σ " + eok(q.sd) + "억", q.miss]), { label: "12개월 원화 순매출이 예산(" + o.budget.toLocaleString() + "원) 아래일 확률", f: (v) => pc(v) });
  }
  $("x-fx-e1-stat").innerHTML = "<span>인수대금 " + d.usd + "백만 달러 · " + d.months + "개월 · 환율 σ " + m.vol + "% → 원화 표준편차 <b>" + eok(unit) + "억</b></span><span>종결 확률 80%: 헤지 안 함 <b>" + eok(sdX(p0, 0)) + "억</b> · 100% 선물환 <b>" + eok(sdX(p0, 1)) + "억</b> · 80% 선물환 <b>" + eok(sdX(p0, p0)) + "억</b>(시뮬레이션 " + eok(sdMc) + ")</span><span>딜 컨틴전트 선물환: 남는 위험 0, 기대 비용 <b>" + dcCost.toFixed(1) + "억</b>(가산 " + d.dcp + "% × 종결 확률)</span>";
  $("x-fx-e2-stat").innerHTML = "<span>월 순노출 " + net + "백만 달러 · 기대 순매출 " + eok(mean) + "억 · 예산 " + eok(bud) + "억</span><span>헤지 총량 " + pc(H, 1) + " 같을 때 표준편차: 레이어드 <b>" + eok(RES[1].sd) + "억</b> · 평평 <b>" + eok(RES[2].sd) + "억</b> · 최소분산 <b>" + eok(RES[3].sd) + "억</b>(헤지 안 함 " + eok(RES[0].sd) + ")</span><span>예산 미달 확률 " + RES.map((q) => pc(q.miss, 0)).join(" → ") + "</span>";
  draw(); F.onRedraw(draw);
})();
