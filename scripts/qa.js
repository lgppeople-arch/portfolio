/* 화면 점검: 모든 페이지를 실제 브라우저로 열어 본다. Playwright 필요.
   실행: node scripts/qa.js            오류, 가로 넘침, 비어 있는 숫자 자리 (넓은 화면·휴대폰 × 밝은·어두운 화면)
                                       + 펼친 상단 메뉴의 겹침·잘림 (폭 1081·1360·1920)
         node scripts/qa.js --shard=1/4 페이지를 네 묶음으로 나눈 첫 묶음만(여러 개를 동시에 돌릴 때)
         node scripts/qa.js samsung en.html 이름이 들어간 페이지만
         node scripts/qa.js --axe      접근성 자동 검사까지(axe-core 필요: npm i --no-save axe-core)
   실패가 있으면 종료 코드 1 */
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const root = path.resolve(__dirname, "..");
const all = ["index.html", "en.html"].concat(fs.readdirSync(path.join(root, "tools")).filter((f) => f.endsWith(".html")).sort().map((f) => "tools/" + f));
const shard = (process.argv.find((a) => a.startsWith("--shard=")) || "--shard=1/1").slice(8).split("/").map(Number);
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const files = all.filter((f, i) => i % shard[1] === shard[0] - 1 && (!only.length || only.some((n) => f.includes(n))));
const withAxe = process.argv.includes("--axe");
let axeSrc = null;
if (withAxe) {
  try { axeSrc = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8"); }
  catch (e) { console.error("axe-core가 없습니다. 먼저: npm i --no-save axe-core"); process.exit(2); }
}

/* 전표 보고서처럼 자료 파일을 읽는 페이지가 있어 작은 서버로 연다 */
const TYPE = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".zip": "application/zip" };
const srv = require("http").createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split("?")[0]));
  if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": TYPE[path.extname(f)] || "application/octet-stream" }); r.end(e ? "" : d); });
});

/* 상단 메뉴를 하나씩 눌러 펼치고, 상자가 화면 밖으로 나가는지와 글자끼리 겹치거나 상자를 벗어나는지 본다(페이지 안에서 실행) */
async function checkMenus() {
  const frame = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))), out = [], vw = document.documentElement.clientWidth;
  for (const g of document.querySelectorAll("details.nav-g")) {
    const s = g.querySelector("summary"), m = g.querySelector(".nav-m");
    if (!s.getClientRects().length) continue;
    s.click(); await frame();
    const box = m.getBoundingClientRect(), name = s.textContent;
    if (box.left < 0 || box.right > vw) out.push(name + " 메뉴가 화면 밖으로 나감");
    const t = Array.from(m.querySelectorAll("a, .nav-h")).map((a) => { const r = document.createRange(); r.selectNodeContents(a); return [a.textContent, r.getBoundingClientRect()]; });
    t.forEach((a, i) => {
      if (a[1].left < box.left || a[1].right > box.right) out.push(name + " 상자 밖: " + a[0]);
      t.slice(i + 1).forEach((b) => { if (Math.min(a[1].right, b[1].right) - Math.max(a[1].left, b[1].left) > 1 && Math.min(a[1].bottom, b[1].bottom) - Math.max(a[1].top, b[1].top) > 2) out.push(name + " 겹침: " + a[0] + " / " + b[0]); });
    });
    s.click(); await frame();
  }
  return out;
}

(async () => {
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  const b = await chromium.launch();
  const bad = [], a11y = {};
  for (const w of [1360, 390]) for (const theme of ["light", "dark"]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: "reduce" });
    await ctx.addInitScript((t) => { try { localStorage.setItem("lgp.theme", t); } catch (e) { /* 저장 불가 */ } }, theme);
    for (const f of files) {
      const p = await ctx.newPage(), errs = [];
      p.on("pageerror", (e) => errs.push(e.message));
      p.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
      await p.goto("http://127.0.0.1:" + srv.address().port + "/" + f);
      await p.waitForTimeout(800);
      const r = await p.evaluate(() => ({
        theme: document.documentElement.getAttribute("data-theme"),
        over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        /* 글 안에서 숫자가 들어가야 할 자리가 비어 있는지 */
        empty: Array.prototype.slice.call(document.querySelectorAll("p b[id], p span[id], li b[id], .callout b[id]"))
          .filter((e) => !e.textContent.trim() && !e.closest("[hidden]") && e.getAttribute("role") !== "status" && e.getClientRects().length).map((e) => e.id)
      }));
      const e = errs.filter((x) => !/fonts\.g|ERR_NAME|net::|Failed to load resource/.test(x));
      const tag = w + " " + theme + " " + f;
      if (r.theme !== theme) bad.push(tag + ": 테마가 적용되지 않음");
      if (r.over > 1) bad.push(tag + ": 가로 넘침 " + r.over + "px");
      if (r.empty.length) bad.push(tag + ": 빈 숫자 자리 " + r.empty.join(","));
      if (e.length) bad.push(tag + ": " + e.join(" | ").slice(0, 200));
      if (axeSrc && w === 1360) {
        await p.evaluate(() => document.querySelectorAll("[data-rv]").forEach((el) => el.classList.add("in")));
        await p.evaluate(axeSrc);
        const v = await p.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] } })).violations.map((x) => [x.id, x.impact, x.nodes.length, x.nodes[0].html.slice(0, 100)]));
        v.forEach((x) => { const k = x[0] + " [" + x[1] + "]"; a11y[k] = a11y[k] || []; a11y[k].push(theme + " " + f + " ×" + x[2] + "  " + x[3]); });
      }
      if (w === 1360 && theme === "light") for (const mw of [1081, 1360, 1920]) {
        await p.setViewportSize({ width: mw, height: 900 });
        (await p.evaluate(checkMenus)).forEach((x) => bad.push(mw + " " + f + ": " + x));
      }
      await p.close();
    }
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(bad.length ? bad.join("\n") : "화면 점검 통과: " + files.length + "개 페이지 × 4 (넓은 화면·휴대폰 × 밝은·어두운 화면)");
  if (withAxe) {
    const keys = Object.keys(a11y);
    if (!keys.length) console.log("접근성 자동 검사 통과: " + files.length + "개 페이지 × 2 (밝은·어두운 화면), 위반 0건");
    keys.forEach((k) => { console.log("\n접근성 " + k + " — " + a11y[k].length + "곳"); a11y[k].slice(0, 5).forEach((s) => console.log("  " + s)); });
    if (keys.length) process.exitCode = 1;
  }
  if (bad.length) process.exitCode = 1;
})();
