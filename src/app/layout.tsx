import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Târgul Vrăjit - Comori Artizanale din Tradiția Românească',
    template: '%s | Târgul Vrăjit',
  },
  description:
    'Descoperă comoarte artizanale create manual de meșteri pricepuți din România. Produse handmade autentice: bijuterii, ceramică, textile tradiționale, lemn sculptat și multe alte creații unice.',
  keywords: [
    'produse handmade',
    'artizanat românesc',
    'creații manuale',
    'meșteșuguri tradiționale',
    'cadouri artizanale',
    'târg online',
    'produse naturale',
    'meșteri populari',
    'tradiții românești',
  ],
  authors: [{ name: 'Târgul Vrăjit' }],
  creator: 'Târgul Vrăjit',
  publisher: 'Târgul Vrăjit',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'ro_RO',
    url: '/',
    siteName: 'Târgul Vrăjit',
    title: 'Târgul Vrăjit - Comori Artizanale din Tradiția Românească',
    description:
      'Descoperă comoarte artizanale create manual de meșteri pricepuți din România.',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Târgul Vrăjit - Piață online de artizanat românesc',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Târgul Vrăjit - Comori Artizanale din Tradiția Românească',
    description:
      'Descoperă comoarte artizanale create manual de meșteri pricepuți din România.',
    images: ['/og-image.jpg'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'your-google-verification-code',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ro">
      <body>{children}</body>
    </html>
  );
}
