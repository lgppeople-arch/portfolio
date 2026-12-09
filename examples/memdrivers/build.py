"""메모리 시나리오 v2.4 보강 자료: 수급 요인(금리·변동성·환율·심리), 메모리 가격 이력, 정책 사실.

  python3 examples/memdrivers/build.py      # → assets/data/mem-drivers.js (계산은 assets/engines/memdrivers.js)

수급 요인(일별, 2026.8.31~11.25 59거래일)
- 외국인 순매수(조원)·일별 수익률: assets/data/mem-flows.js(examples/memflow/flows.py, 네이버 증권 + 금융위원회 종가)
- 미국 10년물 금리(^TNX), 필라델피아 반도체지수(^SOX), VIX(^VIX), 원/달러(KRW=X), 코스피(^KS11): Yahoo Finance 일별 종가
  (Firecrawl Alexandria finance-yahoo-com equities/history, 2026.12.1 수집 → raw/*.json)
- VKOSPI: Investing.com 'KOSPI Volatility Historical Data' 화면에 보인 2026.10.28~11.27 23거래일만(raw/VKOSPI.txt)
- 시점 맞춤: 한국 장(t일)은 미국 장보다 먼저 끝나므로 금리·SOX·VIX는 t일 전 마지막 미국 거래일의 변화(전날 밤),
  원/달러는 t일 막대(서울 장과 대부분 겹침)의 변화를 쓴다. 같은 날 원/달러와 외국인 매매는 서로 영향을 주므로 인과가 아니다.

메모리 가격 이력: Micron 10-K의 회계연도 D램 평균판매가격(ASP) 변화. 범위 표현은 low = +2, mid = +5, high = +8로 숫자화.
"""
import json, os, re, math
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
RAW = os.path.join(HERE, "raw")
S = {k: json.load(open(os.path.join(RAW, k + ".json"))) for k in ("TNX", "SOX", "VIX", "KRWX", "KS11")}
VK = {l.split()[0]: float(l.split()[1]) for l in open(os.path.join(RAW, "VKOSPI.txt")) if l.strip() and not l.startswith("#")}
txt = open(os.path.join(ROOT, "assets", "data", "mem-flows.js"), encoding="utf-8").read()
FL = json.loads(re.search(r"const D = (\{.*\});", txt).group(1))

def last_two_before(ser, d):
    ks = sorted(k for k in ser if k < d); return ks[-1], ks[-2]
def same_day(ser, d):
    ks = sorted(ser); i = ks.index(d); return ks[i], ks[i - 1]

def drivers(d):
    a, b = last_two_before(S["TNX"], d); r = (S["TNX"][a] - S["TNX"][b]) * 100        # bp
    a, b = last_two_before(S["SOX"], d); sox = (S["SOX"][a] / S["SOX"][b] - 1) * 100   # %
    a, b = last_two_before(S["VIX"], d); vix = S["VIX"][a] - S["VIX"][b]               # 포인트
    a, b = same_day(S["KRWX"], d); fx = (S["KRWX"][a] / S["KRWX"][b] - 1) * 100       # % (+ = 원화 약세)
    return [round(r, 3), round(sox, 4), round(vix, 3), round(fx, 4)]

days = []
for d8, ret, f, o, h in FL["000660"]["series"]:
    days.append(d8[:4] + "-" + d8[4:6] + "-" + d8[6:])
X = [drivers(d) for d in days]
flow = {"days": days, "X": X, "names": ["미국 10년물 금리(bp, 전날 밤)", "필라델피아 반도체지수(%, 전날 밤)", "VIX(포인트, 전날 밤)", "원/달러(%, 같은 날, + = 원화 약세)"],
        "short": ["금리", "반도체 심리", "변동성", "환율"]}
for code in ("000660", "005930"):
    ser = {s[0]: s for s in FL[code]["series"]}
    flow[code] = {"F": [ser[d.replace("-", "")][2] for d in days], "R": [round(ser[d.replace("-", "")][1] * 100, 4) for d in days]}

# 11월 실제 경로(11.3~11.25 영업일 동안의 동인 누적 변화): 시나리오 '11월 재현'
nov = [i for i, d in enumerate(days) if d >= "2026-11-03"]
flow["nov"] = {"from": days[nov[0]], "to": days[nov[-1]], "n": len(nov), "dx": [round(sum(X[i][k] for i in nov), 3) for k in range(4)],
               "F": {c: round(sum(flow[c]["F"][i] for i in nov), 3) for c in ("000660", "005930")},
               "R": {c: round(sum(flow[c]["R"][i] for i in nov), 3) for c in ("000660", "005930")}}

# VKOSPI: 겹치는 기간의 코스피 20일 실현변동성과 상관, VIX 전날 밤 변화와 상관
ks = sorted(S["KS11"]); rv = {}
for i in range(21, len(ks)):
    r = [math.log(S["KS11"][ks[j]] / S["KS11"][ks[j - 1]]) for j in range(i - 19, i + 1)]
    m = sum(r) / 20; rv[ks[i]] = math.sqrt(sum((x - m) ** 2 for x in r) / 19 * 252) * 100
