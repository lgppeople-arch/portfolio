/* 기존 포트폴리오의 검산 완료된 UMD 계산 엔진(assets/engines/capexmc.js, assets/fin.js)을
   React + TypeScript 앱에서 그대로 불러와 100% 동일한 숫자를 재사용합니다. */
import CapexMcEngine from "@legacy-assets/engines/capexmc.js";
import Fin from "@legacy-assets/fin.js";

export interface CapexParams {
  capex: number;
  years: number;
  taxlife: number;
  maint: number;
  salvage: number;
  capa: number;
  util: number;
  ramp1: number;
  ramp2: number;
  asp: number;
  cr: number;
  uvc: number;
  fixed: number;
  wc: number;
  tax: number;
  rate: number;
}

export interface CapexStageParams {
  share1: number;
  capex1: number;
  fixed1: number;
  prem2: number;
  year: number;
  obs: number;
}

export interface CapexSimSummary {
  mean: number;
  sd: number;
  p5: number;
  p50: number;
  p95: number;
  pLoss: number;
  se: number;
}

export interface CapexSimResult {
  n: number;
  full: CapexSimSummary;
  staged: CapexSimSummary;
  fullVals: number[];
  stagedVals: number[];
  pExpand: number;
  base: number;
  baseIrr: number | null;
  baseStaged: number;
  baseExpand: boolean;
  option: number;
  optionSe: number;
}

export const CAPEX_DEFAULTS: CapexParams = { ...CapexMcEngine.P0 };
export const STAGE_DEFAULTS: CapexStageParams = { ...CapexMcEngine.STAGE };

export function runCapexProject(p: CapexParams): { fcf: number[]; npv: number; irr: number | null; payback: number | null } {
  const pr = CapexMcEngine.project(p, {});
  return {
    fcf: pr.fcf as number[],
    npv: pr.npv as number,
    irr: CapexMcEngine.irr(pr) as number | null,
    payback: Fin.payback(pr.fcf) as number | null,
  };
}

export function runCapexSimulation(p: CapexParams, st: CapexStageParams): CapexSimResult {
  return CapexMcEngine.simulate(p, { n: 2000, seed: 2024 }, st) as CapexSimResult;
}

/* 가동률(util) × 할인율(rate) 3D NPV 곡면 그리드 생성 */
export function buildNpvSurfaceGrid(p: CapexParams, gridN = 23) {
  const utils: number[] = [];
  const rates: number[] = [];
  const uMin = 50;
  const uMax = 100;
  const rMin = 4;
  const rMax = 14;

  for (let i = 0; i < gridN; i++) {
    utils.push(uMin + ((uMax - uMin) * i) / (gridN - 1));
    rates.push(rMin + ((rMax - rMin) * i) / (gridN - 1));
  }

  const values: number[][] = [];
  let zMin = Infinity;
  let zMax = -Infinity;

  for (let rIdx = 0; rIdx < gridN; rIdx++) {
    const row: number[] = [];
    for (let uIdx = 0; uIdx < gridN; uIdx++) {
      const pr = CapexMcEngine.project({ ...p, util: utils[uIdx], rate: rates[rIdx] }, {});
      const v = pr.npv as number;
      row.push(v);
      if (v < zMin) zMin = v;
      if (v > zMax) zMax = v;
    }
    values.push(row);
  }

  return { utils, rates, values, zMin, zMax };
}

/* ---------- SAP CO 월마감 원가 흐름 (co-close.html 세라믹 공장 동일 데이터) ---------- */
export type SgaMethod = "abc" | "revenue";

export interface CoFlowResult {
  nodes: { name: string; depth: number; category: string }[];
  links: { source: string; target: string; value: number }[];
  segments: {
    id: string;
    customer: string;
    product: string;
    revenue: number;
    cogs: number;
    sga: number;
    op: number;
    marginPct: number;
  }[];
  totalRevenue: number;
  totalCogs: number;
  totalSga: number;
  totalOp: number;
}

