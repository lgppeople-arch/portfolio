"""가상 '누리그룹' 5개년(2022~2026) 데이터셋 생성기.

  python3 examples/group/build.py            # 생성 + 검산 → examples/group/out/*.csv, assets/data/nuri-group.zip, assets/data/nuri-group.js

같은 시드면 같은 결과가 나온다. 검산 하나라도 어긋나면 'CHECK 실패'를 찍고 끝 코드 1로 끝난다.
설계 설명은 docs/nuri-group-dataset.md.
"""
import csv
import datetime as dt
import io
import json
import os
import sys
import zipfile
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)

import config  # noqa: E402
import consol  # noqa: E402
import engine  # noqa: E402
from common import ACCOUNTS, ACCUM, FX_M, MONTHS, YEARS, is_bs, month_end  # noqa: E402
from consol import GROUP, IS_PRINT, bs_items, cf_direct, cf_indirect, pl_items  # noqa: E402

OUT = os.path.join(HERE, "out")
FAIL = []
NCHK = [0]


def check(ok, msg):
    NCHK[0] += 1
    if not ok:
        FAIL.append(msg)
        print("CHECK 실패:", msg)


# ======================================================================= 생성
g = engine.Group(config.ENTITIES, config.SEED)
g.run(config.phase2)
C = consol.Consolidation(g)
R = C.run()
E = g.ent

# ======================================================================= 검산(법인별)
for c in GROUP:
    e = E[c]
    for en in e.entries:
        if sum(l["dr"] for l in en["lines"]) != sum(l["cr"] for l in en["lines"]):
            check(False, f"{c} 전표 차대 불일치 {en['date']} {en['memo']}")
    check(sum(e.bal.values()) == 0, f"{c} 시산표 합계 0")
    for y in YEARS:
        post = e.snap_post[(y, 12)]
        _, tot = bs_items(post)
        check(tot["자산총계"] == tot["부채총계"] + tot["자본총계"], f"{c} {y} 자산 = 부채 + 자본")
        check(all(post.get(a, 0) == 0 for a in ACCOUNTS if not is_bs(a)), f"{c} {y} 결산 후 손익계정 잔액 0")
        check(all(v == 0 for a, v in e.snap[(y, 12)].items() if a.startswith("5")), f"{c} {y} 제조원가 계정 원가대체 후 0")
        pl = pl_items(e.snap[(y, 12)])
        check(pl["당기순이익"] == e.ni[y], f"{c} {y} 손익계산서 순이익 = 마감 대체액")
        cat, _ = cf_indirect(e.snap_post[(y - 1, 12)], post, e.ni[y])
        d = cf_direct(e, y)
        for k in ("영업", "투자", "재무"):
            check(cat.get(k, 0) == d.get(k, 0), f"{c} {y} 현금흐름 {k}: 간접법 {cat.get(k, 0)} = 직접법 {d.get(k, 0)}")
        check(sum(cat.values()) == post["10300"] - e.snap_post[(y - 1, 12)]["10300"], f"{c} {y} 현금 증감 = 현금흐름 합계")
    # 보조원장 = 총계정원장(2026년 말)
    ic_ar = sum(d["amt"] for d in g.ic_docs if d["seller"] == c and d["s_acct"] == "10800")
    check(sum(i["carry"] for i in e.ar) + ic_ar == e.bal["10800"], f"{c} 매출채권 보조원장 = 총계정원장")
    ic_ap = sum(d["amt"] for d in g.ic_docs if d["buyer"] == c and d["b_acct"] == "25100")
    check(sum(i["carry"] for i in e.ap) + ic_ap == -e.bal["25100"], f"{c} 매입채무 보조원장 = 총계정원장")
    ic_py = sum(d["amt"] for d in g.ic_docs if d["buyer"] == c and d["b_acct"] == "25300")
    check(sum(i["amt"] for i in e.payables if i["acct"] == "25300") + ic_py == -e.bal["25300"], f"{c} 미지급금 보조원장 = 총계정원장")
    check(sum(i["amt"] for i in e.payables if i["acct"] == "25310") == -e.bal["25310"], f"{c} 미지급금(설비) 보조원장 = 총계정원장")
    check(sum(v[1] for v in e.rm.values()) == e.bal["15300"], f"{c} 원재료 수불부 = 총계정원장")
    check(sum(v[0] for v in e.wip.values()) == e.bal["16900"], f"{c} 재공품 = 총계정원장")
    check(sum(v[1] for v in e.fg.values()) == e.bal["15000"], f"{c} 제품 수불부 = 총계정원장")
    check(all(v[0] >= 0 and v[1] >= 0 for v in e.fg.values()) and all(v[0] >= -1e-6 and v[1] >= 0 for v in e.rm.values()), f"{c} 재고 수량·금액 음수 없음")
    for cls, acc in ACCUM.items():
        check(sum(a["cost"] for a in e.fa if a["cls"] == cls) == e.bal[cls], f"{c} 고정자산대장 취득원가({ACCOUNTS[cls][0]}) = 총계정원장")
        check(sum(a["accum"] for a in e.fa if a["cls"] == cls) == -e.bal[acc], f"{c} 고정자산대장 상각누계({ACCOUNTS[cls][0]}) = 총계정원장")

