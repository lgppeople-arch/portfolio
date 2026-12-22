import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import avatarImg from "@legacy-assets/img/avatar.webp";

import { resolveExternalHref, type ExternalLinkTarget } from "../utils/externalNav";

export type AppRoute = "home" | "capex" | "sapco";

interface GuideWidgetReactProps {
  onNavigate: (route: AppRoute) => void;
  onExternalClick: (e: React.MouseEvent<HTMLAnchorElement>, target: ExternalLinkTarget) => void;
}

interface Choice {
  label: string;
  hint: string;
  next?: string;
  route?: AppRoute;
  ext?: ExternalLinkTarget;
  tag?: string;
}

const TREE: Record<string, { crumb: string; say: string; choices: Choice[] }> = {
  root: {
    crumb: "처음",
    say: "보고 싶은 분석 리포트나 메뉴를 클릭해 선택해 주십시오.",
    choices: [
      { label: "개요 · 임원용 핵심 요약", hint: "6년 경력 브리프 및 디자인 시스템 명세", route: "home", tag: "개요" },
      { label: "Exhibit 01 · 설비투자 NPV & 실물옵션", hint: "2D 히트맵 · 선택적 3D 곡면 · 몬테카를로", route: "capex", tag: "투자" },
      { label: "Exhibit 02 · SAP CO 원가 흐름 & ML", hint: "Sankey 흐름도 · ABC 배부 · 자재원장 분개", route: "sapco", tag: "원가" },
      { label: "기존 전체 포트폴리오 페이지", hint: "41개 전체 페이지 · SAP CO 매뉴얼 · 사이트맵", next: "legacy" },
    ],
  },
  legacy: {
    crumb: "기존 포트폴리오",
    say: "기존 HTML 포트폴리오의 주요 페이지로 이동합니다.",
    choices: [
      { label: "기존 포트폴리오 홈", hint: "3분 요약 · 경력 · 업무 사례 · 294개 검산", ext: { relPath: "../index.html", livePath: "index.html", fileLabel: "index.html" }, tag: "홈" },
      { label: "SAP CO 월마감 10단계 매뉴얼", hint: "초보자 절차 · 트러블슈팅 6선 · T-Code 사전", ext: { relPath: "../sap-co-manual.html", fileLabel: "sap-co-manual.html" }, tag: "매뉴얼" },
      { label: "전체 사이트맵 & 배경 데모", hint: "41개 페이지 탐색 + 배경 스튜디오", ext: { relPath: "../sitemap.html", fileLabel: "sitemap.html" }, tag: "지도" },
      { label: "도구·리포트 전체 모음", hint: "도구 17개 · 리포트 12편 · 읽는 경로 6가지", ext: { relPath: "../tools/index.html", livePath: "tools/index.html", fileLabel: "tools/index.html" }, tag: "허브" },
    ],
  },
};

