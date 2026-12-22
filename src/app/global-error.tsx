'use client'

import {useEffect} from 'react'

export default function GlobalError({
  error,
  retry,
  reset,
}: {
  error: Error & {digest?: string}
  retry?: () => void
  reset?: () => void
}) {
  useEffect(() => {
    console.error('Unhandled global error:', error)
  }, [error])

  const handleRetry = () => {
    if (typeof retry === 'function') {
      retry()
      return
    }
    if (typeof reset === 'function') {
      reset()
    }
  }

  return (
    <html lang="id">
      <body className="flex min-h-screen items-center justify-center bg-slate-50 px-4 font-sans text-slate-800 dark:bg-slate-900 dark:text-slate-100">
        <main
          role="alert"
          className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-700 dark:bg-slate-800"
        >
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">Gangguan Aplikasi SIAP SAR</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Terjadi kesalahan tak terduga pada aplikasi. Silakan coba muat ulang halaman.
          </p>
          {error.digest && (
            <p className="mt-2 font-mono text-xs text-slate-600 dark:text-slate-400">Kode Referensi: {error.digest}</p>
          )}
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={handleRetry}
              className="rounded-lg bg-[#c2410c] px-4 py-2 text-sm font-medium text-white hover:bg-[#9a3412] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c2410c] focus-visible:ring-offset-2"
            >
              Coba Lagi
            </button>
            <a
              href="/login"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c2410c] focus-visible:ring-offset-2"
            >
              Ke Halaman Login
            </a>
          </div>
        </main>
      </body>
    </html>
  )
}
