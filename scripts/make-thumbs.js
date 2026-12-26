/* 모음 카드의 그림(실제 페이지의 그래프) 만들기: 각 페이지를 열어 그래프 하나를 골라 assets/thumb/<이름>.webp로 저장한다
   실행: node scripts/make-thumbs.js [이름 ...]   (Playwright 필요, 이름을 주면 그 페이지만)
   - 그래프는 페이지 안의 엔진이 계산한 값 그대로다. 숫자를 바꾸면 그 페이지 그림을 다시 만든다
   - PICK에 없으면 본문에서 처음 나오는 충분히 큰 svg·canvas를 쓴다. PICK 값은 선택자(문자열) 또는 { sel, w, clip }:
     w는 화면 폭(그래프가 이 폭에 맞춰 그려진다), clip은 그래프가 아닌 표·카드를 그대로 찍을 때 true
   - LIST=1 이면 저장하지 않고 후보만 보여 준다 */
const { chromium } = require("playwright");
const http = require("http"), path = require("path"), fs = require("fs");
const root = path.resolve(__dirname, ".."), OUT = path.join(root, "assets", "thumb");
const MAP = JSON.parse(fs.readFileSync(path.join(__dirname, "site-map.json"), "utf8"));
const W = 420, H = 264;
const PICK = {
  sectors: { sel: "#q-hanmi", clip: true }, "ma-case": { sel: "#hb-gap", clip: true }, "case-capex": { sel: ".itree", clip: true }, "ma-process": { sel: ".flowmap", clip: true },
  "ai-workflow": { sel: ".kpis", clip: true }, roles: { sel: "#role-mgmtacct .rmx", w: 760, clip: true }, checks: { sel: "#groups, #list, #out", clip: true }, guide: { sel: "#read", clip: true },
  charts: "#f-sankey svg", "equip-map": "#f-bub svg, svg#f-bub", "kpi-tree": "#wf-chart svg, svg#wf-chart", "bu-pl": { sel: "#p1 svg", w: 560 }, cashflow: { sel: "#p1 svg", w: 760 }, "pe-buyout": { sel: "#c-fixed svg", w: 760 }, "co-close": { sel: "#p-flow svg", w: 900 }, "sap-co-manual": { sel: "#p-where svg", w: 800 }, "semi-cos": "#c-sc svg, svg#c-sc"
};

const TYPE = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml" };
const srv = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split("?")[0]));
  if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": TYPE[path.extname(f)] || "application/octet-stream" }); r.end(e ? "" : b); });
});

/* 페이지 안에서: 후보를 찾는다 */
function find(sel) {
  const ok = (n) => { const r = n.getBoundingClientRect(); return r.width >= 260 && r.height >= 110 && r.height <= 1200 && !n.closest("header, footer, .rpt-hero, .tool-hero, .expert, .rbar, dialog"); };
  const all = sel ? [document.querySelector(sel)].filter(Boolean) : Array.from(document.querySelectorAll("main svg, main canvas")).filter(ok);
  all.forEach((n, i) => { n.dataset.th = i; });
  return all.map((n, i) => { const r = n.getBoundingClientRect(), p = n.closest("[id]"); return i + " " + n.tagName + "." + (n.getAttribute("class") || "") + " #" + (p ? p.id : "") + " " + Math.round(r.width) + "x" + Math.round(r.height); });
}

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const base = "http://localhost:" + srv.address().port + "/tools/", only = process.argv.slice(2);
  const jobs = MAP.pages.map((p) => p.file.replace(".html", "")).filter((n) => !only.length || only.indexOf(n) >= 0);
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  await Promise.all([0, 1, 2, 3].map(async () => {
    while (jobs.length) {
      const name = jobs.shift(), pk = typeof PICK[name] === "string" ? { sel: PICK[name] } : PICK[name] || {};
      const pg = await b.newPage({ viewport: { width: pk.w || 460, height: 900 }, deviceScaleFactor: 2, reducedMotion: "reduce", colorScheme: "light" });
      try {
        await pg.goto(base + name + ".html" + (pk.hash || ""), { waitUntil: "networkidle", timeout: 45000 });
        await pg.evaluate(async () => { await document.fonts.ready; for (let y = 0; y < document.body.scrollHeight; y += 900) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 15)); } scrollTo(0, 0); });
        await pg.waitForTimeout(pk.wait || 300);
        const list = await pg.evaluate(find, pk.sel || "");
        if (process.env.LIST) { console.log(name + "\n   " + list.slice(0, 14).join("\n   ")); continue; }
        if (!list.length) { console.log("그래프 없음: " + name); continue; }
        let png;
        if (pk.clip) {
          const bx = await pg.locator('[data-th="0"]').boundingBox(), cw = Math.min(bx.width, (pk.w || 460));
          png = await pg.screenshot({ fullPage: true, clip: { x: Math.max(0, bx.x - 14), y: bx.y - 12, width: cw + 28, height: (cw + 28) * H / W } });
        } else {
          /* 그래프만 흰 판 위로 옮겨 찍는다 */
          await pg.evaluate(([w, h]) => {
            const n = document.querySelector('[data-th="0"]'), r = n.getBoundingClientRect(), s = Math.min((w - 20) / r.width, r.height < 1.75 * h ? (h - 16) / r.height : 9, 1.25), d = document.createElement("div");
            const hh = r.height * s, top = hh > h - 16 ? 8 : (h - hh) / 2;
            d.style.cssText = "position:fixed;left:0;top:0;width:" + w + "px;height:" + h + "px;z-index:99999;background:var(--paper);overflow:hidden";
            n.style.cssText += ";position:absolute;margin:0;left:" + (w - r.width * s) / 2 + "px;top:" + top + "px;width:" + r.width + "px;height:" + r.height + "px;max-width:none;transform-origin:0 0;transform:scale(" + s + ")";
            d.appendChild(n); document.body.appendChild(d);
          }, [W, H]);
          png = await pg.screenshot({ clip: { x: 0, y: 0, width: W, height: H } });
        }
        const url = await pg.evaluate(async ([src, w, h]) => {
          const im = new Image(); im.src = src; await im.decode();
          const c = document.createElement("canvas"); c.width = w * 2; c.height = h * 2;
          const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, w * 2, h * 2); return c.toDataURL("image/webp", 0.82);
        }, ["data:image/png;base64," + png.toString("base64"), W, H]);
        const buf = Buffer.from(url.split(",")[1], "base64");
        fs.writeFileSync(path.join(OUT, name + ".webp"), buf);
        console.log(name + " " + Math.round(buf.length / 1024) + "KB  " + list[0]);
      } catch (e) { console.log("실패: " + name + " " + e.message.split("\n")[0]); } finally { await pg.close(); }
    }
  }));
  await b.close(); srv.close();
})();
