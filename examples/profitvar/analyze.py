"""코스피 제조업 446곳(OpenDART 2016~2022, 3년 추적 2025) 영업 ROA 분산분해.
Rumelt(1991), McGahan & Porter(1997), Vanneste(2017)의 랜덤효과 분산성분(헨더슨 1법)을
같은 회사가 여러 해 나온다는 점까지 넣어 브라우저 계산 엔진(assets/engines/profitvar.js)과 같은 식으로 계산하고 대조용 기준값을 낸다.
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
            out.append({"year": r[0], "ind": r[1], "size": r[2], "roa0": w0[i], "roa3": w3[i], "raw0": r[3], "raw3": r[4]})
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


def firm_repeats(njt):
    """같은 회사가 여러 해 나와 업종 합과 전체 합의 제곱에 더해지는 몫의 계수.
    회사 ID가 없으므로 업종마다 관측치가 가장 많은 해의 회사 수만큼 회사를 두고, 해마다 앞에서부터 채운다.
    회사 f가 n_f번 나오면 서로 다른 해의 짝이 n_f(n_f - 1)개이고, 짝마다 회사 분산이 한 번씩 들어간다."""
    by_ind = defaultdict(list)
    for (j, _), n in njt.items():
        by_ind[j].append(n)
    N = sum(njt.values())
    c_ind = c_mu = 0.0
    firms = 0
    for ns in by_ind.values():
        g = 0
        for k in range(max(ns)):
            nf = sum(1 for n in ns if n > k)
            g += nf * (nf - 1)
        firms += max(ns)
        c_ind += g / sum(ns)
        c_mu += g / N
    return {"ind": c_ind, "mu": c_mu, "firms": firms}


def decompose(data, key="roa0", control_size=False):
    """불균형 패널 헨더슨 1법(Henderson Method 1) 랜덤효과 분산성분 + 3년 공분산 회사 효과(회사 반복 반영)."""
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
    # 같은 (업종, 연도) 안 잔차 u0, u3의 3년 공분산 = 3년 뒤에도 남는 회사 간 차이의 분산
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

    # 회사 효과는 해마다 새로 뽑히지 않으므로 업종 합과 전체 합에 더 들어간 몫을 우변에서 뺀다
    rep = firm_repeats(njt)
    sY0, sI0, sIY0 = solve3(A, b)
    sY, sI, sIY = solve3(A, [b[0] + rep["mu"] * sF, b[1] - (rep["ind"] - rep["mu"]) * sF, b[2] + rep["mu"] * sF])
    tot = sY + sI + sIY + sF + sE
    tot0 = sY0 + sI0 + sIY0 + sF + sE
    sst = T0 - Tmu
    return {
        "N": N, "mean": mean_y, "sd": math.sqrt(tot),
        "KY": KY, "KI": KI, "KIY": KIY, "repeats": rep,
        "share_norepeat": {"year": sY0 / tot0, "ind": sI0 / tot0, "iy": sIY0 / tot0, "firm": sF / tot0, "err": sE / tot0},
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


def persistence(data):
    """업종·연도·ROA가 같은 3년 뒤 행을 이어(하나로 정해질 때만) 같은 관측치의 3년·6년 공분산을 견준다."""
    idx = defaultdict(list)
    for i, d in enumerate(data):
        idx[(d["year"], d["ind"], d["raw0"])].append(i)
    m0, m3 = defaultdict(list), defaultdict(list)
    for d in data:
        m0[(d["ind"], d["year"])].append(d["roa0"])
        m3[(d["ind"], d["year"])].append(d["roa3"])
    m0 = {k: sum(v) / len(v) for k, v in m0.items()}
    m3 = {k: sum(v) / len(v) for k, v in m3.items()}
    last = max(d["year"] for d in data)
    elig, a, b3, b6 = 0, [], [], []
    for d in data:
        if d["year"] + 3 > last:
            continue
        elig += 1
        hit = idx.get((d["year"] + 3, d["ind"], d["raw3"]), [])
        if len(hit) != 1:
            continue
        e = data[hit[0]]
        k, k3 = (d["ind"], d["year"]), (d["ind"], d["year"] + 3)
        a.append(d["roa0"] - m0[k])
        b3.append(d["roa3"] - m3[k])
        b6.append(e["roa3"] - m3[k3])
    c3 = sum(x * y for x, y in zip(a, b3)) / len(a)
    c6 = sum(x * y for x, y in zip(a, b6)) / len(a)
    return {"elig": elig, "linked": len(a), "corr3": corr(a, b3), "corr6": corr(a, b6), "ratio": c6 / c3}


def corr(x, y):
    mx, my = sum(x) / len(x), sum(y) / len(y)
    return sum((p - mx) * (q - my) for p, q in zip(x, y)) / math.sqrt(sum((p - mx) ** 2 for p in x) * sum((q - my) ** 2 for q in y))


def cell_ranks(v):
    """한 칸 안의 순위를 -0.5~0.5로(같은 값은 평균 순위)."""
    n = len(v)
    return [(sum(1 for y in v if y < x) + (sum(1 for y in v if y == x) - 1) / 2) / (n - 1) - 0.5 for x in v]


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
        ra, rb = [], []
        for y in sorted({d["year"] for d in g}):
            c = [d for d in g if d["year"] == y]
            if len(c) > 1:
                ra += cell_ranks([d["roa0"] for d in c])
                rb += cell_ranks([d["roa3"] for d in c])
        out.append({
            "ind": ind, "name": IND.get(ind, str(ind)), "n": n,
            "mean": m0, "sd": sd0, "corr3": cov / (sd0 * sd3),
            "rank3": corr(ra, rb), "slope3": cov / (sd0 * sd0),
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
        "persistence": persistence(w),
        "trans": quintile_transition(w),
        "industries": industry_table(w, 50),
    }
    print(json.dumps(res, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