vd = sorted(VK)
def corr(a, b):
    ma, mb = sum(a) / len(a), sum(b) / len(b); sa = math.sqrt(sum((x - ma) ** 2 for x in a)); sb = math.sqrt(sum((y - mb) ** 2 for y in b))
    return sum((x - ma) * (y - mb) for x, y in zip(a, b)) / sa / sb
c_rv = corr([VK[d] for d in vd if d in rv], [rv[d] for d in vd if d in rv])
dv = [(vd[i], VK[vd[i]] - VK[vd[i - 1]]) for i in range(1, len(vd))]
c_vix = corr([x for _, x in dv], [drivers(d)[2] for d, _ in dv])
flow["vkospi"] = {"days": vd, "v": [VK[d] for d in vd], "corrRV": round(c_rv, 3), "corrVIX": round(c_vix, 3), "n": len(vd),
                  "level": {"from": VK[vd[0]], "to": VK[vd[-1]], "max": max(VK.values())}}
flow["krw"] = {"to": S["KRWX"][sorted(S["KRWX"])[-1]], "asof": sorted(S["KRWX"])[-1]}
flow["us10y"] = {"to": S["TNX"][sorted(S["TNX"])[-1]], "asof": sorted(S["TNX"])[-1]}

# Micron D램 ASP(회계연도, 전년 대비 %). src: 어느 10-K에서, kind: 'exact' 표·숫자 / 'range' 범위 표현 / 'derived' 매출과 출하로 역산
ASP = [
    [2007, -23, "FY2009 10-K", "exact"], [2008, -51, "FY2009 10-K", "exact"], [2009, -52, "FY2009 10-K", "exact"],
    [2010, 28, "FY2010 10-K", "exact"], [2011, -39, "FY2013 10-K 표", "exact"], [2012, -45, "FY2016 10-K 표", "exact"],
    [2013, -11, "FY2016 10-K 표", "exact"], [2014, 6, "FY2016 10-K 표", "exact"], [2015, -11, "FY2019 10-K 표", "exact"],
    [2016, -35, "FY2019 10-K 표", "exact"], [2017, 19, "FY2019 10-K 표", "exact"], [2018, 37, "FY2019 10-K 표", "exact"],
    [2019, -30, "FY2019 10-K 표", "exact"], [2020, -34, "FY2021 10-K 표", "exact"], [2021, 8, "FY2021 10-K 표", "exact"],
    [2022, 1, "FY2022 10-K: 매출 +12%, 비트 출하 10% 남짓 → 역산", "derived"], [2023, -48, "FY2023 10-K: '40%대 후반 하락'", "range"],
    [2024, 12, "FY2025 10-K: '10%대 초반 상승'", "range"], [2025, 42, "FY2025 10-K: '40%대 초반 상승'", "range"],
    [2026, 180, "FY2026 10-K: '약 180% 상승'(매출 +252%, 비트 20%대 중반)", "exact"]]

POLICY = {
    "fund": {"size": 10.76, "asof": "2026-11-25", "kospiCap": 3600, "note": "코스피 시가총액은 한국경제(11.25) '약정액이 시총의 0.3%에 못 미친다'에서 3,600조 원 이상으로 잡음. 증권시장안정펀드 약정 10조 7,600억 원(2020년 조성: 산업은행 2조, 5대 금융그룹 4.7조, 금융투자업권 1.5조). 코스피200 등 지수 추종 상품에 투자. 11.22 가동 준비 착수, 11.25 산업은행이 출자 가능액 파악 공문(확대 추진). 투입 여부는 재정경제부·한국은행·금융위원회·금융감독원이 결정"},
    "tax": {"divSep": [[0.2, 0.14], [3, 0.20], [50, 0.25], [1e9, 0.30]], "stt": [0.0015, 0.0020], "corp": 0.01, "majorHolder": 50}
}
# 연 회전율 = 일평균(거래대금 ÷ 시가총액) × 250, 같은 59거래일(금융위원회 주식시세정보)
OFF = json.load(open(os.path.join(ROOT, "examples", "memflow", "official.json")))
for c in ("000660", "005930"):
    ks = [k for k in sorted(OFF[c]) if days[0].replace("-", "") <= k <= days[-1].replace("-", "")]
    POLICY.setdefault("turnover", {})[c] = round(sum(OFF[c][k][1] / OFF[c][k][2] for k in ks) / len(ks) * 250, 3)
    POLICY.setdefault("mcap", {})[c] = round(OFF[c][ks[-1]][2] / 1e12, 1)
out = {"flow": flow, "asp": ASP, "policy": POLICY, "built": "2026-12-01"}
js = "/* 메모리 시나리오 v2.4 보강 자료(수급 요인·가격 이력·정책). examples/memdrivers/build.py 로 만든다 */\n(function (root) { const D = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n  if (typeof module === \"object\" && module.exports) module.exports = D; else root.MEM_DRIVERS = D; })(typeof self !== \"undefined\" ? self : this);\n"
open(os.path.join(ROOT, "assets", "data", "mem-drivers.js"), "w", encoding="utf-8").write(js)
print("days", len(days), days[0], days[-1], "nov", flow["nov"])
print("vkospi corr RV %.2f, corr dVIX %.2f" % (c_rv, c_vix))
