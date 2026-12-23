"""화면에서 받는 엑셀의 수식이 화면 계산과 같은 답을 내는지 확인한다.
실행: python3 scripts/check-xlsx.py   (node, LibreOffice, openpyxl 필요. 하나라도 어긋나면 종료 코드 1)
가정을 여러 벌 바꿔 가며 화면과 같은 라이브러리로 엑셀을 만들고, LibreOffice로 수식을 다시 계산해
tools/capex-kit.html의 runModel이 낸 NPV·IRR·회수기간·할인 회수기간·PI와 연도별 FCF에 맞춰 본다.
수식 칸의 지금 값을 빼고 넣으므로, 엑셀 쪽에서 다시 계산되지 않으면 통과할 수 없다."""
import json, os, shutil, subprocess, sys, tempfile

import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JS = r"""
const fs = require("fs"), path = require("path"), [root, out] = process.argv.slice(1);
const E = require(path.join(root, "assets/engines/capexxlsx.js")), write = require(path.join(root, "assets/vendor/write-excel-file.min.js"));
const h = fs.readFileSync(path.join(root, "tools/capex-kit.html"), "utf8");
const a = h.indexOf("  function runModel(p, k) {"), b = h.indexOf("  /* NPV는 물량·단가 계수에", a);
if (a < 0 || b < 0) throw new Error("capex-kit.html에서 runModel을 찾지 못함");
const runModel = new Function(h.slice(a, b) + "return runModel;")();
const D = { capex: 300, years: 10, taxlife: 8, maint: 1.5, salvage: 10, capa: 200, util: 85, ramp1: 50, ramp2: 75, asp: 130, cr: 2, uvc: 58, fixed: 34, wc: 15, tax: 24.2, rate: 8 };
const cases = { "기본값": {}, "5년, 내용연수가 더 긺": { years: 5, taxlife: 8, salvage: 30 }, "15년": { years: 15, taxlife: 5 }, "손실, 회수 못 함": { asp: 80 }, "작은 손실": { asp: 100 }, "큰 손실, IRR 없음": { asp: 40 },
  "회수는 하지만 할인하면 못 함": { asp: 116 }, "할인율·세율 0": { rate: 0, tax: 0 }, "투자비 큼": { capex: 900, capa: 420, wc: 30, cr: 5 }, "소수 가정": { capex: 123.4, util: 91.5, uvc: 41.7, maint: 0, salvage: 0 } };
(async () => {
  const want = [];
  for (const [name, d] of Object.entries(cases)) {
    const p = Object.assign({}, D, d), m = runModel(p), g = E.sheets(p, m), shown = [];
    g.sheets.forEach((s) => s.data.forEach((row, i) => row.forEach((c, j) => { if (c && c.formula) { shown.push([s.sheet, i + 1, j + 1, c.value]); delete c.value; c.type = Number; } })));
    const blob = await write(g.sheets).toBlob();
    fs.writeFileSync(path.join(out, "c" + want.length + ".xlsx"), Buffer.from(await blob.arrayBuffer()));
    want.push({ name, row: g.resultRow, res: [m.npv, m.irr, m.pb, m.dpb, m.pi], fcf: m.fcf, shown });
  }
  fs.writeFileSync(path.join(out, "want.json"), JSON.stringify(want));
})().catch((e) => { console.error(e); process.exit(1); });
"""
LABEL = ["NPV", "IRR", "회수기간", "할인 회수기간", "PI"]


def near(a, b):
    return isinstance(a, (int, float)) and abs(a - b) <= 1e-6 * max(1, abs(b))


def main():
    office = shutil.which("soffice") or shutil.which("libreoffice")
    if not office:
        sys.exit("LibreOffice가 없어 확인하지 못함")
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["node", "-e", JS, ROOT, tmp], check=True)
        with open(os.path.join(tmp, "want.json"), encoding="utf-8") as f:
            want = json.load(f)
        done = os.path.join(tmp, "done")
        files = [os.path.join(tmp, "c%d.xlsx" % i) for i in range(len(want))]
        subprocess.run([office, "-env:UserInstallation=file://" + os.path.join(tmp, "profile"), "--headless", "--convert-to", "xlsx:Calc MS Excel 2007 XML", "--outdir", done] + files,
                       check=True, stdout=subprocess.DEVNULL, timeout=180)
        good = 0
        for i, w in enumerate(want):
            book = openpyxl.load_workbook(os.path.join(done, "c%d.xlsx" % i), data_only=True)
            bad, first = [], book.worksheets[0]
            for k, v in enumerate(w["res"]):
                got = first.cell(w["row"] + k, 2).value
                if not (isinstance(got, str) if v is None else near(got, v)):
                    bad.append("%s 엑셀 %s, 화면 %s" % (LABEL[k], got, v))
            flow = book["현금흐름"]
            row = next(r for r in range(1, 40) if str(flow.cell(r, 1).value).startswith("잉여현금흐름"))
            for t in range(16):
                v = w["fcf"][t] if t < len(w["fcf"]) else 0
                if not near(flow.cell(row, 2 + t).value, v):
                    bad.append("%d년 FCF 엑셀 %s, 화면 %s" % (t, flow.cell(row, 2 + t).value, v))
            for sheet, r, c, v in w["shown"]:   # 파일에 함께 넣는 지금 값도 다시 계산한 값과 같아야 한다
                got = book[sheet].cell(r, c).value
                if not (got == v if isinstance(v, str) else near(got, v)):
                    bad.append("%s %d행 %d열 지금 값 %s, 다시 계산 %s" % (sheet, r, c, v, got))
            good += not bad
            print("%s  %s%s" % ("FAIL" if bad else "PASS", w["name"], "  " + " / ".join(bad[:4]) if bad else ""), [None if v is None else round(v, 4) for v in w["res"]])
        print("엑셀 %d / %d벌 통과" % (good, len(want)))
        sys.exit(0 if good == len(want) else 1)


if __name__ == "__main__":
    main()