# 원가 흐름(제조원가명세서)
MCS = {}
for c in GROUP:
    e = E[c]
    for y in YEARS:
        r = defaultdict(int)
        for en in e.entries:
            if en["date"].year != y:
                continue
            for l in en["lines"]:
                a = l["a"]
                if a.startswith("5") and en["typ"] != "원가대체":
                    r["재료비" if a == "50100" else ("노무비" if a in ("50300", "50500", "50800", "51100") else "경비")] += l["dr"] - l["cr"]
                if en["typ"] == "원가대체" and a == "16900":
                    r["대체"] += l["dr"] - l["cr"]
                if en["typ"] == "제품완성" and a == "15000":
                    r["당기제품제조원가"] += l["dr"] - l["cr"]
        r["당기총제조원가"] = r["재료비"] + r["노무비"] + r["경비"]
        p0, p1 = e.snap_post[(y - 1, 12)], e.snap[(y, 12)]
        r["기초재공품"], r["기말재공품"] = p0.get("16900", 0), p1.get("16900", 0)
        r["기초제품"], r["기말제품"] = p0.get("15000", 0), p1.get("15000", 0)
        check(r["대체"] == r["당기총제조원가"], f"{c} {y} 원가대체액 = 당기총제조원가")
        check(r["기초재공품"] + r["당기총제조원가"] - r["기말재공품"] == r["당기제품제조원가"], f"{c} {y} 재공품 흐름")
        check(r["기초제품"] + r["당기제품제조원가"] - r["기말제품"] == p1.get("45500", 0), f"{c} {y} 제품 흐름 = 매출원가")
        MCS[(c, y)] = r

# ======================================================================= 검산(그룹)
check(all(d["due"] > dt.date(2026, 12, 31) for d in g.ic_docs), "남은 계열사 채권·채무는 모두 2027년 만기")
re_prev = -E["H"].snap_post[(2021, 12)]["37500"]
nci_prev = -R[2021]["post"]["39000"]
for y in YEARS:
    r = R[y]
    post = r["post"]
    _, tot = bs_items(post)
    check(tot["자산총계"] == tot["부채총계"] + tot["자본총계"], f"연결 {y} 자산 = 부채 + 자본")
    hdiv = sum(l["dr"] for en in E["H"].entries if en["date"].year == y and en["typ"] == "배당" for l in en["lines"] if l["a"] == "37500")
    ncidiv = sum(v for (s, yy), v in C.nci_div.items() if yy == y)
    re1, nci1 = -post["37500"], -post["39000"]
    check(re1 == re_prev + r["ni"] - r["ni_nci"] - hdiv, f"연결 {y} 이익잉여금 = 기초 + 지배지분 순이익 − 지주사 배당")
    check(nci1 == nci_prev + r["ni_nci"] - ncidiv, f"연결 {y} 비지배지분 = 기초 + 비지배 순이익 − 비지배 배당")
    re_prev, nci_prev = re1, nci1
    cat, _ = cf_indirect(R[y - 1]["post"], post, r["ni"])
    d = defaultdict(int)
    for c in GROUP:
        for k, v in cf_direct(E[c], y, exclude_partners=GROUP).items():
            d[k] += v
    for k in ("영업", "투자", "재무"):
        check(cat.get(k, 0) == d[k], f"연결 {y} 현금흐름 {k}: 간접법 = 직접법(계열사 간 현금 제외)")
    check(post["10300"] == sum(E[c].snap_post[(y, 12)]["10300"] for c in GROUP), f"연결 {y} 현금 = 법인 현금 합계")
    check(post.get("18100", 0) == 0, f"연결 {y} 종속기업투자 전액 제거")
    ic_rev = sum(x["공급가액"] for x in g.ic_log if x["연월"].startswith(str(y)))
    e4 = sum(v for j in r["J"] if j["code"] == "E4" for a, v, _ in j["lines"] if v > 0)
    check(ic_rev == e4, f"연결 {y} 내부거래 제거액 = 내부거래 기록 합계")
