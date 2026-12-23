"""화면에 보여 주는 SQL이 계산 엔진과 같은 답을 내는지 확인한다.
실행: python3 scripts/check-sql.py   (check-site.js가 부른다. 마지막 줄 'SQL n/n' 출력, 실패하면 종료 코드 1)
엔진(assets/engines/*.js)의 DATA 표와 SQL을 node로 꺼내 DuckDB에 넣고(없으면 내장 SQLite) 질의를 차례로 돌린다.
SAVE_AS에 적힌 질의의 결과는 다음 질의가 쓰도록 같은 이름의 표로 저장한다. 결과는 엔진의 expected()와 1e-9 안에서 같아야 한다."""
import json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENGINES = ["coclose", "forecast", "cashflow", "bupl"]
try:
    if os.environ.get("SQL_ENGINE") == "sqlite":
        raise ImportError
    import duckdb
    def connect(): return duckdb.connect()
    KIND = "DuckDB"
except ImportError:
    import sqlite3
    def connect(): return sqlite3.connect(":memory:")
    KIND = "SQLite"

JS = "const E=require(process.argv[1]);process.stdout.write(JSON.stringify({data:E.DATA,sql:E.SQL,save:E.SAVE_AS||{},exp:E.expected()}))"


def load(con, name, rows):
    cols = list(rows[0].keys())
    typ = lambda v: "DOUBLE" if isinstance(v, (int, float)) and not isinstance(v, bool) else "VARCHAR"
    con.execute("CREATE TABLE %s (%s)" % (name, ", ".join('"%s" %s' % (c, typ(rows[0][c])) for c in cols)))
    con.executemany("INSERT INTO %s VALUES (%s)" % (name, ", ".join("?" * len(cols))), [tuple(r[c] for c in cols) for r in rows])


def same(a, b):
    if isinstance(b, (int, float)) and not isinstance(b, bool):
        return isinstance(a, (int, float)) and abs(a - b) <= 1e-9 * max(1, abs(b))
    return a == b


ok = n = 0
for eng in ENGINES:
    out = subprocess.run(["node", "-e", JS, os.path.join(ROOT, "assets", "engines", eng + ".js")], capture_output=True, text=True, check=True).stdout
    E = json.loads(out)
    con = connect()
    for t, rows in E["data"].items():
        load(con, t, rows)
    for q in E["sql"]:
        n += 1
        cur = con.execute(q["sql"])
        cols = [c[0] for c in cur.description]
        got = [dict(zip(cols, r)) for r in cur.fetchall()]
        exp = E["exp"][q["id"]]
        good = len(got) == len(exp) and all(set(g) == set(e) and all(same(g[k], e[k]) for k in e) for g, e in zip(got, exp))
        ok += good
        print(("PASS" if good else "FAIL") + "  %s %s %s" % (eng, q["id"], q["title"]))
        if not good:
            print("   got", got[:3], "\n   exp", exp[:3])
        if q["id"] in E["save"]:
            load(con, E["save"][q["id"]], got)
print("SQL %d/%d (%s)" % (ok, n, KIND))
sys.exit(0 if ok == n else 1)
