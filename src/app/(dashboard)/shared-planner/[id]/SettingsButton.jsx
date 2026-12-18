'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/app/components/ui/button'
import { Settings, Trash2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from '@/app/components/ui/dialog'
import { Input } from '@/app/components/ui/input'
import { Label } from '@/app/components/ui/label'
import { useToast } from '@/app/components/ui/toast'

export function SettingsButton({ goalId, initialName, initialTarget, initialType }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(initialName)
  const [target, setTarget] = useState(initialTarget)
  const [loading, setLoading] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState(null)
  const router = useRouter()
  const { toast } = useToast()

  async function handleSave() {
    setError(null)
    setLoading(true)
    const res = await fetch(`/api/wishlists/${goalId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, target: Number(target), type: initialType })
    })

    if (!res.ok) {
      setError('Error al guardar la meta.')
      toast.error('Error al guardar la meta.')
      setLoading(false)
      return
    }

    setLoading(false)
    setOpen(false)
    toast.success('Meta actualizada')
    router.refresh()
  }

  async function handleDelete() {
    setError(null)
    setLoading(true)
    const res = await fetch(`/api/wishlists/${goalId}`, { method: 'DELETE' })
    if (!res.ok) {
      setError('Error al eliminar la meta.')
      toast.error('Error al eliminar la meta.')
      setLoading(false)
      return
    }
    toast.success('Meta eliminada')
    router.push('/wishlists')
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        setOpen(val)
        if (!val) setConfirmDelete(false)
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="icon"><Settings className="h-4 w-4" /></Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Configurar Meta</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Nombre de la Meta</Label>
            <Input value={name} onChange={e => setName(e.target.value)} disabled={loading || confirmDelete} />
          </div>
          <div className="space-y-2">
            <Label>Monto Objetivo</Label>
            <Input type="number" step="0.01" value={target} onChange={e => setTarget(e.target.value)} disabled={loading || confirmDelete} />
          </div>
          {confirmDelete && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive space-y-2">
              <p className="font-medium">¿Estás seguro de eliminar esta meta? Todos sus gastos y datos se perderán.</p>
              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" size="sm" onClick={() => setConfirmDelete(false)} disabled={loading}>
                  Cancelar
                </Button>
                <Button type="button" variant="destructive" size="sm" onClick={handleDelete} disabled={loading}>
                  {loading ? 'Eliminando...' : 'Sí, eliminar definitivamente'}
                </Button>
              </div>
            </div>
          )}
          {error && <p className="text-sm text-destructive font-medium">{error}</p>}
        </div>
        <DialogFooter className="flex justify-between items-center w-full">
          {!confirmDelete && (
            <Button variant="destructive" onClick={() => setConfirmDelete(true)} disabled={loading}>
              <Trash2 className="h-4 w-4 mr-2" /> Eliminar Meta
            </Button>
          )}
          <div className="flex gap-2 ml-auto">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={loading}>Cancelar</Button>
            <Button onClick={handleSave} disabled={loading || confirmDelete}>Guardar</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
