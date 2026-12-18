'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Badge } from '@/app/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/app/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/app/components/ui/select';
import PageLoader from '@/app/components/ui/page-loader';
import { useSettings } from '@/app/components/contexts/SettingsContext';
import { useToast } from '@/app/components/ui/toast';
import { upsertBudget, deleteBudget } from '@/lib/actions/budgets';
import {
  Gauge,
  Plus,
  Pencil,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Wallet,
  TrendingDown,
  Loader2,
} from 'lucide-react';

function getCurrentMonthStr() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

const STATUS_BADGES = {
  ok: { label: 'En orden', className: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20', bar: 'bg-emerald-500' },
  warning: { label: 'Cerca del límite', className: 'bg-amber-500/10 text-amber-600 border-amber-500/20', bar: 'bg-amber-500' },
  exceeded: { label: 'Excedido', className: 'bg-rose-500/10 text-rose-600 border-rose-500/20', bar: 'bg-rose-500' },
};

export default function BudgetsPage() {
  const { formatCurrency } = useSettings();
  const { toast } = useToast();

  const [month, setMonth] = useState(getCurrentMonthStr);
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [editingBudget, setEditingBudget] = useState(null);
  const [formData, setFormData] = useState({
    categoryId: '',
    amount: '',
    alertThreshold: '80',
  });

  const fetchBudgets = useCallback(async () => {
    try {
      const res = await fetch(`/api/budgets?month=${encodeURIComponent(month)}`);
      if (!res.ok) throw new Error('Error cargando presupuestos');
      const json = await res.json();
      setData(json);
    } catch (error) {
      console.error(error);
      toast.error('No se pudieron cargar los presupuestos');
    } finally {
      setIsLoading(false);
    }
  }, [month, toast]);

  useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets]);

  const openCreate = () => {
    const categories = data?.expenseCategories || [];
    const budgetedIds = new Set((data?.budgets || []).map((b) => b.categoryId));
    const firstAvailable = categories.find((c) => !budgetedIds.has(c.id)) || categories[0];

    setEditingBudget(null);
    setFormData({
      categoryId: firstAvailable?.id || '',
      amount: '',
      alertThreshold: '80',
    });
    setIsDialogOpen(true);
  };

  const openEdit = (budget) => {
    setEditingBudget(budget);
    setFormData({
      categoryId: budget.categoryId,
      amount: String(budget.amount),
      alertThreshold: String(budget.alertThreshold),
    });
    setIsDialogOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.categoryId || !formData.amount) {
      toast.error('Selecciona una categoría y define un límite mensual.');
      return;
    }

    setIsSaving(true);
    const res = await upsertBudget({
      categoryId: formData.categoryId,
      amount: parseFloat(formData.amount),
      alertThreshold: parseInt(formData.alertThreshold, 10) || 80,
    });
    setIsSaving(false);

    if (res.success) {
      toast.success(editingBudget ? 'Presupuesto actualizado' : 'Presupuesto creado');
      setIsDialogOpen(false);
      await fetchBudgets();
    } else {
      toast.error(res.error || 'No se pudo guardar el presupuesto');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsSaving(true);
    const res = await deleteBudget(deleteTarget.id);
    setIsSaving(false);

    if (res.success) {
      toast.success('Presupuesto eliminado');
      setDeleteTarget(null);
      await fetchBudgets();
    } else {
      toast.error(res.error || 'No se pudo eliminar el presupuesto');
    }
  };

  const summary = data?.summary || {
    totalBudgeted: 0,
    totalSpent: 0,
    totalRemaining: 0,
    overBudgetCount: 0,
    warningCount: 0,
  };
  const budgetsList = data?.budgets || [];
  const expenseCategories = data?.expenseCategories || [];

  return (
    <PageLoader loading={isLoading} message="Cargando presupuestos...">
      <div className="p-6 max-w-7xl mx-auto space-y-6 pb-20">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-primary/80 to-primary rounded-xl flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/20">
              <Gauge className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Presupuestos Mensuales</h1>
              <p className="text-sm text-muted-foreground">
                Controla tus límites por categoría y recibe alertas tempranas.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="w-44"
              aria-label="Seleccionar mes"
            />
            <Button onClick={openCreate} className="gap-2" disabled={expenseCategories.length === 0}>
              <Plus className="h-4 w-4" />
              Nuevo Presupuesto
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-0 shadow-md bg-gradient-to-br from-blue-500/15 to-blue-600/5">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-medium">Total Presupuestado</p>
                <p className="text-2xl font-bold mt-1">{formatCurrency(summary.totalBudgeted)}</p>
              </div>
              <Wallet className="h-8 w-8 text-blue-500 opacity-50" />
            </CardContent>
          </Card>

          <Card className="border-0 shadow-md bg-gradient-to-br from-rose-500/15 to-rose-600/5">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-medium">Gastado del Mes</p>
                <p className="text-2xl font-bold mt-1 text-rose-600 dark:text-rose-400">
                  {formatCurrency(summary.totalSpent)}
                </p>
              </div>
              <TrendingDown className="h-8 w-8 text-rose-500 opacity-50" />
            </CardContent>
          </Card>

          <Card className="border-0 shadow-md bg-gradient-to-br from-emerald-500/15 to-emerald-600/5">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-medium">Disponible</p>
                <p
                  className={`text-2xl font-bold mt-1 ${
                    summary.totalRemaining < 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {formatCurrency(summary.totalRemaining)}
                </p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-emerald-500 opacity-50" />
            </CardContent>
          </Card>

          <Card className="border-0 shadow-md bg-gradient-to-br from-amber-500/15 to-amber-600/5">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-medium">Alertas Activas</p>
                <p className="text-2xl font-bold mt-1 text-amber-600 dark:text-amber-400">
                  {summary.overBudgetCount + summary.warningCount}
                </p>
              </div>
              <AlertTriangle className="h-8 w-8 text-amber-500 opacity-50" />
            </CardContent>
          </Card>
        </div>

        {/* Budgets Grid */}
        {budgetsList.length === 0 ? (
          <div className="py-20 text-center border-2 border-dashed rounded-xl bg-muted/20">
            <Gauge className="h-12 w-12 mx-auto text-muted-foreground/40 mb-4" />
            <h3 className="text-xl font-semibold mb-2">Sin presupuestos configurados</h3>
            <p className="text-muted-foreground max-w-md mx-auto mb-6">
              Define límites mensuales para tus categorías de gasto (Alimentación, Transporte, etc.) y visualiza en tiempo real cuánto has consumido.
            </p>
            <Button onClick={openCreate} disabled={expenseCategories.length === 0}>
              <Plus className="h-4 w-4 mr-2" /> Crear primer presupuesto
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {budgetsList.map((b) => {
              const badge = STATUS_BADGES[b.status] || STATUS_BADGES.ok;
              const barWidth = Math.min(100, Math.max(0, b.percentage));
              return (
                <Card key={b.id} className="group relative shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold text-sm"
                          style={{
                            backgroundColor: (b.categoryColor || '#10b981') + '20',
                            color: b.categoryColor || '#10b981',
                          }}
                        >
                          {b.categoryName.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold text-base truncate">{b.categoryName}</h3>
                          <Badge variant="outline" className={`text-[10px] mt-0.5 ${badge.className}`}>
                            {badge.label}
                          </Badge>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => openEdit(b)}
                          title="Editar presupuesto"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => setDeleteTarget(b)}
                          title="Eliminar presupuesto"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between text-sm">
                        <span className="font-bold text-lg">{formatCurrency(b.spent)}</span>
                        <span className="text-muted-foreground">de {formatCurrency(b.amount)}</span>
                      </div>
                      <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${badge.bar}`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{b.percentage}% usado (alerta al {b.alertThreshold}%)</span>
                        <span className={b.remaining < 0 ? 'text-rose-500 font-semibold' : ''}>
                          {b.remaining >= 0
                            ? `Restan ${formatCurrency(b.remaining)}`
                            : `Excedido por ${formatCurrency(Math.abs(b.remaining))}`}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Create / Edit Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={(val) => { if (!isSaving) setIsDialogOpen(val); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingBudget ? 'Editar Presupuesto' : 'Nuevo Presupuesto Mensual'}</DialogTitle>
              <DialogDescription>
                Los gastos en Bolívares se convierten automáticamente a USD para compararlos contra tu límite.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSave} className="space-y-4 py-2">
              <div className="space-y-2">
                <Label>Categoría de Gasto</Label>
                <Select
                  value={formData.categoryId}
                  onValueChange={(v) => setFormData({ ...formData, categoryId: v })}
                  disabled={!!editingBudget || isSaving}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona una categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    {expenseCategories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="budget-amount">Límite Mensual (USD)</Label>
                  <Input
                    id="budget-amount"
                    type="number"
                    step="0.01"
                    min="1"
                    placeholder="300.00"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    disabled={isSaving}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="budget-threshold">Alerta (%)</Label>
                  <Input
                    id="budget-threshold"
                    type="number"
                    min="50"
                    max="100"
                    value={formData.alertThreshold}
                    onChange={(e) => setFormData({ ...formData, alertThreshold: e.target.value })}
                    disabled={isSaving}
                    required
                  />
                </div>
              </div>

              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isSaving}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={isSaving}>
                  {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {isSaving ? 'Guardando...' : 'Guardar'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete Dialog */}
        <Dialog open={!!deleteTarget} onOpenChange={(val) => { if (!val && !isSaving) setDeleteTarget(null); }}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-destructive">Eliminar Presupuesto</DialogTitle>
              <DialogDescription>
                ¿Seguro que deseas eliminar el presupuesto de <strong>{deleteTarget?.categoryName}</strong>?
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={isSaving}>
                Cancelar
              </Button>
              <Button variant="destructive" onClick={handleDelete} disabled={isSaving}>
                {isSaving ? 'Eliminando...' : 'Eliminar'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </PageLoader>
  );
}

