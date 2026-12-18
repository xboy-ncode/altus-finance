'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/app/components/ui/button'
import { Textarea } from '@/app/components/ui/textarea'
import { Badge } from '@/app/components/ui/badge'
import { Pin, Trash2, Send, MessageSquare, Loader2 } from 'lucide-react'
import { addGoalNote, togglePinGoalNote, deleteGoalNote } from '@/lib/actions/shared-planner'
import { useToast } from '@/app/components/ui/toast'

export function NotesSection({ goalId, notes = [], currentUserId, isOwner }) {
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const router = useRouter()
  const { toast } = useToast()

  async function handleAddNote(e) {
    e.preventDefault()
    if (!content.trim()) return
    setLoading(true)
    const res = await addGoalNote(goalId, content.trim())
    setLoading(false)
    if (res.success) {
      setContent('')
      toast.success('Nota publicada')
      router.refresh()
    } else {
      toast.error(res.error || 'Error al publicar la nota')
    }
  }

  async function handleTogglePin(noteId) {
    setBusyId(noteId)
    const res = await togglePinGoalNote(noteId, goalId)
    setBusyId(null)
    if (res.success) {
      toast.success(res.isPinned ? 'Nota fijada' : 'Nota desfijada')
      router.refresh()
    } else {
      toast.error(res.error || 'No se pudo actualizar la nota')
    }
  }

  async function handleDelete(noteId) {
    setBusyId(noteId)
    const res = await deleteGoalNote(noteId, goalId)
    setBusyId(null)
    if (res.success) {
      toast.success('Nota eliminada')
      router.refresh()
    } else {
      toast.error(res.error || 'No se pudo eliminar la nota')
    }
  }

  return (
    <div className="space-y-4 pt-6 border-t">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-5 w-5 text-primary" />
        <h3 className="font-semibold text-lg">Notas del Plan</h3>
      </div>

      <form onSubmit={handleAddNote} className="space-y-2">
        <Textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Escribe una nota, recordatorio o actualización para el grupo..."
          rows={3}
          maxLength={1000}
          disabled={loading}
        />
        <div className="flex justify-end">
          <Button type="submit" size="sm" disabled={loading || !content.trim()} className="gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {loading ? 'Publicando...' : 'Publicar nota'}
          </Button>
        </div>
      </form>

      {notes.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">
          No hay notas todavía. Usa este espacio para coordinar detalles con tu grupo.
        </p>
      ) : (
        <div className="space-y-3">
          {notes.map((note) => {
            const canManage = isOwner || note.userId === currentUserId
            const isBusy = busyId === note.id
            return (
              <div
                key={note.id}
                className={`p-4 rounded-xl border transition-colors ${
                  note.isPinned ? 'bg-primary/5 border-primary/30' : 'bg-card'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-semibold text-sm">
                        {note.user?.fullName || note.user?.email || 'Miembro'}
                      </span>
                      {note.isPinned && (
                        <Badge variant="secondary" className="text-[10px] gap-1">
                          <Pin className="h-2.5 w-2.5" /> Fijada
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {new Date(note.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm whitespace-pre-wrap break-words">{note.content}</p>
                  </div>

                  {canManage && (
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className={`h-8 w-8 ${note.isPinned ? 'text-primary' : 'text-muted-foreground'}`}
                        title={note.isPinned ? 'Desfijar nota' : 'Fijar nota'}
                        disabled={isBusy}
                        onClick={() => handleTogglePin(note.id)}
                      >
                        <Pin className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        title="Eliminar nota"
                        disabled={isBusy}
                        onClick={() => handleDelete(note.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

