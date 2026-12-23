/* 모음 페이지: 노선도에서 읽는 경로를 골라 따라가고, 역에 올리면 그 페이지의 그래프를 보여 준다 */
(function () {
  "use strict";
  var map = document.getElementById("mt-map"), metro = document.getElementById("map"), NS = "http://www.w3.org/2000/svg"; if (!map) return;
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var tabs = $$(".trips a"), cards = $$(".pcard"), wide = matchMedia("(min-width: 901px)"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  var svg = document.createElementNS(NS, "svg"), halo = document.createElementNS(NS, "path"), trip = document.createElementNS(NS, "path"), cur = "";
  svg.setAttribute("class", "mt-svg"); svg.setAttribute("aria-hidden", "true"); halo.setAttribute("class", "halo"); trip.setAttribute("class", "trip"); svg.appendChild(halo); svg.appendChild(trip); map.appendChild(svg);
  metro.classList.add("js-trip");
  var station = {}; $$(".mline li").forEach(function (li) { station[li.dataset.p] = li; });
  var stops = function (id) { return $$("#path-" + id + " li a").map(function (a) { return station[a.getAttribute("href")]; }).filter(Boolean); };

  /* 노선도처럼 간다: 노선을 따라 타고 가다가, 글자를 가장 덜 가리는 역 사이에서 갈아탄다. 모서리는 둥글게 */
  function route(ls) {
    var m = map.getBoundingClientRect(), box = function (n) { var r = n.getBoundingClientRect(); return [r.left - m.left, r.top - m.top, r.right - m.left, r.bottom - m.top]; };
    var text = $$(".mline em, .mline li span", map).map(box), used = [], ol = box(map.querySelector(".mline ol")), cols = getComputedStyle(map.querySelector(".mline ol")).gridTemplateColumns.split(" ").length, step = (ol[2] - ol[0]) / cols, P = [];
    var pt = ls.map(function (li) { var r = box(li.querySelector("i")); return [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; });
    pt.forEach(function (p, i) {
      var q = pt[i - 1];
      if (i && Math.abs(p[1] - q[1]) > 2) {
        var lo = Math.min(p[1], q[1]), hi = Math.max(p[1], q[1]), best = null;
        for (var k = 1; k < cols; k++) for (var off = -6; off <= 6; off += 6) {
          var x = ol[0] + step * k + off, c = (Math.abs(x - p[0]) + Math.abs(x - q[0])) / step * 2 + Math.abs(off) * .05;
          text.forEach(function (t) { if (x > t[0] - 4 && x < t[2] + 4 && t[3] > lo && t[1] < hi) c += 6; });
          used.forEach(function (u) { if (Math.abs(u[0] - x) < 11 && u[2] > lo && u[1] < hi) c += 9; });
          if (!best || c < best[0]) best = [c, x];
        }
        used.push([best[1], lo, hi]); P.push([best[1], q[1]], [best[1], p[1]]);
      }
      P.push(p);
    });
    P = P.filter(function (p, i) { return !i || Math.abs(p[0] - P[i - 1][0]) + Math.abs(p[1] - P[i - 1][1]) > 1; });
    return P.map(function (p, i) {
      if (!i || i === P.length - 1) return (i ? "L" : "M") + p[0] + " " + p[1];
      var a = P[i - 1], b = P[i + 1], la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), r = Math.min(16, la / 2, lb / 2);
      if (Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) < 1) return "L" + p[0] + " " + p[1];
      return "L" + (p[0] - (p[0] - a[0]) / la * r) + " " + (p[1] - (p[1] - a[1]) / la * r) + "Q" + p[0] + " " + p[1] + " " + (p[0] + (b[0] - p[0]) / lb * r) + " " + (p[1] + (b[1] - p[1]) / lb * r);
    }).join("");
  }
  function draw(anim) {
    var ls = stops(cur), d = wide.matches && ls.length ? route(ls) : ""; halo.setAttribute("d", d); trip.setAttribute("d", d); if (!d) return;
    if (anim && !calm.matches) { var L = trip.getTotalLength(); [halo, trip].forEach(function (p) { p.style.transition = "none"; p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.getBoundingClientRect(); p.style.transition = "stroke-dashoffset 1s cubic-bezier(.4,0,.2,1)"; p.style.strokeDashoffset = 0; }); setTimeout(function () { [halo, trip].forEach(function (p) { p.style.strokeDasharray = "none"; }); }, 1100); }
  }
  function pick(id, anim) {
    cur = id; map.classList.add("has-trip");
    tabs.forEach(function (t) { t.setAttribute("aria-current", t.dataset.trip === id ? "true" : "false"); }); cards.forEach(function (c) { c.classList.toggle("sel", c.id === "path-" + id); });
    $$(".mline li").forEach(function (li) { li.classList.remove("on"); li.querySelector("i").textContent = ""; });
    stops(id).forEach(function (li, i) { li.classList.add("on"); li.querySelector("i").textContent = i + 1; }); draw(anim);
  }
  tabs.forEach(function (t) { t.addEventListener("click", function (e) { e.preventDefault(); pick(t.dataset.trip, true); history.replaceState(null, "", "#path-" + t.dataset.trip); t.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); }); });

  /* 역 미리보기 */
  var pop = document.createElement("div"), P = (window.SITE_INDEX || {}).pages || {}; pop.className = "mpop"; pop.setAttribute("aria-hidden", "true"); map.appendChild(pop);
  function show(li) {
    var p = P[li.dataset.p]; if (!p || !wide.matches) return; pop.textContent = "";
    var im = new Image(), d = document.createElement("div"), b = document.createElement("b"), t = document.createElement("p"); im.alt = ""; im.onerror = function () { im.remove(); }; im.src = "../assets/thumb/" + li.dataset.p.replace(".html", ".webp"); b.textContent = p.t; t.textContent = p.d; d.appendChild(b); d.appendChild(t); pop.appendChild(im); pop.appendChild(d);
    var m = map.getBoundingClientRect(), r = li.getBoundingClientRect(), up = r.top > innerHeight * .55; pop.style.left = Math.max(0, Math.min(m.width - 300, r.left + r.width / 2 - m.left - 150)) + "px"; pop.style.top = up ? "auto" : r.bottom - m.top + 8 + "px"; pop.style.bottom = up ? m.bottom - r.top + 24 + "px" : "auto"; pop.classList.add("on");
  }
  $$(".mline li a").forEach(function (a) { var li = a.parentNode; a.addEventListener("mouseenter", function () { show(li); }); a.addEventListener("focus", function () { if (a.matches(":focus-visible")) show(li); }); ["mouseleave", "blur"].forEach(function (e) { a.addEventListener(e, function () { pop.classList.remove("on"); }); }); });

  /* 휴대폰: 노선 이름을 누르면 역 목록이 열린다 */
  $$(".mline h3").forEach(function (h) { var l = h.parentNode; h.addEventListener("click", function (e) { if (wide.matches) return; e.preventDefault(); l.classList.toggle("open"); h.querySelector("a").setAttribute("aria-expanded", l.classList.contains("open")); }); });

  function fromHash(anim) { var m = location.hash.match(/^#(path|line)-(\w+)$/); if (!m) return false; if (m[1] === "line") { var l = document.getElementById("line-" + m[2]); if (l) l.classList.add("open"); return false; } if (!document.getElementById("path-" + m[2])) return false; pick(m[2], anim); if (wide.matches) metro.scrollIntoView({ block: "start" }); return true; }
  if (!fromHash(false)) pick("invest", false);
  window.addEventListener("hashchange", function () { fromHash(true); });
  var raf = 0; window.addEventListener("resize", function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { draw(false); }); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { draw(true); });
})();
