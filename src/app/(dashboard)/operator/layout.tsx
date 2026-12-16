import type {Metadata} from 'next'
import type {ReactNode} from 'react'

export const metadata: Metadata = {
  title: 'Operasional Armada',
  description:
    'Dashboard operasional lapangan, logbook perjalanan, dan checklist perawatan kendaraan serta armada laut Kantor SAR Mamuju.',
  robots: {index: false, follow: false},
}

export default function OperatorLayout({children}: {children: ReactNode}) {
  return <>{children}</>
}
