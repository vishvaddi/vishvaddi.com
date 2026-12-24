// Offline support. The offline page is always saved. Public Site Tools and
// Prepping pages are saved once a visitor opens one of them.
//
// Saved copies are fetched without cookies and only from the list the build
// writes below, so a signed-in owner session can never leave a private page or
// link in the cache. Pages come from the network whenever it answers in time.
const MANIFEST = /*OFFLINE_MANIFEST*/ { version: "dev", pages: {}, assets: {} };
const OFFLINE_CACHE = "offline-v3";
const TOOLS_CACHE = "vv-tools-v1";
const OFFLINE_URL = "/offline/";
const PAGE_WAIT_MS = 5000;
const ASSET_WAIT_MS = 4000;

const ALL = { ...MANIFEST.pages, ...MANIFEST.assets };
const savedKey = (path) => `${path}?saved=${ALL[path]}`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(OFFLINE_CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    // Retire the former public-site precache without deleting saved tool data.
    for (const name of await caches.keys()) {
      const retired = name.startsWith("workbox-") || name === "books" || name === "gutendex";
      const staleOffline = name.startsWith("offline-") && name !== OFFLINE_CACHE;
      const staleTools = name.startsWith("vv-tools-") && name !== TOOLS_CACHE;
      if (retired || staleOffline || staleTools) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

let saving = null;
let slowUntil = 0;

async function saveTools() {
  const paths = Object.keys(ALL);
  if (!paths.length) return false;
  // Mid-deploy the live files can be newer than this worker's list; the next worker saves them.
  const live = await fetch("/offline-version.json", { cache: "no-store", credentials: "omit" });
  if (!live.ok || (await live.json()).version !== MANIFEST.version) return false;

  const cache = await caches.open(TOOLS_CACHE);
  const have = new Set((await cache.keys()).map((request) => {
    const url = new URL(request.url);
    return url.pathname + url.search;
  }));
  const missing = paths.filter((path) => !have.has(savedKey(path)));
  let failed = false;
  const worker = async () => {
    for (let path = missing.pop(); path; path = missing.pop()) {
      try {
        const response = await fetch(path, { credentials: "omit", cache: "no-cache" });
        if (response.status !== 200 || response.redirected) throw new Error(String(response.status));
        await cache.put(savedKey(path), response);
      } catch {
        failed = true;
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  if (failed) return false;

  // Old copies go only once the new set is complete, so there is always a working one.
  const wanted = new Set(paths.map(savedKey));
  for (const request of await cache.keys()) {
    const url = new URL(request.url);
    if (!wanted.has(url.pathname + url.search)) await cache.delete(request);
  }
  return true;
}

async function savedCopy(path) {
  const cache = await caches.open(TOOLS_CACHE);
  return (ALL[path] && (await cache.match(savedKey(path)))) || cache.match(path, { ignoreSearch: true });
}

function networkWithin(request, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("slow network")), ms);
    fetch(request).then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

async function respondWithPage(request, url) {
  const path = url.pathname.endsWith("/") ? url.pathname : `${url.pathname}/`;
  const saved = MANIFEST.pages[path] ? await savedCopy(path) : undefined;
  try {
    return await (saved ? networkWithin(request, PAGE_WAIT_MS) : fetch(request));
  } catch {
    if (saved) slowUntil = Date.now() + 30000;
    return saved || (await caches.match(OFFLINE_URL, { cacheName: OFFLINE_CACHE })) || Response.error();
  }
}

async function respondWithAsset(request, path) {
  const saved = await savedCopy(path);
  if (!saved) return fetch(request);
  // Names under /_astro/ include a content hash, so a saved copy is never out of date.
  if (path.startsWith("/_astro/") || Date.now() < slowUntil) return saved;
  return networkWithin(request, ASSET_WAIT_MS).catch(() => saved);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method && request.method !== "GET") return;
  const url = new URL(request.url, self.location.origin);
  if (request.mode === "navigate") {
    event.respondWith(respondWithPage(request, url));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (MANIFEST.assets[url.pathname] || url.pathname.startsWith("/_astro/")) {
    event.respondWith(respondWithAsset(request, url.pathname));
  }
});

self.addEventListener("message", (event) => {
  if (event.data !== "save-tools") return;
  saving = saving || saveTools().catch(() => false).finally(() => { saving = null; });
  event.waitUntil(saving.then((done) => {
    if (event.source) event.source.postMessage({ type: "tools-saved", done });
  }));
});
