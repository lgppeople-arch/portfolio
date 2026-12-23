"""사이트 지도(scripts/site-map.json) 하나에서 여러 페이지에 흩어진 목록을 다시 만든다.
실행: python3 scripts/build-site.py        (--check 를 붙이면 고치지 않고, 고칠 것이 있으면 1로 끝난다)

만드는 것
  1. tools/*.html 상단 메뉴(직무 다섯 갈래 드롭다운: 전략·재무·경영관리·관리회계·플러스알파, 현재 페이지 표시)
  2. tools/index.html 도구·리포트 모음: 직무 버튼, 카드(직무·키워드), 개수 문구, 읽는 경로
  2-1. tools/roles.html 직무별 역량 지도: 직무 × 공고 키워드 × 경력 근거·사이트 근거 표
  3. tools/*.html 하단 '이어서 볼 것': 읽는 경로의 이전·다음, 제 경력과의 연결, 함께 보면 좋은 것, 만든 사람
  4. 404.html 의 비슷한 주소 제안 목록
카드 설명은 각 페이지의 meta description을 그대로 쓴다. 합친 페이지의 옛 주소(<meta name="moved-to">)는 건드리지 않는다. 새 페이지를 만들면 site-map.json에 한 줄을 더하고 이 스크립트를 돌린다."""
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOOLS = os.path.join(ROOT, "tools")
MAP = json.load(open(os.path.join(ROOT, "scripts", "site-map.json"), encoding="utf-8"))
PAGES = {p["file"]: p for p in MAP["pages"]}
CHECK = "--check" in sys.argv
changed = []


def esc(t):
    return html.escape(t, quote=False)


def nav_title(f):
    p = PAGES[f]
    return p.get("nav", p["title"])


def read(path):
    return open(path, encoding="utf-8").read()


def write(path, old, new):
    if old == new:
        return
    changed.append(os.path.relpath(path, ROOT))
    if not CHECK:
        open(path, "w", encoding="utf-8").write(new)


def between(s, name, body, path):
    """<!-- build:name --> 와 <!-- /build:name --> 사이를 바꾼다."""
    a, b = "<!-- build:%s -->" % name, "<!-- /build:%s -->" % name
    if a not in s or b not in s:
        sys.exit("%s: 표시 %s 가 없습니다" % (path, a))
    i, j = s.index(a) + len(a), s.index(b)
    return s[:i] + body + s[j:]


def description(f):
    m = re.search(r'<meta name="description" content="([^"]*)"', read(os.path.join(TOOLS, f)))
    return html.unescape(m.group(1)) if m else ""


def short(f):
    return PAGES[f].get("short", nav_title(f))


ROLE_OF = {f: (r, h) for r in MAP["roles"] for h, g in r["groups"] for f in g}
PATH_OF = {f: x for x in MAP["paths"] for f, _ in x["steps"]}


# ---------- 1. 상단 메뉴 ----------
def menu(label, groups, cur, rid=""):
    files = [f for _, g in groups for f in g]
    cls = ("nav-g cur" if cur in files else "nav-g") + (" r-" + rid if rid else "")
    wide = {1: "", 2: " two"}.get(len(groups), " three")
    cols = "".join(
        '<div><span class="nav-h">%s</span>%s</div>' % (
            esc(h), "".join('<a href="%s"%s>%s</a>' % (f, ' aria-current="page"' if f == cur else "", esc(nav_title(f))) for f in g))
        for h, g in groups)
    allx = ('<a class="nav-all" href="roles.html"%s>직무별 역량 지도 →</a>' % (' aria-current="page"' if cur == "roles.html" else "")
            + '<a class="nav-all" href="index.html"%s>전체 모음 →</a>' % (' aria-current="page"' if cur == "index.html" else ""))
    return '      <details class="%s"><summary>%s</summary><div class="nav-m%s">%s%s</div></details>\n' % (cls, label, wide, cols, allx)


def nav(cur):
    a = lambda f, t: '      <a href="%s"%s>%s</a>\n' % (f, ' aria-current="page"' if f == cur else "", t)
    return ('    <nav class="site-nav grouped" aria-label="사이트">\n' + a("../index.html", "홈")
            + "".join(menu(esc(r["name"]), r["groups"], cur, r["id"]) for r in MAP["roles"])
            + a("roles.html", '직무<span class="wide-only"> 지도</span>') + a("checks.html", "검산")
            + '      <a href="../en.html" lang="en">EN</a>\n      ' + FIND.format("index.html") + '\n    </nav>\n')


