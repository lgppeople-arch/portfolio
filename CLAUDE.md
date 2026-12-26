# 작업 안내 (Claude Code용)

이 저장소는 이기표 재무기획 포트폴리오(GitHub Pages)입니다. 페이지를 고치거나 더할 때 아래 순서를 지킵니다.

## 고친 뒤 반드시 돌릴 것

```
python3 scripts/build-site.py   # 메뉴·모음·읽는 경로·하단 '이어서 볼 것'을 site-map.json에서 다시 만든다
node assets/checks.js           # 계산 엔진 검산 (현재 433개)
node scripts/check-site.js      # 사이트 구성 검사 (현재 30개, 화면 SQL 대조·검산 개수 문구 포함)
```

## 사이트 구조 (2026-12-09 직무 다섯 갈래로 재분류)

- 메뉴: 직무 다섯 갈래 드롭다운(전략 / 재무 / 경영관리 / 관리회계 / 플러스알파) + 직무 지도 + 검산 + EN. `site-map.json`의 `roles[].groups`가 메뉴이고, 페이지마다 `role`(갈래)과 `kw`(채용 공고 키워드, `roles[].kw`의 말만)를 둔다. 경계: 전략 = 산업·경쟁사 리포트, 투자타당성·사후관리, M&A / 재무 = 자금·자본구조·환헤지·가치평가·제도 / 경영관리 = 계획하고 관리하는 일(사업계획·예산, 예실, KPI·MBO, 경영보고, 전결) / 관리회계 = 숫자를 쪼개고 계산하는 일(원가·배부, 사업부 손익, 손익추정, 캐시플로우) / 플러스알파 = 반도체 연구과제와 방법 노트.
- `tools/roles.html`(직무별 역량 지도)의 표는 build-site.py가 `roles[].kw`(키워드, 홈에 공개한 경력 근거)와 페이지 `kw`에서 만든다. 경력 근거 칸에는 홈에 이미 공개한 문장만 쓰고, 없으면 빈 문자열로 둔다(표에 '보강할 곳'·'구현만'으로 나온다). 키워드는 그 페이지에서 실제로 계산·분석한 것에만 붙인다.
- `pages` 순서가 중요도 순이고, `star`는 모음의 '먼저 볼 것' 6개, `research`는 아직 기초 단계인 연구과제(카드에 '연구과제' 표시).
- 컨설팅 방식 사례 `case-capex.html`(전략, 2026-12-09): 관리회계 세 도구(forecast·co-close·cashflow)의 가상 회사를 한 회사로 묶어 가설을 판정한다. 근거 숫자는 화면에서 세 엔진으로 다시 계산하므로, 세 엔진의 자료를 바꾸면 이 페이지의 문장(권고 1~3, Expert 해석)도 다시 확인한다. 컨설팅 회사 경력으로 읽히지 않게 첫머리의 '이 페이지의 성격' 상자를 둔다.
- AI 활용 사례 `ai-workflow.html`(플러스알파 노트, 2026-12-09): 검산 개수(433·30)·Python 블록 92·커밋 112·PR 39는 기준일 숫자다. 검산을 더하면 이 페이지의 숫자와 기준일도 고친다. 3절 표에는 저장소에서 실제로 있었던 일만 쓴다.
- 나우라·커마텍 공시 분석 `naura-kematek.html`(전략, 2026-12-22): 회사 숫자는 `assets/data/cnequip.js`에 쪽수와 함께 둔다. 분기 공시가 나오면 `is`·`dev`·`rdTotal`·`bal`을 갱신하고 본문·영어 요약·Expert 문장의 숫자를 함께 고친다. 중국 기준 영업이익(营业利润)은 쓰지 않고 `CnEquip.core`로 다시 계산한다. 히터 단가·고객별 매출은 전환사채 심사 회신(2025년 9월까지)에만 있으므로 새 값이 없으면 그대로 둔다. 히터 이익률 74%는 역산이며 회사가 밝힌 숫자가 아니라고 적는다. 증설 사업의 투자 시점·운전자본은 가정이다.
- 영어 요약(2026-12-09): 주요 페이지 18곳(먼저 볼 것 6개 + bu-pl·co-close·forecast·cashflow·case-capex·cxmt·coway·dsme·naura-kematek·capex-postmortem·profit-var·mgmt-methods)의 첫머리에 `<aside class="en-sum" id="s-en" lang="en">`를 둔다(스타일은 site.css 끝). 숫자를 바꾸면 영어 요약의 숫자도 고치고, `en.html` 목록도 함께 맞춘다.
- CXMT 공시 분석 `cxmt.html`(전략, 2026-12-22): 회사 숫자는 `assets/data/cxmt.js`에 쪽수와 함께, 2026년 단가·웨이퍼 투입 능력처럼 공시가 아닌 값은 "추정"으로 둔다. 분기 공시가 나오면 `is`·`bs`·`q1`·`gm3q26`과 `path`를 갱신하고 본문·영어 요약·Expert 문장의 숫자를 함께 고친다. 중국 기준 영업이익(营业利润)은 쓰지 않고 `Cxmt.core`로 다시 계산한다. "중국 증설" 표는 `memscen.js`를 화면에서 바로 돌리므로 모형이 바뀌면 "단계 하나가 4~5%" 문장을 확인한다.
- 코웨이 기업분석 `coway.html`(전략 리포트, 2026-12-22): 자료와 모형은 `assets/engines/coway.js`의 `DATA`·`BASE`에 있다. 분기 실적이 나오면 `q`·`qop`·`qnd`·`ltm`·`fl`·`lease`·`m9`를 갱신하고, 문장 속 숫자를 잠근 검산(묶음 "코웨이")이 실패하는 곳의 문장을 고친다. 회사 전망·목표주가·매매 의견은 쓰지 않는다.
- 코웨이 IR·분기보고서·한화투자증권 리포트 반영(2026-12-24): `#s-fund`(회사채 금리·만기), `#s-q`(1~9월과 3분기를 나란히), `#s-over`의 본사 외상, `#s-street`(증권사 전망), Expert E5(평균 조달금리). 자료는 `DATA.cost3`·`raw`·`bonds`·`fund`·`hq`·`credit`·`street`. 분기보고서가 나오면 회사채 표(채무증권 발행실적), 특수관계자 채권, 원재료 단가, 손실충당금을 바꾼다. 증권사 원문은 싣지 않고 이익·빚 추정치와 의견만 출처를 밝혀 `#s-street`에 두며, 새 리포트가 나오면 `street`의 세 시점을 바꾼다. 국내 "판매"에는 재렌탈이 들어 있으므로 줄고 느는 것을 말할 때 신규 렌탈과 나눠 쓴다. 3분기 석 달의 금융리스·서비스 매출 구분은 상반기 재분류로 보여 쓰지 않는다. 일회성 손상 114억(증권사 집계)은 `BASE`에서 빼지 않고 민감도로만 적는다.
- 코웨이 경쟁사·대외환경(2026-12-23): `#s-my`(말레이시아 성장의 환율 몫, 쿠쿠 말레이시아의 심사 강화), `#s-rival`, `#s-ways`, `#s-env`(충격 시험과 방아쇠). 자료는 엔진 `DATA.fx`(월평균 환율)·`oq`(말레이시아·태국 분기 매출)·`cuckooMy`·`lg`·`models`, 충격의 크기는 `SHOCKS`. 분기마다 환율 월평균과 `oq`를 넣고, 금리·규제·국내 경쟁 표의 숫자는 화면에서 손으로 고친다. 수수료율 충격은 늘어난 판매뿐 아니라 지금 판매분에도 걸리므로 `m`과 `E`를 함께 바꾼다.
- 코웨이 쉬운 글(2026-12-23, Paul: "글이나 그래프가 잘 이해가 안가"): 본문은 `#s-words`의 말(받을 돈·이익·현금·빚·빚 배율·등급 배율·회수율·넘기기)만 쓰고 회계 용어는 Expert에만 둔다. 구역은 한 줄 답 `.ans`로 시작하고, 그림마다 범례 + `p.how`(읽는 법) + `p.say`(결론)를 둔다. 빚 배율(순차입금 ÷ 영업이익, 목표 2.5배)은 주황, 등급 배율(총차입금 ÷ EBITDA, 선 3.0배)은 파랑으로만 그린다. 긴 표는 `details.more`로 접는다. 가로 막대 그림은 `coway.js`의 `hbars()`를 쓴다.
- 코웨이 해외 경쟁사(`#s-global`, `#s-ways`): 자료는 `DATA.models`(여섯 회사)·`myAcc`·`us`. 프리모(PRMB)·업바운드(UPBD)·샤크닌자(SN)·A. O. 스미스(AOS)는 SEC 8-K·10-Q가 원문이다. 2025년 연간 실적은 2027년 2월 말 새 8-K가 나오면 바꾸고, 나라별 표(`#t-arena`)와 "배울 것 세 가지"의 숫자는 화면에서 손으로 고친다.
- 업종 대 실력 `profit-var.html`(전략, 2026-12-24, 2026-12-25 정정): 헨더슨 1법에는 같은 회사가 여러 해 나오는 몫을 반드시 뺀다(`firmRepeats`, 부트스트랩도 회사 효과를 여러 해에 그대로). 첫 판의 업종 7.2%·업종×연도 0.8%·과대추정 6.6배는 틀린 값이라 인용하지 않는다. 45.5%는 '3년 뒤에도 남는 회사 간 차이'이며 영구 효과의 위쪽 값이다(6년 기준 약 29%). 업종별 순위 유지는 해를 섞은 상관(`corr3`)이 아니라 같은 해 안 순위 상관(`rank3`)으로 말한다. 회사 ID가 없어 회사별 관측 수는 어림이다. 본문·영어 요약의 숫자는 손으로 쓴 값이라 `examples/profitvar/analyze.py`나 엔진을 바꾸면 `PY_REF`와 함께 고친다.
- Python과 JS가 같은 식을 쓰면 식이 틀려도 서로 일치한다. 새 추정식을 넣을 때는 참값을 정한 가상 자료에서 그 값을 되찾는 검산을 함께 단다.
- 투자 되짚기 `capex-postmortem.html`(전략, 2026-12-24): 날짜·금액·가동률·출처는 `assets/engines/capexpost.js`의 `DATA`에 있다. 국내 정정 공시 본문은 직접 읽지 못해 보도로 옮겼다(원문 PDF가 생기면 바꾼다). 서산 투자 기한이 2026-12-31이라 새 정정이 나오면 `projects`·`fixes`·`seosan`과 "세 번이 0~9일" 문장(표지 카드, `#s-late`, 영어 요약), `#s-watch`를 함께 고친다. SK온 가동률은 누적 평균만 공시되므로 분기 값은 되푼 계산이라고 적는다. 수요가 어긋날 확률 30%·회수율 20%·할인율 8%·금리 5%는 가정이다. 회사가 규정을 어겼다거나 늦게 알렸다고 쓰지 않는다.
- 대우조선해양 `dsme.html`(전략, 2026-12-26): 숫자는 `assets/engines/dsme.js`의 `DATA`에 접수번호와 함께 있다. 처음 공시한 숫자와 두 번의 정정을 섞지 않는다(표·그림 제목에 어느 공시인지 적는다). 분식에 관한 말은 정정 공시, 증권선물위원회 조치, 대법원 판결, 감사원 발표로 확인된 것만 쓰고, 개인 이름은 쓰지 않으며 동기를 짐작하지 않는다. 기관마다 금액이 다르므로(별도·연결, 대상 연도) `#s-fact` 표처럼 기준을 함께 적는다. 비교 회사(삼성중공업·현대중공업)와 13곳의 적자는 분식을 뜻하지 않는다고 적는다. 신호 시험의 미리 정한 기준은 '2년 안에 영업적자'이고 유의하지 않다. 1년 기준 0.026은 나중에 본 값이라 결론으로 쓰지 않는다. 2025년 실적을 넣으려면 `panel`의 배열을 한 칸 늘리고 검산·본문·영어 요약의 횟수를 함께 고친다. 감사원 보도자료 첨부(한글 파일)는 읽지 못해 보도로 옮겼다.
- 연구과제: mna-screen(점수 백테스트 전), equip-map(정성 점수), reading(요약 중심), ideas(실행 전 제안). 숫자로 검증되면 `research`를 빼고 해당 메뉴로 옮긴다.
- 합친 페이지 4건: capex-kit ← post-review(네 번째 탭 `#post`), equip-map ← parts-map(2부 `#s-parts`, 겹치는 id는 `p-`·`s-p-` 접두사), charts ← deck(앞부분 `#s-pyr`, 점검표 `#s-deck-check`), ideas ← idea-vibe·stats·bold(`ideas.html?c=vibe|stats|bold`).
- 옛 주소 6개는 `<meta name="moved-to">`가 있는 안내 페이지로 남겨 새 위치로 넘긴다. build-site.py는 이 파일을 건너뛰고, check-site.js는 noindex와 넘기는 곳이 실제로 있는지, 그리고 다른 페이지·스크립트가 옛 주소를 가리키지 않는지 본다. 새로 링크할 때는 옛 주소를 쓰지 않는다.

