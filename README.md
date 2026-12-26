# 이기표 재무기획 포트폴리오

제조업 재무기획·경영관리 실무자의 경력과, 실무에서 쓰는 계산을 브라우저에서 바로 돌려 볼 수 있는 도구 모음입니다.

- 사이트: https://lgppeople-arch.github.io/portfolio/

## 구성

| 경로 | 내용 |
|---|---|
| `index.html` | 홈: 3분 요약, 경력, 대표 사례 3개(상황·내 역할·숫자·결과)와 접어 둔 나머지 사례, 리포트 2편, 도구를 만드는 방식, 역량, 연락. 계산 엔진과 검산은 첫 화면 뒤에 불러와 돌림 |
| `tools/index.html` | 도구·리포트 모음: 읽는 경로 여섯 가지(경영관리 한 해, 투자 한 건, M&A 거래, 공시로 기업 읽기, 분석해서 보고하기, AI로 일하는 방식 바꾸기)와 직무 다섯 갈래(전략·재무·경영관리·관리회계·플러스알파)·검색어로 걸러 보는 전체 목록(도구 22개·리포트 21편·노트 8편·아이디어 1편), 업무 흐름으로 보는 두 축, 5초 체험, 확률·통계 질문 카드 |
| `404.html` | 없는 주소로 들어왔을 때의 안내 화면. 주소와 비슷한 페이지를 하나 제안 |
| `en.html` | 영문 요약 페이지: 경력, 대표 업무, 리포트·도구 안내 (리포트와 도구 본문은 한국어) |
| `tools/roles.html` | 직무별 역량 지도: 직무 다섯 갈래마다 채용 공고 키워드 × 실무 경력 근거(홈에 공개한 것) × 이 사이트의 근거 페이지 표, 근거가 없는 키워드는 '보강할 곳'으로 표시. 표는 `site-map.json`의 roles·kw에서 만든다 |
| `tools/guide.html` | 쉬운 가이드: 화면 읽는 법, 도구별 사용법, 붕어빵 가게 비유 용어 사전, 미니 계산기 |
| `tools/samsung.html` | 삼성전자 재무 분석(기업 리포트): 2025 사업보고서·2026 반기보고서의 재무제표·부문·주석을 원문 쪽수와 함께 옮기고 검산, 현금 흐름, 비율, 사이클 위치, PBR·ROE·COE |
| `tools/cxmt.html` | CXMT 공시 분석(기업 리포트): 투자설명서·상장심사 회신·2026 반기·3분기보고서 원문으로 매출총이익률 상승을 가격과 단위원가로 분해, 손익분기 가격과 버티는 기간, 지배주주 몫, 부품 단가 지수, 장비 수출통제, 메모리 시나리오 모형의 중국 증설 변수 연결 |
| `tools/coway.html` | 코웨이 기업분석과 전략 도출(기업 리포트, 전략): 렌탈·구독 회사의 이익과 현금이 갈라지는 이유를 공시 원문과 IR 자료로 분석. 말 풀이와 그림마다 읽는 법·결론 한 줄을 달았다. 렌탈 한 대의 현금과 회계, 9년 재무, 순차입금 배율과 회사 목표, 회사채 금리와 만기, 이익률 다리(1~9월과 3분기), 계정 다리와 만기 예상, 해외 법인과 본사의 외상, 말레이시아 성장의 환율 몫과 쿠쿠의 심사 강화, 국내 경쟁 지도(LG·삼성 구독 포함), 나라별 해외 경쟁사(샤크닌자·프리모·업바운드 등 SEC 공시), 돈 받는 방식이 다른 여섯 회사, 빚 계산기, 선택지 9개 비교, 대외환경 충격 시험, 증권사 전망과의 비교, 권고 5가지. 엔진 `assets/engines/coway.js`, 화면 `assets/coway.js`, Expert `assets/expert-coway.js` |
| `tools/dsme.html` | 대우조선해양: 이익은 났는데 현금이 없었다(기업 리포트, 전략): 같은 2013·2014년을 세 번 공시한 숫자 비교(이익만 바뀌고 영업현금은 그대로), 이익과 현금의 차이 4조 8,368억원이 쌓인 곳, 예정원가를 낮게 적으면 생기는 일(조절), 삼성중공업·현대중공업 비교, 다른 수주 기업 13곳에서 신호 시험, 법원·감독당국이 확인한 사실, 관리 규칙 여섯 가지, 영어 요약 |
| `tools/sectors.html` | 업종별 재무제표 읽기(리포트 05): 리노공업·한미반도체·LG에너지솔루션·현대자동차·HD현대중공업·㈜LG·NAVER의 2025 사업보고서·2026 반기보고서를 원문 쪽수와 함께 검산해 비교. 자산 구성, 7개사 지표표, 듀폰 ROE 분해, 현금전환주기, 3년 자금의 원천과 쓰임, 회사별 업종 특화 그림(AMPC, 부문별 부채비율, 수주잔고 폭포, 별도 수익·상장 관계기업 시가, 성격별 비용)과 업종별 체크리스트 |
| `tools/ma-case.html` | 공개 M&A 사례(리포트 06): HD현대중공업의 HD현대미포 흡수합병을 사업보고서 원문으로 분석. 일정, 기준주가 합병가액, 동일지배 사업결합의 장부금액 회계(영업권 없음), 자본·수주잔고·최대주주 지분율 효과와 검산 |
| `tools/reading.html` | AI 인프라 읽기 노트: Situational Awareness, SemiAnalysis, Sequoia, Epoch AI, IEA 등 여덟 편의 출처·요약·재무기획 인사이트와 전력 전망 비교 |
| `tools/fsa.html` | 재무제표 분석 프레임워크(리포트 형식): 세 재무제표 연결 모형, 읽는 순서, 꼭 읽는 주석, 비율 사전과 ROE 분해, 위험 신호 |
| `tools/semi-cycle.html` | 반도체 사이클과 재무(산업 노트): 밸류체인 단계별 재무 체크, 국면별 재무제표 신호, 재고·가격·설비투자 사이클 개념 모형(재고평가손실·저조업 비용 회계 포함), 부품·소재 기업 체크포인트 |
| `tools/semi-cos.html` | 반도체 기업 지도: 가치사슬 칸(설계 도구·팹리스·설계 서비스·파운드리·IDM·메모리·장비·소재·후공정)별 미국(SOX 중심)·대만·한국·일본·유럽·기타 약 195곳(하나증권 업종 자료의 기업 목록 기준)의 제품·이익 동인·한국과의 연결(검색·지역 필터), 8대 공정(단계별 단면 그림·돈이 들어오는 때·장비와 소재 회사·국내 이익률 비교, `assets/semi-steps.js`), 기술·분야 지도(공정 흐름 13칸 × 나라별 회사 칩, 칩을 누르면 설명·산점도로 이동), 국내 23곳 규모 × 수익성 산점도(삼성·하이닉스 제외 기본, 2025 실적·2026 컨센서스 전환, 네 무리 명단), 기술 유사성 지도(기술 태그 자카드 유사도 → 고전적 MDS, 엔진 `assets/engines/simmap.js`, 태그 `assets/data/semi-tags.js`, 가장 비슷한 회사 5곳), 2024~2025 실적과 2026 컨센서스 표, 삼성전자가 지분을 가진 소부장 10곳(투자 시점·규모·지분율, 기사와 공시 대조), 인사이트. 화면 `assets/semi-cos.js`, 자료 `assets/data/semi-kr.js`(`examples/semicos/`) Expert 구역: 태그 행렬 주성분분석(유사성 지도 축 검증), 이익률 다중회귀·잔차. |
| `tools/equip-map.html` | 연구과제: 반도체 장비·부품 지도. 1부 장비: 장비 19개 세그먼트를 공정 단계·핵심 기술·주요 부품군·업체로 잇는 탐색기(기둥 켜고 끄기, 칸 포함·제외), 집중도·성장 동인·서비스 중요도·중국 노출 점수, 업체별 사업 폭, 부품군 수요와 부품 지도 연결. 엔진 `assets/engines/equipmap.js`, 공용 탐색기 `assets/engines/linkmap.js` + `assets/linkmap-ui.js` 2부 부품(반도체 장비 부품 세그먼트 지도. 공정 → 부품 → 제조기술 → 가공 등급 → 플레이어 유형을 한 장에 잇는 연결 지도(칸을 누르면 그 경로만 남음), 공정 × 부품, 소결 방식 8종과 가공 등급 4단계, 링 자리별 소재 대체 경쟁, 플레이어 유형 지도(국내 회사 실명 없음), 성숙도·수익성·확장성 정성 점수(가중치 조절), 역량 유형 7가지의 인접성, 이트륨 통제·장비 사이클·중국 국산화 노출. 공개 자료 기반 일반 산업 지도, 엔진 `assets/engines/partsmap.js`). 옛 주소 `parts-map.html`은 2부로 넘긴다 |
| `tools/equip-cos.html` | 리포트: 장비사 심층 분석. 해외 5곳(ASML·Applied Materials·Lam Research·Tokyo Electron·KLA)과 국내 상장 장비사 9곳(KSIC 29271 등 중 완성 장비 주력, 2025년 매출 3,000억 원 이상; `examples/equip/fetch_kr.py`, `assets/data/equip-kr.js`). 최근 6개 회계연도 매출·이익률·연구개발·현금흐름·주주환원, 지역·중국 비중, 설치 기반 서비스 매출, 사이클 내성, 회사별 사업 구성. 자료 `assets/data/equip-cos.js`(손익·현금흐름은 SEC EDGAR 무료 API 원문 값 `examples/equip/fetch_sec.py`, 세그먼트는 Fiscal.ai, TEL IR 원문, 미 연준 환율), 출처 대조표(표준화 데이터 vs 원문), 만드는 코드 `examples/equip/build_cos.py`, 엔진 `assets/engines/equipcos.js` Expert 구역: 지표 상관행렬·주성분 바이플롯, 영업 레버리지 회귀(회사 고정효과). |
| `tools/naura-kematek.html` | 나우라·커마텍 공시 분석(기업 리포트): 2026년 3분기보고서와 전환사채 심사 회신 원문으로 한국식 영업이익, 순이익 다리, 자산으로 올린 연구비, 히터 단가와 역산한 이익률, 정전척 증설 사업의 수익률(판매량·가격 조절), 두 회사의 거래 비중과 한국 부품·장비 회사에 주는 뜻 |
| `tools/mna-screen.html` | 개인 프로젝트(진행 중): 경영권 거래 후보 스크리닝. 상장사 1,000여 곳의 OpenDART 2025 사업보고서(주요 계정·전체 재무제표·최대주주·주식 총수·5% 보유)와 시가총액으로 저평가·현금 창출·지분 구조 점수, 공개매수 비용·인수 금융·회수 기간 계산기, 업종별 볼트온 순위. 자료 수집 `examples/mna/`(인증키는 저장소 밖), 계산 `assets/engines/mnascreen.js`, 자료 `assets/data/mna-screen.js` |
| `tools/ideas.html` | 아이디어 노트(연구과제 메뉴, 한 쪽에 세 묶음 `?c=vibe|stats|bold`): AI로 만드는 사내 도구(바이브코딩), 통계로 다시 보는 경영 문제, 공격적 성장 전략. 각 8개, 문제→아이디어→AI가 바꾸는 점→회사에서 어려운 이유→통제·법규→첫 2주→성공 지표, 효과×용이성 지도·정렬·태그. 자료 `assets/engines/ideas.js`, 화면 `assets/ideas.js`. 옛 주소 `idea-vibe/stats/bold.html`은 해당 묶음으로 넘긴다 |
| `tools/trade-lead.html` | 데이터 분석 01 장비 수출입으로 읽는 반도체 투자 사이클: UN Comtrade 월별 교역액(한국 메모리 수출·장비 수입, 일본·네덜란드·미국 장비 수출, 중국 장비 수입)으로 시차 상관(자기상관 보정 유효 표본), 표본 밖 예측 검증(두 방향), 지역별 장비 수요 비중. 가설(메모리가 앞섬) 기각. 장비가 6개월 앞서던 관계도 2020년까지만 성립(기간 나누기·시차 고르기 보정·평균 회귀 기준). 수집·분석 코드 `examples/trade/`, 브라우저 엔진 `assets/engines/tradelead.js`와 답을 대조 |
| `tools/pe-buyout.html` | 두 인수(리포트): MBK파트너스가 인수한 코웨이와 홈플러스를 감사보고서 원문으로 비교. 인수 빚이 놓인 자리, 점포를 팔아도 줄지 않은 이자+임차료, 아홉 해 현금의 출처와 쓰임, 이마트와 견준 투자 격차와 업황 몫, 벌이가 줄 때 버티는 햇수(조절), 인수 심의에서 물을 여섯 가지 |
| `tools/capex-postmortem.html` | 투자 되짚기(리포트): SK온 서산·켄터키, 에코프로비엠 CAM9, 포스코퓨처엠 포항 흑연 투자가 계획과 달라진 날짜·금액, 누적 가동률에서 되푼 석 달치 가동률, 멈출 때 묶인 돈, 나눠 짓기에 더 낼 수 있는 비용의 한도(조절), 투자 심의에서 물을 여섯 가지 |
| `tools/lg-exit.html` | 접을 사업과 지킬 사업(리포트): LG전자 휴대폰 철수와 LG·삼성의 TV·가전을 사업보고서 원문 17년 치로 비교, 손실 누계가 닫는 비용과 같아지면 닫는 규칙(조절), 접어도 남은 공통비, 삼성 가전 이익의 되풀기, LG 가전의 자산 대비 이익, 적자 첫해에 적어 둘 다섯 가지 |
| `tools/capex-panel.html` | 데이터 분석 02 투자를 늘린 제조업체는 3년 뒤 더 벌까: OpenDART 사업보고서 주요 계정으로 코스피 제조업 패널을 만들어 투자율(비유동자산 증가 ÷ 전년 말 총자산)과 3년 뒤 ROA 변화를 검증. 5분위 비교, 평균 회귀를 통제한 연도별 횡단면 회귀(뉴이-웨스트 t), 표본 밖 예측, 매출 성장. 수집·분석 코드 `examples/dart/`(인증키는 저장소 밖), 공개 데이터는 회사 식별자 없는 비율만, 브라우저 엔진 `assets/engines/capexpanel.js`와 답을 대조 |
| `tools/profit-var.html` | 데이터 분석 03 이익의 차이는 업종 탓인가, 회사 실력인가: Rumelt(1991)·McGahan·Porter(1997)·Vanneste(2017)의 수익성 분산분해를 OpenDART 코스피 제조업 446곳(2,744건)에 적용. 같은 회사의 연도 반복을 반영한 헨더슨 1법 분산분해(3년 뒤에도 남는 회사 간 차이 45.5% vs 업종 4.6%), 단순 제곱합(SS/SST)의 두 가지 착시, 13개 주요 업종의 격차·순위 유지 지도, 3년 5분위 전이 행렬, 규모 통제·우리 회사 진단기. 분석 코드 `examples/profitvar/analyze.py`, 브라우저 엔진 `assets/engines/profitvar.js`와 소수점 9자리 대조, 참값을 정한 가상 자료로 식 검증, 검산 10개, Expert 구역(부트스트랩 95% 신뢰구간·Vanneste 표준편차 비중) |
| `tools/pl-report.html` | 월 손익 보고: SAP 조회 형식 데이터로 당월·누계 손익, 영업이익 차이 분해, 3개월 추정과 연간 전망, 계절조정 추세선·±1σ/±2σ 밴드·이격도·이상치 표시, 계획 편향 t검정 |
| `tools/ledger-report.html` | 전표 종합 분석 보고서: 전표(분개 행) CSV·zip을 넣으면 브라우저 안에서 재무제표(손익·재무상태·간접법 현금흐름과 직접법 대조)를 다시 만들고 전표 품질·감사(차대 일치, 휴일 전기, 벤포드 첫 자리, 중복 지급 의심, 연말 대형 전표와 기초 역분개), ROE 듀폰 로그 분해, 물량·믹스·가격·원가 분해를 한 번에 적용. 처음에는 가상 누리그룹 5개년 전표를 보여 준다(`assets/engines/ledger.js`, `assets/ledger-report.js`, 검산 7개) |
| `tools/mbo-kpi.html` | 성과평가 MBO·KPI: KPI 구간 점수, 조직 등급, 인센티브 배분, KPI 설계 점검, 평가 분포(산포·중심화·등급 가이드 카이제곱), 평가자 편향 분산분석과 z점수 보정, 인센티브 지니계수 |
| `tools/doa.html` | 위임전결 기준 점검: 결재권자별 한도의 구간 순서, 이사회 부의 기준, 상법상 이사회 결의 사항(393·398·469조) 정합성 |
| `tools/capex-kit.html` | 설비투자 분석 키트: 투자 타당성, 가동률과 원가, 계획 대비 실적, 몬테카를로 NPV 분포와 단계 투자 실물옵션(`assets/engines/capexmc.js`). 네 번째 탭 투자 사후관리: 승인 가정 대비 재추정, 섀플리 값 기반 NPV 차이 분해(옛 주소 `post-review.html`은 이 탭으로 넘긴다) |
| `tools/asset-kit.html` | 자산 손상·운전자본(탭 2개): 현금창출단위 사용가치·공정가치·회수가능액, 영업권 우선 손상차손 배분, 손익분기 할인율·현금흐름 감소율, 할인율 × 영구성장률 민감도 / 현금전환주기, 회전일 개선으로 풀리는 현금, ROIC, 성장에 필요한 운전자본 |
| `tools/ma-valuation.html` | M&A 가치평가: DCF, 유사기업·거래사례 배수, 제시가 검토, 인수 후 재무 |
| `tools/holdco-nav.html` | 지주사 포트폴리오 가치: NAV, 지주사 할인, 지주회사 요건, 지분 매각 시나리오. 가상 예시와 ㈜LG 2025년 말 공시값(`?preset=lg`)을 바꿔 가며 쓸 수 있음 |
| `tools/cash-13w.html` | 13주 자금수지: 영업일 규칙, 한도대출, 분기말 재무약정, 몬테카를로로 한도 필요·한도 소진·지급불능 확률과 Cash-at-Risk |
| `tools/capital.html` | 적정 부채와 파산 위험: 현금흐름 기반 상환 부족·지급불능 확률, 머튼 부도거리, 사내 기준별 부채 한도, 절세효과와 부실비용의 상충으로 본 가치 극대 부채, Altman Z′, 민감도 |
| `tools/kpi-tree.html` | KPI 트리: ROIC 가치동인 트리(말단 13개), 섀플리 값으로 지표·조직별 차이 분해, 순차 대입과 비교, 탄력성 레버 순위, 설계 원칙 6가지, 균형성과표(네 관점 전략 지도, 선행·후행 지표, 시차별 상관으로 인과 가설 확인) (`assets/engines/kpitree.js`, `assets/engines/bsc.js`) |
| `tools/charts.html` | 보고·시각화 원칙: 앞부분 보고서 작성(피라미드·SCQA·액션 타이틀·MECE, 그리드·위계·색, IBCS·숫자 표기, 고치기 전·후 슬라이드, 점검표) 뒷부분 차트 선택과 디자인: 질문별 차트 17종 갤러리, 복잡하지만 쓸 만한 차트 8종(생키·트리맵·마리메꼬·평행 좌표·버블 매트릭스·연결 산점도·능선·코드 대 행렬)의 판정표와 근거 문헌(`assets/engines/advviz.js`, `assets/adv-charts.js`), 나쁜 차트 고치기, 팔레트, 엑셀·PPT 만드는 법. 옛 주소 `deck.html`은 앞부분으로 넘긴다 |
| `tools/sources.html` | 리포트 09 정보 출처와 참고 자료: 공시·거시·산업·가치평가·법령 출처, 보고서·차트 서적, 표준·색·서체·도구 |
| `tools/rules-note.html` | 리포트 12 세액공제·내부회계·지속가능성 공시: 조특법 제24조 공제율표와 추가·이월공제 현재가치 계산(`assets/engines/rules.js`), 외부감사법 제8조 보고 순서와 연결 확대 일정, 금융위 2026.7 ESG 공시 최종안 일정 |
| `tools/pro-methods.html` | 리포트 11 추정과 가치의 기법: 가치동인 공식(Koller), 역DCF(Rappaport·Mauboussin), 경쟁우위 기간과 페이드, 기준율 보정(Kahneman·Tversky), 경험곡선(Wright·BCG), 바스 확산 모형, 결정나무와 완전정보의 가치, 가격·물량·믹스 분해. 기법마다 쉬운 말 설명, 움직이는 그림, 쓰는 곳·주의점·출처(`assets/engines/prolab.js`, `assets/pro-notes.js`, 검산 9개) |
| `tools/mgmt-methods.html` | 과학적 경영관리의 기법(방법 노트): 원가 비대칭성(Anderson·Banker·Janakiraman 2003), 꺾인 보상선과 예산 게임(Jensen 2001/2003), 채찍효과(Lee et al. 1997; Chen et al. 2000), 공장 물리학·리틀의 법칙·TOC(Little 1961; Hopp·Spearman; Goldratt), 체계적 경영관리 RCT(Bloom et al. 2013), 판단의 잡음과 의사결정 위생(Kahneman·Sibony·Sunstein 2021), 업종 대 기업 역량(Rumelt 1991; McGahan·Porter 1997; Vanneste 2017). 7개 체험 시뮬레이터·실무 적용·출처(`assets/engines/mgmtlab.js`, `assets/mgmt-methods.js`, 검산 11개) |
| `tools/stats-notes.html` | 리포트 10 통계 기법과 활용: 분포 요약, 신뢰구간과 표본 크기, 부트스트랩, 웰치 t검정과 효과 크기·다중비교, 앤스컴 4종, 회귀 신뢰·예측구간, 심슨의 역설, 고전적 시계열 분해, 홀트 지수평활 예측구간(ETS(A,A,N)), 몬테카를로·토네이도, 베타-이항 베이지안 갱신, 파레토·로렌츠·HHI·ABC, k-평균 군집, 평균으로의 회귀. 기법마다 실무 사용처·함정·엑셀·R 함수(`assets/engines/statlab.js`, `assets/stat-notes.js`) |
| `tools/plan-risk.html` | 사업계획 달성 확률: 상관된 동인(촐레스키) 몬테카를로, 달성 확률·EaR·CVaR, 토네이도와 오일러 변동 기여도, 초과확률 곡선과 목표 설정 |
| `tools/budget-opt.html` | 비용예산 증액 우선순위: 삼각분포·성공확률 기대가치, 0-1 배낭 동적계획법 최적 조합, 확실성등가 위험조정, 효율적 경계와 예산 한계가치, 효율 순·일률 삭감 비교 |
| `tools/co-close.html` | SAP CO 월마감 재현(관리회계): 원가 흐름도(생키, 전표에서 세그먼트까지) + 1차 원가 집계 → 배부 사이클(단계배부 3단계) → 실제 활동단가 → 오더 원가·정산 → 재고 수불과 평가(자재원장 실제단가, 재공품·제품 가중평균, 저가법, 실사 감모) → CO-PA 고객 × 제품 공헌이익(판관비 매출 비율 대 ABC) → 이전가격(원가가산법·재판매가격법) → 관리손익과 재무회계 이익 맞추기, 팔지 않고 더 만들 때의 이익과 현금. 단계마다 같은 결과를 내는 SQL을 브라우저에서 실행(sql.js, `assets/vendor`)해 엔진과 대조하고, `scripts/check-sql.py`가 DuckDB·SQLite로 검산. Expert: 배부 기준 교차보조의 총변동거리, 조업도와 활동단가·유휴 원가, 팔지 않은 한 개가 만드는 이익 |
| `tools/sap-co-manual.html` | SAP CO 월마감 매뉴얼(관리회계 노트): 월마감 10단계의 화면 순서와 넘어가도 되는 조건, 단계마다 1차 원가와 직접재료가 있는 자리, 모듈별 대표 분개와 테이블, 자재원장 가격차이 나누기, 늦은 전표의 영향, 숫자가 안 맞을 때 보는 순서, ECC와 S/4HANA의 차이, T-Code·테이블·용어 46개 찾기. 공장 숫자는 SAP CO 월마감 재현과 같은 엔진에서 읽고(`assets/engines/sapmanual.js`), SAP 설명은 SAP 공개 문서와 대조 |
| `tools/forecast.html` | 손익추정·롤링 포캐스트(관리회계): 물량·달러 단가·환율 드라이버로 10~12월을 추정한 연간 전망과 12개월 롤링 포캐스트, 1~9월 영업이익 예실 차이를 물량·믹스·단가·재료비·가공비·환율·고정비로 나눈 브리지, 3~8월 빈티지의 시차별 MAPE·편향과 순진한 추정 비교. SQL 4개(창 함수 포함). Expert: 순단가·환율 두 요인 분해의 순서 의존과 섀플리, 편향 t 검정·테일의 U |
| `tools/cashflow.html` | 캐시플로우 분석(관리회계): 7분기 영업이익 → EBITDA → 운전자본 → OCF → FCF 다리, DSO·DIO·DPO·CCC 추적, 운전자본이 쓴 현금의 성장 효과·일수 효과 분해, 일수 목표로 풀리는 현금. SQL 3개(LAG 포함). Expert: 자체 조달 성장률(FCF = 0인 분기 성장률), 분해의 순서·기간·경로 의존 |
| `tools/case-capex.html` | 컨설팅 방식 사례(전략): 가상 회사의 "설비투자를 계속할까"를 상황·문제·질문 → 이슈 트리 → 가설 4개 검증(손익추정·SAP CO 월마감·캐시플로우 엔진에서 근거 숫자 재계산) → 결론부터 쓰는 권고·실행 순서·반론으로 풂. 컨설팅 회사 경력이 아니라 방법을 적용한 연습임을 밝힘. Expert: 자체 조달 성장률 지도(설비투자 감속 × 매출채권 일수), 병목 가동률이 90%·100%에 닿는 분기 |
| `tools/ai-workflow.html` | AI 활용 사례(플러스알파 노트): 사람·AI 코딩 도구·기계 검산의 역할 분담, 다섯 겹 검산(항등식 452·사이트 30·SQL 세 엔진·Python 96·렌더링), 저장소에서 실제로 있었던 AI의 실수와 잡은 장치, 회사 업무에 옮길 때의 원칙, 영어 요약. 검산 개수는 2026-12-26 기준이라 검산 개수가 바뀌면 함께 고친다 |
| `tools/bu-pl.html` | 사업부 손익배부(관리회계): 공헌이익 → 통제가능이익 → 사업부이익 → 배부 후 이익, 공통비 묶음 10개의 배부 기준(인원·연구 프로젝트·공정별 투입시간·매출액 등) 고르기와 방법별 비교, 공정별로 나눌 때와 총시간으로 나눌 때의 차이, 배부율 세 가지(실제 단일·예산 단일·이중), 배부 후 적자 사업부의 철수 판단, 판단별로 볼 이익과 한 해 운영 규칙. SQL 3개. Expert: 배부율이 남의 청구서에 주는 영향(편미분), 따로 차릴 때의 원가와 견준 코어·섀플리 (`assets/engines/bupl.js`) |
| `tools/mgmt-kit.html` | 관리회계 키트(탭 5개): 표준원가 차이(재료 가격·수량, 노무 임률·능률, 변동간접비 소비·능률, 고정간접비 예산·조업도)와 전부원가 대 변동원가 이익, 사업부 손익 단계와 공통비 배부 기준 비교·보조부문 배부(직접·단계·상호)·철수 판단 함정, 재고 회전일·연령 충당금·저가법·EOQ와 안전재고, 특별주문·외주 대 자가제조·병목 배합·다제품 손익분기, 판매 차이(물량·믹스·단가·변동비·고정비 영업이익 브리지)(`assets/engines/mgmt.js`, `assets/mgmt-kit.js`, 검산 12개) |
| `tools/cost-stats.html` | 원가 행태와 불량 관리도: 고정비·변동비 회귀와 신뢰구간, 고저점법 비교, Chow 구조변화·더미 회귀, 손익분기 구간, p 관리도·넬슨 규칙·EWMA, 정비 전후 두 비율 검정 |
| `tools/ma-process.html` | M&A 절차 지도: 관통 원칙, 거래 방식·인수 대상 비교, 위험 배분표, 13단계 세부 절차와 경력 위치 |
| `tools/fx-hedge.html` | 환리스크 헤지: 인수대금(선물환·옵션·딜 컨틴전트), 수출 순노출 구간별 헤지 |
| `tools/mem-scenario.html` | 메모리 사이클 시나리오 가치평가 v2.6: AI 투자·범용 수요·업계 증설·중국 증설·HBM 경쟁·장기공급계약·환율·무역·할인율 9개 변수 × 5단계로 범용 D램·HBM·낸드 수급(HBM 웨이퍼 잠식 포함) → 가격, HBM 점유율·엔비디아 고객 구성·웨이퍼 전환 → SK하이닉스·삼성전자 2027~29 손익 → 잔여이익모델 적정주가. 대표 시나리오, 상관을 넣은 몬테카를로, 주가 역산. 엔진 `assets/engines/memscen.js`, 설계 `docs/mem-scenario-model.md` Expert 구역: 상관행렬·촐레스키·고유값, 기울기 벡터와 선형 근사(볼록성). |
| `tools/checks.html` | 계산 검산: 모든 계산 엔진의 항등식·대조·실무 규칙 테스트 |
| `assets/fin.js`, `assets/engines/` | 공용 계산 함수와 도구별 계산 엔진 (화면 코드와 분리) |
| `assets/ui.js` | 모든 페이지의 화면 틀 동작(theme.js가 불러옴): 찾기 창(`/` 키, 휴대폰 메뉴), 접기(영어 요약·계산 기준·Expert), 도구의 손잡이·처음 값 대비 변화·따라오는 결과 줄, 리포트의 핵심만 보기·합계 행만 보기·휴대폰 목차, 읽기 진행 막대. 계산은 하지 않음 |
| `assets/home.css`, `assets/home.js` | 홈과 영문 홈: 첫 화면의 설비투자 판단 계산기(`engines/capexmc.js`), 사례 탭, 경력 시간 축 |
| `assets/hub.css`, `assets/hub.js` | 도구·리포트 모음: 직무 노선도, 읽는 경로, 그래프 카드와 거르기 |
| `assets/thumb/` | 카드 그림. 각 페이지의 실제 그래프를 `node scripts/make-thumbs.js [이름]`이 찍음. 링크 미리보기 이미지도 이 그림을 씀 |
| `assets/surface3d.js` | 외부 라이브러리 없는 3D 곡면 렌더러(캔버스 2D 정사영, 음영, z = 0 등고선, 끌어 돌리기, 시점 버튼). 설비투자 키트의 NPV 곡면에 사용 |
| `assets/stats.js` | 공용 통계 함수: 기술통계, 정규·t·카이제곱·F 분포, 단순·다중회귀와 예측구간, 연립방정식·역행렬·촐레스키, t·웰치·두 비율·Chow 검정, 더빈-왓슨, 분산분석, 지니·HHI, 삼각분포, 시드 고정 난수 |
| `assets/engines/statlab.js` | 통계 기법 노트의 계산과 시드 고정 가상 데이터. 검산 16개(앤스컴 알려진 값, 예측분산 공식 대 시뮬레이션, 부트스트랩 표준오차 이론값 등) |
| `assets/engines/pebuyout.js` | 두 인수의 재무 숫자·출처와 고정 부담·현금 장부·이중차분·버티는 햇수 계산. 화면은 `assets/pe-buyout.js`, Expert는 `assets/expert-pe-buyout.js` |
| `assets/engines/capexpost.js` | 투자 되짚기의 날짜·금액·출처와 가동률 되풀기·단계 투자 한도 계산. 화면은 `assets/capex-postmortem.js`, Expert는 `assets/expert-capex-postmortem.js` |
| `assets/engines/dsme.js` | 대우조선해양의 공시 숫자·출처와 진행률 회계 모형, 신호 시험(13곳), 피셔 검정·정확 구간. 화면은 `assets/dsme.js`, Expert는 `assets/expert-dsme.js` |
| `assets/engines/lgexit.js` | 접을 사업과 지킬 사업의 부문 실적·출처와 손실 한도·남는 비용·최악의 배율·철수 옵션 계산. 화면은 `assets/lg-exit.js`, Expert는 `assets/expert-lg-exit.js` |
| `assets/data/cnequip.js`, `assets/engines/cnequip.js` | 나우라·커마텍 공시에서 옮긴 숫자(억 위안, 쪽수 표시)와 순이익 다리·연구비 조정·이익률 역산·증설 사업 모형. 화면은 `assets/naura-kematek.js`, Expert는 `assets/expert-naura-kematek.js` |
| `assets/checks.js` | 검산 묶음. `node assets/checks.js`로도 실행 |
| `assets/data/sectors.js` | 업종별 리포트 7개사의 공시 숫자(원 단위로 환산)와 출처 쪽수, 주석 값 |
| `assets/data/deal-hhi.js` | M&A 사례의 공시 숫자와 출처 쪽수 |
| `assets/data/samsung.js` | 삼성전자 공시에서 옮긴 숫자(백만원). 재무제표·부문·제품·지역은 PDF 텍스트를 파싱, 주석은 쪽수와 함께 입력 |
| `assets/data/cxmt.js`, `assets/engines/cxmt.js` | CXMT 공시에서 옮긴 숫자(십억 위안)와 외부 추정치, 분기 분리·마진 분해·손익분기·현금 버팀 계산. 화면은 `assets/cxmt.js`, Expert는 `assets/expert-cxmt.js` |
| `examples/` | 월 손익 보고를 pandas로 다시 계산하는 예제(`python examples/pl_report.py`)와 예시 데이터 |
| `assets/site.css`, `assets/theme.js` | 공용 스타일, 밝은 화면 기본과 테마 전환 |
| `assets/og/` | 페이지별 링크 미리보기 이미지(1200×630). `node scripts/make-og.js`가 각 페이지 제목·설명과 `assets/thumb/`의 그래프로 다시 만들고 메타 태그를 바꿈(`scripts/og.html` 틀) |
| `assets/docs/lee-gipyo-profile.pdf` | 경력 요약 PDF(A4 2쪽). `node scripts/make-profile.js`가 `scripts/profile.html`에서 만들고 경력 기간·작성 월을 실행일로 채움 |
| `assets/docs/lee-gipyo-portfolio.pdf` | 포트폴리오 안내 PDF(A4 1쪽): 사이트 주소·QR 코드, 숫자 띠(도구·리포트·노트·검산 수 자동 반영), 대표 사례 3개, 먼저 볼 페이지 6개(누르면 열림). `node scripts/make-intro.js`가 `scripts/intro.html`에서 만듦 |
| `assets/report.css`, `assets/report.js` | 분석 리포트 템플릿: 표지의 실제 그래프(`Report.heroFig`: 막대·가로줄·꺾은선), 목차 강조, 스크롤 진입 애니메이션 |
| `scripts/export-pdf.js`, `scripts/merge-pdf.py` | 모든 화면을 기본값 그대로 A4 가로 PDF로 내보내기(화면별 PDF + 표지·목차·책갈피가 붙은 합본) |
| `scripts/site-map.json`, `scripts/build-site.py` | 사이트 지도 한 곳에서 상단 메뉴, 도구·리포트 모음(카드·개수·읽는 경로 여섯 가지), 각 페이지 하단 '이어서 볼 것'(경로의 이전·다음, 제 경력과의 연결, 만든 사람), 404 제안 목록을 다시 만듦. 새 페이지는 지도에 한 줄을 더하고 스크립트를 돌림 |
| `scripts/check-site.js` | 사이트 점검 30개: 모든 페이지의 검색 노출 차단(noindex), 제목·설명·미리보기 이미지, 사이트 안 링크와 #위치, 목록 일치(지도 = 파일 = 미리보기 = PDF 목록), 홈에 적은 숫자 = 계산 엔진 결과 |
| `scripts/qa.js` | 화면 점검: 모든 페이지를 넓은 화면·휴대폰 × 밝은·어두운 화면으로 열어 오류, 가로 넘침, 비어 있는 숫자 자리, 펼친 상단 메뉴의 겹침·잘림을 확인. `--axe`를 붙이면 접근성 자동 검사(axe-core)까지 |
| `assets/xlsx-out.js`, `assets/engines/capexxlsx.js` | 엑셀로 받기: 설비투자 타당성의 가정·현금흐름·NPV·IRR을 수식이 살아 있는 xlsx로 브라우저 안에서 만듦(write-excel-file, `assets/vendor`). `scripts/check-xlsx.py`가 LibreOffice로 다시 계산해 화면과 대조 |
| `scripts/check-python.py` | 화면에 접어 둔 Python 코드를 페이지마다 실행해 오류 없이 끝나는지 확인 (numpy·scipy 필요) |
| `.github/workflows/checks.yml` | PR과 main에 올릴 때마다 계산 검산·사이트 점검·Python 실행을 자동으로 돌림 (GitHub Actions) |
| `scripts/stamp-dates.py` | 바닥글의 최종 업데이트 날짜 찍기: 바뀐 파일은 오늘, 그대로인 파일은 마지막 커밋 날짜 |

