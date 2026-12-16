import type {MetadataRoute} from 'next'

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  process.env.NEXT_PUBLIC_URL_QRCODE ??
  'https://siap-sar.vercel.app'

/**
 * Peta situs XML (/sitemap.xml) untuk halaman masuk publik Dashboard SIAP SAR.
 * Rute internal berbasis sesi sengaja tidak dicantumkan demi keamanan instansi.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  return [
    {
      url: `${siteUrl}/login`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 1.0,
    },
  ]
}
