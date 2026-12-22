"""회사 하나의 월별 거래를 전표로 만드는 엔진과, 계열사 사이 거래를 양쪽 장부에 같이 쓰는 그룹 엔진.

흐름(매월)
  1단계  회사별 영업: 매출 → 생산 계획 → 원재료 매입(계열사 매입은 양쪽 장부 동시) → 출고 → 급여·경비 → 수금·지급
  2단계  지주사 청구: 경영자문료(매월), 브랜드 사용료(분기)
  3단계  회사별 월말: 상여 충당 → 감가상각 → 원가대체 → 제품 완성 → 매출원가 → 이자·차입 상환 → 자금 운용 → (분기) 부가세 정리
         → (12월) 외화 환산·유동성 대체·법인세·결산 마감
"""
import datetime as dt
import math
from collections import defaultdict

import numpy as np

from common import (ACCOUNTS, ACCUM, LABOR_ACCTS, MFG_SGA, FX_M, FX_OPEN, INFL, alloc, add_months, bday_on_or_after,
                    bday_on_or_before, bdays, driver, is_bs, mi, month_end, power_index)

VAT = 0.10
NCOMP = 4          # 원가 구성: 외부 재료, 계열사 재료, 노무비, 경비
COMP_NAMES = ["재료비(외부)", "재료비(계열사)", "노무비", "경비"]


def L(a, dr=0, cr=0, **kw):
    d = {"a": a, "dr": int(dr), "cr": int(cr)}
    d.update(kw)
    return d


