'use client'

import {useEffect} from 'react'

/**
 * Mendaftarkan Service Worker `/sw.js` agar Dashboard SIAP SAR aktif sebagai
 * PWA di produksi (installable di Chrome/Edge/Android & fallback halaman `/offline`).
 *
 * Pada mode development (`next dev`), Service Worker dibersihkan agar chunk JS
 * Turbopack/HMR tidak pernah tersaji stale dan memicu hydration mismatch.
 */
export function PwaRegister() {
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof navigator === 'undefined' ||
      !('serviceWorker' in navigator)
    ) {
      return
    }

    const syncSw = async () => {
      try {
        if (process.env.NODE_ENV === 'development') {
          if (typeof navigator.serviceWorker.getRegistrations === 'function') {
            const regs = await navigator.serviceWorker.getRegistrations()
            await Promise.all(regs.map((reg) => reg.unregister()))
          }
          if (typeof caches !== 'undefined') {
            const keys = await caches.keys()
            await Promise.all(
              keys
                .filter((key) => key.startsWith('siap-sar-shell-'))
                .map((key) => caches.delete(key)),
            )
          }
          return
        }

        await navigator.serviceWorker.register('/sw.js', {scope: '/'})
      } catch {
        // Abaikan bila browser/mode privat memblokir Service Worker
      }
    }

    void syncSw()
  }, [])

  return null
}