## 화면 디자인 v3 (2026-12-22)

- 기준: 색이나 글꼴만 바꾸는 개편은 하지 않는다. 그림은 장식이 아니라 그 페이지의 실제 숫자로 그린다.
- 파일: 공통 틀은 `site.css`(끝의 v3 블록)와 `ui.js`(찾기, 접기, 손잡이, 따라오는 결과 줄, 핵심만 보기), 모음은 `hub.css/js`, 홈·영문 홈은 `home.css/js`, 리포트는 `report.css/js`. `theme.js`가 `ui.js`를 불러온다. 직무 색은 `--c-strategy/finance/mgmt/mgmtacct/plus`와 `r-<갈래 id>` 클래스로만 쓴다.
- 모음의 노선도·읽는 경로, 페이지 위의 노선 띠(`build:line`), 찾기 목록(`assets/site-index.js`)은 build-site.py가 site-map.json으로 만든다. 노선도에는 짧은 이름 `short`(8자 안팎)를 쓰고, 없으면 `nav`나 `title`을 쓴다. 제목에 없는 말로도 찾게 하려면 `find`에 적는다. 모음 카드는 `star`가 붙은 큰 카드를 앞에 모으고, 노선도의 칸 수(`--ln`)는 역이 가장 많은 노선에 맞춘다.
- 상단 메뉴의 펼친 상자(`.nav-m`)는 칸 너비를 글에 맞추고 긴 제목은 칸 안에서 줄을 바꾼다. 화면 밖으로 나가면 `theme.js`의 `placeMenus()`가 안쪽으로 옮긴다. 메뉴에 항목을 더하면 `scripts/qa.js`가 겹침·잘림을 잡으므로 너비를 숫자로 고정하지 않는다.
- 리포트 표지는 `Report.heroFig(hero, {type: "bars"|"rows"|"lines", title, unit, data|series, dec, note})`로 그 리포트의 결론을 보여 주는 숫자 하나를 그린다. 값은 페이지의 자료나 엔진에서 읽고 손으로 옮기지 않는다. `Report.flows`(장식 물결)는 새로 쓰지 않는다.
- 카드 그림 `assets/thumb/<이름>.webp`: `NODE_PATH=/opt/node-tools/node_modules node scripts/make-thumbs.js <이름>`. 첫 그래프가 알맞지 않으면 스크립트의 `PICK`에 선택자를 적는다. 그림이 없으면 카드와 영문 목록은 글만 나온다.
- 접힌 구역(영어 요약·계산 기준·Expert)은 `display: none` 대신 높이만 0으로 둔다(안의 그래프가 폭을 재기 때문). 인쇄·PDF·`?open=all`에서는 `UI.openAll()`이 모두 편다.

