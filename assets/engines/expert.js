/* Expert 구역 공용 계산: 행렬·벡터·선형대수. 회귀(다중회귀·t값)와 역행렬·촐레스키는 assets/stats.js(Stats)를 쓴다.
   - 행렬 기본: 전치, 곱, 항등행렬, 대각
   - 표준화와 상관행렬: Z = (X − 평균) ÷ 표준편차, R = ZᵀZ ÷ (n − 1)
   - 고유분해(야코비)와 주성분분석: R = V Λ Vᵀ, 점수 = Z V, 적재값 = V √Λ
   - 수치 미분: 함수의 기울기 벡터(중심 차분)
   - 변화 분해: 곱(r × m)의 변화를 중간점으로 나누기, 여러 인수 곱의 로그 변화 나누기
   - 분산 분해: y = Σ xₖ 일 때 var(y) = Σ cov(xₖ, y), 인수별 몫. 코사인 유사도 행렬
   - 시계열: 자기상관함수(ACF)와 그 첫 봉우리로 잰 주기, 야코비 행렬(여러 출력의 기울기)
   - 겹친 모형의 F 검정: 제약 모형 X₀ ⊂ 비제약 모형 X₁ (그레인저 인과 검정에 씀)
   - 결정계수의 섀플리 분해(설명변수마다 R² 몫, 합 = 전체 R²)와 프리시-워-러벨 잔차(부분 회귀)
   - 잔액 다리(B₁ = B₀ + Σ fⱼ)의 로그 증가율 섀플리 분해: 흐름마다 몫, 합 = ln(B₁ ÷ B₀)
   계산은 브라우저와 Node에서 같게 돌고, assets/checks.js가 알려진 값으로 확인한다. */
