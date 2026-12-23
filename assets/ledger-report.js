/* 전표 종합 분석 보고서 화면(tools/ledger-report.html). 계산은 assets/engines/ledger.js */
(function () {
  "use strict";
  const F = window.Fin, E = window.LedgerEngine, X = window.Expert, $ = (id) => document.getElementById(id);
  const DEFAULT = "../assets/data/nuri-group.zip";
  let R = null, srcName = "";

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const eok = (v) => F.money(v / 1e8, 1);                     // 억원
  const seok = (v) => (v < 0 ? "−" : "+") + Math.abs(v / 1e8).toLocaleString("ko-KR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }); // 문장 속 억원(부호)
  const cls = (v) => (v < 0 ? ' class="bad"' : "");
  const pct = (v, d) => (isFinite(v) ? (v * 100).toFixed(d == null ? 1 : d) + "%" : "–");

  /* ---------------------------------------------------- zip 읽기(브라우저 내장 압축 해제) */
  async function unzip(buf) {
    const dv = new DataView(buf), u8 = new Uint8Array(buf), td = new TextDecoder("utf-8");
    let e = u8.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error("zip 형식이 아닙니다.");
    const n = dv.getUint16(e + 10, true), out = {};
    let p = dv.getUint32(e + 16, true);
    for (let i = 0; i < n; i++) {
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
      const name = td.decode(u8.subarray(p + 46, p + 46 + nl));
      p += 46 + nl + xl + cl;
      const start = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), data = u8.subarray(start, start + csize);
      let raw;
      if (method === 0) raw = data;
      else if (method === 8) raw = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
      else continue;
      if (/\.(csv|txt)$/i.test(name)) out[name] = td.decode(raw);
    }
    return out;
  }

  /* 여러 CSV 가운데 전표와 계정과목 표를 머리글로 고른다 */
  function pick(files) {
    let journal = null, accounts = null, best = 0;
    Object.keys(files).forEach((name) => {
      const t = files[name], head = t.slice(0, 400);
      if (/계정코드/.test(head) && /표시 줄/.test(head) && /구분/.test(head)) accounts = t;
      else if (/차변|debit/i.test(head) && /대변|credit/i.test(head) && !/조정 구분/.test(head) && t.length > best) { journal = t; best = t.length; }
    });
    return { journal: journal, accounts: accounts };
  }

  function showErrors(list) {
    const ul = $("errs");
    ul.textContent = "";
    ul.hidden = !list.length;
    list.forEach((m) => ul.appendChild(F.el("li", { text: m })));
  }

  async function load(files, label) {
    $("status").textContent = "계산 중…";
    await new Promise((r) => setTimeout(r, 20));
    const pk = pick(files);
    if (!pk.journal) { showErrors(["전표 CSV를 찾지 못했습니다(차변·대변 열이 있는 파일)."]); $("status").textContent = ""; return; }
    const t0 = performance.now(), j = E.readJournal(pk.journal);
    if (!j.lines.length) { showErrors(j.errors); $("status").textContent = ""; return; }
    const master = pk.accounts ? E.readAccounts(pk.accounts) : null;
    try { R = E.analyze(j.lines, master); }
    catch (err) { showErrors(["전표를 분석하지 못했습니다: " + err.message]); $("status").textContent = ""; return; }
    srcName = label;
    showErrors(j.errors.concat(j.warnings));
    $("status").textContent = (j.lines.length).toLocaleString("ko-KR") + "행 · " + Math.round(performance.now() - t0) + "ms" + (master ? " · 계정과목 표 사용" : " · 계정 코드 범위로 분류");
    $("src-note").textContent = label;
    fillSelects();
    render();
  }

  async function loadDefault() {
    try {
      const res = await fetch(DEFAULT);
      const files = await unzip(await res.arrayBuffer());
      await load(files, "예시: 가상 누리그룹 2022~2026 전표 · 모든 수치는 가상");
    } catch (err) {
      showErrors(["예시 데이터를 불러오지 못했습니다(" + err.message + "). 내려받은 파일을 바로 열면 브라우저가 옆 파일 읽기를 막습니다. 아래 '넣을 수 있는 파일 형식'의 예시 zip을 '전표 파일'로 넣어 주세요."]);
      $("status").textContent = "";
    }
  }

  async function onFiles(list) {
    const files = {};
    for (const f of list) {
      if (/\.zip$/i.test(f.name)) Object.assign(files, await unzip(await f.arrayBuffer()));
      else files[f.name] = await f.text();
    }
    await load(files, "올린 파일: " + Array.from(list).map((f) => f.name).join(", ") + " · 브라우저 안에서만 계산");
  }

  function fillSelects() {
    const se = $("ent"), sy = $("yr"), keepE = se.value, keepY = sy.value;
    se.textContent = ""; sy.textContent = "";
    R.ents.forEach((e) => se.appendChild(F.el("option", { value: e, text: e })));
    if (R.ents.length > 1) se.appendChild(F.el("option", { value: "합산", text: "합산(단순 합계)" }));
    R.years.forEach((y) => sy.appendChild(F.el("option", { value: y, text: y + "년" })));
    se.value = R.ents.indexOf(keepE) >= 0 || (keepE === "합산" && R.ents.length > 1) ? keepE : R.ents[0];
    sy.value = R.years.indexOf(+keepY) >= 0 ? keepY : String(R.years[R.years.length - 1]);
  }

  /* ---------------------------------------------------- 그리기 */
  function table(id, head, rows) {
    $(id).innerHTML = "<thead><tr>" + head.map((h, i) => "<th" + (i === 0 ? ' style="text-align:left"' : "") + ">" + esc(h) + "</th>").join("") + "</tr></thead><tbody>" + rows.join("") + "</tbody>";
  }

  /* 마지막 해가 12월 전에 끝나면 부분 연도: 전년과 크기를 비교하지 않는다 */
  const partial = (y) => (y === R.years[R.years.length - 1] && R.period[1] < y + "-12-01" ? R.period[1].slice(5) : "");

  function renderKpis(ent, y) {
    const q = R.quality, I = R.IS[ent][y], B = R.BS[ent][y].tot, prev = R.IS[ent][y - 1];
    $("k-n").textContent = q.nEntries.toLocaleString("ko-KR");
    $("k-n-sub").textContent = q.nLines.toLocaleString("ko-KR") + "행 · " + R.period[0] + " ~ " + R.period[1];
    $("k-rev").textContent = eok(I.rev) + "억";
    $("k-rev-sub").textContent = partial(y) ? "부분 연도(" + partial(y) + "까지)" : prev ? "전년 대비 " + F.pctSigned(I.rev / prev.rev - 1, 1) : ent;
    $("k-op").textContent = eok(I.op) + "억";
    $("k-op-sub").textContent = "영업이익률 " + pct(I.op / I.rev);
    $("k-roe").textContent = pct(I.ni / B["자본총계"]);
    $("k-roe-sub").textContent = "순이익 " + eok(I.ni) + "억 ÷ 기말 자본";
  }

  function renderQuality() {
    const q = R.quality, bf = q.benford;
    const flags = [
      ["전표 차대 일치", q.nUnbalanced ? q.nUnbalanced + "건 불일치" : "모두 일치", "총 차변 " + eok(q.totalDr) + "억 = 대변 " + eok(q.totalCr) + "억", q.nUnbalanced > 0 || q.totalDr !== q.totalCr],
      ["벤포드 첫자리", bf ? bf.verdict : "–", bf ? "MAD " + bf.mad.toFixed(4) + " · " + bf.n.toLocaleString("ko-KR") + "행" : "", bf && bf.mad >= 0.012],
      ["중복 지급 의심", q.nDupes + "건", q.nDupes ? "가장 큰 건 " + eok(q.dupes[0].amt) + "억" : "없음", q.nDupes > 0],
      ["연말 선계상 → 연초 취소", q.reversed.length + "건", q.reversed.length ? eok(q.reversed[0].amt) + "억 (" + q.reversed[0].d0 + " → " + q.reversed[0].d1 + ")" : "없음", q.reversed.length > 0],
      ["100만원 단위 딱 떨어지는 금액", pct(q.roundShare), "100만원 이상 거래 행 가운데", q.roundShare > 0.3]
    ];
    $("q-flags").innerHTML = flags.map((f) => '<div class="' + (f[3] ? "warn" : "") + '"><span class="l">' + esc(f[0]) + '</span><span class="v">' + esc(f[1]) + '</span><span class="s">' + esc(f[2]) + "</span></div>").join("");
    /* 벤포드 그림 */
    if (bf) {
      X.bars($("c-benford"), bf.share.map((s, i) => [String(i + 1) + " (기대 " + (bf.exp[i] * 100).toFixed(1) + "%)", (s - bf.exp[i]) * 100]), { f: (v) => (v >= 0 ? "+" : "") + v.toFixed(2), label: "벤포드 첫자리 편차" });
      $("q-bf").textContent = "카이제곱 " + bf.x2.toFixed(1) + " (자유도 8, " + (bf.p < 0.001 ? "p < 0.001" : "p = " + bf.p.toFixed(3)) + "). 표본이 " + bf.n.toLocaleString("ko-KR") + "행으로 커서 p값보다 MAD 기준으로 읽습니다.";
    }
    table("t-hol", ["전표 유형", "전표", "휴일 전표", "비중", "휴일 금액(억)"], q.holiday.filter((h) => h.n).slice(0, 12).map((h) =>
      "<tr><th>" + esc(h.typ) + "</th><td>" + h.n.toLocaleString("ko-KR") + "</td><td>" + h.hol.toLocaleString("ko-KR") + "</td><td>" + pct(h.hol / h.n) + "</td><td>" + eok(h.holAmt) + "</td></tr>"));
    table("t-dup", ["법인", "거래처", "계정", "금액(억)", "첫 전표", "두 번째 전표", "간격"], q.dupes.length ? q.dupes.slice(0, 10).map((d) =>
      "<tr><th>" + esc(d.ent) + '</th><td class="txt">' + esc(d.partner) + '</td><td class="txt">' + esc(d.name || d.acct) + "</td><td>" + eok(d.amt) + "</td><td>" + esc(d.d0) + " " + esc(d.no0) + "</td><td>" + esc(d.d1) + " " + esc(d.no1) + "</td><td>" + d.gap + "일</td></tr>") : ['<tr><td class="txt" colspan="7">해당 없음</td></tr>']);
    table("t-ye", ["법인", "일자", "유형", "적요", "전표 총액(억, 부가세 포함)", "비고"], q.yearEnd.length ? q.yearEnd.slice(0, 12).map((e) => {
      const rev = q.reversed.find((r) => r.ent === e.ent && (r.d0 === e.date || r.d1 === e.date));
      return "<tr><th>" + esc(e.ent) + "</th><td>" + esc(e.date) + '</td><td class="txt">' + esc(e.typ) + '</td><td class="txt">' + esc(e.memo) + "</td><td>" + eok(e.dr) + '</td><td class="txt">' + (rev ? "연말 계상 후 연초 같은 참조번호로 취소" : "") + "</td></tr>";
    }) : ['<tr><td class="txt" colspan="6">해당 없음</td></tr>']);
    const s = [];
    s.push("전표 " + q.nEntries.toLocaleString("ko-KR") + "건(" + q.nLines.toLocaleString("ko-KR") + "행)" + (q.nUnbalanced ? "에서 차대가 맞지 않는 전표가 " + q.nUnbalanced + "건 있습니다." : "은 모두 차변과 대변이 같습니다."));
    if (bf) s.push("거래 금액의 첫자리 분포는 벤포드 법칙과 '" + bf.verdict + "' 수준(MAD " + bf.mad.toFixed(4) + ")입니다.");
    if (q.nDupes) { const d = q.dupes[0]; s.push(d.ent + "의 " + d.partner + " " + (d.name || d.acct) + " " + eok(d.amt) + "억원이 " + d.d0 + "와 " + d.d1 + "에 두 번 계상되어 중복 지급 여부를 확인할 대상입니다."); }
    q.reversed.forEach((r) => s.push(r.ent + "의 " + r.d0 + " 매출 " + eok(r.amt) + "억원(" + r.memo + ")이 " + r.d1 + "에 같은 참조번호로 취소되어, 연말 기간 귀속(컷오프) 오류로 그해 매출이 부풀었을 가능성이 있습니다."));
    $("q-memo").textContent = s.join(" ");
  }

  function renderFs(ent, y) {
    const ys = R.years, IS = R.IS[ent], BS = R.BS[ent], CF = R.CF[ent];
    $("s2-hint").textContent = ent === "합산" ? "법인 단순 합계(계열사 거래 미제거)" : ent;
    const rows = E.IS_ORDER.map((r) => {
      const key = ["gp", "op", "pbt", "ni"].indexOf(r[0]) >= 0;
      return "<tr" + (key ? ' class="key"' : "") + "><th>" + r[1] + "</th>" + ys.map((yy) => "<td" + cls(IS[yy][r[0]]) + ">" + eok(IS[yy][r[0]]) + "</td>").join("") + "</tr>";
    });
    rows.push("<tr><th>영업이익률</th>" + ys.map((yy) => "<td>" + pct(IS[yy].op / IS[yy].rev) + "</td>").join("") + "</tr>");
    table("t-is", ["항목"].concat(ys.map((x) => x + "")), rows);
    const bsRows = [];
    E.BS_ORDER.forEach((s) => {
      bsRows.push('<tr class="key"><th>' + s[0] + "</th>" + ys.map((yy) => "<td>" + eok(BS[yy].tot[s[0]]) + "</td>").join("") + "</tr>");
      s[1].forEach((n) => { if (ys.some((yy) => BS[yy].line[n])) bsRows.push('<tr><th style="padding-left:18px">' + n + "</th>" + ys.map((yy) => "<td>" + eok(BS[yy].line[n] || 0) + "</td>").join("") + "</tr>"); });
    });
    ["자산총계", "부채총계"].forEach((k) => bsRows.push('<tr class="key"><th>' + k + "</th>" + ys.map((yy) => "<td>" + eok(BS[yy].tot[k]) + "</td>").join("") + "</tr>"));
    bsRows.push("<tr><th>자산 − 부채 − 자본</th>" + ys.map((yy) => { const d = BS[yy].tot["자산총계"] - BS[yy].tot["부채총계"] - BS[yy].tot["자본총계"]; return "<td" + (d ? ' class="bad"' : ' class="ok"') + ">" + (d ? eok(d) : "0") + "</td>"; }).join("") + "</tr>");
    table("t-bs", ["항목"].concat(ys.map((x) => x + "")), bsRows);
    const cfRows = [];
    ["영업", "투자", "재무"].forEach((k) => {
      cfRows.push("<tr><th>" + k + " (간접법)</th>" + ys.map((yy) => "<td" + cls(CF[yy].cat[k]) + ">" + eok(CF[yy].cat[k]) + "</td>").join("") + "</tr>");
      if (R.cfDirect) cfRows.push('<tr><th style="padding-left:18px">직접법 − 간접법</th>' + ys.map((yy) => { const d = R.cfDirect[ent][yy][k] - CF[yy].cat[k]; return "<td" + (d ? ' class="bad"' : ' class="ok"') + ">" + (d ? eok(d) : "0") + "</td>"; }).join("") + "</tr>");
    });
    cfRows.push('<tr class="key"><th>현금 증감</th>' + ys.map((yy) => "<td>" + eok(CF[yy].cash1 - CF[yy].cash0) + "</td>").join("") + "</tr>");
    cfRows.push("<tr><th>기말 현금</th>" + ys.map((yy) => "<td>" + eok(CF[yy].cash1) + "</td>").join("") + "</tr>");
    table("t-cf", ["구분"].concat(ys.map((x) => x + "")), cfRows);
    /* 듀폰 */
    const dp = R.dupont[ent];
    table("t-dp", ["연도", "ROE", "순이익률", "자산회전율", "레버리지"], dp.rows.map((r) => "<tr><th>" + r.y + "</th><td" + cls(r.roe) + ">" + pct(r.roe) + "</td><td" + cls(r.f[0]) + ">" + pct(r.f[0]) + "</td><td>" + r.f[1].toFixed(2) + "회</td><td>" + r.f[2].toFixed(2) + "배</td></tr>"));
    const st = dp.steps.find((s) => s.y1 === y) || dp.steps[dp.steps.length - 1];
    if (st && st.dln) {
      X.bars($("c-dp"), [["순이익률", st.dln[0]], ["자산회전율", st.dln[1]], ["레버리지", st.dln[2]], ["합 = Δln ROE", st.total]], { f: (v) => (v >= 0 ? "+" : "") + v.toFixed(3), label: "ROE 로그 분해" });
      $("dp-note").textContent = st.y0 + " → " + st.y1 + ": ROE가 " + pct(Math.exp(st.total) - 1, 0) + " 변했고(로그 " + st.total.toFixed(3) + "), 가장 큰 몫은 " + ["순이익률", "자산회전율", "레버리지"][[0, 1, 2].sort((a, b) => Math.abs(st.dln[b]) - Math.abs(st.dln[a]))[0]] + "입니다.";
    } else {
      $("c-dp").querySelector(".plot-host").textContent = "";
      $("dp-note").textContent = st ? st.y0 + " → " + st.y1 + ": " + st.note : "";
    }
    /* 해석 */
    const s = [], I = IS[y], P = IS[y - 1];
    if (partial(y)) s.push(y + "년 전표는 " + partial(y) + "까지만 있어 연간 숫자가 아닙니다. 전년과의 크기 비교와 ROE는 참고만 합니다.");
    else if (P) {
      s.push(y + "년 " + (ent === "합산" ? "법인 합산" : ent) + " 매출은 " + eok(I.rev) + "억원으로 전년보다 " + F.pct(Math.abs(I.rev / P.rev - 1), 1) + (I.rev >= P.rev ? " 늘었고" : " 줄었고") + ", 영업이익률은 " + pct(P.op / P.rev) + "에서 " + pct(I.op / I.rev) + "로 " + (I.op / I.rev >= P.op / P.rev ? "올랐습니다." : "내렸습니다."));
    }
    const B = BS[y].tot;
    s.push("연말 부채비율은 " + pct(B["부채총계"] / B["자본총계"], 0) + ", 영업현금흐름은 " + eok(CF[y].cat["영업"]) + "억원으로 순이익의 " + (I.ni > 0 ? (CF[y].cat["영업"] / I.ni).toFixed(1) + "배" : "–") + "입니다.");
    if (R.cfDirect) {
      const diff = ["영업", "투자", "재무"].some((k) => R.cfDirect[ent][y][k] !== CF[y].cat[k]);
      s.push(diff ? "직접법과 간접법이 구분별로 다릅니다. 설비 미지급금처럼 계정 분류(영업·투자)가 전표의 현금 표시와 다른 계정이 있는지 계정과목 표를 확인하세요." : "전표의 현금 표시로 만든 직접법과 재무상태표 증감으로 만든 간접법이 영업·투자·재무 모두 원 단위까지 같습니다.");
    }
    $("fs-memo").textContent = s.join(" ");
  }

  function renderPvm(ent, y) {
    if (ent === "합산" || !R.hasQty) {
      $("s3-hint").textContent = ent === "합산" ? "법인을 하나 고르면 보입니다" : "제품·수량 열이 없어 계산하지 않음";
      $("c-pv").querySelector(".plot-host").textContent = ""; $("t-pv").innerHTML = ""; $("pv-memo").textContent = "";
      return;
    }
    const p = (R.pvm[ent] || []).find((x) => x.y1 === y);
    if (!p) { $("s3-hint").textContent = "첫해는 전년이 없어 계산하지 않음"; $("c-pv").querySelector(".plot-host").textContent = ""; $("t-pv").innerHTML = ""; $("pv-memo").textContent = ""; return; }
    $("s3-hint").textContent = ent + " · " + p.y0 + " → " + p.y1;
    const items = [["물량", p.vol], ["믹스", p.mix], ["가격", p.price], ["원가", p.cost]];
    if (p.newLost) items.push(["신규·단종", p.newLost]);
    if (p.noQty) items.push(["수량 없는 매출·조정", p.noQty]);
    items.push(["매출총이익 변화", p.total]);
    X.bars($("c-pv"), items.map((it) => [it[0], it[1] / 1e8]), { f: (v) => (v >= 0 ? "+" : "") + v.toFixed(1), label: "매출총이익 차이 분해(억원)" });
    const nm = {};
    table("t-pv", ["제품", "수량 " + p.y0, "수량 " + p.y1, "단가 변화", "단위원가 변화", "가격 효과(억)", "원가 효과(억)"], p.rows.map((r) =>
      "<tr><th>" + esc(r.p) + "</th><td>" + Math.round(r.q0).toLocaleString("ko-KR") + "</td><td>" + Math.round(r.q1).toLocaleString("ko-KR") + "</td><td" + cls(r.p1 - r.p0) + ">" + F.pctSigned(r.p1 / r.p0 - 1, 1) + "</td><td" + (r.c1 > r.c0 ? ' class="bad"' : "") + ">" + F.pctSigned(r.c1 / r.c0 - 1, 1) + "</td><td" + cls(r.price) + ">" + eok(r.price) + "</td><td" + cls(r.cost) + ">" + eok(r.cost) + "</td></tr>"));
    const big = items.slice(0, -1).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
    const worst = p.rows.slice().sort((a, b) => a.cost - b.cost)[0];
    $("pv-memo").textContent = p.y1 + "년 매출총이익은 " + eok(p.gp0) + "억원에서 " + eok(p.gp1) + "억원으로 " + eok(p.total) + "억원 변했고, 가장 큰 요인은 " + big[0] + "(" + seok(big[1]) + "억원)입니다." +
      (worst && worst.cost < 0 ? " 단위원가가 가장 많이 오른 제품은 " + worst.p + "(" + F.pctSigned(worst.c1 / worst.c0 - 1, 1) + ", 원가 효과 " + seok(worst.cost) + "억원)입니다." : "") +
      (Math.abs(p.noQty) > 0.05 * Math.abs(p.total) ? " 수량 없이 제품에 붙은 매출 행(취소·선계상·할인 등)이 " + seok(p.noQty) + "억원 움직였습니다. 이 몫은 단가 계산에서 빼 두었으니 해당 전표를 따로 확인합니다." : "") +
      " " + (items.length - 1) + "개 효과를 더하면 매출총이익 변화와 같습니다(차이 " + eok(p.resid) + ").";
  }

  function render() {
    if (!R) return;
    const ent = $("ent").value, y = +$("yr").value;
    try {
      renderKpis(ent, y);
      renderQuality();
      renderFs(ent, y);
      renderPvm(ent, y);
    } catch (err) {
      showErrors(["보고서를 그리다 멈췄습니다(" + err.message + "). 열 이름과 금액 형식을 확인해 주세요."]);
      if (window.console) console.error(err);
    }
  }

  $("ent").addEventListener("change", render);
  $("yr").addEventListener("change", render);
  $("file").addEventListener("change", (ev) => { if (ev.target.files.length) onFiles(ev.target.files); });
  $("reset").addEventListener("click", () => { $("file").value = ""; loadDefault(); });
  if (F.onRedraw) F.onRedraw(render);
  loadDefault();
})();
