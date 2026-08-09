/**
 * Service-worker lifecycle control.
 *
 * The PWA service worker precaches the app shell. On Lovable preview/dev
 * origins that stale shell can be served for deep links (e.g. /admin),
 * which renders an old bundle — showing a blank page or the app's 404 view
 * even though the current code has the route. So: only register the worker on
 * the real published origin, and aggressively clean up any worker + caches
 * that were already installed on preview/dev origins.
 */

function isPreviewOrDevOrigin(): boolean {
  const h = window.location.hostname;
  return (
    h === "localhost" ||
    h === "127.0.0.1" ||
    h.endsWith(".local") ||
    h.includes("-preview--") ||
    h.includes("lovableproject.com") ||
    h.includes("sandbox")
  );
}

async function purgeServiceWorkers() {
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    let removed = false;
    for (const reg of regs) {
      removed = (await reg.unregister()) || removed;
    }
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
    if (removed) {
      // The stale worker was controlling this page; reload to get fresh assets.
      window.location.reload();
    }
  } catch (err) {
    console.warn("[sw] purge failed", err);
  }
}

export function setupServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  if (isPreviewOrDevOrigin()) {
    void purgeServiceWorkers();
    return;
  }

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((err) => {
      console.warn("[sw] registration failed", err);
    });
  });
}
