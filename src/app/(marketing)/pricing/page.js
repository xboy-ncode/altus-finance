'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Check, Zap, Globe, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/app/components/ui/toast';

export default function PricingPage() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const router = useRouter();
  const [billingCycle, setBillingCycle] = useState('monthly'); // 'monthly' | 'yearly'
  const [region, setRegion] = useState('global'); // 'global' | 've'
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  const proPrice =
    region === 've'
      ? billingCycle === 'monthly'
        ? 2.99
        : 2.49
      : billingCycle === 'monthly'
      ? 5.99
      : 4.79;

  const plans = [
    {
      id: 'free',
      name: 'Free',
      description: 'Todo lo esencial para organizar tus finanzas personales día a día.',
      price: 0,
      icon: Globe,
      color: 'text-muted-foreground',
      bgColor: 'bg-muted/30',
      borderColor: 'border-white/10',
      buttonVariant: 'outline',
      features: [
        'Hasta 5 cuentas (USD / VES)',
        'Dashboard con tasas BCV y Binance P2P',
        'Transacciones y transferencias multimoneda',
        'Reportes con exportación CSV',
        'Presupuestos mensuales con alertas',
      ],
    },
    {
      id: 'pro',
      name: 'Altus Pro',
      description: 'Colaboración sin límites e inteligencia artificial sobre tus datos reales.',
      price: proPrice,
      icon: Zap,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
      borderColor: 'border-primary/40',
      buttonVariant: 'default',
      popular: true,
      features: [
        'Cuentas ilimitadas en múltiples monedas',
        'Shared Planner colaborativo ilimitado',
        'Galería privada en la nube con compresión',
        'Notas fijables y gestión de miembros',
        '100 consultas/mes al Asistente IA financiero',
      ],
    },
  ];

  const handleProAction = async () => {
    if (region === 've') {
      router.push('/settings?tab=billing');
      return;
    }

    setCheckoutLoading(true);
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cycle: billingCycle }),
      });

      if (res.status === 401) {
        router.push('/register?next=/pricing');
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (res.status === 503 && data.stripeNotConfigured) {
        toast.info('Stripe no está activo aún. Puedes gestionar tu plan desde Facturación.');
        router.push('/settings?tab=billing');
        return;
      }

      if (res.ok && data.url) {
        window.location.href = data.url;
      } else {
        toast.error(data.error || 'No se pudo iniciar el checkout');
      }
    } catch (error) {
      console.error(error);
      toast.error('Error de conexión al iniciar el pago');
    } finally {
      setCheckoutLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen py-24 px-4">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-primary/5 blur-[120px] rounded-full -z-10" />

      <div className="container mx-auto max-w-5xl">
        <div className="text-center space-y-4 mb-12">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Badge variant="outline" className="px-4 py-1.5 border-primary/20 bg-primary/5 text-primary mb-4">
              {t('marketing.pricing')}
            </Badge>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
              {t('marketing.pricingTitle')}
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto mt-4">
              {t('marketing.pricingSubtitle')}
            </p>
          </motion.div>

          {/* Region Toggle */}
          <div className="flex items-center justify-center gap-2 pt-6">
            <Button
              type="button"
              variant={region === 'global' ? 'default' : 'outline'}
              size="sm"
              className="rounded-full"
              onClick={() => setRegion('global')}
            >
              Global (USD · Tarjeta)
            </Button>
            <Button
              type="button"
              variant={region === 've' ? 'default' : 'outline'}
              size="sm"
              className="rounded-full"
              onClick={() => setRegion('ve')}
            >
              Venezuela (PPP · Binance / Pago Móvil)
            </Button>
          </div>

          {/* Billing Cycle Toggle */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15 }}
            className="flex items-center justify-center gap-4 pt-4"
          >
            <span className={`text-sm ${billingCycle === 'monthly' ? 'text-foreground font-semibold' : 'text-muted-foreground'}`}>
              {t('marketing.monthly')}
            </span>
            <button
              type="button"
              onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'yearly' : 'monthly')}
              className="relative w-14 h-7 rounded-full bg-muted border border-border p-1 transition-colors hover:bg-muted/80"
              aria-label="Cambiar ciclo de facturación"
            >
              <motion.div
                animate={{ x: billingCycle === 'monthly' ? 0 : 28 }}
                className="w-5 h-5 rounded-full bg-primary shadow-lg shadow-primary/20"
              />
            </button>
            <span className={`text-sm ${billingCycle === 'yearly' ? 'text-foreground font-semibold' : 'text-muted-foreground'}`}>
              {t('marketing.yearly')}
              <Badge variant="secondary" className="ml-2 bg-emerald-500/10 text-emerald-500 border-emerald-500/20">
                {t('marketing.save20')}
              </Badge>
            </span>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start max-w-4xl mx-auto">
          {plans.map((plan, index) => {
            const Icon = plan.icon;
            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index }}
              >
                <Card
                  className={`relative overflow-hidden ${plan.borderColor} bg-card/60 backdrop-blur-xl transition-all duration-300 hover:shadow-2xl hover:shadow-primary/5 ${
                    plan.popular ? 'md:scale-105 z-10' : ''
                  }`}
                >
                  {plan.popular && (
                    <div className="absolute top-0 right-0">
                      <div className="bg-primary text-primary-foreground text-[10px] font-bold px-3 py-1 rounded-bl-lg uppercase tracking-wider">
                        {t('marketing.mostPopular')}
                      </div>
                    </div>
                  )}

                  <CardHeader>
                    <div className={`w-12 h-12 rounded-2xl ${plan.bgColor} flex items-center justify-center mb-4`}>
                      <Icon className={`h-6 w-6 ${plan.color}`} />
                    </div>
                    <CardTitle className="text-2xl font-bold">{plan.name}</CardTitle>
                    <CardDescription className="min-h-[40px]">{plan.description}</CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-6">
                    <div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-4xl font-bold">$</span>
                        <span className="text-6xl font-black tracking-tighter">
                          {plan.price === 0 ? '0' : plan.price.toFixed(2)}
                        </span>
                        <span className="text-muted-foreground ml-1">/{t('marketing.monthly').toLowerCase()}</span>
                      </div>
                      {plan.popular && billingCycle === 'yearly' && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Facturado anualmente (${region === 've' ? '29.90' : '57.50'}/año)
                        </p>
                      )}
                    </div>

                    <div className="space-y-3 pt-4 border-t border-border/50">
                      {plan.features.map((feature, fIndex) => (
                        <div key={fIndex} className="flex items-center gap-3 text-sm">
                          <div className={`h-5 w-5 rounded-full ${plan.bgColor} flex items-center justify-center shrink-0`}>
                            <Check className={`h-3 w-3 ${plan.color}`} />
                          </div>
                          <span className="text-muted-foreground/90">{feature}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>

                  <CardFooter>
                    {plan.id === 'free' ? (
                      <Link href="/register" className="w-full">
                        <Button variant="outline" className="w-full h-12 text-base font-bold rounded-xl">
                          {t('marketing.getStarted')}
                        </Button>
                      </Link>
                    ) : (
                      <Button
                        onClick={handleProAction}
                        disabled={checkoutLoading}
                        className="w-full h-12 text-base font-bold rounded-xl bg-primary hover:bg-primary/90 gap-2"
                      >
                        {checkoutLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                        {region === 've' ? 'Reportar Pago Regional' : 'Actualizar a Pro'}
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              </motion.div>
            );
          })}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35 }}
          className="mt-16 p-6 rounded-3xl bg-muted/30 border border-border/50 backdrop-blur-sm text-center max-w-3xl mx-auto"
        >
          <p className="text-sm text-muted-foreground leading-relaxed">
            Todos los planes incluyen soporte multimoneda (USD, VES, USDT con tasas BCV y Binance P2P), aislamiento de datos mediante Row Level Security (RLS) en Supabase y exportación CSV.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
