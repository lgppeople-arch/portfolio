/* 화면 틀 동작(2026-12-22). theme.js가 모든 페이지에서 불러온다. 계산은 하지 않고, 이미 그려진 화면을 쓰기 쉽게만 한다.
   1 찾기 창(/ 키, 휴대폰의 '메뉴')  2 접기: 영어 요약·계산 기준·Expert 분석  3 도구: 값 아래 손잡이, 처음 값과의 차이, 따라오는 결과 줄
   4 리포트: 핵심만 보기, 표의 합계 행만 보기, 휴대폰 목차 */
(function () {
  "use strict";
  if (window.UI) return;
  var UI = window.UI = {}, D = document, body = D.body;
  var IN_TOOLS = /\/tools\//.test(location.pathname), BASE = IN_TOOLS ? "" : "tools/";
  var ASSET = (D.currentScript ? D.currentScript.src : "").replace(/ui\.js(\?.*)?$/, "");
  var $$ = function (s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); };
  function el(tag, cls, text) { var e = D.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  /* ---------- 1. 찾기 창 ---------- */
  var dlg = null;
  function withIndex(fn) {
    if (window.SITE_INDEX) return fn(window.SITE_INDEX);
    var s = el("script"); s.src = ASSET + "site-index.js"; s.onload = function () { fn(window.SITE_INDEX); }; body.appendChild(s);
  }
  function openFinder() { withIndex(function (X) { if (!dlg) build(X); dlg.showModal(); dlg.q.value = ""; dlg.fill(""); if (matchMedia("(pointer: fine)").matches) dlg.q.focus(); }); }
  function build(X) {
    dlg = el("dialog", "finder"); dlg.setAttribute("aria-label", "페이지 찾기");
    var top = el("div", "fd-top"), q = dlg.q = el("input"), x = el("button", "", "닫기"), list = el("div", "fd-list");
    q.type = "search"; q.placeholder = "NPV, 환율, 지주사, 회귀…"; q.setAttribute("aria-label", "찾는 말"); x.type = "button";
    top.appendChild(q); top.appendChild(x); dlg.appendChild(top); dlg.appendChild(list); body.appendChild(dlg);
    var link = function (f, sub) { var p = X.pages[f], a = el("a", "", sub ? p.t : p.s); a.href = BASE + f; if (sub) a.appendChild(el("small", "", p.d)); return a; };
    dlg.fill = function (v) {
      list.textContent = ""; v = v.trim().toLowerCase(); list.classList.toggle("q", !!v);
      if (v) {
        var ws = v.split(/\s+/), hit = Object.keys(X.pages).map(function (f) {
          var p = X.pages[f], t = (p.t + " " + p.s).toLowerCase(), all = (t + " " + p.w + " " + p.d).toLowerCase();
          return ws.every(function (w) { return all.indexOf(w) >= 0; }) ? [f, ws.every(function (w) { return t.indexOf(w) >= 0; }) ? 0 : 1] : null;
        }).filter(Boolean).sort(function (a, b) { return a[1] - b[1]; });
        hit.forEach(function (h, i) { var a = link(h[0], true); if (!i) a.className = "sel"; list.appendChild(a); });
        if (!hit.length) list.appendChild(el("p", "fd-none", "맞는 페이지가 없습니다. 더 짧은 말로 찾아 보세요."));
        return;
      }
      X.roles.forEach(function (r) {
        var s = el("section", "r-" + r.id); s.appendChild(el("h2", "", r.name));
        r.groups.forEach(function (g) { s.appendChild(el("h3", "", g[0])); g[1].forEach(function (f) { s.appendChild(link(f)); }); });
        list.appendChild(s);
      });
      var s = el("section"); s.appendChild(el("h2", "", "안내"));
      [["../index.html", "홈"], ["index.html", "전체 모음"], ["roles.html", "직무별 역량 지도"], ["checks.html", "계산 검산"], ["../en.html", "English"]].forEach(function (p) {
        var a = el("a", "", p[1]); a.href = IN_TOOLS ? p[0] : p[0].indexOf("../") === 0 ? p[0].slice(3) : "tools/" + p[0]; s.appendChild(a); });
      list.appendChild(s);
    };
    q.addEventListener("input", function () { dlg.fill(q.value); });
    q.addEventListener("keydown", function (e) {
      var as = $$("a", list), i = as.findIndex(function (a) { return a.classList.contains("sel"); });
      if (e.key === "Enter" && as[i]) { location.href = as[i].href; }
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && as.length) { e.preventDefault(); if (as[i]) as[i].classList.remove("sel"); i = Math.max(0, Math.min(as.length - 1, i + (e.key === "ArrowDown" ? 1 : -1))); as[i].classList.add("sel"); as[i].scrollIntoView({ block: "nearest" }); }
    });
    x.addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  }
  D.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("[data-ui=find]"); if (a && window.HTMLDialogElement && !e.metaKey && !e.ctrlKey) { e.preventDefault(); openFinder(); } });
  D.addEventListener("keydown", function (e) {
    var t = e.target, typing = /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable;
    if ((e.key === "/" && !typing && !e.metaKey && !e.ctrlKey) || (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey))) { e.preventDefault(); openFinder(); }
  });

  /* ---------- 2. 접기. 안의 그림은 폭을 재서 그리므로 display:none 대신 높이만 0으로 둔다 ---------- */
  var fid = 0;
  function fold(box, nodes, html, open) {
    var b = el("div", "fold-b"), t = el("button", "fold-t"); t.type = "button"; t.innerHTML = html; b.id = "fold-" + (++fid); t.setAttribute("aria-controls", b.id);
    nodes[0].parentNode.insertBefore(b, nodes[0]); nodes.forEach(function (n) { b.appendChild(n); });
    b.parentNode.insertBefore(t, b); box.classList.add("fold");
    var set = box.setFold = function (o) { box.classList.toggle("open", o); t.setAttribute("aria-expanded", o ? "true" : "false"); };
    t.addEventListener("click", function () { set(!box.classList.contains("open")); }); set(!!open); return box;
  }
  UI.openAll = function () { $$(".fold").forEach(function (f) { f.setFold(true); }); $$(".fs-cut").forEach(function (t) { t.classList.remove("fs-cut"); }); if (UI.skim) UI.skim(false); };
  $$("aside.en-sum").forEach(function (a) { fold(a, Array.prototype.slice.call(a.childNodes), "English summary"); });
  $$(".toolpanel .method, .tool-body .method").forEach(function (m) { var h = m.querySelector("h4"), ns = Array.prototype.slice.call(m.children).filter(function (n) { return n !== h; }); if (!h || !ns.length) return; var n = m.querySelectorAll("li").length; h.remove(); fold(m, ns, h.innerHTML + (n ? ' <span class="muted">' + n + "가지</span>" : "")); });
  $$("section.expert").forEach(function (sec) {
    $$("h3", sec).filter(function (h) { return h.parentNode === sec; }).forEach(function (h) {
      var ns = [h], n = h.nextElementSibling; while (n && n.tagName !== "H3" && n.tagName !== "H2") { ns.push(n); n = n.nextElementSibling; }
      var w = el("div", "xfold"); sec.insertBefore(w, h); ns.forEach(function (k) { w.appendChild(k); });
      fold(w, ns, "<span>" + h.innerHTML + "</span>");
    });
  });
  function openTo(node) { for (var p = node; p && p !== body; p = p.parentElement) if (p.setFold) p.setFold(true); }
  function toHash() { var t = location.hash.length > 1 && D.getElementById(decodeURIComponent(location.hash.slice(1))); if (!t) return; var x = t.closest(".sk-x"), s = x && x.closest(".rpt-body > section"); if (s && s.skOpen && D.documentElement.classList.contains("skim")) s.skOpen(true); if (t.closest(".fold") || x) { openTo(t); t.scrollIntoView(); } }
  var OPEN_ALL = /[?&]open=all/.test(location.search);
  toHash(); window.addEventListener("hashchange", toHash);
  if (OPEN_ALL) UI.openAll();
  window.addEventListener("beforeprint", UI.openAll);

  /* ---------- 3. 도구 ---------- */
  function slider(inp) {
    var f = inp.closest(".field"); if (!f || f.classList.contains("sl") || inp.type !== "number" || inp.disabled || inp.value === "") return;
    var v0 = +inp.value, st = +inp.step || 1, span = Math.max(Math.abs(v0) * 0.5, st * 10), lo = v0 - span, hi = v0 + span;
    if (inp.min !== "") lo = Math.max(lo, +inp.min); if (inp.max !== "") hi = Math.min(hi, +inp.max);
    if (v0 >= 0 && lo < 0) lo = 0;
    var base = inp.min !== "" ? +inp.min : 0; lo = base + Math.ceil((lo - base) / st - 1e-9) * st; hi = base + Math.floor((hi - base) / st + 1e-9) * st;
    if (!(hi > lo)) return;
    var dec = (String(inp.step).split(".")[1] || "").length, w = el("div", "sl-w"), r = el("input");
    r.type = "range"; r.min = lo.toFixed(dec); r.max = hi.toFixed(dec); r.step = st; r.tabIndex = -1; r.setAttribute("aria-hidden", "true");
    w.style.setProperty("--b", (v0 - lo) / (hi - lo)); w.appendChild(r); f.appendChild(w); f.classList.add("sl");
    var paint = function () { var v = Math.max(lo, Math.min(hi, +inp.value || 0)); r.value = v; r.style.setProperty("--p", "calc(8px + (100% - 16px) * " + (v - lo) / (hi - lo) + ")"); w.classList.toggle("moved", Math.abs(+inp.value - v0) > st / 2); };
    r.addEventListener("input", function () { inp.value = (+r.value).toFixed(dec); inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new Event("change", { bubbles: true })); paint(); });
    inp.addEventListener("input", paint); paint(); f._paint = paint;
  }
  /* '41.7억원', '(12.3)', '▲ 5.2%' 같은 표시에서 숫자만 읽는다 */
  function num(t) { var m = t.replace(/[\s,]/g, "").match(/(\(|[-−△▼])?(\d+(?:\.\d+)?)/); return m ? (m[1] ? -1 : 1) * +m[2] : null; }
  function dec(t) { var m = t.replace(/,/g, "").match(/\d+\.(\d+)/); return m ? m[1].length : 0; }
  function kpis(box) {
    var ks = $$(".kpi", box).filter(function (k) { return k.querySelector(".v"); }); if (!ks.length) return null;
    var st = { box: box, ks: ks, base: null, touched: false };
    var read = st.read = function () { return ks.map(function (k) { return k.querySelector(".v").textContent.trim(); }); };
    st.paint = function () {
      var now = read(); if (!st.base || !st.touched) { if (now.some(function (t) { return num(t) !== null; })) st.base = now; }
      st.delta = now.map(function (t, i) { var a = st.base && num(st.base[i]), b = num(t); if (a == null || b == null || !st.touched) return ""; var d = b - a, n = Math.max(dec(t), dec(st.base[i])); return Math.abs(d) < Math.pow(10, -n) / 2 ? "" : (d > 0 ? "+" : "−") + Math.abs(d).toLocaleString("ko-KR", { minimumFractionDigits: n, maximumFractionDigits: n }); });
      ks.forEach(function (k, i) { k.querySelector(".v").classList.toggle("txt", now[i] !== "" && num(now[i]) === null); var e = k.querySelector(".dl"); if (!e) { if (!st.touched) return; e = el("div", "dl"); k.appendChild(e); } var s = st.delta[i] ? "처음 " + st.base[i].match(/[(\-−]?[\d,.]+\)?/)[0] + " <b>" + st.delta[i] + "</b>" : st.touched ? "처음과 같음" : ""; if (e.innerHTML !== s) e.innerHTML = s; });
    };
    return st;
  }
  UI.tool = function () {
    var root = D.querySelector("#tools, .tool-body"); if (!root || !D.querySelector(".tool-hero")) return;
    $$("form.inputs input[type=number], .inputs2 .fs-grid .field input[type=number], .mc-ctl input[type=number]", root).forEach(slider);
    var sets = $$(".kpis", root).map(kpis).filter(Boolean); if (!sets.length) return;
    sets.forEach(function (s) { s.paint(); });
    var bar = el("div", "rbar"); bar.setAttribute("aria-hidden", "true"); body.appendChild(bar);
    var shown = function (n) { return n.getClientRects().length > 0; };
    var near = function (inp) { var vis = sets.filter(function (s) { return shown(s.box); }), p = inp.closest(".toolpanel, .workbench, .tool-grid"); return vis.filter(function (s) { return p && p.contains(s.box); })[0] || vis[0]; };
    var cur = null, raf = 0, sheet = null, small = matchMedia("(max-width: 900px)");
    /* 휴대폰: 입력 판을 아래에서 올라오는 판으로 */
    $$(".tool-grid > form.inputs", root).forEach(function (f) {
      var x = el("div", "sheet-x"), b = el("button", "", "닫기"); b.type = "button"; b.onclick = function () { open(null); }; x.appendChild(el("span", "", "가정 바꾸기")); x.appendChild(b); f.insertBefore(x, f.firstChild);
      D.documentElement.classList.add("js-sheet");
    });
    function open(f) { if (sheet) sheet.classList.remove("up"); sheet = f; if (f) f.classList.add("up"); bar.classList.toggle("over", !!f); later(); }
    function draw() {
      raf = 0; sets.forEach(function (s) { s.paint(); if (s.touched) $$(".field.sl", root).forEach(function (f) { f._paint(); }); });
      if (!cur || !shown(cur.box)) cur = sets.filter(function (s) { return shown(s.box); })[0] || null;
      if (!cur) return bar.classList.remove("on");
      var r = cur.box.getBoundingClientRect(), z = root.getBoundingClientRect(), x = D.getElementById("s-expert"), lim = x ? x.getBoundingClientRect().top : z.bottom;
      var off = (r.bottom < 70 || r.top > innerHeight - 40) && z.top < innerHeight * .6 && lim > innerHeight * .5;
      var g = small.matches && cur.box.closest(".tool-grid"), form = g && g.querySelector(":scope > form.inputs");
      if (form) { off = z.top < innerHeight * .6 && lim > innerHeight * .5; bar.classList.toggle("lean", !sheet && r.top < innerHeight - 60 && r.bottom > 70); }
      /* 값을 바꾸기 전에는 띄우지 않는다. 읽기만 하는 사람의 표와 그림을 가린다 */
      if (!form && !cur.touched) off = false;
      if (sheet) off = true;
      if (off) {
        bar.textContent = "";
        cur.ks.slice(0, 4).forEach(function (k, i) { var d = el("div"), v = el("b"); d.appendChild(el("span", "", (k.querySelector(".label") || {}).textContent || "")); v.innerHTML = k.querySelector(".v").innerHTML; v.querySelectorAll("[id]").forEach(function (n) { n.removeAttribute("id"); }); if (cur.delta && cur.delta[i]) v.appendChild(el("em", "", cur.delta[i])); d.appendChild(v); bar.appendChild(d); });
        var rs = cur.box.closest(".toolpanel, .workbench, .tool-grid, .tool-body"); rs = rs && rs.querySelector("[id$=reset]");
        if (form && !sheet) { var go = el("button", "go", "가정 바꾸기"); go.type = "button"; go.onclick = function () { open(form); }; bar.appendChild(go); bar.removeAttribute("aria-hidden"); }
        else if (rs && cur.touched) { var bt = el("button", "", "처음 값으로"); bt.type = "button"; bt.tabIndex = -1; bt.onclick = function () { rs.click(); }; bar.appendChild(bt); }
      }
      bar.classList.toggle("on", off);
    }
    function later() { if (!raf) raf = requestAnimationFrame(draw); }
    root.addEventListener("input", function (e) { if (!e.isTrusted && !e.target.closest(".field")) return; var s = near(e.target); if (s) { if (!s.touched) { s.touched = true; } cur = s; } later(); }, true);
    root.addEventListener("click", function (e) { if (e.target.closest("[id$=reset]")) setTimeout(function () { sets.forEach(function (s) { s.touched = false; s.base = null; $$(".dl", s.box).forEach(function (n) { n.remove(); }); }); later(); }, 30); else later(); });
    window.addEventListener("scroll", later, { passive: true }); later();
    window.addEventListener("resize", later);
    if (window.MutationObserver) sets.forEach(function (s) { new MutationObserver(later).observe(s.box, { childList: true, subtree: true, characterData: true }); });
  };

  /* ---------- 4. 리포트 ---------- */
  UI.report = function () {
    var rb = D.querySelector(".rpt-body"), toc = D.querySelector(".rpt-toc"); if (!rb) return;
    var root = D.documentElement, secs = $$(":scope > section", rb);
    /* 핵심만: 구역마다 제목, 한 줄 답(.ans, 없으면 첫 문단), 첫 그림(또는 숫자 띠), data-keep 요소만 남긴다.
       가린 것(.sk-x)은 안의 그래프가 폭을 잴 수 있게 display:none 대신 높이만 0으로 둔다. */
    secs.forEach(function (s) {
      if (s.classList.contains("expert")) return;
      var kids = Array.prototype.slice.call(s.children);
      var p = kids.filter(function (k) { return k.matches("p.ans"); })[0] || kids.filter(function (k) { return k.tagName === "P" && !k.classList.contains("src") && !k.classList.contains("hint"); })[0];
      var g = kids.filter(function (k) { return k.matches(".numband, .fig, .takeaways"); })[0];
      /* 그림이 없는 구역은 제목만 남아 비어 보인다. 화면 하나에 들어오는 첫 표·목록을 대신 남긴다 */
      if (!g) g = kids.filter(function (k) { var h = k.offsetHeight; return !/^(H\d|P|BUTTON|SCRIPT|ASIDE)$/.test(k.tagName) && !k.matches(".ctl-row, .sr") && h > 60 && h < (innerWidth > 760 ? 1000 : 480); })[0];
      var gh = g && g.previousElementSibling && g.previousElementSibling.tagName === "H3" ? g.previousElementSibling : null;
      var rest = kids.filter(function (k) { return !(k.tagName === "H2" || k === p || k === g || k === gh || (g && k.matches(".ctl-row") && k.nextElementSibling === g) || k.hasAttribute("data-keep")); });
      /* 가릴 것이 몇 줄뿐이면 접지 않는다 */
      if (rest.reduce(function (a, k) { return a + k.offsetHeight; }, 0) < 180) return;
      rest.forEach(function (k) { k.classList.add("sk-x"); });
      var figs = rest.filter(function (k) { return k.matches(".fig, .tw, .scroll"); }).length;
      var b = el("button", "sk-more"); b.type = "button";
      s.skOpen = function (o) { s.classList.toggle("sk-open", o); b.setAttribute("aria-expanded", o ? "true" : "false"); b.textContent = o ? "이 구역 접기" : "자세히 보기" + (figs ? " (그림·표 " + figs + "개 더)" : ""); };
      b.onclick = function () { var o = !s.classList.contains("sk-open"); s.skOpen(o); if (!o && s.getBoundingClientRect().top < 0) s.scrollIntoView({ behavior: "instant" }); window.dispatchEvent(new Event("resize")); };
      s.skOpen(false); s.appendChild(b);
    });
    var KEY = "rpt-view", note = null;
    function skim(on) {
      root.classList.toggle("skim", on); secs.forEach(function (s) { if (s.skOpen) s.skOpen(false); });
      $$(".sk-btn").forEach(function (b) { b.setAttribute("aria-pressed", on ? "true" : "false"); b.lastChild.textContent = on ? "전체 보기" : "핵심만 보기"; });
      if (note) note.firstChild.textContent = on ? "핵심만 보이는 상태입니다. 구역마다 답과 대표 그림 하나를 먼저 보여 줍니다." : "모든 글과 표를 펼친 상태입니다.";
    }
    UI.skim = skim;
    function choose(on) {
      var a = secs.filter(function (s) { return s.getBoundingClientRect().bottom > 90; })[0], y = a && a.getBoundingClientRect().top;
      skim(on); try { localStorage.setItem(KEY, on ? "skim" : "full"); } catch (e) { /* 저장이 막혀도 화면은 바뀐다 */ }
      if (a && y < 0) a.scrollIntoView({ behavior: "instant" });
      window.dispatchEvent(new Event("resize")); setTimeout(function () { window.dispatchEvent(new Event("scroll")); }, 60);
    }
    var mk = function () { var b = el("button", "sk-btn"); b.type = "button"; b.appendChild(el("span", "", "핵심만 보기")); b.setAttribute("aria-pressed", "false"); b.onclick = function () { choose(!root.classList.contains("skim")); }; return b; };
    if (toc) toc.insertBefore(mk(), toc.firstChild);
    /* 그림 번호는 접어도 바뀌지 않게 고정 */
    $$(".fig", rb).forEach(function (f, i) { var h = f.querySelector(".fig-h h4"); if (h) h.dataset.n = i + 1; });
    /* 긴 재무제표: 합계 행만 먼저 */
    $$("table", rb).forEach(function (t) {
      var rows = $$("tbody tr", t), tot = rows.filter(function (r) { return r.matches(".tot, .sum, .grp, .chk"); });
      if (rows.length < 14 || tot.length < 4 || tot.length > rows.length * .7) return;
      t.classList.add("fs-cut"); var b = el("button", "fs-more"), n = rows.length - tot.length; b.type = "button";
      var lab = function () { b.textContent = t.classList.contains("fs-cut") ? "세부 항목 " + n + "행 펼치기" : "합계 행만 보기"; };
      b.onclick = function () { t.classList.toggle("fs-cut"); lab(); }; lab(); (t.closest(".scroll") || t).insertAdjacentElement("afterend", b);
    });
    /* 좁은 화면의 넓은 표: 첫 열은 고정하고 강조한 최근 기간부터 보여 준다 */
    $$("table.fs", rb).forEach(function (t) { var b = t.closest(".scroll") || t.parentNode; if (t.querySelector(".hl") && b.scrollWidth > b.clientWidth + 8) { b.classList.add("fs-wide"); b.scrollLeft = b.scrollWidth; } });
    /* 휴대폰 목차 */
    if (toc) {
      var bar = el("div", "m-toc"), d = el("details"), sm = el("summary"), nm = el("b", "", "목차"), nav = el("nav"); nav.setAttribute("aria-label", "목차");
      sm.appendChild(nm); d.appendChild(sm); d.appendChild(nav); bar.appendChild(d); bar.appendChild(mk()); body.appendChild(bar);
      secs.forEach(function (s, i) { var h = s.querySelector("h2"); if (!h || !s.id) return; var a = el("a", "", s.dataset.toc || h.textContent); a.href = "#" + s.id; a.onclick = function () { d.open = false; }; nav.appendChild(a); });
      var upd = function () { var k = -1; secs.forEach(function (s, i) { if (s.offsetHeight && s.getBoundingClientRect().top < innerHeight * .4) k = i; }); bar.classList.toggle("on", k >= 0 && rb.getBoundingClientRect().bottom > innerHeight * .5); if (k >= 0) nm.textContent = (k + 1) + "/" + secs.length + "  " + (secs[k].dataset.toc || (secs[k].querySelector("h2") || {}).textContent || ""); };
      window.addEventListener("scroll", upd, { passive: true }); upd();
    }
    /* 긴 리포트(data-long)는 핵심만 보이는 상태로 연다. 한 번 고른 보기는 다음 리포트에서도 이어진다. */
    if (rb.hasAttribute("data-long")) {
      note = el("div", "sk-note"); note.appendChild(el("span")); note.appendChild(mk()); rb.insertBefore(note, rb.firstChild);
      var v = null; try { v = localStorage.getItem(KEY); } catch (e) { /* 저장이 막히면 기본 보기 */ }
      skim(v !== "full" && !OPEN_ALL); toHash();
    }
  };

  /* ---------- 4-1. 휴대폰의 넓은 표와 그림: 잘린 채 두지 않고 옆으로 밀 수 있다고 알린다 ---------- */
  UI.swipe = function () {
    var phone = matchMedia("(max-width: 760px)");
    function svgs() {
      /* 고정 폭 그림이 0.8배 아래로 줄면 글자가 10px보다 작아진다. 읽히는 크기로 두고 상자 안에서 민다 */
      $$("main svg[viewBox], .tool-body svg[viewBox]").forEach(function (s) {
        if (s.closest(".hero-fig, .slide, [data-nofit]") || !s.querySelector("text")) return;
        var w = s.viewBox.baseVal.width, p = s.parentElement; if (w < 440 || !p || !p.clientWidth) return;
        var need = phone.matches && p.clientWidth / w < 0.8; p.classList.toggle("svg-x", need); s.style.minWidth = need ? Math.round(w * 0.9) + "px" : "";
      });
    }
    function mark() {
      svgs();
      /* 묶음 제목은 옆으로 밀어도 왼쪽에 남긴다. 표를 다시 그리면 사라지므로 여기서 매번 확인한다 */
      $$("table.fs tr > [colspan]:only-child").forEach(function (c) { if (c.querySelector(".fs-gl")) return; var w = el("span", "fs-gl"); while (c.firstChild) w.appendChild(c.firstChild); c.appendChild(w); });
      $$("main .scroll, main .tw, main .svg-x").forEach(function (b) {
        var over = b.clientWidth > 0 && b.scrollWidth > b.clientWidth + 12, tip = b.swTip;
        if (over && !tip) {
          tip = b.swTip = el("p", "sw-tip", b.classList.contains("svg-x") || b.querySelector(".chart") ? "그림을 옆으로 밀면 나머지가 보입니다" : "표를 옆으로 밀면 나머지가 보입니다");
          tip.setAttribute("aria-hidden", "true"); if (b.classList.contains("sk-x")) tip.classList.add("sk-x"); b.parentNode.insertBefore(tip, b);
          b.addEventListener("scroll", function () { b.classList.toggle("sw-more", b.scrollLeft + b.clientWidth < b.scrollWidth - 8); }, { passive: true });
        }
        if (tip) tip.hidden = !over;
        b.classList.toggle("sw-more", over && b.scrollLeft + b.clientWidth < b.scrollWidth - 8);
      });
    }
    var tm = 0, later = function () { clearTimeout(tm); tm = setTimeout(mark, 120); };
    mark(); window.addEventListener("resize", later); D.addEventListener("click", later); setTimeout(mark, 900);
  };

  /* ---------- 5. 긴 페이지의 읽기 진행 막대 ---------- */
  UI.progress = function () {
    var root = D.documentElement; if (root.scrollHeight <= innerHeight * 2.5) return;
    var bar = el("div", "read-bar"), raf = 0; bar.setAttribute("aria-hidden", "true"); body.appendChild(bar);
    var upd = function () { raf = 0; var max = root.scrollHeight - innerHeight; bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, scrollY / max) : 0).toFixed(4) + ")"; };
    var later = function () { if (!raf) raf = requestAnimationFrame(upd); };
    window.addEventListener("scroll", later, { passive: true }); window.addEventListener("resize", later); upd();
  };

  /* 가로로 미는 표는 키보드로도 밀 수 있게 초점을 준다 */
  UI.scrollers = function () { $$(".scroll, .etable-wrap").forEach(function (b) { if (b.tabIndex < 0 && b.scrollWidth > b.clientWidth + 1 && !b.querySelector("a[href], button, input, select, [tabindex]")) b.tabIndex = 0; }); };

  function start() { UI.scrollers(); UI.progress(); UI.report(); setTimeout(UI.swipe, 200); setTimeout(UI.tool, 60); }
  if (D.readyState === "complete") start(); else window.addEventListener("load", start);
})();
