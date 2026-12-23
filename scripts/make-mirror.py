"""사내 공유용 미러 묶음 만들기: 실무 도구·아이디어·업무 노트만, 이력·구직 관련 내용과 포트폴리오 주소는 뺀다.

실행: python3 scripts/make-mirror.py      → dist/mirror/ 폴더와 dist/업무도구_아이디어_모음.zip
- 넣는 페이지: site-map.json의 kind가 도구·아이디어·노트인 페이지(메모리 시나리오처럼 상장사 적정주가를 담은 페이지는 EXCLUDE로 뺌)
- 빼는 것: 상단 메뉴(새 메뉴로 바꿈), 하단 '이어서 볼 것'(경로·경력 연결·경력 요약 PDF), og/twitter 메타(포트폴리오 주소),
  제외한 페이지로 가는 링크(글자만 남김), M&A 절차 지도의 '제 경력' 표시
- 원본을 고치면 다시 실행해 묶음을 새로 만든다. dist/는 저장소에 올리지 않는다(.gitignore).
"""
import html, json, os, re, shutil, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "dist", "mirror")
ZIP = os.path.join(ROOT, "dist", "업무도구_아이디어_모음.zip")
MAP = json.load(open(os.path.join(ROOT, "scripts", "site-map.json"), encoding="utf-8"))
KINDS = ("도구", "아이디어", "노트")
EXCLUDE = {"mem-scenario.html", "ai-workflow.html"}   # 상장사 주가·적정주가를 다루는 페이지, 이 저장소를 설명하는 페이지
# 화면이 누를 때 불러오는 라이브러리는 HTML에 적혀 있지 않으므로 따로 담는다
LAZY = {"assets/sqlrun.js": ["sql-wasm-inline.js", "sql.js-LICENSE"], "assets/xlsx-out.js": ["write-excel-file.min.js", "write-excel-file-LICENSE"]}
PAGES = [p for p in MAP["pages"] if p["kind"] in KINDS and p["file"] not in EXCLUDE]
INC = {p["file"] for p in PAGES}
# 메뉴 묶음 = 직무 갈래(2026-12-09 재분류로 menus가 roles[].groups로 바뀜). 도구·아이디어·노트만 남긴다
GROUPS = [(r["name"], [f for _, fs in r["groups"] for f in fs], r["id"]) for r in MAP["roles"]]
GROUPS = [(g, [f for f in fs if f in INC], rid) for g, fs, rid in GROUPS]
GROUPS = [(g, fs, rid) for g, fs, rid in GROUPS if fs]
FIND = re.search(r'<a class="nav-find".*?</a>', open(os.path.join(ROOT, "tools", "index.html"), encoding="utf-8").read(), re.S).group(0)   # 찾기 단추는 원본과 같은 것
BAN = re.compile(r"lgppeople|github\.io/portfolio|이력서|구직|이직|면접|경력 요약|제 경력")


def esc(t):
    return html.escape(t, quote=False)


def nav(cur):
    a = lambda href, t, on=False: '      <a href="%s"%s>%s</a>\n' % (href, ' aria-current="page"' if on else "", t)
    out = '    <nav class="site-nav grouped" aria-label="모음">\n' + a("../index.html", "모음")
    for g, fs, rid in GROUPS:
        cls = ("nav-g cur r-" if cur in fs else "nav-g r-") + rid
        links = "".join('<a href="%s"%s>%s</a>' % (f, ' aria-current="page"' if f == cur else "", esc(next(p["title"] for p in PAGES if p["file"] == f))) for f in fs)
        out += '      <details class="%s"><summary>%s</summary><div class="nav-m"><div><span class="nav-h">%s</span>%s</div></div></details>\n' % (cls, esc(g.split(" ")[0] if g != "분석·보고 노트" else "노트"), esc(g), links)
    return out + "      " + FIND.replace('href="index.html"', 'href="../index.html"') + "\n    </nav>\n"


BRAND = '<a class="brand" href="%s"><span class="mono">FP</span><b>업무 도구·아이디어</b><span>재무기획 · 이기표</span></a>'


def unlink(m, keep):
    """<a href=...>내용</a>: 남길 링크면 그대로, 아니면 내용만"""
    href, inner = m.group(3), m.group(4)
    if keep(href):
        return m.group(0)
    return inner


