import React from 'react'
import {render, screen, fireEvent, waitFor} from '@testing-library/react'
import {ConfirmDeleteModal} from '../confirm-delete-modal'

describe('ConfirmDeleteModal', () => {
  it('stays open and displays errorMessage when onConfirm fails without throwing', async () => {
    function Harness() {
      const [open, setOpen] = React.useState(true)
      const [error, setError] = React.useState<string | null>(null)

      if (!open) return null

      return (
        <ConfirmDeleteModal
          title="Hapus Tiket Maintenance"
          message="Yakin hapus?"
          targetLabel="Tiket Uji"
          errorMessage={error}
          onDismissError={() => setError(null)}
          onConfirm={async () => {
            setError('Penghapusan ditolak database (RLS).')
          }}
          onCancel={() => setOpen(false)}
        />
      )
    }

    render(<Harness />)

    fireEvent.click(screen.getByRole('button', {name: 'Hapus'}))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Penghapusan ditolak database (RLS).')
    })

    // Modal must remain mounted/visible so user sees the error and can cancel/retry
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', {name: 'Batal'}))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('unmounts cleanly when parent clears target on confirm success', async () => {
    function Harness() {
      const [open, setOpen] = React.useState(true)

      if (!open) return <p>Terhapus</p>

      return (
        <ConfirmDeleteModal
          title="Hapus Tiket Maintenance"
          message="Yakin hapus?"
          onConfirm={async () => {
            setOpen(false)
          }}
          onCancel={() => setOpen(false)}
        />
      )
    }

    render(<Harness />)

    fireEvent.click(screen.getByRole('button', {name: 'Hapus'}))

    await waitFor(() => {
      expect(screen.getByText('Terhapus')).toBeInTheDocument()
    })
  })
})
