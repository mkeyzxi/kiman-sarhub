'use client'

import {useEffect} from 'react'

/**
 * Mendaftarkan Service Worker `/sw.js` agar Dashboard SIAP SAR aktif sebagai
 * PWA (installable di Chrome/Edge/Android & fallback halaman `/offline`).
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

    const registerSw = async () => {
      try {
        await navigator.serviceWorker.register('/sw.js', {scope: '/'})
      } catch {
        // Abaikan bila browser/mode privat memblokir Service Worker
      }
    }

    void registerSw()
  }, [])

  return null
}
