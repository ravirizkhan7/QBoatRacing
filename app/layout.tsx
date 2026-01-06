import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { DarkModeProvider } from '@/components/dark-mode-provider'
import './globals.css'

const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: 'QBoatRacing',
  description: 'Race boats by answering quiz questions in this 1v1 multiplayer game',
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/assets/boat.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/assets/boat.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/assets/boat.png',
        type: 'image/svg+xml',
      },
    ],
    apple: '/assets/boat.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`font-sans antialiased`}>
        <DarkModeProvider>
          {children}
        </DarkModeProvider>
        <Analytics />
      </body>
    </html>
  )
}
