/* 반도체 장비 수출입으로 업황 읽기: 계산 엔진. examples/trade/analyze.py와 같은 식이다.
   데이터(assets/data/trade-semi.js)에 Python이 낸 답(py)을 함께 넣어 두고, 검산에서 두 답이 같은지 대조한다. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api; else root.TradeLead = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  /* 3개월 합계의 전년 동기 대비 증가율(%) */
  function yoy3(v) {
    const out = v.map(() => null);
    for (let i = 14; i < v.length; i++) {
      const a = v.slice(i - 2, i + 1), b = v.slice(i - 14, i - 11);
      if (a.concat(b).some((q) => q === null || q === undefined) || sum(b) <= 0) continue;
      out[i] = (sum(a) / sum(b) - 1) * 100;
    }
    return out;
  }
  function corr(x, y) {
    const n = x.length, mx = sum(x) / n, my = sum(y) / n;
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < n; i++) { const a = x[i] - mx, b = y[i] - my; sxy += a * b; sxx += a * a; syy += b * b; }
    return sxy / Math.sqrt(sxx * syy);
  }
  function pairs(x, y, k) { const out = []; for (let t = 0; t < x.length; t++) if (t + k >= 0 && t + k < y.length && x[t] !== null && y[t + k] !== null) out.push([x[t], y[t + k]]); return out; }
  function ac1(v) { const w = v.filter((q) => q !== null); return corr(w.slice(0, -1), w.slice(1)); }
  function xcorr(x, y, maxlag) { const rows = []; for (let k = -maxlag; k <= maxlag; k++) { const p = pairs(x, y, k); rows.push({ lag: k, r: corr(p.map((q) => q[0]), p.map((q) => q[1])), n: p.length }); } return rows; }
  function ols(xs, ys) { const n = xs.length, mx = sum(xs) / n, my = sum(ys) / n; let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) * (xs[i] - mx); } const b = sxy / sxx; return { a: my - b * mx, b: b }; }
  /* 표본 밖 예측: t까지의 자료로 y(s) = a + b·x(s − lag)를 추정해 y(t+h)를 예측, 나이브는 y(t) */
  function backtest(x, y, lag, h, start) {
    const rows = [];
    for (let t = start; t < y.length - h; t++) {
      const tr = []; for (let s = lag; s <= t; s++) if (x[s - lag] !== null && y[s] !== null) tr.push([x[s - lag], y[s]]);
      const xi = t + h - lag;
      if (tr.length < 24 || xi > t || x[xi] === null || y[t + h] === null || y[t] === null) continue;
      const f = ols(tr.map((q) => q[0]), tr.map((q) => q[1])), past = y.slice(0, t + 1).filter((q) => q !== null);
      rows.push({ t: t, actual: y[t + h], model: f.a + f.b * x[xi], naive: y[t], mean: sum(past) / past.length });
    }
    const mae = (k) => sum(rows.map((r) => Math.abs(r[k] - r.actual))) / rows.length;
    /* 방향 적중: 지금 값(naive)에서 오를지 내릴지. mean은 다른 계열을 쓰지 않고 '그때까지의 평균으로 돌아간다'고만 본 예측 */
    const hits = (k) => rows.filter((r) => (r[k] - r.naive) * (r.actual - r.naive) > 0).length;
    return { n: rows.length, maeModel: mae("model"), maeNaive: mae("naive"), maeMean: mae("mean"), hit: hits("model") / rows.length, hitMean: hits("mean") / rows.length, hitN: hits("model"), hitMeanN: hits("mean"), rows: rows };
  }
  const diff1 = (v) => v.map((q, i) => (i === 0 || q === null || v[i - 1] === null ? null : q - v[i - 1]));
  /* x(t)와 y(t+k)의 상관과 유효 표본 수(1차 자기상관 보정)·기준 ±2/√n_eff */
  function sigTest(x, y, k) { const p = pairs(x, y, k), a1 = ac1(x), a2 = ac1(y), nEff = p.length * (1 - a1 * a2) / (1 + a1 * a2); return { lag: k, r: corr(p.map((q) => q[0]), p.map((q) => q[1])), n: p.length, ac1: [a1, a2], nEff: nEff, thr: 2 / Math.sqrt(Math.max(nEff, 3)) }; }
  const peakOf = (rows) => rows.reduce((b, r) => (r.r > b.r ? r : b));
  /* 시차 고르기 보정: 시차 −maxlag~+maxlag 가운데 가장 큰 상관이 우연히 나올 확률.
     한 계열을 원처럼 이어 붙여 s개월씩 밀면 자기상관은 그대로 두고 두 계열의 시점 관계만 끊긴다. 밀 때마다 같은 시차들을 다시 훑어 최댓값을 구하고, 관측한 최댓값 이상인 비율을 p로 쓴다. */
  function shiftTest(x, y, maxlag) {
    const idx = x.map((_, i) => i).filter((i) => x[i] !== null && y[i] !== null), a = idx.map((i) => x[i]), b = idx.map((i) => y[i]), n = a.length;
    const mx = (u, v) => peakOf(xcorr(u, v, maxlag)).r, obs = mx(a, b), sims = [];
    for (let s = maxlag + 1; s <= n - maxlag - 1; s++) sims.push(mx(a, b.map((_, i) => b[(i - s + n) % n])));
    return { obs: obs, m: sims.length, p: (1 + sims.filter((v) => v >= obs).length) / (1 + sims.length) };
  }
  /* 기간을 cut에서 둘로 나눠 시차별 상관을 따로 구한다(cut 앞, cut부터). 기간 안의 짝만 쓴다 */
  function splitLead(mem, eq, cut) {
    return [[0, cut], [cut, mem.length]].map((w) => { const m = mem.slice(w[0], w[1]), e = eq.slice(w[0], w[1]), lv = xcorr(m, e, 12), df = xcorr(diff1(m), diff1(e), 12); return { from: w[0], to: w[1] - 1, level: lv, diff: df, peakL: peakOf(lv), peakD: peakOf(df) }; });
  }
  /* 시차 k: 메모리(t)와 장비(t+k). k > 0 메모리가 앞섬, k < 0 장비가 앞섬 */
  function analyze(D) {
    const S = D.series, mem = yoy3(S.KOR_X_854232), eq = yoy3(S.KOR_M_8486), xc = xcorr(mem, eq, 12);
    const peak = peakOf(xc), dm = diff1(mem), de = diff1(eq), xcd = xcorr(dm, de, 12), peakD = peakOf(xcd);
    const h1 = sigTest(dm, de, 6), h2 = sigTest(dm, de, peakD.lag), start = D.months.indexOf("202001");
    const bt1 = backtest(mem, eq, 6, 6, start), bt2 = backtest(eq, mem, Math.max(Math.abs(peakD.lag), 6), 6, start);
    return { mem: mem, eq: eq, xc: xc, xcd: xcd, peak: peak, peakD: peakD, h1: h1, h2: h2, bt1: bt1, bt2: bt2, split: splitLead(mem, eq, D.months.indexOf("202101")), shiftD: shiftTest(dm, de, 12), shiftL: shiftTest(mem, eq, 12) };
  }
  /* 연간 합계(백만 달러): 완결된 해만 */
  function yearly(D, keys) {
    const out = {};
    D.months.forEach((m, i) => { const yr = +m.slice(0, 4); const o = (out[yr] = out[yr] || { year: yr, months: 0, ok: 0 }); o.months++; if (keys.every((k) => D.series[k][i] !== null && D.series[k][i] !== undefined)) o.ok++; keys.forEach((k) => { o[k] = (o[k] || 0) + (D.series[k][i] || 0); }); });
    return Object.keys(out).map((yr) => Object.assign(out[yr], { complete: out[yr].ok === 12 }));
  }
  return { yoy3, corr, xcorr, ac1, ols, backtest, diff1, sigTest, shiftTest, splitLead, analyze, yearly };
});
