import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Public_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const publicSans = Public_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Sistem Laporan SPJ & Kwitansi BOSP',
  description:
    'Aplikasi pelaporan SPJ dan Kwitansi Pengeluaran BOSP berbasis Master Data dengan cetak PDF A4 presisi dan sinkronisasi Firebase Firestore.',
  openGraph: {
    title: 'Sistem Laporan SPJ & Kwitansi BOSP',
    description:
      'Aplikasi pelaporan SPJ dan Kwitansi Pengeluaran BOSP berbasis Master Data dengan cetak PDF A4 presisi dan sinkronisasi Firebase Firestore.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sistem Laporan SPJ & Kwitansi BOSP',
    description:
      'Aplikasi pelaporan SPJ dan Kwitansi Pengeluaran BOSP berbasis Master Data dengan cetak PDF A4 presisi dan sinkronisasi Firebase Firestore.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} ${publicSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-[#F8FAFC] text-[#0F172A] font-sans antialiased selection:bg-blue-100 selection:text-blue-900"
      >
        {children}
      </body>
    </html>
  );
}