for s, w in config.SHARE.items():
    if w < 1:
        re_end = -E[s].snap_post[(2026, 12)]["37500"] - (C.up[2026] if s == "B" else 0)
        approx = (1 - w) * (re_end - C.eq_acq[s]["37500"])
        check(abs(C.nci_cum[s] - approx) <= 10, f"{s} 비지배지분 누적 = 지분율 × 취득 후 이익잉여금(반올림 10원 이내)")


# ======================================================================= 예산(2023~2026: 전년 실적 × 계획 성장률)
PLAN_G = {"A": {2023: 0.05, 2024: -0.05, 2025: 0.12, 2026: 0.18}, "B": {2023: 0.03, 2024: 0.0, 2025: 0.08, 2026: 0.10},
          "C": {2023: 0.05, 2024: 0.05, 2025: 0.05, 2026: 0.06}, "D": {2023: 0.06, 2024: 0.06, 2025: 0.06, 2026: 0.06},
          "H": {2023: 0.03, 2024: 0.03, 2025: 0.03, 2026: 0.03}}


def month_moves(e):
    """월별 손익 발생액(결산 마감 제외): (연월, 계정, 부서, 제품) → 차변+"""
    mv = defaultdict(int)
    for en in e.entries:
        if en["typ"] in ("결산마감", "기초", "원가대체"):
            continue
        ym = (en["date"].year, en["date"].month)
        for l in en["lines"]:
            if not is_bs(l["a"]) and not l["a"].startswith("5"):
                mv[(ym, l["a"], l.get("dept") or "", l.get("prod") or "")] += l["dr"] - l["cr"]
    return mv


MOVES = {c: month_moves(E[c]) for c in GROUP}
BUDGET = []
for c in GROUP:
    for y in range(2023, 2027):
        gr = PLAN_G[c][y]
        for (ym, a, dpt, p), v in MOVES[c].items():
            if ym[0] != y - 1 or a in ("99800",) or a.startswith("9"):
                continue
            if a in ("40400", "41000", "41100", "41200", "41300", "45500"):
                f = 1 + gr
            else:
                f = 1.03 if gr >= 0 else 1.0
            BUDGET.append({"법인": c, "연월": f"{y}-{ym[1]:02d}", "계정코드": a, "계정명": ACCOUNTS[a][0], "부서": dpt, "제품": p,
                           "계획금액": int(round(-v * f)) if ACCOUNTS[a][1] == "R" else int(round(v * f))})

# ======================================================================= 출력
os.makedirs(OUT, exist_ok=True)
FILES = {}


def write(name, header, rows):
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator="\n")
    w.writerow(header)
    for r in rows:
        w.writerow([r.get(h, "") for h in header] if isinstance(r, dict) else r)
    data = ("﻿" + buf.getvalue()).encode("utf-8")
    FILES[name] = data
    with open(os.path.join(OUT, name), "wb") as f:
        f.write(data)


