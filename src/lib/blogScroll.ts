export type BlogReturnSource = "home" | "blog";

interface SavedScrollState {
  y: number;
  page?: number;
}

const scrollKey = (source: BlogReturnSource) => `smartist:scroll:${source}`;
const restoreFlagKey = (source: BlogReturnSource) => `smartist:restore:${source}`;

export function saveBlogScrollPosition(
  source: BlogReturnSource,
  page?: number
): void {
  if (typeof window === "undefined") return;
  try {
    const state: SavedScrollState = {
      y: window.scrollY,
      ...(typeof page === "number" ? { page } : {}),
    };
    window.sessionStorage.setItem(scrollKey(source), JSON.stringify(state));
  } catch {
    // Ignore storage errors (e.g., private browsing quota restrictions)
  }
}

export function requestBlogScrollRestore(source: BlogReturnSource): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(restoreFlagKey(source), "1");
  } catch {
    // Ignore storage errors
  }
}

export function peekBlogScrollRestore(
  source: BlogReturnSource
): SavedScrollState | null {
  if (typeof window === "undefined") return null;
  try {
    if (window.sessionStorage.getItem(restoreFlagKey(source)) !== "1") {
      return null;
    }
    const raw = window.sessionStorage.getItem(scrollKey(source));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedScrollState;
    if (typeof parsed?.y !== "number" || !Number.isFinite(parsed.y)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearBlogScrollRestore(source: BlogReturnSource): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(restoreFlagKey(source));
    window.sessionStorage.removeItem(scrollKey(source));
  } catch {
    // Ignore storage errors
  }
}

export function scrollToSavedY(y: number): void {
  if (typeof window === "undefined") return;
  const applyScroll = () => {
    window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
  };
  applyScroll();
  window.requestAnimationFrame(() => {
    applyScroll();
    // Run one more short tick in case layout finishes expanding after hydration
    window.setTimeout(applyScroll, 60);
  });
}