## 쉬운 읽기와 핵심 먼저 보기 (2026-12-23, Paul의 선택)

- 먼저 보는 사람은 채용 담당자다. 홈 첫 화면은 경력 요약, 업무 사례, 대표 결과물 세 곳으로 바로 가는 목록(`.start`)을 둔다.
- 긴 리포트는 `<div class="rpt-body" data-long>`로 두면 핵심만 보이는 상태로 열린다(samsung, sectors, mem-scenario, coway, semi-cos, equip-map, cxmt, naura-kematek, capex-postmortem, dsme). 구역마다 제목, `.ans`(없으면 첫 문단), 첫 그림만 남고 나머지는 '자세히 보기'로 펼친다. 조작 칸이나 꼭 보여야 할 표에는 `data-keep`을 붙인다. 그림이 없는 구역은 첫 표·목록(PC 1,000px, 휴대폰 480px보다 낮은 것)을 대신 남기고, 가릴 것이 180px보다 적으면 접지 않는다. 제목과 버튼만 남는 구역이 생기면 `data-keep`으로 하나를 남긴다. 가장 중요한 화면은 PC다(Paul). 읽는 사람이 고른 보기는 `rpt-view`(localStorage)에 남고, 인쇄·PDF·`?open=all`에서는 모두 펼친다.
- 쉬운 글: 구역 제목 바로 뒤에 `<p class="ans">`(한 줄 답), 그림 제목 뒤에 `<p class="how"><b>읽는 법</b>…</p>`, 그림 뒤에 `<p class="say"><b>결론</b>…</p>`. 스타일은 `report.css`. 2026-12-23에 Paul이 네 편(coway, samsung, sectors, mem-scenario)을 보고 "맘에 들어"라고 해 리포트 전체(17편)에 넣었다. 요약 카드만 있는 "요약" 구역과 Expert에는 넣지 않는다. 읽는 법은 그림 제목 바로 뒤, 결론은 출처 줄(`.fig-s`) 바로 앞에 둔다. 조작 칸이 있는 그림의 결론은 "처음 조건에서는"처럼 어느 화면의 숫자인지 밝힌다. 새 리포트에도 처음부터 넣는다. 이 문장 속 숫자는 손으로 쓴 값이므로 자료나 모형을 고치면 함께 고친다. mem-scenario의 문장은 읽는 사람이 조합을 바꿔도 맞도록 '중심 시나리오' 기준으로 쓴다.
- 넓은 표(PC·휴대폰)와 휴대폰의 그림은 `UI.swipe`가 옆으로 미는 안내를 붙이고, 고정 폭 그림은 글자가 읽히는 크기로 둔다. 줄이면 안 되는 그림은 `data-nofit`.
- 따라오는 결과 줄(`.rbar`)은 값을 바꾼 뒤에만 뜬다.
- 표기: 섀플리, 듀폰 분해, D램, '조원·억원·만원'(붙여 쓰기). 화면 글에는 모형 판 번호(v2.5 등)를 쓰지 않는다. 표지의 분류 이름(`rpt-tag`)은 한국어로 '기업 분석 · …'처럼 쓴다.

## 화면의 SQL (2026-12-09 시작)

