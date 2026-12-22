"""가상 '누리그룹' 설정: 지주사 1곳 + 종속기업 4곳 + 관계기업 1곳.

모든 이름·거래처·숫자는 가상이다. 실제 회사와 관계없다.
  H 누리홀딩스(지주사)      : 브랜드 사용료·경영자문료·배당·계열사 대여
  A 누리세라믹스(55%, 상장) : 반도체 장비용 세라믹·석영 부품. 원료 일부를 B에서, 물류를 C에서, 전산을 D에서 산다
  B 누리케미칼(80%)         : 고순도 알루미나 분말·세정약품·산업용 분말
  C 누리로지스(100%)        : 화물 운송·물류센터
  D 누리시스템즈(100%)      : SI 구축·IT 운영 대행
  E 한빛에너지(30%, 관계기업): 연결에서 지분법. 요약 재무 숫자만 둔다
"""
import math

from common import INFL, mi

SEED = 20261213
RATES = {"st": {2022: 0.038, 2023: 0.056, 2024: 0.050, 2025: 0.044, 2026: 0.041},
         "dep": {2022: 0.020, 2023: 0.038, 2024: 0.035, 2025: 0.028, 2026: 0.026}}
RAISE = {2022: 0.05, 2023: 0.02, 2024: 0.035, 2025: 0.04, 2026: 0.05}


def grow(table):
    return lambda n: (lambda y, m: int(round(n * table[y])))


def spec(name, acct, depts, drv, amt, vendor="", **kw):
    d = {"name": name, "acct": acct, "depts": depts, "drv": drv, "amt": amt, "vendor": vendor}
    d.update(kw)
    return d


def ic_fee(name, acct, dept, seller, prod, amt, **kw):
    return spec(name, (None, acct), [dept], "fixed", amt, ic=seller, ic_prod=prod, noise=0.0, **kw)


# ======================================================================= A 누리세라믹스
A_MFG = ["M10", "M20", "M30", "M40", "M50"]
g_a = grow({2022: 1.0, 2023: 1.0, 2024: 1.02, 2025: 1.06, 2026: 1.12})


def a_route(p):
    def f(y, m):
        if p in ("P1", "P2", "P5"):
            if mi(y, m) >= mi(2025, 10):
                return {"M10": 0.30, "M20": 0.40, "M50": 0.30}
            return {"M10": 0.40, "M20": 0.60}
        return {"P3": {"M30": 1.0}, "P4": {"M30": 1.0}, "P6": {"M40": 1.0}}[p]
    return f


def a_defect(base, p):
    def f(y, m):
        r = base
        if p == "P1" and (2024, 4) <= (y, m) <= (2024, 7):
            r = 0.12            # 2024년 2분기 정전척 품질 문제
        if p in ("P1", "P2", "P5") and (2025, 10) <= (y, m) <= (2026, 3):
            r += 0.03 * (mi(2026, 4) - mi(y, m)) / 6   # 2공장 초기 수율
        return r
    return f


def m50_heads(y, m):
    k = mi(y, m) - mi(2025, 7)
    if k < 0:
        return 0
    return [10, 18, 26][k] if k < 3 else (35 if y == 2025 else 38)


def a_hook(e, y, m):
    """분석에서 찾아낼 이상 거래 두 건(문서 '심어 둔 이상 거래' 참고)"""
    import datetime as _dt
    from common import bday_on_or_after, bday_on_or_before
    from engine import L
    if (y, m) == (2024, 5):
        # 외주가공비 송장을 이틀 사이 두 번 계상하고 둘 다 지급 → 8월에 돌려받음
        amt, vat = 118_400_000, 11_840_000
        for d in (_dt.date(2024, 5, 14), _dt.date(2024, 5, 16)):
            e.post(d, "비용", "외주가공(정밀가공 추가분)", [L("53300", amt, dept="M20", partner="외주가공 협력사 A"), L("13500", vat, partner="외주가공 협력사 A"),
                                                     L("25300", cr=amt + vat, partner="외주가공 협력사 A")])
            e.payables.append({"vendor": "외주가공 협력사 A", "amt": amt + vat, "vat": vat, "acct": "25300", "due": bday_on_or_after(_dt.date(2024, 6, 10))})
    if (y, m) == (2024, 8):
        e.post(bday_on_or_after(_dt.date(2024, 8, 20)), "수금", "외주가공비 중복 지급 환입", [L("10300", 130_240_000, cf="영업", partner="외주가공 협력사 A"),
                                                                                  L("53300", cr=118_400_000, dept="M20", partner="외주가공 협력사 A"),
                                                                                  L("13500", cr=11_840_000, partner="외주가공 협력사 A")])
    if (y, m) == (2025, 12):
        # 연말 마지막 날 출고 전 매출 계상(기간 귀속 오류) → 1월 초 취소
        sup, vat = 2_150_000_000, 215_000_000
        e.post(_dt.date(2025, 12, 31), "매출", "국내 장비사 A 정전척(연말 선계상)", [L("10800", sup + vat, partner="AC03", ref="A-INV-CUTOFF"),
                                                                       L("40400", cr=sup, prod="P1", partner="AC03", dept="S10"),
                                                                       L("25500", cr=vat, partner="AC03", ref="A-INV-CUTOFF")], "A-INV-CUTOFF")
    if (y, m) == (2026, 1):
        sup, vat = 2_150_000_000, 215_000_000
        e.post(bday_on_or_after(_dt.date(2026, 1, 5)), "매출", "국내 장비사 A 정전척 매출 취소(전기 선계상분)", [L("10800", cr=sup + vat, partner="AC03", ref="A-INV-CUTOFF"),
                                                                                    L("40400", sup, prod="P1", partner="AC03", dept="S10"),
                                                                                    L("25500", vat, partner="AC03", ref="A-INV-CUTOFF")], "A-INV-CUTOFF")


