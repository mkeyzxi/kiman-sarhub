/**
 * Kompresi gambar di sisi klien sebelum disimpan atau diunggah ke Storage.
 *
 * - File < 150 KB tidak dikompresi ulang (langsung dipakai/dibaca).
 * - Memprioritaskan `createImageBitmap(file)` agar orientasi EXIF kamera HP
 *   otomatis diikuti (tidak terbalik/miring), dengan fallback ke `Image` +
 *   `URL.createObjectURL`.
 * - Resolusi dibatasi maksimal `maxDimension` px (default 1280px) dan kualitas
 *   JPEG 0.78 untuk memangkas payload foto 3-5 MB menjadi ~100-180 KB.
 */

const DEFAULT_MAX_DIMENSION = 1280;
const DEFAULT_JPEG_QUALITY = 0.78;
const DEFAULT_SKIP_BELOW_BYTES = 150 * 1024;

function bacaFileSebagaiDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.readAsDataURL(file);
  });
}

function muatImageElement(file: File): Promise<{
  image: HTMLImageElement;
  cleanup: () => void;
}> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ image: img, cleanup: () => URL.revokeObjectURL(url) });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Gagal memuat file gambar."));
    };
    img.src = url;
  });
}

async function renderResizedCanvas(
  file: File,
  maxDimension: number
): Promise<HTMLCanvasElement | null> {
  if (typeof document === "undefined") return null;

  let bitmap: ImageBitmap | null = null;
  let cleanupImage: (() => void) | null = null;

  try {
    let srcWidth = 0;
    let srcHeight = 0;
    let drawSource: CanvasImageSource;

    if (typeof createImageBitmap === "function") {
      bitmap = await createImageBitmap(file);
      srcWidth = bitmap.width;
      srcHeight = bitmap.height;
      drawSource = bitmap;
    } else {
      const loaded = await muatImageElement(file);
      cleanupImage = loaded.cleanup;
      srcWidth = loaded.image.naturalWidth || loaded.image.width;
      srcHeight = loaded.image.naturalHeight || loaded.image.height;
      drawSource = loaded.image;
    }

    if (srcWidth <= 0 || srcHeight <= 0) {
      return null;
    }

    const scale = Math.min(1, maxDimension / Math.max(srcWidth, srcHeight));
    const targetWidth = Math.max(1, Math.round(srcWidth * scale));
    const targetHeight = Math.max(1, Math.round(srcHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return null;
    }

    ctx.drawImage(drawSource, 0, 0, targetWidth, targetHeight);
    return canvas;
  } finally {
    bitmap?.close();
    cleanupImage?.();
  }
}

export async function kompresGambarKeDataUrl(
  file: File,
  options?: {
    maxDimension?: number;
    quality?: number;
    skipBelowBytes?: number;
  }
): Promise<string> {
  const maxDimension = options?.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const quality = options?.quality ?? DEFAULT_JPEG_QUALITY;
  const skipBelowBytes = options?.skipBelowBytes ?? DEFAULT_SKIP_BELOW_BYTES;

  if (file.size < skipBelowBytes || typeof document === "undefined") {
    return bacaFileSebagaiDataUrl(file);
  }

  try {
    const canvas = await renderResizedCanvas(file, maxDimension);
    if (!canvas) {
      return bacaFileSebagaiDataUrl(file);
    }
    return canvas.toDataURL("image/jpeg", quality);
  } catch {
    return bacaFileSebagaiDataUrl(file);
  }
}

export async function kompresGambarKeBlob(
  file: File,
  options?: {
    maxDimension?: number;
    quality?: number;
    skipBelowBytes?: number;
  }
): Promise<{ blob: Blob; contentType: string; ext: string }> {
  const maxDimension = options?.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const quality = options?.quality ?? DEFAULT_JPEG_QUALITY;
  const skipBelowBytes = options?.skipBelowBytes ?? DEFAULT_SKIP_BELOW_BYTES;

  const fallbackType = file.type && file.type.startsWith("image/") ? file.type : "image/jpeg";
  const fallbackExt = fallbackType.includes("png")
    ? "png"
    : fallbackType.includes("webp")
      ? "webp"
      : "jpg";

  if (file.size < skipBelowBytes || typeof document === "undefined") {
    return { blob: file, contentType: fallbackType, ext: fallbackExt };
  }

  try {
    const canvas = await renderResizedCanvas(file, maxDimension);
    if (!canvas || typeof canvas.toBlob !== "function") {
      return { blob: file, contentType: fallbackType, ext: fallbackExt };
    }
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((result) => resolve(result), "image/jpeg", quality)
    );
    if (!blob) {
      return { blob: file, contentType: fallbackType, ext: fallbackExt };
    }
    return { blob, contentType: "image/jpeg", ext: "jpg" };
  } catch {
    return { blob: file, contentType: fallbackType, ext: fallbackExt };
  }
}
