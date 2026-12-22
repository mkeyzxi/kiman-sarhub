import fs from 'fs'
import path from 'path'
import React from 'react'
import {render, screen, fireEvent} from '@testing-library/react'
import {navGroupsByRole} from '@/config/navigation'
import {ThemeProvider} from '@/components/shared/theme-provider'
import {ThemeToggle} from '@/components/shared/theme-toggle'

describe('Theme dark/light styling & icon uniqueness', () => {
  it('globals.css tidak memaksa fill: currentColor pada .dark svg agar ikon outline tetap jernih', () => {
    const cssPath = path.join(process.cwd(), 'src', 'app', 'globals.css')
    const css = fs.readFileSync(cssPath, 'utf8')

    expect(css).not.toMatch(/\.dark\s+svg[\s\S]*fill:\s*currentColor/i)
    expect(css).toContain('.dark .text-primary:not([class*="dark:text-"])')
    expect(css).toContain('.dark .bg-primary-light:not([class*="dark:bg-"])')
  })

  it('sidebar ADMIN_IT dan PENGELOLA_BMN tidak memakai ikon duplikat dalam satu tampilan', () => {
    for (const role of ['ADMIN_IT', 'PENGELOLA_BMN'] as const) {
      const icons = navGroupsByRole[role].flatMap((g) => g.items.map((item) => item.icon))
      expect(new Set(icons).size).toBe(icons.length)
    }
  })

  it('RootLayout memakai next/script strategy beforeInteractive agar bebas error React 19', () => {
    const layoutPath = path.join(process.cwd(), 'src', 'app', 'layout.tsx')
    const layout = fs.readFileSync(layoutPath, 'utf8')

    expect(layout).toContain('import Script from "next/script"')
    expect(layout).toContain('strategy="beforeInteractive"')
    expect(layout).not.toMatch(/<head>[\s\S]*<script/)
  })

  it('ThemeToggle menampilkan ikon Moon saat lightmode dan Sun berwarna amber saat darkmode', () => {
    localStorage.setItem('app-theme', 'light')
    const {container} = render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    )

    const btn = screen.getByRole('button')
    expect(btn.getAttribute('aria-label')).toContain('Mode terang aktif')

    fireEvent.click(btn)
    expect(btn.getAttribute('aria-label')).toContain('Mode gelap aktif')
    const svg = container.querySelector('svg')
    expect(svg?.className.baseVal || svg?.getAttribute('class')).toContain('text-amber-400')
  })
})
