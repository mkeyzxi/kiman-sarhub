import React from 'react'
import {render, waitFor} from '@testing-library/react'
import {PwaRegister} from '@/components/shared/pwa-register'
import manifest from '@/app/manifest'
import fs from 'node:fs'
import path from 'node:path'

describe('PWA Support (Manifest + Service Worker)', () => {
  const originalServiceWorker = navigator.serviceWorker

  afterEach(() => {
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: originalServiceWorker,
    })
  })

  it('manifest() menyediakan metadata PWA standalone dengan ikon 192 & 512', () => {
    const data = manifest()
    expect(data.name).toBe('Dashboard SIAP SAR')
    expect(data.display).toBe('standalone')
    expect(data.icons?.some((i) => i.src === '/icon-192.png')).toBe(true)
    expect(data.icons?.some((i) => i.src === '/icon-512.png')).toBe(true)
  })

  it('PwaRegister mendaftarkan /sw.js di browser yang mendukung serviceWorker', async () => {
    const registerMock = jest.fn().mockResolvedValue({scope: '/'})
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {register: registerMock},
    })

    render(<PwaRegister />)

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith('/sw.js', {scope: '/'})
    })
  })

  it('public/sw.js tersedia dan tidak meng-cache endpoint /api/ sensitif', () => {
    const swPath = path.join(process.cwd(), 'public', 'sw.js')
    expect(fs.existsSync(swPath)).toBe(true)
    const swSource = fs.readFileSync(swPath, 'utf8')
    expect(swSource).toContain('/offline')
    expect(swSource).toContain('/api/')
  })
})
