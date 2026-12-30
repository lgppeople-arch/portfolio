/* 페이지별 링크 미리보기 이미지(1200×630) 만들기: scripts/og.html → assets/og/<이름>.png
   실행: node scripts/make-og.js [이름 ...]   (Playwright 필요, 이름을 주면 그 페이지만)
   - 제목은 각 페이지의 h1(리포트는 표지 제목), 설명은 meta description을 그대로 쓴다
   - 만든 뒤 각 HTML의 og:image, twitter:image를 새 이미지로 바꾼다
   - 오른쪽 그림은 assets/thumb/<이름>.webp(그 페이지의 실제 그래프)라서, 새 페이지는 make-thumbs.js를 먼저 돌린다. 갈래 이름과 색은 site-map.json에서 온다 */
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs");
const root = path.resolve(__dirname, "..");
const BASE = "https://lgppeople-arch.github.io/portfolio/";
const MAP = JSON.parse(fs.readFileSync(path.join(__dirname, "site-map.json"), "utf8"));
/* 페이지 → [갈래 id, '갈래 · 묶음'] */
const ROLE = {};
MAP.roles.forEach((r) => r.groups.forEach(([g, fs_]) => fs_.forEach((f) => { ROLE[f.replace(".html", "")] = [r.id, r.name + " · " + g]; })));
const STARS = ["capex-kit", "samsung", "plan-risk", "cashflow"];   /* 홈·영문·모음에 넣는 네 장 */
const thumb = (n) => ["../assets/thumb/" + n + ".webp", (ROLE[n] || [])[0]];

const PAGES = [
  ["index.html", "home", { title: "복잡한 사업을 재무로 읽고,<br><em>정량적 가치평가와 실무 도구</em>로<br>투자 의사결정을 돕는 기획자", label: "반도체 부품 · 건설소재 제조업 재무기획 6년", size: 62, noDesc: true }],
  ["en.html", "en", { title: "Reading complex businesses<br>through finance", label: "Financial planning portfolio · English summary", size: 58, noDesc: true }],
  ["tools/index.html", "hub", { label: "도구 · 리포트 · 노트 모음" }],
  ["tools/guide.html", "guide", { label: "참고" }],
  ["tools/checks.html", "checks", { label: "참고" }],
  ["tools/roles.html", "roles", { label: "직무별 역량 지도" }],
  ["tools/kpi-tree.html", "kpi-tree", { label: "실무 도구" }],
  ["tools/plan-risk.html", "plan-risk", { label: "실무 도구" }],
  ["tools/budget-opt.html", "budget-opt", { label: "실무 도구" }],
  ["tools/pl-report.html", "pl-report", { label: "실무 도구" }],
  ["tools/co-close.html", "co-close", { label: "실무 도구" }],
  ["tools/sap-co-manual.html", "sap-co-manual", { label: "분석·보고 노트" }],
  ["tools/forecast.html", "forecast", { label: "실무 도구" }],
  ["tools/ai-workflow.html", "ai-workflow", { label: "방법 노트" }],
  ["tools/case-capex.html", "case-capex", { label: "사례 리포트" }],
  ["tools/cashflow.html", "cashflow", { label: "실무 도구" }],
  ["tools/bu-pl.html", "bu-pl", { label: "실무 도구" }],
  ["tools/mgmt-kit.html", "mgmt-kit", { label: "실무 도구" }],
  ["tools/cost-stats.html", "cost-stats", { label: "실무 도구" }],
  ["tools/mbo-kpi.html", "mbo-kpi", { label: "실무 도구" }],
  ["tools/cash-13w.html", "cash-13w", { label: "실무 도구" }],
  ["tools/capital.html", "capital", { label: "실무 도구" }],
  ["tools/doa.html", "doa", { label: "실무 도구" }],
  ["tools/capex-kit.html", "capex-kit", { label: "실무 도구" }],
  ["tools/asset-kit.html", "asset-kit", { label: "실무 도구" }],
  ["tools/ma-process.html", "ma-process", { label: "실무 도구" }],
  ["tools/ma-valuation.html", "ma-valuation", { label: "실무 도구" }],
  ["tools/holdco-nav.html", "holdco-nav", { label: "실무 도구" }],
  ["tools/fx-hedge.html", "fx-hedge", { label: "실무 도구" }],
  ["tools/mem-scenario.html", "mem-scenario", { label: "실무 도구" }],
  ["tools/fsa.html", "fsa", { label: "분석 리포트" }],
  ["tools/semi-cycle.html", "semi-cycle", { label: "분석 리포트" }],
  ["tools/equip-map.html", "equip-map", { label: "연구과제" }],
  ["tools/equip-cos.html", "equip-cos", { label: "기업 분석" }],
  ["tools/mna-screen.html", "mna-screen", { label: "개인 프로젝트" }],
  ["tools/ideas.html", "ideas", { label: "아이디어 노트" }],
  ["tools/trade-lead.html", "trade-lead", { label: "데이터 분석" }],
  ["tools/capex-postmortem.html", "capex-postmortem", { label: "분석 리포트" }],
  ["tools/lg-exit.html", "lg-exit", { label: "분석 리포트" }],
  ["tools/capex-panel.html", "capex-panel", { label: "데이터 분석" }],
  ["tools/samsung.html", "samsung", { label: "분석 리포트" }],
  ["tools/cxmt.html", "cxmt", { label: "분석 리포트" }],
  ["tools/reading.html", "reading", { label: "분석 리포트" }],
  ["tools/semi-cos.html", "semi-cos", { label: "분석 리포트" }],
  ["tools/coway.html", "coway", { label: "분석 리포트" }],
  ["tools/dsme.html", "dsme", { label: "분석 리포트" }],
  ["tools/ifrs18.html", "ifrs18", { label: "분석 리포트" }],
  ["tools/kiko.html", "kiko", { label: "분석 리포트" }],
  ["tools/sectors.html", "sectors", { label: "분석 리포트" }],
  ["tools/ma-case.html", "ma-case", { label: "분석 리포트" }],
  ["tools/pe-buyout.html", "pe-buyout", { label: "분석 리포트" }],
  ["tools/charts.html", "charts", { label: "분석·보고 노트" }],
  ["tools/sources.html", "sources", { label: "분석·보고 노트" }],
  ["tools/stats-notes.html", "stats-notes", { label: "분석·보고 노트" }],
  ["tools/pro-methods.html", "pro-methods", { label: "분석·보고 노트" }],
  ["tools/rules-note.html", "rules-note", { label: "분석·보고 노트" }],
  ["tools/ledger-report.html", "ledger-report", { label: "실무 도구" }],
  ["tools/naura-kematek.html", "naura-kematek", { label: "분석 리포트" }],
  ["tools/mgmt-methods.html", "mgmt-methods", { label: "분석·보고 노트" }],
  ["tools/profit-var.html", "profit-var", { label: "데이터 분석" }],
];
const unesc = (t) => t.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"');
const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

