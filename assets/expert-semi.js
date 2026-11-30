/* 반도체 기업 지도 Expert 구역: E1 태그 행렬 주성분분석(유사성 지도의 축), E2 이익률 다중회귀와 잔차(병목 프리미엄),
   E3 위상 자료 분석(Mapper): 렌즈·구간·거리를 바꿔 72번 그려도 같은 덩어리에 남는 회사 묶음과 무작위 태그 대비 검정 */
(function () {
  "use strict";
  const F = window.Fin, E = window.ExpertMath, X = window.Expert, T = window.SEMI_TAGS, K = window.SEMI_KR, SM = window.SimMap;
  if (!F || !E || !X || !T || !K || !document.getElementById("x-scree")) return;
  const $ = F.$, pc = (v) => (v * 100).toFixed(1) + "%";

  /* ---------- E1: 태그 행렬 X(회사 × 태그, 0/1)의 공분산 주성분 ---------- */
  const C = T.CO.filter((c) => c[1] === "kr"), tags = Object.keys(T.TAG).filter((t) => C.some((c) => c[3].indexOf(t) >= 0));
  const M = C.map((c) => tags.map((t) => (c[3].indexOf(t) >= 0 ? 1 : 0)));
  const P = E.pca(M, { scale: false, k: 2 });
  const L = SM ? SM.layout(C.map((c) => c[3])) : null;
  const cor = (a, b) => { const ma = E.mean(a), mb = E.mean(b); let s = 0, sa = 0, sb = 0; a.forEach((v, i) => { s += (v - ma) * (b[i] - mb); sa += (v - ma) * (v - ma); sb += (b[i] - mb) * (b[i] - mb); }); return s / Math.sqrt(sa * sb); };
  const r1 = L ? cor(L.X.map((x) => x[0]), P.scores.map((s) => s[0])) : null, r2 = L ? cor(L.X.map((x) => x[1]), P.scores.map((s) => s[1])) : null;
  const topLoad = (k) => tags.map((t, j) => [T.TAG[t], P.vectors[k][j]]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 8);
  function drawE1() {
    X.bars($("x-scree"), P.explained.slice(0, 8).map((v, i) => ["PC" + (i + 1), v]), { label: "주성분별 설명 몫", f: pc });
    X.bars($("x-pc1"), topLoad(0), { label: "PC1 방향(고유벡터) 상위 태그" });
    X.bars($("x-pc2"), topLoad(1), { label: "PC2 방향(고유벡터) 상위 태그" });
  }
  $("x-e1-stat").innerHTML = "<span>회사 × 태그 <b>" + C.length + " × " + tags.length + "</b></span><span>PC1 <b>" + pc(P.explained[0]) + "</b> · PC2 <b>" + pc(P.explained[1]) + "</b></span>"
    + (L ? "<span>유사성 지도 축과의 상관 <b>가로 " + r1.toFixed(2) + " · 세로 " + r2.toFixed(2) + "</b>(부호는 방향만 다름)</span>" : "");

  /* ---------- E2: 2025 영업이익률 = β0 + β1 log10(매출) + β2 반복매출 + β3 HBM + β4 후공정 + ε (삼성·하이닉스 제외) ---------- */
  const BIG = { "005930": 1, "000660": 1 };
  const rows = K.cos.filter((c) => !BIG[c.code]).map((c) => { const tg = (T.CO.find((x) => x[0] === c.name) || [0, 0, 0, []])[3]; return { name: c.name, y: c.op25 / c.rev25, x: [Math.log10(c.rev25), tg.indexOf("recur") >= 0 ? 1 : 0, tg.indexOf("hbm") >= 0 ? 1 : 0, tg.indexOf("back") >= 0 ? 1 : 0] }; });
  const R = E.ols(rows.map((r) => r.x), rows.map((r) => r.y), ["log10 매출(억 원)", "반복 매출(소모품·소재)", "HBM 직접 노출", "후공정"]);
  const vif = E.vif(rows.map((r) => r.x));
  function drawE2() {
    if (!R) return;
    X.coefPlot($("x-coef"), R, { label: "영업이익률 회귀계수와 95% 신뢰구간", tick: (v) => (v * 100).toFixed(0) + "%p" });
    const res = rows.map((r, i) => [r.name, R.resid[i]]).sort((a, b) => b[1] - a[1]);
    X.bars($("x-resid"), res, { label: "잔차: 실제 이익률 − 모형 예측", f: (v) => (v >= 0 ? "+" : "") + (v * 100).toFixed(1) + "%p" });
  }
  if (R) $("x-e2-stat").innerHTML = "<span>회사 <b>" + R.n + "</b>곳 · 설명변수 <b>" + (R.k - 1) + "</b>개</span><span>R² <b>" + R.r2.toFixed(2) + "</b> · 조정 R² <b>" + R.adjR2.toFixed(2) + "</b></span><span>잔차 표준편차 <b>" + (R.sigma * 100).toFixed(1) + "%p</b></span><span>VIF 최대 <b>" + Math.max.apply(null, vif).toFixed(2) + "</b></span>";
  /* ---------- E3: 위상 자료 분석(Mapper). 자카드 거리, 렌즈 3개 × 설정 24개 = 72번 그려 같은 덩어리에 남는 비율 ---------- */
  const DJ = E.jaccard(M), MD = E.mds(DJ, 2), ecc = DJ.map((r) => E.mean(r));
  const LENS = [MD.X.map((x) => x[0]), MD.X.map((x) => x[1]), ecc], GRID = [];
  [6, 8, 10, 12].forEach((n) => [0.3, 0.5].forEach((g) => [0.45, 0.5, 0.55].forEach((e) => GRID.push({ n: n, g: g, eps: e }))));
  const CC = E.mapperConsensus(DJ, LENS, GRID), TH = 0.8;
  const pairs = (Cm) => { let k = 0; for (let i = 0; i < Cm.length; i++) for (let j = i + 1; j < Cm.length; j++) if (Cm[i][j] >= TH) k++; return k; };
  const real = pairs(CC), rng = E.Stats.rng(2026), nulls = [];
  for (let t = 0; t < 5; t++) {   /* 태그 열마다 회사 순서를 섞어 태그 수는 그대로 두고 조합만 깨뜨린 자료 */
    const cols = tags.map((_, j) => { const v = M.map((r) => r[j]); for (let i = v.length - 1; i > 0; i--) { const k = Math.floor(rng.u() * (i + 1)), x = v[i]; v[i] = v[k]; v[k] = x; } return v; });
    const Mn = M.map((_, i) => cols.map((c) => c[i])), Dn = E.jaccard(Mn), Mdn = E.mds(Dn, 2);
    nulls.push(pairs(E.mapperConsensus(Dn, [Mdn.X.map((x) => x[0]), Mdn.X.map((x) => x[1]), Dn.map((r) => E.mean(r))], GRID)));
  }
  const seen = new Set(), GROUPS = [];
  C.forEach((_, i) => { if (seen.has(i)) return; const st = [i], g = []; seen.add(i); while (st.length) { const a = st.pop(); g.push(a); C.forEach((__, j) => { if (!seen.has(j) && CC[a][j] >= TH) { seen.add(j); st.push(j); } }); } if (g.length >= 2) GROUPS.push(g); });
  GROUPS.sort((a, b) => b.length - a.length);
  const GN = { mfg: "제조·설계", fe: "전공정 장비", be: "후공정·테스트 장비", mat: "소재", part: "부품·소모품", osat: "후공정 위탁·설계 서비스" };
  const GC = () => ({ mfg: F.css("--accent"), fe: F.css("--input"), be: F.css("--violet"), mat: F.css("--pos"), part: F.css("--total"), osat: F.css("--neg") });
  const common = (g) => tags.filter((t, j) => g.filter((i) => M[i][j]).length >= 0.8 * g.length).map((t) => T.TAG[t]);
  const inGroup = new Set([].concat.apply([], GROUPS));
  const REP = E.mapper(DJ, LENS[0], { n: 10, g: 0.4, eps: 0.5 });
  function drawE3() {
    const col = GC(), dom = (v) => { const cnt = {}; v.members.forEach((i) => { cnt[C[i][2]] = (cnt[C[i][2]] || 0) + 1; }); return Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0]; };
    const pos = REP.nodes.map((v) => [E.mean(v.members.map((i) => LENS[0][i])), E.mean(v.members.map((i) => LENS[1][i]))]);
    X.scatter($("x-tda"), REP.nodes.map((v, k) => ({ x: pos[k][0], y: pos[k][1], r: 3 + 2.2 * Math.sqrt(v.members.length), color: col[dom(v)], label: v.members.length >= 4 ? C[v.members[0]][0] + (v.members.length > 1 ? " 외 " + (v.members.length - 1) : "") : "", title: GN[dom(v)] + " 중심 · " + v.members.length + "곳", rows: [["회사", v.members.map((i) => C[i][0]).join(", ")]] })),
      { paths: REP.edges.map((e) => ({ pts: [pos[e[0]], pos[e[1]]], color: F.css("--ink-2") })), xName: "렌즈: 다차원척도 1축", yName: "꼭짓점 회사들의 2축 평균", fx: (v) => v.toFixed(1), fy: (v) => v.toFixed(1), label: "Mapper 그래프(렌즈 1축, 구간 10개, 겹침 40%, 거리 0.5)", H: 360 });
    X.bars($("x-tda-null"), [["실제 태그", real]].concat(nulls.map((v, i) => ["섞은 태그 " + (i + 1), v])), { label: "72번 중 80% 이상 같은 덩어리에 든 회사 쌍", f: (v) => v.toFixed(0) });
  }
  $("x-e3-stat").innerHTML = "<span>회사 <b>" + C.length + "</b>곳 · 렌즈 3개 × 설정 " + GRID.length + "개 = <b>" + (LENS.length * GRID.length) + "</b>번</span><span>80% 이상 같은 덩어리에 남은 쌍 <b>" + real + "</b> · 섞은 태그 <b>" + Math.min.apply(null, nulls) + "~" + Math.max.apply(null, nulls) + "</b>(전체 " + (C.length * (C.length - 1) / 2).toLocaleString() + "쌍)</span><span>안정 묶음 <b>" + GROUPS.length + "</b>개에 <b>" + inGroup.size + "</b>곳 · 대표 그래프 꼭짓점 " + REP.nodes.length + " · 변 " + REP.edges.length + " · 고리 " + REP.b1 + "</span>";
  $("x-tda-groups").innerHTML = "<div class=\"tw\"><table class=\"pick\"><thead><tr><th>안정 묶음</th><th>무리(작성자 분류)</th><th>회사</th><th>80% 이상이 가진 태그</th></tr></thead><tbody>" + GROUPS.map((g, k) => {
    const cnt = {}; g.forEach((i) => { cnt[C[i][2]] = (cnt[C[i][2]] || 0) + 1; });
    let lo = 1; g.forEach((i) => g.forEach((j) => { if (i < j) lo = Math.min(lo, CC[i][j]); }));
    return "<tr><td>" + (k + 1) + " · " + g.length + "곳<br><small class=\"muted\">최소 공동 소속 " + (lo * 100).toFixed(0) + "%</small></td><td>" + Object.keys(cnt).map((q) => GN[q] + " " + cnt[q]).join(", ") + "</td><td>" + g.map((i) => C[i][0]).join(", ") + "</td><td>" + common(g).join(", ") + "</td></tr>";
  }).join("") + "</tbody></table></div>";
  function draw() { drawE1(); drawE2(); drawE3(); }
  draw(); F.onRedraw(draw);
})();
