/* 접을 사업과 지킬 사업 엔진(tools/lg-exit.html). 금액은 억원, 출처는 DATA.sources.
   - meter: 적자가 난 해의 손실을 더해 가다가 닫는 비용(한도)과 같아지는 해를 찾는다. 흑자가 난 해에 0으로 되돌린다
     avoid 접으면 사라지는 손실의 비중(= 1 − 남는 공통비), cost 닫는 비용, scale이 참이면 매출에 비례해 그해의 닫는 비용을 다시 잡는다
   - saving: y년 말에 닫았을 때와 실제(2020년 말 결정)를 견준 금액
   - impliedRest: 합계 이익과 TV 이익률 가정에서 되푼 가전 쪽 이익률
   - worstRatio: 손실 누계가 닫는 비용의 b배일 때 닫는 규칙이 미리 다 안 사람보다 최악에 몇 배 드는가
   - exitLine·needDrift: 이익이 μ, σ로 움직일 때(산술 브라운 운동) 닫는 게 나은 이익 수준과, 기다림이 맞으려면 필요한 μ */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.LgExit = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const DART = "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=", SEC = "https://images.samsung.com/is/content/samsung/assets/global/ir/docs/";
  const DATA = {
    asof: "2026-12-26",
    /* LG전자 MC(휴대폰) 부문: [연도, 매출, 영업이익, 자산, 부채]. 2009~2011년은 태블릿·네트워크 포함 */
    mc: [
      [2009, 172366, 13396], [2010, 129752, -6540], [2011, 116925, -2812],
      [2012, 99406, 514, 65783, 43283], [2013, 129623, 706, 73523, 52679], [2014, 150574, 3118, 85928, 64668], [2015, 143996, -483, 77441, 60425],
      [2016, 120239, -12181, 59287, 55549], [2017, 116663, -7172, 54420, 59433], [2018, 78762, -7782, 41271, 59023], [2019, 59667, -10098, 39099, 70096], [2020, 52171, -8412, 35021, 76082]
    ],
    share: { 2012: 3.4, 2013: 4.0, 2014: 4.3, 2015: 3.1, 2016: 2.6, 2017: 2.5, 2018: 1.7, 2019: 1.3, 2020: 1.1 },   /* 세계 휴대폰 점유율(금액, %) */
    /* 2021년 중단영업(주석 43)과, 휴대폰을 뺀 뒤 다시 쓴 전사 영업이익 */
    close: { pretax: 15718, op: 11424, impair: 3491, sales: 17917, opCash: -16536, tax: 4219, staff: 3300 },
    restate: { 2019: { before: 24361, after: 32933, mc: -10098, ha: [19961, 19244] }, 2020: { before: 31950, after: 39051, mc: -8412, ha: [23526, 22906] } },
    /* LG 가전: H&A(2009~2014년은 HA + AE), 2023년부터 HS(생활가전) + ES(냉난방공조). [연도, 매출, 영업이익, 자산] */
    ha: [
      [2009, 131449, 6433], [2010, 144335, 5636], [2011, 156683, 3533], [2012, 155137, 7137, 98885], [2013, 164417, 6948, 107053], [2014, 161023, 5989, 112587],
      [2015, 165881, 9515, 113754], [2016, 172782, 13176, 123862], [2017, 192260, 14891, 136712], [2018, 193608, 15450, 157888], [2019, 215155, 19961, 184016], [2020, 222691, 23526, 209638],
      [2021, 271104, 22143, 242391], [2022, 298954, 11359, 255889], [2023, 305803, 19281, 275462], [2024, 336268, 19764, 322702], [2025, 354489, 19266, 354715], ["2026", 287852, 20863, 375236]
    ],
    /* LG TV: HE, 2023년부터 MS(모니터·노트북·사이니지 포함) */
    tv: [
      [2012, 196640, 4989], [2013, 192079, 3881], [2014, 193786, 5091], [2015, 173976, 573], [2016, 174255, 12374], [2017, 186737, 15667], [2018, 135303, 13047], [2019, 132860, 7890], [2020, 131798, 9697],
      [2021, 172191, 10911], [2022, 157267, 54], [2023, 195760, 4387], [2024, 208890, 2682], [2025, 194263, -7509], ["2026", 153055, 7379]
    ],
    /* 삼성 TV·가전: 2020년까지 사업보고서의 CE 부문, 2021년부터 실적 발표 자료의 VD·가전(반올림 단위 100억~1,000억원) */
    ss: [
      [2012, 511051, 23240], [2013, 503315, 16733], [2014, 501831, 11843], [2015, 468954, 12542], [2016, 470454, 26380], [2017, 446013, 18020], [2018, 426498, 19073], [2019, 453228, 25090], [2020, 481733, 35615],
      [2021, 558300, 36400], [2022, 606400, 13500], [2023, 564400, 12500], [2024, 565000, 17000], [2025, 573000, -2000], ["2026", 427000, -100]
    ],
    ssTv: { 2021: 315000, 2022: 332800, 2023: 303800, 2024: 309000, 2025: 309000 },
    /* 최근 네 분기(2025년 4분기~2026년 3분기) 영업이익. LG는 HS·MS·ES 차례 */
    ttm: { lg: [-1622 + 5697 + 6859 + 2592, -2615 + 3718 + 2194 + 1467, -1428 + 2485 + 2358 + 872], ss: -6000 + 2000 - 100 - 2000 },
    oneOff2026: 3000,   /* LG전자 2026년 2분기 일회성 손익(관세 환급 포함, 회사 전체) */
    sources: [
      ["LG전자 사업보고서 2011년", DART + "20120330001022"], ["2014년", DART + "20150331003966"], ["2017년", DART + "20180402003670"], ["2020년", DART + "20210316000661"],
      ["2021년(중단영업 주석)", DART + "20220316000886"], ["2023년", DART + "20240318000755"], ["2025년", DART + "20260313000662"], ["2026년 3분기보고서", DART + "20261116000748"],
      ["휴대폰 영업정지 공시(2021.4.5)", DART + "20210405000322"], ["휴대폰 종료(회사 발표)", "https://www.lg.co.kr/media/release/23217"], ["LG전자 2025년 실적(회사 발표)", "https://www.lg.co.kr/media/release/29819"],
      ["LG전자 2026년 3분기 실적 자료", "https://www.lge.co.kr/kr/upload/admin/investment/result/2026_Q3_Earnings%20Release%20of%20LGE_KR.pdf"], ["LG전자 2026년 2분기 설명회 녹취", "https://www.lge.co.kr/kr/upload/admin/investment/result/2026_Q2_Earning_Release_of_LGE_Transcript_KR.pdf"],
      ["삼성전자 사업보고서 2013년", DART + "20140331002427"], ["2016년", DART + "20170331004518"], ["2020년", DART + "20210309000744"],
      ["삼성전자 실적 발표 2022년 4분기", SEC + "2022_4Q_conference_eng.pdf"], ["2023년 4분기", SEC + "2023_4Q_conference_eng.pdf"], ["2025년 4분기", SEC + "2025_4Q_conference_eng.pdf"], ["2026년 2분기", SEC + "2026_2Q_conference_eng.pdf"], ["2026년 3분기", SEC + "2026_3Q_conference_eng.pdf"],
      ["삼성 중국 가전 판매 중단(2026.5)", "https://www.scmp.com/business/companies/article/3352690/samsung-halts-all-home-appliance-sales-china-pivot-ai-accelerates"], ["삼성 외주 전환 보도(2026.4)", "https://www.koreajoongangdaily.com/business/samsung-electronics-moves-to-outsource-dishwashers-microwaves-amid-restructuring/12529861"], ["삼성 일부 가전 철수 검토 보도(2026.6)", "https://v.daum.net/v/20260619073109264"]
    ],
    studies: [
      ["슬리스먼 외(2012)", "https://gwern.net/doc/psychology/cognitive-bias/sunk-cost/2012-sleesman.pdf"], ["딕싯(1989)", "https://econpapers.repec.org/RePEc:ucp:jpolec:v:97:y:1989:i:3:p:620-38"],
      ["매킨지(2006)", "https://www.mckinsey.com/capabilities/strategy-and-corporate-finance/our-insights/learning-to-let-go-making-better-exit-decisions"], ["스키 대여 문제", "https://en.wikipedia.org/wiki/Ski_rental_problem"]
    ]
  };
  const U = DATA.restate, stranded = (y) => (U[y].before - U[y].mc - U[y].after) / -U[y].mc;   /* 접었는데 다른 부문에 남은 몫 */
  const BASE = { cost: DATA.close.pretax, avoid: 1 - stranded(2020), scale: false };
  const costAt = (r, o) => o.scale ? o.cost * r[1] / DATA.mc[DATA.mc.length - 1][1] : o.cost;
  function meter(rows, opt) {
    const o = Object.assign({}, BASE, opt); let cum = 0;
    return rows.map((r) => { cum = r[2] >= 0 ? 0 : cum - r[2] * o.avoid; const limit = costAt(r, o); return { y: r[0], op: r[2], cum: cum, limit: limit, hit: cum >= limit }; });
  }
  const firstHit = (m) => { const h = m.find((x) => x.hit); return h ? h.y : null; };
  function saving(y, opt) {
    const o = Object.assign({}, BASE, opt), last = DATA.mc[DATA.mc.length - 1], at = DATA.mc.find((r) => r[0] === y);
    return DATA.mc.filter((r) => r[0] > y).reduce((s, r) => s - r[2] * o.avoid, 0) - (costAt(at, o) - costAt(last, o));
  }
  /* 손실 계량기: 휴대폰처럼 닫는 데 매출의 30%가 든다고 보면 지금 손실 누계는 그 몇 %인가 */
  const closeRate = DATA.close.pretax / DATA.mc[DATA.mc.length - 1][1];
  const gauge = (loss, sales) => loss * BASE.avoid / (sales * closeRate);
  const margin = (r) => r[2] / r[1];
  /* TV와 가전을 더한 LG(삼성과 같은 범위) */
  const lgSum = () => DATA.tv.map((t) => { const h = DATA.ha.find((r) => r[0] === t[0]); return [t[0], t[1] + h[1], t[2] + h[2]]; });
  function impliedRest(y, tvMargin) {
    const all = DATA.ss.find((r) => r[0] === y), tv = DATA.ssTv[y], op = all[2] - tv * tvMargin;
    return { op: op, margin: op / (all[1] - tv) };
  }
  const worstRatio = (b) => (1 + b) / Math.min(1, b);
  /* 손실 흐름 하나에 규칙을 적용한 비용 ÷ 미리 다 안 사람의 비용(손실은 잘게 나눠 들어온다고 본다) */
  function playRule(total, cost, b) { const lim = b * cost; return (total < lim ? total : lim + cost) / Math.min(total, cost); }
  /* ½σ²β² + μβ − r = 0의 음수 근 */
  const beta = (mu, s, r) => (-mu - Math.sqrt(mu * mu + 2 * r * s * s)) / (s * s);
  function exitLine(mu, s, r, E) { return -r * E - mu / r + 1 / beta(mu, s, r); }
  /* 닫는 선을 p로 정했을 때, 지금 이익 x에서의 사업 가치 */
  function valueAt(x, p, mu, s, r, E) { const b = beta(mu, s, r), g = (z) => z / r + mu / (r * r); return g(x) + (-E - g(p)) * Math.exp(b * (x - p)); }
  function needDrift(p, s, r, E) { let lo = -20000, hi = 20000; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (exitLine(m, s, r, E) > p) lo = m; else hi = m; } return (lo + hi) / 2; }
  function mcMoves(from) {
    const v = DATA.mc.map((r) => [r[0], r[2] * BASE.avoid]), d = [];
    for (let i = 1; i < v.length; i++) if (v[i][0] >= from) d.push(v[i][1] - v[i - 1][1]);
    const m = d.reduce((a, b) => a + b, 0) / d.length;
    return { sd: Math.sqrt(d.reduce((a, b) => a + (b - m) * (b - m), 0) / (d.length - 1)), n: d.length };
  }
  /* 해마다: 접으면 사라지는 이익, 지난 3년의 연평균 변화, 기다림이 맞으려면 필요한 변화 */
  function driftTable(r) {
    const s = mcMoves(2012).sd, v = DATA.mc.map((x) => x[2] * BASE.avoid);
    return DATA.mc.map((x, i) => i < 6 ? null : { y: x[0], p: v[i], trend: (v[i] - v[i - 3]) / 3, need: needDrift(v[i], s, r, BASE.cost) }).filter(Boolean);
  }
  return { DATA, BASE, stranded, meter, firstHit, saving, closeRate, gauge, margin, lgSum, impliedRest, worstRatio, playRule, beta, exitLine, valueAt, needDrift, mcMoves, driftTable };
});
