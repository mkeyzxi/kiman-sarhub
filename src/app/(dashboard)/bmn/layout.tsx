import type {Metadata} from 'next'
import type {ReactNode} from 'react'

export const metadata: Metadata = {
  title: 'Master Aset & BMN',
  description:
    'Pengelolaan master Barang Milik Negara (BMN), Berita Acara kerusakan, dan tiket maintenance EWS SIAP SAR.',
  robots: {index: false, follow: false},
}

export default function BmnLayout({children}: {children: ReactNode}) {
  return <>{children}</>
}
