"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "./theme-provider";

export function ThemeToggle() {
  const { toggleTheme, isDark } = useTheme();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      className="relative"
      aria-label={`Mode ${isDark ? "gelap" : "terang"} aktif. Klik untuk ${
        isDark ? "mengaktifkan mode terang" : "mengaktifkan mode gelap"
      }.`}
      title={`Mode ${isDark ? "gelap" : "terang"} aktif — klik untuk toggle`}
    >
      {isDark ? (
        <Sun className="h-5 w-5 text-amber-400" aria-hidden="true" />
      ) : (
        <Moon className="h-5 w-5 text-slate-600" aria-hidden="true" />
      )}
    </Button>
  );
}