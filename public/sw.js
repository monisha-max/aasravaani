/*
 * AasraVaani's service worker: after one visit, the app opens with no signal.
 *
 * The questions, the verdict and the PDF filling all run on the phone, so a family at a bank branch
 * or in a village with patchy coverage can still type their answers and download the filled form.
 * Only hearing and reading (speech, the passbook photo) need the internet.
 *
 * What is cached: this app's own public files (pages, scripts, fonts, the blank official forms).
 * What is never cached: anything under /api/ (voice recordings, passbook photos, speech), and
 * anything from another site. The family's answers are not here at all; see src/lib/resume.ts.
 *
 * Data is not free on a prepaid plan, so up front this fetches only the two pages, the scripts they
 * run, and the four blank official forms (claim and join, about 400 KB). The page usually already has
 * those scripts, so they come from the phone's own browser cache. Anything else (the fonts, the
 * pictures of the form) is kept the first time the phone uses it; see Offline.tsx for files the page
 * loaded before this worker started.
 *
 * Built files have a new name on every release, so each release the family opens adds its own copy.
 * To clear old ones, change VERSION.
 */
const VERSION = "v1";
const CACHE = `aasra-${VERSION}`;
const SCOPE = new URL(self.registration.scope).pathname; // "/" or "/aasravaani/"
const PAGES = ["", "chat/"];
const FILES = ["claim", "join"].flatMap((f) => [`forms/pmsby-${f}-form.pdf`, `forms/pmjjby-${f}-form.pdf`]);
/** The scripts and styles a page names in its HTML. */
const ASSET = new RegExp(`${SCOPE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}_next/static/[^"'\\s)\\\\]+\\.(?:js|css)`, "g");

/** How long to wait for a fresh page before showing the saved one. On 2G a page can take far longer. */
const PAGE_WAIT_MS = 3500;

self.addEventListener("install", (event) => {
  event.waitUntil(precache());
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("aasra-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// The page lists the files it loaded before this worker was in charge, so they are kept too.
self.addEventListener("message", (event) => {
  const data = event.data;
  if (data && data.type === "keep" && Array.isArray(data.urls)) event.waitUntil(keep(data.urls));
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;
  if (url.pathname.startsWith(SCOPE + "api/")) return;

  if (req.mode === "navigate") {
    event.respondWith(page(req));
  } else if (isFile(url)) {
    // Built files have a new name whenever they change, and the blank forms never change: the saved copy is the copy.
    event.respondWith(saved(req));
  } else {
    event.respondWith(fresh(req));
  }
});

async function precache() {
  const cache = await caches.open(CACHE);
  const html = await Promise.all(PAGES.map((p) => keepPage(cache, SCOPE + p).catch(() => "")));
  const assets = new Set(html.flatMap((h) => h.match(ASSET) || []));
  // One missing file must not stop the rest from being saved.
  await Promise.all([...FILES.map((f) => SCOPE + f), ...assets].map((u) => cache.add(u).catch(() => {})));
}

/**
 * Saves a page under the address it really lives at, and returns its HTML. The two builds disagree on
 * the final "/" (the server build redirects /chat/ to /chat, the static one /chat to /chat/), and a
 * browser refuses a redirected answer to a page visit, so this stores a plain copy at the final address.
 */
async function keepPage(cache, url) {
  const res = await fetch(url);
  if (!res.ok) return "";
  const html = await res.text();
  await cache.put(res.url, new Response(html, { headers: { "Content-Type": res.headers.get("Content-Type") || "text/html; charset=utf-8" } }));
  return html;
}

async function keep(urls) {
  const cache = await caches.open(CACHE);
  const wanted = [...new Set(urls)].slice(0, 300).filter((u) => typeof u === "string" && isFile(u));
  await Promise.all(wanted.map(async (u) => (await cache.match(u)) || cache.add(u).catch(() => {})));
}

/** This app's own unchanging files: built scripts, styles and fonts, the forms, icons and field photos. */
function isFile(href) {
  let url;
  try {
    url = new URL(href, self.location.href);
  } catch {
    return false;
  }
  if (url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return false;
  return /^(_next\/static|forms|icons|field)\//.test(url.pathname.slice(SCOPE.length));
}

/** Pages: the newest from the network if it comes quickly, else the saved one, else wait for the network. */
async function page(req) {
  const cache = await caches.open(CACHE);
  const network = fetch(req).then((res) => {
    if (res.ok) cache.put(req, res.clone());
    return res;
  });
  const timer = new Promise((resolve) => setTimeout(resolve, PAGE_WAIT_MS, null));
  try {
    const first = await Promise.race([network, timer]);
    if (first) return first;
  } catch {
    // offline: fall through to the saved page
  }
  const hit = (await cache.match(req, { ignoreSearch: true })) || (await cache.match(otherSlash(req.url), { ignoreSearch: true }));
  if (hit) {
    network.catch(() => {}); // let the fresh copy land in the cache for next time
    return hit;
  }
  return network;
}

/** The same page with or without the final "/": links say /chat, the static build serves /chat/. */
function otherSlash(href) {
  const url = new URL(href);
  url.pathname = url.pathname.endsWith("/") ? url.pathname.slice(0, -1) : url.pathname + "/";
  return url.href;
}

async function saved(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

/** Anything else: the network, with the saved copy as the fallback. */
async function fresh(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (e) {
    const hit = await cache.match(req);
    if (hit) return hit;
    throw e;
  }
}