- 관리회계 페이지는 단계마다 같은 결과를 내는 SQL을 `<details class="sqlq" data-q="q1">`로 붙인다. SQL 문과 표(DATA)는 엔진에 두고(`SQL`, `SAVE_AS`, `expected()`), 화면은 `assets/sqlrun.js`가 sql.js(`assets/vendor/sql-wasm-inline.js`, MIT, 첫 실행 때만 불러옴)로 돌려 엔진과 대조한다.
- `scripts/check-sql.py`가 엔진 목록(ENGINES)의 SQL을 DuckDB(설치돼 있으면, 아니면 내장 SQLite)로 실행해 `expected()`와 맞춘다. check-site.js가 이것을 부른다. SQL은 DuckDB·SQLite 양쪽에서 도는 문법만 쓴다(재귀 CTE에서 같은 표를 두 번 참조하지 않기, 정수 나눗셈 피하기 위해 `* 1.0`). `SQL_ENGINE=sqlite python3 scripts/check-sql.py`로 SQLite만 따로 시험할 수 있다.
- 넣은 곳: co-close(q1~q8), forecast(q1~q4, 10~12월 추정 표 forecast_q4는 엔진이 기본 가정으로 만들어 DATA에 넣는다), cashflow(q1~q3, 분기 증감은 LAG), bu-pl(q1~q3).

## 페이지를 더하거나 뺄 때

1. `scripts/site-map.json`에 페이지 항목, 메뉴, 읽는 경로를 넣는다. 메뉴와 경로를 직접 HTML에서 고치지 않는다.
2. 카드 그림을 `make-thumbs.js <이름>`으로 먼저 만들고, `scripts/make-og.js`와 `scripts/export-pdf.js`의 목록에 넣어 미리보기 이미지 `assets/og/<이름>.png`를 만든다. site-map 항목에는 노선도용 `short`를 적는다.
3. 계산이 있으면 엔진은 `assets/engines/`에 UMD로 두고, `assets/checks.js`와 `tools/checks.html`에 검산을 단다.
4. `README.md` 표와 `scripts/profile.html`의 개수 문구를 맞춘다.

## SAP CO 월마감의 재고 (2026-12-23)

- co-close 5단계 `#s-inv`(자재원장·재공품·제품·저가법·실사)와 8단계 `#s-rec`(관리손익 → 재무회계 이익 다리, 추가 생산). 구역 id `s-5`(CO-PA)·`s-6`(이전가격)은 밖에서 거는 링크 때문에 그대로 두었고 화면 번호는 6·7단계다.
- 1~4단계와 CO-PA는 '이번 달 제조원가 = 이번 달 비용'인 관리손익(610.0)이고 재고 차이는 8단계에서만 더한다. 그래서 case-capex가 쓰는 숫자는 바뀌지 않는다.
- 원가 흐름도 `#s-flow`(2026-12-23): 엔진 `flow(d, R)`가 마디와 흐름을 만들고 `advviz.js`의 `sankeyLayout`으로 놓는다. 열을 건너뛰는 흐름은 지나가는 자리(`via`)를 두어 일곱 열의 합이 모두 1차 원가 + 직접재료(3,510)다. 관리손익 기준이라 재고(5·8단계)는 그리지 않는다.
- 엔진 `inventory(d, R, basis, extra)`: basis normal(정상 조업도, 재무회계)·actual·var. 원재료 실제단가 × 출고량이 `product.material`과 같아야 하므로 `raw_material`을 바꾸면 검산이 잡는다. 재고 자료를 바꾸면 영어 요약(605.9·79.4·113.0·157.2)과 Expert E3 문장·Python 값도 고친다.
- 매뉴얼 `tools/sap-co-manual.html`(노트, 2026-12-23): 시스템에서 돌리는 절차 10단계. 공장 숫자는 손으로 적지 않고 `<b data-v="이름">`에 두면 `assets/sap-co-manual.js`가 엔진 값으로 채운다(HTML 안의 숫자는 스크립트가 없을 때의 값이라 엔진을 바꾸면 함께 고친다). 계산은 `assets/engines/sapmanual.js`(stages·split·late).
- 매뉴얼에 T-Code나 Fiori 앱을 더할 때는 SAP 공개 문서로 확인하고 `#s-src`에 출처를 적는다. 확인하지 못한 것은 못 했다고 쓴다. 특정 회사의 화면 이름과 면접용 문구는 쓰지 않는다.

## 사업부 손익배부 (2026-12-23)

- `tools/bu-pl.html`(관리회계 도구), 엔진 `assets/engines/bupl.js`(BuPl), 화면 `assets/bu-pl.js`, Expert `assets/expert-bu-pl.js`. 가상 회사(사업부 넷, 억원)라 co-close·mgmt-kit의 숫자와 이어지지 않는다.
- 겹치지 않게 나눈 범위: 공통부서끼리 주고받는 배부(직접·단계·상호)는 mgmt-kit, 원가센터 마감과 이전가격 방법은 co-close, 비용 묶음별 기준·배부율·철수 판단은 이 페이지.
- 그림의 결론 문장은 입력에 따라 다시 쓰이지만, 영어 요약과 Expert 해석의 숫자는 손으로 쓴 값이다. 엔진 자료를 바꾸면 묶음 "사업부 손익배부"의 검산이 실패하는 곳부터 고친다.
- 배부 기준의 중심은 인원, 연구 프로젝트, 공정별 투입시간, 매출액이다(2026-12-23). 숫자는 모두 가상이고, 화면에는 특정 회사의 기준이라고 쓰지 않는다. 공용 공정 세 줄은 엔진 `process()`가 공정별 단가와 총시간 단가를 견준다.
- 철수하면 줄어드는 비율과 분석실 원가의 0.6제곱은 가정이다. K-IFRS 1108호 문단 번호는 원문을 대조하지 못해 적지 않았다.

## 사내 공유용 미러(2026-12-03)

- `python3 scripts/make-mirror.py` → `dist/mirror/`와 `dist/업무도구_아이디어_모음.zip`(dist/는 저장소에 올리지 않음).
- 실무 도구·아이디어·업무 노트만 담고(메모리 시나리오 제외), 경력 문구·경력 요약 PDF·'이어서 볼 것'·포트폴리오 주소(og 메타 포함)·제외 페이지 링크를 뺀다. 인터넷 주소 없이 파일로만 공유한다.
- 페이지를 고치거나 더하면 다시 실행하고, 출력의 CHECK 줄이 없어야 한다.
- 비공개 저장소 lgppeople-arch/fp-toolkit(2026-12-04)에 같은 결과물을 올린다: `dist/mirror/`의 내용으로 그 저장소의 README.md·.gitignore·.github/를 뺀 파일을 바꾼 뒤 커밋·푸시한다. 푸시하면 그 저장소의 Actions가 비밀번호(저장소 비밀 값 SITE_PASSWORD)로 암호화해 Cloudflare Pages에 올린다. 비밀번호는 사용자만 다루고 대화·저장소에 쓰지 않는다. 새 페이지에 경력·구직 문구가 있으면 transform()에 손질을 더한다.

