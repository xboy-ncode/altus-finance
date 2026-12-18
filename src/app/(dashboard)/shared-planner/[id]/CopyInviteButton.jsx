'use client'

import { useState } from 'react'
import { Button } from '@/app/components/ui/button'
import { Copy, Check, Link2 } from 'lucide-react'
import { useToast } from '@/app/components/ui/toast'

export function CopyInviteButton({ inviteCode }) {
  const [copiedType, setCopiedType] = useState(null)
  const { toast } = useToast()

  async function copyText(text, type) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedType(type)
      toast.success(type === 'code' ? 'Código copiado al portapapeles' : 'Enlace de invitación copiado')
      setTimeout(() => setCopiedType(null), 2000)
    } catch {
      toast.error('No se pudo copiar al portapapeles')
    }
  }

  return (
    <div className="bg-muted px-3 py-1.5 rounded-md flex items-center gap-2 border border-border/50">
      <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2">
        <span className="text-[10px] sm:text-xs text-muted-foreground font-medium uppercase tracking-wider">
          Código
        </span>
        <span className="font-mono font-bold tracking-widest text-sm">{inviteCode}</span>
      </div>
      <div className="flex items-center gap-1 ml-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          title="Copiar código"
          onClick={() => copyText(inviteCode, 'code')}
        >
          {copiedType === 'code' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          title="Copiar enlace de invitación"
          onClick={() => copyText(`${window.location.origin}/shared-planner/join/${inviteCode}`, 'link')}
        >
          {copiedType === 'link' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Link2 className="h-3.5 w-3.5" />}
        </Button>
      </div>
    </div>
  )
}

