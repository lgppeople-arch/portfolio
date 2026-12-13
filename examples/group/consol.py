"""별도·연결 재무제표와 연결조정 전표.

연결은 매년 12월 31일 시산표(결산 마감 전)를 더한 뒤 조정 전표를 더해 만든다. 조정은 해마다 처음부터 다시 만든다(장부에 남기지 않는 정산표 방식).
  E1 투자-자본 상계(지배력 획득일 = 2021.12.31 지주사 전환일): 자본금·주식발행초과금·취득일 이익잉여금 ↔ 종속기업투자, 차액은 영업권, 지분 밖 몫은 비지배지분
  E2 취득 후 기초 이익잉여금의 비지배지분 몫(상향 미실현이익 반영)
  E3 종속기업 배당 제거(지주사 배당금수익, 비지배지분 몫은 비지배지분에서)
  E4 내부 매출·매입(원가·비용) 제거
  E5 미실현이익: 기말 재고 속 계열사 마진 제거, 기초분은 실현
  E6 내부 채권·채무 제거
  E7 내부 이자 제거
  E8 관계기업 지분법(취득 후 이익잉여금 몫, 당기 지분법이익, 배당 수령분 투자 차감)
"""
from collections import defaultdict

from common import ACCOUNTS, is_bs
from config import E_ASSOC, SHARE

GROUP = ("H", "A", "B", "C", "D")
IC_BAL = ("10800", "12000", "11400", "17900", "25100", "25300", "26500", "26400", "29300")
IS_ROWS = [
    ("매출액", ["40400", "41000", "41100", "41200", "41300"], -1),
    ("매출원가", ["45500"], 1),
    ("판매비와관리비", "8", 1),
    ("금융수익", ["90100"], -1),
    ("금융비용", ["93100"], 1),
    ("기타수익", ["90700", "91000"], -1),
    ("기타비용", ["93200", "93500"], 1),
    ("지분법이익", ["91500"], -1),
    ("법인세비용", ["99800"], 1),
]
BS_ORDER = [
    ("유동자산", ["현금및현금성자산", "단기금융상품", "매출채권", "기타채권", "단기대여금", "재고자산", "당기법인세자산", "기타유동자산"]),
    ("비유동자산", ["장기대여금", "종속기업투자", "관계기업투자", "유형자산", "무형자산"]),
    ("유동부채", ["매입채무", "기타채무", "단기차입금", "유동성장기부채", "당기법인세부채", "기타유동부채"]),
    ("비유동부채", ["장기차입금"]),
    ("자본", ["자본금", "자본잉여금", "이익잉여금", "비지배지분"]),
]


def pl_items(tb):
    """시산표(차변+) → 손익 항목(양수 표시)"""
    out = {}
    for name, accts, sign in IS_ROWS:
        if accts == "8":
            v = sum(val for a, val in tb.items() if a.startswith("8"))
        else:
            v = sum(tb.get(a, 0) for a in accts)
        out[name] = v * sign
    out["매출총이익"] = out["매출액"] - out["매출원가"]
    out["영업이익"] = out["매출총이익"] - out["판매비와관리비"]
    out["법인세비용차감전순이익"] = out["영업이익"] + out["금융수익"] - out["금융비용"] + out["기타수익"] - out["기타비용"] + out["지분법이익"]
    out["당기순이익"] = out["법인세비용차감전순이익"] - out["법인세비용"]
    assert out["당기순이익"] == -sum(v for a, v in tb.items() if not is_bs(a)), "손익 항목 합이 시산표와 다름"
    return out


IS_PRINT = ["매출액", "매출원가", "매출총이익", "판매비와관리비", "영업이익", "금융수익", "금융비용", "기타수익", "기타비용", "지분법이익",
            "법인세비용차감전순이익", "법인세비용", "당기순이익"]


