/* 단독 미리보기(srcdoc/blob/file)와 실제 호스팅(GitHub Pages/로컬 서버) 환경 모두에서
   외부 포트폴리오 링크가 무반응으로 보이지 않도록 안전하게 처리합니다. */

const LIVE_BASE = "https://lgppeople-arch.github.io/portfolio/";

export interface ExternalLinkTarget {
  relPath: string; // e.g. "../index.html", "../sap-co-manual.html"
  livePath?: string; // GitHub Pages에 이미 배포된 경로 (있을 경우 단독 미리보기에서 새 탭으로 열기)
  fileLabel: string; // 파일 탐색기 기준 파일명
}

export function isIsolatedPreview(): boolean {
  if (typeof window === "undefined") return false;
  const proto = window.location.protocol;
  const href = window.location.href || "";
  if (proto === "about:" || proto === "blob:" || proto === "data:" || proto === "file:") return true;
  if (href.indexOf("preview.html") >= 0 && window.self !== window.top) return true;
  return false;
}

export function resolveExternalHref(target: ExternalLinkTarget): { href: string; newTab: boolean; localOnlyInPreview: boolean } {
  if (!isIsolatedPreview()) {
    return { href: target.relPath, newTab: false, localOnlyInPreview: false };
  }
  if (target.livePath !== undefined) {
    return { href: LIVE_BASE + target.livePath, newTab: true, localOnlyInPreview: false };
  }
  return { href: "#local-preview-notice", newTab: false, localOnlyInPreview: true };
}
