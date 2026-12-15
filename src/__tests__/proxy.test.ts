/**
 * @jest-environment node
 */
import {NextRequest} from 'next/server'
import {createServerClient} from '@supabase/ssr'
import {proxy} from '@/proxy'

jest.mock('@supabase/ssr', () => ({
  createServerClient: jest.fn(),
}))

describe('Next.js 16 SSR Proxy (src/proxy.ts)', () => {
  const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const prevAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  beforeEach(() => {
    jest.clearAllMocks()
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://demo.supabase.co'
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key'
  })

  afterAll(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevAnon
  })

  it('mengalihkan pengguna tanpa sesi dari rute terproteksi ke /login', async () => {
    ;(createServerClient as jest.Mock).mockReturnValue({
      auth: {
        getUser: jest.fn().mockResolvedValue({data: {user: null}}),
      },
    })

    const res = await proxy(new NextRequest('http://localhost:3000/bmn/maintenance'))
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toBe('http://localhost:3000/login')
  })

  it('mengizinkan pengguna terautentikasi mengakses rute dashboard', async () => {
    ;(createServerClient as jest.Mock).mockReturnValue({
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: {user: {id: 'user-123'}},
        }),
      },
    })

    const res = await proxy(new NextRequest('http://localhost:3000/operator/checklist'))
    expect(res.status).toBe(200)
  })

  it('tidak mengalihkan request /api tanpa sesi ke halaman HTML /login', async () => {
    ;(createServerClient as jest.Mock).mockReturnValue({
      auth: {
        getUser: jest.fn().mockResolvedValue({data: {user: null}}),
      },
    })

    const res = await proxy(new NextRequest('http://localhost:3000/api/profile'))
    expect(res.status).toBe(200)
  })
})