export function computeSapCoFlow(sgaMethod: SgaMethod): CoFlowResult {
  // 1차 원가 (백만원)
  const bal: Record<string, number> = {
    "9000 본사": 280,
    "4200 유틸리티": 350,
    "4100 설비보전": 220,
    "2100 성형": 450,
    "2200 소성": 600,
    "2300 가공": 430,
    "6100 영업·판관": 280,
  };

  const links: { source: string; target: string; value: number }[] = [];

  // FI 원천 → 1차 원가센터
  Object.entries(bal).forEach(([cc, amt]) => {
    links.push({ source: "FI 1차 원가 (2,610)", target: cc, value: amt });
  });

  // 1단계: 9000 본사(280) → 인원(총 160명)
  const s1: [string, number][] = [
    ["4200 유틸리티", 6],
    ["4100 설비보전", 12],
    ["2100 성형", 40],
    ["2200 소성", 30],
    ["2300 가공", 52],
    ["6100 영업·판관", 20],
  ];
  const s1Tot = s1.reduce((a, [, q]) => a + q, 0);
  s1.forEach(([rcv, q]) => {
    const v = +(bal["9000 본사"] * (q / s1Tot)).toFixed(2);
    bal[rcv] += v;
    links.push({ source: "9000 본사", target: rcv, value: v });
  });

  // 2단계: 4200 유틸리티 → 전력 MWh(총 1,500)
  const s2: [string, number][] = [
    ["4100 설비보전", 50],
    ["2100 성형", 300],
    ["2200 소성", 900],
    ["2300 가공", 250],
  ];
  const s2Tot = s2.reduce((a, [, q]) => a + q, 0);
  s2.forEach(([rcv, q]) => {
    const v = +(bal["4200 유틸리티"] * (q / s2Tot)).toFixed(2);
    bal[rcv] += v;
    links.push({ source: "4200 유틸리티", target: rcv, value: v });
  });

  // 3단계: 4100 설비보전 → 보전시간(총 1,600)
  const s3: [string, number][] = [
    ["2100 성형", 400],
    ["2200 소성", 700],
    ["2300 가공", 500],
  ];
  const s3Tot = s3.reduce((a, [, q]) => a + q, 0);
  s3.forEach(([rcv, q]) => {
    const v = +(bal["4100 설비보전"] * (q / s3Tot)).toFixed(2);
    bal[rcv] += v;
    links.push({ source: "4100 설비보전", target: rcv, value: v });
  });

  // 생산 CC → 제품 오더 활동 배부 (실제 활동량 기준)
  const actTotal: Record<string, number> = { "2100 성형": 8000, "2200 소성": 3000, "2300 가공": 10000 };
  const prodAct: Record<string, Record<string, number>> = {
    "제품 H (히터)": { "2100 성형": 2500, "2200 소성": 1200, "2300 가공": 5000 },
    "제품 E (정전척)": { "2100 성형": 2000, "2200 소성": 1000, "2300 가공": 4000 },
    "제품 C (범용)": { "2100 성형": 3500, "2200 소성": 800, "2300 가공": 1000 },
  };
  const prodMat: Record<string, number> = {
    "제품 H (히터)": 260,
    "제품 E (정전척)": 300,
    "제품 C (범용)": 340,
  };
  const prodCost: Record<string, number> = { ...prodMat };

  Object.entries(prodMat).forEach(([prod, mat]) => {
    links.push({ source: "MM 직접재료비 (900)", target: prod, value: mat });
  });

  Object.entries(prodAct).forEach(([prod, uses]) => {
    Object.entries(uses).forEach(([cc, qty]) => {
      const v = +(bal[cc] * (qty / actTotal[cc])).toFixed(2);
      prodCost[prod] += v;
      links.push({ source: cc, target: prod, value: v });
    });
  });

  // 판매 세그먼트 (고객 × 제품)
  const rawSales = [
    { id: "K1 · 히터", customer: "K1 국내 메모리", product: "제품 H (히터)", shareOfProd: 1200 / 2000, revenue: 960, orders: 40, ship: 60, sup: 30 },
    { id: "K1 · 정전척", customer: "K1 국내 메모리", product: "제품 E (정전척)", shareOfProd: 900 / 1500, revenue: 990, orders: 30, ship: 45, sup: 40 },
    { id: "K2 · 히터", customer: "K2 해외 파운드리", product: "제품 H (히터)", shareOfProd: 800 / 2000, revenue: 680, orders: 12, ship: 12, sup: 60 },
    { id: "K2 · 정전척", customer: "K2 해외 파운드리", product: "제품 E (정전척)", shareOfProd: 600 / 1500, revenue: 690, orders: 10, ship: 10, sup: 70 },
    { id: "K3 · 범용", customer: "K3 범용 유통", product: "제품 C (범용)", shareOfProd: 1, revenue: 800, orders: 260, ship: 300, sup: 20 },
  ];

  const totRev = rawSales.reduce((s, r) => s + r.revenue, 0);
  const totOrd = rawSales.reduce((s, r) => s + r.orders, 0);
  const totShip = rawSales.reduce((s, r) => s + r.ship, 0);
  const totSup = rawSales.reduce((s, r) => s + r.sup, 0);
  const sgaPool = bal["6100 영업·판관"]; // 315.0

  const segments = rawSales.map((r) => {
    const cogs = +(prodCost[r.product] * r.shareOfProd).toFixed(2);
    const sgaShare =
      sgaMethod === "abc"
        ? 0.3 * (r.orders / totOrd) + 0.45 * (r.ship / totShip) + 0.25 * (r.sup / totSup)
        : r.revenue / totRev;
    const sga = +(sgaPool * sgaShare).toFixed(2);
    const op = +(r.revenue - cogs - sga).toFixed(2);
    links.push({ source: r.product, target: r.id, value: cogs });
    links.push({ source: "6100 영업·판관", target: r.id, value: sga });
    return {
      id: r.id,
      customer: r.customer,
      product: r.product,
      revenue: r.revenue,
      cogs,
      sga,
      op,
      marginPct: (op / r.revenue) * 100,
    };
  });

  const nodes = [
    { name: "FI 1차 원가 (2,610)", depth: 0, category: "source" },
    { name: "MM 직접재료비 (900)", depth: 0, category: "source" },
    { name: "9000 본사", depth: 1, category: "aux" },
    { name: "4200 유틸리티", depth: 1, category: "aux" },
    { name: "4100 설비보전", depth: 2, category: "aux" },
    { name: "2100 성형", depth: 3, category: "prod" },
    { name: "2200 소성", depth: 3, category: "prod" },
    { name: "2300 가공", depth: 3, category: "prod" },
    { name: "6100 영업·판관", depth: 3, category: "sga" },
    { name: "제품 H (히터)", depth: 4, category: "product" },
    { name: "제품 E (정전척)", depth: 4, category: "product" },
    { name: "제품 C (범용)", depth: 4, category: "product" },
    ...segments.map((s) => ({ name: s.id, depth: 5, category: "segment" })),
  ];

  const totalCogs = segments.reduce((a, s) => a + s.cogs, 0);
  const totalSga = segments.reduce((a, s) => a + s.sga, 0);
  return {
    nodes,
    links,
    segments,
    totalRevenue: totRev,
    totalCogs,
    totalSga,
    totalOp: totRev - totalCogs - totalSga,
  };
}