# 법인·차원
write("01_법인.csv", ["법인", "법인명", "업종", "지주사 지분율", "연결 구분"],
      [[c, E[c].name, E[c].c["industry"], "" if c == "H" else f"{config.SHARE[c]:.0%}", "지배기업" if c == "H" else "종속기업"] for c in GROUP]
      + [["E", config.E_ASSOC["name"], "발전·에너지", f"{config.E_ASSOC['share']:.0%}", "관계기업(지분법)"]])
write("02_계정과목.csv", ["계정코드", "계정명", "구분", "표시 줄", "현금흐름 구분"],
      [[a, n, {"A": "자산", "L": "부채", "E": "자본", "R": "수익", "X": "비용"}[k], line, {"cash": "현금", "op": "영업", "dep": "영업(상각누계)", "inv": "투자", "fin": "재무", "re": "이익잉여금", None: ""}[cf]]
       for a, (n, k, line, cf) in sorted(ACCOUNTS.items())])
write("03_부서.csv", ["법인", "부서", "부서명", "원가 구분"],
      [[c, d, n, "제조·용역원가" if k == "mfg" else "판매비와관리비"] for c in GROUP for d, (n, k) in E[c].c["depts"].items()])
prow = []
for c in GROUP:
    for p, pr in E[c].products().items():
        prow.append([c, p, pr["name"], "제품" if pr["kind"] == "goods" else "용역", ACCOUNTS[pr["acct"]][0], pr.get("price", ""),
                     " ".join(f"{k}:{v}" for k, v in pr.get("bom", {}).items()), pr.get("hours", "")])
write("04_제품.csv", ["법인", "제품", "제품명", "구분", "매출 계정", "2022 기준 단가(원)", "BOM(자재:단위당 수량)", "단위당 가공시간(h)"], prow)
crow = []
for c in GROUP:
    for k, v in E[c].c.get("customers", {}).items():
        t = v["terms"](2022, 1) if callable(v["terms"]) else v["terms"]
        crow.append([c, k, v["name"], "고객", v["ccy"], t])
    for k, v in E[c].c.get("suppliers", {}).items():
        crow.append([c, k, v["name"], "공급사", v["ccy"], v["terms"]])
    for k, v in E[c].c.get("materials", {}).items():
        if v.get("ic"):
            crow.append([c, v["ic"], E[v["ic"]].name, "계열 공급사", "KRW", E[v["ic"]].c["ic_terms"]])
write("05_거래처.csv", ["법인", "거래처", "거래처명", "구분", "통화", "결제 조건(월말 후 일수)"], crow)
mrow = []
for c in GROUP:
    for k, v in E[c].c.get("materials", {}).items():
        mrow.append([c, k, v["name"], v.get("ic") or v.get("sup"), v.get("rm_months", "")])
write("06_원재료.csv", ["법인", "자재", "자재명", "공급처", "목표 재고(개월)"], mrow)

# 전표
J_HDR = ["법인", "전표번호", "일자", "전표유형", "적요", "행", "계정코드", "계정명", "차변", "대변", "부서", "제품", "거래처", "품목", "수량", "통화", "외화금액", "현금흐름", "참조", "비고"]
jrows = []
for c in GROUP:
    es = sorted(enumerate(E[c].entries), key=lambda t: (t[1]["date"], t[0]))
    seq = defaultdict(int)
    for _, en in es:
        y = en["date"].year
        seq[y] += 1
        no = f"{c}{y}-{seq[y]:05d}"
        for i, l in enumerate(en["lines"], 1):
            q = l.get("qty", "")
            jrows.append([c, no, en["date"].isoformat(), en["typ"], en["memo"], i, l["a"], ACCOUNTS[l["a"]][0], l["dr"], l["cr"], l.get("dept", ""),
                          l.get("prod", ""), l.get("partner", ""), l.get("item", ""), "" if q in ("", 0, None) else q, l.get("cur", ""),
                          l.get("fx_amt", ""), l.get("cf", ""), l.get("ref", ""), l.get("memo2", "")])
write("10_전표.csv", J_HDR, jrows)
crows = []
for y in [2021] + YEARS:
    for k, j in enumerate(R[y]["J"], 1):
        for i, (a, v, ent) in enumerate(j["lines"], 1):
            crows.append([y if y > 2021 else "2022 기초", f"CONS{y}-{k:03d}", j["code"], j["memo"], i, a, ACCOUNTS[a][0], max(v, 0), max(-v, 0), ent])
