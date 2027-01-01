import type { Metadata, Viewport } from 'next'
import { Toaster } from 'sonner'
import './globals.css'

export const metadata: Metadata = {
  title: 'ZYPLI — Smart URL Shortener',
  description: 'Shorten links. Simplify sharing.',
  robots: { index: false, follow: false },
}

export const viewport: Viewport = { themeColor: '#fafafa' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header><strong>ZYPLI</strong> <span>Shorten links. Simplify sharing.</span></header>
        {children}
        <Toaster position="bottom-center" />
      </body>
    </html>
  )
}
