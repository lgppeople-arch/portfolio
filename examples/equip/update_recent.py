"""장비사 자료에 최근 공시를 덧붙인다. build_cos.py로 assets/data/equip-cos.js를 만든 다음에 돌린다.

    python3 examples/equip/update_recent.py

1) Applied Materials FY2026: 10-K(0001628280-26-078645)가 나와 잠정 표시를 떼고 원문 값과 대조한다.
2) recent: 다섯 회사의 가장 최근 분기(Tokyo Electron은 4~9월 반기) 실적과 회사가 발표한 다음 기간 매출 전망.
   금액은 백만(각 회사 보고 통화). 회사 발표 자료에서 옮겼고, 분기가 바뀌면 RECENT만 고친다.
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PATH = os.path.join(ROOT, "assets", "data", "equip-cos.js")

AMAT_10K = {"rev": 34446, "gp": 17219, "rd": 4184, "op": 11087, "ni": 10088, "ocf": 8868, "capex": 2672, "buyback": 3177, "div": 1571}
AMAT_ACCN, AMAT_URL = "0001628280-26-078645", "https://www.sec.gov/Archives/edgar/data/6951/000162828026078645/"

RECENT = {"asof": "2026-12-22", "rows": [
    {"id": "ASML", "period": "2026년 3분기(7~9월)", "rev": 11662.0, "revPy": 7516.0, "op": 5172.8, "opPy": 2468.4, "next": "4분기 142억~152억 유로", "url": "https://www.sec.gov/Archives/edgar/data/0000937966/000162828026065813/pressreleasefinancialresul.htm"},
    {"id": "AMAT", "period": "FY2026 4분기(8~10월)", "rev": 10409.0, "revPy": 6800.0, "op": 3658.0, "opPy": 1712.0, "next": "다음 분기 111억 ± 5억 달러", "url": "https://ir.appliedmaterials.com/news-releases/news-release-details/applied-materials-announces-fourth-quarter-and-fiscal-year-2026"},
    {"id": "LRCX", "period": "FY2027 1분기(7~9월)", "rev": 8219.418, "revPy": 5324.173, "op": 3283.727, "opPy": 1829.088, "next": "다음 분기 86억 ± 4억 달러", "url": "https://www.sec.gov/Archives/edgar/data/707549/000070754926000052/lrcx_exhibitx991xq1x2027.htm"},
    {"id": "TEL", "period": "FY2027 상반기(4~9월)", "rev": 1667455.0, "revPy": 1179668.0, "op": 506776.0, "opPy": 303153.0, "next": "연간 3조 7,000억 엔(전년 대비 +51%)", "url": "https://www.gyokaidigest.com/companies/tokyo-electron"},
    {"id": "KLAC", "period": "FY2027 1분기(7~9월)", "rev": 4136.015, "revPy": 3209.696, "op": 1861.670, "opPy": 1337.177, "next": "다음 분기 47억 ± 2억 달러", "url": "https://finviz.com/news/410498/kla-corporation-reports-fiscal-2027-first-quarter-results"},
]}


def main():
    s = open(PATH, encoding="utf-8").read()
    i = s.index("const D = ") + len("const D = ")
    d, n = json.JSONDecoder().raw_decode(s[i:])
    amat = next(c for c in d["cos"] if c["id"] == "AMAT")
    y, aud = amat["years"][-1], amat["audit"]
    if y.pop("prelim", None):
        for k, v in AMAT_10K.items():
            aud["compared"] += 1
            if abs(y[k] - v) / max(1, abs(v)) > 0.001:
                aud["diffs"].append({"fy": y["fy"], "k": k, "fiscal": float(y[k]), "sec": float(v)})
            y[k] = v
        y["accn"], y["form"] = AMAT_ACCN, "10-K"
        aud["prelim"] = []
        amat["src"] = sorted(set(amat["src"]) | {AMAT_URL})
    d["recent"] = RECENT
    with open(PATH, "w", encoding="utf-8") as f:
        f.write(s[:i] + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + s[i + n:])
    print("대조", aud["compared"], "차이", len(aud["diffs"]))


if __name__ == "__main__":
    main()
