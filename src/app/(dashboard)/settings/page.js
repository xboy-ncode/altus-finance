"use client"

import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/app/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/app/components/ui/card';
import { Input } from '@/app/components/ui/input';
import {
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
} from '@/app/components/ui/select';
import { Badge } from '@/app/components/ui/badge';
import { Label } from '@/app/components/ui/label';
import { Switch } from '@/app/components/ui/switch';
import {
    Plus,
    Edit,
    Trash2,
    Moon,
    Sun,
    Monitor,
    Check,
    ShoppingCart,
    Car,
    Home,
    Lightbulb,
    Pill,
    Coffee,
    DollarSign,
    CreditCard,
    Landmark,
    BookOpen,
    Tag,
    Heart,
    Star,
    MoreHorizontal,
    ShoppingBag,
    Palette,
    Settings,
    Globe,
    User,
    Loader2,
    LayoutGrid,
} from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/app/components/ui/dropdown-menu";
import { useTheme } from 'next-themes';
import { useSettings, THEME_PRESETS } from '@/app/components/contexts/SettingsContext';
import { useToast } from '@/app/components/ui/toast';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import PageLoader from '@/app/components/ui/page-loader';
import { getProfile, updateProfile } from '@/lib/actions/profile';
import {
    listCategories,
    createCategory,
    updateCategory,
    deleteCategory,
} from '@/lib/actions/categories';
import { getBillingSummary, submitRegionalPaymentRequest } from '@/lib/actions/billing';
import { Progress } from '@/app/components/ui/progress';

// ─── Icon Map ──────────────────────────────────────
const ICON_MAP = {
    'shopping-cart': { icon: ShoppingCart, label: 'Carrito' },
    'car': { icon: Car, label: 'Coche' },
    'home': { icon: Home, label: 'Casa' },
    'bulb': { icon: Lightbulb, label: 'Bombilla' },
    'medicine-box': { icon: Pill, label: 'Medicina' },
    'coffee': { icon: Coffee, label: 'Café' },
    'dollar': { icon: DollarSign, label: 'Dinero' },
    'credit-card': { icon: CreditCard, label: 'Tarjeta' },
    'bank': { icon: Landmark, label: 'Banco' },
    'book': { icon: BookOpen, label: 'Libro' },
    'tag': { icon: Tag, label: 'Etiqueta' },
    'heart': { icon: Heart, label: 'Corazón' },
    'star': { icon: Star, label: 'Estrella' },
    'ellipsis': { icon: MoreHorizontal, label: 'Otros' },
    'shopping': { icon: ShoppingBag, label: 'Compras' },
    'play-circle': { icon: Star, label: 'Entretenimiento' },
    'LayoutGrid': { icon: LayoutGrid, label: 'General' },
    'Coffee': { icon: Coffee, label: 'Café / Comida' },
    'Car': { icon: Car, label: 'Transporte' },
    'Home': { icon: Home, label: 'Vivienda' },
    'Pill': { icon: Pill, label: 'Salud' },
    'DollarSign': { icon: DollarSign, label: 'Salario' },
};

function getCategoryIcon(iconName) {
    if (!iconName) return Tag;
    const entry = ICON_MAP[iconName] || ICON_MAP[iconName.toLowerCase()];
    return entry ? entry.icon : Tag;
}

const VALID_TABS = ['general', 'profile', 'billing', 'themes', 'categories'];

