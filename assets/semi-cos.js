/* 반도체 기업 지도 화면(tools/semi-cos.html). 국내 숫자는 assets/data/semi-kr.js, 해외 기업 설명은 아래 COS(공개 자료·보도 기준) */
(function () {
  "use strict";
  const F = window.Fin, $ = F.$, el = F.el, D = window.SEMI_KR;

  /* [지역, 무리, 회사, 코드, 무엇을 파나, 이익을 좌우하는 것, 한국과의 연결] */
  const COS = [
    ["us", "AI 연산·네트워크", "엔비디아", "NVDA", "GPU·AI 가속기와 랙 단위 시스템, 데이터센터 네트워킹, CUDA 소프트웨어", "데이터센터 출하(매출 대부분), 차세대 제품 전환 속도", "HBM 최대 구매자(하이닉스·삼성·마이크론). 생산은 TSMC"],
    ["us", "AI 연산·네트워크", "브로드컴", "AVGO", "빅테크 맞춤형 AI칩(구글 TPU 등 공동 설계), 데이터센터 스위치칩, 인프라 소프트웨어", "맞춤형 칩 고객 수·물량. 2026 회계연도 AI 반도체 매출 지침 560억 달러", "HBM3E의 큰 구매처(구글 TPU용). 삼성 HBM의 엔비디아 밖 수요처"],
    ["us", "AI 연산·네트워크", "AMD", "AMD", "서버·PC CPU, AI GPU(Instinct), FPGA", "x86 서버 CPU 점유율(약 34.5%, 2Q26 Mercury), GPU 고객 확보", "HBM 고객, 생산은 TSMC"],
    ["us", "AI 연산·네트워크", "마벨", "MRVL", "맞춤형 AI칩(아마존 Trainium·MS Maia), 광통신 DSP, 스토리지 컨트롤러", "데이터센터 비중 79%(2027 회계연도 2분기), 맞춤형 칩 양산 시점", "브로드컴과 맞춤형 칩 수주 경쟁"],
    ["us", "모바일·통신", "퀄컴", "QCOM", "스마트폰 AP·모뎀(스냅드래곤), 특허 라이선스, PC·차량용 칩", "안드로이드 고급폰 출하, 애플 모뎀 자체 개발 진행", "삼성 갤럭시 AP 공급사, 삼성 파운드리·TSMC 고객"],
    ["us", "모바일·통신", "스카이웍스 · 코보", "SWKS · QRVO", "스마트폰 RF 프런트엔드(전파 송수신 칩)", "애플 등 대형 고객 의존, 스마트폰 출하", "–"],
    ["us", "아날로그·전력·차량", "텍사스인스트루먼트", "TXN", "아날로그·임베디드 칩. 자체 300mm 아날로그 팹", "산업·차량 수요, 공장 가동률. 고객이 수만 곳으로 분산", "국내에는 같은 시장의 대형 상장사가 드묾"],
    ["us", "아날로그·전력·차량", "아날로그디바이스", "ADI", "고성능 아날로그·혼성신호, 전력 칩", "산업·통신·차량 경기, 유통 재고", "–"],
    ["us", "아날로그·전력·차량", "마이크로칩", "MCHP", "마이크로컨트롤러(MCU)·아날로그", "유통 재고 조정에 민감. 재고일수", "–"],
    ["us", "아날로그·전력·차량", "NXP", "NXPI", "차량용 프로세서·MCU, NFC·보안 칩", "차량 생산 대수와 전장화", "LX세미콘이 차량용 MCU 진입 준비"],
    ["us", "아날로그·전력·차량", "온세미", "ON", "SiC 전력반도체, 차량용 이미지센서", "전기차·산업 전력 수요, SiC 가격", "DB하이텍(전력반도체 파운드리)과 같은 최종 시장"],
    ["us", "아날로그·전력·차량", "모놀리식파워", "MPWR", "전력관리 IC(AI 가속기 전원 모듈 포함)", "AI 서버 전원 물량, 고객 채택", "–"],
    ["us", "메모리", "마이크론", "MU", "D램·낸드·HBM. 미국 유일의 메모리 3강", "메모리 가격, HBM 점유율. 2026 회계연도 3분기 매출 414.6억 달러(전년 93억)", "하이닉스·삼성의 직접 경쟁자. HBM4 12단을 엔비디아 루빈용으로 출하"],
    ["us", "메모리", "샌디스크", "SNDK", "낸드·SSD(2025년 웨스턴디지털에서 분리). 키옥시아와 공장 공동 운영", "낸드 가격, 기업용 SSD", "삼성·하이닉스(솔리다임)와 낸드 경쟁"],
    ["us", "제조", "인텔", "INTC", "x86 CPU 설계·생산, 파운드리(18A, 14A는 2028 양산 목표)", "파운드리 외부 고객 확보. 2Q26 파운드리 영업손실 21억 달러", "삼성 파운드리와 2위 경쟁"],
    ["us", "제조", "글로벌파운드리스", "GFS", "성숙·특화 공정 파운드리(RF·전력·차량)", "가동률, 장기 공급계약", "DB하이텍과 비슷한 시장"],
    ["us", "장비", "어플라이드 머티어리얼즈", "AMAT", "최대 장비사: 증착·식각·이온주입·평탄화(CMP)·검사", "고객 설비투자, 중국 비중, 서비스 매출", "원익IPS·주성·유진테크 등 국내 증착 장비사의 경쟁자"],
    ["us", "장비", "램리서치", "LRCX", "식각·증착. 메모리 고객 비중이 큼", "낸드 적층·D램 투자, 부품 교체 수요", "식각 장비용 링·전극 같은 국내 부품의 최종 수요처"],
    ["us", "장비", "KLA", "KLAC", "검사·계측 1위", "공정 미세화와 수율 관리, 파운드리 투자", "넥스틴·파크시스템스가 일부 영역에서 경쟁"],
    ["us", "장비", "테라다인", "TER", "반도체 테스트 장비(ATE), 산업용 로봇", "AI 칩·HBM 테스트 물량", "어드밴테스트와 양강. 국내 소켓·핸들러가 함께 쓰임"],
    ["us", "소재·후공정·IP", "엔테그리스", "ENTG", "공정 소재·필터·웨이퍼 운반 용기", "웨이퍼 투입량(가동률)", "국내 소재사와 일부 품목 경쟁"],
    ["us", "소재·후공정·IP", "앰코", "AMKR", "후공정(패키징·테스트) 세계 2위권. 한국에 큰 공장", "첨단 패키징 비중, 가동률", "국내 최대급 후공정 사업장"],
    ["us", "소재·후공정·IP", "램버스", "RMBS", "메모리 인터페이스 칩(DDR5 RCD 등)·설계 자산", "서버 D램 세대 전환", "삼성·하이닉스 서버 모듈에 들어감"],
    ["us", "소재·후공정·IP", "시놉시스 · 케이던스", "SNPS · CDNS", "칩 설계 소프트웨어(EDA)·설계 자산(지수 밖)", "설계 프로젝트 수, 라이선스", "모든 팹리스·파운드리가 씀"],
    ["us", "소재·후공정·IP", "Arm", "ARM", "CPU 설계 자산(라이선스·로열티). 영국 본사, 미국 상장(지수 밖)", "스마트폰·서버 로열티 단가", "삼성 엑시노스 등 국내 칩 설계의 기반"],

    ["tw", "제조", "TSMC", "2330 · TSM", "세계 1위 파운드리. 첨단 공정과 CoWoS 첨단 패키징", "선단 공정 비중, 가동률, 설비투자. 월매출을 매달 공시", "삼성 파운드리의 경쟁자, HBM이 붙는 곳(CoWoS)"],
    ["tw", "제조", "UMC", "2303", "성숙 공정 파운드리", "가동률, 중국 업체와 가격 경쟁", "DB하이텍과 비슷한 시장"],
    ["tw", "제조", "뱅가드(VIS) · PSMC", "5347 · 6770", "8인치 중심 파운드리(VIS는 TSMC 관계사), 메모리·로직 파운드리(PSMC)", "가동률", "–"],
    ["tw", "설계", "미디어텍", "2454", "스마트폰 AP, TV·네트워크 칩, 빅테크 맞춤형 칩 협업(보도)", "중저가 스마트폰 출하, ASIC 수주", "퀄컴·삼성 엑시노스와 경쟁"],
    ["tw", "설계", "노바텍 · 리얼텍", "3034 · 2379", "디스플레이 구동칩(노바텍), 네트워크·오디오 칩(리얼텍)", "TV·스마트폰·PC 패널 출하", "노바텍은 LX세미콘의 직접 경쟁자"],
    ["tw", "설계", "에이스피드", "5274", "서버 관리칩(BMC). 서버 한 대에 하나씩", "서버 출하 대수 → AI 서버 수요의 선행 지표로 자주 인용", "–"],
    ["tw", "설계 서비스", "알칩 · GUC", "3661 · 3443", "빅테크 맞춤형 칩 설계 대행(GUC는 TSMC 관계사)", "프로젝트 수주와 양산 전환", "국내 디자인하우스(삼성 파운드리 협력사)와 같은 역할"],
    ["tw", "메모리", "난야 · 윈본드 · 매크로닉스", "2408 · 2344 · 2337", "범용 D램(난야), 특수 D램·NOR(윈본드), NOR·ROM(매크로닉스)", "범용 메모리 현물·계약가에 가장 민감", "범용 D램 가격의 온도계"],
    ["tw", "소재·부품", "글로벌웨이퍼스 · 유니마이크론", "6488 · 3037", "실리콘 웨이퍼(3위권), ABF 기판", "웨이퍼 투입량, AI 서버용 고층 기판", "SK실트론(비상장)·국내 기판사와 경쟁"],
    ["tw", "후공정", "ASE · PTI · KYEC", "3711 · 6239 · 2449", "후공정 세계 1위(ASE, SPIL 포함), 메모리 후공정(PTI), 테스트 전문(KYEC)", "첨단 패키징·AI 칩 테스트 비중", "하나마이크론과 같은 칸"],
    ["tw", "수요처(서버)", "콴타 · 위윈 · 폭스콘", "2382 · 6669 · 2317", "AI 서버 조립(ODM). 반도체 회사는 아니지만 리포트에 함께 나옴", "AI 서버 월매출", "HBM·서버 D램이 결국 들어가는 곳"],

    ["jp", "장비", "도쿄일렉트론", "8035", "코터·디벨로퍼(노광 앞뒤 공정, 사실상 독점), 식각·증착·세정", "고객 설비투자, 중국 비중", "국내 전공정 장비사의 경쟁자"],
    ["jp", "장비", "어드밴테스트", "6857", "반도체 테스트 장비(ATE) 1위", "AI 칩·HBM 테스트 물량", "국내 소켓(리노·ISC)·핸들러(테크윙)와 함께 쓰임"],
    ["jp", "장비", "레이저텍 · 디스코 · 스크린 · 고쿠사이", "6920 · 6146 · 7735 · 6525", "EUV 마스크 검사(레이저텍), 웨이퍼 절단·연삭(디스코, HBM 얇게 갈기), 세정(스크린), 배치형 증착(고쿠사이)", "세대 전환과 고객 투자", "이오테크닉스(레이저 절단)·유진테크(배치형 증착) 등과 같은 칸"],
    ["jp", "소재", "신에츠화학 · 섬코 · 도쿄오카", "4063 · 3436 · 4186", "실리콘 웨이퍼 1·2위(신에츠·섬코), 포토레지스트(도쿄오카)", "웨이퍼 투입량, 첨단 감광액", "동진쎄미켐(감광액)·SK실트론과 경쟁"],
    ["jp", "제조·메모리", "키옥시아 · 르네사스 · 소니", "285A · 6723 · 6758", "낸드(키옥시아, 2024년 상장), 차량용 MCU(르네사스), 이미지센서(소니)", "낸드 가격, 차량 생산, 스마트폰 카메라", "삼성·하이닉스 낸드와 경쟁(키옥시아)"],
    ["eu", "장비", "ASML", "ASML", "노광 장비. EUV는 독점", "EUV 출하 대수, 고NA EUV 전환, 중국 비중", "삼성·하이닉스 첨단 D램 투자의 병목"],
    ["eu", "장비", "ASM 인터내셔널 · BESI", "ASM · BESI", "ALD·에피 증착(ASMI), 하이브리드 본딩 등 후공정 장비(BESI)", "선단 로직 투자, 차세대 HBM 본딩 채택", "주성(ALD)·한미반도체(본딩)와 같은 칸"],
    ["eu", "제조(IDM)", "인피니언 · ST", "IFX · STM", "전력반도체 1위(인피니언), 차량·산업용 칩(ST)", "차량·산업 경기, SiC 투자", "DB하이텍과 최종 시장이 겹침"]
  ];
  const RNAME = { us: "미국 상장", tw: "대만", jp: "일본", eu: "유럽" };

  function drawCos() {
    const q = ($("co-q").value || "").trim().toLowerCase(), r = document.querySelector("#co-reg [aria-pressed='true']").dataset.r;
    const nameOnly = $("co-q").dataset.name === "1";
    const rows = COS.filter((c) => (r === "all" || c[0] === r) && (!q || (nameOnly ? c[2] : c.slice(1).join(" ")).toLowerCase().indexOf(q) >= 0));
    let h = "<thead><tr><th scope='col'>회사 · 코드</th><th scope='col'>무엇을 파나</th><th scope='col'>이익을 좌우하는 것</th><th scope='col'>한국과의 연결</th></tr></thead><tbody>", g = "";
    rows.forEach((c) => {
      const key = c[0] + c[1];
      if (key !== g) { g = key; h += "<tr class='grp'><th scope='rowgroup' colspan='4'>" + RNAME[c[0]] + " · " + c[1] + "</th></tr>"; }
      h += "<tr><th scope='row'>" + c[2] + "<small>" + c[3] + "</small></th><td>" + c[4] + "</td><td>" + c[5] + "</td><td>" + c[6] + "</td></tr>";
    });
    if (!rows.length) h += "<tr><td colspan='4'>찾는 회사가 없습니다. 국내 회사는 아래 국내 표에 있습니다.</td></tr>";
    $("co-tb").innerHTML = h + "</tbody>";
    $("co-n").textContent = rows.length + "개 행 · 전체 " + COS.length + "개 행";
  }
  (function () {
    const box = $("co-reg");
    [["all", "전체"], ["us", "미국"], ["tw", "대만"], ["jp", "일본"], ["eu", "유럽"]].forEach((x, i) => {
      const b = el("button", { type: "button", "data-r": x[0], "aria-pressed": i === 0 ? "true" : "false", text: x[1] });
      b.addEventListener("click", () => { box.querySelectorAll("button").forEach((y) => y.setAttribute("aria-pressed", y === b ? "true" : "false")); drawCos(); });
      box.appendChild(b);
    });
    $("co-q").addEventListener("input", () => { $("co-q").dataset.name = ""; drawCos(); });
  })();
  drawCos();

  /* ---------- 기술·분야 지도: 공정 흐름 순서의 칸 × 나라별 회사 ---------- */
  /* [칸, 설명, [[회사, 나라, 찾을 말]...]] 찾을 말이 없으면 회사 이름으로 찾는다 */
  const TECH = [
    ["설계 도구·설계 자산", "EDA 소프트웨어, CPU 설계 자산, 메모리 인터페이스", [["시놉시스·케이던스", "us", "시놉시스"], ["램버스", "us"], ["Arm", "eu"]]],
    ["연산·통신 칩(팹리스)", "GPU·AI 가속기, 모바일 AP, 네트워크·구동칩", [["엔비디아", "us"], ["AMD", "us"], ["브로드컴", "us"], ["마벨", "us"], ["퀄컴", "us"], ["미디어텍", "tw"], ["노바텍·리얼텍", "tw", "노바텍"], ["에이스피드", "tw"], ["LX세미콘", "kr"]]],
    ["설계 대행(ASIC)", "빅테크 맞춤형 칩", [["브로드컴", "us"], ["마벨", "us"], ["알칩·GUC", "tw", "알칩"], ["미디어텍", "tw"]]],
    ["아날로그·전력·차량", "전력관리·MCU·센서·SiC", [["TI", "us", "텍사스"], ["ADI", "us", "아날로그디바이스"], ["마이크로칩", "us"], ["NXP", "us"], ["온세미", "us"], ["모놀리식파워", "us"], ["인피니언·ST", "eu", "인피니언"], ["르네사스", "jp", "르네사스"], ["DB하이텍", "kr"]]],
    ["파운드리", "위탁 생산(첨단·성숙 공정)", [["TSMC", "tw"], ["UMC", "tw"], ["VIS·PSMC", "tw", "뱅가드"], ["인텔", "us"], ["글로벌파운드리스", "us"], ["삼성전자", "kr"], ["DB하이텍", "kr"]]],
    ["메모리", "D램·HBM·낸드", [["삼성전자", "kr"], ["SK하이닉스", "kr"], ["마이크론", "us"], ["샌디스크", "us"], ["난야·윈본드", "tw", "난야"], ["키옥시아", "jp", "키옥시아"]]],
    ["노광·마스크", "EUV 노광, 감광 공정, 마스크와 그 검사", [["ASML", "eu"], ["도쿄일렉트론", "jp"], ["레이저텍", "jp", "레이저텍"], ["에스앤에스텍", "kr"], ["에프에스티", "kr"]]],
    ["증착", "CVD·ALD·PECVD·에피", [["어플라이드", "us", "어플라이드"], ["램리서치", "us"], ["ASMI", "eu", "ASM 인터내셔널"], ["도쿄일렉트론", "jp"], ["고쿠사이", "jp", "고쿠사이"], ["원익IPS", "kr"], ["주성엔지니어링", "kr"], ["유진테크", "kr"], ["테스", "kr"]]],
    ["식각·세정·CMP·열처리", "식각, 세정, 평탄화(CMP), 어닐링", [["램리서치", "us"], ["어플라이드", "us", "어플라이드"], ["도쿄일렉트론", "jp"], ["스크린", "jp", "스크린"], ["테스", "kr"], ["HPSP", "kr"], ["케이씨텍", "kr"]]],
    ["계측·검사", "패턴·결함 검사, 원자현미경", [["KLA", "us"], ["레이저텍", "jp", "레이저텍"], ["파크시스템스", "kr"], ["넥스틴", "kr"]]],
    ["테스트", "테스트 장비·소켓·핸들러·테스트 하우스", [["테라다인", "us"], ["어드밴테스트", "jp"], ["KYEC", "tw", "KYEC"], ["리노공업", "kr"], ["ISC", "kr"], ["테크윙", "kr"], ["와이씨", "kr"]]],
    ["패키징·본딩·절단", "HBM 적층 본딩, 웨이퍼 절단·연삭, 후공정 위탁", [["한미반도체", "kr"], ["이오테크닉스", "kr"], ["하나마이크론", "kr"], ["BESI", "eu", "BESI"], ["디스코", "jp", "디스코"], ["ASE·PTI", "tw", "ASE"], ["앰코", "us"]]],
    ["소재·부품", "웨이퍼, 감광액, 공정 화학·전구체, 소모성 부품, 진공펌프·플라즈마 전원, 기판", [["신에츠·섬코", "jp", "신에츠"], ["도쿄오카", "jp", "도쿄오카"], ["글로벌웨이퍼스", "tw", "글로벌웨이퍼스"], ["엔테그리스", "us"], ["솔브레인", "kr"], ["동진쎄미켐", "kr"], ["한솔케미칼", "kr"], ["디엔에프", "kr"], ["티씨케이", "kr"], ["하나머티리얼즈", "kr"], ["엘오티베큠", "kr"], ["뉴파워프라즈마", "kr"]]]
  ];
  const REG = [["us", "미국", "--input"], ["tw", "대만", "--pos"], ["kr", "한국", "--accent"], ["jp", "일본", "--violet"], ["eu", "유럽", "--total"]];
  const REGN = {}; REG.forEach((r) => { REGN[r[0]] = r[1]; });
  /* 삼성전자가 지분을 가진 회사(2024 사업보고서 타법인출자 현황을 정리한 IB토마토 2025.4.9 기사) → 칩에 표시 */
  const SEC_STAKE = { "솔브레인": 1, "동진쎄미켐": 1, "에스앤에스텍": 1, "원익IPS": 1, "케이씨텍": 1, "엘오티베큠": 1, "뉴파워프라즈마": 1, "와이씨": 1, "디엔에프": 1, "에프에스티": 1 };
  let techReg = "all";
  function drawTech() {
    const host = $("tech-map"); if (!host) return;
    host.textContent = "";
    TECH.forEach((t) => {
      const card = el("div", { class: "tcard" }), cnt = {};
      t[2].forEach((c) => { cnt[c[1]] = (cnt[c[1]] || 0) + 1; });
      card.appendChild(el("b", { text: t[0] }));
      card.appendChild(el("span", { class: "td", text: t[1] }));
      const bar = el("div", { class: "tbar", role: "img", "aria-label": t[0] + " 나라별 회사 수: " + REG.filter((r) => cnt[r[0]]).map((r) => r[1] + " " + cnt[r[0]]).join(", ") });
      REG.forEach((r) => { if (cnt[r[0]]) { const seg = el("i", { title: r[1] + " " + cnt[r[0]] }); seg.style.flex = cnt[r[0]]; seg.style.background = "var(" + r[2] + ")"; if (techReg !== "all" && techReg !== r[0]) seg.style.opacity = 0.18; bar.appendChild(seg); } });
      card.appendChild(bar);
      const chips = el("div", { class: "tchips" });
      t[2].forEach((c) => {
        const on = techReg === "all" || techReg === c[1];
        const st = SEC_STAKE[c[0]] ? " · 삼성 지분" : "";
        const b = el("button", { type: "button", class: "tchip r-" + c[1] + (on ? "" : " dim") + (st ? " stake" : ""), "aria-label": c[0] + "(" + REGN[c[1]] + st + ") 설명으로 이동" }, [c[0], el("small", { text: REGN[c[1]] + st })]);
        b.addEventListener("click", () => goCo(c[0], c[1], c[2]));
        chips.appendChild(b);
      });
      card.appendChild(chips);
      host.appendChild(card);
    });
  }
  function goCo(name, reg, q) {
    if (reg === "kr") {
      const inKr = D && D.cos.some((x) => x.name === name);
      if (inKr && window.SEMI_FOCUS) { window.SEMI_FOCUS(name); return; }
      const row = document.querySelector("#stake-tb tr[data-co='" + name + "']");
      document.querySelectorAll("#stake-tb tr.on").forEach((r) => r.classList.remove("on"));
      if (row) { row.classList.add("on"); row.scrollIntoView({ behavior: "smooth", block: "center" }); }
      return;
    }
    $("co-q").value = q || name; $("co-q").dataset.name = "1";
    document.querySelectorAll("#co-reg button").forEach((y) => y.setAttribute("aria-pressed", y.dataset.r === "all" ? "true" : "false"));
    drawCos();
    $("s-global").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  (function () {
    const box = $("tech-reg"); if (!box) return;
    [["all", "전체"]].concat(REG.map((r) => [r[0], r[1]])).forEach((x, i) => {
      const b = el("button", { type: "button", "data-r": x[0], "aria-pressed": i === 0 ? "true" : "false", text: x[1] });
      b.addEventListener("click", () => { techReg = x[0]; box.querySelectorAll("button").forEach((y) => y.setAttribute("aria-pressed", y === b ? "true" : "false")); drawTech(); });
      box.appendChild(b);
    });
  })();
  drawTech();

  /* ---------- 국내 23곳 ---------- */
  if (!D) return;
  const SEG_ORDER = ["메모리·종합", "메모리", "파운드리", "팹리스", "전공정 장비", "계측·검사", "후공정 장비", "검사 부품", "공정 부품", "소재", "후공정(OSAT)"];
  const cos = D.cos.slice().sort((a, b) => SEG_ORDER.indexOf(a.seg) - SEG_ORDER.indexOf(b.seg) || b.rev25 - a.rev25);
  const m = (op, rev) => (op != null && rev ? op / rev : null);
  const pc = (v) => (v == null ? "–" : (v * 100).toFixed(1) + "%");
  const gr = (a, b) => (a != null && b ? a / b - 1 : null);
  const sg = (v) => (v == null ? "–" : (v >= 0 ? "+" : "") + (v * 100).toFixed(0) + "%");
  const eok = (v) => (v == null ? "–" : v >= 10000 ? F.num(v / 10000, v >= 100000 ? 0 : 1) + "조" : F.num(v, 0) + "억");
  let sortKey = "seg";

  function drawKr() {
    let list = cos.slice();
    if (sortKey === "opm") list.sort((a, b) => m(b.op25, b.rev25) - m(a.op25, a.rev25));
    if (sortKey === "g26") list.sort((a, b) => (gr(b.rev26, b.rev25) == null ? -9 : gr(b.rev26, b.rev25)) - (gr(a.rev26, a.rev25) == null ? -9 : gr(a.rev26, a.rev25)));
    let h = "<thead><tr><th scope='col'>회사</th><th scope='col'>구분</th><th scope='col'>무엇을 파나</th><th scope='col'>2025 매출</th><th scope='col'>매출 증가 2025</th><th scope='col'>영업이익률 2024 → 2025</th><th scope='col'>2026 컨센서스 매출 증가 · 이익률</th><th scope='col'>PER 2026</th></tr></thead><tbody>";
    list.forEach((c) => {
      h += "<tr><th scope='row'>" + c.name + "<small>" + c.code + "</small></th><td>" + c.seg + "</td><td class='l'>" + c.what + "</td><td class='n'>" + eok(c.rev25) + "</td><td class='n'>" + sg(gr(c.rev25, c.rev24)) + "</td><td class='n'>" + pc(m(c.op24, c.rev24)) + " → <b>" + pc(m(c.op25, c.rev25)) + "</b></td><td class='n'>" + (c.rev26 == null ? "–" : sg(gr(c.rev26, c.rev25)) + " · " + pc(m(c.op26, c.rev26))) + "</td><td class='n'>" + (c.per26 == null ? "–" : c.per26.toFixed(1) + "배") + "</td></tr>";
    });
    $("kr-tb").innerHTML = h + "</tbody>";
  }
  (function () {
    const box = $("kr-sort");
    [["seg", "구분순"], ["opm", "2025 이익률순"], ["g26", "2026 매출 증가순"]].forEach((x, i) => {
      const b = el("button", { type: "button", "aria-pressed": i === 0 ? "true" : "false", text: x[1] });
      b.addEventListener("click", () => { sortKey = x[0]; box.querySelectorAll("button").forEach((y) => y.setAttribute("aria-pressed", y === b ? "true" : "false")); drawKr(); });
      box.appendChild(b);
    });
  })();
  drawKr();

  /* 구분별 2025 영업이익률 막대 + 2026 컨센서스 점 */
  const GROUP = { "메모리·종합": "mem", "메모리": "mem", "파운드리": "fab", "팹리스": "fab", "전공정 장비": "eq", "계측·검사": "eq", "후공정 장비": "eq", "검사 부품": "pt", "공정 부품": "pt", "소재": "pt", "후공정(OSAT)": "os" };
  const GCOL = () => ({ mem: F.css("--accent"), fab: F.css("--mark-muted"), eq: F.css("--input"), pt: F.css("--pos"), os: F.css("--neg") });
  function drawOpm() {
    const list = cos.slice().sort((a, b) => m(b.op25, b.rev25) - m(a.op25, a.rev25)), rowH = 22, padT = 8, padB = 28;
    const H = padT + padB + rowH * list.length, fr = F.plotFrame($("c-opm"), H, "국내 23곳 2025 영업이익률과 2026 컨센서스"), svg = fr.svg, W = fr.W, narrow = W < 560;
    const padL = narrow ? 92 : 120, padR = 54, lo = -0.1, hi = 0.8, X = (v) => padL + (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * (W - padL - padR), col = GCOL(), tip = F.makeTip(fr.plot);
    [0, 0.2, 0.4, 0.6, 0.8].forEach((t) => { F.svgEl("line", { class: "grid", x1: X(t), x2: X(t), y1: padT, y2: H - padB }, svg); F.svgText(svg, X(t), H - 10, (t * 100) + "%", { "text-anchor": "middle" }); });
    list.forEach((c, i) => {
      const y = padT + i * rowH, v = m(c.op25, c.rev25), v2 = m(c.op26, c.rev26), x0 = X(0);
      F.svgText(svg, padL - 8, y + rowH / 2 + 4, c.name, { "text-anchor": "end", class: "lab" });
      F.svgEl("rect", { x: Math.min(x0, X(v)), y: y + 5, width: Math.max(1, Math.abs(X(v) - x0)), height: rowH - 10, rx: 2, fill: col[GROUP[c.seg]] }, svg);
      if (v2 != null) F.svgEl("circle", { cx: X(v2), cy: y + rowH / 2, r: 3.6, fill: "none", stroke: F.css("--ink"), "stroke-width": 1.5 }, svg);
      F.svgText(svg, Math.max(X(v), X(0), X(v2 == null ? v : v2)) + 7, y + rowH / 2 + 4, pc(v), { class: "val" });
      const hit = F.svgEl("rect", { class: "hit", x: 0, y: y, width: W, height: rowH }, svg);
      F.wireHit(hit, fr.plot, tip, () => ({ title: c.name + " · " + c.seg, rows: [["2025 영업이익률", pc(v), col[GROUP[c.seg]]], ["2024", pc(m(c.op24, c.rev24))], ["2026 컨센서스", v2 == null ? "없음" : pc(v2)], ["2025 매출", eok(c.rev25)]] }));
    });
  }
  drawOpm();
  F.onRedraw(drawOpm);

  /* ---------- 규모 × 수익성 산점도: 매출(로그) × 영업이익률, 원 크기 = 영업이익(로그) ---------- */
  const TH = { rev: 5000, opm: 0.2 };   /* 무리 기준: 매출 5,000억 원, 영업이익률 20% */
  const QN = [["big", "크고 잘 버는", "매출 5,000억 원 이상 · 이익률 20% 이상"], ["niche", "작지만 잘 버는(병목형)", "매출 5,000억 원 미만 · 이익률 20% 이상"], ["volume", "크지만 박한(물량형)", "매출 5,000억 원 이상 · 이익률 20% 미만"], ["small", "작고 박한", "매출 5,000억 원 미만 · 이익률 20% 미만"]];
  const quad = (rev, opm) => (opm >= TH.opm ? (rev >= TH.rev ? "big" : "niche") : (rev >= TH.rev ? "volume" : "small"));
  let scYear = "25", scFocus = null;
  const pt = (c) => { const r = scYear === "25" ? c.rev25 : c.rev26, o = scYear === "25" ? c.op25 : c.op26; return r == null ? null : { rev: r, op: o, opm: o / r }; };
  function drawScatter() {
    const host = $("c-sc"); if (!host) return;
    const H = 430, fr = F.plotFrame(host, H, "국내 23곳 매출과 영업이익률 산점도"), svg = fr.svg, W = fr.W, narrow = W < 560;
    const padL = 44, padR = narrow ? 12 : 24, padT = 16, padB = 36, col = GCOL(), tip = F.makeTip(fr.plot);
    const lx = (v) => Math.log10(v), x0 = lx(500), x1 = lx(1e7), y0 = -0.2, y1 = 0.85;
    const X = (v) => padL + (lx(Math.max(500, v)) - x0) / (x1 - x0) * (W - padL - padR), Y = (v) => padT + (y1 - Math.max(y0, Math.min(y1, v))) / (y1 - y0) * (H - padT - padB);
    const R = (op) => (op > 100 ? 4 + 3.2 * Math.log10(op / 100) : 3.5);
    [[1000, "1천억"], [1e4, "1조"], [1e5, "10조"], [1e6, "100조"], [1e7, "1,000조"]].forEach((t) => { F.svgEl("line", { class: "grid", x1: X(t[0]), x2: X(t[0]), y1: padT, y2: H - padB }, svg); F.svgText(svg, X(t[0]), H - padB + 16, t[1], { "text-anchor": "middle" }); });
    [-0.2, 0, 0.2, 0.4, 0.6, 0.8].forEach((t) => { F.svgEl("line", { class: "grid", x1: padL, x2: W - padR, y1: Y(t), y2: Y(t) }, svg); F.svgText(svg, padL - 6, Y(t) + 4, Math.round(t * 100) + "%", { "text-anchor": "end" }); });
    F.svgText(svg, W - padR, H - 4, "매출(로그 눈금) →", { "text-anchor": "end", class: "lab" });
    /* 무리 경계와 이름 */
    F.svgEl("line", { x1: X(TH.rev), x2: X(TH.rev), y1: padT, y2: H - padB, stroke: F.css("--ink-2"), "stroke-dasharray": "4 4", "stroke-width": 1 }, svg);
    F.svgEl("line", { x1: padL, x2: W - padR, y1: Y(TH.opm), y2: Y(TH.opm), stroke: F.css("--ink-2"), "stroke-dasharray": "4 4", "stroke-width": 1 }, svg);
    /* 무리 이름은 세로 점선 양옆 위·아래 끝에(점이 드문 곳) */
    const xv = X(TH.rev), ql = { big: [xv + 6, padT + 12, "start"], niche: [xv - 6, padT + 12, "end"], volume: [xv + 6, Y(y0) - 6, "start"], small: [xv - 6, Y(y0) - 6, "end"] }, qbox = [];
    QN.forEach((q) => { const w = q[1].length * 12; F.svgText(svg, ql[q[0]][0], ql[q[0]][1], q[1], { "text-anchor": ql[q[0]][2], class: "qlab" }); qbox.push({ x: ql[q[0]][2] === "end" ? ql[q[0]][0] - w : ql[q[0]][0], y: ql[q[0]][1] - 11, w: w, h: 14 }); });
    /* 원: 큰 것부터 그려 작은 원이 위에 오게 */
    const pts = cos.map((c) => ({ c: c, p: pt(c) })).filter((d) => d.p).sort((a, b) => b.p.op - a.p.op), boxes = [];
    pts.forEach((d) => {
      const cx = X(d.p.rev), cy = Y(d.p.opm), r = R(d.p.op), f = scFocus === d.c.name;
      F.svgEl("circle", { cx: cx, cy: cy, r: r, fill: col[GROUP[d.c.seg]], "fill-opacity": scFocus && !f ? 0.25 : 0.72, stroke: f ? F.css("--ink") : F.css("--surface"), "stroke-width": f ? 2.5 : 1 }, svg);
      d.cx = cx; d.cy = cy; d.r = r;
    });
    /* 이름표: 오른쪽 → 왼쪽 → 위 → 아래 순서로 겹치지 않는 자리를 찾고, 없으면 생략(마우스를 올리면 보임) */
    qbox.forEach((q) => boxes.push(q));
    const fw = 11.5, ov = (b, o) => b.x < o.x + o.w && b.x + b.w > o.x && b.y < o.y + o.h && b.y + b.h > o.y;
    pts.forEach((d) => { d.box = { x: d.cx - d.r, y: d.cy - d.r, w: 2 * d.r, h: 2 * d.r }; });
    pts.slice().sort((a, b) => (b.c.name === scFocus) - (a.c.name === scFocus) || b.p.op - a.p.op).forEach((d) => {
      const w = d.c.name.replace(/[A-Z0-9]/g, "").length * fw + d.c.name.replace(/[^A-Z0-9]/g, "").length * 7.5 + 2, h = 13;
      const hit = (b) => boxes.some((o) => ov(b, o)) || pts.some((o) => o !== d && ov(b, o.box)) || b.x < padL || b.x + b.w > W - padR || b.y < padT || b.y + b.h > H - padB;
      const cand = [[d.cx + d.r + 3, d.cy - h / 2, "start"], [d.cx - d.r - 3 - w, d.cy - h / 2, "start"], [d.cx - w / 2, d.cy - d.r - h - 1, "start"], [d.cx - w / 2, d.cy + d.r + 1, "start"]];
      for (let i = 0; i < cand.length; i++) { const b = { x: cand[i][0], y: cand[i][1], w: w, h: h }; if (!hit(b)) { boxes.push(b); F.svgText(svg, b.x, b.y + 10.5, d.c.name, { class: d.c.name === scFocus ? "lab on" : "lab" }); break; } }
    });
    pts.slice().reverse().forEach((d) => {
      const h = F.svgEl("circle", { class: "hit", cx: d.cx, cy: d.cy, r: Math.max(8, d.r) }, svg);
      F.wireHit(h, fr.plot, tip, () => ({ title: d.c.name + " · " + d.c.seg, rows: [[(scYear === "25" ? "2025" : "2026 컨센서스") + " 영업이익률", pc(d.p.opm), col[GROUP[d.c.seg]]], ["매출", eok(d.p.rev)], ["영업이익", eok(d.p.op)], ["무리", QN.find((q) => q[0] === quad(d.p.rev, d.p.opm))[1]]] }));
    });
    /* 무리별 명단 */
    const g = {}; QN.forEach((q) => { g[q[0]] = []; });
    cos.forEach((c) => { const p = pt(c); if (p) g[quad(p.rev, p.opm)].push(c.name); });
    const miss = cos.filter((c) => !pt(c)).map((c) => c.name);
    $("sc-groups").innerHTML = QN.map((q) => "<div><b>" + q[1] + " <span>" + g[q[0]].length + "곳</span></b><small>" + q[2] + "</small><p>" + (g[q[0]].join(", ") || "없음") + "</p></div>").join("")
      + (miss.length ? "<p class='muted sc-miss'>2026 컨센서스가 없어 빠진 회사: " + miss.join(", ") + "</p>" : "");
  }
  (function () {
    const box = $("sc-year"); if (!box) return;
    [["25", "2025 실적"], ["26", "2026 컨센서스"]].forEach((x, i) => {
      const b = el("button", { type: "button", "aria-pressed": i === 0 ? "true" : "false", text: x[1] });
      b.addEventListener("click", () => { scYear = x[0]; box.querySelectorAll("button").forEach((y) => y.setAttribute("aria-pressed", y === b ? "true" : "false")); drawScatter(); });
      box.appendChild(b);
    });
    const lg = $("sc-lgd");
    [["mem", "메모리"], ["fab", "파운드리·팹리스"], ["eq", "장비·계측"], ["pt", "부품·소재"], ["os", "후공정"]].forEach((x) => { const s2 = el("span"); const i2 = el("i"); i2.style.background = GCOL()[x[0]]; s2.appendChild(i2); s2.appendChild(document.createTextNode(x[1])); lg.appendChild(s2); });
  })();
  window.SEMI_FOCUS = function (name) { scFocus = scFocus === name ? null : name; drawScatter(); $("s-size").scrollIntoView({ behavior: "smooth", block: "start" }); };
  drawScatter();
  F.onRedraw(drawScatter);
})();