def keep_href(href, in_tools):
    if href.startswith("#") or href.startswith("mailto:"):
        return True
    if re.match(r"https?://", href):
        return not re.search(r"lgppeople|github\.io/portfolio", href)
    path = href.split("#")[0]
    if in_tools:
        if path in INC:
            return True
        if path in ("../index.html", "index.html"):
            return True
        if path.startswith("../assets/data/"):   # 내려받기 자료(예: 전표 종합 분석의 예시 zip)는 함께 담는다
            return True
        return False
    return path.startswith("tools/") and path[6:] in INC


def transform(s, f):
    s = re.sub(r'\s*<meta (property="og:[^"]*"|name="twitter:[^"]*")[^>]*>', "", s)
    s = re.sub(r'\s*<link rel="canonical"[^>]*>', "", s)
    s = re.sub(r'<nav class="site-nav grouped" aria-label="사이트">\n.*?    </nav>\n', nav(f), s, flags=re.S)
    s = re.sub(r'<a class="brand" href="[^"]*">.*?</a>', BRAND % "../index.html", s, count=1, flags=re.S)
    s = re.sub(r"<!-- build:line -->.*?<!-- /build:line -->\n?", "", s, flags=re.S)
    s = re.sub(r"\s*<!-- build:flow -->.*?<!-- /build:flow -->", "", s, flags=re.S)
    s = re.sub(r'<footer class="site-foot">.*?</footer>',
               '<footer class="site-foot">\n  <div class="wrap wide"><span>사내 공유용 모음 · 예시 숫자는 가상이며 회사 실적이 아닙니다</span><a href="../index.html">← 모음으로</a></div>\n</footer>', s, flags=re.S)
    s = re.sub(r'(<a\b[^>]*?href=(["\']))([^"\']*)\2[^>]*>(.*?)</a>', lambda m: unlink(m, lambda h: keep_href(h, True)), s, flags=re.S)
    s = s.replace('href="index.html"', 'href="../index.html"')
    # 페이지별 손질
    if f == "ma-process.html":
        s = re.sub(r'\s*<aside class="sc-mine".*?</aside>', "", s, flags=re.S)
        s = s.replace(' data-mine="related"', "").replace('<span class="mk" aria-label="관련 경험">○</span>', '<span class="mk"></span>').replace(" has-mine", "")
        s = re.sub(r'\s*<span class="key"><b>○</b>관련 경험[^<]*</span>', "", s)
        s = s.replace('<span id="mine-count"></span>', '<span id="mine-count" hidden></span>')
        s = re.sub(r'<label for="only-mine"><input type="checkbox" id="only-mine">[^<]*</label>', '<input type="checkbox" id="only-mine" hidden>', s)
        s = s.replace("것을 적고, 제가 일한 단계를 표시했습니다.", "것을 적었습니다.")
        s = s.replace(" 제 경력 표시는 이력서에 적은 업무만 반영했고, 비밀유지 의무가 있는 거래는 표시하지 않았습니다.", "")
    if f == "idea-vibe.html":
        s = s.replace("이 포트폴리오의 도구", "이 모음의 도구")
    if f == "sources.html":
        s = re.sub(r" 이 사이트의 삼성전자·업종별·합병 사례 분석이 모두 DART 원문 쪽수를 답니다\.", "", s)
    if f == "charts.html":
        # 차트 갤러리 카드의 '이 사이트에서' 링크가 제외한 페이지면 글자만, 문구는 '적용하면 좋은 곳'으로
        s = re.sub(r'"([a-z0-9-]+\.html)", "([^"]*)", (true|false)\]', lambda m: m.group(0) if m.group(1) in INC else '"", "%s", false]' % m.group(2), s)
        s = s.replace('F.el("a", { href: it[6], text: it[7] })', '(it[6] ? F.el("a", { href: it[6], text: it[7] }) : F.el("span", { text: it[7] }))')
    if f == "pl-report.html":
        s = re.sub(r"\s*전체 코드는 저장소의 [^.。]*?\.(?=</p>|\s)", "", s)
    return s


def assets_of(s):
    return set(re.findall(r'(?:src|href)="\.\./(assets/[^"#?]+)"', s))


