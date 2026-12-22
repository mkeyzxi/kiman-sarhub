'use client'

import {useState, useCallback, useEffect, useRef} from 'react'
import {QRCodeSVG} from 'qrcode.react'
import {Download, Copy, ExternalLink, Check} from 'lucide-react'
import {Button} from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {labelModelAset, type Aset} from '@/lib/domain-helpers'

/** Logo SIAP SAR di tengah QR code — penanda asal barcode (aset /public). */
const LOGO_SIAP_SAR = '/icon-barcode.png'

interface AsetQrDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  aset: Pick<Aset, 'kode' | 'nama' | 'merk' | 'tipe'>
}

/**
 * Dialog QR Code Aset — dimuat lazy (next/dynamic) agar `qrcode.react`
 * tidak masuk ke bundle awal halaman detail aset sebelum modal dibuka.
 */
export default function AsetQrDialog({open, onOpenChange, aset}: AsetQrDialogProps) {
  const [copied, setCopied] = useState(false)
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [qrDataUrl, setQrDataUrl] = useState<string>('')

  const qrUrl = `${process.env.NEXT_PUBLIC_URL_QRCODE}/operator/logbook/tambah?unit=${encodeURIComponent(aset.kode)}`

  useEffect(() => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.src = LOGO_SIAP_SAR
    img.onload = () => setLogoImg(img)
    img.onerror = () => setLogoImg(null)
    return () => {
      img.src = ''
    }
  }, [])

  useEffect(() => {
    if (!open || !qrUrl) return

    const t = window.setTimeout(() => {
      const canvas = canvasRef.current
      const ctx = canvas?.getContext('2d')
      if (!canvas || !ctx) return

      const svg = document.getElementById('qr-code-plain') as SVGSVGElement | null
      if (!svg) return

      const SIZE = 400
      canvas.width = SIZE
      canvas.height = SIZE

      let svgData = new XMLSerializer().serializeToString(svg)
      if (!svgData.includes('xmlns=')) {
        svgData = svgData.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')
      }
      const svgBlob = new Blob([svgData], {
        type: 'image/svg+xml;charset=utf-8',
      })
      const svgUrl = URL.createObjectURL(svgBlob)

      const img = new Image()
      img.onload = () => {
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(0, 0, SIZE, SIZE)
        ctx.drawImage(img, 0, 0, SIZE, SIZE)

        if (logoImg) {
          const patch = 100
          const px = (SIZE - patch) / 2
          const py = (SIZE - patch) / 2
          ctx.fillStyle = '#FFFFFF'
          ctx.beginPath()
          ctx.roundRect(px, py, patch, patch, 12)
          ctx.fill()
          const sisi = 80
          ctx.drawImage(logoImg, (SIZE - sisi) / 2, (SIZE - sisi) / 2, sisi, sisi)
        }

        setQrDataUrl(canvas.toDataURL('image/png'))
        URL.revokeObjectURL(svgUrl)
      }
      img.onerror = () => URL.revokeObjectURL(svgUrl)
      img.src = svgUrl
    }, 0)

    return () => window.clearTimeout(t)
  }, [qrUrl, logoImg, open])

  const handleDownload = useCallback(() => {
    if (!qrDataUrl) return
    const a = document.createElement('a')
    a.href = qrDataUrl
    a.download = `qrcode-${aset.kode}.png`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }, [qrDataUrl, aset.kode])

  const handleCopy = useCallback(async () => {
    if (!qrUrl) return
    try {
      await navigator.clipboard.writeText(qrUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      window.prompt('Salin URL berikut:', qrUrl)
    }
  }, [qrUrl])

  const handleTestLink = useCallback(() => {
    if (qrUrl) window.open(qrUrl, '_blank')
  }, [qrUrl])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>QR Code Aset</DialogTitle>
          <DialogDescription>
            Aset: {aset.nama}
            {labelModelAset(aset) ? ` · ${labelModelAset(aset)}` : ''} · Kode: {aset.kode}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-4 py-4">
          <div className="relative rounded-lg border border-slate-200 bg-white p-4">
            <div className="hidden">
              <QRCodeSVG
                id="qr-code-plain"
                value={qrUrl}
                size={400}
                bgColor="#FFFFFF"
                fgColor="#000000"
                level="H"
              />
            </div>
            <canvas ref={canvasRef} className="hidden" />
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt={`Stiker QR Code aset ${aset.nama} (${aset.kode})`}
                title={`QR Code stiker untuk ${aset.nama} (${aset.kode})`}
                className="h-52 w-52 object-contain"
              />
            ) : (
              <div className="flex h-52 w-52 items-center justify-center">
                <span className="text-xs text-slate-400">Menyiapkan…</span>
              </div>
            )}
          </div>

          <div className="w-full space-y-2">
            <p className="text-xs text-slate-500">Link QR Code:</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 truncate rounded bg-slate-100 px-2 py-1.5 text-xs text-slate-700">
                {qrUrl}
              </code>
              <Button variant="ghost" size="sm" className="shrink-0 px-2" onClick={handleCopy}>
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-green-600" />
                    <span className="ml-1 text-xs">Tersalin</span>
                  </>
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </Button>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button variant="outline" size="sm" onClick={handleTestLink}>
            <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
            Test Link
          </Button>
          <Button variant="outline" size="sm" onClick={handleDownload}>
            <Download className="h-3.5 w-3.5 mr-1.5" />
            Unduh PNG
          </Button>
        </div>

        <DialogFooter className="border-t pt-4">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