# 찾기 단추: 넓은 화면에서는 '찾기', 휴대폰에서는 '메뉴'가 된다. assets/ui.js가 창을 열고, 스크립트가 없으면 모음으로 간다.
FIND = ('<a class="nav-find" href="{}" data-ui="find"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/>'
        '<path d="M15.5 15.5L21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span class="w">찾기</span><span class="n">메뉴</span><kbd>/</kbd></a>')


# ---------- 1-1. 노선 띠: 이 페이지가 어느 직무이고, 읽는 경로의 몇 번째인지 ----------
def line(cur):
    if cur not in PAGES:
        return ""
    r, h = ROLE_OF.get(cur, (None, ""))
    left = ('<a class="ln-r" href="index.html#line-%s"><i></i>%s</a><span class="ln-g">%s</span>' % (r["id"], esc(r["name"]), esc(h))) if r else '<a class="ln-r" href="index.html"><i></i>전체 모음</a>'
    x, right = PATH_OF.get(cur), ""
    if x:
        fs = [f for f, _ in x["steps"]]
        k = fs.index(cur)
        dots = "".join('<li class="%s"><a href="%s" title="%s"%s><span class="sr">%s</span></a></li>' % (
            "cur" if f == cur else "done" if i < k else "", f, html.escape(short(f), quote=True), ' aria-current="step"' if f == cur else "", esc(short(f))) for i, f in enumerate(fs))
        nxt = '<a class="ln-n" href="%s"><span>다음</span> %s →</a>' % (fs[k + 1], esc(short(fs[k + 1]))) if k + 1 < len(fs) else '<a class="ln-n" href="index.html#map">다른 경로 →</a>'
        right = '<div class="ln-p"><a class="ln-pn" href="index.html#path-%s">%s <b>%d/%d</b></a><ol>%s</ol>%s</div>' % (x["id"], esc(x["name"]), k + 1, len(fs), dots, nxt)
    return '<nav class="rline%s" aria-label="직무와 읽는 경로"><div class="wrap wide">%s%s</div></nav>' % (" r-" + r["id"] if r else "", left, right)


# ---------- 2. 모음 ----------
def role_id(name):
    return next((r["id"] for r in MAP["roles"] if r["name"] == name), "")


def hub_map():
    """노선도: 직무가 노선, 페이지가 역. 읽는 경로는 assets/hub.js가 이 역들을 이어 그린다."""
    out = []
    ln = max(12, max(sum(len(g) for h, g in r["groups"]) for r in MAP["roles"]))   # 한 줄의 역 수: 가장 긴 노선에 맞춘다
    for r in MAP["roles"]:
        st = []
        for h, g in r["groups"]:
            for i, f in enumerate(g):
                st.append('<li data-p="%s">%s<a href="%s"><i></i><span>%s</span></a></li>' % (
                    f, "<em>%s</em>" % esc(h) if i == 0 else "", f, esc(short(f))))
        out.append('        <section class="mline r-%s" id="line-%s"><h3><a href="roles.html#role-%s">%s</a> <small>%d곳</small></h3><ol style="--ln: %d">%s</ol></section>' % (
            r["id"], r["id"], r["id"], esc(r["name"]), len(st), ln, "".join(st)))
    return "\n" + "\n".join(out) + "\n      "


def hub_trips():
    return "\n" + "".join('        <a href="#path-%s" data-trip="%s">%s <small>%d</small></a>\n' % (x["id"], x["id"], esc(x["name"]), len(x["steps"])) for x in MAP["paths"]) + "      "


