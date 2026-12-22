import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { RotateCcw, CheckCircle2 } from "lucide-react";
import type * as echarts from "echarts";
import { NpvSurface3D } from "../components/NpvSurface3D";
import { EChartBox } from "../components/EChartBox";
import {
  CAPEX_DEFAULTS,
  STAGE_DEFAULTS,
  buildNpvSurfaceGrid,
  runCapexProject,
  runCapexSimulation,
  type CapexParams,
  type CapexStageParams,
} from "../engines/portfolioEngines";

interface CapexLabViewProps {
  theme: "light" | "dark";
}

function buildHistogram(full: number[], staged: number[], bins = 24) {
  const all = full.concat(staged);
  let min = Math.min(...all);
  let max = Math.max(...all);
  if (max - min < 10) {
    min -= 10;
    max += 10;
  }
  const step = (max - min) / bins;
  const labels: string[] = [];
  const fCnt = new Array<number>(bins).fill(0);
  const sCnt = new Array<number>(bins).fill(0);

  for (let i = 0; i < bins; i++) {
    const center = min + (i + 0.5) * step;
    labels.push(`${center >= 0 ? "+" : ""}${Math.round(center)}`);
  }
  full.forEach((v) => {
    const idx = Math.max(0, Math.min(bins - 1, Math.floor((v - min) / step)));
    fCnt[idx]++;
  });
  staged.forEach((v) => {
    const idx = Math.max(0, Math.min(bins - 1, Math.floor((v - min) / step)));
    sCnt[idx]++;
  });
  return {
    labels,
    fullPct: fCnt.map((c) => +((c / full.length) * 100).toFixed(2)),
    stagedPct: sCnt.map((c) => +((c / staged.length) * 100).toFixed(2)),
  };
}

