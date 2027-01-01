/* 코웨이(021240) 기업분석 엔진: 렌탈·구독 회사의 이익과 현금이 왜 갈라지나. 금액은 억원, 계정·대수는 천.
   자료: 사업보고서 2019~2025, 분기보고서 2026.09(접수 20261113000636), 3Q26 실적발표 자료·팩트시트, 기업가치 제고 계획 이행 현황(2026.02.06), 한화투자증권 리포트 3건(2026.08.10, 10.15, 11.06). 경쟁사는 OpenDART 연결 재무제표.
   1. 한 대의 경제: 같은 현금을 금융리스는 첫날 매출(제품 몫의 현재가치)로, 운용리스는 매달 매출로 적는다 → unit()
   2. 채권 재고–유량: 기말 채권 = 기초 + 금융리스 매출 S − 회수 C + 이자 I − 손상 L (+환율). C = c × 기초 채권, I·L은 평균 채권의 비율 → project(), steady()
      FCF = 영업이익 − I + L − (S − C) + X − 법인세,  순차입금 = 기초 − FCF + 이자 + 주주환원
      영업이익 = 전기 + m·ΔS + ΔI − ΔL − d (m = 1 − 원가율 35% − 판매수수료율 31%, d = 운용리스 축소·고정비 증가분)
   3. 계정 다리: 이탈 = 판매 − 순증 = 해약 + 만기. 해약 = 월 해약률 × 12 × 평균 계정, 만기는 나머지 → accountBridge()
   4. 만기 예측: 만기(t) = 판매(t − T) × 남은 비율. 해약률을 반년 단위로 곱한다 → cohortMaturity(), wave()
   5. 리스 내재이자율: 만기 구간별 리스총투자(명목)와 현재가치를 맞추는 연 이자율 → implicitRate()
   6. 밖에서 본 코웨이: 현지 통화 성장 = 원화 매출 ÷ 분기 평균 환율 → local(), twoFirms(). 외부 충격을 project()에 넣은 3년 뒤 배율 → stress(), together(), headroom(), nearest()
   7. 빌린 돈: 회사채 만기와 금리 → ladder(), 새 금리로 바뀌는 평균 이자율 → rollover(). 증권사 이익 전망을 넣은 배율 → withStreet()
   계산값은 회사 전망이 아니며, 투자 의견을 담지 않는다. */
