import type { Metadata, Viewport } from 'next'
import { Montserrat, Playfair_Display } from 'next/font/google'
import { Toaster } from 'react-hot-toast'
import '@/styles/globals.css'

const montserrat = Montserrat({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
})

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'Admin Portal — Aram CCTV Solution',
    template: '%s | Admin Portal',
  },
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0D1526',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      className={`${montserrat.variable} ${playfair.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased">
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#0D1526',
              color: '#F9F9F9',
              border: '1px solid #253969',
              borderRadius: '8px',
              fontSize: '0.875rem',
              padding: '0.75rem 1rem',
            },
            success: {
              iconTheme: { primary: '#B8973E', secondary: '#0D1526' },
            },
            error: {
              iconTheme: { primary: '#ef4444', secondary: '#0D1526' },
            },
          }}
        />
      </body>
    </html>
  )
}
