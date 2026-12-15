import React from 'react'
import {render, screen, waitFor, act} from '@testing-library/react'
import {QueryProvider} from '@/components/shared/query-provider'
import {
  BERITA_ACARA_LIST_COLUMNS,
  NOTIFICATION_LIST_COLUMNS,
  USERS_LIST_COLUMNS,
  useActivityLog,
  useBeritaAcara,
  useBeritaAcaraById,
  useNotifications,
  useSupabaseUsers,
} from '@/components/shared/use-supabase-data'
import {useNavigationBadges} from '@/components/shared/use-navigation-badges'
import {useSesiUser} from '@/components/shared/use-session'
import {hitungStatusAsetLive, type Aset, type LogbookPerjalanan} from '@/lib/domain-helpers'
import {kompresGambarKeDataUrl} from '@/lib/image-compress'
import {invalidateTables, resetQueryClientForTesting} from '@/lib/query-client'
import {getSupabaseBrowserClient} from '@/lib/supabase'

jest.mock('@/lib/supabase', () => ({
  getSupabaseBrowserClient: jest.fn(),
}))

interface CallRecord {
  table: string
  columns: string
  limitArg?: number
  eqCalls: Array<[string, unknown]>
}

interface MockChannel {
  state: string
  on: jest.Mock
  subscribe: jest.Mock
}

interface MockQueryChain {
  select: jest.Mock
  order: jest.Mock
  limit: jest.Mock
  eq: jest.Mock
  maybeSingle: jest.Mock
  then: (
    onFulfilled?: (val: {data: unknown; error: null; count: number}) => unknown,
    onRejected?: (err: unknown) => unknown,
  ) => Promise<unknown>
}

function createMockSupabase() {
  const calls: CallRecord[] = []
  let baDetailStatus = 'Diproses'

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

  const client = {
    from: jest.fn((table: string) => {
      const record: CallRecord = {table, columns: '*', eqCalls: []}
      calls.push(record)

      const makeData = () => {
        if (table === 'berita_acara') {
          const isDetail = record.eqCalls.some(([col]) => col === 'id')
          if (isDetail) {
            return {
              id: 'ba-001',
              tanggal: '2026-12-01',
              nama_aset: 'RIB 01',
              kode_aset: 'AST-001',
              nomor: 'BA/001/2026',
              aset_id: 'ast-001',
              checklist_id: 'chk-001',
              tiket_id: null,
              pengaju_id: '198208042009121003',
              pelapor: 'Budi',
              pelapor_jabatan: 'Operator',
              pengaju_nama: 'Budi',
              pengaju_jabatan: 'Operator',
              tanggal_buat: '2026-12-01',
              tanggal_update: '2026-12-01',
              status: baDetailStatus,
              kendala: [],
              foto_bukti: ['data:image/jpeg;base64,ABC123'],
              uraian: 'Rusak mesin',
              alasan_penolakan: '',
              keterangan: '',
            }
          }
          return [
            {
              id: 'ba-001',
              tanggal: '2026-12-01',
              nama_aset: 'RIB 01',
              kode_aset: 'AST-001',
              nomor: 'BA/001/2026',
              aset_id: 'ast-001',
              checklist_id: 'chk-001',
              tiket_id: null,
              pengaju_id: '198208042009121003',
              pelapor: 'Budi',
              pelapor_jabatan: 'Operator',
              pengaju_nama: 'Budi',
              pengaju_jabatan: 'Operator',
              tanggal_buat: '2026-12-01',
              tanggal_update: '2026-12-01',
              status: baDetailStatus,
              kendala: [],
              uraian: 'Rusak mesin',
              alasan_penolakan: '',
              keterangan: '',
            },
          ]
        }
        if (table === 'users') {
          return {
            id: 'uuid-1',
            nama: 'Siti Aminah',
            email: 'siti@basarnas.go.id',
            role: 'PENGELOLA_BMN',
            nip: '199001012015012001',
          }
        }
        if (table === 'activity_log') {
          return [
            {
              id: 'log-1',
              user_id: '199001012015012001',
              aksi: 'LOGIN',
              target: 'Sistem',
              tanggal: '2026-12-01T08:00:00Z',
              detail: 'Login berhasil',
            },
          ]
        }
        return []
      }

      const chain: MockQueryChain = {
        select: jest.fn(),
        order: jest.fn(),
        limit: jest.fn(),
        eq: jest.fn(),
        maybeSingle: jest.fn(() => {
          const data = makeData()
          return Promise.resolve({
            data: Array.isArray(data) ? (data[0] ?? null) : data,
            error: null,
          })
        }),
        then: (
          onFulfilled?: (val: {data: unknown; error: null; count: number}) => unknown,
          onRejected?: (err: unknown) => unknown,
        ) => {
          const data = makeData()
          return Promise.resolve({
            data,
            error: null,
            count: Array.isArray(data) ? data.length : 1,
          }).then(onFulfilled, onRejected)
        },
      }
      chain.select.mockImplementation((cols = '*') => {
        record.columns = cols
        return chain
      })
      chain.order.mockReturnValue(chain)
      chain.limit.mockImplementation((n: number) => {
        record.limitArg = n
        return chain
      })
      chain.eq.mockImplementation((col: string, val: unknown) => {
        record.eqCalls.push([col, val])
        return chain
      })
      return chain
    }),
    channel: jest.fn(() => mockChannel),
    removeChannel: jest.fn(),
  }

  return {
    client,
    calls,
    setBaDetailStatus: (next: string) => {
      baDetailStatus = next
    },
  }
}

