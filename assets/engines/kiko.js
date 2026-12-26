/* 키코(KIKO) 환헤지 엔진(tools/kiko.html). 달러는 백만 달러, 환율은 원/달러, 금액은 억원(백만 달러 × 원 ÷ 100).
   - payoff: 한 달 계약의 손익. 그달 안에 KI에 닿고 만기 환율이 행사환율보다 높으면 콜 계약금액을 행사환율에 판다
   - split: 환율이 올라 생긴 손실을 놓친 이익(가진 달러로 메움)과 진짜 손실(달러를 사서 메움)로 나눈다
   - simulate: 2008년 실제 환율에 다섯 가지 헤지를 넣은 수출기업 한 곳의 열두 달
   - book: 심텍 2008년 말 계약 11건을 달마다 펼친 콜 계약금액과 정산 손실
   - killRate: 남은 콜 계약의 평가손실이 자기자본과 같아지는 환율(할인·세금 없음)
   - lattice: 삼항 격자로 푼 KO·KI 옵션 값. 감시는 계약 첫날부터 만기까지 이어진다고 본다 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Kiko = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  /* 원/달러: [월, 최저, 최고, 월말, 월평균]. 일별 정오 매입률(미국 연준 H.10, FRED DEXKOUS)에서 계산 */
  const FX = [
    ["2007-01", 925.4, 942.2, 941, 936.8], ["2007-02", 932.5, 942.3, 942.3, 936.9], ["2007-03", 937.2, 949.1, 941.1, 942.9], ["2007-04", 926.1, 937, 931, 930.7], ["2007-05", 922.3, 934, 927.4, 927.6], ["2007-06", 922.6, 932.3, 922.6, 927.9],
    ["2007-07", 913.6, 923, 919, 918.1], ["2007-08", 922.5, 950.2, 938.1, 934.5], ["2007-09", 913.6, 939.9, 913.6, 928.6], ["2007-10", 903.2, 919.3, 903.2, 914.9], ["2007-11", 905.2, 932.8, 920.9, 918.8], ["2007-12", 918.9, 943.4, 935.8, 931.1],
    ["2008-01", 935.2, 953.2, 943.4, 942.1], ["2008-02", 937.2, 948.2, 942.8, 944], ["2008-03", 947.1, 1021.5, 988.6, 981.7], ["2008-04", 973.5, 1005, 1005, 986.9], ["2008-05", 1004, 1047, 1028.5, 1034.1], ["2008-06", 1016.8, 1046.8, 1046.8, 1031.5],
    ["2008-07", 998.2, 1050.5, 1011.5, 1015.1], ["2008-08", 1015.5, 1089, 1089, 1046.1], ["2008-09", 1081.2, 1206.3, 1206.3, 1134.9], ["2008-10", 1194.9, 1467.7, 1277.5, 1329.2], ["2008-11", 1262, 1507.9, 1468, 1398.7], ["2008-12", 1257.4, 1479, 1262, 1361.6],
    ["2009-01", 1292.3, 1391.5, 1380, 1354.4], ["2009-02", 1368.7, 1532.8, 1532.8, 1439.6], ["2009-03", 1334.8, 1570.1, 1372.3, 1449.6], ["2009-04", 1277, 1378.3, 1277, 1332.1], ["2009-05", 1232.9, 1277, 1249, 1254.3], ["2009-06", 1232.1, 1285.1, 1273.5, 1259.3],
    ["2009-07", 1222.2, 1309, 1222.2, 1259.7], ["2009-08", 1214, 1258.5, 1248, 1239], ["2009-09", 1175, 1246.2, 1175, 1211.9], ["2009-10", 1155, 1190, 1182, 1173.7], ["2009-11", 1152, 1188.1, 1164.4, 1162.8], ["2009-12", 1149, 1185.4, 1163.7, 1163.3],
    ["2010-01", 1120, 1163.1, 1158.7, 1138.2], ["2010-02", 1144, 1170, 1159, 1155.7], ["2010-03", 1128, 1153, 1131.2, 1136.1], ["2010-04", 1104, 1126.3, 1108, 1115.5], ["2010-05", 1115, 1253.2, 1194.5, 1164.8], ["2010-06", 1173.6, 1250.4, 1220.9, 1214.1],
    ["2010-07", 1182, 1228.5, 1182, 1203.8], ["2010-08", 1160, 1198, 1198, 1179.5], ["2010-09", 1139, 1184, 1140.1, 1159.9], ["2010-10", 1109.6, 1130.3, 1124, 1121.9], ["2010-11", 1106.5, 1164.1, 1157.2, 1129.6], ["2010-12", 1130, 1155.2, 1130.6, 1145.5]
  ].map((r) => ({ m: r[0], lo: r[1], hi: r[2], end: r[3], avg: r[4] }));
  const eok = (usd, won) => usd * won / 100;

  const DATA = {
    asof: "2026-12-26",
    /* 금융감독원이 2019년 발표에서 든 계약 예: 수출 월 100만 달러, 풋 100만, 콜 200만 */
    example: { K: 930, KO: 900, KI: 960, put: 1, lev: 2 },
    deal: { signed: "2007-11-30", spot: 920.9, vol: 4.8 },                       /* 계약일 환율, 그때까지 1년 변동성(연 %) */
    vols: { before: 4.8, y2008: 29.1, h2: 48.5 },
    /* 대법원 2013.9.26 판결과 원심이 인정한 달러 수입과 콜 계약금액(백만 달러, 1년 기준) */
    cases: [
      { id: "2012다1146", n: "의료기기 수출회사", usd: 12.5005, basis: "2008년 예상 수출", steps: [["은행 한 곳과 두 건", "2007.10", 12], ["다른 은행 한 건 추가", "2008.4", 24]] },
      { id: "2012다13637", n: "두 번 권유받은 회사", usd: 4.767065, basis: "2007년 달러 순유입", steps: [["앞선 계약 잔액 + 새 계약", "2007.12", 5.5], ["한 달 뒤 한 건 추가", "2008.1", 9.6]] },
      { id: "2013다23891", n: "의류 수출회사", usd: 8.7, basis: "2007년 수출", steps: [["계약 한 건", "2007.12", 7.2]], buyer: [0.6, 0.7] }
    ],
    /* 심텍(지금의 심텍홀딩스), 억원. 2008·2009년 사업보고서 */
    simm: {
      n: "심텍", years: [2006, 2007, 2008, 2009], exp: [2601, 3297.8, 3921, 4663.3], op: [323.3, 353.2, 355.1, 512.6], ni: [null, 229.5, -1510.2, 493.5], eq: [1040, 1219.6, -434.4, 140],
      val08: 2028.1, trade08: 171.7, fair: 2024.9, cash09: { out: 1099.9, in: 291.9, net: 808 }, liab: [2030.9, 1003.7], gain09: [299.6, 80.4], rate08: 1257.5,
      /* [행사환율, 콜 백만 달러/월, 풋 백만 달러/월, KO, 두 배 매도가 시작되는 달, 마지막 달, 공정가치 손실 억원] */
      deals: [
        [983, 2, 1, 888.5, "2006-06", "2009-06", 33.0], [933.5, 3, 1.5, 910, "2008-11", "2010-11", 216.3], [965, 2, 1, 925, "2008-01", "2010-12", 138.8], [945, 3, 1.5, 918, "2009-01", "2010-12", 218.0],
        [945, 3, 1.5, 919.9, "2009-02", "2011-01", 216.8], [945, 3, 1.5, 920, "2009-02", "2011-01", 220.3], [969, 3, 1.5, 910, "2008-02", "2010-01", 111.6], [950, 2, 1, 922, "2009-02", "2011-01", 140.6],
        [940, 4, 2, 910, "2009-02", "2011-01", 298.0], [940.2, 4, 2, 908, "2009-03", "2011-02", 309.0], [994, 2, 1, 956, "2009-04", "2011-03", 122.2]
      ]
    },
    /* 태산엘시디, 억원. 2008년 반기·사업보고서 */
    tae: {
      n: "태산엘시디", years: [2006, 2007, 2008], exp: [5719.9, 6182.1, 7544.7], rev: [5946.2, 6342.7, 7820.6], op: [91.6, 14.6, 252.7], ni: [111, -65.2, -7682.5], eq: [686.5, 624.7, -6997.4], mat: 6970, matUsd: 0.305, matYen: 0.217,
      h1: { trade: 270.6, val: 535.8 }, y08: { trade: 2238.8, val: 5349.5, closed: 324, closedLoss: 1621.6 }, filed: "2008-09-16",
      kiko: { K: 944.7, usd: 502, loss: 2882.2, months: 33 }, pivot: { lo: 980, mid: 1005, hi: 1030, usd: 600, loss: 2467.4, months: 35 }
    },
    total: { loss: 31874, real: 14715, val: 17160, sme: 23859, firms: 487, smeFirms: 447 },                     /* 2008년 10월 말, 금융감독원 집계를 인용한 논문 */
    mediation: { avg: 0.23, firms: [["A", 102, 42, 0.41], ["B", 32, 7, 0.20], ["C", 435, 66, 0.15], ["D", 921, 141, 0.15]] },
    crisis: { from: ["1997-09", 917], to: ["1997-12", 1695] },
    sources: [["심텍 2007년 사업보고서", "20080328001051"], ["심텍 2008년 사업보고서", "20090325000167"], ["심텍 2009년 사업보고서", "20100331000419"], ["심텍 2008년 3분기 손실 공시", "20081028900504"], ["태산엘시디 2008년 반기보고서", "20080814001448"], ["태산엘시디 2008년 사업보고서", "20090331000072"], ["태산엘시디 회생절차 신청", "20080916000126"]],
    links: [
      ["대법원 2012다1146 판결", "https://www.law.go.kr/precInfoP.do?precSeq=192254"], ["대법원 2012다13637 판결", "https://www.nepla.ai/case/%EB%8C%80%EB%B2%95%EC%9B%90/2012%EB%8B%A413637"],
      ["금융감독원 2019년 12월 13일 분쟁조정 발표", "https://www.fss.or.kr/fss/bbs/B0000188/view.do?nttId=15431&menuNo=200218"], ["금융감독원 2014년 12월 15일 헤지 한도 발표", "https://www.fss.or.kr/fss/bbs/B0000188/view.do?nttId=11368&menuNo=200218"],
      ["환율 FRED DEXKOUS", "https://fred.stlouisfed.org/series/DEXKOUS"], ["은행별 수용 여부 보도(CEO스코어데일리, 2021년 2월)", "https://www.ceoscoredaily.com/page/view/2021021516515353762"]
    ]
  };

  /* 한 달 손익(억원). c = { K, KO, KI, put, lev }, r = { lo, hi, end } */
  function payoff(c, r) {
    if (r.end <= c.K) return r.lo <= c.KO ? 0 : eok(c.put, c.K - r.end);
    return r.hi >= c.KI ? -eok(c.put * c.lev, r.end - c.K) : 0;
  }
  function split(call, usd, over) { const cov = Math.min(call, usd); return { missed: eok(cov, over), real: eok(call - cov, over) }; }

  function ncdf(x) { const z = Math.abs(x) / Math.SQRT2, t = 1 / (1 + 0.3275911 * z), e = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z); return x >= 0 ? 0.5 * (1 + e) : 0.5 * (1 - e); }
  /* 선물환율이 지금 환율과 같다고 본 옵션 값(원) */
  function gk(S, K, vol, t, put) { const s = vol / 100 * Math.sqrt(t), d = Math.log(S / K) / s + s / 2; return put ? K * ncdf(s - d) - S * ncdf(-d) : S * ncdf(d) - K * ncdf(d - s); }

  /* 환율 경로: 2008년 실제, 그리고 열두 달 동안 고르게 10% 내리는 가상의 해 */
  const PATHS = { y2008: FX.filter((r) => r.m >= "2008-01" && r.m <= "2008-12"), fall: Array.from({ length: 12 }, (_, i) => { const at = (k) => DATA.deal.spot * (1 - 0.1 * k / 12); return { m: "2008-" + String(i + 1).padStart(2, "0"), lo: at(i + 1), hi: at(i), end: at(i + 1), avg: at(i + 0.5) }; }) };
  /* 수출 usd(월 백만 달러), 콜 계약금액이 수출의 cover배. drop은 실제 수출이 계획보다 줄어든 비율 */
  function simulate(o) {
    const rows = PATHS[o.path || "y2008"], usd = o.usd, got = usd * (1 - o.drop), E = DATA.example, F = DATA.deal.spot;
    const c = { K: E.K, KO: E.KO, KI: E.KI, lev: E.lev, put: usd * o.cover / E.lev }, S = { none: 0, fwd: 0, put: 0, kiko: 0 }, k = { gain: 0, missed: 0, real: 0 }, list = [];
    let dead = false, prem = 0;
    rows.forEach((r, i) => {
      const base = eok(got, r.end), p = gk(F, F, DATA.deal.vol, (i + 1) / 12, true);
      if (r.lo <= c.KO) dead = true;
      const v = dead ? 0 : payoff(c, r);
      S.none += base; S.fwd += base + eok(usd, F - r.end); S.put += base + eok(usd, Math.max(F - r.end, 0) - p); S.kiko += base + v; prem += eok(usd, p);
      const z = v < 0 ? split(c.put * c.lev, got, r.end - c.K) : { missed: 0, real: 0 };
      k.gain += Math.max(v, 0); k.missed += z.missed; k.real += z.real;
      list.push({ m: r.m, end: r.end, base: base, kiko: v, net: base + v, missed: z.missed, real: z.real });
    });
    /* 비교 기준: 계획한 환율(계약일 환율)로 실제 수출을 바꾼 금액 */
    return { S: S, k: k, prem: prem, list: list, plan: eok(got * 12, F), call: c.put * c.lev, got: got };
  }

  /* 계약 묶음을 달마다 펼친다 */
  function book(deals, from, to) {
    return FX.filter((r) => r.m >= from && r.m <= to).map((r) => {
      let q = 0, w = 0, e = 0, a = 0;
      deals.forEach((d) => { if (r.m >= d[4] && r.m <= d[5]) { q += d[1]; w += d[1] * d[0]; e += eok(d[1], Math.max(r.end - d[0], 0)); a += eok(d[1], Math.max(r.avg - d[0], 0)); } });
      return { m: r.m, call: q, k: q ? w / q : 0, end: e, avg: a };
    });
  }
  const mi = (m) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5)) - 1;
  /* m월 뒤에 남은 콜 계약: [[행사환율, 백만 달러]] */
  const remaining = (deals, m) => deals.map((d) => [d[0], d[1] * Math.max(0, mi(d[5]) - Math.max(mi(d[4]), mi(m) + 1) + 1)]).filter((x) => x[1] > 0);
  const lossAt = (legs, S) => legs.reduce((a, l) => a + eok(l[1], Math.max(S - l[0], 0)), 0);
  function killRate(legs, eq) { let lo = 500, hi = 5000; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (lossAt(legs, m) < eq) lo = m; else hi = m; } return (lo + hi) / 2; }
  const taeLegs = (T) => [[T.kiko.K, T.kiko.usd * 2], [T.pivot.hi, T.pivot.usd * 2]];

  /* 콜 ÷ 실제 달러 = h, 환율 S일 때 진짜 손실 ÷ 계획 환율로 계산한 수출액 */
  const realShare = (h, S, K) => Math.max(h - 1, 0) * Math.max(S - K, 0) / S;

  /* 삼항 격자. 두 기준(KO·KI)이 모두 격자점에 오도록 간격을 잡아 결과가 격자 크기에 흔들리지 않게 한다.
     금리 차이가 0이면 남은 기간만 다르고 지급은 같으므로 한 번 되짚으면서 만기 parts개(T/parts 간격)를 함께 얻는다.
     돌려주는 at(i, S) = 만기가 (i + 1)·T/parts인 달러 1개당 원: 풋(KO), 콜(KI, KO되면 함께 끝), 그냥 풋·콜 */
  function ladder(o) {
    const n = o.n || 4000, s = o.vol / 100, L = Math.log(o.KI / o.KO), k = Math.max(4, Math.round(L / (s * Math.sqrt(3 * o.T / n)))), h = L / k, parts = o.parts || 1;
    const st = Math.ceil(3 * s * s * o.T / parts / (h * h)), dt = o.T / parts / st, v = s * s * dt / (h * h), mu = -s * s / 2 * dt / h, pu = (v + mu * mu + mu) / 2, pd = (v + mu * mu - mu) / 2, p0 = 1 - pu - pd;
    const w = 7 * s * Math.sqrt(o.T), m = Math.ceil(w / h), N = m + Math.ceil((Math.log(Math.max(o.KI, o.top || o.KI) / o.KO) + w) / h) + 1, x = Array.from({ length: N }, (_, i) => o.KO * Math.exp((i - m) * h));
    let V = x.map((q) => Math.max(o.K - q, 0)), C = x.map((q) => Math.max(q - o.K, 0)), P = V.map((q, i) => i <= m ? 0 : q), A = C.map((q, i) => i <= m ? 0 : q), B = A.map((q, i) => i >= m + k ? q : 0);
    const roll = (a) => { const b = new Array(N); for (let i = 1; i < N - 1; i++) b[i] = pu * a[i + 1] + p0 * a[i] + pd * a[i - 1]; b[0] = 2 * b[1] - b[2]; b[N - 1] = 2 * b[N - 2] - b[N - 3]; return b; }, snaps = [];
    for (let j = 0; j < parts; j++) {
      for (let t = 0; t < st; t++) { P = roll(P); A = roll(A); B = roll(B); V = roll(V); C = roll(C); for (let i = 0; i < N; i++) { if (i <= m) P[i] = A[i] = B[i] = 0; else if (i >= m + k) B[i] = A[i]; } }
      snaps.push([P, B, V, C]);
    }
    return (j, S) => { const u = Math.log(S / o.KO) / h + m; let i = Math.floor(u); if (i === m + k - 1) i--; const f = u - i, q = snaps[j].map((a) => a[i] * (1 - f) * (2 - f) / 2 + a[i + 1] * f * (2 - f) + a[i + 2] * f * (f - 1) / 2); return { put: S <= o.KO ? 0 : q[0], call: S <= o.KO ? 0 : q[1], vput: q[2], vcall: q[3] }; };
  }
  const lattice = (o) => ladder(Object.assign({ top: o.S }, o, { parts: 1 }))(0, o.S);
  /* 열두 달짜리 계약의 값: 풋 1달러당 원의 평균과 콜 lev배의 평균 */
  function strip(S, vol, c, n) { const at = ladder({ K: c.K, KO: c.KO, KI: c.KI, vol: vol, T: 1, parts: 12, top: S, n: n }); let p = 0, q = 0; for (let i = 0; i < 12; i++) { const r = at(i, S); p += r.put / 12; q += c.lev * r.call / 12; } return { put: p, call: q, net: p - q }; }
  /* 닿으면 사라지는 풋의 닫힌 식(금리 차이 0, 반사 원리): 격자를 확인하는 데 쓴다 */
  function koPut(o) { const f = (S) => { const s = o.vol / 100 * Math.sqrt(o.T), d = (k) => (Math.log(S / k) - s * s / 2) / s, g = (k) => ncdf(-d(k)), e = (k) => ncdf(-d(k) - s); return o.K * (g(o.K) - g(o.KO)) - S * (e(o.K) - e(o.KO)); }; return f(o.S) - o.S / o.KO * f(o.KO * o.KO / o.S); }

  return { DATA, FX, PATHS, eok, payoff, split, gk, simulate, book, remaining, lossAt, killRate, taeLegs, realShare, lattice, strip, koPut };
});
