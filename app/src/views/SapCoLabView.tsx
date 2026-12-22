import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import type * as echarts from "echarts";
import { EChartBox } from "../components/EChartBox";
import {
  computeMaterialLedger,
  computeSapCoFlow,
  type MlInput,
  type SgaMethod,
} from "../engines/portfolioEngines";

interface SapCoLabViewProps {
  theme: "light" | "dark";
}

export function SapCoLabView({ theme }: SapCoLabViewProps) {
  const [sgaMethod, setSgaMethod] = useState<SgaMethod>("abc");
  const [ml, setMl] = useState<MlInput>({ beg: 400, prod: 2000, sold: 1600, stdUnit: 500, variance: 120 });

  const flow = useMemo(() => computeSapCoFlow(sgaMethod), [sgaMethod]);
  const mlRes = useMemo(() => computeMaterialLedger(ml), [ml]);

  const ink = theme === "dark" ? "#F3F5F7" : "#111315";
  const muted = theme === "dark" ? "#717B87" : "#6B7480";
  const gridCol = theme === "dark" ? "#21262E" : "#E4E7EC";
  const accent = theme === "dark" ? "#6B9BFF" : "#1B4FD8";
  const posCol = theme === "dark" ? "#2DD4BF" : "#0F766E";
  const negCol = theme === "dark" ? "#F87171" : "#B91C1C";
  const slateCol = theme === "dark" ? "#64748B" : "#475569";

  const sankeyOption: echarts.EChartsCoreOption = useMemo(() => {
    const catColors: Record<string, string> = {
      source: accent,
      aux: theme === "dark" ? "#475569" : "#94A3B8",
      prod: slateCol,
      sga: theme === "dark" ? "#64748B" : "#64748B",
      product: posCol,
      segment: ink,
    };

    return {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "item",
        triggerOn: "mousemove",
        formatter: (params: { dataType?: string; name?: string; value?: number; data?: { source?: string; target?: string; value?: number } }) => {
          if (params.dataType === "edge" && params.data) {
            return `${params.data.source} → ${params.data.target}<br/><b>${Number(params.data.value).toLocaleString("ko-KR")} 백만원</b>`;
          }
          return `<b>${params.name}</b><br/>집계 흐름: ${Number(params.value || 0).toLocaleString("ko-KR", { maximumFractionDigits: 1 })} 백만원`;
        },
      },
      series: [
        {
          type: "sankey",
          left: 12,
          right: 112,
          top: 14,
          bottom: 14,
          emphasis: { focus: "adjacency" },
          nodeGap: 14,
          nodeWidth: 14,
          lineStyle: { color: "source", curveness: 0.45, opacity: theme === "dark" ? 0.28 : 0.2 },
          label: { color: ink, fontSize: 11.5, fontFamily: "Pretendard, IBM Plex Sans KR, sans-serif" },
          data: flow.nodes.map((n) => ({
            name: n.name,
            depth: n.depth,
            itemStyle: { color: catColors[n.category] || slateCol, borderWidth: 0 },
          })),
          links: flow.links,
        },
      ],
    };
  }, [flow, ink, accent, posCol, slateCol, theme]);

  const segOption: echarts.EChartsCoreOption = useMemo(() => {
    return {
      backgroundColor: "transparent",
      tooltip: { trigger: "axis" },
      legend: { top: 0, right: 4, textStyle: { color: muted, fontSize: 11.5 } },
      grid: { left: 48, right: 16, top: 44, bottom: 28 },
      xAxis: {
        type: "category",
        data: flow.segments.map((s) => s.id),
        axisLine: { lineStyle: { color: gridCol } },
        axisLabel: { color: muted, fontSize: 11 },
      },
      yAxis: {
        type: "value",
        name: "백만원",
        nameGap: 10,
        nameTextStyle: { color: muted, fontSize: 11 },
        splitLine: { lineStyle: { color: gridCol } },
        axisLabel: { color: muted, fontSize: 11 },
      },
      series: [
        {
          name: "배부 판관비",
          type: "bar",
          data: flow.segments.map((s) => +s.sga.toFixed(1)),
          itemStyle: { color: theme === "dark" ? "#475569" : "#CBD5E1", borderRadius: [3, 3, 0, 0] },
          barMaxWidth: 24,
        },
        {
          name: "세그먼트 영업이익",
          type: "bar",
          itemStyle: { color: posCol },
          data: flow.segments.map((s) => ({
            value: +s.op.toFixed(1),
            itemStyle: { color: s.op >= 0 ? posCol : negCol, borderRadius: s.op >= 0 ? [3, 3, 0, 0] : [0, 0, 3, 3] },
          })),
          barMaxWidth: 24,
        },
      ],
    };
  }, [flow.segments, muted, gridCol, posCol, negCol, theme]);

  const mlOption: echarts.EChartsCoreOption = useMemo(() => {
    return {
      backgroundColor: "transparent",
      tooltip: { trigger: "axis" },
      legend: { top: 0, right: 4, textStyle: { color: muted, fontSize: 11.5 } },
      grid: { left: 50, right: 16, top: 42, bottom: 26 },
      xAxis: {
        type: "category",
        data: ["매출원가 (판매몫)", "기말재고 (잔여몫)"],
        axisLine: { lineStyle: { color: gridCol } },
        axisLabel: { color: muted, fontSize: 11.5 },
      },
      yAxis: {
        type: "value",
        name: "백만원",
        nameGap: 8,
        nameTextStyle: { color: muted, fontSize: 11 },
        splitLine: { lineStyle: { color: gridCol } },
        axisLabel: { color: muted, fontSize: 11 },
      },
      series: [
        {
          name: "표준원가",
          type: "bar",
          stack: "total",
          barMaxWidth: 44,
          itemStyle: { color: theme === "dark" ? "#334155" : "#334155" },
          data: [+mlRes.soldStd.toFixed(1), +mlRes.endStd.toFixed(1)],
        },
        {
          name: "배부된 제조원가 차이",
          type: "bar",
          stack: "total",
          barMaxWidth: 44,
          itemStyle: { color: ml.variance >= 0 ? accent : posCol, borderRadius: [3, 3, 0, 0] },
          data: [+mlRes.soldVar.toFixed(1), +mlRes.endVar.toFixed(1)],
        },
      ],
    };
  }, [mlRes, ml.variance, muted, gridCol, accent, posCol, theme]);

  const k3Op = flow.segments[4]?.op ?? 0;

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
          <span className="micro accent">EXHIBIT 02 · SAP CO COST FLOW &amp; MATERIAL LEDGER</span>
          <h2>
            {sgaMethod === "abc"
              ? "ABC 활동기준 배부 시 K3 범용 유통의 실제 적자는 −330.5백만원으로 확대됩니다"
              : "매출 비중으로 판관비를 배부하면 K3 다빈도 주문 원가 115.4백만원이 타 고객에 전가됩니다"}
          </h2>
          <p>
            가상 제조사의 FI·MM 1차 원가가 보조·생산 코스트센터 배부(<code>KSU5</code>·<code>KSII</code>)와 오더 정산(<code>CO88</code>)을 거쳐
            CO-PA 세그먼트로 귀속되는 전 과정을 추적합니다.
          </p>
        </div>
        <div className="seg-toggle" role="group" aria-label="판관비 배부 방식">
          <button type="button" aria-pressed={sgaMethod === "abc"} onClick={() => setSgaMethod("abc")}>
            ABC 활동기준 배부
          </button>
          <button type="button" aria-pressed={sgaMethod === "revenue"} onClick={() => setSgaMethod("revenue")}>
            매출 비중 배부
          </button>
        </div>
      </div>

      <div className="kpi-strip">
        <div className="kpi-cell">
          <span>전사 매출 (CO-PA)</span>
          <b>{flow.totalRevenue.toLocaleString("ko-KR")}백만</b>
          <small>고객 3곳 × 제품 3종</small>
        </div>
        <div className="kpi-cell">
          <span>실제 매출원가</span>
          <b>{flow.totalCogs.toFixed(1)}백만</b>
          <small>직접재료 900 + 가공비 배부</small>
        </div>
        <div className="kpi-cell">
          <span>전사 영업이익 (FI=CO)</span>
          <b className="pos">+{flow.totalOp.toFixed(1)}백만</b>
          <small>영업이익률 {((flow.totalOp / flow.totalRevenue) * 100).toFixed(1)}%</small>
        </div>
        <div className="kpi-cell">
          <span>K3 범용 유통 영업이익</span>
          <b className={k3Op >= 0 ? "pos" : "neg"}>
            {k3Op >= 0 ? "+" : ""}
            {k3Op.toFixed(1)}백만
          </b>
          <small>{sgaMethod === "abc" ? "ABC 적용 시 다빈도 물류·주문 원가 반영" : "매출비중 적용 시 다빈도 판관비 과소 배부"}</small>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 20 }}>
        <div className="panel-head">
          <div>
            <h3>End-to-End SAP CO 원가 흐름 Sankey</h3>
            <small>단위: 백만원 · 노드 또는 연결선에 호버하면 해당 배부 경로만 강조됩니다</small>
          </div>
          <span className="pill-tag">{sgaMethod === "abc" ? "ABC 동인 (주문30·출하45·지원25)" : "매출 비중 배부"}</span>
        </div>
        <EChartBox option={sankeyOption} height={390} theme={theme} />
      </div>

      <div className="cards-2">
        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>고객 × 제품 세그먼트 손익 대조</h3>
              <small>단위: 백만원 · 배부 기준 전환 시 K1·K2·K3 영업이익 변화</small>
            </div>
          </div>
          <EChartBox option={segOption} height={300} theme={theme} />
        </div>

        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>자재원장(CKMLCP) 실제원가 배부</h3>
              <small>재고 잔여 시 매출원가·기말재고 안분 및 자동 분개</small>
            </div>
            <span className="pill-status">
              <CheckCircle2 size={12} /> 검산 PASS (오차 {mlRes.identityErr.toFixed(4)})
            </span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px 14px", marginBottom: 12 }}>
            <div className="slider-row">
              <div className="slider-top">
                <span>당기 판매량 (가용 {mlRes.cumQty}개)</span>
                <b>{mlRes.sold}개</b>
              </div>
              <input
                type="range"
                min={200}
                max={mlRes.cumQty}
                step={100}
                value={mlRes.sold}
                onChange={(e) => setMl((prev) => ({ ...prev, sold: Number(e.target.value) }))}
              />
            </div>
            <div className="slider-row">
              <div className="slider-top">
                <span>제조원가 차이 (+불리/−유리)</span>
                <b>{ml.variance >= 0 ? `+${ml.variance}` : ml.variance}백만</b>
              </div>
              <input
                type="range"
                min={-150}
                max={240}
                step={10}
                value={ml.variance}
                onChange={(e) => setMl((prev) => ({ ...prev, variance: Number(e.target.value) }))}
              />
            </div>
          </div>
          <EChartBox option={mlOption} height={190} theme={theme} />
          <pre className="pre-entry" style={{ marginTop: 10 }}>
            {ml.variance >= 0
              ? `차) 매출원가(P&L)  ${mlRes.soldVar.toFixed(1)}백만  /  차) 제품재고(BS)  ${mlRes.endVar.toFixed(1)}백만\n    대) 제조원가차이(CO88 상계)  ${ml.variance.toFixed(1)}백만   [PUP: ${mlRes.pup.toFixed(1)}천원]`
              : `차) 제조원가차이(유리 상계)  ${Math.abs(ml.variance).toFixed(1)}백만\n    대) 매출원가(P&L)  ${Math.abs(mlRes.soldVar).toFixed(1)}백만  /  대) 제품재고(BS)  ${Math.abs(mlRes.endVar).toFixed(1)}백만   [PUP: ${mlRes.pup.toFixed(1)}천원]`}
          </pre>
        </div>
      </div>
    </motion.div>
  );
}
