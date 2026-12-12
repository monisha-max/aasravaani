"use client";
/**
 * Registers the service worker (public/sw.js) so the app opens with no signal after one visit.
 * Only in a production build: in development it would serve stale files while the code changes.
 */
import { useEffect } from "react";
import { withBase } from "@/lib/base";

export function Offline() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    // After the page has loaded, so it never competes with the first screen for a slow connection.
    const register = () =>
      navigator.serviceWorker
        .register(withBase("/sw.js"), { scope: withBase("/") })
        .then(() => navigator.serviceWorker.ready)
        .then((reg) => {
          // This visit's scripts and fonts loaded before the worker existed, so it never saw them. Hand
          // it the list; it keeps this app's own files (and ignores anything else) from the browser's
          // cache, so a first visit already opens with no signal.
          const urls = performance.getEntriesByType("resource").map((e) => e.name);
          reg.active?.postMessage({ type: "keep", urls });
        })
        .catch(() => {});
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);
  return null;
}
