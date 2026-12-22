/* 화면의 SQL을 브라우저에서 실행한다. 엔진의 DATA 표를 SQLite(sql.js, assets/vendor)에 넣고 SQL을 차례로 돌린 뒤
   결과를 표로 보여 주고 계산 엔진의 expected()와 맞춰 본다. 첫 실행 때만 sql.js(약 1MB)를 불러온다.
   쓰는 법: <details class="sqlq" data-q="q1"><summary>…</summary><pre class="sqltext"></pre><div class="sqlbar"></div><div class="sqlout"></div></details>
            SqlRun.mount(window.CoClose)  — 같은 SQL을 scripts/check-sql.py가 DuckDB·SQLite로 검산한다 */
(function (root) {
  "use strict";
  let SQLP = null;
  function loadSqlJs() {
    if (SQLP) return SQLP;
    SQLP = new Promise((res, rej) => {
      if (root.initSqlJs) return res(root.initSqlJs());
      const s = document.createElement("script");
      s.src = (document.querySelector('script[src$="sqlrun.js"]').getAttribute("src") || "").replace(/sqlrun\.js$/, "vendor/sql-wasm-inline.js");
      s.onload = () => root.initSqlJs().then(res, rej);
      s.onerror = () => rej(new Error("sql.js를 불러오지 못했습니다"));
      document.head.appendChild(s);
    });
    return SQLP;
  }
  const q = (v) => v === null || v === undefined ? "NULL" : typeof v === "number" ? String(v) : "'" + String(v).replace(/'/g, "''") + "'";
  function load(db, name, rows) {
    const cols = Object.keys(rows[0]);
    db.run("CREATE TABLE " + name + " (" + cols.map((c) => '"' + c + '" ' + (typeof rows[0][c] === "number" ? "REAL" : "TEXT")).join(", ") + ")");
    db.run("INSERT INTO " + name + " VALUES " + rows.map((r) => "(" + cols.map((c) => q(r[c])).join(", ") + ")").join(", "));
  }
  const near = (a, b) => typeof b === "number" ? typeof a === "number" && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)) : a === b;
  const fmt = (v) => typeof v === "number" ? (Math.abs(v) >= 100 || Number.isInteger(v) ? v.toLocaleString("ko-KR", { maximumFractionDigits: 1 }) : v.toLocaleString("ko-KR", { maximumFractionDigits: 4 })) : v;

  function mount(E) {
    const boxes = Array.from(document.querySelectorAll("details.sqlq"));
    const byId = {}; E.SQL.forEach((x) => { byId[x.id] = x; });
    let results = null;
    async function runAll() {
      if (results) return results;
      const SQL = await loadSqlJs(), db = new SQL.Database(), exp = E.expected(), t0 = performance.now();
      Object.keys(E.DATA).forEach((k) => load(db, k, E.DATA[k]));
      results = {};
      E.SQL.forEach((x) => {
        const r = db.exec(x.sql)[0] || { columns: [], values: [] };
        const rows = r.values.map((v) => { const o = {}; r.columns.forEach((c, i) => { o[c] = v[i]; }); return o; });
        const e = exp[x.id], ok = rows.length === e.length && rows.every((g, i) => Object.keys(e[i]).every((k) => near(g[k], e[i][k])));
        results[x.id] = { cols: r.columns, rows: rows, ok: ok };
        if (E.SAVE_AS && E.SAVE_AS[x.id]) load(db, E.SAVE_AS[x.id], rows);
      });
      results._ms = performance.now() - t0;
      db.close();
      return results;
    }
    boxes.forEach((box) => {
      const x = byId[box.dataset.q]; if (!x) return;
      box.querySelector(".sqltext").textContent = x.sql;
      const bar = box.querySelector(".sqlbar"), out = box.querySelector(".sqlout");
      const run = document.createElement("button"); run.type = "button"; run.className = "btn sqlbtn"; run.textContent = "브라우저에서 실행(SQLite)";
      const copy = document.createElement("button"); copy.type = "button"; copy.className = "btn sqlbtn"; copy.textContent = "SQL 복사";
      const note = document.createElement("span"); note.className = "sqlnote"; note.setAttribute("aria-live", "polite");
      bar.append(run, copy, note);
      copy.addEventListener("click", () => { if (navigator.clipboard) navigator.clipboard.writeText(x.sql).then(() => { note.textContent = "복사했습니다"; }); });
      run.addEventListener("click", async () => {
        run.disabled = true; note.textContent = results ? "" : "SQLite를 불러오는 중…";
        try {
          const R = await runAll(), r = R[x.id];
          const tb = document.createElement("table"); tb.className = "mt sqlres";
          tb.innerHTML = "<thead><tr>" + r.cols.map((c) => "<th>" + c + "</th>").join("") + "</tr></thead><tbody>" +
            r.rows.map((row) => "<tr>" + r.cols.map((c) => "<td>" + fmt(row[c]) + "</td>").join("") + "</tr>").join("") + "</tbody>";
          out.replaceChildren(Object.assign(document.createElement("div"), { className: "scroll" }));
          out.firstChild.appendChild(tb);
          note.innerHTML = (r.ok ? '<b class="okv">✓ 계산 엔진과 같음</b>' : '<b class="bad">✕ 계산 엔진과 다름</b>') + " · " + r.rows.length + "행 · 전체 " + E.SQL.length + "개 질의 " + Math.round(R._ms) + "ms";
          box.dataset.ok = r.ok ? "1" : "0";
        } catch (err) { note.textContent = "실행하지 못했습니다: " + (err && err.message || err); }
        run.disabled = false;
      });
    });
  }
  root.SqlRun = { mount: mount };
})(typeof self !== "undefined" ? self : this);
