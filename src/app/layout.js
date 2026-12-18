import './globals.css';
import { Inter } from 'next/font/google';
import ClientProviders from './components/ClientProviders';

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata = {
  title: 'Altus — Tu Dashboard Financiero Personal',
  description: 'Gestiona tus finanzas personales con un dashboard intuitivo. Rastrea ingresos, gastos, ahorros y metas financieras.',
  keywords: ['finanzas', 'presupuesto', 'gastos', 'ingresos', 'dashboard financiero'],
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
