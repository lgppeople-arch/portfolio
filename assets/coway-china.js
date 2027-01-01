/* 코웨이 화면 3: 중국(#s-china). 중국 법인 매출과 본사 수수료, 점유율별 매출. 숫자는 CowayEngine.DATA.china와 china()에서 온다 */
(function () {
  "use strict";
  const F = window.Fin, C = window.CowayEngine, V = window.CowayViz;
  if (!F || !C || !V || !document.getElementById("f-china")) return;
  const $ = F.$, S = F.svgEl, T = F.svgText, n0 = V.n0, D = C.DATA.china, st = { s: 1, r: 50 };

  function drawYears() {
    const nar = ($("f-china").querySelector(".plot-host").clientWidth || 700) < 560, H = 300, pad = { l: 40, r: 6, t: 24, b: 34 }, fr = V.frame("f-china", H, "코웨이 중국 법인의 연도별 매출", pad, 0, 180, (v) => n0(v), 5), bw = (fr.W - pad.l - pad.r) / D.y.length, w = Math.min(44, bw * 0.66);
    D.y.forEach((r, i) => {
      const x = pad.l + bw * (i + 0.5) - w / 2, fee = r[3] || 0, rect = (a, b, c) => { if (b > a) S("rect", { x: x, y: fr.Y(b), width: w, height: Math.max(0.8, fr.Y(a) - fr.Y(b)), rx: 2, style: "fill: var(--" + c + ")" }, fr.svg); };
      rect(0, fee, "mark-muted"); rect(fee, r[1], "accent");
      T(fr.svg, x + w / 2, fr.Y(r[1]) - 7, n0(r[1]), { "text-anchor": "middle", style: V.HALO + "fill: var(--ink); font-weight: 700; font-size: " + (nar ? 12 : 14) + "px" });
      const last = i === D.y.length - 1; if (!nar || i % 2 === 0) T(fr.svg, x + w / 2, H - 12, nar ? "’" + r[0].slice(2, 4) : last ? "2026.1~9" : r[0], { "text-anchor": "middle" });
      V.hit(fr, pad.l + bw * i, bw, H - pad.b, () => ({ title: last ? "2026년 1~9월" : r[0] + "년", rows: [["매출", F.num(r[1], 1) + "억"], ["순손익", V.minus(r[2], 1) + "억"]].concat(r[3] == null ? [] : [["본사가 낸 수수료", F.num(r[3], 1) + "억"], ["매출 − 수수료", F.num(r[1] - r[3], 1) + "억"]]) }));
    });
  }
  function drawMarket() {
    const c = C.china(st.s / 100, st.r / 100), y25 = D.y[D.y.length - 2][1], top = Math.max(c.peak, c.rows[0].v) * 1.02;
    const bar = (n, s, v, k, tip) => ({ n: n, s: s, v: v, c: "var(--" + k + ")", t: n0(v) + "억", tip: { title: n, rows: tip } });
    V.hbars("f-cnmkt", "중국 점유율별 한 해 매출", [bar("중국 법인 2025년", "실제", y25, "mark-muted", [["매출", n0(y25) + "억"]]), bar("중국 법인 2014년", "실제, 가장 많았던 해", c.peak, "mark-muted", [["매출", n0(c.peak) + "억"]])].concat(c.rows.map((r) => bar(r.n, r.s, r.v, "accent", [["시장 크기", V.jo(r.all)], ["점유율", st.s.toFixed(1) + "%"], ["매출", n0(r.v) + "억"]]))), { x0: 0, x1: top, l: 190, r: 90, rh: 44 });
    $("cn-read").innerHTML = [[n0(c.tot) + "억", "세 시장을 더한 한 해 매출"], [(c.part * 100).toFixed(1) + "%", "최근 12개월 회사 매출과 비교하면"], [n0(c.out) + "억", "렌탈로 판 만큼 먼저 나가는 돈"]].map((q) => "<div><b>" + q[0] + "</b><span>" + q[1] + "</span></div>").join("");
    $("v-cs").textContent = st.s.toFixed(1) + "%"; $("v-cr").textContent = st.r + "%";
  }
  $("i-cs").addEventListener("input", (e) => { st.s = +e.target.value; drawMarket(); });
  $("i-cr").addEventListener("input", (e) => { st.r = +e.target.value; drawMarket(); });
  function all() { drawYears(); drawMarket(); }
  all(); F.onRedraw(all);
})();