## 고친 뒤 점검 순서

```bash
python3 scripts/build-site.py    # 메뉴·모음·읽는 경로·하단 연결 다시 만들기
node assets/checks.js            # 계산 검산 452개
node scripts/check-site.js       # 사이트 점검 30개
node scripts/qa.js --axe         # 화면·접근성 점검 (Playwright, npm i --no-save axe-core)
python3 scripts/stamp-dates.py   # 바닥글 페이지 수정일(데이터 기준일이 아님. 리포트의 자료 기준 시점은 표지에 적음)
```

- 계산 검산은 숫자가 맞는지, 사이트 점검은 페이지들이 서로 맞는지, 화면 점검은 실제 브라우저에서 깨지지 않는지를 봅니다.
- 접근성 자동 검사 기준은 WCAG 2.1 A·AA와 모범 사례 규칙이고, 35개 페이지를 밝은·어두운 화면으로 검사해 위반 0건을 유지합니다. 자동 검사가 모든 접근성 문제를 잡는 것은 아닙니다.
- 링크 미리보기 이미지와 경력 요약 PDF는 내용이 바뀔 때만 `node scripts/make-og.js`, `node scripts/make-profile.js`, `node scripts/make-intro.js`로 다시 만듭니다.

## PDF 내보내기

```bash
node scripts/export-pdf.js pdf
```