export function GuideWidgetReact({ onNavigate, onExternalClick }: GuideWidgetReactProps) {
  const [open, setOpen] = useState(false);
  const [stack, setStack] = useState<string[]>(["root"]);
  const [tipVisible, setTipVisible] = useState(true);

  const curKey = stack[stack.length - 1];
  const node = TREE[curKey] || TREE.root;

  return (
    <div
      style={{
        position: "fixed",
        right: "max(20px, env(safe-area-inset-right, 0px))",
        bottom: "max(20px, env(safe-area-inset-bottom, 0px))",
        zIndex: 60,
      }}
    >
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            style={{
              position: "absolute",
              right: 0,
              bottom: 68,
              width: "min(352px, calc(100vw - 24px))",
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderTop: "2px solid var(--ink)",
              borderRadius: 12,
              boxShadow: "0 14px 36px rgba(17, 19, 21, 0.14)",
              overflow: "hidden",
            }}
            role="dialog"
            aria-label="클릭 선택 길잡이"
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "12px 14px",
                background: "var(--surface-subtle)",
                borderBottom: "1px solid var(--border)",
              }}
            >
              <img
                src={avatarImg}
                alt="이기표 가이드 캐릭터"
                style={{ width: 34, height: 34, borderRadius: "50%", objectFit: "cover", border: "1px solid var(--border)" }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <b style={{ display: "block", fontSize: 13.5, lineHeight: 1.25 }}>포트폴리오 길잡이</b>
                <span style={{ display: "block", fontSize: 11, color: "var(--ink-muted)" }}>클릭 선택 안내 · 입력 없음</span>
              </div>
              <button
                type="button"
                className="btn-sm"
                aria-label="가이드 닫기"
                onClick={() => setOpen(false)}
                style={{ padding: "3px 8px" }}
              >
                ×
              </button>
            </div>

            {stack.length > 1 && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "7px 14px",
                  borderBottom: "1px solid var(--border)",
                  fontSize: 11.5,
                  color: "var(--ink-muted)",
                }}
              >
                <span>{stack.map((k) => TREE[k]?.crumb || k).join(" › ")}</span>
                <div style={{ display: "flex", gap: 5 }}>
                  <button type="button" className="btn-sm" onClick={() => setStack((s) => s.slice(0, -1))}>
                    ← 뒤로
                  </button>
                  <button type="button" className="btn-sm" onClick={() => setStack(["root"])}>
                    ↺ 처음
                  </button>
                </div>
              </div>
            )}

            <div style={{ padding: 14, display: "grid", gap: 10 }}>
              <div
                style={{
                  padding: "9px 11px",
                  borderRadius: 8,
                  background: "var(--surface-subtle)",
                  fontSize: 12.5,
                  lineHeight: 1.55,
                  color: "var(--ink-body)",
                }}
              >
                {node.say}
              </div>

              <div style={{ display: "grid", gap: 6 }}>
                {node.choices.map((c) =>
                  c.ext ? (
                    <a
                      key={c.label}
                      href={resolveExternalHref(c.ext).href}
                      onClick={(e) => {
                        onExternalClick(e, c.ext!);
                        setOpen(false);
                      }}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "minmax(0, 1fr) auto",
                        gap: "2px 10px",
                        alignItems: "center",
                        padding: "9px 11px",
                        borderRadius: 8,
                        border: "1px solid var(--border)",
                        background: "var(--surface)",
                        color: "var(--ink)",
                        textDecoration: "none",
                      }}
                    >
                      <b style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}>
                        {c.label}
                        {c.tag && <span className="pill-tag">{c.tag}</span>}
                      </b>
                      <small style={{ gridColumn: 1, fontSize: 11.5, color: "var(--ink-muted)" }}>{c.hint}</small>
                      <span className="num" style={{ gridColumn: 2, gridRow: "1 / span 2", color: "var(--accent)", fontWeight: 700 }}>
                        →
                      </span>
                    </a>
                  ) : (
                    <button
                      key={c.label}
                      type="button"
                      onClick={() => {
                        if (c.next) setStack((s) => [...s, c.next!]);
                        else if (c.route) {
                          onNavigate(c.route);
                          setOpen(false);
                        }
                      }}
                      style={{
                        width: "100%",
                        textAlign: "left",
                        font: "inherit",
                        cursor: "pointer",
                        display: "grid",
                        gridTemplateColumns: "minmax(0, 1fr) auto",
                        gap: "2px 10px",
                        alignItems: "center",
                        padding: "9px 11px",
                        borderRadius: 8,
                        border: "1px solid var(--border)",
                        background: "var(--surface)",
                        color: "var(--ink)",
                      }}
                    >
                      <b style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}>
                        {c.label}
                        {c.tag && <span className="pill-tag">{c.tag}</span>}
                      </b>
                      <small style={{ gridColumn: 1, fontSize: 11.5, color: "var(--ink-muted)" }}>{c.hint}</small>
                      <span className="num" style={{ gridColumn: 2, gridRow: "1 / span 2", color: "var(--accent)", fontWeight: 700 }}>
                        {c.next ? "›" : "→"}
                      </span>
                    </button>
                  )
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "flex-end" }}>
        {tipVisible && !open && (
          <button
            type="button"
            className="btn-sm"
            onClick={() => {
              setTipVisible(false);
              setOpen(true);
            }}
            style={{ borderRadius: 999, padding: "6px 12px" }}
          >
            빠른 메뉴 선택
          </button>
        )}
        <button
          type="button"
          aria-expanded={open}
          aria-label="클릭 선택 가이드 열기"
          onClick={() => {
            setTipVisible(false);
            setOpen((v) => !v);
          }}
          style={{
            width: 52,
            height: 52,
            padding: 0,
            borderRadius: "50%",
            border: "1.5px solid var(--ink)",
            background: "var(--surface)",
            overflow: "hidden",
            cursor: "pointer",
            boxShadow: "0 8px 22px rgba(17, 19, 21, 0.16)",
          }}
        >
          <img src={avatarImg} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        </button>
      </div>
    </div>
  );
}
