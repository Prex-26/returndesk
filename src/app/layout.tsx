import type { Metadata } from 'next'
import { Outfit } from 'next/font/google'
import './globals.css'

const outfit = Outfit({ variable: '--font-outfit', subsets: ['latin'], display: 'swap' })

export const metadata: Metadata = {
  title: 'ReturnDesk',
  description: 'Internal returns management for support agents',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={outfit.variable}>
      <body className="bg-paper text-ink antialiased">{children}</body>
    </html>
  )
}