- Playwright(Chromium)로 화면을 열어 탭·접힌 영역을 모두 펼친 뒤 찍습니다. 합본에는 python3와 pypdf가 필요합니다.
- 쪽 나눔은 화면 배치로 직접 계산해 넣습니다. 카드·그래프·표의 행이 쪽 사이에서 잘리지 않고, 제목이 쪽 끝에 홀로 남지 않으며, 한 쪽보다 긴 표는 행 단위로 나뉘고 다음 쪽에 머리글이 다시 붙습니다.
- `pdf/pages.json`의 예상 쪽수(`plan.pages`)가 실제 PDF 쪽수와 같으면 계산대로 나뉜 것입니다.
- `node scripts/export-pdf.js pdf-pick --pick`은 대표 화면 4개(홈, 업종별 재무제표 읽기, M&A 사례, ㈜LG 공시값을 넣은 지주사 포트폴리오 가치)만 표지·목차와 함께 `이기표_포트폴리오_대표선별.pdf`로 묶습니다.

## 원칙

- 도구의 예시 수치는 모두 가상이며, 회사 내부 자료는 쓰지 않았습니다. 기업 분석 리포트는 공개 공시 숫자만 씁니다.
- 계산 기준은 각 도구 아래에 공개합니다.
- 설치 없이 브라우저에서 실행되고, 입력값을 외부로 보내지 않습니다.
- Claude, Cursor 같은 AI 코딩 도구로 만들고 계산 결과는 직접 검산했습니다.
