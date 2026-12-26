/* 같은 주인, 다른 결말: 코웨이와 홈플러스 인수 비교 엔진(tools/pe-buyout.html). 금액은 억원.
   홈플러스 연도는 회사의 회계연도다. 2024년도 = 2024년 3월 ~ 2025년 2월.
   - burden: 해마다 꼭 내야 하는 돈(차입 이자 + 임차료)과 그 돈을 낼 현금
   - ledger: 인수 뒤 아홉 해의 현금이 어디서 와서 어디로 갔는지, 설명하지 못한 나머지까지
   - gapVsPeer: 같은 업종 회사만큼 투자했다면 더 썼을 돈
   - commonShare: 이익률 하락 가운데 같은 업종 회사도 겪은 몫(이중차분)
   - life·simulate: 벌이가 해마다 d씩 줄 때 고정으로 나가는 돈을 감당하는 햇수(닫힌 식과 한 해씩 굴린 값)
   - debtLimit: T년을 버티려면 빚을 얼마까지 져도 되는지 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.PeBuyout = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const DATA = {
    asof: "2026-12-26",
    /* 홈플러스. basis: a 인수 전 연결(일반기업회계), b 홈플러스스토어즈 연결(리스를 자산으로 올리기 전), c 합병 뒤 홈플러스(리스 반영)
       int 이자 지급 전체, li 그중 리스 이자, lp 리스부채 원금, rent 비용으로 처리한 임차료, card 재무활동에 적힌 카드대금 상환(기타유동금융부채)
       a의 int는 현금 지급액 대신 이자비용이다 */
    home: [
      { y: 2013, basis: "a", rev: 89298, op: 3383, ocf: 6361, int: 911, rent: 2742, capex: 4397, sold: 7726, da: 4274 },
      { y: 2014, basis: "a", rev: 85682, op: 2409, ocf: 2614, int: 675, rent: 3162, capex: 2517, sold: 1184, da: 4435, debt: 16178 },
      { y: 2016, basis: "b", rev: 79334, op: 3209, ocf: 4287, int: 1958, rent: 3298, capex: 652, sold: 6857, da: 3046, debt: 35942, net: -8782, pref: 260 },
      { y: 2017, basis: "b", rev: 79457, op: 2787, ocf: 572, int: 1678, rent: 3791, capex: 654, sold: 6351, da: 2856, debt: 29339, net: -6858, pref: 259 },
      { y: 2018, basis: "b", rev: 76521, op: 1355, ocf: 3655, int: 1183, rent: 4012, capex: 1110, sold: 3462, da: 2670, debt: 26163, net: -3328, pref: 264 },
      { y: 2019, basis: "c", rev: 73002, op: 1602, ocf: 853, int: 3267, li: 1876, lp: 2398, card: 0, capex: 1074, sold: 3259, debt: 23098, net: -3320, pref: 1715 },
      { y: 2020, basis: "c", rev: 69662, op: 933, ocf: 7668, int: 3235, li: 1838, lp: 2190, card: 3256, capex: 595, sold: 9736, debt: 18794, net: -4397, pref: 179 },
      { y: 2021, basis: "c", rev: 64807, op: -1335, ocf: 7797, int: 2658, li: 1522, lp: 2867, card: 10818, capex: 512, sold: 5014, debt: 14349, net: -4516, pref: 243 },
      { y: 2022, basis: "c", rev: 66006, op: -2602, ocf: 8104, int: 2628, li: 1472, lp: 2818, card: 8466, capex: 1559, sold: 5144, debt: 12968, net: -1464, pref: 358 },
      { y: 2023, basis: "c", rev: 69315, op: -1994, ocf: 11929, int: 3025, li: 1498, lp: 2881, card: 9682, capex: 1124, sold: 1365, debt: 14632, net: 1597, pref: 358 },
      { y: 2024, basis: "c", rev: 69920, op: -3142, ocf: 13051, int: 3463, li: 1408, lp: 3156, card: 15539, capex: 847, sold: 917, debt: 20144, net: 5323, pref: 358 }
    ],
    home25: { rev: 57963, op: -5464, ni: -10010, debt: 20521, cash: 104 },     /* 2025년도: 회생 중, 결산이 끝나지 않은 초안 */
    homeDebt0: 44534, homeCash: [1026, 1393],                                  /* 2016년 2월 말 차입금, 2016년 2월 말과 2025년 2월 말 현금 */
    lease16: { before: 1355, after: 2600, rev: 76598 },                        /* 2018년도 영업이익: 리스 반영 전과 뒤(재작성) */
    homeDeal: { investors: 30516, upstream: 31000 },                           /* 전환사채로 들어온 투자자 돈, 홈플러스스토어즈의 신디케이트론 원금 */
    /* 이마트 별도: 같은 업종의 견줄 회사 */
    emart: [
      { y: 2013, rev: 107800, op: 7592, capex: 7664 }, { y: 2014, rev: 108382, op: 6568, capex: 8077 }, { y: 2015, rev: 111488, op: 6294, capex: 6469 },
      { y: 2016, rev: 116312, op: 6332, capex: 4482 }, { y: 2017, rev: 124506, op: 6384, capex: 5488 }, { y: 2018, rev: 131483, op: 4893, capex: 6651 },
      { y: 2019, rev: 131548, op: 2511, capex: 6036 }, { y: 2020, rev: 142137, op: 2949, capex: 2360 }, { y: 2021, rev: 150538, op: 2659, capex: 3479 },
      { y: 2022, rev: 154868, op: 2588, capex: 3300 }, { y: 2023, rev: 151418, op: 1879, capex: 2268 }, { y: 2024, rev: 155696, op: 1218, capex: 1854 }
    ],
    /* 코웨이 연결. fin 금융비용, div 배당 지급 */
    coway: [
      { y: 2013, rev: 21183, op: 3390, ocf: 5367, capex: 2679, div: 784, fin: 186, debt: 3277 },
      { y: 2014, rev: 21603, op: 3644, ocf: 5367, capex: 3057, div: 1236, fin: 115, debt: 1653 },
      { y: 2015, rev: 23152, op: 4633, ocf: 5128, capex: 3292, div: 1483, fin: 43, debt: 879 },
      { y: 2016, rev: 23763, op: 3387, ocf: 3575, capex: 3282, div: 2080, fin: 61, debt: 3518 },
      { y: 2017, rev: 25168, op: 4727, ocf: 5535, capex: 3367, div: 4092, fin: 123, debt: 6823 },
      { y: 2018, rev: 27073, op: 5198, ocf: 5391, capex: 4002, div: 2308, fin: 177, debt: 7415 }
    ],
    /* 코웨이홀딩스: 인수하려고 세운 회사. div 받은 배당, int 이자비용, out 주주에게 준 돈 */
    spc: [
      { y: 2013, div: 250, int: 334, debt: 4700, out: 0 }, { y: 2014, div: 396, int: 518, debt: 8307, out: 3436 }, { y: 2015, div: 477, int: 404, debt: 8306, out: 91 },
      { y: 2016, div: 667, int: 384, debt: 8093, out: 91 }, { y: 2017, div: 1274, int: 502, debt: 8516, out: 4456 }
    ],
    spcDeal: { price: 12068, equity: 7637, loan: 4700, stake: 0.309, sale: 16832, block: 3693 },
    covenant: [4.5, 4.0, 3.5, 3.0, 2.5, 2.0],                                  /* 순차입금 ÷ 조정 EBITDA 상한, 2012~2017년 말 */
    sources: [
      ["홈플러스 감사보고서 2026년 2월", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20260608000212"],
      ["2025년 2월", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20250612000418"],
      ["2024년 2월", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20240531002475"],
      ["2022년 2월", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20220531002513"],
      ["2020년 2월", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20200612000308"],
      ["2015년 2월(연결)", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20150625000292"],
      ["홈플러스스토어즈 감사보고서 2019년 2월(연결)", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20190613000469"],
      ["2017년 2월(연결)", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20170601000469"],
      ["2016년 2월", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20160614000391"],
      ["홈플러스홀딩스 감사보고서 2016년 2월", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20160614000377"],
      ["코웨이홀딩스 감사보고서 2013년", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20140326000880"],
      ["2014년", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20150410002535"],
      ["2015년", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20160411001663"],
      ["2017년", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20180402003822"],
      ["이마트 사업보고서 2015년", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20160330004084"],
      ["2017년", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20180330003129"],
      ["2020년", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20210316001234"],
      ["2023년", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20240320001504"],
      ["2025년", "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20260318001024"],
      ["테스코의 매각 이유", "https://www.thedrum.com/news/2015/09/07/tesco-offloads-homeplus-mbk-partners-4bn-"],
      ["홈플러스 인수 구조(2015.9)", "https://mobile.newsis.com/view/NISX20150907_0010273172"],
      ["홈플러스 인수금융", "https://www.mt.co.kr/living/2025/03/05/2025030421142612384"],
      ["홈플러스의 반박(2025.9)", "https://www.newsis.com/view/NISX20250924_0003342474"],
      ["코웨이 인수 완료(2013.1)", "https://newstomato.com/ReadNews.aspx?no=320395"],
      ["코웨이 매각 완료(2019.3)", "https://zdnet.co.kr/view/?no=20190322121250"],
      ["홈플러스 전면 휴업(2026.11)", "https://www.lawtv.kr/news/articleView.html?idxno=61529"],
      ["홈플러스 급여 미지급(2026.12)", "https://www.fnnews.com/news/202612211446461736"],
      ["홈플러스 인수 협상(2026.12)", "https://zdnet.co.kr/view?no=20261222143838"]
    ]
  };
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
  /* 이자와 임차료를 내기 전 현금. 리스 회계 뒤에는 임차료가 리스 이자와 원금으로 나뉘어 있어 다시 합친다 */
  function burden(r) {
    const lease = r.basis === "c", interest = lease ? r.int - r.li : r.int, rent = lease ? r.li + r.lp : r.rent;
    const cash = r.ocf + r.int - (r.card || 0) + (lease ? 0 : r.rent);
    return { y: r.y, interest: interest, rent: rent, fixed: interest + rent, cash: cash, cover: cash / (interest + rent), share: (interest + rent) / r.rev };
  }
  const after = (D) => D.home.filter((r) => r.net !== undefined);
  function ledger(D) {
    const H = after(D), B = H.map(burden);
    const earned = sum(B, (b) => b.cash - b.rent), interest = sum(B, (b) => b.interest), sold = sum(H, (r) => r.sold), capex = sum(H, (r) => r.capex), repaid = -sum(H, (r) => r.net), pref = sum(H, (r) => r.pref);
    const change = D.homeCash[1] - D.homeCash[0];
    return { earned: earned, interest: interest, sold: sold, capex: capex, repaid: repaid, pref: pref, change: change, other: change - (earned + sold - interest - capex - repaid - pref) };
  }
  function gapVsPeer(D) {
    const H = after(D), ys = H.map((r) => r.y), P = D.emart.filter((e) => ys.includes(e.y));
    const own = sum(H, (r) => r.capex) / sum(H, (r) => r.rev), peer = sum(P, (e) => e.capex) / sum(P, (e) => e.rev);
    return { own: own, peer: peer, money: (peer - own) * sum(H, (r) => r.rev) };
  }
  const margin = (rows, y) => { const r = rows.find((x) => x.y === y); return r.op / r.rev; };
  function commonShare(own, peer, y0, y1) {
    const o = margin(own, y1) - margin(own, y0), p = margin(peer, y1) - margin(peer, y0);
    return { own: o, peer: p, only: o - p, share: p / o };
  }
  /* 버티는 햇수. e 임차료와 이자를 내기 전 벌이, d 해마다 줄어드는 비율, r 임차료, i 금리, debt 빚, capex 해마다 쓰는 투자,
     s 부동산을 팔아 빚을 갚은 돈, y 판 부동산을 다시 빌리는 임차료율 */
  const BASE = { e: 10006, d: 0.053, r: 3162, i: 0.05, debt: 44534, capex: 1000, s: 0, y: 0.06 };
  const outgo = (q) => q.r + q.y * q.s + q.i * (q.debt - q.s) + q.capex;
  function life(o) {
    const q = Object.assign({}, BASE, o), F = outgo(q);
    if (F >= q.e) return 0;
    return q.d <= 0 ? Infinity : Math.log(F / q.e) / Math.log(1 - q.d);
  }
  function simulate(o, n) {
    const q = Object.assign({}, BASE, o), F = outgo(q), out = [];
    for (let t = 0; t <= n; t++) out.push({ t: t, e: q.e * Math.pow(1 - q.d, t), f: F });
    return out;
  }
  function debtLimit(T, o) {
    const q = Object.assign({}, BASE, o);
    return (q.e * Math.pow(1 - q.d, T) - q.r - q.capex - (q.y - q.i) * q.s) / q.i;
  }
  function cowayReturn(D) {
    const out = sum(D.spc, (r) => r.out), last = D.spc[D.spc.length - 1].debt, exit = D.spcDeal.sale - last;
    return { out: out, exit: exit, multiple: (out + exit) / D.spcDeal.equity };
  }
  return { DATA, BASE, burden, after, ledger, gapVsPeer, margin, commonShare, outgo, life, simulate, debtLimit, cowayReturn };
});