## Expert 구역(리포트 맨 아래의 고급 분석, 2026-11-30 시작)

- 각 리포트·분석의 맨 아래(출처 구역 뒤)에 `<section id="s-expert" class="expert" data-toc="Expert: 뒤의 수학" data-group="Expert">`를 둔다.
- 분석마다 질문(`.xq`) → 수식(`.xeq`, 행렬 표기) → 숫자 요약(`.xstat`) → 그림 → 해석(`.xread`, 한계 포함) → 같은 계산의 Python 코드(`details.xcode`) 순서로 쓴다.
- 계산은 `assets/engines/expert.js`(ExpertMath: 표준화·상관행렬·고유분해·주성분·기울기·회귀·VIF·중간점 분해·로그 분해·분산 분해·코사인 유사도·자기상관 주기·야코비·겹친 회귀 F 검정·섀플리 R²·FWL·잔고 다리 섀플리·물량·믹스·비율 분해·노이만 급수·영향점(지렛값·쿡의 거리)·관리도 평균 런 길이·Mapper(위상 자료 분석)와 공동 소속 행렬·고전적 다차원척도·로그정규 부분 기댓값·직선 아래 포락선·정규 최댓값의 기댓값·로그정규 콜·소볼 1차 민감도 지수·배부 기준 이동(allocShift)·조업도 활동단가(capacityRate)·두 요인 분해(twoFactorSplit)·추정 오차 요약(forecastStats)·자체 조달 성장률(selfFundGrowth)·목표까지 기간 수(periodsTo), 설비투자 기대 NPV의 닫힌 식은 `capexmc.js`의 expectedNpv, 회귀는 `assets/stats.js` 사용), 그림은 `assets/expert.js`(Expert: heatmap·coefPlot·scatter·biplot·bars), 페이지별 스크립트는 `assets/expert-<이름>.js`.
- 스타일은 `assets/site.css`의 Expert 블록(리포트·도구 공용, 도구 페이지용 그림 틀 포함). 페이지에 `stats.js` → `engines/expert.js` → `expert.js` 순서로 싣는다.
- 해석 문구는 그림을 렌더링해 실제 모양을 확인한 뒤 쓴다(확인 없이 쓴 해석이 틀린 적이 있음).
- 넣은 곳: semi-cos(태그 주성분, 이익률 회귀·잔차, Mapper 72번 안정 묶음과 섞은 태그 대비 검정), mem-scenario(상관·촐레스키·고유값, 기울기 벡터와 선형 근사), equip-cos(지표 상관·주성분 바이플롯, 영업 레버리지 회귀), samsung(부문 이익 중간점 분해, 비용 회귀와 구조 변화, ROE 로그 분해), sectors(자산 구성 코사인 유사도·주성분, ROE 로그 분산 분해), semi-cycle(자기상관 주기와 시차 회귀·지속도, 탄력성 야코비와 고유분해), equip-map 2부(옛 parts-map: 수익성 가중치 몬테카를로 순위 안정성, 역량 인접성 행렬 겹침과 A p), equip-map(평가 점수 상관·주성분, 참여 행렬로 본 업체 노출과 겹침), trade-lead(여섯 계열 상관·주성분, 그레인저 인과 F 검정), capex-panel(프리시-워-러벨 부분 회귀·VIF, R² 섀플리 분해), mna-screen(일곱 지표 상관·고윳값 참여비, 지분과 EV/EBIT 부분 회귀), ma-case(합병비율 가치 이전 야코비, 수주잔고 다리 섀플리 분해), reading(전력 전망 로그 경로와 두 배 기간, 6,000억 달러 질문의 탄력성), fsa(세 재무제표 모형의 동인 탄력성 야코비, ROE 듀폰 로그 분해), kpi-tree(섀플리 값의 중간점 기울기 근사, 말단 지표 상호작용 행렬), plan-risk(델타 방법 분산·오일러 기여, 하위 5% 경로의 평균 충격), budget-opt(배낭의 LP 완화·쌍대 가격, 예산별 최적 조합의 비단조성), pl-report(물량·믹스·비율 분해, 추정 방식 이동 원점 백테스트), mgmt-kit(상호배부의 노이만 급수와 순이전 항등식, 경제적 주문량 비용 곡선의 평평함), cost-stats(원가 회귀의 지렛값·쿡의 거리와 증설 구조 변화, 슈하트 대 EWMA 평균 런 길이), mbo-kpi(평가자 보정이 지우는 분산과 등급 이동, 구간 점수의 기울기와 다음 등급까지 거리), cash-13w(최저 잔액의 포락선 기울기와 회수 지연 계단, 위험 출처와 243가지 지연 상태의 정확한 분포), capital(최적 부채의 일계 조건과 음함수 정리 탄력성, 5년 변동성의 카이제곱 구간과 t 예측분포), doa(로그정규 금액 분포의 건수·금액 몫, 결재 비용·손실 아래 포락선의 최적 한도), capex-kit(판매량 천장을 콜옵션으로 본 기대 NPV 닫힌 식, 단계 투자 옵션가치의 나눠 짓는 비용과 정보의 가치), capex-kit 사후관리 탭(옛 post-review: 램프업 부진의 베이즈 신뢰도와 재추정에 숨은 가정, 확정된 몫과 승인 NPV로 돌아가는 거리), asset-kit(손상까지 남은 거리와 할인율·영구성장률 경계의 음함수 기울기·듀레이션, FCF = IC(ROIC − g)와 운전자본 개선이 옮기는 자체 조달 성장률), ma-process(경쟁입찰 승자의 저주와 정규 최댓값 순서통계량의 상한 가격, 기대가 다른 두 사람에게 언아웃 콜옵션의 값), ma-valuation(영구가치 가치동인 공식에서 성장이 가치를 만드는 조건과 출구배수에 숨은 g·RONIC, 가정 8개의 소볼 1차 지수 분산 분해), holdco-nav(㈜LG 공시값의 스텁 가치와 상장 지분에 매긴 할인, 지분 매각·자사주 매입의 양도세 누수율 손익분기), fx-hedge(무산 가능한 인수대금의 최소분산 헤지 비율 = 종결 확률과 딜 컨틴전트의 값, 환율 경로 공분산으로 본 12개월 헤지 배분과 예산 미달 확률), co-close(판관비 배부 기준을 바꿀 때 옮겨 가는 이익 = 풀 × 총변동거리와 K3 ABC 몫의 활동별 분해, 조업도와 활동단가 r = v + F/q·유휴 원가·탄력성, 팔지 않은 한 개의 이익 min(f, NRV − v)와 재고에 실린 고정비), forecast(달러 순단가·환율 두 요인 분해의 순서 의존·상호작용·섀플리와 환율 민감도, 시차별 추정 편향 t 검정·테일의 U·FVA), cashflow(자체 조달 성장률 g* = (EBITDA − 세금 − 설비투자) ÷ NWC와 분기별 성장·일수 효과, 성장·일수 분해의 순서·기간·경로 의존), case-capex(자체 조달 성장률 지도: 설비투자 감속 × 매출채권 일수, 병목 가동률이 90%·100%에 닿는 분기), cxmt(물량을 모를 때 가격 몫의 부분 식별, 로그정규 가격 경로와 내려가는 손익분기 가격의 경주, 비트 공급의 곱셈 구조와 장비 규제), coway(채권 재고–유량의 정상상태·한계 배율과 이론 회수율, 리스 내재이자율과 금융 마진, 판매 코호트로 푼 만기, 등급선 3.0배까지 가장 짧은 충격 조합(1차 신뢰도법), 만기마다 새 금리로 바뀌는 평균 조달금리와 본전 금리), naura-kematek(연구비 자산화의 안정 상태 상각 비율, 두 평균으로 푸는 히터 이익률과 단가 인하, 증설 사업 내부수익률의 판매량·가격 지형), capex-postmortem(누적 평균 가동률에서 분기 값 되풀기, 신호가 틀릴 때 단계 투자의 추가 비용 한도), bu-pl(단일·이중 배부율의 편미분과 회사에 손해인 외주, 따로 차릴 때의 원가와 견준 코어 조건·섀플리 값), profit-var(회사 반복을 반영한 헨더슨 1법과 부트스트랩 구간, 표준편차 비중·규모 통제), dsme(예정원가 오차가 누적 이익으로 번지는 닫힌 식과 매출로 되푼 축소율, 신호 시험의 피셔 정확검정·정확 구간).
- 위상 자료 분석(Mapper)은 의미 있는 구조가 나오는 곳에만 넣는다. 2026-11-30 시험: semi-cos 태그(안정 쌍 268 대 섞은 자료 20~66)는 넣음, mna-screen 일곱 지표·capex-panel 관측치는 섞은 자료와 구분되지 않아 넣지 않음.
- 남은 곳: 계획에 있던 곳은 2026-11-30에 모두 넣음. Expert 구역이 없는 페이지는 ledger-report(구역 추가 진행 중), charts, guide, ideas, pro-methods, rules-note, stats-notes(안내·노트·아이디어 성격)와 index·checks·sources. 한 페이지에 Expert 구역은 하나이며, 합친 페이지는 두 분석을 E1~E4로 이어 붙였다.

