'use client'

import {useEffect} from 'react'
import Link from 'next/link'
import {AlertTriangle, RotateCcw, Home} from 'lucide-react'
import {Button} from '@/components/ui/button'

export default function AppError({
  error,
  retry,
  reset,
}: {
  error: Error & {digest?: string}
  retry?: () => void
  reset?: () => void
}) {
  useEffect(() => {
    console.error('Unhandled route error:', error)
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
    <main
      role="alert"
      className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center"
    >
      <div
        aria-hidden="true"
        className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-700"
      >
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h1 className="text-xl font-bold text-slate-800">Terjadi Kesalahan Sistem</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        Halaman mengalami gangguan sementara saat memproses data. Silakan muat ulang atau kembali ke
        halaman utama.
      </p>
      {error.digest && (
        <p className="mt-2 font-mono text-xs text-slate-600">Kode Referensi: {error.digest}</p>
      )}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button onClick={handleRetry} className="gap-2">
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Coba Lagi
        </Button>
        <Link href="/">
          <Button variant="outline" className="gap-2">
            <Home className="h-4 w-4" aria-hidden="true" />
            Kembali ke Beranda
          </Button>
        </Link>
      </div>
    </main>
  )
}
