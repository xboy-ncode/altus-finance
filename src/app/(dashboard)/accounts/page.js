'use client';

import React, { useState } from 'react';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogDescription,
    DialogClose,
} from '@/app/components/ui/dialog';
import { Badge } from '@/app/components/ui/badge';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/app/components/ui/select';
import PageLoader from '@/app/components/ui/page-loader';
import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
} from '@/app/components/ui/dropdown-menu';
import {
    Plus,
    Wallet,
    Pencil,
    Trash2,
    TrendingUp,
    TrendingDown,
    Landmark,
    CreditCard,
    PiggyBank,
    Banknote,
    MoreVertical,
    Edit,
    AlertTriangle
} from 'lucide-react';
import { useSettings } from '@/app/components/contexts/SettingsContext';
import { useToast } from '@/app/components/ui/toast';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';

const ACCOUNT_TYPES = {
    bank: { label: 'Corriente', icon: Landmark, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-500/10', badge: 'secondary' },
    savings: { label: 'Ahorros', icon: PiggyBank, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/10', badge: 'default' },
    cash: { label: 'Efectivo', icon: Banknote, color: 'text-violet-600 dark:text-violet-400', bg: 'bg-violet-500/10', badge: 'secondary' },
    credit: { label: 'Crédito', icon: CreditCard, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-500/10', badge: 'outline' },
};

export default function AccountsPage() {
    const { formatCurrency } = useSettings();
    const { toast } = useToast();
    const { t } = useTranslation();
    const [accounts, setAccounts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [rates, setRates] = useState(null);
    
    // Form state
    const [formData, setFormData] = useState({ name: '', type: 'bank', balance: '', currency: 'USD' });
    const [isSaving, setIsSaving] = useState(false);
    const [balanceView, setBalanceView] = useState(0);

    const fetchAccounts = async () => {
        try {
            const res = await fetch('/api/accounts');
            if (!res.ok) throw new Error('Failed to fetch accounts');
            const data = await res.json();
            setAccounts(data);
        } catch (error) {
            console.error('Error cargando cuentas:', error);
        } finally {
            setIsLoading(false);
        }
    };

    React.useEffect(() => {
        const fetchData = async () => {
            try {
                const [resAcc, resRates] = await Promise.all([
                    fetch('/api/accounts'),
                    fetch('/api/rates'),
                ]);
                if (resAcc.ok) {
                    const dataAcc = await resAcc.json();
                    setAccounts(dataAcc);
                }
                if (resRates.ok) {
                    const dataRates = await resRates.json();
                    setRates(dataRates);
                }
            } catch (error) {
                console.error('Error cargando datos:', error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, []);

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [editingAccount, setEditingAccount] = useState(null);

    let totalBalanceUSDT = 0;
    let totalBs = 0;
    let totalUSD = 0;

    accounts.forEach(acc => {
        const bal = parseFloat(acc.balance || 0);
        if (acc.currency === 'VES') {
            totalBs += bal;
            totalBalanceUSDT += (rates?.binance ? bal / rates.binance : 0);
        } else {
            totalUSD += bal;
            totalBalanceUSDT += bal;
        }
    });

    const totalBalanceBCV = totalUSD + (rates?.bcv ? totalBs / rates.bcv : 0);

    const handleOpenDialog = (acc = null) => {
        setEditingAccount(acc);
        if (acc) {
            setFormData({ name: acc.name, type: acc.type, balance: acc.balance, currency: acc.currency || 'USD' });
        } else {
            setFormData({ name: '', type: 'bank', balance: '', currency: 'USD' });
        }
        setIsDialogOpen(true);
    };

    const handleSave = async () => {
        if (!formData.name) {
            toast.error('Ingresa un nombre para la cuenta');
            return;
        }
        setIsSaving(true);
        try {
            const method = editingAccount ? 'PUT' : 'POST';
            const body = { ...formData, id: editingAccount?.id };
            
            const res = await fetch('/api/accounts', {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            
            if (res.ok) {
                await fetchAccounts();
                setIsDialogOpen(false);
                toast.success(editingAccount ? 'Cuenta actualizada' : 'Cuenta creada');
            } else {
                const errData = await res.json().catch(() => ({}));
                toast.error(errData.error || 'No se pudo guardar la cuenta');
            }
        } catch (error) {
            console.error("Error saving account:", error);
            toast.error('Error de conexión al guardar la cuenta');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async () => {
        if(editingAccount) {
            setIsSaving(true);
            try {
                const res = await fetch(`/api/accounts?id=${editingAccount.id}`, { method: 'DELETE' });
                if (res.ok) {
                    await fetchAccounts();
                    setIsDeleteDialogOpen(false);
                    setEditingAccount(null);
                    toast.success('Cuenta eliminada');
                } else {
                    toast.error('No se pudo eliminar la cuenta');
                }
            } catch (error) {
                console.error("Error deleting account:", error);
                toast.error('Error de conexión al eliminar la cuenta');
            } finally {
                setIsSaving(false);
            }
        }
    };

    return (
        <PageLoader loading={isLoading} message={t('common.loading')}>
            <div className="p-6 max-w-7xl mx-auto space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-gradient-to-br from-primary/80 to-primary rounded-xl flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/20">
                            <Landmark className="h-6 w-6" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight">{t('accounts.title')}</h1>
                            <p className="text-sm text-muted-foreground">{accounts.length} {t('accounts.registered')}</p>
                        </div>
                    </div>
                    <Button onClick={() => handleOpenDialog()}>
                        <Plus className="h-4 w-4 mr-2" />
                        {t('accounts.newAccount')}
                    </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
                        <CardContent className="p-6">
                            <p className="text-sm font-medium text-muted-foreground mb-2">{t('accounts.totalBalance')}</p>
                            <div className="relative h-10 flex flex-col justify-center">
                                <AnimatePresence mode="wait">
                                    <motion.div
                                        key={balanceView}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        transition={{ duration: 0.15 }}
                                    >
                                        {balanceView === 0 && (
                                            <h2 className="text-3xl font-bold tracking-tight flex items-baseline gap-1">
                                                {formatCurrency(totalBalanceUSDT)} <span className="text-sm font-normal text-muted-foreground">USDT</span>
                                            </h2>
                                        )}
                                        {balanceView === 1 && (
                                            <h2 className="text-3xl font-bold tracking-tight flex items-baseline gap-1">
                                                {formatCurrency(totalBalanceBCV)} <span className="text-sm font-normal text-muted-foreground">USD (BCV)</span>
                                            </h2>
                                        )}
                                        {balanceView === 2 && (
                                            <h2 className="text-3xl font-bold tracking-tight flex items-baseline gap-1">
                                                Bs {parseFloat(totalBs).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-sm font-normal text-muted-foreground">VES</span>
                                            </h2>
                                        )}
                                    </motion.div>
                                </AnimatePresence>
                            </div>
                            <div className="flex gap-1 mt-4 w-1/3">
                                {[0, 1, 2].map((i) => (
                                    <div 
                                        key={i} 
                                        onClick={() => setBalanceView(i)}
                                        className={`h-1.5 rounded-full flex-1 cursor-pointer transition-colors ${i === balanceView ? 'bg-primary' : 'bg-primary/20 hover:bg-primary/40'}`} 
                                    />
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-6">
                            <p className="text-sm font-medium text-muted-foreground mb-1">{t('accounts.average')} (USDT)</p>
                            <h2 className="text-3xl font-bold tracking-tight mt-2">{formatCurrency(totalBalanceUSDT / (accounts.length || 1))}</h2>
                        </CardContent>
                    </Card>
                </div>

                {accounts.length === 0 ? (
                    <div className="text-center py-20 bg-muted/30 rounded-xl border border-dashed">
                        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                            <Landmark className="h-8 w-8 text-muted-foreground" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">{t('accounts.noAccounts')}</h3>
                        <p className="text-muted-foreground max-w-sm mx-auto mb-6">
                            {t('accounts.addFirstAccount')}
                        </p>
                        <Button onClick={() => handleOpenDialog()}>
                            <Plus className="h-4 w-4 mr-2" />
                            {t('accounts.addAccount')}
                        </Button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {accounts.map((acc) => {
                            const typeConf = ACCOUNT_TYPES[acc.type] || ACCOUNT_TYPES.bank;
                            const Icon = typeConf.icon;
                            return (
                                <Card key={acc.id} className="group relative overflow-hidden shadow-md hover:shadow-lg transition-all duration-300 border-0">
                                    <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-gradient-to-br from-primary/5 to-transparent -translate-y-12 translate-x-12" />
                                    <CardContent className="p-5 relative">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity absolute right-4 top-4">
                                                    <MoreVertical className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={() => handleOpenDialog(acc)}>
                                                    <Edit className="h-4 w-4 mr-2" /> {t('common.edit')}
                                                </DropdownMenuItem>
                                                <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => {
                                                    setEditingAccount(acc);
                                                    setIsDeleteDialogOpen(true);
                                                }}>
                                                    <Trash2 className="h-4 w-4 mr-2" /> {t('common.delete')}
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>

                                        <div className="flex items-center gap-3 mb-4">
                                            <div className={`p-2.5 rounded-xl ${typeConf.bg}`}>
                                                <Icon className={`h-5 w-5 ${typeConf.color}`} />
                                            </div>
                                            <div>
                                                <h3 className="font-semibold text-base">{acc.name}</h3>
                                                <div className="flex gap-2">
                                                    <Badge variant={typeConf.badge} className="text-[10px] mt-0.5">{typeConf.label}</Badge>
                                                    <Badge variant="outline" className="text-[10px] mt-0.5">{acc.currency || 'USD'}</Badge>
                                                </div>
                                            </div>
                                        </div>

                                        <p className="text-sm font-medium text-muted-foreground mb-1 mt-4">{t('accounts.currentBalance')}</p>
                                        <h3 className={`text-2xl font-bold tracking-tight ${acc.balance < 0 ? 'text-destructive' : ''}`}>
                                            {acc.currency === 'VES' ? `Bs ${parseFloat(acc.balance).toFixed(2)}` : formatCurrency(acc.balance)}
                                        </h3>
                                        
                                        {acc.currency === 'VES' && rates && (
                                            <div className="mt-4 pt-4 border-t border-border/50">
                                                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Equivalencias USD</p>
                                                <div className="grid grid-cols-2 gap-2">
                                                    {rates.bcv && (
                                                        <div className="bg-background border border-border/50 rounded-lg p-2 flex flex-col">
                                                            <span className="text-[10px] text-muted-foreground mb-0.5">Tasa BCV</span>
                                                            <span className="font-semibold text-sm">~{formatCurrency(acc.balance / rates.bcv)}</span>
                                                        </div>
                                                    )}
                                                    {rates.binance && (
                                                        <div className="bg-background border border-border/50 rounded-lg p-2 flex flex-col">
                                                            <span className="text-[10px] text-muted-foreground mb-0.5">Binance USDT</span>
                                                            <span className="font-semibold text-sm">~{formatCurrency(acc.balance / rates.binance)}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                )}

                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editingAccount ? t('accounts.editAccount') : t('accounts.newAccount')}</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label htmlFor="name">{t('accounts.accountName')}</Label>
                                <Input 
                                    id="name" 
                                    placeholder={t('accounts.accountName')} 
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>{t('accounts.accountType')}</Label>
                                <Select 
                                    value={formData.type} 
                                    onValueChange={(val) => setFormData({ ...formData, type: val })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder={t('accounts.accountType')} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {Object.entries(ACCOUNT_TYPES).map(([key, conf]) => {
                                            const TypeIcon = conf.icon;
                                            return (
                                                <SelectItem key={key} value={key}>
                                                    <div className="flex items-center gap-2">
                                                        <TypeIcon className={`h-4 w-4 ${conf.color}`} />
                                                        <span>{conf.label}</span>
                                                    </div>
                                                </SelectItem>
                                            );
                                        })}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Moneda</Label>
                                <Select 
                                    value={formData.currency} 
                                    onValueChange={(val) => setFormData({ ...formData, currency: val })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Seleccionar moneda" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="USD">USD (Dólares)</SelectItem>
                                        <SelectItem value="VES">VES (Bolívares)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="balance">{t('accounts.initialBalance')}</Label>
                                <Input 
                                    id="balance" 
                                    type="number" 
                                    step="0.01" 
                                    placeholder="0.00" 
                                    value={formData.balance}
                                    onChange={(e) => setFormData({ ...formData, balance: e.target.value })}
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isSaving}>{t('common.cancel')}</Button>
                            <Button onClick={handleSave} disabled={isSaving || !formData.name}>
                                {isSaving ? t('common.loading') : t('common.save')}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2 text-destructive">
                                <AlertTriangle className="h-5 w-5" />
                                {t('accounts.deleteAccount')}
                            </DialogTitle>
                            <DialogDescription>
                                {t('accounts.areYouSureDelete')} <span className="font-semibold">{editingAccount?.name}</span>? {t('accounts.cannotUndo')}
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter className="mt-4">
                            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)} disabled={isSaving}>{t('common.cancel')}</Button>
                            <Button variant="destructive" onClick={handleDelete} disabled={isSaving}>
                                {isSaving ? t('common.loading') : t('common.delete')}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </PageLoader>
    );
}