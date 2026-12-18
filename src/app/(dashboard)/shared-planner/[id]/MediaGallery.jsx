'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/app/components/ui/button'
import { Input } from '@/app/components/ui/input'
import { Label } from '@/app/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/app/components/ui/dialog'
import { ImagePlus, Trash2, Loader2, Maximize2, Image as ImageIcon } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { compressImage } from '@/lib/utils/image-compressor'
import { addGoalMedia, deleteGoalMedia } from '@/lib/actions/shared-planner'
import { useToast } from '@/app/components/ui/toast'

export function MediaGallery({ goalId, mediaItems = [], currentUserId, isOwner }) {
  const [caption, setCaption] = useState('')
  const [selectedFile, setSelectedFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [previewItem, setPreviewItem] = useState(null)
  const fileInputRef = useRef(null)
  const router = useRouter()
  const { toast } = useToast()

  async function handleUpload(e) {
    e.preventDefault()
    if (!selectedFile) {
      toast.error('Selecciona una imagen para subir')
      return
    }

    setUploading(true)
    try {
      const compressed = await compressImage(selectedFile)
      const safeName = selectedFile.name
        .replace(/\.[^/.]+$/, '')
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 40) || 'image'
      const storagePath = `${goalId}/${currentUserId}/${Date.now()}-${safeName}.webp`

      const supabase = createClient()
      const { error: uploadError } = await supabase.storage
        .from('shared-goal-media')
        .upload(storagePath, compressed, {
          contentType: compressed.type || 'image/webp',
          upsert: false,
        })

      if (uploadError) {
        console.error('Storage upload error:', uploadError)
        toast.error(uploadError.message || 'Error al subir la imagen al almacenamiento')
        return
      }

      const res = await addGoalMedia(goalId, storagePath, caption.trim())
      if (!res.success) {
        await supabase.storage.from('shared-goal-media').remove([storagePath]).catch(() => {})
        toast.error(res.error || 'No se pudo registrar la imagen')
        return
      }

      setSelectedFile(null)
      setCaption('')
      if (fileInputRef.current) fileInputRef.current.value = ''
      toast.success('Imagen subida a la galería')
      router.refresh()
    } catch (error) {
      console.error('Error uploading media:', error)
      toast.error('Error inesperado al subir la imagen')
    } finally {
      setUploading(false)
    }
  }

  async function handleDelete(mediaId) {
    setDeletingId(mediaId)
    const res = await deleteGoalMedia(mediaId, goalId)
    setDeletingId(null)
    if (res.success) {
      if (previewItem?.id === mediaId) setPreviewItem(null)
      toast.success('Imagen eliminada')
      router.refresh()
    } else {
      toast.error(res.error || 'No se pudo eliminar la imagen')
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleUpload} className="p-4 rounded-xl border bg-card space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="goal-media-file">Seleccionar imagen</Label>
            <Input
              id="goal-media-file"
              ref={fileInputRef}
              type="file"
              accept="image/*"
              disabled={uploading}
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="goal-media-caption">Descripción (Opcional)</Label>
            <Input
              id="goal-media-caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Ej: Hotel reservado, referencia del producto..."
              maxLength={240}
              disabled={uploading}
            />
          </div>
        </div>
        <div className="flex justify-end">
          <Button type="submit" disabled={uploading || !selectedFile} className="gap-2">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
            {uploading ? 'Comprimiendo y subiendo...' : 'Subir foto'}
          </Button>
        </div>
      </form>

      {mediaItems.length === 0 ? (
        <div className="py-12 text-center border border-dashed rounded-xl text-muted-foreground">
          <ImageIcon className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p className="font-medium">Aún no hay fotos en este plan</p>
          <p className="text-sm">Sube imágenes de referencia, recibos o recuerdos del grupo.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {mediaItems.map((item) => {
            const canDelete = isOwner || item.uploadedBy === currentUserId
            const isDeleting = deletingId === item.id
            return (
              <div
                key={item.id}
                className="group relative rounded-xl border bg-card overflow-hidden shadow-sm hover:shadow-md transition-shadow"
              >
                <div
                  className="aspect-video bg-muted relative overflow-hidden cursor-pointer"
                  onClick={() => setPreviewItem(item)}
                >
                  {item.signedUrl ? (
                    <img
                      src={item.signedUrl}
                      alt={item.caption || 'Imagen del plan'}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
                      Vista no disponible
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                    <Maximize2 className="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow" />
                  </div>
                </div>

                <div className="p-3 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {item.caption || 'Sin descripción'}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {item.uploader?.fullName || item.uploader?.email || 'Miembro'} •{' '}
                      {new Date(item.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  {canDelete && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity"
                      disabled={isDeleting}
                      onClick={() => handleDelete(item.id)}
                      title="Eliminar foto"
                    >
                      {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Dialog open={!!previewItem} onOpenChange={(open) => { if (!open) setPreviewItem(null) }}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{previewItem?.caption || 'Vista previa'}</DialogTitle>
          </DialogHeader>
          {previewItem?.signedUrl && (
            <div className="max-h-[75vh] overflow-hidden rounded-lg bg-muted flex items-center justify-center">
              <img
                src={previewItem.signedUrl}
                alt={previewItem.caption || 'Imagen'}
                className="max-h-[72vh] w-auto object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

