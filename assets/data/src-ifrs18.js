/* IFRS 18 리포트(tools/ifrs18.html)의 출처. k 종류, n 자료, w 위치, u 원문 주소, f 이 글에서 쓴 곳, h 확인한 방법. 2026-12-30 확인 */
(function (root, S) { if (typeof module === "object" && module.exports) module.exports = S; else root.SRC = S; })(typeof self !== "undefined" ? self : this, {
  fsc: { k: "당국 발표, 2025", n: "금융위원회 K-IFRS 1118호 도입 발표", w: "2025년 12월", u: "https://fsc.go.kr/no010101/85886", f: "적용 시기, 종전 영업손익을 주석에 함께 적는 제도, 2년의 계도 기간", h: "보도자료 원문" },
  fss: { k: "보도, 2026", n: "머니투데이, 금융감독원·회계기준원 안내", w: "2026년 12월 22일", u: "https://www.mt.co.kr/stock/2026/12/22/2026122211325164250", f: "2027년 1분기 보고서부터 조정 주석을 넣어야 한다는 안내", h: "기사 원문(안내문 원문은 보지 못함)" },
  std: { k: "기준서", n: "K-IFRS 제1118호", w: "문단 47~73, 부록 B32~B76", u: "https://accountingwiki.co.kr/standards/1118", f: "다섯 범주, 특정 주된 사업활동, 리스 이자, 구별하지 못할 때의 처리, 영업이익 밖에서 새로 만든 지표의 공시", h: "기준서를 옮겨 실은 비공식 사이트에서 문단별로 읽음" },
  ifx: { k: "해석위원회 결정, 2026", n: "IFRS 해석위원회, 연결실체 안 채권·채무의 외환차이", w: "2026년 4월", u: "https://www.ifrs.org/content/dam/ifrs/supporting-implementation/agenda-decisions/2026/classification-of-fx-diff-from-intragroup-monetary-liability-or-asset-apr-26.pdf", f: "본사와 해외 법인 사이 채권의 환율 손익을 어느 칸에 넣는지", h: "원문" },
  ils: { k: "해석위원회 결정, 2026", n: "IFRS 해석위원회, 제조업자 리스제공자의 주된 사업활동", w: "2026년 12월", u: "https://www.ifrs.org/content/dam/ifrs/supporting-implementation/agenda-decisions/2026/assessment-smba-manufacturer-lessor-ifrs-18.pdf", f: "물건을 만들어 빌려주는 회사가 금융을 주된 사업으로 하는지 판단하는 기준", h: "원문" },
  ifi: { k: "해석위원회 결정, 2026", n: "IFRS 해석위원회, 고객 금융제공 회사의 수익·비용 분류", w: "2026년 12월", u: "https://www.ifrs.org/content/dam/ifrs/supporting-implementation/agenda-decisions/2026/classification-income-expenses-mba-providing-financing-ifrs-18.pdf", f: "조달 이자를 영업과 재무 중 어디에 넣는지", h: "원문" },
  q3: { k: "공시, 2026", n: "코웨이 2026년 3분기 분기보고서", w: "연결 주석 2.2·28·29번, 별도 주석", u: "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20261113000636", f: "2025·2026년 3분기와 1~9월의 기타손익 항목, 이자비용, 해외 법인에서 받을 돈, 새 기준서에 관한 회사의 설명", h: "원문" },
  y25: { k: "공시, 2026", n: "코웨이 2025년 사업보고서", w: "연결 주석 39번, 별도 주석 38번 등", u: "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20260323000924", f: "2024·2025년 연간 기타손익과 확정급여 순이자, 외화 자산, 환율 민감도", h: "원문" },
  qs: { k: "공시, 2024~2026", n: "코웨이 분기·반기보고서", w: "2024년 1분기~2026년 반기", u: "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20260814002001", f: "분기별 영업이익, 기타수익, 기타비용", h: "OpenDART 재무제표 자료. 접수번호 20240514001464, 20240814003072, 20241114002041, 20250515002478, 20250814003091, 20260515001011, 20260814002001" },
  apr: { k: "공시, 2026", n: "에이피알 2026년 3분기 분기보고서", w: "새 기준서 적용 주석", u: "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20261113001366", f: "먼저 적용한 회사의 종전·새 영업이익과 외환손익", h: "원문" },
  apc: { k: "보도, 2026", n: "뉴스핌, 앱코의 조기 적용", w: "2026년 12월 28일", u: "https://newspim.com/news/view/20261228000447", f: "앱코의 1~9월 종전·새 영업이익과 부동산 처분이익", h: "기사 원문(공시는 직접 보지 못함)" },
  cku: { k: "공시, 2026", n: "쿠쿠홈시스 2026년 3분기 분기보고서", w: "연결 손익계산서와 기타손익 주석", u: "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20261116001815", f: "쿠쿠홈시스의 영업이익과 기타손익", h: "원문" },
  usd: { k: "통계", n: "미국 연준 원/달러 환율(FRED DEXKOUS)", w: "분기 말, 뉴욕 정오 기준", u: "https://fred.stlouisfed.org/series/DEXKOUS", f: "원/달러 환율의 분기 변화", h: "원자료를 받아 계산" },
  myr: { k: "통계", n: "미국 연준 링깃/달러 환율(FRED DEXMAUS)", w: "분기 말, 뉴욕 정오 기준", u: "https://fred.stlouisfed.org/series/DEXMAUS", f: "원/달러와 나누어 구한 원/링깃 환율", h: "원자료를 받아 계산" }
});
