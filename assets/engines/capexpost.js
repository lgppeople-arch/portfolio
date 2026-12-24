/* 투자 되짚기 엔진(tools/capex-postmortem.html). 금액은 억원, 자료는 보도와 회사 발표에서 옮겼다(출처는 DATA.sources).
   - days·leads: 두 날짜 사이의 일수, 투자 기한을 며칠 앞두고 정정했는지
   - quarterly: 누적 평균 가동률에서 석 달치 가동률을 되푼다(생산능력이 분기마다 g씩 는다고 가정)
   - delayValue: 같은 금액을 n년 뒤에 쓰면 줄어드는 현재가치
   - compare·breakEven: 한 번에 짓기와 나눠 짓기의 기대손실, 두 방식이 같아지는 추가 비용
     p 수요가 어긋날 확률, r 멈췄을 때 회수율, s 첫 단계 금액 비중, x 나눠 짓는 추가 비용(투자액 대비),
     beta 나쁜 신호를 놓칠 확률, alpha 좋은데 잘못 멈출 확률, v 잘못 멈춰 잃는 가치(투자액 대비) */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CapexPost = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const DATA = {
    asof: "2026-12-24", signal: "2023-10-26",
    seosan: { plan: 17534, spent: 9363.9, ess: 587 },
    cam9: { plan: 4732, years: 4 },
    m15x: { shell: 53000, total: 200000 },
    /* 그림 한 줄 = 투자 하나. due는 처음 기한과 고친 기한, fix는 고친 날 */
    projects: [
      { id: "ky", name: "켄터키 2공장", who: "SK온·포드", start: "2021-09-28", due: ["2026-12-31"], fix: ["2023-10-26"], open: true },
      { id: "pohang", name: "포항 인조흑연", who: "포스코퓨처엠", start: "2020-07-02", due: ["2023-12-31", "2025-06-30"], fix: ["2024-08-26", "2025-06-27"], open: true },
      { id: "cam9", name: "포항 CAM9", who: "에코프로비엠", start: "2023-05-23", due: ["2024-12-31", "2026-12-31", "2028-12-31"], fix: ["2024-10-22", "2026-12-22"] },
      { id: "seosan", name: "서산 2·3공장", who: "SK온", start: "2023-12-20", due: ["2025-12-31", "2026-12-31"], fix: ["2025-12-31"] },
      { id: "m15x", name: "청주 M15X", who: "SK하이닉스", start: "2024-04-24", due: ["2025-11-30"], fix: [], done: "2025-10-10" }
    ],
    /* 투자 기한을 바꾼 정정 공시 넷: 고친 날과 그때의 기한 */
    fixes: [
      { l: "서산 2·3공장", s: "SK온", due: "2025-12-31", on: "2025-12-31" },
      { l: "포항 인조흑연", s: "포스코퓨처엠", due: "2025-06-30", on: "2025-06-27" },
      { l: "포항 CAM9 두 번째", s: "에코프로비엠", due: "2026-12-31", on: "2026-12-22" },
      { l: "포항 CAM9 첫 번째", s: "에코프로비엠", due: "2024-12-31", on: "2024-10-22" }
    ],
    /* SK온 국내외 공장 평균 가동률: 공시한 누적 평균(그해 1월부터) */
    util: { "2022": 0.868, "2023": 0.877, "2024": [0.695, 0.530, 0.462, 0.438], "2025": [0.436, 0.522, 0.523, 0.487], "2026": [0.365, 0.364, 0.364] },
    capGrowth: 97.4 / 81.5,                                   /* 생산능력 GWh: 2026년 1분기 ÷ 2025년 1분기 */
    /* 포항 인조흑연: 투자액(억원)과 연간 용량(톤) */
    pohang: [{ l: "2020년 착공 때", i: 2177, t: 16000 }, { l: "한 번 늘린 계획", i: 3458, t: 18000 }, { l: "마지막 계획", i: 4612, t: 13000 }],
    vietnam: { invest: 3570, contract: 10149 },
    sources: [
      ["서산 투자 공시(2023.12)", "https://dealsite.co.kr/articles/115122"],
      ["서산 정정 공시(2025.12)", "https://www.etoday.co.kr/news/view/2541269"],
      ["서산 회사 설명", "https://www.biztribune.co.kr/news/articleView.html?idxno=346481"],
      ["서산 3공장 현황(2026.11)", "https://www.businesspost.co.kr/BP?command=article_view&num=453139"],
      ["포드 켄터키 2공장 연기", "https://lpm.org/news/2023-10-27/ford-delays-production-of-ev-batteries-for-second-kentucky-plant"],
      ["서산 투자 공시 원문(DART)", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20231220800236"],
      ["CAM9 투자 공시 원문(DART)", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20230523900365"],
      ["CAM9 두 번째 정정(DART)", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20261222900943"],
      ["CAM9 두 번째 정정 보도", "https://www.bloter.net/news/articleView.html?idxno=682176"],
      ["CAM9 첫 정정(2024.10)", "https://www.businesspost.co.kr/BP?command=article_view&num=369807"],
      ["포항 인조흑연 규모 변경", "https://www.news1.kr/industry/general-industry/5521773"],
      ["포항 인조흑연 착공(2020.7)", "https://mobile.newsis.com/view/NISX20200702_0001082067"],
      ["포항 인조흑연 기한 미정(2025.6)", "https://www.bloter.net/news/articleView.html?idxno=639317"],
      ["베트남 투자(회사 발표)", "https://www.poscofuturem.com/pr/view.do?num=1000"],
      ["베트남 공급계약(회사 발표)", "https://www.poscofuturem.com/pr/view.do?num=1002"],
      ["포드 투자 연기(2023.10)", "https://techcrunch.com/2023/10/26/ford-delays-12b-in-ev-investments-as-automaker-wrestles-with-demand"],
      ["블루오벌SK 발표(2021.9)", "https://amp.kedglobal.com/newsAmp/ked202109280003"],
      ["포드 8-K(2025.12)", "https://www.sec.gov/Archives/edgar/data/37996/000003799625000238/f-20251209.htm"],
      ["SK온 손상", "https://news.mtn.co.kr/news-detail/2026012809412620077"],
      ["SK온 가동률(2024~2026)", "https://dealsite.co.kr/articles/163019"],
      ["SK온 가동률(2024년 1분기)", "https://newstomato.com/ReadNews.aspx?no=1230332"],
      ["SK온 가동률(2026년 3분기)", "https://www.datanews.co.kr/news/article.html?no=147902"],
      ["M15X 계획(회사 발표)", "https://news.skhynix.co.kr/presscenter/m15x"],
      ["M15X 장비 반입", "https://www.thelec.kr/news/articleView.html?idxno=42758"],
      ["M15X 두 번째 클린룸", "https://www.donga.com/news/Economy/article/all/20260323/133590569/2"]
    ]
  };
  const T = (d) => Date.parse(d + "T00:00:00Z");
  const days = (a, b) => Math.round((T(b) - T(a)) / 864e5);
  const leads = (D) => D.fixes.map((f) => ({ l: f.l, s: f.s, n: days(f.on, f.due) }));
  /* 누적 평균 Cₙ = Σuᵢkᵢ ÷ Σkᵢ, kᵢ = (1 + g)^(i−1) */
  function quarterly(cum, g) {
    let used = 0, cap = 0;
    return cum.map((c, i) => { const k = Math.pow(1 + (g || 0), i), u = (c * (cap + k) - used) / k; used += u * k; cap += k; return u; });
  }
  const delayValue = (I, n, k) => I * (1 - Math.pow(1 + k, -n));
  const BASE = { p: 0.3, r: 0.2, s: DATA.m15x.shell / DATA.m15x.total, x: 0.05, alpha: 0, beta: 0, v: 0.1 };
  function compare(o) {
    const q = Object.assign({}, BASE, o), lose = 1 - q.r;
    return { once: q.p * lose, staged: q.p * lose * ((1 - q.beta) * q.s + q.beta) + (1 - q.p) * ((1 - q.alpha) * q.x + q.alpha * (q.s * lose + q.v)) };
  }
  function breakEven(o) {
    const q = Object.assign({}, BASE, o), lose = 1 - q.r;
    return (q.p * lose * (1 - q.beta) * (1 - q.s) - (1 - q.p) * q.alpha * (q.s * lose + q.v)) / ((1 - q.p) * (1 - q.alpha));
  }
  return { DATA, BASE, T, days, leads, quarterly, delayValue, compare, breakEven };
});