def main():
    if os.path.exists(OUT):
        shutil.rmtree(OUT)
    os.makedirs(os.path.join(OUT, "tools"))
    need = {"assets/site.css", "assets/report.css", "assets/theme.js", "assets/ui.js", "assets/hub.css", "assets/favicon-64.png", "assets/apple-touch-icon.png"}
    need |= {"assets/thumb/%s.webp" % f[:-5] for f in INC if os.path.exists(os.path.join(ROOT, "assets", "thumb", f[:-5] + ".webp"))}
    problems = []
    for p in PAGES:
        f = p["file"]
        s = transform(open(os.path.join(ROOT, "tools", f), encoding="utf-8").read(), f)
        need |= assets_of(s)
        for m in BAN.finditer(re.sub(r"<script[^>]*>.*?</script>", "", s, flags=re.S)):
            problems.append((f, s[max(0, m.start() - 40):m.end() + 40].replace("\n", " ")))
        for h in re.findall(r'href="(?!https?:)([^"#]+\.html)', s):
            if h not in INC and h not in ("../index.html",):
                problems.append((f, "link " + h))
        open(os.path.join(OUT, "tools", f), "w", encoding="utf-8").write(s)
    for a, files in LAZY.items():
        if a in need:
            need |= {"assets/vendor/" + v for v in files}
    for a in sorted(need):
        src = os.path.join(ROOT, a)
        if os.path.exists(src):
            os.makedirs(os.path.dirname(os.path.join(OUT, a)), exist_ok=True)
            shutil.copy2(src, os.path.join(OUT, a))
        else:
            problems.append(("asset", "missing " + a))
    # 아이디어 카드의 관련 페이지 링크: 제외한 페이지는 목록에서 뺀다(빈 목록이면 화면이 '관련 페이지' 줄을 그리지 않음)
    ip = os.path.join(OUT, "assets", "engines", "ideas.js")
    if os.path.exists(ip):
        t = open(ip, encoding="utf-8").read()
        t = re.sub(r'\["([a-z0-9-]+\.html)(?:#[^"]*)?", "[^"]*"\](, )?', lambda m: m.group(0) if m.group(1) in INC else "", t)
        t = re.sub(r", \]", "]", t)
        open(ip, "w", encoding="utf-8").write(t)
    up = os.path.join(OUT, "assets", "ideas.js")
    if os.path.exists(up):
        t = open(up, encoding="utf-8").read().replace("lk.appendChild(p); body.appendChild(lk);", "lk.appendChild(p); if (it.links.length) body.appendChild(lk);")
        open(up, "w", encoding="utf-8").write(t)
    # 찾기 창: 넣은 페이지만 담은 목록을 따로 만들고, '안내'에는 모음만 남긴다
    raw = open(os.path.join(ROOT, "assets", "site-index.js"), encoding="utf-8").read()
    idx = json.loads(raw[raw.index("window.SITE_INDEX = ") + 20:].rstrip().rstrip(";"))
    idx["pages"] = {f: v for f, v in idx["pages"].items() if f in INC}
    for r in idx["roles"]:
        r["groups"] = [[g, [f for f in fs if f in INC]] for g, fs in r["groups"]]
        r["groups"] = [g for g in r["groups"] if g[1]]
    idx["roles"] = [r for r in idx["roles"] if r["groups"]]
    open(os.path.join(OUT, "assets", "site-index.js"), "w", encoding="utf-8").write("window.SITE_INDEX = " + json.dumps(idx, ensure_ascii=False, separators=(",", ":")) + ";\n")
    fp = os.path.join(OUT, "assets", "ui.js")
    t = open(fp, encoding="utf-8").read()
    t, n = re.subn(r'\[\["\.\./index\.html", "홈"\].*?\]\]', '[["../index.html", "모음"]]', t, count=1, flags=re.S)
    if n != 1:
        problems.append(("assets/ui.js", "찾기 창의 안내 목록을 바꾸지 못함"))
    open(fp, "w", encoding="utf-8").write(t)
    # 스타일 주석의 경력 문구
    sp = os.path.join(OUT, "assets", "site.css")
    if os.path.exists(sp):
        t = open(sp, encoding="utf-8").read().replace("홈을 A4 이력서처럼", "A4 한 장으로").replace("이전·다음, 제 경력과의 연결, 만든 사람", "이전·다음과 관련 페이지")
        open(sp, "w", encoding="utf-8").write(t)
    # 스크립트·스타일 안에 경력 문구가 남았는지
    for a in sorted(need):
        if a.endswith((".js", ".css")) and BAN.search(open(os.path.join(OUT, a), encoding="utf-8").read()):
            problems.append((a, "ban " + BAN.search(open(os.path.join(OUT, a), encoding="utf-8").read()).group(0)))
    # 스크립트 안에서 제외 페이지·주소를 가리키는지
    for a in sorted(need):
        if a.endswith(".js"):
            t = open(os.path.join(OUT, a), encoding="utf-8").read()
            for m in re.finditer(r'lgppeople|github\.io/portfolio|"([a-z0-9-]+\.html)', t):
                if m.group(1) is None or (m.group(1) not in INC and m.group(1) != "index.html"):
                    problems.append((a, t[max(0, m.start() - 40):m.end() + 30].replace("\n", " ")))
    write_index()
    if os.path.exists(ZIP):
        os.remove(ZIP)
    with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED) as z:
        for d, _, fs in os.walk(OUT):
            for x in fs:
                full = os.path.join(d, x)
                z.write(full, os.path.join("업무도구_아이디어_모음", os.path.relpath(full, OUT)))
    print("pages", len(PAGES), "assets", len(need), "zip", os.path.getsize(ZIP) // 1024, "KB")
    for pr in problems:
        print("CHECK", pr)


def write_index():
    src = open(os.path.join(ROOT, "tools", "index.html"), encoding="utf-8").read()
    head = src[:src.index("</head>")]
    head = re.sub(r'\s*<meta (property="og:[^"]*"|name="twitter:[^"]*")[^>]*>', "", head)
    head = re.sub(r"<title>.*?</title>", "<title>재무기획 업무 도구·아이디어 모음</title>", head)
    head = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="재무기획·경영관리 실무 도구, 업무 개선 아이디어, 분석·보고 노트 모음">', head)
    head = head.replace("../assets/", "assets/")
    cards = []
    for g, fs, rid in GROUPS:
        items = []
        for f in fs:
            p = next(x for x in PAGES if x["file"] == f)
            m = re.search(r'<meta name="description" content="([^"]*)"', open(os.path.join(ROOT, "tools", f), encoding="utf-8").read())
            d = html.unescape(m.group(1)) if m else ""
            tags = "".join('<span class="ht">%s</span>' % esc(t) for t in p.get("kw", []))
            img = '<span class="hi"><img src="assets/thumb/%s.webp" alt="" width="420" height="264" loading="lazy" decoding="async"></span>' % f[:-5] if os.path.exists(os.path.join(ROOT, "assets", "thumb", f[:-5] + ".webp")) else ""
            items.append('        <a class="hcard r-%s" href="tools/%s">%s<span class="hk"><i></i>%s</span><h3>%s</h3><p>%s</p><span class="hts">%s</span></a>' % (rid, f, img, esc(p["kind"]), esc(p["title"]), esc(d), tags))
        cards.append('    <h2 class="hub-h2" id="g%d">%s <small>%d</small></h2>\n    <div class="hgrid">\n%s\n    </div>' % (len(cards), esc(g), len(fs), "\n".join(items)))
    body = '''<body>
<header class="site-head">
  <div class="wrap wide">
    %s
    <button type="button" class="theme-btn" id="theme-btn" aria-label="어두운 화면으로 바꾸기">어둡게</button>
  </div>
</header>
<main id="top">
  <div class="wrap wide">
    <div class="hub-head">
      <h1>재무기획 업무 <span class="nw">도구·아이디어</span> 모음</h1>
      <p>경영관리·투자 검토에 쓰는 계산 도구, 업무 개선 아이디어, 분석·보고 방법 노트를 모았습니다. 브라우저만 있으면 열리고(인터넷이 없으면 글꼴만 기본 글꼴로 바뀜), 입력값은 이 컴퓨터 밖으로 나가지 않습니다. 화면의 숫자는 모두 가상의 예시이며 회사 실적이 아닙니다.</p>
      <p class="hub-jump">%s</p>
    </div>
%s
  </div>
</main>
<footer class="site-foot">
  <div class="wrap wide"><span>사내 공유용 모음 · 작성 이기표</span><span>도구 %d개 · 아이디어 %d편 · 노트 %d편</span></div>
</footer>
</body>
</html>
''' % (BRAND % "index.html", " · ".join('<a href="#g%d">%s</a>' % (i, esc(g)) for i, (g, _, _) in enumerate(GROUPS)), "\n".join(cards),
       sum(1 for p in PAGES if p["kind"] == "도구"), sum(1 for p in PAGES if p["kind"] == "아이디어"), sum(1 for p in PAGES if p["kind"] == "노트"))
    style = "<style>\n  .nw { white-space: nowrap; } .hub-h2 { margin: 26px 0 20px; } .hub-h2 small { font-size: 15px; color: var(--muted); font-weight: 500; }\n</style>\n"
    open(os.path.join(OUT, "index.html"), "w", encoding="utf-8").write(head + style + "</head>\n" + body)


if __name__ == "__main__":
    main()
