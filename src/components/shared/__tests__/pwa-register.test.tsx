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

  it('PwaRegister membersihkan Service Worker pada mode development agar tidak terjadi hydration mismatch', async () => {
    const env = process.env as Record<string, string | undefined>
    const prevEnv = env.NODE_ENV
    env.NODE_ENV = 'development'

    const unregisterMock = jest.fn().mockResolvedValue(true)
    const registerMock = jest.fn()
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        register: registerMock,
        getRegistrations: jest.fn().mockResolvedValue([{unregister: unregisterMock}]),
      },
    })

    try {
      render(<PwaRegister />)
      await waitFor(() => {
        expect(unregisterMock).toHaveBeenCalledTimes(1)
      })
      expect(registerMock).not.toHaveBeenCalled()
    } finally {
      env.NODE_ENV = prevEnv
    }
  })

  it('public/sw.js tersedia, mengecualikan endpoint /api/, dan tidak meng-cache chunk dev localhost', () => {
    const swPath = path.join(process.cwd(), 'public', 'sw.js')
    expect(fs.existsSync(swPath)).toBe(true)
    const swSource = fs.readFileSync(swPath, 'utf8')
    expect(swSource).toContain('/offline')
    expect(swSource).toContain('/api/')
    expect(swSource).toContain('IS_LOCAL_DEV')
  })
})
