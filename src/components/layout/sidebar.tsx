'use client'

import {useEffect, useMemo, useState} from 'react'
import Link from 'next/link'
import {usePathname, useRouter} from 'next/navigation'
import {LogOut, X} from 'lucide-react'
import {cn} from '@/lib/utils'
import {navGroupsByRole, roleLabels, filterNavGroupsForNip, type NavGroup} from '@/config/navigation'
import {useLocalStorageValue} from '@/lib/use-local-storage'
import {logoutSession} from '@/lib/auth'
import {useBadges} from '@/components/shared/badge-provider'

import Image from 'next/image'
import type {UserRole} from '@/lib/domain-helpers'

// ─── Sidebar Content (shared antara desktop fixed sidebar & mobile drawer) ──
function SidebarContent({role, onClose}: {role: UserRole; onClose?: () => void}) {
  const pathname = usePathname()
  const router = useRouter()
  const [loggingOut, setLoggingOut] = useState(false)
  // Badge dinamis dari data nyata (tiket "Menunggu" dll.) — dipasang
  // BadgeProvider di layout dashboard, nilai mengikuti database.
  const badges = useBadges()
  const nip = useLocalStorageValue('userNip')
  const groups = useMemo(
    () =>
      filterNavGroupsForNip(
        navGroupsByRole[role] || navGroupsByRole.OPERATOR_LAPANGAN,
        nip,
        role
      ),
    [role, nip]
  )
  const storedName = useLocalStorageValue("userNama")
  const legacyName = useLocalStorageValue("userName")
  const userName = storedName || legacyName

  return (
    <>
      {/* Logo */}
      <div className="h-14 md:h-16 flex items-center gap-3 px-4 md:px-6 border-b border-slate-200 shrink-0 dark:border-slate-700">
        <div className="w-9 h-9 md:w-10 md:h-10 rounded-lg flex items-center justify-center">
          {/* <LifeBuoy className="h-6 w-6 text-white" /> */}
          {/* public\logo-transparant.png */}
          <Image src="/logo-transparant.png" alt="Logo Dashboard SIAP SAR BASARNAS Mamuju" width={40} height={40} />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-800 truncate dark:text-slate-100">Siap SAR</p>
          <p className="text-xs text-slate-600 truncate dark:text-slate-400">Kantor SAR Mamuju</p>
        </div>
        {/* Close button — mobile only */}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="ml-auto p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors md:hidden dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Tutup menu navigasi"
            title="Tutup menu navigasi"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto py-4 px-3">
        {groups.map((group: NavGroup) => (
          <div key={group.title} className="mb-5">
            <p className="px-3 mb-2 text-[11px] font-semibold text-slate-600 uppercase tracking-wider dark:text-slate-400">
              {group.title}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== '/operator' &&
                    item.href !== '/bmn' &&
                    item.href !== '/pimpinan' &&
                    item.href !== '/admin' &&
                    pathname.startsWith(item.href + '/')) ||
                  (item.href === '/operator' && pathname === '/operator') ||
                  (item.href === '/bmn' && pathname === '/bmn') ||
                  (item.href === '/pimpinan' && pathname === '/pimpinan') ||
                  (item.href === '/admin' && pathname === '/admin')

                const Icon = item.icon
                // Prioritas badge dinamis (badgeKey → hitungan dari
                // database); fallback angka statis dari konfigurasi.
                const nilaiBadge = item.badgeKey
                  ? badges[item.badgeKey]
                  : item.badge

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onClose}
                      aria-current={isActive ? 'page' : undefined}
                      title={`Buka halaman ${item.label}`}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                        isActive
                          ? 'bg-primary-light text-primary dark:bg-slate-800 dark:text-orange-400'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(isActive ? 'text-primary dark:text-orange-400' : 'text-slate-500 dark:text-slate-400')}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="flex-1 truncate">{item.label}</span>
                      {typeof nilaiBadge === 'number' && nilaiBadge > 0 && (
                        <span
                          className="min-w-5 h-5 rounded-full bg-primary text-white text-xs font-semibold flex items-center justify-center px-1.5"
                          aria-label={`${nilaiBadge} ${item.label.toLowerCase()} menunggu tindakan`}
                          title={`${nilaiBadge} ${item.label.toLowerCase()} menunggu tindakan`}
                        >
                          {nilaiBadge}
                        </span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer — User Info & Logout */}
      <div className="p-3 border-t border-slate-200 shrink-0 dark:border-slate-700">
        {/* User info */}
        <div className="md:hidden mb-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800">
          <p className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider dark:text-slate-400">
            Masuk sebagai
          </p>
          <p className="text-xs font-semibold text-slate-800 truncate dark:text-slate-100">
            {userName || "User"}
          </p>
          <p className="text-[11px] text-slate-600 dark:text-slate-400">
            {roleLabels[role] || role}
          </p>
        </div>
        {/* Logout */}
        <button
          type="button"
          disabled={loggingOut}
          aria-label="Keluar dari sesi aplikasi"
          title="Akhiri sesi dan keluar ke halaman login"
          onClick={async () => {
            if (loggingOut) return
            setLoggingOut(true)
            onClose?.()
            await logoutSession()
            router.replace('/login')
          }}
          className="flex w-full items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors disabled:opacity-60 dark:text-slate-300 dark:hover:bg-red-900/30 dark:hover:text-red-400"
        >
          <LogOut className="h-5 w-5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
          <span>{loggingOut ? 'Keluar...' : 'Keluar'}</span>
        </button>
      </div>
    </>
  )
}

// ─── Exported Sidebar ───────────────────────────────────────────────────────
// Desktop: fixed sidebar kiri  |  Mobile: drawer overlay via `open` prop
// Per-role: menerima prop `role` untuk menfilter navigasi
export function Sidebar({
  open,
  onClose,
  role,
}: {
  open?: boolean
  onClose?: () => void
  role?: UserRole
}) {
  // Use provided role, or read from localStorage, or default to OPERATOR_LAPANGAN
  const effectiveRole: UserRole =
    role ||
    (typeof localStorage !== 'undefined' ? (localStorage.getItem('userRole') as UserRole) : null) ||
    'OPERATOR_LAPANGAN'

  // Lock body scroll & tutup dengan Escape saat drawer mobile terbuka
  useEffect(() => {
    if (!open) return
    document.body.style.overflow = 'hidden'
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', handleKey)
    }
  }, [open, onClose])

  return (
    <>
      {/* ── Desktop sidebar (always visible ≥ md) ── */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-slate-200 z-30 print:hidden dark:bg-slate-900 dark:border-slate-700">
        <SidebarContent role={effectiveRole} />
      </aside>

      {/* ── Mobile drawer overlay (< md) ── */}
      {open && (
        <>
          {/* Backdrop */}
          <div
            aria-hidden="true"
            className="fixed inset-0 bg-slate-900/50 z-40 md:hidden print:hidden"
            onClick={onClose}
          />
          {/* Drawer */}
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi"
            className="fixed inset-y-0 left-0 w-72 bg-white z-50 flex flex-col shadow-xl md:hidden animate-slide-in print:hidden dark:bg-slate-900 dark:text-slate-100"
          >
            <SidebarContent role={effectiveRole} onClose={onClose} />
          </aside>
        </>
      )}
    </>
  )
}
