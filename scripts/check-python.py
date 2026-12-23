"""화면에 접어 둔 Python 코드가 그대로 도는지 확인한다.
실행: python3 scripts/check-python.py [페이지 이름]   (numpy·scipy 필요. 하나라도 멈추면 종료 코드 1)
한 페이지의 코드는 위에서 아래로 이어진다고 보고 순서대로 붙여 저장소 루트에서 돌린다(자료 파일을 상대 경로로 읽기 때문).
출력 숫자가 본문과 같은지는 보지 않는다. 오류 없이 끝나는지만 본다."""
import concurrent.futures as cf, glob, os, subprocess, sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIMIT = 120   # 한 페이지 제한 시간(초)


class Blocks(HTMLParser):
    """<details class="xcode"> 가운데 제목에 Python이 있는 것의 <pre> 글자를 모은다"""
    def __init__(self):
        super().__init__()
        self.inside = self.in_sum = self.in_pre = False
        self.title = self.code = ""
        self.out = []

    def handle_starttag(self, tag, attrs):
        if tag == "details" and "xcode" in (dict(attrs).get("class") or "").split():
            self.inside, self.title = True, ""
        elif tag == "summary" and self.inside:
            self.in_sum = True
        elif tag == "pre" and self.inside:
            self.in_pre, self.code = True, ""

    def handle_endtag(self, tag):
        if tag == "summary":
            self.in_sum = False
        elif tag == "pre" and self.in_pre:
            self.in_pre = False
            if "Python" in self.title:
                self.out.append(self.code)
        elif tag == "details":
            self.inside = False

    def handle_data(self, data):
        if self.in_sum:
            self.title += data
        elif self.in_pre:
            self.code += data


def run(job):
    name, blocks = job
    env = dict(os.environ, PYTHONDONTWRITEBYTECODE="1", PYTHONIOENCODING="utf-8")
    try:
        r = subprocess.run([sys.executable, "-c", "\n".join(blocks)], cwd=ROOT, env=env, capture_output=True, text=True, encoding="utf-8", timeout=LIMIT)
        return name, len(blocks), r.returncode == 0, (r.stderr.strip().splitlines() or [""])[-1]
    except subprocess.TimeoutExpired:
        return name, len(blocks), False, "%d초 안에 끝나지 않음" % LIMIT


def main():
    want, jobs = sys.argv[1:], []
    for path in sorted(glob.glob(os.path.join(ROOT, "tools", "*.html"))):
        name = os.path.basename(path)
        p = Blocks()
        with open(path, encoding="utf-8") as f:
            p.feed(f.read())
        if p.out and (not want or any(w in name for w in want)):
            jobs.append((name, p.out))
    with cf.ThreadPoolExecutor(os.cpu_count() or 2) as ex:
        res = list(ex.map(run, jobs))
    for name, _, ok, msg in res:
        if not ok:
            print("FAIL  %s  %s" % (name, msg))
    good = sum(1 for r in res if r[2])
    print("Python %d / %d쪽 통과 (코드 %d개)" % (good, len(res), sum(r[1] for r in res)))
    sys.exit(0 if res and good == len(res) else 1)


if __name__ == "__main__":
    main()
