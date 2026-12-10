import { lazy, type ComponentType } from "react";

const RELOAD_KEY = "tb-chunk-reload";

/**
 * Lazy route loader that recovers from stale-deploy chunk failures.
 * After a new Pages deploy, a browser holding the old index.html can
 * request a deleted hashed chunk; the dynamic import then rejects and
 * the ErrorBoundary shows "Something went wrong" (seen on /blog).
 * Reload once to fetch the fresh index/chunks instead.
 */
export function lazyRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
) {
  return lazy(async () => {
    try {
      const mod = await importer();
      try { sessionStorage.removeItem(RELOAD_KEY); } catch { /* ignore */ }
      return mod;
    } catch (err) {
      let already = false;
      try {
        already = sessionStorage.getItem(RELOAD_KEY) === "1";
        if (!already) sessionStorage.setItem(RELOAD_KEY, "1");
      } catch { /* storage blocked */ }
      if (!already && typeof window !== "undefined") {
        window.location.reload();
        // Keep Suspense pending while the reload happens.
        return new Promise<{ default: T }>(() => {});
      }
      throw err;
    }
  });
}