def bs_items(tb_post):
    """결산 후 잔액 → 재무상태표 표시 줄(자산 양수, 부채·자본 양수)"""
    line = defaultdict(int)
    for a, v in tb_post.items():
        if not is_bs(a) or a == "10300" and False:
            continue
        name = ACCOUNTS[a][2]
        cls = ACCOUNTS[a][1]
        line[name] += v if cls == "A" else -v
    out = []
    tot = {}
    for sec, names in BS_ORDER:
        s = 0
        for n in names:
            out.append((sec, n, line.get(n, 0)))
            s += line.get(n, 0)
        tot[sec] = s
    tot["자산총계"] = tot["유동자산"] + tot["비유동자산"]
    tot["부채총계"] = tot["유동부채"] + tot["비유동부채"]
    tot["자본총계"] = tot["자본"]
    return out, tot


def cf_indirect(post0, post1, ni):
    """간접법: 현금 외 재무상태표 계정의 증감(−Δ차변잔액)을 구분별로 모으고, 이익잉여금은 순이익(영업)과 나머지(재무)로 나눈다"""
    cat = defaultdict(int)
    detail = defaultdict(int)
    for a in set(post0) | set(post1):
        if not is_bs(a) or a == "10300":
            continue
        d = -(post1.get(a, 0) - post0.get(a, 0))
        if d == 0:
            continue
        c = ACCOUNTS[a][3]
        if c == "re" or a == "39000":
            # 자본 중 순이익 몫은 영업(아래 당기순이익), 나머지는 재무(배당)
            continue
        k = {"op": "영업", "dep": "영업", "inv": "투자", "fin": "재무"}[c]
        cat[k] += d
        label = "감가상각·무형자산상각" if c == "dep" else ACCOUNTS[a][2] + " 증감"
        detail[(k, label)] += d
    eq0 = -(post0.get("37500", 0) + post0.get("39000", 0))
    eq1 = -(post1.get("37500", 0) + post1.get("39000", 0))
    other = (eq1 - eq0) - ni          # = −배당 결의
    cat["영업"] += ni
    detail[("영업", "당기순이익")] += ni
    cat["재무"] += other
    detail[("재무", "배당 결의(이익잉여금·비지배지분)")] += other
    return dict(cat), dict(detail)


def cf_direct(e, y, exclude_partners=()):
    cat = defaultdict(int)
    for en in e.entries:
        if en["date"].year != y or en["typ"] in ("기초",):
            continue
        for l in en["lines"]:
            if l["a"] != "10300":
                continue
            if l.get("partner") in exclude_partners:
                continue
            assert l.get("cf") in ("영업", "투자", "재무"), (e.code, en["memo"], l)
            cat[l["cf"]] += l["dr"] - l["cr"]
    return dict(cat)


def partner_balances(e):
    """연도 말(결산 마감 전) 계정·거래처별 잔액"""
    out = {}
    run = defaultdict(int)
    by_year = defaultdict(list)
    for en in e.entries:
        by_year[en["date"].year].append(en)
    out[2021] = None
    for y in range(2022, 2027):
        for en in by_year[y]:
            if en["typ"] == "결산마감":
                continue
            for l in en["lines"]:
                if l.get("partner"):
                    run[(l["a"], l["partner"])] += l["dr"] - l["cr"]
        out[y] = dict(run)
    # 기초
    run0 = defaultdict(int)
    for en in by_year[2022]:
        if en["typ"] == "기초":
            for l in en["lines"]:
                if l.get("partner"):
                    run0[(l["a"], l["partner"])] += l["dr"] - l["cr"]
    out[2021] = dict(run0)
    return out


