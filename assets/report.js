/* 리포트 템플릿 동작: 히어로 캔버스 아트, 목차 강조, 스크롤 진입 애니메이션, 숫자 세기.
   모든 요소는 처음부터 완성된 모습으로 보이고, 화면에 들어올 때만 짧게 다시 그린다. 모션 줄이기 설정이면 아무것도 움직이지 않는다. */
(function (root) {
  "use strict";
  const reduce = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  /* ---------- 히어로 아트 1: 흐름 (노드 사이를 오가는 입자) ---------- */
  /* spec.area: 노드를 오른쪽 일부 영역(너비 비율 span, 최대 max px)에만 배치해 제목과 겹치지 않게 한다. 좁은 화면에서는 배경 무늬로만 쓴다. */
  function flows(canvas, spec) {
    const ctx = canvas.getContext("2d");
    let W = 0, H = 0, dpr = 1, parts = [], raf = 0, t0 = performance.now(), AX = 0, AW = 0, wide = true;
    const colors = () => [css("--hero-a"), css("--hero-b"), css("--hero-c")];
    function size() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const a = spec.area;
      wide = !a || W >= (a.min || 0);
      if (!a || !wide) { AX = 0; AW = W; return; }
      /* 오른쪽 경계는 본문 칼럼(within)의 오른쪽 끝에 맞춘다 */
      let right = W;
      const el = a.within && document.querySelector(a.within);
      if (el) right = el.getBoundingClientRect().right - canvas.getBoundingClientRect().left - parseFloat(getComputedStyle(el).paddingRight || 0);
      AW = Math.min(W * a.span, a.max);
      AX = right - AW;
    }
    /* 글자가 화면 밖이나 글 영역으로 넘어가지 않게 가로 위치를 묶는다 */
    const fitX = (x, w) => Math.max(AX + w / 2, Math.min(W - w / 2 - 10, x));
    const P = (n) => ({ x: AX + n.x * AW, y: n.y * H });
    function bez(a, b, bend, u) {
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y;
      const cx = mx - dy * bend, cy = my + dx * bend, v = 1 - u;
      return { x: v * v * a.x + 2 * v * u * cx + u * u * b.x, y: v * v * a.y + 2 * v * u * cy + u * u * b.y };
    }
    function seed() {
      parts = [];
      spec.links.forEach((l, li) => { for (let k = 0; k < (l.n || 26); k++) parts.push({ li: li, u: Math.random(), sp: 0.0016 + Math.random() * 0.0024, r: 0.8 + Math.random() * 1.8 }); });
    }
    function draw(now, still) {
      const C = colors();
      ctx.clearRect(0, 0, W, H);
      /* 격자 */
      ctx.strokeStyle = css("--hero-line"); ctx.lineWidth = 1; ctx.globalAlpha = 0.5;
      for (let x = 0; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke(); }
      ctx.globalAlpha = 1;
      /* 연결선 */
      spec.links.forEach((l) => {
        const a = P(spec.nodes[l.from]), b = P(spec.nodes[l.to]);
        ctx.strokeStyle = C[l.c % 3]; ctx.globalAlpha = 0.22; ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) { const q = bez(a, b, l.bend, i / 40); if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); }
        ctx.stroke(); ctx.globalAlpha = 1;
        if (l.label && wide && W > 760) {
          const m = bez(a, b, l.bend, l.at || 0.5);
          ctx.font = "500 12px " + css("--f-body"); ctx.fillStyle = css("--hero-dim"); ctx.textAlign = "center";
          ctx.fillText(l.label, fitX(m.x + (l.dx || 0), ctx.measureText(l.label).width), m.y + (l.dy === undefined ? -9 : l.dy));
        }
      });
      /* 입자 */
      parts.forEach((p) => {
        const l = spec.links[p.li];
        if (!still) { p.u += p.sp; if (p.u > 1) p.u -= 1; }
        const q = bez(P(spec.nodes[l.from]), P(spec.nodes[l.to]), l.bend, p.u);
        const glow = 0.35 + 0.65 * Math.sin(Math.PI * p.u);
        ctx.fillStyle = C[l.c % 3]; ctx.globalAlpha = glow;
        ctx.beginPath(); ctx.arc(q.x, q.y, p.r, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;
      /* 노드 */
      spec.nodes.forEach((n, i) => {
        const q = P(n), pulse = still ? 0 : 3 * Math.sin((now - t0) / 700 + i);
        ctx.strokeStyle = C[i % 3]; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.5;
        ctx.beginPath(); ctx.arc(q.x, q.y, 22 + pulse, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1; ctx.fillStyle = css("--hero-bg");
        ctx.beginPath(); ctx.arc(q.x, q.y, 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = C[i % 3]; ctx.beginPath(); ctx.arc(q.x, q.y, 5, 0, Math.PI * 2); ctx.fill();
        if (wide && W > 760) {
          ctx.font = "700 14px " + css("--f-body"); ctx.fillStyle = css("--hero-ink"); ctx.textAlign = "center";
          ctx.fillText(n.label, fitX(q.x, ctx.measureText(n.label).width), q.y + (n.ly || 42));
        }
      });
    }
    function loop(now) { draw(now, false); raf = requestAnimationFrame(loop); }
    function start() {
      cancelAnimationFrame(raf); size(); seed();
      if (reduce()) draw(performance.now(), true); else raf = requestAnimationFrame(loop);
    }
    let rt = 0;
    window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(start, 150); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) cancelAnimationFrame(raf); else if (!reduce()) raf = requestAnimationFrame(loop); });
    start();
  }

  /* ---------- 히어로 아트 2: 웨이퍼 맵 (원형 웨이퍼 위 다이가 물결처럼 빛남) ---------- */
  /* opt.within / opt.span / opt.max / opt.min: flows와 같은 방식으로 넓은 화면에서는 본문 칼럼 오른쪽 영역에만 그린다 */
  function wafer(canvas, opt) {
    opt = opt || {};
    const ctx = canvas.getContext("2d");
    let W = 0, H = 0, dpr = 1, dies = [], raf = 0, t0 = performance.now();
    function size() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      let R = Math.min(H * 0.62, W * 0.42), cx = W - R * 0.95, cy = H * 0.55;
      if (opt.within && W >= (opt.min || 0)) {
        const el = document.querySelector(opt.within);
        let right = W;
        if (el) right = el.getBoundingClientRect().right - canvas.getBoundingClientRect().left - parseFloat(getComputedStyle(el).paddingRight || 0);
        const AW = Math.min(W * (opt.span || 0.42), opt.max || 560), AX = right - AW;
        R = Math.min(H * 0.55, AW * 0.62); cx = AX + R; cy = H * 0.55;
      }
      const step = Math.max(8, R / 24);
      dies = [];
      for (let x = cx - R; x <= cx + R; x += step) for (let y = cy - R; y <= cy + R; y += step) {
        const dx = x + step / 2 - cx, dy = y + step / 2 - cy;
        if (dx * dx + dy * dy < (R - step * 0.6) * (R - step * 0.6)) dies.push({ x: x, y: y, s: step - 2, d: Math.hypot(dx, dy) / R, a: Math.atan2(dy, dx), k: Math.random() });
      }
      dies.R = R; dies.cx = cx; dies.cy = cy; dies.step = step;
    }
    function draw(now, still) {
      const t = still ? 2.2 : (now - t0) / 1000, A = css("--hero-a"), B = css("--hero-b"), C = css("--hero-c");
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = css("--hero-line"); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(dies.cx, dies.cy, dies.R, 0, Math.PI * 2); ctx.stroke();
      /* 검사 장비가 훑고 지나가는 듯한 세로 스캔선: 지나가는 다이가 밝아지고 불량 다이는 구리색으로 번쩍인다 */
      const span = dies.R * 2.6, sx = still ? -1e9 : dies.cx - dies.R * 1.3 + ((t * 0.16) % 1) * span, reach = dies.step * 3;
      dies.forEach((d) => {
        const wave = 0.5 + 0.5 * Math.sin(t * 1.6 - d.d * 7 + d.a * 1.2);
        const hot = d.k > 0.965, boost = Math.max(0, 1 - Math.abs(d.x + d.s / 2 - sx) / reach);
        ctx.fillStyle = hot ? A : wave > 0.72 || boost > 0.55 ? C : B;
        ctx.globalAlpha = hot ? Math.min(1, 0.55 + boost * 0.6) : Math.min(0.9, 0.10 + wave * 0.42 + boost * 0.4);
        ctx.fillRect(d.x + 1, d.y + 1, d.s, d.s);
      });
      if (!still && sx > dies.cx - dies.R && sx < dies.cx + dies.R) {
        const half = Math.sqrt(Math.max(0, dies.R * dies.R - (sx - dies.cx) * (sx - dies.cx)));
        const g = ctx.createLinearGradient(sx - reach, 0, sx + reach, 0);
        g.addColorStop(0, "transparent"); g.addColorStop(0.5, C); g.addColorStop(1, "transparent");
        ctx.globalAlpha = 0.16; ctx.fillStyle = g; ctx.fillRect(sx - reach, dies.cy - half, reach * 2, half * 2);
        ctx.globalAlpha = 0.85; ctx.strokeStyle = C; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(sx, dies.cy - half); ctx.lineTo(sx, dies.cy + half); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      /* 노치 */
      ctx.fillStyle = css("--hero-bg");
      ctx.beginPath(); ctx.arc(dies.cx, dies.cy + dies.R, 7, 0, Math.PI * 2); ctx.fill();
    }
    function loop(now) { draw(now, false); raf = requestAnimationFrame(loop); }
    function start() { cancelAnimationFrame(raf); size(); if (reduce()) draw(0, true); else raf = requestAnimationFrame(loop); }
    let rt = 0;
    window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(start, 150); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) cancelAnimationFrame(raf); else if (!reduce()) raf = requestAnimationFrame(loop); });
    start();
  }

  /* ---------- 목차: 지금 읽는 구역 강조 ---------- */
  function toc(navSel, secSel) {
    const nav = document.querySelector(navSel);
    if (!nav) return;
    const secs = Array.from(document.querySelectorAll(secSel));
    nav.textContent = "";
    const h = document.createElement("span"); h.className = "h"; h.textContent = "목차"; nav.appendChild(h);
    const links = secs.map((s) => {
      /* data-group이 있으면 그 앞에 묶음 제목을, data-toc가 있으면 h2 대신 짧은 이름을 쓴다 */
      if (s.dataset.group) { const g = document.createElement("span"); g.className = "g"; g.textContent = s.dataset.group; nav.appendChild(g); }
      const a = document.createElement("a"); a.href = "#" + s.id; a.textContent = s.dataset.toc || s.querySelector("h2").textContent; nav.appendChild(a); return a;
    });
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) links.forEach((a, i) => a.classList.toggle("on", secs[i] === e.target)); }), { rootMargin: "-30% 0px -60% 0px" });
    secs.forEach((s) => io.observe(s));
  }

  /* ---------- 진입 애니메이션 ---------- */
  function play(el) {
    if (reduce()) return;
    el.classList.remove("rv-play"); void el.offsetWidth; el.classList.add("rv-play");
    el.querySelectorAll("[data-count]").forEach(count);
    /* 다 그린 뒤에는 표시를 떼어, 입력을 바꿔 다시 그릴 때 막대가 처음부터 자라지 않게 한다 */
    clearTimeout(el._rvT); el._rvT = setTimeout(() => el.classList.remove("rv-play"), 1700);
  }
  function count(el) {
    const target = Number(el.dataset.count), dec = Number(el.dataset.dec || 0), dur = 900, t0 = performance.now();
    const fmt = new Intl.NumberFormat("ko-KR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
    function step(now) {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt.format(target * e);
      if (k < 1) requestAnimationFrame(step); else el.textContent = fmt.format(target);
    }
    requestAnimationFrame(step);
  }
  function reveal(sel) {
    if (!("IntersectionObserver" in window) || reduce()) return;
    const seen = new WeakSet();
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting && !seen.has(e.target)) { seen.add(e.target); play(e.target); }
    }), { rootMargin: "0px 0px -12% 0px", threshold: 0.15 });
    document.querySelectorAll(sel).forEach((el) => {
      /* 처음 화면에 이미 보이는 요소는 건드리지 않는다 */
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.85) { seen.add(el); return; }
      io.observe(el);
    });
  }

  /* 리포트 표지의 그래프. 결론이 되는 값을 그대로 그린다.
     heroFig(표지, 블록, 블록…)  블록 = { type: "bars" | "rows" | "lines", title, unit, dec, suffix }
     bars  data [{ l 이름, v 값, from 시작 높이(다리 그래프), hi 강조 }], sign 증감에 + 붙이기
     rows  data [{ l 이름, s 보조, v, hi }], max 가로축 끝
     lines series [{ n 이름, v [값…], hi }], ticks [[위치, 이름]…], min·max 축 범위, zero 0선, ends 끝값 표시 */
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function heroFig(hero, ...blocks) {
    const f = mk("figure", "hero-fig n" + blocks.length);
    blocks.forEach((s) => {
      const nf = new Intl.NumberFormat("ko-KR", { minimumFractionDigits: s.dec || 0, maximumFractionDigits: s.dec || 0 });
      const txt = (v, plus) => (v < 0 ? "−" : plus && v > 0 ? "+" : "") + nf.format(Math.abs(v)) + (s.suffix || "");
      const cap = mk("figcaption"); cap.append(mk("b", "", s.title), mk("span", "", s.unit)); f.append(cap);
      const box = { bars: bars, rows: rows, lines: lines }[s.type](s, txt); f.append(...box);
      box[0].setAttribute("role", "img");
      box[0].setAttribute("aria-label", s.title + ": " + (s.data ? s.data.map((d) => [d.l, d.s, txt(d.v)].filter(Boolean).join(" ")).join(", ") : s.series.map((q) => q.n).join(", ")) + " (" + s.unit + ")");
    });
    hero.querySelectorAll("canvas, .shade").forEach((n) => n.remove());
    const w = hero.querySelector(".wrap"); w.insertBefore(f, w.querySelector(".rpt-meta")); hero.classList.add("has-fig");
  }
  function bars(s, txt) {
    const lo = Math.min(0, ...s.data.map((d) => d.v < 0 && d.from === undefined ? d.v : 0)), hi = Math.max(...s.data.map((d) => Math.max((d.from || 0) + Math.max(d.v, 0), d.from || 0))), at = (v) => (v - lo) / (hi - lo) * 100;
    const box = mk("div", "hf-bars" + (lo < 0 ? " neg" : "")), x = mk("div", "hf-x");
    box.style.setProperty("--z", at(0));
    s.data.forEach((d, i) => {
      const c = mk("div", (d.hi ? "hi " : "") + (d.v < 0 ? "minus" : "")), b = mk("i"), t = mk("b", "", txt(d.v, s.sign && (d.from !== undefined || lo < 0))), p = d.from || 0, y0 = at(Math.min(p, p + d.v)), y1 = at(Math.max(p, p + d.v));
      b.style.cssText = "bottom:" + y0 + "%;height:" + (y1 - y0) + "%;animation-delay:" + i * 0.07 + "s"; t.style.bottom = (d.v < 0 && d.from === undefined ? y0 : y1) + "%"; c.append(b, t); box.append(c); x.append(mk("span", "", d.l));
    });
    return s.data.some((d) => d.l) ? [box, x] : [box];
  }
  function rows(s, txt) {
    const box = mk("div", "hf-rows"), hi = s.max || Math.max(...s.data.map((d) => d.v)), lo = Math.min(0, ...s.data.map((d) => d.v)), at = (v) => (v - lo) / (hi - lo) * 100;
    s.data.forEach((d, i) => {
      const r = mk("div", (d.hi ? "hi " : "") + (d.v < 0 ? "minus" : "")), n = mk("span", "", d.l), t = mk("u"), b = mk("i");
      if (d.s) n.append(mk("small", "", d.s));
      b.style.cssText = "left:" + at(Math.min(0, d.v)) + "%;width:" + (at(Math.max(0, d.v)) - at(Math.min(0, d.v))) + "%;animation-delay:" + i * 0.06 + "s"; t.append(b); r.append(n, t, mk("b", "", txt(d.v))); box.append(r);
    });
    return [box];
  }
  function lines(s, txt) {
    const all = s.series.flatMap((q) => q.v).filter((v) => v !== null), lo = s.min !== undefined ? s.min : Math.min(...all), hi = s.max !== undefined ? s.max : Math.max(...all), n = s.series[0].v.length;
    const X = (i) => i / (n - 1) * 100, Y = (v) => 100 - (clamp(v, lo, hi) - lo) / (hi - lo) * 100, box = mk("div", "hf-lines"), plot = mk("div", "hf-plot"), NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), x = mk("div", "hf-t");
    svg.setAttribute("viewBox", "0 0 100 100"); svg.setAttribute("preserveAspectRatio", "none");
    const path = (d, c) => { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); p.setAttribute("class", c); svg.append(p); };
    if (s.zero) path("M0 " + Y(0) + "H100", "z");
    const ends = [];
    s.series.forEach((q, k) => { let d = "", pen = false, last = 0; q.v.forEach((v, i) => { if (v === null) { pen = false; return; } d += (pen ? "L" : "M") + X(i).toFixed(2) + " " + Y(v).toFixed(2); pen = true; last = v; }); path(d, q.hi ? "hi" : "s" + k); ends.push({ q: q, k: k, y: Y(last), v: last }); });
    /* 끝 이름표가 겹치지 않게 위에서부터 최소 간격을 둔다 */
    ends.sort((a, b) => a.y - b.y); ends.forEach((e, i) => { e.t = i ? Math.max(e.y, ends[i - 1].t + 15) : e.y; }); const over = ends[ends.length - 1].t - 100; if (over > 0) ends.forEach((e) => { e.t -= over; });
    plot.append(svg);
    ends.forEach((e) => { const l = mk("span", "hf-e " + (e.q.hi ? "hi" : "s" + e.k), e.q.n); if (s.ends) l.append(mk("b", "", txt(e.v))); l.style.top = e.t + "%"; box.append(l); });
    s.ticks.forEach((t) => { const l = mk("span", "", t[1]); l.style.left = X(t[0]) + "%"; x.append(l); });
    plot.append(x); box.prepend(plot);
    return [box];
  }

  /* ---------- 출처: 본문의 번호와 출처 표 ----------
     자료는 assets/data/src-<페이지>.js의 window.SRC = { id: { k 종류, n 자료 이름, w 위치, u 주소, h 확인 방법, f 이 글에서 쓴 곳 } }.
     본문에는 <a class="ct" data-s="id"></a>만 둔다. 처음 나온 순서로 번호를 매기고 원문으로 바로 잇는다.
     class에 full을 더하면 번호 대신 자료 이름을 적는다(그림 아래 출처 줄). 표는 host에 그린다.
     공개된 주소가 없는 자료는 u를 빈칸으로 두고 h에 까닭을 적는다. 그때 번호는 출처 표의 그 줄로 간다. */
  function cites(host) {
    const S = root.SRC, box = document.querySelector(host);
    if (!S || !box) return;
    const no = {}, list = [];
    document.querySelectorAll("a.ct[data-s]").forEach((a) => {
      const id = a.dataset.s, s = S[id];
      if (!s) return;
      if (!no[id]) { list.push(id); no[id] = list.length; }
      const full = a.classList.contains("full"), label = "출처 " + no[id] + ": " + s.n + (s.w ? ", " + s.w : "");
      a.textContent = full ? s.n + (s.w ? " " + s.w : "") : String(no[id]);
      if (s.u) { a.href = s.u; a.target = "_blank"; a.rel = "noopener"; } else a.href = "#src-" + id;
      a.title = label;
      if (!full) a.setAttribute("aria-label", label + (s.u ? " (새 창)" : ""));
    });
    const t = mk("table", "fs src-t"), h = mk("thead"), hr = mk("tr"), b = mk("tbody");
    ["번호", "종류", "자료와 위치", "이 글에서 쓴 곳", "확인"].forEach((x) => { const c = mk("th", "txt", x); c.scope = "col"; hr.append(c); });
    h.append(hr);
    list.forEach((id) => {
      const s = S[id], r = mk("tr"), n = mk("th", "", String(no[id])), a = mk(s.u ? "a" : "span", "", s.n), c = mk("td", "txt");
      n.scope = "row"; n.id = "src-" + id; if (s.u) { a.href = s.u; a.target = "_blank"; a.rel = "noopener"; } c.append(a);
      if (s.w) c.append(mk("small", "", s.w));
      r.append(n, mk("td", "txt", s.k), c, mk("td", "txt", s.f), mk("td", "txt", s.h)); b.append(r);
    });
    t.append(h, b); box.textContent = ""; box.append(t);
  }

  /* 표의 글에 적은 [[출처 id]]를 출처 번호로 바꿔 넣는다. cites()보다 먼저 부른다 */
  function rich(node, text) {
    String(text).split(/\[\[([\w-]+)\]\]/).forEach((t, i) => {
      if (i % 2) { const a = mk("a", "ct"); a.dataset.s = t; node.append(a); } else if (t) node.append(t);
    });
    return node;
  }

  /* ---------- 근거: 이 글이 계산하고 해석한 것 ----------
     자료는 assets/data/basis-<페이지>.js의 window.BASIS = { id: { t 종류(계산·추정·모형·가정·해석·제안), n 무엇, e 식이나 판단한 방법, i 쓴 자료("[[출처 id]]"), a 가정과 한계 } }.
     본문에는 <a class="bk" data-b="id"></a>만 둔다. 출처와 따로 번호를 매기고 근거 표의 그 줄로 잇는다. 표 안에 출처 번호가 있으므로 cites()보다 먼저 부른다 */
  function basis(host) {
    const B = root.BASIS, box = document.querySelector(host);
    if (!B || !box) return;
    const no = {}, list = [];
    document.querySelectorAll("a.bk[data-b]").forEach((a) => {
      const id = a.dataset.b, s = B[id];
      if (!s) return;
      if (!no[id]) { list.push(id); no[id] = list.length; }
      a.textContent = s.t + " " + no[id]; a.href = "#bs-" + id; a.title = s.n + "\n" + s.e; a.setAttribute("aria-label", "근거 " + no[id] + "(" + s.t + "): " + s.n);
    });
    const t = mk("table", "fs src-t bs-t"), h = mk("thead"), hr = mk("tr"), b = mk("tbody");
    ["번호", "무엇을", "어떻게 계산하고 판단했나", "쓴 자료", "가정과 한계"].forEach((x) => { const c = mk("th", "txt", x); c.scope = "col"; hr.append(c); });
    h.append(hr);
    list.forEach((id) => {
      const s = B[id], r = mk("tr"), n = mk("th", "", s.t + " " + no[id]), a = mk("td", "txt");
      n.scope = "row"; n.id = "bs-" + id; a.innerHTML = s.a;
      r.append(n, mk("td", "txt", s.n), mk("td", "txt", s.e), rich(mk("td", "txt"), s.i), a); b.append(r);
    });
    t.append(h, b); box.textContent = ""; box.append(t);
  }

  /* 스크립트로 만든 표의 글에 적은 [[출처 id]]와 {{근거 id}}를 번호 자리로 바꾼다. 표를 모두 그린 뒤 basis()·cites()보다 먼저 부른다 */
  function mark(host) {
    const w = document.createTreeWalker(document.querySelector(host), NodeFilter.SHOW_TEXT), hits = [], re = /\[\[(\w+)\]\]|\{\{(\w+)\}\}/;
    while (w.nextNode()) if (re.test(w.currentNode.data) && !w.currentNode.parentElement.closest("pre, script")) hits.push(w.currentNode);
    hits.forEach((x) => {
      const f = document.createDocumentFragment();
      x.data.split(/(\[\[\w+\]\]|\{\{\w+\}\})/).forEach((t) => {
        const m = re.exec(t);
        if (!m) { if (t) f.append(t); return; }
        const a = mk("a", m[1] ? "ct" : "bk");
        if (m[1]) a.dataset.s = m[1]; else a.dataset.b = m[2];
        f.append(a);
      });
      x.replaceWith(f);
    });
  }

  root.Report = { heroFig: heroFig, cites: cites, rich: rich, basis: basis, mark: mark, flows: flows, wafer: wafer, toc: toc, reveal: reveal, play: play };
})(typeof self !== "undefined" ? self : this);
