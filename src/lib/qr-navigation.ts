import type {UserRole} from '@/lib/domain-helpers'

const ALLOWED_ROUTE_PREFIXES = ['/operator/', '/bmn/', '/pimpinan/']

export interface QrResolvedResult {
  path: string
  label: string
}

function isAllowedInternalPath(path: string): boolean {
  return (
    path === '/operator' ||
    path === '/bmn' ||
    path === '/pimpinan' ||
    ALLOWED_ROUTE_PREFIXES.some((prefix) => path.startsWith(prefix))
  )
}

/**
 * Mengurai payload hasil scan QR aset menjadi rute internal yang aman.
 * Mencegah Open Redirect dengan hanya menerima path aplikasi internal.
 */
export function resolveQrDestination(
  rawText: string,
  role?: UserRole | null,
): QrResolvedResult | null {
  const trimmed = rawText.trim()
  if (!trimmed) return null

  // 1. Payload berbentuk URL (mis. hasil qr-dialog: https://host/operator/logbook/tambah?unit=...)
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed)
      const internalPath = `${parsed.pathname}${parsed.search}`
      if (isAllowedInternalPath(parsed.pathname)) {
        return {
          path: internalPath,
          label: parsed.searchParams.get('unit')
            ? `Unit ${parsed.searchParams.get('unit')}`
            : parsed.pathname,
        }
      }
      return null
    } catch {
      return null
    }
  }

  // 2. Payload berbentuk path relatif internal
  if (trimmed.startsWith('/')) {
    const pathnameOnly = trimmed.split('?')[0]
    if (isAllowedInternalPath(pathnameOnly)) {
      return {path: trimmed, label: pathnameOnly}
    }
    return null
  }

  // 3. Payload kode aset mentah (mis. "3020105128-000003" atau "AST-001")
  const encodedUnit = encodeURIComponent(trimmed)
  if (role === 'PENGELOLA_BMN' || role === 'ADMIN_IT') {
    return {
      path: `/operator/logbook/tambah?unit=${encodedUnit}`,
      label: `Kode aset ${trimmed}`,
    }
  }
  return {
    path: `/operator/logbook/tambah?unit=${encodedUnit}`,
    label: `Kode aset ${trimmed}`,
  }
}