class Consolidation:
    def __init__(self, g):
        self.g = g
        self.E = g.ent
        self.pb = {c: partner_balances(self.E[c]) for c in GROUP}
        h_open = self.pb["H"][2021]
        self.cost = {s: h_open[("18100", s)] for s in SHARE}
        post0 = {c: self.E[c].snap_post[(2021, 12)] for c in GROUP}
        self.eq_acq = {s: {a: -post0[s].get(a, 0) for a in ("33100", "34100", "37500")} for s in SHARE}
        self.entries = {}
        self.result = {}
        self.up = {2021: 0}
        self.margin = {}
        self.nci_cum = {s: 0 for s in SHARE}
        self.nci_div = {}
        self.nci_ni = {}
        e_re = E_ASSOC["equity_2021"]["이익잉여금"]
        self.e_re = {2021: e_re}
        for y in range(2022, 2027):
            self.e_re[y] = self.e_re[y - 1] + E_ASSOC["ni"][y] - E_ASSOC["div"][y]

    # ----------------------------------------------------- 미실현이익
    def unrealized(self, y):
        a = self.E["A"]
        inv = a.ic_inv.get(y)
        b = self.E["B"]
        rev = sum(r["매출액"] for r in b.cogs_rows if r["거래처"] == "A" and r["연월"].startswith(str(y)))
        cogs = sum(r["매출원가"] for r in b.cogs_rows if r["거래처"] == "A" and r["연월"].startswith(str(y)))
        m = (rev - cogs) / rev if rev else 0.0
        self.margin[y] = m
        parts = {k: int(round(inv[k] * m)) for k in ("15300", "16900", "15000")}
        return parts, inv

    def build(self, y):
        """연결조정 전표(연도 y)"""
        E = self.E
        J = []

        def je(code, memo, lines):
            dr = sum(v for _, v, _ in lines if v > 0)
            cr = -sum(v for _, v, _ in lines if v < 0)
            assert dr == cr, (code, memo, dr, cr)
            J.append({"code": code, "memo": memo, "lines": [(a, v, ent) for a, v, ent in lines if v != 0]})

        # E1
        for s, w in SHARE.items():
            eq = self.eq_acq[s]
            tot = sum(eq.values())
            gw = self.cost[s] - int(round(tot * w))
            nci = tot + gw - self.cost[s]
            je("E1", f"{E[s].name} 투자-자본 상계(지분 {w:.0%})", [("33100", eq["33100"], s), ("34100", eq["34100"], s), ("37500", eq["37500"], s),
                                                             ("23100", gw, s), ("18100", -self.cost[s], "H"), ("39000", -nci, s)])
        if y == 2021:
            return J
        up_parts, inv = self.unrealized(y)
        up_end = sum(up_parts.values())
        up_beg = self.up[y - 1]
        self.up[y] = up_end
        # E2: 지난해까지 비지배지분에 돌린 순이익 − 비지배지분 배당의 누적(= 비지배지분율 × 상향 미실현이익을 뺀 취득 후 이익잉여금)
        for s, w in SHARE.items():
            if w >= 1:
                continue
            v = self.nci_cum[s]
            je("E2", f"{E[s].name} 취득 후 기초 이익잉여금의 비지배지분 몫", [("37500", v, s), ("39000", -v, s)])
        # E3
        for s in SHARE:
            d_all = sum(l["dr"] - l["cr"] for en in E[s].entries if en["date"].year == y and en["typ"] == "배당"
                        for l in en["lines"] if l["a"] == "37500")
            if not d_all:
                continue
            h_part = sum(l["cr"] - l["dr"] for en in E["H"].entries if en["date"].year == y for l in en["lines"]
                         if l["a"] == "41300" and l.get("partner") == s)
            je("E3", f"{E[s].name} 배당 제거", [("41300", h_part, "H"), ("39000", d_all - h_part, s), ("37500", -d_all, s)])
            self.nci_div[(s, y)] = d_all - h_part
        # E4
        agg = defaultdict(int)
        for r in self.g.ic_log:
            if not r["연월"].startswith(str(y)):
                continue
            seller = E[r["판매법인"]]
            racct = seller.products()[r["제품"]]["acct"]
            bacct = "45500" if r["구매계정"] == "15300" else r["구매계정"]
            agg[(r["판매법인"], r["구매법인"], racct, bacct)] += r["공급가액"]
        for (s, b, ra, ba), v in sorted(agg.items()):
            je("E4", f"내부거래 제거: {E[s].name} → {E[b].name} {ACCOUNTS[ra][0]}/{ACCOUNTS[ba][0]}", [(ra, v, s), (ba, -v, b)])
        # E5
        if up_beg:
            je("E5", "기초 재고 미실현이익 실현(누리케미칼 → 누리세라믹스)", [("37500", up_beg, "B"), ("45500", -up_beg, "A")])
        if up_end:
            je("E5", f"기말 재고 미실현이익 제거(마진율 {self.margin[y]:.1%})", [("45500", up_end, "A")] + [(k, -v, "A") for k, v in up_parts.items()])
        # E6 내부 채권·채무
        pairs = defaultdict(int)
        for c in GROUP:
            for (a, p), v in self.pb[c][y].items():
                if p in GROUP and v and a in IC_BAL:
                    pairs[(c, p, a)] += v
        assets = defaultdict(int)
        liabs = defaultdict(int)
        lines = []
        for (c, p, a), v in sorted(pairs.items()):
            lines.append((a, -v, c))
            if v > 0:
                assets[(c, p)] += v
            else:
                liabs[(p, c)] += -v
        for k in set(assets) | set(liabs):
            assert assets.get(k, 0) == liabs.get(k, 0), ("내부 채권·채무 불일치", y, k, assets.get(k), liabs.get(k))
        if lines:
            je("E6", "내부 채권·채무 제거", lines)
        # E7 내부 이자
        ii = sum(l["cr"] - l["dr"] for en in E["H"].entries if en["date"].year == y for l in en["lines"]
                 if l["a"] == "90100" and l.get("partner") in GROUP)
        ie = sum(l["dr"] - l["cr"] for c in GROUP for en in E[c].entries if en["date"].year == y for l in en["lines"]
                 if l["a"] == "93100" and l.get("partner") == "H")
        assert ii == ie, ("내부 이자 불일치", y, ii, ie)
        if ii:
            je("E7", "내부 이자 제거(누리홀딩스 대여금)", [("90100", ii, "H"), ("93100", -ii, "C")])
        # E8 지분법
        sh = E_ASSOC["share"]
        post_acq = int(round(sh * (self.e_re[y - 1] - self.e_re[2021])))
        if post_acq:
            je("E8", "관계기업 취득 후 기초 이익잉여금 지분", [("18200", post_acq, "H"), ("37500", -post_acq, "H")])
        inc = int(round(sh * E_ASSOC["ni"][y]))
        je("E8", "관계기업 당기순이익 지분(지분법이익)", [("18200", inc, "H"), ("91500", -inc, "H")])
        dv = sum(l["cr"] - l["dr"] for en in E["H"].entries if en["date"].year == y for l in en["lines"]
                 if l["a"] == "41300" and l.get("partner") == "E")
        je("E8", "관계기업 배당 수령분 투자 차감", [("41300", dv, "H"), ("18200", -dv, "H")])
        return J

    def run(self):
        res = {}
        # 2021 기초
        tb = defaultdict(int)
        for c in GROUP:
            for a, v in self.E[c].snap_post[(2021, 12)].items():
                tb[a] += v
        J = self.build(2021)
        for j in J:
            for a, v, _ in j["lines"]:
                tb[a] += v
        res[2021] = {"tb": dict(tb), "post": dict(tb), "ni": 0, "ni_nci": 0, "J": J}
        for y in range(2022, 2027):
            tb = defaultdict(int)
            for c in GROUP:
                for a, v in self.E[c].snap[(y, 12)].items():
                    tb[a] += v
            J = self.build(y)
            for j in J:
                for a, v, _ in j["lines"]:
                    tb[a] += v
            tb = dict(tb)
            pl = pl_items(tb)
            ni = pl["당기순이익"]
            ni_nci = 0
            for s, w in SHARE.items():
                if w >= 1:
                    continue
                ni_s = self.E[s].ni[y]
                if s == "B":
                    ni_s -= self.up[y] - self.up[y - 1]
                v = int(round((1 - w) * ni_s))
                self.nci_ni[(s, y)] = v
                ni_nci += v
                self.nci_cum[s] += v - self.nci_div.get((s, y), 0)
            post = {a: v for a, v in tb.items() if is_bs(a)}
            post["37500"] = post.get("37500", 0) - (ni - ni_nci)
            post["39000"] = post.get("39000", 0) - ni_nci
            res[y] = {"tb": tb, "post": post, "pl": pl, "ni": ni, "ni_nci": ni_nci, "J": J}
        self.result = res
        return res