## 최근 변경: 메모리 사이클 시나리오 가치평가 v2.4 (2026-12-01)

- v1(2026-11-20, 변수 8개)을 v2로 다시 설계했고, v2.1에서 수요·공급 중심값을 증권사 수급 표로, 2027 가격을 TrendForce 경로에 맞추고 환원 중립성을 넣었습니다(설계 문서 0절). v2.2에서 기준주가 11.25 종가, CAPM 자기자본비용, 외국인 수급 분석(examples/memflow)을 더했습니다(0-1절). v2.3에서 HBM 점유율 중심을 3Q26 실제·UBS·번스타인 전망에 맞추고, 엔비디아·네오클라우드 고객 구성 보정과 웨이퍼 전환을 넣었습니다(0-2절). v2.4에서 메모리 가격 설명 방법 7개 비교(Micron 10-K 20년 표본 밖 검증), 수급 요인(금리·반도체 심리·변동성·환율 회귀와 섀플리 R²), 정부 정책(증안펀드·세제)을 넣었습니다(0-3절).
- 파일:
  - `tools/mem-scenario.html`: 화면(리포트 형식)
  - `assets/mem-scenario.js`: 화면 스크립트
  - `assets/engines/memscen.js`: 계산 엔진
  - `docs/mem-scenario-model.md`: 모형 설명
  - v2.4: `assets/engines/memdrivers.js`(엔진), `assets/data/mem-drivers.js`(자료, `examples/memdrivers/build.py`), `assets/mem-drivers.js`(화면)
- 내용:
  - 변수 9개 × 5단계(1,953,125개 조합)를 고릅니다.
  - 범용 D램·HBM·낸드의 수요·공급을 따로 세우고, HBM 웨이퍼 잠식을 넣었습니다.
  - 이어서 LTA → 회사별 제품 손익 → 잔여이익모델 적정주가를 계산합니다.
  - 대표 시나리오 5개, 상관을 넣은 몬테카를로(가우스 코퓰러), 주가 역산을 함께 보여 줍니다.
- 모형을 고치기 전에 `docs/mem-scenario-model.md`를 먼저 읽습니다. 그 문서에 계산식, 변수 정의, 출처, 분기 갱신 순서, 한계가 있습니다.
- 분기 실적이 나오면 `CO.skh/sec`의 `exit`·`costR`·`q3`·`bps0`·`shares`·`price`를 갱신합니다. 이때 화면의 기준일 문구도 함께 고칩니다.

## 최근 변경: 전 페이지 내용 검토 (2026-12-22)

- 분기마다 갱신할 곳: samsung `#s-q3`, sectors `#s-q3`(`D.q3`), equip-cos(`examples/equip/update_recent.py`), ma-case `#s-year`(`deal-hhi.js`의 `yearLater`), mem-scenario `CONS.mkt`(WSTS 봄·가을 전망), equip-map·parts-map의 SEMI 전망(7월·12월), semi-cycle·sources `#i-wsts`, reading `#s-now`.
- trade-lead 결론이 바뀌었다: '장비가 6개월 앞선다'는 2020년까지만 성립. 다른 페이지에서 인용할 때 옛 결론을 쓰지 않는다.
- 제도: 상장사 합병가액은 2026-12-09부터 주가 공식 대신 공정가액 + 외부평가(ma-case `#s-now`, ma-process, mna-screen). 2027년부터 영업이익 정의가 바뀐다(K-IFRS 1118, fsa `#s-1118`).
- 결정까지 이어지는 표: co-close `exitOptions`(손실 세그먼트 K3의 선택지), forecast `accuracy().byLag[].biasDriver`(연간 전망 방식의 되돌림 검증), case-capex `#t-opt`(투자 속도 넷 비교).

