import type {Metadata} from 'next'
import type {ReactNode} from 'react'

export const metadata: Metadata = {
  title: 'Administrasi Sistem',
  description:
    'Panel Admin IT untuk manajemen pengguna NIP, log aktivitas audit sistem, dan status konfigurasi SIAP SAR.',
  robots: {index: false, follow: false},
}

export default function AdminLayout({children}: {children: ReactNode}) {
  return <>{children}</>
}
