"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Bell, CheckCheck, Menu, QrCode, Search } from "lucide-react";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { roleLabels } from "@/config/navigation";
import { formatTanggal, type UserRole } from "@/lib/domain-helpers";
import { useLocalStorageValue } from "@/lib/use-local-storage";
import { useNotifications } from "@/components/shared/use-supabase-data";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/components/shared/db-writes";
import { cn } from "@/lib/utils";

const QrScannerModal = dynamic(
  () =>
    import("@/components/shared/qr-scanner-modal").then(
      (mod) => mod.QrScannerModal
    ),
  { ssr: false }
);

interface HeaderProps {
  onMenuClick?: () => void;
  role?: UserRole;
}

function getInitials(name: string): string {
  if (!name) return "??";
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return words[0].substring(0, 2).toUpperCase();
}

export function Header({ onMenuClick, role }: HeaderProps) {
  const { data: notifications } = useNotifications();
  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.dibaca).length,
    [notifications]
  );
  const displayRole = role ? roleLabels[role] : null;

  const [notifOpen, setNotifOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const notifContainerRef = useRef<HTMLDivElement>(null);

  const storedName = useLocalStorageValue("userNama");
  const legacyName = useLocalStorageValue("userName");
  const userName = storedName || legacyName;

  const displayName = userName || "User";
  const displayInitials = useMemo(() => getInitials(displayName), [displayName]);

  const bolehScanQr =
    role === "OPERATOR_LAPANGAN" ||
    role === "PENGELOLA_BMN" ||
    role === "ADMIN_IT";

  useEffect(() => {
    if (!notifOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        notifContainerRef.current &&
        !notifContainerRef.current.contains(e.target as Node)
      ) {
        setNotifOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNotifOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [notifOpen]);

  const handleMarkOne = async (id: string, dibaca: boolean) => {
    if (dibaca) return;
    try {
      await markNotificationRead(id);
    } catch {
      // Abaikan kegagalan ringan saat menandai notifikasi
    }
  };

  const handleMarkAll = async () => {
    if (unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    try {
      await markAllNotificationsRead();
    } catch {
      // Abaikan kegagalan ringan
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <>
      <header className="h-14 md:h-16 bg-white border-b border-slate-200 flex items-center justify-between px-3 md:px-6 sticky top-0 z-20 shrink-0 print:hidden dark:bg-slate-900 dark:border-slate-700">
        {/* Left: hamburger for mobile */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={onMenuClick}
            aria-label="Buka menu navigasi"
            title="Buka menu navigasi"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </Button>

          {/* Search — visible on sm+ */}
          <div className="hidden sm:flex items-center">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Cari aset atau tiket"
                placeholder="Cari aset, tiket..."
                className="w-64 h-9 pl-9 pr-4 rounded-full bg-slate-100 text-sm text-slate-700 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:bg-white border border-transparent focus:border-primary/40 transition-all dark:bg-slate-800 dark:text-slate-300 dark:placeholder:text-slate-400 dark:focus:bg-slate-700 dark:border-slate-700"
              />
            </div>
          </div>
        </div>

        {/* Right: QR scan + notifications + profile */}
        <div className="flex items-center gap-2 sm:gap-3">
          {bolehScanQr && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => setQrOpen(true)}
              aria-label="Scan QR Aset"
              title="Pindai QR Code aset untuk membuka form logbook perjalanan"
            >
              <QrCode className="h-4 w-4 text-primary" aria-hidden="true" />
              <span className="hidden sm:inline">Scan QR</span>
            </Button>
          )}

          {/* Live Notifications */}
          <div className="relative" ref={notifContainerRef}>
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label={
                unreadCount > 0
                  ? `Notifikasi (${unreadCount} belum dibaca)`
                  : "Notifikasi"
              }
              title={
                unreadCount > 0
                  ? `Lihat ${unreadCount} notifikasi belum dibaca`
                  : "Lihat notifikasi sistem"
              }
              aria-haspopup="true"
              aria-expanded={notifOpen}
              aria-controls="header-notifications-panel"
            >
              <Bell className="h-5 w-5 text-slate-600 dark:text-slate-300" aria-hidden="true" />
              {unreadCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white"
                >
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Button>

            {notifOpen && (
              <div
                id="header-notifications-panel"
                role="region"
                aria-label="Daftar Notifikasi"
                className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-1.5rem)] rounded-xl border border-slate-200 bg-white shadow-lg z-50 dark:border-slate-700 dark:bg-slate-800"
              >
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-700">
                  <div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      Notifikasi
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {unreadCount > 0
                        ? `${unreadCount} belum dibaca`
                        : "Semua sudah dibaca"}
                    </p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAll}
                      disabled={markingAll}
                      className="inline-flex items-center gap-1 rounded text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
                    >
                      <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Tandai semua
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      Belum ada notifikasi.
                    </p>
                  ) : (
                    notifications.slice(0, 15).map((notif) => (
                      <button
                        key={notif.id}
                        type="button"
                        onClick={() => handleMarkOne(notif.id, notif.dibaca)}
                        className={cn(
                          "w-full px-4 py-3 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary dark:hover:bg-slate-700/50",
                          !notif.dibaca && "bg-primary/5 dark:bg-orange-500/10"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                            {notif.judul}
                          </p>
                          {!notif.dibaca && (
                            <span
                              className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary dark:bg-orange-400"
                              aria-label="Belum dibaca"
                            />
                          )}
                        </div>
                        {notif.pesan && (
                          <p className="mt-0.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                            {notif.pesan}
                          </p>
                        )}
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                          {formatTanggal(notif.tanggal)}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="w-px h-8 bg-slate-200 dark:bg-slate-700 hidden sm:block" />

          {/* Theme toggle */}
          <ThemeToggle />

          {/* Profile */}
          <Link
            href="/profile"
            aria-label={`Buka halaman profil ${displayName}`}
            title={`Buka profil akun saya (${displayName})`}
            className="flex items-center gap-3 rounded-lg p-1 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Avatar className="h-9 w-9">
              <AvatarFallback className="bg-primary-light text-primary text-xs font-semibold dark:bg-slate-800 dark:text-orange-400">
                {displayInitials}
              </AvatarFallback>
            </Avatar>
            <div className="hidden sm:block">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{displayName}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {displayRole || "Kepala Kantor"}
              </p>
            </div>
          </Link>
        </div>
      </header>

      {bolehScanQr && qrOpen && (
        <QrScannerModal
          open={qrOpen}
          onOpenChange={setQrOpen}
          role={role}
        />
      )}
    </>
  );
}