(function (root, factory) {
  const node = typeof module === "object" && module.exports;
  const api = factory();
  if (node) module.exports = api; else root.CowayEngine = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const sum = (a) => a.reduce((s, x) => s + x, 0);

  const DATA = {
    asof: "2026-12-31",
    /* 연결 요약(사업보고서). flr = 금융리스채권(순액, 유동 + 비유동) */
    years: [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025],
    rev: [25168, 27073, 30189, 32374, 36643, 38561, 39665, 43101, 49636],
    op: [4727, 5198, 4583, 6064, 6402, 6774, 7313, 7954, 8787],
    ni: [3256, 3498, 3322, 4047, 4655, 4578, 4710, 5655, 6175],
    ocf: [5536, 5391, 5393, 5628, 3313, 1645, 4489, 3303, 355],
    flr: [2299, 4002, 6676, 8877, 16129, 21742, 26603, 36062, 47154],
    m9: { cur: { rev: 41981, op: 7650, ni: 4718, ocf: -2158, flr: 54719 }, prev: { rev: 36882, op: 6970, ni: 4703, ocf: -42, flr: 43750 } },
    /* 분기(팩트시트). op·nd 십억원 → 억원, fcf는 회사 정의 잉여현금흐름 */
    q: ["1Q24", "2Q24", "3Q24", "4Q24", "1Q25", "2Q25", "3Q25", "4Q25", "1Q26", "2Q26", "3Q26"],
    qop: [1940, 2110, 2070, 1830, 2110, 2430, 2430, 1820, 2510, 2530, 2610],
    qnd: [null, null, null, 12384, 13580, 17280, 18310, 18783, 20370, 23770, 26102],
    qfcf: [null, null, null, null, -790, -830, -640, -240, -630, -1290, -2220],
    /* 최근 12개월(2025.10~2026.9) 합: 연간 − 전년 누적 + 당기 누적 */
    ltm: { op: 9467, S: 24121, I: 3247, L: 1600, line: 10135, fcf: -4380, dep: 4030, debt: 28267, cash: 2165, tax: 2880 },
    /* 회사 목표(2026.02.06 이행 현황) */
    goal: { ratio: 2.5, year: 2027, op: 9600, nd: 24000, company: { 2024: 1.6, 2025: 2.1 } },
    /* 금융리스: 매출(이자 제외) S, 이자수익 I, 손상 L, 현금흐름표의 '금융리스채권 증가' line, 기초·기말 채권, 1년 안에 받을 리스총투자(기초) due1 */
    fl: [
      { p: "2024", S: 15076, I: 1988, L: 1057, line: 6719, a0: 26603, a1: 36062, due1: 9329 },
      { p: "2025", S: 20302, I: 2636, L: 1283, line: 8362, a0: 36062, a1: 47154, due1: 12529 },
      { p: "최근 12개월", S: 24121, I: 3247, L: 1600, line: 10135, a0: 43750, a1: 54719, due1: 15050 }
    ],
    /* 만기 구간별 리스총투자(1년 이내, 1~5년, 5년 초과)와 현재가치 */
    lease: [
      { p: "2023말", g: [9329, 22071, 1460], pv: 28930 }, { p: "2024말", g: [12529, 29928, 2068], pv: 39043 },
      { p: "2025말", g: [16078, 38781, 3067], pv: 50837 }, { p: "2026.9말", g: [18071, 44626, 4643], pv: 59088 }
    ],
    /* 수익 구분과 비용(9개월 누적, 연결) */
    seg: {
      names: ["금융리스 매출", "금융리스 이자", "운용리스 매출", "서비스 매출", "일시불 판매", "기타"],
      m9_25: [15095, 1904, 5269, 11327, 2407, 880], m9_26: [18914, 2515, 4518, 12053, 2603, 1378],
      y24: [15076, 1988, 7872, 14336, 2715, 1114], y25: [20302, 2636, 6893, 15306, 3217, 1281]
    },
    cost9: { names: ["매출원가", "판매수수료", "손상차손", "급여·상여", "감가상각", "광고선전", "판매촉진", "운반비", "지급수수료·기타"], prev: [13116, 4666, 969, 3808, 1447, 1013, 552, 253], cur: [15247, 5899, 1286, 3961, 1428, 983, 653, 362] },
    /* 3분기 석 달만(같은 항목 순서, 억원). 분기보고서 손익계산서와 판매비와관리비 주석의 '3개월' */
    cost3: { rev: [12544.0, 14261.1], op: [2430.6, 2608.4], prev: [4466.9, 1623.5, 270.2, 1269.3, 468.3, 306.4, 203.2, 83.2], cur: [5228.3, 1950.4, 380.6, 1330.9, 466.5, 336.1, 235.9, 157.6] },
    /* 주요 원재료 단가(원) [2025년, 2026년 3분기], 분기보고서 */
    raw: [["제어 기판(PBA)", 9691, 11141], ["와이어콘덴서", 11604, 12928], ["노즐", 4546, 5024], ["컴프레서", 29737, 30036], ["멤브레인 필터", 8198, 8154], ["헤파 필터", 7409, 7048]],
    /* 국내 렌탈 판매 가운데 금융리스 비중(%) 3Q25~3Q26, 3분기 신규 렌탈·전체 판매 증감률(IR) */
    dom: { flShare: [74, 76, 79, 81, 84], newRent: 0.073, sales: -0.027 },
    /* 받을 돈의 질: 금융리스채권 손실충당금 ÷ 리스총투자(억원), 실제로 손실 처리한 금액 */
    credit: { allow: 4369, gross: 67340, rate: { 2024: 0.0670, 2025: 0.0636 }, writeoff: { 2024: 404, 2025: 164, "2026.9": 129 }, oneoff: 114 },
    /* 회사채 [금액 억원, 표면금리 %, 만기 연도, 발행 연월, 약정 연수]. 총차입금 28,267 = 회사채 19,300 + 기업어음 2,100 + 은행 등 */
    bonds: [[800, 3.037, 2027, "2022.1", 5], [2300, 4.009, 2027, "2024.2", 3], [400, 4.025, 2029, "2024.2", 5], [2300, 3.021, 2028, "2025.1", 3], [700, 3.132, 2030, "2025.1", 5], [1500, 2.801, 2028, "2025.9", 3], [800, 2.972, 2030, "2025.9", 5],
      [900, 3.562, 2028, "2026.3", 2], [4400, 3.801, 2029, "2026.3", 3], [1200, 4.090, 2031, "2026.3", 5], [900, 4.343, 2028, "2026.9", 2], [2000, 4.508, 2029, "2026.9", 3], [1100, 4.713, 2031, "2026.9", 5]],
    /* due1 = 단기차입금 + 유동성장기차입금 + 유동성사채, 이자는 1~9월, issue = [회사채로 조달한 돈, 그중 운영자금] */
    fund: { due1: 11730, interest9: 744.6, leaseInt9: 51.5, debt0: 20605, issue: { 2025: [5300, 1600], 2026: [10500, 5001] }, covenant: { limit: 400, now: 112.2 }, gwacheon: { total: 3651, last: 2921, year: 2032 } },
    /* 본사가 해외 법인에서 받을 물건값(별도 주석 특수관계자 매출채권, 억원): [2025년 말, 2026.9 말], 1~9월 본사 매출 */
    hq: [["말레이시아", 1923.0, 2847.5, 2875.0], ["미국", 1102.8, 1237.4, 729.8], ["태국", 1746.5, 1627.2, 638.9], ["인도네시아", 588.8, 740.3, 197.9]],
    /* 한화투자증권 전망(연결, 억원). nd는 한화 정의의 순차입금 */
    street: { d: ["8월 10일", "10월 15일", "11월 6일"], op26: [10295, 10128, 9942], op27: [12115, 11586, 10906], nd26: [7420, 9590, 10590], nd27: [9420, 11860, 13580], nd25: 5560 },
    comm: [{ p: "2023", c: 3930, S: 11712 }, { p: "2024", c: 4880, S: 15076 }, { p: "2025", c: 6340, S: 20302 }, { p: "9M25", c: 4666, S: 15095 }, { p: "9M26", c: 5899, S: 18914 }],
    /* 국내 렌탈 계정(천): 기말 계정, 판매(순주문), 월 해약률(%), 공시된 소유권 도래. buy = 양수로 들어온 계정 */
    acc: {
      years: [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025], end: [5230, 5688, 5809, 6018, 6156, 6349, 6711, 7292],
      sales: { 2014: 1330, 2015: 1409, 2016: 1401, 2017: 1382, 2018: 1450, 2019: 1572, 2020: 1354, 2021: 1326, 2022: 1381, 2023: 1502, 2024: 1714, 2025: 1846 },
      churn: { 2015: 1.00, 2016: 1.20, 2017: 1.06, 2018: 1.06, 2019: 1.01, 2020: 0.98, 2021: 0.72, 2022: 0.65, 2023: 0.53, 2024: 0.44, 2025: 0.36 },
      own: { 2019: 485, 2020: 526, 2021: 593, 2022: 745, 2023: 858 }, buy: { 2019: 75 },
      m9: { prev: { sales: 1407, net: 432 }, cur: { sales: 1408, net: 644 } }
    },
    expiry2023: [["신상품 재렌탈", 0.487], ["소유권 이전", 0.362], ["멤버십 전환", 0.151]],
    flUnits: { 2020: 566, 2021: 1294, 2022: 1445, 2023: 1508, 2024: 1816, 2025: 2344 },
    flAcc: { 2019: 884, 2020: 1378, 2021: 2575, 2022: 3831, 2023: 5049, 2024: 6418, 2025: 8167 },
    group: { rental: 12498, dom: 7936, over: 4562, fl: 9609, ol: 2889 },
    /* 단위 경제성 예: 회사소개 자료(2024)의 아이콘 정수기. 부가세 포함 월 렌탈료 */
    unitEx: { fee: 33900, term: 72, prodShare: 0.435, rate: 0.059, cost: 0.35, comm: 0.31, svcCost: 0.37 },
    over: [
      { n: "말레이시아", y23: [10871, 1867], y24: [11584, 1906], y25: [14095, 2387], q: [4280, 796], ni9: 1699, eq: 12986, acc: 3696, role: "해외 이익의 대부분" },
      { n: "미국", y23: [2053, 96], y24: [2142, -3], y25: [2367, 88], q: [839, 150], ni9: 246, eq: null, acc: 191, role: "3분기에는 관세 환급이 섞여 있음" },
      { n: "태국", y23: [1011, -74], y24: [1257, 11], y25: [1744, 46], q: [577, 38], ni9: -102, eq: 28, acc: 500, role: "빨리 크지만 자기 돈이 거의 없음" },
      { n: "인도네시아", y23: null, y24: [302, -56], y25: [506, 22], q: [160, 1], ni9: -60, eq: null, acc: null, role: "이제 겨우 본전 근처" }
    ],
    guarantee: { total: 12080, items: [["말레이시아 HSBC", 1532.8, "4.8억 링깃"], ["말레이시아 SC", 1916, "6억 링깃"], ["태국 KB(싱가포르)", 1543.6, "39.6억 바트"]] },
    /* 경쟁사: 연결 [2023, 2024, 2025, 2026년 9개월] */
    peers: [
      { n: "코웨이", rev: [39665, 43101, 49636, 41981], op: [7313, 7954, 8787, 7650], ocf: [4489, 3303, 355, -2158], rec: [26603, 36062, 47154, 54719], recName: "금융리스채권" },
      { n: "쿠쿠홈시스", rev: [9546, 10572, 11213, 8811], op: [1587, 1700, 1694, 1403], ocf: [641, 376, 87, -220], rec: [8132, 10212, 12048, null], recName: "매출채권·기타" },
      { n: "SK인텔릭스", rev: [8535, 8443, 8478, 6275], op: [783, 1003, 552, 327], ocf: [391, 964, -306, -165], rec: [8047, 8829, 9675, null], recName: "매출채권·기타" }
    ],
    /* 밖에서 본 코웨이(2026.12.23 추가). 환율은 월평균(원), 말레이시아·태국 분기 매출은 억원, 쿠쿠 말레이시아(Bursa 5336)는 백만 링깃 */
    fx: {
      myr: { 2025: [325.47, 325.29, 328.68, 326.24, 325.95, 321.75, 325.35, 328.64, 330.74, 337.54, 351.37, 358.16], 2026: [361.11, 369.93, 376.89, 373.30, 376.89, 376.27, 364.28, 345.15, 334.12, 327.41, 327.83, 319.32] },
      thb: { 2025: [42.441, 42.780, 43.157, 42.643, 42.201, 41.882, 42.476, 42.866, 43.541, 43.724, 45.099, 46.434], 2026: [46.464, 46.314, 46.203, 45.940, 45.812, 46.471, 44.385, 42.507, 40.891, 39.741, 39.678, 39.141] },
      spot: { day: "2026-12-22", myr: 320 }
    },
    /* 분기 매출: 2026년 값과 전년 대비 증가율(회사 발표). 2025년 1분기는 증가율로 역산 */
    oq: {
      my: { cur: [4062, 4345, 4280], prev: [4062 / 1.235, 3555, 3521], yoy: [0.235, 0.222, 0.215], y25: 14095 },
      th: { cur: [554, 660, 577], prev: [554 / 1.293, 429, 418], y25: 1744 }
    },
    cuckooMy: {
      years: [2021, 2022, 2023, 2024, 2025], rev: [1139.1, 1046.4, 1116.6, 1239.0, 1100.8], pat: [186.4, 2.1, 86.9, 128.4, 105.2], impR: { 2024: 0.040, 2025: 0.069 }, orders: { 2024: 1.05, 2025: 0.94 },
      m9: { prev: { rev: 1100.8 - 233.6, pat: 68.6, imp: 62.4, ocf: -14.1 }, cur: { rev: 715.9, pat: 79.7, imp: 53.5, ocf: 78.3 } },
      q3: { prev: { imp: 29.4, rev: 264.3, gpm: 0.321 }, cur: { imp: 18.3, rev: 242.1, gpm: 0.371 } }, debt: { 2024: 288.9, 2025: 139.6, "2026.9": 84.4 }, ipo: 154.7
    },
    /* LG전자 연결(사업보고서 2025): 장기 매출채권, 영업현금흐름, 억원 [2023, 2024, 2025] */
    lg: { lt: [6394, 16457, 27836], ocf: [59135, 38426, 42805], sub: { 2024: 19200, 2025: 25000 }, sub9: 20800, q3: 7600 },
    /* 같은 '물·가전을 매달'인데 돈 받는 방식이 다른 여섯 회사. 각자의 통화 단위: 억원, 백만 링깃, 백만 엔, 백만 달러(SEC), 크로르 루피.
       k: day1 = 계약한 날 매출, asgo = 받은 만큼 매출, svc = 제품은 팔고 관리비 선불. capex를 따로 적은 곳은 설비(물 기계)를 투자활동으로 산다 */
    models: [
      { n: "코웨이", at: "한국", k: "day1", y: "2025년", rev: 49636, ni: 6175, ocf: 355, rec: 47154 },
      { n: "쿠쿠 말레이시아", at: "말레이시아", k: "day1", y: "2025년", rev: 1100.8, ni: 105.2, ocf: 19.3, rec: 1309.6 },
      { n: "업바운드", at: "미국", k: "asgo", y: "2025년", rev: 4695.1, ni: 73.2, ocf: 305.6, rec: 203.2, goods: 1202.3 },
      { n: "프리모 브랜즈", at: "미국", k: "asgo", y: "2025년", rev: 6664.0, ni: 80.4, ocf: 680.3, rec: 431.8, capex: 434.4 },
      { n: "프리미엄워터", at: "일본", k: "asgo", y: "2026년 3월", rev: 80323, ni: 8450, ocf: 21673, rec: null, capex: 10743 },
      { n: "유레카 포브스", at: "인도", k: "svc", y: "2026년 3월", rev: 2709, ni: 160, ocf: 250, rec: 2709 * 31 / 365 }
    ],
    /* 말레이시아 렌탈 계정(만). 회사마다 세는 기준과 시점이 다르다 */
    myAcc: [["코웨이", 369.6, "2026년 9월 계정"], ["쿠쿠", 94, "2025년 말 활성 주문"], ["LG전자", 30, "2026년 6월 누적 판매"], ["SK인텔릭스", 23, "2024년 계정"]],
    /* 미국에서 만나는 상대(백만 달러, 1~9월 [2025, 2026]). SharkNinja 10-Q 2026.09: home = 뷰티·홈환경 부문. cowayUs는 억원 */
    us: { shark: { home: [500.117, 755.975], total: [4297.754, 5154.709] }, vesync2024: 650, cowayUs: { rev9: 2082, g: 0.186 } },
    /* ---------- 2026-12-31 보강 ----------
       현금흐름표(연결, 억원). 이자 지급은 재무활동, 이자 수취는 투자활동에 적혀 있어 발표되는 영업현금(ocf)은 이자를 내기 전 숫자다.
       capex 유형 + 무형자산 취득, lease 리스부채 상환, div 배당, buy 자사주 취득, tax 법인세 납부 */
    cf: {
      "2023": { op: 7312.6, ocf: 4489.5, int: 485.3, capex: 2646.3, lease: 291.7, div: 943.3, buy: 0, tax: 1874.9 },
      "2024": { op: 7953.7, ocf: 3303.4, int: 617.5, capex: 2493.4, lease: 372.2, div: 979.6, buy: 368.9, tax: 1751.5 },
      "2025": { op: 8786.5, ocf: 355.4, int: 732.6, capex: 2372.2, lease: 511.5, div: 1891.2, buy: 1100.0, tax: 2637.3 },
      "9M25": { op: 6970.2, ocf: -42.0, int: 536.9, capex: 1858.4, lease: 380.0, div: 1891.2, buy: 621.1, tax: 2412.1 },
      "9M26": { op: 7649.8, ocf: -2157.7, int: 698.5, capex: 1546.0, lease: 416.4, div: 2354.3, buy: 500.0, tax: 2649.4 }
    },
    /* 해외 법인이 현지 은행에서 빌린 돈(차입금 주석, 억원) [2025년 말, 2026년 9월 말], spread = 기준금리에 더하는 금리(%) */
    loans: [
      { n: "말레이시아", cur: "링깃", v: [1772.8, 3957.3], usd0: 2519.8, at: "11억 9,055만 링깃", base: "KLIBOR·은행 조달원가", spread: "0.95~1.30", due: "2026년 12월~2027년 2월" },
      { n: "태국", cur: "바트", v: [684.3, 1213.8], usd0: 0, at: "30억 바트", base: "BIBOR·THOR", spread: "1.28~1.30", due: "2026년 10~11월" },
      { n: "미국", cur: "달러", v: [0, 543.4], usd0: 574.0, at: "4,000만 달러", base: "SOFR", spread: "1.25", due: "2027년 8월" }
    ],
    klibor3: 3.78, scSpread: 1.20,
    /* 해외 법인의 살림(종속기업 요약 재무, 2026년 9월 말·1~9월, 억원): 자산, 자기 돈, 매출, 순손익, 1년 전 매출·순손익. sale0·sale1은 연결 지역별 매출 */
    subs: [
      { n: "말레이시아", a: 22388.3, eq: 12985.7, rev: 12686.5, ni: 1699.0, rev0: 10365.6, ni0: 1452.1 },
      { n: "태국", a: 3361.3, eq: 27.6, rev: 1790.4, ni: -102.3, rev0: 1275.1, ni0: 66.4 },
      { n: "미국", a: 2730.0, eq: 468.0, rev: 2082.5, ni: 246.5, rev0: 1755.9, ni0: 34.8 },
      { n: "인도네시아", a: 969.7, eq: 175.4, rev: 419.9, ni: -60.2, rev0: 360.2, ni0: -21.5 }
    ],
    /* 중국 법인(Coway China). 해마다 [연도, 매출, 순손익, 본사가 낸 수수료(2022년부터 확인)], 억원. 마지막 줄은 2026년 1~9월. 시장은 현지 소매액(억위안), k는 한 해로 늘리는 배수, 환율은 2026년 4분기 평균 */
    china: {
      y: [["2014", 165.9, 14.4], ["2015", 125.0, -29.5], ["2016", 140.5, -13.1], ["2017", 63.7, -24.1], ["2018", 43.2, -22.8], ["2019", 36.5, -21.8], ["2020", 20.2, -1.4], ["2021", 26.5, -10.4], ["2022", 39.0, -20.4, 12.5], ["2023", 49.2, -12.6, 16.9], ["2024", 27.7, -6.3, 20.6], ["2025", 30.59, 1.17, 29.76], ["2026.9", 20.81, -8.26, 19.25]],
      eq: [-139.2, -91.4], liab: 149.2, hqDue: 144.2, put: 57.6, won: 200,
      mkt: [{ n: "정수기", v: 135.4, k: 4 / 3, s: "1~9월을 한 해로" }, { n: "공기청정기", v: 76.4, k: 1, s: "한 해 전망" }, { n: "안마의자(온라인)", v: 11.5, k: 4, s: "1분기를 한 해로" }]
    },
    region: { "국내": [23025.1, 24852.3], "미국": [1761.9, 2125.6], "아시아": [12035.7, 14929.4], "유럽": [59.3, 73.2] },
    /* 1~9월 연결 매출과 원가 [2025, 2026]. lease에는 이자(1,931·2,515)가 들어 있다 */
    kind: [
      { n: "렌탈(리스)", rev: [22267.7, 25946.7], cost: [7190.4, 8405.0] }, { n: "관리 서비스", rev: [11327.4, 12052.5], cost: [4222.7, 4635.0] },
      { n: "일시불 판매", rev: [2406.8, 2603.2], cost: [1137.0, 1211.5] }, { n: "그 밖(수처리·부품 등)", rev: [880.1, 1378.1], cost: [565.7, 995.5] }
    ],
    segOp: { home: [7060.8, 7916.5], etc: [-90.6, -266.7], etcRev: [768.0, 1208.0] },
    /* 생산(대): 2024년, 2025년, 2026년 1~9월, 가동률 %. 평균 일시불 단가(만원): 2024년, 2025년, 2026년 1~9월 */
    prod: [
      { n: "정수기", q: [1583837, 1616143, 1341737], use: 80.6, p: [122.9, 110.5, 120.9] }, { n: "공기청정기", q: [721150, 929817, 773576], use: 94.4, p: [23.1, 27.6, 28.7] },
      { n: "비데", q: [382180, 413230, 315329], use: 77.3, p: [24.4, 21.0, 27.9] }, { n: "그 밖(연수기 등)", q: [65233, 77256, 40978], use: 55.9, p: null }
    ],
    berex: { rev: 7199, bed: 3654, bedG: 0.154 },
    /* 본사의 국내 매출(분기, 억원. 한화투자증권 정리): 렌탈·금융리스, 멤버십, 일시불 [3Q25, 3Q26] */
    ch: { rent: [7109, 7316], member: [198, 153], once: [46, 80], cody: 12000, shops: 45, income: [271, 321] },
    /* 고객을 데려오는 비용(1~9월): 판매수수료, 광고, 판촉 */
    get: { fee: [4665.8, 5898.7], ad: [1013.1, 982.8], promo: [551.8, 653.1] },
    /* 국내 다섯 회사(2026년 1~9월, 연결, 억원): 매출, 매출원가, 판관비, 영업이익, 영업현금, 낸 이자. 코웨이만 이자 지급을 영업현금 밖(재무활동)에 적으므로 따로 뺀다(out) */
    five: [
      { n: "코웨이", s: "정수기·침대, 렌탈", rev: 41980.5, cogs: 15246.9, sga: 19083.8, op: 7649.8, ocf: -2157.7, int: 698.5, out: 1, rev0: 36881.9 },
      { n: "쿠쿠홈시스", s: "정수기·주방가전, 렌탈", rev: 8810.7, cogs: 3188.5, sga: 4218.9, op: 1403.4, ocf: -219.8, int: 19.6, out: 0, rev0: 8567.9 },
      { n: "SK인텔릭스", s: "정수기·공기질, 렌탈", rev: 6275.0, cogs: 3682.1, sga: 2266.3, op: 326.6, ocf: -164.8, int: 254.9, out: 0, rev0: 6437.7 },
      { n: "바디프랜드", s: "안마의자, 렌탈과 판매", rev: 3294.7, cogs: 1616.0, sga: 1768.1, op: -89.4, ocf: -107.0, int: 86.1, out: 0, rev0: 3044.0 },
      { n: "에이스침대", s: "침대, 대부분 일시불", rev: 2487.2, cogs: 959.7, sga: 1134.9, op: 392.5, ocf: 358.9, int: 0, out: 0, rev0: 2377.6 }
    ],
    beds: [["코웨이 침대 사업", 3654, "+15.4%, 렌탈·관리 포함"], ["시몬스", 3239, "영업이익 405억"], ["에이스침대", 3173, "영업이익 541억"]],
    /* ---------- 2027-01-01 보강: 렌탈기간과 회수기간 ----------
       parent 본사(별도) 금융리스 만기표, op 운용리스로 앞으로 받을 돈 [1년 이내, 1~3년](연결), line9 1~9월 현금흐름표의 금융리스채권 증가, rate9 1~9월 서비스 매출·원가,
       plans 아이콘3 냉온정 방문관리의 약정별 월 요금(부가세 포함, 렌트리 2026.12.31)과 선택 비율(8,347건), acc3 전체 계정(렌탈 + 멤버십, 천) [3Q25, 3Q26] */
    term: {
      parent: [{ p: "2025말", g: [8934, 20991, 1701] }, { p: "2026.9말", g: [10526, 24544, 2813] }],
      op: [9542, 12630], line9: 7823.4, S9: 18914.1, comm9: 5898.7, svc9: [12052.5, 4635.0], acc3: [7517 + 4131, 8237 + 4655],
      plans: [{ y: 3, c: 5, fee: 38900, w: 0.262 }, { y: 5, c: 5, fee: 35900, w: 0.363 }, { y: 6, c: 6, fee: 33900, w: 0.161 }, { y: 7, c: 7, fee: 31900, w: 0.214 }]
    },
    ndBridge: { start: 12384, fcf: 6627, ret: 5845, other: 1246, end: 26102, n: 7 }
  };

  /* 모형 기본값(최근 12개월 말 = 2026.9). 근거는 화면의 '숫자는 어디서 왔나' 표 */
  const BASE = { n: 3, g: 0.10, c: 0.32, i: 0.064, l: 0.032, m: 0.34, comm: 0.31, d: 1300, r: 0.04, tc: 0.30, ni: 0.76, pay: 0.40, X: 800, defer: 0, sell: 0, sub: 0.10,
    A: 54719, S: 24121, E: 9467, ND: 26102, I: 3247, L: 1600, dep: 4030, cash: 2165 };

  /* 채권·현금 모형: 해마다 S(금융리스 매출)·A(채권)·영업이익·잉여현금·순차입금.
     defer = 판매수수료 중 12개월 뒤에 주는 몫, sell = 해마다 넘기는 채권(액면), sub = 그중 후순위로 다시 떠안는 몫 */
  function project(opt) {
    const o = Object.assign({}, BASE, opt || {}), out = [];
    let A = o.A, S = o.S, E = o.E, ND = o.ND, I = o.I, L = o.L, dp = 0;
    for (let t = 1; t <= o.n; t++) {
      const rt = Array.isArray(o.r) ? o.r[t - 1] : o.r, S1 = S * (1 + o.g), A0 = A - o.sell, C = o.c * A0, k = o.i - o.l;
      const A1 = (A0 + S1 - C + k * A0 / 2) / (1 - k / 2), av = (A0 + A1) / 2, I1 = o.i * av, L1 = o.l * av;
      const E1 = E + o.m * (S1 - S) + (I1 - I) - (L1 - L) - o.d, F = S1 - C, dd = o.defer * o.comm * S1 - dp;
      dp = o.defer * o.comm * S1;
      let ND1 = ND, it = 0, ret = 0, fcf = 0, tax = 0;
      for (let j = 0; j < 80; j++) {
        it = rt * (ND + ND1) / 2; tax = o.tc * (E1 - it); ret = Math.max(0, o.pay * o.ni * (E1 - it));
        fcf = E1 - I1 + L1 - F + o.X - tax + dd + o.sell * (1 - o.sub);
        ND1 = ND - fcf + it + ret;
      }
      out.push({ t: t, S: S1, C: C, A0: A, A: A1, I: I1, L: L1, op: E1, fcf: fcf, tax: tax, int: it, ret: ret, nd: ND1, grow: A1 - A0, freed: dd, soldCash: o.sell * (1 - o.sub), other: o.X, ratio: ND1 / E1, ltv: ND1 / A1, debtEbitda: (ND1 + o.cash) / (E1 + o.dep), nd0: ND });
      A = A1; S = S1; E = E1; ND = ND1; I = I1; L = L1;
    }
    return out;
  }
  /* 판매를 그대로 두면 채권은 어디까지 쌓이나: A* = S ÷ (c − (i − l)), 남은 거리가 절반으로 주는 데 걸리는 해 */
  function steady(S, c, k) { const x = c - k; return { A: S / x, half: Math.log(0.5) / Math.log(1 - x) }; }
  function collection() { return DATA.fl.map((r) => { const C = r.S - r.line; return { p: r.p, C: C, c: C / r.a0, due: C / r.due1, i: r.I / ((r.a0 + r.a1) / 2), l: r.L / ((r.a0 + r.a1) / 2), fx: r.a1 - r.a0 + r.L - r.line - r.I }; }); }
  /* 같은 회수 구조(만기 T년 정액, 내재이자율 r)에서 판매가 해마다 g로 늘 때의 이론 회수율: 1년 회수 ÷ 기초 채권 */
  function collectionTheory(g, T, r) {
    const N = Math.round(T * 12), rm = r / 12, gm = Math.pow(1 + g, 1 / 12) - 1, p = rm / (1 - Math.pow(1 + rm, -N));
    let A = 0, C = 0;
    for (let a = 0; a < N; a++) A += Math.pow(1 + gm, -a) * p * (1 - Math.pow(1 + rm, -(N - a))) / rm;
    for (let k = 1; k <= 12; k++) {
      for (let a = 0; a < N; a++) if (a + k <= N) C += Math.pow(1 + gm, -a) * p;
      for (let v = 1; v < k; v++) C += Math.pow(1 + gm, v) * p;
    }
    return C / A;
  }
  /* 가정을 넓게 흔들었을 때 k년 뒤 배율의 범위 */
  function robust(k, grid) {
    const G = grid || { g: [0, 0.05, 0.10, 0.15, 0.20, 0.25], c: [0.30, 0.32, 0.34, 0.37], m: [0.30, 0.34, 0.38], d: [600, 1000, 1500], X: [400, 800, 1200] };
    let lo = Infinity, hi = -Infinity, n = 0, under = 0;
    G.g.forEach((g) => G.c.forEach((c) => G.m.forEach((m) => G.d.forEach((d) => G.X.forEach((X) => {
      const v = project({ g: g, c: c, m: m, d: d, X: X, n: k })[k - 1].ratio; n++; if (v < lo) lo = v; if (v > hi) hi = v; if (v <= DATA.goal.ratio) under++;
    })))));
    return { lo: lo, hi: hi, n: n, under: under };
  }
  /* 되돌려 보기. a: 2024년 말에서 2025년(계수도 2025년에 맞춘 값이라 재현 점검), b: 2025년 계수만으로 2026년 9개월(맞추지 않은 기간) */
  function backtest() {
    const f = DATA.fl[1], av = (f.a0 + f.a1) / 2, c = (f.S - f.line) / f.a0, i = f.I / av, l = f.L / av, cost = 0.34;
    const a = project({ n: 1, g: f.S / DATA.fl[0].S - 1, c: c, i: i, l: l, d: 1366, X: 1079, A: f.a0, S: DATA.fl[0].S, E: 7954, ND: 12384, I: DATA.fl[0].I, L: DATA.fl[0].L })[0];
    const w = 0.75, S1 = 18914, S0 = 15095, k = (i - l) * w, A0 = f.a1, C = c * w * A0, A1 = (A0 + S1 - C + k * A0 / 2) / (1 - k / 2), m = (A0 + A1) / 2;
    const I1 = i * w * m, L1 = l * w * m, op = 6970 + cost * (S1 - S0) + (I1 - 1904) - (L1 - 969) - 1366 * w;
    const fcf = op - I1 + L1 - (S1 - C) + 165 - 0.30 * (op - 0.04 * w * (18783 + 26102) / 2);
    return {
      a: { model: { A: a.A, op: a.op, fcf: a.fcf }, actual: { A: 47154, op: 8787, fcf: -2487 } },
      b: { model: { A: A1, op: op, fcf: fcf }, actual: { A: 54719, op: 7650, fcf: -4140 } }
    };
  }

  /* 한 대의 경제. fee는 부가세 포함 월 렌탈료. 제품 몫만 리스채권이 되고 서비스 몫은 매달 매출 */
  function unit(opt) {
    const o = Object.assign({}, DATA.unitEx, opt || {}), ex = o.fee / 1.1, prod = ex * o.prodShare, svc = ex - prod, rm = o.rate / 12;
    const pv = prod * (1 - Math.pow(1 + rm, -o.term)) / rm, cost = o.cost * pv, comm = o.comm * pv, svcM = svc * (1 - o.svcCost), dep = cost / o.term, am = comm / o.term;
    const rows = [{ m: 0, cash: -(cost + comm), fin: pv - cost - comm, op: 0, bal: pv }];
    let bal = pv;
    for (let k = 1; k <= o.term; k++) {
      const p = rows[k - 1], it = bal * rm; bal = bal + it - prod;
      rows.push({ m: k, cash: p.cash + prod + svcM, fin: p.fin + it + svcM, op: p.op + prod + svcM - dep - am, bal: Math.max(0, bal) });
    }
    const payback = rows.findIndex((r) => r.cash >= 0), prodBack = Math.ceil((cost + comm) / prod);
    return { rows: rows, pv: pv, cost: cost, comm: comm, prod: prod, svc: svc, ex: ex, months: pv / ex, day1: pv - cost - comm, payback: payback, prodBack: prodBack, total: rows[o.term].cash };
  }

  function leverage() {
    const D = DATA; return D.q.map((q, k) => { if (k < 3 || D.qnd[k] == null) return null; const e = sum(D.qop.slice(k - 3, k + 1)); return { q: q, nd: D.qnd[k], op: q === "3Q26" ? D.ltm.op : e, ratio: D.qnd[k] / (q === "3Q26" ? D.ltm.op : e) }; }).filter(Boolean);
  }

  function accountBridge() {
    const a = DATA.acc;
    return a.years.slice(1).map((y, k) => {
      const net = a.end[k + 1] - a.end[k], buy = a.buy[y] || 0, sales = a.sales[y], out = sales + buy - net, cancel = a.churn[y] / 100 * 12 * (a.end[k] + a.end[k + 1]) / 2;
      return { y: y, sales: sales, buy: buy, net: net, out: out, cancel: cancel, expiry: out - cancel, own: a.own[y] || null };
    });
  }
  /* T년 전 판매분이 해약을 견디고 만기에 닿는 수. 판매 첫해와 만기 해는 반년씩만 해약률을 적용 */
  function cohortMaturity(y, T) {
    const a = DATA.acc, s = a.sales[y - T]; if (s == null) return null;
    let h = 0; for (let k = y - T; k <= y; k++) { const c = a.churn[k] == null ? a.churn[2025] : a.churn[k]; h += c / 100 * (k === y - T || k === y ? 6 : 12); }
    return s * Math.exp(-h);
  }
  /* 금융리스 계정의 만기: 계약기간 5·6·7년, 해마다 s만큼 중도 이탈 */
  function wave(s) {
    const V = DATA.flUnits, out = [];
    for (let y = 2027; y <= 2030; y++) { const v = [5, 6, 7].map((T) => V[y - T] * Math.pow(1 - s, T)); out.push({ y: y, v: v, lo: Math.min.apply(null, v), hi: Math.max.apply(null, v) }); }
    return out;
  }
  function flExit() { const F = DATA.flAcc, V = DATA.flUnits; return Object.keys(V).map(Number).map((y) => { const out = V[y] - (F[y] - F[y - 1]); return { y: y, out: out, rate: out / ((F[y] + F[y - 1]) / 2) }; }); }

  /* 만기 구간별 명목 회수액을 해마다 고르게 나눠 현재가치에 맞추는 연 이자율(이분법). 5년 초과는 6년 차에 받는다고 본다 */
  function implicitRate(g, pv) {
    const f = (r) => { let v = 0; for (let k = 0; k < 12; k++) v += g[0] / 12 * Math.pow(1 + r, -(k + 0.5) / 12); 
      const rho = decay(g); let y = g[0]; for (let t = 1; t <= 4; t++) { y *= rho; for (let k = 0; k < 12; k++) v += y / 12 * Math.pow(1 + r, -(t + (k + 0.5) / 12)); }
      return v + g[2] * Math.pow(1 + r, -5.5) - pv; };
    let lo = 0, hi = 0.3; for (let k = 0; k < 100; k++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; } return (lo + hi) / 2;
  }
  /* 1~5년 구간을 해마다 같은 비율로 줄어드는 네 해로 나눌 때의 비율 */
  function decay(g) { let lo = 0.3, hi = 1.5; const f = (x) => g[0] * (x + x * x + x * x * x + x * x * x * x) - g[1]; for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; } return (lo + hi) / 2; }

  /* 영업이익률 다리(9개월 누적): 비용 항목마다 매출 대비 비율의 변화 */
  function opmBridge(q3) {
    const c = q3 ? DATA.cost3 : DATA.cost9, nm = DATA.cost9.names, r0 = q3 ? c.rev[0] : DATA.m9.prev.rev, r1 = q3 ? c.rev[1] : DATA.m9.cur.rev, o0 = q3 ? c.op[0] : DATA.m9.prev.op, o1 = q3 ? c.op[1] : DATA.m9.cur.op;
    const items = c.prev.map((v, k) => [nm[k], v / r0 - c.cur[k] / r1]), rest = (o1 / r1 - o0 / r0) - sum(items.map((x) => x[1]));
    return { from: o0 / r0, to: o1 / r1, items: items.concat([[nm[nm.length - 1], rest]]) };
  }

  /* ---------- 빌린 돈 ---------- */
  const wavg = (b) => sum(b.map((x) => x[0] * x[1])) / sum(b.map((x) => x[0])), LAST3 = 4.508;
  /* 만기 연도별 회사채와 평균 금리, 마지막 3년물 금리로 다시 빌릴 때 한 해에 더 내는 이자 */
  function ladder() {
    const B = DATA.bonds, ys = [2027, 2028, 2029, 2030, 2031];
    return { total: sum(B.map((b) => b[0])), avg: wavg(B), rows: ys.map((y) => { const b = B.filter((x) => x[2] === y), v = sum(b.map((x) => x[0])); return { y: y, v: v, r: wavg(b), more: v * (LAST3 - wavg(b)) / 100 }; }), three: B.filter((b) => b[4] === 3).map((b) => ({ d: b[3], r: b[1], v: b[0] })) };
  }
  /* 실제 평균 이자율(리스 이자 제외, 1~9월을 1년으로) */
  function paidRate() { const f = DATA.fund; return (f.interest9 - f.leaseInt9) / 0.75 / ((f.debt0 + DATA.ltm.debt) / 2); }
  /* 만기가 온 회사채와 늘어난 빚은 새 금리 rn, 나머지는 지금 금리. 회사채가 아닌 빚의 금리는 전체 평균이 paidRate가 되게 맞춘다 */
  function rollover(rn, from) {
    const p = project(from), B = DATA.bonds, tot = DATA.ltm.debt, rest = tot - sum(B.map((b) => b[0])), r0 = paidRate(), rf = (r0 * tot - sum(B.map((b) => b[0] * b[1] / 100))) / rest;
    return [{ t: 0, debt: tot, avg: r0 }].concat(p.map((q) => { const D = q.nd + BASE.cash, old = B.filter((b) => b[2] > 2026 + q.t), v = sum(old.map((b) => b[0])); return { t: q.t, debt: D, avg: (sum(old.map((b) => b[0] * b[1] / 100)) + rest * rf + (D - v - rest) * rn) / D }; }));
  }
  /* 한화투자증권의 이익 전망을 그대로 넣기: 2027년 9월까지 1년 이익 = 2026년 전망 × 1/4 + 2027년 전망 × 3/4가 되게 d를 푼다 */
  function withStreet(o) { const S = DATA.street, want = 0.25 * S.op26[2] + 0.75 * S.op27[2], d = BASE.d - (want - project()[0].op); return { want: want, d: d, r: project(Object.assign({ d: d }, o || {})) }; }
  /* 본사가 못 받은 물건값이 몇 달 치인가 */
  function hqMonths() { return DATA.hq.map((h) => ({ n: h[0], v0: h[1], v: h[2], s: h[3], m: h[2] / (h[3] / 9) })); }

  /* 전략 선택지: 같은 가정(판매 +10%)에서 한 가지씩 바꾼다 */
  const LEVERS = [
    { id: "base", n: "지금대로", o: {} },
    { id: "g0", n: "성장 멈추기 (판매 0%)", o: { g: 0 } },
    { id: "pay", n: "주주환원 40% → 20%", o: { pay: 0.20 } },
    { id: "loss", n: "대손율 3.2% → 2.5%", o: { l: 0.025 } },
    { id: "coll", n: "회수율 +3%p (선납·짧은 계약)", o: { c: 0.35 } },
    { id: "comm", n: "판매수수료 30%를 1년 뒤 지급", o: { defer: 0.30 } },
    { id: "abs", n: "채권 유동화 연 5,000억", o: { sell: 5000 } },
    { id: "pkg", n: "회수 + 수수료 + 유동화", o: { c: 0.35, defer: 0.30, sell: 5000 } },
    { id: "pkg2", n: "세 가지 + 자사주 몫 멈춤(환원 25%)", o: { c: 0.35, defer: 0.30, sell: 5000, pay: 0.25 } }
  ];
  function levers(extra) { return LEVERS.map((x) => ({ id: x.id, n: x.n, r: project(Object.assign({}, extra || {}, x.o)) })); }

  /* 재렌탈률이 p만큼 오를 때(만기 n천 대 기준): 금융리스 매출, 영업이익, 첫해 현금 */
  function rerent(n, p) {
    const units = n * p, S = units * 1000 * (DATA.fl[1].S / DATA.flUnits[2025] / 1000), svcPer = 15306 / ((10333 + 11426) / 2 * 1000), svc = units * 1000 * svcPer;
    return { units: units, S: S, op: S * BASE.m + svc * (1 - DATA.unitEx.svcCost), svc: svc };
  }

  /* ---------- 밖에서 본 코웨이 ---------- */
  const avg = (a) => sum(a) / a.length, qAvg = (c, y, k) => avg(DATA.fx[c][y].slice(k * 3, k * 3 + 3));
  /* 환율을 걷어낸 성장: 현지 통화 매출 = 원화 매출 ÷ 분기 평균 환율. 넷째 칸은 9개월 합 */
  function local(k) {
    const o = DATA.oq[k], c = k === "my" ? "myr" : "thb", rows = [0, 1, 2].map((q) => { const f1 = qAvg(c, 2026, q), f0 = qAvg(c, 2025, q); return { q: q + 1, krw: o.cur[q] / o.prev[q] - 1, fx: f1 / f0 - 1, loc: (o.cur[q] / f1) / (o.prev[q] / f0) - 1, l1: o.cur[q] / f1, l0: o.prev[q] / f0 }; });
    const K1 = sum(o.cur), K0 = sum(o.prev), L1 = sum(rows.map((r) => r.l1)), L0 = sum(rows.map((r) => r.l0)), q4 = o.y25 - K0, f40 = qAvg(c, 2025, 3), f41 = qAvg(c, 2026, 3);
    return { rows: rows, nine: { krw: K1 / K0 - 1, loc: L1 / L0 - 1, l1: L1, l0: L0, fxWon: K1 - sum(rows.map((r, q) => r.l1 * qAvg(c, 2025, q))) }, q4: { base: q4, fx: f41 / f40 - 1, same: (1 + L1 / L0 - 1) * f41 / f40 - 1 }, ltm: { won: q4 + K1, loc: q4 / f40 + L1 } };
  }
  /* 말레이시아에서 두 회사가 주고받은 몫(9개월, 백만 링깃) */
  function twoFirms() {
    const a = local("my").nine, c = DATA.cuckooMy.m9, up = (a.l1 - a.l0) * 100, dn = c.prev.rev - c.cur.rev, s0 = a.l0 * 100 + c.prev.rev, s1 = a.l1 * 100 + c.cur.rev;
    return { up: up, down: dn, share: dn / up, both: s1 / s0 - 1, coway0: a.l0 * 100, coway1: a.l1 * 100 };
  }
  /* 외부 충격: 크기는 지난 1~2년에 시장이나 경쟁사에서 실제로 일어난 폭 */
  const ltmMy = local("my").ltm, OPM_MY = 0.18, fxHit = (ltmMy.won - ltmMy.loc * DATA.fx.spot.myr) * OPM_MY, lossHit = (DATA.cuckooMy.impR[2025] - DATA.cuckooMy.impR[2024]) * ltmMy.won / ((BASE.A + DATA.fl[2].a0) / 2);
  /* m은 늘어난 판매에만 곱해지므로, 수수료율이 오르는 충격은 지금 판매분의 몫(−2.4%p × S)도 영업이익에서 뺀다 */
  const SHOCKS = [
    { id: "g", n: "새 계약이 멈춤", d: "판매 증가율 +10% → 0%", x: { g: -0.10 } },
    { id: "l", n: "손상 급증", d: "손상률 +1.0%p", x: { l: 0.01 } },
    { id: "c", n: "회수가 느려짐", d: "회수율 −2%p", x: { c: -0.02 } },
    { id: "E", n: "링깃 약세 유지", d: "영업이익 −330억", x: { E: -330 } },
    { id: "m", n: "판매 비용 경쟁", d: "판매수수료율 +2.4%p", x: { m: -0.024, E: -0.024 * BASE.S } },
    { id: "r", n: "금리 상승", d: "조달금리 +0.7%p", x: { r: 0.007 } }
  ];
  const PKG = { c: 0.35, defer: 0.30, sell: 5000 };
  function shocked(from, xs) { const o = Object.assign({}, BASE, from || {}); xs.forEach((x) => Object.keys(x).forEach((k) => { o[k] += x[k]; })); return o; }
  function stress(from) { const b = project(from)[2]; return SHOCKS.map((s) => { const r = project(shocked(from, [s.x]))[2]; return { id: s.id, n: s.n, d: s.d, ratio: r.ratio, de: r.debtEbitda, dr: r.ratio - b.ratio, dde: r.debtEbitda - b.debtEbitda }; }); }
  function together(from, ids) { return project(shocked(from, SHOCKS.filter((s) => ids.indexOf(s.id) >= 0).map((s) => s.x)))[2]; }
  /* 거꾸로 풀기: 권고 묶음에서 한 가지만 나빠질 때 3년 뒤 총차입금 ÷ EBITDA가 line에 닿는 크기(충격 크기의 배수) */
  function headroom(from, line) {
    return SHOCKS.map((s) => { const f = (t) => { const x = {}; Object.keys(s.x).forEach((k) => { x[k] = s.x[k] * t; }); return project(shocked(from, [x]))[2].debtEbitda - line; };
      let hi = 0.1; while (hi < 10 && f(hi) < 0) hi += 0.1; if (hi >= 10) return { id: s.id, n: s.n, t: null };
      let lo = hi - 0.1; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; } return { id: s.id, n: s.n, t: lo }; });
  }
  /* 3.0배에 닿는 가장 짧은 길(1차 신뢰도법, 하소퍼–린트 반복). u = 충격 크기를 1로 잡은 좌표 */
  function nearest(from, line, ids) {
    const V = SHOCKS.filter((s) => (ids || ["l", "c", "E", "m", "r"]).indexOf(s.id) >= 0), h = 1e-4;
    const G = (u) => project(shocked(from, V.map((s, i) => { const x = {}; Object.keys(s.x).forEach((k) => { x[k] = s.x[k] * u[i]; }); return x; })))[2].debtEbitda - line;
    let u = V.map(() => 0), g0 = null;
    for (let it = 0; it < 40; it++) { const g = G(u), d = V.map((_, i) => { const w = u.slice(); w[i] += h; const z = u.slice(); z[i] -= h; return (G(w) - G(z)) / (2 * h); }), q = sum(d.map((x) => x * x)), k = (sum(d.map((x, i) => x * u[i])) - g) / q; if (!g0) g0 = d; u = d.map((x) => x * k); }
    const b = Math.sqrt(sum(u.map((x) => x * x)));
    return { ids: V.map((s) => s.id), n: V.map((s) => s.n), u: u, beta: b, w: u.map((x) => x * x / (b * b)), grad: g0, gap: G(u) };
  }
  /* 심사를 조여 판매 증가율이 g로 낮아질 때, 배율이 지금대로와 같아지려면 손상률이 얼마까지 내려가야 하나 */
  function screenLoss(g, key) { const T = project()[2][key], f = (l) => project({ g: g, l: l })[2][key] - T; let lo = 0, hi = 0.06; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; } return lo; }
  /* 채권 100원이 한 해 남기는 것: 새로 빌리는 금리로 다시 쟀을 때 */
  function carry(r, L) { const f = DATA.fl[2], a = (f.a0 + f.a1) / 2; return (f.I / a - (L == null ? f.L : L) / a - r * 0.8) * 100; }
  /* 남는 것이 0이 되는 조달금리. L = 한 해 손상(일회성을 뺀 값도 넣어 본다) */
  function breakEven(L) { return carry(0, L) / 80; }

  /* ---------- 금리 인상기의 체력(2026-12-30) ----------
     억원, 연결, 2026년 9월 말(청호나이스만 2025년 말·2025년, 일반기업회계기준). 접수번호는 화면 #s-src.
     cash 현금 + 단기금융상품, debt 총차입금(리스부채 제외), due1 1년 안에 갚을 차입금, op 최근 12개월 영업이익,
     intr 한 해 이자비용(코웨이·쿠쿠 1~9월 ÷ 0.75, SK 최근 12개월, LG는 최근 12개월 이자 지급액), ocf·capex 최근 12개월,
     get1 1년 안에 고객에게 받을 렌탈료(할인 전), rec [기말, 기초] 금융리스채권(현재가치), fin·bad 고객에게 받은 이자와 못 받는 돈 비용, w 그 기간(해) */
  const RIVALS = [
    { id: "cw", n: "코웨이", cash: 2272.3, debt: 28267, due1: 11730, op: 9467, intr: 992.8, ocf: -1761, capex: 1893.0, get1: 18071 },
    { id: "sk", n: "SK인텔릭스", cash: 170.5, debt: 8700.5, due1: 4014.7, op: 340.7, intr: 341.5, ocf: -121.3, capex: 498.2, get1: 3377.0, rec: [10314.2, 9683.6], fin: 322.6, bad: 97.8, w: 0.75, debt0: 8394.4, int9: 255.5 },
    { id: "ck", n: "쿠쿠홈시스", cash: 742.5, debt: 280.4, due1: 280.4, op: 1808.8, intr: 30.1, ocf: 2.3, capex: 94.6, get1: 4649.9, rec: [13353.1, 12303.4], fin: 540.3, bad: 286.4, w: 0.75 },
    { id: "ch", n: "청호나이스", cash: 490.7, debt: 0, due1: 0, op: 448.5, intr: 1.2, ocf: 183.0, capex: 27.4, get1: 1564.9, rec: [4206.9, 3707.2], fin: 216.5, bad: 28.9, w: 1 },
    { id: "lg", n: "LG전자", cash: 82593, debt: 118255.7, due1: 31356.9, op: 39256.7, intr: 6072.8, ocf: 47835.2, capex: 27412.5, get1: null }
  ];
  /* past = [해, 연말 기준금리 %, 코웨이가 낸 이자], hike = 회사별 [2021, 2023] 매출·영업이익·낸 이자 */
  const RATES = {
    now: LAST3 / 100,
    past: [[2021, 1.00, 160.2], [2022, 3.25, 206.1], [2023, 3.50, 485.3], [2024, 3.00, 617.5], [2025, 2.50, 732.6]],
    hike: { cw: { rev: [36643, 39665], op: [6402, 7313], intr: [160.2, 485.3] }, sk: { rev: [8240.7, 8534.9], op: [786.8, 782.7], intr: [102.6, 322.7] }, ck: { rev: [8442.8, 9545.5], op: [1641.2, 1587.1], intr: [4.1, 23.6] } },
    skBonds: [[1100, 3.26, "2027.2"], [1000, 4.21, "2027.3"], [550, 3.09, "2027.10"], [900, 3.36, "2028.2"], [800, 3.78, "2028.3"], [1450, 3.21, "2028.10"], [1000, 3.98, "2029.3"]],
    skAcc: 234.4, chHolding: 7800, termYears: 6
  };
  const rival = (id) => RIVALS.find((r) => r.id === id);
  /* 버틸 체력. dr = 모든 빚에 다 옮겨 붙었을 때의 금리 상승폭, need = 1년 동안 새로 빌리거나 다시 빌려야 하는 돈(배당 전) */
  function stamina(dr) {
    return RIVALS.map((r) => { const add = r.debt * dr, need = r.due1 + r.capex - r.ocf - r.cash; return { id: r.id, n: r.n, cashPer: r.due1 ? r.cash / r.due1 * 100 : null, getPer: r.due1 && r.get1 ? r.get1 / r.due1 : null, cover: r.op / r.intr, coverUp: r.op / (r.intr + add), add: add, bite: add / r.op * 100, need: need, needOp: need / r.op }; });
  }
  /* 회사별 본전 금리: 받는 이자율 y, 못 받는 비율 l, 본전 = (y − l) ÷ 0.8 */
  function breakEvens() {
    const f = DATA.fl[2], a = (f.a0 + f.a1) / 2, out = [{ id: "cw", n: "코웨이", y: f.I / a, l: f.L / a }];
    RIVALS.filter((r) => r.rec).forEach((r) => { const b = (r.rec[0] + r.rec[1]) / 2 * r.w; out.push({ id: r.id, n: r.n, y: r.fin / b, l: r.bad / b }); });
    return out.map((o) => Object.assign(o, { be: (o.y - o.l) / 0.8 }));
  }
  function skPaid() { const r = rival("sk"); return r.int9 / 0.75 / ((r.debt + r.debt0) / 2); }
  /* t년 뒤 한 해 이자: 만기가 온 회사채와 회사채가 아닌 빚은 모두 새 금리 rn. rate = 지금 빚에 붙는 금리 몫, vol = 늘어난 빚의 몫 */
  function interestPath(rn, from) {
    const B = DATA.bonds, D0 = DATA.ltm.debt, now = paidRate() * D0;
    return project(from).map((q) => { const old = B.filter((b) => b[2] > 2026 + q.t), v = sum(old.map((b) => b[0])), same = sum(old.map((b) => b[0] * b[1] / 100)) + (D0 - v) * rn, D = q.nd + BASE.cash, tot = same + (D - D0) * rn; return { t: q.t, debt: D, now: now, rate: same - now, vol: tot - same, tot: tot, op: q.op, cover: q.op / tot }; });
  }
  /* 조달금리가 dr 오를 때 새 계약 한 대의 요금(부가세 포함, 월)을 얼마 올리면 메워지나: 받을 돈의 80%를 빌려서 댄다고 본다 */
  function feeFor(dr) { const u = unit(), T = u.rows.length - 1; return sum(u.rows.slice(0, T).map((r) => r.bal)) / 12 * 0.8 * dr / T * 1.1; }
  /* 옮겨 오는 계정 k만 대의 값: 첫날 나가는 현금, 첫날 장부 이익(억원) */
  function prize(k) { const u = unit(); return { cash: (u.cost + u.comm) * k / 1e4, op: u.day1 * k / 1e4 }; }

  /* ---------- 이자까지 낸 뒤의 현금(2026-12-31) ---------- */
  /* 최근 12개월 = 2025년 − 2025년 1~9월 + 2026년 1~9월. left = 이자·설비투자·리스·환원까지 내고 남은 돈(음수면 빌려서 메운 돈) */
  function cashAfter() {
    const C = DATA.cf, L = {}; Object.keys(C["2025"]).forEach((k) => { L[k] = C["2025"][k] - C["9M25"][k] + C["9M26"][k]; });
    L.op = DATA.ltm.op; L.ocf = -1761;   /* 화면 전체에서 쓰는 반올림 값에 맞춘다(소수점까지 더하면 9,466.1과 −1,760.3) */
    return [["2023년", C["2023"]], ["2024년", C["2024"]], ["2025년", C["2025"]], ["최근 12개월", L]].map((r) => { const c = r[1], own = c.ocf - c.int, inv = own - c.capex - c.lease; return Object.assign({ l: r[0] }, c, { own: own, inv: inv, ret: c.div + c.buy, left: inv - c.div - c.buy }); });
  }
  /* 이자를 만기마다 새 금리로 바꿔 넣은 3년 현금. 한 해 이자 = 연초와 연말의 이자율로 잰 이자의 평균. project()의 이자율을 그 값에 맞춰 되풀이한다 */
  function cashPath(opt, rn) {
    const o = Object.assign({}, BASE, opt || {}), B = DATA.bonds, D0 = DATA.ltm.debt, r0 = paidRate(), rate = rn == null ? LAST3 / 100 : rn;
    const run = (D, t) => { const old = B.filter((b) => b[2] > 2026 + t), v = sum(old.map((b) => b[0])); return sum(old.map((b) => b[0] * b[1] / 100)) + (D - v) * rate; };
    let r = [0.04, 0.04, 0.04], p;
    for (let k = 0; k < 60; k++) {
      p = project(Object.assign({}, o, { r: r }));
      let was = r0 * D0; r = p.map((q) => { const now = run(q.nd + o.cash, q.t), it = (was + now) / 2; was = now; return it / ((q.nd0 + q.nd) / 2); });
    }
    return p.map((q) => ({ t: q.t, op: q.op, grow: q.grow, sold: q.soldCash, freed: q.freed, other: q.other, tax: q.tax, fcf: q.fcf, int: q.int, ret: q.ret, own: q.fcf - q.int, need: q.nd - q.nd0, nd: q.nd, ratio: q.ratio, debtEbitda: q.debtEbitda, r: r[q.t - 1] }));
  }
  /* 3년째에 key(own = 이자까지 낸 현금, need = 늘어나는 빚)가 0이 되는 판매 증가율. 없으면 null */
  function selfGrowth(key, opt, rn) {
    const f = (g) => { const v = cashPath(Object.assign({}, opt || {}, { g: g }), rn)[2][key]; return key === "need" ? -v : v; };
    let lo = -0.4, hi = 0.4; if (f(lo) < 0 || f(hi) > 0) return null;
    for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; } return (lo + hi) / 2;
  }
  /* 해외 법인 자산 100원을 누가 댔나: 자기 돈, 현지 은행, 본사 외상, 나머지(미지급금·리스 등) */
  function fundMix() {
    return DATA.subs.map((s) => { const l = DATA.loans.find((x) => x.n === s.n), h = DATA.hq.find((x) => x[0] === s.n), b = l ? l.v[1] : 0; return { n: s.n, a: s.a, eq: s.eq, bank: b, hq: h[2], etc: s.a - s.eq - b - h[2] }; });
  }
  function loanSum() { const L = DATA.loans, z = sum(L.map((l) => l.v[0] + l.usd0)), n = sum(L.map((l) => l.v[1])); return { from: z, to: n, usd0: sum(L.map((l) => l.usd0)), usd1: L[2].v[1], hq0: sum(DATA.hq.map((h) => h[1])), hq1: sum(DATA.hq.map((h) => h[2])) }; }
  /* 본사 외상 v를 링깃 대출로 바꿀 때: 한 해 더 내는 이자, 원/링깃이 m만큼 움직일 때 사라지는 손익의 흔들림 */
  function swapHq(v, m) { const rl = (DATA.klibor3 + DATA.scSpread) / 100; return { rate: rl, cost: v * (rl - LAST3 / 100), swing: v * m }; }
  /* 1~9월 늘어난 매출이 어디서 왔나: 말레이시아·태국은 현지 성장과 환율로 나눈다 */
  function growthParts() {
    const R = DATA.region, d = (k) => R[k][1] - R[k][0], my = local("my"), th = local("th"), S = DATA.subs, inc = (i) => S[i].rev - S[i].rev0, tot = sum(Object.keys(R).map(d));
    const a = [["국내", d("국내"), "home"], ["말레이시아, 현지 성장", inc(0) - my.nine.fxWon, "loc"], ["말레이시아, 환율", my.nine.fxWon, "fx"], ["태국, 현지 성장", inc(1) - th.nine.fxWon, "loc"], ["태국, 환율", th.nine.fxWon, "fx"], ["미국", d("미국"), "loc"]];
    return { total: tot, rows: a.concat([["그 밖의 나라", tot - sum(a.map((x) => x[1])), "loc"]]) };
  }
  /* 총이익률 변화를 구성(mix)과 각 줄의 이익률(rate)로 나눈다. 두 해 평균을 가중치로 써서 나머지가 없다 */
  function gmSplit() {
    const K = DATA.kind, T = [0, 1].map((i) => sum(K.map((k) => k.rev[i]))), g = (k, i) => 1 - k.cost[i] / k.rev[i], w = (k, i) => k.rev[i] / T[i], tot = [0, 1].map((i) => sum(K.map((k) => g(k, i) * w(k, i)))), av = (tot[0] + tot[1]) / 2;
    const rows = K.map((k) => ({ n: k.n, g: [g(k, 0), g(k, 1)], w: [w(k, 0), w(k, 1)], mix: (w(k, 1) - w(k, 0)) * ((g(k, 0) + g(k, 1)) / 2 - av), rate: (g(k, 1) - g(k, 0)) * (w(k, 0) + w(k, 1)) / 2 }));
    return { from: tot[0], to: tot[1], rows: rows, mix: sum(rows.map((r) => r.mix)), rate: sum(rows.map((r) => r.rate)) };
  }
  /* 국내 다섯 회사: 매출 100원당 영업이익과 이자까지 낸 현금 */
  /* ---------- 렌탈기간과 회수기간 ----------
     세 가지를 나눈다: 계약 기간(약정), 본전까지 걸리는 기간(회수기간), 지금 받을 돈이 들어오기까지 남은 기간 */
  /* 받을 돈의 평균 남은 기간(년, 금액 가중). 1년 이내는 0.5년, 1~5년은 해마다 ρ로 줄어든다고 보고, 5년 초과는 5.5년. lo·hi = 구간 안의 모양을 몰라도 성립하는 범위(해마다 받을 돈이 늘지 않는다고 볼 때의 위쪽, 모두 구간 앞쪽에 몰릴 때의 아래쪽) */
  function remain(g) {
    const rho = decay(g), G = sum(g); let mid = 0, y = g[0]; for (let t = 1; t <= 4; t++) { y *= rho; mid += y * (t + 0.5); }
    return { avg: (g[0] * 0.5 + mid + g[2] * 5.5) / G, lo: (g[0] * 0.5 + g[1] * 1 + g[2] * 5) / G, hi: (g[0] * 0.5 + g[1] * 3 + g[2] * 7) / G, one: g[0] / G, five: g[2] / G };
  }
  /* T년 계약만 팔았다면 기준 시점의 만기표 [1년 이내, 1~5년, 5년 초과]. 달마다 그해 금융리스 매출의 1/12씩 계약하고 정액으로 받으며 해마다 s만큼 떠난다.
     매출: 2023년부터 공시, 2020~2022년은 판매 대수 × 2023년 한 대당 매출, 2019년 이전은 어림(2018년 300, 2019년 400, 2017년 150천 대) */
  function vintageS() {
    const V = Object.assign({ 2017: 150, 2018: 300, 2019: 400 }, DATA.flUnits), per = 11712 / DATA.flUnits[2023], o = {};
    for (let y = 2017; y <= 2022; y++) o[y] = V[y] * per;
    o[2023] = 11712; o[2024] = 15076; o[2025] = 20302; o[2026] = DATA.term.S9 / 0.75; return o;
  }
  const TERMS = [5, 6, 7, 9];
  function bookOf(T, at, s, r) {
    const Sv = vintageS(), N = T * 12, rm = (r == null ? 0.059 : r) / 12, p = rm / (1 - Math.pow(1 + rm, -N)), b = [0, 0, 0], q = s == null ? 0.04 : s;
    for (let a = 0; a < N; a++) {
      const v = (Sv[Math.floor((at[0] * 12 + at[1] - 1 - a) / 12)] || 0) / 12 * p * Math.pow(1 - q, a / 12), m = N - a;
      b[0] += v * Math.min(m, 12); b[1] += v * Math.max(0, Math.min(m, 60) - 12); b[2] += v * Math.max(0, m - 60);
    }
    return b;
  }
  /* 5·6·7·9년 계약을 어떤 비율(첫날 매출 기준)로 섞어야 공시된 만기표의 비율이 나오나. 1년 이내와 5년 초과의 비중이 모두 tol 안에 드는 조합의 평균 계약 기간 범위 */
  function termFit(g, at, o) {
    const k = Object.assign({ tol: 0.01, s: 0.04, r: 0.059, st: 40 }, o || {}), G = sum(g), h = [g[0] / G, g[2] / G], M = TERMS.map((T) => bookOf(T, at, k.s, k.r));
    let lo = Infinity, hi = -Infinity, best = null, n = 0;
    for (let a = 0; a <= k.st; a++) for (let b = 0; b <= k.st - a; b++) for (let c = 0; c <= k.st - a - b; c++) {
      const w = [a, b, c, k.st - a - b - c].map((x) => x / k.st), z = [0, 1, 2].map((j) => w[0] * M[0][j] + w[1] * M[1][j] + w[2] * M[2][j] + w[3] * M[3][j]), Z = z[0] + z[1] + z[2];
      const e = Math.max(Math.abs(z[0] / Z - h[0]), Math.abs(z[2] / Z - h[1])), m = 5 * w[0] + 6 * w[1] + 7 * w[2] + 9 * w[3];
      if (!best || e < best.e) best = { e: e, m: m, w: w, size: G / Z };
      if (e <= k.tol) { n++; if (m < lo) lo = m; if (m > hi) hi = m; }
    }
    return { lo: lo, hi: hi, mid: (lo + hi) / 2, best: best, n: n };
  }
  const ATS = [[2023, 12], [2024, 12], [2025, 12], [2026, 9]];
  let termMemo = null;
  function termPath() { return termMemo || (termMemo = DATA.lease.map((l, i) => Object.assign({ p: l.p, rem: remain(l.g) }, termFit(l.g, ATS[i])))); }
  /* 회사 전체의 본전: 한 대에 먼저 쓴 돈 ÷ 한 계정이 달마다 남기는 현금 */
  function groupPayback() {
    const t = DATA.term, per = DATA.fl[1].S / DATA.flUnits[2025] * 1e5, cr = t.comm9 / t.S9, out = per * (DATA.unitEx.cost + cr);
    const prod = (t.S9 - t.line9) / 9 / ((DATA.flAcc[2025] + DATA.group.fl) / 2) * 1e5, sv = t.svc9[0] / 9 / ((t.acc3[0] + t.acc3[1]) / 2) * 1e5, svc = sv * (1 - t.svc9[1] / t.svc9[0]);
    return { per: per, comm: cr, out: out, prod: prod, svcRev: sv, svc: svc, months: out / (prod + svc), prodOnly: out / prod };
  }
  /* 같은 제품을 약정만 바꿔 팔 때. 먼저 쓰는 돈과 달마다 드는 관리비는 6년 계약 한 대와 같다고 본다. half = 처음 몇 달을 반값으로 */
  function plan(fee, years, half) {
    const u = unit(), out = u.cost + u.comm, care = u.svc * DATA.unitEx.svcCost, N = years * 12, cf = []; for (let k = 1; k <= N; k++) cf.push(fee / 1.1 * (k <= (half || 0) ? 0.5 : 1) - care);
    let c = -out, pay = null; cf.forEach((v, k) => { c += v; if (pay == null && c >= 0) pay = k + 1; });
    let lo = 0, hi = 0.2; for (let j = 0; j < 80; j++) { const m = (lo + hi) / 2; let v = -out; cf.forEach((x, k) => { v += x / Math.pow(1 + m, k + 1); }); if (v > 0) lo = m; else hi = m; }
    return { fee: fee, years: years, pay: pay, total: c, irr: Math.pow(1 + lo, 12) - 1, left: 1 - Math.pow(1 - DATA.acc.churn[2025] / 100, pay) };
  }
  /* 계정이 머무는 기간(년) = 평균 계정 ÷ 한 해에 떠난 계정 */
  function stay() { return accountBridge().map((r, i) => ({ y: r.y, v: (DATA.acc.end[i] + DATA.acc.end[i + 1]) / 2 / r.out })); }
  /* 새 계약의 평균 기간이 T0에서 T1년으로 길어질 때 3년 동안 덜 들어오는 현금(첫날 매출은 그대로). 해마다 판매 +g */
  function longer(T0, T1, r) {
    const rm = (r == null ? 0.059 : r) / 12, p = (T) => rm / (1 - Math.pow(1 + rm, -T * 12)), d = p(T0) - p(T1); let v = 0, Sx = BASE.S;
    for (let y = 1; y <= 3; y++) { Sx *= 1 + BASE.g; for (let m = 1; m <= 12; m++) v += Sx / 12 * d * ((3 - y) * 12 + 12 - m + 0.5); } const q = project()[2];
    return { cash: v, ratio: (q.nd + v) / q.op, from: q.ratio, pay0: p(T0), pay1: p(T1) };
  }
  /* 만기표대로면 1년 안에 들어올 돈(기초 계약분 + 그해 새 계약분)과 실제로 들어온 돈 */
  function dueVsPaid(T) {
    const rm = 0.059 / 12, p = rm / (1 - Math.pow(1 + rm, -T * 12)); return DATA.fl.map((f) => { const fresh = f.S / 12 * p * 66, got = f.S - f.line; return { p: f.p, due: f.due1, fresh: fresh, got: got, r: got / (f.due1 + fresh) }; });
  }
  function fivePer() { return DATA.five.map((s) => ({ n: s.n, s: s.s, gm: 1 - s.cogs / s.rev, sga: s.sga / s.rev, op: s.op / s.rev, own: (s.ocf - (s.out ? s.int : 0)) / s.rev, g: s.rev / s.rev0 - 1 })); }

  /* 중국: 점유율 sh와 렌탈 비중 rent를 넣으면 한 해 매출, 회사 전체와의 비교, 렌탈로 먼저 나가는 돈. 먼저 나가는 비율은 렌탈 한 대 모형과 같다(원가 + 수수료) */
  function china(sh, rent) {
    const H = DATA.china, n = DATA.rev.length, ltm = DATA.rev[n - 1] - DATA.m9.prev.rev + DATA.m9.cur.rev, peak = Math.max.apply(null, H.y.map((r) => r[1])), rows = H.mkt.map((m) => ({ n: m.n, s: m.s, all: m.v * m.k * H.won, v: m.v * m.k * H.won * sh })), tot = sum(rows.map((r) => r.v)), u = unit({}), first = (u.cost + u.comm) / u.pv;
    return { rows: rows, tot: tot, ltm: ltm, part: tot / ltm, peak: peak, peakPart: peak / ltm, first: first, out: tot * rent * first, lost: -sum(H.y.slice(1).map((r) => r[2])), rest: H.y.filter((r) => r[3] != null).map((r) => [r[0], r[1] - r[3], r[3] / r[1]]) };
  }

  return { remain: remain, bookOf: bookOf, termFit: termFit, termPath: termPath, groupPayback: groupPayback, plan: plan, stay: stay, longer: longer, dueVsPaid: dueVsPaid, china: china, cashAfter: cashAfter, cashPath: cashPath, selfGrowth: selfGrowth, fundMix: fundMix, loanSum: loanSum, swapHq: swapHq, growthParts: growthParts, gmSplit: gmSplit, fivePer: fivePer,
    local: local, twoFirms: twoFirms, SHOCKS: SHOCKS, PKG: PKG, stress: stress, together: together, headroom: headroom, nearest: nearest, screenLoss: screenLoss, carry: carry, breakEven: breakEven, fxHit: fxHit, lossHit: lossHit, shocked: shocked,
    RIVALS: RIVALS, RATES: RATES, stamina: stamina, breakEvens: breakEvens, skPaid: skPaid, interestPath: interestPath, feeFor: feeFor, prize: prize,
    ladder: ladder, paidRate: paidRate, rollover: rollover, withStreet: withStreet, hqMonths: hqMonths,
    DATA: DATA, BASE: BASE, LEVERS: LEVERS, project: project, steady: steady, collection: collection, collectionTheory: collectionTheory, robust: robust, backtest: backtest, unit: unit, leverage: leverage,
    accountBridge: accountBridge, cohortMaturity: cohortMaturity, wave: wave, flExit: flExit, implicitRate: implicitRate, decay: decay, opmBridge: opmBridge, levers: levers, rerent: rerent };
});
