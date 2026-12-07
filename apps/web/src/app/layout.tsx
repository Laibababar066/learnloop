import type { Metadata, Viewport } from 'next';
import { Fraunces, Instrument_Sans } from 'next/font/google';
import './globals.css';

export const dynamic = 'force-dynamic';

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
  axes: ['SOFT', 'WONK'],
});

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-instrument',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'LearnLoop · Student Study Network across Pakistan',
  description:
    'Verified students, searchable notes, peer tutoring and help requests across FAST, NUST, GIKI, COMSATS, LUMS and more. Find the resource you need tonight.',
  metadataBase: new URL(process.env.APP_ORIGIN ?? 'http://localhost:3000'),
  openGraph: {
    type: 'website',
    title: 'LearnLoop · Student Study Network',
    description: 'Verified notes, peer tutoring and academic help across Pakistani universities.',
    siteName: 'LearnLoop',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#FAF7F2',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${instrumentSans.variable}`}>
      <body className="bg-paper text-ink font-sans">{children}</body>
    </html>
  );
}