## 최근 변경: 메모리 시나리오 v2.5 모형 기초 검증 (2026-12-18)

- Paul: 'HBM 등 가정을 바꿔도 작동 안 함, 기초부터 검증·최신 자료'. 화면 `#s-verify`(`assets/mem-verify.js`): 4Q26 출발점 대조, 2027 컨센서스 대조, 변수 작동 점검(중심·AI 급랭에서 tornado 폭).
- 고친 것: ① 원가율을 성과급 전 80%에 맞춘 뒤 성과급을 또 빼 4Q26 이익률 70%였던 오류 → 성과급 뒤 4Q26 컨센서스(하이닉스 102.6조, 삼성 DS 132.9조)에 맞춤(`CO.costR`, 삼성 `exit` ×1.085) ② 2027 HBM 가격 중심 +25% → +70%(TrendForce 9.29 혼합 평균가 +121%, 4Q26 = 2026 평균 × 1.3 가정), `BOUND.hbm` 상한 3.0 ③ 하이닉스 LTA 상승 상한 1.10 ④ 기준주가 12.17 종가.
- 점검 기준은 엔진 `CONS`·`q4()`. 중심 2027 영업이익(하이닉스 580·삼성 720조)은 컨센서스보다 15~25% 높고, 맞추지 않고 차이를 보여 준다(검산은 0.8~1.3배).
- HBM 경쟁 변수에 가격 경쟁 경로 추가(Paul 선택): `VARS.hbm.px` 단계별 업계 HBM 가격 배수 [1.05, 1.02, 1, 0.92, 0.82→0.80], 2027은 1(계약 확정), `industry`에서 그해에만 곱함. 하이닉스 폭 약 6% → 12%. 검산 299개.
- v2.6(같은 날, Paul: 'HBM 과소평가? 범용·낸드 하락 + HBM 상승 시나리오'): `#s-px`(`assets/mem-px.js`), 엔진 `productPx`(제품별 가격 배수, 2027은 제곱근)·`productMix`·`hbmBreakEven`, 대표 시나리오 `hbmrun`(AI 가속·범용 침체·증설 확대). 2028 이익 중 HBM 몫 하이닉스 32%·삼성 24%라 범용·낸드 −30%를 메우려면 HBM ×1.6·×1.8. 중심은 그대로. 검산 300개.

## 최근 변경: 마이크론 FQ1-27 실적 반영 (2026-12-18)

- mem-scenario에 `#s-mu`(마이크론 실적 점검) 구역: 엔진 `assets/engines/memmicron.js`(자료 MU·대조표·HBM 시장 배수·낸드 유지 경로·덧씌우기), 화면 `assets/mem-micron.js`, 요약 카드 한 장(mem-scenario.js takeaways). 검산 4개(298개).
- Paul 요청(12.18): HBM·범용 D램·낸드마다 가격과 수요·공급을 나눠 본다. `matrix()` 여섯 칸은 가격 칸 = `pxPath`(물량 그대로), 수요·공급 칸 = 새 `evaluate` 옵션 `qPath`(회사 출하 물량 배수, 가격 그대로, 원가 함께). `hbmSplit()`은 HBM 시장 3배를 가격·물량으로 나눔.
- 중심 시나리오(`CENTRAL`, `CO`, `ANCHOR`)는 바꾸지 않았다. 마이크론 시각은 `evaluate`의 `pxPath`(hbm·nand) 덧씌우기로만 보인다: 하이닉스 +5.5%, 삼성 +4.6%(v2.6 기준).
- samsung `#s-cycle` 끝에 마이크론 비교 목록과 `#s-watch` 항목 하나. 이 문단의 '+5%·+6%'(v2.5 기준)는 손으로 옮긴 값이라 모형을 고치면 함께 고친다.
- 다음 마이크론 실적(2027년 3월 말)이 나오면 `MU` 값만 바꾸면 표·문구·검산이 따라온다. 원문(8-K 첨부 99.1)에 없는 D램·낸드 수치는 보도 두 곳이 일치하는 값만 쓴다.

## 자동 검사 (2026-12-23)

- PR을 올리거나 main에 합치면 `.github/workflows/checks.yml`이 계산 검산, 사이트 검사, 화면에 접어 둔 Python(`scripts/check-python.py`)을 돌린다. 올리기 전에 손으로 돌리는 순서는 그대로 지킨다.
- `check-python.py`는 한 페이지의 Python 코드를 위에서 아래로 이어 붙여 저장소 루트에서 실행하고, 오류 없이 끝나는지만 본다. 출력 숫자와 본문의 대조는 하지 않는다. 새 라이브러리를 쓰면 워크플로의 `pip install` 줄에도 넣는다.
- 화면 점검(`qa.js`)은 자동으로 돌리지 않는다. 배포를 막는 장치도 아니다.

## 엑셀로 받기 (2026-12-23)

- 설비투자 키트의 투자 타당성 탭에 있다. 수식은 `assets/engines/capexxlsx.js`(셀마다 수식과 지금 값), 파일 만들기는 공용 `assets/xlsx-out.js`(누를 때만 `assets/vendor/write-excel-file.min.js`를 불러옴)가 맡는다.
- `capex-kit.html`의 `runModel`을 고치면 `capexxlsx.js`의 수식도 함께 고친다. `python3 scripts/check-xlsx.py`가 가정 10벌로 엑셀을 만들어 LibreOffice로 다시 계산하고 화면 계산과 맞춘다(LibreOffice·openpyxl 필요, 자동 검사에도 들어 있음).
- 다른 도구에 붙일 때는 도구마다 수식 엔진을 새로 쓰고 `check-xlsx.py`에 대조를 더한다. 값만 옮긴 엑셀은 넣지 않는다.

## 최근 변경: 전체 리뷰 수정 (2026-12-09)

