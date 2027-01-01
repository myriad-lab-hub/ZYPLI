import type { Metadata } from 'next'
import { Toaster } from 'sonner'
import './globals.css'

export const metadata: Metadata = {
  title: 'Linkly — Smart URL Shortener',
  description: 'Shorten links. Simplify sharing.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header><strong>Linkly</strong> <span>Shorten links. Simplify sharing.</span></header>
        {children}
        <Toaster position="bottom-center" />
      </body>
    </html>
  )
}
