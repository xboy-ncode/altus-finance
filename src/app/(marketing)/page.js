import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Download,
  Globe,
  Lock,
  PieChart,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';

export const metadata = {
  title: 'Altus Finance — Tu Dashboard Financiero Multimoneda',
  description:
    'Organiza tus finanzas en USD, VES y USDT con tasas BCV y Binance P2P, metas compartidas, presupuestos con alertas y un asistente IA conectado a tus datos reales.',
};

const FEATURES = [
  {
    icon: Globe,
    index: '01',
    title: 'Multimoneda Real (USD / VES / USDT)',
    desc: 'Tasas de referencia BCV y Binance P2P para consolidar cuentas, ingresos y gastos en una sola vista clara.',
  },
  {
    icon: Users,
    index: '02',
    title: 'Shared Planner Colaborativo',
    desc: 'Metas grupales y de pareja con aportes, gastos compartidos, notas fijadas y galería privada de comprobantes.',
  },
  {
    icon: PieChart,
    index: '03',
    title: 'Presupuestos y Reportes CSV',
    desc: 'Límites mensuales por categoría con alertas de consumo, tendencias y exportación real en formato CSV.',
  },
  {
    icon: Sparkles,
    index: '04',
    title: 'Altus AI sobre tus Datos',
    desc: 'Asistente financiero conectado a tu balance, presupuestos y transacciones reales para ayudarte a decidir mejor.',
  },
];

const SECURITY_PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Supabase Auth + Row-Level Security',
    desc: 'Cada consulta se aísla por usuario directamente en PostgreSQL mediante políticas RLS verificadas. Nunca pedimos tus claves bancarias.',
  },
  {
    icon: Lock,
    title: 'Storage privado con URLs firmadas',
    desc: 'Los comprobantes e imágenes del Shared Planner se comprimen en tu navegador y se sirven únicamente con enlaces temporales firmados.',
  },
  {
    icon: Download,
    title: 'Tus datos siempre tuyos',
    desc: 'Sin ataduras: exporta tus reportes financieros en CSV cuando lo necesites y administra tu cuenta y categorías con total control.',
  },
];