write("11_연결조정전표.csv", ["연도", "전표번호", "조정 구분", "적요", "행", "계정코드", "계정명", "차변", "대변", "관련 법인"], crows)

# 월별 시산표
tbrows = []
for c in GROUP:
    e = E[c]
    mv = defaultdict(lambda: [0, 0])
    for en in e.entries:
        if en["typ"] == "결산마감":
            continue
        for l in en["lines"]:
            k = (en["date"].year, en["date"].month, l["a"])
            mv[k][0] += l["dr"]
            mv[k][1] += l["cr"]
    for (y, m) in MONTHS:
        snap = e.snap[(y, m)]
        for a in sorted(set(a for (yy, mm, a) in mv if (yy, mm) == (y, m)) | {a for a, v in snap.items() if v}):
            d, cr = mv.get((y, m, a), (0, 0))
            tbrows.append([c, f"{y}-{m:02d}", a, ACCOUNTS[a][0], d, cr, snap.get(a, 0)])
write("12_월별시산표.csv", ["법인", "연월", "계정코드", "계정명", "당월 차변", "당월 대변", "월말 잔액(차변+, 손익은 연 누계·마감 전)"], tbrows)

# 재무제표(별도·연결)
fs = []
CF_LINES = {}


def add_fs(ent, y, pl, post, post0, ni, extra=None):
    for k in IS_PRINT:
        fs.append([ent, y, "손익계산서", k, pl[k]])
    if extra:
        for k, v in extra:
            fs.append([ent, y, "손익계산서", k, v])
    rows, tot = bs_items(post)
    for sec, n, v in rows:
        fs.append([ent, y, "재무상태표", f"{sec} | {n}", v])
    for k in ("유동자산", "비유동자산", "자산총계", "유동부채", "비유동부채", "부채총계", "자본총계"):
        fs.append([ent, y, "재무상태표", k, tot[k]])
    cat, det = cf_indirect(post0, post, ni)
    for (k, lab), v in sorted(det.items()):
        fs.append([ent, y, "현금흐름표", f"{k} | {lab}", v])
    for k in ("영업", "투자", "재무"):
        fs.append([ent, y, "현금흐름표", f"{k}활동 현금흐름", cat.get(k, 0)])
    fs.append([ent, y, "현금흐름표", "기초 현금", post0.get("10300", 0)])
    fs.append([ent, y, "현금흐름표", "기말 현금", post.get("10300", 0)])


for c in GROUP:
    e = E[c]
    for y in YEARS:
        add_fs(c, y, pl_items(e.snap[(y, 12)]), e.snap_post[(y, 12)], e.snap_post[(y - 1, 12)], e.ni[y])
        r = MCS[(c, y)]
        if r["당기총제조원가"]:
            for k in ("재료비", "노무비", "경비", "당기총제조원가", "기초재공품", "기말재공품", "당기제품제조원가", "기초제품", "기말제품"):
                fs.append([c, y, "제조·용역원가명세서", k, r[k]])
            fs.append([c, y, "제조·용역원가명세서", "매출원가", r["기초제품"] + r["당기제품제조원가"] - r["기말제품"]])
for y in YEARS:
    r = R[y]
    add_fs("연결", y, r["pl"], r["post"], R[y - 1]["post"], r["ni"],
           extra=[("지배기업 소유주지분 순이익", r["ni"] - r["ni_nci"]), ("비지배지분 순이익", r["ni_nci"])])
write("20_재무제표.csv", ["법인", "연도", "표", "항목", "금액"], fs)

# 연결정산표
ws = []
for y in YEARS:
    adj = defaultdict(int)
    for j in R[y]["J"]:
        for a, v, _ in j["lines"]:
            adj[a] += v
    accts = sorted(set(a for c in GROUP for a, v in E[c].snap[(y, 12)].items() if v) | set(adj))
    for a in accts:
        vals = [E[c].snap[(y, 12)].get(a, 0) for c in GROUP]
        ws.append([y, a, ACCOUNTS[a][0]] + vals + [sum(vals), adj.get(a, 0), R[y]["tb"].get(a, 0)])
