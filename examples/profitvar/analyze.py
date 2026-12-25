"""코스피 제조업 446곳(OpenDART 2016~2022, 3년 추적 2025) 영업 ROA 분산분해.
Rumelt(1991), McGahan & Porter(1997), Vanneste(2017)의 랜덤효과 분산성분(헨더슨 1법)을
브라우저 계산 엔진(assets/engines/profitvar.js)과 같은 식으로 계산하고 대조용 기준값을 낸다.
실행: python3 examples/profitvar/analyze.py"""
from collections import defaultdict
import json
import math
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, "assets", "data", "capex-panel.js")

IND = {
    10: "식료품", 11: "음료", 12: "담배", 13: "섬유", 14: "의복", 15: "가죽·신발",
    16: "목재", 17: "펄프·종이", 19: "석유 정제", 20: "화학", 21: "의약품",
    22: "고무·플라스틱", 23: "비금속 광물", 24: "1차 금속", 25: "금속 가공",
    26: "전자부품·컴퓨터·통신", 27: "의료·정밀기기", 28: "전기장비", 29: "기타 기계",
    30: "자동차·부품", 31: "기타 운송장비", 32: "가구", 33: "기타 제품",
}


def load_rows():
    s = open(SRC, encoding="utf-8").read()
    m = re.search(r"const D = (\{.*\});", s)
    return json.loads(m.group(1))["rows"]


def winsor_vec(v, p=0.01):
    sv = sorted(v)
    n = len(sv)
    lo = sv[int(math.floor(p * (n - 1)))]
    hi = sv[int(math.ceil((1 - p) * (n - 1)))]
    return [min(max(x, lo), hi) for x in v]


def prep(rows, do_winsor=True):
    by_y = defaultdict(list)
    for r in rows:
        by_y[r[0]].append(list(r))
    out = []
    for y in sorted(by_y):
        g = by_y[y]
        if do_winsor:
            w0 = winsor_vec([r[3] for r in g], 0.01)
            w3 = winsor_vec([r[4] for r in g], 0.01)
        else:
            w0 = [r[3] for r in g]
            w3 = [r[4] for r in g]
        for i, r in enumerate(g):
            out.append({"year": r[0], "ind": r[1], "size": r[2], "roa0": w0[i], "roa3": w3[i]})
    return out


def solve3(A, b):
    M = [A[i][:] + [b[i]] for i in range(3)]
    for i in range(3):
        piv = max(range(i, 3), key=lambda r: abs(M[r][i]))
        M[i], M[piv] = M[piv], M[i]
        d = M[i][i]
        for k in range(i, 4):
            M[i][k] /= d
        for r in range(3):
            if r != i:
                f = M[r][i]
                for k in range(i, 4):
                    M[r][k] -= f * M[i][k]
    return [M[0][3], M[1][3], M[2][3]]


