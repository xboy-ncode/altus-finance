'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/app/components/ui/button';
import { useTranslation } from 'react-i18next';

export default function MarketingLayout({ children }) {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground selection:bg-primary/30">
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl transition-transform group-hover:scale-110">
              <Image
                src="/icon-512.png"
                alt="Altus Logo"
                width={40}
                height={40}
                priority
                className="h-10 w-10 object-contain dark:invert-[0.1]"
              />
            </div>
            <span className="text-xl font-bold tracking-tight text-foreground">Altus</span>
          </Link>

          <nav className="hidden md:flex items-center gap-8">
            <Link href="/#features" className="text-sm font-medium hover:text-primary transition-colors">
              {t('marketing.features')}
            </Link>
            <Link href="/pricing" className="text-sm font-medium hover:text-primary transition-colors">
              {t('marketing.pricing')}
            </Link>
            <Link href="/#security" className="text-sm font-medium hover:text-primary transition-colors">
              Seguridad
            </Link>
          </nav>

          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm">{t('marketing.logIn')}</Button>
            </Link>
            <Link href="/register">
              <Button size="sm">{t('marketing.getStarted')}</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t bg-muted/30 py-12">
        <div className="container mx-auto flex flex-col items-center justify-between gap-6 px-4 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <Image
              src="/icon-512.png"
              alt="Altus Logo"
              width={28}
              height={28}
              className="h-7 w-7 object-contain dark:invert-[0.1]"
            />
            <span className="text-sm font-semibold tracking-tight text-foreground">Altus Finance</span>
          </div>

          <nav className="flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground">
            <Link href="/pricing" className="hover:text-foreground transition-colors">
              Planes
            </Link>
            <Link href="/privacy" className="hover:text-foreground transition-colors">
              Privacidad
            </Link>
            <Link href="/terms" className="hover:text-foreground transition-colors">
              Términos
            </Link>
            <Link href="/register" className="hover:text-foreground transition-colors">
              Crear cuenta
            </Link>
          </nav>

          <p className="text-sm text-muted-foreground">
            © 2026 Altus Finance. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
