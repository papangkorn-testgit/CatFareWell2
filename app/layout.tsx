import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'บอกให้น้องแมวได้ยิน',
  description: 'ส่งความรู้สึกให้น้องแมวที่จากไป',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  )
}