export default function LandingPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground selection:bg-primary/30">
      {/* Decorative background layers (pure CSS, zero JS) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
        <div className="absolute -top-[10%] -left-[10%] h-[50%] w-[60%] rounded-full bg-primary/20 opacity-60 blur-[120px]" />
        <div className="absolute top-[20%] -right-[10%] h-[50%] w-[50%] rounded-full bg-emerald-500/15 opacity-50 blur-[100px]" />
        <div className="absolute bottom-[-10%] left-[10%] h-[40%] w-[70%] rounded-full bg-primary/10 blur-[90px]" />
      </div>

      <div className="relative z-10">
        {/* Hero Section */}
        <section className="relative flex flex-col items-center justify-center px-4 pt-20 pb-16 text-center md:pt-28 md:pb-24">
          <div className="max-w-4xl space-y-6">
            <Badge
              variant="outline"
              className="border-primary/25 bg-primary/5 px-4 py-1.5 text-primary"
            >
              Finanzas personales y colaborativas multimoneda
            </Badge>

            <h1 className="text-4xl font-extrabold tracking-tight leading-[1.1] sm:text-6xl lg:text-7xl">
              Controla tu dinero en{' '}
              <span className="bg-gradient-to-r from-primary via-emerald-400 to-primary bg-clip-text text-transparent">
                USD, VES y USDT
              </span>
            </h1>

            <p className="mx-auto max-w-2xl text-lg leading-relaxed text-muted-foreground md:text-xl">
              Centraliza tus cuentas, presupuestos mensuales, metas compartidas y reportes CSV con
              tasas BCV y Binance P2P en un solo panel diseñado para la claridad.
            </p>

            <div className="flex flex-col items-center justify-center gap-4 pt-4 sm:flex-row">
              <Button asChild size="lg" className="h-13 rounded-full px-8 text-base group">
                <Link href="/register">
                  Empezar Gratis
                  <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="h-13 rounded-full bg-background/60 px-8 text-base backdrop-blur-sm"
              >
                <Link href="/pricing">Ver Planes</Link>
              </Button>
            </div>
          </div>

          {/* Dashboard Preview */}
          <div className="relative mx-auto mt-16 w-full max-w-6xl px-2 sm:px-4">
            <div className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card/60 shadow-2xl backdrop-blur-xl transition-all duration-500 hover:border-primary/40 hover:shadow-primary/20">
              <div className="flex h-9 items-center gap-2 border-b border-border/50 bg-muted/40 px-4">
                <div className="flex gap-1.5">
                  <div className="h-3 w-3 rounded-full bg-rose-500/60" />
                  <div className="h-3 w-3 rounded-full bg-amber-500/60" />
                  <div className="h-3 w-3 rounded-full bg-emerald-500/60" />
                </div>
                <span className="ml-4 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                  Altus Finance Dashboard
                </span>
              </div>

              <div className="relative bg-muted/10">
                <Image
                  src="/screenshot001.png"
                  alt="Vista previa del dashboard de Altus Finance"
                  width={1919}
                  height={993}
                  priority
                  sizes="(max-width: 1200px) 100vw, 1152px"
                  className="block h-auto w-full"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="relative z-10 px-4 py-24 md:py-32">
          <div className="container mx-auto max-w-6xl">
            <div className="mb-16 space-y-4 text-center">
              <h2 className="text-3xl font-bold tracking-tight md:text-5xl">
                Por qué elegir Altus
              </h2>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                Herramientas pensadas para manejar distintas monedas y objetivos reales sin
                depender de hojas de cálculo interminables.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.index}
                    className="group relative overflow-hidden rounded-3xl border border-border/60 bg-card/40 p-7 backdrop-blur-md transition-all duration-300 hover:border-primary/50 hover:bg-card/70"
                  >
                    <span className="pointer-events-none absolute -right-3 -bottom-4 text-8xl font-black text-foreground/[0.03] transition-colors group-hover:text-primary/10">
                      {feature.index}
                    </span>

                    <div className="relative mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110">
                      <Icon className="h-6 w-6" />
                    </div>

                    <h3 className="mb-3 text-xl font-bold tracking-tight transition-colors group-hover:text-primary">
                      {feature.title}
                    </h3>
                    <p className="relative z-10 text-sm leading-relaxed text-muted-foreground">
                      {feature.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Security & Trust Section */}
        <section id="security" className="relative z-10 border-t border-border/40 bg-muted/20 px-4 py-24">
          <div className="container mx-auto max-w-6xl">
            <div className="mb-14 space-y-3 text-center">
              <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-500">
                Privacidad por diseño
              </Badge>
              <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
                Seguridad transparente en cada capa
              </h2>
              <p className="mx-auto max-w-2xl text-muted-foreground">
                Sin promesas vacías: así es como protegemos realmente tus registros y archivos dentro de Altus Finance.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {SECURITY_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="rounded-2xl border border-border/60 bg-card/60 p-7 space-y-4"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-semibold tracking-tight">{pillar.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{pillar.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="relative px-4 py-24 md:py-32">
          <div className="container relative mx-auto max-w-5xl overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 px-8 py-20 text-center text-white shadow-2xl">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.18),transparent_55%)]" />
            <div className="pointer-events-none absolute top-0 left-0 h-20 w-20 rounded-tl-[2.5rem] border-t-2 border-l-2 border-white/20" />
            <div className="pointer-events-none absolute right-0 bottom-0 h-20 w-20 rounded-br-[2.5rem] border-r-2 border-b-2 border-white/20" />

            <div className="relative z-10 mx-auto max-w-3xl space-y-8">
              <h2 className="text-4xl font-black tracking-tight leading-tight md:text-6xl">
                Empieza hoy sin tarjeta de crédito
              </h2>
              <p className="text-lg leading-relaxed text-emerald-50/90 md:text-xl">
                Crea tu cuenta gratuita en segundos, configura tus cuentas en USD, VES o USDT y
                descubre cuánto puedes ahorrar con información real.
              </p>

              <div className="flex flex-col items-center justify-center gap-4 pt-2 sm:flex-row">
                <Button
                  asChild
                  size="lg"
                  variant="secondary"
                  className="h-14 rounded-2xl bg-white px-10 text-lg font-bold text-emerald-700 shadow-lg hover:bg-emerald-50"
                >
                  <Link href="/register">
                    Crear cuenta gratis
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-14 rounded-2xl border-white/40 bg-white/10 px-10 text-lg font-semibold text-white hover:bg-white/20 hover:text-white"
                >
                  <Link href="/pricing">Ver Planes</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