class Entity:
    def __init__(self, cfg, group, rng):
        self.c = cfg
        self.code = cfg["code"]
        self.name = cfg["name"]
        self.g = group
        self.rng = rng
        self.entries = []
        self.bal = defaultdict(int)
        self.ar, self.ap, self.payables = [], [], []
        self.rm, self.wip, self.fg = {}, {}, {}
        self.fa, self.loans = [], []
        self.snap, self.snap_post = {}, {}
        self.ops = []          # 생산·가동 기록
        self.hc = []           # 인원·급여 기록
        self.cogs_rows = []    # 매출원가 구성(제품·거래처별)
        self.mat_in = defaultdict(lambda: np.zeros(NCOMP))
        self.mcost = defaultdict(int)
        self.sales = defaultdict(lambda: [0, 0])
        self.rev = defaultdict(int)
        self.bonus_acc = defaultdict(int)
        self.vat_due = []
        self.div_payable = []
        self.tax_paid_interim = 0
        self.prior_tax = cfg.get("prior_tax", 0)
        self.prior_ni = cfg.get("prior_ni", 0)
        self.inv_no = 0
        self.bonus_confirmed = 0
        self.ic_inv = {}
        self.ni = {}

    # ------------------------------------------------------------ 장부
    def post(self, date, typ, memo, lines, ref=""):
        out = []
        for l in lines:
            net = l["dr"] - l["cr"]
            if net == 0:
                continue
            l["dr"], l["cr"] = (net, 0) if net > 0 else (0, -net)
            out.append(l)
        tdr = sum(l["dr"] for l in out)
        tcr = sum(l["cr"] for l in out)
        assert tdr == tcr, (self.code, date, typ, memo, tdr, tcr)
        if not out:
            return
        for l in out:
            assert l["a"] in ACCOUNTS, l["a"]
            self.bal[l["a"]] += l["dr"] - l["cr"]
            a = l["a"]
            if a.startswith("5") and typ != "원가대체" and a != "50100":
                self.mcost[(l.get("dept"), a)] += l["dr"] - l["cr"]
            if a in ("40400", "41000", "41100", "41200"):
                self.rev[(date.year, date.month)] += l["cr"] - l["dr"]
        self.entries.append({"date": date, "typ": typ, "memo": memo, "ref": ref, "lines": out})

    def next_ref(self, kind):
        self.inv_no += 1
        return f"{self.code}-{kind}-{self.inv_no:06d}"

    def rnd(self, sd):
        return float(math.exp(self.rng.normal(0, sd) - sd * sd / 2))

    def day(self, y, m, lo=0.0, hi=1.0):
        ds = bdays(y, m)
        i = int(self.rng.integers(int(lo * (len(ds) - 1)), int(hi * (len(ds) - 1)) + 1))
        return ds[min(i, len(ds) - 1)]

    # ------------------------------------------------------------ 설정 도우미
    def products(self):
        return self.c.get("products", {})

    def dept_kind(self, d):
        return self.c["depts"][d][1]

    def acct_for(self, nature, dept):
        a = MFG_SGA[nature]
        return a[0] if self.dept_kind(dept) == "mfg" else a[1]

    def heads(self, d, y, m):
        f = self.c["heads"][d]
        return f(y, m) if callable(f) else f

    def salary(self, d, y, m):
        base = self.c["salary"][self.dept_kind(d) if d not in self.c["salary"] else d]
        idx = 1.0
        for yy in range(2022, y + 1):      # 인상은 매년 3월부터
            if yy < y or m >= 3:
                idx *= 1 + self.c["raise"].get(yy, 0.0)
        return int(round(base * idx / 1000.0)) * 1000

    def price(self, p, cust, y):
        pr = self.products()[p]
        base = pr["price"]
        for yy in range(2023, y + 1):
            base *= 1 + pr.get("chg", {}).get(yy, 0.0)
        adj = 0.0
        if cust in self.c["customers"]:
            adj = self.c["customers"][cust].get("adj", 0.0)
        elif cust in self.c.get("ic_adj", {}):
            adj = self.c["ic_adj"][cust]
        return base * (1 + adj)

    def route(self, p, y, m):
        r = self.products()[p].get("route", {})
        return r(y, m) if callable(r) else r

    # ------------------------------------------------------------ 기초 잔액
    def opening(self):
        c = self.c
        d0 = dt.date(2022, 1, 1)
        lines = []
        o = c["open"]
        lines.append(L("10300", o["cash"], partner="은행A"))
        if o.get("deposit"):
            lines.append(L("10500", o["deposit"], partner="은행A"))
        # 매출채권: 2021년 11·12월 매출로 남은 것
        for cust, cc in c["customers"].items():
            mrev = o["ar_month"].get(cust, 0)
            for k, (yy, mm) in enumerate([(2021, 11), (2021, 12)]):
                tdays = cc["terms"](2021, 12) if callable(cc["terms"]) else cc["terms"]
                due = bday_on_or_after(month_end(yy, mm) + dt.timedelta(days=tdays))
                if due < d0 or mrev == 0:
                    continue
                ref = self.next_ref("AR")
                if cc["ccy"] == "USD":
                    usd = round(mrev / FX_OPEN, 2)
                    carry = int(round(usd * FX_OPEN))
                    self.ar.append({"ref": ref, "cust": cust, "due": due, "carry": carry, "usd": usd})
                    lines.append(L("10800", carry, partner=cust, ref=ref, cur="USD", fx_amt=usd))
                else:
                    amt = int(round(mrev * 1.1))
                    self.ar.append({"ref": ref, "cust": cust, "due": due, "carry": amt, "usd": None})
                    lines.append(L("10800", amt, partner=cust, ref=ref))
        # 매입채무
        for sup, amt in o.get("ap", {}).items():
            sc = c["suppliers"][sup]
            for yy, mm in [(2021, 11), (2021, 12)]:
                due = bday_on_or_after(month_end(yy, mm) + dt.timedelta(days=sc["terms"]))
                if due < d0:
                    continue
                ref = self.next_ref("AP")
                if sc["ccy"] == "USD":
                    usd = round(amt / FX_OPEN, 2)
                    carry = int(round(usd * FX_OPEN))
                    self.ap.append({"ref": ref, "sup": sup, "due": due, "carry": carry, "usd": usd})
                    lines.append(L("25100", cr=carry, partner=sup, ref=ref, cur="USD", fx_amt=usd))
                else:
                    a2 = int(round(amt * 1.1))
                    self.ap.append({"ref": ref, "sup": sup, "due": due, "carry": a2, "usd": None})
                    lines.append(L("25100", cr=a2, partner=sup, ref=ref))
        # 12월 경비 미지급금(1월 10일 지급)
        if o.get("payable"):
            amt = o["payable"]
            vat = int(round(amt / 11))
            self.payables.append({"vendor": "여러 거래처", "amt": amt, "vat": vat, "acct": "25300", "due": bday_on_or_after(dt.date(2022, 1, 10))})
            lines.append(L("25300", cr=amt, partner="여러 거래처"))
        if o.get("withhold"):
            lines.append(L("25400", cr=o["withhold"], partner="국세청·공단"))
        if o.get("vat"):
            lines.append(L("26100", cr=o["vat"], partner="세무서"))
            self.vat_due.append((bday_on_or_before(dt.date(2022, 1, 25)), o["vat"]))
        if o.get("tax"):
            lines.append(L("26150", cr=o["tax"], partner="세무서"))
        if o.get("bonus"):
            lines.append(L("26200", cr=o["bonus"], partner="임직원"))
            self.bonus_confirmed = o["bonus"]
        if o.get("st_loan"):
            lines.append(L("26000", cr=o["st_loan"], partner="은행A"))
        # 재고
        for mat, (q, unit) in o.get("rm", {}).items():
            v = int(round(q * unit))
            self.rm[mat] = [q, v]
            lines.append(L("15300", v, item=mat, qty=q))
        for p, v in o.get("wip", {}).items():
            comp = np.array(self.c["products"][p].get("comp0", [0.35, 0.0, 0.3, 0.35])) * v
            self.wip[p] = [v, comp]
            lines.append(L("16900", v, prod=p))
        for p, (q, unit) in o.get("fg", {}).items():
            v = int(round(q * unit))
            comp = np.array(self.c["products"][p].get("comp0", [0.35, 0.0, 0.3, 0.35])) * v
            self.fg[p] = [q, v, comp]
            lines.append(L("15000", v, prod=p, qty=q))
        # 고정자산
        for a in c.get("fa", []):
            r = dict(a)
            months = max(0, mi(2022, 1) - mi(*a["acq"]))
            r["monthly"] = int(round(a["cost"] / a["life"])) if a.get("life") else 0
            r["accum"] = min(a["cost"], r["monthly"] * months) if a.get("life") else 0
            r["id"] = f"{self.code}-FA{len(self.fa) + 1:04d}"
            self.fa.append(r)
            lines.append(L(a["cls"], a["cost"], dept=a["dept"], item=r["id"]))
            if r["accum"]:
                lines.append(L(ACCUM[a["cls"]], cr=r["accum"], dept=a["dept"], item=r["id"]))
        # 투자·대여
        if callable(o.get("invest")):
            o["invest"] = o["invest"](self.g)
        for inv in o.get("invest", []):
            lines.append(L(inv["acct"], inv["cost"], partner=inv["partner"]))
        lines.append(L("33100", cr=o["capital"]))
        lines.append(L("34100", cr=o["apic"]))
        net = sum(l["dr"] - l["cr"] for l in lines)
        lines.append(L("37500", cr=net))
        self.post(d0, "기초", "2022년 기초 잔액", lines)
        self.snap_post[(2021, 12)] = dict(self.bal)

    # ------------------------------------------------------------ 1단계: 영업
    def begin(self, y, m):
        self.sales = defaultdict(lambda: [0, 0])
        self.mat_in = defaultdict(lambda: np.zeros(NCOMP))
        self.mcost = defaultdict(int)
        self.mrev_ext = 0
        self.hours = defaultdict(float)
        self.prod_hours = defaultdict(float)
        self.started = {}
        self.excess = {}

    def ops_month(self, y, m):
        self.g.settle(self, y, m)
        self.sell(y, m)
        self.produce(y, m)
        self.payroll(y, m)
        self.expenses(y, m)
        self.capex(y, m)
        self.collect_pay(y, m)
        self.annual_items(y, m)
        hook = self.c.get("hook")
        if hook:
            hook(self, y, m)

    def demand(self, p, y, m):
        pr = self.products()[p]
        drv = driver(pr["driver"], y, m)
        mult = 1 + pr.get("beta", 1.0) * (drv - 1)
        if pr.get("season"):
            mult *= pr["season"][m - 1]
        if pr.get("extra"):
            mult *= pr["extra"](y, m)
        return pr["base"] * mult * self.rnd(pr.get("noise", 0.07))

    def sell(self, y, m):
        custs = self.c["customers"]
        for p, pr in self.products().items():
            if pr.get("ic_only"):
                continue
            ws = [(cu, cc["mix"].get(p, 0)) for cu, cc in custs.items() if cc["mix"].get(p, 0) > 0]
            if not ws:
                continue
            tot = self.demand(p, y, m)
            if pr["kind"] == "goods":
                q_all = alloc(int(round(tot)), [w for _, w in ws])
            else:
                q_all = [tot * w / sum(x for _, x in ws) * self.rnd(0.05) for _, w in ws]
            for (cu, _), q in zip(ws, q_all):
                if q <= 0:
                    continue
                cc = custs[cu]
                k = 1 if pr["kind"] == "service" else int(self.rng.integers(1, 4))
                if pr["kind"] == "goods":
                    parts = alloc(q, [self.rng.uniform(0.6, 1.4) for _ in range(k)])
                else:
                    parts = [q]
                for qq in parts:
                    if qq <= 0:
                        continue
                    d = month_end(y, m) if pr["kind"] == "service" else self.day(y, m)
                    d = bday_on_or_before(d)
                    unit = self.price(p, cu, y) if pr["kind"] == "goods" else 1.0
                    self.invoice(d, cu, p, qq if pr["kind"] == "goods" else 0, unit * qq if pr["kind"] == "goods" else qq)

    def invoice(self, d, cu, p, qty, supply_krw):
        cc = self.c["customers"][cu]
        pr = self.products()[p]
        ref = self.next_ref("INV")
        due = bday_on_or_after(month_end(d.year, d.month) + dt.timedelta(days=cc["terms"](d.year, d.month) if callable(cc["terms"]) else cc["terms"]))
        if cc["ccy"] == "USD":
            unit_usd = round(supply_krw / max(qty, 1) / self.g.fx_plan(d.year), 2) if qty else None
            usd = round(unit_usd * qty, 2) if qty else round(supply_krw / self.g.fx_plan(d.year), 2)
            krw = int(round(usd * self.g.fx(d)))
            self.post(d, "매출", f"{cc['name']} 수출 {pr['name']}", [
                L("10800", krw, partner=cu, ref=ref, cur="USD", fx_amt=usd),
                L(pr["acct"], cr=krw, prod=p, partner=cu, qty=qty, cur="USD", fx_amt=usd, dept=self.c["sales_dept"])], ref)
            self.ar.append({"ref": ref, "cust": cu, "due": due, "carry": krw, "usd": usd})
            amt = krw
        else:
            sup = int(round(supply_krw))
            vat = int(round(sup * VAT))
            self.post(d, "매출", f"{cc['name']} {pr['name']}", [
                L("10800", sup + vat, partner=cu, ref=ref),
                L(pr["acct"], cr=sup, prod=p, partner=cu, qty=qty, dept=self.c["sales_dept"]),
                L("25500", cr=vat, partner=cu, ref=ref)], ref)
            self.ar.append({"ref": ref, "cust": cu, "due": due, "carry": sup + vat, "usd": None})
            amt = sup
        self.sales[(p, cu)][0] += qty
        self.sales[(p, cu)][1] += amt
        self.mrev_ext += amt

    # ---------------------------------------------------- 생산·원재료
    def produce(self, y, m):
        self.hours = defaultdict(float)
        self.prod_hours = defaultdict(float)     # (dept, prod) -> h
        start = {}
        for p, pr in self.products().items():
            if pr["kind"] != "goods":
                continue
            sold = sum(v[0] for (pp, _), v in self.sales.items() if pp == p)
            beg = self.fg.get(p, [0, 0, np.zeros(NCOMP)])[0]
            target = int(round(pr.get("fg_months", 0.8) * sold))
            good = max(0, sold + target - beg)
            # 재고가 부족하면 이번 달 생산으로 채운다(출고는 월말 원가 계산에서)
            good = max(good, sold - beg)
            dr = pr["defect"](y, m) if callable(pr.get("defect")) else pr.get("defect", 0.03)
            st = int(math.ceil(good / (1 - dr))) if good else 0
            if st and dr > 0:
                st = max(st, good + int(self.rng.binomial(st, dr)))
            start[p] = (st, good)
            for dpt, sh in self.route(p, y, m).items():
                h = st * pr["hours"] * sh
                self.hours[dpt] += h
                self.prod_hours[(dpt, p)] += h
        self.started = start
        # 원재료 매입 → 출고
        need = defaultdict(float)
        for p, (st, good) in start.items():
            for mat, q in self.products()[p].get("bom", {}).items():
                need[mat] += st * q
        mats = self.c.get("materials", {})
        for mat, mc in mats.items():
            use = int(math.ceil(need.get(mat, 0)))
            beg = self.rm.get(mat, [0, 0])[0]
            target = int(round(mc.get("rm_months", 1.2) * use))
            buy = max(0, use + target - beg)
            if buy > 0:
                self.buy_material(y, m, mat, buy)
        # 출고(이동평균)
        issue_lines = []
        credit = defaultdict(int)
        for p, (st, good) in start.items():
            for mat, q in self.products()[p].get("bom", {}).items():
                qty = st * q
                rq, rv = self.rm[mat]
                if qty >= rq - 1e-9:
                    v = rv
                    qty = rq
                else:
                    v = int(round(rv * qty / rq))
                self.rm[mat] = [rq - qty, rv - v]
                dpt = self.products()[p]["mat_dept"]
                issue_lines.append(L("50100", v, dept=dpt, prod=p, item=mat, qty=round(qty, 3)))
                credit[mat] += v
                ic = mats[mat].get("ic")
                self.mat_in[p][1 if ic else 0] += v
        if issue_lines:
            for mat, v in credit.items():
                issue_lines.append(L("15300", cr=v, item=mat))
            self.post(month_end(y, m), "자재출고", f"{y}년 {m}월 원재료 출고", issue_lines)
        # 가동 기록
        capd = self.c.get("capacity", {})
        for p, (st, good) in start.items():
            self.ops.append({"법인": self.code, "연월": f"{y}-{m:02d}", "제품": p, "판매수량": sum(v[0] for (pp, _), v in self.sales.items() if pp == p),
                             "착수수량": st, "양품수량": good, "불량수량": st - good,
                             "가동시간": round(sum(self.prod_hours[(d, p)] for d in self.c["depts"]), 1)})
        self.excess = {}
        for dpt, h in self.hours.items():
            cap = capd.get(dpt)
            capv = cap(y, m) if callable(cap) else (cap or 0)
            self.excess[dpt] = max(0.0, h - capv) if capv else 0.0
            self.ops.append({"법인": self.code, "연월": f"{y}-{m:02d}", "제품": "", "부서": dpt, "가동시간": round(h, 1), "능력시간": capv})

    def buy_material(self, y, m, mat, qty):
        mc = self.c["materials"][mat]
        n = 2 if qty > 1 else 1
        parts = alloc(int(qty), [1] * n) if qty >= n else [qty]
        for k, q in enumerate(parts):
            if q <= 0:
                continue
            d = self.day(y, m, 0.0, 0.45) if k == 0 else self.day(y, m, 0.5, 0.9)
            if mc.get("ic"):
                seller = self.g.ent[mc["ic"]]
                unit = seller.price(mc["ic_prod"], self.code, y)
                self.g.trade(seller, self, d, mc["ic_prod"], q, int(round(unit * q)),
                             [L("15300", 0, item=mat, qty=q)], "25100", seller.c["ic_terms"], f"{mc['name']} 매입")
                rq, rv = self.rm.get(mat, [0, 0])
                self.rm[mat] = [rq + q, rv + int(round(unit * q))]
                continue
            sc = self.c["suppliers"][mc["sup"]]
            unit = mc["price"](y, m) if callable(mc["price"]) else mc["price"]
            unit *= self.rnd(0.015)
            ref = self.next_ref("AP")
            due = bday_on_or_after(month_end(y, m) + dt.timedelta(days=sc["terms"]))
            if sc["ccy"] == "USD":
                usd = round(unit * q, 2)
                krw = int(round(usd * self.g.fx(d)))
                self.post(d, "매입", f"{sc['name']} {mc['name']} 수입", [
                    L("15300", krw, item=mat, qty=q, partner=mc["sup"], cur="USD", fx_amt=usd),
                    L("25100", cr=krw, partner=mc["sup"], ref=ref, cur="USD", fx_amt=usd)], ref)
                self.ap.append({"ref": ref, "sup": mc["sup"], "due": due, "carry": krw, "usd": usd})
            else:
                sup = int(round(unit * q))
                vat = int(round(sup * VAT))
                krw = sup
                self.post(d, "매입", f"{sc['name']} {mc['name']}", [
                    L("15300", sup, item=mat, qty=q, partner=mc["sup"]),
                    L("13500", vat, partner=mc["sup"]),
                    L("25100", cr=sup + vat, partner=mc["sup"], ref=ref)], ref)
                self.ap.append({"ref": ref, "sup": mc["sup"], "due": due, "carry": sup + vat, "usd": None})
            rq, rv = self.rm.get(mat, [0, 0])
            self.rm[mat] = [rq + q, rv + krw]

    # ---------------------------------------------------- 급여
    def payroll(self, y, m):
        d = bday_on_or_before(dt.date(y, m, 25))
        lines = []
        net_tot, dc_tot, wh_tot = 0, 0, 0
        for dpt in self.c["depts"]:
            n = self.heads(dpt, y, m)
            if n <= 0:
                continue
            sal = self.salary(dpt, y, m)
            gross = n * sal
            er = int(round(gross * 0.095))
            dc = int(round(gross / 12))
            wh = int(round(gross * 0.12))
            lines += [L(self.acct_for("급여", dpt), gross, dept=dpt, qty=n),
                      L(self.acct_for("복리후생비", dpt), er, dept=dpt, memo2="4대보험 회사부담"),
                      L(self.acct_for("퇴직급여", dpt), dc, dept=dpt)]
            net_tot += gross - wh
            dc_tot += dc
            wh_tot += wh + er
            self.hc.append({"법인": self.code, "연월": f"{y}-{m:02d}", "부서": dpt, "인원": n, "급여총액": gross})
            # 상여 충당(월급의 1/12 × 목표 배수)
            acc = int(round(gross * self.c.get("bonus_target", 1.0) / 12))
            self.bonus_acc[dpt] += acc
            lines += [L(self.acct_for("상여", dpt), acc, dept=dpt)]
        acc_tot = sum(l["dr"] for l in lines if l["a"] in ("50500", "80300"))
        lines += [L("25400", cr=wh_tot, partner="국세청·공단"), L("10300", cr=net_tot, cf="영업", partner="임직원"),
                  L("10300", cr=dc_tot, cf="영업", partner="퇴직연금사업자"), L("26200", cr=acc_tot, partner="임직원")]
        self.post(d, "급여", f"{m}월 급여·상여충당", lines)

    # ---------------------------------------------------- 경비
    def expenses(self, y, m):
        revm = self.rev.get((y, m), 0)
        for sp in self.c.get("exp", []):
            if sp.get("months") and m not in sp["months"]:
                continue
            if sp.get("from") and (y, m) < sp["from"]:
                continue
            for dpt in sp["depts"]:
                if dpt not in self.c["depts"]:
                    continue
                drv = sp["drv"]
                if drv == "fixed":
                    base = sp["amt"] * INFL[y]
                elif drv == "hours":
                    base = sp["amt"] * self.hours.get(dpt, 0) * INFL[y] + sp.get("fix", 0) * INFL[y]
                elif drv == "power":
                    base = sp["amt"] * self.hours.get(dpt, 0) * power_index(y, m) + sp.get("fix", 0) * power_index(y, m)
                elif drv == "head":
                    base = sp["amt"] * self.heads(dpt, y, m) * INFL[y]
                elif drv == "rev":
                    base = sp["amt"] * revm
                elif drv == "excess":
                    base = sp["amt"] * self.excess.get(dpt, 0) * INFL[y] + sp.get("fix", 0) * INFL[y]
                elif drv == "fn":
                    base = sp["fn"](self, y, m, dpt)
                else:
                    raise ValueError(drv)
                if base <= 0:
                    continue
                if sp.get("active") and not sp["active"](y, m, dpt):
                    continue
                amt = int(round(base * self.rnd(sp.get("noise", 0.06)) / 1000)) * 1000
                if amt <= 0:
                    continue
                acct = sp["acct"][0] if self.dept_kind(dpt) == "mfg" else sp["acct"][1]
                if acct is None:
                    acct = sp["acct"][0] or sp["acct"][1]
                if sp.get("ic"):
                    seller = self.g.ent[sp["ic"]]
                    self.g.trade(seller, self, month_end(y, m), sp["ic_prod"], 0, amt,
                                 [L(acct, 0, dept=dpt)], "25300", seller.c["ic_terms"], sp["name"])
                    continue
                vend = sp["vendor"]
                d = self.day(y, m, *sp.get("when", (0.0, 1.0)))
                vat = int(round(amt * VAT)) if sp.get("vat", True) else 0
                due = bday_on_or_after(dt.date(*add_months(y, m, 1), 10))
                if sp.get("cash"):
                    self.post(d, "비용", sp["name"], [L(acct, amt, dept=dpt, partner=vend), L("13500", vat, partner=vend),
                                                     L("10300", cr=amt + vat, cf="영업", partner=vend)])
                    continue
                self.post(d, "비용", sp["name"], [L(acct, amt, dept=dpt, partner=vend), L("13500", vat, partner=vend),
                                                 L("25300", cr=amt + vat, partner=vend)])
                self.payables.append({"vendor": vend, "amt": amt + vat, "vat": vat, "acct": "25300", "due": due})

    # ---------------------------------------------------- 설비투자
    def capex(self, y, m):
        for cp in self.c.get("capex", []):
            if (y, m) < cp["from"] or (y, m) > cp["to"]:
                continue
            if cp.get("months") and m not in cp["months"]:
                continue
            amt = int(round(cp["amt"] * self.rnd(cp.get("noise", 0.15)) / 1e6)) * 1000000 if cp.get("noise", 0.15) else cp["amt"]
            d = self.day(y, m)
            vat = 0 if cp["cls"] == "20100" else int(round(amt * VAT))
            due = bday_on_or_after(dt.date(*add_months(y, m, 1), 10))
            self.post(d, "자산취득", cp["name"], [L(cp["cls"], amt, dept=cp["dept"], partner=cp["vendor"], item=cp.get("proj", "")),
                                                L("13500", vat, partner=cp["vendor"]),
                                                L("25310", cr=amt, partner=cp["vendor"]),
                                                L("25300", cr=vat, partner=cp["vendor"], memo2="설비 매입 부가세")])
            self.payables.append({"vendor": cp["vendor"], "amt": amt, "vat": 0, "acct": "25310", "due": due})
            if vat:
                self.payables.append({"vendor": cp["vendor"], "amt": vat, "vat": vat, "acct": "25300", "due": due})
            if cp["cls"] != "21400":
                self.fa.append({"id": f"{self.code}-FA{len(self.fa) + 1:04d}", "cls": cp["cls"], "dept": cp["dept"], "acq": (y, m),
                                "cost": amt, "life": cp.get("life"), "monthly": int(round(amt / cp["life"])) if cp.get("life") else 0,
                                "accum": 0, "name": cp["name"]})
        for tr in self.c.get("cip_transfer", []):
            if tr["at"] != (y, m):
                continue
            cip = self.bal["21400"]
            parts = alloc(cip, [x["w"] for x in tr["to"]])
            lines = [L("21400", cr=cip, item=tr["proj"])]
            for x, v in zip(tr["to"], parts):
                lines.append(L(x["cls"], v, dept=x["dept"], item=tr["proj"]))
                self.fa.append({"id": f"{self.code}-FA{len(self.fa) + 1:04d}", "cls": x["cls"], "dept": x["dept"], "acq": (y, m),
                                "cost": v, "life": x["life"], "monthly": int(round(v / x["life"])) if x.get("life") else 0, "accum": 0,
                                "name": x["name"]})
            self.post(dt.date(y, m, 1), "자산취득", tr["memo"], lines)

    # ---------------------------------------------------- 수금·지급
    def collect_pay(self, y, m):
        groups = defaultdict(list)
        for it in self.ar:
            cc = self.c["customers"][it["cust"]]
            delay = cc.get("delay", lambda yy, mm: 0)(it["due"].year, it["due"].month)
            pay = bday_on_or_after(it["due"] + dt.timedelta(days=int(delay)))
            it["pay"] = pay
            if (pay.year, pay.month) == (y, m):
                groups[(it["cust"], pay)].append(it)
        for (cu, pay), items in sorted(groups.items(), key=lambda kv: kv[0][1]):
            cash, lines = 0, []
            for it in items:
                if it["usd"] is not None:
                    krw = int(round(it["usd"] * self.g.fx(pay)))
                    diff = krw - it["carry"]
                    lines.append(L("10800", cr=it["carry"], partner=cu, ref=it["ref"], cur="USD", fx_amt=it["usd"]))
                    if diff > 0:
                        lines.append(L("90700", cr=diff, partner=cu, ref=it["ref"]))
                    elif diff < 0:
                        lines.append(L("93200", -diff, partner=cu, ref=it["ref"]))
                    cash += krw
                else:
                    lines.append(L("10800", cr=it["carry"], partner=cu, ref=it["ref"]))
                    cash += it["carry"]
                self.ar.remove(it)
            lines.append(L("10300", cash, cf="영업", partner=cu))
            self.post(pay, "수금", f"{self.c['customers'][cu]['name']} 매출대금 회수", lines)
        groups = defaultdict(list)
        for it in self.ap:
            if (it["due"].year, it["due"].month) == (y, m):
                groups[(it["sup"], it["due"])].append(it)
        for (sp, due), items in sorted(groups.items(), key=lambda kv: kv[0][1]):
            cash, lines = 0, []
            for it in items:
                if it["usd"] is not None:
                    krw = int(round(it["usd"] * self.g.fx(due)))
                    diff = krw - it["carry"]
                    lines.append(L("25100", it["carry"], partner=sp, ref=it["ref"], cur="USD", fx_amt=it["usd"]))
                    if diff > 0:
                        lines.append(L("93200", diff, partner=sp, ref=it["ref"]))
                    elif diff < 0:
                        lines.append(L("90700", cr=-diff, partner=sp, ref=it["ref"]))
                    cash += krw
                else:
                    lines.append(L("25100", it["carry"], partner=sp, ref=it["ref"]))
                    cash += it["carry"]
                self.ap.remove(it)
            lines.append(L("10300", cr=cash, cf="영업", partner=sp))
            self.post(due, "지급", f"{self.c['suppliers'][sp]['name']} 매입대금 지급", lines)
        # 미지급금(경비·설비) 지급
        groups = defaultdict(list)
        for it in self.payables:
            if (it["due"].year, it["due"].month) == (y, m):
                groups[(it["acct"], it["due"])].append(it)
        for (acct, due), items in sorted(groups.items(), key=lambda kv: kv[0][1]):
            tot = sum(i["amt"] for i in items)
            if acct == "25310":
                lines = [L(acct, tot, partner="설비 거래처"), L("10300", cr=tot, cf="투자", partner="설비 거래처")]
                self.post(due, "지급", "설비대금 지급", lines)
            else:
                lines = [L(acct, tot, partner="경비 거래처"), L("10300", cr=tot, cf="영업", partner="경비 거래처")]
                self.post(due, "지급", "경비 미지급금 지급", lines)
            for it in items:
                self.payables.remove(it)
        # 예수금(원천세·4대보험) 10일 납부
        d10 = bday_on_or_after(dt.date(y, m, 10))
        wh = -self.bal["25400"]
        if wh > 0:
            self.post(d10, "지급", "원천세·4대보험 납부", [L("25400", wh, partner="국세청·공단"), L("10300", cr=wh, cf="영업", partner="국세청·공단")])
        # 부가세 납부·환급
        for due, amt in list(self.vat_due):
            if (due.year, due.month) == (y, m):
                if amt > 0:
                    self.post(due, "세금", "부가가치세 납부", [L("26100", amt, partner="세무서"), L("10300", cr=amt, cf="영업", partner="세무서")])
                else:
                    self.post(due, "세금", "부가가치세 환급", [L("10300", -amt, cf="영업", partner="세무서"), L("12000", cr=-amt, partner="세무서")])
                self.vat_due.remove((due, amt))

    def annual_items(self, y, m):
        # 상여 지급(2월 25일): 전년 확정 상여
        if m == 2:
            amt = self.bonus_confirmed
            self.bonus_confirmed = 0
            if amt > 0:
                d = bday_on_or_before(dt.date(y, 2, 25))
                wh = int(round(amt * 0.12))
                self.post(d, "급여", f"{y - 1}년 성과상여 지급", [L("26200", amt, partner="임직원"), L("25400", cr=wh, partner="국세청·공단"),
                                                              L("10300", cr=amt - wh, cf="영업", partner="임직원")])
        # 법인세 납부(3월 말)
        if m == 3:
            amt = -self.bal["26150"]
            if amt > 0:
                self.post(bday_on_or_before(dt.date(y, 3, 31)), "세금", f"{y - 1}년 법인세 납부",
                          [L("26150", amt, partner="세무서"), L("10300", cr=amt, cf="영업", partner="세무서")])
            # 배당 결의(3월 25일 주총)
            if self.prior_ni > 0 and self.c.get("payout", 0) > 0:
                div = int(round(self.prior_ni * self.c["payout"] / 1e6)) * 1000000
                d = bday_on_or_before(dt.date(y, 3, 25))
                holders = self.c.get("holders", {"외부주주": 1.0})
                parts = alloc(div, list(holders.values()))
                lines = [L("37500", div, memo2="배당 결의")]
                for (h, w), v in zip(holders.items(), parts):
                    lines.append(L("26500", cr=v, partner=h))
                    self.div_payable.append((h, v))
                self.post(d, "배당", f"{y - 1}년 결산 배당 결의", lines)
                for h, v in zip(holders, parts):
                    if h in self.g.ent:
                        self.g.ent[h].post(d, "배당", f"{self.name} 배당 결의", [L("12000", v, partner=self.code), L("41300", cr=v, partner=self.code)])
                        self.g.ic_docs.append({"seller": h, "buyer": self.code, "due": bday_on_or_before(dt.date(y, 4, 20)), "amt": v,
                                               "s_acct": "12000", "b_acct": "26500", "s_cf": "영업", "b_cf": "재무", "memo": "배당금"})
        if m == 4:
            for h, v in list(self.div_payable):
                if h not in self.g.ent:
                    d = bday_on_or_before(dt.date(y, 4, 20))
                    self.post(d, "배당", "배당금 지급(외부 주주)", [L("26500", v, partner=h), L("10300", cr=v, cf="재무", partner=h)])
                self.div_payable.remove((h, v))
        # 법인세 중간예납(8월 말)
        if m == 8 and self.prior_tax > 0:
            amt = int(round(self.prior_tax * 0.5))
            self.post(bday_on_or_before(dt.date(y, 8, 31)), "세금", "법인세 중간예납", [L("13600", amt, partner="세무서"), L("10300", cr=amt, cf="영업", partner="세무서")])

    # ------------------------------------------------------------ 3단계: 월말
    def close_a(self, y, m):
        """상여 정산 → 외화 환산 → 감가상각 → 원가대체 → 완성 → 매출원가"""
        me = month_end(y, m)
        if m == 12:
            self.bonus_trueup(y)
        self.depreciate(y, m)
        self.cost_transfer(y, m)
        if m == 12:
            self.fx_reval(y)
            mats = self.c.get("materials", {})
            self.ic_inv[y] = {
                "15300": int(round(sum(v[1] for k, v in self.rm.items() if mats.get(k, {}).get("ic")))),
                "16900": int(round(sum(v[1][1] for v in self.wip.values()))),
                "15000": int(round(sum(v[2][1] for v in self.fg.values()))),
                "seller": {mats[k]["ic"] for k in mats if mats[k].get("ic")}}

    def bonus_trueup(self, y):
        snap = self.snap.get((y, 11))
        if not snap or not self.bonus_acc:
            return
        rev = -sum(snap.get(a, 0) for a in ("40400", "41000", "41100", "41200", "41300"))
        cost = snap.get("45500", 0) + sum(v for a, v in snap.items() if a.startswith("8"))
        op = rev - cost
        margin = op / rev if rev else 0
        perf = min(2.0, max(0.2, margin / self.c.get("bonus_margin", 0.08)))
        tot = sum(self.bonus_acc.values())
        adj = int(round(tot * (perf - 1)))
        depts = list(self.bonus_acc)
        parts = alloc(adj, [self.bonus_acc[d] for d in depts])
        lines = [L(self.acct_for("상여", d), v, dept=d) for d, v in zip(depts, parts)]
        lines.append(L("26200", cr=adj, partner="임직원"))
        self.post(month_end(y, 12), "결산조정", f"{y}년 성과상여 확정(성과배수 {perf:.2f})", lines)
        self.bonus_confirmed = tot + adj
        self.bonus_acc = defaultdict(int)

    def depreciate(self, y, m):
        lines = []
        agg = defaultdict(int)
        for a in self.fa:
            if not a.get("monthly") or mi(*a["acq"]) > mi(y, m):
                continue
            rem = a["cost"] - a["accum"]
            if rem <= 0:
                continue
            dep = min(a["monthly"], rem)
            a["accum"] += dep
            if a["cls"] == "22700":
                acct = "51800" if self.dept_kind(a["dept"]) == "mfg" else "84000"
            else:
                acct = self.acct_for("감가상각비", a["dept"])
            agg[(acct, a["dept"], ACCUM[a["cls"]])] += dep
        for (acct, dpt, acc), v in sorted(agg.items()):
            lines += [L(acct, v, dept=dpt), L(acc, cr=v, dept=dpt)]
        if lines:
            self.post(month_end(y, m), "감가상각", f"{y}년 {m}월 감가상각", lines)

    def cost_transfer(self, y, m):
        me = month_end(y, m)
        prods = self.products()
        goods = [p for p, pr in prods.items() if pr["kind"] == "goods"]
        svc = [p for p, pr in prods.items() if pr["kind"] == "service"]
        rev_by_p = defaultdict(int)
        for (p, cu), (q, amt) in self.sales.items():
            rev_by_p[p] += amt
        inp = defaultdict(lambda: np.zeros(NCOMP))
        for p, v in self.mat_in.items():
            inp[p] += v
        lines = []
        # 부서별 가공비 배부
        for (dpt, acct), v in sorted(self.mcost.items(), key=lambda kv: (str(kv[0][0]), kv[0][1])):
            if v == 0:
                continue
            lines.append(L(acct, cr=v, dept=dpt))
            basis = {}
            if goods:
                basis = {p: self.prod_hours.get((dpt, p), 0.0) for p in goods}
                if sum(basis.values()) == 0:
                    fb = self.c.get("alloc_fallback", {}).get(dpt)
                    if fb:
                        basis = {p: sum(self.prod_hours.get((d2, p), 0.0) for d2 in fb) for p in goods}
                if sum(basis.values()) == 0:
                    basis = {p: sum(self.prod_hours.get((d2, p), 0.0) for d2 in self.c["depts"]) for p in goods}
            if not goods or sum(basis.values()) == 0:
                basis = {p: rev_by_p.get(p, 0) for p in svc}
            ps = list(basis)
            parts = alloc(v, [basis[p] for p in ps])
            k = 2 if acct in LABOR_ACCTS else 3
            for p, pv in zip(ps, parts):
                if pv:
                    lines.append(L("16900", pv, prod=p, dept=dpt, memo2=ACCOUNTS[acct][0]))
                    inp[p][k] += pv
        # 원재료비 계정 대체
        for p, v in self.mat_in.items():
            tot = int(round(v.sum()))
            if tot:
                dpt = prods[p]["mat_dept"]
                lines.append(L("50100", cr=tot, dept=dpt, prod=p))
                lines.append(L("16900", tot, prod=p, dept=dpt, memo2="원재료비"))
        if lines:
            self.post(me, "원가대체", f"{y}년 {m}월 제조·용역원가 재공품 대체", lines)
        # 완성: 기말 재공품 = 당월 투입 × 비율
        comp_lines = []
        done = {}
        for p, pr in prods.items():
            bv, bc = self.wip.get(p, [0, np.zeros(NCOMP)])
            iv = int(round(inp[p].sum())) if p in inp else 0
            tv = bv + iv
            tc = bc + (inp[p] if p in inp else 0)
            if tv == 0:
                continue
            ev = int(round(pr.get("wip", 0.0) * iv)) if pr["kind"] == "goods" else 0
            ev = min(ev, tv)
            ec = tc * (ev / tv) if tv else np.zeros(NCOMP)
            cv = tv - ev
            cc = tc - ec
            self.wip[p] = [ev, ec]
            good = self.started.get(p, (0, 0))[1] if pr["kind"] == "goods" else 0
            done[p] = (good, cv, cc)
            if cv:
                comp_lines += [L("15000", cv, prod=p, qty=good), L("16900", cr=cv, prod=p)]
        if comp_lines:
            self.post(me, "제품완성", f"{y}년 {m}월 제품·용역 완성", comp_lines)
        for p, (good, cv, cc) in done.items():
            q0, v0, c0 = self.fg.get(p, [0, 0, np.zeros(NCOMP)])
            self.fg[p] = [q0 + good, v0 + cv, c0 + cc]
        # 매출원가(총평균)
        cl = []
        for p, pr in prods.items():
            q, v, cvec = self.fg.get(p, [0, 0, np.zeros(NCOMP)])
            rows = [(cu, qa) for (pp, cu), qa in self.sales.items() if pp == p]
            if pr["kind"] == "goods":
                sold = sum(qa[0] for _, qa in rows)
                if sold == 0:
                    continue
                assert sold <= q, (self.code, p, y, m, sold, q)
                cv = v if sold == q else int(round(v * sold / q))
                w = [qa[0] for _, qa in rows]
            else:
                sold = 0
                cv = v
                w = [qa[1] for _, qa in rows]
                if sum(w) == 0:
                    if cv:
                        raise AssertionError((self.code, p, y, m, "용역 원가는 있는데 매출이 없음"))
                    continue
            cshare = cvec * (cv / v) if v else np.zeros(NCOMP)
            self.fg[p] = [q - sold, v - cv, cvec - cshare]
            parts = alloc(cv, w)
            for (cu, qa), pv in zip(rows, parts):
                if pv == 0:
                    continue
                cl.append(L("45500", pv, prod=p, partner=cu, qty=qa[0]))
                comp = cshare * (pv / cv) if cv else np.zeros(NCOMP)
                self.cogs_rows.append({"법인": self.code, "연월": f"{y}-{m:02d}", "제품": p, "거래처": cu, "수량": qa[0], "매출액": qa[1],
                                       "매출원가": pv, **{COMP_NAMES[i]: round(float(comp[i])) for i in range(NCOMP)}})
            cl.append(L("15000", cr=cv, prod=p, qty=sold))
        if cl:
            self.post(me, "매출원가", f"{y}년 {m}월 매출원가 대체", cl)

    def fx_reval(self, y):
        me = month_end(y, 12)
        rate = self.g.fx(me)
        lines = []
        for it in self.ar:
            if it["usd"] is None:
                continue
            new = int(round(it["usd"] * rate))
            diff = new - it["carry"]
            if diff:
                lines.append(L("10800", diff, partner=it["cust"], ref=it["ref"], cur="USD", fx_amt=it["usd"]))
                lines.append(L("91000", cr=diff, partner=it["cust"], ref=it["ref"]) if diff > 0 else L("93500", -diff, partner=it["cust"], ref=it["ref"]))
                it["carry"] = new
        for it in self.ap:
            if it["usd"] is None:
                continue
            new = int(round(it["usd"] * rate))
            diff = new - it["carry"]
            if diff:
                lines.append(L("25100", cr=diff, partner=it["sup"], ref=it["ref"], cur="USD", fx_amt=it["usd"]))
                lines.append(L("93500", diff, partner=it["sup"], ref=it["ref"]) if diff > 0 else L("91000", cr=-diff, partner=it["sup"], ref=it["ref"]))
                it["carry"] = new
        if lines:
            self.post(me, "결산조정", f"{y}년 말 외화채권·채무 환산(기말 환율 {rate:,.2f})", lines)

    def close_b(self, y, m):
        """이자·상환 → 부가세 정리"""
        me = month_end(y, m)
        r = self.c["rates"]
        st = -self.bal["26000"]
        if st > 0:
            i = int(round(st * r["st"][y] / 12))
            self.post(me, "이자", "단기차입금 이자", [L("93100", i, partner="은행A"), L("10300", cr=i, cf="영업", partner="은행A")])
        dep = self.bal["10500"]
        if dep > 0:
            i = int(round(dep * r["dep"][y] / 12))
            self.post(me, "이자", "단기금융상품 이자", [L("10300", i, cf="영업", partner="은행A"), L("90100", cr=i, partner="은행A")])
        for ln in self.c.get("loans", []):
            self.loan_month(ln, y, m)
        if m in (3, 6, 9, 12):
            out = -self.bal["25500"]
            inp = self.bal["13500"]
            net = out - inp
            lines = [L("25500", out, partner="세무서"), L("13500", cr=inp, partner="세무서")]
            if net >= 0:
                lines.append(L("26100", cr=net, partner="세무서"))
            else:
                lines.append(L("12000", -net, partner="세무서"))
            self.post(me, "세금", f"{y}년 {(m - 1) // 3 + 1}분기 부가세 정리", lines)
            due = bday_on_or_before(dt.date(*add_months(y, m, 1), 25))
            if net:
                self.vat_due.append((due, net))

    def loan_month(self, ln, y, m):
        st = ln.setdefault("state", {"bal": 0, "cur": 0})
        lender = ln["lender"]
        ic = lender in self.g.ent
        if ln["draw"][:2] == (y, m):
            d = bday_on_or_after(dt.date(y, m, ln["draw"][2]))
            st["bal"] += ln["amt"]
            if ic:
                self.g.ic_loan_draw(self.g.ent[lender], self, d, ln["amt"])
            else:
                self.post(d, "자금", f"{lender} 장기차입", [L("10300", ln["amt"], cf="재무", partner=lender), L("29300", cr=ln["amt"], partner=lender)])
        if st["bal"] <= 0:
            return
        me = month_end(y, m)
        i = int(round(st["bal"] * ln["rate"] / 12))
        if ic:
            self.g.ic_interest(self.g.ent[lender], self, me, i)
        else:
            self.post(me, "이자", f"{lender} 장기차입금 이자", [L("93100", i, partner=lender), L("10300", cr=i, cf="영업", partner=lender)])
        for (ry, rm, amt) in ln["repay"]:
            if (ry, rm) == (y, m):
                d = bday_on_or_before(month_end(y, m))
                from_cur = min(amt, st["cur"])
                st["cur"] -= from_cur
                st["bal"] -= amt
                if ic:
                    self.g.ic_loan_repay(self.g.ent[lender], self, d, amt, from_cur)
                else:
                    self.post(d, "자금", f"{lender} 장기차입금 상환", [L("26400", from_cur, partner=lender), L("29300", amt - from_cur, partner=lender),
                                                                 L("10300", cr=amt, cf="재무", partner=lender)])
        if m == 12:
            nxt = sum(a for (ry, rm, a) in ln["repay"] if ry == y + 1)
            delta = nxt - st["cur"]
            if delta:
                st["cur"] += delta
                if ic:
                    self.g.ic_loan_reclass(self.g.ent[lender], self, me, delta)
                else:
                    self.post(me, "결산조정", "장기차입금 유동성 대체", [L("29300", delta, partner=lender), L("26400", cr=delta, partner=lender)])

    def cash_mgmt(self, y, m):
        me = month_end(y, m)
        lo, hi = self.c["cash_band"]
        unit = self.c.get("cash_unit", 1_000_000_000)
        cash = self.bal["10300"]
        if cash < lo:
            need = int(math.ceil((lo - cash) / unit)) * unit
            dep = self.bal["10500"]
            w = min(dep, need)
            if w > 0:
                self.post(me, "자금", "단기금융상품 해지", [L("10300", w, cf="투자", partner="은행A"), L("10500", cr=w, partner="은행A")])
                need -= w
            if need > 0:
                self.post(me, "자금", "단기차입(한도대출)", [L("10300", need, cf="재무", partner="은행A"), L("26000", cr=need, partner="은행A")])
        elif cash > hi:
            ex = int((cash - (lo + hi) / 2) // unit) * unit
            st = -self.bal["26000"]
            rp = min(st, ex)
            if rp > 0:
                self.post(me, "자금", "단기차입금 상환", [L("26000", rp, partner="은행A"), L("10300", cr=rp, cf="재무", partner="은행A")])
                ex -= rp
            if ex > 0:
                self.post(me, "자금", "단기금융상품 가입", [L("10500", ex, partner="은행A"), L("10300", cr=ex, cf="투자", partner="은행A")])

    def close_c(self, y, m):
        """연말 법인세·결산 마감과 잔액 스냅샷"""
        me = month_end(y, m)
        if m == 12:
            pl = {a: v for a, v in self.bal.items() if not is_bs(a) and v}
            pbt = -sum(v for a, v in pl.items() if a != "99800")
            divinc = -pl.get("41300", 0)
            taxable = pbt - divinc
            tax = int(round(max(0, taxable) * self.c.get("tax_rate", 0.209)))
            prepaid = self.bal["13600"]
            lines = [L("99800", tax, partner="세무서"), L("13600", cr=prepaid, partner="세무서")]
            if tax - prepaid >= 0:
                lines.append(L("26150", cr=tax - prepaid, partner="세무서"))
            else:
                lines.append(L("12000", prepaid - tax, partner="세무서"))
            self.post(me, "결산조정", f"{y}년 법인세비용", lines)
            self.prior_tax = tax
            self.snap[(y, m)] = dict(self.bal)
            pl = {a: v for a, v in self.bal.items() if not is_bs(a) and v}
            ni = -sum(pl.values())
            self.ni[y] = ni
            self.prior_ni = ni
            lines = [L(a, cr=v) if v > 0 else L(a, -v) for a, v in sorted(pl.items())]
            lines.append(L("37500", cr=ni) if ni >= 0 else L("37500", -ni))
            self.post(me, "결산마감", f"{y}년 손익 마감(이익잉여금 대체)", lines)
            self.snap_post[(y, m)] = dict(self.bal)
        else:
            self.snap[(y, m)] = dict(self.bal)


class Group:
    def __init__(self, cfgs, seed):
        self.rng = np.random.default_rng(seed)
        self.ent = {}
        self.order = []
        for c in cfgs:
            e = Entity(c, self, np.random.default_rng(seed + len(self.order) * 101))
            self.ent[c["code"]] = e
            self.order.append(c["code"])
        self.ic_docs = []
        self.ic_log = []
        self._fx = {}

    def fx(self, d):
        if d not in self._fx:
            k = mi(d.year, d.month)
            self._fx[d] = round(FX_M[k] * (1 + 0.004 * self.rng.normal()), 2)
        return self._fx[d]

    def fx_plan(self, y):
        from common import FX_PLAN
        return FX_PLAN[y]

    def trade(self, seller, buyer, d, prod, qty, supply, buyer_lines, buyer_acct, terms, memo, vat=True):
        """계열사 간 거래: 판매사 매출과 구매사 매입·비용을 같은 날 같은 금액으로 양쪽 장부에 쓴다"""
        v = int(round(supply * VAT)) if vat else 0
        ref = seller.next_ref("IC")
        pr = seller.products()[prod]
        seller.post(d, "매출", f"{buyer.name} {pr['name']}(계열사)", [
            L("10800", supply + v, partner=buyer.code, ref=ref),
            L(pr["acct"], cr=supply, prod=prod, partner=buyer.code, qty=qty, dept=seller.c["sales_dept"]),
            L("25500", cr=v, partner=buyer.code, ref=ref)], ref)
        bl = []
        for l in buyer_lines:
            l = dict(l)
            l["dr"] = supply
            l["partner"] = seller.code
            l["ref"] = ref
            bl.append(l)
        bl += [L("13500", v, partner=seller.code, ref=ref), L(buyer_acct, cr=supply + v, partner=seller.code, ref=ref)]
        buyer.post(d, "매입" if buyer_acct == "25100" else "비용", f"{seller.name} {memo}(계열사)", bl, ref)
        seller.sales[(prod, buyer.code)][0] += qty
        seller.sales[(prod, buyer.code)][1] += supply
        due = bday_on_or_after(month_end(d.year, d.month) + dt.timedelta(days=terms))
        self.ic_docs.append({"seller": seller.code, "buyer": buyer.code, "due": due, "amt": supply + v, "s_acct": "10800", "b_acct": buyer_acct,
                             "s_cf": "영업", "b_cf": "영업", "memo": memo, "ref": ref})
        self.ic_log.append({"연월": f"{d.year}-{d.month:02d}", "일자": d.isoformat(), "판매법인": seller.code, "구매법인": buyer.code, "제품": prod,
                            "수량": qty, "공급가액": supply, "부가세": v, "구매계정": bl[0]["a"], "참조": ref})

    def settle(self, ent, y, m):
        """이번 달 만기인 계열사 채권·채무를 양쪽에서 동시에 정리(구매사 처리 차례에)"""
        for doc in list(self.ic_docs):
            if doc["buyer"] != ent.code or (doc["due"].year, doc["due"].month) != (y, m):
                continue
            s, b = self.ent[doc["seller"]], self.ent[doc["buyer"]]
            d = doc["due"]
            b.post(d, "지급", f"{s.name} {doc['memo']} 지급(계열사)", [L(doc["b_acct"], doc["amt"], partner=s.code, ref=doc.get("ref", "")),
                                                                  L("10300", cr=doc["amt"], cf=doc["b_cf"], partner=s.code)])
            s.post(d, "수금", f"{b.name} {doc['memo']} 회수(계열사)", [L("10300", doc["amt"], cf=doc["s_cf"], partner=b.code),
                                                                 L(doc["s_acct"], cr=doc["amt"], partner=b.code, ref=doc.get("ref", ""))])
            self.ic_docs.remove(doc)

    def ic_loan_draw(self, lender, borrower, d, amt):
        lender.post(d, "자금", f"{borrower.name} 장기대여(계열사)", [L("17900", amt, partner=borrower.code), L("10300", cr=amt, cf="투자", partner=borrower.code)])
        borrower.post(d, "자금", f"{lender.name} 장기차입(계열사)", [L("10300", amt, cf="재무", partner=lender.code), L("29300", cr=amt, partner=lender.code)])

    def ic_interest(self, lender, borrower, d, i):
        borrower.post(d, "이자", f"{lender.name} 차입금 이자(계열사)", [L("93100", i, partner=lender.code), L("10300", cr=i, cf="영업", partner=lender.code)])
        lender.post(d, "이자", f"{borrower.name} 대여금 이자(계열사)", [L("10300", i, cf="영업", partner=borrower.code), L("90100", cr=i, partner=borrower.code)])

    def ic_loan_repay(self, lender, borrower, d, amt, from_cur):
        borrower.post(d, "자금", f"{lender.name} 차입금 상환(계열사)", [L("26400", from_cur, partner=lender.code), L("29300", amt - from_cur, partner=lender.code),
                                                                  L("10300", cr=amt, cf="재무", partner=lender.code)])
        lender.post(d, "자금", f"{borrower.name} 대여금 회수(계열사)", [L("10300", amt, cf="투자", partner=borrower.code), L("11400", cr=from_cur, partner=borrower.code),
                                                                  L("17900", cr=amt - from_cur, partner=borrower.code)])

    def ic_loan_reclass(self, lender, borrower, d, delta):
        borrower.post(d, "결산조정", "장기차입금 유동성 대체(계열사)", [L("29300", delta, partner=lender.code), L("26400", cr=delta, partner=lender.code)])
        lender.post(d, "결산조정", "장기대여금 유동성 대체(계열사)", [L("11400", delta, partner=borrower.code), L("17900", cr=delta, partner=borrower.code)])

    def run(self, phase2):
        for e in self.ent.values():
            e.opening()
        for (y, m) in [(y, m) for y in range(2022, 2027) for m in range(1, 13)]:
            for code in self.order:
                self.ent[code].begin(y, m)
            for code in self.order:
                self.ent[code].ops_month(y, m)
            phase2(self, y, m)
            for code in self.order:
                self.ent[code].close_a(y, m)
            for code in self.order:
                self.ent[code].close_b(y, m)
            for code in self.order:
                self.ent[code].cash_mgmt(y, m)
            for code in self.order:
                self.ent[code].close_c(y, m)
