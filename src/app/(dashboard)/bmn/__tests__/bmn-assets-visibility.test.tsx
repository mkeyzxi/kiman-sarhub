import React from 'react'
import {render, screen, waitFor} from '@testing-library/react'
import {QueryProvider} from '@/components/shared/query-provider'
import {useAsets, useAsetById} from '@/components/shared/use-supabase-data'
import MasterDataBMNPage from '../page'
import {hitungStatusAsetLive, type Aset} from '@/lib/domain-helpers'
import {resetQueryClientForTesting} from '@/lib/query-client'
import {getSupabaseBrowserClient} from '@/lib/supabase'

jest.mock('next/navigation', () => ({
  useRouter: () => ({push: jest.fn(), replace: jest.fn()}),
  usePathname: () => '/bmn',
}))

jest.mock('@/lib/supabase', () => ({
  getSupabaseBrowserClient: jest.fn(),
}))

const SAMPLE_ASETS = [
  {
    id: 'ast-1',
    nama: 'RIB 01',
    kode: 'AST-001',
    nup: '000001',
    kategori: 'Kapal',
    status: 'Standby',
    lokasi: 'Mamuju',
    tanggal_penetapan: '2025-01-01',
    gambar: '',
    kondisi: 'Baik',
    penanggung_jawab: '198208042009121003',
    keterangan: '',
  },
  {
    id: 'ast-2',
    nama: 'Rescue Car',
    kode: 'AST-002',
    nup: '000002',
    kategori: 'Mobil',
    status: 'Maintenance',
    lokasi: 'Mamuju',
    tanggal_penetapan: '2025-01-01',
    gambar: '',
    kondisi: 'Rusak Ringan',
    penanggung_jawab: '198208042009121003',
    keterangan: '',
  },
  {
    id: 'ast-deleted',
    nama: 'Motor Lama Dihapus',
    kode: 'AST-999',
    nup: '000999',
    kategori: 'Motor',
    status: 'Dihapus',
    lokasi: 'Gudang',
    tanggal_penetapan: '2020-01-01',
    gambar: '',
    kondisi: 'Rusak Berat',
    penanggung_jawab: '198208042009121003',
    keterangan: 'Dihapus oleh pengguna',
  },
]

function mockSupabaseAsets() {
  const neqCalls: Array<[string, string]> = []
  const mockChannel: {state: string; on: jest.Mock; subscribe: jest.Mock} = {
    state: 'joined',
    on: jest.fn(),
    subscribe: jest.fn((cb: (s: string) => void) => {
      cb('SUBSCRIBED')
      return mockChannel
    }),
  }
  mockChannel.on.mockReturnValue(mockChannel)
  ;(getSupabaseBrowserClient as jest.Mock).mockReturnValue({
    from: jest.fn((table: string) => {
      let filtered = table === 'asets' ? [...SAMPLE_ASETS] : []
      const chain: {
        select: jest.Mock
        neq: jest.Mock
        eq: jest.Mock
        order: jest.Mock
        maybeSingle: jest.Mock
        then: (
          onFulfilled?: (val: {data: unknown; error: null}) => unknown,
          onRejected?: (err: unknown) => unknown,
        ) => Promise<unknown>
      } = {
        select: jest.fn(() => chain),
        neq: jest.fn((col: string, val: string) => {
          neqCalls.push([col, val])
          if (table === 'asets' && col === 'status') {
            filtered = filtered.filter((a) => a.status !== val)
          }
          return chain
        }),
        eq: jest.fn((col: string, val: string) => {
          if (table === 'asets' && col === 'id') {
            filtered = filtered.filter((a) => a.id === val)
          }
          return chain
        }),
        order: jest.fn(() => chain),
        maybeSingle: jest.fn(() => Promise.resolve({data: filtered[0] ?? null, error: null})),
        then: (onFulfilled, onRejected) =>
          Promise.resolve({data: filtered, error: null}).then(onFulfilled, onRejected),
      }
      return chain
    }),
    channel: jest.fn(() => mockChannel),
    removeChannel: jest.fn(),
  })

  return {neqCalls}
}

function AsetProbe({id}: {id: string}) {
  const list = useAsets()
  const detail = useAsetById(id)
  return (
    <div>
      <div data-testid="list-ids">{list.data.map((a) => a.id).join(',')}</div>
      <div data-testid="detail-id">{detail.data?.id ?? 'hidden'}</div>
    </div>
  )
}

