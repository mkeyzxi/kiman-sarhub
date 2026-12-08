import React from 'react'
import {render, screen, waitFor} from '@testing-library/react'
import {QueryProvider} from '@/components/shared/query-provider'
import {resetQueryClientForTesting} from '@/lib/query-client'
import {getSupabaseBrowserClient} from '@/lib/supabase'
import TombolBeritaAcara from '../tombol-berita-acara'

jest.mock('@/lib/supabase', () => ({
  getSupabaseBrowserClient: jest.fn(),
}))

interface MockChannel {
  state: string
  on: jest.Mock
  subscribe: jest.Mock
}

interface MockQueryChain {
  select: jest.Mock
  order: jest.Mock
}

function mockSupabaseWithBA(rows: Array<Record<string, unknown>>) {
  const mockChannel: MockChannel = {
    state: 'joined',
    on: jest.fn(),
    subscribe: jest.fn(),
  }
  mockChannel.on.mockReturnValue(mockChannel)
  mockChannel.subscribe.mockImplementation((cb: (s: string) => void) => {
    cb('SUBSCRIBED')
    return mockChannel
  })

  ;(getSupabaseBrowserClient as jest.Mock).mockReturnValue({
    from: jest.fn(() => {
      const resolved = {data: rows, error: null, count: rows.length}
      const chain: MockQueryChain = {
        select: jest.fn(),
        order: jest.fn(() => Promise.resolve(resolved)),
      }
      chain.select.mockReturnValue(chain)
      return chain
    }),
    channel: jest.fn(() => mockChannel),
    removeChannel: jest.fn(),
  })
}

describe('TombolBeritaAcara', () => {
  beforeEach(() => {
    resetQueryClientForTesting()
    localStorage.clear()
    localStorage.setItem('userRole', 'OPERATOR_LAPANGAN')
    localStorage.setItem('userNip', '198208042009121003')
  })

  it('menampilkan peringatan jika checklist belum lengkap dan belum ada BA', async () => {
    mockSupabaseWithBA([])
    render(
      <QueryProvider>
        <TombolBeritaAcara
          checklistId="chk-1"
          adaRusak={true}
          draftBelumLengkap={true}
          boleh={true}
        />
      </QueryProvider>,
    )

    expect(
      await screen.findByText(
        /Checklist belum lengkap — lengkapi dulu sebelum pengisian Berita Acara/i,
      ),
    ).toBeInTheDocument()
  })

  it('menampilkan pesan + tombol Buat Berita Acara untuk PJ kendaraan saat belum ada BA', async () => {
    mockSupabaseWithBA([])
    render(
      <QueryProvider>
        <TombolBeritaAcara
          checklistId="chk-1"
          adaRusak={true}
          draftBelumLengkap={false}
          boleh={true}
        />
      </QueryProvider>,
    )

    expect(
      await screen.findByText(/Belum ada Berita Acara — item rusak perlu dilaporkan/i),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', {name: /Buat Berita Acara/i})).toBeInTheDocument()
  })

  it('tidak kosong saat user bukan PJ kendaraan dan belum ada BA', async () => {
    mockSupabaseWithBA([])
    render(
      <QueryProvider>
        <TombolBeritaAcara
          checklistId="chk-1"
          adaRusak={true}
          draftBelumLengkap={false}
          boleh={false}
        />
      </QueryProvider>,
    )

    expect(
      await screen.findByText(/Belum ada Berita Acara — menunggu penanggung jawab kendaraan/i),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('menampilkan Lanjutkan Draft saat BA berstatus Draf', async () => {
    mockSupabaseWithBA([
      {
        id: 'ba-1',
        checklist_id: 'chk-1',
        tanggal: '2026-12-01',
        nama_aset: 'Rescue Car Type I',
        kode_aset: 'AST-001',
        nomor: '',
        aset_id: 'ast-001',
        status: 'Draf',
        kendala: [],
        uraian: '',
      },
    ])

    render(
      <QueryProvider>
        <TombolBeritaAcara
          checklistId="chk-1"
          adaRusak={true}
          draftBelumLengkap={false}
          boleh={true}
        />
      </QueryProvider>,
    )

    await waitFor(() => {
      expect(screen.getByText(/Berita Acara: Draf/i)).toBeInTheDocument()
      expect(screen.getByRole('button', {name: /Lanjutkan Draft/i})).toBeInTheDocument()
    })
  })

  it('menampilkan Lihat Berita Acara saat BA sudah diserahkan', async () => {
    mockSupabaseWithBA([
      {
        id: 'ba-2',
        checklist_id: 'chk-1',
        tanggal: '2026-12-01',
        nama_aset: 'Rescue Car Type I',
        kode_aset: 'AST-001',
        nomor: 'BA/01/2026',
        aset_id: 'ast-001',
        status: 'Diserahkan',
        kendala: [],
        uraian: 'Rusak lampu',
      },
    ])

    render(
      <QueryProvider>
        <TombolBeritaAcara
          checklistId="chk-1"
          adaRusak={true}
          draftBelumLengkap={false}
          boleh={true}
        />
      </QueryProvider>,
    )

    await waitFor(() => {
      expect(screen.getByText(/Berita Acara: Diserahkan/i)).toBeInTheDocument()
      expect(screen.getByRole('button', {name: /Lihat Berita Acara/i})).toBeInTheDocument()
    })
  })
})