(function (root, factory) {
  const S = typeof module === "object" && module.exports ? require("../stats.js") : root.Stats;
  const api = factory(S);
  if (typeof module === "object" && module.exports) module.exports = api; else root.ExpertMath = api;
})(typeof self !== "undefined" ? self : this, function (Stats) {
  "use strict";
  const T = (A) => A[0].map((_, j) => A.map((r) => r[j]));
  const mul = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
  const eye = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (__, j) => (i === j ? 1 : 0)));
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) * (v - m), 0) / (a.length - 1)); };

  /* 열마다 표준화. 분산이 0인 열은 0으로 둔다 */
  function standardize(X) {
    const cols = T(X), mu = cols.map(mean), s = cols.map(sd);
    return { Z: X.map((r) => r.map((v, j) => (s[j] > 0 ? (v - mu[j]) / s[j] : 0))), mu: mu, sd: s };
  }
  function corrMatrix(X) { const Z = standardize(X).Z, n = X.length; return mul(T(Z), Z).map((r) => r.map((v) => v / (n - 1))); }
  function covMatrix(X) { const cols = T(X), mu = cols.map(mean), C = X.map((r) => r.map((v, j) => v - mu[j])), n = X.length; return mul(T(C), C).map((r) => r.map((v) => v / (n - 1))); }

  /* 대칭 행렬 고유분해(야코비 회전). 고유값 큰 순서, vectors[k]는 k번째 고유벡터(길이 1) */
  function eig(M) {
    const n = M.length, A = M.map((r) => r.slice()), V = eye(n);
    for (let sweep = 0; sweep < 100; sweep++) {
      let off = 0;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] * A[i][j];
      if (off < 1e-22) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-15) continue;
        const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b; }
        for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b; }
        for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; }
      }
    }
    const idx = A.map((_, i) => i).sort((a, b) => A[b][b] - A[a][a]);
    return { values: idx.map((i) => A[i][i]), vectors: idx.map((i) => { const v = V.map((r) => r[i]); const big = v.reduce((m, x) => (Math.abs(x) > Math.abs(m) ? x : m), 0); return big < 0 ? v.map((x) => -x) : v; }) };
  }

  /* 주성분분석. scale=true면 상관행렬(단위가 다른 지표), false면 공분산 */
  function pca(X, opt) {
    opt = opt || {};
    const scale = opt.scale !== false, st = standardize(X), cols = T(X), mu = cols.map(mean);
    const Z = scale ? st.Z : X.map((r) => r.map((v, j) => v - mu[j]));
    const C = scale ? corrMatrix(X) : covMatrix(X), E = eig(C), tot = E.values.reduce((s, v) => s + Math.max(0, v), 0);
    const k = opt.k || Math.min(3, C.length);
    const W = E.vectors.slice(0, k);                       /* k × p */
    const scores = Z.map((r) => W.map((w) => r.reduce((s, v, j) => s + v * w[j], 0)));
    const loadings = W.map((w, i) => w.map((x) => x * Math.sqrt(Math.max(0, E.values[i]))));   /* 변수와 주성분의 상관(scale=true일 때) */
    return { values: E.values, explained: E.values.map((v) => Math.max(0, v) / tot), vectors: W, scores: scores, loadings: loadings, C: C };
  }

  /* 기울기 벡터(중심 차분): f: 배열 → 숫자 */
  function gradient(f, x, h) {
    h = h || 1;
    return x.map((_, i) => { const a = x.slice(), b = x.slice(); a[i] += h; b[i] -= h; return (f(a) - f(b)) / (2 * h); });
  }

  /* 다중회귀(Stats.mlr)에 이름과 95% 신뢰구간을 붙인다. X는 행마다 설명변수(절편 제외) */
  function ols(X, y, names) {
    const r = Stats.mlr(X, y); if (!r) return null;
    const q = Stats.tInv(0.975, r.df);
    r.names = ["절편"].concat(names || []);
    r.lo = r.b.map((b, i) => b - q * r.se[i]); r.hi = r.b.map((b, i) => b + q * r.se[i]);
    return r;
  }
  /* 분산팽창계수: 설명변수끼리 얼마나 겹치나(10 넘으면 계수 해석이 불안정) */
  function vif(X) {
    return X[0].map((_, j) => { const y = X.map((r) => r[j]), Xo = X.map((r) => r.filter((__, k) => k !== j)); const r = Stats.mlr(Xo, y); return r ? 1 / Math.max(1e-12, 1 - r.r2) : Infinity; });
  }

  /* 곱의 변화를 중간점(대칭)으로 나눈다: Δ(r·m) = Δr·m̄ + r̄·Δm (교차항 없이 정확히 맞음). 벡터(부문별)를 받는다 */
  function midpointSplit(r0, m0, r1, m1) {
    const a = r0.map((_, i) => (r1[i] - r0[i]) * (m0[i] + m1[i]) / 2), b = r0.map((_, i) => (r0[i] + r1[i]) / 2 * (m1[i] - m0[i]));
    return { scale: a, rate: b, total: a.map((v, i) => v + b[i]) };
  }
  /* 양수 인수 곱 y = Π fₖ 의 로그 변화를 인수별로 나눈다: Δln y = Σ Δln fₖ. share는 각 몫 ÷ 합 */
  function logSplit(f0, f1) {
    const d = f0.map((v, k) => Math.log(f1[k] / v)), tot = d.reduce((s, v) => s + v, 0);
    return { dln: d, total: tot, share: d.map((v) => v / tot) };
  }
  /* 합으로 된 변수의 분산 분해: y = Σₖ xₖ 이면 var(y) = Σₖ cov(xₖ, y) = 1ᵀ C 1. share = C 1 ÷ 1ᵀ C 1 (음수 가능, 합 1) */
  function varShare(X) {
    const C = covMatrix(X), rows = C.map((r) => r.reduce((s, v) => s + v, 0)), tot = rows.reduce((s, v) => s + v, 0);
    return { C: C, cov: rows, total: tot, share: rows.map((v) => v / tot) };
  }
  /* 행 벡터끼리 코사인 유사도 행렬: Sᵢⱼ = aᵢ·aⱼ ÷ (‖aᵢ‖ ‖aⱼ‖) */
  function cosineMatrix(A) {
    const nr = A.map((r) => Math.sqrt(r.reduce((s, v) => s + v * v, 0)));
    return A.map((a, i) => A.map((b, j) => a.reduce((s, v, k) => s + v * b[k], 0) / (nr[i] * nr[j])));
  }
  /* 자기상관함수: ρ(k) = Σₜ (xₜ − x̄)(xₜ₊ₖ − x̄) ÷ Σₜ (xₜ − x̄)², k = 1..maxLag */
  function acf(x, maxLag) {
    const m = mean(x), d = x.reduce((s, v) => s + (v - m) * (v - m), 0);
    return Array.from({ length: maxLag }, (_, i) => { const k = i + 1; let s = 0; for (let t = 0; t + k < x.length; t++) s += (x[t] - m) * (x[t + k] - m); return s / d; });
  }
  /* 주기: ACF가 처음 음수로 내려간 뒤 다시 올라 만드는 첫 봉우리의 시차. 없으면 null */
  function acfPeriod(x, maxLag) {
    const a = acf(x, maxLag || Math.floor(x.length / 2)), neg = a.findIndex((v) => v < 0);
    if (neg < 0) return null;
    for (let i = neg + 1; i < a.length - 1; i++) if (a[i] > 0 && a[i] >= a[i - 1] && a[i] >= a[i + 1]) return { lag: i + 1, r: a[i], acf: a };
    return null;
  }
  /* 야코비 행렬: f: ℝⁿ → ℝᵐ, Jᵢⱼ = ∂fᵢ/∂xⱼ (중심 차분, 변수마다 간격 h[j]) */
  function jacobian(f, x, h) {
    const cols = x.map((_, j) => { const a = x.slice(), b = x.slice(), hj = Array.isArray(h) ? h[j] : (h || 1); a[j] += hj; b[j] -= hj; const fa = f(a), fb = f(b); return fa.map((v, i) => (v - fb[i]) / (2 * hj)); });
    return cols[0].map((_, i) => cols.map((c) => c[i]));
  }
  /* 겹친 회귀의 F 검정: X1의 앞 열들이 X0(같은 순서)이고 뒤에 q개를 더했을 때, 더한 계수가 모두 0인가.
     F = [(SSE₀ − SSE₁) ÷ q] ÷ [SSE₁ ÷ (n − k₁)],  k₁ = 절편 포함 비제약 모형 계수 수 */
  function nestedF(X0, X1, y) {
    const r0 = Stats.mlr(X0, y), r1 = Stats.mlr(X1, y); if (!r0 || !r1) return null;
    const n = y.length, k1 = X1[0].length + 1, q = X1[0].length - X0[0].length, m = mean(y), sst = y.reduce((s, v) => s + (v - m) * (v - m), 0);
    const sse0 = (1 - r0.r2) * sst, sse1 = (1 - r1.r2) * sst, F = ((sse0 - sse1) / q) / (sse1 / (n - k1));
    return { F: F, df1: q, df2: n - k1, p: Stats.fSf(F, q, n - k1), r2r: r0.r2, r2u: r1.r2, n: n, fit: r1 };
  }
  /* R²의 섀플리 분해: 변수 j의 몫 = 모든 부분집합 S(j 제외)에 대해 [R²(S ∪ j) − R²(S)]의 가중 평균,
     가중치 |S|!(p − |S| − 1)! ÷ p!. 몫의 합 = 전체 R². 변수 수 p가 작을 때(2ᵖ번 회귀)만 쓴다 */
  function shapleyR2(X, y) {
    const p = X[0].length, memo = {}, fact = (n) => (n <= 1 ? 1 : n * fact(n - 1)), m = mean(y), sst = y.reduce((s, v) => s + (v - m) * (v - m), 0);
    const r2 = (mask) => { if (mask === 0) return 0; if (memo[mask] != null) return memo[mask]; const cols = []; for (let j = 0; j < p; j++) if (mask & (1 << j)) cols.push(j); const r = Stats.mlr(X.map((row) => cols.map((j) => row[j])), y); return (memo[mask] = r ? 1 - r.sse / sst : 0); };
    const phi = Array.from({ length: p }, (_, j) => { let s = 0; for (let mask = 0; mask < (1 << p); mask++) { if (mask & (1 << j)) continue; let k = 0; for (let q = 0; q < p; q++) if (mask & (1 << q)) k++; s += fact(k) * fact(p - k - 1) / fact(p) * (r2(mask | (1 << j)) - r2(mask)); } return s; });
    return { share: phi, total: r2((1 << p) - 1) };
  }
  /* 프리시-워-러벨: x와 y를 통제변수 W로 각각 회귀한 잔차. 잔차끼리 기울기 = 전체 회귀에서 x의 계수 */
  function fwl(x, y, W) {
    const rx = Stats.mlr(W, x), ry = Stats.mlr(W, y); if (!rx || !ry) return null;
    let sxy = 0, sxx = 0; rx.resid.forEach((v, i) => { sxy += v * ry.resid[i]; sxx += v * v; });
    return { ex: rx.resid, ey: ry.resid, slope: sxy / sxx };
  }

  /* 잔액 다리 B₁ = B₀ + Σ fⱼ 의 로그 증가율을 흐름 fⱼ마다 나눈다(넣는 순서를 모두 평균한 섀플리 몫).
     g(S) = ln((B₀ + Σ_{j∈S} fⱼ) ÷ B₀), 합 = ln(B₁ ÷ B₀). 중간 잔액이 0 이하가 되는 조합이 있으면 null */
  function bridgeShapley(b0, f) {
    const k = f.length, fact = [1]; for (let i = 1; i <= k; i++) fact[i] = fact[i - 1] * i;
    const g = (m) => { let s = b0; for (let j = 0; j < k; j++) if ((m >> j) & 1) s += f[j]; return s > 0 ? Math.log(s / b0) : NaN; };
    const pc = (m) => { let c = 0; while (m) { c += m & 1; m >>= 1; } return c; };
    const phi = f.map(() => 0);
    for (let j = 0; j < k; j++) for (let m = 0; m < (1 << k); m++) {
      if ((m >> j) & 1) continue;
      const s = pc(m); phi[j] += (fact[s] * fact[k - s - 1] / fact[k]) * (g(m | (1 << j)) - g(m));
    }
    const total = g((1 << k) - 1);
    return b0 > 0 && phi.every(isFinite) && isFinite(total) ? { phi: phi, total: total, share: phi.map((v) => v / total) } : null;
  }

  /* 물량·믹스·비율 분해: CM = Σ Rₛ cₛ. 물량 = (R₁ − R₀) c̄₀, 믹스 = R₁ Σ (w₁ₛ − w₀ₛ) c₀ₛ, 비율 = Σ R₁ₛ (c₁ₛ − c₀ₛ). 합 = CM₁ − CM₀
     (w = 부문 매출 비중, c̄₀ = 계획의 가중 평균 이익률) */
  function mixSplit(R0, c0, R1, c1) {
    const T0 = R0.reduce((a, b) => a + b, 0), T1 = R1.reduce((a, b) => a + b, 0), cbar = R0.reduce((s, r, i) => s + r * c0[i], 0) / T0;
    const vol = (T1 - T0) * cbar, mix = R1.reduce((s, r, i) => s + (r - R0[i] / T0 * T1) * c0[i], 0), rate = R1.reduce((s, r, i) => s + r * (c1[i] - c0[i]), 0);
    return { vol: vol, mix: mix, rate: rate, total: R1.reduce((s, r, i) => s + r * c1[i], 0) - R0.reduce((s, r, i) => s + r * c0[i], 0) };
  }

  /* 노이만 급수: x = b + A x 의 해 (I − A)⁻¹b 를 Σ Aᵐb 로 쌓는다. 부분합, 정확한 해, 스펙트럼 반지름(거듭제곱 비율) */
  function neumann(A, b, K) {
    const n = b.length, step = (v) => A.map((r) => r.reduce((s, a, j) => s + a * v[j], 0)), part = [];
    let term = b.slice(), acc = b.slice(), rho = 0; part.push(acc.slice());
    for (let k = 1; k <= (K || 20); k++) {
      const nx = step(term), n0 = Math.hypot.apply(null, term), n1 = Math.hypot.apply(null, nx);
      if (n0 > 0 && k > 1) rho = Math.pow(n1 / Math.hypot.apply(null, b), 1 / k);
      term = nx; acc = acc.map((v, i) => v + term[i]); part.push(acc.slice());
    }
    const exact = Stats.solve(eye(n).map((r, i) => r.map((v, j) => v - A[i][j])), b);
    return { part: part, exact: exact, rho: rho };
  }
  /* 영향점: 지렛값 hᵢ = xᵢᵀ(XᵀX)⁻¹xᵢ (절편 포함), 쿡의 거리 Dᵢ = eᵢ² hᵢ ÷ (p s² (1 − hᵢ)²) */
  function influence(X, y) {
    const Z = X.map((r) => [1].concat(r)), p = Z[0].length, n = Z.length, inv = Stats.inverse(mul(T(Z), Z));
    const b = inv.map((r) => r.reduce((s, v, j) => s + v * Z.reduce((t, z, i) => t + z[j] * y[i], 0), 0));
    const e = Z.map((z, i) => y[i] - z.reduce((s, v, j) => s + v * b[j], 0)), s2 = e.reduce((s, v) => s + v * v, 0) / (n - p);
    const h = Z.map((z) => z.reduce((s, v, j) => s + v * inv[j].reduce((t, w, k) => t + w * z[k], 0), 0));
    return { b: b, e: e, h: h, cook: e.map((v, i) => v * v * h[i] / (p * s2 * Math.pow(1 - h[i], 2))), p: p, n: n, s2: s2 };
  }
  /* 관리도 평균 런 길이(ARL). 슈하트: 1 ÷ P(|z + δ| > L). EWMA(정상 상태 한계 ±L√(λ/(2−λ))): 브룩-에번스 마르코프 연쇄, 상태 m개 */
  const shewhartArl = (delta, L) => 1 / (Stats.normCdf(-L - delta) + 1 - Stats.normCdf(L - delta));
  function ewmaArl(lam, L, delta, m) {
    m = m || 151; const h = L * Math.sqrt(lam / (2 - lam)), w = 2 * h / m, c = (i) => -h + (i + 0.5) * w;
    const Q = Array.from({ length: m }, (_, i) => Array.from({ length: m }, (__, j) => {
      const lo = (c(j) - w / 2 - (1 - lam) * c(i)) / lam - delta, hi = (c(j) + w / 2 - (1 - lam) * c(i)) / lam - delta;
      return (i === j ? 1 : 0) - (Stats.normCdf(hi) - Stats.normCdf(lo));
    }));
    const arl = Stats.solve(Q, Array(m).fill(1));
    return arl[Math.floor(m / 2)];
  }
  /* 위상 자료 분석 Mapper. D: 거리 행렬, f: 렌즈(점마다 실수 하나).
     렌즈 범위를 n개 구간(겹침 g)으로 덮고, 구간마다 거리 eps 이하로 이어지는 점들(단일 연결 군집)을 꼭짓점 하나로 만든다.
     같은 점을 공유하는 꼭짓점끼리 변으로 잇는다. 반환: nodes[{bin, members}], edges[[i, j]], comps(꼭짓점 묶음), b1 = 변 − 꼭짓점 + 덩어리 수(고리 수) */
  function mapper(D, f, o) {
    o = o || {}; const n = o.n || 10, g = o.g == null ? 0.4 : o.g, eps = o.eps, N = f.length;
    const lo = Math.min.apply(null, f), hi = Math.max.apply(null, f), L = (hi - lo) / (n - (n - 1) * g), st = L * (1 - g), nodes = [];
    const uf = (m) => { const p = Array.from({ length: m }, (_, i) => i), fd = (x) => { while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; }; return { fd: fd, un: (a, b) => { p[fd(a)] = fd(b); } }; };
    for (let i = 0; i < n; i++) {
      const a = lo + i * st, b = a + L, idx = [];
      for (let k = 0; k < N; k++) if (f[k] >= a - 1e-12 && f[k] <= b + 1e-12) idx.push(k);
      if (!idx.length) continue;
      const U = uf(idx.length);
      for (let p = 0; p < idx.length; p++) for (let q = p + 1; q < idx.length; q++) if (D[idx[p]][idx[q]] <= eps) U.un(p, q);
      const by = {}; idx.forEach((k, p) => { const r = U.fd(p); (by[r] = by[r] || []).push(k); });
      Object.keys(by).forEach((r) => nodes.push({ bin: i, members: by[r] }));
    }
    const edges = [], U = uf(nodes.length), sets = nodes.map((v) => new Set(v.members));
    for (let p = 0; p < nodes.length; p++) for (let q = p + 1; q < nodes.length; q++) if (nodes[q].members.some((k) => sets[p].has(k))) { edges.push([p, q]); U.un(p, q); }
    const cm = {}; nodes.forEach((_, v) => { const r = U.fd(v); (cm[r] = cm[r] || []).push(v); });
    const comps = Object.values(cm);
    return { nodes: nodes, edges: edges, comps: comps, b1: edges.length - nodes.length + comps.length };
  }
  /* 여러 렌즈 × 설정에서 두 점이 같은 덩어리에 든 비율(공동 소속 행렬) */
  function mapperConsensus(D, lenses, grid) {
    const N = D.length, C = Array.from({ length: N }, () => new Array(N).fill(0)); let k = 0;
    lenses.forEach((f) => grid.forEach((o) => {
      const M = mapper(D, f, o);
      M.comps.forEach((c) => { const m = Array.from(new Set([].concat.apply([], c.map((v) => M.nodes[v].members)))); m.forEach((i) => m.forEach((j) => { C[i][j]++; })); });
      k++;
    }));
    return C.map((r) => r.map((v) => v / k));
  }
  /* 고전적 다차원척도법: B = −½ J D² J 의 고유분해, 좌표 = 고유벡터 × √고윳값 */
  function mds(D, k) {
    const N = D.length, D2 = D.map((r) => r.map((v) => v * v)), rm = D2.map((r) => r.reduce((s, v) => s + v, 0) / N), gm = rm.reduce((s, v) => s + v, 0) / N;
    const B = D2.map((r, i) => r.map((v, j) => -0.5 * (v - rm[i] - rm[j] + gm))), G = eig(B);
    return { X: Array.from({ length: N }, (_, i) => G.vectors.slice(0, k || 2).map((v, j) => v[i] * Math.sqrt(Math.max(0, G.values[j])))), values: G.values };
  }
  const jaccard = (A) => A.map((a) => A.map((b) => { let u = 0, c = 0; a.forEach((v, j) => { if (v || b[j]) u++; if (v && b[j]) c++; }); return u ? 1 - c / u : 0; }));
  /* 로그정규 금액 분포 X ~ LN(μ, σ²)에서 X ≤ L 인 건수 몫과 금액 몫(부분 기댓값): Φ(z), Φ(z − σ), z = (ln L − μ) ÷ σ */
  const lognormShare = (mu, sg, L) => (L <= 0 ? { count: 0, value: 0 } : !isFinite(L) ? { count: 1, value: 1 } : { count: Stats.normCdf((Math.log(L) - mu) / sg), value: Stats.normCdf((Math.log(L) - mu) / sg - sg) });
  /* 직선들 yₖ = cₖ + rₖ x 의 아래 포락선(x ≥ 0). 반환: 쓰이는 직선 번호 순서와 바뀌는 점 x (단계를 건너뛰면 그 직선은 빠진다) */
  function envelopeCuts(c, r) {
    const on = [0], cuts = [];
    for (let k = 1; k < c.length; k++) {
      for (;;) {
        const j = on[on.length - 1], x = (c[k] - c[j]) / (r[j] - r[k]);
        if (r[k] >= r[j]) break;
        if (cuts.length && x <= cuts[cuts.length - 1]) { on.pop(); cuts.pop(); continue; }
        on.push(k); cuts.push(Math.max(0, x)); break;
      }
    }
    return { lines: on, cuts: cuts };
  }
  /* n개 표준정규의 최댓값의 기댓값 E[max] = ∫ x · n φ(x) Φ(x)ⁿ⁻¹ dx (사다리꼴 적분). 공통가치 경매의 승자의 저주 크기 */
  function expMaxNormal(n) {
    if (n <= 1) return 0;
    let s = 0; const h = 0.002;
    for (let x = -9; x <= 9; x += h) s += x * n * Stats.normPdf(x) * Math.pow(Stats.normCdf(x), n - 1) * h;
    return s;
  }
  /* 로그정규 X(평균 F, 로그 표준편차 sg)의 콜 기댓값 E[(X − K)⁺] = F Φ(d₁) − K Φ(d₂) */
  function lognormCall(F, sg, K) {
    if (K <= 0) return F - K;
    if (sg <= 0) return Math.max(F - K, 0);
    const d1 = (Math.log(F / K) + sg * sg / 2) / sg;
    return F * Stats.normCdf(d1) - K * Stats.normCdf(d1 - sg);
  }

  /* 소볼 1차 민감도 지수(주어진 표본 추정): 입력 Xᵢ의 분위 구간마다 Y의 평균을 내어
     Sᵢ = Var(E[Y | Xᵢ]) ÷ Var(Y) ≈ Σ (구간 몫)·(구간 평균 − 전체 평균)² ÷ Var(Y). 표본 하나(N번 계산)로 모든 입력을 본다 */
  function sobolFirst(Xs, Y, bins) {
    const n = Y.length, k = Xs[0].length, m = mean(Y), V = Y.reduce((s, v) => s + (v - m) * (v - m), 0) / n, B = bins || 40;
    const S = [];
    for (let i = 0; i < k; i++) {
      const ix = Y.map((_, j) => j).sort((a, b) => Xs[a][i] - Xs[b][i]);
      let v = 0;
      for (let b = 0; b < B; b++) { const lo = Math.floor(b * n / B), hi = Math.floor((b + 1) * n / B); let s = 0; for (let j = lo; j < hi; j++) s += Y[ix[j]]; const mb = s / (hi - lo); v += (hi - lo) / n * (mb - m) * (mb - m); }
      S.push(v / V);
    }
    return { S: S, V: V, mean: m };
  }

  /* 배부 기준이 만드는 교차보조: 같은 풀 P를 두 기준의 몫 a, b로 나눌 때 대상별 이익 이동 Δᵢ = P(aᵢ − bᵢ)(몫은 합 1로 맞춤).
     Σ Δ = 0(회사 합계는 그대로), 옮겨진 총액 = ½ Σ|Δᵢ| = P × 총변동거리 TV(a, b) */
  function allocShift(P, a, b) {
    const sa = a.reduce((s, x) => s + x, 0), sb = b.reduce((s, x) => s + x, 0);
    const delta = a.map((x, i) => P * (x / sa - b[i] / sb)), tv = delta.reduce((s, d) => s + Math.abs(d), 0) / 2 / P;
    return { delta: delta, tv: tv, moved: P * tv };
  }
  /* 조업도와 활동단가: 실제 단가 r(q) = v + F/q, 정상 조업도 단가 r₀ = v + F/q₀, 유휴 원가 = F(1 − q/q₀) = (r − r₀)·q,
     탄력성 d ln r / d ln q = −(F/q) / r (고정비 비중이 클수록 조업도에 민감) */
  function capacityRate(F, v, q, q0) {
    const r = v + F / q, r0 = v + F / q0;
    return { rate: r, rate0: r0, idle: F * (1 - q / q0), elasticity: -(F / q) / r };
  }

  /* 두 요인 곱 f = a·b의 차이 나누기: 순서 1(a 먼저: Δa·b₀ + a₁·Δb), 순서 2(b 먼저: a₀·Δb + Δa·b₁), 섀플리(두 순서 평균).
     두 순서의 차이 = 상호작용 Δa·Δb, 섀플리는 반씩 나눈다 */
  function twoFactorSplit(a0, a1, b0, b1) {
    const da = a1 - a0, db = b1 - b0;
    return { aFirst: [da * b0, a1 * db], bFirst: [da * b1, a0 * db], shapley: [da * (b0 + b1) / 2, db * (a0 + a1) / 2], interaction: da * db, total: a1 * b1 - a0 * b0 };
  }
  /* 추정 오차 요약: 평균(편향)·표준편차·t = 평균 ÷ (표준편차/√n), 테일의 U = RMSE(추정) ÷ RMSE(순진한 추정), FVA = MAPE(순진) − MAPE(추정) */
  function forecastStats(e, en) {
    const n = e.length, m = mean(e), s = n > 1 ? Math.sqrt(e.reduce((a, x) => a + (x - m) * (x - m), 0) / (n - 1)) : 0;
    const rmse = (v) => Math.sqrt(v.reduce((a, x) => a + x * x, 0) / v.length), mape = (v) => v.reduce((a, x) => a + Math.abs(x), 0) / v.length;
    return { n: n, bias: m, sd: s, t: s > 0 ? m / (s / Math.sqrt(n)) : Infinity, mape: mape(e), theilU: rmse(e) / rmse(en), fva: mape(en) - mape(e) };
  }

  /* 자체 조달 성장률: 일수가 고정이면 운전자본이 매출과 같은 비율로 늘므로 g* = (운전자본 전 현금 − 설비투자) ÷ 순운전자본 */
  function selfFundGrowth(cashBeforeWc, capex, nwc) { return (cashBeforeWc - capex) / nwc; }
  /* 앞으로 n기간 잉여현금흐름 누계: 운전자본 투자 전 현금과 NWC가 매출과 같은 비율 g로 크고 설비투자는 일정 */
  function fcfPath(cashBeforeWc, capex, nwc, g, n) {
    const flows = []; let c = cashBeforeWc, w = nwc;
    for (let t = 1; t <= n; t++) { c *= 1 + g; flows.push(c - capex - g * w); w *= 1 + g; }
    return { flows: flows, sum: flows.reduce((a, b) => a + b, 0) };
  }
  /* 성장률 g로 가동률 u0가 u1에 닿기까지의 기간 수: ln(u1/u0) ÷ ln(1 + g) */
  function periodsTo(u0, u1, g) { return Math.log(u1 / u0) / Math.log(1 + g); }

  return { T, mul, eye, mean, sd, standardize, corrMatrix, covMatrix, eig, pca, gradient, ols, vif, midpointSplit, logSplit, varShare, cosineMatrix, acf, acfPeriod, jacobian, nestedF, shapleyR2, fwl, bridgeShapley, mixSplit, neumann, influence, shewhartArl, ewmaArl, mapper, mapperConsensus, mds, jaccard, lognormShare, envelopeCuts, expMaxNormal, lognormCall, sobolFirst, allocShift, capacityRate, twoFactorSplit, forecastStats, selfFundGrowth, fcfPath, periodsTo, Stats: Stats };
});
