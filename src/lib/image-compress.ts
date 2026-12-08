/**
 * Kompresi gambar di sisi klien sebelum disimpan sebagai Data URL.
 *
 * - File < 150 KB tidak dikompresi ulang (langsung dibaca via FileReader).
 * - Memprioritaskan `createImageBitmap(file)` agar orientasi EXIF kamera HP
 *   otomatis diikuti (tidak terbalik/miring), dengan fallback ke `Image` +
 *   `URL.createObjectURL`.
 * - Resolusi dibatasi maksimal `maxDimension` px (default 1280px) dan kualitas
 *   JPEG 0.78 untuk memangkas payload foto 3-5 MB menjadi ~100-180 KB.
 */

const DEFAULT_MAX_DIMENSION = 1280
const DEFAULT_JPEG_QUALITY = 0.78
const DEFAULT_SKIP_BELOW_BYTES = 150 * 1024

function bacaFileSebagaiDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'))
    reader.readAsDataURL(file)
  })
}

function muatImageElement(file: File): Promise<{
  image: HTMLImageElement
  cleanup: () => void
}> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => resolve({image: img, cleanup: () => URL.revokeObjectURL(url)})
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Gagal memuat file gambar.'))
    }
    img.src = url
  })
}

export async function kompresGambarKeDataUrl(
  file: File,
  options?: {
    maxDimension?: number
    quality?: number
    skipBelowBytes?: number
  },
): Promise<string> {
  const maxDimension = options?.maxDimension ?? DEFAULT_MAX_DIMENSION
  const quality = options?.quality ?? DEFAULT_JPEG_QUALITY
  const skipBelowBytes = options?.skipBelowBytes ?? DEFAULT_SKIP_BELOW_BYTES

  if (file.size < skipBelowBytes || typeof document === 'undefined') {
    return bacaFileSebagaiDataUrl(file)
  }

  let bitmap: ImageBitmap | null = null
  let cleanupImage: (() => void) | null = null

  try {
    let srcWidth = 0
    let srcHeight = 0
    let drawSource: CanvasImageSource

    if (typeof createImageBitmap === 'function') {
      bitmap = await createImageBitmap(file)
      srcWidth = bitmap.width
      srcHeight = bitmap.height
      drawSource = bitmap
    } else {
      const loaded = await muatImageElement(file)
      cleanupImage = loaded.cleanup
      srcWidth = loaded.image.naturalWidth || loaded.image.width
      srcHeight = loaded.image.naturalHeight || loaded.image.height
      drawSource = loaded.image
    }

    if (srcWidth <= 0 || srcHeight <= 0) {
      return bacaFileSebagaiDataUrl(file)
    }

    const scale = Math.min(1, maxDimension / Math.max(srcWidth, srcHeight))
    const targetWidth = Math.max(1, Math.round(srcWidth * scale))
    const targetHeight = Math.max(1, Math.round(srcHeight * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetWidth
    canvas.height = targetHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      return bacaFileSebagaiDataUrl(file)
    }

    ctx.drawImage(drawSource, 0, 0, targetWidth, targetHeight)
    return canvas.toDataURL('image/jpeg', quality)
  } catch {
    return bacaFileSebagaiDataUrl(file)
  } finally {
    bitmap?.close()
    cleanupImage?.()
  }
}