A = {
    "code": "A", "name": "누리세라믹스", "industry": "반도체 장비 부품 제조", "sales_dept": "S10", "ic_terms": 60,
    "depts": {"M10": ("성형팀", "mfg"), "M20": ("정밀가공팀", "mfg"), "M30": ("석영·SiC팀", "mfg"), "M40": ("세정서비스팀", "mfg"),
              "M50": ("2공장", "mfg"), "Q10": ("품질팀", "mfg"), "R10": ("연구소", "sga"), "S10": ("영업팀", "sga"), "A10": ("경영지원팀", "sga")},
    "heads": {"M10": g_a(45), "M20": g_a(60), "M30": g_a(50), "M40": g_a(20), "M50": m50_heads, "Q10": g_a(25), "R10": g_a(30),
              "S10": g_a(15), "A10": g_a(25)},
    "salary": {"mfg": 3_800_000, "sga": 5_000_000, "R10": 5_500_000}, "raise": RAISE, "bonus_target": 1.0, "bonus_margin": 0.12,
    "capacity": {"M10": 3200, "M20": 4800, "M30": 4500, "M40": 1400, "M50": lambda y, m: 4000 if mi(y, m) >= mi(2025, 10) else 0},
    "alloc_fallback": {"M50": ["M10", "M20"]},
    "products": {
        "P1": {"name": "정전척", "kind": "goods", "acct": "40400", "price": 30_000_000, "chg": {2023: -0.02, 2024: -0.03, 2025: 0.02, 2026: 0.08},
               "hours": 40, "route": a_route("P1"), "bom": {"M1": 40, "M2": 30, "M5": 3}, "mat_dept": "M10", "fg_months": 0.8, "wip": 0.15,
               "defect": a_defect(0.04, "P1"), "base": 60, "driver": "semi", "beta": 1.3,
               "extra": lambda y, m: 1.15 if y == 2026 else 1.0},
        "P2": {"name": "세라믹 히터", "kind": "goods", "acct": "40400", "price": 20_000_000, "chg": {2023: -0.02, 2024: -0.03, 2025: 0.02, 2026: 0.06},
               "hours": 30, "route": a_route("P2"), "bom": {"M1": 30, "M2": 25, "M5": 2}, "mat_dept": "M10", "fg_months": 0.8, "wip": 0.15,
               "defect": a_defect(0.035, "P2"), "base": 50, "driver": "semi", "beta": 1.3},
        "P3": {"name": "SiC 포커스링", "kind": "goods", "acct": "40400", "price": 3_000_000, "chg": {2023: -0.02, 2024: -0.03, 2025: 0.02, 2026: 0.06},
               "hours": 3, "route": a_route("P3"), "bom": {"M4": 12, "M6": 0.2}, "mat_dept": "M30", "fg_months": 0.6, "wip": 0.10,
               "defect": 0.025, "base": 600, "driver": "semi", "beta": 0.6},
        "P4": {"name": "석영 링·돔", "kind": "goods", "acct": "40400", "price": 1_500_000, "chg": {2023: -0.02, 2024: -0.03, 2025: 0.02, 2026: 0.06},
               "hours": 2, "route": a_route("P4"), "bom": {"M3": 7, "M6": 0.2}, "mat_dept": "M30", "fg_months": 0.6, "wip": 0.10,
               "defect": 0.02, "base": 900, "driver": "semi", "beta": 0.6},
        "P5": {"name": "세라믹 샤워헤드", "kind": "goods", "acct": "40400", "price": 5_000_000, "chg": {2023: -0.02, 2024: -0.03, 2025: 0.02, 2026: 0.06},
               "hours": 8, "route": a_route("P5"), "bom": {"M1": 30, "M2": 3}, "mat_dept": "M10", "fg_months": 0.8, "wip": 0.15,
               "defect": a_defect(0.03, "P5"), "base": 300, "driver": "semi", "beta": 1.1},
        "P6": {"name": "부품 세정·재생", "kind": "goods", "acct": "41000", "price": 300_000, "chg": {2023: -0.02, 2024: 0.0, 2026: 0.03},
               "hours": 0.5, "route": a_route("P6"), "bom": {"M6": 6}, "mat_dept": "M40", "fg_months": 0.0, "wip": 0.0,
               "defect": 0.005, "base": 2000, "driver": "semi", "beta": 0.5},
    },
    "customers": {
        "AC01": {"name": "국내 메모리사 A", "ccy": "KRW", "terms": 60, "adj": -0.05, "mix": {"P3": .35, "P4": .30, "P5": .15, "P6": .45}},
        "AC02": {"name": "국내 메모리사 B", "ccy": "KRW", "terms": lambda y, m: 90 if y >= 2026 else 60, "adj": -0.05,
                 "mix": {"P3": .25, "P4": .25, "P5": .10, "P6": .35}},
        "AC03": {"name": "국내 장비사 A", "ccy": "KRW", "terms": 90, "adj": 0.0, "mix": {"P1": .25, "P2": .25, "P5": .20}},
        "AC04": {"name": "국내 장비사 B", "ccy": "KRW", "terms": 90, "adj": 0.0, "mix": {"P1": .15, "P5": .20},
                 "delay": lambda y, m: 20 if y == 2023 else 0},
        "AC05": {"name": "국내 장비사 C", "ccy": "KRW", "terms": 60, "adj": 0.0, "mix": {"P2": .20, "P3": .10},
                 "delay": lambda y, m: 15 if y == 2023 else 0},
        "AC06": {"name": "해외 장비사 A", "ccy": "USD", "terms": 60, "adj": 0.05, "mix": {"P1": .30, "P2": .25}},
        "AC07": {"name": "해외 장비사 B", "ccy": "USD", "terms": 60, "adj": 0.05, "mix": {"P1": .20, "P5": .25}},
        "AC08": {"name": "해외 장비사 C", "ccy": "USD", "terms": 90, "adj": 0.05, "mix": {"P2": .30, "P5": .10, "P1": .10}},
        "AC09": {"name": "국내 파운드리", "ccy": "KRW", "terms": 60, "adj": -0.03, "mix": {"P3": .15, "P4": .20, "P6": .20}},
        "AC10": {"name": "해외 메모리 팹", "ccy": "USD", "terms": 30, "adj": 0.0, "mix": {"P3": .15, "P4": .25}},
    },
    "materials": {
        "M1": {"name": "고순도 알루미나 분말", "ic": "B", "ic_prod": "B1", "rm_months": 1.2},
        "M2": {"name": "질화알루미늄 분말", "sup": "AS02", "price": lambda y, m: 120_000 * 1.05 ** (y - 2022), "rm_months": 1.2},
        "M3": {"name": "고순도 석영 잉곳(USD/kg)", "sup": "AS03", "price": lambda y, m: {2022: 45, 2023: 47, 2024: 48, 2025: 50, 2026: 52}[y], "rm_months": 2.0},
        "M4": {"name": "SiC 소재", "sup": "AS04", "price": lambda y, m: 90_000 * INFL[y], "rm_months": 1.2},
        "M5": {"name": "전극·금속 부품 세트", "sup": "AS05", "price": lambda y, m: 1_500_000 * {2022: 1.0, 2023: 1.06, 2024: 1.10, 2025: 1.16, 2026: 1.25}[y], "rm_months": 1.0},
        "M6": {"name": "세정약품", "ic": "B", "ic_prod": "B2", "rm_months": 1.0},
    },
    "suppliers": {"AS02": {"name": "일본계 분말 상사", "ccy": "KRW", "terms": 60}, "AS03": {"name": "해외 석영 공급사", "ccy": "USD", "terms": 60},
                  "AS04": {"name": "국내 SiC 소재사", "ccy": "KRW", "terms": 60}, "AS05": {"name": "금속가공 협력사", "ccy": "KRW", "terms": 45}},
    "exp": [
        spec("전력비", ("51600", None), ["M10", "M50"], "power", 35_000, "전력공급사", fix=10_000_000),
        spec("전력비", ("51600", None), ["M20"], "power", 15_000, "전력공급사", fix=10_000_000),
        spec("전력비", ("51600", None), ["M30"], "power", 50_000, "전력공급사", fix=10_000_000),
        spec("전력비", ("51600", None), ["M40"], "power", 10_000, "전력공급사", fix=5_000_000),
        spec("설비 수선", ("52000", "82000"), A_MFG, "hours", 8_000, "설비 정비업체", fix=10_000_000),
        spec("공정 소모품", ("53000", "83000"), A_MFG, "hours", 15_000, "소모품 유통사"),
        spec("외주가공(능력 초과분)", ("53300", None), ["M10", "M20", "M50"], "excess", 250_000, "외주가공 협력사 A"),
        spec("외주가공(능력 초과분)", ("53300", None), ["M30"], "excess", 180_000, "외주가공 협력사 B"),
        spec("외주가공(상시)", ("53300", None), ["M20"], "fixed", 30_000_000, "외주가공 협력사 A"),
        spec("검사 외부의뢰", ("53500", "83100"), ["Q10"], "fixed", 10_000_000, "시험인증기관"),
        spec("검사 소모품", ("53000", "83000"), ["Q10"], "fixed", 20_000_000, "소모품 유통사"),
        spec("단체급식", ("51100", "81100"), list(["M10", "M20", "M30", "M40", "M50", "Q10", "R10", "S10", "A10"]), "head", 250_000, "급식 위탁업체"),
        spec("시험 재료", ("53000", "83000"), ["R10"], "fixed", 150_000_000, "소모품 유통사", noise=0.15),
        spec("특허·시험 수수료", ("53500", "83100"), ["R10"], "fixed", 30_000_000, "특허사무소", noise=0.2),
        spec("출장비", ("53500", "81200"), ["R10"], "head", 200_000, "여행사"),
        spec("해외 출장비", ("53500", "81200"), ["S10"], "head", 800_000, "여행사", noise=0.2),
        spec("고객 접대", ("53500", "81300"), ["S10"], "fixed", 40_000_000, "여러 음식점", vat=False),
        spec("전시회·광고", ("53500", "83300"), ["S10"], "fixed", 20_000_000, "광고대행사", noise=0.3),
        spec("통신비", ("53500", "81400"), ["S10", "A10"], "head", 100_000, "통신사"),
        spec("운송(외부)", ("53500", "82400"), ["S10"], "rev", 0.006, "외부 운송사"),
        spec("운송(계열사)", (None, "82400"), ["S10"], "rev", 0.014, ic="C", ic_prod="L1", noise=0.05),
        spec("보험료", ("53500", "82100"), ["A10"], "fixed", 600_000_000, "보험사", months=[1], vat=False, noise=0.03),
        spec("재산세", ("53500", "81700"), ["A10"], "fixed", 300_000_000, "지방자치단체", months=[7], vat=False, noise=0.03, cash=True),
        spec("재산세(토지)", ("53500", "81700"), ["A10"], "fixed", 200_000_000, "지방자치단체", months=[9], vat=False, noise=0.03, cash=True),
        spec("회계감사·법률 자문", ("53500", "83100"), ["A10"], "fixed", 60_000_000, "회계법인"),
        spec("사무 소모품·도서", ("53500", "83000"), ["A10"], "fixed", 13_000_000, "소모품 유통사"),
        ic_fee("IT 운영 대행", "84700", "A10", "D", "S2", 120_000_000),
    ],
    "fa": [
        {"cls": "20100", "dept": "A10", "acq": (2010, 1), "cost": 6_000_000_000, "life": None, "name": "1공장 토지"},
        {"cls": "20200", "dept": "M10", "acq": (2012, 1), "cost": 20_000_000_000, "life": 480, "name": "1공장 건물"},
        {"cls": "20600", "dept": "M10", "acq": (2016, 1), "cost": 12_000_000_000, "life": 96, "name": "성형·소성 설비 1차"},
        {"cls": "20600", "dept": "M10", "acq": (2019, 7), "cost": 8_000_000_000, "life": 96, "name": "성형·소성 설비 2차"},
        {"cls": "20600", "dept": "M20", "acq": (2017, 1), "cost": 15_000_000_000, "life": 96, "name": "정밀가공 설비 1차"},
        {"cls": "20600", "dept": "M20", "acq": (2020, 1), "cost": 10_000_000_000, "life": 96, "name": "정밀가공 설비 2차"},
        {"cls": "20600", "dept": "M30", "acq": (2018, 1), "cost": 9_000_000_000, "life": 96, "name": "석영·SiC 가공 설비"},
        {"cls": "20600", "dept": "M30", "acq": (2021, 1), "cost": 6_000_000_000, "life": 96, "name": "SiC 증착 설비"},
        {"cls": "20600", "dept": "M40", "acq": (2019, 1), "cost": 3_000_000_000, "life": 96, "name": "세정 라인"},
        {"cls": "20600", "dept": "Q10", "acq": (2020, 7), "cost": 4_000_000_000, "life": 96, "name": "검사·분석 장비"},
        {"cls": "21200", "dept": "A10", "acq": (2019, 1), "cost": 3_000_000_000, "life": 60, "name": "사무·연구 비품"},
        {"cls": "22700", "dept": "A10", "acq": (2019, 1), "cost": 2_000_000_000, "life": 60, "name": "ERP 소프트웨어"},
    ],
    "capex": [
        {"name": "설비 보완 투자", "cls": "20600", "dept": "M20", "from": (2022, 1), "to": (2026, 12), "amt": 150_000_000, "life": 96, "vendor": "설비 제작사"},
        {"name": "설비 보완 투자", "cls": "20600", "dept": "M30", "from": (2022, 1), "to": (2026, 12), "amt": 100_000_000, "life": 96, "vendor": "설비 제작사"},
        {"name": "비품 구입", "cls": "21200", "dept": "R10", "from": (2022, 1), "to": (2026, 12), "months": [3, 6, 9, 12], "amt": 30_000_000, "life": 60, "vendor": "사무기기 유통사"},
        {"name": "소프트웨어 구입", "cls": "22700", "dept": "A10", "from": (2022, 1), "to": (2026, 12), "months": [1], "amt": 300_000_000, "life": 60, "vendor": "누리시스템즈 외 SW 공급사"},
        {"name": "2공장 부지 매입", "cls": "20100", "dept": "M50", "from": (2024, 10), "to": (2024, 10), "amt": 8_000_000_000, "noise": 0, "life": None, "vendor": "토지 매도인"},
        {"name": "2공장 건축(건설중)", "cls": "21400", "dept": "M50", "proj": "2공장", "from": (2024, 11), "to": (2025, 9), "amt": 2_272_727_000, "noise": 0.05, "vendor": "종합건설사"},
        {"name": "2공장 설비(건설중)", "cls": "21400", "dept": "M50", "proj": "2공장", "from": (2025, 3), "to": (2025, 9), "amt": 2_857_142_000, "noise": 0.05, "vendor": "설비 제작사"},
        {"name": "석영 가공 설비 증설", "cls": "20600", "dept": "M30", "from": (2026, 9), "to": (2026, 9), "amt": 4_000_000_000, "noise": 0, "life": 96, "vendor": "설비 제작사"},
    ],
    "cip_transfer": [{"at": (2025, 10), "proj": "2공장", "memo": "2공장 준공: 건설중인자산 본계정 대체",
                      "to": [{"cls": "20200", "dept": "M50", "w": 0.55, "life": 480, "name": "2공장 건물"},
                             {"cls": "20600", "dept": "M50", "w": 0.45, "life": 96, "name": "2공장 설비"}]}],
    "loans": [{"lender": "은행B", "amt": 30_000_000_000, "rate": 0.043, "draw": (2025, 3, 15),
               "repay": [(2026 + (k + 1) // 4, [6, 9, 12, 3][k % 4], 1_875_000_000) for k in range(16)]}],
    "rates": RATES, "cash_band": (5_000_000_000, 20_000_000_000), "payout": 0.25, "holders": {"H": 0.55, "외부주주": 0.45},
    "prior_ni": 14_000_000_000, "prior_tax": 3_600_000_000, "hook": a_hook,
    "open": {"cash": 12_000_000_000, "deposit": 10_000_000_000, "st_loan": 10_000_000_000, "payable": 2_500_000_000, "withhold": 600_000_000,
             "vat": 1_500_000_000, "tax": 1_800_000_000, "bonus": 1_200_000_000, "capital": 5_000_000_000, "apic": 15_000_000_000,
             "cost_ratio": 0.62},
}

# ======================================================================= B 누리케미칼
g_b = grow({2022: 1.0, 2023: 0.98, 2024: 1.0, 2025: 1.04, 2026: 1.08})


def r1_price(y, m):
    k = mi(y, m)
    if mi(2024, 7) <= k <= mi(2025, 3):
        f = 1.35            # 2024년 하반기 수산화알루미늄 가격 급등
    elif k > mi(2025, 3):
        f = 1.15
    else:
        f = 1.0
    return 6_000 * INFL[y] * f


B = {
    "code": "B", "name": "누리케미칼", "industry": "세라믹 분말·세정약품", "sales_dept": "S10", "ic_terms": 45,
    "depts": {"M10": ("소성·분쇄팀", "mfg"), "M20": ("정제·혼합팀", "mfg"), "Q10": ("품질팀", "mfg"), "S10": ("영업팀", "sga"), "A10": ("관리팀", "sga")},
    "heads": {"M10": g_b(40), "M20": g_b(25), "Q10": g_b(12), "S10": g_b(10), "A10": g_b(15)},
    "salary": {"mfg": 3_800_000, "sga": 4_800_000}, "raise": RAISE, "bonus_target": 1.0, "bonus_margin": 0.10,
    "capacity": {"M10": 2600, "M20": 1100},
    "products": {
        "B1": {"name": "고순도 알루미나 분말(kg)", "kind": "goods", "acct": "40400", "price": 32_000, "chg": {2024: 0.08, 2025: 0.05},
               "hours": 0.02, "route": {"M10": 0.8, "M20": 0.2}, "bom": {"R1": 1.6, "R3": 0.05}, "mat_dept": "M10", "fg_months": 0.5, "wip": 0.08,
               "defect": 0.015, "base": 30_000, "driver": "semi", "beta": 0.9},
        "B2": {"name": "세정약품(L)", "kind": "goods", "acct": "40400", "price": 10_000, "chg": {2023: 0.02, 2025: 0.03},
               "hours": 0.01, "route": {"M20": 1.0}, "bom": {"R2": 1.1}, "mat_dept": "M20", "fg_months": 0.4, "wip": 0.05,
               "defect": 0.01, "base": 40_000, "driver": "semi", "beta": 0.5},
        "B3": {"name": "산업용 세라믹 분말(kg)", "kind": "goods", "acct": "40400", "price": 18_000, "chg": {2023: 0.03, 2024: 0.04},
               "hours": 0.015, "route": {"M10": 1.0}, "bom": {"R1": 1.4, "R3": 0.02}, "mat_dept": "M10", "fg_months": 0.5, "wip": 0.08,
               "defect": 0.015, "base": 50_000, "driver": "mfg", "beta": 1.0},
    },
    "ic_adj": {"A": -0.05},
    "customers": {
        "BC01": {"name": "국내 세라믹 부품사 X", "ccy": "KRW", "terms": 60, "mix": {"B1": .5, "B3": .2}},
        "BC02": {"name": "국내 디스플레이 소재사", "ccy": "KRW", "terms": 60, "mix": {"B2": .5, "B1": .2}},
        "BC03": {"name": "해외 소재 상사", "ccy": "USD", "terms": 60, "mix": {"B1": .3, "B3": .3}},
        "BC04": {"name": "산업용 내화물사", "ccy": "KRW", "terms": 90, "mix": {"B3": .5}, "delay": lambda y, m: 30 if (2023, 3) <= (y, m) <= (2023, 9) else 0},
        "BC05": {"name": "반도체 팹 세정 협력사", "ccy": "KRW", "terms": 45, "mix": {"B2": .5}},
    },
    "materials": {
        "R1": {"name": "수산화알루미늄", "sup": "BS01", "price": r1_price, "rm_months": 1.0},
        "R2": {"name": "산·용제 원료", "sup": "BS02", "price": lambda y, m: 3_000 * INFL[y], "rm_months": 0.8},
        "R3": {"name": "첨가제", "sup": "BS03", "price": lambda y, m: 40_000 * INFL[y], "rm_months": 1.5},
    },
    "suppliers": {"BS01": {"name": "원료 수입상", "ccy": "KRW", "terms": 30}, "BS02": {"name": "화학원료 대리점", "ccy": "KRW", "terms": 45},
                  "BS03": {"name": "첨가제 제조사", "ccy": "KRW", "terms": 60}},
    "exp": [
        spec("전력·가스", ("51600", None), ["M10"], "power", 120_000, "전력공급사", fix=30_000_000),
        spec("전력·가스", ("51600", None), ["M20"], "power", 60_000, "전력공급사", fix=15_000_000),
        spec("설비 수선", ("52000", "82000"), ["M10", "M20"], "hours", 15_000, "설비 정비업체", fix=15_000_000),
        spec("공정 소모품", ("53000", "83000"), ["M10", "M20", "Q10"], "fixed", 15_000_000, "소모품 유통사"),
        spec("외주 소성(능력 초과분)", ("53300", None), ["M10", "M20"], "excess", 200_000, "외주가공 협력사 C"),
        spec("폐기물 처리", ("53500", "83100"), ["M10", "M20"], "hours", 6_000, "환경 처리업체"),
        spec("단체급식", ("51100", "81100"), ["M10", "M20", "Q10", "S10", "A10"], "head", 230_000, "급식 위탁업체"),
        spec("출장·접대", ("53500", "81200"), ["S10"], "head", 500_000, "여행사"),
        spec("운송(계열사)", (None, "82400"), ["S10"], "rev", 0.020, ic="C", ic_prod="L1", noise=0.05),
        spec("운송(외부)", ("53500", "82400"), ["S10"], "rev", 0.005, "외부 운송사"),
        spec("보험료", ("53500", "82100"), ["A10"], "fixed", 200_000_000, "보험사", months=[1], vat=False),
        spec("재산세", ("53500", "81700"), ["A10"], "fixed", 120_000_000, "지방자치단체", months=[7, 9], vat=False, cash=True),
        spec("감사·자문 수수료", ("53500", "83100"), ["A10"], "fixed", 25_000_000, "회계법인"),
        spec("통신·사무", ("53500", "81400"), ["S10", "A10"], "head", 150_000, "통신사"),
        ic_fee("IT 운영 대행", "84700", "A10", "D", "S2", 50_000_000),
    ],
    "fa": [
        {"cls": "20100", "dept": "A10", "acq": (2008, 1), "cost": 3_000_000_000, "life": None, "name": "공장 토지"},
        {"cls": "20200", "dept": "M10", "acq": (2015, 1), "cost": 8_000_000_000, "life": 480, "name": "공장 건물"},
        {"cls": "20600", "dept": "M10", "acq": (2016, 1), "cost": 9_000_000_000, "life": 120, "name": "소성로·분쇄기"},
        {"cls": "20600", "dept": "M10", "acq": (2020, 1), "cost": 6_000_000_000, "life": 120, "name": "고순도 정제 라인"},
        {"cls": "20600", "dept": "M20", "acq": (2018, 1), "cost": 5_000_000_000, "life": 120, "name": "약품 혼합·충전 설비"},
        {"cls": "21200", "dept": "A10", "acq": (2020, 1), "cost": 600_000_000, "life": 60, "name": "사무 비품"},
    ],
    "capex": [
        {"name": "설비 보완 투자", "cls": "20600", "dept": "M10", "from": (2022, 1), "to": (2026, 12), "amt": 120_000_000, "life": 120, "vendor": "설비 제작사"},
        {"name": "정제 라인 증설", "cls": "20600", "dept": "M10", "from": (2025, 6), "to": (2025, 6), "amt": 5_000_000_000, "noise": 0, "life": 120, "vendor": "설비 제작사"},
    ],
    "rates": RATES, "cash_band": (2_000_000_000, 8_000_000_000), "payout": 0.30, "holders": {"H": 0.80, "외부주주": 0.20},
    "prior_ni": 3_500_000_000, "prior_tax": 900_000_000,
    "open": {"cash": 4_000_000_000, "deposit": 3_000_000_000, "payable": 600_000_000, "withhold": 150_000_000, "vat": 400_000_000,
             "tax": 450_000_000, "bonus": 300_000_000, "capital": 3_000_000_000, "apic": 5_000_000_000, "cost_ratio": 0.70},
}

# ======================================================================= C 누리로지스
g_c = grow({2022: 1.0, 2023: 1.0, 2024: 1.05, 2025: 1.10, 2026: 1.15})
DIESEL = {2022: 1.15, 2023: 1.00, 2024: 0.98, 2025: 0.97, 2026: 0.99}

C = {
    "code": "C", "name": "누리로지스", "industry": "화물 운송·물류센터", "sales_dept": "S10", "ic_terms": 30,
    "depts": {"M10": ("운송사업부", "mfg"), "M20": ("물류센터", "mfg"), "S10": ("영업팀", "sga"), "A10": ("관리팀", "sga")},
    "heads": {"M10": g_c(80), "M20": g_c(40), "S10": g_c(10), "A10": g_c(12)},
    "salary": {"mfg": 3_500_000, "sga": 4_800_000, "M20": 3_200_000}, "raise": RAISE, "bonus_target": 0.5, "bonus_margin": 0.05,
    "products": {
        "L1": {"name": "화물 운송", "kind": "service", "acct": "41000", "base": 1_800_000_000, "driver": "logi", "beta": 1.0, "noise": 0.04},
        "L2": {"name": "물류센터 보관·하역", "kind": "service", "acct": "41000", "base": 520_000_000, "driver": "logi", "beta": 0.8, "noise": 0.03},
    },
    "customers": {
        "CC01": {"name": "유통사 X", "ccy": "KRW", "terms": 45, "mix": {"L1": .4, "L2": .5}},
        "CC02": {"name": "가전 제조사 Y", "ccy": "KRW", "terms": 60, "mix": {"L1": .35, "L2": .2}},
        "CC03": {"name": "이커머스 Z", "ccy": "KRW", "terms": 30, "mix": {"L1": .25, "L2": .3}},
    },
    "exp": [
        spec("유류비", ("52200", None), ["M10"], "fn", 0, "주유 카드사", fn=lambda e, y, m, d: 0.12 * e.rev.get((y, m), 0) * DIESEL[y]),
        spec("외주 운송", ("53300", None), ["M10"], "rev", 0.25, "개인 화물차주 조합"),
        spec("차량 수선", ("52000", "82000"), ["M10"], "fixed", 50_000_000, "차량 정비업체"),
        spec("물류센터 임차료", ("53400", "81900"), ["M20"], "fixed", 150_000_000, "물류센터 임대인", noise=0.0),
        spec("물류센터 전력", ("51600", None), ["M20"], "fn", 0, "전력공급사", fn=lambda e, y, m, d: 20_000_000 * __import__("common").power_index(y, m)),
        spec("포장·하역 소모품", ("53000", "83000"), ["M20"], "fixed", 30_000_000, "소모품 유통사"),
        spec("단체급식", ("51100", "81100"), ["M10", "M20", "S10", "A10"], "head", 200_000, "급식 위탁업체"),
        spec("차량 보험료", ("53500", "82100"), ["A10"], "fixed", 80_000_000, "보험사", vat=False, noise=0.02),
        spec("영업 출장·접대", ("53500", "81300"), ["S10"], "fixed", 15_000_000, "여러 음식점", vat=False),
        spec("사무실 임차료", ("53500", "81900"), ["A10"], "fixed", 20_000_000, "사무실 임대인", noise=0.0),
        spec("감사·자문 수수료", ("53500", "83100"), ["A10"], "fixed", 20_000_000, "회계법인"),
        spec("통신비", ("53500", "81400"), ["A10"], "fixed", 5_000_000, "통신사"),
        spec("자동차세", ("53500", "81700"), ["A10"], "fixed", 90_000_000, "지방자치단체", months=[6, 12], vat=False, cash=True),
        ic_fee("IT 운영 대행", "84700", "A10", "D", "S2", 40_000_000),
    ],
    "fa": [
        {"cls": "20800", "dept": "M10", "acq": (2018, 1), "cost": 12_000_000_000, "life": 96, "name": "화물차 1차"},
        {"cls": "20800", "dept": "M10", "acq": (2020, 1), "cost": 6_000_000_000, "life": 96, "name": "화물차 2차"},
        {"cls": "20600", "dept": "M20", "acq": (2019, 1), "cost": 3_000_000_000, "life": 96, "name": "물류센터 자동화 설비"},
        {"cls": "21200", "dept": "A10", "acq": (2020, 1), "cost": 400_000_000, "life": 60, "name": "사무 비품"},
    ],
    "capex": [
        {"name": "화물차 교체", "cls": "20800", "dept": "M10", "from": (2022, 1), "to": (2026, 12), "amt": 200_000_000, "life": 96, "vendor": "상용차 판매사"},
        {"name": "화물차 증차", "cls": "20800", "dept": "M10", "from": (2023, 2), "to": (2023, 2), "amt": 8_000_000_000, "noise": 0, "life": 96, "vendor": "상용차 판매사"},
    ],
    "loans": [{"lender": "H", "amt": 10_000_000_000, "rate": 0.046, "draw": (2023, 1, 16), "repay": [(2024 + k, 1, 2_000_000_000) for k in range(5)]}],
    "rates": RATES, "cash_band": (1_500_000_000, 5_000_000_000), "payout": 0.20, "holders": {"H": 1.0},
    "prior_ni": 800_000_000, "prior_tax": 200_000_000,
    "open": {"cash": 3_000_000_000, "payable": 900_000_000, "withhold": 120_000_000, "vat": 350_000_000, "tax": 100_000_000,
             "bonus": 100_000_000, "capital": 2_000_000_000, "apic": 3_000_000_000},
}

# ======================================================================= D 누리시스템즈
g_d = grow({2022: 1.0, 2023: 1.03, 2024: 1.05, 2025: 1.10, 2026: 1.15})
D = {
    "code": "D", "name": "누리시스템즈", "industry": "IT 서비스(SI·운영 대행)", "sales_dept": "S10", "ic_terms": 30,
    "depts": {"M10": ("개발본부", "mfg"), "M20": ("운영본부", "mfg"), "S10": ("영업팀", "sga"), "A10": ("관리팀", "sga")},
    "heads": {"M10": g_d(130), "M20": g_d(60), "S10": g_d(12), "A10": g_d(15)},
    "salary": {"mfg": 4_500_000, "M10": 5_000_000, "sga": 5_000_000}, "raise": RAISE, "bonus_target": 1.0, "bonus_margin": 0.08,
    "products": {
        "S1": {"name": "SI 구축", "kind": "service", "acct": "41000", "base": 1_300_000_000, "driver": "it", "beta": 1.5, "noise": 0.25},
        "S2": {"name": "IT 운영 대행", "kind": "service", "acct": "41000", "base": 900_000_000, "driver": "it", "beta": 0.6, "noise": 0.04},
    },
    "customers": {
        "DC01": {"name": "금융사 P", "ccy": "KRW", "terms": 60, "mix": {"S1": .4, "S2": .3}},
        "DC02": {"name": "공공기관 Q", "ccy": "KRW", "terms": 90, "mix": {"S1": .35}},
        "DC03": {"name": "유통사 R", "ccy": "KRW", "terms": 45, "mix": {"S1": .25, "S2": .45}},
        "DC04": {"name": "제조사 S", "ccy": "KRW", "terms": 60, "mix": {"S2": .25}},
    },
    "exp": [
        spec("외주 개발", ("53300", None), ["M10"], "fn", 0, "개발 협력사", fn=lambda e, y, m, d: 0.15 * e.rev.get((y, m), 0)),
        spec("SW 라이선스·클라우드", ("53500", None), ["M20"], "fixed", 120_000_000, "클라우드 사업자"),
        spec("단체급식", ("51100", "81100"), ["M10", "M20", "S10", "A10"], "head", 200_000, "급식 위탁업체"),
        spec("사무실 임차료", ("53400", "81900"), ["M10", "A10"], "fixed", 40_000_000, "사무실 임대인", noise=0.0),
        spec("교육훈련", ("53500", "83100"), ["M10", "M20"], "head", 50_000, "교육기관"),
        spec("영업 접대", ("53500", "81300"), ["S10"], "fixed", 12_000_000, "여러 음식점", vat=False),
        spec("감사·자문 수수료", ("53500", "83100"), ["A10"], "fixed", 15_000_000, "회계법인"),
        spec("통신비", ("53500", "81400"), ["A10"], "fixed", 8_000_000, "통신사"),
    ],
    "fa": [
        {"cls": "21200", "dept": "M10", "acq": (2020, 1), "cost": 2_000_000_000, "life": 60, "name": "개발 장비·서버"},
        {"cls": "22700", "dept": "M20", "acq": (2020, 7), "cost": 1_500_000_000, "life": 60, "name": "운영 플랫폼"},
    ],
    "capex": [
        {"name": "개발 장비 교체", "cls": "21200", "dept": "M10", "from": (2022, 1), "to": (2026, 12), "amt": 40_000_000, "life": 60, "vendor": "서버 유통사"},
    ],
    "rates": RATES, "cash_band": (1_500_000_000, 6_000_000_000), "payout": 0.30, "holders": {"H": 1.0},
    "prior_ni": 1_200_000_000, "prior_tax": 300_000_000,
    "open": {"cash": 3_500_000_000, "payable": 500_000_000, "withhold": 220_000_000, "vat": 500_000_000, "tax": 150_000_000,
             "bonus": 250_000_000, "capital": 1_000_000_000, "apic": 2_000_000_000},
}

# ======================================================================= E 한빛에너지(관계기업, 요약만)
E_ASSOC = {
    "code": "E", "name": "한빛에너지", "share": 0.30, "cost": 32_000_000_000,
    "equity_2021": {"자본금": 20_000_000_000, "주식발행초과금": 20_000_000_000, "이익잉여금": 60_000_000_000},
    "ni": {2022: 12_000_000_000, 2023: 8_000_000_000, 2024: 15_000_000_000, 2025: 18_000_000_000, 2026: 20_000_000_000},
    "div": {2022: 5_000_000_000, 2023: 5_000_000_000, 2024: 4_000_000_000, 2025: 6_000_000_000, 2026: 7_000_000_000},   # 그해 3월 결의, 4월 지급
}

# ======================================================================= H 누리홀딩스
SHARE = {"A": 0.55, "B": 0.80, "C": 1.0, "D": 1.0}
PREMIUM = {"A": 29_000_000_000, "B": 2_000_000_000, "C": 0, "D": 1_500_000_000}    # 지주사 전환 때 순자산 지분을 넘어 치른 값(영업권)


def h_invest(g):
    out = []
    for s, w in SHARE.items():
        e = g.ent[s]
        eq = -(e.bal["33100"] + e.bal["34100"] + e.bal["37500"])
        out.append({"acct": "18100", "cost": int(round(eq * w)) + PREMIUM[s], "partner": s})
    out.append({"acct": "18200", "cost": E_ASSOC["cost"], "partner": "E"})
    return out


def h_hook(e, y, m):
    """관계기업 배당(3월 결의·4월 지급)"""
    if m == 3:
        v = int(round(E_ASSOC["div"][y] * E_ASSOC["share"]))
        d = __import__("common").bday_on_or_before(__import__("datetime").date(y, 3, 25))
        from engine import L
        e.post(d, "배당", "한빛에너지 배당 결의(관계기업)", [L("12000", v, partner="E"), L("41300", cr=v, partner="E")])
        e.assoc_div = v
    if m == 4 and getattr(e, "assoc_div", 0):
        d = __import__("common").bday_on_or_before(__import__("datetime").date(y, 4, 20))
        from engine import L
        e.post(d, "배당", "한빛에너지 배당금 수령(관계기업)", [L("10300", e.assoc_div, cf="영업", partner="E"), L("12000", cr=e.assoc_div, partner="E")])
        e.assoc_div = 0


H = {
    "code": "H", "name": "누리홀딩스", "industry": "지주회사", "sales_dept": "A10", "ic_terms": 25,
    "depts": {"A10": ("전략·재무실", "sga")},
    "heads": {"A10": grow({2022: 1.0, 2023: 1.0, 2024: 1.03, 2025: 1.06, 2026: 1.09})(25)},
    "salary": {"sga": 7_000_000}, "raise": RAISE, "bonus_target": 1.0, "bonus_margin": 0.30,
    "products": {
        "H1": {"name": "브랜드 사용료", "kind": "service", "acct": "41100", "ic_only": True},
        "H2": {"name": "경영자문", "kind": "service", "acct": "41200", "ic_only": True},
    },
    "customers": {},
    "exp": [
        spec("본사 임차료", (None, "81900"), ["A10"], "fixed", 60_000_000, "사무실 임대인", noise=0.0),
        spec("감사·법률 자문", (None, "83100"), ["A10"], "fixed", 40_000_000, "회계법인", noise=0.2),
        spec("그룹 광고", (None, "83300"), ["A10"], "fixed", 50_000_000, "광고대행사", noise=0.3),
        spec("출장비", (None, "81200"), ["A10"], "head", 300_000, "여행사"),
        spec("접대비", (None, "81300"), ["A10"], "fixed", 15_000_000, "여러 음식점", vat=False),
        spec("단체급식", (None, "81100"), ["A10"], "head", 250_000, "급식 위탁업체"),
        ic_fee("IT 운영 대행", "84700", "A10", "D", "S2", 20_000_000),
    ],
    "fa": [{"cls": "21200", "dept": "A10", "acq": (2021, 12), "cost": 500_000_000, "life": 60, "name": "본사 비품"}],
    "capex": [],
    "rates": RATES, "cash_band": (3_000_000_000, 15_000_000_000), "payout": 0.40, "holders": {"외부주주": 1.0},
    "prior_ni": 4_000_000_000, "prior_tax": 0, "hook": h_hook,
    "open": {"cash": 15_000_000_000, "payable": 100_000_000, "withhold": 60_000_000, "vat": 0, "tax": 0, "bonus": 200_000_000,
             "capital": 50_000_000_000, "apic": 80_000_000_000, "invest": h_invest},
}

MGMT_FEE = {"A": 80_000_000, "B": 30_000_000, "C": 20_000_000, "D": 20_000_000}
ROYALTY = 0.004


def phase2(g, y, m):
    """지주사 청구: 경영자문료(매월), 브랜드 사용료(분기 말, 분기 매출 × 0.4%)"""
    from common import month_end
    from engine import L
    h = g.ent["H"]
    me = month_end(y, m)
    for s, fee in MGMT_FEE.items():
        g.trade(h, g.ent[s], me, "H2", 0, int(round(fee * INFL[y])), [L("84600", 0, dept="A10")], "25300", h.c["ic_terms"], "경영자문료")
    if m in (3, 6, 9, 12):
        for s in MGMT_FEE:
            e = g.ent[s]
            q = sum(e.rev.get((y, mm), 0) for mm in (m - 2, m - 1, m))
            g.trade(h, e, me, "H1", 0, int(round(q * ROYALTY)), [L("84500", 0, dept="A10")], "25300", h.c["ic_terms"], "브랜드 사용료")


ENTITIES = [A, B, D, C, H]       # 처리 순서: 원료를 사는 A가 B보다 먼저, 물류 C는 A·B 다음, 지주사는 마지막


# ----------------------------------------------------------------------- 기초 잔액 자동 추정
def auto_open(cfg):
    o = cfg["open"]
    prods = cfg.get("products", {})
    custs = cfg.get("customers", {})
    # 거래처별 월 매출(2021년 말 수준 ≈ 기준 수요)
    arm = {}
    for p, pr in prods.items():
        if pr.get("ic_only"):
            continue
        ws = {cu: cc["mix"].get(p, 0) for cu, cc in custs.items() if cc["mix"].get(p, 0) > 0}
        tw = sum(ws.values())
        for cu, w in ws.items():
            unit = pr["price"] * (1 + custs[cu].get("adj", 0.0)) if pr["kind"] == "goods" else 1.0
            arm[cu] = arm.get(cu, 0) + pr["base"] * w / tw * unit
    o["ar_month"] = {k: int(round(v)) for k, v in arm.items()}
    # 원재료·제품·재공품
    use = {}
    for p, pr in prods.items():
        if pr["kind"] != "goods":
            continue
        for mat, q in pr.get("bom", {}).items():
            use[mat] = use.get(mat, 0) + pr["base"] * q
    rm, ap = {}, {}
    for mat, mc in cfg.get("materials", {}).items():
        if mc.get("ic"):
            unit = {"B1": 30_400, "B2": 9_500}[mc["ic_prod"]]
        else:
            unit = mc["price"](2022, 1)
            if cfg["suppliers"][mc["sup"]]["ccy"] == "USD":
                unit *= 1185.0
            ap[mc["sup"]] = ap.get(mc["sup"], 0) + int(round(use.get(mat, 0) * unit))
        rm[mat] = (int(round(use.get(mat, 0) * mc.get("rm_months", 1.2))), unit)
    if rm:
        o["rm"] = rm
    o["ap"] = ap
    cr = o.get("cost_ratio", 0.65)
    o["fg"] = {p: (int(round(pr["base"] * pr.get("fg_months", 0.8))), pr["price"] * cr) for p, pr in prods.items() if pr["kind"] == "goods" and pr.get("fg_months", 0.8) > 0}
    o["wip"] = {p: int(round(pr["base"] * pr["price"] * cr * pr.get("wip", 0.1))) for p, pr in prods.items() if pr["kind"] == "goods" and pr.get("wip", 0) > 0}
    return cfg


for _c in ENTITIES:
    auto_open(_c)