def hub_cards(pages=None, up="../", at=""):
    out = []
    # 큰 카드(먼저 볼 것) 사이에 작은 카드가 끼면 줄이 어긋나므로 앞에 모은다
    for p in sorted(pages or MAP["pages"], key=lambda x: not x.get("star")):
        tags = "".join('<span class="ht">%s</span>' % esc(x) for x in p.get("kw", []))
        star = ' <b class="star">먼저 볼 것</b>' if p.get("star") else ""
        star += ' <b class="wip">연구과제</b>' if p.get("research") else ""
        role = (esc(p["role"]) + " · ") if p.get("role") else ""
        name = p["file"][:-5]
        img = ""
        if os.path.exists(os.path.join(ROOT, "assets", "thumb", name + ".webp")):
            img = '<span class="hi"><img src="%sassets/thumb/%s.webp" alt="" width="420" height="264" loading="lazy" decoding="async"></span>' % (up, name)
        cls = "hcard" + (" r-" + role_id(p["role"]) if p.get("role") else "") + (" top" if p.get("star") else "")
        out.append('        <a class="%s" href="%s" data-f="%s" data-k="%s">%s\n          <span class="hk"><i></i>%s%s%s</span>\n          <h3>%s</h3>\n          <p>%s</p>\n          <span class="hts">%s</span>\n        </a>' % (
            cls, at + p["file"], html.escape(p.get("role", ""), quote=True), p["kind"], img, role, p["kind"], star, esc(p["title"]), html.escape(description(p["file"]), quote=True), tags))
    return "\n" + "\n".join(out) + "\n    "


def hub_chips():
    n = lambda f: sum(1 for p in MAP["pages"] if not f or p.get("role") == f)
    b = lambda f, t, on: '        <button type="button"%s data-f="%s" aria-pressed="%s">%s <small>%d</small></button>\n' % (' class="r-%s"' % role_id(f) if f else "", html.escape(f, quote=True), on, esc(t), n(f))
    return "\n" + b("", "전체", "true") + "".join(b(r["name"], r["name"], "false") for r in MAP["roles"]) + "      "


def kw_pages(k):
    return [p["file"] for p in MAP["pages"] if k in p.get("kw", [])]


def roles_matrix():
    """roles.html: 직무 다섯 갈래 × 공고 키워드 × (공개한 경력 근거, 포트폴리오 근거)."""
    out = []
    for r in MAP["roles"]:
        rows = []
        for k, career in r["kw"]:
            fs = kw_pages(k)
            if career and fs:
                st, cls = "경력 + 구현", "both"
            elif career:
                st, cls = "경력만", "career"
            elif fs:
                st, cls = "구현만", "built"
            else:
                st, cls = "보강할 곳", "gap"
            links = "".join('<a href="%s">%s</a>' % (f, esc(nav_title(f))) for f in fs) or '<span class="none">아직 없음</span>'
            rows.append('<tr class="%s"><th scope="row">%s</th><td class="st"><span>%s</span></td><td>%s</td><td class="lk">%s</td></tr>' % (
                cls, esc(k), st, esc(career) if career else '<span class="none">공개한 경력에 없음</span>', links))
        groups = "".join('<li><b>%s</b> %s</li>' % (esc(h), " · ".join('<a href="%s">%s</a>' % (f, esc(nav_title(f))) for f in g)) for h, g in r["groups"])
        out.append(
            '      <section class="role" id="role-%s" aria-labelledby="role-%s-h">\n        <div class="role-h"><span class="rk">%s · <span lang="en">%s</span></span><h2 id="role-%s-h">%s</h2><p>%s</p></div>\n'
            '        <div class="scroll"><table class="rmx"><thead><tr><th scope="col">공고 키워드</th><th scope="col">근거</th><th scope="col">실무 경력(홈에 공개한 것)</th><th scope="col">이 사이트에서 해 본 것</th></tr></thead><tbody>%s</tbody></table></div>\n'
            '        <ul class="role-g">%s</ul>\n      </section>' % (
                r["id"], r["id"], esc(r["job"]), esc(r["en"]), r["id"], esc(r["name"]), esc(r["ask"]), "".join(rows), groups))
    return "\n" + "\n".join(out) + "\n      "


def hub_paths():
    out = []
    for i, path in enumerate(MAP["paths"]):
        steps = "".join('<li class="%s"><a href="%s"><small>%s</small>%s</a></li>' % (
            "r-" + ROLE_OF[f][0]["id"] if f in ROLE_OF else "", f, esc(lab), esc(short(f))) for f, lab in path["steps"])
        out.append('        <article class="pcard" id="path-%s"><div class="ph"><h3>%s</h3><p>%s</p><a class="btn" href="%s">1단계부터 보기 →</a></div><ol>%s</ol></article>' % (
            path["id"], esc(path["name"]), esc(path["why"]), path["steps"][0][0], steps))
    return "\n" + "\n".join(out) + "\n      "


