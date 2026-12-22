import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, Moon, Sun } from "lucide-react";
import { HomeView } from "./views/HomeView";
import { CapexLabView } from "./views/CapexLabView";
import { SapCoLabView } from "./views/SapCoLabView";
import { GuideWidgetReact, type AppRoute } from "./components/GuideWidgetReact";
import { resolveExternalHref, type ExternalLinkTarget } from "./utils/externalNav";

const THEME_KEY = "lgp.theme";

export function App() {
  const [route, setRoute] = useState<AppRoute>("home");
  const [notice, setNotice] = useState<string>("");
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(""), 4200);
    return () => window.clearTimeout(t);
  }, [notice]);

  const navigate = (next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleExternalClick = (e: React.MouseEvent<HTMLAnchorElement>, target: ExternalLinkTarget) => {
    const resolved = resolveExternalHref(target);
    if (resolved.localOnlyInPreview) {
      e.preventDefault();
      setNotice(
        `단독 미리보기 모드에서는 로컬 파일(${target.fileLabel})로 직접 이동할 수 없습니다. 왼쪽 파일 목록에서 ${target.fileLabel}을 열어 확인해 주십시오.`
      );
      return;
    }
    if (resolved.newTab) {
      e.preventDefault();
      const opened = window.open(resolved.href, "_blank", "noopener,noreferrer");
      if (!opened) {
        setNotice(`새 탭 열기가 제한되어 있습니다. 배포 주소: ${resolved.href}`);
      } else {
        setNotice(`기존 배포 사이트(${target.fileLabel})를 새 탭으로 열었습니다.`);
      }
    }
  };

  const coManualLink: ExternalLinkTarget = { relPath: "../sap-co-manual.html", fileLabel: "sap-co-manual.html" };
  const legacyHomeLink: ExternalLinkTarget = { relPath: "../index.html", livePath: "index.html", fileLabel: "index.html" };

  return (
    <>
      <header className="app-head">
        <div className="wrap app-head-inner">
          <button type="button" className="app-brand" onClick={() => navigate("home")}>
            <span className="mono">LGP</span>
            <span>
              <b>이기표</b>
              <small>FINANCIAL &amp; STRATEGIC PLANNING</small>
            </span>
          </button>

          <nav className="app-nav" aria-label="주 메뉴">
            <button
              type="button"
              className="app-nav-btn"
              aria-current={route === "home" ? "page" : undefined}
              onClick={() => navigate("home")}
            >
              개요
            </button>
            <button
              type="button"
              className="app-nav-btn"
              aria-current={route === "capex" ? "page" : undefined}
              onClick={() => navigate("capex")}
            >
              Exhibit 01 · 설비투자
            </button>
            <button
              type="button"
              className="app-nav-btn"
              aria-current={route === "sapco" ? "page" : undefined}
              onClick={() => navigate("sapco")}
            >
              Exhibit 02 · SAP CO
            </button>
            <span className="app-nav-sep" aria-hidden="true" />
            <a
              className="app-ext-link"
              href={resolveExternalHref(coManualLink).href}
              onClick={(e) => handleExternalClick(e, coManualLink)}
            >
              CO 매뉴얼 <ExternalLink size={12} />
            </a>
            <a
              className="app-ext-link"
              href={resolveExternalHref(legacyHomeLink).href}
              onClick={(e) => handleExternalClick(e, legacyHomeLink)}
            >
              기존 홈 <ExternalLink size={12} />
            </a>
          </nav>

          <button
            type="button"
            className="theme-pill"
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            aria-label={theme === "dark" ? "밝은 화면으로 바꾸기" : "어두운 화면으로 바꾸기"}
          >
            {theme === "dark" ? <Sun size={13} /> : <Moon size={13} />}
            <span>{theme === "dark" ? "라이트" : "다크"}</span>
          </button>
        </div>
      </header>

      <main>
        <AnimatePresence mode="wait">
          {route === "home" && <HomeView key="home" onNavigate={navigate} onExternalClick={handleExternalClick} />}
          {route === "capex" && <CapexLabView key="capex" theme={theme} />}
          {route === "sapco" && <SapCoLabView key="sapco" theme={theme} />}
        </AnimatePresence>
      </main>

      <footer className="app-foot">
        <div className="wrap app-foot-inner">
          <span className="num">DESIGN.md · Minimal Consulting &amp; Research System</span>
          <span>
            기존 <code>assets/engines/</code> 검산 엔진을 연결한 격리 앱(<code>app/</code>) · 모든 예시 수치는 가상입니다.
          </span>
        </div>
      </footer>

      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            role="status"
            aria-live="polite"
            style={{
              position: "fixed",
              left: "50%",
              bottom: 24,
              transform: "translateX(-50%)",
              zIndex: 80,
              maxWidth: "min(560px, calc(100vw - 32px))",
              padding: "11px 16px",
              borderRadius: 8,
              background: "var(--ink)",
              color: "var(--canvas)",
              fontSize: 13,
              lineHeight: 1.5,
              boxShadow: "0 10px 28px rgba(0,0,0,0.22)",
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice("")}
              style={{
                background: "transparent",
                border: 0,
                color: "var(--canvas)",
                opacity: 0.75,
                cursor: "pointer",
                fontSize: 16,
                lineHeight: 1,
                padding: 0,
              }}
              aria-label="알림 닫기"
            >
              ×
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <GuideWidgetReact onNavigate={navigate} onExternalClick={handleExternalClick} />
    </>
  );
}