/* ---------- 자재원장(ML) 실제원가 배부 엔진 ---------- */
export interface MlInput {
  beg: number;
  prod: number;
  sold: number;
  stdUnit: number;
  variance: number;
}

export function computeMaterialLedger(inp: MlInput) {
  const beg = Math.max(0, inp.beg);
  const prod = Math.max(1, inp.prod);
  const cumQty = beg + prod;
  const sold = Math.min(cumQty, Math.max(0, inp.sold));
  const endQty = cumQty - sold;
  const begStd = (beg * inp.stdUnit) / 1000;
  const prodStd = (prod * inp.stdUnit) / 1000;
  const cumStd = begStd + prodStd;
  const cumAct = cumStd + inp.variance;
  const soldShare = sold / cumQty;
  const invShare = 1 - soldShare;
  const soldStd = (sold * inp.stdUnit) / 1000;
  const endStd = (endQty * inp.stdUnit) / 1000;
  const soldVar = inp.variance * soldShare;
  const endVar = inp.variance * invShare;
  const soldAct = soldStd + soldVar;
  const endAct = endStd + endVar;
  const pup = (cumAct * 1000) / cumQty;
  return {
    beg,
    prod,
    cumQty,
    sold,
    endQty,
    begStd,
    prodStd,
    cumStd,
    cumAct,
    soldShare,
    invShare,
    soldStd,
    endStd,
    soldVar,
    endVar,
    soldAct,
    endAct,
    pup,
    identityErr: Math.abs(soldAct + endAct - cumAct),
  };
}