def count(kind):
    return sum(1 for p in MAP["pages"] if p["kind"] == kind)


# ---------- 3. 이어서 볼 것 ----------
def flow(cur):
    p = PAGES.get(cur)
    path = next((x for x in MAP["paths"] if any(f == cur for f, _ in x["steps"])), None)
    parts = []
    if path:
        files = [f for f, _ in path["steps"]]
        k = files.index(cur)
        steps = "".join(
            ('<li class="cur" aria-current="step"><span>%s</span></li>' % esc(lab)) if f == cur else ('<li><a href="%s">%s</a></li>' % (f, esc(lab)))
            for f, lab in path["steps"])
        prev = ('<a class="fprev" href="%s"><small>← 이전 단계</small>%s</a>' % (files[k - 1], esc(nav_title(files[k - 1])))) if k > 0 else '<span class="fprev none"><small>경로의 첫 단계</small>여기서 시작합니다</span>'
        nxt = ('<a class="fnext" href="%s"><small>다음 단계 →</small>%s</a>' % (files[k + 1], esc(nav_title(files[k + 1])))) if k + 1 < len(files) else '<a class="fnext" href="index.html#paths"><small>경로의 마지막 단계</small>다른 읽는 경로 보기 →</a>'
        parts.append(
            '      <div class="trail-path">\n        <span class="fk">읽는 경로 · <a href="index.html#path-%s">%s</a> <b>%d</b> / %d</span>\n        <ol class="fsteps">%s</ol>\n        <div class="fnav">%s%s</div>\n      </div>\n' % (
                path["id"], esc(path["name"]), k + 1, len(files), steps, prev, nxt))
    side = []
    if p and p.get("career"):
        side.append('<div><span class="fk">제 경력과의 연결</span><p>%s</p></div>' % esc(p["career"]))
    if p and p.get("more"):
        side.append('<div><span class="fk">함께 보면 좋은 것</span><ul>%s</ul></div>' % "".join('<li><a href="%s">%s</a></li>' % (html.escape(h, quote=True), esc(t)) for h, t in p["more"]))
    if side:
        parts.append('      <div class="trail-side">%s</div>\n' % "".join(side))
    top = ('    <div class="trail-top">\n' + "".join(parts) + "    </div>\n") if parts else ""
    me = ('    <div class="trail-me"><span><b>이기표</b> 재무기획 · 전략기획 포트폴리오</span><span class="fl">'
          '<a href="../index.html#brief">3분 요약</a><a href="../assets/docs/lee-gipyo-profile.pdf" download="이기표_경력요약.pdf">경력 요약 PDF</a>'
          '<a href="index.html#paths">읽는 경로</a><a href="../index.html#contact">연락</a></span></div>\n')
    return '\n<section class="trail" aria-label="이어서 볼 것">\n  <div class="wrap wide">\n' + top + me + "  </div>\n</section>\n"


# ---------- 실행 ----------
def moved(f):
    """합친 페이지의 옛 주소(새 위치로 넘기는 안내 페이지). 지도·메뉴·하단 연결 대상이 아니다."""
    return '<meta name="moved-to"' in read(os.path.join(TOOLS, f))


on_disk = sorted(f for f in os.listdir(TOOLS) if f.endswith(".html") and not moved(f))
missing = [f for f in on_disk if f != "index.html" and f not in PAGES]
ghost = [f for f in PAGES if f not in on_disk]
if missing or ghost:
    sys.exit("site-map.json 과 tools/ 가 다릅니다. 지도에 없음: %s / 파일 없음: %s" % (missing, ghost))
in_path = [f for x in MAP["paths"] for f, _ in x["steps"]]
if len(in_path) != len(set(in_path)):
    sys.exit("한 페이지가 두 경로에 들어 있습니다")

