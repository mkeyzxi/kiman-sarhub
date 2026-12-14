import {getSupabaseBrowserClient} from '@/lib/supabase'
import {loginWithNip} from '@/lib/auth'
import {insertLog} from '@/components/shared/db-writes'

jest.mock('@/lib/supabase', () => ({
  getSupabaseBrowserClient: jest.fn(),
}))

describe('Penanganan log saat login gagal & insertLog tanpa sesi', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('loginWithNip saat kredensial salah tidak memicu insert activity_log maupun console.error', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    const fromMock = jest.fn()

    ;(getSupabaseBrowserClient as jest.Mock).mockReturnValue({
      auth: {
        signInWithPassword: jest.fn().mockResolvedValue({
          data: {user: null},
          error: {message: 'Invalid login credentials'},
        }),
        getSession: jest.fn().mockResolvedValue({data: {session: null}}),
      },
      from: fromMock,
    })

    const result = await loginWithNip('198208042009121003', 'salah-password')

    expect(result).toEqual({data: null, error: 'Invalid login credentials'})
    expect(fromMock).not.toHaveBeenCalled()
    expect(errorSpy).not.toHaveBeenCalled()
  })

  it('insertLog tidak mengirim query bila belum ada sesi autentikasi', async () => {
    const fromMock = jest.fn()

    ;(getSupabaseBrowserClient as jest.Mock).mockReturnValue({
      auth: {
        getSession: jest.fn().mockResolvedValue({data: {session: null}}),
      },
      from: fromMock,
    })

    await insertLog('FAILED_LOGIN', 'auth', 'uji', '198208042009121003')
    expect(fromMock).not.toHaveBeenCalled()
  })

  it('insertLog memakai console.warn (bukan console.error) bila insert gagal saat sudah ada sesi', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})

    ;(getSupabaseBrowserClient as jest.Mock).mockReturnValue({
      auth: {
        getSession: jest.fn().mockResolvedValue({
          data: {session: {access_token: 'tok'}},
        }),
      },
      from: jest.fn(() => ({
        insert: jest.fn().mockResolvedValue({
          error: {message: 'new row violates row-level security policy'},
        }),
      })),
    })

    await insertLog('LOGIN', 'auth', 'Login berhasil', '198208042009121003')
    expect(errorSpy).not.toHaveBeenCalled()
    expect(warnSpy).toHaveBeenCalledWith(
      'Gagal mencatat log:',
      'new row violates row-level security policy',
    )
  })
})