function SesiProbe({label}: {label: string}) {
  const ses = useSesiUser()
  return <div data-testid={`sesi-${label}`}>{`${ses.nama}|${ses.uuid ?? ''}`}</div>
}

function BeritaAcaraProbe() {
  const list = useBeritaAcara()
  const detail = useBeritaAcaraById('ba-001')
  return (
    <div>
      <div data-testid="ba-list">{list.data.map((b) => b.status).join(',')}</div>
      <div data-testid="ba-detail">
        {detail.data ? `${detail.data.status}|${detail.data.fotoBukti?.length ?? 0}` : 'none'}
      </div>
    </div>
  )
}

function ActivityLogProbe({limit}: {limit?: number | null}) {
  const q = useActivityLog(limit)
  return <div data-testid="activity-count">{q.data.length}</div>
}

describe('Optimasi Performa dashboard-siap-sar', () => {
  beforeEach(() => {
    resetQueryClientForTesting()
    localStorage.clear()
    localStorage.setItem('userRole', 'PENGELOLA_BMN')
    localStorage.setItem('userNip', '199001012015012001')
    localStorage.setItem('userNama', 'Siti Aminah')
  })

  it('1. hitungStatusAsetLive cepat (O(N+M)) dan menandai unit logbook aktif', () => {
    const asets: Aset[] = Array.from({length: 400}, (_, i) => ({
      id: `ast-${i}`,
      nama: i === 0 ? 'RIB 01' : `Kendaraan ${i}`,
      kode: `K-${i}`,
      nup: String(i + 1).padStart(6, '0'),
      kategori: i === 0 ? 'Kapal' : 'Mobil',
      merk: i === 0 ? 'RIB 9M' : 'Toyota',
      noPolisi: `DC ${1000 + i} XY`,
      status: 'Standby',
      lokasi: 'Mamuju',
      tanggalPenetapan: '2025-01-01',
      gambar: '',
      kondisi: 'Baik',
      penanggungJawab: '199001012015012001',
      keterangan: '',
      riwayat: [],
    }))

    const logbooks: LogbookPerjalanan[] = [
      {
        id: 'log-aktif',
        tanggal: '2026-12-01',
        jamBerangkat: '08:00',
        jamKembali: '',
        rute: 'Mamuju - Majene',
        tujuan: 'Patroli',
        kategoriUnit: 'Mobil',
        jenisUnit: 'Kendaraan 1 · Toyota (DC 1001 XY)',
        nahkoda: 'Budi',
        jumlahPersonel: 3,
        bbmSebelum: '80%',
        bbmSesudah: '',
        enduranceAwal: '04:00',
        enduranceAkhir: '',
        status: 'Sedang Digunakan',
        catatan: '',
      },
      {
        id: 'log-selesai',
        tanggal: '2026-12-01',
        jamBerangkat: '06:00',
        jamKembali: '07:30',
        rute: 'Mamuju - Kantor',
        tujuan: 'Kembali',
        kategoriUnit: 'Mobil',
        jenisUnit: 'Kendaraan 2 · Toyota (DC 1002 XY)',
        nahkoda: 'Andi',
        jumlahPersonel: 2,
        bbmSebelum: '80%',
        bbmSesudah: '70%',
        enduranceAwal: '04:00',
        enduranceAkhir: '02:30',
        status: 'Selesai',
        catatan: '',
      },
    ]

    const hasil = hitungStatusAsetLive(asets, logbooks)
    expect(hasil['ast-1']).toBe('Sedang digunakan')
    expect(hasil['ast-2']).toBe('Standby')
    expect(hasil['ast-0']).toBe('Standby')
  })

  it('2. kompresGambarKeDataUrl melewati kompresi canvas jika ukuran < 150 KB', async () => {
    const smallFile = new File(['tiny-image-bytes'], 'small.png', {
      type: 'image/png',
    })
    const originalCreateImageBitmap = globalThis.createImageBitmap
    const mockCreateBitmap = jest.fn()
    globalThis.createImageBitmap = mockCreateBitmap as unknown as typeof createImageBitmap

    try {
      const dataUrl = await kompresGambarKeDataUrl(smallFile)
      expect(dataUrl).toMatch(/^data:image\/png;base64,/)
      expect(mockCreateBitmap).not.toHaveBeenCalled()
    } finally {
      globalThis.createImageBitmap = originalCreateImageBitmap
    }
  })

  it('3. useBeritaAcara tidak memilih foto_bukti sementara useBeritaAcaraById mengambil foto & ikut ter-invalidate', async () => {
    const mock = createMockSupabase()
    ;(getSupabaseBrowserClient as jest.Mock).mockReturnValue(mock.client)

    render(
      <QueryProvider>
        <BeritaAcaraProbe />
      </QueryProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('ba-list').textContent).toBe('Diproses')
      expect(screen.getByTestId('ba-detail').textContent).toBe('Diproses|1')
    })

    expect(BERITA_ACARA_LIST_COLUMNS).not.toContain('foto_bukti')

    const listCall = mock.calls.find(
      (c) => c.table === 'berita_acara' && !c.eqCalls.some(([col]) => col === 'id'),
    )
    const detailCall = mock.calls.find(
      (c) => c.table === 'berita_acara' && c.eqCalls.some(([col]) => col === 'id'),
    )
    expect(listCall?.columns).toBe(BERITA_ACARA_LIST_COLUMNS)
    expect(detailCall?.columns).toBe('*')

    mock.setBaDetailStatus('Disetujui')
    await act(async () => {
      await invalidateTables(['berita_acara'])
    })

    await waitFor(() => {
      expect(screen.getByTestId('ba-list').textContent).toBe('Disetujui')
      expect(screen.getByTestId('ba-detail').textContent).toBe('Disetujui|1')
    })
  })

  it('4. useSesiUser mendeduplikasi request Supabase saat dipakai di banyak komponen sekaligus', async () => {
    const mock = createMockSupabase()
    ;(getSupabaseBrowserClient as jest.Mock).mockReturnValue(mock.client)

    render(
      <QueryProvider>
        <SesiProbe label="header" />
        <SesiProbe label="page" />
      </QueryProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('sesi-header').textContent).toBe('Siti Aminah|uuid-1')
      expect(screen.getByTestId('sesi-page').textContent).toBe('Siti Aminah|uuid-1')
    })

    const userQueries = mock.calls.filter((c) => c.table === 'users')
    expect(userQueries).toHaveLength(1)
  })

  it('5. useActivityLog menerapkan limit(500) secara default dan tanpa limit saat limit=null', async () => {
    const mock = createMockSupabase()
    ;(getSupabaseBrowserClient as jest.Mock).mockReturnValue(mock.client)

    const {rerender} = render(
      <QueryProvider>
        <ActivityLogProbe />
      </QueryProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('activity-count').textContent).toBe('1')
    })
    const defaultCall = mock.calls.find((c) => c.table === 'activity_log')
    expect(defaultCall?.limitArg).toBe(500)

    rerender(
      <QueryProvider>
        <ActivityLogProbe limit={null} />
      </QueryProvider>,
    )

    await waitFor(() => {
      const logCalls = mock.calls.filter((c) => c.table === 'activity_log')
      expect(logCalls.length).toBeGreaterThanOrEqual(2)
      expect(logCalls[logCalls.length - 1]?.limitArg).toBeUndefined()
    })
  })

  it('6. useNotifications & useSupabaseUsers membatasi payload kolom dan limit default', async () => {
    const mock = createMockSupabase()
    ;(getSupabaseBrowserClient as jest.Mock).mockReturnValue(mock.client)

    function HeaderUsersProbe() {
      const notifs = useNotifications()
      const users = useSupabaseUsers()
      return (
        <span data-testid="notif-users">
          {String(notifs.loading)}|{String(users.loading)}
        </span>
      )
    }

    render(
      <QueryProvider role="ADMIN_IT" nip="198208042009121003">
        <HeaderUsersProbe />
      </QueryProvider>,
    )

    await waitFor(() => {
      expect(mock.calls.some((c) => c.table === 'notifications')).toBe(true)
      expect(mock.calls.some((c) => c.table === 'users')).toBe(true)
    })

    const notifCall = mock.calls.find((c) => c.table === 'notifications')
    const usersCall = mock.calls.find((c) => c.table === 'users')
    expect(notifCall?.columns).toBe(NOTIFICATION_LIST_COLUMNS)
    expect(notifCall?.limitArg).toBe(50)
    expect(usersCall?.columns).toBe(USERS_LIST_COLUMNS)
  })

  it('7. useNavigationBadges menghindari query ews_tickets & berita_acara pada role yang tidak memakai badge sidebar', async () => {
    const mock = createMockSupabase()
    ;(getSupabaseBrowserClient as jest.Mock).mockReturnValue(mock.client)

    function BadgeProbe() {
      const badges = useNavigationBadges()
      return (
        <span data-testid="badge-val">
          {badges.maintenance}|{badges.beritaAcara}
        </span>
      )
    }

    render(
      <QueryProvider role="OPERATOR_LAPANGAN" nip="198208042009121003">
        <BadgeProbe />
      </QueryProvider>,
    )

    expect(screen.getByTestId('badge-val').textContent).toBe('0|0')
    await waitFor(() => {
      expect(mock.calls.filter((c) => c.table === 'ews_tickets')).toHaveLength(0)
      expect(mock.calls.filter((c) => c.table === 'berita_acara')).toHaveLength(0)
    })
  })
})
