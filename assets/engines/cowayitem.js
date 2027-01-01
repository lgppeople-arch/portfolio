/* 코웨이 제품별 분석과 로봇렌탈(tools/coway.html #s-item·#s-robot). 2027-01-01 정리.
   list 판매몰(코웨이 인증 대리점)에 구매가와 월 요금이 함께 나온 제품 [구매가 만원, 월 요금 원]. 할인·제휴카드 전 요금이고 목록의 첫 화면에 나온 제품만이다.
   가격이 바뀌면 list를, 분기보고서가 나오면 CowayEngine.DATA.prod와 mat을 바꾼다. 로봇 판매 대수가 공시되면 cases의 첫 줄을 그 값으로 바꾼다 */
(function (root, f) { if (typeof module === "object" && module.exports) module.exports = f(require("./coway.js")); else root.CowayItem = f(root.CowayEngine); })(typeof self !== "undefined" ? self : this, function (W) {
  "use strict";
  const DATA = {
    list: {
      "정수기": [[315, 58900], [114, 29900], [126, 31900], [309, 56400], [131, 32900], [119, 30900], [331, 64900], [170, 42000], [72.5, 17900], [277, 53900], [229, 46900]],
      "공기청정기": [[131, 37400], [111, 35400], [122, 27900]],
      "비데": [[85, 23900], [85, 21900], [77, 19900], [80, 21400], [76, 18400], [100, 28400], [109, 31400], [87, 23400], [85, 22900], [85, 25900], [99, 28900], [81, 22900]],
      "침대": [[718, 105120], [670, 89820], [550, 77900], [550, 79900], [490, 72900], [490, 70900], [600, 101900], [500, 86900], [600, 99900], [500, 84900], [750, 122900], [750, 120900]],
      "안마의자": [[355, 67900], [315, 66900], [292.5, 64900], [215.1, 44900], [215.1, 44900], [247.5, 53900], [540, 109000]],
      "에어컨": [[108, 29900], [108, 27900], [95, 26900], [95, 24900], [99, 27900], [99, 21900], [99, 25900], [75, 19900]],
      "음식물처리기": [[109, 31900], [139, 38900], [179, 45900], [79, 24900], [67, 22900]]
    },
    /* 매트리스 일시불 평균 단가(만원): 2024년, 2025년, 2026년 1~9월. 생산 대수는 공시에 없음. 침대 매출(억원) 2022·2025, 비렉스테크 3분기 매출·영업이익 [2025, 2026] */
    mat: [128.0, 134.3, 109.4], bed: { 2022: 2359, 2025: 3654 }, tech: { rev: [401, 510], op: [29, 40] },
    /* 보행보조 로봇: 월 요금(부가세 포함, 원), 개월, 같은 협력사가 직접 파는 WIM S의 2025년 발표 가격(만원) */
    robot: { fee: 57900, term: 60, rate: 0.059, comm: 0.31, retail: 279, domAcc: 7936, old: 11125, care: 160 },
    /* 한 해 몇 대면 얼마가 되나(천 대) */
    cases: [["협력사가 3년 동안 판 만큼", 3], ["중국 소비자용이 2025년에 팔린 만큼", 19], ["회사 매출의 5%", null]],
    /* 전 세계 상업용 서비스 로봇 2025년(IDC): 만 대, 억 달러, 중국이 차지하는 대수 비중 */
    idc: { all: 15.5, deliv: 8.4, clean: 5.8, usd: [13.7, 3.8, 7.6], cn: 0.38 },
    /* 중국 로봇렌탈: 시장(억위안, 아이미디어), 대여 플랫폼 칭톈주의 주문 구성(%) [1분기 기사, 6월 기사], 사람 모양 로봇의 하루 대여료(위안) */
    cn: { mkt: { 2025: 10, 2026: 100 }, mix: [["공연·오락", 27], ["상업 홍보", 25], ["안내·서비스", 24], ["교육·관광", 14], ["가벼운 공장 일", 10]], day: [["2025년 초", 10000, 20000], ["2026년 봄", 3000, 5000], ["2026년 말", 1000, 2000]], ship: { 2025: 1.44, 2026: 6.25 } },
    /* 관광지 착용 로봇 대여: 한 번 요금·기기값(위안), 대여소 수, 2025년 중국 출하(만 대)와 시장(억위안) */
    exo: { once: 80, price: 6980, ship: 2.6, use: 1.9, mkt: 16 }
  };
  const sum = (a) => a.reduce((s, x) => s + x, 0), med = (a) => { const b = a.slice().sort((x, y) => x - y), n = b.length; return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; };
  const LTM = W.DATA.rev[W.DATA.rev.length - 1] - W.DATA.m9.prev.rev + W.DATA.m9.cur.rev;
  /* 제품마다 구매가가 월 요금의 몇 달 치인가(중간값, 가장 짧은 것, 가장 긴 것) */
  function months() { return Object.keys(DATA.list).map((n) => { const m = DATA.list[n].map((r) => r[0] * 1e4 / r[1]); return { n: n, k: m.length, mid: med(m), lo: Math.min.apply(null, m), hi: Math.max.apply(null, m), fee: med(DATA.list[n].map((r) => r[1])), buy: med(DATA.list[n].map((r) => r[0])) }; }); }
  /* 1~9월 생산을 한 해로 늘린 속도와 평균 단가의 변화, 남은 생산 능력(대) */
  function pace() {
    const r = W.DATA.prod.filter((p) => p.p).map((p) => ({ n: p.n, q: p.q[2] / 0.75 / p.q[1] - 1, p: p.p[2] / p.p[1] - 1, use: p.use, room: p.q[2] / (p.use / 100) - p.q[2] }));
    return r.concat([{ n: "침대(매트리스)", q: null, p: DATA.mat[2] / DATA.mat[1] - 1, use: null, room: null }]);
  }
  /* 로봇 한 대: 첫날 매출(월 요금 전부가 제품 몫, 자가관리), 사 오는 값 buy(만원, 부가세 제외) → 첫날 나가는 돈, 본전 개월, 60개월 뒤 남는 돈, 36개월째에 계약이 끝나 기계를 못 쓰게 될 때 */
  function one(buy, comm) {
    const R = DATA.robot, m = R.fee / 1.1 / 1e4, i = R.rate / 12, pv = m * (1 - Math.pow(1 + i, -R.term)) / i, c = (comm == null ? R.comm : comm) * pv, out = buy + c;
    return { m: m, pv: pv, comm: c, out: out, back: Math.ceil(out / m), left: m * R.term - out, at36: m * 36 - out };
  }
  /* 한 해 n천 대를 새로 빌려주면: 첫해 매출(억원), 회사 매출에서 차지하는 비중, 먼저 나가는 돈(억원), 국내 렌탈 계정 가운데 몫 */
  function scale(n, buy) { const u = one(buy), rev = n * u.pv / 10; return { rev: rev, part: rev / LTM, out: n * u.out / 10, acc: n / DATA.robot.domAcc, old: n / DATA.robot.old }; }
  function need(part) { return part * LTM * 10 / one(0).pv; }
  function cases() { return DATA.cases.map((c) => { const n = c[1] == null ? need(0.05) : c[1]; return Object.assign({ l: c[0], n: n }, scale(n, 0)); }); }
  /* 60개월 요금을 구매가로 나눈 값과, 구매가를 빌린 것으로 볼 때의 연 이자율 */
  function versus() { const R = DATA.robot, tot = R.fee * R.term / 1e4, f = (r) => R.fee / 1e4 * (1 - Math.pow(1 + r / 12, -R.term)) / (r / 12) - R.retail; let lo = 1e-6, hi = 0.5; for (let k = 0; k < 80; k++) { const x = (lo + hi) / 2; if (f(x) > 0) lo = x; else hi = x; } return { tot: tot, ratio: tot / R.retail, rate: (lo + hi) / 2, year: R.fee * 12 / 1e4 }; }
  /* 중국: 배달 로봇을 중국 비중대로 나눈 시장(억 달러), 대여 플랫폼의 공연+홍보 몫, 관광지 본전 일수. 100억위안이 되려면 사람 모양 로봇이 모두 대여용일 때 한 대가 며칠 일해야 하나 */
  function china(won) { const D = DATA, avg = D.cn.ship[2025] + D.cn.ship[2026] / 2; return { deliv: D.idc.deliv / D.idc.all, clean: D.idc.clean / D.idc.all, delivUsd: D.idc.usd[1] * D.idc.cn, show: D.cn.mix[0][1] + D.cn.mix[1][1], exoDays: D.exo.price / D.exo.once, days: D.cn.mkt[2026] * 1e4 / (avg * won), stock: avg }; }
  return { DATA: DATA, LTM: LTM, months: months, pace: pace, one: one, scale: scale, need: need, cases: cases, versus: versus, china: china };
});
