/* 설비투자 타당성을 수식이 살아 있는 엑셀로 옮긴다. 셀마다 수식과 지금 값(제한된 보기에서도 숫자가 보이게)을 함께 둔다.
   - sheets(p, site, note): p = 화면의 가정 16개, site = 화면이 계산한 {npv, irr, pb, dpb, pi}. write-excel-file이 받는 시트 배열을 돌려준다
   - 현금흐름 시트는 늘 15년치를 두고, 평가기간을 넘는 해는 0이 되게 해서 엑셀에서 평가기간도 바꿀 수 있다
   - 계산 기준은 tools/capex-kit.html의 runModel과 같다. scripts/check-xlsx.py가 LibreOffice로 다시 계산해 맞춰 본다 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CapexXlsx = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const MAXY = 15, S1 = "가정과 결과", S2 = "현금흐름";
  const FIELDS = [
    ["capex", "초기 투자비", "억원, 0년차 집행"], ["years", "평가기간", "년, 1~15의 정수"], ["taxlife", "세법 내용연수", "년, 정액법"],
    ["maint", "유지보수 투자", "투자비 대비 %/년"], ["salvage", "잔존가치", "투자비 대비 %"],
    ["capa", "연간 CAPA", "천 개"], ["util", "정상 가동률", "3년차부터, %"], ["ramp1", "1년차 가동률", "%"], ["ramp2", "2년차 가동률", "%"],
    ["asp", "판매단가", "천원/개, 1년차"], ["cr", "연간 단가 인하율", "%"], ["uvc", "단위 변동비", "천원/개"],
    ["fixed", "증분 고정비", "억원/년, 감가상각 제외"], ["wc", "운전자본", "매출 대비 %"], ["tax", "법인세율", "지방소득세 포함 %"], ["rate", "할인율", "WACC 또는 사내 기준 %"]
  ];
  const FIRST = 5;   /* 가정이 시작하는 행 */
  const REF = {}; FIELDS.forEach((f, i) => { REF[f[0]] = "'" + S1 + "'!$B$" + (FIRST + i); });
  const NUM = "#,##0.0;-#,##0.0;\"-\"", MUTED = "#6B6459", INPUT = "#1F4E9E", HEAD = "#EFEAE0";
  const col = (t) => String.fromCharCode(66 + t);   /* 0년차 = B열, 15년차 = Q열 */
  const text = (v, o) => Object.assign({ value: v, type: String }, o);
  const head = (v, o) => text(v, Object.assign({ fontWeight: "bold", backgroundColor: HEAD }, o));

  /* 현금흐름 시트의 행 [이름, 제목, {z: 0년차 [값, 수식], v: 지금 값, f: 수식}].
     v(t, x = 같은 해, y = 앞 해), f(c = 열, b = 앞 열, r = 행 번호표). 3행이 연차다 */
  function lines(p) {
    const N = Math.round(p.years), R = REF, on = (t) => t <= N, dy = p.capex / p.taxlife;
    const book = Math.max(p.capex - dy * Math.min(N, p.taxlife), 0), salv = p.capex * p.salvage / 100;
    const during = (c, f) => "IF(" + c + "$3>" + R.years + ",0," + f + ")";
    const cross = (cum, flow, me) => ({
      v: (t, x, y) => y[cum] < 0 && x[cum] >= 0 && !y["_" + me] ? t - 1 - y[cum] / x[flow] : 0,
      f: (c, b, r) => `IF(AND(${b}${r[cum]}<0,${c}${r[cum]}>=0,SUM($B${r[me]}:${b}${r[me]})=0),${b}$3-${b}${r[cum]}/${c}${r[flow]},0)`, fmt: "0.0;-0.0;\"-\"", muted: 1, z: [0, "0"]
    });
    return [
      ["util", "가동률", { fmt: "0%;-0%;\"-\"", v: (t) => on(t) ? Math.min((t === 1 ? p.ramp1 : t === 2 ? p.ramp2 : p.util) / 100, 1) : 0,
        f: (c) => during(c, `MIN(IF(${c}$3=1,${R.ramp1},IF(${c}$3=2,${R.ramp2},${R.util}))/100,1)`) }],
      ["units", "판매량(천 개)", { v: (t, x) => p.capa * x.util, f: (c, b, r) => `${R.capa}*${c}${r.util}` }],
      ["price", "판매단가(천원)", { v: (t) => on(t) ? p.asp * Math.pow(1 - p.cr / 100, t - 1) : 0, f: (c) => during(c, `${R.asp}*(1-${R.cr}/100)^(${c}$3-1)`) }],
      ["rev", "매출", { v: (t, x) => x.units * x.price / 100, f: (c, b, r) => `${c}${r.units}*${c}${r.price}/100` }],
      ["vc", "변동비", { v: (t, x) => -x.units * p.uvc / 100, f: (c, b, r) => `-${c}${r.units}*${R.uvc}/100` }],
      ["fixed", "증분 고정비", { v: (t) => on(t) ? -p.fixed : 0, f: (c) => during(c, `-${R.fixed}`) }],
      ["dep", "감가상각", { v: (t) => on(t) && t <= p.taxlife ? -dy : 0, f: (c) => during(c, `IF(${c}$3>${R.taxlife},0,-${R.capex}/${R.taxlife})`) }],
      ["ebit", "영업이익", { bold: 1, v: (t, x) => x.rev + x.vc + x.fixed + x.dep, f: (c, b, r) => `SUM(${c}${r.rev}:${c}${r.dep})` }],
      ["tax", "법인세", { v: (t, x) => -x.ebit * p.tax / 100, f: (c, b, r) => `-${c}${r.ebit}*${R.tax}/100` }],
      ["addb", "감가상각 가산", { v: (t, x) => -x.dep, f: (c, b, r) => `-${c}${r.dep}` }],
      ["inv", "투자비·유지보수 투자", { z: [-p.capex, "-" + R.capex], v: (t) => on(t) ? -p.capex * p.maint / 100 : 0, f: (c) => during(c, `-${R.capex}*${R.maint}/100`) }],
      ["dwc", "운전자본 증감", { v: (t, x, y) => on(t) ? -(x.rev - (y.rev || 0)) * p.wc / 100 : 0, f: (c, b, r) => during(c, `-(${c}${r.rev}-N(${b}${r.rev}))*${R.wc}/100`) }],
      ["term", "잔존가치·운전자본 회수", { v: (t, x) => t === N ? salv - (salv - book) * p.tax / 100 + x.rev * p.wc / 100 : 0,
        f: (c, b, r) => { const s = `${R.capex}*${R.salvage}/100`; return `IF(${c}$3=${R.years},${s}-(${s}-MAX(${R.capex}-${R.capex}/${R.taxlife}*MIN(${R.years},${R.taxlife}),0))*${R.tax}/100+${c}${r.rev}*${R.wc}/100,0)`; } }],
      ["fcf", "잉여현금흐름(FCF)", { bold: 1, z: [-p.capex, "=inv"], v: (t, x) => x.ebit + x.tax + x.addb + x.inv + x.dwc + x.term, f: (c, b, r) => `SUM(${c}${r.ebit}:${c}${r.term})` }],
      ["cum", "누적 FCF", { z: [-p.capex, "=fcf"], v: (t, x, y) => y.cum + x.fcf, f: (c, b, r) => `${b}${r.cum}+${c}${r.fcf}` }],
      ["pv", "FCF 현재가치", { z: [-p.capex, "=fcf"], v: (t, x) => x.fcf / Math.pow(1 + p.rate / 100, t), f: (c, b, r) => `${c}${r.fcf}/(1+${R.rate}/100)^${c}$3` }],
      ["dcum", "누적 현재가치", { z: [-p.capex, "=pv"], v: (t, x, y) => y.dcum + x.pv, f: (c, b, r) => `${b}${r.dcum}+${c}${r.pv}` }],
      ["pbt", "회수 시점(계산용)", cross("cum", "fcf", "pbt")],
      ["dpbt", "할인 회수 시점(계산용)", cross("dcum", "pv", "dpbt")]
    ];
  }

  function flowSheet(p) {
    const L = lines(p), r = {}; L.forEach((l, i) => { r[l[0]] = 4 + i; });
    const X = [];
    for (let t = 0; t <= MAXY; t++) {
      const x = {}, y = X[t - 1]; X.push(x);
      L.forEach((l) => {
        const o = l[2], k = l[0];
        if (t) x[k] = o.v(t, x, y); else if (o.z) x[k] = o.z[0];
        x["_" + k] = (y && y["_" + k]) || (o.muted && !!x[k]);   /* 이미 회수했는지 */
      });
    }
    const data = [
      [text("연도별 현금흐름 (억원)", { fontWeight: "bold", fontSize: 13 })],
      [text("가정은 '" + S1 + "' 시트의 파란 숫자에서 가져옵니다. 평가기간을 넘는 해는 '-'로 나옵니다.", { textColor: MUTED })],
      [head("연차")].concat(X.map((_, t) => ({ value: t, type: Number, format: "0\"년\"", fontWeight: "bold", backgroundColor: HEAD, align: "right" })))
    ];
    L.forEach((l) => {
      const o = l[2], deco = o.bold ? { fontWeight: "bold", topBorderStyle: "thin", topBorderColor: MUTED } : o.muted ? { textColor: MUTED } : {};
      data.push([text(l[1], deco)].concat(X.map((x, t) => {
        const f = t ? o.f(col(t), col(t - 1), r) : o.z ? (o.z[1][0] === "=" ? "B" + r[o.z[1].slice(1)] : o.z[1]) : null;
        return f === null ? null : Object.assign({ value: x[l[0]] + 0, type: Number, formula: f, format: o.fmt || NUM, align: "right" }, deco);
      })));
    });
    return { data: data, r: r, X: X };
  }

  function sheets(p, site, note) {
    const F = flowSheet(p), r = F.r, q = (key, a, b) => `'${S2}'!${a}${r[key]}:${b}${r[key]}`;
    const once = (key) => `IF(SUM(${q(key, "B", "Q")})=0,"기간 내 미회수",SUM(${q(key, "B", "Q")}))`;
    const res = [   /* IRR은 크게 음수면 기본 출발점에서 못 찾아서 출발점을 낮춰 가며 다시 찾는다 */
      ["NPV", site.npv, `SUM(${q("pv", "B", "Q")})`, "#,##0.0", "억원"],
      ["IRR", site.irr, [-0.1, -0.3, -0.6].reduceRight((f, g) => `IFERROR(IRR(${q("fcf", "B", "Q")},${g}),${f})`, '"산출 불가"').replace(/^/, `IFERROR(IRR(${q("fcf", "B", "Q")}),`) + ")", "0.0%", ""],
      ["회수기간", site.pb, once("pbt"), "0.0", "년"],
      ["할인 회수기간", site.dpb, once("dpbt"), "0.0", "년"],
      ["수익성지수 PI", site.pi, `SUM(${q("pv", "C", "Q")})/${REF.capex}`, "0.00", "배"]
    ];
    const none = (name) => name === "IRR" ? "산출 불가" : "기간 내 미회수";
    const val = (x, name, o) => x === null ? text(none(name), Object.assign({ align: "right" }, o)) : Object.assign({ value: x, type: Number, align: "right" }, o);
    const top = FIRST + FIELDS.length + 1;
    const data = [
      [text("설비투자 타당성", { fontWeight: "bold", fontSize: 14 })],
      [text("파란 숫자를 바꾸면 결과와 현금흐름이 다시 계산됩니다." + (note ? " " + note : ""), { textColor: MUTED })],
      [],
      [head("가정"), head("값", { align: "right" }), head("  단위·기준"), head("")]
    ];
    FIELDS.forEach((f) => data.push([text(f[1]), { value: p[f[0]], type: Number, textColor: INPUT, align: "right" }, text("  " + f[2], { textColor: MUTED })]));
    data.push([], [head("결과"), head("엑셀 계산", { align: "right" }), head("  단위"), head("받을 때 사이트 값", { align: "right" })]);
    res.forEach((x) => data.push([text(x[0], { fontWeight: "bold" }), val(x[1], x[0], { formula: x[2], format: x[3], fontWeight: "bold" }), text("  " + x[4], { textColor: MUTED }), val(x[1], x[0], x[1] === null ? { textColor: MUTED } : { format: x[3], textColor: MUTED })]));
    data.push([], [text("가정을 바꾸면 '엑셀 계산'만 움직이고 '받을 때 사이트 값'은 그대로 남아 처음과 비교할 수 있습니다.", { textColor: MUTED })]);
    return {
      sheets: [
        { sheet: S1, data: data, columns: [{ width: 20 }, { width: 16 }, { width: 26 }, { width: 18 }], showGridLines: false },
        { sheet: S2, data: F.data, columns: [{ width: 25 }].concat(F.X.map(() => ({ width: 9 }))), stickyColumnsCount: 1, stickyRowsCount: 3, showGridLines: false, orientation: "landscape" }
      ],
      resultRow: top + 1   /* NPV가 있는 행(검산에서 읽는다) */
    };
  }
  return { FIELDS: FIELDS, FIRST: FIRST, sheets: sheets };
});
