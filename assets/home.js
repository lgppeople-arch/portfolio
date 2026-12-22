/* 홈: 첫 화면의 설비투자 판단(설비투자 분석 키트와 같은 엔진), 사례 탭, 경력 시간 축 */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); }, NS = "http://www.w3.org/2000/svg", E = window.CapexMcEngine;
  function mk(tag, a, p, text) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); if (text != null) e.textContent = text; if (p) p.appendChild(e); return e; }

  /* ---------- 1. 승인하시겠습니까 ---------- */
  function capex() {
    var svg = $("t-svg"), u = $("t-u"), a = $("t-a"), r = $("t-r"); if (!E || !svg) return;
    var f1 = function (v) { return (v < 0 ? "−" : "") + Math.abs(v).toFixed(1); };
    var param = function () { return Object.assign({}, E.P0, { util: +u.value, asp: +a.value, rate: +r.value }); };
    /* 손익분기: 손잡이와 같은 뜻의 가동률(3년차부터)만 움직여 NPV가 0이 되는 곳 */
    function breakEven(p) { var f = function (v) { return E.project(Object.assign({}, p, { util: v })).npv; }, lo = 1, hi = 100; if (f(hi) < 0) return null; if (f(lo) > 0) return 0; for (var i = 0; i < 40; i++) { var m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } return hi; }
    var base = E.project(E.P0).fcf;
    function draw() {
      var p = param(), x = E.project(p), irr = E.irr(x), be = breakEven(p), good = x.npv >= 0;
      $("t-u-v").textContent = u.value + "%"; $("t-a-v").textContent = a.value + "천원"; $("t-r-v").textContent = (+r.value) + "%";
      [u, a, r].forEach(function (n) { n.style.setProperty("--p", (n.value - n.min) / (n.max - n.min) * 100 + "%"); });
      $("t-npv").textContent = f1(x.npv); $("t-irr").textContent = irr == null ? "없음" : f1(irr * 100); $("try-capex").classList.toggle("bad", !good);
      $("t-v").textContent = good ? "승인해도 되는 숫자입니다. 다만 3년차부터의 가동률이 " + be.toFixed(1) + "% 아래로 내려가면 손해입니다." : be == null ? "이 단가로는 가동률이 100%여도 손해입니다. 승인하지 않는 편이 낫습니다." : "이 가정이면 손해입니다. 3년차부터의 가동률이 " + be.toFixed(1) + "%는 되어야 본전입니다.";
      /* 막대: 그해 잉여현금흐름, 선: 누적, 점선: 처음 가정의 누적 */
      var W = svg.clientWidth || 480, H = svg.clientHeight || 190, L = 4, R = 58, T = 14, B = 24, n = x.fcf.length, cw = (W - L - R) / n;
      var cum = function (f) { var s = 0; return f.map(function (v) { return s += v; }); }, c = cum(x.fcf), c0 = cum(base), lo = -330, hi = Math.max(260, Math.max.apply(0, c) * 1.05);
      var Y = function (v) { return T + (hi - v) / (hi - lo) * (H - T - B); }, X = function (i) { return L + cw * (i + .5); };
      svg.textContent = ""; svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      mk("line", { x1: L, x2: W - R, y1: Y(0), y2: Y(0), "class": "z" }, svg);
      x.fcf.forEach(function (v, i) { var y0 = Y(Math.max(v, 0)), h = Math.max(1.5, Math.abs(Y(v) - Y(0))); mk("rect", { x: X(i) - cw * .3, y: y0, width: cw * .6, height: h, rx: 2, "class": v < 0 ? "n" : "p" }, svg); if (i % 2 === 0) mk("text", { x: X(i), y: H - 6, "text-anchor": "middle" }, svg, i + "년"); });
      var line = function (d, cls) { mk("path", { d: d.map(function (v, i) { return (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1); }).join(""), "class": cls }, svg); };
      var moved = Math.abs(c[n - 1] - c0[n - 1]) > .5; if (moved) line(c0, "c0"); line(c, "c");
      mk("circle", { cx: X(n - 1), cy: Y(c[n - 1]), r: 4.5, "class": "d" }, svg);
      mk("text", { x: X(n - 1) + 10, y: Y(c[n - 1]) + 2, "class": "e" }, svg, "누적"); mk("text", { x: X(n - 1) + 10, y: Y(c[n - 1]) + 18, "class": "e" }, svg, Math.round(c[n - 1]) < 0 ? "−" + Math.abs(Math.round(c[n - 1])) : "+" + Math.round(c[n - 1]));
    }
    [u, a, r].forEach(function (n) { n.addEventListener("input", draw); });
    var raf = 0; window.addEventListener("resize", function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); }); draw();
  }

  /* ---------- 2. 사례 탭 ---------- */
  function cases() {
    var box = $("case-panels"), tabs = Array.prototype.slice.call(document.querySelectorAll(".ctabs button")); if (!box) return;
    box.classList.add("js");
    function pick(t, focus) { tabs.forEach(function (b) { var on = b === t; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; $(b.getAttribute("aria-controls")).classList.toggle("sel", on); }); if (focus) t.focus(); }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { pick(t); });
      t.addEventListener("keydown", function (e) { var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); } });
    });
    var byHash = function () { var t = tabs.filter(function (b) { return "#" + b.getAttribute("aria-controls") === location.hash; })[0]; if (t) { pick(t); $("cases").scrollIntoView(); } };
    pick(tabs[0]); byHash(); window.addEventListener("hashchange", byHash);
  }

  /* ---------- 3. 경력 시간 축: 2020년 6월 ~ 지금 ---------- */
  function career() {
    var c = $("cax"); if (!c) return; var now = new Date(), end = Math.max(2026.95, now.getFullYear() + (now.getMonth() + 1) / 12), a = 2020.42, m = 2024.92, pos = function (v) { return (v - a) / (end - a) * 100; };
    c.style.setProperty("--m", pos(m) + "%"); var ol = c.querySelector("ol");
    for (var y = 2021; pos(y) < 96; y++) { var li = document.createElement("li"); li.textContent = y; li.style.left = pos(y) + "%"; ol.appendChild(li); }
  }
  /* 휴대폰: 맡은 일은 제목만 먼저 보이고, 누르면 내용이 열린다 */
  function duties() {
    document.querySelectorAll(".duties").forEach(function (box) {
      box.classList.add("js-d");
      box.querySelectorAll(".duty").forEach(function (d, i) { var h = d.querySelector("h4"); d.classList.toggle("open", !i); h.addEventListener("click", function () { d.classList.toggle("open"); }); });
    });
  }
  capex(); cases(); career(); duties();
})();
