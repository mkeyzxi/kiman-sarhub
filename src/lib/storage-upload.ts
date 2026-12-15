'use client'

import {useEffect, useMemo, useState} from 'react'
import {getSupabaseBrowserClient} from '@/lib/supabase'
import {kompresGambarKeBlob, kompresGambarKeDataUrl} from '@/lib/image-compress'

export const STORAGE_BUCKET = 'siap-sar-media'
export const STORAGE_REF_PREFIX = `storage://${STORAGE_BUCKET}/`
const SIGNED_URL_TTL_SECONDS = 3600
const SIGNED_URL_REFRESH_BUFFER_MS = 60_000

interface CachedSignedUrl {
  signedUrl: string
  expiresAt: number
}

const signedUrlCache = new Map<string, CachedSignedUrl>()

export function isStorageRef(value: string): boolean {
  return value.startsWith(STORAGE_REF_PREFIX)
}

export function parseStoragePath(value: string): string | null {
  if (!isStorageRef(value)) return null
  const path = value.slice(STORAGE_REF_PREFIX.length).trim()
  return path || null
}

export function resetSignedUrlCacheForTesting(): void {
  signedUrlCache.clear()
}

/**
 * Mengompres foto lalu mengunggahnya ke bucket PRIVATE `siap-sar-media`.
 * Menyimpan referensi kanonik (`storage://siap-sar-media/...`) agar halaman
 * detail & cetak selalu bisa menghasilkan Signed URL baru yang aman.
 *
 * Jika bucket belum tersedia atau mode offline, fallback ke Data URL terkompresi
 * sehingga alur pengisian Berita Acara tidak terblokir.
 */
export async function uploadFotoBukti(file: File, beritaAcaraId: string): Promise<string> {
  const safeId = (beritaAcaraId || 'draf').replace(/[^a-zA-Z0-9_-]/g, '_')

  try {
    const supa = getSupabaseBrowserClient()
    const storageApi = supa.storage?.from(STORAGE_BUCKET)
    if (!storageApi || typeof storageApi.upload !== 'function') {
      return kompresGambarKeDataUrl(file)
    }

    // Ambil auth.uid() agar path memenuhi policy RLS `${userId}/...`
    let userId: string | undefined
    try {
      const userRes = await supa.auth?.getUser?.()
      userId = userRes?.data?.user?.id
      if (!userId) {
        const sessionRes = await supa.auth?.getSession?.()
        userId = sessionRes?.data?.session?.user?.id
      }
    } catch {
      userId = undefined
    }

    if (!userId) {
      console.warn(
        '[storage-upload] Sesi pengguna tidak ditemukan untuk upload Storage, fallback ke Data URL.',
      )
      return kompresGambarKeDataUrl(file)
    }

    const {blob, contentType, ext} = await kompresGambarKeBlob(file)
    const uniqueName =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const objectPath = `${userId}/berita-acara/${safeId}/${uniqueName}.${ext}`

    const {error} = await storageApi.upload(objectPath, blob, {
      contentType,
      upsert: false,
    })

    if (error) {
      console.warn(
        '[storage-upload] Upload ke bucket siap-sar-media gagal, fallback ke Data URL:',
        error.message,
      )
      return kompresGambarKeDataUrl(file)
    }

    return `${STORAGE_REF_PREFIX}${objectPath}`
  } catch {
    return kompresGambarKeDataUrl(file)
  }
}

/** Menghapus objek dari bucket privat saat foto dihapus dari draf. */
export async function hapusFotoStorage(ref: string): Promise<void> {
  const objectPath = parseStoragePath(ref)
  if (!objectPath) return

  signedUrlCache.delete(objectPath)
  try {
    const supa = getSupabaseBrowserClient()
    const storageApi = supa.storage?.from(STORAGE_BUCKET)
    if (storageApi && typeof storageApi.remove === 'function') {
      await storageApi.remove([objectPath])
    }
  } catch {
    // Abaikan error penghapusan file orphan di sisi klien
  }
}

/**
 * Mengubah daftar campuran Base64 lama (`data:image/...`), URL biasa, dan
 * referensi bucket privat (`storage://siap-sar-media/...`) menjadi URL siap render.
 */
export async function resolveMediaUrls(items: readonly string[]): Promise<string[]> {
  if (items.length === 0) return []

  const now = Date.now()
  const missingPaths: string[] = []

  for (const item of items) {
    const objectPath = parseStoragePath(item)
    if (!objectPath) continue
    const cached = signedUrlCache.get(objectPath)
    if (!cached || cached.expiresAt <= now + SIGNED_URL_REFRESH_BUFFER_MS) {
      if (!missingPaths.includes(objectPath)) {
        missingPaths.push(objectPath)
      }
    }
  }

  if (missingPaths.length > 0) {
    try {
      const supa = getSupabaseBrowserClient()
      const storageApi = supa.storage?.from(STORAGE_BUCKET)
      if (storageApi && typeof storageApi.createSignedUrls === 'function') {
        const {data} = await storageApi.createSignedUrls(missingPaths, SIGNED_URL_TTL_SECONDS)
        const expiresAt = Date.now() + SIGNED_URL_TTL_SECONDS * 1000
        for (const entry of data ?? []) {
          if (entry.path && entry.signedUrl) {
            signedUrlCache.set(entry.path, {
              signedUrl: entry.signedUrl,
              expiresAt,
            })
          }
        }
      } else if (storageApi && typeof storageApi.createSignedUrl === 'function') {
        const expiresAt = Date.now() + SIGNED_URL_TTL_SECONDS * 1000
        await Promise.all(
          missingPaths.map(async (objectPath) => {
            const {data} = await storageApi.createSignedUrl(objectPath, SIGNED_URL_TTL_SECONDS)
            if (data?.signedUrl) {
              signedUrlCache.set(objectPath, {
                signedUrl: data.signedUrl,
                expiresAt,
              })
            }
          }),
        )
      }
    } catch {
      // Biarkan fallback menggunakan nilai awal bila gagal membuat signed URL
    }
  }

  return items.map((item) => {
    const objectPath = parseStoragePath(item)
    if (!objectPath) return item
    return signedUrlCache.get(objectPath)?.signedUrl ?? ''
  })
}

/**
 * Hook React untuk me-resolve foto bukti (`storage://...` atau Base64 lama)
 * secara reaktif tanpa memblokir foto Base64 yang sudah siap tampil.
 */
export function useResolvedMediaUrls(items: readonly string[]): string[] {
  const serializedKey = items.join('|')
  const stableItems = useMemo(() => [...items], [serializedKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const [resolvedByRef, setResolvedByRef] = useState<Record<string, string>>(() => ({}))

  useEffect(() => {
    let cancelled = false
    const refs = stableItems.filter(isStorageRef)
    if (refs.length === 0) return

    void resolveMediaUrls(refs).then((urls) => {
      if (cancelled) return
      const next: Record<string, string> = {}
      refs.forEach((ref, i) => {
        if (urls[i]) next[ref] = urls[i]
      })
      setResolvedByRef((prev) => ({...prev, ...next}))
    })

    return () => {
      cancelled = true
    }
  }, [stableItems])

  return useMemo(
    () =>
      stableItems.map((item) => {
        const objectPath = parseStoragePath(item)
        if (!objectPath) return item
        return resolvedByRef[item] ?? signedUrlCache.get(objectPath)?.signedUrl ?? ''
      }),
    [stableItems, resolvedByRef],
  )
}
