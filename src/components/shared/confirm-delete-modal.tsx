"use client";

import { AlertTriangle, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ConfirmDeleteModalProps {
  /** Judul modal. */
  title: string;
  /** Pesan peringatan singkat. */
  message: string;
  /** Data yang akan dihapus (untuk konteks tampilan). */
  targetLabel?: string;
  /** Label tombol konfirmasi. Default "Hapus". */
  confirmLabel?: string;
  /** Label tombol batal. Default "Batal". */
  cancelLabel?: string;
  /** Dipanggil saat user klik tombol Hapus. */
  onConfirm: () => Promise<void> | void;
  /** Dipanggil saat modal ditutup. */
  onCancel: () => void;
  /** Apakah sedang memproses. */
  isLoading?: boolean;
  /** Pesan error setelah gagal. */
  errorMessage?: string | null;
  /** Clear error. */
  onDismissError?: () => void;
}

/**
 * Modal konfirmasi penghapusan yang konsisten dengan tampilan aplikasi.
 * Dipakai menggantikan `window.confirm()` bawaan browser.
 */
export function ConfirmDeleteModal({
  title,
  message,
  targetLabel,
  confirmLabel = "Hapus",
  cancelLabel = "Batal",
  onConfirm,
  onCancel,
  isLoading = false,
  errorMessage,
  onDismissError,
}: ConfirmDeleteModalProps) {
  const closeModal = () => {
    if (isLoading) return;
    onCancel();
  };

  const handleConfirm = async () => {
    if (isLoading) return;
    try {
      await onConfirm();
    } catch {
      // Error ditangani oleh parent melalui errorMessage
    }
  };

  return (
    <>
      {/* Backdrop: klik di luar kartu = tutup */}
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 animate-in fade-in-0 duration-200"
        onMouseDown={closeModal}
        role="presentation"
      >
        <Card
          className={cn(
            "relative z-[60] w-full max-w-md p-6 sm:rounded-xl rounded-lg",
            "animate-in fade-in-0 zoom-in-95 duration-200"
          )}
          role="alertdialog"
          aria-modal="true"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-red-100">
              <AlertTriangle className="h-4 w-4 text-red-600" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-slate-800">{title}</h3>
              {targetLabel && (
                <p className="text-sm text-slate-500 truncate">{targetLabel}</p>
              )}
            </div>
            <button
              type="button"
              onClick={closeModal}
              disabled={isLoading}
              className="rounded-lg p-1 text-slate-400 opacity-70 transition-opacity hover:opacity-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary disabled:pointer-events-none disabled:opacity-40"
              aria-label="Tutup"
            >
              <X className="h-4 w-4" />
              <span className="sr-only">Tutup</span>
            </button>
          </div>

          <p className="mb-4 text-sm text-slate-600">{message}</p>

          {errorMessage && (
            <div
              role="alert"
              className="mb-4 flex items-start justify-between gap-2 rounded-sm border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700"
            >
              <p className="min-w-0 flex-1">{errorMessage}</p>
              {onDismissError && (
                <button
                  type="button"
                  onClick={onDismissError}
                  className="shrink-0 text-red-600 hover:text-red-800"
                  aria-label="Tutup pesan error"
                >
                  ✕
                </button>
              )}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={closeModal}
              disabled={isLoading}
              className="min-w-[5rem]"
            >
              {cancelLabel}
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={handleConfirm}
              disabled={isLoading}
              className="min-w-[5rem]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span className="sm:ml-2">Memproses...</span>
                </>
              ) : (
                confirmLabel
              )}
            </Button>
          </div>
        </Card>
      </div>
    </>
  );
}
