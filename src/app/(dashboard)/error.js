'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, HelpCircle, Home, RotateCcw } from 'lucide-react';
import { Button } from '@/app/components/ui/button';

export default function DashboardError({ error, reset }) {
  useEffect(() => {
    console.error('Dashboard error boundary:', error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-8 text-center shadow-sm space-y-6">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold tracking-tight">No se pudo cargar este módulo</h2>
          <p className="text-sm text-muted-foreground">
            Tuvimos un problema al renderizar esta sección del panel. Tus datos siguen seguros; intenta recargar o contáctanos si el error persiste.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button onClick={() => reset()} className="gap-2">
            <RotateCcw className="h-4 w-4" />
            Reintentar
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <Link href="/dashboard">
              <Home className="h-4 w-4" />
              Dashboard
            </Link>
          </Button>
          <Button asChild variant="ghost" className="gap-2">
            <Link href="/support">
              <HelpCircle className="h-4 w-4" />
              Soporte
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
