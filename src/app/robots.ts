import type {MetadataRoute} from 'next'

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  process.env.NEXT_PUBLIC_URL_QRCODE ??
  'https://siap-sar.vercel.app'

/**
 * Konfigurasi robots.txt (/robots.txt):
 * Mengizinkan indeks pada halaman masuk publik (/login) dan memblokir seluruh
 * rute operasional internal & endpoint API dari perayapan mesin pencari.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/login'],
        disallow: [
          '/api/',
          '/operator/',
          '/bmn/',
          '/pimpinan/',
          '/admin/',
          '/profile/',
          '/offline',
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}