describe('Visibilitas Status Dihapus & Akurasi Total Aset /bmn', () => {
  beforeEach(() => {
    resetQueryClientForTesting()
    localStorage.clear()
  })

  it('non-ADMIN_IT tidak pernah melihat aset berstatus Dihapus pada useAsets & useAsetById', async () => {
    const {neqCalls} = mockSupabaseAsets()
    localStorage.setItem('userRole', 'PENGELOLA_BMN')
    localStorage.setItem('userNip', '19850331200812100')

    render(
      <QueryProvider role="PENGELOLA_BMN" nip="19850331200812100">
        <AsetProbe id="ast-deleted" />
      </QueryProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('list-ids').textContent).toBe('ast-1,ast-2')
    })
    expect(screen.getByTestId('detail-id').textContent).toBe('hidden')
    expect(neqCalls).toContainEqual(['status', 'Dihapus'])
  })

  it('ADMIN_IT dapat melihat aset berstatus Dihapus pada useAsets & useAsetById', async () => {
    mockSupabaseAsets()
    localStorage.setItem('userRole', 'ADMIN_IT')
    localStorage.setItem('userNip', '199001012015011001')

    render(
      <QueryProvider role="ADMIN_IT" nip="199001012015011001">
        <AsetProbe id="ast-deleted" />
      </QueryProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('list-ids').textContent).toBe('ast-1,ast-2,ast-deleted')
      expect(screen.getByTestId('detail-id').textContent).toBe('ast-deleted')
    })
  })

  it('Card Total Aset di /bmn hanya menghitung aset aktif (2, tidak termasuk Dihapus), dan hanya ADMIN_IT yang melihat baris/filter Dihapus', async () => {
    mockSupabaseAsets()
    localStorage.setItem('userRole', 'ADMIN_IT')
    localStorage.setItem('userNip', '199001012015011001')

    const {unmount} = render(
      <QueryProvider role="ADMIN_IT" nip="199001012015011001">
        <MasterDataBMNPage />
      </QueryProvider>,
    )

    await waitFor(() => {
      expect(screen.getAllByText('RIB 01').length).toBeGreaterThan(0)
    })

    // Total Aset = 2 (ast-1 Standby + ast-2 Maintenance), bukan 3; dan ada card khusus Admin "Aset Dihapus" = 1
    const totalCard = screen.getByRole("button", { name: /Total Aset/i });
    expect(totalCard).toHaveTextContent("2");
    expect(totalCard).not.toHaveTextContent(/dihapus/i);
    const deletedCard = screen.getByRole("button", { name: /Aset Dihapus/i });
    expect(deletedCard).toHaveTextContent("1");
    expect(screen.getAllByText("Motor Lama Dihapus").length).toBeGreaterThan(0);
    expect(screen.getByRole("option", { name: "Dihapus" })).toBeInTheDocument();
    unmount();

    // Uji ulang sebagai PENGELOLA_BMN: tidak ada card Aset Dihapus, baris ast-deleted, maupun opsi filter Dihapus
    resetQueryClientForTesting()
    mockSupabaseAsets()
    localStorage.setItem('userRole', 'PENGELOLA_BMN')
    localStorage.setItem('userNip', '19850331200812100')

    render(
      <QueryProvider role="PENGELOLA_BMN" nip="19850331200812100">
        <MasterDataBMNPage />
      </QueryProvider>,
    )

    await waitFor(() => {
      expect(screen.getAllByText('RIB 01').length).toBeGreaterThan(0)
    })

    const bmnTotalCard = screen.getByRole("button", { name: /Total Aset/i });
    expect(bmnTotalCard).toHaveTextContent("2");
    expect(screen.queryByRole("button", { name: /Aset Dihapus/i })).not.toBeInTheDocument();
    expect(screen.queryByText("Motor Lama Dihapus")).not.toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Dihapus" })).not.toBeInTheDocument();
  });

  it('hitungStatusAsetLive mempertahankan status Dihapus walau pernah cocok dengan logbook aktif', () => {
    const asets: Aset[] = [
      {
        id: 'ast-deleted',
        nama: 'Motor Lama',
        kode: 'AST-999',
        nup: '000999',
        kategori: 'Motor',
        noPolisi: 'DC 9999 XX',
        status: 'Dihapus',
        lokasi: 'Gudang',
        tanggalPenetapan: '2020-01-01',
        gambar: '',
        kondisi: 'Rusak Berat',
        penanggungJawab: '198208042009121003',
        keterangan: '',
        riwayat: [],
      },
    ]
    const res = hitungStatusAsetLive(asets, [
      {jenisUnit: 'Motor Lama (DC 9999 XX)', status: 'Sedang Digunakan'},
    ])
    expect(res['ast-deleted']).toBe('Dihapus')
  })
})
