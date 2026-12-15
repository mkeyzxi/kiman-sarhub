// Service Worker Dashboard SIAP SAR (Next.js 16 Turbopack-native PWA)
// Kebijakan keamanan:
// - Hanya meng-cache aset statis & shell offline (/offline, /_next/static/*, ikon).
// - TIDAK pernah meng-cache request /api/* atau Supabase agar data operasional
//   kantor tidak tersimpan stale di Cache Storage browser.

const CACHE_NAME = 'siap-sar-shell-v1'
const PRECACHE_URLS = [
  '/offline',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-512-maskable.png',
  '/logo-transparant.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((oldKey) => caches.delete(oldKey)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const {request} = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  // Abaikan request lintas-origin (mis. Supabase) dan seluruh endpoint /api/*
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) {
    return
  }

  // Navigasi halaman: Network-first, fallback ke /offline saat jaringan putus
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cachedOffline = await caches.match('/offline')
        return (
          cachedOffline ||
          new Response('Koneksi terputus. Silakan periksa jaringan Anda.', {
            status: 503,
            headers: {'Content-Type': 'text/plain; charset=utf-8'},
          })
        )
      }),
    )
    return
  }

  // Aset statis Next.js & ikon publik: Cache-first dengan fallback network
  const isStaticAsset =
    url.pathname.startsWith('/_next/static/') || PRECACHE_URLS.includes(url.pathname)

  if (isStaticAsset) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached
        return fetch(request).then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone()
            void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return response
        })
      }),
    )
  }
})
