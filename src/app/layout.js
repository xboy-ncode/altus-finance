import './globals.css';
import { Inter } from 'next/font/google';
import ClientProviders from './components/ClientProviders';

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-inter',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://altus-finance.vercel.app';

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Altus Finance — Tu Dashboard Financiero Multimoneda',
    template: '%s | Altus Finance',
  },
  description:
    'Gestiona tus finanzas personales en USD, VES y USDT con tasas BCV y Binance P2P, presupuestos mensuales, metas compartidas y un asistente IA conectado a tus datos reales.',
  keywords: [
    'finanzas personales',
    'presupuesto',
    'multimoneda',
    'tasa BCV',
    'Binance P2P',
    'metas compartidas',
    'Altus Finance',
  ],
  openGraph: {
    type: 'website',
    locale: 'es_ES',
    url: siteUrl,
    siteName: 'Altus Finance',
    title: 'Altus Finance — Tu Dashboard Financiero Multimoneda',
    description:
      'Controla tus cuentas, presupuestos, metas compartidas y reportes CSV en USD, VES y USDT con Altus AI.',
    images: [
      {
        url: '/screenshot001.png',
        width: 1919,
        height: 993,
        alt: 'Vista previa de Altus Finance',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Altus Finance — Tu Dashboard Financiero Multimoneda',
    description:
      'Controla tus cuentas, presupuestos, metas compartidas y reportes CSV en USD, VES y USDT con Altus AI.',
    images: ['/screenshot001.png'],
  },
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }) {
  return (
    // suppressHydrationWarning aquí es clave para next-themes
    <html lang="es" className={`${inter.variable} ${inter.className}`} suppressHydrationWarning>
      <body>
        <ClientProviders>
          {children}
        </ClientProviders>
      </body>
    </html>
  );
}
