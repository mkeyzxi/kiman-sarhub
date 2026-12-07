import {hapusTiket, addTicket, getTicketById} from '../ticket-store'
import {getSupabaseBrowserClient} from '@/lib/supabase'

jest.mock('@/lib/supabase', () => ({
  getSupabaseBrowserClient: jest.fn(),
}))

describe('ticket-store hapusTiket', () => {
  const originalFetch = global.fetch

  beforeEach(() => {
    jest.clearAllMocks()
  })

  afterEach(() => {
    global.fetch = originalFetch
  })

  it('returns true when deleting a DB ticket (not in memory) via DELETE API', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({message: 'ok', id: 'ews-999'}),
    }) as unknown as typeof fetch

    const ok = await hapusTiket('ews-999')

    expect(ok).toBe(true)
    expect(global.fetch).toHaveBeenCalledWith('/api/bmn/maintenance/ews-999', {
      method: 'DELETE',
    })
  })

  it('throws and rolls back in-memory ticket when API returns 403', async () => {
    const mockSelectHead = jest.fn().mockResolvedValue({count: 0, error: null})
    const mockInsert = jest.fn().mockResolvedValue({error: null})
    ;(getSupabaseBrowserClient as jest.Mock).mockReturnValue({
      from: () => ({
        select: mockSelectHead,
        insert: mockInsert,
      }),
    })

    const created = await addTicket({
      asetId: 'ast-001',
      judul: 'Tiket Uji Rollback',
      deskripsi: 'Deskripsi uji',
      tingkatKeparahan: 'Sedang',
      assignedTo: '198208042009121003',
    })

    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({
        error: 'Hanya Admin IT atau Pengelola BMN yang boleh menghapus tiket maintenance.',
      }),
    }) as unknown as typeof fetch

    await expect(hapusTiket(created.id)).rejects.toThrow(
      'Hanya Admin IT atau Pengelola BMN yang boleh menghapus tiket maintenance.',
    )

    // Tiket in-memory harus kembali setelah rollback
    expect(getTicketById(created.id)).toBeDefined()
  })

  it('returns false when fallback Supabase delete affects 0 rows (RLS silent block)', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({error: 'Server error'}),
    }) as unknown as typeof fetch

    const mockSelect = jest.fn().mockResolvedValue({data: [], error: null})
    const mockEq = jest.fn().mockReturnValue({select: mockSelect})
    const mockDelete = jest.fn().mockReturnValue({eq: mockEq})
    ;(getSupabaseBrowserClient as jest.Mock).mockReturnValue({
      from: () => ({
        delete: mockDelete,
      }),
    })

    const ok = await hapusTiket('ews-from-db-only')
    expect(ok).toBe(false)
    expect(mockDelete).toHaveBeenCalled()
    expect(mockEq).toHaveBeenCalledWith('id', 'ews-from-db-only')
    expect(mockSelect).toHaveBeenCalledWith('id')
  })
})
