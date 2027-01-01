/* 코웨이 화면: 제품 하나씩(#s-item), 중국 로봇렌탈(#s-robocn), 로봇의 크기와 계산기(#s-robot). 숫자는 CowayItem에서 온다 */
(function () {
  "use strict";
  const F = window.Fin, X = window.CowayItem, V = window.CowayViz, C = window.CowayEngine;
  if (!F || !X || !V || !C || !document.getElementById("f-item")) return;
  const $ = F.$, D = X.DATA, n0 = V.n0, sg = V.sg, M = X.months(), P = X.pace(), R = D.robot, p1 = (v) => (v * 100).toFixed(1) + "%";
  const robo = R.retail * 1e4 / R.fee;

  function drawItem() {
    const rows = M.map((r) => ({ n: r.n, v: r.mid, t: Math.round(r.mid) + "개월", t2: Math.round(r.lo) + "~" + Math.round(r.hi), c: r.n === "침대" ? "var(--accent)" : "var(--mark-muted)", tip: { title: r.n + " " + r.k + "개 모델", rows: [["구매가 ÷ 월 요금(가운데 값)", r.mid.toFixed(1) + "개월"], ["월 요금의 가운데 값", n0(r.fee) + "원"], ["구매가의 가운데 값", n0(r.buy) + "만원"]] } }));
    rows.push({ n: "보행보조 로봇", v: robo, t: Math.round(robo) + "개월", t2: "협력사 제품 값 기준", c: "var(--input)", tip: { title: "보행보조 로봇", rows: [["월 요금", n0(R.fee) + "원"], ["협력사 제품의 발표 가격", R.retail + "만원"]] } });
    rows.sort((a, b) => a.v - b.v);
    V.hbars("f-item", "제품별 구매가는 월 요금의 몇 달 치인가", rows, { x0: 0, x1: 70, l: 130, r: 190, rn: 150, ticks: [0, 12, 24, 36, 48, 60], fx: (v) => v + "개월" });
  }
  function itemTable() {
    const won = (n) => { const r = M.find((m) => m.n === n); return n0(r.fee) + "원"; }, g = (v) => (v == null ? "–" : sg(v * 100) + "%"), q = (n) => P.find((r) => r.n.indexOf(n) === 0) || {};
    const role = [["정수기", "<b>지키는 중심.</b> 만기 고객이 다시 빌리는 비율"], ["공기청정기", "<b>해외로 키울 제품.</b> 생산 자리를 언제 늘리나"], ["비데", "<b>함께 권할 제품.</b> 정수기 고객이 비데도 쓰는 비율"], ["침대", "<b>성장의 중심, 현금은 부담.</b> 단가와 먼저 받는 돈"], ["안마의자", "<b>고르는 제품.</b> 매장 한 곳의 매출"], ["에어컨", "<b>해외부터.</b> 상품 재고와 설치 인력"], ["음식물처리기", "<b>작게 넓힐 제품.</b> 해약과 고장 비율"]];
    $("t-item").innerHTML = "<thead><tr><th>제품{{itPace}}</th><th>월 요금<br><small>가운데 값</small></th><th>생산 속도<br><small>2025년과 비교</small></th><th>평균 단가<br><small>2025년과 비교</small></th><th>공장 가동률</th><th>맡길 역할과 다음에 볼 숫자{{itRole}}</th></tr></thead><tbody>" +
      role.map((r) => { const k = q(r[0]); return "<tr><th scope=\"row\">" + r[0] + "</th><td>" + won(r[0]) + "</td><td>" + g(k.q) + "</td><td>" + (k.p < 0 ? "<b class=\"neg\">" + g(k.p) + "</b>" : g(k.p)) + "</td><td>" + (k.use == null ? "–" : k.use + "%") + "</td><td>" + r[1] + "</td></tr>"; }).join("") +
      "<tr><th scope=\"row\">보행보조 로봇</th><td>" + n0(R.fee) + "원</td><td>–</td><td>–</td><td>–</td><td><b>시험하는 제품.</b> <a href=\"#s-robot\">한 해 대수와 돌려준 비율</a></td></tr></tbody>";
  }

  function drawMix() {
    V.hbars("f-robomix", "칭톈주 주문의 쓰임새", D.cn.mix.map((r, i) => ({ n: r[0], v: r[1], t: r[1] + "%", c: i < 2 ? "var(--accent)" : "var(--mark-muted)", tip: { title: r[0], rows: [["주문에서 차지하는 비율", r[1] + "%"]] } })), { x0: 0, x1: 30, l: 130, r: 60 });
  }
  function drawRobo() {
    const B = C.DATA.berex, rows = X.cases().map((c) => ({ n: (c.n < 99 ? c.n : Math.round(c.n)) * 1000 >= 1e5 ? "한 해 10만 대" : c.n === 3 ? "한 해 3천 대" : "한 해 1만 9천 대", s: c.l, v: c.rev, t: n0(c.rev) + "억", t2: p1(c.part).replace("0.1%", "0.15%"), c: "var(--input)", tip: { title: c.l, rows: [["첫해 매출", n0(c.rev) + "억"], ["회사 매출에서", (c.part * 100).toFixed(2) + "%"], ["국내 렌탈 계정 100곳 중", (c.acc * 100).toFixed(2) + "곳"]] } }));
    [["침대", "2025년 국내", B.bed], ["비렉스 전체", "침대와 안마의자, 2025년", B.rev]].forEach((r) => rows.push({ n: r[0], s: r[1], v: r[2], t: n0(r[2]) + "억", c: "var(--mark-muted)", tip: { title: r[0], rows: [["2025년 매출", n0(r[2]) + "억"]] } }));
    V.hbars("f-robo", "로봇 대수별 첫해 매출과 침대 사업의 크기", rows, { x0: 0, x1: 7300, l: 210, r: 120, rn: 110, rh: 48 });
  }

  const SL = { b: 150, n: 19 };
  function calc() {
    const u = X.one(SL.b), s = X.scale(SL.n, SL.b), man = (n) => (n >= 10 ? Math.floor(n / 10) + "만" + (n % 10 ? " " + (n % 10) + "천" : "") : n + "천") + " 대";
    $("v-rbuy").textContent = SL.b + "만원"; $("v-rnum").textContent = man(SL.n);
    $("rb-read").innerHTML = [[u.back > R.term ? "계약 안에 안 됨" : u.back + "개월", "본전까지", "한 대에 먼저 나가는 돈 " + n0(u.out) + "만원"], [sg(u.at36) + "만원", "3년 만에 끝나면 한 대의 손익", "돌려받은 로봇을 다시 못 쓸 때"], [p1(s.part), "회사 매출에서 차지하는 비중", "첫해 매출 " + n0(s.rev) + "억"], [n0(s.out) + "억", "한 해에 먼저 나가는 돈", "사 오는 값과 판매수수료"]].map((c) => "<div><b>" + c[0] + "</b><span>" + c[1] + "<br><small>" + c[2] + "</small></span></div>").join("");
  }
  $("s-rbuy").addEventListener("input", (e) => { SL.b = +e.target.value; calc(); }); $("s-rnum").addEventListener("input", (e) => { SL.n = +e.target.value; calc(); });
  function draw() { drawItem(); drawMix(); drawRobo(); }
  itemTable(); calc(); draw(); F.onRedraw(draw);
})();
