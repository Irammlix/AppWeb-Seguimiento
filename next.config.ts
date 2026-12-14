import type { NextConfig } from 'next'

const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  // Deja subir la foto de perfil (2 MB) con margen.
  experimental: { serverActions: { bodySizeLimit: '3mb' } },
  async redirects() {
    return [{ source: '/equipo', destination: '/escuadron', permanent: false }]
  },
  async headers() {
    return [{ source: '/guia.vrm', headers: [{ key: 'Cache-Control', value: 'private, max-age=86400' }] }, {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'no-referrer' },
        { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    }]
  },
}
export default config
