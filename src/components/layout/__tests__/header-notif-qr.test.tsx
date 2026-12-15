import React from 'react'
import {render, screen, waitFor} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {Header} from '@/components/layout/header'
import {QueryProvider} from '@/components/shared/query-provider'
import {getQueryClient} from '@/lib/query-client'
import {getSupabaseBrowserClient} from '@/lib/supabase'
import {resolveQrDestination} from '@/lib/qr-navigation'

const pushMock = jest.fn()

jest.mock('next/navigation', () => ({
  useRouter: () => ({push: pushMock, replace: jest.fn()}),
  usePathname: () => '/operator',
}))

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({href, children}: {href: string; children: React.ReactNode}) => (
    <a href={href}>{children}</a>
  ),
}))

jest.mock('@/lib/supabase', () => ({
  getSupabaseBrowserClient: jest.fn(),
}))

jest.mock('html5-qrcode', () => ({
  Html5Qrcode: jest.fn().mockImplementation(() => ({
    start: jest.fn().mockRejectedValue(new Error('Camera unavailable in test')),
    stop: jest.fn().mockResolvedValue(undefined),
    clear: jest.fn(),
  })),
}))

describe('Header Notifikasi Live & QR Scanner', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    getQueryClient().clear()
    localStorage.clear()
  })

  it('resolveQrDestination mengizinkan URL internal / kode unit dan memblokir URL eksternal', () => {
    expect(
      resolveQrDestination(
        'https://siapsar.go.id/operator/logbook/tambah?unit=3020105128-000003',
        'OPERATOR_LAPANGAN',
      ),
    ).toEqual({
      path: '/operator/logbook/tambah?unit=3020105128-000003',
      label: 'Unit 3020105128-000003',
    })

    expect(resolveQrDestination('AST-009', 'PENGELOLA_BMN')).toEqual({
      path: '/operator/logbook/tambah?unit=AST-009',
      label: 'Kode aset AST-009',
    })

    expect(
      resolveQrDestination('https://evil.example.com/phishing', 'OPERATOR_LAPANGAN'),
    ).toBeNull()
  })

  it('Header menampilkan notifikasi live dari Supabase dan dapat menandai sudah dibaca', async () => {
    const notifRows = [
      {
        id: 'n-1',
        judul: 'Berita Acara Disetujui',
        pesan: 'Rescue Car siap masuk bengkel',
        tipe: 'info',
        dibaca: false,
        tanggal: '2026-12-14',
      },
    ]
    const updateMock = jest.fn(() => ({
      eq: jest.fn(() => {
        notifRows[0].dibaca = true
        return Promise.resolve({error: null})
      }),
    }))
    const mockChannel: {on: jest.Mock; subscribe: jest.Mock} = {
      on: jest.fn(() => mockChannel),
      subscribe: jest.fn(() => mockChannel),
    }

    ;(getSupabaseBrowserClient as jest.Mock).mockReturnValue({
      from: jest.fn(() => ({
        select: jest.fn(() => ({
          order: jest.fn(() => Promise.resolve({data: [...notifRows], error: null})),
        })),
        update: updateMock,
      })),
      channel: jest.fn(() => mockChannel),
      removeChannel: jest.fn(),
    })

    const user = userEvent.setup()
    render(
      <QueryProvider role="OPERATOR_LAPANGAN" nip="198208042009121003">
        <Header role="OPERATOR_LAPANGAN" />
      </QueryProvider>,
    )

    const bellBtn = screen.getByRole('button', {name: 'Notifikasi'})
    await waitFor(() => {
      expect(bellBtn).toHaveTextContent('1')
    })

    await user.click(bellBtn)
    expect(await screen.findByText('Berita Acara Disetujui')).toBeInTheDocument()

    await user.click(screen.getByText('Tandai semua'))
    await waitFor(() => {
      expect(updateMock).toHaveBeenCalledWith({dibaca: true})
    })
  })

  it('Header membuka modal Scan QR dan menavigasi dari input kode unit manual', async () => {
    const mockChannel: {on: jest.Mock; subscribe: jest.Mock} = {
      on: jest.fn(() => mockChannel),
      subscribe: jest.fn(() => mockChannel),
    }
    ;(getSupabaseBrowserClient as jest.Mock).mockReturnValue({
      from: jest.fn(() => ({
        select: jest.fn(() => ({
          order: jest.fn(() => Promise.resolve({data: [], error: null})),
        })),
      })),
      channel: jest.fn(() => mockChannel),
      removeChannel: jest.fn(),
    })

    const user = userEvent.setup()
    render(
      <QueryProvider role="OPERATOR_LAPANGAN" nip="198208042009121003">
        <Header role="OPERATOR_LAPANGAN" />
      </QueryProvider>,
    )

    await user.click(screen.getByRole('button', {name: 'Scan QR Aset'}))
    const input = await screen.findByPlaceholderText(/3020105128-000003/i)
    await user.type(input, '3020105128-000003')
    await user.click(screen.getByRole('button', {name: 'Buka'}))

    expect(pushMock).toHaveBeenCalledWith('/operator/logbook/tambah?unit=3020105128-000003')
  })
})
