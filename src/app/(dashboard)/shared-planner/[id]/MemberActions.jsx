'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/app/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from '@/app/components/ui/dialog'
import { X, UserMinus, LogOut } from 'lucide-react'
import { rejectOrRemoveMember, leaveSharedGoal } from '@/lib/actions/shared-planner'
import { useToast } from '@/app/components/ui/toast'

export function RejectMemberButton({ goalId, userId }) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  async function handleReject() {
    setLoading(true)
    const res = await rejectOrRemoveMember(goalId, userId)
    setLoading(false)
    if (res.success) {
      toast.success('Solicitud rechazada')
      router.refresh()
    } else {
      toast.error(res.error || 'No se pudo rechazar la solicitud')
    }
  }

  return (
    <Button
      size="sm"
      variant="outline"
      onClick={handleReject}
      disabled={loading}
      className="gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10"
    >
      <X className="h-4 w-4" />
      {loading ? 'Rechazando...' : 'Rechazar'}
    </Button>
  )
}

export function RemoveMemberButton({ goalId, userId, memberName }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  async function handleRemove() {
    setLoading(true)
    const res = await rejectOrRemoveMember(goalId, userId)
    setLoading(false)
    if (res.success) {
      setOpen(false)
      toast.success('Miembro removido del plan')
      router.refresh()
    } else {
      toast.error(res.error || 'No se pudo remover al miembro')
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 text-muted-foreground hover:text-destructive"
          title="Remover miembro"
        >
          <UserMinus className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-destructive">Remover miembro</DialogTitle>
          <DialogDescription>
            ¿Seguro que deseas remover a <strong>{memberName || 'este usuario'}</strong> de este plan compartido?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={loading}>
            Cancelar
          </Button>
          <Button variant="destructive" onClick={handleRemove} disabled={loading}>
            {loading ? 'Removiendo...' : 'Remover'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function LeaveGoalButton({ goalId }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  async function handleLeave() {
    setLoading(true)
    const res = await leaveSharedGoal(goalId)
    setLoading(false)
    if (res.success) {
      setOpen(false)
      toast.success('Has salido del plan')
      router.push('/shared-planner')
    } else {
      toast.error(res.error || 'No se pudo salir del plan')
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2 text-destructive border-destructive/30 hover:bg-destructive/10">
          <LogOut className="h-4 w-4" /> Salir del Plan
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-destructive">Salir del plan compartido</DialogTitle>
          <DialogDescription>
            Dejarás de tener acceso a esta meta y sus actualizaciones. Tus aportes previos permanecerán en el historial.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={loading}>
            Cancelar
          </Button>
          <Button variant="destructive" onClick={handleLeave} disabled={loading}>
            {loading ? 'Saliendo...' : 'Sí, salir'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

