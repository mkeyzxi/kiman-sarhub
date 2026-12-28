"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "light",
  toggleTheme: () => {},
  isDark: false,
});

function applyThemeClass(theme: Theme) {
  const html = document.documentElement;
  html.classList.toggle("dark", theme === "dark");
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  // SSR & render pertama tetap deterministik ("light") agar bebas hydration mismatch;
  // useLayoutEffect langsung menyinkronkan kelas `.dark` sebelum paint pertama.
  const [theme, setTheme] = useState<Theme>("light");

  useIsomorphicLayoutEffect(() => {
    const stored = localStorage.getItem("app-theme") as Theme | null;
    const resolved: Theme =
      stored === "light" || stored === "dark"
        ? stored
        : window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
    applyThemeClass(resolved);
    if (resolved !== "light") {
      queueMicrotask(() => {
        setTheme(resolved);
      });
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const newTheme = current === "light" ? "dark" : "light";
      localStorage.setItem("app-theme", newTheme);
      applyThemeClass(newTheme);
      return newTheme;
    });
  }, []);

  const value: ThemeContextType = {
    theme,
    toggleTheme,
    isDark: theme === "dark",
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