write("21_연결정산표.csv", ["연도", "계정코드", "계정명"] + [f"{c} {E[c].name}" for c in GROUP] + ["단순 합계", "연결 조정", "연결(마감 전, 차변+)"], ws)

# 운영·보조 자료
write("30_내부거래.csv", ["연월", "일자", "판매법인", "구매법인", "제품", "수량", "공급가액", "부가세", "구매계정", "참조"], g.ic_log)
write("31_매출원가구성.csv", ["법인", "연월", "제품", "거래처", "수량", "매출액", "매출원가"] + engine.COMP_NAMES, [r for c in GROUP for r in E[c].cogs_rows])
write("32_생산가동.csv", ["법인", "연월", "제품", "부서", "판매수량", "착수수량", "양품수량", "불량수량", "가동시간", "능력시간"], [r for c in GROUP for r in E[c].ops])
write("33_인원급여.csv", ["법인", "연월", "부서", "인원", "급여총액"], [r for c in GROUP for r in E[c].hc])
farows = []
for c in GROUP:
    for a in E[c].fa:
        farows.append([c, a["id"], a.get("name", ""), ACCOUNTS[a["cls"]][0], a["dept"], f"{a['acq'][0]}-{a['acq'][1]:02d}", a["cost"], a.get("life") or "", a["monthly"], a["accum"], a["cost"] - a["accum"]])
write("34_고정자산대장.csv", ["법인", "자산번호", "자산명", "계정", "부서", "취득연월", "취득원가", "내용연수(월)", "월 상각액", "2026말 상각누계", "2026말 장부금액"], farows)
write("35_예산.csv", ["법인", "연월", "계정코드", "계정명", "부서", "제품", "계획금액"], BUDGET)
write("36_환율.csv", ["연월", "원/달러 월평균(가상)"], [[f"{y}-{m:02d}", FX_M[i]] for i, (y, m) in enumerate(MONTHS)])
write("37_관계기업요약.csv", ["연도", "당기순이익", "배당(3월 결의)", "기말 이익잉여금"],
      [[y, config.E_ASSOC["ni"][y], config.E_ASSOC["div"][y], C.e_re[y]] for y in YEARS])

# 경영 손익(월 손익 보고 형식: 기간, 사업부, 계정, 계획, 실적)
mg = []
for c in GROUP:
    act = defaultdict(int)
    for r in E[c].cogs_rows:
        k = r["연월"]
        act[(k, "재료비")] += r["재료비(외부)"] + r["재료비(계열사)"]
        act[(k, "노무비")] += r["노무비"]
        act[(k, "제조경비")] += r["경비"]
    for ((y, m), a, d, p), v in MOVES[c].items():
        k = f"{y}-{m:02d}"
        if a in ("40400", "41000", "41100", "41200", "41300"):
            act[(k, "매출액")] += -v
        elif a.startswith("8"):
            act[(k, "판매관리비")] += v
    # 매출원가 구성 반올림 차이는 제조경비에 붙인다
    for (y, m) in MONTHS:
        k = f"{y}-{m:02d}"
        cg = sum(v for ((yy, mm), a, d, p), v in MOVES[c].items() if (yy, mm) == (y, m) and a == "45500")
        act[(k, "제조경비")] += cg - (act[(k, "재료비")] + act[(k, "노무비")] + act[(k, "제조경비")])
    plan = defaultdict(int)
    for b in BUDGET:
        if b["법인"] != c:
            continue
        a = b["계정코드"]
        if a in ("40400", "41000", "41100", "41200", "41300"):
            plan[(b["연월"], "매출액")] += b["계획금액"]
        elif a == "45500":
            plan[(b["연월"], "매출원가")] += b["계획금액"]
        elif a.startswith("8"):
            plan[(b["연월"], "판매관리비")] += b["계획금액"]
    for y in range(2023, 2027):
        # 계획 매출원가를 전년 구성비로 재료·노무·경비에 나눈다
        prev = {n: sum(act[(f"{y - 1}-{mm:02d}", n)] for mm in range(1, 13)) for n in ("재료비", "노무비", "제조경비")}
        tp = sum(prev.values())
        for m in range(1, 13):
            k = f"{y}-{m:02d}"
            pc = plan[(k, "매출원가")]
            sp = {n: int(round(pc * prev[n] / tp)) if tp else 0 for n in prev}
            for n in ("매출액", "재료비", "노무비", "제조경비", "판매관리비"):
                pv = plan[(k, n)] if n in ("매출액", "판매관리비") else sp[n]
                mg.append([k, E[c].name, n, round(pv / 1e8, 2), round(act[(k, n)] / 1e8, 2)])
