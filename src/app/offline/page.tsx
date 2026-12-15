'use client'

import Link from 'next/link'
import {WifiOff, RotateCcw, Home} from 'lucide-react'
import {Button} from '@/components/ui/button'

export default function OfflinePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-600">
        <WifiOff className="h-8 w-8" />
      </div>
      <h1 className="text-xl font-bold text-slate-800">Anda Sedang Offline</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        Koneksi internet terputus. Pastikan perangkat terhubung kembali ke jaringan untuk
        menyinkronkan data operasional Dashboard SIAP SAR.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button onClick={() => window.location.reload()} className="gap-2">
          <RotateCcw className="h-4 w-4" />
          Coba Lagi
        </Button>
        <Link href="/">
          <Button variant="outline" className="gap-2">
            <Home className="h-4 w-4" />
            Ke Beranda
          </Button>
        </Link>
      </div>
    </div>
  )
}
