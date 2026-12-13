/* 전표 종합 분석 엔진: 전표(분개 행) CSV 하나로 재무제표를 다시 만들고, 포트폴리오의 분석 기법을 한꺼번에 적용한다.
   - 읽기: 머리글 이름으로 열을 찾는다(법인·일자·계정코드·차변·대변 필수, 나머지는 있으면 분석이 늘어남). 계정과목 표가 있으면 그 분류를 쓰고, 없으면 국내 회계 프로그램의 계정 코드 범위로 분류
   - 1절 전표 품질·감사: 전표별 차대 일치, 휴일 전표, 벤포드 첫자리 검정(카이제곱·MAD), 중복 의심, 연말 대형 전표
   - 2절 재무제표 재구성: 손익·재무상태·현금흐름(간접법, 직접법과 대조)과 ROE 듀폰 로그 분해
   - 3절 매출총이익 차이: 물량·믹스·가격·원가 분해(제품·수량이 있을 때)
   금액은 원 단위 그대로 계산하고 화면에서 억원으로 바꾼다. */
(function (root, factory) {
  const node = typeof module === "object" && module.exports;
  const api = factory(node ? require("../stats.js") : root.Stats);
  if (node) module.exports = api;
  else root.LedgerEngine = api;
})(typeof self !== "undefined" ? self : this, function (Stats) {
  "use strict";

  /* ---------------------------------------------------------------- 읽기 */
  const COLS = {
    ent: ["법인", "회사", "회사코드", "company", "entity"],
    no: ["전표번호", "전표", "문서번호", "document", "doc"],
    date: ["일자", "전기일", "전표일자", "회계일자", "date", "posting date"],
    typ: ["전표유형", "유형", "type"],
    memo: ["적요", "memo", "text"],
    acct: ["계정코드", "계정", "account", "gl"],
    name: ["계정명", "account name"],
    dr: ["차변", "debit"],
    cr: ["대변", "credit"],
    dept: ["부서", "코스트센터", "cost center"],
    prod: ["제품", "품목코드", "product"],
    partner: ["거래처", "customer", "vendor", "partner"],
    qty: ["수량", "quantity", "qty"],
    cf: ["현금흐름", "cash flow"],
    ref: ["참조", "reference"]
  };
  const NEED = ["ent", "date", "acct", "dr", "cr"];

  function parseCsv(text) {
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    const first = text.slice(0, text.indexOf("\n") + 1 || text.length);
    const sep = (first.match(/\t/g) || []).length > (first.match(/,/g) || []).length ? "\t" : ",";
    const out = [];
    let row = [], f = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c;
      } else if (c === '"') q = true;
      else if (c === sep) { row.push(f); f = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(f); f = "";
        if (row.length > 1 || row[0] !== "") out.push(row);
        row = [];
      } else f += c;
    }
    if (f !== "" || row.length) { row.push(f); out.push(row); }
    return out;
  }

  function findCols(header) {
    const h = header.map((x) => String(x).trim().toLowerCase()), idx = {};
    Object.keys(COLS).forEach((k) => {
      const i = h.findIndex((x) => COLS[k].indexOf(x) >= 0);
      if (i >= 0) idx[k] = i;
    });
    return idx;
  }

  const num = (s) => { if (s === undefined || s === null || s === "") return 0; const v = Number(String(s).replace(/[,\s원]/g, "")); return isFinite(v) ? v : NaN; };

  /* 전표 CSV → 행 배열. 금액은 정수 원으로 반올림 */
  function readJournal(text) {
    const rows = parseCsv(text), errors = [], warnings = [];
    if (rows.length < 2) return { lines: [], cols: {}, errors: ["행이 없습니다."], warnings: warnings };
    const idx = findCols(rows[0]), miss = NEED.filter((k) => !(k in idx));
    if (miss.length) return { lines: [], cols: idx, errors: ["필수 열이 없습니다: " + miss.map((k) => COLS[k][0]).join(", ")], warnings: warnings };
    const lines = [];
    let bad = 0;
    for (let r = 1; r < rows.length; r++) {
      const a = rows[r], g = (k) => (k in idx ? (a[idx[k]] || "").trim() : "");
      const d = g("date").replace(/[./]/g, "-"), dr = num(g("dr")), cr = num(g("cr"));
      if (!/^\d{4}-\d{1,2}-\d{1,2}$/.test(d) || isNaN(dr) || isNaN(cr) || !g("acct")) {
        if (bad < 5) errors.push((r + 1) + "번째 줄: 일자·계정·금액을 읽을 수 없습니다.");
        bad++;
        continue;
      }
      const p = d.split("-"), y = +p[0], m = +p[1], dd = +p[2];
      lines.push({ ent: g("ent") || "-", no: g("no") || (g("ent") + "#" + d), date: y + "-" + String(m).padStart(2, "0") + "-" + String(dd).padStart(2, "0"),
                   y: y, m: m, d: dd, typ: g("typ"), memo: g("memo"), acct: g("acct"), name: g("name"), dr: Math.round(dr), cr: Math.round(cr),
                   dept: g("dept"), prod: g("prod"), partner: g("partner"), qty: num(g("qty")) || 0, cf: g("cf"), ref: g("ref") });
    }
    if (bad > 5) errors.push("그 밖에 읽지 못한 줄 " + (bad - 5) + "개");
    if (!("no" in idx)) warnings.push("전표번호 열이 없어 법인·일자별로 묶어 차대를 봅니다.");
    if (!("typ" in idx)) warnings.push("전표유형 열이 없어 결산 마감 전표를 금액 모양으로 찾습니다.");
    return { lines: lines, cols: idx, errors: bad === lines.length + bad ? errors : (bad ? errors : []), warnings: warnings, skipped: bad };
  }

  /* 계정과목 표(계정코드, 계정명, 구분, 표시 줄, 현금흐름 구분) → 분류 */
  function readAccounts(text) {
    const rows = parseCsv(text), h = rows[0].map((x) => x.trim()), map = {};
    const ic = h.indexOf("계정코드"), iname = h.indexOf("계정명"), icls = h.indexOf("구분"), iline = h.indexOf("표시 줄"), icf = h.indexOf("현금흐름 구분");
    if (ic < 0) return map;
    const CLS = { "자산": "A", "부채": "L", "자본": "E", "수익": "R", "비용": "X" };
    const CF = { "현금": "cash", "영업": "op", "영업(상각누계)": "dep", "투자": "inv", "재무": "fin", "이익잉여금": "re" };
    rows.slice(1).forEach((r) => {
      const c = (r[ic] || "").trim();
      if (!c) return;
      map[c] = { name: iname >= 0 ? r[iname] : "", cls: CLS[(r[icls] || "").trim()] || null, line: iline >= 0 ? (r[iline] || "").trim() : "", cf: CF[(r[icf] || "").trim()] || null };
    });
    return map;
  }

  /* ---------------------------------------------------------------- 계정 분류 */
  const IS_GROUP = { "매출액": "rev", "매출원가": "cogs", "제조원가": "cogs", "판매비와관리비": "sga", "금융수익": "finInc", "금융비용": "finExp",
                     "기타수익": "othInc", "기타비용": "othExp", "지분법손익": "eq", "법인세비용": "tax" };

  /* 국내 회계 프로그램의 다섯 자리(앞 세 자리) 계정 체계를 기본으로 분류. 계정과목 표가 있으면 그쪽이 우선 */
  function classify(code, name, master) {
    const m = master && master[code];
    if (m && m.cls) {
      const k = { cls: m.cls, line: m.line || "", cf: m.cf || null, is: IS_GROUP[m.line] || null };
      if (k.cls === "R" || k.cls === "X") k.cf = null;
      return k;
    }
    const p = parseInt(String(code).replace(/\D/g, "").slice(0, 3), 10), nm = name || "";
    const accum = /누계|충당금/.test(nm);
    if (p <= 250) {
      let line = "기타비유동자산", cf = "op";
      if (p <= 104) { line = "현금및현금성자산"; cf = "cash"; }
      else if (p <= 107) { line = "단기금융상품"; cf = "inv"; }
      else if (p <= 110) line = "매출채권";
      else if (p <= 115) { line = "단기대여금"; cf = "inv"; }
      else if (p <= 145) line = "기타유동자산";
      else if (p <= 175) line = "재고자산";
      else if (p <= 200) { line = "투자자산"; cf = "inv"; }
      else if (p <= 217) { line = "유형자산"; cf = accum ? "dep" : "inv"; }
      else if (p <= 230) { line = "무형자산"; cf = accum ? "dep" : "inv"; }
      return { cls: "A", line: line, cf: cf, is: null };
    }
    if (p <= 330) {
      let line = "기타유동부채", cf = "op";
      if (p === 251) line = "매입채무";
      else if (p === 260) { line = "단기차입금"; cf = "fin"; }
      else if (p === 264) { line = "유동성장기부채"; cf = "fin"; }
      else if (p === 265) { line = "기타유동부채"; cf = "fin"; }
      else if (p >= 291) { line = p === 293 ? "장기차입금" : "기타비유동부채"; cf = p === 293 ? "fin" : "op"; }
      return { cls: "L", line: line, cf: cf, is: null };
    }
    if (p <= 399) return { cls: "E", line: p >= 370 && p < 380 ? "이익잉여금" : p < 340 ? "자본금" : "자본잉여금", cf: p >= 370 && p < 380 ? "re" : "fin", is: null };
    if (p <= 450) return { cls: "R", line: "매출액", cf: null, is: "rev" };
    if (p <= 799) return { cls: "X", line: "매출원가", cf: null, is: "cogs" };
    if (p <= 899) return { cls: "X", line: "판매비와관리비", cf: null, is: "sga" };
    if (p >= 998) return { cls: "X", line: "법인세비용", cf: null, is: "tax" };
    const inc = /수익|이익|차익/.test(nm);
    const fin = /이자/.test(nm);
    return { cls: inc ? "R" : "X", line: inc ? (fin ? "금융수익" : "기타수익") : (fin ? "금융비용" : "기타비용"), cf: null, is: inc ? (fin ? "finInc" : "othInc") : (fin ? "finExp" : "othExp") };
  }

  /* ---------------------------------------------------------------- 달력 */
  const HOLI = { "01-01": 1, "03-01": 1, "05-05": 1, "06-06": 1, "08-15": 1, "10-03": 1, "10-09": 1, "12-25": 1 };
  function dow(y, m, d) { return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); }
  function isHoliday(l) { const w = dow(l.y, l.m, l.d); return w === 0 || w === 6 || !!HOLI[l.date.slice(5)]; }

  /* ---------------------------------------------------------------- 1절: 전표 품질·감사 */
  const BENFORD = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => Math.log10(1 + 1 / d));
  function benford(amounts) {
    const obs = new Array(9).fill(0);
    amounts.forEach((a) => { if (a >= 10000) obs[+String(Math.floor(a))[0] - 1]++; });
    const n = obs.reduce((s, v) => s + v, 0);
    if (!n) return null;
    const share = obs.map((o) => o / n), mad = share.reduce((s, v, i) => s + Math.abs(v - BENFORD[i]), 0) / 9;
    const fit = Stats ? Stats.chi2Fit(obs, BENFORD) : { x2: NaN, p: NaN };
    /* 니그리니(Nigrini)의 첫자리 MAD 기준 */
    const verdict = mad < 0.006 ? "가까운 일치" : mad < 0.012 ? "수용 가능한 일치" : mad < 0.015 ? "경계" : "불일치";
    return { obs: obs, n: n, share: share, exp: BENFORD, mad: mad, x2: fit.x2, p: fit.p, verdict: verdict };
  }

  function entryKey(l) { return l.ent + "|" + l.no; }

  function quality(lines) {
    const ent = new Map();
    let tdr = 0, tcr = 0;
    lines.forEach((l) => {
      tdr += l.dr; tcr += l.cr;
      const k = entryKey(l);
      let e = ent.get(k);
      if (!e) { e = { ent: l.ent, no: l.no, date: l.date, typ: l.typ, memo: l.memo, dr: 0, cr: 0, n: 0, hol: isHoliday(l), y: l.y, m: l.m, d: l.d }; ent.set(k, e); }
      e.dr += l.dr; e.cr += l.cr; e.n++;
      if (l.k && (l.k.is === "rev" || l.k.is === "cogs" || l.k.is === "sga")) e.pl = true;     // 영업손익을 움직이는 전표
    });
    const entries = Array.from(ent.values());
    const unbalanced = entries.filter((e) => e.dr !== e.cr);
    /* 휴일 전표: 유형별 */
    const byType = {};
    entries.forEach((e) => {
      const t = e.typ || "(유형 없음)";
      const b = byType[t] || (byType[t] = { typ: t, n: 0, hol: 0, amt: 0, holAmt: 0 });
      b.n++; b.amt += e.dr;
      if (e.hol) { b.hol++; b.holAmt += e.dr; }
    });
    const holiday = Object.values(byType).sort((a, b) => b.hol - a.hol);
    /* 벤포드: 자동 대체·마감 전표를 뺀 거래 행 */
    const SYS = { "원가대체": 1, "제품완성": 1, "매출원가": 1, "결산마감": 1, "기초": 1, "감가상각": 1, "자재출고": 1 };
    const tx = lines.filter((l) => !SYS[l.typ]);
    const bf = benford(tx.map((l) => Math.max(l.dr, l.cr)));
    /* 중복 의심: 같은 법인·거래처·계정·금액의 차변이 7일 안에 다른 전표로 두 번 */
    const groups = new Map();
    lines.forEach((l) => {
      if (!l.partner || l.dr < 1000000 || SYS[l.typ] || !l.k || l.k.cls !== "X") return;     // 비용으로 잡힌 차변만
      const k = l.ent + "|" + l.partner + "|" + l.acct + "|" + l.dr;
      (groups.get(k) || groups.set(k, []).get(k)).push(l);
    });
    const dupes = [];
    groups.forEach((arr) => {
      if (arr.length < 2) return;
      arr.sort((a, b) => (a.date < b.date ? -1 : 1));
      const months = new Set(arr.map((l) => l.date.slice(0, 7))).size;   // 매달 같은 금액(임차료 등 정액)은 달이 바뀌는 짝을 빼고 본다
      for (let i = 1; i < arr.length; i++) {
        const gap = (Date.parse(arr[i].date) - Date.parse(arr[i - 1].date)) / 864e5;
        const recurring = months >= 6 && arr[i].date.slice(0, 7) !== arr[i - 1].date.slice(0, 7);
        if (gap <= 7 && arr[i].no !== arr[i - 1].no && !recurring) dupes.push({ ent: arr[i].ent, partner: arr[i].partner, acct: arr[i].acct, name: arr[i].name, amt: arr[i].dr, d0: arr[i - 1].date, d1: arr[i].date, no0: arr[i - 1].no, no1: arr[i].no, gap: gap });
      }
    });
    dupes.sort((a, b) => b.amt - a.amt);
    /* 연말·연초 대형 전표: 12월 27일 이후와 1월 7일까지, 자동 전표 제외, 영업손익을 움직이고 법인별 거래 전표 금액 상위 1% 이상 */
    const big = [];
    const byEnt = {};
    entries.forEach((e) => { if (!SYS[e.typ]) (byEnt[e.ent] = byEnt[e.ent] || []).push(e.dr); });
    const cut = {};
    Object.keys(byEnt).forEach((k) => { cut[k] = Stats ? Stats.quantile(byEnt[k], 0.99) : 0; });
    entries.forEach((e) => {
      if (SYS[e.typ] || !e.pl || e.dr < cut[e.ent]) return;
      if ((e.m === 12 && e.d >= 27) || (e.m === 1 && e.d <= 7)) big.push(e);
    });
    big.sort((a, b) => b.dr - a.dr);
    /* 같은 참조번호가 연말·연초를 건너 취소되는 매출 */
    const refs = new Map(), eref = new Map();
    lines.forEach((l) => { if (l.ref) eref.set(entryKey(l), l.ref); });
    lines.forEach((l) => {
      const r = l.ref || eref.get(entryKey(l));
      if (r && l.k && l.k.is === "rev") (refs.get(r) || refs.set(r, []).get(r)).push(l);
    });
    const reversed = [];
    refs.forEach((arr, ref) => {
      const pos = arr.filter((l) => l.cr > 0), neg = arr.filter((l) => l.dr > 0);
      pos.forEach((p) => neg.forEach((n) => {
        if (n.dr === p.cr && n.y === p.y + 1 && p.m === 12 && n.m === 1) reversed.push({ ent: p.ent, ref: ref, amt: p.cr, d0: p.date, d1: n.date, partner: p.partner, memo: p.memo });
      }));
    });
    const roundShare = tx.length ? tx.filter((l) => Math.max(l.dr, l.cr) >= 1e6 && Math.max(l.dr, l.cr) % 1e6 === 0).length / tx.filter((l) => Math.max(l.dr, l.cr) >= 1e6).length : 0;
    return { nLines: lines.length, nEntries: entries.length, totalDr: tdr, totalCr: tcr, unbalanced: unbalanced.slice(0, 20), nUnbalanced: unbalanced.length,
             holiday: holiday, benford: bf, dupes: dupes.slice(0, 20), nDupes: dupes.length, yearEnd: big.slice(0, 20), nYearEnd: big.length,
             reversed: reversed, roundShare: roundShare, cutoff: cut };
  }

  /* ---------------------------------------------------------------- 2절: 재무제표 */
  const IS_ORDER = [["rev", "매출액"], ["cogs", "매출원가"], ["gp", "매출총이익"], ["sga", "판매비와관리비"], ["op", "영업이익"], ["finInc", "금융수익"], ["finExp", "금융비용"],
                    ["othInc", "기타수익"], ["othExp", "기타비용"], ["eq", "지분법손익"], ["pbt", "법인세비용차감전순이익"], ["tax", "법인세비용"], ["ni", "당기순이익"]];
  const BS_ORDER = [
    ["유동자산", ["현금및현금성자산", "단기금융상품", "매출채권", "기타채권", "단기대여금", "재고자산", "당기법인세자산", "기타유동자산"]],
    ["비유동자산", ["장기대여금", "투자자산", "종속기업투자", "관계기업투자", "유형자산", "무형자산", "기타비유동자산"]],
    ["유동부채", ["매입채무", "기타채무", "단기차입금", "유동성장기부채", "당기법인세부채", "기타유동부채"]],
    ["비유동부채", ["장기차입금", "기타비유동부채"]],
    ["자본", ["자본금", "자본잉여금", "이익잉여금", "비지배지분"]]
  ];
  const isClosing = (e) => e.typ === "결산마감";

  /* 유형 열이 없을 때: 12월 31일 전표 중 손익 계정 5개 이상과 이익잉여금을 함께 움직이는 것 = 결산 마감 */
  function markClosing(lines) {
    const hasTyp = lines.some((l) => l.typ);
    if (hasTyp) return;
    const by = new Map();
    lines.forEach((l) => { if (l.m === 12 && l.d === 31) (by.get(entryKey(l)) || by.set(entryKey(l), []).get(entryKey(l))).push(l); });
    by.forEach((arr) => {
      const pl = arr.filter((l) => l.k.cls === "R" || l.k.cls === "X").length, re = arr.some((l) => l.k.cf === "re");
      if (pl >= 5 && re) arr.forEach((l) => { l.typ = "결산마감"; });
    });
  }

  function emptyIs() { const o = {}; IS_ORDER.forEach((r) => { o[r[0]] = 0; }); return o; }
  function finishIs(o) {
    o.gp = o.rev - o.cogs; o.op = o.gp - o.sga;
    o.pbt = o.op + o.finInc - o.finExp + o.othInc - o.othExp + o.eq; o.ni = o.pbt - o.tax;
    return o;
  }

  function statements(lines, ents, years) {
    /* 손익: 연도별 발생(결산 마감 제외). 재무상태: 연말 누적 잔액 + 아직 마감되지 않은 손익 누적 */
    const IS = {}, BSacc = {}, cfDirect = {}, hasCf = lines.some((l) => l.cf);
    const keys = ents.concat(["합산"]);
    keys.forEach((e) => { IS[e] = {}; BSacc[e] = {}; cfDirect[e] = {}; years.forEach((y) => { IS[e][y] = emptyIs(); cfDirect[e][y] = { "영업": 0, "투자": 0, "재무": 0 }; }); });
    const y0 = years[0];
    const cum = {};                      // 법인 → 계정 → 누적 잔액(차변+)
    const plCum = {};                    // 법인 → 마감되지 않은 손익 누적(차변+)
    const sorted = lines.slice().sort((a, b) => (a.y - b.y) || (a.m - b.m));
    let i = 0;
    const snapBS = {};
    keys.forEach((e) => { snapBS[e] = {}; });
    const opening = {};
    /* 기초: 첫해 기초 전표(유형 '기초') 직후의 잔액 */
    ents.forEach((e) => { cum[e] = {}; plCum[e] = 0; });
    sorted.forEach((l) => { if (l.typ === "기초") { cum[l.ent][l.acct] = (cum[l.ent][l.acct] || 0) + l.dr - l.cr; } });
    ents.forEach((e) => { opening[e] = Object.assign({}, cum[e]); cum[e] = {}; plCum[e] = 0; });
    years.forEach((y) => {
      while (i < sorted.length && sorted[i].y === y) {
        const l = sorted[i++], v = l.dr - l.cr, k = l.k;
        if (k.cls === "R" || k.cls === "X") {
          if (!isClosing(l)) {
            const g = k.is;
            if (g) { const sv = (g === "rev" || g === "finInc" || g === "othInc" || g === "eq") ? -v : v; IS[l.ent][y][g] += sv; IS["합산"][y][g] += sv; }
          }
          plCum[l.ent] += v;
        }
        cum[l.ent][l.acct] = (cum[l.ent][l.acct] || 0) + v;
        if (hasCf && l.cf && k.cf === "cash" && l.typ !== "기초" && cfDirect[l.ent][y][l.cf] !== undefined) { cfDirect[l.ent][y][l.cf] += v; cfDirect["합산"][y][l.cf] += v; }
      }
      ents.forEach((e) => { finishIs(IS[e][y]); snapBS[e][y] = { bal: Object.assign({}, cum[e]), pl: plCum[e] }; });
      finishIs(IS["합산"][y]);
    });
    /* 표시 줄로 묶기 */
    const acctInfo = {};
    lines.forEach((l) => { acctInfo[l.acct] = l.k; });
    function bsOf(bal, pl) {
      const line = {};
      Object.keys(bal).forEach((a) => {
        const k = acctInfo[a];
        if (!k || !(k.cls === "A" || k.cls === "L" || k.cls === "E")) return;
        line[k.line] = (line[k.line] || 0) + (k.cls === "A" ? bal[a] : -bal[a]);
      });
      line["이익잉여금"] = (line["이익잉여금"] || 0) - pl;          // 아직 마감되지 않은 손익(차변+)을 자본에
      const t = {};
      BS_ORDER.forEach((s) => { t[s[0]] = s[1].reduce((a, n) => a + (line[n] || 0), 0); });
      Object.keys(line).forEach((n) => { if (!BS_ORDER.some((s) => s[1].indexOf(n) >= 0)) { const k = Object.values(acctInfo).find((x) => x.line === n); const sec = k && k.cls === "A" ? "비유동자산" : k && k.cls === "L" ? "유동부채" : "자본"; t[sec] += line[n]; } });
      t["자산총계"] = t["유동자산"] + t["비유동자산"]; t["부채총계"] = t["유동부채"] + t["비유동부채"]; t["자본총계"] = t["자본"];
      return { line: line, tot: t };
    }
    function cfOf(b0, b1, ni) {
      const cat = { "영업": 0, "투자": 0, "재무": 0 }, det = {};
      const all = new Set(Object.keys(b0).concat(Object.keys(b1)));
      all.forEach((a) => {
        const k = acctInfo[a];
        if (!k || !(k.cls === "A" || k.cls === "L" || k.cls === "E") || k.cf === "cash" || k.cf === "re") return;
        const d = -((b1[a] || 0) - (b0[a] || 0));
        if (!d) return;
        const c = { op: "영업", dep: "영업", inv: "투자", fin: "재무" }[k.cf] || "영업";
        cat[c] += d;
        const lab = k.cf === "dep" ? "감가상각·상각" : k.line + " 증감";
        det[c + "|" + lab] = (det[c + "|" + lab] || 0) + d;
      });
      /* 이익잉여금 증감 = 순이익(영업) + 나머지(배당 등, 재무) */
      const re = (m) => Object.keys(m).reduce((s, a) => s + (acctInfo[a] && acctInfo[a].cf === "re" ? -m[a] : 0), 0);
      return { cat: cat, det: det, reRest: 0, re0: re(b0), re1: re(b1) };
    }
    const BS = {}, CF = {};
    keys.forEach((e) => { BS[e] = {}; CF[e] = {}; });
    years.forEach((y, yi) => {
      const agg = { bal: {}, pl: 0 }, agg0 = { bal: {}, pl: 0 };
      ents.forEach((e) => {
        const s = snapBS[e][y], s0 = yi ? snapBS[e][years[yi - 1]] : { bal: {}, pl: 0 };
        BS[e][y] = bsOf(s.bal, s.pl);
        const b0 = yi ? s0.bal : opening[e];
        const cf = cfOf(b0, s.bal, IS[e][y].ni);
        /* 이익잉여금(마감분 포함) + 미마감 손익의 변화에서 순이익을 뺀 것 = 배당 등 */
        const eq0 = cf.re0 - (yi ? s0.pl : 0), eq1 = cf.re1 - s.pl;
        const rest = (eq1 - eq0) - IS[e][y].ni;
        cf.cat["영업"] += IS[e][y].ni; cf.det["영업|당기순이익"] = IS[e][y].ni;
        cf.cat["재무"] += rest; cf.det["재무|배당 등 이익잉여금 변동"] = rest;
        const cash0 = Object.keys(b0).reduce((t, a) => t + (acctInfo[a] && acctInfo[a].cf === "cash" ? b0[a] : 0), 0);
        const cash1 = Object.keys(s.bal).reduce((t, a) => t + (acctInfo[a] && acctInfo[a].cf === "cash" ? s.bal[a] : 0), 0);
        cf.cash0 = cash0; cf.cash1 = cash1;
        CF[e][y] = cf;
        Object.keys(s.bal).forEach((a) => { agg.bal[a] = (agg.bal[a] || 0) + s.bal[a]; });
        agg.pl += s.pl;
      });
      BS["합산"][y] = bsOf(agg.bal, agg.pl);
      const c = { cat: { "영업": 0, "투자": 0, "재무": 0 }, det: {}, cash0: 0, cash1: 0 };
      ents.forEach((e) => {
        ["영업", "투자", "재무"].forEach((k) => { c.cat[k] += CF[e][y].cat[k]; });
        Object.keys(CF[e][y].det).forEach((k) => { c.det[k] = (c.det[k] || 0) + CF[e][y].det[k]; });
        c.cash0 += CF[e][y].cash0; c.cash1 += CF[e][y].cash1;
      });
      CF["합산"][y] = c;
    });
    return { IS: IS, BS: BS, CF: CF, cfDirect: hasCf ? cfDirect : null };
  }

  /* ROE 듀폰 로그 분해: ROE = 순이익률 × 자산회전율 × 레버리지(기말 자산 ÷ 기말 자본). Δln ROE = Σ Δln 인수 */
  function dupont(IS, BS, years) {
    const rows = years.map((y) => {
      const i = IS[y], b = BS[y].tot, f = [i.ni / i.rev, i.rev / b["자산총계"], b["자산총계"] / b["자본총계"]];
      return { y: y, roe: i.ni / b["자본총계"], f: f };
    });
    const steps = [];
    for (let k = 1; k < rows.length; k++) {
      const a = rows[k - 1], b = rows[k];
      if (a.f.every((v) => v > 0) && b.f.every((v) => v > 0)) {
        const d = a.f.map((v, j) => Math.log(b.f[j] / v));
        steps.push({ y0: a.y, y1: b.y, dln: d, total: Math.log(b.roe / a.roe) });
      } else steps.push({ y0: a.y, y1: b.y, dln: null, total: null, note: "순이익이 음수인 해가 있어 로그 분해를 하지 않음" });
    }
    return { rows: rows, steps: steps };
  }

  /* ---------------------------------------------------------------- 3절: 물량·믹스·가격·원가 */
  function productCube(lines) {
    const c = {};                          // 법인 → 연도 → 제품 → {q, rev, cogs, qc, adj}; adj = 제품은 있는데 수량이 없는 매출 행(취소·할인·선계상 등)
    let unassignedRev = 0;
    lines.forEach((l) => {
      if (isClosing(l) || !(l.k.is === "rev" || l.k.is === "cogs")) return;
      const y = l.y, e = l.ent, p = l.prod || "(제품 없음)";
      const o = ((c[e] = c[e] || {})[y] = c[e][y] || {})[p] = c[e][y][p] || { q: 0, rev: 0, cogs: 0, qc: 0, adj: 0 };
      if (l.k.is === "rev" && l.prod && !l.qty) o.adj += l.cr - l.dr;
      else if (l.k.is === "rev") { o.rev += l.cr - l.dr; o.q += (l.cr >= l.dr ? 1 : -1) * Math.abs(l.qty || 0); if (!l.prod) unassignedRev += l.cr - l.dr; }
      else { o.cogs += l.dr - l.cr; }
    });
    return c;
  }

  /* GP₁ − GP₀ = 물량 + 믹스 + 가격 + 원가 + 신규·단종 + 수량 없는 매출·조정(제품 미지정, 용역, 수량 없는 취소·선계상 행)
       물량 = (Q₁ − Q₀) Σ w₀ m₀,  믹스 = Q₁ Σ (w₁ − w₀) m₀,  가격 = Σ q₁ (p₁ − p₀),  원가 = −Σ q₁ (c₁ − c₀)
     (w = 수량 비중, m = 단위 이익, p = 단가, c = 단위 원가; 두 해 모두 수량이 있는 제품) */
  function pvm(cube, y0, y1) {
    const A = cube[y0] || {}, B = cube[y1] || {}, prods = new Set(Object.keys(A).concat(Object.keys(B)));
    const both = [], out = { vol: 0, mix: 0, price: 0, cost: 0, newLost: 0, noQty: 0, total: 0, rows: [] };
    let gp0 = 0, gp1 = 0;
    prods.forEach((p) => {
      const a = A[p] || { q: 0, rev: 0, cogs: 0, adj: 0 }, b = B[p] || { q: 0, rev: 0, cogs: 0, adj: 0 };
      const g0 = a.rev + (a.adj || 0) - a.cogs, g1 = b.rev + (b.adj || 0) - b.cogs;
      gp0 += g0; gp1 += g1;
      if (p === "(제품 없음)") { out.noQty += g1 - g0; return; }
      if (a.q > 0 && b.q > 0) { both.push({ p: p, a: a, b: b }); out.noQty += (b.adj || 0) - (a.adj || 0); }
      else if (a.q === 0 && b.q === 0) out.noQty += g1 - g0;
      else out.newLost += g1 - g0;
    });
    const Q0 = both.reduce((s, x) => s + x.a.q, 0), Q1 = both.reduce((s, x) => s + x.b.q, 0);
    const m0 = both.map((x) => (x.a.rev - x.a.cogs) / x.a.q), w0 = both.map((x) => x.a.q / Q0), w1 = both.map((x) => x.b.q / Q1);
    out.vol = (Q1 - Q0) * both.reduce((s, x, i) => s + w0[i] * m0[i], 0);
    out.mix = Q1 * both.reduce((s, x, i) => s + (w1[i] - w0[i]) * m0[i], 0);
    both.forEach((x, i) => {
      const p0 = x.a.rev / x.a.q, p1 = x.b.rev / x.b.q, c0 = x.a.cogs / x.a.q, c1 = x.b.cogs / x.b.q;
      const pr = x.b.q * (p1 - p0), co = -x.b.q * (c1 - c0);
      out.price += pr; out.cost += co;
      out.rows.push({ p: x.p, q0: x.a.q, q1: x.b.q, p0: p0, p1: p1, c0: c0, c1: c1, gp0: x.a.rev - x.a.cogs, gp1: x.b.rev - x.b.cogs, price: pr, cost: co });
    });
    out.total = gp1 - gp0;
    out.gp0 = gp0; out.gp1 = gp1;
    out.resid = out.total - (out.vol + out.mix + out.price + out.cost + out.newLost + out.noQty);
    return out;
  }

  /* ---------------------------------------------------------------- 4. 원가 행태: 월 영업비용 = a + b·매출 */
  /* 매출과 영업비용(매출원가 + 판관비)을 월별로 모아 단순회귀. a는 월 고정비, b는 변동비율.
     영향점: 지렛값 hᵢ = 1/n + (xᵢ − x̄)²/Sxx, 쿡의 거리 Dᵢ = eᵢ² hᵢ / (2 s² (1 − hᵢ)²) (> 4/n이면 표시).
     구조 변화: 각 해 1월을 경계로 Chow F 검정, 여러 경계를 본 만큼 p값에 본페로니 보정(× 경계 수). */
  function monthly(lines, ent) {
    const m = new Map();
    lines.forEach((l) => {
      if (isClosing(l) || !l.k || !l.k.is || (ent !== "합산" && l.ent !== ent)) return;
      const key = l.y * 100 + l.m, o = m.get(key) || m.set(key, { y: l.y, m: l.m, rev: 0, cogs: 0, sga: 0 }).get(key);
      if (l.k.is === "rev") o.rev += l.cr - l.dr;
      else if (l.k.is === "cogs") o.cogs += l.dr - l.cr;
      else if (l.k.is === "sga") o.sga += l.dr - l.cr;
    });
    return Array.from(m.keys()).sort((a, b) => a - b).map((k) => m.get(k));
  }
  function costBehavior(lines, ent) {
    const ms = monthly(lines, ent).filter((o) => o.rev !== 0 || o.cogs !== 0 || o.sga !== 0);
    if (ms.length < 12 || !Stats) return null;
    const x = ms.map((o) => o.rev), y = ms.map((o) => o.cogs + o.sga), n = x.length;
    const r = Stats.linreg(x, y), mx = Stats.mean(x), sxx = x.reduce((s, v) => s + (v - mx) * (v - mx), 0), s2 = r.se * r.se;
    const pts = ms.map((o, i) => {
      const h = 1 / n + (x[i] - mx) * (x[i] - mx) / sxx, e = r.resid[i];
      return { y: o.y, m: o.m, rev: x[i], cost: y[i], fit: r.fit[i], resid: e, h: h, cook: e * e * h / (2 * s2 * (1 - h) * (1 - h)) };
    });
    const breaks = [];
    ms.forEach((o, i) => { if (o.m === 1 && i >= 6 && n - i >= 6) breaks.push(i); });
    const tests = breaks.map((k) => {
      const c = Stats.chow(x, y, k), a = Stats.linreg(x.slice(0, k), y.slice(0, k)), b = Stats.linreg(x.slice(k), y.slice(k));
      return { at: ms[k].y, f: c.f, p: c.p, pAdj: Math.min(1, c.p * breaks.length), before: { a: a.a, b: a.b }, after: { a: b.a, b: b.b } };
    });
    const best = tests.slice().sort((p, q) => q.f - p.f)[0] || null;
    return { n: n, a: r.a, b: r.b, r2: r.r2, se: r.se, seB: r.seB, pts: pts, tests: tests, best: best, cookCut: 4 / n,
             dw: Stats.durbinWatson ? Stats.durbinWatson(r.resid) : NaN };
  }

  /* ---------------------------------------------------------------- 5. 거래처 수익성·집중도 */
  /* 거래처 매출총이익 = 매출 − Σ 수량 × 그해 그 제품의 평균 단위원가(제품 매출원가 ÷ 판매수량).
     수량 없는 매출 행은 원가 0으로 두고 따로 센다. 집중도는 HHI = Σ 몫², 고래 곡선은 이익률 높은 거래처부터 쌓은 누적 이익. */
  function customers(lines, cube, ent, y) {
    const cu = (cube[ent] || {})[y] || {}, unit = {};
    Object.keys(cu).forEach((p) => { unit[p] = cu[p].q > 0 ? cu[p].cogs / cu[p].q : 0; });
    const by = new Map();
    lines.forEach((l) => {
      if (l.ent !== ent || l.y !== y || isClosing(l) || !l.k || l.k.is !== "rev") return;
      const key = l.partner || "(거래처 없음)", o = by.get(key) || by.set(key, { partner: key, rev: 0, cost: 0, noQtyRev: 0, prods: new Set() }).get(key);
      const amt = l.cr - l.dr;
      o.rev += amt;
      if (l.prod) o.prods.add(l.prod);
      if (l.prod && l.qty && unit[l.prod] != null) o.cost += (amt >= 0 ? 1 : -1) * Math.abs(l.qty) * unit[l.prod];
      else o.noQtyRev += amt;
    });
    const rows = Array.from(by.values()).map((o) => ({ partner: o.partner, rev: o.rev, cost: o.cost, gp: o.rev - o.cost, gm: o.rev ? (o.rev - o.cost) / o.rev : NaN, noQtyRev: o.noQtyRev, prods: Array.from(o.prods).sort() }))
      .filter((o) => Math.abs(o.rev) > 0.5).sort((a, b) => b.rev - a.rev);
    const tot = rows.reduce((s, o) => s + o.rev, 0), gpTot = rows.reduce((s, o) => s + o.gp, 0);
    const shares = rows.map((o) => Math.max(o.rev, 0) / (tot || 1));
    const hhi = shares.reduce((s, v) => s + v * v, 0);
    const whale = rows.slice().sort((a, b) => b.gm - a.gm), cum = [];
    let c = 0;
    whale.forEach((o) => { c += o.gp; cum.push({ partner: o.partner, cum: c, share: gpTot ? c / gpTot : NaN }); });
    const peak = cum.reduce((a, o) => (o.cum > a.cum ? o : a), { cum: -Infinity });
    return { rows: rows, total: tot, gp: gpTot, hhi: hhi, top: rows.slice(0, 5).reduce((s, o) => s + o.rev, 0) / (tot || 1), whale: cum, peak: peak };
  }

  /* ---------------------------------------------------------------- 6. 운전자본: 회전일과 채권 연령 */
  /* 회전일(연말 잔액 기준): 매출채권 ÷ 매출 × 365, 재고 ÷ 매출원가 × 365, 매입채무 ÷ 매출원가 × 365, 현금전환주기 = 앞 둘 − 매입채무.
     채권 연령: 매출채권 계정의 차변을 청구, 대변을 회수로 보고 거래처별 먼저 생긴 청구부터 지운다(FIFO).
     결산조정(외화환산 등)·결산 마감 행은 빼고, 지운 금액 × 경과일로 거래처·연도별 금액 가중 회수일을 낸다. */
  function workingCapital(lines, R, ent) {
    const rows = R.years.map((y) => {
      const I = R.IS[ent][y], L = R.BS[ent][y].line;
      const ar = L["매출채권"] || 0, inv = L["재고자산"] || 0, ap = L["매입채무"] || 0;
      const dso = I.rev ? ar / I.rev * 365 : NaN, dio = I.cogs ? inv / I.cogs * 365 : NaN, dpo = I.cogs ? ap / I.cogs * 365 : NaN;
      return { y: y, ar: ar, inv: inv, ap: ap, dso: dso, dio: dio, dpo: dpo, ccc: dso + dio - dpo };
    });
    const ents = ent === "합산" ? R.ents : [ent], open = new Map(), col = new Map(), aging = {};
    const BK = [30, 60, 90, 120];
    const ages = (asOf) => {
      const t = Date.parse(asOf), b = [0, 0, 0, 0, 0];
      open.forEach((q) => q.forEach((it) => { const d = (t - it.t) / 864e5, k = BK.findIndex((v) => d <= v); b[k < 0 ? 4 : k] += it.amt; }));
      return b;
    };
    const ar = lines.filter((l) => ents.indexOf(l.ent) >= 0 && l.k && l.k.line === "매출채권" && !isClosing(l) && l.typ !== "결산조정")
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (b.dr - b.cr) - (a.dr - a.cr)));
    let yr = ar.length ? ar[0].y : 0;
    ar.forEach((l) => {
      while (l.y > yr) { aging[yr] = ages(yr + "-12-31"); yr++; }
      const key = l.ent + "|" + (l.partner || "(없음)"), q = open.get(key) || open.set(key, []).get(key), t = Date.parse(l.date);
      if (l.dr > 0) q.push({ t: t, amt: l.dr });
      let rest = l.cr;
      while (rest > 0.5 && q.length) {
        const it = q[0], use = Math.min(it.amt, rest), days = (t - it.t) / 864e5;
        const ck = key + "|" + l.y, c = col.get(ck) || col.set(ck, { ent: l.ent, partner: l.partner || "(없음)", y: l.y, amt: 0, wd: 0 }).get(ck);
        c.amt += use; c.wd += use * days;
        it.amt -= use; rest -= use;
        if (it.amt <= 0.5) q.shift();
      }
    });
    if (ar.length) aging[yr] = ages(yr + "-12-31");
    const days = {};
    col.forEach((c) => { const k = c.ent + "|" + c.partner; (days[k] = days[k] || { ent: c.ent, partner: c.partner, by: {} }).by[c.y] = { amt: c.amt, days: c.wd / c.amt }; });
    const cust = Object.values(days).sort((a, b) => {
      const s = (o) => Object.values(o.by).reduce((t, v) => t + v.amt, 0);
      return s(b) - s(a);
    });
    /* 전년보다 금액 가중 회수일이 15일 넘게 늘어난 거래처(그해 회수액이 그 법인 회수액의 1% 이상) */
    const slow = [];
    cust.forEach((o) => R.years.forEach((y) => {
      const a = o.by[y - 1], b = o.by[y];
      if (a && b && b.days - a.days > 15) slow.push({ ent: o.ent, partner: o.partner, y: y, d0: a.days, d1: b.days, amt: b.amt });
    }));
    slow.sort((a, b) => b.amt * (b.d1 - b.d0) - a.amt * (a.d1 - a.d0));
    return { rows: rows, aging: aging, buckets: ["30일 이하", "31~60일", "61~90일", "91~120일", "120일 초과"], cust: cust, slow: slow };
  }

  /* ---------------------------------------------------------------- 전체 */
  function analyze(lines, master) {
    lines.forEach((l) => { l.k = classify(l.acct, l.name, master); });
    markClosing(lines);
    const ents = Array.from(new Set(lines.map((l) => l.ent))).sort();
    const years = Array.from(new Set(lines.filter((l) => l.typ !== "기초").map((l) => l.y))).sort();
    const q = quality(lines);
    const st = statements(lines, ents, years);
    const dp = {};
    ents.concat(["합산"]).forEach((e) => { dp[e] = dupont(st.IS[e], st.BS[e], years); });
    const cube = productCube(lines), pv = {};
    ents.forEach((e) => {
      pv[e] = [];
      for (let k = 1; k < years.length; k++) pv[e].push(Object.assign({ y0: years[k - 1], y1: years[k] }, pvm(cube[e] || {}, years[k - 1], years[k])));
    });
    const first = lines.reduce((a, l) => (l.date < a ? l.date : a), "9999"), last = lines.reduce((a, l) => (l.date > a ? l.date : a), "0000");
    return { ents: ents, years: years, period: [first, last], quality: q, IS: st.IS, BS: st.BS, CF: st.CF, cfDirect: st.cfDirect, dupont: dp, pvm: pv, cube: cube,
             hasQty: lines.some((l) => l.qty && l.prod), hasCf: !!st.cfDirect };
  }

  /* ---------------------------------------------------------------- 검산용 작은 예시 */
  function sample() {
    const L = [];
    let n = 0;
    const je = (ent, date, typ, rows) => { n++; rows.forEach((r) => L.push(Object.assign({ ent: ent, no: ent + n, date: date, y: +date.slice(0, 4), m: +date.slice(5, 7), d: +date.slice(8, 10), typ: typ, memo: "", name: "", dept: "", prod: "", partner: "", qty: 0, cf: "", ref: "" }, r))); };
    je("X", "2024-01-01", "기초", [{ acct: "10300", dr: 1000, cr: 0 }, { acct: "33100", dr: 0, cr: 1000 }]);
    const sale = (date, p, q, price, unit, cust) => {
      je("X", date, "매출", [{ acct: "10800", dr: q * price, cr: 0, partner: cust }, { acct: "40400", dr: 0, cr: q * price, prod: p, qty: q, partner: cust }]);
      je("X", date, "매출원가", [{ acct: "45500", dr: q * unit, cr: 0, prod: p, qty: q }, { acct: "10300", dr: 0, cr: q * unit, cf: "영업" }]);
      je("X", date, "수금", [{ acct: "10300", dr: q * price, cr: 0, cf: "영업", partner: cust }, { acct: "10800", dr: 0, cr: q * price, partner: cust }]);
    };
    sale("2024-03-05", "a", 10, 20, 12, "c1"); sale("2024-04-05", "b", 30, 10, 7, "c2");
    sale("2025-03-05", "a", 14, 21, 12.5, "c1"); sale("2025-04-07", "b", 26, 9, 6, "c2");
    je("X", "2024-06-10", "비용", [{ acct: "81100", dr: 50, cr: 0 }, { acct: "10300", dr: 0, cr: 50, cf: "영업" }]);
    je("X", "2025-06-10", "비용", [{ acct: "81100", dr: 55, cr: 0 }, { acct: "10300", dr: 0, cr: 55, cf: "영업" }]);
    je("X", "2024-12-31", "결산마감", [{ acct: "40400", dr: 500, cr: 0 }, { acct: "45500", dr: 0, cr: 330 }, { acct: "81100", dr: 0, cr: 50 }, { acct: "37500", dr: 0, cr: 120 }]);
    return L;
  }

  return { COLS: COLS, parseCsv: parseCsv, readJournal: readJournal, readAccounts: readAccounts, classify: classify, benford: benford, BENFORD: BENFORD,
           quality: quality, statements: statements, dupont: dupont, pvm: pvm, productCube: productCube, analyze: analyze, sample: sample,
           monthly: monthly, costBehavior: costBehavior, customers: customers, workingCapital: workingCapital,
           IS_ORDER: IS_ORDER, BS_ORDER: BS_ORDER, isHoliday: isHoliday };
});