export default function SettingsPage() {
    const { theme, setTheme } = useTheme();
    const {
        settings,
        updateSetting,
        lastSaved,
    } = useSettings();
    const { toast } = useToast();
    const toastRef = useRef(toast);
    toastRef.current = toast;
    const { t } = useTranslation();

    const [activeTab, setActiveTab] = useState('general');
    const [showSavedIndicator, setShowSavedIndicator] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [mounted, setMounted] = useState(false);

    // Profile state
    const [profileForm, setProfileForm] = useState({
        fullName: '',
        email: '',
        avatarUrl: '',
    });
    const [isSavingProfile, setIsSavingProfile] = useState(false);

    // Categories state
    const [categories, setCategories] = useState([]);
    const [newCategory, setNewCategory] = useState({
        name: '',
        type: 'expense',
        color: '#10b981',
        icon: 'tag',
    });
    const [editingCategory, setEditingCategory] = useState(null);
    const [isSavingCategory, setIsSavingCategory] = useState(false);

    // Billing state
    const [billing, setBilling] = useState(null);
    const [billingCycle, setBillingCycle] = useState('monthly');
    const [paymentMethod, setPaymentMethod] = useState('pago_movil');
    const [referenceCode, setReferenceCode] = useState('');
    const [payerInfo, setPayerInfo] = useState('');
    const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
    const [isLaunchingStripe, setIsLaunchingStripe] = useState(false);

    useEffect(() => {
        setMounted(true);
        const params = new URLSearchParams(window.location.search);
        const tabParam = params.get('tab');
        if (tabParam && VALID_TABS.includes(tabParam)) {
            setActiveTab(tabParam);
        }
        if (params.get('checkout') === 'success') {
            toastRef.current.success('¡Suscripción procesada! Tu plan se actualizará en segundos.');
        }

        const loadSettingsData = async () => {
            try {
                const [prof, cats, billingData] = await Promise.all([
                    getProfile().catch(() => null),
                    listCategories().catch(() => []),
                    getBillingSummary().catch(() => null),
                ]);
                if (prof) {
                    setProfileForm({
                        fullName: prof.fullName || '',
                        email: prof.email || '',
                        avatarUrl: prof.avatarUrl || '',
                    });
                }
                setCategories(cats || []);
                setBilling(billingData);
            } catch (error) {
                console.error('Error loading settings data:', error);
            } finally {
                setIsLoading(false);
            }
        };
        loadSettingsData();
    }, []);

    const currencies = [
        { code: 'USD', symbol: '$', name: 'Dólar estadounidense' },
        { code: 'VES', symbol: 'Bs', name: 'Bolívar venezolano' },
        { code: 'EUR', symbol: '€', name: 'Euro' },
        { code: 'MXN', symbol: '$', name: 'Peso mexicano' },
    ];

    const languages = [
        { code: 'es', name: 'Español' },
        { code: 'en', name: 'English' },
    ];

    const dateFormats = [
        { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
        { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
    ];

    // Show "saved" indicator when lastSaved updates
    useEffect(() => {
        if (lastSaved) {
            setShowSavedIndicator(true);
            const timer = setTimeout(() => setShowSavedIndicator(false), 2000);
            return () => clearTimeout(timer);
        }
    }, [lastSaved]);

    const handleCurrencyChange = async (newCurrency) => {
        updateSetting('currency', newCurrency);
        try {
            await updateProfile({ currency: newCurrency });
        } catch (error) {
            console.error('Error syncing currency to profile:', error);
        }
    };

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        if (!profileForm.fullName.trim()) {
            toast.error('El nombre completo es obligatorio');
            return;
        }
        setIsSavingProfile(true);
        try {
            const res = await updateProfile({
                fullName: profileForm.fullName.trim(),
                avatarUrl: profileForm.avatarUrl.trim() || null,
            });
            if (res?.success) {
                toast.success('Perfil actualizado');
            } else {
                toast.error(res?.error || 'No se pudo actualizar el perfil');
            }
        } catch (error) {
            console.error(error);
            toast.error('Error al actualizar el perfil');
        } finally {
            setIsSavingProfile(false);
        }
    };

    const handleAddCategory = async () => {
        if (!newCategory.name.trim()) {
            toast.error('Ingresa un nombre para la categoría');
            return;
        }
        setIsSavingCategory(true);
        try {
            const res = await createCategory({
                name: newCategory.name.trim(),
                type: newCategory.type,
                color: newCategory.color,
                icon: newCategory.icon,
            });
            if (res.success && res.category) {
                setCategories((prev) => [...prev, res.category]);
                setNewCategory({ name: '', type: 'expense', color: '#10b981', icon: 'tag' });
                toast.success('Categoría creada');
            } else {
                toast.error(res.error || 'No se pudo crear la categoría');
            }
        } catch (error) {
            console.error(error);
            toast.error('Error al crear la categoría');
        } finally {
            setIsSavingCategory(false);
        }
    };

    const handleDeleteCategory = async (categoryId) => {
        setIsSavingCategory(true);
        try {
            const res = await deleteCategory(categoryId);
            if (res.success) {
                setCategories((prev) => prev.filter((c) => c.id !== categoryId));
                toast.success('Categoría eliminada');
            } else {
                toast.error(res.error || 'No se pudo eliminar la categoría');
            }
        } catch (error) {
            console.error(error);
            toast.error('Error al eliminar la categoría');
        } finally {
            setIsSavingCategory(false);
        }
    };

    const handleUpdateCategory = async () => {
        if (!editingCategory || !editingCategory.name.trim()) {
            toast.error('El nombre de la categoría es obligatorio');
            return;
        }
        setIsSavingCategory(true);
        try {
            const res = await updateCategory(editingCategory.id, {
                name: editingCategory.name.trim(),
                type: editingCategory.type || 'expense',
                color: editingCategory.color || '#10b981',
                icon: editingCategory.icon || 'tag',
            });
            if (res.success && res.category) {
                setCategories((prev) =>
                    prev.map((c) => (c.id === editingCategory.id ? res.category : c))
                );
                setEditingCategory(null);
                toast.success('Categoría actualizada');
            } else {
                toast.error(res.error || 'No se pudo actualizar la categoría');
            }
        } catch (error) {
            console.error(error);
            toast.error('Error al actualizar la categoría');
        } finally {
            setIsSavingCategory(false);
        }
    };

    const handleStripeCheckout = async (cycle = 'monthly') => {
        setIsLaunchingStripe(true);
        try {
            const res = await fetch('/api/billing/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ cycle }),
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok && data.url) {
                window.location.href = data.url;
            } else {
                toast.error(data.error || 'No se pudo iniciar Stripe Checkout');
            }
        } catch (error) {
            console.error(error);
            toast.error('Error de conexión con Stripe');
        } finally {
            setIsLaunchingStripe(false);
        }
    };

    const handleStripePortal = async () => {
        setIsLaunchingStripe(true);
        try {
            const res = await fetch('/api/billing/portal', { method: 'POST' });
            const data = await res.json().catch(() => ({}));
            if (res.ok && data.url) {
                window.location.href = data.url;
            } else {
                toast.error(data.error || 'No se pudo abrir el portal de Stripe');
            }
        } catch (error) {
            console.error(error);
            toast.error('Error de conexión con Stripe');
        } finally {
            setIsLaunchingStripe(false);
        }
    };

    const handleSubmitPaymentRequest = async (e) => {
        e.preventDefault();
        if (!referenceCode.trim() || !payerInfo.trim()) {
            toast.error('Completa la referencia y tus datos de pago.');
            return;
        }
        setIsSubmittingPayment(true);
        const res = await submitRegionalPaymentRequest({
            method: paymentMethod,
            billingCycle,
            referenceCode: referenceCode.trim(),
            payerInfo: payerInfo.trim(),
        });
        setIsSubmittingPayment(false);

        if (res.success) {
            toast.success('Pago reportado. Lo revisaremos para activar tu plan Pro.');
            setReferenceCode('');
            setPayerInfo('');
            const updated = await getBillingSummary().catch(() => null);
            if (updated) setBilling(updated);
        } else {
            toast.error(res.error || 'No se pudo reportar el pago');
        }
    };

if (!mounted) return null;

    const tabs = [
        { id: 'general', label: t('settings.tabGeneral'), icon: Settings },
        { id: 'profile', label: 'Perfil', icon: User },
        { id: 'billing', label: 'Facturación', icon: CreditCard },
        { id: 'themes', label: t('settings.tabThemes'), icon: Palette },
        { id: 'categories', label: t('settings.tabCategories'), icon: Tag },
    ];

    return (
        <PageLoader loading={isLoading} message={t('common.loading')}>
            <div className="p-6 max-w-5xl mx-auto space-y-6 pb-20">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-gradient-to-br from-primary/80 to-primary rounded-xl flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/20">
                            <Settings className="h-6 w-6" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight">{t('settings.title')}</h1>
                            <p className="text-sm text-muted-foreground">{t('settings.subtitle')}</p>
                        </div>
                    </div>

                    {/* Auto-save indicator */}
                    <AnimatePresence>
                        {showSavedIndicator && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-lg"
                            >
                                <Check className="h-4 w-4" />
                                <span>{t('common.savedAuto')}</span>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                <Card className="shadow-sm">
                    <CardContent className="pt-6">
                        {/* Tab Navigation */}
                        <div className="flex gap-1 mb-6 border-b pb-3 overflow-x-auto hide-scrollbar">
                            {tabs.map(tab => {
                                const Icon = tab.icon;
                                return (
                                    <Button
                                        key={tab.id}
                                        variant={activeTab === tab.id ? 'default' : 'ghost'}
                                        onClick={() => setActiveTab(tab.id)}
                                        className="gap-2"
                                    >
                                        <Icon className="h-4 w-4" />
                                        {tab.label}
                                    </Button>
                                );
                            })}
                        </div>

                        {/* ─── General Tab ──────────────────────────── */}
                        {activeTab === 'general' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {/* Language */}
                                <div className="space-y-2">
                                    <Label className="flex items-center gap-2">
                                        <Globe className="h-4 w-4 text-muted-foreground" />
                                        {t('settings.language')}
                                    </Label>
                                    <Select value={settings.language} onValueChange={v => updateSetting('language', v)}>
                                        <SelectTrigger><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            {languages.map(l => <SelectItem key={l.code} value={l.code}>{l.name}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Currency */}
                                <div className="space-y-2">
                                    <Label className="flex items-center gap-2">
                                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                                        {t('settings.currency')}
                                    </Label>
                                    <Select value={settings.currency} onValueChange={handleCurrencyChange}>
                                        <SelectTrigger><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            {currencies.map(c => (
                                                <SelectItem key={c.code} value={c.code}>{`${c.symbol} - ${c.code} (${c.name})`}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Theme (light/dark) */}
                                <div className="space-y-2">
                                    <Label className="flex items-center gap-2">
                                        {theme === 'dark' ? <Moon className="h-4 w-4 text-muted-foreground" /> : <Sun className="h-4 w-4 text-muted-foreground" />}
                                        {t('settings.mode')}
                                    </Label>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="outline" className="w-full justify-between">
                                                <span>{theme === 'dark' ? t('settings.modeDark') : theme === 'light' ? t('settings.modeLight') : t('settings.modeSystem')}</span>
                                                <Sun className="h-4 w-4 dark:hidden" />
                                                <Moon className="h-4 w-4 hidden dark:block" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem onClick={() => setTheme("light")} className="gap-2"><Sun className="h-4 w-4" /> {t('settings.modeLight')}</DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => setTheme("dark")} className="gap-2"><Moon className="h-4 w-4" /> {t('settings.modeDark')}</DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => setTheme("system")} className="gap-2"><Monitor className="h-4 w-4" /> {t('settings.modeSystem')}</DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>

                                {/* Date Format */}
                                <div className="space-y-2">
                                    <Label>{t('settings.dateFormat')}</Label>
                                    <Select value={settings.dateFormat} onValueChange={v => updateSetting('dateFormat', v)}>
                                        <SelectTrigger><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            {dateFormats.map(f => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Show Cents */}
                                <div className="flex items-center justify-between space-x-4 pt-6">
                                    <Label htmlFor="showCents">{t('settings.showCents')}</Label>
                                    <Switch
                                        id="showCents"
                                        checked={settings.showCents}
                                        onCheckedChange={v => updateSetting('showCents', v)}
                                    />
                                </div>
                            </div>
                        )}

                        {/* ─── Profile Tab ──────────────────────────── */}
                        {activeTab === 'profile' && (
                            <form onSubmit={handleSaveProfile} className="max-w-xl space-y-6">
                                <div className="flex items-center gap-4">
                                    <div className="w-16 h-16 rounded-2xl bg-primary/10 overflow-hidden flex items-center justify-center border border-border">
                                        {profileForm.avatarUrl ? (
                                            /* eslint-disable-next-line @next/next/no-img-element */
                                            <img src={profileForm.avatarUrl} alt={profileForm.fullName || 'Avatar'} loading="lazy" className="w-full h-full object-cover" />
                                        ) : (
                                            <User className="h-8 w-8 text-primary" />
                                        )}
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-semibold">Mi Perfil</h3>
                                        <p className="text-sm text-muted-foreground">Información asociada a tu cuenta de Altus Finance.</p>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="profile-email">Correo electrónico</Label>
                                    <Input id="profile-email" value={profileForm.email} disabled className="bg-muted/50" />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="profile-name">Nombre completo</Label>
                                    <Input
                                        id="profile-name"
                                        value={profileForm.fullName}
                                        onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                                        placeholder="Tu nombre"
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="profile-avatar">URL de Avatar (Opcional)</Label>
                                    <Input
                                        id="profile-avatar"
                                        value={profileForm.avatarUrl}
                                        onChange={(e) => setProfileForm({ ...profileForm, avatarUrl: e.target.value })}
                                        placeholder="https://..."
                                    />
                                </div>

                                <Button type="submit" disabled={isSavingProfile} className="gap-2">
                                    {isSavingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
                                    Guardar Perfil
                                </Button>
                            </form>
                        )}

                        {/* ─── Billing Tab ──────────────────────────── */}
                        {activeTab === 'billing' && (() => {
                            const ent = billing?.entitlements;
                            const aiUsage = ent?.aiUsage || { used: 0, limit: 0, remaining: 0 };
                            const aiPct = aiUsage.limit > 0 ? Math.min(100, (aiUsage.used / aiUsage.limit) * 100) : 0;
                            const veAmountUsd = billingCycle === 'yearly' ? 29.9 : 2.99;
                            const veRate = billing?.rates?.bcv || billing?.rates?.binance || null;
                            const veAmountBs = veRate ? (veAmountUsd * veRate).toFixed(2) : null;
                            const binancePayId = process.env.NEXT_PUBLIC_BINANCE_PAY_ID;
                            const pagoMovilInfo = process.env.NEXT_PUBLIC_PAGO_MOVIL_INFO;

                            return (
                                <div className="space-y-6">
                                    {/* Plan Actual */}
                                    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent shadow-none">
                                        <CardContent className="p-6 space-y-4">
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                                <div>
                                                    <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Plan actual</p>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <h3 className="text-2xl font-bold">{ent?.label || 'Free'}</h3>
                                                        <Badge variant={ent?.isPro ? 'default' : 'secondary'}>
                                                            {ent?.isPro ? 'Activo' : 'Básico'}
                                                        </Badge>
                                                    </div>
                                                    {ent?.subscription?.currentPeriodEnd && (
                                                        <p className="text-xs text-muted-foreground mt-1">
                                                            Vigente hasta: {new Date(ent.subscription.currentPeriodEnd).toLocaleDateString()}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="flex flex-wrap gap-2">
                                                    {ent?.subscription?.providerCustomerId ? (
                                                        <Button variant="outline" onClick={handleStripePortal} disabled={isLaunchingStripe}>
                                                            {isLaunchingStripe && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                                            Gestionar en Stripe
                                                        </Button>
                                                    ) : (
                                                        <>
                                                            <Button onClick={() => handleStripeCheckout('monthly')} disabled={isLaunchingStripe || !billing?.stripeConfigured}>
                                                                {isLaunchingStripe && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                                                {billing?.stripeConfigured ? 'Pagar con Tarjeta ($5.99/mes)' : 'Stripe (Pendiente configurar)'}
                                                            </Button>
                                                        </>
                                                    )}
                                                </div>
                                            </div>

                                            {ent?.isPro && (
                                                <div className="pt-3 border-t border-border/50 space-y-2">
                                                    <div className="flex justify-between text-xs">
                                                        <span className="text-muted-foreground">Uso mensual de Asistente IA</span>
                                                        <span className="font-mono font-medium">{aiUsage.used} / {aiUsage.limit} consultas</span>
                                                    </div>
                                                    <Progress value={aiPct} className="h-2" />
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>

                                    {/* Pago Regional Venezuela PPP */}
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                        <Card className="border shadow-none">
                                            <CardHeader>
                                                <CardTitle className="text-base">Pago Regional Venezuela (PPP)</CardTitle>
                                            </CardHeader>
                                            <CardContent className="space-y-4">
                                                <p className="text-xs text-muted-foreground leading-relaxed">
                                                    Reporta tu pago por <strong>Pago Móvil</strong> o <strong>Binance Pay</strong> para activar o renovar Altus Pro a tarifa local ({billingCycle === 'yearly' ? '$29.90/año' : '$2.99/mes'}).
                                                </p>

                                                <div className="rounded-lg border bg-muted/40 p-3 text-xs space-y-1.5">
                                                    <p><strong>Binance Pay ID:</strong> {binancePayId || 'Pendiente de configurar (contactar soporte)'}</p>
                                                    <p><strong>Pago Móvil:</strong> {pagoMovilInfo || 'Pendiente de configurar (contactar soporte)'}</p>
                                                    {paymentMethod === 'pago_movil' && veAmountBs && (
                                                        <p className="text-primary font-semibold pt-1">
                                                            Monto estimado en Bs: Bs {veAmountBs} (tasa {veRate.toFixed(2)})
                                                        </p>
                                                    )}
                                                </div>

                                                <form onSubmit={handleSubmitPaymentRequest} className="space-y-3">
                                                    <div className="grid grid-cols-2 gap-3">
                                                        <div className="space-y-1.5">
                                                            <Label>Método</Label>
                                                            <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                                                                <SelectTrigger><SelectValue /></SelectTrigger>
                                                                <SelectContent>
                                                                    <SelectItem value="pago_movil">Pago Móvil</SelectItem>
                                                                    <SelectItem value="binance_pay">Binance Pay</SelectItem>
                                                                </SelectContent>
                                                            </Select>
                                                        </div>
                                                        <div className="space-y-1.5">
                                                            <Label>Ciclo</Label>
                                                            <Select value={billingCycle} onValueChange={setBillingCycle}>
                                                                <SelectTrigger><SelectValue /></SelectTrigger>
                                                                <SelectContent>
                                                                    <SelectItem value="monthly">Mensual ($2.99)</SelectItem>
                                                                    <SelectItem value="yearly">Anual ($29.90)</SelectItem>
                                                                </SelectContent>
                                                            </Select>
                                                        </div>
                                                    </div>

                                                    <div className="space-y-1.5">
                                                        <Label htmlFor="pay-ref">Número de Referencia / Order ID</Label>
                                                        <Input
                                                            id="pay-ref"
                                                            value={referenceCode}
                                                            onChange={(e) => setReferenceCode(e.target.value)}
                                                            placeholder="Ej: 12345678"
                                                            required
                                                            disabled={isSubmittingPayment}
                                                        />
                                                    </div>

                                                    <div className="space-y-1.5">
                                                        <Label htmlFor="pay-info">Banco / Teléfono / Correo Binance</Label>
                                                        <Input
                                                            id="pay-info"
                                                            value={payerInfo}
                                                            onChange={(e) => setPayerInfo(e.target.value)}
                                                            placeholder="Ej: BDV 0414-0000000 / correo"
                                                            required
                                                            disabled={isSubmittingPayment}
                                                        />
                                                    </div>

                                                    <Button type="submit" className="w-full" disabled={isSubmittingPayment}>
                                                        {isSubmittingPayment && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                                        Reportar Pago
                                                    </Button>
                                                </form>
                                            </CardContent>
                                        </Card>

                                        {/* Historial de Reportes */}
                                        <Card className="border shadow-none">
                                            <CardHeader>
                                                <CardTitle className="text-base">Historial de Reportes de Pago</CardTitle>
                                            </CardHeader>
                                            <CardContent>
                                                {!billing?.paymentRequests?.length ? (
                                                    <p className="text-sm text-muted-foreground text-center py-8">
                                                        No tienes reportes de pago registrados.
                                                    </p>
                                                ) : (
                                                    <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                                                        {billing.paymentRequests.map((req) => (
                                                            <div key={req.id} className="p-3 rounded-lg border bg-card flex items-start justify-between gap-2 text-sm">
                                                                <div className="space-y-0.5 min-w-0">
                                                                    <p className="font-semibold truncate">
                                                                        {req.method === 'binance_pay' ? 'Binance Pay' : 'Pago Móvil'} • ${Number(req.amountUsd).toFixed(2)}
                                                                    </p>
                                                                    <p className="text-xs text-muted-foreground truncate">
                                                                        Ref: {req.referenceCode} ({req.billingCycle === 'yearly' ? 'Anual' : 'Mensual'})
                                                                    </p>
                                                                    <p className="text-xs text-muted-foreground">
                                                                        {new Date(req.createdAt).toLocaleDateString()}
                                                                    </p>
                                                                </div>
                                                                <Badge
                                                                    variant={
                                                                        req.status === 'approved'
                                                                            ? 'default'
                                                                            : req.status === 'rejected'
                                                                            ? 'destructive'
                                                                            : 'secondary'
                                                                    }
                                                                    className="text-[10px] shrink-0"
                                                                >
                                                                    {req.status === 'approved'
                                                                        ? 'Aprobado'
                                                                        : req.status === 'rejected'
                                                                        ? 'Rechazado'
                                                                        : 'Pendiente'}
                                                                </Badge>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </CardContent>
                                        </Card>
                                    </div>
                                </div>
                            );
                        })()}

                        {/* ─── Themes Tab (Presets) ─────────────────── */}
                        {activeTab === 'themes' && (
                            <div className="space-y-6">
                                <div>
                                    <h3 className="text-lg font-semibold mb-1">{t('settings.themesTitle')}</h3>
                                    <p className="text-sm text-muted-foreground mb-4">{t('settings.themesSubtitle')}</p>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {Object.entries(THEME_PRESETS).map(([key, preset]) => {
                                        const isActive = settings.colorTheme === key;
                                        return (
                                            <motion.div
                                                key={key}
                                                whileHover={{ scale: 1.02 }}
                                                whileTap={{ scale: 0.98 }}
                                            >
                                                <Card
                                                    className={`cursor-pointer transition-all duration-200 ${
                                                        isActive
                                                            ? 'ring-2 ring-primary shadow-lg'
                                                            : 'hover:shadow-md border-border/50'
                                                    }`}
                                                    onClick={() => updateSetting('colorTheme', key)}
                                                >
                                                    <CardContent className="p-4">
                                                        <div className="flex items-center justify-between mb-3">
                                                            <div className="flex items-center gap-3">
                                                                <div
                                                                    className="w-10 h-10 rounded-xl shadow-inner"
                                                                    style={{ backgroundColor: preset.swatch }}
                                                                />
                                                                <div>
                                                                    <p className="font-semibold text-sm">{preset.label}</p>
                                                                    <p className="text-xs text-muted-foreground">{preset.name}</p>
                                                                </div>
                                                            </div>
                                                            {isActive && (
                                                                <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                                                                    <Check className="h-3.5 w-3.5 text-primary-foreground" />
                                                                </div>
                                                            )}
                                                        </div>
                                                        {/* Color swatches preview */}
                                                        <div className="flex gap-1.5">
                                                            {[preset.chart1, preset.chart2, preset.chart3].map((c, i) => (
                                                                <div
                                                                    key={i}
                                                                    className="h-2 flex-1 rounded-full"
                                                                    style={{ background: c }}
                                                                />
                                                            ))}
                                                        </div>
                                                    </CardContent>
                                                </Card>
                                            </motion.div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* ─── Categories Tab ───────────────────────── */}
                        {activeTab === 'categories' && (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                {/* Add New Category */}
                                <Card className="border shadow-none">
                                    <CardHeader><CardTitle className="text-lg">{t('settings.newCategory')}</CardTitle></CardHeader>
                                    <CardContent className="space-y-4">
                                        <div className="space-y-2">
                                            <Label>{t('settings.name')}</Label>
                                            <Input
                                                value={newCategory.name}
                                                onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                                                placeholder="Ej: Mascota"
                                                disabled={isSavingCategory}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Tipo</Label>
                                            <Select
                                                value={newCategory.type}
                                                onValueChange={(v) => setNewCategory({ ...newCategory, type: v })}
                                                disabled={isSavingCategory}
                                            >
                                                <SelectTrigger><SelectValue /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="expense">Gasto</SelectItem>
                                                    <SelectItem value="income">Ingreso</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label>{t('settings.color')}</Label>
                                            <input
                                                type="color"
                                                value={newCategory.color}
                                                onChange={(e) => setNewCategory({ ...newCategory, color: e.target.value })}
                                                className="w-full h-10 rounded-md border p-1 cursor-pointer"
                                                disabled={isSavingCategory}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>{t('settings.icon')}</Label>
                                            <Select value={newCategory.icon} onValueChange={(v) => setNewCategory({ ...newCategory, icon: v })}>
                                                <SelectTrigger>
                                                    <SelectValue>
                                                        {(() => {
                                                            const entry = ICON_MAP[newCategory.icon];
                                                            if (!entry) return newCategory.icon;
                                                            const IconComp = entry.icon;
                                                            return (
                                                                <div className="flex items-center gap-2">
                                                                    <IconComp className="h-4 w-4" />
                                                                    <span>{entry.label}</span>
                                                                </div>
                                                            );
                                                        })()}
                                                    </SelectValue>
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {Object.entries(ICON_MAP).map(([key, entry]) => {
                                                        const IconComp = entry.icon;
                                                        return (
                                                            <SelectItem key={key} value={key}>
                                                                <div className="flex items-center gap-2">
                                                                    <IconComp className="h-4 w-4" />
                                                                    <span>{entry.label}</span>
                                                                </div>
                                                            </SelectItem>
                                                        );
                                                    })}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <Button onClick={handleAddCategory} className="w-full gap-2" disabled={isSavingCategory}>
                                            {isSavingCategory ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                                            {t('settings.addCategory')}
                                        </Button>
                                    </CardContent>
                                </Card>

                                {/* Existing Categories */}
                                <div className="space-y-3">
                                    <h3 className="font-semibold px-1">{t('settings.existingCategories')}</h3>
                                    <div className="grid gap-2 max-h-[500px] overflow-y-auto pr-2">
                                        {categories.map(cat => {
                                            const CatIcon = getCategoryIcon(cat.icon);
                                            const isGlobal = cat.userId === null || cat.userId === undefined;
                                            const catColor = cat.color || '#10b981';
                                            return (
                                                <div key={cat.id} className="flex items-center justify-between p-3 border rounded-lg bg-card text-card-foreground shadow-sm hover:shadow-md transition-shadow">
                                                    <div className="flex items-center gap-3">
                                                        <div
                                                            className="w-9 h-9 rounded-lg flex items-center justify-center"
                                                            style={{ backgroundColor: catColor + '20' }}
                                                        >
                                                            <CatIcon className="h-4 w-4" style={{ color: catColor }} />
                                                        </div>
                                                        <div>
                                                            <div className="font-medium flex items-center gap-2 text-sm">
                                                                {cat.name}
                                                                <Badge variant="outline" className="text-[10px]">
                                                                    {cat.type === 'income' ? 'Ingreso' : 'Gasto'}
                                                                </Badge>
                                                                {isGlobal && <Badge variant="secondary" className="text-[10px]">Global</Badge>}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="flex gap-1">
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-8 w-8"
                                                            onClick={() => setEditingCategory({ ...cat })}
                                                            disabled={editingCategory !== null || isGlobal || isSavingCategory}
                                                        >
                                                            <Edit className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-8 w-8 text-destructive hover:text-destructive"
                                                            onClick={() => handleDeleteCategory(cat.id)}
                                                            disabled={isGlobal || isSavingCategory}
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* Edit inline */}
                                    <AnimatePresence>
                                        {editingCategory && (
                                            <motion.div
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: 'auto' }}
                                                exit={{ opacity: 0, height: 0 }}
                                            >
                                                <Card className="border-primary/50 border-2 shadow-md">
                                                    <CardHeader><CardTitle className="text-sm">{t('settings.editingCategory')}: {editingCategory.name}</CardTitle></CardHeader>
                                                    <CardContent className="space-y-3">
                                                        <Input
                                                            value={editingCategory.name}
                                                            onChange={e => setEditingCategory({ ...editingCategory, name: e.target.value })}
                                                            disabled={isSavingCategory}
                                                        />
                                                        <Select
                                                            value={editingCategory.type || 'expense'}
                                                            onValueChange={v => setEditingCategory({ ...editingCategory, type: v })}
                                                            disabled={isSavingCategory}
                                                        >
                                                            <SelectTrigger><SelectValue /></SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value="expense">Gasto</SelectItem>
                                                                <SelectItem value="income">Ingreso</SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                        <input
                                                            type="color"
                                                            value={editingCategory.color || '#10b981'}
                                                            onChange={e => setEditingCategory({ ...editingCategory, color: e.target.value })}
                                                            className="w-full h-8 rounded border p-1"
                                                            disabled={isSavingCategory}
                                                        />
                                                        <Select value={editingCategory.icon} onValueChange={v => setEditingCategory({ ...editingCategory, icon: v })}>
                                                            <SelectTrigger>
                                                                <SelectValue>
                                                                    {(() => {
                                                                        const entry = ICON_MAP[editingCategory.icon];
                                                                        if (!entry) return editingCategory.icon;
                                                                        const IC = entry.icon;
                                                                        return (
                                                                            <div className="flex items-center gap-2">
                                                                                <IC className="h-4 w-4" />
                                                                                <span>{entry.label}</span>
                                                                            </div>
                                                                        );
                                                                    })()}
                                                                </SelectValue>
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {Object.entries(ICON_MAP).map(([key, entry]) => {
                                                                    const IC = entry.icon;
                                                                    return (
                                                                        <SelectItem key={key} value={key}>
                                                                            <div className="flex items-center gap-2">
                                                                                <IC className="h-4 w-4" />
                                                                                <span>{entry.label}</span>
                                                                            </div>
                                                                        </SelectItem>
                                                                    );
                                                                })}
                                                            </SelectContent>
                                                        </Select>
                                                        <div className="flex gap-2">
                                                            <Button variant="outline" className="flex-1" onClick={() => setEditingCategory(null)} disabled={isSavingCategory}>{t('common.cancel')}</Button>
                                                            <Button className="flex-1" onClick={handleUpdateCategory} disabled={isSavingCategory}>{t('common.save')}</Button>
                                                        </div>
                                                    </CardContent>
                                                </Card>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </PageLoader>
    );
}