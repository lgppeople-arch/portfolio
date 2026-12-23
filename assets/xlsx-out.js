/* 엑셀로 받기: 누를 때 한 번만 write-excel-file(assets/vendor, MIT)을 불러와 브라우저 안에서 파일을 만든다. 입력값은 밖으로 나가지 않는다.
   쓰는 법: XlsxOut.wire(버튼, 상태 글자를 쓸 요소, () => ({ name: "파일.xlsx", sheets: [...] }) 또는 { error: "안내 문구" }) */
(function (root) {
  "use strict";
  const SRC = document.currentScript.src.replace(/xlsx-out\.js.*$/, "vendor/write-excel-file.min.js");
  let lib = null;
  function load() {
    if (!lib) {
      lib = new Promise((res, rej) => {
        const s = document.createElement("script");
        s.src = SRC; s.onload = () => res(root.writeXlsxFile);
        s.onerror = () => { lib = null; s.remove(); rej(new Error("load")); };
        document.head.appendChild(s);
      });
    }
    return lib;
  }
  function wire(btn, out, make) {
    btn.addEventListener("click", async () => {
      const job = make();
      if (job.error) { out.textContent = job.error; return; }
      btn.disabled = true; out.textContent = "엑셀 파일을 만드는 중입니다.";
      try {
        const write = await load();
        await write(job.sheets, { fontFamily: "맑은 고딕", fontSize: 10 }).toFile(job.name);
        out.textContent = "내려받았습니다. 파란 숫자를 바꾸면 엑셀에서 다시 계산됩니다.";
      } catch (e) {
        out.textContent = "엑셀 파일을 만들지 못했습니다. 새로 고친 뒤 다시 눌러 주세요.";
      }
      btn.disabled = false;
    });
  }
  root.XlsxOut = { wire: wire };
})(window);