(async () => {
  fs.mkdirSync(path.join(root, "assets", "og"), { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.goto("file://" + path.join(root, "scripts", "og.html"), { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready);
  const only = process.argv.slice(2);
  for (const [file, name, o] of PAGES) {
    if (only.length && !only.includes(name)) continue;
    const src = fs.readFileSync(path.join(root, file), "utf8");
    const h1 = (src.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || "";
    const desc = unesc((src.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "");
    const title = o.title || esc(unesc(h1.replace(/<(?!br\s*\/?>)[^>]+>/g, "")).trim()).replace(/&lt;br&gt;/g, "<br>");
    const has = fs.existsSync(path.join(root, "assets", "thumb", name + ".webp"));
    const d = { kick: (ROLE[name] || [])[1] || "", role: (ROLE[name] || [])[0], title: title, desc: o.noDesc ? "" : desc, label: o.label, size: o.size, pics: (has ? [name] : STARS).map(thumb) };
    await p.evaluate((x) => window.fill(x), d);
    await p.screenshot({ path: path.join(root, "assets", "og", name + ".png") });
    /* 페이지의 og:image를 새 이미지로 */
    const url = BASE + "assets/og/" + name + ".png";
    let s = src.replace(/<meta property="og:image" content="[^"]*">/, '<meta property="og:image" content="' + url + '">');
    if (!/name="twitter:image"/.test(s)) s = s.replace(/(<meta name="twitter:card" content="summary_large_image">)/, '$1\n<meta name="twitter:image" content="' + url + '">');
    else s = s.replace(/<meta name="twitter:image" content="[^"]*">/, '<meta name="twitter:image" content="' + url + '">');
    const alt = '<meta property="og:image:alt" content="' + esc(unesc(title.replace(/<br\s*\/?>/g, " ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim())) + '">';
    if (!/property="og:image:alt"/.test(s)) s = s.replace(/(<meta property="og:image:height" content="630">)/, '$1\n' + alt);
    else s = s.replace(/<meta property="og:image:alt" content="[^"]*">/, alt);
    if (s !== src) fs.writeFileSync(path.join(root, file), s);
    console.log("og", name);
  }
  await b.close();
})();