- Expert 29쪽의 숫자를 접어 둔 Python 코드 실행 결과와 대조하고, 틀린 문장·라벨을 고쳤다(cash-13w 기본 경로 확률, mbo-kpi 제곱합 라벨, reading 로그 증가율과 연평균 성장률, ma-valuation 소볼 해석).
- holdco-nav의 ㈜LG 프리셋 법인세율을 26.4% → 27.5%로 바꿨다(2026년 이후 사업연도 최고 25% + 지방소득세, 2025.12 법인세법 개정). 매각·로열티 가치는 앞으로의 일이라 새 세율을 쓴다. capex-kit·ma-valuation 기본값 24.2%는 과세표준 200억~3,000억 구간의 새 세율(22% + 지방소득세)과 같아 그대로 둔다.

## 반도체 8대 공정 구역 (2026-12-23)

- semi-cos `#s-steps`: 자료 `assets/data/semi-steps.js`, 화면 `assets/semi-steps.js`(단면 그림은 직접 그린 SVG). 삼성전자 '8대 공정' 글은 구분만 참고하고 글·그림은 옮기지 않는다.
- 회사 칩 이름은 semi-cos.js `COS`나 semi-kr.js에 있는 것만 쓴다(찾을 말은 표에서 한 행만 걸려야 한다). 이익률은 semi-kr.js에서 계산하므로 연간 숫자를 바꾸면 그림 아래 해석 문장(8~18%, 8~48%, 52%)과 `main` 분류를 확인한다. `cn` 숫자는 중국 상장사 공시가 나오면 손으로 고친다.

## 공용 데이터셋: 가상 누리그룹 5개년 전표 (2026-12-13)

- 분석 페이지에 같은 회사 숫자를 쓰려고 만든 가상 그룹(지주사 + 종속기업 4곳 + 관계기업 1곳)의 2022~2026 월별 전표. 설계·파일 설명은 `docs/nuri-group-dataset.md`.
- `python3 examples/group/build.py` → `examples/group/out/*.csv`(저장소 밖), `assets/data/nuri-group.zip`(내려받기), `assets/data/nuri-group.js`(화면용 요약). 시드 고정이라 같은 결과가 나오고, 검산 418개 중 하나라도 어긋나면 `CHECK 실패`를 찍고 끝 코드 1.
- 설정을 바꾸면(`examples/group/config.py`) 다시 실행해 zip·js를 함께 커밋한다. 재무제표 숫자는 반드시 전표에서 나오게 하고, 계열사 거래는 `Group.trade`로 양쪽 장부에 같이 쓴다.
- 페이지에 붙일 때는 페이지마다 PR 하나(문서 6절의 순서 제안).

## 전표 종합 분석 보고서 (2026-12-13, 진행 중)

- `tools/ledger-report.html`: 전표 CSV·zip(전표 + 선택 계정과목표)을 넣으면 브라우저 안에서 분석 기법을 한꺼번에 적용한다. 처음 열면 `assets/data/nuri-group.zip`을 읽는다. 엔진 `assets/engines/ledger.js`(LedgerEngine, 검산 7개), 화면 `assets/ledger-report.js`.
- 필수 열: 법인·일자·계정코드·차변·대변(머리글 별칭은 엔진의 COLS). 계정과목표가 없으면 계정코드 앞 세 자리 범위로 분류한다(현금흐름 구분은 계정과목표가 있어야 정확).
- 구역 계획: 1 전표 품질·감사, 2 재무제표 재구성·듀폰, 3 물량·믹스·가격·원가 (여기까지 PR 1) → 4 원가 행태 회귀, 5 제품·거래처 수익성, 6 운전자본·채권 연령 (PR 2) → 7 ROIC KPI 트리, 8 내부거래 대사, 9 예산 대비 실적 (PR 3).
- 가상 누리그룹 전표에 감사 시험용 이상 2건을 일부러 넣었다(`examples/group/config.py`의 `a_hook`): 2024년 5월 외주가공비 중복 지급(8월 환입), 2025-12-31 컷오프 매출(2026년 1월 역분개). 보고서가 이 두 건을 잡아야 한다.

## 경영기법·전략·재무 출처 우선순위와 인용 규칙 (2026-12-24)

경영기법·전략·재무 분석 자료를 찾거나 근거를 댈 때 아래 출처를 우선 참고하고 5가지 규칙을 지킨다.
- **1차 자료 최우선(규칙 5):** 아래 목록에 없더라도 공시(OpenDART·SEC EDGAR)·정부 통계 등 더 권위 있는 1차 자료가 있으면 그것을 우선한다.
- **글로벌 컨설팅펌 리서치:** McKinsey Featured Insights / MGI(`mckinsey.com`), BCG Publications / Henderson Institute(`bcg.com`), Bain Insights(`bain.com`), Deloitte Insights(`deloitte.com`), PwC Research & Insights / Strategy&(`pwc.com`, `strategyand.pwc.com`), EY Insights(`ey.com`), KPMG Insights(`kpmg.com`), Kearney(`kearney.com`), Roland Berger(`rolandberger.com`), Oliver Wyman(`oliverwyman.com`).
- **국내 연구소:** 삼정KPMG 경제연구원, 삼일PwC 경영연구원, 딜로이트 인사이트 코리아, 산업연구원(`kiet.re.kr`), KDI(`kdi.re.kr`), 한국은행(`bok.or.kr`), LG경영연구원(`lgbr.co.kr`), 현대경제연구원(`hri.co.kr`), 포스코경영연구원(`posri.re.kr`).
- **경영 저널·학술 DB:** Harvard Business Review(`hbr.org`), MIT Sloan Management Review(`sloanreview.mit.edu`), SSRN(`ssrn.com`), NBER(`nber.org`), Google Scholar, KCI(`kci.go.kr`), DBpia(`dbpia.co.kr`).
- **반도체 산업 데이터:** SEMI(`semi.org`), SIA(`semiconductors.org`), TrendForce(`trendforce.com`).
- **인용 5원칙:**
  1. 자료마다 종류(학술 논문 / 컨설팅 보고서 / 기고 / 책 / 1차 공시·통계)와 발행연도를 명시한다.
  2. 컨설팅 보고서는 표본·방법론 공개 여부를 함께 적고, 학술 논문보다 근거 수준이 낮다고 본다.
  3. 원문을 직접 읽었는지, 초록·요약만 봤는지 구분해 적는다.
  4. 2년 넘은 수치는 최신 자료(후속 연구·최신 설문·공시)로 갱신 가능한지 먼저 확인한다.
  5. 더 권위 있는 1차 자료(공시, 정부 통계)가 있으면 우선 사용한다.

