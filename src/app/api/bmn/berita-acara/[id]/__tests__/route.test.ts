/**
 * @jest-environment node
 */
import {NextRequest} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {getAuthenticatedUser} from '@/lib/supabase-server'
import {logDeleteServer} from '@/lib/activity-logger-server'
import {DELETE} from '@/app/api/bmn/berita-acara/[id]/route'

jest.mock('@/lib/supabase-server', () => ({
  getAuthenticatedUser: jest.fn(),
  createServerSupabaseClient: jest.fn(),
  createSupabaseAdminClient: jest.fn(),
}))

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(),
}))

jest.mock('@/lib/activity-logger-server', () => ({
  logDeleteServer: jest.fn().mockResolvedValue(undefined),
  nipDariUser: jest.fn(() => '199001012015011001'),
}))

describe('DELETE /api/bmn/berita-acara/[id]', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('menolak request tanpa sesi login (401)', async () => {
    ;(getAuthenticatedUser as jest.Mock).mockResolvedValue(null)

    const res = await DELETE(
      new NextRequest('http://localhost:3000/api/bmn/berita-acara/ba-1', {
        method: 'DELETE',
      }),
      {params: Promise.resolve({id: 'ba-1'})},
    )

    expect(res.status).toBe(401)
  })

  it('menolak role non-ADMIN_IT/non-PENGELOLA_BMN seperti KAKANSAR (403)', async () => {
    ;(getAuthenticatedUser as jest.Mock).mockResolvedValue({id: 'u-kakansar'})
    ;(createClient as jest.Mock).mockReturnValue({
      from: jest.fn(() => ({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            maybeSingle: jest.fn().mockResolvedValue({
              data: {role: 'KAKANSAR', aktif: true, nip: '197501012000011001'},
              error: null,
            }),
          })),
        })),
      })),
    })

    const res = await DELETE(
      new NextRequest('http://localhost:3000/api/bmn/berita-acara/ba-1', {
        method: 'DELETE',
      }),
      {params: Promise.resolve({id: 'ba-1'})},
    )

    expect(res.status).toBe(403)
  })

  it('mengizinkan ADMIN_IT menghapus berita acara dan mencatat audit log (200)', async () => {
    ;(getAuthenticatedUser as jest.Mock).mockResolvedValue({id: 'u-admin'})

    const beforeRow = {
      id: 'ba-1',
      nama_aset: 'Rescue Car Type I',
      status: 'Diproses',
    }
    const deleteSelectMock = jest.fn().mockResolvedValue({
      data: [{id: 'ba-1'}],
      error: null,
    })

    ;(createClient as jest.Mock).mockReturnValue({
      from: jest.fn((table: string) => {
        if (table === 'users') {
          return {
            select: jest.fn(() => ({
              eq: jest.fn(() => ({
                maybeSingle: jest.fn().mockResolvedValue({
                  data: {role: 'ADMIN_IT', aktif: true, nip: '199001012015011001'},
                  error: null,
                }),
              })),
            })),
          }
        }
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              maybeSingle: jest.fn().mockResolvedValue({
                data: beforeRow,
                error: null,
              }),
            })),
          })),
          delete: jest.fn(() => ({
            eq: jest.fn(() => ({
              select: deleteSelectMock,
            })),
          })),
        }
      }),
    })

    const res = await DELETE(
      new NextRequest('http://localhost:3000/api/bmn/berita-acara/ba-1', {
        method: 'DELETE',
      }),
      {params: Promise.resolve({id: 'ba-1'})},
    )

    expect(res.status).toBe(200)
    expect(deleteSelectMock).toHaveBeenCalledWith('id')
    expect(logDeleteServer).toHaveBeenCalledWith(
      'berita_acara',
      expect.objectContaining({
        recordId: 'ba-1',
        actorNip: '199001012015011001',
      }),
    )
  })
})
