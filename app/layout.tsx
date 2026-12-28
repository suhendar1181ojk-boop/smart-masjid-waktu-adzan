import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SMART MOSQUE – Masjid Nurul Hidayah',
  description:
    'Sistem manajemen masjid terintegrasi, jadwal salat Muhammadiyah, countdown azan & iqomah, keuangan multi-dana, dan digital signage Android TV.',
  openGraph: {
    title: 'SMART MOSQUE – Masjid Nurul Hidayah',
    description:
      'Sistem manajemen masjid terintegrasi, jadwal salat Muhammadiyah, countdown azan & iqomah, keuangan multi-dana, dan digital signage Android TV.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SMART MOSQUE – Masjid Nurul Hidayah',
    description:
      'Sistem manajemen masjid terintegrasi, jadwal salat Muhammadiyah, countdown azan & iqomah, keuangan multi-dana, dan digital signage Android TV.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
