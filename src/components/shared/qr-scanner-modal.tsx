"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { QrCode, Camera, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { resolveQrDestination } from "@/lib/qr-navigation";
import type { UserRole } from "@/lib/domain-helpers";

interface QrScannerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role?: UserRole | null;
}

export function QrScannerModal({
  open,
  onOpenChange,
  role,
}: QrScannerModalProps) {
  const router = useRouter();
  const rawId = useId();
  const containerId = `qr-reader-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const scannerRef = useRef<{
    stop: () => Promise<void>;
    clear: () => void;
  } | null>(null);
  const handledRef = useRef(false);

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState("");
  const [scanError, setScanError] = useState<string | null>(null);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setCameraError(null);
      setScanError(null);
    }
    onOpenChange(nextOpen);
  };

  const navigateFromPayload = (text: string) => {
    const resolved = resolveQrDestination(text, role);
    if (!resolved) {
      setScanError(
        "QR code tidak dikenali sebagai aset atau rute internal SIAP SAR."
      );
      return false;
    }
    setScanError(null);
    handleOpenChange(false);
    router.push(resolved.path);
    return true;
  };

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    handledRef.current = false;

    async function startScanner() {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;
        setCameraError(null);
        setScanError(null);

        const scanner = new Html5Qrcode(containerId);
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decodedText) => {
            if (handledRef.current || cancelled) return;
            handledRef.current = true;
            const ok = navigateFromPayload(decodedText);
            if (!ok) {
              handledRef.current = false;
            }
          },
          () => {
            // Frame gagal decode berulang hal normal selama kamera mencari QR
          }
        );
      } catch (err) {
        if (cancelled) return;
        const message =
          err instanceof Error ? err.message : "Kamera tidak dapat diakses.";
        setCameraError(
          `Kamera tidak aktif (${message}). Anda tetap bisa memasukkan kode unit di bawah.`
        );
      }
    }

    const timer = window.setTimeout(() => {
      void startScanner();
    }, 50);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      const active = scannerRef.current;
      scannerRef.current = null;
      if (active) {
        void active
          .stop()
          .catch(() => {})
          .finally(() => {
            try {
              active.clear();
            } catch {
              // Abaikan error cleanup DOM
            }
          });
      }
    };
  }, [open, containerId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateFromPayload(manualInput);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-primary" />
            Scan QR Aset SIAP SAR
          </DialogTitle>
          <DialogDescription>
            Arahkan kamera ke stiker QR kendaraan/peralatan untuk langsung
            membuka form logbook perjalanan.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-950/5">
            <div id={containerId} className="min-h-[220px] w-full" />
          </div>

          {cameraError && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <Camera className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{cameraError}</p>
            </div>
          )}

          {scanError && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{scanError}</p>
            </div>
          )}

          <form onSubmit={handleManualSubmit} className="space-y-2">
            <Label htmlFor={`${containerId}-manual`} className="text-xs">
              Atau masukkan kode unit / URL QR secara manual
            </Label>
            <div className="flex gap-2">
              <Input
                id={`${containerId}-manual`}
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="Contoh: 3020105128-000003"
              />
              <Button type="submit" variant="outline" disabled={!manualInput.trim()}>
                Buka
              </Button>
            </div>
          </form>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => handleOpenChange(false)}>
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

