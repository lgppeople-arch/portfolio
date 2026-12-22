import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import type { AppRoute } from "../components/GuideWidgetReact";

import { resolveExternalHref, type ExternalLinkTarget } from "../utils/externalNav";

interface HomeViewProps {
  onNavigate: (route: AppRoute) => void;
  onExternalClick: (e: React.MouseEvent<HTMLAnchorElement>, target: ExternalLinkTarget) => void;
}

const LEGACY_HOME: ExternalLinkTarget = { relPath: "../index.html", livePath: "index.html", fileLabel: "index.html" };

const TOKEN_SWATCHES = [
  { name: "Canvas", hex: "#FFFFFF", dark: "#0B0D10", bg: "var(--canvas)" },
  { name: "Subtle Surface", hex: "#F7F8F9", dark: "#161B22", bg: "var(--surface-subtle)" },
  { name: "Primary Ink", hex: "#111315", dark: "#F3F5F7", bg: "var(--ink)" },
  { name: "Research Cobalt", hex: "#1B4FD8", dark: "#6B9BFF", bg: "var(--accent)" },
  { name: "Value Teal", hex: "#0F766E", dark: "#2DD4BF", bg: "var(--data-pos)" },
  { name: "Risk Crimson", hex: "#B91C1C", dark: "#F87171", bg: "var(--data-neg)" },
];

