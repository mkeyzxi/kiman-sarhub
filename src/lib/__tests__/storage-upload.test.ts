import fs from 'node:fs'
import path from 'node:path'
import {getSupabaseBrowserClient} from '@/lib/supabase'
import {
  STORAGE_BUCKET,
  STORAGE_REF_PREFIX,
  hapusFotoStorage,
  resetSignedUrlCacheForTesting,
  resolveMediaUrls,
  uploadFotoBukti,
} from '@/lib/storage-upload'

jest.mock('@/lib/supabase', () => ({
  getSupabaseBrowserClient: jest.fn(),
}))

jest.mock('@/lib/image-compress', () => ({
  kompresGambarKeBlob: jest.fn().mockResolvedValue({
    blob: new Blob(['img'], {type: 'image/jpeg'}),
    contentType: 'image/jpeg',
    ext: 'jpg',
  }),
  kompresGambarKeDataUrl: jest.fn().mockResolvedValue('data:image/jpeg;base64,FALLBACK_DATA'),
}))

describe('Private Supabase Storage Upload & Signed URL Resolver', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetSignedUrlCacheForTesting()
  })

  it('uploadFotoBukti mengunggah file dengan prefix UID pengunggah ke bucket privat siap-sar-media', async () => {
    const uploadMock = jest.fn().mockResolvedValue({error: null})
    ;(getSupabaseBrowserClient as jest.Mock).mockReturnValue({
      auth: {
        getUser: jest.fn().mockResolvedValue({data: {user: {id: 'user-uuid-123'}}}),
      },
      storage: {
        from: jest.fn((bucket: string) => {
          expect(bucket).toBe(STORAGE_BUCKET)
          return {upload: uploadMock}
        }),
      },
    })

    const file = new File(['abc'], 'foto.jpg', {type: 'image/jpeg'})
    const ref = await uploadFotoBukti(file, 'ba-101')

    expect(uploadMock).toHaveBeenCalledTimes(1)
    expect(ref.startsWith(`${STORAGE_REF_PREFIX}user-uuid-123/berita-acara/ba-101/`)).toBe(true)
    expect(ref.endsWith('.jpg')).toBe(true)
  })

  it('uploadFotoBukti fallback ke Data URL tanpa memanggil upload bila user.id tidak tersedia', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {})
    const uploadMock = jest.fn()
    ;(getSupabaseBrowserClient as jest.Mock).mockReturnValue({
      auth: {
        getUser: jest.fn().mockResolvedValue({data: {user: null}}),
        getSession: jest.fn().mockResolvedValue({data: {session: null}}),
      },
      storage: {
        from: jest.fn(() => ({upload: uploadMock})),
      },
    })

    const file = new File(['abc'], 'foto.jpg', {type: 'image/jpeg'})
    const result = await uploadFotoBukti(file, 'ba-101')
    expect(result).toBe('data:image/jpeg;base64,FALLBACK_DATA')
    expect(uploadMock).not.toHaveBeenCalled()
  })

  it('uploadFotoBukti fallback ke Data URL bila upload storage gagal', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {})
    ;(getSupabaseBrowserClient as jest.Mock).mockReturnValue({
      auth: {
        getUser: jest.fn().mockResolvedValue({data: {user: {id: 'user-uuid-123'}}}),
      },
      storage: {
        from: jest.fn(() => ({
          upload: jest.fn().mockResolvedValue({
            error: {message: 'Bucket not found'},
          }),
        })),
      },
    })

    const file = new File(['abc'], 'foto.jpg', {type: 'image/jpeg'})
    const result = await uploadFotoBukti(file, 'ba-101')
    expect(result).toBe('data:image/jpeg;base64,FALLBACK_DATA')
  })

  it('setup-storage-bucket.sql menegakkan cek role + prefix auth.uid() tanpa tautologi OR authenticated', () => {
    const sqlPath = path.join(process.cwd(), 'scripts', 'setup-storage-bucket.sql')
    const sql = fs.readFileSync(sqlPath, 'utf8')
    expect(sql).not.toMatch(/or\s+auth\.role\(\)\s*=\s*'authenticated'/i)
    expect(sql).toMatch(/name\s+like\s+\(select\s+auth\.uid\(\)\)::text\s*\|\|\s*'\/%'/i)
  })

  it('resolveMediaUrls mempertahankan Base64 lama dan menghasilkan Signed URL untuk ref storage', async () => {
    const createSignedUrlsMock = jest.fn().mockResolvedValue({
      data: [
        {
          path: 'berita-acara/ba-1/foto1.jpg',
          signedUrl:
            'https://demo.supabase.co/storage/v1/object/sign/siap-sar-media/foto1.jpg?token=abc',
        },
      ],
    })
    ;(getSupabaseBrowserClient as jest.Mock).mockReturnValue({
      storage: {
        from: jest.fn(() => ({
          createSignedUrls: createSignedUrlsMock,
        })),
      },
    })

    const inputs = [
      'data:image/png;base64,LEGACY_PNG',
      `${STORAGE_REF_PREFIX}berita-acara/ba-1/foto1.jpg`,
    ]

    const firstPass = await resolveMediaUrls(inputs)
    expect(firstPass).toEqual([
      'data:image/png;base64,LEGACY_PNG',
      'https://demo.supabase.co/storage/v1/object/sign/siap-sar-media/foto1.jpg?token=abc',
    ])

    // Panggilan kedua memakai cache signed URL tanpa hit Supabase lagi
    const secondPass = await resolveMediaUrls(inputs)
    expect(secondPass).toEqual(firstPass)
    expect(createSignedUrlsMock).toHaveBeenCalledTimes(1)
  })

  it('hapusFotoStorage memanggil remove untuk objek storage dan mengabaikan Base64', async () => {
    const removeMock = jest.fn().mockResolvedValue({error: null})
    ;(getSupabaseBrowserClient as jest.Mock).mockReturnValue({
      storage: {
        from: jest.fn(() => ({
          remove: removeMock,
        })),
      },
    })

    await hapusFotoStorage('data:image/png;base64,ABC')
    expect(removeMock).not.toHaveBeenCalled()

    await hapusFotoStorage(`${STORAGE_REF_PREFIX}berita-acara/ba-1/del.jpg`)
    expect(removeMock).toHaveBeenCalledWith(['berita-acara/ba-1/del.jpg'])
  })
})
