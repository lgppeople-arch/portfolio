/* 이익의 차이는 업종 탓인가, 회사 실력인가: 계산 엔진. examples/profitvar/analyze.py와 같은 식이다.
   OpenDART 코스피 제조업 446곳(assets/data/capex-panel.js, 2,744건)에 헨더슨 1법(Henderson Method 1)
   랜덤효과 분산분해, 3년 뒤 5분위 전이 행렬, 업종별 격차·지속성, 규모 통제 및 부트스트랩 신뢰구간을 계산한다. */
(function (root, factory) {
  const node = typeof module === "object" && module.exports;
  const api = factory(node ? require("../stats.js") : root.Stats);
  if (node) module.exports = api; else root.ProfitVar = api;
})(typeof self !== "undefined" ? self : this, function (S) {
  "use strict";

  const IND = {
    10: "식료품", 11: "음료", 12: "담배", 13: "섬유", 14: "의복", 15: "가죽·신발",
    16: "목재", 17: "펄프·종이", 19: "석유 정제", 20: "화학", 21: "의약품",
    22: "고무·플라스틱", 23: "비금속 광물", 24: "1차 금속", 25: "금속 가공",
    26: "전자부품·컴퓨터·통신", 27: "의료·정밀기기", 28: "전기장비", 29: "기타 기계",
    30: "자동차·부품", 31: "기타 운송장비", 32: "가구", 33: "기타 제품"
  };

  /* examples/profitvar/analyze.py 실행 결과(검산 대조용) */
  const PY_REF = {
    n: 2744,
    w_year: 0.00895321020532262,
    w_ind: 0.07236587975131135,
    w_iy: 0.007604061941460921,
    w_firm: 0.45447925622131813,
    w_err: 0.456597591880587,
    w_naive_iy_incr: 0.05016953532485962,
    raw_ind: 0.06263975959211325,
    raw_firm: 0.4348623558382939,
    sz_firm: 0.4316760686786995,
    q5_stay: 0.47435897435897434,
    q1_stay: 0.47005444646098005
  };

  const BENCH = [
    { name: "Rumelt (1991, 미국 제조업)", ind: 8.32, iy: 7.84, corp: 0.80, firm: 46.37, other: 36.67, sample: "FTC 제조업 1974~1977 (Sample A)" },
    { name: "McGahan·Porter (1997, 미국 전체)", ind: 18.68, iy: 0.0, corp: 4.33, firm: 31.71, other: 45.28, sample: "Compustat 전 업종 1981~1994" },
    { name: "McGahan·Porter (1997, 미국 제조업)", ind: 10.81, iy: 0.0, corp: 0.0, firm: 33.79, other: 55.40, sample: "Compustat 제조업 1981~1994" },
    { name: "Vanneste (2017, 16편 메타분석)", ind: 8.0, iy: 0.0, corp: 14.0, firm: 36.0, other: 42.0, sample: "16편 18개 표본 (N=225,183)" }
  ];

  const sum = (a) => a.reduce((s, x) => s + x, 0);

  function winsorVec(v, p) {
    p = p === undefined ? 0.01 : p;
    const sv = v.slice().sort((a, b) => a - b), n = sv.length;
    const lo = sv[Math.floor(p * (n - 1))], hi = sv[Math.ceil((1 - p) * (n - 1))];
    return v.map((x) => Math.min(Math.max(x, lo), hi));
  }

  function prep(data, doWinsor) {
    doWinsor = doWinsor === undefined ? true : doWinsor;
    const byY = {};
    data.rows.forEach((r) => { (byY[r[0]] = byY[r[0]] || []).push(r); });
    const out = [];
    Object.keys(byY).map(Number).sort((a, b) => a - b).forEach((y) => {
      const g = byY[y];
      const w0 = doWinsor ? winsorVec(g.map((r) => r[3]), 0.01) : g.map((r) => r[3]);
      const w3 = doWinsor ? winsorVec(g.map((r) => r[4]), 0.01) : g.map((r) => r[4]);
      g.forEach((r, i) => out.push({ year: r[0], ind: r[1], size: r[2], roa0: w0[i], roa3: w3[i] }));
    });
    return out;
  }

  function solve3(A, b) {
    const M = A.map((r, i) => r.slice().concat([b[i]]));
    for (let i = 0; i < 3; i++) {
      let piv = i;
      for (let r = i + 1; r < 3; r++) if (Math.abs(M[r][i]) > Math.abs(M[piv][i])) piv = r;
      const tmp = M[i]; M[i] = M[piv]; M[piv] = tmp;
      const d = M[i][i];
      for (let k = i; k < 4; k++) M[i][k] /= d;
      for (let r = 0; r < 3; r++) {
        if (r === i) continue;
        const f = M[r][i];
        for (let k = i; k < 4; k++) M[r][k] -= f * M[i][k];
      }
    }
    return [M[0][3], M[1][3], M[2][3]];
  }

  function decompose(data, key, controlSize) {
    key = key || "roa0";
    let rows = data;
    if (controlSize) {
      const s0 = {}, s3 = {}, c0 = {};
      data.forEach((d) => { s0[d.size] = (s0[d.size] || 0) + d.roa0; s3[d.size] = (s3[d.size] || 0) + d.roa3; c0[d.size] = (c0[d.size] || 0) + 1; });
      const g0 = sum(data.map((d) => d.roa0)) / data.length, g3 = sum(data.map((d) => d.roa3)) / data.length;
      rows = data.map((d) => ({ year: d.year, ind: d.ind, size: d.size, roa0: d.roa0 - s0[d.size] / c0[d.size] + g0, roa3: d.roa3 - s3[d.size] / c0[d.size] + g3 }));
    }
    const N = rows.length;
    let sumY = 0, T0 = 0;
    const bt = {}, bj = {}, bjt = {};
    rows.forEach((d) => {
      const y = d[key];
      sumY += y; T0 += y * y;
      const kt = String(d.year), kj = String(d.ind), kjt = d.ind + ":" + d.year;
      (bt[kt] = bt[kt] || { s: 0, n: 0 }); bt[kt].s += y; bt[kt].n++;
      (bj[kj] = bj[kj] || { s: 0, n: 0 }); bj[kj].s += y; bj[kj].n++;
      (bjt[kjt] = bjt[kjt] || { s: 0, n: 0, s0: 0, s3: 0 }); bjt[kjt].s += y; bjt[kjt].n++; bjt[kjt].s0 += d.roa0; bjt[kjt].s3 += d.roa3;
    });
    const Tmu = sumY * sumY / N;
    const tKeys = Object.keys(bt), jKeys = Object.keys(bj), jtKeys = Object.keys(bjt);
    const KY = tKeys.length, KI = jKeys.length, KIY = jtKeys.length;
    const TY = sum(tKeys.map((k) => bt[k].s * bt[k].s / bt[k].n));
    const TI = sum(jKeys.map((k) => bj[k].s * bj[k].s / bj[k].n));
    const TIY = sum(jtKeys.map((k) => bjt[k].s * bjt[k].s / bjt[k].n));

    const k_mu_Y = sum(tKeys.map((k) => bt[k].n * bt[k].n)) / N;
    const k_mu_I = sum(jKeys.map((k) => bj[k].n * bj[k].n)) / N;
    const k_mu_IY = sum(jtKeys.map((k) => bjt[k].n * bjt[k].n)) / N;
    const k_Y_I = sum(tKeys.map((t) => sum(jKeys.map((j) => { const q = bjt[j + ":" + t]; return q ? q.n * q.n : 0; })) / bt[t].n));
    const k_I_Y = sum(jKeys.map((j) => sum(tKeys.map((t) => { const q = bjt[j + ":" + t]; return q ? q.n * q.n : 0; })) / bj[j].n));

    const sW = (T0 - TIY) / (N - KIY);
    const A = [
      [N - k_mu_Y, k_Y_I - k_mu_I, k_Y_I - k_mu_IY],
      [k_I_Y - k_mu_Y, N - k_mu_I, k_I_Y - k_mu_IY],
      [N - k_mu_Y, N - k_mu_I, N - k_mu_IY]
    ];
    const b = [
      (TY - Tmu) - (KY - 1) * sW,
      (TI - Tmu) - (KI - 1) * sW,
      (TIY - Tmu) - (KIY - 1) * sW
    ];
    const sol = solve3(A, b);
    const sY = sol[0], sI = sol[1], sIY = sol[2];

    let covSum = 0;
    rows.forEach((d) => {
      const q = bjt[d.ind + ":" + d.year];
      covSum += (d.roa0 - q.s0 / q.n) * (d.roa3 - q.s3 / q.n);
    });
    const sF = covSum / (N - KIY);
    const sE = sW - sF;
    const tot = sY + sI + sIY + sF + sE;
    const sst = T0 - Tmu;
    return {
      N: N, mean: sumY / N, sd: Math.sqrt(tot),
      KY: KY, KI: KI, KIY: KIY, A: A, b: b,
      v: { year: sY, ind: sI, iy: sIY, firm: sF, err: sE, within: sW, tot: tot },
      share: { year: sY / tot, ind: sI / tot, iy: sIY / tot, firm: sF / tot, err: sE / tot },
      sdPp: { year: Math.sqrt(Math.max(0, sY)), ind: Math.sqrt(Math.max(0, sI)), iy: Math.sqrt(Math.max(0, sIY)), firm: Math.sqrt(Math.max(0, sF)), err: Math.sqrt(Math.max(0, sE)) },
      sdShare: { year: Math.sqrt(Math.max(0, sY) / tot), ind: Math.sqrt(Math.max(0, sI) / tot), iy: Math.sqrt(Math.max(0, sIY) / tot), firm: Math.sqrt(Math.max(0, sF) / tot), err: Math.sqrt(Math.max(0, sE) / tot) },
      naive: { year: (TY - Tmu) / sst, ind: (TI - Tmu) / sst, iyTot: (TIY - Tmu) / sst, iyIncr: (TIY - TI - TY + Tmu) / sst }
    };
  }

  function quintileTransition(data) {
    const mat = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0]];
    const byY = {};
    data.forEach((d) => { (byY[d.year] = byY[d.year] || []).push(d); });
    Object.keys(byY).map(Number).sort((a, b) => a - b).forEach((y) => {
      const g = byY[y], n = g.length;
      const o0 = g.map((_, i) => i).sort((a, b) => g[a].roa0 - g[b].roa0 || g[a].roa3 - g[b].roa3);
      const o3 = g.map((_, i) => i).sort((a, b) => g[a].roa3 - g[b].roa3 || g[a].roa0 - g[b].roa0);
      const q0 = new Array(n), q3 = new Array(n);
      o0.forEach((idx, rank) => { q0[idx] = Math.floor(rank * 5 / n); });
      o3.forEach((idx, rank) => { q3[idx] = Math.floor(rank * 5 / n); });
      for (let i = 0; i < n; i++) mat[q0[i]][q3[i]]++;
    });
    const pct = mat.map((row) => { const s = sum(row); return row.map((c) => c / s); });
    return { counts: mat, pct: pct };
  }

  function industryStats(data, minN) {
    minN = minN === undefined ? 50 : minN;
    const byI = {};
    data.forEach((d) => { (byI[d.ind] = byI[d.ind] || []).push(d); });
    const out = [];
    Object.keys(byI).map(Number).forEach((ind) => {
      const g = byI[ind];
      if (g.length < minN) return;
      const n = g.length;
      const m0 = sum(g.map((d) => d.roa0)) / n, m3 = sum(g.map((d) => d.roa3)) / n;
      const sd0 = Math.sqrt(sum(g.map((d) => (d.roa0 - m0) * (d.roa0 - m0))) / (n - 1));
      const sd3 = Math.sqrt(sum(g.map((d) => (d.roa3 - m3) * (d.roa3 - m3))) / (n - 1));
      const cov = sum(g.map((d) => (d.roa0 - m0) * (d.roa3 - m3))) / (n - 1);
      const vs = g.map((d) => d.roa0).sort((a, b) => a - b);
      out.push({
        ind: ind, name: IND[ind] || ("업종 " + ind), n: n,
        mean: m0, mean3: m3, sd: sd0, corr3: cov / (sd0 * sd3),
        q25: vs[Math.floor(0.25 * (n - 1))], q75: vs[Math.floor(0.75 * (n - 1))]
      });
    });
    return out.sort((a, b) => b.mean - a.mean);
  }

  function sizeStats(data) {
    const byS = {};
    data.forEach((d) => { (byS[d.size] = byS[d.size] || []).push(d.roa0); });
    return Object.keys(byS).map(Number).sort((a, b) => a - b).map((sz) => {
      const v = byS[sz], m = sum(v) / v.length;
      return { size: sz, n: v.length, mean: m, sd: Math.sqrt(sum(v.map((x) => (x - m) * (x - m))) / (v.length - 1)) };
    });
  }

  /* 시드 고정 모수 부트스트랩 95% 신뢰구간 (Expert 구역용: 불균형 (업종, 연도) 격자 구조를 유지해 중복 행 표본 편향을 방지) */
  function bootstrap(data, reps, seed) {
    reps = reps || 240;
    const base = decompose(data, "roa0", false), v = base.v;
    const sdY = Math.sqrt(Math.max(0, v.year)), sdI = Math.sqrt(Math.max(0, v.ind)), sdIY = Math.sqrt(Math.max(0, v.iy));
    const sdF = Math.sqrt(Math.max(0, v.firm)), sdE = Math.sqrt(Math.max(0, v.err));
    const r = S.rng(seed || 6209), n = data.length;
    const years = Array.from(new Set(data.map((d) => d.year)));
    const inds = Array.from(new Set(data.map((d) => d.ind)));
    const cells = Array.from(new Set(data.map((d) => d.ind + ":" + d.year)));
    const acc = { year: [], ind: [], iy: [], firm: [], err: [] };
    for (let b = 0; b < reps; b++) {
      const gY = {}, gI = {}, gIY = {};
      years.forEach((t) => { gY[t] = sdY * r.normal(); });
      inds.forEach((j) => { gI[j] = sdI * r.normal(); });
      cells.forEach((c) => { gIY[c] = sdIY * r.normal(); });
      const sample = new Array(n);
      for (let i = 0; i < n; i++) {
        const d = data[i], mu = gY[d.year] + gI[d.ind] + gIY[d.ind + ":" + d.year];
        const f = sdF * r.normal();
        sample[i] = { year: d.year, ind: d.ind, size: d.size, roa0: mu + f + sdE * r.normal(), roa3: mu + f + sdE * r.normal() };
      }
      const res = decompose(sample, "roa0", false);
      Object.keys(acc).forEach((k) => acc[k].push(res.share[k]));
    }
    const ci = {};
    Object.keys(acc).forEach((k) => {
      const s = acc[k].slice().sort((a, b) => a - b);
      ci[k] = [s[Math.floor(0.025 * reps)], s[Math.floor(0.975 * reps)]];
    });
    return { reps: reps, ci: ci };
  }

  /* 우리 회사 ROA 진단: 전체 평균 + 업종 평균 편차 + 업종 내 회사 격차 */
  function diagnose(indRow, overallMean, myRoa) {
    const indEff = indRow.mean - overallMean;
    const firmGap = myRoa - indRow.mean;
    const z = firmGap / indRow.sd;
    /* 3년 뒤 예상 ROA: 업종 평균 + (3년 상관 × 현재 업종 내 격차) */
    const pred3 = indRow.mean3 + indRow.corr3 * firmGap;
    return { overallMean: overallMean, indMean: indRow.mean, indEff: indEff, firmGap: firmGap, z: z, pred3: pred3 };
  }

  function analyze(data) {
    const w = prep(data, true), r = prep(data, false);
    return {
      w: w, r: r,
      w0: decompose(w, "roa0", false),
      r0: decompose(r, "roa0", false),
      w3: decompose(w, "roa3", false),
      sz0: decompose(w, "roa0", true),
      trans: quintileTransition(w),
      inds: industryStats(w, 50),
      sizes: sizeStats(w)
    };
  }

  return { IND, PY_REF, BENCH, winsorVec, prep, decompose, quintileTransition, industryStats, sizeStats, bootstrap, diagnose, analyze };
});