export function HomeView({ onNavigate, onExternalClick }: HomeViewProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.2 }}
    >
      <section className="hero-sec">
        <div className="wrap hero-grid">
          <div>
            <span className="micro accent">FINANCIAL PLANNING · CORPORATE FINANCE · M&amp;A</span>
            <h1 className="hero-title">
              복잡한 사업을 재무로 읽고,<br />
              <em>검증된 숫자</em>로 투자 의사결정을 돕습니다.
            </h1>
            <p className="hero-lede">
              반도체 부품과 건설소재 제조업에서 6년간 사업계획·월 손익·원가관리(SAP CO)·설비투자 심의·인수 TFT를
              수행했습니다. 불필요한 시각 장식을 덜어내고, 기존 포트폴리오의 <strong>294개 검산 계산 엔진</strong>을
              정제된 차트와 선택적 3D 민감도 분석으로 재구성했습니다.
            </p>
            <div className="hero-cta">
              <button type="button" className="btn primary" onClick={() => onNavigate("capex")}>
                Exhibit 01 · 설비투자 분석실 <ArrowRight size={15} />
              </button>
              <button type="button" className="btn" onClick={() => onNavigate("sapco")}>
                Exhibit 02 · SAP CO 원가 흐름
              </button>
              <a
                className="btn"
                href={resolveExternalHref(LEGACY_HOME).href}
                onClick={(e) => onExternalClick(e, LEGACY_HOME)}
              >
                기존 전체 포트폴리오
              </a>
            </div>
            <div className="hero-meta-strip">
              <span>
                현재 <b>(주)미코세라믹스 재무기획팀</b>
              </span>
              <span>
                이전 <b>(주)유진기업 경영관리팀</b>
              </span>
              <span>
                검증 <b>294개 항등·대사 검산 통과</b>
              </span>
            </div>
          </div>

          <aside className="brief-card" aria-label="핵심 경력 요약 브리프">
            <div className="brief-top">
              <span className="micro">EXECUTIVE BRIEF · FY 2026</span>
              <span className="pill-status">
                <CheckCircle2 size={12} /> 294 CHECKS VERIFIED
              </span>
            </div>
            <div className="brief-grid">
              <div className="brief-cell">
                <span className="lbl">제조업 재무기획 경력</span>
                <div className="val">
                  6<small>년+</small>
                </div>
                <span className="desc">건설소재(매출 1조) → 반도체 부품(3,000억) 손익·원가·투자</span>
              </div>
              <div className="brief-cell">
                <span className="lbl">연간 최대 자산투자 건</span>
                <div className="val">
                  1,500<small>억원</small>
                </div>
                <span className="desc">구미 생산부지·건물 인수(2026 공시) 설명 자료·차입 계획 공동 작성</span>
              </div>
              <div className="brief-cell">
                <span className="lbl">비용예산 증액 품의</span>
                <div className="val">
                  30<small>억원/년</small>
                </div>
                <span className="desc">자산투자 제외 연간 승인 총액 기준 비용 통제 및 타당성 검토</span>
              </div>
              <div className="brief-cell">
                <span className="lbl">주력사업 구조 전환안</span>
                <div className="val">
                  기각<small>→ 유지</small>
                </div>
                <span className="desc">매출 1조 사업부 손익 재추정 및 비재무 리스크 6개 정리 후 유지 결정</span>
              </div>
            </div>
            <div className="brief-foot">
              <span className="num">FP&amp;A · CapEx · M&amp;A · SAP CO</span>
              <span>가상 예시 수치 · 공개 공시 기반</span>
            </div>
          </aside>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <div className="sec-head">
            <div>
              <span className="micro">INTERACTIVE EXHIBITS</span>
              <h2>검산 엔진과 연결된 핵심 분석 리포트</h2>
              <p>모든 수치는 기존 저장소의 UMD 계산 엔진을 직접 불러와 브라우저에서 즉시 재계산합니다.</p>
            </div>
          </div>

          <div className="cards-2">
            <article className="exhibit-card">
              <div className="exhibit-card-top">
                <span className="micro accent">EXHIBIT 01 · CAPEX &amp; REAL OPTIONS</span>
                <span className="pill-tag">2D 히트맵 · 선택적 3D</span>
              </div>
              <h3>설비투자 NPV 민감도 및 단계 투자 실물옵션</h3>
              <p>
                투자비·가동률·판가·할인율(WACC) 가정 변화에 따른 연도별 FCF와 2,000회 몬테카를로 NPV 분포를
                비교합니다. 2변수 동시 민감도는 <strong>2D 등고선 히트맵</strong>을 기본으로 보되, 필요 시{" "}
                <strong>WebGL 3D 곡면</strong>으로 전환해 손익분기 경계(<code>NPV=0</code>)를 입체적으로 확인할 수 있습니다.
              </p>
              <div className="exhibit-kpis">
                <span>
                  기준 NPV<b>+41.7억</b>
                </span>
                <span>
                  IRR<b>10.7%</b>
                </span>
                <span>
                  실물옵션<b>+11.7억</b>
                </span>
              </div>
              <button
                type="button"
                className="btn"
                style={{ justifySelf: "start", marginTop: 4 }}
                onClick={() => onNavigate("capex")}
              >
                Exhibit 01 열기 <ArrowRight size={14} />
              </button>
            </article>

            <article className="exhibit-card">
              <div className="exhibit-card-top">
                <span className="micro accent">EXHIBIT 02 · SAP CO &amp; MATERIAL LEDGER</span>
                <span className="pill-tag">Sankey · ML 안분</span>
              </div>
              <h3>SAP CO 월마감 원가 흐름 및 자재원장(ML) 실제원가 배부</h3>
              <p>
                FI·MM 원천 비용이 보조·생산 코스트센터 배부(<code>KSU5</code>·<code>KSII</code>)와 생산오더 정산(<code>CO88</code>)을 거쳐 고객×제품
                수익성(<code>CO-PA</code>)으로 모이는 흐름을 Sankey로 추적합니다. ABC 배부 전환에 따른 손익 변화와 재고 잔여 시
                자재원장(<code>CKMLCP</code>) 자동 분개까지 검증합니다.
              </p>
              <div className="exhibit-kpis">
                <span>
                  전사 매출<b>4,120백만</b>
                </span>
                <span>
                  영업이익<b>+780.0백만</b>
                </span>
                <span>
                  ML 검산<b>오차 0.0000</b>
                </span>
              </div>
              <button
                type="button"
                className="btn"
                style={{ justifySelf: "start", marginTop: 4 }}
                onClick={() => onNavigate("sapco")}
              >
                Exhibit 02 열기 <ArrowRight size={14} />
              </button>
            </article>
          </div>
        </div>
      </section>

      <section className="sec" style={{ paddingTop: 12 }}>
        <div className="wrap">
          <div className="sec-head">
            <div>
              <span className="micro">DESIGN.MD SPECIFICATION</span>
              <h2>적용된 미니멀 컨설팅·리서치 디자인 토큰</h2>
              <p>
                <code>app/DESIGN.md</code>에 정의된 색상·헤어라인 보더·타이포그래피 규격을 모든 화면과 ECharts 차트에
                일관되게 적용했습니다.
              </p>
            </div>
          </div>

          <div className="token-strip">
            {TOKEN_SWATCHES.map((s) => (
              <div key={s.name} className="swatch-tile">
                <div className="swatch-color" style={{ background: s.bg }} />
                <div className="swatch-info">
                  <b>{s.name}</b>
                  <span>{s.hex}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </motion.div>
  );
}