write("40_경영손익_억원.csv", ["기간", "사업부", "계정", "계획", "실적"], mg)

# ======================================================================= 화면용 요약(assets/data/nuri-group.js)
summary = {"generated": "examples/group/build.py", "seed": config.SEED, "years": YEARS,
           "entities": [{"code": c, "name": E[c].name, "industry": E[c].c["industry"], "share": None if c == "H" else config.SHARE[c]} for c in GROUP],
           "assoc": {"name": config.E_ASSOC["name"], "share": config.E_ASSOC["share"]}, "monthly": {}, "fs": {}, "checks": 0, "lines": len(jrows)}
for c in GROUP:
    rows = []
    for (y, m) in MONTHS:
        mv = {a: v for ((yy, mm), a, d, p), v in MOVES[c].items() if (yy, mm) == (y, m)}
        rev = -sum(v for a, v in mv.items() if a in ("40400", "41000", "41100", "41200", "41300"))
        cogs = sum(v for a, v in mv.items() if a == "45500")
        sga = sum(v for a, v in mv.items() if a.startswith("8"))
        rows.append([f"{y}-{m:02d}", rev, cogs, sga, E[c].snap[(y, m)].get("10300", 0)])
    summary["monthly"][c] = {"cols": ["연월", "매출액", "매출원가", "판관비", "월말 현금"], "rows": rows}
for row in fs:
    ent, y, tbl, item, v = row
    summary["fs"].setdefault(ent, {}).setdefault(str(y), {}).setdefault(tbl, {})[item] = v
summary["checks"] = NCHK[0]
summary["check_fail"] = len(FAIL)
js = "/* 가상 누리그룹 5개년 요약(별도·연결 재무제표, 월별 손익). examples/group/build.py 로 만든다 */\n" \
     "(function (root) { const D = " + json.dumps(summary, ensure_ascii=False, separators=(",", ":")) + ";\n" \
     "if (typeof module === \"object\" && module.exports) module.exports = D; else root.NURI_GROUP = D; })(this);\n"
with open(os.path.join(ROOT, "assets", "data", "nuri-group.js"), "w", encoding="utf-8") as f:
    f.write(js)

# 내려받기 묶음(재현 가능하도록 파일 시각 고정)
zpath = os.path.join(ROOT, "assets", "data", "nuri-group.zip")
with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for name in sorted(FILES):
        zi = zipfile.ZipInfo("nuri-group/" + name, date_time=(2026, 12, 13, 0, 0, 0))
        zi.compress_type = zipfile.ZIP_DEFLATED
        z.writestr(zi, FILES[name])

# ======================================================================= 보고
print(f"전표 줄 {len(jrows):,}개, 연결조정 줄 {len(crows):,}개, 파일 {len(FILES)}개 → {os.path.relpath(OUT, ROOT)}/, assets/data/nuri-group.zip({os.path.getsize(zpath) / 1e6:.1f} MB)")
for y in YEARS:
    r = R[y]
    print(f"  {y} 연결 매출 {r['pl']['매출액'] / 1e8:8.1f}억 영업이익 {r['pl']['영업이익'] / 1e8:7.1f}억 순이익 {r['ni'] / 1e8:7.1f}억(비지배 {r['ni_nci'] / 1e8:5.1f}억)"
          f"  미실현이익 {C.up[y] / 1e8:4.1f}억")
print(f"검산 {NCHK[0]}개 중 실패 {len(FAIL)}개")
sys.exit(1 if FAIL else 0)