for f in on_disk:
    path = os.path.join(TOOLS, f)
    s0 = s = read(path)
    m = re.search(r'    <nav class="site-nav grouped" aria-label="사이트">\n.*?    </nav>\n', s, re.S)
    if not m:
        sys.exit(f + ": 상단 메뉴를 찾지 못했습니다")
    s = s[:m.start()] + nav(f) + s[m.end():]
    if f != "index.html":
        a, b = "<!-- build:line -->", "<!-- /build:line -->"
        if a in s:
            s = between(s, "line", line(f), f)
        else:
            s = s.replace("</header>\n", "</header>\n" + a + line(f) + b + "\n", 1)
    if f == "index.html":
        s = between(s, "map", hub_map(), f)
        s = between(s, "trips", hub_trips(), f)
        s = between(s, "cards", hub_cards(), f)
        s = between(s, "chips", hub_chips(), f)
        s = between(s, "paths", hub_paths(), f)
        s = between(s, "counts", "실무 도구 %d개, 분석 리포트 %d편, 분석·보고 노트 %d편, 아이디어 노트 %d편(이 가운데 아직 진행 중인 연구과제 %d편)" % (count("도구"), count("리포트"), count("노트"), count("아이디어"), sum(1 for p in MAP["pages"] if p.get("research"))), f)
        s = between(s, "total", str(len(MAP["pages"])), f)
    else:
        if f == "roles.html":
            s = between(s, "roles", roles_matrix(), f)
        a, b = "<!-- build:flow -->", "<!-- /build:flow -->"
        if a in s:
            s = between(s, "flow", flow(f), f)
        else:
            if s.count('<footer class="site-foot">') != 1:
                sys.exit(f + ": 바닥글을 찾지 못했습니다")
            s = s.replace('<footer class="site-foot">', a + flow(f) + b + "\n\n" + '<footer class="site-foot">')
    write(path, s0, s)

# 홈: '먼저 볼 것' 가운데 큰 카드로 따로 소개한 두 편을 뺀 나머지, 찾기 단추
path = os.path.join(ROOT, "index.html"); s0 = read(path)
home_stars = [p for p in MAP["pages"] if p.get("star") and 'class="rcard feature" href="tools/%s"' % p["file"] not in s0]
s = between(s0, "stars", hub_cards(home_stars, "", "tools/"), "index.html")
write(path, s0, between(s, "find", FIND.format("tools/index.html"), "index.html"))

# '읽는 경로 N가지' 문구를 경로 수에 맞춘다(모음·홈·안내 PDF 원본)
WORD = ["영", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"]
for rel in ["tools/index.html", "index.html", "scripts/intro.html"]:
    path = os.path.join(ROOT, rel); s0 = read(path)
    write(path, s0, re.sub(r"읽는 경로 \S+ 가지", "읽는 경로 " + WORD[len(MAP["paths"])] + " 가지", s0))

# 찾기 창(assets/ui.js)이 읽는 목록
idx = {"roles": [{"id": r["id"], "name": r["name"], "groups": [[h, g] for h, g in r["groups"]]} for r in MAP["roles"]],
       "pages": {p["file"]: {"t": p["title"], "s": p.get("short", p["title"]), "k": p["kind"], "w": " ".join(p.get("kw", []) + ([p["find"]] if p.get("find") else [])), "d": description(p["file"])} for p in MAP["pages"]}}
path = os.path.join(ROOT, "assets", "site-index.js")
s0 = read(path) if os.path.exists(path) else ""
write(path, s0, "/* scripts/build-site.py가 만든다. 직접 고치지 않는다 */\nwindow.SITE_INDEX = " + json.dumps(idx, ensure_ascii=False, separators=(",", ":")) + ";\n")

path = os.path.join(ROOT, "404.html")
s0 = s = read(path)
a, b = "/* build:pages */", "/* /build:pages */"
if a not in s:
    sys.exit("404.html: 표시가 없습니다")
names = {p["file"][:-5]: p.get("nav", p["title"]) for p in MAP["pages"]}
s = s[:s.index(a) + len(a)] + " const P = " + json.dumps(names, ensure_ascii=False) + "; " + s[s.index(b):]
write(path, s0, s)

if CHECK:
    print("다시 만들 것:", ", ".join(changed) if changed else "없음")
    sys.exit(1 if changed else 0)
print("고친 파일 %d개%s" % (len(changed), (": " + ", ".join(changed)) if 0 < len(changed) <= 8 else ""))
