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
  '/icon.svg',
  '/apple-touch-icon.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
];

function isCacheableStaticPath(pathname) {
  if (pathname === '/' || pathname === '/index.html' || pathname === '/manifest.webmanifest') {
    return true;
  }
  if (pathname.startsWith('/assets/')) return true;
  if (
    pathname === '/icon.svg' ||
    pathname.startsWith('/pwa-') ||
    pathname === '/apple-touch-icon.png'
  ) {
    return true;
  }
  return false;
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

  event.respondWith(
    fetch(req)
      .then((response) => {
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
        return response;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('/index.html'))),
  );
});
