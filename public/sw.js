/*
 * CaseQuill Static-Asset-Only Service Worker (PRD §6, §7, §15 & Stage 9 §13)
 * SECURITY INVARIANT:
 * - Caches immutable static shell & versioned JS/CSS/icon assets ONLY.
 * - NEVER caches /api/* requests, /auth/* requests, auth tokens, private/no-store responses,
 *   or user case content.
 * - All clinical drafts live strictly in Dexie/IndexedDB.
 * - Safe update lifecycle: does NOT force skipWaiting() silently while a user may be typing;
 *   waits for explicit `{ type: 'SKIP_WAITING' }` from the app after checking unsynced drafts.
 */
const CACHE_NAME = 'casequill-static-v3';
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.ico',
  '/favicon-16x16.png',
  '/favicon-32x32.png',
  '/favicon-48x48.png',
  '/icon.svg',
  '/apple-touch-icon.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/brand/casequill-mark-128.png',
  '/brand/casequill-mark.png',
  '/brand/casequill-logo.png',
];

function isCacheableStaticPath(pathname) {
  if (pathname.startsWith('/assets/aistudio/')) {
    return false;
  }
  if (pathname === '/' || pathname === '/index.html' || pathname === '/manifest.webmanifest') {
    return true;
  }
  if (
    pathname.startsWith('/assets/') ||
    pathname.startsWith('/brand/') ||
    pathname.startsWith('/src/assets/images/')
  ) {
    return true;
  }
  if (
    pathname === '/icon.svg' ||
    pathname === '/favicon.ico' ||
    pathname.startsWith('/favicon-') ||
    pathname.startsWith('/pwa-') ||
    pathname === '/apple-touch-icon.png' ||
    pathname === '/og-image.png' ||
    pathname === '/og-image.jpg' ||
    pathname === '/og-card.svg'
  ) {
    return true;
  }
  return false;
}

function isImmutableHashedAsset(pathname) {
  return pathname.startsWith('/assets/') && !pathname.startsWith('/assets/aistudio/');
}

function isStaleWhileRevalidateAsset(pathname) {
  return (
    pathname.startsWith('/brand/') ||
    pathname.startsWith('/src/assets/images/') ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/icon.svg' ||
    pathname === '/favicon.ico' ||
    pathname.startsWith('/favicon-') ||
    pathname.startsWith('/pwa-') ||
    pathname === '/apple-touch-icon.png'
  );
}

function cacheStaticIfSafe(req, response) {
  const cacheControl = (response.headers.get('Cache-Control') || '').toLowerCase();
  const hasSetCookie = response.headers.has('Set-Cookie');
  const isSafeStatic =
    response.ok &&
    response.type === 'basic' &&
    !hasSetCookie &&
    !cacheControl.includes('no-store') &&
    !cacheControl.includes('private');

  if (isSafeStatic) {
    const clone = response.clone();
    caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Explicitly NEVER cache API routes, admin routes, auth routes, auth headers, or cross-origin data
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/auth/') ||
    req.headers.has('Authorization') ||
    req.headers.has('Cookie')
  ) {
    return;
  }

  if (!isCacheableStaticPath(url.pathname)) {
    return;
  }

  // 1. Immutable Vite-hashed JS/CSS/font bundles -> Cache-First for instant repeat launches
  if (isImmutableHashedAsset(url.pathname)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((response) => {
          cacheStaticIfSafe(req, response);
          return response;
        });
      }),
    );
    return;
  }

  // 2. Brand graphics, icons, manifest & compressed growth images -> Stale-While-Revalidate
  if (isStaleWhileRevalidateAsset(url.pathname)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const networkFetch = fetch(req)
          .then((response) => {
            cacheStaticIfSafe(req, response);
            return response;
          })
          .catch(() => cached);
        return cached || networkFetch;
      }),
    );
    return;
  }

  // 3. HTML navigation shell -> Network-First with instant offline fallback
  event.respondWith(
    fetch(req)
      .then((response) => {
        cacheStaticIfSafe(req, response);
        return response;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('/index.html'))),
  );
});
