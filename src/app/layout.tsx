import type { Metadata, Viewport } from 'next'
import { Backdrop } from '@/components/backdrop'
import { Nav } from '@/components/nav'
import './globals.css'

export const metadata: Metadata = { title: 'Centro de entrenamiento CTF', robots: { index: false, follow: false } }
export const viewport: Viewport = { width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <Backdrop />
        <div className="app">
          <Nav />
          <main>{children}</main>
        </div>
      </body>
    </html>
  )
}
