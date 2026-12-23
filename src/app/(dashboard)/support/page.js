"use client"

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Badge } from '@/app/components/ui/badge';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/app/components/ui/dialog';
import {
    LifeBuoy,
    MessageCircle,
    Mail,
    FileText,
    ExternalLink,
    Search,
    ChevronRight,
    HelpCircle,
    BookOpen,
    ShieldCheck
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';

const SUPPORT_GUIDES = {
    gettingStarted: {
        articles: [
            {
                title: '1. Crea tus cuentas iniciales (USD y VES)',
                body: 'Ve a Cuentas y agrega tus carteras en Dólares o Bolívares con su saldo actual. El Dashboard sumará todo automáticamente usando la tasa BCV y Binance P2P.',
            },
            {
                title: '2. Registra ingresos, gastos y transferencias',
                body: 'En Transacciones puedes registrar movimientos diarios o transferencias entre cuentas de distinta moneda especificando el monto enviado y recibido.',
            },
            {
                title: '3. Personaliza moneda, idioma y categorías',
                body: 'En Configuración puedes cambiar el idioma (ES/EN), moneda preferida, tema visual y crear categorías personalizadas para organizar tus gastos.',
            },
        ],
    },
    security: {
        articles: [
            {
                title: 'Aislamiento por usuario (Row Level Security)',
                body: 'Todas tus cuentas, transacciones, presupuestos y metas están protegidas mediante políticas RLS en PostgreSQL y validación de sesión en cada operación del servidor.',
            },
            {
                title: 'Acceso sin contraseñas expuestas',
                body: 'Inicias sesión con Google OAuth o enlaces mágicos por correo gestionados por Supabase Auth con flujo PKCE.',
            },
            {
                title: 'Privacidad en Shared Planner',
                body: 'Las metas compartidas solo muestran información y archivos de galería a miembros activos aprobados por el creador mediante URLs firmadas temporales.',
            },
        ],
    },
    features: {
        articles: [
            {
                title: 'Presupuestos Mensuales y Alertas',
                body: 'Desde Presupuestos fija un límite mensual por categoría de gasto y un porcentaje de alerta (ej. 80%) para anticiparte antes de exceder tu meta.',
            },
            {
                title: 'Shared Planner y Desglose de Gastos',
                body: 'Crea planes compartidos, invita amigos por código o enlace directo, publica notas fijadas, sube fotos comprimidas y registra aportes desde tus cuentas.',
            },
            {
                title: 'Reportes y Exportación CSV',
                body: 'Analiza ingresos, gastos y tendencias filtrando por semana, mes, trimestre o año con conversión a USD, y descarga el CSV con un clic.',
            },
        ],
    },
};

export default function SupportPage() {
    const { t } = useTranslation();
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState('');
    const [activeGuideId, setActiveGuideId] = useState(null);

    const categories = useMemo(() => [
        {
            id: 'gettingStarted',
            title: t('support.categories.gettingStarted'),
            icon: BookOpen,
            description: t('support.categories.gettingStartedDesc'),
            color: 'text-blue-500',
            bg: 'bg-blue-500/10'
        },
        {
            id: 'security',
            title: t('support.categories.security'),
            icon: ShieldCheck,
            description: t('support.categories.securityDesc'),
            color: 'text-emerald-500',
            bg: 'bg-emerald-500/10'
        },
        {
            id: 'features',
            title: t('support.categories.features'),
            icon: HelpCircle,
            description: t('support.categories.featuresDesc'),
            color: 'text-amber-500',
            bg: 'bg-amber-500/10'
        }
    ], [t]);

    const normalizedQuery = searchQuery.trim().toLowerCase();

    const filteredFaqs = useMemo(() => {
        const faqsRaw = t('support.faqs', { returnObjects: true });
        const faqs = Array.isArray(faqsRaw) ? faqsRaw : [];
        if (!normalizedQuery) return faqs;
        return faqs.filter(
            (faq) =>
                faq.q?.toLowerCase().includes(normalizedQuery) ||
                faq.a?.toLowerCase().includes(normalizedQuery)
        );
    }, [t, normalizedQuery]);

    const filteredCategories = useMemo(() => {
        if (!normalizedQuery) return categories;
        return categories.filter((cat) => {
            const matchesCard =
                cat.title.toLowerCase().includes(normalizedQuery) ||
                cat.description.toLowerCase().includes(normalizedQuery);
            const matchesArticle = SUPPORT_GUIDES[cat.id].articles.some(
                (a) =>
                    a.title.toLowerCase().includes(normalizedQuery) ||
                    a.body.toLowerCase().includes(normalizedQuery)
            );
            return matchesCard || matchesArticle;
        });
    }, [categories, normalizedQuery]);

    const activeGuide = activeGuideId === 'all'
        ? {
            title: t('support.docs'),
            description: t('support.docsDesc'),
            articles: Object.values(SUPPORT_GUIDES).flatMap((g) => g.articles),
          }
        : activeGuideId
        ? {
            title: categories.find((c) => c.id === activeGuideId)?.title || '',
            description: categories.find((c) => c.id === activeGuideId)?.description || '',
            articles: SUPPORT_GUIDES[activeGuideId]?.articles || [],
          }
        : null;

    return (
        <div className="p-6 max-w-5xl mx-auto space-y-8 pb-20">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-primary/80 to-primary rounded-xl flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/20">
                        <LifeBuoy className="h-6 w-6" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">{t('support.title')}</h1>
                        <p className="text-sm text-muted-foreground">{t('support.subtitle')}</p>
                    </div>
                </div>
            </div>

            {/* Search Bar */}
            <Card className="border-none shadow-md bg-gradient-to-r from-primary/5 via-transparent to-primary/5">
                <CardContent className="p-8">
                    <div className="max-w-2xl mx-auto text-center space-y-4">
                        <h2 className="text-2xl font-bold">{t('support.searchTitle')}</h2>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                            <Input
                                className="pl-10 h-12 text-lg shadow-sm border-primary/20 focus-visible:ring-primary"
                                placeholder={t('support.searchPlaceholder')}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Help Categories */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {filteredCategories.map((cat, i) => (
                    <motion.div
                        key={cat.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.08 }}
                    >
                        <Card
                            onClick={() => setActiveGuideId(cat.id)}
                            className="hover:shadow-md transition-all cursor-pointer group border-border/50 h-full"
                        >
                            <CardContent className="p-6 space-y-4 flex flex-col h-full">
                                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${cat.bg}`}>
                                    <cat.icon className={`h-6 w-6 ${cat.color}`} />
                                </div>
                                <div className="flex-1">
                                    <h3 className="font-bold text-lg group-hover:text-primary transition-colors">{cat.title}</h3>
                                    <p className="text-sm text-muted-foreground line-clamp-2">{cat.description}</p>
                                </div>
                                <Button variant="ghost" className="w-full justify-between p-0 hover:bg-transparent text-primary">
                                    {t('support.viewArticles')} <ChevronRight className="h-4 w-4" />
                                </Button>
                            </CardContent>
                        </Card>
                    </motion.div>
                ))}
            </div>

            {/* FAQ Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-4">
                <div className="lg:col-span-2 space-y-6">
                    <div className="flex items-center justify-between">
                        <h3 className="text-xl font-bold flex items-center gap-2">
                            <HelpCircle className="h-5 w-5 text-primary" />
                            {t('support.faqTitle')}
                        </h3>
                        {normalizedQuery && (
                            <Badge variant="secondary">{filteredFaqs.length} resultados</Badge>
                        )}
                    </div>
                    {filteredFaqs.length === 0 ? (
                        <Card className="border-dashed">
                            <CardContent className="p-8 text-center text-muted-foreground space-y-2">
                                <p className="font-medium">No encontramos respuestas para &ldquo;{searchQuery}&rdquo;.</p>
                                <p className="text-sm">Prueba con otro término o envíanos un mensaje directo.</p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="space-y-4">
                            {filteredFaqs.map((faq, i) => (
                                <Card key={i} className="border-border/50">
                                    <CardHeader className="p-4 pb-2">
                                        <CardTitle className="text-base font-semibold">{faq.q}</CardTitle>
                                    </CardHeader>
                                    <CardContent className="p-4 pt-0">
                                        <p className="text-sm text-muted-foreground">{faq.a}</p>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </div>

                <div className="space-y-6">
                    <h3 className="text-xl font-bold">{t('support.contactUs')}</h3>
                    <div className="grid gap-4">
                        <Card className="bg-primary text-primary-foreground border-none shadow-lg shadow-primary/20 overflow-hidden relative group">
                            <div className="absolute inset-0 bg-white/10 translate-x-full group-hover:translate-x-0 transition-transform duration-500" />
                            <CardContent className="p-6 relative z-10">
                                <div className="flex items-center gap-3 mb-4">
                                    <MessageCircle className="h-6 w-6" />
                                    <h4 className="font-bold">{t('support.liveChat')}</h4>
                                </div>
                                <p className="text-sm text-primary-foreground/80 mb-4">{t('support.liveChatDesc')}</p>
                                <Button
                                    variant="secondary"
                                    className="w-full font-bold"
                                    onClick={() => router.push('/assistant')}
                                >
                                    {t('support.startChat')}
                                </Button>
                            </CardContent>
                        </Card>

                        <Card className="border-border/50">
                            <CardContent className="p-6">
                                <div className="flex items-center gap-3 mb-2 text-primary">
                                    <Mail className="h-5 w-5" />
                                    <h4 className="font-bold text-foreground">{t('support.emailSupport')}</h4>
                                </div>
                                <p className="text-sm text-muted-foreground mb-4">support@altus.io</p>
                                <Button variant="outline" className="w-full" asChild>
                                    <a href="mailto:support@altus.io?subject=Soporte%20Altus%20Finance">
                                        {t('support.sendEmail')}
                                    </a>
                                </Button>
                            </CardContent>
                        </Card>

                        <Card className="border-border/50">
                            <CardContent className="p-6">
                                <div className="flex items-center gap-3 mb-2 text-primary">
                                    <FileText className="h-5 w-5" />
                                    <h4 className="font-bold text-foreground">{t('support.docs')}</h4>
                                </div>
                                <p className="text-sm text-muted-foreground mb-4">{t('support.docsDesc')}</p>
                                <div className="flex flex-col gap-2">
                                    <Button variant="outline" className="w-full gap-2" onClick={() => setActiveGuideId('all')}>
                                        {t('support.visitDocs')} <ExternalLink className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="sm" className="w-full text-xs text-muted-foreground" asChild>
                                        <Link href="/feedback">Reportar problema en Feedback</Link>
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            {/* Guides Dialog */}
            <Dialog open={!!activeGuide} onOpenChange={(open) => { if (!open) setActiveGuideId(null); }}>
                <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{activeGuide?.title}</DialogTitle>
                        <DialogDescription>{activeGuide?.description}</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 pt-2">
                        {activeGuide?.articles.map((article, idx) => (
                            <div key={idx} className="p-4 rounded-xl border bg-muted/20 space-y-1.5">
                                <h4 className="font-semibold text-sm">{article.title}</h4>
                                <p className="text-sm text-muted-foreground leading-relaxed">{article.body}</p>
                            </div>
                        ))}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