export function CapexLabView({ theme }: CapexLabViewProps) {
  const [params, setParams] = useState<CapexParams>(CAPEX_DEFAULTS);
  const [stage, setStage] = useState<CapexStageParams>(STAGE_DEFAULTS);
  const [sensView, setSensView] = useState<"2d" | "3d">("2d");

  const proj = useMemo(() => runCapexProject(params), [params]);
  const sim = useMemo(() => runCapexSimulation(params, stage), [params, stage]);

  const ink = theme === "dark" ? "#F3F5F7" : "#111315";
  const muted = theme === "dark" ? "#717B87" : "#6B7480";
  const gridCol = theme === "dark" ? "#21262E" : "#E4E7EC";
  const accent = theme === "dark" ? "#6B9BFF" : "#1B4FD8";
  const posCol = theme === "dark" ? "#2DD4BF" : "#0F766E";
  const negCol = theme === "dark" ? "#F87171" : "#B91C1C";

  // 2D Sensitivity Heatmap (Default crisp executive matrix; 3D is opt-in)
  const heatmapOption: echarts.EChartsCoreOption = useMemo(() => {
    const g = buildNpvSurfaceGrid(params, 11);
    const data: [number, number, number][] = [];
    for (let r = 0; r < g.rates.length; r++) {
      for (let u = 0; u < g.utils.length; u++) {
        data.push([u, r, +g.values[r][u].toFixed(1)]);
      }
    }
    const maxAbs = Math.max(Math.abs(g.zMin), Math.abs(g.zMax), 40);
    return {
      backgroundColor: "transparent",
      tooltip: {
        position: "top",
        formatter: (p: { value?: [number, number, number] }) => {
          if (!p.value) return "";
          const [uIdx, rIdx, val] = p.value;
          return `가동률 <b>${g.utils[uIdx].toFixed(0)}%</b> · 할인율 <b>${g.rates[rIdx].toFixed(1)}%</b><br/>NPV: <b>${val >= 0 ? "+" : ""}${val.toFixed(1)}억원</b>`;
        },
      },
      grid: { left: 56, right: 64, top: 18, bottom: 44 },
      xAxis: {
        type: "category",
        name: "가동률 (%)",
        nameLocation: "middle",
        nameGap: 26,
        nameTextStyle: { color: muted, fontSize: 11 },
        data: g.utils.map((u) => `${u.toFixed(0)}%`),
        axisLine: { lineStyle: { color: gridCol } },
        axisLabel: { color: muted, fontSize: 11 },
      },
      yAxis: {
        type: "category",
        name: "WACC",
        nameTextStyle: { color: muted, fontSize: 11 },
        data: g.rates.map((r) => `${r.toFixed(1)}%`),
        axisLine: { lineStyle: { color: gridCol } },
        axisLabel: { color: muted, fontSize: 11 },
      },
      visualMap: {
        min: -maxAbs,
        max: maxAbs,
        calculable: false,
        orient: "vertical",
        right: 4,
        top: "center",
        itemHeight: 160,
        itemWidth: 10,
        textStyle: { color: muted, fontSize: 10.5 },
        inRange: {
          color:
            theme === "dark"
              ? ["#7F1D1D", "#991B1B", "#1F2937", "#115E59", "#0D9488"]
              : ["#DC2626", "#FCA5A5", "#F8FAFC", "#99F6E4", "#0F766E"],
        },
      },
      series: [
        {
          name: "NPV (억원)",
          type: "heatmap",
          data,
          label: {
            show: true,
            fontSize: 10,
            fontFamily: "IBM Plex Mono",
            color: theme === "dark" ? "#F3F5F7" : "#111315",
            formatter: (p: { value?: [number, number, number] }) => {
              const v = p.value ? p.value[2] : 0;
              return `${v >= 0 ? "+" : ""}${Math.round(v)}`;
            },
          },
          itemStyle: { borderColor: theme === "dark" ? "#111419" : "#FFFFFF", borderWidth: 1.5 },
        },
      ],
    };
  }, [params, muted, gridCol, theme]);

  const fcfOption: echarts.EChartsCoreOption = useMemo(() => {
    const years = proj.fcf.map((_, i) => (i === 0 ? "T0" : `Y${i}`));
    const cum: number[] = [];
    let acc = 0;
    proj.fcf.forEach((v, i) => {
      acc += v / Math.pow(1 + params.rate / 100, i);
      cum.push(+acc.toFixed(1));
    });
    return {
      backgroundColor: "transparent",
      tooltip: { trigger: "axis" },
      legend: { top: 0, right: 4, textStyle: { color: muted, fontSize: 11.5 } },
      grid: { left: 50, right: 16, top: 46, bottom: 28 },
      xAxis: {
        type: "category",
        data: years,
        axisLine: { lineStyle: { color: gridCol } },
        axisLabel: { color: muted, fontSize: 11 },
      },
      yAxis: {
        type: "value",
        name: "억원",
        nameGap: 10,
        nameTextStyle: { color: muted, fontSize: 11 },
        splitLine: { lineStyle: { color: gridCol } },
        axisLabel: { color: muted, fontSize: 11 },
      },
      series: [
        {
          name: "연도별 FCF",
          type: "bar",
          itemStyle: { color: posCol },
          data: proj.fcf.map((v) => ({
            value: +v.toFixed(1),
            itemStyle: { color: v >= 0 ? posCol : negCol, borderRadius: v >= 0 ? [3, 3, 0, 0] : [0, 0, 3, 3] },
          })),
          barMaxWidth: 24,
        },
        {
          name: "누적 DCF",
          type: "line",
          smooth: true,
          symbolSize: 5,
          lineStyle: { width: 2.2, color: accent },
          itemStyle: { color: accent },
          data: cum,
          markLine: {
            silent: true,
            symbol: "none",
            lineStyle: { type: "dashed", color: muted },
            data: [{ yAxis: 0 }],
          },
        },
      ],
    };
  }, [proj.fcf, params.rate, muted, gridCol, posCol, negCol, accent]);

  const mcOption: echarts.EChartsCoreOption = useMemo(() => {
    const h = buildHistogram(sim.fullVals, sim.stagedVals, 24);
    return {
      backgroundColor: "transparent",
      tooltip: { trigger: "axis", valueFormatter: (v: unknown) => `${v}%` },
      legend: { top: 0, right: 4, textStyle: { color: muted, fontSize: 11.5 } },
      grid: { left: 46, right: 16, top: 46, bottom: 34 },
      xAxis: {
        type: "category",
        name: "NPV(억)",
        nameLocation: "middle",
        nameGap: 22,
        nameTextStyle: { color: muted, fontSize: 11 },
        data: h.labels,
        axisLine: { lineStyle: { color: gridCol } },
        axisLabel: { color: muted, fontSize: 10.5, interval: 3 },
      },
      yAxis: {
        type: "value",
        name: "비중(%)",
        nameGap: 10,
        nameTextStyle: { color: muted, fontSize: 11 },
        splitLine: { lineStyle: { color: gridCol } },
        axisLabel: { color: muted, fontSize: 11 },
      },
      series: [
        {
          name: `일괄 투자 (손실 ${Math.round(sim.full.pLoss * 100)}%)`,
          type: "bar",
          data: h.fullPct,
          itemStyle: { color: theme === "dark" ? "rgba(148,163,184,0.34)" : "rgba(100,116,139,0.28)", borderRadius: [2, 2, 0, 0] },
          barGap: "-75%",
        },
        {
          name: `단계 투자 옵션 (손실 ${Math.round(sim.staged.pLoss * 100)}%)`,
          type: "line",
          smooth: 0.35,
          symbol: "none",
          itemStyle: { color: accent },
          lineStyle: { width: 2.3, color: accent },
          areaStyle: { color: theme === "dark" ? "rgba(107,155,255,0.14)" : "rgba(27,79,216,0.09)" },
          data: h.stagedPct,
        },
      ],
    };
  }, [sim, muted, gridCol, accent, theme]);

  const setNum = <K extends keyof CapexParams>(k: K, val: number) =>
    setParams((prev) => ({ ...prev, [k]: val }));

  const lossDrop = Math.round((sim.full.pLoss - sim.staged.pLoss) * 100);

  return (
    <motion.div
      className="wrap sec"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.2 }}
    >
      <div className="sec-head">
        <div>
          <span className="micro accent">EXHIBIT 01 · CAPEX VALUATION &amp; REAL OPTIONS</span>
          <h2>
            가동률 {params.util}%·할인율 {params.rate.toFixed(1)}% 기준 NPV {proj.npv >= 0 ? "+" : ""}
            {proj.npv.toFixed(1)}억 — 단계 투자 시 손실 확률 {lossDrop >= 0 ? `${lossDrop}%p 축소` : `${Math.abs(lossDrop)}%p 변화`}
          </h2>
          <p>
            기존 <code>assets/engines/capexmc.js</code>와 <code>assets/fin.js</code>를 그대로 연결했습니다. 2변수
            민감도는 기본 <strong>2D 히트맵</strong>으로 읽고, 경계 곡면을 입체적으로 살펴볼 때만 <strong>3D 곡면</strong>으로
            전환할 수 있습니다.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <span className="pill-status">
            <CheckCircle2 size={13} /> capexmc.js 직접 연동
          </span>
          <button
            type="button"
            className="btn-sm"
            onClick={() => {
              setParams(CAPEX_DEFAULTS);
              setStage(STAGE_DEFAULTS);
            }}
          >
            <RotateCcw size={12} /> 기본값 복원
          </button>
        </div>
      </div>

      <div className="kpi-strip">
        <div className="kpi-cell">
          <span>기준안 NPV (일괄 투자)</span>
          <b className={proj.npv >= 0 ? "pos" : "neg"}>
            {proj.npv >= 0 ? "+" : ""}
            {proj.npv.toFixed(1)}억
          </b>
          <small>회수기간 {proj.payback ? `${proj.payback.toFixed(1)}년` : "미회수"}</small>
        </div>
        <div className="kpi-cell">
          <span>기준안 IRR (WACC {params.rate.toFixed(1)}%)</span>
          <b style={{ color: ink }}>{proj.irr !== null ? `${(proj.irr * 100).toFixed(1)}%` : "–"}</b>
          <small>
            스프레드{" "}
            {proj.irr !== null
              ? `${proj.irr * 100 - params.rate >= 0 ? "+" : ""}${(proj.irr * 100 - params.rate).toFixed(1)}%p`
              : "–"}
          </small>
        </div>
        <div className="kpi-cell">
          <span>단계 투자 실물옵션 가치</span>
          <b className="pos">+{sim.option.toFixed(1)}억</b>
          <small>2단계 증설 실행 확률 {Math.round(sim.pExpand * 100)}%</small>
        </div>
        <div className="kpi-cell">
          <span>손실 확률 (NPV &lt; 0)</span>
          <b style={{ color: ink }}>
            {Math.round(sim.full.pLoss * 100)}% → {Math.round(sim.staged.pLoss * 100)}%
          </b>
          <small>하위 5% {sim.full.p5.toFixed(0)}억 → {sim.staged.p5.toFixed(0)}억</small>
        </div>
      </div>

      <div className="lab-grid">
        <aside className="panel">
          <div className="panel-head">
            <div>
              <h3>재무 가정 입력</h3>
              <small>파란색 수치 조정 · 단위 억원 / 천원</small>
            </div>
          </div>
          <div className="slider-group">
            <div className="slider-row">
              <div className="slider-top">
                <span>총 설비투자비 (CAPEX)</span>
                <b>{params.capex}억</b>
              </div>
              <input type="range" min={150} max={500} step={10} value={params.capex} onChange={(e) => setNum("capex", Number(e.target.value))} />
            </div>
            <div className="slider-row">
              <div className="slider-top">
                <span>정상 가동률 (Util)</span>
                <b>{params.util}%</b>
              </div>
              <input type="range" min={55} max={100} step={1} value={params.util} onChange={(e) => setNum("util", Number(e.target.value))} />
            </div>
            <div className="slider-row">
              <div className="slider-top">
                <span>판매단가 (ASP)</span>
                <b>{params.asp}천원</b>
              </div>
              <input type="range" min={94} max={170} step={2} value={params.asp} onChange={(e) => setNum("asp", Number(e.target.value))} />
            </div>
            <div className="slider-row">
              <div className="slider-top">
                <span>단위 변동비 (UVC)</span>
                <b>{params.uvc}천원</b>
              </div>
              <input type="range" min={40} max={85} step={1} value={params.uvc} onChange={(e) => setNum("uvc", Number(e.target.value))} />
            </div>
            <div className="slider-row">
              <div className="slider-top">
                <span>할인율 (WACC)</span>
                <b>{params.rate.toFixed(1)}%</b>
              </div>
              <input type="range" min={4} max={14} step={0.5} value={params.rate} onChange={(e) => setNum("rate", Number(e.target.value))} />
            </div>
            <div className="slider-row" style={{ paddingTop: 12, borderTop: "1px solid var(--border)" }}>
              <div className="slider-top">
                <span>단계투자 1단계 CAPA 비중</span>
                <b>{stage.share1}%</b>
              </div>
              <input
                type="range"
                min={40}
                max={90}
                step={5}
                value={stage.share1}
                onChange={(e) =>
                  setStage((s) => ({
                    ...s,
                    share1: Number(e.target.value),
                    capex1: Math.min(95, Number(e.target.value) + 10),
                  }))
                }
              />
            </div>
          </div>
          <p style={{ marginTop: 14, fontSize: 12, color: "var(--ink-muted)", lineHeight: 1.6 }}>
            2변수 민감도 표의 청록 영역이 NPV 흑자, 적색 영역이 손실 구간입니다. 필요할 때만 우측 상단에서 3D 곡면으로
            전환해 손익분기 경사면을 확인할 수 있습니다.
          </p>
        </aside>

        <div style={{ display: "grid", gap: 18, minWidth: 0 }}>
          <div className="panel">
            <div className="panel-head">
              <div>
                <h3>가동률 × 할인율 NPV 민감도 분석</h3>
                <small>단위: 억원 · {sensView === "2d" ? "2D 매트릭스 히트맵 (기본)" : "WebGL 3D 곡면 (선택적 입체 보기)"}</small>
              </div>
              <div className="seg-toggle" role="group" aria-label="민감도 보기 방식">
                <button type="button" aria-pressed={sensView === "2d"} onClick={() => setSensView("2d")}>
                  2D 히트맵
                </button>
                <button type="button" aria-pressed={sensView === "3d"} onClick={() => setSensView("3d")}>
                  3D 곡면 (선택)
                </button>
              </div>
            </div>
            {sensView === "2d" ? (
              <EChartBox option={heatmapOption} height={370} theme={theme} />
            ) : (
              <NpvSurface3D params={params} theme={theme} />
            )}
          </div>

          <div className="cards-2">
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>연도별 세후 FCF 및 누적 DCF</h3>
                  <small>단위: 억원 · 0선 돌파 시점이 할인 회수기간</small>
                </div>
              </div>
              <EChartBox option={fcfOption} height={290} theme={theme} />
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>몬테카를로 NPV 분포 (2,000회)</h3>
                  <small>일괄 투자 대비 단계 투자의 하방 손실 방어 효과</small>
                </div>
              </div>
              <EChartBox option={mcOption} height={290} theme={theme} />
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