def decompose(data, key="roa0", control_size=False):
    """불균형 패널 헨더슨 1법(Henderson Method 1) 랜덤효과 분산성분 + 3년 공분산 기업 고유 효과."""
    rows = data
    if control_size:
        by_s0 = defaultdict(list)
        by_s3 = defaultdict(list)
        for d in data:
            by_s0[d["size"]].append(d["roa0"])
            by_s3[d["size"]].append(d["roa3"])
        ms0 = {k: sum(v) / len(v) for k, v in by_s0.items()}
        ms3 = {k: sum(v) / len(v) for k, v in by_s3.items()}
        g0 = sum(d["roa0"] for d in data) / len(data)
        g3 = sum(d["roa3"] for d in data) / len(data)
        rows = [dict(d, roa0=d["roa0"] - ms0[d["size"]] + g0, roa3=d["roa3"] - ms3[d["size"]] + g3) for d in data]

    N = len(rows)
    ys = [d[key] for d in rows]
    mean_y = sum(ys) / N
    T0 = sum(y * y for y in ys)
    Tmu = (sum(ys) ** 2) / N

    by_t = defaultdict(list)
    by_j = defaultdict(list)
    by_jt = defaultdict(list)
    for d in rows:
        by_t[d["year"]].append(d[key])
        by_j[d["ind"]].append(d[key])
        by_jt[(d["ind"], d["year"])].append(d[key])

    TY = sum((sum(v) ** 2) / len(v) for v in by_t.values())
    TI = sum((sum(v) ** 2) / len(v) for v in by_j.values())
    TIY = sum((sum(v) ** 2) / len(v) for v in by_jt.values())
    KY, KI, KIY = len(by_t), len(by_j), len(by_jt)
    nt = {k: len(v) for k, v in by_t.items()}
    nj = {k: len(v) for k, v in by_j.items()}
    njt = {k: len(v) for k, v in by_jt.items()}

    k_mu_Y = sum(v * v for v in nt.values()) / N
    k_mu_I = sum(v * v for v in nj.values()) / N
    k_mu_IY = sum(v * v for v in njt.values()) / N
    k_Y_I = sum(sum(njt.get((j, t), 0) ** 2 for j in by_j) / nt[t] for t in by_t)
    k_I_Y = sum(sum(njt.get((j, t), 0) ** 2 for t in by_t) / nj[j] for j in by_j)

    sW = (T0 - TIY) / (N - KIY)
    A = [
        [N - k_mu_Y, k_Y_I - k_mu_I, k_Y_I - k_mu_IY],
        [k_I_Y - k_mu_Y, N - k_mu_I, k_I_Y - k_mu_IY],
        [N - k_mu_Y, N - k_mu_I, N - k_mu_IY],
    ]
    b = [
        (TY - Tmu) - (KY - 1) * sW,
        (TI - Tmu) - (KI - 1) * sW,
        (TIY - Tmu) - (KIY - 1) * sW,
    ]
    sY, sI, sIY = solve3(A, b)

    # 같은 (업종, 연도) 안 잔차 u0, u3의 3년 공분산 = 지속적 기업 고유 효과 분산
    g0 = defaultdict(list)
    g3 = defaultdict(list)
    for d in rows:
        k = (d["ind"], d["year"])
        g0[k].append(d["roa0"])
        g3[k].append(d["roa3"])
    m0 = {k: sum(v) / len(v) for k, v in g0.items()}
    m3 = {k: sum(v) / len(v) for k, v in g3.items()}
    sF = sum((d["roa0"] - m0[(d["ind"], d["year"])]) * (d["roa3"] - m3[(d["ind"], d["year"])]) for d in rows) / (N - KIY)
    sE = sW - sF
    tot = sY + sI + sIY + sF + sE
    sst = T0 - Tmu
    return {
        "N": N, "mean": mean_y, "sd": math.sqrt(tot),
        "KY": KY, "KI": KI, "KIY": KIY,
        "var": {"year": sY, "ind": sI, "iy": sIY, "firm": sF, "err": sE, "within": sW, "tot": tot},
        "share": {k: v / tot for k, v in [("year", sY), ("ind", sI), ("iy", sIY), ("firm", sF), ("err", sE)]},
        "sd_pp": {k: math.sqrt(max(0.0, v)) for k, v in [("year", sY), ("ind", sI), ("iy", sIY), ("firm", sF), ("err", sE)]},
        "naive": {"year": (TY - Tmu) / sst, "ind": (TI - Tmu) / sst, "iy_tot": (TIY - Tmu) / sst,
                  "iy_incr": (TIY - TI - TY + Tmu) / sst},
    }


def quintile_transition(data):
    """연도별 ROA0 5분위 -> 같은 해 기준 3년 뒤 ROA3 5분위 전이 행렬(%)."""
    mat = [[0] * 5 for _ in range(5)]
    by_y = defaultdict(list)
    for d in data:
        by_y[d["year"]].append(d)
    for y in sorted(by_y):
        g = by_y[y]
        n = len(g)
        o0 = sorted(range(n), key=lambda i: (g[i]["roa0"], g[i]["roa3"]))
        o3 = sorted(range(n), key=lambda i: (g[i]["roa3"], g[i]["roa0"]))
        q0 = [0] * n
        q3 = [0] * n
        for rank, idx in enumerate(o0):
            q0[idx] = (rank * 5) // n
        for rank, idx in enumerate(o3):
            q3[idx] = (rank * 5) // n
        for i in range(n):
            mat[q0[i]][q3[i]] += 1
    pct = [[c / sum(row) for c in row] for row in mat]
    return {"counts": mat, "pct": pct}


def industry_table(data, min_n=50):
    by_i = defaultdict(list)
    for d in data:
        by_i[d["ind"]].append(d)
    out = []
    for ind, g in by_i.items():
        if len(g) < min_n:
            continue
        n = len(g)
        m0 = sum(d["roa0"] for d in g) / n
        m3 = sum(d["roa3"] for d in g) / n
        sd0 = math.sqrt(sum((d["roa0"] - m0) ** 2 for d in g) / (n - 1))
        sd3 = math.sqrt(sum((d["roa3"] - m3) ** 2 for d in g) / (n - 1))
        cov = sum((d["roa0"] - m0) * (d["roa3"] - m3) for d in g) / (n - 1)
        vs = sorted(d["roa0"] for d in g)
        out.append({
            "ind": ind, "name": IND.get(ind, str(ind)), "n": n,
            "mean": m0, "sd": sd0, "corr3": cov / (sd0 * sd3),
            "q25": vs[int(0.25 * (n - 1))], "q75": vs[int(0.75 * (n - 1))],
        })
    return sorted(out, key=lambda x: -x["mean"])


def main():
    raw = load_rows()
    w = prep(raw, True)
    r = prep(raw, False)
    res = {
        "winsor_roa0": decompose(w, "roa0", False),
        "raw_roa0": decompose(r, "roa0", False),
        "winsor_roa3": decompose(w, "roa3", False),
        "size_ctrl_roa0": decompose(w, "roa0", True),
        "trans": quintile_transition(w),
        "industries": industry_table(w, 50),
    }
    print(json.dumps(res, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
