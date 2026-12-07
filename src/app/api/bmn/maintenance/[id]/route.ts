import {createClient, type SupabaseClient} from '@supabase/supabase-js'
import type {NextRequest} from 'next/server'
import type {Database} from '@/types/supabase'
import {getAuthenticatedUser} from '@/lib/supabase-server'
import {logDeleteServer, nipDariUser} from '@/lib/activity-logger-server'

// Server-side Supabase client dengan service_role key (bypass RLS).
// Dibuat lazily agar aman dievaluasi saat fase build (env belum tentu siap).
let adminRefKlien: SupabaseClient<Database> | null = null

function supaAdmin(): SupabaseClient<Database> {
  if (!adminRefKlien) {
    adminRefKlien = createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      },
    )
  }
  return adminRefKlien
}

const ALLOWED_DELETE_ROLES = new Set(['ADMIN_IT', 'PENGELOLA_BMN'])

/**
 * Guard: hanya ADMIN_IT dan PENGELOLA_BMN yang aktif yang boleh menghapus tiket.
 */
async function requireBmnOrAdmin() {
  const user = await getAuthenticatedUser()
  if (!user) {
    return {status: 401 as const, error: 'Sesi login tidak valid. Silakan login ulang.'}
  }

  const {data: row, error} = await supaAdmin()
    .from('users')
    .select('role, aktif, nip')
    .eq('id', user.id)
    .maybeSingle()

  if (error) {
    return {status: 500 as const, error: error.message}
  }

  if (!row || row.aktif === false || !ALLOWED_DELETE_ROLES.has(row.role)) {
    return {
      status: 403 as const,
      error: 'Hanya Admin IT atau Pengelola BMN yang boleh menghapus tiket maintenance.',
    }
  }

  return {user, nip: row.nip ?? nipDariUser(user)}
}

export async function DELETE(_request: NextRequest, {params}: {params: Promise<{id: string}>}) {
  try {
    const auth = await requireBmnOrAdmin()
    if ('error' in auth) {
      return Response.json({error: auth.error}, {status: auth.status})
    }

    const {id} = await params
    const ticketId = decodeURIComponent(id).trim()
    if (!ticketId) {
      return Response.json({error: 'ID tiket tidak valid.'}, {status: 400})
    }

    const admin = supaAdmin()

    // Ambil snapshot sebelum dihapus untuk verifikasi keberadaan & audit log.
    const {data: beforeRow, error: fetchError} = await admin
      .from('ews_tickets')
      .select('*')
      .eq('id', ticketId)
      .maybeSingle()

    if (fetchError) {
      return Response.json({error: fetchError.message}, {status: 500})
    }

    if (!beforeRow) {
      return Response.json({error: 'Tiket maintenance tidak ditemukan di database.'}, {status: 404})
    }

    const {data: deleted, error: deleteError} = await admin
      .from('ews_tickets')
      .delete()
      .eq('id', ticketId)
      .select('id')

    if (deleteError) {
      return Response.json({error: deleteError.message}, {status: 500})
    }

    if (!deleted || deleted.length === 0) {
      return Response.json({error: 'Tiket maintenance gagal dihapus dari database.'}, {status: 500})
    }

    await logDeleteServer('ews_tickets', {
      before: beforeRow,
      recordId: ticketId,
      actorNip: auth.nip,
      catatan: `Tiket maintenance ${beforeRow.judul} (${ticketId}) dihapus`,
    })

    return Response.json({
      message: 'Tiket maintenance berhasil dihapus',
      id: ticketId,
    })
  } catch (err) {
    const error = err instanceof Error ? err : new Error('Internal server error')
    return Response.json({error: error.message}, {status: 500})
  }
}
