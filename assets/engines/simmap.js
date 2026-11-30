/* 기술 유사성 지도 계산(tools/semi-cos.html). 회사마다 붙인 기술 태그의 겹침으로 유사도를 재고 2차원에 펼친다.
   - 유사도: 자카드 J(A, B) = |A ∩ B| ÷ |A ∪ B|, 거리 d = 1 − J
   - 배치: 고전적 다차원척도법(Torgerson). B = −½ J D² J(J는 중심화 행렬)의 큰 고유값 두 개 λ와 고유벡터 v로 좌표 = v √λ
   - 고유값은 대칭 행렬용 야코비 회전으로 구한다(회사 100곳 이하라 충분히 빠름)
   - 축 부호는 정해진 규칙으로 맞춰(첫 항목이 양수 쪽) 같은 입력이면 같은 그림이 나온다 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api; else root.SimMap = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  function jaccard(a, b) {
    const A = new Set(a), B = new Set(b);
    let inter = 0; A.forEach((t) => { if (B.has(t)) inter++; });
    const uni = A.size + B.size - inter;
    return uni ? inter / uni : 1;
  }
  function simMatrix(items) { return items.map((a) => items.map((b) => jaccard(a, b))); }

  /* 대칭 행렬의 고유값·고유벡터(야코비). 반환: { values, vectors }(vectors[k]는 k번째 고유벡터), 고유값 큰 순서 */
  function eigSym(M) {
    const n = M.length, A = M.map((r) => r.slice()), V = A.map((_, i) => A.map((__, j) => (i === j ? 1 : 0)));
    for (let sweep = 0; sweep < 100; sweep++) {
      let off = 0;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] * A[i][j];
      if (off < 1e-20) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-15) continue;
        const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const akp = A[k][p], akq = A[k][q]; A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq; }
        for (let k = 0; k < n; k++) { const apk = A[p][k], aqk = A[q][k]; A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk; }
        for (let k = 0; k < n; k++) { const vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; }
      }
    }
    const idx = A.map((_, i) => i).sort((a, b) => A[b][b] - A[a][a]);
    return { values: idx.map((i) => A[i][i]), vectors: idx.map((i) => V.map((row) => row[i])) };
  }

  /* 고전적 MDS: 거리 행렬 D → 좌표(dims차원) */
  function mds(D, dims) {
    dims = dims || 2;
    const n = D.length, D2 = D.map((r) => r.map((v) => v * v));
    const rm = D2.map((r) => r.reduce((a, b) => a + b, 0) / n), gm = rm.reduce((a, b) => a + b, 0) / n;
    const B = D2.map((r, i) => r.map((v, j) => -0.5 * (v - rm[i] - rm[j] + gm)));
    const E = eigSym(B), X = D.map(() => []), lam = [];
    for (let k = 0; k < dims; k++) {
      const l = Math.max(0, E.values[k]), v = E.vectors[k], sgn = (v.find((x) => Math.abs(x) > 1e-9) || 1) > 0 ? 1 : -1;
      lam.push(E.values[k]);
      for (let i = 0; i < n; i++) X[i][k] = sgn * v[i] * Math.sqrt(l);
    }
    const pos = E.values.filter((v) => v > 1e-12).reduce((a, b) => a + b, 0);
    return { X: X, values: lam, explained: pos ? lam.map((l) => Math.max(0, l) / pos) : lam.map(() => 0) };
  }

  /* 펼친 그림이 원래 거리를 얼마나 지키나: 크루스컬 스트레스 √(Σ(d − d̂)² ÷ Σd²) */
  function stress(D, X) {
    let num = 0, den = 0;
    for (let i = 0; i < D.length; i++) for (let j = i + 1; j < D.length; j++) {
      let s = 0; for (let k = 0; k < X[i].length; k++) s += (X[i][k] - X[j][k]) ** 2;
      num += (D[i][j] - Math.sqrt(s)) ** 2; den += D[i][j] * D[i][j];
    }
    return den ? Math.sqrt(num / den) : 0;
  }

  /* i와 가장 비슷한 k곳: [[j, 유사도], ...] */
  function neighbors(S, i, k) {
    return S[i].map((v, j) => [j, v]).filter((x) => x[0] !== i).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, k || 3);
  }

  /* 한 번에: 태그 목록 → 유사도·거리·좌표·스트레스 */
  function layout(tagLists) {
    const S = simMatrix(tagLists), D = S.map((r) => r.map((v) => 1 - v)), M = mds(D, 2);
    return { S: S, D: D, X: M.X, explained: M.explained, stress: stress(D, M.X) };
  }

  return { jaccard, simMatrix, eigSym, mds, stress, neighbors, layout };
});
