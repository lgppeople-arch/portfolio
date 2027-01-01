/* 코웨이 체험 매장과 호텔(tools/coway.html #s-shop·#s-hotel). 2027-01-01 정리.
   cum 코웨이갤러리㈜의 매출과 순이익 누계, 백만원. 연결 주석 1번(종속기업 요약). 분기 값은 누계의 차이다. 법인은 2025.2.3 설립이라 2025년 1분기는 두 달치다.
   stores 날짜가 확인된 매장 수. 2025년 말은 45곳 − 2026년에 연 11곳으로 거꾸로 계산했다(닫은 곳이 없다고 봄).
   분기 보고서가 나오면 cum에 누계를, 보도가 나오면 stores에 매장 수를 더한다 */
(function (root, f) { if (typeof module === "object" && module.exports) module.exports = f(require("./coway.js")); else root.CowayShop = f(root.CowayEngine); })(typeof self !== "undefined" ? self : this, function (C) {
  "use strict";
  const DATA = {
    cum: [[2025, [1494.446, 4153.665, 6872.017, 9687.841], [269.266, 824.831, 1178.049, 1149.132]], [2026, [3468.173, 7372.286, 10674.445], [346.038, 627.685, 758.712]]],
    parentFee: 2663.1,                 /* 본사(별도) 판매수수료 1~9월, 억원 */
    stores: [["2024-12-31", 19], ["2025-05-19", 26], ["2025-12-31", 34], ["2026-06-30", 42], ["2026-10-12", 45]],
    staff: 108, fixed: 2.3,            /* 2026년 지정일 종업원 수, 2025년 말 비유동자산(억원) */
    rivals: [["바디프랜드", 160, "2023년 167곳"], ["세라젬", 110, "2023년 136곳"], ["쿠쿠홈시스", 57, "2025년 5월"], ["코웨이", 45, "2024년 말 19곳"]],
    rentBf: 112.44,                    /* 바디프랜드 사용권자산상각비(판관비) 1~9월, 억원. 본점·차량 포함 */
    visit: { all: 2115, rows: [["중국", 656.7, 20.8], ["미국", 155.1, 2082.5], ["인도네시아", 42.2, 419.9], ["태국", 34.1, 1790.4], ["말레이시아", 31.3, 12686.5]] },
    jeju: { all: 2242187, cn: 1588107, us: 55449, th: 10532 },
    rooms: { all: 226840, hotel: 142075, demo: 20, occ: 0.651, stay: 2 },
    /* 나이키: 결산 연도(5월 말), 도매 매출, 직접 판매 매출. 백만 달러. 2026년은 발표문의 반올림 값. half는 2027 회계연도 상반기(2026.6~11)와 1년 전 */
    nike: [[2019, 25423, 11753], [2020, 23156, 12382], [2021, 25898, 16370], [2022, 25608, 18726], [2023, 27397, 21308], [2024, 27758, 21519], [2025, 25883, 18783], [2026, 27500, 17700]],
    nikeHalf: { cur: [13396, 8363], prev: [14338, 9130] },
    cody: { then: 12714, now: 12000 }, /* 2013년 말(홈케어닥터 561명 포함) 공시, 2026년 보도의 어림수 */
    rev: 54735,                        /* 코웨이 최근 12개월 매출, 억원 */
    b2b: [["농협 영업점", 9200, 2025], ["CJ그룹 계열사", 5700, 2025], ["메가스터디", 2200, 2026]]
  };
  const day = (s) => Date.parse(s + "T00:00:00Z") / 864e5, sum = (a) => a.reduce((x, y) => x + y, 0);
  function storesOn(d) { const P = DATA.stores.map((p) => [day(p[0]), p[1]]), k = P.findIndex((p) => p[0] >= d); if (k < 0) return P[P.length - 1][1]; if (k === 0) return P[0][1]; const a = P[k - 1], b = P[k]; return a[1] + (b[1] - a[1]) * (d - a[0]) / (b[0] - a[0]); }
  /* 분기마다 받은 수수료, 순이익(억원), 그 분기 가운데 날의 매장 수, 매장 한 곳당 수수료 */
  function quarters() {
    const o = []; DATA.cum.forEach((r) => r[1].forEach((v, i) => { const a = Date.UTC(r[0], i * 3, 1) / 864e5, b = Date.UTC(r[0], i * 3 + 3, 1) / 864e5, n = storesOn((a + b) / 2), fee = (v - (i ? r[1][i - 1] : 0)) / 100, ni = (r[2][i] - (i ? r[2][i - 1] : 0)) / 100; o.push({ y: r[0], q: i + 1, l: r[0] + "." + (i + 1) + "분기", fee: fee, ni: ni, n: n, per: fee / n, mg: ni / fee }); }));
    return o;
  }
  const Q = quarters(), N9 = Q.filter((q) => q.y === 2026);
  /* 법인이 매장 한 곳에 한 달 쓰는 돈(만원)과, 바디프랜드의 매장당 임차 부담(만원, 위쪽 값) */
  const spend = () => { const n = sum(N9.map((q) => q.n)) / N9.length; return { n: n, month: (sum(N9.map((q) => q.fee)) - sum(N9.map((q) => q.ni))) / 9 / n * 1e4, rent: DATA.rentBf / 9 / DATA.rivals[0][1] * 1e4 }; };
  /* 계약 한 건이 기간 내내 남기는 돈(만원). 판매수수료를 빼기 전. 정수기 예시의 원가 비율을 그대로 쓴다 */
  const worth = (fee) => { const u = C.unit({ fee: fee * 1e4 }); return (u.total + u.comm) / 1e4; };
  /* 매장이 본전이 되는 한 달 계약 수. cost 만원/월, fee 만원/월, own 매장이 없었어도 팔렸을 비율 */
  const need = (cost, fee, own) => cost / worth(fee) / (1 - own);
  /* 호텔: 시범 객실에서 나오는 한 해 계약, 객실에 빌려줘서 버는 한 해 매출(억원, 부가세 제외) */
  function hotel(rooms, conv, share, fee) { const R = DATA.rooms, teams = rooms * 365 * R.occ / R.stay, rev = R.all * share * fee / 1.1 * 12 / 1e4; return { teams: teams, deals: teams * conv, rev: rev, part: rev / DATA.rev }; }
  /* 시범 객실 본전. room 객실 하나에 한 달 드는 돈(만원): 투숙객 몇 %가 계약해야 하나, 한 해에 남는 돈(억원) */
  const roomNeed = (room, fee, own) => room * 12 / (hotel(1, 0, 0, 0).teams * worth(fee) * (1 - own));
  const roomLeft = (rooms, conv, room, fee, own) => (hotel(rooms, conv, 0, 0).deals * worth(fee) * (1 - own) - rooms * room * 12) / 1e4;
  /* 기대 건수 m일 때 우연으로 나오는 범위(푸아송, 양쪽 2.5%씩 뺀 구간) */
  function spread(m) { let p = Math.exp(-m), c = p, k = 0, lo = null; while (c < 0.975) { if (lo == null && c > 0.025) lo = k; k++; p *= m / k; c += p; } return [lo == null ? k : lo, k]; }
  /* 나이키의 직접 판매 비중(나이키 브랜드의 도매 + 직접 판매 가운데)과, 두 해 사이 늘고 준 매출을 창구별로 나눈 것(억 달러) */
  const directShare = (w, d) => d / (w + d);
  function nikeMove(y0, y1) { const g = (y) => DATA.nike.find((r) => r[0] === y), a = g(y0), b = g(y1), w = (b[1] - a[1]) / 100, d = (b[2] - a[2]) / 100; return { whole: w, direct: d, all: w + d, part: d / (w + d) }; }
  return { DATA: DATA, directShare: directShare, nikeMove: nikeMove, storesOn: storesOn, day: day, quarters: () => Q, spend: spend, worth: worth, need: need, hotel: hotel, roomNeed: roomNeed, roomLeft: roomLeft, spread: spread };
});
