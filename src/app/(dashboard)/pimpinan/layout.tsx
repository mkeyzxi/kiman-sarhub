import type {Metadata} from 'next'
import type {ReactNode} from 'react'

export const metadata: Metadata = {
  title: 'Monitoring Pimpinan',
  description:
    'Pemantauan kesiapsiagaan armada, audit kepatuhan personel, persetujuan Berita Acara, dan ekspor laporan KAKANSAR.',
  robots: {index: false, follow: false},
}

export default function PimpinanLayout({children}: {children: ReactNode}) {
  return <>{children}</>
}
