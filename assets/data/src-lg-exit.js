/* 철수와 유지 리포트(tools/lg-exit.html)의 출처. k 종류, n 자료, w 위치, u 원문 주소, f 이 글에서 쓴 곳, h 확인한 방법. 2026-12-26에 다시 열어 확인 */
(function (root, S) { if (typeof module === "object" && module.exports) module.exports = S; else root.SRC = S; })(typeof self !== "undefined" ? self : this, (function () {
  const dart = (no) => "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=" + no, sec = (q) => "https://images.samsung.com/is/content/samsung/assets/global/ir/docs/" + q + "_conference_eng.pdf", A = "공시, ", IR = "회사 발표, ", lge = "https://www.lge.co.kr/kr/upload/admin/investment/result/";
  return {
    l11: { k: A + "2012", n: "LG전자 사업보고서", w: "2011년, 사업부문별 실적", u: dart("20120330001022"), f: "2009~2011년 휴대폰·가전", h: "원문" },
    l14: { k: A + "2015", n: "LG전자 사업보고서", w: "2014년, 사업부문별 실적", u: dart("20150331003966"), f: "2012~2014년 휴대폰·가전·TV, 부문 자산, 점유율", h: "원문" },
    l17: { k: A + "2018", n: "LG전자 사업보고서", w: "2017년, 사업부문별 실적", u: dart("20180402003670"), f: "2015~2017년 휴대폰·가전·TV", h: "원문" },
    l20: { k: A + "2021", n: "LG전자 사업보고서", w: "2020년, 사업부문별 실적", u: dart("20210316000661"), f: "2018~2020년 휴대폰·가전·TV, 휴대폰을 빼기 전의 전사 이익", h: "원문" },
    l21: { k: A + "2022", n: "LG전자 사업보고서", w: "2021년, 중단영업 주석과 다시 쓴 2019·2020년", u: dart("20220316000886"), f: "철수한 해의 세전손실 1조 5,718억원, 현금 유출, 세금, 휴대폰을 뺀 이익", h: "원문" },
    l23: { k: A + "2024", n: "LG전자 사업보고서", w: "2023년, 사업부문별 실적", u: dart("20240318000755"), f: "2021~2022년 가전·TV", h: "원문" },
    l25: { k: A + "2026", n: "LG전자 사업보고서", w: "2025년, 사업부문별 실적", u: dart("20260313000662"), f: "2023~2025년 가전·TV와 부문 자산", h: "원문" },
    l26: { k: A + "2026", n: "LG전자 분기보고서", w: "2026년 3분기", u: dart("20261116000748"), f: "2026년 1~9월 가전·TV와 부문 자산", h: "원문" },
    stop: { k: A + "2021", n: "LG전자 영업정지 공시", w: "2021년 4월 5일", u: dart("20210405000322"), f: "휴대폰 사업 종료를 이사회가 결정한 날", h: "원문" },
    lp: { k: IR + "2021", n: "LG전자 휴대폰 사업 종료 발표", w: "2021년 4월", u: "https://www.lg.co.kr/media/release/23217", f: "사업 종료 발표", h: "원문" },
    l4q: { k: IR + "2026", n: "LG전자 2025년 실적 발표", w: "2026년 1월", u: "https://www.lg.co.kr/media/release/29819", f: "2025년 4분기 부문별 적자, 희망퇴직 비용 설명", h: "원문" },
    lq2: { k: IR + "2026", n: "LG전자 2분기 실적 설명회 녹취", w: "2026년 2분기", u: lge + "2026_Q2_Earning_Release_of_LGE_Transcript_KR.pdf", f: "2분기 일회성 이익 약 3,000억원(관세 환급 포함)", h: "원문" },
    lq3: { k: IR + "2026", n: "LG전자 3분기 실적 자료", w: "2026년 3분기", u: lge + "2026_Q3_Earnings%20Release%20of%20LGE_KR.pdf", f: "최근 네 분기의 부문별 이익", h: "원문" },
    staff: { k: "보도, 2021", n: "연합뉴스, LG 휴대폰 인력 재배치", w: "2021년 7월 14일", u: "https://www.yna.co.kr/view/AKR20210714170200003", f: "휴대폰 인력 약 3,300명, 그 가운데 600명은 계열사로 이동", h: "기사 원문" },
    s13: { k: A + "2014", n: "삼성전자 사업보고서", w: "2013년, CE 부문", u: dart("20140331002427"), f: "삼성 TV·가전 2012~2013년", h: "원문" },
    s16: { k: A + "2017", n: "삼성전자 사업보고서", w: "2016년, CE 부문", u: dart("20170331004518"), f: "삼성 TV·가전 2014~2016년", h: "원문" },
    s20: { k: A + "2021", n: "삼성전자 사업보고서", w: "2020년, CE 부문", u: dart("20210309000744"), f: "삼성 TV·가전 2017~2020년", h: "원문" },
    q22: { k: IR + "2023", n: "삼성전자 실적 발표 자료", w: "2022년 4분기, VD·가전", u: sec("2022_4Q"), f: "삼성 TV·가전 2021~2022년", h: "원문" },
    q23: { k: IR + "2024", n: "삼성전자 실적 발표 자료", w: "2023년 4분기, VD·가전", u: sec("2023_4Q"), f: "삼성 TV·가전 2023년", h: "원문" },
    q25: { k: IR + "2026", n: "삼성전자 실적 발표 자료", w: "2025년 4분기, VD·가전", u: sec("2025_4Q"), f: "삼성 TV·가전 2024~2025년, 2025년 TV 매출", h: "원문" },
    q262: { k: IR + "2026", n: "삼성전자 실적 발표 자료", w: "2026년 2분기, VD·가전", u: sec("2026_2Q"), f: "삼성 TV·가전 2026년 상반기", h: "원문" },
    q263: { k: IR + "2026", n: "삼성전자 실적 발표 자료", w: "2026년 3분기, VD·가전", u: sec("2026_3Q"), f: "삼성 TV·가전 2026년 3분기", h: "원문" },
    cn: { k: "보도, 2026", n: "SCMP, 삼성의 중국 가전 판매 중단", w: "2026년 5월", u: "https://www.scmp.com/business/companies/article/3352690/samsung-halts-all-home-appliance-sales-china-pivot-ai-accelerates", f: "회사가 중국에서 TV와 가전 판매를 멈춘다고 알림", h: "기사 원문" },
    out: { k: "보도, 2026", n: "코리아중앙데일리, 삼성 가전 외부 생산", w: "2026년 4월 28일", u: "https://www.koreajoongangdaily.com/business/samsung-electronics-moves-to-outsource-dishwashers-microwaves-amid-restructuring/12529861", f: "식기세척기와 전자레인지를 외부 생산으로 돌린다는 보도", h: "기사 원문" },
    exit: { k: "보도, 2026", n: "다음 뉴스, 삼성 일부 가전 철수 검토", w: "2026년 6월 19일", u: "https://v.daum.net/v/20260619073109264", f: "일부 제품에서 철수를 검토한다는 보도(익명 관계자)", h: "기사 원문. 회사는 답하지 않음" },
    slees: { k: "학술 논문, 2012", n: "슬리스먼 외, 몰입 상승 메타분석", w: "Academy of Management Journal 55(3)", u: "https://doi.org/10.5465/amj.2010.0696", f: "표본 166개, 매몰비용과 계속 투자의 상관 0.24", h: "본문을 읽음" },
    dixit: { k: "학술 논문, 1989", n: "딕싯, 불확실할 때의 진입과 철수", w: "Journal of Political Economy 97(3)", u: "https://doi.org/10.1086/261619", f: "적자여도 기다리는 것이 합리적일 수 있다는 이론", h: "초록만 읽음" },
    mck: { k: "컨설팅 기고, 2006", n: "매킨지, 철수 결정을 잘하는 법", w: "McKinsey Quarterly", u: "https://www.mckinsey.com/capabilities/strategy-and-corporate-finance/our-insights/learning-to-let-go-making-better-exit-decisions", f: "적자 사업이 3년 안에 회복할 확률 35% 미만(표본 수를 밝히지 않음)", h: "기고문을 읽음" },
    ski: { k: "학술 논문, 1988", n: "칼린 외, 경쟁적 스누피 캐싱", w: "Algorithmica 3", u: "https://doi.org/10.1007/BF01762111", f: "누적 비용이 한도와 같을 때 멈추면 최악이 2배를 넘지 않는다는 규칙", h: "초록과 해설로 확인. 같은 결과를 직접 계산" }
  };
})());
